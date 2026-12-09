"""
Audit documents for every mapping batch and every discovery run.

Each run writes, under backend/logs/run_audit/project_<id>/:
- <kind>_<run id>_<time>.md        the readable record: chunks sent, checkpoints sent, what was
                                    mapped (with the quote and reason), what the agent proposed,
                                    what was rejected, and any error
- <same stem>_request.json         the exact request sent to the agent
- <same stem>_reply.json           the raw reply the agent returned (when there was one)

Writing these files never changes a result. Any failure to write is logged and ignored.
Analogy: the flight recorder. It is only read after something happens, so it must never be
the thing that makes the flight fail.
"""

import json
import logging
from datetime import datetime
from pathlib import Path
from typing import Any

from app.core.config import BACKEND_DIR
from app.core.time import utc_now

log = logging.getLogger(__name__)

AUDIT_ROOT = BACKEND_DIR / "logs" / "run_audit"


def _folder(project_id: int) -> Path:
    folder = AUDIT_ROOT / f"project_{project_id}"
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def _stem(kind: str, run_id: int) -> str:
    return f"{kind}_{run_id}_{utc_now().strftime('%Y%m%d_%H%M%S_%f')}"


def _cell(value: Any) -> str:
    """One table cell: no line breaks and no pipe characters that would break the table."""
    text = "" if value is None else str(value)
    return text.replace("\r", " ").replace("\n", " ").replace("|", "\\|")


def _table(headers: list[str], rows: list[list[Any]]) -> list[str]:
    if not rows:
        return ["_None._", ""]
    lines = ["| " + " | ".join(headers) + " |", "|" + "---|" * len(headers)]
    lines += ["| " + " | ".join(_cell(v) for v in row) + " |" for row in rows]
    return lines + [""]


def _bullets(items: list[str]) -> list[str]:
    if not items:
        return ["_None._", ""]
    return [f"- {item}" for item in items] + [""]


def _write_files(project_id: int, stem: str, markdown: list[str], request: Any, reply: Any) -> None:
    try:
        folder = _folder(project_id)
        (folder / f"{stem}.md").write_text("\n".join(markdown), encoding="utf-8")
        if request is not None:
            (folder / f"{stem}_request.json").write_text(
                json.dumps(request, ensure_ascii=False, indent=2, default=str), encoding="utf-8"
            )
        if reply is not None:
            (folder / f"{stem}_reply.json").write_text(
                reply if isinstance(reply, str) else json.dumps(reply, ensure_ascii=False, indent=2, default=str),
                encoding="utf-8",
            )
        log.info("Audit document written: %s", folder / f"{stem}.md")
    except Exception:
        log.exception("Could not write the audit document for project %s (%s)", project_id, stem)


def write_mapping_batch(
    *,
    project_id: int,
    agent_run_id: int,
    started_at: datetime,
    chunks: list[dict],
    checkpoints: dict[int, dict],
    payload: dict,
    reply: Any,
    matches: list[Any],
    matched_chunk_ids: set[int],
    warnings: list[str],
    dropped: int,
    kept: int,
    skipped_existing: int,
    error: str | None,
) -> None:
    """One Helper Agent batch: what was sent, what was mapped, what was rejected, and why."""
    try:
        status = "FAILED" if error else "SUCCEEDED"
        md: list[str] = [
            f"# Mapping batch {agent_run_id}",
            "",
            f"- Project: {project_id}",
            f"- Status: **{status}**",
            f"- Started: {started_at.isoformat()}",
            f"- Finished: {utc_now().isoformat()}",
            f"- Saved mappings: {kept}; already saved before: {skipped_existing}; rejected: {dropped}",
            "",
        ]
        if error:
            md += ["## Error", "", error, ""]

        md += ["## Chunks sent to the Helper Agent", ""]
        md += _table(
            ["Chunk id", "Chunk number", "Content id", "Page", "Characters"],
            [[c["id"], c["chunk_number"], c["context_content_id"], c.get("page_number"), len(c["chunk_text"] or "")]
             for c in chunks],
        )

        md += ["## Checkpoints sent to the Helper Agent", ""]
        md += _table(
            ["Checkpoint id", "Code", "Name", "Pillar"],
            [[cp_id, cp.get("code"), cp.get("name"), cp.get("pillar_name")] for cp_id, cp in sorted(checkpoints.items())],
        )

        md += ["## Mapped: chunk to checkpoint", ""]
        md += _table(
            ["Chunk id", "Checkpoint", "Pillar", "Evidence quote", "Reason"],
            [
                [m.chunk_id, checkpoints.get(m.checkpoint_id, {}).get("code", m.checkpoint_id),
                 checkpoints.get(m.checkpoint_id, {}).get("pillar_name"), m.evidence_quote, m.reason]
                for m in matches
            ],
        )

        unmatched = sorted(c["id"] for c in chunks if c["id"] not in matched_chunk_ids)
        md += ["## Chunks with no checkpoint match", ""]
        md += _bullets([f"Chunk {chunk_id}" for chunk_id in unmatched])

        md += ["## Warnings and rejected matches", ""]
        md += _bullets(warnings)

        _write_files(
            project_id,
            _stem("mapping", agent_run_id),
            md,
            request=payload,
            reply=reply,
        )
    except Exception:
        log.exception("Could not build the mapping audit for batch %s", agent_run_id)


def write_discovery_run(
    *,
    project_id: int,
    agent_label: str,
    run_id: int,
    started_at: datetime,
    sent: list[Any],
    payload: dict,
    raw_text: str | None,
    accepted: dict[int, Any],
    failures: dict[int, str],
    warnings: list[str],
    error: str | None,
) -> None:
    """One agent run (User, Tech or Data): the chunks each checkpoint got, and what the agent proposed."""
    try:
        code_of = {item.id: item.code for item in sent}
        chunks_of = {item.id: sorted(item.chunk_ids) for item in sent}
        status = "FAILED" if error else "SUCCEEDED"
        md: list[str] = [
            f"# {agent_label} run {run_id}",
            "",
            f"- Project: {project_id}",
            f"- Status: **{status}**",
            f"- Started: {started_at.isoformat()}",
            f"- Finished: {utc_now().isoformat()}",
            f"- Checkpoints sent: {len(sent)}",
            f"- Proposals accepted: {len(accepted)}; rejected: {len(failures)}",
            "",
        ]
        if error:
            md += ["## Error", "", error, ""]

        md += ["## Checkpoints sent and the chunks each one got", ""]
        md += _table(
            ["Checkpoint", "Chunk ids"],
            [[item.code, ", ".join(str(c) for c in chunks_of.get(item.id, []))] for item in sent],
        )

        md += ["## Proposed answers", ""]
        for cp_id, proposal in sorted(accepted.items(), key=lambda kv: code_of.get(kv[0], "")):
            md += [
                f"### {proposal.checkpoint_code}",
                "",
                f"- Agent status: {proposal.agent_status}",
                f"- Completed: {proposal.is_completed}",
                f"- Completion score: {proposal.completion_score if proposal.completion_score is not None else 'not sent'}",
                "",
                "**Proposed answer**",
                "",
                proposal.proposed_answer or "_(empty)_",
                "",
                "**Missing information**",
                "",
                *_bullets(proposal.missing_information),
                "**Questions the agent needs answered**",
                "",
                *_bullets(proposal.clarification_questions),
                "**Evidence**",
                "",
            ]
            md += _table(
                ["Chunk id", "Reason"],
                [[e.chunk_id, e.reason] for e in proposal.evidence],
            )

        md += ["## Rejected checkpoints", ""]
        md += _table(
            ["Checkpoint", "Reason"],
            [[code_of.get(cp_id, cp_id), reason] for cp_id, reason in sorted(failures.items())],
        )

        md += ["## Warnings", ""]
        md += _bullets(warnings)

        _write_files(
            project_id,
            _stem(_slug(agent_label), run_id),
            md,
            request=payload,
            reply=raw_text,
        )
    except Exception:
        log.exception("Could not build the %s audit for run %s", agent_label, run_id)


def _slug(label: str) -> str:
    return "".join(ch if ch.isalnum() else "_" for ch in label.lower()).strip("_")
