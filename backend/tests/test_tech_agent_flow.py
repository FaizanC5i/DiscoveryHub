"""
Tech Discovery runs the same pipeline as User Discovery (answer_pipeline.execute_run /
answer_review.approve_proposal), parameterized by TECH_SPEC instead of the USER_SPEC default.
This file checks the differences that matter: Tech checkpoints only, independent run locks,
and that approving a Tech proposal behaves exactly like approving a User one.

Run from backend/: python -m pytest -q tests/test_tech_agent_flow.py
"""

import json
import uuid

from sqlalchemy import select

from app.db.models import (
    Agent,
    AgentRun,
    CheckpointAnswerProposal,
    ContextCheckpointMapping,
    ContextChunk,
    ContextContent,
    ContextSource,
    MappingEvidence,
    Project,
    ProjectCheckpointAnswer,
)
from app.db.session import get_session_factory
from app.services.answers import answer_pipeline
from app.services.answers.agent_specs import TECH_SPEC, USER_SPEC
from app.services.answers.answer_pipeline import execute_run
from app.services.answers.answer_review import approve_proposal, build_overview
from checkpoint_lookup import FIRST_TECH_CHECKPOINT, FIRST_USER_CHECKPOINT, checkpoint_id_for

TECH_CODE = FIRST_TECH_CHECKPOINT  # TEC-01, Solution Architecture Assessment
TEXT = "The solution is a single FastAPI service backed by Azure SQL, with a Next.js frontend."
QUOTE = "a single FastAPI service backed by Azure SQL"


def seed(owner_id: int, checkpoint_code: str) -> int:
    with get_session_factory()() as db:
        helper_id = db.scalar(select(Agent.id).where(Agent.agent_code == "HELPER_AGENT"))
        project = Project(name="Tech answer flow", owner_id=owner_id)
        db.add(project)
        db.flush()
        source = ContextSource(
            project_id=project.id,
            created_by=owner_id,
            source_type="FILE_UPLOAD",
            title="architecture",
            original_filename="architecture.txt",
            blob_path=f"test/{uuid.uuid4().hex}.txt",
            mime_type="text/plain",
            file_size_bytes=len(TEXT),
            processing_status="ready",
        )
        db.add(source)
        db.flush()
        content = ContextContent(context_source_id=source.id, content_text=TEXT, extraction_method="test")
        db.add(content)
        db.flush()
        chunk = ContextChunk(
            context_content_id=content.id,
            chunk_number=1,
            chunk_text=TEXT,
            start_char=0,
            end_char=len(TEXT),
            char_count=len(TEXT),
            mapping_status="MAPPED",
        )
        db.add(chunk)
        db.flush()
        run = AgentRun(project_id=project.id, agent_id=helper_id, run_type="checkpoint_mapping",
                       status="succeeded", chunk_count=1)
        db.add(run)
        db.flush()
        mapping = ContextCheckpointMapping(
            project_id=project.id,
            context_chunk_id=chunk.id,
            checkpoint_id=checkpoint_id_for(checkpoint_code),
            agent_run_id=run.id,
            mapped_by_agent_id=helper_id,
            is_active=True,
        )
        db.add(mapping)
        db.flush()
        db.add(MappingEvidence(mapping_id=mapping.id, evidence_quote=QUOTE, reason="Describes the architecture.",
                               evidence_start_char=0, evidence_end_char=len(QUOTE)))
        db.commit()
        return project.id


def double_encoded(proposals):
    return json.dumps({"chunk_results": json.dumps({"project_id": 1, "run_id": None, "proposals": proposals})})


def proposal_for(outcome, code=TECH_CODE):
    return next(p["proposal_id"] for p in outcome.processed if p["checkpoint_code"] == code)


def fake_agent(checkpoint_code, answer="The solution runs on FastAPI and Azure SQL.", status="Pending Approval"):
    target_id = checkpoint_id_for(checkpoint_code)

    def call(batch):
        proposals = []
        for entry in batch["checkpoints"]:
            cp = entry["checkpoint"]
            target = cp["id"] == target_id
            text = answer if target else ""
            state = status if target else "Needs Clarification"
            evidence = (
                [{"chunk_id": str(cid), "reason": "Describes the architecture."} for cid in entry["chunk_ids"][:1]]
                if target else []
            )
            proposals.append({
                "checkpoint_id": cp["id"],
                "checkpoint_code": cp["code"],
                "proposed_answer": text,
                "status": state,
                "is_completed": state == "Pending Approval",
                "completion_score": 0.8 if target else 0.0,
                "missing_information": [],
                "clarification_questions": [],
                "evidence": evidence,
            })
        return {"success": True, "message": double_encoded(proposals)}

    return call


def run_once(project_id, agent_call, spec=TECH_SPEC, checkpoint_code=TECH_CODE):
    with get_session_factory()() as db:
        return execute_run(db, project_id, [checkpoint_id_for(checkpoint_code)], agent_call=agent_call, spec=spec)


def test_run_uses_tech_agent_row_and_stores_pending_proposal(make_user):
    owner = make_user("tech-flow-run")
    project_id = seed(owner.id, TECH_CODE)

    outcome = run_once(project_id, fake_agent(TECH_CODE))

    assert outcome.status == "succeeded"
    assert len(outcome.processed) == 1
    with get_session_factory()() as db:
        proposal = db.get(CheckpointAnswerProposal, proposal_for(outcome))
        assert proposal.status == "PENDING"
        run = db.get(AgentRun, proposal.agent_run_id)
        agent = db.get(Agent, run.agent_id)
        assert agent.agent_code == "TECH_AGENT"


def test_approval_writes_version_same_as_user_discovery(make_user):
    owner = make_user("tech-flow-approve")
    project_id = seed(owner.id, TECH_CODE)
    proposal_id = proposal_for(run_once(project_id, fake_agent(TECH_CODE)))

    with get_session_factory()() as db:
        result = approve_proposal(db, owner.id, project_id, proposal_id)

    assert result["version_number"] == 1
    with get_session_factory()() as db:
        answer = db.scalar(select(ProjectCheckpointAnswer).where(ProjectCheckpointAnswer.project_id == project_id))
        assert answer.status == "APPROVED"
        assert answer.current_answer == "The solution runs on FastAPI and Azure SQL."


def test_overview_filters_to_tech_checkpoints_only(make_user):
    owner = make_user("tech-flow-overview")
    project_id = seed(owner.id, TECH_CODE)
    run_once(project_id, fake_agent(TECH_CODE))

    with get_session_factory()() as db:
        overview = build_overview(db, project_id, spec=TECH_SPEC)

    codes = {c["checkpoint"]["code"] for c in overview["checkpoints"]}
    assert TECH_CODE in codes
    assert FIRST_USER_CHECKPOINT not in codes


def test_user_and_tech_locks_are_independent(make_user):
    owner = make_user("tech-flow-locks")
    project_id = seed(owner.id, TECH_CODE)

    user_lock = answer_pipeline.lock_for(project_id, USER_SPEC)
    tech_lock = answer_pipeline.lock_for(project_id, TECH_SPEC)
    assert user_lock is not tech_lock

    user_lock.acquire()
    try:
        assert answer_pipeline.is_running(project_id, USER_SPEC) is True
        assert answer_pipeline.is_running(project_id, TECH_SPEC) is False
    finally:
        user_lock.release()
