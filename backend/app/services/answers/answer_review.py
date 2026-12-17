"""
Owner decisions on a pillar's discovery answers (User Discovery or Tech Discovery): approve a
proposal, and build the review cards.

Analogy: the sign-off desk. Only the project owner can sign. Signing creates a numbered version,
updates the current answer, and keeps the evidence that backed it. Old versions are never changed.

approve_proposal itself does not care which pillar the checkpoint belongs to: it is found by
proposal_id, which is already specific. build_overview defaults to spec=USER_SPEC and takes
spec=TECH_SPEC to build the Tech Discovery review cards instead.
"""

import json
from collections import defaultdict

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.time import utc_now
from app.db.models import (
    CheckpointAnswerEvidence,
    CheckpointAnswerProposal,
    CheckpointAnswerVersion,
    ContextChunk,
    ContextContent,
    CheckpointArtifactSuggestion,
    ContextSource,
    ProjectCheckpointAnswer,
    ProjectDocument,
    ProposalEvidence,
)
from app.services.answers.agent_specs import USER_SPEC, AgentSpec
from app.services.document_types import DOCUMENT_TYPES
from app.services.answers.answer_pipeline import is_running
from app.services.answers.common import ReviewError, answer_summary, latest_version_number, require_owner
from app.services.answers.user_context import (
    active_user_checkpoints,
    current_answers,
    failed_mapping_count,
    pending_mapping_count,
    project_mapping_rows,
)

PROPOSAL_PENDING = "PENDING"
PROPOSAL_APPROVED = "APPROVED"
PROPOSAL_SUPERSEDED = "SUPERSEDED"
ANSWER_APPROVED = "APPROVED"


def approve_proposal(
    db: Session,
    owner_id: int,
    project_id: int,
    proposal_id: int,
    override_text: str | None = None,
) -> dict:
    require_owner(db, owner_id, project_id)

    proposal = db.scalar(
        select(CheckpointAnswerProposal)
        .join(ProjectCheckpointAnswer, ProjectCheckpointAnswer.id == CheckpointAnswerProposal.current_answer_id)
        .where(CheckpointAnswerProposal.id == proposal_id, ProjectCheckpointAnswer.project_id == project_id)
    )
    if proposal is None:
        raise ReviewError(404, "PROPOSAL_NOT_FOUND", "Proposal not found")
    if proposal.status == PROPOSAL_APPROVED:
        raise ReviewError(409, "ALREADY_APPROVED", "This proposal is already approved.")
    if proposal.status == PROPOSAL_SUPERSEDED:
        raise ReviewError(409, "PROPOSAL_SUPERSEDED", "A newer proposal replaced this one. Approve the latest proposal.")
    final_text = override_text.strip() if override_text else ""
    answer_text = final_text if final_text else proposal.proposed_answer
    source = "MANUAL" if final_text else "AI_PROPOSAL"

    if not answer_text.strip():
        raise ReviewError(409, "NO_ANSWER_TO_APPROVE", "The agent has not written an answer yet. Regenerate it.")

    answer = db.get(ProjectCheckpointAnswer, proposal.current_answer_id)
    latest = latest_version_number(db, answer.id)
    if proposal.base_version_number != latest:
        raise ReviewError(409, "STALE_PROPOSAL", "A newer answer was approved after this proposal. Regenerate it.")

    now = utc_now()
    version = CheckpointAnswerVersion(
        checkpoint_answer_id=answer.id,
        version_number=latest + 1,
        answer_text=answer_text,
        source=source,
        proposal_id=proposal.id,
        created_by=owner_id,
        created_at=now,
    )
    db.add(version)
    db.flush()

    answer.current_answer = answer_text
    answer.status = ANSWER_APPROVED
    answer.is_completed = proposal.is_completed
    answer.completion_score = proposal.completion_score
    answer.completion_updated_by_run_id = proposal.agent_run_id
    answer.completion_updated_at = now
    answer.approved_by = owner_id
    answer.approved_at = now
    answer.updated_at = now

    links = db.scalars(select(ProposalEvidence).where(ProposalEvidence.proposal_id == proposal.id)).all()
    for link in links:
        db.add(CheckpointAnswerEvidence(
            checkpoint_answer_id=answer.id,
            answer_version_id=version.id,
            context_chunk_id=link.context_chunk_id,
        ))

    proposal.status = PROPOSAL_APPROVED
    proposal.reviewed_at = now
    db.commit()
    return {"proposal_id": proposal.id, "checkpoint_answer_id": answer.id, "version_number": version.version_number}


def group_evidence(rows: list[dict], proposal_chunk_ids: set[int], approved_chunk_ids: set[int]) -> list[dict]:
    """
    One entry per chunk the agent mapped to a checkpoint, in source order then chunk order.
    Several mapping rows for the same chunk become one entry that keeps all their reasons.
    cited_by says whether the current proposal and/or the approved answer uses the chunk.
    """
    items: dict[int, dict] = {}
    for row in rows:
        item = items.setdefault(row["chunk_id"], {
            "chunk_id": row["chunk_id"],
            "source_id": row["source_id"],
            "source_title": row["source_title"],
            "page_number": row["page_number"],
            "chunk_text": row["chunk_text"],
            "reasons": [],
            "cited_by": [],
            "_order": (row["source_id"], row["chunk_number"]),
        })
        reason = (row.get("evidence_reason") or "").strip()
        if reason and reason not in item["reasons"]:
            item["reasons"].append(reason)

    for item in items.values():
        if item["chunk_id"] in proposal_chunk_ids:
            item["cited_by"].append("proposal")
        if item["chunk_id"] in approved_chunk_ids:
            item["cited_by"].append("approved")

    ordered = sorted(items.values(), key=lambda item: item.pop("_order"))
    return ordered


def checkpoint_evidence(
    db: Session,
    owner_id: int,
    project_id: int,
    checkpoint_id: int,
    spec: AgentSpec = USER_SPEC,
) -> dict:
    """Every chunk mapped to one checkpoint, with the text, and whether the proposal or approved answer uses it."""
    require_owner(db, owner_id, project_id)
    if checkpoint_id not in active_user_checkpoints(db, spec):
        raise ReviewError(404, "CHECKPOINT_NOT_FOUND", f"This checkpoint is not part of {spec.label}.")

    rows = project_mapping_rows(db, project_id, checkpoint_ids=[checkpoint_id], spec=spec, include_text=True)

    proposal = _pending_proposals(db, project_id).get(checkpoint_id)
    proposal_chunk_ids: set[int] = set()
    if proposal is not None:
        proposal_chunk_ids = set(db.scalars(
            select(ProposalEvidence.context_chunk_id).where(ProposalEvidence.proposal_id == proposal.id)
        ).all())

    approved_chunk_ids: set[int] = set()
    answer = current_answers(db, project_id, {checkpoint_id}).get(checkpoint_id)
    if answer is not None and answer.status == ANSWER_APPROVED:
        approved_chunk_ids = set(db.scalars(
            select(CheckpointAnswerEvidence.context_chunk_id)
            .join(CheckpointAnswerVersion, CheckpointAnswerVersion.id == CheckpointAnswerEvidence.answer_version_id)
            .where(
                CheckpointAnswerEvidence.checkpoint_answer_id == answer.id,
                CheckpointAnswerVersion.version_number == latest_version_number(db, answer.id),
            )
        ).all())

    items = group_evidence(rows, proposal_chunk_ids, approved_chunk_ids)
    return {
        "checkpoint_id": checkpoint_id,
        "total_chunks": len(items),
        "total_sources": len({row["source_id"] for row in rows}),
        "items": items,
    }


def build_overview(db: Session, project_id: int, spec: AgentSpec = USER_SPEC) -> dict:
    defs = sorted(active_user_checkpoints(db, spec).values(), key=lambda cp: (cp.sort_order, cp.id))
    evidence: dict[int, dict[int, dict]] = defaultdict(dict)
    for row in project_mapping_rows(db, project_id, spec=spec, include_text=False):
        evidence[row["checkpoint_id"]].setdefault(row["chunk_id"], {
            "chunk_id": row["chunk_id"],
            "source_title": row["source_title"],
            "page_number": row["page_number"],
            "chunk_text": row["chunk_text"],
        })

    answers = current_answers(db, project_id, {cp.id for cp in defs})
    pending_views = _proposal_views(db, _pending_proposals(db, project_id))
    suggestions = _suggested_artifacts(db, {cp.id for cp in defs})
    details = _artifact_details(db, project_id, {name for names in suggestions.values() for name in names})

    cards = []
    for cp in defs:
        # The overview lists evidence by source and page only. Full chunk text is sent with a
        # proposal (the review modal needs it), not with every evidence item on every load.
        items = [
            {"chunk_id": item["chunk_id"], "source_title": item["source_title"], "page_number": item["page_number"]}
            for item in evidence.get(cp.id, {}).values()
        ]
        cards.append({
            "checkpoint": {
                "id": cp.id,
                "code": cp.code,
                "name": cp.name,
                "question": cp.question,
                "phase_code": cp.phase_code,
            },
            "current_answer": answer_summary(answers.get(cp.id)),
            "owner_input": answers[cp.id].owner_input if cp.id in answers else None,
            "chunk_count": len(items),
            "evidence": items,
            "pending_proposal": pending_views.get(cp.id),
            "suggested_artifacts": suggestions.get(cp.id, []),
            "suggested_artifact_details": [details[name] for name in suggestions.get(cp.id, [])],
        })

    return {
        "running": is_running(project_id, spec),
        "pending_mapping_chunks": pending_mapping_count(db, project_id),
        "failed_mapping_chunks": failed_mapping_count(db, project_id),
        "checkpoints": cards,
    }


def approve_all_pending(db: Session, owner_id: int, project_id: int, spec: AgentSpec = USER_SPEC) -> dict:
    """
    Approves every pending proposal of one agent's checkpoints. Each goes through approve_proposal,
    so it gets the same checks and a version. A proposal that cannot be approved (stale, or no answer
    yet) is counted as skipped, and the rest still go through.
    """
    require_owner(db, owner_id, project_id)
    checkpoint_ids = set(active_user_checkpoints(db, spec))
    approved = 0
    skipped = 0
    for checkpoint_id, proposal in _pending_proposals(db, project_id).items():
        if checkpoint_id not in checkpoint_ids:
            continue
        try:
            approve_proposal(db, owner_id, project_id, proposal.id)
            approved += 1
        except ReviewError:
            skipped += 1
    return {"approved": approved, "skipped": skipped}


def _suggested_artifacts(db: Session, checkpoint_ids: set[int]) -> dict[int, list[str]]:
    """Artifact names that help answer each checkpoint, in their listed order. One query for all."""
    if not checkpoint_ids:
        return {}
    rows = db.execute(
        select(CheckpointArtifactSuggestion.checkpoint_id, CheckpointArtifactSuggestion.artifact_name)
        .where(CheckpointArtifactSuggestion.checkpoint_id.in_(checkpoint_ids))
        .order_by(CheckpointArtifactSuggestion.checkpoint_id, CheckpointArtifactSuggestion.sort_order)
    ).all()
    grouped: dict[int, list[str]] = defaultdict(list)
    for checkpoint_id, artifact_name in rows:
        grouped[checkpoint_id].append(artifact_name)
    return dict(grouped)


# One line per suggested artifact, shown in the checkpoint side panel. Names without an entry show no description.
ARTIFACT_DESCRIPTIONS = {
    "Solution Architecture Document": "Components, integrations, data flows and deployment, written from the approved discovery answers.",
    "Data Model / ER Diagram": "Business entities, their attributes and relationships, written from the approved discovery answers.",
    "Sitemap": "The application's screens as a hierarchy: each section, the pages under it, and the sub-pages within them.",
}

# Labels for the project document states (the same wording the document pages use).
DOCUMENT_STATUS_LABELS = {
    "NOT_STARTED": "Not started",
    "GENERATING": "Generating",
    "GENERATED": "Generated",
    "DRAFT": "Draft",
    "APPROVED": "Approved",
    "ADDED_TO_CONTEXT_LIBRARY": "Added to Context Library",
    "GENERATION_FAILED": "Generation failed",
}


def _artifact_details(db: Session, project_id: int, names: set[str]) -> dict[str, dict]:
    """
    What each suggested artifact is, for the side panel: its description, the project's status for it,
    and the document slug when the artifact has a workspace (so the panel can link to it).
    Artifacts without a workspace have no status yet; they are listed for reference only.
    """
    by_title = {document.title: document for document in DOCUMENT_TYPES.values()}
    documents = {
        row.document_type: row.status
        for row in db.scalars(select(ProjectDocument).where(ProjectDocument.project_id == project_id))
    }
    details: dict[str, dict] = {}
    for name in names:
        document = by_title.get(name)
        status = documents.get(document.code, "NOT_STARTED") if document else None
        details[name] = {
            "name": name,
            "description": ARTIFACT_DESCRIPTIONS.get(name, ""),
            "slug": document.slug if document else None,
            "status": status,
            "status_label": DOCUMENT_STATUS_LABELS.get(status, "Not started") if status else "No workspace yet",
        }
    return details


def _pending_proposals(db: Session, project_id: int) -> dict[int, CheckpointAnswerProposal]:
    rows = db.execute(
        select(CheckpointAnswerProposal, ProjectCheckpointAnswer.checkpoint_id)
        .join(ProjectCheckpointAnswer, ProjectCheckpointAnswer.id == CheckpointAnswerProposal.current_answer_id)
        .where(
            ProjectCheckpointAnswer.project_id == project_id,
            CheckpointAnswerProposal.status == PROPOSAL_PENDING,
        )
        .order_by(CheckpointAnswerProposal.id)
    ).all()
    return {checkpoint_id: proposal for proposal, checkpoint_id in rows}


def _proposal_views(db: Session, proposals: dict[int, CheckpointAnswerProposal]) -> dict[int, dict]:
    """
    Views for many proposals (keyed by checkpoint id), with all their evidence fetched in ONE query.
    Fetching per proposal would cost one round trip each, which is what made the overview slow.
    """
    if not proposals:
        return {}
    rows = db.execute(
        select(
            ProposalEvidence.proposal_id,
            ProposalEvidence.reason,
            ContextChunk.id,
            ContextChunk.page_number,
            ContextChunk.chunk_text,
            func.coalesce(ContextSource.original_filename, ContextSource.title),
        )
        .join(ContextChunk, ContextChunk.id == ProposalEvidence.context_chunk_id)
        .join(ContextContent, ContextContent.id == ContextChunk.context_content_id)
        .join(ContextSource, ContextSource.id == ContextContent.context_source_id)
        .where(ProposalEvidence.proposal_id.in_([p.id for p in proposals.values()]))
        .order_by(ContextChunk.id)
    ).all()

    evidence: dict[int, list[dict]] = defaultdict(list)
    for proposal_id, reason, chunk_id, page, text, title in rows:
        evidence[proposal_id].append({
            "chunk_id": chunk_id,
            "source_title": title,
            "page_number": page,
            "chunk_text": text,
            "reason": reason,
        })

    views: dict[int, dict] = {}
    for checkpoint_id, proposal in proposals.items():
        views[checkpoint_id] = {
            "id": proposal.id,
            "proposed_answer": proposal.proposed_answer,
            "agent_status": proposal.agent_status,
            "is_completed": proposal.is_completed,
            "completion_score": float(proposal.completion_score) if proposal.completion_score is not None else None,
            "base_version_number": proposal.base_version_number,
            "created_at": proposal.created_at.isoformat() if proposal.created_at else None,
            "missing_information": json.loads(proposal.missing_information or "[]"),
            "clarification_questions": json.loads(proposal.clarification_questions or "[]"),
            "evidence": evidence.get(proposal.id, []),
        }
    return views