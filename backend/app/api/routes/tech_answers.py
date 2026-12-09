"""
Tech Discovery endpoints. Same shape as answers.py (User Discovery), but reads and writes the
TECH pillar's checkpoints instead, via TECH_SPEC. Every route checks ownership first. Other
users get 404.

Approving a Tech Discovery proposal does not refresh the BRD (the BRD reads only User Discovery
answers) and does not refresh the PRD either: the PRD is built on demand from prd_runs, so an
approved Tech answer reaches it on the next PRD run.
"""

from typing import Annotated, Optional

from fastapi import APIRouter, BackgroundTasks, Body, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.errors import api_error
from app.db.session import get_db
from app.dependencies.auth import CurrentUser
from app.services.answers import answer_review
from app.services.answers.agent_specs import TECH_SPEC
from app.services.answers.answer_pipeline import request_run, run_in_background, save_owner_input
from app.services.answers.common import ReviewError, require_owner

router = APIRouter(prefix="/api/projects/{project_id}/tech-discovery", tags=["tech-discovery"])


class ApproveBody(BaseModel):
    override_text: Optional[str] = None

DbSession = Annotated[Session, Depends(get_db)]


def _refuse(exc: ReviewError):
    return api_error(exc.status_code, exc.code, exc.message)


def _start(db: Session, owner_id: int, project_id: int, checkpoint_ids, background: BackgroundTasks) -> dict:
    try:
        request_run(db, owner_id, project_id, checkpoint_ids, spec=TECH_SPEC)
    except ReviewError as exc:
        raise _refuse(exc) from None
    background.add_task(run_in_background, project_id, checkpoint_ids, spec=TECH_SPEC)
    return {"status": "started"}


@router.get("")
def overview(project_id: int, user: CurrentUser, db: DbSession) -> dict:
    try:
        require_owner(db, user.id, project_id)
    except ReviewError as exc:
        raise _refuse(exc) from None
    return answer_review.build_overview(db, project_id, spec=TECH_SPEC)


@router.post("/runs", status_code=202)
def start_run(project_id: int, background: BackgroundTasks, user: CurrentUser, db: DbSession) -> dict:
    return _start(db, user.id, project_id, None, background)


@router.post("/checkpoints/{checkpoint_id}/regenerate", status_code=202)
def regenerate(
    project_id: int,
    checkpoint_id: int,
    background: BackgroundTasks,
    user: CurrentUser,
    db: DbSession,
) -> dict:
    return _start(db, user.id, project_id, [checkpoint_id], background)


@router.post("/proposals/{proposal_id}/approve")
def approve(
    project_id: int,
    proposal_id: int,
    user: CurrentUser,
    db: DbSession,
    body: Annotated[ApproveBody, Body()] = ApproveBody(),
) -> dict:
    try:
        return answer_review.approve_proposal(
            db, user.id, project_id, proposal_id,
            override_text=body.override_text,
        )
    except ReviewError as exc:
        raise _refuse(exc) from None


@router.post("/proposals/approve-all")
def approve_all(project_id: int, user: CurrentUser, db: DbSession) -> dict:
    try:
        return answer_review.approve_all_pending(db, user.id, project_id, spec=TECH_SPEC)
    except ReviewError as exc:
        raise _refuse(exc) from None


@router.get("/checkpoints/{checkpoint_id}/evidence")
def evidence(project_id: int, checkpoint_id: int, user: CurrentUser, db: DbSession) -> dict:
    try:
        return answer_review.checkpoint_evidence(db, user.id, project_id, checkpoint_id, spec=TECH_SPEC)
    except ReviewError as exc:
        raise _refuse(exc) from None


class OwnerInputBody(BaseModel):
    text: str


@router.post("/checkpoints/{checkpoint_id}/input", status_code=202)
def submit_owner_input(
    project_id: int,
    checkpoint_id: int,
    body: OwnerInputBody,
    background: BackgroundTasks,
    user: CurrentUser,
    db: DbSession,
) -> dict:
    try:
        save_owner_input(db, user.id, project_id, checkpoint_id, body.text, spec=TECH_SPEC)
    except ReviewError as exc:
        raise _refuse(exc) from None
    background.add_task(run_in_background, project_id, [checkpoint_id], spec=TECH_SPEC)
    return {"status": "started"}
