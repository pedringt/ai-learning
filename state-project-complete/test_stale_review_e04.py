"""Dec 21 QA, E-04: a Review whose item changed (or was removed) after it was proposed.

Failing closed is the rule and stays (QA.md invariant 5): Update and Adjust are refused and change nothing. What
changed is what the person is told. The refusal used to read "State item state_dc54b7c2045e changed after
interpretation; refresh and review again": an internal id, and an instruction that could never work. The message is
now plain, the Review's read model says up front that it can no longer be applied (``stale_reason``), and "Keep
Current State as is" still closes it. No model calls.
"""
import re
import sqlite3

import pytest
from fastapi.testclient import TestClient

from api import Settings, create_app
from database_migration_backed import initialize_db
from review_service import STALE_PROPOSAL_MESSAGES, ReviewConflictError, list_reviews, resolve_review
from test_api import LaunchDateProvider

STALE = STALE_PROPOSAL_MESSAGES["stale_state_version"]
REMOVED = STALE_PROPOSAL_MESSAGES["state_not_active"]


def _db(*, operation="update"):
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    initialize_db(conn)
    conn.execute("INSERT INTO current_state_items(id,topic,statement,version) VALUES('state_dc54b7c2045e','launch','Launch is October 1.',1)")
    conn.execute("INSERT INTO review_issues(id,review_type,decision_question,why_consequential,status) VALUES('r1','proposed_update','Move the launch?','Launch gate','open')")
    conn.execute("INSERT INTO review_state_items(review_id,state_item_id) VALUES('r1','state_dc54b7c2045e')")
    conn.execute("INSERT INTO evidence(id,content,source_type) VALUES('e1','Launch moved to October 15.','manual_note')")
    conn.execute("INSERT INTO review_evidence(review_id,evidence_id) VALUES('r1','e1')")
    conn.execute(
        "INSERT INTO proposed_state_changes(id,review_id,operation,state_item_id,expected_state_version,proposed_statement,rationale,status) "
        "VALUES('p1','r1',?,'state_dc54b7c2045e',1,'Launch is October 15.','From the note','pending')",
        (operation,),
    )
    conn.commit()
    return conn


def _item(conn):
    return dict(conn.execute("SELECT statement,version,status FROM current_state_items WHERE id='state_dc54b7c2045e'").fetchone())


def _change_item(conn):
    conn.execute("UPDATE current_state_items SET statement='Launch is October 8.', version=2 WHERE id='state_dc54b7c2045e'")
    conn.commit()


def _remove_item(conn):
    conn.execute("UPDATE current_state_items SET status='retired', version=2 WHERE id='state_dc54b7c2045e'")
    conn.commit()


def _reason(conn):
    return list_reviews(conn, "open")[0]["stale_reason"]


def _assert_plain(message):
    assert "state_" not in message and "interpretation" not in message.lower() and "refresh" not in message.lower()
    assert not re.search(r"\b[a-z]+_[0-9a-f]{6,}\b", message), "no internal id"
    assert message.endswith("You can keep Current State as is.")


def test_a_review_that_still_fits_its_item_is_not_stale_and_accepts():
    conn = _db()
    assert _reason(conn) is None
    resolve_review(conn, "r1", "accept")
    assert _item(conn) == {"statement": "Launch is October 15.", "version": 2, "status": "active"}


@pytest.mark.parametrize("operation", ["update", "retire"])
@pytest.mark.parametrize("make_stale, kind, message", [(_change_item, "stale_state_version", STALE), (_remove_item, "state_not_active", REMOVED)])
def test_a_stale_review_still_fails_closed_and_says_why_in_plain_words(operation, make_stale, kind, message):
    conn = _db(operation=operation)
    make_stale(conn)
    before = _item(conn)
    assert _reason(conn) == kind, "the read model says so before the person tries"
    with pytest.raises(ReviewConflictError) as refused:
        resolve_review(conn, "r1", "accept")
    assert str(refused.value) == message and refused.value.kind == kind
    _assert_plain(str(refused.value))
    assert _item(conn) == before, "nothing was changed"
    assert conn.execute("SELECT status FROM review_issues WHERE id='r1'").fetchone()["status"] == "open"
    assert conn.execute("SELECT status FROM proposed_state_changes WHERE id='p1'").fetchone()["status"] == "pending"
    assert conn.execute("SELECT COUNT(*) AS n FROM history_transitions").fetchone()["n"] == 0


def test_adjusting_a_stale_review_is_refused_too():
    conn = _db()
    _change_item(conn)
    with pytest.raises(ReviewConflictError) as refused:
        resolve_review(conn, "r1", "accept", adjustments={"p1": "Launch is October 16."})
    assert str(refused.value) == STALE
    assert _item(conn)["statement"] == "Launch is October 8."


@pytest.mark.parametrize("make_stale", [_change_item, _remove_item])
def test_keep_current_state_as_is_still_closes_a_stale_review(make_stale):
    conn = _db()
    make_stale(conn)
    before = _item(conn)
    resolve_review(conn, "r1", "keep")
    assert _item(conn) == before
    assert conn.execute("SELECT status FROM review_issues WHERE id='r1'").fetchone()["status"] == "resolved"
    assert list_reviews(conn, "open") == []


def test_a_proposed_addition_is_never_stale():
    conn = _db()
    conn.execute("UPDATE proposed_state_changes SET operation='create', state_item_id=NULL, expected_state_version=NULL WHERE id='p1'")
    conn.commit()
    _change_item(conn)
    assert _reason(conn) is None


def test_the_seeded_demo_reviews_are_not_stale(tmp_path):
    """The flag disables Update and Adjust on the card, so it must be off for every Review the demo starts with."""
    settings = Settings(database_path=str(tmp_path / "demo.db"), cors_origins=[], demo_bootstrap=True)
    with TestClient(create_app(settings, provider=LaunchDateProvider())) as client:
        for project in ("northstar", "juniper"):
            reviews = client.get("/api/reviews?status=open", headers={"X-State-Project-Id": project}).json()["items"]
            assert reviews and all(r["stale_reason"] is None for r in reviews), [(r["id"], r["stale_reason"]) for r in reviews]


def test_api_refusal_is_plain_and_the_open_review_is_marked(tmp_path):
    db_path = str(tmp_path / "state.db")
    app = create_app(Settings(database_path=db_path, provider="anthropic", cors_origins=["http://localhost:8000"]), provider=LaunchDateProvider())
    with TestClient(app) as client:
        with sqlite3.connect(db_path) as conn:
            conn.execute("INSERT INTO current_state_items(id, topic, statement, version) VALUES ('state_launch','launch','Launch is October 1.',1)")
            conn.commit()
        review = client.post("/api/evidence", json={"content": "Launch moved to October 15."}).json()["reviews"][0]
        assert review["stale_reason"] is None
        with sqlite3.connect(db_path) as conn:  # the item changes after the proposal was made (another Review was accepted)
            conn.execute("UPDATE current_state_items SET statement='Launch is October 8.', version=2 WHERE id='state_launch'")
            conn.commit()

        listed = client.get("/api/reviews?status=open").json()["items"]
        assert [(r["id"], r["stale_reason"]) for r in listed] == [(review["id"], "stale_state_version")]
        proposal_id = listed[0]["proposals"][0]["id"]
        for body in ({"decision": "accept"},
                     {"decision": "accept", "adjustments": [{"proposal_id": proposal_id, "adjusted_statement": "Launch is October 16."}]}):
            refused = client.post(f"/api/reviews/{review['id']}/resolve", json=body)
            assert refused.status_code == 409 and refused.json()["detail"] == STALE
            assert "state_launch" not in refused.text
        item = client.get("/api/state").json()["items"][0]
        assert (item["statement"], item["version"]) == ("Launch is October 8.", 2), "the refused accepts changed nothing"

        assert client.post(f"/api/reviews/{review['id']}/resolve", json={"decision": "keep"}).status_code == 200
        assert client.get("/api/reviews?status=open").json()["items"] == []
