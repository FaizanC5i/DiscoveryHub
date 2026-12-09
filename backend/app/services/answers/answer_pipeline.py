"""
Runs a pillar discovery agent (User Discovery or Tech Discovery) on a project's mapped
evidence and stores what it returns.

Analogy: the case desk. One request goes to the specialist with every checkpoint that has
evidence. Each opinion that passes the checks becomes a proposal waiting for the owner. If the
call fails, or anything goes wrong while storing, nothing from that run is kept and the run is
recorded as failed.

Every public function defaults to spec=USER_SPEC, so existing User Discovery callers behave
exactly as before. Passing spec=TECH_SPEC runs the same pipeline for Tech Discovery instead.
"""

import json
import logging
import threading
import uuid
from dataclasses import dataclass, field
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.time import utc_now
from app.db.models import (
    Agent,
    AgentRun,
    AgentRunCheckpoint,
    CheckpointAnswerProposal,
    ProjectCheckpointAnswer,
    ProposalEvidence,
)
from app.db.session import get_session_factory
from app.services import run_audit
from app.services.answers.agent_specs import USER_SPEC, AgentSpec
from app.services.answers.common import ReviewError, latest_version_number, require_owner
from app.services.answers.user_agent import (
    AgentCallError,
    ContractError,
    ParseResult,
    SentCheckpoint,
    call_user_agent,
    final_output,
    parse_proposals,
)
from app.services.answers.user_context import (
    active_user_checkpoints,
    build_agent_batch,
    pending_mapping_count,
    project_mapping_rows,
)
from app.services.answers.user_agent import ParsedProposal

log = logging.getLogger(__name__)

RUN_TYPE = "pillar_answer"
ANSWER_PENDING_REVIEW = "PENDING_REVIEW"
ANSWER_APPROVED = "APPROVED"
ANSWER_NOT_STARTED = "NOT_STARTED"
PROPOSAL_PENDING = "PENDING"
PROPOSAL_SUPERSEDED = "SUPERSEDED"

# Keyed by (project_id, spec.lock_key) so a User Discovery run and a Tech Discovery run on the
# same project never block each other, while two runs of the same agent still cannot overlap.
_locks: dict[tuple[int, str], threading.Lock] = {}
_locks_guard = threading.Lock()


def lock_for(project_id: int, spec: AgentSpec = USER_SPEC) -> threading.Lock:
    with _locks_guard:
        return _locks.setdefault((project_id, spec.lock_key), threading.Lock())


def is_running(project_id: int, spec: AgentSpec = USER_SPEC) -> bool:
    return lock_for(project_id, spec).locked()


@dataclass
class RunOutcome:
    status: str
    run_id: int | None = None
    processed: list[dict] = field(default_factory=list)
    failed: list[dict] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)


def request_run(
    db: Session,
    owner_id: int,
    project_id: int,
    checkpoint_ids: list[int] | None = None,
    spec: AgentSpec = USER_SPEC,
) -> None:
    """Checks that a run may start now. Raises ReviewError when it may not."""
    require_owner(db, owner_id, project_id)
    if is_running(project_id, spec):
        raise ReviewError(409, "RUN_ALREADY_IN_PROGRESS", f"A {spec.label} run is already in progress.")
    pending = pending_mapping_count(db, project_id)
    if pending:
        raise ReviewError(
            409,
            "MAPPING_IN_PROGRESS",
            f"{pending} chunks are still being mapped. Run {spec.label} after mapping has finished.",
        )
    if not project_mapping_rows(db, project_id, checkpoint_ids, spec=spec):
        raise ReviewError(422, "NO_EVIDENCE", "There is no mapped evidence to send.")


def save_owner_input(
    db: Session,
    owner_id: int,
    project_id: int,
    checkpoint_id: int,
    text: str,
    spec: AgentSpec = USER_SPEC,
) -> None:
    """Stores the owner's own answer for one checkpoint, to be sent with the next run for it."""
    require_owner(db, owner_id, project_id)
    cleaned = text.strip()
    if not cleaned:
        raise ReviewError(422, "EMPTY_INPUT", "Write something before sending.")
    if checkpoint_id not in active_user_checkpoints(db, spec):
        raise ReviewError(404, "CHECKPOINT_NOT_FOUND", f"This checkpoint is not part of {spec.label}.")
    if is_running(project_id, spec):
        raise ReviewError(409, "RUN_ALREADY_IN_PROGRESS", f"A {spec.label} run is already in progress.")
    pending = pending_mapping_count(db, project_id)
    if pending:
        raise ReviewError(409, "MAPPING_IN_PROGRESS", f"{pending} chunks are still being mapped.")
    answer = get_or_create_answer(db, project_id, checkpoint_id)
    answer.owner_input = cleaned
    answer.updated_at = utc_now()
    db.commit()


<<<<<<< HEAD
def run_in_background(project_id: int, checkpoint_ids: list[int] | None, chunk_ids: set[int] | None = None) -> None:
    lock = lock_for(project_id)
=======
def run_in_background(
    project_id: int,
    checkpoint_ids: list[int] | None,
    chunk_ids: set[int] | None = None,
    spec: AgentSpec = USER_SPEC,
) -> None:
    lock = lock_for(project_id, spec)
>>>>>>> a042ebb222297955f6a8f60baecd8bfd49df05d2
    if not lock.acquire(blocking=False):
        log.info("%s run already in progress for project %s.", spec.label, project_id)
        return
    try:
        with get_session_factory()() as db:
<<<<<<< HEAD
            execute_run(db, project_id, checkpoint_ids, chunk_ids=chunk_ids)
=======
            execute_run(db, project_id, checkpoint_ids, chunk_ids=chunk_ids, spec=spec)
>>>>>>> a042ebb222297955f6a8f60baecd8bfd49df05d2
    except Exception:
        log.exception("%s run crashed for project %s", spec.label, project_id)
    finally:
        lock.release()


def get_or_create_answer(db: Session, project_id: int, checkpoint_id: int) -> ProjectCheckpointAnswer:
    answer = db.scalar(
        select(ProjectCheckpointAnswer).where(
            ProjectCheckpointAnswer.project_id == project_id,
            ProjectCheckpointAnswer.checkpoint_id == checkpoint_id,
        )
    )
    if answer is None:
        answer = ProjectCheckpointAnswer(
            project_id=project_id,
            checkpoint_id=checkpoint_id,
            status=ANSWER_NOT_STARTED,
            is_completed=False,
        )
        db.add(answer)
        db.flush()
    return answer


def execute_run(
    db: Session,
    project_id: int,
    checkpoint_ids: list[int] | None = None,
<<<<<<< HEAD
    agent_call=call_user_agent,
    chunk_ids: set[int] | None = None,
) -> RunOutcome:
    built = build_agent_batch(db, project_id, checkpoint_ids, chunk_ids)
=======
    agent_call=None,
    chunk_ids: set[int] | None = None,
    spec: AgentSpec = USER_SPEC,
) -> RunOutcome:
    """agent_call defaults to calling spec's own agent (call_user_agent bound with spec).
    Tests override agent_call directly, so the spec it would have picked never matters there."""
    if agent_call is None:
        agent_call = lambda payload: call_user_agent(payload, spec)  # noqa: E731

    built = build_agent_batch(db, project_id, checkpoint_ids, chunk_ids, spec=spec)
>>>>>>> a042ebb222297955f6a8f60baecd8bfd49df05d2
    if built is None:
        log.info(
            "%s nothing to run for project %s (checkpoints %s, chunks %s): no active checkpoint with evidence.",
            spec.label, project_id, checkpoint_ids or "all", sorted(chunk_ids) if chunk_ids else "all",
        )
        return RunOutcome(status="nothing_to_run")

    agent_id = db.scalar(select(Agent.id).where(Agent.agent_code == spec.db_agent_code))
    if agent_id is None:
        raise RuntimeError(f"The {spec.label} agent row is missing. Run the database migrations.")

    run = AgentRun(
        project_id=project_id,
        agent_id=agent_id,
        run_type=RUN_TYPE,
        status="running",
        chunk_count=built.chunk_count,
        batch_id=f"PILLAR-{uuid.uuid4().hex[:12]}",
    )
    db.add(run)
    db.commit()
    run_id = run.id

    raw_text: str | None = None
<<<<<<< HEAD
    log.info(
        "User Discovery run %s: sending %d checkpoint(s) with %d evidence chunk(s) [%s].",
=======
    started_at = utc_now()
    result = None
    log.info(
        "%s run %s: sending %d checkpoint(s) with %d evidence chunk(s) [%s].",
        spec.label,
>>>>>>> a042ebb222297955f6a8f60baecd8bfd49df05d2
        run_id,
        len(built.sent),
        built.chunk_count,
        ", ".join(item.code for item in built.sent),
    )
    try:
        data = agent_call(built.payload)
        raw_text = json.dumps(data, ensure_ascii=False)
<<<<<<< HEAD
        log.info("User Discovery run %s: agent responded for %d checkpoint(s).", run_id, len(built.sent))
        result = parse_proposals(final_output(data), built.sent)
        outcome = _store(db, project_id, run_id, built.sent, result, raw_text)
        log.info(
            "User Discovery run %s finished: %d proposal(s) stored [%s]; %d failed [%s].",
=======
        log.info("%s run %s: agent responded for %d checkpoint(s).", spec.label, run_id, len(built.sent))
        result = parse_proposals(final_output(data), built.sent)
        outcome = _store(db, project_id, run_id, built.sent, result, raw_text)
        log.info(
            "%s run %s finished: %d proposal(s) stored [%s]; %d failed [%s].",
            spec.label,
>>>>>>> a042ebb222297955f6a8f60baecd8bfd49df05d2
            run_id,
            len(outcome.processed),
            ", ".join(item["checkpoint_code"] for item in outcome.processed) or "-",
            len(outcome.failed),
            "; ".join(f"{item['checkpoint_code']}: {item['error']}" for item in outcome.failed) or "-",
        )
        for warning in result.warnings:
<<<<<<< HEAD
            log.info("User Discovery run %s warning: %s", run_id, warning)
=======
            log.info("%s run %s warning: %s", spec.label, run_id, warning)
        _audit_run(project_id, spec, run_id, started_at, built, raw_text, result, None)
>>>>>>> a042ebb222297955f6a8f60baecd8bfd49df05d2
        return outcome
    except (AgentCallError, ContractError) as exc:
        log.warning("%s run %s failed: %s", spec.label, run_id, exc)
        if raw_text is not None:
            log.warning("%s run %s reply preview: %s", spec.label, run_id, raw_text[:1000])
        _audit_run(project_id, spec, run_id, started_at, built, raw_text, result, str(exc))
        return _fail_run(db, run_id, str(exc), built.sent, raw_text)
    except Exception as exc:
        log.exception("%s run %s crashed", spec.label, run_id)
        message = f"Unexpected error: {type(exc).__name__}"
        _audit_run(project_id, spec, run_id, started_at, built, raw_text, result, message)
        return _fail_run(db, run_id, message, built.sent, raw_text)


def _audit_run(project_id, spec, run_id, started_at, built, raw_text, result, error) -> None:
    """Writes the run's audit document. Never raises: an audit problem must not change the run."""
    run_audit.write_discovery_run(
        project_id=project_id,
        agent_label=spec.label,
        run_id=run_id,
        started_at=started_at,
        sent=built.sent,
        payload=built.payload,
        raw_text=raw_text,
        accepted=result.accepted if result is not None else {},
        failures=result.failures if result is not None else {},
        warnings=result.warnings if result is not None else [],
        error=error,
    )


def _store(
    db: Session,
    project_id: int,
    run_id: int,
    sent: list[SentCheckpoint],
    result: ParseResult,
    raw_text: str,
) -> RunOutcome:
    """Stores every accepted proposal and the run result in one transaction."""
    processed: list[dict] = []
    failed: list[dict] = []
    for item in sent:
        if item.id in result.accepted:
            answer = get_or_create_answer(db, project_id, item.id)
            proposal = _store_proposal(db, run_id, answer, result.accepted[item.id], item)
            db.add(AgentRunCheckpoint(agent_run_id=run_id, checkpoint_id=item.id, status="ANSWERED"))
            processed.append({"checkpoint_code": item.code, "proposal_id": proposal.id})
        else:
            message = result.failures.get(item.id, "No valid proposal.")
            db.add(AgentRunCheckpoint(agent_run_id=run_id, checkpoint_id=item.id, status="FAILED"))
            failed.append({"checkpoint_code": item.code, "error": message})

    run = db.get(AgentRun, run_id)
    run.status = "succeeded"
    run.raw_output = raw_text
    run.completed_at = utc_now()
    run.error_message = _summary(failed)
    db.commit()
    return RunOutcome(status="succeeded", run_id=run_id, processed=processed, failed=failed, warnings=result.warnings)


def _store_proposal(
    db: Session,
    run_id: int,
    answer: ProjectCheckpointAnswer,
    parsed: ParsedProposal,
    item: SentCheckpoint,
) -> CheckpointAnswerProposal:
    previous = db.scalar(
        select(CheckpointAnswerProposal).where(
            CheckpointAnswerProposal.current_answer_id == answer.id,
            CheckpointAnswerProposal.status == PROPOSAL_PENDING,
        )
    )
    proposal = CheckpointAnswerProposal(
        current_answer_id=answer.id,
        agent_run_id=run_id,
        base_version_number=latest_version_number(db, answer.id),
        proposed_answer=parsed.proposed_answer,
        completion_score=Decimal(str(parsed.completion_score)) if parsed.completion_score is not None else None,
        status=PROPOSAL_PENDING,
        agent_status=parsed.agent_status,
        is_completed=parsed.is_completed,
        missing_information=json.dumps(parsed.missing_information, ensure_ascii=False),
        clarification_questions=json.dumps(parsed.clarification_questions, ensure_ascii=False),
    )
    if previous is not None:
        previous.status = PROPOSAL_SUPERSEDED
        db.flush()  # frees the single PENDING slot before the new row is inserted
    db.add(proposal)
    db.flush()
    if previous is not None:
        previous.superseded_by_proposal_id = proposal.id

    _link_evidence(db, proposal, parsed, item)
    answer.status = ANSWER_APPROVED if answer.approved_at else ANSWER_PENDING_REVIEW
    db.flush()
    return proposal


def _link_evidence(db: Session, proposal: CheckpointAnswerProposal, parsed: ParsedProposal, item: SentCheckpoint) -> None:
    """Links the chunks the agent cited. When it cites none, every mapped chunk of the checkpoint is linked."""
    reasons: dict[int, str] = {}
    for evidence in parsed.evidence:
        reasons.setdefault(evidence.chunk_id, evidence.reason)
    chosen = list(reasons) or sorted(item.chunk_ids)
    for chunk_id in chosen:
        db.add(ProposalEvidence(
            proposal_id=proposal.id,
            context_chunk_id=chunk_id,
            mapping_id=item.mapping_by_chunk[chunk_id],
            reason=reasons.get(chunk_id) or None,
        ))


def _fail_run(
    db: Session,
    run_id: int,
    message: str,
    sent: list[SentCheckpoint],
    raw_text: str | None,
) -> RunOutcome:
    """Keeps the run record and nothing else from this run."""
    db.rollback()
    run = db.get(AgentRun, run_id)
    run.status = "failed"
    run.error_message = message[:1000]
    run.raw_output = raw_text
    run.completed_at = utc_now()
    for item in sent:
        db.add(AgentRunCheckpoint(agent_run_id=run_id, checkpoint_id=item.id, status="FAILED"))
    db.commit()
    return RunOutcome(
        status="failed",
        run_id=run_id,
        failed=[{"checkpoint_code": item.code, "error": message} for item in sent],
    )


def _summary(failed: list[dict]) -> str | None:
    if not failed:
        return None
    return "; ".join(f"{f['checkpoint_code']}: {f['error']}" for f in failed)[:1000]