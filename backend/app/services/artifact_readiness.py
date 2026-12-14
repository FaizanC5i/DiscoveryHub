"""
How ready a project's discovery is for an artifact: per checkpoint, verified / awaiting review / missing.

Analogy: the checklist pinned next to the printer. Before printing a document you count how many
of its required facts are signed off, how many are still on someone's desk, and how many nobody
has written yet. Only signed-off facts go into the document.

- verified: the answer is approved (approved_at is set and the answer is not empty)
- review:   not verified, but the agent has a PENDING proposal waiting for the owner
- missing:  neither
"""

from sqlalchemy import func, select, true
from sqlalchemy.orm import Session

from app.db.models import (
    CheckpointAnswerProposal,
    ContextSource,
    DiscoveryCheckpoint,
    DiscoveryPillar,
    ProjectCheckpointAnswer,
)


def checkpoint_states(
    db: Session, project_id: int, pillar_ids: set[int] | None, checkpoint_ids: set[int] | None = None
) -> list[dict]:
    """One row per active checkpoint of the pillars (all pillars when None), with its state."""
    query = (
        select(
            DiscoveryCheckpoint.id, DiscoveryCheckpoint.code, DiscoveryPillar.id, DiscoveryPillar.code, DiscoveryPillar.name,
            DiscoveryCheckpoint.name, DiscoveryCheckpoint.question, DiscoveryCheckpoint.priority,
        )
        .join(DiscoveryPillar, DiscoveryPillar.id == DiscoveryCheckpoint.pillar_id)
        .where(DiscoveryCheckpoint.is_active == true())
        .order_by(DiscoveryPillar.id, DiscoveryCheckpoint.sort_order)
    )
    if pillar_ids is not None:
        query = query.where(DiscoveryCheckpoint.pillar_id.in_(pillar_ids))
    if checkpoint_ids is not None:
        query = query.where(DiscoveryCheckpoint.id.in_(checkpoint_ids))
    checkpoints = db.execute(query).all()

    answers = {
        checkpoint_id: (approved_at, length)
        for checkpoint_id, approved_at, length in db.execute(
            select(
                ProjectCheckpointAnswer.checkpoint_id,
                ProjectCheckpointAnswer.approved_at,
                # The length only: downloading every answer's text is slow over a remote connection.
                func.len(func.ltrim(ProjectCheckpointAnswer.current_answer)),
            ).where(ProjectCheckpointAnswer.project_id == project_id)
        ).all()
    }
    pending = set(
        db.scalars(
            select(ProjectCheckpointAnswer.checkpoint_id)
            .join(CheckpointAnswerProposal, CheckpointAnswerProposal.current_answer_id == ProjectCheckpointAnswer.id)
            .where(ProjectCheckpointAnswer.project_id == project_id, CheckpointAnswerProposal.status == "PENDING")
        )
    )

    rows = []
    for checkpoint_id, code, pillar_id, pillar_code, pillar_name, name, question, priority in checkpoints:
        approved_at, length = answers.get(checkpoint_id, (None, None))
        if approved_at is not None and length:
            state = "verified"
        elif checkpoint_id in pending:
            state = "review"
        else:
            state = "missing"
        rows.append({
            "checkpoint_id": checkpoint_id, "code": code, "state": state,
            "pillar_id": pillar_id, "pillar_code": pillar_code, "pillar_name": pillar_name,
            "name": name, "question": question, "priority": priority,
            "answered": checkpoint_id in answers,  # the agent has answered it at least once
        })
    return rows


def readiness(db: Session, project_id: int, pillar_ids: set[int] | None, checkpoint_ids: set[int] | None = None) -> dict:
    """The "Review evidence readiness" card: totals, percent, and one row per pillar."""
    return summarize(checkpoint_states(db, project_id, pillar_ids, checkpoint_ids))


def summarize(rows: list[dict], pillar_ids: set[int] | None = None) -> dict:
    """readiness() from rows already read (limited to pillar_ids when given), so one read serves many types."""
    if pillar_ids is not None:
        rows = [r for r in rows if r["pillar_id"] in pillar_ids]
    total = len(rows)
    verified = sum(r["state"] == "verified" for r in rows)
    review = sum(r["state"] == "review" for r in rows)

    pillars: dict[int, dict] = {}
    for r in rows:
        p = pillars.setdefault(r["pillar_id"], {
            "pillarId": r["pillar_code"],
            "label": _pillar_label(r["pillar_name"]),
            "verified": 0, "total": 0, "missing": 0, "review": 0,
        })
        p["total"] += 1
        p[r["state"]] += 1
    for p in pillars.values():
        if p["verified"] == p["total"]:
            p["status"] = "Complete"
        elif p["verified"] or p["review"]:
            p["status"] = "In progress"
        else:
            p["status"] = "Not started"

    return {
        "percent": round(verified * 100 / total) if total else 0,
        "verified": verified,
        "awaitingReview": review,
        "withoutEvidence": total - verified - review,
        "total": total,
        "pillars": list(pillars.values()),
    }


def discovery_scores(db: Session, project_id: int) -> dict:
    """Overview and Discovery Hub scores. Score % = approved checkpoints / total checkpoints x 100,
    overall and per pillar (a pillar with no checkpoints yet shows 0 of 0)."""
    rows = checkpoint_states(db, project_id, None)
    overall = summarize(rows)
    pillars = []
    for pillar_id, code, name in db.execute(
        select(DiscoveryPillar.id, DiscoveryPillar.code, DiscoveryPillar.name).order_by(DiscoveryPillar.id)
    ):
        score = summarize(rows, {pillar_id})
        pillars.append({
            "code": code, "name": name,
            "approved": score["verified"], "total": score["total"], "percent": score["percent"],
            "awaitingReview": score["awaitingReview"],
        })
    open_rows = [r for r in rows if r["state"] != "verified"]  # rows come in pillar and sort order
    critical_open = [r for r in open_rows if r["priority"] == "critical"]
    next_gap = (critical_open or open_rows or [None])[0]
    return {
        "approved": overall["verified"],
        "total": overall["total"],
        "percent": overall["percent"],
        "awaitingReview": overall["awaitingReview"],
        "missing": overall["withoutEvidence"],
        "criticalGaps": len(critical_open),
        "aiAssessed": sum(r["answered"] for r in rows),
        "nextGap": {"code": next_gap["code"], "topic": next_gap["name"], "question": next_gap["question"]} if next_gap else None,
        "pillars": pillars,
    }


def source_count(db: Session, project_id: int) -> int:
    return db.scalar(
        select(func.count()).select_from(ContextSource).where(
            ContextSource.project_id == project_id, ContextSource.deleted_at.is_(None)
        )
    ) or 0


def snapshot(db: Session, project_id: int, pillar_ids: set[int] | None, checkpoint_ids: set[int] | None = None) -> dict:
    """The draft banner: "x/y verified items from n sources; m missing; k unreviewed answers excluded"."""
    ready = readiness(db, project_id, pillar_ids, checkpoint_ids)
    return {
        "verified": ready["verified"],
        "total": ready["total"],
        "sources": source_count(db, project_id),
        "missing": ready["withoutEvidence"],
        "unreviewedExcluded": ready["awaitingReview"],
    }


def _pillar_label(name: str) -> str:
    """'User Discovery' -> 'User'."""
    return name.removesuffix(" Discovery").strip() or name
