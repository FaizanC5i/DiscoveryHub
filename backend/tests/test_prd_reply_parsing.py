"""
Reading the PRD agent's reply. Two faults were found on a real reply (logs/prd_agent_replies):
the agent writes \\' inside JSON strings, which JSON rejects, so the whole sections array was lost;
and the fallback then took section-shaped items from the echoed request (existing answers), which
must never become the new text. These tests pin both fixes. Pure: no database, no network.
"""

import json

from app.services import prd_agent_io as io
from app.services.agent_reply import _repair_json_text

NUMBERS = {1: "sec1", 2: "sec2"}


def test_escaped_apostrophe_is_read_as_a_plain_apostrophe():
    # Written the way the agent wrote it: backslash before the apostrophe, invalid in strict JSON.
    text = '{"sections":[{"section_id":1,"proposed_answer":"The participant\\\'s time zone applies.","missing_information":[],"clarification_questions":[]}]}'
    out = io.normalize_reply({"message": text}, NUMBERS)
    assert out["sec1"]["content"] == "The participant's time zone applies."
    assert out["sec1"]["status"] == "complete"


def test_every_section_survives_when_one_has_an_apostrophe_escape():
    sections = [
        {"section_id": 1, "proposed_answer": "First.", "missing_information": [], "clarification_questions": []},
        {"section_id": 2, "proposed_answer": "Second\\'s text.", "missing_information": [], "clarification_questions": []},
    ]
    text = json.dumps({"sections": sections}).replace("\\\\'", "\\'")
    out = io.normalize_reply({"message": text}, NUMBERS)
    assert set(out) == {"sec1", "sec2"}
    assert out["sec2"]["content"] == "Second's text."


def test_echoed_existing_answers_never_become_new_text():
    # No sections array; the request echo carries an old answer as a section item (current_answer only).
    reply = {
        "echo": [{"section_id": 2, "current_answer": "OLD ANSWER", "missing_information": []}],
        "output": {"section_id": 1, "proposed_answer": "NEW ANSWER", "missing_information": []},
    }
    out = io.normalize_reply(reply, NUMBERS)
    assert out["sec1"]["content"] == "NEW ANSWER"
    assert "sec2" not in out


def test_langchain_message_repr_is_decoded_so_markdown_has_real_line_breaks():
    # The agent's JSON, as the agent wrote it: \n is a JSON escape for a line break.
    agent_json = (
        '{"sections":[{"section_id":1,"proposed_answer":"### Phasing\\n\\n| Phase | Scope |\\n|---|---|\\n'
        '| MVP | The participant\'s entry |","missing_information":[],"clarification_questions":[]}]}'
    )
    # LangChain stores it as the Python repr of the message: content='...' additional_kwargs=...
    message = f"content={agent_json!r} additional_kwargs={{}} response_metadata={{}} id='run-1'"
    out = io.normalize_reply({"messages": [message]}, NUMBERS)
    assert out["sec1"]["content"] == "### Phasing\n\n| Phase | Scope |\n|---|---|\n| MVP | The participant's entry |"
    assert "\\n" not in out["sec1"]["content"]


def test_request_carries_every_brd_section_as_input():
    brd_sections = [
        {"section_key": "scope", "title": "Scope", "status": "APPROVED", "content": "In scope: booking."},
        {"section_key": "goals", "title": "Goals", "status": "PENDING_REVIEW", "content": "Reduce no-shows."},
    ]
    payload = io.build_payload(
        io.ACTION_GENERATE, [], [], [], [], project_id=1, run_id=2, brd_sections=brd_sections,
    )
    assert payload["brd_sections"] == brd_sections
    assert "brd_sections" in payload["instructions"]


def test_request_has_an_empty_brd_list_when_none_is_given():
    payload = io.build_payload(io.ACTION_GENERATE, [], [], [], [], project_id=1, run_id=2)
    assert payload["brd_sections"] == []


def test_escaped_backslash_before_an_apostrophe_is_left_alone():
    # \\' is a literal backslash followed by a quote in valid JSON; it must not be rewritten.
    assert _repair_json_text('"a\\\\\'b"') == '"a\\\\\'b"'
    assert _repair_json_text('"participant\\\'s"') == '"participant\'s"'
