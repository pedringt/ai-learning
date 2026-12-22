"""Dec 21 production deep QA, in a real browser: what the Project Health page shows for the states behind
PH-03, PH-04, PH-05 and PH-09 (docs/qa/prod-deep-qa-2026-12-21-project-health.md).

The model-level rules are covered in implementation-context-prototype/state-project-health-qa-dec21-tests.js.
These load project-health.html and answer every /api/ request from canned JSON, so the wiring from the signals
to the card, the Overview and the Releases tab is checked too. The page is served from this checkout through a
made-up http origin (fetch() cannot read file:// URLs, so the signals would all fail to load from a file page).
No network, no model calls; a non-GET request fails the test.
"""
from __future__ import annotations

import json
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import Error as PlaywrightError, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://project-health.test"
CONTENT_TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml"}
_CHROMIUM_FALLBACKS = ("/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome",
                       "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
GREEN = "rgb(234, 248, 241)"
SHA = "beac15fa51f5c815000596ee3e43be85aa640042"


def _launch(pw):
    try:
        return pw.chromium.launch(headless=True, args=["--no-sandbox"])
    except PlaywrightError:
        for candidate in _CHROMIUM_FALLBACKS:
            if Path(candidate).exists():
                return pw.chromium.launch(headless=True, executable_path=candidate, args=["--no-sandbox"])
        raise


def _run(suite, created_at, **scores):
    return {"suite": suite, "run_kind": "controlled_eval", "build": SHA, "provider": "anthropic",
            "model_identifier": "claude-haiku-5-5", "total": 16, "errors": 0, "high_severity_failures": 0,
            "failed_cases": 0, "overall_pass_rate": 1, "created_at": created_at, "failure_details": [], **scores}


def _state_quality():
    review = _run("review_interpretation", "2026-12-21 22:11:19", interpretation_accuracy=1)
    ask = _run("ask_quality", "2026-12-21 22:11:20", ask_grounding=1, uncertainty_accuracy=1, open_item_accuracy=1,
               authority_accuracy=1)
    return {"live_review_quality": {"resolved_reviews": 0}, "controlled_evals": {
        "latest_review_interpretation": review, "latest_ask_quality": ask, "recent": [ask, review]}}


def _delivery(vercel=None, failed_checks=()):
    return {"branch": "main", "sha": SHA, "updatedAt": "2026-12-11T22:14:32Z",
            "message": "Merge pull request #771 from pedringt/staging\n\nRelease: a State change",
            "vercel": vercel or {"kind": "good", "label": "Vercel deploy healthy", "contexts": []},
            "failedChecks": list(failed_checks)}


def _github(delivery, behavior_changed="2026-12-10T05:07:32Z"):
    return {"project": "state", "environment": "production", "delivery": {"ok": True, "value": delivery},
            "staging": None, "openPullRequests": {"ok": True, "value": []}, "authenticated": True,
            "evalBehavior": {"ok": True, "value": {"sha": SHA, "updatedAt": behavior_changed,
                                                   "contractUpdatedAt": "2026-12-10T05:07:32Z"}}}


def _backend(ok=True):
    return {"project": "state", "signal": "production-render", "render": {"configured": True, "environments": {
        "production": {"ok": ok, "status": 200 if ok else 502, "latency_ms": 400, "build": SHA[:12]}}}}


ACTIVITY = {"project": "state", "activity": {"configured": True, "available": True, "lookback_days": 7,
            "deployments": {"total": 1, "failed": 0, "skipped": 0, "ready": 1, "recent_failures": []},
            "runtime": {"available": False, "coverage": "not_monitored", "issues": []}}}


def _open_state(browser, *, github, backend=_backend(), width=1280):
    """Loads the page with State's core signals answered. backend=None fails the production-backend request."""
    page = browser.new_page(viewport={"width": width, "height": 900})
    writes: list[str] = []

    def stub(route):
        request = route.request
        url = urlparse(request.url)
        if request.method != "GET":
            writes.append(request.url)
            return route.abort()
        if not request.url.startswith(ORIGIN + "/"):
            return route.abort()
        if not url.path.startswith("/api/"):
            file = ROOT / url.path.lstrip("/")
            if file.suffix not in CONTENT_TYPES or not file.is_file():
                return route.fulfill(status=404, body="")
            return route.fulfill(status=200, content_type=CONTENT_TYPES[file.suffix], body=file.read_text("utf-8"))
        query = {key: values[0] for key, values in parse_qs(url.query).items()}
        body = None
        if query.get("project", "state") == "state":
            if url.path.endswith("/api/project-health-github"):
                body = github
            elif url.path.endswith("/api/project-health-state-quality"):
                body = _state_quality()
            elif url.path.endswith("/api/project-health-activity"):
                body = ACTIVITY
            elif url.path.endswith("/api/project-health-platform") and query.get("signal") == "production-render":
                body = backend
        if body is None:
            return route.fulfill(status=503, content_type="application/json",
                                 body=json.dumps({"detail": "stubbed in tests"}))
        route.fulfill(status=200, content_type="application/json", body=json.dumps(body))

    page.route("**/*", stub)
    page.goto(ORIGIN + "/project-health.html")
    page.wait_for_function(
        "() => { const s=document.getElementById('status'), b=document.getElementById('refreshButton');"
        " return s && b && !b.disabled && /Refreshed|Partly refreshed|Refresh failed/.test(s.textContent||''); }",
        timeout=30000)
    page.wait_for_selector(".mock-release-version span", state="attached", timeout=15000)
    return page, writes


def _release_pill(page):
    return page.eval_on_selector(
        ".mock-release-version span",
        "e => ({text: e.textContent, cls: e.className, bg: getComputedStyle(e).backgroundColor})")


@pytest.fixture()
def browser():
    pw = sync_playwright().start()
    instance = _launch(pw)
    try:
        yield instance
    finally:
        instance.close()
        pw.stop()


def test_a_healthy_release_reads_healthy_with_a_green_pill(browser):
    """The baseline the other tests change one signal of."""
    page, writes = _open_state(browser, github=_github(_delivery()))
    assert page.inner_text("#detailHeaderStatus") == "Healthy"
    pill = _release_pill(page)
    assert pill["text"] == "Deployment succeeded" and pill["bg"] == GREEN, pill
    assert writes == []


@pytest.mark.parametrize("width", [375, 1280])
def test_ph09_the_release_pill_is_not_green_when_the_release_needs_attention(browser, width):
    failed = [{"name": "python", "conclusion": "failure", "title": "", "url": None}]
    page, _ = _open_state(browser, github=_github(_delivery(failed_checks=failed)), width=width)
    pill = _release_pill(page)
    assert pill["text"] == "Needs attention", pill
    assert "bad" in pill["cls"].split() and pill["bg"] != GREEN, pill


def test_ph03_an_unknown_deploy_status_is_not_healthy_on_the_card_or_overview(browser):
    unknown = {"kind": "unknown", "label": "No Vercel status found", "contexts": []}
    page, _ = _open_state(browser, github=_github(_delivery(vercel=unknown)))
    assert page.inner_text("#detailHeaderStatus") == "Watch"
    card = page.inner_text('#projectCards .project-switcher-item[data-project="state"]')
    assert "Deployment status is not connected" in card and "Healthy" not in card, card
    banner = page.inner_text(".mock-attention-banner")
    assert "Deployment status is not connected" in banner, banner
    assert "Everything looks healthy" not in banner and "Nothing needs attention" not in banner, banner
    # PH-09: "Watch" is amber, not green.
    pill = _release_pill(page)
    assert pill["text"] == "Watch" and "warn" in pill["cls"].split() and pill["bg"] != GREEN, pill
    # The Releases tab says the same thing, and does not call it "still finishing".
    page.click('#projectTabs [data-tab="releases"]')
    delivery = page.inner_text("#deliveryPanel")
    assert "Deployment status is not connected" in delivery and "still finishing" not in delivery, delivery


def test_ph04_a_backend_outage_leads_the_card_and_overview_when_other_items_are_open(browser):
    # A State behavior change after the eval runs makes them stale: a Watch item that used to hide the outage.
    page, _ = _open_state(browser, github=_github(_delivery(), behavior_changed="2026-12-22T01:00:00Z"),
                          backend=_backend(ok=False))
    assert page.inner_text("#detailHeaderStatus") == "Needs attention"
    card = page.inner_text('#projectCards .project-switcher-item[data-project="state"]')
    assert "Production service is unavailable" in card, card
    banner = page.inner_text(".mock-attention-banner")
    assert "2 issues need your review" in banner, banner
    assert banner.index("Production service is unavailable") < banner.index("AI evals need to be rerun"), banner


def test_ph05_the_runtime_card_says_couldnt_check_when_the_backend_check_failed(browser):
    page, _ = _open_state(browser, github=_github(_delivery()), backend=None)
    assert page.inner_text("#detailHeaderStatus") == "Incomplete"
    assert "Production backend" in page.inner_text(".mock-attention-banner")
    page.click('#projectTabs [data-tab="releases"]')
    runtime = page.inner_text("#deliveryPanel .delivery-concept")
    assert "Couldn\u2019t check" in runtime, runtime
    assert "Healthy" not in runtime and "is deployed" not in runtime, runtime
