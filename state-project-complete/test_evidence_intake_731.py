"""#731 / DEC-036: a note is always saved when analysis can't run, and resubmits are duplicate-safe.

Covers POST /api/evidence, /api/evidence/upload, /api/baseline/evidence and /api/baseline/evidence/upload:
- no model provider (no key): the row is stored and marked failed, the 503 carries evidence_id, and no
  response contains configuration text such as "ANTHROPIC_API_KEY is required";
- State's daily spend cap: the note is saved and the 429 carries evidence_id and the budget message;
- idempotency keys: the same key returns the first Evidence (one row), different keys insert two rows, a
  keyless submission behaves as before, and keys are scoped per project.

No model is called. Every test runs on SQLite and, when STATE_TEST_POSTGRES_URL is set, on its own Postgres
schema (CI runs postgres:16).
"""
from __future__ import annotations

import os
import socket
import tempfile
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import api
import evidence_intake
from db import connect
from fake_provider_integrated import FakeProviderIntegrated
from spend_guard import AI_BUDGET_MESSAGE
from test_project_isolation import db  # noqa: F401  (pytest fixture: sqlite and postgres)

PLAIN = evidence_intake.ANALYSIS_FAILED_MESSAGE


@pytest.fixture(autouse=True)
def _no_network_no_keys(monkeypatch):
    def refuse(*_args, **_kwargs):
        raise AssertionError("network attempted")

    monkeypatch.setattr(socket.socket, "connect", refuse)
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.delenv("STATE_DAILY_MODEL_SPEND_CAP_USD", raising=False)


@pytest.fixture(params=["sqlite", "postgres"])
def db_url(request):
    if request.param == "sqlite":
        with tempfile.TemporaryDirectory() as tempdir:
            yield "sqlite://" + str(Path(tempdir) / "state.db")
        return
    url = os.getenv("STATE_TEST_POSTGRES_URL")
    if not url:
        pytest.skip("Isolated PostgreSQL service runs in CI")
    pytest.importorskip("psycopg2")
    schema = "test_intake731_" + uuid.uuid4().hex
    with connect(url) as admin:
        admin.execute(f"CREATE SCHEMA {schema}")
        admin.commit()
    separator = "&" if "?" in url else "?"
    try:
        yield f"{url}{separator}options=-csearch_path%3D{schema}"
    finally:
        with connect(url) as admin:
            admin.execute(f"DROP SCHEMA {schema} CASCADE")
            admin.commit()


def _client(db_url, provider=None):
    app = api.create_app(api.Settings(database_url=db_url, provider="anthropic", cors_origins=[]), provider=provider)
    return TestClient(app)


def _rows(db_url, project_id="northstar"):
    with connect(db_url) as connection:
        return [dict(row) for row in connection.execute(
            "SELECT id, processing_status, idempotency_key FROM evidence WHERE project_id=? ORDER BY submitted_at, id",
            (project_id,),
        ).fetchall()]


def _evidence_row(db_url, evidence_id):
    with connect(db_url) as connection:
        row = connection.execute(
            "SELECT processing_status FROM evidence WHERE id=?", (evidence_id,)
        ).fetchone()
        records = connection.execute(
            "SELECT processing_status, error_code FROM interpretation_records WHERE evidence_id=?", (evidence_id,)
        ).fetchall()
        return (row["processing_status"] if row else None), [dict(r) for r in records]


def _cap(db_url):
    with connect(db_url) as connection:
        connection.execute(
            "INSERT INTO model_call_metrics(id, project_id, operation, provider, model_identifier, duration_ms, "
            "input_tokens, output_tokens) VALUES ('cap731', 'northstar', 'ask', 'anthropic', 'claude-opus-5-5', 1, 0, ?)",
            (3_000_000,),  # $60 of Opus output, over the $50 default cap
        )
        connection.commit()


def _new_project(client):
    created = client.post("/api/projects", json={"name": "Intake 731"})
    assert created.status_code == 200, created.text
    return created.json()["id"]


def _assert_saved_not_analyzed(response, db_url, *, status=503, message=PLAIN):
    assert response.status_code == status, response.text
    assert "API_KEY" not in response.text and "is required" not in response.text
    detail = response.json()["detail"]
    assert detail["evidence_id"]
    assert detail["error_details"]["error_message"] == message
    status_value, records = _evidence_row(db_url, detail["evidence_id"])
    assert status_value == "failed"
    assert records == [{"processing_status": "failed", "error_code": "provider_error"}]
    return detail["evidence_id"]


# --- no provider (no key) ----------------------------------------------------------------------------------------


def test_no_key_evidence_is_saved_marked_failed_and_never_shows_config_text(db_url):
    with _client(db_url) as client:
        response = client.post("/api/evidence", json={"content": "Launch moved to May.", "source_type": "manual_note"})
        evidence_id = _assert_saved_not_analyzed(response, db_url)
        assert [row["id"] for row in _rows(db_url)] == [evidence_id]
        # Retry still cannot run; it answers plainly and keeps the same row (no automatic retry, DEC-009).
        retry = client.post(f"/api/evidence/{evidence_id}/reanalyze")
        assert retry.status_code == 503
        assert "API_KEY" not in retry.text
        assert retry.json()["detail"]["evidence_id"] == evidence_id
        assert len(_rows(db_url)) == 1


def test_no_key_upload_is_saved_marked_failed(db_url):
    with _client(db_url) as client:
        response = client.post(
            "/api/evidence/upload", files={"file": ("update.md", b"# Update\nLaunch moved to May.", "text/markdown")}
        )
        _assert_saved_not_analyzed(response, db_url)
        assert len(_rows(db_url)) == 1


def test_no_key_baseline_evidence_is_saved_marked_failed_instead_of_a_bare_500(db_url):
    with _client(db_url) as client:
        project_id = _new_project(client)
        headers = {"X-State-Project-Id": project_id}
        response = client.post("/api/baseline/evidence", json={"content": "The pilot starts in May."}, headers=headers)
        _assert_saved_not_analyzed(response, db_url)
        upload = client.post(
            "/api/baseline/evidence/upload", files={"file": ("brief.txt", b"The pilot has two teams.", "text/plain")},
            headers=headers,
        )
        _assert_saved_not_analyzed(upload, db_url)
        assert len(_rows(db_url, project_id)) == 2
        draft = client.get("/api/baseline/draft", headers=headers).json()
        assert draft["counts"]["processing_evidence"] == 0  # failed, not stuck "Analyzing"


# --- daily spend cap ---------------------------------------------------------------------------------------------


def test_daily_cap_saves_the_note_with_evidence_id_on_every_intake_route(db_url):
    with _client(db_url, provider=FakeProviderIntegrated()) as client:
        _cap(db_url)
        response = client.post("/api/evidence", json={"content": "Budget moved.", "source_type": "manual_note"})
        _assert_saved_not_analyzed(response, db_url, status=429, message=AI_BUDGET_MESSAGE)
        assert response.json()["detail"]["code"] == "daily_spend_cap"
        upload = client.post("/api/evidence/upload", files={"file": ("u.txt", b"Budget moved again.", "text/plain")})
        _assert_saved_not_analyzed(upload, db_url, status=429, message=AI_BUDGET_MESSAGE)
        assert len(_rows(db_url)) == 2
        project_id = _new_project(client)
        baseline = client.post("/api/baseline/evidence", json={"content": "Pilot facts."},
                               headers={"X-State-Project-Id": project_id})
        _assert_saved_not_analyzed(baseline, db_url, status=429, message=AI_BUDGET_MESSAGE)
        # Retry on a capped day is still refused before any model work (the middleware still guards it).
        retry = client.post(f"/api/evidence/{response.json()['detail']['evidence_id']}/reanalyze")
        assert retry.status_code == 429


# --- idempotency -------------------------------------------------------------------------------------------------


def test_same_key_twice_returns_the_first_evidence_and_inserts_one_row(db_url):
    with _client(db_url, provider=FakeProviderIntegrated()) as client:
        body = {"content": "The launch moved to May.", "source_type": "manual_note", "idempotency_key": "k-731-a"}
        first = client.post("/api/evidence", json=body)
        assert first.status_code == 201, first.text
        second = client.post("/api/evidence", json=body)
        assert second.status_code == 200, second.text
        assert second.json()["evidence_id"] == first.json()["evidence_id"]
        assert second.json()["processing_status"] == first.json()["processing_status"] == "succeeded"
        assert second.json()["idempotent_replay"] is True
        assert [r["id"] for r in second.json()["reviews"]] == [r["id"] for r in first.json()["reviews"]]
        assert len(_rows(db_url)) == 1


def test_different_keys_and_keyless_submissions_insert_separate_rows(db_url):
    with _client(db_url, provider=FakeProviderIntegrated()) as client:
        content = {"content": "Same words.", "source_type": "manual_note"}
        assert client.post("/api/evidence", json={**content, "idempotency_key": "k1"}).status_code == 201
        assert client.post("/api/evidence", json={**content, "idempotency_key": "k2"}).status_code == 201
        assert client.post("/api/evidence", json=content).status_code == 201
        assert client.post("/api/evidence", json=content).status_code == 201
        assert len(_rows(db_url)) == 4


def test_resubmitting_after_a_failed_analysis_returns_the_saved_row_without_reanalyzing(db_url):
    with _client(db_url) as client:
        body = {"content": "Pricing changed.", "source_type": "manual_note", "idempotency_key": "k-failed"}
        first = client.post("/api/evidence", json=body)
        evidence_id = _assert_saved_not_analyzed(first, db_url)
        second = client.post("/api/evidence", json=body)
        assert second.status_code == 503
        assert second.json()["detail"]["evidence_id"] == evidence_id
        assert "API_KEY" not in second.text
        _status, records = _evidence_row(db_url, evidence_id)
        assert len(records) == 1  # the replay did not analyze (or fail) a second time
        assert len(_rows(db_url)) == 1


def test_upload_and_baseline_routes_honour_the_key(db_url):
    with _client(db_url, provider=FakeProviderIntegrated()) as client:
        files = lambda: {"file": ("u.txt", b"The pilot moved.", "text/plain")}  # noqa: E731
        first = client.post("/api/evidence/upload", files=files(), data={"idempotency_key": "up-1"})
        second = client.post("/api/evidence/upload", files=files(), data={"idempotency_key": "up-1"})
        assert first.status_code == 201 and second.status_code == 200, second.text
        assert first.json()["evidence_id"] == second.json()["evidence_id"]
        assert len(_rows(db_url)) == 1

        project_id = _new_project(client)
        headers = {"X-State-Project-Id": project_id}
        body = {"content": "Pilot starts in May.", "idempotency_key": "base-1"}
        a = client.post("/api/baseline/evidence", json=body, headers=headers)
        b = client.post("/api/baseline/evidence", json=body, headers=headers)
        assert a.status_code == 202 and b.status_code == 200, b.text
        assert a.json()["evidence_id"] == b.json()["evidence_id"]
        assert b.json()["idempotent_replay"] is True
        c = client.post("/api/baseline/evidence/upload", files=files(), data={"idempotency_key": "base-up"}, headers=headers)
        d = client.post("/api/baseline/evidence/upload", files=files(), data={"idempotency_key": "base-up"}, headers=headers)
        assert c.status_code == 202 and d.status_code == 200
        assert c.json()["evidence_id"] == d.json()["evidence_id"]
        assert len(_rows(db_url, project_id)) == 2


def test_keys_are_scoped_per_project(db_url):
    with _client(db_url, provider=FakeProviderIntegrated()) as client:
        project_id = _new_project(client)
        body = {"content": "Shared words.", "source_type": "manual_note", "idempotency_key": "shared-key"}
        northstar = client.post("/api/evidence", json=body, headers={"X-State-Project-Id": "northstar"})
        other = client.post("/api/evidence", json=body, headers={"X-State-Project-Id": project_id})
        assert northstar.status_code == 201, northstar.text
        assert other.status_code == 201, other.text
        assert northstar.json()["evidence_id"] != other.json()["evidence_id"]


def test_a_racing_duplicate_key_returns_the_winner_and_leaves_the_connection_usable(db, monkeypatch):  # noqa: F811
    """The unique index refuses a second INSERT that raced past the lookup; on Postgres the failed statement
    must be rolled back before the winner is read (CLAUDE.md, Sept 14 incident)."""
    first_id, created = evidence_intake.store_evidence(
        db, project_id="northstar", content="First.", source_type="manual_note", source_name=None,
        idempotency_key="race-key",
    )
    assert created
    real_find = evidence_intake.find_evidence_by_key
    calls = {"n": 0}

    def miss_once(connection, project_id, key):
        calls["n"] += 1
        return None if calls["n"] == 1 else real_find(connection, project_id, key)

    monkeypatch.setattr(evidence_intake, "find_evidence_by_key", miss_once)
    second_id, created_again = evidence_intake.store_evidence(
        db, project_id="northstar", content="Second.", source_type="manual_note", source_name=None,
        idempotency_key="race-key",
    )
    assert (second_id, created_again) == (first_id, False)
    count = db.execute("SELECT COUNT(*) FROM evidence WHERE idempotency_key='race-key'").fetchone()[0]
    assert count == 1
