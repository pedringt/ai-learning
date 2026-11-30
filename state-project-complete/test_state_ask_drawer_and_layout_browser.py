"""Nov 5 cleanup, step 4: two page-wide MutationObservers were replaced.

- state-shell.js locked the page behind the open Ask drawer from an observer that ran getComputedStyle on every DOM
  change. openAskDrawer()/closeAskDrawer() now lock and unlock it themselves.
- On phones the drawer's close button (context-ask-controls.js) used to set drawer.hidden directly, bypassing
  closeAskDrawer(): the app still thought the drawer was open. It now goes through closeAskDrawer().
- Closing Ask never cancelled the request on any width: context-ask-followup.js's wrappers dropped the abort signal
  that closeAskDrawer() aborts (Sept 14's close-to-cancel fix, afdc245, sat behind them). They forward it now.
- context-layout.js watched the whole document to keep the phone help footer, the Current State subnav pin and the
  desktop help card in step. It now runs on each drawn view, on resize, and (help card) on sidebar resize.

Real app folder, API stubbed at the network layer; the Ask stream is held open and never answered. No backend or
model calls.
"""
import http.server
import json
import threading
import time
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

from test_browser_user_flows import _launch_chromium

FRONTEND = Path(__file__).resolve().parents[1] / 'implementation-context-prototype'
API = 'http://127.0.0.1:9'

TRACK_ASK_SIGNALS_JS = """
  window.__askSignals = [];
  const realFetch = window.fetch;
  window.fetch = (url, options = {}) => {
    if (/\\/api\\/ask/.test(String(url)) && options.signal) window.__askSignals.push(options.signal);
    return realFetch(url, options);
  };
"""


@pytest.fixture(scope='module')
def browser_and_url():
    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(FRONTEND), **kwargs)

        def log_message(self, *args, **kwargs):
            pass

        def do_GET(self):
            if self.path.split('?')[0].endswith('/api/state-config.js'):
                body = f"window.STATE_API_BASE='{API}';".encode()
                self.send_response(200)
                self.send_header('Content-Type', 'application/javascript')
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
            super().do_GET()

    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        browser = _launch_chromium(pw)
        try:
            yield browser, f'http://127.0.0.1:{server.server_address[1]}/index.html'
        finally:
            browser.close()
            server.shutdown()


def _open(browser_and_url, width, height, ask_answer=None, ask_delay=0.0):
    browser, url = browser_and_url
    page = browser.new_page(viewport={'width': width, 'height': height})
    page.set_default_timeout(10000)
    page.add_init_script(TRACK_ASK_SIGNALS_JS)

    def api(route):
        path = route.request.url[len(API):].split('?')[0]
        if path == '/api/ask/stream' and ask_answer is not None:
            if ask_delay:
                time.sleep(ask_delay)  # the answer lands after the drawer's own open/submit updates have settled
            body = 'event: final\ndata: ' + json.dumps({'answer': ask_answer}) + '\n\n'
            return route.fulfill(status=200, content_type='text/event-stream', body=body,
                                 headers={'Access-Control-Allow-Origin': '*'})
        if path.startswith('/api/ask'):
            return  # hold the Ask request open: an answer that is still streaming
        route.fulfill(status=503, content_type='application/json', body=json.dumps({'detail': 'stub'}),
                      headers={'Access-Control-Allow-Origin': '*'})

    page.route(f'{API}/**', api)
    page.goto(url)
    page.wait_for_selector('#askStateLauncher')
    return page


BODY_LOCK_JS = "({position: document.body.style.position, top: document.body.style.top, overflow: document.body.style.overflow})"


def test_desktop_drawer_locks_the_page_and_restores_scroll_on_close(browser_and_url):
    page = _open(browser_and_url, 1280, 700)
    try:
        page.evaluate("document.body.style.minHeight='3000px'; window.scrollTo(0, 400)")
        page.evaluate("document.getElementById('askStateLauncher').click()")
        assert page.evaluate(BODY_LOCK_JS) == {'position': 'fixed', 'top': '-400px', 'overflow': 'hidden'}
        page.evaluate("document.querySelector('#askStateDrawer [data-review-batch-action=\"close-ask\"]').click()")
        assert page.evaluate(BODY_LOCK_JS) == {'position': '', 'top': '', 'overflow': ''}
        assert page.evaluate("window.scrollY") == 400
    finally:
        page.close()


def test_phone_close_cancels_a_streaming_ask_and_unlocks_the_page(browser_and_url):
    page = _open(browser_and_url, 390, 720)
    try:
        page.evaluate("document.getElementById('askStateLauncher').click()")
        page.fill('#askStateDrawerInput', 'What is the launch date?')
        page.evaluate("document.querySelector('#askStateDrawer .ask-state-drawer-form button[type=submit]').click()")
        page.wait_for_function("window.__askSignals.length > 0")
        assert page.evaluate("window.__askSignals.some(s => !s.aborted)")
        page.evaluate("""document.querySelector('#askStateDrawer .ask-state-drawer-close')
                         .dispatchEvent(new PointerEvent('pointerup', {bubbles: true, cancelable: true}))""")
        assert page.evaluate("document.getElementById('askStateDrawer').hidden") is True
        assert page.evaluate("document.body.classList.contains('ask-state-drawer-open')") is False
        assert page.evaluate("window.__askSignals.every(s => s.aborted)")
        assert page.evaluate(BODY_LOCK_JS) == {'position': '', 'top': '', 'overflow': ''}
        assert page.evaluate("document.getElementById('askStateLauncher').classList.contains('is-hidden')") is False
    finally:
        page.close()


@pytest.mark.parametrize('view', ['overview', 'notes', 'history', 'project-overview'])
def test_phone_views_each_get_one_help_footer(browser_and_url, view):
    page = _open(browser_and_url, 390, 720)
    try:
        page.evaluate(f"document.querySelector('[data-view=\"{view}\"]').click()")
        page.wait_for_function("document.querySelectorAll('#viewRoot .state-mobile-help').length === 1")
    finally:
        page.close()


def test_current_state_subnav_shows_and_pins_on_phones(browser_and_url):
    page = _open(browser_and_url, 390, 720)
    try:
        page.evaluate("document.querySelector('[data-view=\"project-overview\"]').click()")
        page.wait_for_function("!document.getElementById('mobileProjectSubnav').hidden")
        page.wait_for_selector('.mobile-subnav-sentinel', state='attached')
        page.evaluate("document.body.style.minHeight='4000px'; window.scrollTo(0, 2000)")
        page.wait_for_function("document.getElementById('mobileProjectSubnav').classList.contains('is-pinned')")
    finally:
        page.close()


def test_desktop_help_card_tracks_the_sidebar_width(browser_and_url):
    page = _open(browser_and_url, 1280, 800)
    try:
        page.evaluate("document.querySelector('.app-sidebar').style.width='300px'")
        page.wait_for_function("""(() => { const s = document.querySelector('.app-sidebar').getBoundingClientRect();
            const c = document.querySelector('.app-sidebar > .state-help-card');
            return c && c.style.width === Math.round(s.width - 36) + 'px'; })()""")
    finally:
        page.close()


def test_desktop_close_cancels_a_streaming_ask(browser_and_url):
    page = _open(browser_and_url, 1280, 800)
    try:
        page.evaluate("document.getElementById('askStateLauncher').click()")
        page.fill('#askStateDrawerInput', 'What is the launch date?')
        page.evaluate("document.querySelector('#askStateDrawer .ask-state-drawer-form button[type=submit]').click()")
        page.wait_for_function("window.__askSignals.length > 0")
        assert page.evaluate("window.__askSignals.some(s => !s.aborted)")
        page.evaluate("document.querySelector('#askStateDrawer [data-review-batch-action=\"close-ask\"]').click()")
        assert page.evaluate("window.__askSignals.every(s => s.aborted)")
    finally:
        page.close()


SUGGESTING_ANSWER = {
    'job': 'answer', 'headline': 'The vendor retention term is not settled',
    'summary': 'State has no accepted retention term for the vendor yet.',
    'sections': [], 'suggested_question': 'What retention term will the vendor agree to?',
}


def test_question_handoff_card_follows_each_answer_render(browser_and_url):
    """Step 6a: context-ask-question-handoff.js adds its card when renderDrawerResult() announces an Ask result,
    instead of observing the result element. The card appears once per answer and goes when the answer is cleared."""
    page = _open(browser_and_url, 1280, 800, ask_answer=SUGGESTING_ANSWER)
    try:
        page.evaluate("document.getElementById('askStateLauncher').click()")
        page.fill('#askStateDrawerInput', 'What is the vendor retention term?')
        page.evaluate("document.querySelector('#askStateDrawer .ask-state-drawer-form button[type=submit]').click()")
        page.wait_for_selector('#askStateDrawerResult .ask-live-answer [data-ask-question-handoff-card="suggest"]')
        page.wait_for_timeout(300)
        assert page.evaluate("document.querySelectorAll('#askStateDrawerResult [data-ask-question-handoff-card]').length") == 1
        assert 'What retention term will the vendor agree to?' in page.inner_text('#askStateDrawerResult [data-ask-question-handoff-card]')
        # Asking again redraws the answer; the card is redrawn with it, still exactly once.
        page.evaluate("document.querySelector('#askStateDrawer .ask-state-drawer-form button[type=submit]').click()")
        page.wait_for_timeout(500)
        assert page.evaluate("document.querySelectorAll('#askStateDrawerResult [data-ask-question-handoff-card]').length") == 1
    finally:
        page.close()


def test_ask_launcher_stays_in_the_window_corner_on_every_view(browser_and_url):
    """DEC-035 amendment (Paige, Nov 29): one shared page width, and the launcher is pinned to the window's
    bottom-right corner on every view instead of following each page's right edge (the old step 6a)."""
    page = _open(browser_and_url, 1600, 900)
    try:
        # Pinned, not following each page: the same computed corner offsets, no inline per-view offset, and the same
        # on-screen box on every view. (Absolute pixels from the edge differ by OS: Linux reserves scrollbar space.)
        corner = "(() => { const l = document.getElementById('askStateLauncher'); const c = getComputedStyle(l); const r = l.getBoundingClientRect(); return [c.right, c.bottom, l.style.right, Math.round(r.right), Math.round(r.bottom)]; })()"
        width = "(() => Math.round(document.querySelector('.view-root')?.firstElementChild?.getBoundingClientRect().width || 0))()"
        seen, boxes = set(), set()
        for view in ('notes', 'history', 'overview', 'project-overview', 'open-items', 'settings'):
            page.evaluate(f"document.querySelector('.sidebar-nav [data-view=\"{view}\"]').click()")
            page.wait_for_timeout(300)
            right, bottom, inline_right, box_right, box_bottom = page.evaluate(corner)
            assert (right, bottom, inline_right) == ("24px", "24px", ""), (view, right, bottom, inline_right)
            boxes.add((box_right, box_bottom))
            seen.add(page.evaluate(width))
        assert len(boxes) == 1, f"the launcher should not move between pages: {boxes}"
        assert len(seen) == 1, f"every page should share one column width: {seen}"
        # On desktop the launcher sits in a gutter beside the column, never over content (Paige, Nov 29).
        for w in (1600, 1280, 1100):
            page.set_viewport_size({"width": w, "height": 900}); page.wait_for_timeout(200)
            gap = page.evaluate("(() => document.getElementById('askStateLauncher').getBoundingClientRect().left - document.querySelector('.view-root').firstElementChild.getBoundingClientRect().right)()")
            assert gap >= 0, (w, gap)
    finally:
        page.close()


CONTROLS_JS = """(() => { const d = document.getElementById('askStateDrawer'), f = d.querySelector('.ask-state-drawer-form');
  const vis = e => !!e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  return {status: d.querySelector('.state-ask-status')?.textContent || '', hasAnswer: d.classList.contains('has-answer'),
          generating: d.classList.contains('is-generating'), reset: vis(f.querySelector('.state-ask-reset')),
          submit: vis(f.querySelector('button[type=submit]'))}; })()"""


def test_drawer_controls_follow_a_streaming_then_answered_ask(browser_and_url):
    """Step 6b: context-ask-controls.js keeps the status line, reset button and Ask button in step from the
    'state:ask-result-rendered' / 'state:ask-drawer-changed' announcements instead of a document-wide observer."""
    page = _open(browser_and_url, 1280, 800)
    try:
        page.wait_for_selector('#askStateDrawer .ask-state-drawer-form .state-ask-reset', state='attached')
        page.evaluate("document.getElementById('askStateLauncher').click()")
        page.fill('#askStateDrawerInput', 'What is the launch date?')
        page.evaluate("document.querySelector('#askStateDrawer .ask-state-drawer-form button[type=submit]').click()")
        page.wait_for_function(f"{CONTROLS_JS}.status === 'Finding the answer…'")
        held = page.evaluate(CONTROLS_JS)
        assert held['generating'] and not held['hasAnswer'] and not held['reset']
    finally:
        page.close()

    page = _open(browser_and_url, 1280, 800, ask_answer=SUGGESTING_ANSWER, ask_delay=0.6)
    try:
        page.evaluate("document.getElementById('askStateLauncher').click()")
        page.fill('#askStateDrawerInput', 'What is the vendor retention term?')
        page.evaluate("document.querySelector('#askStateDrawer .ask-state-drawer-form button[type=submit]').click()")
        page.wait_for_function(f"{CONTROLS_JS}.status === 'Answer ready'", timeout=4000)
        answered = page.evaluate(CONTROLS_JS)
        assert answered == {'status': 'Answer ready', 'hasAnswer': True, 'generating': False, 'reset': True, 'submit': False}
        page.evaluate("document.querySelector('#askStateDrawer .state-ask-reset').click()")
        page.wait_for_function(f"{CONTROLS_JS}.submit === true")
        cleared = page.evaluate(CONTROLS_JS)
        assert cleared['status'] == '' and not cleared['hasAnswer'] and not cleared['reset']
    finally:
        page.close()


DUPLICATE_RECORD_ANSWER = {
    'job': 'answer', 'headline': 'Vendor retention is still open', 'summary': 'The 30-day term has not been accepted.',
    'sections': [
        {'kind': 'open', 'title': 'Still open', 'items': [
            {'record_type': 'review', 'record_id': 'r-1', 'text': 'Proposed: vendor keeps data for 30 days.'},
            {'record_type': 'question', 'record_id': 'q-1', 'text': 'Has Security approved the retention term?'}]},
        {'kind': 'context', 'title': 'Also relevant', 'items': [
            {'record_type': 'review', 'record_id': 'r-1', 'text': 'Proposed: vendor keeps data for 30 days.'}]}],
}


def test_answer_has_no_hidden_extras_and_cites_each_record_once(browser_and_url):
    """Nov 6 (Paige): the hidden "Grounded in State's project record" box and "Related open items" footer were deleted.
    The followup wrapper's de-duplication stays: a record cited in two sections is shown once."""
    page = _open(browser_and_url, 1280, 800, ask_answer=DUPLICATE_RECORD_ANSWER)
    try:
        page.evaluate("document.getElementById('askStateLauncher').click()")
        page.fill('#askStateDrawerInput', 'What is the vendor retention term?')
        page.evaluate("document.querySelector('#askStateDrawer .ask-state-drawer-form button[type=submit]').click()")
        page.wait_for_selector('#askStateDrawerResult .ask-live-answer')
        page.wait_for_timeout(300)
        assert page.evaluate("document.querySelectorAll('#askStateDrawer .ask-grounding, #askStateDrawer .ask-state-actions').length") == 0
        texts = page.evaluate("[...document.querySelectorAll('#askStateDrawerResult .ask-item-text')].map(e => e.textContent)")
        assert texts.count('Proposed: vendor keeps data for 30 days.') == 1
        assert 'Has Security approved the retention term?' in texts
    finally:
        page.close()


CLAIMS_ANSWER = {
    'job': 'answer', 'headline': 'What State has on record',
    'claims': [{'text': 'The pilot is limited to Tier 1 troubleshooting.', 'label': 'Current State', 'basis': 'current_state'}],
    'sections': [],
}


@pytest.mark.parametrize('width', [320, 375])
def test_phone_answer_header_keeps_copy_inside_the_drawer(browser_and_url, width):
    """#674: since DEC-021 the answer label carries the headline ("State Ask · What State has on record"). It was
    nowrap (#482), so at 375px it pushed the drawer's Copy button past its right edge ("Cop")."""
    page = _open(browser_and_url, width, 760, ask_answer=CLAIMS_ANSWER)
    try:
        page.evaluate("document.getElementById('askStateLauncher').click()")
        page.fill('#askStateDrawerInput', 'What is the pilot scope?')
        page.evaluate("document.querySelector('#askStateDrawer .ask-state-drawer-form button[type=submit]').click()")
        copy = '#askStateDrawerResult .ask-answer-actions [data-review-batch-action="copy-ask-answer"]'
        page.wait_for_selector(copy)
        edges = page.evaluate("""(() => {
          const drawer = document.getElementById('askStateDrawer').getBoundingClientRect();
          const copy = document.querySelector('#askStateDrawerResult .ask-answer-actions [data-review-batch-action="copy-ask-answer"]');
          return {drawer: drawer.right, copy: copy.getBoundingClientRect().right};
        })()""")
        assert edges['copy'] <= edges['drawer'], edges
        assert page.evaluate("document.documentElement.scrollWidth") <= width
    finally:
        page.close()
