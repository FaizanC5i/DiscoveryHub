# tests/conftest.py
import uuid
from collections.abc import Callable, Iterator
from dataclasses import dataclass

import pytest
from fastapi.testclient import TestClient

from app.core.cookies import ACCESS_COOKIE
from app.db.models import User
from app.db.session import get_session_factory
from app.main import app
from app.services import auth_service

PASSWORD = "Passw0rd1"


@dataclass
class SignedInUser:
    id: int
    client: TestClient


@pytest.fixture
def make_user() -> Iterator[Callable[[str], SignedInUser]]:
    created_ids: list[int] = []
    sessions = get_session_factory()

    def _make(label: str) -> SignedInUser:
        email = f"test-{label}-{uuid.uuid4().hex[:10]}@example.com"
        with sessions() as db:
            user = auth_service.sign_up(db, f"Test {label}", email, PASSWORD)
            session = auth_service.issue_session(db, user)
            user_id = user.id
        created_ids.append(user_id)

        client = TestClient(app)
        client.cookies.set(ACCESS_COOKIE, session.access_token)
        return SignedInUser(id=user_id, client=client)

    yield _make

    with sessions() as db:
        for user_id in created_ids:
            user = db.get(User, user_id)
            if user is not None:
                db.delete(user)
        db.commit()


@pytest.fixture(autouse=True)
def no_background_mapping(monkeypatch):
    """
    Keep the real Helper Agent, and the real User/Tech Discovery agents it auto-triggers, out of
    every test. Mapping tests call run_mapping_job directly, which (via
    chunk_mapping_service._start_discovery_if_ready) would otherwise start a real background
    thread calling the live Agent5i webhook once mapping succeeds. Tests that exercise that
    auto-start logic itself (test_auto_discovery.py) mock threading.Thread, so run_in_background
    is never actually invoked there and this patch does not affect them. Tests that exercise the
    discovery pipeline itself (test_answer_flow.py, test_tech_agent_flow.py) call execute_run /
    approve_proposal directly, bypassing run_in_background entirely, so they are unaffected too.
    """
    from app.services import chunk_mapping_service
    from app.services.answers import answer_pipeline

    monkeypatch.setattr(chunk_mapping_service, "enqueue_chunk_mapping", lambda background, chunk_ids: None)
    monkeypatch.setattr(answer_pipeline, "run_in_background", lambda *args, **kwargs: None)

