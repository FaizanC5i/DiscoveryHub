"""
Project documents (Solution Architecture, Data Model): input chunks, reply extraction, the request
sent to Agent5i, the document rules and the downloads.

These tests need no database: the chunk builder, the extraction and the request body are pure, and
the status view is checked with a plain object in place of the stored row.
"""

import json
from datetime import timedelta
from types import SimpleNamespace
from urllib.error import HTTPError

import pytest

from app.core.time import utc_now
from app.services import agent_client, agent_document_io as io, document_export, document_types as dts
from app.services import project_document_service as docs

SAD_DOCUMENT = "# Solution Architecture\n\n## Components\n\n| Name | Role |\n| --- | --- |\n| API | Serves data |"
ER_DOCUMENT = "# Data Model\n\n```mermaid\nerDiagram\n    CUSTOMER ||--o{ ORDER : places\n```"


# --- Registry ------------------------------------------------------------------------------------


def test_both_document_types_are_registered_by_slug():
    assert dts.by_slug("solution-architecture") is dts.SOLUTION_ARCHITECTURE
    assert dts.by_slug("data-model") is dts.DATA_MODEL
    assert dts.by_slug("unknown") is None


def test_each_type_reads_its_own_output_key():
    assert dts.SOLUTION_ARCHITECTURE.output_key == "solution_architecture_document"
    assert dts.DATA_MODEL.output_key == "data_model_document"


# --- Input: source chunks ------------------------------------------------------------------------


def _answer(code: str, answer: str | None, pillar: str = "Tech Discovery") -> dict:
    return {"code": code, "name": f"Name {code}", "pillar": pillar, "question": f"Question {code}?", "answer": answer}


def test_chunk_has_the_reference_shape_and_text():
    chunks = io.build_source_chunks("Pilot", [_answer("TEC-01", "  Django API  ")])

    assert len(chunks) == 1
    chunk = chunks[0]
    assert chunk["chunk_id"] == "TEC-01"
    assert chunk["source_file"] == "Approved Discovery Checkpoints"
    assert chunk["page_number"] is None
    assert chunk["section"] == "Tech Discovery - Name TEC-01"
    assert chunk["text"] == (
        "Project: Pilot\n"
        "Pillar: Tech Discovery\n"
        "Checkpoint: TEC-01 - Name TEC-01\n"
        "Question: Question TEC-01?\n"
        "Approved Answer: Django API"
    )


def test_empty_and_blank_answers_are_left_out():
    rows = [_answer("TEC-01", None), _answer("TEC-02", "   "), _answer("TEC-03", "Kept")]
    assert [c["chunk_id"] for c in io.build_source_chunks("Pilot", rows)] == ["TEC-03"]


def test_section_has_no_pillar_prefix_when_pillar_is_empty():
    chunk = io.build_source_chunks("Pilot", [_answer("USR-01", "Answer", pillar="")])[0]
    assert chunk["section"] == "Name USR-01"


# --- Output: extraction --------------------------------------------------------------------------


def _extract(reply, dt=dts.SOLUTION_ARCHITECTURE):
    return io.extract_document(reply, dt.output_key, dt.is_document_text)


def test_document_under_its_own_key_is_returned():
    assert _extract({"solution_architecture_document": SAD_DOCUMENT}) == SAD_DOCUMENT


def test_document_nested_in_a_json_string_message_is_found():
    reply = {"message": json.dumps({"solution_architecture_document": SAD_DOCUMENT})}
    assert _extract(reply) == SAD_DOCUMENT


def test_document_nested_several_levels_deep_is_found():
    reply = {"output": {"result": [{"data": {"solution_architecture_document": SAD_DOCUMENT}}]}}
    assert _extract(reply) == SAD_DOCUMENT


def test_plain_text_markdown_reply_is_returned_as_the_document():
    assert _extract({"message": SAD_DOCUMENT}) == SAD_DOCUMENT


def test_plain_sentence_is_not_mistaken_for_a_document():
    assert _extract({"message": "Done."}) is None


def test_empty_document_is_not_returned():
    assert _extract({"solution_architecture_document": "   "}) is None
    assert _extract({}) is None


def test_json_fragment_inside_markdown_does_not_hide_the_document():
    text = f"{SAD_DOCUMENT}\n\nThe ports are [1, 2]."
    assert _extract({"message": text}) == text.strip()


def test_depth_limit_stops_a_deeply_nested_reply():
    reply: dict = {"solution_architecture_document": SAD_DOCUMENT}
    for _ in range(io._MAX_DEPTH + 5):  # noqa: SLF001 - the limit is the thing under test
        reply = {"wrap": reply}
    assert _extract(reply) is None


def test_data_model_document_is_found_under_its_key_and_passes_the_check():
    reply = {"message": json.dumps({"data_model_document": ER_DOCUMENT})}
    found = _extract(reply, dts.DATA_MODEL)
    assert found == ER_DOCUMENT.strip()
    assert dts.DATA_MODEL.problem(found) is None


def test_data_model_reply_without_an_er_diagram_is_refused():
    reply = {"data_model_document": "# Data Model\n\nSome **text** but no diagram."}
    found = _extract(reply, dts.DATA_MODEL)
    assert found is not None  # it is markdown, so it is found ...
    assert dts.DATA_MODEL.problem(found) == "The agent's reply does not contain a Mermaid ER diagram. Please retry."


def test_solution_architecture_has_no_content_check():
    assert dts.SOLUTION_ARCHITECTURE.problem(SAD_DOCUMENT) is None


# --- Request to Agent5i --------------------------------------------------------------------------


class _FakeResponse:
    def __init__(self, body: bytes) -> None:
        self._body = body

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def read(self) -> bytes:
        return self._body


@pytest.fixture
def agent_settings(monkeypatch, tmp_path):
    settings = SimpleNamespace(
        agent5i_webhook_url="https://agent5i.example.test/webhook/",
        agent5i_username="shared-user",
        agent5i_password="shared-pass",
        agent5i_source_input_name="source_files",
        sad_agent_name="Solution Architecture Agent",
        sad_agent5i_username="",
        sad_agent5i_password="",
        sad_timeout_seconds=300,
        data_model_agent_name="Data Model Agent",
        data_model_agent5i_username="",
        data_model_agent5i_password="",
        data_model_timeout_seconds=300,
    )
    monkeypatch.setattr(agent_client, "get_settings", lambda: settings)
    monkeypatch.setattr(agent_client, "DOCUMENT_LOGS", tmp_path)
    return settings


def _capture_request(monkeypatch, body: bytes):
    sent = {}

    def fake_urlopen(request, timeout):
        sent["url"] = request.full_url
        sent["body"] = json.loads(request.data.decode("utf-8"))
        sent["timeout"] = timeout
        return _FakeResponse(body)

    monkeypatch.setattr(agent_client, "urlopen", fake_urlopen)
    return sent


def _call(dt, chunks=None):
    settings = agent_client.get_settings()
    chunks = chunks if chunks is not None else io.build_source_chunks("P", [_answer("TEC-01", "A")])
    return agent_client.call_document_agent(dt.agent(settings), chunks, log_folder=dt.slug.replace("-", "_"))


def test_solution_architecture_request_uses_its_agent_name_and_timeout(monkeypatch, agent_settings):
    sent = _capture_request(monkeypatch, json.dumps({"solution_architecture_document": SAD_DOCUMENT}).encode())
    chunks = io.build_source_chunks("Pilot", [_answer("TEC-01", "Answer")])

    reply = _call(dts.SOLUTION_ARCHITECTURE, chunks)

    assert sent["url"] == "https://agent5i.example.test/webhook/"
    assert sent["timeout"] == 300
    assert sent["body"]["name"] == "Solution Architecture Agent"
    assert sent["body"]["username"] == "shared-user"
    assert "source_files" not in sent["body"]
    assert json.loads(sent["body"]["source_chunks"]) == chunks
    assert reply == {"solution_architecture_document": SAD_DOCUMENT}


def test_data_model_request_uses_the_data_model_agent(monkeypatch, agent_settings):
    sent = _capture_request(monkeypatch, b"{}")
    _call(dts.DATA_MODEL)
    assert sent["body"]["name"] == "Data Model Agent"
    assert "source_chunks" in sent["body"]


def test_dedicated_login_overrides_the_shared_one(monkeypatch, agent_settings):
    agent_settings.data_model_agent5i_username = "dm-user"
    agent_settings.data_model_agent5i_password = "dm-pass"
    sent = _capture_request(monkeypatch, b"{}")
    _call(dts.DATA_MODEL)
    assert sent["body"]["username"] == "dm-user"
    assert sent["body"]["password"] == "dm-pass"


def test_plain_text_reply_is_wrapped_as_the_message(monkeypatch, agent_settings):
    _capture_request(monkeypatch, SAD_DOCUMENT.encode("utf-8"))
    reply = _call(dts.SOLUTION_ARCHITECTURE)
    assert reply == {"message": SAD_DOCUMENT}
    assert _extract(reply) == SAD_DOCUMENT


def test_http_error_is_reported_without_the_body(monkeypatch, agent_settings):
    def fake_urlopen(request, timeout):
        raise HTTPError(request.full_url, 503, "Unavailable", {}, None)

    monkeypatch.setattr(agent_client, "urlopen", fake_urlopen)
    with pytest.raises(agent_client.AgentHttpError) as info:
        _call(dts.SOLUTION_ARCHITECTURE)
    assert str(info.value) == "Agent5i returned HTTP 503."


def test_timeout_is_reported(monkeypatch, agent_settings):
    def fake_urlopen(request, timeout):
        raise TimeoutError()

    monkeypatch.setattr(agent_client, "urlopen", fake_urlopen)
    with pytest.raises(agent_client.AgentTimeoutError):
        _call(dts.DATA_MODEL)


# --- Status view ---------------------------------------------------------------------------------


def _project():
    return SimpleNamespace(id=7)


def _row(**fields):
    base = dict(
        status=docs.GENERATED, version=1, content_md=SAD_DOCUMENT, error_message=None, started_at=None,
        generated_at=None, approved_at=None, context_source_id=None, context_added_version=None,
        source_chunk_count=3,
    )
    base.update(fields)
    return SimpleNamespace(**base)


def _view(row, approved=2, dt=dts.SOLUTION_ARCHITECTURE):
    # The database session is unused when the row has no context source.
    return docs._view(None, _project(), dt, row, approved)  # noqa: SLF001


def test_missing_document_is_not_started():
    view = _view(None, approved=0)
    assert view["status"] == docs.NOT_STARTED
    assert view["content"] is None and view["version"] == 0
    assert view["documentType"] == "solution-architecture"


def test_generated_draft_and_approved_show_their_status():
    assert _view(_row(status=docs.GENERATED))["status"] == docs.GENERATED
    assert _view(_row(status=docs.DRAFT))["status"] == docs.DRAFT
    assert _view(_row(status=docs.APPROVED))["status"] == docs.APPROVED


def test_a_run_that_never_finished_is_shown_as_failed(agent_settings, monkeypatch):
    monkeypatch.setattr(docs, "get_settings", lambda: agent_settings)
    stale = utc_now() - timedelta(seconds=300) - docs.STALE_MARGIN - timedelta(minutes=1)
    view = _view(_row(status=docs.GENERATING, content_md=None, started_at=stale), approved=1)
    assert view["status"] == docs.GENERATION_FAILED
    assert view["errorMessage"] == docs.TIMED_OUT_MESSAGE


def test_a_run_in_progress_is_shown_as_generating(agent_settings, monkeypatch):
    monkeypatch.setattr(docs, "get_settings", lambda: agent_settings)
    view = _view(_row(status=docs.GENERATING, content_md=None, started_at=utc_now()), approved=1)
    assert view["status"] == docs.GENERATING
    assert view["errorMessage"] is None


def test_failed_run_carries_its_message():
    view = _view(_row(status=docs.GENERATION_FAILED, error_message="Agent5i returned HTTP 500."), approved=1)
    assert view["status"] == docs.GENERATION_FAILED
    assert view["errorMessage"] == "Agent5i returned HTTP 500."


def test_stale_timeout_is_longer_than_the_document_agent_timeout(agent_settings, monkeypatch):
    monkeypatch.setattr(docs, "get_settings", lambda: agent_settings)
    assert docs._stale_after(dts.DATA_MODEL) > timedelta(seconds=300)  # noqa: SLF001


# --- Downloads -----------------------------------------------------------------------------------


def test_mermaid_blocks_become_source_text_in_word_and_pdf_layouts():
    blocks = document_export.markdown_blocks(ER_DOCUMENT)
    texts = [b[1] for b in blocks if b[0] == "para"]
    assert document_export.DIAGRAM_NOTE in texts
    assert "erDiagram" in texts
    assert not any("```" in str(b) for b in blocks)


def test_markdown_export_is_the_saved_text_as_utf8():
    assert document_export.to_markdown(SAD_DOCUMENT) == SAD_DOCUMENT.encode("utf-8")
