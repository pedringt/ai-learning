"""Fast-acknowledge Evidence intake for long Baseline Setup sources.

Baseline dogfooding showed a long source could hold the browser open for around
80 seconds even when the eventual interpretation succeeded. This module keeps
Evidence capture and AI interpretation separate for Baseline Setup:

1. save the original Evidence atomically and return immediately;
2. analyze it in a FastAPI background task;
3. let the existing Baseline draft/coverage APIs expose pending/failed status.

Nothing here authorizes Current State. The normal interpretation pipeline still
creates draft proposals/Reviews, and a person still confirms Starting State.
"""
from __future__ import annotations

import logging
from typing import Any

from fastapi import BackgroundTasks, File, Form, HTTPException, Request, Response, UploadFile
from pydantic import BaseModel, ConfigDict, Field, field_validator
from starlette.concurrency import run_in_threadpool

from baseline_setup import is_baseline_setup
from db import DB_ERRORS, connect
from evidence_intake import (
    IDEMPOTENCY_KEY_MAX_LENGTH, clean_idempotency_key, failed_analysis_exception, latest_interpretation_record_id,
    not_analyzed_exception, record_analysis_not_run, store_evidence,
)
from spend_guard import DailySpendCapReached, check_daily_budget
from upload_text import UPLOAD_EXTENSIONS as _UPLOAD_EXTENSIONS, UPLOAD_MAX_BYTES as _UPLOAD_MAX_BYTES
from upload_text import extract_upload_text as _extract_upload_text, refuse_too_much_text as _refuse_too_much_text
from project_scope import project_unavailable_http

logger = logging.getLogger("state.baseline.intake")



class BaselineEvidenceInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    content: str = Field(min_length=1, max_length=100_000)
    source_type: str = Field(default="manual_note", min_length=1, max_length=80)
    # #731 / DEC-036: client key that makes resubmitting the same note duplicate-safe.
    idempotency_key: str | None = Field(default=None, max_length=200)

    @field_validator("content")
    @classmethod
    def content_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("content must not be blank")
        return value


def _selected_provider(app: Any, settings: Any):
    provider = app.state.provider
    if provider is not None:
        return provider
    # api_core already owns provider/env construction. Reuse it instead of
    # inventing a second provider configuration path.
    from api_core import _provider_from_env

    provider = _provider_from_env(settings)
    app.state.provider = provider
    return provider


def _project_id_from_request(request: Request) -> str:
    project_id = (request.headers.get("X-State-Project-Id") or "").strip()
    if not project_id:
        raise HTTPException(status_code=400, detail="X-State-Project-Id is required")
    return project_id


def _store_pending_evidence(
    settings: Any,
    project_id: str,
    content: str,
    source_type: str,
    source_name: str | None,
    idempotency_key: str | None = None,
) -> tuple[str, bool]:
    """Save the Evidence before anything else can refuse it (#731). Returns (evidence_id, created)."""
    connection = connect(settings.connection_url())
    try:
        connection.project_id = project_id
        exists = connection.execute("SELECT id FROM projects WHERE id=?", (project_id,)).fetchone()
        if exists is None:
            raise project_unavailable_http(project_id)  # #709: same refusal the frontend recognises
        if not is_baseline_setup(connection):
            raise HTTPException(status_code=409, detail={"code": "baseline_not_active"})
        return store_evidence(
            connection, project_id=project_id, content=content, source_type=source_type,
            source_name=source_name, idempotency_key=clean_idempotency_key(idempotency_key),
        )
    finally:
        connection.close()


def _existing_or_refusal(settings: Any, project_id: str, evidence_id: str) -> dict:
    """#731: a repeated idempotency key returns the stored Evidence's current status instead of a new row."""
    connection = connect(settings.connection_url())
    try:
        connection.project_id = project_id
        row = connection.execute(
            "SELECT processing_status FROM evidence WHERE id=? AND project_id=?", (evidence_id, project_id)
        ).fetchone()
        status = row["processing_status"] if row is not None else "pending"
        record_id = latest_interpretation_record_id(connection, evidence_id)
        if status == "failed":
            raise failed_analysis_exception(connection, evidence_id, record_id)
        return {
            "evidence_id": evidence_id,
            "interpretation_record_id": record_id if status == "processed" else None,
            # Same vocabulary as a fresh submission's response (the interpretation outcome, not the column).
            "processing_status": "succeeded" if status == "processed" else status,
            "reviews": [],
            "idempotent_replay": True,
        }
    finally:
        connection.close()


def _provider_or_not_analyzed(app: Any, settings: Any, project_id: str, evidence_id: str):
    """The provider to analyze with, or raise after marking the saved Evidence "not analyzed" (#731).

    No provider (for example a missing key) is a 503 and State's daily spend cap a 429; both carry the
    evidence_id and a plain message, never configuration text.
    """
    connection = connect(settings.connection_url())
    try:
        connection.project_id = project_id
        # The cap is checked first, as the middleware did before #731, so a capped day reads as the budget.
        try:
            check_daily_budget(connection)
            budget = False
        except DailySpendCapReached:
            budget = True
        if not budget:
            try:
                return _selected_provider(app, settings)
            except RuntimeError:
                logger.warning("Baseline Evidence %s saved but not analyzed: no model provider is available",
                               evidence_id, exc_info=True)
        record_id = record_analysis_not_run(connection, evidence_id, budget=budget)
    finally:
        connection.close()
    raise not_analyzed_exception(evidence_id, record_id, budget=budget)


def _analyze_in_background(settings: Any, provider: Any, project_id: str, evidence_id: str) -> None:
    """Analyze queued Baseline Evidence; a deleted project is a benign terminal state.

    A Baseline upload returns before interpretation finishes. If the person
    deletes that test project while the task is queued or running, the task
    must not later try to persist Reviews/proposals into rows that no longer
    exist. (Formerly installed over this function by baseline_dogfood_fixes;
    #502 made it the one implementation.)
    """
    connection = connect(settings.connection_url())
    try:
        connection.project_id = project_id
        project = connection.execute("SELECT id FROM projects WHERE id=?", (project_id,)).fetchone()
        evidence = connection.execute(
            "SELECT id FROM evidence WHERE id=? AND project_id=?", (evidence_id, project_id)
        ).fetchone()
        if project is None or evidence is None:
            logger.info("Skipping Baseline analysis for deleted project/evidence %s", evidence_id)
            return

        # The app's composed pipeline (with Baseline metadata persistence) is the
        # api_core.process_evidence extension point; see baseline_composition.
        import api_core

        try:
            api_core.process_evidence(connection, evidence_id=evidence_id, provider=provider)
        except Exception:  # broad on purpose: background-task safety net; logged below, Evidence marked failed
            # Most provider/contract failures are already persisted by
            # process_evidence. This fallback handles unexpected failures so the
            # UI does not display an Evidence item as "Analyzing" forever.
            try:
                connection.rollback()
            except DB_ERRORS:
                logger.warning("Rollback after Baseline analysis failure failed for %s", evidence_id, exc_info=True)

            # Deletion can race the provider call itself. Re-check after the
            # failure; if the project/Evidence disappeared, there is nothing
            # left to mark failed and no product error to surface.
            recheck_failed = False
            try:
                project = connection.execute(
                    "SELECT id FROM projects WHERE id=?", (project_id,)
                ).fetchone()
                evidence = connection.execute(
                    "SELECT id FROM evidence WHERE id=? AND project_id=?",
                    (evidence_id, project_id),
                ).fetchone()
            except DB_ERRORS:
                # #548 (Paige, Oct 20): a failed re-check is not a deletion. Fall through and mark the
                # Evidence failed (retryable) so the UI never shows "Analyzing" forever.
                logger.warning("Could not re-check Baseline Evidence %s after a failure", evidence_id, exc_info=True)
                if getattr(connection, "is_postgres", False):
                    connection.rollback()
                recheck_failed = True
                project = evidence = None
            if not recheck_failed and (project is None or evidence is None):
                logger.info(
                    "Baseline analysis stopped because project/evidence was deleted: %s",
                    evidence_id,
                )
                return

            logger.exception("Background Baseline analysis failed for %s", evidence_id)
            try:
                connection.execute(
                    "UPDATE evidence SET processing_status='failed' "
                    "WHERE id=? AND project_id=? AND processing_status='pending'",
                    (evidence_id, project_id),
                )
                connection.commit()
            except DB_ERRORS:
                logger.exception("Could not mark failed Baseline Evidence %s", evidence_id)
    finally:
        connection.close()


def _queue(background_tasks: BackgroundTasks, settings: Any, provider: Any, project_id: str, evidence_id: str) -> dict:
    background_tasks.add_task(_analyze_in_background, settings, provider, project_id, evidence_id)
    return {
        "evidence_id": evidence_id,
        "interpretation_record_id": None,
        "processing_status": "pending",
        "reviews": [],
    }


def register_baseline_async_intake_routes(app: Any, settings: Any) -> None:
    @app.post("/api/baseline/evidence", status_code=202)
    def post_baseline_evidence(
        payload: BaselineEvidenceInput,
        request: Request,
        response: Response,
        background_tasks: BackgroundTasks,
    ) -> dict:
        project_id = _project_id_from_request(request)
        evidence_id, created = _store_pending_evidence(
            settings,
            project_id,
            payload.content.strip(),
            payload.source_type,
            None,
            payload.idempotency_key,
        )
        if not created:
            response.status_code = 200
            return _existing_or_refusal(settings, project_id, evidence_id)
        provider = _provider_or_not_analyzed(request.app, settings, project_id, evidence_id)
        return _queue(background_tasks, settings, provider, project_id, evidence_id)

    @app.post("/api/baseline/evidence/upload", status_code=202)
    async def upload_baseline_evidence(
        request: Request,
        response: Response,
        background_tasks: BackgroundTasks,
        file: UploadFile = File(...),
        idempotency_key: str | None = Form(default=None, max_length=IDEMPOTENCY_KEY_MAX_LENGTH),
    ) -> dict:
        filename = (file.filename or "").strip()
        extension = filename[filename.rfind("."):].lower() if "." in filename else ""
        if extension not in _UPLOAD_EXTENSIONS:
            raise HTTPException(
                status_code=422,
                detail={"code": "unsupported_file_type", "error_details": {
                    "error_message": "State can currently read .txt, .md, .pdf, and .docx files. Other formats aren't supported yet.",
                }},
            )
        # Read at most one byte past the limit, so an oversized upload is rejected without loading it all (#619).
        raw = await file.read(_UPLOAD_MAX_BYTES + 1)
        if len(raw) > _UPLOAD_MAX_BYTES:
            raise HTTPException(
                status_code=422,
                detail={"code": "file_too_large", "error_details": {
                    "error_message": "That file is too large to upload as Evidence right now.",
                }},
            )
        # PDF/docx parsing and the database write block, so they run in the worker pool, not the event loop.
        content = (await run_in_threadpool(_extract_upload_text, raw, extension)).strip()
        if not content:
            raise HTTPException(
                status_code=422,
                detail={"code": "empty_file", "error_details": {
                    "error_message": "That file has no readable text to add as Evidence.",
                }},
            )
        _refuse_too_much_text(content)

        project_id = _project_id_from_request(request)
        evidence_id, created = await run_in_threadpool(
            _store_pending_evidence,
            settings,
            project_id,
            content,
            "uploaded_note",
            filename or None,
            idempotency_key,
        )
        if not created:
            response.status_code = 200
            return await run_in_threadpool(_existing_or_refusal, settings, project_id, evidence_id)
        provider = await run_in_threadpool(_provider_or_not_analyzed, request.app, settings, project_id, evidence_id)
        return _queue(background_tasks, settings, provider, project_id, evidence_id)
