from __future__ import annotations

from pathlib import Path

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import Error as PlaywrightError, sync_playwright

from browser_test_offline import isolate_from_live_api, wait_until_loaded

ROOT = Path(__file__).resolve().parents[1]
STATE_URL = (ROOT / "implementation-context-prototype" / "index.html").as_uri()

_CHROMIUM_FALLBACKS = (
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
)


def _launch(pw):
    try:
        return pw.chromium.launch(headless=True, args=["--no-sandbox"])
    except PlaywrightError:
        for candidate in _CHROMIUM_FALLBACKS:
            if Path(candidate).exists():
                return pw.chromium.launch(headless=True, executable_path=candidate, args=["--no-sandbox"])
        raise


def _page(width=1200, height=900):
    pw = sync_playwright().start()
    browser = _launch(pw)
    page = browser.new_page(viewport={"width": width, "height": height})
    isolate_from_live_api(page)
    page.goto(STATE_URL)
    # context-layout.js (formerly context-final-mobile.js, #450) clears this class after the first render.
    page.wait_for_function("!document.documentElement.classList.contains('state-final-mobile-pending')")
    return pw, browser, page


def test_final_feedback_layer_is_loaded_by_real_state_entrypoint():
    pw, browser, page = _page()
    try:
        # Layer styles load once from state-app.css instead of being injected by each script (#450).
        assert page.locator('link[href*="state-app.css"]').count() == 1
        injected = page.evaluate(
            "() => [...document.querySelectorAll('style')].map(s => s.id).filter(id => !['state-prepaint-guard', 'state-mobile-nav'].includes(id))"
        )
        assert injected == []
        bg = page.locator(".prototype-productbar").evaluate("e => getComputedStyle(e).backgroundColor")
        border = page.locator(".prototype-productbar").evaluate("e => getComputedStyle(e).borderBottomColor")
        # V3.1 (#729, DEC-035): paper product bar with an ink rule (docs/design/state-v3.1/tokens.css).
        assert page.locator('link[href*="state-v3.css"]').count() == 1
        assert bg == "rgb(241, 243, 240)"
        assert border == "rgb(20, 23, 43)"
    finally:
        browser.close(); pw.stop()


def test_ask_answer_has_one_control_and_reset_restores_discovery_ui():
    pw, browser, page = _page()
    try:
        page.locator("#askStateLauncher").click()
        page.evaluate("""() => {
          const drawer=document.getElementById('askStateDrawer');
          const input=document.getElementById('askStateDrawerInput');
          const result=document.getElementById('askStateDrawerResult');
          input.value='Who is the billing contact?';
          result.innerHTML='<div class="ask-live-answer"><h2>Billing contact</h2><p>Example answer</p></div>';
          drawer.classList.add('has-answer');
          // The app's only writer of the result, renderDrawerResult(), announces each write (Nov 5 cleanup, step 6b);
          // this stand-in write does the same instead of relying on a page-wide MutationObserver.
          document.dispatchEvent(new CustomEvent('state:ask-result-rendered'));
        }""")
        page.wait_for_timeout(50)

        reset = page.locator("#askStateDrawer .state-ask-reset")
        assert reset.is_visible()
        assert not page.locator("#askStateDrawer .ask-state-drawer-form button[type='submit']").is_visible()
        # The second, never-visible clear button that feedback-pass-3 used to add is gone (#450).
        assert page.locator("#askStateDrawer .state-ask-clear").count() == 0
        reset_after = reset.evaluate("e => getComputedStyle(e,'::after').content")
        assert reset_after in ('none', '""')

        reset.click()
        page.wait_for_timeout(50)
        assert page.locator("#askStateDrawerInput").input_value() == ""
        assert page.locator("#askStateDrawerResult").inner_text() == ""
        assert page.locator("#askStateDrawer .ask-state-starters").is_visible()
        assert page.locator("#askStateDrawer .ask-state-drawer-form button[type='submit']").is_visible()
    finally:
        browser.close(); pw.stop()


def test_mobile_ask_starters_are_full_width_and_drawer_can_close():
    pw, browser, page = _page(390, 720)
    try:
        page.locator("#askStateLauncher").click()
        drawer = page.locator("#askStateDrawer")
        assert drawer.is_visible()
        first = page.locator("#askStateDrawer .ask-state-starters button").first.bounding_box()
        assert first and first["width"] > 300

        page.locator("#askStateDrawer .ask-state-drawer-close").click()
        page.wait_for_timeout(30)
        assert page.locator("#askStateDrawer").evaluate("e => e.hidden") is True
    finally:
        browser.close(); pw.stop()


def test_add_evidence_modal_uses_neutral_surface_and_blue_action():
    pw, browser, page = _page()
    try:
        # The Workspace's own button: once loading has finished, the reviewer guide shows a second Add Evidence (#666).
        page.locator('.overview-add[data-action="add-info"]').click()
        dialog = page.locator("#overlay .dialog")
        assert dialog.is_visible()
        assert page.locator("#addInfoText").is_visible()
        bg = dialog.evaluate("e => getComputedStyle(e).backgroundColor")
        primary = page.locator('[data-action="save-info"]').evaluate("e => getComputedStyle(e).backgroundColor")
        assert bg == "rgb(255, 255, 255)"
        assert primary == "rgb(39, 64, 216)"  # V3.1 interaction blue (#729)
    finally:
        browser.close(); pw.stop()


def test_project_record_refresh_warning_is_not_hidden_by_late_styles():
    pw, browser, page = _page()
    try:
        page.locator("#askStateLauncher").click()
        page.evaluate("""() => {
          const result=document.getElementById('askStateDrawerResult');
          result.innerHTML='<div class="ask-state-stale"><span>The project record has changed since this answer was generated.</span><button>Refresh answer</button></div>';
        }""")
        assert page.locator("#askStateDrawer .ask-state-stale").is_visible()
    finally:
        browser.close(); pw.stop()


def test_history_entries_have_no_left_timeline_rail_or_hover_transform():
    pw, browser, page = _page()
    try:
        page.evaluate("""() => {
          const host=document.createElement('section');
          host.className='history-page';
          host.innerHTML='<div id="historyList" class="history-list"><article class="history-entry is-linked"><div class="history-entry-body">Decision</div></article></div>';
          document.body.appendChild(host);
        }""")
        entry = page.locator(".history-page .history-entry").last
        values = entry.evaluate("""e => ({
          borderLeft:getComputedStyle(e).borderLeftWidth,
          borderRight:getComputedStyle(e).borderRightWidth,
          transform:getComputedStyle(e).transform,
          before:getComputedStyle(e,'::before').display,
          after:getComputedStyle(e,'::after').display
        })""")
        # V3.1 (#729) boxes each entry with an even ink border; what must not come back is a left-only rail.
        assert values["borderLeft"] == values["borderRight"]
        assert values["transform"] == "none"
        assert values["before"] == "none"
        assert values["after"] == "none"
    finally:
        browser.close(); pw.stop()


IDLE_MUTATIONS_JS = """async () => {
  const seen = [];
  const mo = new MutationObserver(list => {
    for (const m of list) {
      const t = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      seen.push(`${m.type} ${m.attributeName || ''} ${t ? t.tagName + '.' + String(t.className).split(' ')[0] : ''}`);
    }
  });
  mo.observe(document.documentElement, {childList: true, subtree: true, attributes: true, characterData: true});
  await new Promise(r => setTimeout(r, 1000));
  mo.disconnect();
  return seen;
}"""


@pytest.mark.parametrize("open_ask", [False, True])
def test_idle_page_does_not_rewrite_the_dom_every_frame(open_ask):
    # #450: several patch layers rewrote identical values on every animation
    # frame (sidebar icons, <html>/<body> classes, the Ask status and submit
    # button), and each write re-triggered every other layer's MutationObserver,
    # so an idle tab kept the DOM changing ~840 times a second. An idle page
    # must not change at all.
    pw, browser, page = _page()
    try:
        wait_until_loaded(page)      # #666: a late load-time render used to land inside the window below
        if open_ask:
            page.locator("#askStateLauncher").click()
        page.wait_for_timeout(1500)
        seen = page.evaluate(IDLE_MUTATIONS_JS)
        assert seen == [], f"{len(seen)} DOM changes on an idle page, e.g. {sorted(set(seen))[:5]}"
    finally:
        browser.close(); pw.stop()


def test_workspace_has_no_slack_source_strip():
    # Oct 20: the "Sources / Slack / New integration / Connect Slack" strip (#450)
    # was an old promo and is removed; Slack stays in Settings.
    pw, browser, page = _page()
    try:
        page.evaluate("() => localStorage.removeItem('state-workspace-source-banner-dismissed-v2')")
        page.locator('.sidebar-nav [data-view="notes"]').click()
        page.locator('.sidebar-nav [data-view="overview"]').click()
        page.wait_for_timeout(300)
        assert page.locator(".overview").count() == 1
        assert page.locator(".workspace-source-strip").count() == 0
    finally:
        browser.close(); pw.stop()


def test_phone_width_can_see_switch_and_create_projects():
    """#475: at phone width the project picker used to be hidden with the desktop nav (0x0)."""
    pw, browser, page = _page(375, 812)
    try:
        switcher = page.locator("#projectSwitcher")
        box = switcher.bounding_box()
        assert box and box["width"] > 150 and box["height"] >= 30
        assert box["x"] >= 0 and box["x"] + box["width"] <= 375
        assert "Loading" not in switcher.inner_text()
        nav = page.locator(".mobile-primary-nav").bounding_box()
        assert nav and box["y"] + box["height"] <= nav["y"] + 1, "picker sits above the phone tabs"

        switcher.click()
        menu = page.locator("#projectMenu")
        assert menu.is_visible()
        new_project = menu.locator("[data-action='new-project']")
        assert new_project.is_visible()
        new_box = new_project.bounding_box()
        assert new_box["x"] >= 0 and new_box["x"] + new_box["width"] <= 375
    finally:
        browser.close(); pw.stop()


def test_new_project_with_an_empty_name_says_why_and_enter_submits():
    """#482 (Cowork, Oct 9): Create project with an empty name did nothing, silently."""
    pw, browser, page = _page()
    try:
        page.locator("#projectSwitcher").click()
        page.locator("#projectMenu [data-action='new-project']").click()
        error = page.locator("#newProjectNameError")
        assert error.is_hidden()
        page.locator("[data-action='save-new-project']").click()
        assert error.is_visible() and "Enter a project name" in error.inner_text()

        page.evaluate("document.getElementById('newProjectNameError').hidden=true")
        page.locator("#newProjectName").press("Enter")
        assert error.is_visible(), "Enter in the name field runs the same submit"
    finally:
        browser.close(); pw.stop()


def test_confirming_starting_state_says_so_after_the_reload():
    """#482 (Cowork, Oct 9): Confirm Starting State reloaded the page with no confirmation."""
    pw, browser, page = _page()
    try:
        page.evaluate("sessionStorage.setItem('state-starting-state-confirmed','1')")
        page.reload()
        page.wait_for_function("!document.documentElement.classList.contains('state-final-mobile-pending')")
        toast = page.locator(".state-toast")
        toast.wait_for(timeout=3000)
        assert "Starting State confirmed" in toast.inner_text()
        assert page.evaluate("sessionStorage.getItem('state-starting-state-confirmed')") is None

        page.reload()
        page.wait_for_timeout(800)
        assert page.locator(".state-toast").count() == 0, "shown once, not on every load"
    finally:
        browser.close(); pw.stop()


# V3.1 Phase 5 fixes (#729; docs/qa/v31-phase5-regression-2026-11-29.md). Each builds the markup the app renders
# into a page that loads the real stylesheets, then reads the computed style.
def _inject(page, html):
    page.evaluate("""html => { const m=document.createElement('main'); m.className='v31-probe'; m.innerHTML=html;
      document.querySelector('.software-shell').appendChild(m); }""", html)


def test_v31_placeholder_stage_has_no_treated_as_true_marker():
    pw, browser, page = _page()
    try:
        _inject(page, '<article class="page project-page project-document"><dl class="project-document-meta">'
                      '<div data-state-id="" id="ph"><dt>Stage</dt><dd>Stage not yet established in Current State.</dd></div>'
                      '<div data-state-id="k-stage" id="real"><dt>Outcome</dt><dd>Reduce effort.</dd></div></dl></article>')
        marker = "id => getComputedStyle(document.querySelector('.v31-probe #'+id), '::before').content"
        assert page.evaluate(marker, "ph") in ("none", "normal"), "a placeholder must not look treated as true"
        assert page.evaluate(marker, "real") not in ("none", "normal"), "a real item keeps its lime marker"
    finally:
        browser.close(); pw.stop()


def test_v31_open_items_context_boxes_use_the_v31_style():
    pw, browser, page = _page()
    try:
        _inject(page, '<section class="page collection-page open-items-page"><div class="review-decision-context">'
                      '<div class="review-context-block" id="cu"><span>Current understanding</span><p>x</p></div></div></section>')
        style = page.evaluate("() => { const c=getComputedStyle(document.querySelector('.v31-probe #cu')); return [c.borderRadius, c.borderTopColor]; }")
        assert style == ["0px", "rgb(20, 23, 43)"], style
    finally:
        browser.close(); pw.stop()


def test_v31_zero_attention_tile_is_not_pink():
    pw, browser, page = _page()
    try:
        _inject(page, '<section class="overview"><ul class="attention-tiles">'
                      '<li class="attention-tile review is-zero" id="z"><span class="attention-tile-label">Awaiting review</span><strong class="attention-tile-count">0</strong></li>'
                      '<li class="attention-tile review" id="nz"><span class="attention-tile-label">Awaiting review</span><strong class="attention-tile-count">3</strong></li></ul></section>')
        bg = "id => getComputedStyle(document.querySelector('.v31-probe #'+id)).backgroundColor"
        assert page.evaluate(bg, "z") == "rgb(255, 255, 255)"
        assert page.evaluate(bg, "nz") == "rgb(255, 233, 240)"  # V3.1 pink tint: a person is needed
    finally:
        browser.close(); pw.stop()


@pytest.mark.parametrize("width", [375, 1024])
def test_v31_long_unbroken_text_wraps_instead_of_widening_the_page(width):
    pw, browser, page = _page(width, 800)
    try:
        token = "https://internal.example.test/support/runbooks/escalation/" + "x" * 120
        _inject(page, '<article class="page project-page project-document"><div class="project-wiki-prose"><p>'
                      f'Cases follow the escalation runbook. {token}</p></div><ul class="current-state-dated"><li><p>{token}</p></li></ul></article>')
        overflow = page.evaluate("() => [...document.querySelectorAll('.v31-probe p')].map(p => p.scrollWidth - p.clientWidth)")
        assert max(overflow) <= 1, overflow
    finally:
        browser.close(); pw.stop()


def test_v31_active_sidebar_item_stays_blue_while_hovered():
    """Staging review (Nov 29): an older hover rule turned the active item pale with white text while the pointer
    rested on it, e.g. right after clicking Current State."""
    pw, browser, page = _page(1280, 860)
    try:
        page.click('.sidebar-nav [data-view="project-overview"]')
        page.hover('.sidebar-nav .project-nav-toggle')
        page.wait_for_timeout(200)
        colours = page.evaluate("() => { const c=getComputedStyle(document.querySelector('.sidebar-nav .project-nav-toggle')); return [c.backgroundColor, c.color]; }")
        assert colours == ["rgb(39, 64, 216)", "rgb(255, 255, 255)"], colours
    finally:
        browser.close(); pw.stop()


def test_v31_landmarks_and_drawer_element():
    """axe (Nov 30): the product bar is a <header> landmark, and the Ask drawer is a <div> (an <aside> may not take
    role="dialog", which the drawer gets while open)."""
    pw, browser, page = _page(1280, 860)
    try:
        assert page.evaluate("document.querySelector('.prototype-productbar').tagName") == "HEADER"
        page.wait_for_selector('#askStateDrawer', state='attached')
        assert page.evaluate("document.getElementById('askStateDrawer').tagName") == "DIV"
        # A named region on desktop (as the old <aside> was); setAskModal switches it to a dialog on phones.
        assert page.evaluate("document.getElementById('askStateDrawer').getAttribute('role')") == "complementary"
    finally:
        browser.close(); pw.stop()
