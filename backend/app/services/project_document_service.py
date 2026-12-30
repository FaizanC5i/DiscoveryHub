"""
Project documents: generation, editing, approval, the Context Library and downloads. One service
for every document type (see document_types.py); the type decides the agent, the reply it must
contain, and what counts as usable.

Rules, in one place:
- Input is the project's APPROVED discovery answers with a non-empty text, from every pillar.
  Nothing unapproved is sent. With no such answers, nothing is generated and the user is told why.
- Generation runs in the background (the agent can take up to the configured timeout). Only one run
  can be in progress per project and type: the start is one conditional UPDATE, so two requests
  cannot both claim it. A run that never finishes counts as failed after the timeout plus a margin,
  and Retry Generation then works.
- The agent's text is stored as the document. A failure is stored too, with a message that says what
  happened and never includes the request or reply.
- Generation starts only when there is no document yet, or the last run failed. Edits are never
  overwritten by a new run.
- Every change to the text bumps `version`. Saving an edit makes the document a Draft, and an approval
  is cleared, so approval always means "this exact text".
- Adding to the Context Library uses the normal upload pipeline (context_service.upload_source:
  blob, extraction, source and content rows, chunking); the route then queues the mapping as for any
  upload. Only the approved version can be added. A previously added version is removed from the
  library, so the library never holds two copies of the same document type.
- Downloads are built from the saved version.
"""

import logging
from datetime import datetime, timedelta

from fastapi import HTTPException
from sqlalchemy import and_, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import api_error
from app.core.time import utc_now
from app.db.models import (
    ContextSource,
    DiscoveryCheckpoint,
    DiscoveryPillar,
    Project,
    ProjectCheckpointAnswer,
    ProjectDocument,
    User,
)
from app.db.session import get_session_factory
from app.services import agent_client, agent_document_io as io, context_service, document_export, export_names
from app.services.agent_client import AgentError
from app.services.document_types import DocumentType
from app.services.storage.blob_storage import BlobStorage

log = logging.getLogger(__name__)

# Stored statuses. "Added to Context Library" is shown when the approved version is in the library.
GENERATING = "GENERATING"
GENERATED = "GENERATED"
DRAFT = "DRAFT"
APPROVED = "APPROVED"
GENERATION_FAILED = "GENERATION_FAILED"
# Shown to the user only (never stored).
NOT_STARTED = "NOT_STARTED"
ADDED_TO_CONTEXT_LIBRARY = "ADDED_TO_CONTEXT_LIBRARY"

# A run may start (or restart) from these: first generation, a refresh from the latest answers, or a retry.
REGENERABLE_STATUSES = (GENERATED, DRAFT, APPROVED, GENERATION_FAILED)

ANSWER_APPROVED = "APPROVED"
STALE_MARGIN = timedelta(minutes=5)

NO_INPUT_MESSAGE = (
    "There are no approved discovery answers yet. Approve at least one answer in Discovery Hub, "
    "then generate the document."
)
ALREADY_RUNNING_MESSAGE = "This document is already being generated."
TIMED_OUT_MESSAGE = "Generation did not finish in time. Please retry."
EMPTY_REPLY_MESSAGE = "The agent did not return the document. Please retry."
GENERIC_FAILURE_MESSAGE = "The document could not be generated. Please try again."
FORMATS = document_export.FORMATS


# ---------------------------------------------------------------------------------------------
# Reading
# ---------------------------------------------------------------------------------------------


def get_document(db: Session, owner_id: int, project_id: int, dt: DocumentType) -> dict:
    project = _owned_project(db, owner_id, project_id)
    row = _document_row(db, project_id, dt)
    approved = _approved_answers(db, project_id)
    return _view(db, project, dt, row, len(approved))


def _approved_answers(db: Session, project_id: int) -> list[dict]:
    """
    The project's approved answers from every pillar, in pillar then checkpoint order, in the shape
    agent_document_io.build_source_chunks reads. Answers that are not approved, and empty answers,
    are left out.
    """
    rows = db.execute(
        select(
            DiscoveryCheckpoint.code,
            DiscoveryCheckpoint.name,
            DiscoveryPillar.name,
            DiscoveryCheckpoint.question,
            ProjectCheckpointAnswer.current_answer,
        )
        .join(DiscoveryCheckpoint, DiscoveryCheckpoint.id == ProjectCheckpointAnswer.checkpoint_id)
        .join(DiscoveryPillar, DiscoveryPillar.id == DiscoveryCheckpoint.pillar_id)
        .where(
            ProjectCheckpointAnswer.project_id == project_id,
            ProjectCheckpointAnswer.status == ANSWER_APPROVED,
            ProjectCheckpointAnswer.approved_at.is_not(None),
            ProjectCheckpointAnswer.current_answer.is_not(None),
        )
        .order_by(DiscoveryPillar.id, DiscoveryCheckpoint.sort_order, DiscoveryCheckpoint.code)
    ).all()
    return [
        {"code": code, "name": name, "pillar": pillar, "question": question, "answer": answer}
        for code, name, pillar, question, answer in rows
        if answer and answer.strip()
    ]


def _view(db: Session, project: Project, dt: DocumentType, row: ProjectDocument | None, approved_count: int) -> dict:
    """What the workspace shows: the stored state turned into one display status."""
    base = {"projectId": project.id, "documentType": dt.slug, "title": dt.title, "approvedAnswerCount": approved_count}
    if row is None:
        return {
            **base,
            "status": NOT_STARTED,
            "errorMessage": None,
            "version": 0,
            "content": None,
            "sourceChunkCount": None,
            "generatedAt": None,
            "approvedAt": None,
            "contextAdded": False,
            "contextAddedVersion": None,
        }

    status = row.status
    error = row.error_message
    if status == GENERATING and row.started_at and row.started_at < utc_now() - _stale_after(dt):
        # The run never finished. Showing it as failed lets the user retry.
        status, error = GENERATION_FAILED, TIMED_OUT_MESSAGE

    context_added = _active_context_source(db, row) is not None and row.context_added_version == row.version
    if status == GENERATION_FAILED:
        display = GENERATION_FAILED
    elif status == GENERATING:
        display = GENERATING
    elif context_added:
        display = ADDED_TO_CONTEXT_LIBRARY
    else:
        display = status

    return {
        **base,
        "status": display,
        "errorMessage": error if display == GENERATION_FAILED else None,
        "version": row.version,
        "content": row.content_md,
        "sourceChunkCount": row.source_chunk_count,
        "generatedAt": _iso(row.generated_at),
        "approvedAt": _iso(row.approved_at),
        "contextAdded": context_added,
        "contextAddedVersion": row.context_added_version,
    }


# ---------------------------------------------------------------------------------------------
# Generation
# ---------------------------------------------------------------------------------------------


def start_generation(db: Session, owner_id: int, project_id: int, dt: DocumentType) -> None:
    """
    Claim the generation and let the background job run it. The first run creates the document. A
    document that already has text is regenerated from the latest approved answers: the old text
    stays visible until the new one is stored, and a failed refresh keeps it. Raises 422 when there
    are no approved answers, and 409 when a run is already going.
    """
    _owned_project(db, owner_id, project_id)
    if not _approved_answers(db, project_id):
        raise api_error(422, "NO_APPROVED_DISCOVERY", NO_INPUT_MESSAGE)

    now = utc_now()
    row = _document_row(db, project_id, dt)
    if row is None:
        db.add(ProjectDocument(
            project_id=project_id,
            document_type=dt.code,
            status=GENERATING,
            version=0,
            started_at=now,
            created_at=now,
            updated_at=now,
        ))
        try:
            db.commit()
        except IntegrityError:
            # A second request created the row first: it owns the claim.
            db.rollback()
            raise api_error(409, "GENERATION_IN_PROGRESS", ALREADY_RUNNING_MESSAGE) from None
        return

    claimed = db.execute(
        update(ProjectDocument)
        .where(
            ProjectDocument.id == row.id,
            or_(
                ProjectDocument.status.in_(REGENERABLE_STATUSES),
                and_(ProjectDocument.status == GENERATING, ProjectDocument.started_at < now - _stale_after(dt)),
            ),
        )
        .values(status=GENERATING, started_at=now, error_message=None, updated_at=now)
    ).rowcount
    db.commit()

    if not claimed:
        raise api_error(409, "GENERATION_IN_PROGRESS", ALREADY_RUNNING_MESSAGE)


def run_generation_job(project_id: int, dt: DocumentType) -> None:
    """
    Background job: read the approved answers, call the agent, store the document. Never raises; a
    failure is stored on the document. The database connection is released while the agent works.
    """
    with get_session_factory()() as db:
        project = db.get(Project, project_id)
        if project is None:
            return
        project_name = project.name
        answers = _approved_answers(db, project_id)

    chunks = io.build_source_chunks(project_name, answers)
    if not chunks:
        _record_failure(project_id, dt, NO_INPUT_MESSAGE)
        return

    try:
        reply = agent_client.call_document_agent(dt.agent(get_settings()), chunks, log_folder=dt.slug.replace("-", "_"))
        text = io.extract_document(reply, dt.output_key, dt.is_document_text)
    except AgentError as exc:
        # Agent errors name only the status code or a fixed sentence, never the request or reply.
        _record_failure(project_id, dt, str(exc) or GENERIC_FAILURE_MESSAGE)
        return
    except Exception:  # noqa: BLE001 - recorded on the document, never lost
        log.exception("%s generation failed for project %s", dt.title, project_id)
        _record_failure(project_id, dt, GENERIC_FAILURE_MESSAGE)
        return

    if not text or not text.strip():
        _record_failure(project_id, dt, EMPTY_REPLY_MESSAGE)
        return
    problem = dt.problem(text)
    if problem:
        _record_failure(project_id, dt, problem)
        return
    _record_success(project_id, dt, text, len(chunks))


def _record_success(project_id: int, dt: DocumentType, text: str, chunk_count: int) -> None:
    with get_session_factory()() as db:
        row = _document_row(db, project_id, dt)
        # Only a run that still holds the claim may write its result.
        if row is None or row.status != GENERATING:
            return
        now = utc_now()
        row.content_md = text
        row.version = row.version + 1
        row.status = GENERATED
        row.source_chunk_count = chunk_count
        row.generated_at = now
        row.error_message = None
        # A new text is not approved yet. The Context Library copy stays until it is added again.
        row.approved_by = None
        row.approved_at = None
        row.updated_at = now
        db.commit()


def _record_failure(project_id: int, dt: DocumentType, message: str) -> None:
    with get_session_factory()() as db:
        row = _document_row(db, project_id, dt)
        if row is None or row.status != GENERATING:
            return
        row.status = GENERATION_FAILED
        row.error_message = message[:1000]
        row.updated_at = utc_now()
        db.commit()


# ---------------------------------------------------------------------------------------------
# Editing and approval
# ---------------------------------------------------------------------------------------------


def save_content(db: Session, owner_id: int, project_id: int, dt: DocumentType, content: str) -> dict:
    """Save the user's edits. A change makes a new version and a Draft; saving the same text changes nothing."""
    project = _owned_project(db, owner_id, project_id)
    row = _ready_document(db, project_id, dt)
    if not content.strip():
        raise api_error(422, "EMPTY_DOCUMENT", "The document cannot be empty.")

    if content != row.content_md:
        row.content_md = content
        row.version = row.version + 1
        row.status = DRAFT
        row.approved_by = None
        row.approved_at = None
        row.updated_at = utc_now()
        db.commit()
    return _view(db, project, dt, row, len(_approved_answers(db, project_id)))


def approve(db: Session, owner_id: int, project_id: int, dt: DocumentType, version: int) -> dict:
    """Approve the version the user is looking at. Refused if the text changed since they opened it."""
    project = _owned_project(db, owner_id, project_id)
    row = _ready_document(db, project_id, dt)
    _require_version(row, version)

    if row.status != APPROVED:
        now = utc_now()
        row.status = APPROVED
        row.approved_by = owner_id
        row.approved_at = now
        row.updated_at = now
        db.commit()
    return _view(db, project, dt, row, len(_approved_answers(db, project_id)))


def _approved_version(db: Session, owner_id: int, project_id: int, dt: DocumentType, version: int) -> ProjectDocument:
    """The stored document, if it is approved and is the version the caller names. Raises otherwise."""
    _owned_project(db, owner_id, project_id)
    row = _ready_document(db, project_id, dt)
    _require_version(row, version)
    if row.status != APPROVED:
        raise api_error(409, "NOT_APPROVED", "Approve the document before adding it to the Context Library.")
    return row


# ---------------------------------------------------------------------------------------------
# Context Library
# ---------------------------------------------------------------------------------------------


def add_to_context_library(
    db: Session,
    storage: BlobStorage,
    owner_id: int,
    project_id: int,
    dt: DocumentType,
    version: int,
) -> tuple[ContextSource, bool]:
    """
    Add the approved version to the Context Library through the normal upload pipeline. Returns
    (source, created). When this version is already there, nothing is uploaded and created is False,
    so the caller does not queue the chunks again.
    """
    row = _approved_version(db, owner_id, project_id, dt, version)

    existing = _active_context_source(db, row)
    if existing is not None and row.context_added_version == version:
        return existing, False

    uploader = db.get(User, owner_id)
    if uploader is None:
        raise api_error(404, "USER_NOT_FOUND", "User not found")
    source = context_service.upload_source(
        db,
        storage,
        uploader,
        project_id,
        f"{dt.file_stem} v{version}.md",
        row.content_md.encode("utf-8"),
    )

    previous_source_id = row.context_source_id
    now = utc_now()
    row.context_source_id = source.id
    row.context_added_version = version
    row.context_added_at = now
    row.updated_at = now
    db.commit()

    if previous_source_id is not None and previous_source_id != source.id:
        _remove_previous_copy(db, storage, owner_id, project_id, previous_source_id)
    return source, True


def _remove_previous_copy(db: Session, storage: BlobStorage, owner_id: int, project_id: int, source_id: int) -> None:
    """Remove an older copy of the document from the library. It may already be gone; that is fine."""
    try:
        context_service.delete_source(db, storage, owner_id, project_id, source_id)
    except HTTPException:
        log.info("Previous copy of the document (source %s) was already removed", source_id)


def _active_context_source(db: Session, row: ProjectDocument) -> ContextSource | None:
    if row.context_source_id is None:
        return None
    source = db.get(ContextSource, row.context_source_id)
    if source is None or source.deleted_at is not None:
        return None
    return source


# ---------------------------------------------------------------------------------------------
# Downloads
# ---------------------------------------------------------------------------------------------


def export(db: Session, owner_id: int, project_id: int, dt: DocumentType, fmt: str) -> tuple[str, str, bytes]:
    """(file name, media type, bytes) of the saved version, in Markdown, Word or PDF."""
    if fmt not in FORMATS:
        raise api_error(422, "UNKNOWN_FORMAT", "format must be md, docx or pdf")
    project = _owned_project(db, owner_id, project_id)
    row = _ready_document(db, project_id, dt)
    ext, media = FORMATS[fmt]
    name = export_names.file_name(project.name, dt.file_stem, ext)
    meta = f"Version {row.version}" + (f" · {row.status.title()}" if row.status else "")
    if fmt == "md":
        return name, media, document_export.to_markdown(row.content_md)
    if fmt == "docx":
        return name, media, document_export.to_docx(dt.title, project.name, meta, row.content_md)
    return name, media, document_export.to_pdf(dt.title, project.name, meta, row.content_md)


# ---------------------------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------------------------


def _owned_project(db: Session, owner_id: int, project_id: int) -> Project:
    project = db.scalar(select(Project).where(Project.id == project_id, Project.owner_id == owner_id))
    if project is None:
        raise api_error(404, "PROJECT_NOT_FOUND", "Project not found")
    return project


def _document_row(db: Session, project_id: int, dt: DocumentType) -> ProjectDocument | None:
    return db.scalar(
        select(ProjectDocument).where(
            ProjectDocument.project_id == project_id,
            ProjectDocument.document_type == dt.code,
        )
    )


def _ready_document(db: Session, project_id: int, dt: DocumentType) -> ProjectDocument:
    """The stored document, once it has text. Refused while it is being generated or before it exists."""
    row = _document_row(db, project_id, dt)
    if row is None or row.content_md is None:
        raise api_error(409, "NOT_GENERATED", "Generate the document first.")
    if row.status == GENERATING:
        raise api_error(409, "GENERATION_IN_PROGRESS", ALREADY_RUNNING_MESSAGE)
    return row


def _require_version(row: ProjectDocument, version: int) -> None:
    if row.version != version:
        raise api_error(409, "STALE_VERSION", "The document changed since you opened it. Reload it and try again.")


def _stale_after(dt: DocumentType) -> timedelta:
    """A run older than this document's agent timeout plus a margin cannot still be running."""
    return timedelta(seconds=dt.agent(get_settings()).timeout_seconds) + STALE_MARGIN


def _iso(moment: datetime | None) -> str | None:
    # Stored values are naive UTC (see core/time.py); the "Z" says so to the browser.
    return moment.isoformat() + "Z" if moment else None
