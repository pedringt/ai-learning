"""Dec 21 QA, D-02: the demo's "needs re-check" set must stay the designed one however long the site is left alone.

The seed used to store each demo item's confirmation date once, counted back from the moment of seeding. The items
meant to look recent (3 to 28 days) then aged for real: five weeks after the last reset production showed 8 flagged
items instead of 2, heading for all 25. The designed ages now apply when Current State is read
(state_confirmations.annotate_state_items), so an untouched seeded item is always its designed number of days old.

What must hold, on SQLite and Postgres:
- with the clock moved 30, 90 and 365 days on, and no restart, reset or write, the flagged set is the designed one,
  and the API and Ask's software re-check answer agree;
- an item a person confirmed or changed has a real date and ages like any other (it is never rewound);
- a project a person created is unaffected;
- a database the old seed already stamped (production's) is handed over to the new rule at startup, without touching
  a date a person set.
No model calls.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

import seed_demo
import state_confirmations
from api import Settings, create_app
from db import connect
from test_area_identity import db_url  # noqa: F401  (SQLite + Postgres database URL fixture)
from test_ask_software_answers import NoModel
from test_baseline_setup_lifecycle import BaselineFixtureProvider

NORTHSTAR = {"X-State-Project-Id": "northstar"}
JUNIPER = {"X-State-Project-Id": "juniper"}
DESIGNED = {"northstar": {"k-escalation", "k-vip"}, "juniper": {"j-storage"}}
HEADERS = {"northstar": NORTHSTAR, "juniper": JUNIPER}


def _client(db_url):
    return TestClient(create_app(Settings(database_url=db_url, cors_origins=[], demo_bootstrap=True),
                                 provider=BaselineFixtureProvider(), ask_provider=NoModel()))


def _items(client, headers):
    return {item["id"]: item for item in client.get("/api/state", headers=headers).json()["items"]}


def _flagged(client, headers):
    return {item_id for item_id, item in _items(client, headers).items() if item["needs_recheck"]}


def _ask_flagged(client, headers):
    """The items Ask's software answer lists for "what needs a re-check?" (NoModel fails the test if a model is called)."""
    response = client.post("/api/ask", json={"query": "What needs a re-check?", "client_timezone": "UTC"}, headers=headers)
    assert response.status_code == 200, response.text
    answer = response.json()["answer"]
    return {item["record_id"] for section in answer["sections"] for item in section["items"] if item["record_type"] == "state"}


def _move_clock(monkeypatch, days):
    real = datetime.now(timezone.utc)
    monkeypatch.setattr(state_confirmations, "_utcnow", lambda: real + timedelta(days=days))
    return real + timedelta(days=days)


def _stored_dates(db_url, project_id):
    with connect(db_url) as connection:
        rows = connection.execute(
            "SELECT id, last_confirmed_at FROM current_state_items WHERE project_id=?", (project_id,)
        ).fetchall()
    return {row["id"]: row["last_confirmed_at"] for row in rows}


@pytest.mark.parametrize("days", [0, 30, 90, 365])
def test_the_flagged_set_stays_the_designed_one_as_time_passes(db_url, monkeypatch, days):
    with _client(db_url) as client:
        now = _move_clock(monkeypatch, days)
        for project, headers in HEADERS.items():
            items = _items(client, headers)
            assert {i for i, item in items.items() if item["needs_recheck"]} == DESIGNED[project], (project, days)
            assert _ask_flagged(client, headers) == DESIGNED[project], (project, days)
            # Every item still shows a confirmation date, and the ones meant to look recent still do.
            ages = {i: (now - state_confirmations._as_datetime(item["last_confirmed_at"])).days for i, item in items.items()}
            plan = seed_demo._confirmation_plan(project)
            assert ages == {i: plan[i][0] for i in items}, (project, days)
            assert all(age <= 28 for i, age in ages.items() if i not in DESIGNED[project])
        # Reading wrote nothing: no demo item has a stored date.
        assert not any(_stored_dates(db_url, "northstar").values()) and not any(_stored_dates(db_url, "juniper").values())


def test_the_date_is_the_same_for_every_reader_all_day(db_url, monkeypatch):
    """The Ask cache key carries these dates, so they must not move within a day."""
    with _client(db_url) as client:
        base = datetime(2027, 3, 9, 0, 0, 1, tzinfo=timezone.utc)
        monkeypatch.setattr(state_confirmations, "_utcnow", lambda: base)
        morning = {i: item["last_confirmed_at"] for i, item in _items(client, NORTHSTAR).items()}
        monkeypatch.setattr(state_confirmations, "_utcnow", lambda: base + timedelta(hours=23, minutes=58))
        night = {i: item["last_confirmed_at"] for i, item in _items(client, NORTHSTAR).items()}
        assert morning == night and morning["k-escalation"] == "2026-11-25 00:00:00"   # 104 days before March 9
        assert _flagged(client, NORTHSTAR) == DESIGNED["northstar"]


def test_an_item_a_person_confirmed_keeps_its_real_date_and_ages_normally(db_url, monkeypatch):
    with _client(db_url) as client:
        for item_id in ("k-escalation", "k-access"):   # one designed-old item, one designed-recent item
            assert client.post(f"/api/state/{item_id}/confirm", json={}, headers=NORTHSTAR).status_code == 200
        confirmed = {i: item["last_confirmed_at"] for i, item in _items(client, NORTHSTAR).items() if i in ("k-escalation", "k-access")}
        stored = _stored_dates(db_url, "northstar")
        assert stored["k-escalation"] and stored["k-access"] and not stored["k-vip"]
        assert _flagged(client, NORTHSTAR) == {"k-vip"}

        _move_clock(monkeypatch, 30)
        assert _flagged(client, NORTHSTAR) == {"k-vip"}
        _move_clock(monkeypatch, 90)   # 90 real days after the person's confirmation: both are due, like any item
        items = _items(client, NORTHSTAR)
        assert {i for i, item in items.items() if item["needs_recheck"]} == {"k-vip", "k-escalation", "k-access"}
        assert {i: items[i]["last_confirmed_at"] for i in confirmed} == confirmed, "the person's date is never moved"
        assert _ask_flagged(client, NORTHSTAR) == {"k-vip", "k-escalation", "k-access"}


def test_an_item_a_person_changed_ages_normally(db_url, monkeypatch):
    with _client(db_url) as client:
        reviews = client.get("/api/reviews?status=open", headers=NORTHSTAR).json()["items"]
        review = next(r for r in reviews if any(
            p["operation"] == "update" and p["status"] == "pending" and p["state_item_id"] not in DESIGNED["northstar"]
            for p in r["proposals"]) and r["review_type"] != "state_at_risk")
        changed = {p["state_item_id"] for p in review["proposals"] if p["state_item_id"]}
        assert client.post(f"/api/reviews/{review['id']}/resolve", json={"decision": "accept"}, headers=NORTHSTAR).status_code == 200
        touched = {i for i, date in _stored_dates(db_url, "northstar").items() if date}
        assert changed <= touched
        assert _flagged(client, NORTHSTAR) == DESIGNED["northstar"]
        _move_clock(monkeypatch, 90)
        assert _flagged(client, NORTHSTAR) == DESIGNED["northstar"] | touched


def test_a_project_a_person_created_is_unaffected(db_url, monkeypatch):
    with _client(db_url) as client:
        project = client.post("/api/projects", json={"name": "Mine"}).json()
        headers = {"X-State-Project-Id": project["id"]}
        with connect(db_url) as connection:
            # Same wording as a seeded Northstar item, in a project that is not a demo.
            connection.execute(
                "INSERT INTO current_state_items(id, topic, statement, version, project_id) VALUES (?, ?, ?, 1, ?)",
                ("mine-1", "Escalation path", seed_demo._confirmation_plan("northstar")["k-escalation"][1], project["id"]),
            )
            connection.commit()
        assert client.patch("/api/project/recheck", json={"days": 60}, headers=headers).status_code == 200
        item = _items(client, headers)["mine-1"]
        assert not item["needs_recheck"]
        created = state_confirmations._as_datetime(item["last_confirmed_at"])
        # Within a day, not a minute: a Postgres whose session time zone is not UTC stores its own local "now".
        assert abs((datetime.now(timezone.utc) - created).total_seconds()) < 86400, "falls back to its own date, as before"
        _move_clock(monkeypatch, 30)
        assert _flagged(client, headers) == set()
        _move_clock(monkeypatch, 90)
        assert _flagged(client, headers) == {"mine-1"}


def test_reset_example_data_returns_to_the_designed_set(db_url, monkeypatch):
    with _client(db_url) as client:
        assert client.post("/api/state/k-vip/confirm", json={}, headers=NORTHSTAR).status_code == 200
        assert _flagged(client, NORTHSTAR) == {"k-escalation"}
        assert client.post("/api/demo/reset", headers=NORTHSTAR).status_code == 200
        _move_clock(monkeypatch, 365)
        assert _flagged(client, NORTHSTAR) == DESIGNED["northstar"]


# --- a database the old seed already stamped (production) -------------------------------------------------------------

def _stamp_like_the_old_seed(db_url, project_id, seeded_days_ago):
    """What seed_demo._seed_recheck wrote before Dec 21: last_confirmed_at = (seeding time) - (designed age)."""
    seeded_at = datetime.now(timezone.utc) - timedelta(days=seeded_days_ago)
    with connect(db_url) as connection:
        for item_id, (age, _statement, _history) in seed_demo._confirmation_plan(project_id).items():
            connection.execute(
                "UPDATE current_state_items SET last_confirmed_at=? WHERE id=? AND project_id=?",
                ((seeded_at - timedelta(days=age)).strftime("%Y-%m-%d %H:%M:%S"), item_id, project_id),
            )
        connection.commit()


def test_dates_stored_by_the_old_seed_are_handed_over_at_startup_and_a_persons_date_is_kept(db_url, monkeypatch):
    with _client(db_url) as client:
        pass
    _stamp_like_the_old_seed(db_url, "northstar", seeded_days_ago=36)
    _stamp_like_the_old_seed(db_url, "juniper", seeded_days_ago=36)
    person = (datetime.now(timezone.utc) - timedelta(days=2)).strftime("%Y-%m-%d %H:%M:%S")
    with connect(db_url) as connection:
        # A person confirmed three items in one click two days ago, and one more at another moment.
        connection.execute(
            "UPDATE current_state_items SET last_confirmed_at=? WHERE project_id='northstar' AND id IN ('k-access','k-pilot','k-eval')",
            (person,),
        )
        connection.execute(
            "UPDATE current_state_items SET last_confirmed_at=? WHERE id='j-storage'",
            ((datetime.now(timezone.utc) - timedelta(days=70, hours=5)).strftime("%Y-%m-%d %H:%M:%S"),),
        )
        connection.commit()
    before = _stored_dates(db_url, "northstar")

    with _client(db_url) as client:   # the deploy's own restart runs the conversion
        stored = _stored_dates(db_url, "northstar")
        kept = {"k-access", "k-pilot", "k-eval"}
        assert {i for i, date in stored.items() if date} == kept
        assert {i: str(stored[i]) for i in kept} == {i: str(before[i]) for i in kept}, "a person's date is not touched"
        assert _flagged(client, NORTHSTAR) == DESIGNED["northstar"]
        juniper = _stored_dates(db_url, "juniper")
        assert {i for i, date in juniper.items() if date} == {"j-storage"}
        assert _flagged(client, JUNIPER) == {"j-storage"}   # 70 real days since the person's confirmation
        _move_clock(monkeypatch, 365)
        assert _flagged(client, NORTHSTAR) == DESIGNED["northstar"] | kept
    with _client(db_url) as client:   # a second restart changes nothing more
        assert _stored_dates(db_url, "northstar") == stored


def test_without_the_handover_the_old_dates_would_keep_growing_the_flagged_set(db_url):
    """The reported bug, on the stored data it came from: five weeks after seeding, 8 items are flagged, not 2."""
    with _client(db_url) as client:
        _stamp_like_the_old_seed(db_url, "northstar", seeded_days_ago=37.5)
        assert len(_flagged(client, NORTHSTAR)) == 8
    with _client(db_url) as client:
        assert _flagged(client, NORTHSTAR) == DESIGNED["northstar"]


def test_a_few_matching_dates_are_not_enough_to_clear_anything(db_url):
    """Fewer than three rows that agree, or rows that share one designed age, are left alone (they could be a person's)."""
    with _client(db_url) as client:
        pass
    seeded_at = datetime.now(timezone.utc) - timedelta(days=10)
    plan = seed_demo._confirmation_plan("northstar")
    with connect(db_url) as connection:
        for item_id in ("k-access", "k-pilot"):
            connection.execute(
                "UPDATE current_state_items SET last_confirmed_at=? WHERE id=?",
                ((seeded_at - timedelta(days=plan[item_id][0])).strftime("%Y-%m-%d %H:%M:%S"), item_id),
            )
        connection.commit()
    before = _stored_dates(db_url, "northstar")
    with _client(db_url) as client:
        assert {i: str(v) for i, v in _stored_dates(db_url, "northstar").items()} == {i: str(v) for i, v in before.items()}


def test_the_confirmation_rule_itself_holds_no_demo_data():
    """Project Health watches state_confirmations.py as a module the evals run (test_project_health_eval_paths). It
    must not import the demo seed; the seed supplies its designed ages through the extension point instead."""
    import ast
    from pathlib import Path

    source = (Path(__file__).resolve().parent / "state_confirmations.py").read_text()
    imported = {name for node in ast.walk(ast.parse(source))
                for name in ([a.name for a in node.names] if isinstance(node, ast.Import)
                             else [node.module] if isinstance(node, ast.ImportFrom) else [])}
    assert "seed_demo" not in imported
    assert "seed_demo" in state_confirmations.designed_confirmation_age_days.layers
    assert state_confirmations._no_designed_age("northstar", {"id": "k-escalation"}) is None
