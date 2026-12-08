"""
Unit tests for how call_user_agent picks its name, request prefix and timeout from an AgentSpec.
No database or real network: urllib.request.urlopen is monkeypatched.

Run from backend/: python -m pytest -q tests/test_agent_spec_dispatch.py
"""

import json
from dataclasses import dataclass

from app.services.answers import user_agent
from app.services.answers.agent_specs import DATA_SPEC, TECH_SPEC, USER_SPEC


@dataclass
class FakeSettings:
    agent5i_webhook_url: str = "https://agent5i.example.com/webhook"
    agent5i_username: str = "test-user"
    agent5i_password: str = "test-pass"
    agent5i_source_input_name: str = "source_files"
    agent5i_user_agent_name: str = "User Discovery Agent"
    agent5i_tech_agent_name: str = "Tech Discovery"
    agent5i_data_agent_name: str = "Data Discovery Agent"
    user_agent_timeout_seconds: int = 300
    tech_agent_timeout_seconds: int = 240
    data_agent_timeout_seconds: int = 260


class FakeReply:
    def __init__(self, body: bytes):
        self._body = body

    def read(self) -> bytes:
        return self._body

    def __enter__(self):
        return self

    def __exit__(self, *exc_info) -> bool:
        return False


def _patch_urlopen(monkeypatch, captured: dict):
    def fake_urlopen(request, timeout):
        captured["body"] = json.loads(request.data.decode("utf-8"))
        captured["timeout"] = timeout
        return FakeReply(json.dumps({"success": True, "message": "{}"}).encode("utf-8"))

    monkeypatch.setattr(user_agent.urllib.request, "urlopen", fake_urlopen)


def test_call_user_agent_defaults_to_user_spec(monkeypatch):
    monkeypatch.setattr(user_agent, "get_settings", lambda: FakeSettings())
    captured: dict = {}
    _patch_urlopen(monkeypatch, captured)

    user_agent.call_user_agent({"project_id": 1})

    assert captured["body"]["name"] == "User Discovery Agent"
    assert captured["body"]["source_files"].startswith("USER DISCOVERY REQUEST\n")
    assert captured["timeout"] == 300


def test_call_user_agent_uses_tech_spec_name_prefix_and_timeout(monkeypatch):
    monkeypatch.setattr(user_agent, "get_settings", lambda: FakeSettings())
    captured: dict = {}
    _patch_urlopen(monkeypatch, captured)

    user_agent.call_user_agent({"project_id": 1}, spec=TECH_SPEC)

    assert captured["body"]["name"] == "Tech Discovery"
    assert captured["body"]["source_files"].startswith("TECH DISCOVERY REQUEST\n")
    assert captured["timeout"] == 240


def test_call_user_agent_uses_data_spec_name_prefix_and_timeout(monkeypatch):
    monkeypatch.setattr(user_agent, "get_settings", lambda: FakeSettings())
    captured: dict = {}
    _patch_urlopen(monkeypatch, captured)

    user_agent.call_user_agent({"project_id": 1}, spec=DATA_SPEC)

    assert captured["body"]["name"] == "Data Discovery Agent"
    assert captured["body"]["source_files"].startswith("DATA DISCOVERY REQUEST\n")
    assert captured["timeout"] == 260


def test_user_and_tech_specs_do_not_share_identity():
    assert USER_SPEC.pillar_code != TECH_SPEC.pillar_code
    assert USER_SPEC.db_agent_code != TECH_SPEC.db_agent_code
    assert USER_SPEC.lock_key != TECH_SPEC.lock_key
    assert USER_SPEC.request_prefix != TECH_SPEC.request_prefix


def test_all_three_specs_do_not_share_identity():
    specs = [USER_SPEC, TECH_SPEC, DATA_SPEC]
    assert len({s.pillar_code for s in specs}) == 3
    assert len({s.db_agent_code for s in specs}) == 3
    assert len({s.lock_key for s in specs}) == 3
    assert len({s.request_prefix for s in specs}) == 3
