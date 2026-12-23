"""#476: Ask's "today" is the asker's local day, not the server's UTC day.

Cowork, Oct 9 at 5:40 pm PDT (00:40 UTC Oct 10): Ask said "Project changes made today
(2026-10-10)". The browser now sends its local date as client_date; the server uses it
only within a day of its own date. No model calls (fake provider).

The server's "today" is pinned for every test here (#630): the test and the server each called TODAY,
so a run that crossed midnight compared two different days.
"""
from __future__ import annotations

from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

import ask_service
from api import Settings, create_app
from ask_service import ask_today
from test_ask_r9 import FakeAskProvider


TODAY = date(2026, 3, 15)  # far from the real date, so a pin that did not apply would fail
# A question the model answers. These tests used "What changed today?", which software answers by date since D-04
# (Dec 23); test_the_software_answer_uses_the_askers_day_too below keeps that question covered.
MODEL_QUESTION = "What is due today?"


class _PinnedDate(date):
    @classmethod
    def today(cls):
        return TODAY


@pytest.fixture(autouse=True)
def _pinned_today(monkeypatch):
    monkeypatch.setattr(ask_service, "date", _PinnedDate)


def _client(tmp_path):
    provider = FakeAskProvider()
    settings = Settings(database_path=str(tmp_path / "date.db"), cors_origins=[], demo_bootstrap=True)
    return provider, TestClient(create_app(settings, provider=None, ask_provider=provider))


def test_a_client_date_within_a_day_is_used():
    server = TODAY
    assert ask_today(server - timedelta(days=1)) == server - timedelta(days=1)
    assert ask_today(server + timedelta(days=1)) == server + timedelta(days=1)


def test_a_far_off_or_missing_client_date_falls_back_to_the_server():
    server = TODAY
    assert ask_today(server - timedelta(days=5)) == server
    assert ask_today(None) == server


def test_the_prompt_states_the_askers_day(tmp_path):
    provider, client = _client(tmp_path)
    yesterday = TODAY - timedelta(days=1)
    with client:
        response = client.post("/api/ask", json={"query": MODEL_QUESTION, "client_date": yesterday.isoformat()})
        assert response.status_code == 200
    prompts = "\n".join(prompt for _kind, prompt in provider.prompts)
    assert f"Today's date is {yesterday.isoformat()}" in prompts
    assert f"Today's date is {TODAY.isoformat()}" not in prompts


def test_a_request_without_client_date_still_works(tmp_path):
    provider, client = _client(tmp_path)
    with client:
        response = client.post("/api/ask", json={"query": MODEL_QUESTION})
        assert response.status_code == 200
    assert f"Today's date is {TODAY.isoformat()}" in "\n".join(prompt for _kind, prompt in provider.prompts)


def test_the_cache_keys_on_the_askers_day(tmp_path):
    provider, client = _client(tmp_path)
    today, yesterday = TODAY, TODAY - timedelta(days=1)
    with client:
        q = {"query": MODEL_QUESTION}
        assert client.post("/api/ask", json={**q, "client_date": yesterday.isoformat()}).status_code == 200
        calls = len(provider.prompts)
        client.post("/api/ask", json={**q, "client_date": today.isoformat()})
        assert len(provider.prompts) > calls, "a different day must not reuse the cached answer"


def test_the_stream_endpoint_accepts_client_date(tmp_path):
    provider, client = _client(tmp_path)
    yesterday = TODAY - timedelta(days=1)
    with client:
        response = client.post("/api/ask/stream", json={"query": MODEL_QUESTION, "client_date": yesterday.isoformat()})
        assert response.status_code == 200
        assert "event: final" in response.text


def test_the_software_answer_uses_the_askers_day_too(tmp_path):
    # D-04 (Dec 23): "What changed today?" is answered by software from History by date, and "today" is the asker's day.
    provider, client = _client(tmp_path)
    yesterday = TODAY - timedelta(days=1)
    with client:
        asked = client.post("/api/ask", json={"query": "What changed today?", "client_date": yesterday.isoformat()}).json()
        unsent = client.post("/api/ask", json={"query": "What changed today?"}).json()
    assert provider.prompts == [], "software answers this; the model is not called"
    assert asked["timing"]["pipeline"] == unsent["timing"]["pipeline"] == "software_changes_window"
    assert asked["answer"]["claims"][0]["text"] == "No accepted change to Current State today (March 14)."
    assert unsent["answer"]["claims"][0]["text"] == "No accepted change to Current State today (March 15)."
