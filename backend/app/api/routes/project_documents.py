"""
HTTP endpoints for the project documents, under /api/projects/{project_id}/documents/{slug}.
The slug picks the document type (solution-architecture, data-model); an unknown slug is a 404.

Analogy: the same reception desk for every document. It checks who is asking and which document
is meant, then hands the request to the shared service. The rules live in project_document_service.

Generation answers 202 and runs in the background; the workspace polls GET until the status leaves
"Generating". Adding to the Context Library queues the chunks for mapping exactly as an upload does.
"""

from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Path, Query, Response, status
from sqlalchemy.orm import Session

from app.api.routes.context import queue_source_mapping
from app.core.errors import api_error
from app.db.session import get_db
from app.dependencies.auth import CurrentUser
from app.schemas.project_document import SaveDocumentBody, VersionBody
from app.services import export_names
from app.services import project_document_service as docs
from app.services.document_types import DOCUMENT_TYPES, DocumentType, by_slug
from app.services.storage.blob_storage import BlobStorage, get_blob_storage

router = APIRouter(prefix="/api/projects/{project_id}/documents/{slug}", tags=["project-documents"])

DbSession = Annotated[Session, Depends(get_db)]
Storage = Annotated[BlobStorage, Depends(get_blob_storage)]


def document_type(slug: Annotated[str, Path(max_length=60)]) -> DocumentType:
    dt = by_slug(slug)
    if dt is None:
        raise api_error(404, "DOCUMENT_TYPE_NOT_FOUND", "Unknown document.")
    return dt


DocType = Annotated[DocumentType, Depends(document_type)]

# All the project's documents in one call: the Discovery Hub reads every status at once.
list_router = APIRouter(prefix="/api/projects/{project_id}/documents", tags=["project-documents"])


@list_router.get("")
def list_documents(project_id: int, user: CurrentUser, db: DbSession) -> list[dict]:
    return [docs.get_document(db, user.id, project_id, dt) for dt in DOCUMENT_TYPES.values()]


@router.get("")
def get_document(project_id: int, dt: DocType, user: CurrentUser, db: DbSession) -> dict:
    return docs.get_document(db, user.id, project_id, dt)


@router.post("/generate", status_code=status.HTTP_202_ACCEPTED)
def generate(project_id: int, dt: DocType, background: BackgroundTasks, user: CurrentUser, db: DbSession) -> dict:
    docs.start_generation(db, user.id, project_id, dt)
    background.add_task(docs.run_generation_job, project_id, dt)
    return docs.get_document(db, user.id, project_id, dt)


@router.put("")
def save_document(project_id: int, dt: DocType, body: SaveDocumentBody, user: CurrentUser, db: DbSession) -> dict:
    return docs.save_content(db, user.id, project_id, dt, body.content)


@router.post("/approve")
def approve_document(project_id: int, dt: DocType, body: VersionBody, user: CurrentUser, db: DbSession) -> dict:
    return docs.approve(db, user.id, project_id, dt, body.version)


@router.post("/add-to-context-library")
def add_to_context_library(
    project_id: int,
    dt: DocType,
    body: VersionBody,
    background: BackgroundTasks,
    user: CurrentUser,
    db: DbSession,
    storage: Storage,
) -> dict:
    source, created = docs.add_to_context_library(db, storage, user.id, project_id, dt, body.version)
    if created:
        queue_source_mapping(background, db, source)
    return docs.get_document(db, user.id, project_id, dt)


@router.get("/export")
def export(
    project_id: int,
    dt: DocType,
    user: CurrentUser,
    db: DbSession,
    format: Annotated[str, Query(pattern=r"^(md|docx|pdf)$")] = "md",
) -> Response:
    file_name, media_type, content = docs.export(db, user.id, project_id, dt, format)
    return Response(content, media_type=media_type, headers={"Content-Disposition": export_names.content_disposition(file_name)})
