"""D-04 (Dec 21 QA; Paige's decision Dec 23): "What changed in the last 7 days?" is answered by software, by date.

The model answered it with August's changes and never said that nothing changed in the window (2 of 2 on production).
Software now reads the window (ask_time_window.py), lists the History entries whose date falls in it, or says there are
none and when the last accepted change was (ask_software_answers.changes_window_answer). No prompt changed.

Runs the real app on the seeded demo projects (SQLite, and Postgres when STATE_TEST_POSTGRES_URL is set). The Ask
provider fails the test if it is called. No model calls, no network.
"""
from __future__ import annotations

import json
from datetime import date, datetime, timezone
from zoneinfo import ZoneInfo

import pytest

from ask_display import displayed_text
from ask_service import ask_today
from ask_software_answers import changes_window, changes_window_answer, format_confirmed
from ask_time_window import format_range, parse_window
from db import connect
from test_area_identity import db_url  # noqa: F401  (SQLite + Postgres database URL fixture)
from test_ask_software_answers import NORTHSTAR, _ask, _client, _stream_final

TODAY = date(2026, 12, 23)      # a Wednesday
SEATTLE = ZoneInfo("America/Los_Angeles")
LAST_DEMO_CHANGE = "demo-history-rollout-sequence"      # August 28, 2026
STARTER = ("What changed most recently in the project record? Use History and keep it distinct from anything still "
           "pending or unresolved.")


# --------------------------------------------------------------------------------------------------------------------
# Reading the window


@pytest.mark.parametrize("query, start, end, phrase", [
    ("What changed in the last 7 days?", date(2026, 12, 16), TODAY, "in the last 7 days"),
    ("What changed in the past week?", date(2026, 12, 16), TODAY, "in the past week"),
    ("what changed over the past 2 weeks", date(2026, 12, 9), TODAY, "in the past 2 weeks"),
    ("what changed in the last couple of days", date(2026, 12, 21), TODAY, "in the last 2 days"),
    ("what changed in the last month", date(2026, 11, 23), TODAY, "in the last month"),
    ("What changed this week?", date(2026, 12, 21), TODAY, "this week"),            # the week starts on Monday
    ("what changed this month so far", date(2026, 12, 1), TODAY, "this month"),
    ("what changed this quarter", date(2026, 10, 1), TODAY, "this quarter"),
    ("what changed this year", date(2026, 1, 1), TODAY, "this year"),
    ("what changed last week?", date(2026, 12, 14), date(2026, 12, 20), "last week"),   # the calendar week before
    ("what changed last month", date(2026, 11, 1), date(2026, 11, 30), "last month"),
    ("what changed last year", date(2025, 1, 1), date(2025, 12, 31), "last year"),
    ("what's new today", TODAY, TODAY, "today"),
    ("what changed yesterday", date(2026, 12, 22), date(2026, 12, 22), "yesterday"),
    ("anything new since yesterday?", date(2026, 12, 22), TODAY, "since yesterday"),
    ("what changed since Monday", date(2026, 12, 21), TODAY, "since Monday"),
    ("what changed since last Wednesday", date(2026, 12, 16), TODAY, "since Wednesday"),   # asked on a Wednesday
    ("what changed since last week", date(2026, 12, 14), TODAY, "since last week"),
    ("what changed since the start of the month", date(2026, 12, 1), TODAY, "since the start of the month"),
    ("what changed since two weeks ago", date(2026, 12, 9), TODAY, "since December 9"),
    ("what changed since December 1", date(2026, 12, 1), TODAY, "since December 1"),
    ("what changed since Dec. 1st, 2025", date(2025, 12, 1), TODAY, "since December 1, 2025"),
    ("what changed since the 3rd of November", date(2026, 11, 3), TODAY, "since November 3"),
    ("what changed since 12/1", date(2026, 12, 1), TODAY, "since December 1"),
    ("what changed since 2026-11-30", date(2026, 11, 30), TODAY, "since November 30"),
    ("what changed since May 20", date(2026, 5, 20), TODAY, "since May 20"),
    ("what changed since may 2026", date(2026, 5, 1), TODAY, "since May 1"),
    ("what changed in November?", date(2026, 11, 1), date(2026, 11, 30), "in November"),
    ("what changed in August 2026", date(2026, 8, 1), date(2026, 8, 31), "in August"),
    ("what changed in December", date(2026, 12, 1), TODAY, "in December"),           # the month so far
])
def test_a_window_is_read_exactly(query, start, end, phrase):
    window = parse_window(query, TODAY)
    assert window is not None, query
    assert (window.start, window.end, window.phrase) == (start, end, phrase)


def test_a_date_with_no_year_is_the_most_recent_one_not_in_the_future():
    assert parse_window("what changed since December 30", TODAY).start == date(2025, 12, 30)
    assert parse_window("what changed in January", date(2027, 1, 5)).start == date(2027, 1, 1)
    assert parse_window("what changed in February", date(2027, 1, 5)).start == date(2026, 2, 1)


def test_a_month_back_from_the_31st_lands_on_a_real_day():
    assert parse_window("what changed in the last month", date(2026, 3, 31)).start == date(2026, 2, 28)


@pytest.mark.parametrize("query", [
    "What changed recently?",
    STARTER,                                    # the "What changed recently?" starter: unchanged, the model answers
    "what changed in the last few days",        # vague
    "what changed in the last 24 hours",        # hours are not read
    "what changed over the weekend",
    "what changed between March and May",
    "what changed this week and last week",     # two windows
    "what changes next week",                   # the future
    "what changed since tomorrow",
    "what changed since February 30",           # no such day
    "what changed in the last 9999 days",
    "what changed since December 1, 2031",      # starts after today
    "What changed?",
])
def test_a_window_software_cannot_read_exactly_is_no_window(query):
    assert parse_window(query, TODAY) is None


def test_ranges_print_only_the_years_that_are_not_this_year():
    assert format_range(TODAY, TODAY, TODAY) == "December 23"
    assert format_range(date(2026, 12, 16), TODAY, TODAY) == "December 16–23"
    assert format_range(date(2026, 11, 23), TODAY, TODAY) == "November 23 – December 23"
    assert format_range(date(2025, 12, 1), TODAY, TODAY) == "December 1, 2025 – December 23"
    assert format_range(date(2025, 1, 1), date(2025, 1, 31), TODAY) == "January 1–31, 2025"


# --------------------------------------------------------------------------------------------------------------------
# Which questions software answers


@pytest.mark.parametrize("query", [
    "What changed in the last 7 days?",         # the two wordings from the QA finding
    "What changed in the past week?",
    "What's changed this week?",
    "What’s new this week?",
    "Has anything changed since Monday?",
    "Did anything change yesterday?",
    "Any changes in the last 2 weeks?",
    "Anything new today?",
    "What were the changes in November?",
    "what has been updated in the last month",
    "How many changes were accepted this month?",
    "List the changes to Current State since December 1",
    "Show me what changed in the project this week, please",
])
def test_plain_questions_about_a_window_are_answered_by_software(query):
    assert changes_window(query, TODAY) is not None


@pytest.mark.parametrize("query", [
    "What changed recently?",
    STARTER,
    "What changed about the budget in the last 7 days?",        # a subject: picking the relevant entries is the model's
    "Any updates from Dana this week?",                         # "updates" here are notes, not Current State changes
    "Why did the launch date change last week?",                # a why question
    "Who changed the escalation path this month?",
    "What should we change this week?",                         # not about the record
    "What needs to change in the next 7 days?",
    "What proposed changes are pending this week?",             # pending is not changed
    "What changed in Juniper this week?",                       # names something
    "What did we decide last week?",                            # no change word
    "What is due this week?",
    "What's the status this week?",
    "What may have changed this week?",
])
def test_anything_else_still_goes_to_the_model(query):
    assert changes_window(query, TODAY) is None


# --------------------------------------------------------------------------------------------------------------------
# The answer


def _northstar(db_url):
    connection = connect(db_url)
    connection.project_id = "northstar"
    return connection


def _answer(db_url, query, today=TODAY, zone=SEATTLE):
    with _northstar(db_url) as connection:
        return changes_window_answer(connection, query, today=today, asker_zone=zone)


# Paige, Dec 23: when Reviews are waiting, the answer closes with their count and says they changed nothing.
DEMO_WAITING = "7 Reviews are waiting and have not changed Current State."


def test_nothing_in_the_window_says_so_and_gives_the_last_accepted_change(db_url):
    with _client(db_url):
        result = _answer(db_url, "What changed in the last 7 days?")
    answer = result["answer"]
    assert result["timing"]["pipeline"] == "software_changes_window" and result["timing"]["provider_ms"] == 0
    assert answer["job"] == "historical"
    assert [c["text"] for c in answer["claims"]] == [
        "No accepted change to Current State in the last 7 days (December 16–23).",
        "The last accepted change was on August 28.",
        DEMO_WAITING,
    ]
    last = answer["claims"][1]
    assert (last["basis"], last["primary_record_id"], last["label"]) == ("history", LAST_DEMO_CHANGE, "History")
    [section] = answer["sections"]
    assert section["kind"] == "changes" and section["title"] == "Last accepted change"
    [card] = section["items"]
    assert (card["record_type"], card["record_id"], card["wording"]) == ("history", LAST_DEMO_CHANGE, "record")
    assert card["text"].startswith("Changed from “The assistant may be made available")
    assert card["detail"] == "Accepted August 28"
    assert result["selection"]["history_ids"] == [LAST_DEMO_CHANGE]
    shown = displayed_text(answer)
    assert "No accepted change to Current State in the last 7 days" in shown and "August 21" not in shown


@pytest.mark.parametrize("query", ["What changed in the last 7 days?", "What changed in the past week?"])
def test_the_two_wordings_from_the_finding_list_no_august_changes_as_recent(db_url, query):
    with _client(db_url):
        answer = _answer(db_url, query)["answer"]
    assert answer["claims"][0]["text"].startswith("No accepted change to Current State in the ")
    assert [s["title"] for s in answer["sections"]] == ["Last accepted change"]
    assert sum(len(s["items"]) for s in answer["sections"]) == 1


def test_changes_inside_the_window_are_listed_newest_first(db_url):
    with _client(db_url):
        result = _answer(db_url, "What changed since August 25?")
    answer = result["answer"]
    assert [c["text"] for c in answer["claims"]] == ["4 accepted changes to Current State since August 25 (August 25 – December 23).", DEMO_WAITING]
    [section] = answer["sections"]
    assert section["title"] == "Changed since August 25"
    assert [i["record_id"] for i in section["items"]] == [
        "demo-history-rollout-sequence", "demo-history-training-boundary", "demo-history-evaluation-shape",
        "demo-history-slack-source",
    ]
    assert [i["detail"] for i in section["items"]] == ["Accepted August 28", "Accepted August 27", "Accepted August 26", "Accepted August 25"]
    assert result["selection"]["history_ids"] == [i["record_id"] for i in section["items"]]


def test_one_change_is_singular_and_a_single_day_prints_one_date(db_url):
    with _client(db_url):
        answer = _answer(db_url, "what changed yesterday", today=date(2026, 8, 29))["answer"]
    assert [c["text"] for c in answer["claims"]] == ["1 accepted change to Current State yesterday (August 28).", DEMO_WAITING]


def test_more_than_eight_lists_the_eight_most_recent_and_says_so(db_url):
    with _client(db_url):
        answer = _answer(db_url, "What changed in August?")["answer"]
    assert [c["text"] for c in answer["claims"]] == [
        "10 accepted changes to Current State in August (August 1–31).",
        "The 8 most recent are listed here; History lists all of them.",
        DEMO_WAITING,
    ]
    assert len(answer["sections"][0]["items"]) == 8
    assert answer["sections"][0]["items"][0]["record_id"] == LAST_DEMO_CHANGE


def test_the_window_is_counted_in_the_askers_time_zone(db_url):
    # 03:30 UTC on August 29 is the evening of August 28 in Seattle, the day the History view shows there.
    with _client(db_url):
        with _northstar(db_url) as connection:
            connection.execute("UPDATE history_transitions SET changed_at=? WHERE id=?", ("2026-08-29 03:30:00", LAST_DEMO_CHANGE))
            connection.commit()
        seattle = _answer(db_url, "what changed since August 29")["answer"]
        utc = _answer(db_url, "what changed since August 29", zone=timezone.utc)["answer"]
    assert seattle["claims"][0]["text"].startswith("No accepted change to Current State since August 29")
    assert seattle["claims"][1]["text"] == "The last accepted change was on August 28."
    assert utc["claims"][0]["text"].startswith("1 accepted change to Current State since August 29")
    assert utc["sections"][0]["items"][0]["detail"] == "Accepted August 29"


def test_a_year_is_printed_once_the_change_is_not_this_year(db_url):
    with _client(db_url):
        answer = _answer(db_url, "What changed this week?", today=date(2027, 1, 6))["answer"]
    assert answer["claims"][0]["text"] == "No accepted change to Current State this week (January 4–6)."
    assert answer["claims"][1]["text"] == "The last accepted change was on August 28, 2026."
    assert answer["sections"][0]["items"][0]["detail"] == "Accepted August 28, 2026"


def test_a_project_with_no_history_says_so(db_url):
    with _client(db_url) as client:
        project_id = client.post("/api/projects", json={"name": "Empty D04"}).json()["id"]
        with connect(db_url) as connection:
            connection.project_id = project_id
            answer = changes_window_answer(connection, "What changed this week?", today=TODAY, asker_zone=SEATTLE)["answer"]
    assert [c["text"] for c in answer["claims"]] == [
        "No accepted change to Current State this week (December 21–23).",
        "This project's History has no accepted changes yet.",
    ]
    assert answer["sections"] == []


def test_another_projects_history_is_never_counted(db_url):
    with _client(db_url):
        with connect(db_url) as connection:
            connection.project_id = "juniper"
            juniper = changes_window_answer(connection, "What changed in August?", today=TODAY, asker_zone=SEATTLE)
        northstar = _answer(db_url, "What changed in August?")
    juniper_ids = {i["record_id"] for s in juniper["answer"]["sections"] for i in s["items"]}
    northstar_ids = {i["record_id"] for s in northstar["answer"]["sections"] for i in s["items"]}
    assert not juniper_ids & northstar_ids


def test_a_question_software_does_not_answer_returns_nothing(db_url):
    with _client(db_url):
        assert _answer(db_url, "What changed about the budget in the last 7 days?") is None
        assert _answer(db_url, STARTER) is None


# --------------------------------------------------------------------------------------------------------------------
# Through the API (today is the real day here, so expectations are computed from it)


def _real_today():
    return ask_today(None)


def test_ask_answers_the_finding_without_calling_the_model(db_url):
    today = _real_today()
    week_ago = parse_window("in the last 7 days", today)
    with _client(db_url) as client:
        result = _ask(client, "What changed in the last 7 days?", client_timezone="UTC")
        streamed = _stream_final(client, "What changed in the last 7 days?")
    for payload in (result, streamed):
        assert payload["timing"]["pipeline"] == "software_changes_window"
        claims = [c["text"] for c in payload["answer"]["claims"]]
        assert claims[0] == f"No accepted change to Current State in the last 7 days ({format_range(week_ago.start, today, today)})."
        assert claims[1] == f"The last accepted change was on {format_confirmed('2026-08-28 15:10:00', timezone.utc, today)}."
        assert payload["answer"]["open_work"] is None


def test_ask_lists_a_named_months_changes_without_calling_the_model(db_url):
    with _client(db_url) as client:
        result = _ask(client, "What changed in August 2026?", client_timezone="UTC")
    assert result["timing"]["pipeline"] == "software_changes_window"
    assert result["answer"]["claims"][0]["text"].startswith("10 accepted changes to Current State in August")
    assert len(result["answer"]["sections"][0]["items"]) == 8


def test_a_review_accepted_just_now_is_what_changed_today(db_url):
    today = datetime.now(timezone.utc).date()
    with _client(db_url) as client:
        before = {h["id"] for h in client.get("/api/history", headers=NORTHSTAR).json()["items"]}
        history_ids = lambda: {h["id"] for h in client.get("/api/history", headers=NORTHSTAR).json()["items"]}   # noqa: E731
        new_ids: set[str] = set()
        for review in client.get("/api/reviews?status=open", headers=NORTHSTAR).json()["items"]:
            # accept demo Reviews as proposed until one changes Current State (some only track a Question)
            client.post(f"/api/reviews/{review['id']}/resolve", json={"decision": "accept"}, headers=NORTHSTAR)
            new_ids = history_ids() - before
            if new_ids:
                break
        assert new_ids, "no demo Review changed Current State when accepted"
        result = _ask(client, "What changed today?", client_date=today.isoformat(), client_timezone="UTC")
    answer = result["answer"]
    assert result["timing"]["pipeline"] == "software_changes_window"
    count = len(new_ids)
    assert answer["claims"][0]["text"] == (
        f"{count} accepted {'change' if count == 1 else 'changes'} to Current State today ({format_range(today, today, today)}).")
    assert {i["record_id"] for i in answer["sections"][0]["items"]} == new_ids


def test_the_recent_changes_starter_is_not_taken_over():
    # "What changed recently?" names no window software can read; its path is unchanged.
    assert changes_window("What changed recently?", _real_today()) is None
    assert changes_window(STARTER, _real_today()) is None


def test_the_starter_prompt_in_the_app_is_the_one_this_file_checks():
    from pathlib import Path
    source = (Path(__file__).resolve().parent.parent / "implementation-context-prototype" / "context-product-polish.js").read_text()
    assert json.dumps(STARTER)[1:-1] in source or STARTER in source


def test_waiting_reviews_get_one_line_and_are_never_listed_as_changes(db_url):
    """The line counts the Reviews waiting now. It appears with or without changes in the window, says they changed
    nothing, cites no record, and adds no card: a waiting Review is not a change."""
    with _client(db_url) as client:
        waiting = len(client.get("/api/reviews").json()["items"])
        assert waiting == 7
        for question in ("What changed in the last 7 days?", "What changed in August?"):
            answer = _answer(db_url, question)["answer"]
            line = answer["claims"][-1]
            assert line["text"] == DEMO_WAITING
            assert not line.get("primary_record_id") and not line.get("label")
            assert all(section["kind"] == "changes" for section in answer["sections"])
            assert all(item["record_id"].startswith("demo-history-") for section in answer["sections"] for item in section["items"])


def test_one_waiting_review_is_singular_and_none_adds_no_line(db_url):
    with _client(db_url) as client:
        reviews = client.get("/api/reviews").json()["items"]
        for review in reviews[1:]:
            with connect(db_url) as connection:
                connection.execute("UPDATE review_issues SET status='resolved', resolution='not_applied' WHERE id=?", (review["id"],))
                connection.commit()
        assert len(client.get("/api/reviews").json()["items"]) == 1
        answer = _answer(db_url, "What changed in the last 7 days?")["answer"]
        assert answer["claims"][-1]["text"] == "1 Review is waiting and has not changed Current State."
        with connect(db_url) as connection:
            connection.execute("UPDATE review_issues SET status='resolved', resolution='not_applied' WHERE id=?", (reviews[0]["id"],))
            connection.commit()
        answer = _answer(db_url, "What changed in the last 7 days?")["answer"]
        assert [c["text"] for c in answer["claims"]] == [
            "No accepted change to Current State in the last 7 days (December 16–23).",
            "The last accepted change was on August 28.",
        ]

