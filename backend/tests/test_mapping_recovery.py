"""
A mapping job that dies mid-batch must not leave its chunks stuck in IN_PROGRESS. A stuck chunk blocks
answering for the whole project, so these tests pin the recovery down.
"""

import uuid
from datetime import timedelta

from app.core.time import utc_now
from app.db.models import ContextChunk, ContextContent, ContextSource
from app.db.session import get_session_factory
from app.services.answers.user_context import pending_mapping_count
from app.services.chunk_mapping_service import (
    INTERRUPTED_FAILURE,
    _claim_chunks,
    recover_stale_claims,
    retry_chunk_ids,
)

TEXTS = ["First chunk of the notes.", "Second chunk of the notes."]


def _make_project_with_chunks(make_user):
    owner = make_user("recovery-owner")
    project_id = owner.client.post("/api/projects", json={"name": "Recovery"}).json()["id"]
    content_text = "\n\n".join(TEXTS)
    with get_session_factory()() as db:
        source = ContextSource(
            project_id=project_id, created_by=owner.id, title="Notes", original_filename="notes.txt",
            blob_path=f"tests/{uuid.uuid4().hex}.txt", mime_type="text/plain",
            file_size_bytes=len(content_text), processing_status="ready",
        )
        source.content = ContextContent(content_text=content_text, extraction_method="test")
        db.add(source)
        db.flush()
        chunk_ids = []
        start = 0
        for number, text in enumerate(TEXTS, start=1):
            chunk = ContextChunk(
                context_content_id=source.content.id, chunk_number=number, chunk_text=text,
                start_char=start, end_char=start + len(text), char_count=len(text),
            )
            db.add(chunk)
            db.flush()
            chunk_ids.append(chunk.id)
            start += len(text) + 2
        db.commit()
    return project_id, chunk_ids


def _set_claim(chunk_id: int, status: str, claimed_at):
    with get_session_factory()() as db:
        chunk = db.get(ContextChunk, chunk_id)
        chunk.mapping_status = status
        chunk.mapping_claimed_at = claimed_at
        db.commit()


def _read(chunk_id: int) -> ContextChunk:
    with get_session_factory()() as db:
        chunk = db.get(ContextChunk, chunk_id)
        db.expunge(chunk)
        return chunk


def test_a_stale_claim_is_reset_to_failed_with_a_reason(make_user):
    _, (first, _second) = _make_project_with_chunks(make_user)
    _set_claim(first, "IN_PROGRESS", utc_now() - timedelta(hours=2))

    with get_session_factory()() as db:
        assert recover_stale_claims(db) >= 1

    chunk = _read(first)
    assert chunk.mapping_status == "FAILED"
    assert chunk.mapping_claimed_at is None
    assert chunk.mapping_error == INTERRUPTED_FAILURE
    with get_session_factory()() as db:
        assert first in retry_chunk_ids(db, _read(first).context_content_id)


def test_a_fresh_claim_is_left_alone(make_user):
    _, (first, _second) = _make_project_with_chunks(make_user)
    _set_claim(first, "IN_PROGRESS", utc_now())

    with get_session_factory()() as db:
        recover_stale_claims(db)

    assert _read(first).mapping_status == "IN_PROGRESS"


def test_a_stale_claim_does_not_block_answering_but_a_fresh_one_does(make_user):
    project_id, (first, second) = _make_project_with_chunks(make_user)
    _set_claim(first, "IN_PROGRESS", utc_now() - timedelta(hours=2))
    _set_claim(second, "PENDING", None)
    with get_session_factory()() as db:
        assert pending_mapping_count(db, project_id) == 1  # only the PENDING chunk

    _set_claim(first, "IN_PROGRESS", utc_now())
    with get_session_factory()() as db:
        assert pending_mapping_count(db, project_id) == 2  # the fresh claim counts as still mapping


def test_claiming_chunks_records_when_they_were_claimed(make_user):
    _, chunk_ids = _make_project_with_chunks(make_user)
    before = utc_now()

    with get_session_factory()() as db:
        _claim_chunks(db, chunk_ids)

    for chunk_id in chunk_ids:
        chunk = _read(chunk_id)
        assert chunk.mapping_status == "IN_PROGRESS"
        assert chunk.mapping_claimed_at is not None
        assert chunk.mapping_claimed_at >= before - timedelta(seconds=5)
