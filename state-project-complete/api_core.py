"""FastAPI wrapper for State's interpretation and human-review workflows."""

from __future__ import annotations

import asyncio
import re
import io
import json
import os
from collections import OrderedDict
from contextlib import asynccontextmanager, contextmanager
from contextvars import ContextVar
from copy import deepcopy
from threading import Event, Lock
from typing import Literal
import logging
import secrets
import uuid
import time

from fastapi import FastAPI, File, Form, HTTPException, Query, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.responses import RedirectResponse, StreamingResponse
import anyio
from starlette.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict, Field, field_validator

from anthropic_provider import AnthropicProvider
from database_migration_backed import initialize_db
from db import DB_ERRORS, connect, project_id_of
from project_scope import ProjectUnavailableError, project_unavailable_http, scope_connection
from product_analytics import ProductEventInput, _insert_event, review_conflict_kind
from spend_guard import AI_BUDGET_MESSAGE, DailySpendCapReached, check_daily_budget, is_ai_budget_exhausted
from extension_points import ExtensionPoint
from evidence_intake import (
    IDEMPOTENCY_KEY_MAX_LENGTH, clean_idempotency_key, failed_analysis_exception,
    latest_interpretation_record_id, linked_review_ids, not_analyzed_exception, record_analysis_not_run,
    store_evidence,
)
from interpretation_pipeline_integrated import InterpretationProvider, new_id
from interpretation_pipeline_integrated import process_evidence as _pipeline_process_evidence
from openai_provider import OpenAIProvider
from upload_text import UPLOAD_EXTENSIONS as _UPLOAD_EXTENSIONS, UPLOAD_MAX_BYTES as _UPLOAD_MAX_BYTES
from upload_text import extract_upload_text as _extract_upload_text, refuse_too_much_text as _refuse_too_much_text
from seed_demo import (
    SEEDED_PROJECT_IDS, bootstrap_demo_data, bootstrap_juniper_demo_data, delete_project_data, reset_demo_data,
)
from ask_contract import AskRequest
from api_models import (  # noqa: F401  (re-exported for existing importers)
    EvidenceInput,
    ProposalAdjustmentInput,
    ResolutionInput,
    ProjectSwitchInput,
    ProjectCreateInput,
    ProjectRuleInput,
    DraftNoteInput,
    DraftNoteUpdate,
    SlackChannelUpdate,
    QuestionBlockingInput,
    RecheckDaysInput,
    StillTrueInput,
    QuestionInput,
)
from ask_provider import LiveAskProvider
from ask_service import ask_cache_key, ask_today, run_ask, stream_ask_events
from ask_software_answers import zone_for_asker
from slack_intake_service import (
    DEFAULT_QUIET_WINDOW_SECONDS,
    ensure_channel_approved,
    handle_slack_event,
    run_checkpoint_poll_loop,
)
from slack_oauth_service import SlackOAuthError, build_authorize_url, disconnect_most_recent, exchange_code_for_token, save_connection
from slack_relevance_service import ProviderRelevanceClassifier, run_relevance_poll_loop
from slack_signing import SlackSignatureError, verify_slack_request
def _build_rev() -> str:
    """Identify the running build.

    Render injects RENDER_GIT_COMMIT with the deployed commit SHA, so /health
    reports what is actually running rather than a string someone remembered to
    edit. The previous hand-maintained literal could -- and did -- outlive the
    commit it named. The fallback keeps local runs and non-Render hosts honest
    about being exactly that.
    """
    sha = (os.getenv("RENDER_GIT_COMMIT") or "").strip()
    if sha:
        return sha[:12]
    return os.getenv("STATE_BUILD_REV", "local-dev").strip() or "local-dev"


STATE_BUILD_REV = _build_rev()
logger = logging.getLogger("state.api")

# state.md QA follow-up: the active project used to be resolved purely from a
# shared, global `active_project` DB row. A stale browser tab -- one that had
# not re-synced after another tab called /api/projects/switch -- would still
# have its writes land wherever the *server* currently pointed, silently and
# invisibly. Each request now carries the project the client actually
# believes is active (X-State-Project-Id), captured here per-request via a
# contextvar so get_connection() can honor it without every route handler
# needing to accept a Request parameter. The DB row remains only as the
# bootstrap default for a client that hasn't loaded a project yet.
_request_project_id: ContextVar[str | None] = ContextVar("_request_project_id", default=None)
# #709: a request naming a project that no longer exists is refused (project_unavailable) instead of silently
# landing in the shared active_project row. Only routes that manage projects themselves (listing, creating,
# switching, deleting) still answer for such a tab, so it can choose another project.
_request_project_optional: ContextVar[bool] = ContextVar("_request_project_optional", default=False)
_PROJECT_MANAGEMENT_PATH = re.compile(r"^/api/projects(/.*)?$")


from review_service import (
    ReviewConflictError,
    ReviewNotFoundError,
    list_evidence,
    list_history,
    list_state,
    list_project_areas,
    list_questions,
    get_question,
    question_details,
    with_linked_evidence,
    create_question,
    stop_question,
    list_project_rules,
    create_project_rule,
    delete_project_rule,
    list_draft_notes,
    create_draft_note,
    update_draft_note,
    delete_draft_note,
    update_question_blocking,
)
from review_service import resolve_review as _review_service_resolve_review
from state_confirmations import (
    StateItemNotFoundError,
    confirm_still_true,
    list_still_true_confirmations,
    project_recheck_days,
    set_item_recheck_days,
    set_project_recheck_days,
)
# The presented Review list (an extension point; Baseline hides routine Starting
# State creates from it). Raw rows stay in review_service.list_reviews.
from review_service import list_presented_reviews as list_reviews


class AskResponseCache:
    """Small process-local cache for repeated, unchanged grounded questions."""

    def __init__(self, max_entries: int = 32):
        self.max_entries = max_entries
        self._items: OrderedDict[str, dict] = OrderedDict()
        self._lock = Lock()

    def get(self, key: str) -> dict | None:
        with self._lock:
            value = self._items.get(key)
            if value is None:
                return None
            self._items.move_to_end(key)
            result = deepcopy(value)
            timing = result.setdefault("timing", {})
            timing["cache_hit"] = True
            # Report this response's own cost, not the original call's. Carrying
            # the first request's provider_ms forward made a sub-millisecond
            # cache hit read as a 68-second model call in the logs.
            timing["provider_ms"] = 0
            timing["context_ms"] = 0
            timing["validation_ms"] = 0
            timing["total_ms"] = 0
            return result

    def put(self, key: str, value: dict) -> None:
        with self._lock:
            self._items[key] = deepcopy(value)
            self._items.move_to_end(key)
            while len(self._items) > self.max_entries:
                self._items.popitem(last=False)


class Settings(BaseModel):
    model_config = ConfigDict(extra="forbid")
    database_url: str | None = None
    # Backward-compatible local/test path. Production should use DATABASE_URL.
    database_path: str | None = None
    provider: Literal["anthropic", "openai"] = "anthropic"
    cors_origins: list[str] = Field(default_factory=list)
    demo_bootstrap: bool = False
    slack_signing_secret: str | None = None
    # Single-workspace validation guard for Phase 1: when set, events from any
    # other team_id are rejected before any processing, so a staging Slack
    # app cannot feed a production deployment (or vice versa).
    slack_team_id: str | None = None
    # Opt-in: unset means the checkpoint quiet-window poll loop does not run
    # at all (used for local dev and tests). Set SLACK_CHECKPOINT_POLL_SECONDS
    # to enable it in a deployed environment.
    slack_checkpoint_poll_seconds: int | None = None
    # There is no admin UI for channel approval in Phase 1, and staging's
    # database is ephemeral (SQLite on the container, reset on every
    # redeploy). Approving the test channel at startup -- the same way demo
    # data already re-seeds on startup -- means it survives every redeploy
    # without a manual DB step.
    slack_test_channel_id: str | None = None
    slack_test_channel_name: str | None = None
    # Defaults to the product-intended 15 minutes (DEFAULT_QUIET_WINDOW_SECONDS).
    # Override with SLACK_QUIET_WINDOW_SECONDS for faster manual testing --
    # e.g. staging while iterating on the relevance/Evidence pipeline live.
    slack_quiet_window_seconds: int | None = None
    # Opt-in like slack_checkpoint_poll_seconds: unset means the Phase 2
    # relevance-evaluation loop does not run (local dev and tests, and any
    # deployment that hasn't explicitly turned it on). Set
    # SLACK_RELEVANCE_POLL_SECONDS to enable it.
    slack_relevance_poll_seconds: int | None = None
    # The self-serve "Connect Slack" OAuth flow. All four must be set for
    # the Connect button to work; public_base_url/frontend_base_url are
    # required (not derived from the incoming request) because this service
    # runs behind Render's proxy without --proxy-headers, so request.base_url
    # would report plain http and silently mismatch the https redirect_uri
    # registered in the Slack app.
    slack_client_id: str | None = None
    slack_client_secret: str | None = None
    public_base_url: str | None = None
    frontend_base_url: str | None = None
    environment: str = "staging"

    def connection_url(self) -> str:
        if self.database_url:
            return self.database_url
        if self.database_path:
            return f"sqlite://{self.database_path}"
        raise RuntimeError("No database configured")

    @classmethod
    def from_env(cls) -> "Settings":
        configured_origins = [x.strip() for x in os.getenv("CORS_ORIGINS", "http://localhost:8000").split(",") if x.strip()]
        portfolio_origins = [
            "https://contextswitch.tech",
            "https://www.contextswitch.tech",
            "https://state.contextswitch.tech",
        ]
        origins = list(dict.fromkeys([*configured_origins, *portfolio_origins]))
        database_url = os.getenv("DATABASE_URL")
        return cls(
            database_url=database_url,
            provider=os.getenv("STATE_PROVIDER", "anthropic").lower(),
            cors_origins=origins,
            # This repository is the Northstar demo. Default the realistic demo
            # bootstrap on for environment-loaded deployments so an existing
            # Render service does not depend on Blueprint env-var resync. Set
            # STATE_DEMO_BOOTSTRAP=0 to disable it explicitly.
            demo_bootstrap=os.getenv("STATE_DEMO_BOOTSTRAP", "1").strip().lower() in {"1", "true", "yes"},
            slack_signing_secret=os.getenv("SLACK_SIGNING_SECRET"),
            slack_team_id=os.getenv("SLACK_TEAM_ID"),
            slack_checkpoint_poll_seconds=(
                int(raw) if (raw := os.getenv("SLACK_CHECKPOINT_POLL_SECONDS", "").strip()).isdigit() else None
            ),
            slack_test_channel_id=os.getenv("SLACK_TEST_CHANNEL_ID"),
            slack_test_channel_name=os.getenv("SLACK_TEST_CHANNEL_NAME", "state-test"),
            slack_quiet_window_seconds=(
                int(raw) if (raw := os.getenv("SLACK_QUIET_WINDOW_SECONDS", "").strip()).isdigit() else None
            ),
            slack_relevance_poll_seconds=(
                int(raw) if (raw := os.getenv("SLACK_RELEVANCE_POLL_SECONDS", "").strip()).isdigit() else None
            ),
            slack_client_id=os.getenv("SLACK_CLIENT_ID"),
            slack_client_secret=os.getenv("SLACK_CLIENT_SECRET"),
            public_base_url=(os.getenv("STATE_PUBLIC_BASE_URL", "").strip().rstrip("/") or None),
            frontend_base_url=(os.getenv("STATE_FRONTEND_BASE_URL", "").strip().rstrip("/") or None),
            # Render sets RENDER_GIT_BRANCH; without it, an unset STATE_ENVIRONMENT labelled production rows "staging".
            environment=(
                os.getenv("STATE_ENVIRONMENT")
                or ("production" if os.getenv("RENDER_GIT_BRANCH") == "main" else "staging")
            ).strip().lower(),
        )


def _core_provider_from_env(settings: Settings) -> InterpretationProvider:
    if settings.provider == "anthropic":
        if not os.getenv("ANTHROPIC_API_KEY"):
            raise RuntimeError("ANTHROPIC_API_KEY is required when STATE_PROVIDER=anthropic")
        model = (os.getenv("CLAUDE_MODEL") or "claude-haiku-5-5")
        return AnthropicProvider(
            model_identifier=model,
            api_key=os.environ["ANTHROPIC_API_KEY"]
        )
    if not os.getenv("OPENAI_API_KEY"):
        raise RuntimeError("OPENAI_API_KEY is required when STATE_PROVIDER=openai")
    return OpenAIProvider(api_key=os.environ["OPENAI_API_KEY"])


# Extension points (#502). The route closures below call these by name; Baseline
# Setup adds its layers once through baseline_composition.compose_baseline_runtime(),
# which api.py runs before building the app. Nothing reassigns these globals.
#
# - process_evidence: the interpretation pipeline. Baseline adds metadata
#   persistence (area/topic hints, chunk coverage). Also read by
#   baseline_async_intake and baseline_manual_setup.
# - resolve_review: Review resolution. Baseline organizes accepted facts into areas.
# - _provider_from_env: the deployed provider factory. Baseline swaps in its
#   chunking/area-aware provider classes. Also read by baseline_async_intake.
process_evidence = ExtensionPoint("api_core.process_evidence", _pipeline_process_evidence)
resolve_review = ExtensionPoint("api_core.resolve_review", _review_service_resolve_review)
_provider_from_env = ExtensionPoint("api_core._provider_from_env", _core_provider_from_env)



# Slack OAuth start/callback state tokens live in memory for the 10-minute round trip. Each start used to add one that
# only a completed callback removed, so repeated starts grew memory until restart (#619). Expired tokens are dropped on
# each start, and at most _OAUTH_STATE_LIMIT are kept (the oldest go first).
_OAUTH_STATE_TTL_SECONDS = 600
_OAUTH_STATE_LIMIT = 500


def _remember_oauth_state(states: dict, state: str, now: float) -> None:
    for key, expiry in list(states.items()):
        if expiry <= now:
            states.pop(key, None)
    while len(states) >= _OAUTH_STATE_LIMIT:
        oldest = min(states.items(), key=lambda item: item[1], default=None)
        if oldest is None:
            break
        states.pop(oldest[0], None)
    states[state] = now + _OAUTH_STATE_TTL_SECONDS

def create_app(settings: Settings | None = None, provider: InterpretationProvider | None = None, ask_provider=None) -> FastAPI:
    settings = settings or Settings.from_env()

    @contextmanager
    def get_connection():
        """Get a database connection using the unified abstraction.

        state.md #114: also resolves the active project onto the connection
        (connection.project_id), so every existing handler below becomes
        project-aware for free -- none of their own bodies need to change.

        Resolution order: the requesting client's own X-State-Project-Id
        header (see _request_project_id above) wins, so each browser tab's
        writes land wherever *it* believes it is, independent of what any
        other tab most recently switched the shared active_project row to.
        #709: a header naming a project that no longer exists is refused
        with 404 project_unavailable (see project_scope.py); it never falls
        back. The shared row is used only when no header is sent -- the
        bootstrap default for a client that hasn't loaded a project yet, or
        a caller that predates the header. The active_project table may not
        exist yet (the very first connection opened during lifespan
        startup, before initialize_db() has run its migrations) -- in that
        case the Connection's own 'northstar' default stands, which is
        correct for a brand-new database anyway.
        """
        connection = connect(settings.connection_url())
        try:
            try:
                scope_connection(connection, _request_project_id.get(),
                                 allow_unavailable=_request_project_optional.get())
            except ProjectUnavailableError as exc:
                raise project_unavailable_http(exc.project_id) from None
            yield connection
        finally:
            connection.close()

    def _with_seeded_flag(project: dict) -> dict:
        """Issue #140 follow-up (blank-project lifecycle controls): every
        project-shaped API response carries `seeded` so the frontend can show
        Reset for the two curated demo projects and Delete for everything
        else, without hardcoding project ids client-side.
        """
        return {**project, "seeded": project["id"] in SEEDED_PROJECT_IDS}

    def _active_project_summary(connection) -> dict:
        row = connection.execute(
            "SELECT id, name FROM projects WHERE id=?", (connection.project_id,)
        ).fetchone()
        project = dict(row) if row else {"id": connection.project_id, "name": connection.project_id.title()}
        return _with_seeded_flag(project)

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        """Initialize database on startup."""
        logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
        logger.info("Starting build %s", STATE_BUILD_REV)
        with get_connection() as connection:
            initialize_db(connection)
            if settings.demo_bootstrap:
                seeded = bootstrap_demo_data(connection)
                logger.info("Demo bootstrap (Northstar): %s", seeded)
                # state.md #114: seed the second, contrasting project too, so
                # it's selectable immediately without a manual API call.
                juniper_seeded = bootstrap_juniper_demo_data(connection)
                logger.info("Demo bootstrap (Juniper Office Move): %s", juniper_seeded)
            if settings.slack_team_id and settings.slack_test_channel_id:
                ensure_channel_approved(
                    connection,
                    team_id=settings.slack_team_id,
                    channel_id=settings.slack_test_channel_id,
                    channel_name=settings.slack_test_channel_name,
                )
                connection.commit()
        if app.state.provider is None:
            try:
                app.state.provider = _provider_from_env(settings)
            except RuntimeError as exc:
                logger.warning("Provider not initialized at startup: %s", exc)
        if app.state.ask_provider is None and app.state.provider is not None:
            app.state.ask_provider = LiveAskProvider(app.state.provider)
        checkpoint_task = None
        if settings.slack_checkpoint_poll_seconds:
            checkpoint_task = asyncio.create_task(
                run_checkpoint_poll_loop(get_connection, settings.slack_checkpoint_poll_seconds, logger)
            )
        relevance_task = None
        if settings.slack_relevance_poll_seconds:
            if app.state.provider is None:
                logger.warning(
                    "SLACK_RELEVANCE_POLL_SECONDS is set but no provider is configured; "
                    "relevance evaluation will not run."
                )
            else:
                relevance_task = asyncio.create_task(
                    run_relevance_poll_loop(
                        get_connection,
                        ProviderRelevanceClassifier(app.state.provider),
                        app.state.provider,
                        settings.slack_relevance_poll_seconds,
                        logger,
                    )
                )
        yield
        for task in (checkpoint_task, relevance_task):
            if task is not None:
                task.cancel()
                try:
                    await task
                except asyncio.CancelledError:
                    pass

    app = FastAPI(title="State API", version="0.1.0", lifespan=lifespan)
    app.state.provider = provider
    app.state.ask_provider = ask_provider
    app.state.ask_cache = AskResponseCache()
    app.state.settings = settings
    # CSRF guard for the OAuth redirect round trip: a short-lived, single-use
    # token minted at /oauth/start and consumed at /oauth/callback. In-memory
    # is fine for a single-instance service (WEB_CONCURRENCY=1); a lost token
    # on restart just means an in-flight OAuth attempt has to be retried.
    app.state.slack_oauth_states = {}
    # Registered before CORSMiddleware so CORS wraps it and a 429 reaches the browser readable.
    # #529: every route that can start a paid model call, checked against the daily spend cap before
    # any work starts. Routes that don't call a model are never blocked.
    _MODEL_CALL_ROUTES = re.compile(
        r"^/api/(ask|ask/stream|evidence|evidence/upload|evidence/[^/]+/reanalyze|"
        r"baseline/evidence|baseline/evidence/upload|baseline/finish)$"
    )
    # #731 / DEC-036: Evidence intake routes save the note first and check the cap themselves, so a capped
    # submission is kept as "Saved, but not analyzed" (429 with its evidence_id) instead of being refused here.
    _INTAKE_ROUTES = re.compile(r"^/api/(evidence|evidence/upload|baseline/evidence|baseline/evidence/upload)$")

    @app.middleware("http")
    async def daily_spend_cap_middleware(request: Request, call_next):
        if request.method == "POST" and _MODEL_CALL_ROUTES.match(request.url.path):
            enforce_cap = not _INTAKE_ROUTES.match(request.url.path)

            def check_budget() -> None:
                with get_connection() as connection:
                    if enforce_cap:
                        check_daily_budget(connection)
            try:
                await run_in_threadpool(check_budget)
            except DailySpendCapReached as exc:
                return JSONResponse(status_code=429, content={"detail": str(exc), "code": "daily_spend_cap"})
            except HTTPException as exc:
                # #709: the request named a project that no longer exists; refuse it here, before any model call.
                return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})
        return await call_next(request)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "X-State-Project-Id"],
    )

    @app.middleware("http")
    async def request_id_middleware(request: Request, call_next):
        request_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex[:12]
        project_token = _request_project_id.set(request.headers.get("X-State-Project-Id") or None)
        optional_token = _request_project_optional.set(bool(_PROJECT_MANAGEMENT_PATH.match(request.url.path)))
        started = time.perf_counter()
        try:
            response = await call_next(request)
        finally:
            _request_project_id.reset(project_token)
            _request_project_optional.reset(optional_token)
        elapsed_ms = (time.perf_counter() - started) * 1000
        response.headers["X-Request-ID"] = request_id
        logger.info(
            "request id=%s method=%s path=%s status=%s elapsed_ms=%.0f",
            request_id, request.method, request.url.path, response.status_code, elapsed_ms,
        )
        return response

    @app.get("/health")
    def health() -> dict:
        return {"status": "ok", "build": STATE_BUILD_REV, "demo_bootstrap": settings.demo_bootstrap}

    @app.get("/api/bootstrap")
    def get_bootstrap() -> dict:
        """Load the project workspace in one round trip."""
        with get_connection() as connection:
            return {
                "project": _active_project_summary(connection),
                "state": list_state(connection),
                "evidence": list_evidence(connection),
                "open_reviews": list_reviews(connection, "open"),
                "resolved_reviews": list_reviews(connection, "resolved"),
                "history": list_history(connection),
                "questions": with_linked_evidence(connection, list_questions(connection, "open")),
                "rules": list_project_rules(connection),
                "drafts": list_draft_notes(connection),
                # #678 / DEC-026
                "recheck_days": project_recheck_days(connection),
                "confirmations": list_still_true_confirmations(connection),
            }

    @app.get("/api/projects")
    def get_projects() -> dict:
        """state.md #114: every selectable project, for the project switcher."""
        with get_connection() as connection:
            rows = connection.execute("SELECT id, name FROM projects ORDER BY name").fetchall()
            return {"items": [_with_seeded_flag(dict(row)) for row in rows], "active": _active_project_summary(connection)}

    @app.post("/api/projects")
    def create_project(payload: ProjectCreateInput) -> dict:
        """Issue #129: let a user start a genuinely blank project (no seeded
        state, areas, or rules) so State's bootstrap behavior can be observed
        from nothing rather than only from the seeded Northstar/Juniper demos.
        """
        with get_connection() as connection:
            project_id = new_id("project")
            connection.execute(
                "INSERT INTO projects(id, name) VALUES (?, ?)", (project_id, payload.name)
            )
            connection.commit()
            return _with_seeded_flag({"id": project_id, "name": payload.name})

    @app.post("/api/projects/switch")
    def switch_project(payload: ProjectSwitchInput) -> dict:
        """state.md #114: change the app's single active-project pointer.

        Every subsequent request's get_connection() resolves this new value,
        so switching swaps the entire project context (Current State,
        Reviews, Questions, History, Rules, Ask) without any other endpoint
        needing to know a switch happened.
        """
        with get_connection() as connection:
            exists = connection.execute("SELECT id FROM projects WHERE id=?", (payload.project_id,)).fetchone()
            if exists is None:
                raise HTTPException(status_code=404, detail="Project not found")
            connection.execute("UPDATE active_project SET project_id=? WHERE id=1", (payload.project_id,))
            connection.commit()
            connection.project_id = payload.project_id
            return _active_project_summary(connection)

    @app.get("/api/attention")
    def get_attention() -> dict:
        """Load only the action items needed for the first Workspace view."""
        with get_connection() as connection:
            return {
                "open_reviews": list_reviews(connection, "open"),
                "questions": with_linked_evidence(connection, list_questions(connection, "open")),
            }

    @app.post("/api/demo/reset")
    def post_demo_reset() -> dict:
        if not settings.demo_bootstrap:
            raise HTTPException(status_code=404, detail="Demo reset is unavailable")
        with get_connection() as connection:
            # Blank-project bug report (2026-09-15): a user-created project has
            # no curated baseline to reset TO -- see reset_demo_data's own
            # guard for what this used to silently do instead.
            if connection.project_id not in SEEDED_PROJECT_IDS:
                raise HTTPException(status_code=403, detail="This project has no example baseline to reset to.")
            # state.md #114: resets whichever project is currently active --
            # never both, and never the other project's data (reset_demo_data
            # scopes every delete to this one project_id).
            counts = reset_demo_data(connection, connection.project_id)
            return {"status": "reset", "counts": counts, "seeded": counts}

    @app.delete("/api/projects/{project_id}")
    def delete_project(project_id: str) -> dict:
        """Blank-project bug report (2026-09-15), lifecycle controls: only a
        user-created project can be deleted -- a seeded demo project has
        Reset instead (it's the one thing that would leave the app with no
        curated example to show a reviewer). delete_project_data repoints
        active_project at the fallback project in the same transaction if the
        deleted project was the active one, so this never returns pointing
        at a project that no longer exists.
        """
        with get_connection() as connection:
            exists = connection.execute("SELECT id FROM projects WHERE id=?", (project_id,)).fetchone()
            if exists is None:
                raise HTTPException(status_code=404, detail="Project not found")
            if project_id in SEEDED_PROJECT_IDS:
                raise HTTPException(status_code=403, detail="Seeded example projects can't be deleted. Use Reset instead.")
            was_active = connection.project_id == project_id
            delete_project_data(connection, project_id)
            if was_active:
                connection.project_id = "northstar"
            return {"status": "deleted", "id": project_id, "active": _active_project_summary(connection)}

    @app.get("/api/drafts")
    def get_drafts() -> dict:
        with get_connection() as connection:
            return {"items": list_draft_notes(connection)}

    @app.post("/api/drafts", status_code=201)
    def post_draft(payload: DraftNoteInput) -> dict:
        with get_connection() as connection:
            return create_draft_note(connection, new_id("draft"), payload.title, payload.content)

    @app.patch("/api/drafts/{draft_id}")
    def patch_draft(draft_id: str, payload: DraftNoteUpdate) -> dict:
        with get_connection() as connection:
            try:
                return update_draft_note(connection, draft_id, payload.title, payload.content)
            except ReviewNotFoundError as exc:
                raise HTTPException(status_code=404, detail="Draft note not found") from exc

    @app.delete("/api/drafts/{draft_id}")
    def delete_draft(draft_id: str) -> dict:
        with get_connection() as connection:
            try:
                delete_draft_note(connection, draft_id)
            except ReviewNotFoundError as exc:
                raise HTTPException(status_code=404, detail="Draft note not found") from exc
            return {"draft_id": draft_id, "status": "deleted"}

    def _submit_evidence(
        request: Request,
        content: str,
        source_type: str,
        source_name: str | None = None,
        *,
        idempotency_key: str | None = None,
        response: Response | None = None,
    ) -> dict:
        """Insert one Evidence row and run it through the normal interpretation
        pipeline. Shared by the manual-paste and file-upload intake paths so
        an upload gets the exact same authority/consequentiality treatment as
        typed Evidence -- see interpret_evidence and upload_evidence below.

        #731 / DEC-036: the note is saved before anything else can refuse it. When analysis cannot run (no
        provider, or State's daily spend cap) the saved row is marked failed and the error carries its
        evidence_id, so the person sees "Saved, but not analyzed" with Retry. A repeated idempotency key
        returns the Evidence already stored under it, with its current status, and inserts nothing.
        """
        idempotency_key = clean_idempotency_key(idempotency_key)
        with get_connection() as connection:
            evidence_id, created = store_evidence(
                connection, project_id=connection.project_id, content=content, source_type=source_type,
                source_name=source_name, idempotency_key=idempotency_key,
            )
            if not created:
                if response is not None:
                    response.status_code = 200
                return _existing_evidence_result(connection, evidence_id)

            # The cap is checked first, as the middleware did before #731, so a capped day reads as the budget.
            try:
                check_daily_budget(connection)
            except DailySpendCapReached:
                record_id = record_analysis_not_run(connection, evidence_id, budget=True)
                raise not_analyzed_exception(evidence_id, record_id, budget=True) from None
            selected_provider = request.app.state.provider
            if selected_provider is None:
                try:
                    selected_provider = _provider_from_env(settings)
                except RuntimeError:
                    # The reason (for example a missing key) is configuration; it is logged, never returned.
                    logger.warning("Evidence %s saved but not analyzed: no model provider is available", evidence_id,
                                   exc_info=True)
                    record_id = record_analysis_not_run(connection, evidence_id)
                    raise not_analyzed_exception(evidence_id, record_id) from None

            result = process_evidence(connection, evidence_id=evidence_id, provider=selected_provider)
            reviews = list_reviews(connection, "open")
            created_reviews = [item for item in reviews if item["id"] in result.review_ids]
            if result.processing_status == "failed":
                raise failed_analysis_exception(connection, evidence_id, result.interpretation_record_id)
            return {
                "evidence_id": evidence_id,
                "interpretation_record_id": result.interpretation_record_id,
                "processing_status": result.processing_status,
                "reviews": created_reviews,
            }

    def _existing_evidence_result(connection, evidence_id: str) -> dict:
        """#731: a resubmission with a known idempotency key gets the first submission's outcome back."""
        row = connection.execute(
            "SELECT processing_status FROM evidence WHERE id=? AND project_id=?", (evidence_id, connection.project_id)
        ).fetchone()
        status = row["processing_status"] if row is not None else "pending"
        record_id = latest_interpretation_record_id(connection, evidence_id)
        if status == "failed":
            raise failed_analysis_exception(connection, evidence_id, record_id)
        linked = linked_review_ids(connection, evidence_id) if status == "processed" else set()
        reviews = [item for item in list_reviews(connection, "open") if item["id"] in linked] if linked else []
        return {
            "evidence_id": evidence_id,
            "interpretation_record_id": record_id if status == "processed" else None,
            # Same vocabulary as a fresh submission's response (the interpretation outcome, not the column).
            "processing_status": "succeeded" if status == "processed" else status,
            "reviews": reviews,
            "idempotent_replay": True,
        }

    @app.post("/api/evidence", status_code=201)
    def interpret_evidence(payload: EvidenceInput, request: Request, response: Response) -> dict:
        return _submit_evidence(
            request, payload.content.strip(), payload.source_type,
            idempotency_key=payload.idempotency_key, response=response,
        )

    # Issue #140: the simplest reliable upload set -- plain text and Markdown,
    # matching what the product goal called for first. docx/pdf extraction
    # is real added surface area (new dependencies, format-specific failure
    # modes) and deliberately deferred rather than bundled in here.
    # Issue #140 follow-up: realistic project inputs (briefs, requirements,
    # meeting docs, reports) beyond plain text/Markdown. Deliberately not
    # csv/xlsx/pptx/images/audio/video/zip yet -- each needs its own
    # extraction approach and failure modes; adding them unexamined would
    # risk silently-bad Evidence rather than a clear "not supported" error.
    @app.post("/api/evidence/upload", status_code=201)
    async def upload_evidence(
        request: Request,
        response: Response,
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
        # Parsing a PDF/docx and the interpretation model call are both blocking. Run them in the worker pool
        # like a plain `def` endpoint, or every other request on the instance waits for the upload (Nov 5 audit).
        content = (await run_in_threadpool(_extract_upload_text, raw, extension)).strip()
        if not content:
            raise HTTPException(
                status_code=422,
                detail={"code": "empty_file", "error_details": {
                    "error_message": "That file has no readable text to add as Evidence.",
                }},
            )
        _refuse_too_much_text(content)
        return await run_in_threadpool(
            lambda: _submit_evidence(
                request, content, "uploaded_note", source_name=filename or None,
                idempotency_key=idempotency_key, response=response,
            )
        )

    def _reanalyze(request: Request, evidence_id: str, *, user_requested_maintenance: bool = False, failure_message: str) -> dict:
        selected_provider = request.app.state.provider
        if selected_provider is None:
            try:
                selected_provider = _provider_from_env(settings)
                request.app.state.provider = selected_provider
            except RuntimeError:
                # #731: never return configuration text (for example a missing-key message) to the browser.
                logger.warning("Reanalysis of %s refused: no model provider is available", evidence_id, exc_info=True)
                raise HTTPException(status_code=503, detail={
                    "code": "provider_error",
                    "evidence_id": evidence_id,
                    "interpretation_record_id": None,
                    "error_details": {"error_message": failure_message},
                }) from None
        with get_connection() as connection:
            # Blank-project bug report (2026-09-15) pattern repeated: this
            # existence check used to be unscoped by project, so an
            # evidence_id from another project would pass it and then hit
            # process_evidence()'s own project-scoped SELECT, raising an
            # uncaught KeyError (a 500) instead of a clean 404.
            exists = connection.execute(
                "SELECT id FROM evidence WHERE id=? AND project_id=?", (evidence_id, connection.project_id)
            ).fetchone()
            if exists is None:
                raise HTTPException(status_code=404, detail="Evidence not found")
            result = process_evidence(
                connection, evidence_id=evidence_id, provider=selected_provider,
                user_requested_maintenance=user_requested_maintenance,
            )
            reviews = list_reviews(connection, "open")
            created_reviews = [item for item in reviews if item["id"] in result.review_ids]
            if result.processing_status == "failed":
                record = connection.execute(
                    "SELECT error_code, structured_result FROM interpretation_records WHERE id=?",
                    (result.interpretation_record_id,),
                ).fetchone()
                error_code = record["error_code"]
                status_code = 503 if error_code == "provider_error" else 422
                if error_code == "provider_error" and is_ai_budget_exhausted(record["structured_result"]):
                    failure_message = AI_BUDGET_MESSAGE
                raise HTTPException(status_code=status_code, detail={
                    "code": error_code,
                    "evidence_id": evidence_id,
                    "interpretation_record_id": result.interpretation_record_id,
                    "error_details": {"error_message": failure_message},
                })
            return {
                "evidence_id": evidence_id,
                "interpretation_record_id": result.interpretation_record_id,
                "processing_status": result.processing_status,
                "reviews": created_reviews,
            }

    @app.post("/api/evidence/{evidence_id}/reanalyze")
    def reanalyze_evidence(evidence_id: str, request: Request) -> dict:
        return _reanalyze(
            request, evidence_id,
            failure_message="The analysis service could not complete this request. Please retry analysis.",
        )

    @app.post("/api/evidence/{evidence_id}/promote")
    def promote_evidence(evidence_id: str, request: Request) -> dict:
        """Explicit human promotion (product direction, 2026-09-15): the
        consequentiality classifier already ran once and found nothing to
        review. The user is telling State this Evidence matters anyway.
        Re-runs interpretation with USER_PROMOTION_GUIDANCE in effect so the
        model doesn't silently decline solely on the consequentiality bar --
        it can still interpret/word the proposal, and normal schema/semantic
        validation plus human Review/accept still apply unchanged. This is
        not a way to write Current State directly.
        """
        return _reanalyze(
            request, evidence_id, user_requested_maintenance=True,
            failure_message="The analysis service could not complete this request. Please try again.",
        )

    @app.get("/api/evidence")
    def get_evidence() -> dict:
        with get_connection() as connection:
            return {"items": list_evidence(connection)}

    @app.get("/api/state")
    def get_state() -> dict:
        with get_connection() as connection:
            return {"items": list_state(connection), "recheck_days": project_recheck_days(connection)}

    # #678 / DEC-026: "Still true", an item's own re-check interval, and the project's re-check reminders.
    @app.post("/api/state/{state_id}/confirm")
    def post_state_confirm(state_id: str, payload: StillTrueInput) -> dict:
        with get_connection() as connection:
            try:
                confirmation = confirm_still_true(connection, state_id, payload.note)
            except StateItemNotFoundError as exc:
                raise HTTPException(status_code=404, detail="Current State item not found") from exc
            return {"confirmation": confirmation, "state": list_state(connection)}

    @app.patch("/api/state/{state_id}/recheck")
    def patch_state_recheck(state_id: str, payload: RecheckDaysInput) -> dict:
        with get_connection() as connection:
            try:
                set_item_recheck_days(connection, state_id, payload.days)
            except StateItemNotFoundError as exc:
                raise HTTPException(status_code=404, detail="Current State item not found") from exc
            return {"state": list_state(connection)}

    @app.patch("/api/project/recheck")
    def patch_project_recheck(payload: RecheckDaysInput) -> dict:
        with get_connection() as connection:
            set_project_recheck_days(connection, payload.days)
            return {"recheck_days": project_recheck_days(connection), "state": list_state(connection)}

    @app.get("/api/project-areas")
    def get_project_areas() -> dict:
        """The project-defined Current State taxonomy (state.md #113) --
        each item in GET /api/state already carries its own area_id/area_name
        denormalized, so this is for introspection/settings use, not required
        for rendering the Project page."""
        with get_connection() as connection:
            return {"items": list_project_areas(connection)}

    @app.get("/api/reviews")
    def get_reviews(status: Literal["open", "resolved"] = Query(default="open")) -> dict:
        with get_connection() as connection:
            return {"items": list_reviews(connection, status)}

    def _record_review_conflict(request: Request, exc: Exception) -> None:
        """#522: count a refused stale/conflicting accept. Metadata only (project, kind of conflict); the
        refusal itself never depends on this write, and a separate connection keeps a Postgres
        transaction aborted by the conflict out of it."""
        try:
            connection = connect(settings.connection_url())
            try:
                _insert_event(connection, ProductEventInput(
                    name="review_conflict_refused",
                    project_id=request.headers.get("X-State-Project-Id") or None,
                    environment=getattr(settings, "environment", None),
                    outcome=getattr(exc, "kind", None) or review_conflict_kind(str(exc)),
                    status_code=409,
                ))
            finally:
                connection.close()
        except Exception:  # broad on purpose: best-effort analytics write on its own connection; the 409 must still return
            logger.warning("Could not record a refused review conflict", exc_info=True)

    @app.post("/api/reviews/{review_id}/resolve")
    def post_resolution(review_id: str, payload: ResolutionInput, request: Request) -> dict:
        adjustments = (
            {item.proposal_id: item.adjusted_statement for item in payload.adjustments}
            if payload.adjustments else None
        )
        with get_connection() as connection:
            try:
                outcome = resolve_review(connection, review_id, payload.decision, payload.note,
                                         expected_question_proposal_id=payload.expected_question_proposal_id,
                                         expected_existing_question_id=payload.expected_existing_question_id,
                                         adjustments=adjustments)
            except ReviewNotFoundError as exc:
                raise HTTPException(status_code=404, detail="Review not found") from exc
            except ReviewConflictError as exc:
                _record_review_conflict(request, exc)
                raise HTTPException(status_code=409, detail=str(exc)) from exc
            return {
                "review_id": review_id,
                "decision": payload.decision,
                **(outcome or {}),
                "questions": with_linked_evidence(connection, list_questions(connection, "open")),
                "state": list_state(connection),
                "open_reviews": list_reviews(connection, "open"),
                "history": list_history(connection),
            }

    @app.get("/api/questions")
    def get_questions(
        status: Literal["open", "resolved", "stopped"] = Query(default="open"),
        limit: int | None = Query(default=None, ge=1, le=100),
        offset: int = Query(default=0, ge=0),
    ) -> dict:
        # Without limit: unchanged for every existing caller. With it (#640 Answered Questions): one page, newest
        # resolved first, and next_offset when there may be more.
        with get_connection() as connection:
            if limit is None:
                return {"items": with_linked_evidence(connection, list_questions(connection, status))}
            page = list_questions(connection, status, limit=limit + 1, offset=offset)
            more = len(page) > limit
            return {"items": with_linked_evidence(connection, page[:limit]), "next_offset": offset + limit if more else None}

    @app.get("/api/questions/{question_id}")
    def get_one_question(question_id: str) -> dict:
        # #640: the Question view opens by id, scoped to the project, so it works for Questions resolved after loading,
        # old Ask cards and later pages; another project's Question is a 404.
        with get_connection() as connection:
            question = get_question(connection, question_id)
            if question is None:
                raise HTTPException(status_code=404, detail="Question not found")
            [item] = with_linked_evidence(connection, [question])
            return {"item": item, "details": question_details(connection, question)}

    @app.post("/api/questions", status_code=201)
    def post_question(payload: QuestionInput) -> dict:
        if payload.blocking and not payload.blocks:
            raise HTTPException(status_code=422, detail="Blocking questions must name the concrete dependency they block")
        with get_connection() as connection:
            item = create_question(connection, new_id("question"), payload.text, origin=payload.origin, blocking=payload.blocking, blocks=payload.blocks)
            return item

    @app.patch("/api/questions/{question_id}/blocking")
    def patch_question_blocking(question_id: str, payload: QuestionBlockingInput) -> dict:
        if payload.blocking and not payload.blocks:
            raise HTTPException(status_code=422, detail="Blocking questions must name the concrete dependency they block")
        with get_connection() as connection:
            try:
                return update_question_blocking(connection, question_id, payload.blocking, payload.blocks)
            except ReviewNotFoundError as exc:
                raise HTTPException(status_code=404, detail="Open question not found") from exc

    @app.post("/api/questions/{question_id}/stop")
    def post_stop_question(question_id: str) -> dict:
        with get_connection() as connection:
            try:
                stop_question(connection, question_id)
            except ReviewNotFoundError as exc:
                raise HTTPException(status_code=404, detail="Open question not found") from exc
            return {"question_id": question_id, "status": "stopped"}

    @app.get("/api/rules")
    def get_project_rules() -> dict:
        with get_connection() as connection:
            return {"items": list_project_rules(connection)}

    @app.post("/api/rules", status_code=201)
    def post_project_rule(payload: ProjectRuleInput) -> dict:
        with get_connection() as connection:
            return create_project_rule(connection, new_id("rule"), payload.text, payload.category)

    @app.delete("/api/rules/{rule_id}")
    def delete_rule(rule_id: str) -> dict:
        with get_connection() as connection:
            try:
                delete_project_rule(connection, rule_id)
            except ReviewNotFoundError as exc:
                raise HTTPException(status_code=404, detail="Project rule not found") from exc
            return {"rule_id": rule_id, "status": "deleted"}

    @app.get("/api/history")
    def get_history() -> dict:
        with get_connection() as connection:
            return {"items": list_history(connection), "confirmations": list_still_true_confirmations(connection)}


    @app.post("/api/ask/stream")
    def post_ask_stream(payload: AskRequest, request: Request):
        selected_ask_provider = request.app.state.ask_provider
        if selected_ask_provider is None:
            selected_provider = request.app.state.provider
            if selected_provider is None:
                try:
                    selected_provider = _provider_from_env(settings)
                    request.app.state.provider = selected_provider
                except RuntimeError as exc:
                    raise HTTPException(status_code=503, detail=str(exc)) from exc
            selected_ask_provider = LiveAskProvider(selected_provider)
            request.app.state.ask_provider = selected_ask_provider

        today = ask_today(payload.client_date)

        def event_stream(cancelled: Event):
            try:
                with get_connection() as connection:
                    cache_key = ask_cache_key(connection, payload.query.strip(), payload.previous_answer, today=today,
                                              asker_zone=zone_for_asker(payload.client_timezone, payload.client_timezone_offset))
                    cached = request.app.state.ask_cache.get(cache_key)
                    if cached is not None:
                        logger.info("Ask cache hit endpoint=stream")
                        yield f"event: final\ndata: {json.dumps(cached, ensure_ascii=False)}\n\n"
                        return
                    try:
                        for event_name, event_payload in stream_ask_events(
                            connection, selected_ask_provider, payload.query.strip(), payload.previous_answer, today=today,
                            cancelled=cancelled, asker_zone=zone_for_asker(payload.client_timezone, payload.client_timezone_offset),
                        ):
                            if event_name == "final":
                                request.app.state.ask_cache.put(cache_key, event_payload)
                            yield f"event: {event_name}\ndata: {json.dumps(event_payload, ensure_ascii=False)}\n\n"
                        return
                    except (ValueError, TypeError, json.JSONDecodeError) as first_exc:
                        # A streamed draft is not authoritative until the completed
                        # structured result passes the same grounding contract used
                        # by normal Ask. Mirror the normal endpoint's one bounded
                        # contract retry instead of turning a recoverable model-format
                        # miss into a visible dead end after the user already saw text.
                        logger.warning("Streaming Ask contract failure; retrying once: %s", first_exc)
                        result = run_ask(
                            connection, selected_ask_provider, payload.query.strip(), payload.previous_answer, today=today,
                            asker_zone=zone_for_asker(payload.client_timezone, payload.client_timezone_offset),
                        )
                        request.app.state.ask_cache.put(cache_key, result)
                        yield f"event: final\ndata: {json.dumps(result, ensure_ascii=False)}\n\n"
            except (ValueError, TypeError, json.JSONDecodeError) as exc:
                logger.warning("Streaming Ask contract failure after retry: %s", exc)
                yield "event: error\ndata: {\"message\": \"Ask could not produce a valid grounded answer\"}\n\n"
            except Exception as exc:  # broad on purpose: stream-level safety net; any provider failure becomes an error event
                logger.exception("Streaming Ask provider failure")
                message = AI_BUDGET_MESSAGE if is_ai_budget_exhausted(exc) else "Ask is temporarily unavailable. Please try again."
                yield f"event: error\ndata: {json.dumps({'message': message})}\n\n"

        async def closing_event_stream():
            # #654: on a client disconnect Starlette cancels the response, but a sync body is read in a worker thread
            # that cannot be interrupted, and it kept reading the provider until its next event (often the end of
            # the answer); nothing then closed it. Abandon that thread on cancel, tell it to stop at the provider's
            # next chunk, and close the generator (which closes the provider stream) once the thread lets go of it.
            cancelled = Event()
            step_lock = Lock()
            events = event_stream(cancelled)

            def step():
                with step_lock:
                    return next(events, None)

            def close():
                with step_lock:
                    events.close()

            try:
                while (chunk := await anyio.to_thread.run_sync(step, abandon_on_cancel=True)) is not None:
                    yield chunk
            finally:
                cancelled.set()
                with anyio.CancelScope(shield=True):
                    await anyio.to_thread.run_sync(close)

        return StreamingResponse(
            closing_event_stream(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
        )

    @app.post("/api/ask")
    def post_ask(payload: AskRequest, request: Request) -> dict:
        selected_ask_provider = request.app.state.ask_provider
        if selected_ask_provider is None:
            selected_provider = request.app.state.provider
            if selected_provider is None:
                try:
                    selected_provider = _provider_from_env(settings)
                    request.app.state.provider = selected_provider
                except RuntimeError as exc:
                    raise HTTPException(status_code=503, detail=str(exc)) from exc
            selected_ask_provider = LiveAskProvider(selected_provider)
            request.app.state.ask_provider = selected_ask_provider
        today = ask_today(payload.client_date)
        try:
            with get_connection() as connection:
                cache_key = ask_cache_key(connection, payload.query.strip(), payload.previous_answer, today=today,
                                              asker_zone=zone_for_asker(payload.client_timezone, payload.client_timezone_offset))
                cached = request.app.state.ask_cache.get(cache_key)
                if cached is not None:
                    logger.info("Ask cache hit endpoint=standard")
                    return cached
                try:
                    result = run_ask(connection, selected_ask_provider, payload.query.strip(), payload.previous_answer, today=today,
                                     asker_zone=zone_for_asker(payload.client_timezone, payload.client_timezone_offset))
                except (ValueError, TypeError) as first_exc:
                    # Model output can occasionally miss the grounded Ask contract even
                    # for a good query. Retry once with the same authoritative context
                    # before surfacing an error; invalid final output still fails closed.
                    logger.warning("Ask contract failure; retrying once: %s", first_exc)
                    result = run_ask(connection, selected_ask_provider, payload.query.strip(), payload.previous_answer, today=today,
                                     asker_zone=zone_for_asker(payload.client_timezone, payload.client_timezone_offset))
                request.app.state.ask_cache.put(cache_key, result)
                timing = result.get("timing", {})
                logger.info(
                    "Ask timing pipeline=%s context_ms=%s provider_ms=%s validation_ms=%s total_ms=%s",
                    timing.get("pipeline"), timing.get("context_ms"), timing.get("provider_ms"),
                    timing.get("validation_ms"), timing.get("total_ms"),
                )
                return result
        except (ValueError, TypeError) as exc:
            logger.warning("Ask contract failure after retry: %s", exc)
            raise HTTPException(status_code=422, detail="Ask could not produce a valid grounded answer") from exc
        except Exception as exc:  # broad on purpose: request-level safety net; any provider failure becomes a 503
            logger.exception("Ask provider failure")
            if is_ai_budget_exhausted(exc):
                raise HTTPException(status_code=503, detail=AI_BUDGET_MESSAGE) from exc
            raise HTTPException(status_code=503, detail="Ask is temporarily unavailable. Please try again.") from exc

    @app.post("/api/integrations/slack/events")
    async def post_slack_events(request: Request) -> dict:
        """Slack Phase 1 deterministic intake boundary.

        Verifies the request, dedupes by Slack's event_id, and updates
        deterministic conversation/checkpoint state. Never calls a model,
        never creates Evidence/Review/Question, never mutates Current State.
        """
        if not settings.slack_signing_secret:
            raise HTTPException(status_code=503, detail="Slack integration is not configured")

        raw_body = await request.body()
        try:
            verify_slack_request(
                signing_secret=settings.slack_signing_secret,
                timestamp_header=request.headers.get("X-Slack-Request-Timestamp"),
                signature_header=request.headers.get("X-Slack-Signature"),
                raw_body=raw_body,
            )
        except SlackSignatureError as exc:
            raise HTTPException(status_code=401, detail=str(exc)) from exc

        try:
            payload = json.loads(raw_body)
        except json.JSONDecodeError as exc:
            raise HTTPException(status_code=400, detail="Malformed Slack event payload") from exc

        if payload.get("type") == "url_verification":
            return {"challenge": payload.get("challenge", "")}

        if settings.slack_team_id and payload.get("team_id") != settings.slack_team_id:
            raise HTTPException(status_code=403, detail="Unrecognized Slack workspace")

        if payload.get("type") != "event_callback":
            # Acknowledge quickly; Phase 1 only processes channel activity events.
            return {"ok": True}

        def record_event() -> dict:
            with get_connection() as connection:
                try:
                    result = handle_slack_event(
                        connection, payload,
                        quiet_window_seconds=settings.slack_quiet_window_seconds or DEFAULT_QUIET_WINDOW_SECONDS
                    )
                except ValueError as exc:
                    raise HTTPException(status_code=400, detail=str(exc)) from exc
                connection.commit()
                return result

        result = await run_in_threadpool(record_event)
        # Structured, no message bodies: team/channel/event identifiers and
        # disposition only, per the Phase 1 observability contract.
        inner_event = payload.get("event") or {}
        logger.info(
            "slack_event team_id=%s channel_id=%s event_type=%s duplicate=%s disposition=%s",
            payload.get("team_id"), inner_event.get("channel"), inner_event.get("type"),
            result.get("duplicate"), result.get("disposition"),
        )
        return {"ok": True, **result}

    @app.get("/api/integrations/slack/channels")
    def get_slack_channels() -> dict:
        """Channels State knows about, with their approval config and basic activity.

        A channel only has a row once Slack has sent an event from it (or it
        was seeded via ensure_channel_approved at startup) -- there is no
        channel-discovery/OAuth flow yet, so this cannot list every channel
        in a workspace, only ones already seen.
        """
        with get_connection() as connection:
            rows = connection.execute(
                "SELECT id, team_id, channel_id, channel_name, enabled, include_threads, include_bots, "
                "ingestion_started_at FROM slack_channels ORDER BY channel_name, channel_id"
            ).fetchall()
            channels = []
            for row in rows:
                last_event = connection.execute(
                    "SELECT MAX(received_at) AS last_event_at FROM slack_events WHERE team_id=? AND channel_id=?",
                    (row["team_id"], row["channel_id"]),
                ).fetchone()
                channels.append({
                    "id": row["id"],
                    "team_id": row["team_id"],
                    "channel_id": row["channel_id"],
                    "channel_name": row["channel_name"],
                    "enabled": bool(row["enabled"]),
                    "include_threads": bool(row["include_threads"]),
                    "include_bots": bool(row["include_bots"]),
                    "ingestion_started_at": row["ingestion_started_at"],
                    "last_event_at": last_event["last_event_at"] if last_event else None,
                })
        return {"items": channels}

    @app.patch("/api/integrations/slack/channels/{channel_row_id}")
    def patch_slack_channel(channel_row_id: str, payload: SlackChannelUpdate) -> dict:
        updates = payload.model_dump(exclude_unset=True)
        if not updates:
            raise HTTPException(status_code=400, detail="No fields to update")
        with get_connection() as connection:
            existing = connection.execute(
                "SELECT id FROM slack_channels WHERE id=?", (channel_row_id,)
            ).fetchone()
            if existing is None:
                raise HTTPException(status_code=404, detail="Slack channel not found")
            if updates.get("enabled") is True:
                # #519: approving a channel binds it to the project it was approved from, so its
                # Evidence lands there instead of always in Northstar.
                updates["project_id"] = project_id_of(connection)
            set_clause = ", ".join(f"{field}=?" for field in updates)
            values = [int(v) if isinstance(v, bool) else v for v in updates.values()]
            connection.execute(
                f"UPDATE slack_channels SET {set_clause} WHERE id=?", (*values, channel_row_id)
            )
            connection.commit()
            row = connection.execute(
                "SELECT id, enabled, include_threads, include_bots FROM slack_channels WHERE id=?",
                (channel_row_id,),
            ).fetchone()
        return {
            "id": row["id"],
            "enabled": bool(row["enabled"]),
            "include_threads": bool(row["include_threads"]),
            "include_bots": bool(row["include_bots"]),
        }

    @app.get("/api/integrations/slack/health")
    def get_slack_health() -> dict:
        """Compact connection/activity health -- not raw logs. See
        docs/architecture/SLACK_INTEGRATION_PLAN.md, "Integration health"."""
        with get_connection() as connection:
            connection_row = connection.execute(
                "SELECT team_id, workspace_name, status, connected_at, last_event_at FROM slack_connections "
                "ORDER BY connected_at DESC LIMIT 1"
            ).fetchone()
            pending = connection.execute(
                "SELECT COUNT(*) AS pending FROM slack_checkpoints sc "
                "LEFT JOIN slack_checkpoint_evaluations sce ON sce.checkpoint_id = sc.id "
                "WHERE sce.id IS NULL"
            ).fetchone()
        if connection_row is None:
            return {"connected": False, "pending_checkpoints": pending["pending"] if pending else 0}
        return {
            "connected": connection_row["status"] == "connected",
            "workspace_name": connection_row["workspace_name"],
            "team_id": connection_row["team_id"],
            "connected_at": connection_row["connected_at"],
            "last_event_at": connection_row["last_event_at"],
            "pending_checkpoints": pending["pending"] if pending else 0,
        }

    @app.get("/api/integrations/slack/oauth/start")
    def slack_oauth_start() -> RedirectResponse:
        if not (settings.slack_client_id and settings.public_base_url):
            raise HTTPException(status_code=503, detail="Slack OAuth is not configured")
        state = secrets.token_urlsafe(24)
        _remember_oauth_state(app.state.slack_oauth_states, state, time.time())
        redirect_uri = f"{settings.public_base_url}/api/integrations/slack/oauth/callback"
        return RedirectResponse(build_authorize_url(client_id=settings.slack_client_id, redirect_uri=redirect_uri, state=state))

    @app.get("/api/integrations/slack/oauth/callback")
    def slack_oauth_callback(code: str | None = None, state: str | None = None, error: str | None = None) -> RedirectResponse:
        if not settings.frontend_base_url:
            raise HTTPException(status_code=503, detail="Slack OAuth is not configured")
        landing = f"{settings.frontend_base_url}?slack_connect={{}}#settings-slack"

        expiry = app.state.slack_oauth_states.pop(state, None) if state else None
        state_is_valid = expiry is not None and expiry > time.time()

        if error or not code or not state_is_valid:
            logger.warning("Slack OAuth callback rejected: error=%s code_present=%s state_valid=%s", error, bool(code), state_is_valid)
            return RedirectResponse(landing.format("error"))

        if not (settings.slack_client_id and settings.slack_client_secret and settings.public_base_url):
            raise HTTPException(status_code=503, detail="Slack OAuth is not configured")

        redirect_uri = f"{settings.public_base_url}/api/integrations/slack/oauth/callback"
        try:
            payload = exchange_code_for_token(
                client_id=settings.slack_client_id, client_secret=settings.slack_client_secret,
                code=code, redirect_uri=redirect_uri,
            )
            team = payload.get("team") or {}
            with get_connection() as connection:
                save_connection(
                    connection, team_id=team.get("id", ""), workspace_name=team.get("name") or "",
                    bot_token=payload.get("access_token") or "", environment=settings.environment,
                )
        except SlackOAuthError as exc:
            logger.warning("Slack OAuth token exchange failed: %s", exc)
            return RedirectResponse(landing.format("error"))

        return RedirectResponse(landing.format("success"))

    @app.post("/api/integrations/slack/disconnect")
    def slack_disconnect() -> dict:
        with get_connection() as connection:
            disconnected = disconnect_most_recent(connection)
        return {"disconnected": disconnected}

    return app

