from __future__ import annotations

import json
import os
import re
from pathlib import Path

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import Error as PlaywrightError, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FRONT = ROOT / "implementation-context-prototype"

# Chromium does not live in the same place on every machine. This suite used to
# hardcode /usr/bin/chromium, which meant it only ran on one laptop; anywhere
# else all twelve tests failed at launch, and Playwright reported a misleading
# "Sync API inside the asyncio loop" error rather than "executable not found".
_CHROMIUM_FALLBACKS = (
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
)


def _launch_chromium(pw):
    """Launch headless Chromium wherever it happens to live on this machine.

    Order: an explicit STATE_CHROMIUM_PATH override, then Playwright's own
    managed browser (correct after `playwright install`), then a system install.
    """
    args = ["--no-sandbox"]
    override = os.environ.get("STATE_CHROMIUM_PATH")
    if override:
        return pw.chromium.launch(headless=True, executable_path=override, args=args)
    try:
        return pw.chromium.launch(headless=True, args=args)
    except PlaywrightError:
        for candidate in _CHROMIUM_FALLBACKS:
            if Path(candidate).exists():
                return pw.chromium.launch(headless=True, executable_path=candidate, args=args)
        raise


def _body_markup() -> str:
    html = (FRONT / "index.html").read_text()
    body = re.search(r"<body>(.*)</body>", html, flags=re.S).group(1)
    return re.sub(r"<script\b.*?</script>", "", body, flags=re.S | re.I)


def _payload(headline: str, summary: str, job: str = "current_fact") -> dict:
    return {
        "selection": {"job": job, "state_ids": [], "review_ids": [], "blocking_question_ids": [], "question_ids": [], "history_ids": [], "evidence_ids": []},
        "answer": {"job": job, "headline": headline, "summary": summary, "sections": [], "source_ids": [], "uncertainty_ids": [], "suggested_refinements": []},
        "timing": {"pipeline": "browser_fake", "context_ms": 1, "provider_ms": 1, "validation_ms": 0, "total_ms": 2},
    }


def _mock_api_script(hydration_ms: int = 120, ask_ms: int = 180, resolved_review_ms: int | None = None) -> str:
    first = json.dumps(_payload("Jane Smith", "Jane Smith is the billing contact."))
    second = json.dumps(_payload("From a recent project update", "The billing-contact answer comes from the recent project update.", "why_or_provenance"))
    resolved_review_ms = hydration_ms if resolved_review_ms is None else resolved_review_ms
    return f"""
      (() => {{
        const sleep=(v,ms)=>new Promise(r=>setTimeout(()=>r(v),ms));
        let askCount=0;
        window.STATE_API={{
          // Fast first-paint path: the Workspace calls getAttention() before the
          // rest of the project loads, so the attention row can render without
          // waiting on the slower resolved-review call below.
          getAttention:()=>sleep({{open_reviews:[],questions:[]}}, {hydration_ms}),
          // Deliberately rejected. These tests exercise the individual-resource
          // fallback path, which is what keeps resolved_review_ms observable as
          // a separate, slower call. The app catches this and retries per resource.
          getBootstrap:()=>Promise.reject(new Error('bootstrap unavailable in this mock')),
          getState:()=>sleep({{items:[]}}, {hydration_ms}),
          getEvidence:()=>sleep({{items:[]}}, {hydration_ms}),
          getReviews:(status)=>sleep({{items:[]}}, status==='resolved'?{resolved_review_ms}:{hydration_ms}),
          getHistory:()=>sleep({{items:[]}}, {hydration_ms}),
          getQuestions:()=>sleep({{items:[]}}, {hydration_ms}),
          getRules:()=>sleep({{items:[]}}, {hydration_ms}),
          getDrafts:()=>sleep({{items:[]}}, {hydration_ms}),
          ask:async(q,prev)=>{{ askCount+=1; await sleep(null,{ask_ms}); return askCount===1 ? {first} : {second}; }},
          createQuestion:async(text)=>({{id:'q-new',text,status:'open',blocking:false,origin:'Added from Workspace'}}),
          resolveReview:async(id,decision)=>{{ await sleep(null,650); return {{review_id:id,decision,state:[],open_reviews:[],history:[]}}; }},
          resetDemo:async()=>({{status:'reset'}}),
          // state.md #114: exercised by ensureProjectsList(), called
          // unconditionally from hydrateBackend() -- without these, every
          // test in this file would throw on load.
          getProjects:()=>sleep({{items:[{{id:'northstar',name:'Northstar'}},{{id:'juniper',name:'Juniper Office Move'}}]}}, {hydration_ms}),
          switchProject:async(projectId)=>({{id:projectId,name:projectId==='juniper'?'Juniper Office Move':'Northstar'}}),
          setActiveProject:()=>{{}},
        }};
      }})();
    """


def _launch_page(hydration_ms: int = 120, ask_ms: int = 180, resolved_review_ms: int | None = None, api_overrides: str = ""):
    pw = sync_playwright().start()
    browser = _launch_chromium(pw)
    page = browser.new_page(viewport={"width": 1398, "height": 986})
    # state-app.css positions the Ask drawer; without it the drawer sits in page flow, which the drawer's background
    # scroll lock (context-product-polish.js since Nov 5) then hides.
    css = (FRONT / "state-shell.css").read_text() + "\n" + (FRONT / "context-tool.css").read_text() + "\n" + (FRONT / "state-app.css").read_text()
    page.set_content(f"<!doctype html><html><head><style>{css}</style></head><body>{_body_markup()}</body></html>")
    page.add_script_tag(content=(FRONT / "context-data.js").read_text())
    page.add_script_tag(content=_mock_api_script(hydration_ms, ask_ms, resolved_review_ms))
    if api_overrides:
        page.add_script_tag(content=api_overrides)
    page.add_script_tag(content=(FRONT / "context-ask.js").read_text())
    page.add_script_tag(content=(FRONT / "context-notes-view.js").read_text())
    page.add_script_tag(content=(FRONT / "context-open-items-view.js").read_text())
    page.add_script_tag(content=(FRONT / "context-project-view.js").read_text())
    page.add_script_tag(content=(FRONT / "context-backend-sync.js").read_text())
    for name in ("context-app-dialogs.js", "context-app-navigation.js", "context-app-hydration.js",
                 "context-app-review-actions.js", "context-app.js"):
        page.add_script_tag(content=(FRONT / name).read_text())
    page.add_script_tag(content=(FRONT / "context-settings.js").read_text())
    page.add_script_tag(content=(FRONT / "context-product-polish.js").read_text())
    return pw, browser, page


def test_workspace_hydration_does_not_replace_focused_ask_input():
    # 2026-09-07 UX review batch: Ask no longer has an inline Workspace
    # instance -- the same "don't yank focus mid-typing during hydration"
    # concern now applies to the Ask State drawer's input instead. The
    # protection is context-product-polish.js's syncAskInputs(), which
    # checks document.activeElement before overwriting the input's value.
    pw, browser, page = _launch_page(hydration_ms=220)
    try:
        page.locator('#askStateLauncher').click()
        box = page.locator("#askStateDrawerInput")
        box.click()
        box.fill("Who is my billing contact?")
        page.wait_for_timeout(350)
        assert box.input_value() == "Who is my billing contact?"
        assert page.evaluate("document.activeElement && document.activeElement.id") == "askStateDrawerInput"
    finally:
        browser.close(); pw.stop()


def test_shared_modal_is_never_hidden_under_the_product_bar():
    # State no longer carries the portfolio header (#228); the modal must still
    # sit above the app's own product bar.
    pw, browser, page = _launch_page(hydration_ms=10)
    try:
        page.locator('[data-action="add-info"]').click()
        page.wait_for_timeout(50)
        dialog = page.locator(".dialog").bounding_box()
        close = page.locator(".dialog-close").bounding_box()
        assert dialog and dialog["y"] >= 12
        assert close and close["y"] >= dialog["y"]
        assert dialog["y"] + dialog["height"] <= 976
        overlay_z = int(page.locator("#overlay").evaluate("e=>getComputedStyle(e).zIndex"))
        bar_z = page.locator(".prototype-productbar").evaluate("e=>getComputedStyle(e).zIndex")
        bar_z = 0 if bar_z == "auto" else int(bar_z)
        assert overlay_z > bar_z
        page.locator('[data-action="close-dialog"]').first.click()
        page.locator('.demo-help-button').click()
        help_box = page.locator(".dialog").bounding_box()
        assert help_box and help_box["y"] >= 12
    finally:
        browser.close(); pw.stop()


def test_backend_review_choice_confirms_then_acknowledges_before_server_round_trip():
    # 2026-09-07 UX review batch: a consequential Current State update now
    # confirms before mutating anything ("Update Current State?"), rather
    # than the old optimistic-update-then-explain flow. Only after
    # confirming does the review disappear and the compact "Current State
    # updated" receipt appear.
    pw, browser, page = _launch_page(hydration_ms=10)
    try:
        page.wait_for_timeout(40)
        page.evaluate("""() => {
          const t=window.STATE_ASK_TEST_API;
          const raw={
            id:'r-browser',review_type:'proposed_update',decision_question:'Update the pilot direction?',
            why_consequential:'New evidence changes the maintained direction.',evidence_id:'e-browser',
            evidence_content:'A reviewed update.',evidence_source_type:'manual_note',
            affected_state_items:[{id:'k-pilot',topic:'Pilot direction',statement:'Old direction',version:1}],
            proposals:[{id:'p-browser',operation:'update',state_item_id:'k-pilot',proposed_statement:'New direction',rationale:'New evidence',status:'pending'}]
          };
          t.upsertBackendReview(t.mapApiReview(raw, raw.evidence_content));
          t.state.backendStatus.reviews='loaded';
        }""")
        page.locator('.sidebar-nav [data-view="open-items"]').click()
        page.locator('[data-review-card="r-browser"] [data-action="review-update"]').click()
        page.get_by_text('Update Current State?', exact=True).wait_for(timeout=2000)
        assert page.locator('[data-review-card="r-browser"]').count() == 1
        page.locator('[data-action="confirm-review-update"]').click()
        page.wait_for_timeout(50)
        assert page.locator('[data-review-card="r-browser"]').count() == 0
        assert page.get_by_text('Updating Current State…', exact=True).count() == 1
        page.get_by_text('Current State updated', exact=True).wait_for(timeout=2000)
    finally:
        browser.close(); pw.stop()


def test_modal_geometry_remains_top_safe_at_phone_width():
    pw, browser, page = _launch_page(hydration_ms=10)
    try:
        page.set_viewport_size({"width":390,"height":720})
        page.locator('[data-action="add-info"]').click()
        page.wait_for_timeout(30)
        box=page.locator('.dialog').bounding_box()
        assert box and box['y'] >= 10
        assert box['y'] + box['height'] <= 710
        assert page.locator('.dialog-close').is_visible()
    finally:
        browser.close(); pw.stop()

def test_project_reads_as_wiki_and_keeps_atomic_facts_collapsed_by_default():
    # state.md #113: area names/descriptions come entirely from each Current
    # State item's own areaName/areaDescription (set server-side, from
    # project-defined project_areas data -- see review_service.py's
    # list_state()), not from area/subsection names hardcoded in
    # context-project-view.js. The three area names used here ("Scope &
    # workflow", "Human controls", "Measurement") are deliberately not
    # Northstar's actual seeded area names, to prove the page just reflects
    # whatever data it's given rather than a fixed Northstar taxonomy.
    pw, browser, page = _launch_page(hydration_ms=10)
    try:
        page.wait_for_timeout(40)
        page.evaluate("""() => {
          const t=window.STATE_ASK_TEST_API;
          const workflow={projectArea:'workflow',areaName:'Scope & workflow',areaDescription:'What the team is building and how it fits together.',areaSortOrder:10};
          const controls={projectArea:'controls',areaName:'Human controls',areaDescription:'Where a person must stay in the loop.',areaSortOrder:20};
          const measurement={projectArea:'measurement',areaName:'Measurement',areaDescription:'How the team knows if this is working.',areaSortOrder:30};
          t.state.data.knowledge=[
            {id:'k-stage',title:'Project stage',statement:'Late discovery is nearly complete.',state:'current',topics:['stage']},
            {id:'k-outcome',title:'Project outcome',statement:'Reduce repetitive support effort without sacrificing human control.',state:'current',topics:['outcome']},
            {id:'k-pilot',title:'Current direction',statement:'The core pilot use case is Tier 1 troubleshooting assistance.',state:'current',...workflow,topics:['pilot']},
            {id:'k-entry',title:'Workflow fit',statement:'The assistant supports the rep inside the existing troubleshooting workflow.',state:'current',...workflow,topics:['workflow']},
            {id:'k-security',title:'Human review boundary',statement:'Human review remains required for the pilot.',state:'current',...controls,topics:['security']},
            {id:'k-readonly',title:'Read-only boundary',statement:'The assistant may retrieve information but may not execute account changes.',state:'current',...controls,topics:['safety']},
            {id:'k-eval',title:'Evaluation direction',statement:'The pilot is judged on quality, escalation behavior, and severe failures.',state:'current',...measurement,topics:['evaluation']},
          ];
          t.state.backendStatus.state='loaded';
        }""")
        page.locator('.sidebar-nav [data-view="project-overview"]').click()
        # Area names now also appear in the (equally data-driven) subnav, so
        # scope to the section heading specifically rather than any match.
        assert page.locator('h3', has_text='Scope & workflow').is_visible()
        assert page.locator('h3', has_text='Human controls').is_visible()
        assert page.locator('h3', has_text='Measurement').is_visible()
        assert page.locator('.project-wiki-prose').count() >= 3
        assert page.locator('.project-maintained-facts[open]').count() == 0
        assert page.locator('.project-wiki-prose p').filter(has_text='The core pilot use case is Tier 1 troubleshooting assistance.').first.is_visible()
    finally:
        browser.close(); pw.stop()




def test_current_ask_survives_navigation_until_drawer_closes_and_reopens_cleared():
    # 2026-09-07 UX review batch: Ask moved from an inline Workspace panel
    # (whose answer lived in `state.result`, cleared by a dedicated "New ask"
    # button) to the global read-only Ask State drawer. The drawer isn't tied
    # to state.view at all, so "survives navigation" is now inherent rather
    # than something that needs its own state-preservation logic to get
    # right -- but it's still worth a regression test given how central it
    # is to the "Ask is a global utility" redesign.
    pw, browser, page = _launch_page(hydration_ms=10, ask_ms=20)
    try:
        page.locator('#askStateLauncher').click()
        box = page.locator('#askStateDrawerInput')
        box.fill('Who is my billing contact?')
        page.locator('.ask-state-drawer-form button[type="submit"]').click()
        page.get_by_text('Jane Smith', exact=True).wait_for()

        page.locator('.sidebar-nav [data-view="project-overview"]').click()
        page.locator('.sidebar-nav [data-view="overview"]').click()

        assert page.get_by_text('Jane Smith', exact=True).is_visible()
        assert box.input_value() == 'Who is my billing contact?'
    finally:
        browser.close(); pw.stop()


def test_workspace_attention_does_not_wait_for_slow_resolved_reviews():
    pw, browser, page = _launch_page(hydration_ms=35, resolved_review_ms=650)
    try:
        page.wait_for_timeout(140)
        assert page.get_by_text("You're caught up", exact=True).is_visible()
        assert page.get_by_text('Checking what needs you', exact=True).count() == 0
    finally:
        browser.close(); pw.stop()

def test_add_note_examples_fill_field_without_submitting():
    pw, browser, page = _launch_page(hydration_ms=10)
    try:
        page.locator('[data-action="add-info"]').click()
        assert page.locator('[data-action="sample-info"]').count() == 3
        page.locator('[data-action="sample-info"][data-sample="research"]').click()
        box = page.locator('#addInfoText')
        assert 'three reps said they check recent ticket history' in box.input_value()
        assert page.evaluate("document.activeElement && document.activeElement.id") == 'addInfoText'
        assert page.locator('#overlay').evaluate('e=>e.hidden') is False
    finally:
        browser.close(); pw.stop()


def test_demo_help_start_actions_are_clickable_and_reset_is_discoverable():
    # 2026-09-07 UX review batch: "Ask about Northstar" now routes into the
    # Ask State drawer (it used to just fill and focus the since-removed
    # inline #askInput) via the same synthetic data-review-batch-prompt
    # click the drawer's own starter chips use, and actually submits the
    # question rather than only prefilling it.
    # state.md #114: the starter question text itself was generalized away
    # from "...the Northstar pilot?" (Northstar-specific) to a project-
    # neutral "...this project?" so a different active project never sees
    # Northstar's own wording baked into a demo-help action.
    pw, browser, page = _launch_page(hydration_ms=10)
    try:
        page.locator('.demo-help-button').click()
        assert page.get_by_text('Good places to start', exact=True).is_visible()
        assert page.get_by_text('Reset Northstar from Settings', exact=False).is_visible()
        page.locator('[data-action="demo-start-ask"]').click()
        assert page.locator('#askStateDrawer[hidden]').count() == 0
        box = page.locator('#askStateDrawerInput')
        assert box.input_value() == 'What should I know about this project?'
        page.get_by_text('Jane Smith', exact=True).wait_for(timeout=2000)
    finally:
        browser.close(); pw.stop()


def test_project_switcher_lists_real_projects_and_switches_active_one():
    # state.md #114: the project menu used to be four hardcoded buttons in
    # index.html (three of them permanently disabled) -- it's now built from
    # GET /api/projects, and clicking an entry calls POST /api/projects/switch
    # and re-hydrates the whole app against the new project.
    pw, browser, page = _launch_page(hydration_ms=10)
    try:
        page.get_by_text('Northstar', exact=False).first.wait_for(timeout=2000)
        page.locator('#projectSwitcher').click()
        menu = page.locator('#projectMenu')
        assert menu.locator('button', has_text='Northstar').count() == 1
        assert menu.locator('button', has_text='Juniper Office Move').count() == 1
        assert menu.locator('button.active', has_text='Northstar').count() == 1

        menu.locator('button', has_text='Juniper Office Move').click()
        page.wait_for_timeout(60)
        assert page.locator('#projectSwitcher').inner_text().strip().startswith('Juniper Office Move')
        assert page.locator('#projectMenu[hidden]').count() == 1  # closed after switching
    finally:
        browser.close(); pw.stop()


FIXTURE_NOTE_TITLE = "Implementation planning handoff, draft outline"   # a note in the static Northstar fixture


def test_notes_never_show_the_static_fixture_when_evidence_fails_to_load():
    # Nov 14: with Evidence unavailable, the Notes page kept the context-data.js fixture notes and showed them as
    # this project's Evidence. Real drafts still load.
    overrides = """
      window.STATE_API.getEvidence=()=>Promise.reject(new Error('evidence unavailable'));
      window.STATE_API.getDrafts=()=>Promise.resolve({items:[{id:'d-1',title:'Real draft',content:'A real working draft.',created_at:'2026-11-14T10:00:00Z'}]});
    """
    pw, browser, page = _launch_page(hydration_ms=10, api_overrides=overrides)
    try:
        page.wait_for_timeout(80)
        page.locator('.sidebar-nav [data-view="notes"]').click()
        root = page.locator('#viewRoot')
        root.get_by_text('Saved Evidence could not be loaded', exact=False).wait_for(timeout=2000)
        assert root.get_by_text('Real draft', exact=False).count() >= 1
        assert FIXTURE_NOTE_TITLE not in root.inner_text()
        assert page.evaluate("window.STATE_ASK_TEST_API.state.data.notes.every(n=>n.backendDraft)")
    finally:
        browser.close(); pw.stop()


def test_copy_context_never_falls_back_to_the_static_fixture():
    # Nov 14: when the API failed after the page loaded, Copy Context copied the context-data.js fixture's Northstar
    # facts as "accepted project understanding", for any project. It now copies live data or nothing.
    overrides = """
      window.__copied=null;
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__copied=t;}},configurable:true});
      window.STATE_API.getState=()=>Promise.resolve({items:[{id:'k-live',title:'Live fact',statement:'This came from the backend.',state:'current'}]});
    """
    pw, browser, page = _launch_page(hydration_ms=10, api_overrides=overrides)
    try:
        page.wait_for_timeout(80)
        page.locator('.sidebar-nav [data-view="project-overview"]').click()
        confirm = page.locator('[data-review-batch-action="copy-context-confirm"]')

        page.locator('[data-action="open-copy-context"]').first.click()
        confirm.filter(has_text='Copy to clipboard').wait_for(timeout=2000)
        confirm.click()
        page.wait_for_function("window.__copied!==null", timeout=2000)
        copied = page.evaluate("window.__copied")
        assert 'Live fact: This came from the backend.' in copied
        assert 'Pilot direction' not in copied                     # a fixture-only fact

        page.locator('[data-action="close-dialog"]').first.click()
        page.evaluate("() => { window.__copied=null; window.STATE_API.getState=()=>Promise.reject(new Error('state unavailable')); }")
        page.locator('[data-action="open-copy-context"]').first.click()
        confirm.filter(has_text='Unavailable').wait_for(timeout=2000)
        assert confirm.is_disabled()
        assert 'could not be loaded' in page.locator('#copyContextStatus').inner_text()
        confirm.click(force=True)
        page.wait_for_timeout(100)
        assert page.evaluate("window.__copied") is None
    finally:
        browser.close(); pw.stop()


def test_opening_a_review_by_keyboard_keeps_focus_on_it():
    # V3.1 pre-release batch (Nov 30): the Open Items list redraws when a Review opens, and focus used to fall back to
    # the top of the page, so keyboard users lost their place.
    pw, browser, page = _launch_page(hydration_ms=10)
    try:
        page.wait_for_timeout(40)
        page.evaluate("""() => {
          const t=window.STATE_ASK_TEST_API;
          for (const n of [1,2]) {
            const raw={id:'r-key-'+n,review_type:'proposed_update',decision_question:'Update the pilot direction '+n+'?',
              why_consequential:'New evidence changes the maintained direction.',evidence_id:'e-key-'+n,
              evidence_content:'A reviewed update.',evidence_source_type:'manual_note',
              affected_state_items:[{id:'k-pilot',topic:'Pilot direction',statement:'Old direction',version:1}],
              proposals:[{id:'p-key-'+n,operation:'update',state_item_id:'k-pilot',proposed_statement:'New direction '+n,rationale:'New evidence',status:'pending'}]};
            t.upsertBackendReview(t.mapApiReview(raw, raw.evidence_content));
          }
          t.state.backendStatus.reviews='loaded';
        }""")
        page.locator('.sidebar-nav [data-view="open-items"]').click()
        toggle = page.locator('[data-action="toggle-review-card"][data-review-id="r-key-2"]')
        toggle.wait_for(timeout=2000)
        toggle.focus()
        page.keyboard.press("Enter")
        page.wait_for_timeout(100)
        assert page.evaluate("[document.activeElement.dataset.reviewId, document.activeElement.getAttribute('aria-expanded')]") == ["r-key-2", "true"]
    finally:
        browser.close(); pw.stop()
