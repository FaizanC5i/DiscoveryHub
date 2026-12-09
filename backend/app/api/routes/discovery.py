"""Discovery scores for the Overview and Discovery Hub pages.

Score % = approved checkpoints / total checkpoints x 100, the same count Artifact Studio uses
(app/services/artifact_readiness.py), so every page shows the same numbers.
"""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.dependencies.auth import CurrentUser
from app.services import artifact_readiness, brd_service

router = APIRouter(prefix="/api/projects/{project_id}", tags=["discovery"])

DbSession = Annotated[Session, Depends(get_db)]


@router.get("/discovery-scores")
def discovery_scores(project_id: int, user: CurrentUser, db: DbSession) -> dict:
    brd_service._owned_project(db, user.id, project_id)  # noqa: SLF001  404 unless the user owns it
    return artifact_readiness.discovery_scores(db, project_id)
