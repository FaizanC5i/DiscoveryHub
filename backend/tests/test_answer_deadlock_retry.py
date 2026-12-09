"""The save of an agent reply is retried when SQL Server picks it as the deadlock victim (error 1205)."""

from unittest.mock import MagicMock

import pytest
from sqlalchemy.exc import DBAPIError

from app.services.answers import answer_pipeline as pipeline


def _deadlock() -> DBAPIError:
    return DBAPIError("INSERT ...", {}, Exception("('40001', '[SQL Server] deadlock victim (1205)')"))


def test_a_deadlocked_save_is_rolled_back_and_retried(monkeypatch):
    calls = []
    outcome = object()

    def fake_store(db, project_id, run_id, sent, result, raw_text):
        calls.append(run_id)
        if len(calls) == 1:
            raise _deadlock()
        return outcome

    monkeypatch.setattr(pipeline, "_store", fake_store)
    monkeypatch.setattr(pipeline.time, "sleep", lambda _s: None)
    db = MagicMock()

    assert pipeline._store_with_deadlock_retry(db, 1, 7, [], None, "{}") is outcome
    assert len(calls) == 2
    db.rollback.assert_called_once()


def test_retries_stop_at_the_attempt_limit(monkeypatch):
    calls = []

    def always_deadlock(*_args):
        calls.append(1)
        raise _deadlock()

    monkeypatch.setattr(pipeline, "_store", always_deadlock)
    monkeypatch.setattr(pipeline.time, "sleep", lambda _s: None)
    db = MagicMock()

    with pytest.raises(DBAPIError):
        pipeline._store_with_deadlock_retry(db, 1, 7, [], None, "{}")
    assert len(calls) == pipeline.DEADLOCK_ATTEMPTS


def test_other_database_errors_are_not_retried(monkeypatch):
    calls = []

    def broken(*_args):
        calls.append(1)
        raise DBAPIError("INSERT ...", {}, Exception("(2627) duplicate key"))

    monkeypatch.setattr(pipeline, "_store", broken)
    db = MagicMock()

    with pytest.raises(DBAPIError):
        pipeline._store_with_deadlock_retry(db, 1, 7, [], None, "{}")
    assert len(calls) == 1
    db.rollback.assert_not_called()
