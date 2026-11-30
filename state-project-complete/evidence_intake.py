"""Evidence intake rules shared by the synchronous and Baseline routes (#731, DEC-036).

- A note is always saved, even when analysis cannot run (no model provider configured, or State's daily
  spend cap). The saved row is marked failed exactly like a provider failure, so the frontend shows
  "Saved, but not analyzed" with Retry. Saving never changes Current State (DEC-001), and nothing here
  retries automatically (DEC-009).
- A submission may carry a client idempotency key. A key already stored for the project returns the
  existing Evidence instead of inserting a second row, so resubmitting after a timeout is duplicate-safe.
- No response carries configuration text (for example a missing-key message); people see the same plain
  message every provider failure already uses.
"""
from __future__ import annotations

import json
import logging
from typing import Any

from fastapi import HTTPException

from db import DB_ERRORS
from interpretation_pipeline_integrated import _persist_failure, new_id
from spend_guard import AI_BUDGET_MESSAGE, is_ai_budget_exhausted

logger = logging.getLogger("state.evidence_intake")

# The plain message provider failures already return (api_core._submit_evidence); no new copy (#731).
ANALYSIS_FAILED_MESSAGE = "The analysis service could not complete this request. Please try again."
# Stored on the failed interpretation record only (never returned): why analysis did not run.
_UNAVAILABLE_RECORD_MESSAGE = "Analysis did not run: no model provider is available."
IDEMPOTENCY_KEY_MAX_LENGTH = 200


class _NotRunProvider:
    """Stands in for the provider on a failure record when no model was called."""

    name = "not_run"
    model_identifier = "none"


def clean_idempotency_key(value: Any) -> str | None:
    """A usable key, or None. Blank keys are ignored; an over-long one is refused by the route models."""
    if value is None:
        return None
    key = str(value).strip()
    return key[:IDEMPOTENCY_KEY_MAX_LENGTH] or None


def find_evidence_by_key(connection: Any, project_id: str, idempotency_key: str | None):
    if not idempotency_key:
        return None
    return connection.execute(
        "SELECT id, processing_status FROM evidence WHERE project_id=? AND idempotency_key=?",
        (project_id, idempotency_key),
    ).fetchone()


def store_evidence(
    connection: Any,
    *,
    project_id: str,
    content: str,
    source_type: str,
    source_name: str | None,
    idempotency_key: str | None,
) -> tuple[str, bool]:
    """Insert and commit one Evidence row. Returns (evidence_id, created).

    created is False when this project already has Evidence with the same idempotency key; that row's id
    is returned and nothing is inserted.
    """
    existing = find_evidence_by_key(connection, project_id, idempotency_key)
    if existing is not None:
        return existing["id"], False
    evidence_id = new_id("evidence")
    try:
        connection.execute(
            "INSERT INTO evidence(id, content, source_type, source_name, project_id, idempotency_key) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (evidence_id, content, source_type, source_name, project_id, idempotency_key),
        )
        connection.commit()
    except DB_ERRORS:
        # Two submissions with the same key raced: the unique index refused the second INSERT. Roll back
        # first (on Postgres the failed statement aborts the transaction, CLAUDE.md Sept 14 incident),
        # then return the row that won. Any other database error is re-raised unchanged.
        connection.rollback()
        existing = find_evidence_by_key(connection, project_id, idempotency_key)
        if existing is None:
            raise
        return existing["id"], False
    return evidence_id, True


def record_analysis_not_run(connection: Any, evidence_id: str, *, budget: bool = False) -> str:
    """Mark saved Evidence as failed because analysis could not run. Returns the interpretation record id.

    Uses the same failure record and Evidence status as a provider failure (error_code provider_error), so
    Retry, the Notes view, and the budget detection on reanalysis all treat it the same way.
    """
    # Close any read transaction left open (psycopg2 opens one on SELECT) so the failure write starts clean.
    connection.commit()
    result = _persist_failure(
        connection,
        evidence_id=evidence_id,
        provider=_NotRunProvider(),
        payload=None,
        error_code="provider_error",
        error_message=AI_BUDGET_MESSAGE if budget else _UNAVAILABLE_RECORD_MESSAGE,
    )
    return result.interpretation_record_id


def not_analyzed_exception(evidence_id: str, record_id: str | None, *, budget: bool = False) -> HTTPException:
    """The error for saved Evidence that was not analyzed: 429 for State's daily cap, 503 otherwise."""
    if budget:
        return HTTPException(status_code=429, detail={
            "code": "daily_spend_cap",
            "evidence_id": evidence_id,
            "interpretation_record_id": record_id,
            "error_details": {"error_message": AI_BUDGET_MESSAGE},
        })
    return HTTPException(status_code=503, detail={
        "code": "provider_error",
        "evidence_id": evidence_id,
        "interpretation_record_id": record_id,
        "error_details": {"error_message": ANALYSIS_FAILED_MESSAGE},
    })


def failed_analysis_exception(connection: Any, evidence_id: str, record_id: str | None) -> HTTPException:
    """The error response for Evidence whose analysis failed (a fresh failure or a replayed one)."""
    record = None
    if record_id:
        record = connection.execute(
            "SELECT error_code, structured_result FROM interpretation_records WHERE id=?", (record_id,)
        ).fetchone()
    error_code = (record["error_code"] if record is not None else None) or "provider_error"
    structured = record["structured_result"] if record is not None else None
    # Contract/semantic failures are client-visible 422s; provider transport/timeouts/refusals (and analysis
    # that could not run) are service failures and should not masquerade as invalid Evidence.
    status_code = 503 if error_code == "provider_error" else 422
    if error_code == "provider_error":
        public_error_details: Any = {
            "error_message": AI_BUDGET_MESSAGE if is_ai_budget_exhausted(structured) else ANALYSIS_FAILED_MESSAGE
        }
    else:
        public_error_details = None
        try:
            public_error_details = json.loads(structured) if structured else None
        except (json.JSONDecodeError, TypeError):
            pass
    return HTTPException(status_code=status_code, detail={
        "code": error_code,
        "evidence_id": evidence_id,
        "interpretation_record_id": record_id,
        "error_details": public_error_details,
    })


def latest_interpretation_record_id(connection: Any, evidence_id: str) -> str | None:
    row = connection.execute(
        "SELECT id FROM interpretation_records WHERE evidence_id=? ORDER BY created_at DESC, id DESC LIMIT 1",
        (evidence_id,),
    ).fetchone()
    return row["id"] if row is not None else None


def linked_review_ids(connection: Any, evidence_id: str) -> set[str]:
    rows = connection.execute("SELECT review_id FROM review_evidence WHERE evidence_id=?", (evidence_id,)).fetchall()
    return {row["review_id"] for row in rows}
