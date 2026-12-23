"""Issue #230: the Baseline review dialog must not stay stale after analysis finishes.

Real browser + local API, no model calls. The fixture provider produces two
draft facts. A fetch shim makes ``GET /api/baseline/draft`` report "still
analyzing, no facts yet" until the test releases it, which is what the app sees
when a person opens the review dialog before background analysis completes.
"""
from pathlib import Path
import json
import re
import time

import pytest
from fastapi.testclient import TestClient
from playwright.sync_api import sync_playwright

from api import Settings, create_app
from test_baseline_setup_lifecycle import BaselineFixtureProvider
from test_browser_user_flows import _launch_chromium

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / 'implementation-context-prototype'


@pytest.fixture
def flow(tmp_path):
    settings = Settings(database_path=str(tmp_path / 'baseline.db'), cors_origins=[], demo_bootstrap=True)
    with TestClient(create_app(settings, provider=BaselineFixtureProvider())) as client:
        project = client.post('/api/projects', json={'name': 'Redraw Project'}).json()
        headers = {'X-State-Project-Id': project['id']}
        client.post('/api/projects/switch', json={'project_id': project['id']})
        for note in ('First baseline note about what State is.', 'Second baseline note about development.'):
            assert client.post('/api/evidence', headers=headers, json={'content': note, 'source_type': 'manual_note'}).status_code == 201
        assert len([i for i in client.get('/api/baseline/draft', headers=headers).json()['draft']['items'] if i['kind'] == 'proposed']) == 2

        with sync_playwright() as pw:
            browser = _launch_chromium(pw)
            page = browser.new_page(viewport={'width': 1365, 'height': 900})
            page.set_default_timeout(8000)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            gate = {'analyzing': True, 'slow': False, 'keep_facts': False}

            def local_api(method, path, body, request_headers):
                response = client.request(method, path, content=body, headers=request_headers)
                text = response.text
                if gate['analyzing'] and method == 'GET' and path.split('?')[0] == '/api/baseline/draft' and response.status_code == 200:
                    payload = response.json()
                    payload['counts'].update(processing_evidence=1)
                    if not gate['keep_facts']:
                        payload['counts'].update(current_items=0, proposed_items=0)
                    payload['can_confirm'] = False
                    if not gate['keep_facts']:
                        payload['draft']['items'] = []
                    text = json.dumps(payload)
                if gate['slow'] and method == 'GET' and path.split('?')[0] == '/api/baseline/draft':
                    time.sleep(0.6)  # a slow deployed round trip
                return {'status': response.status_code, 'body': text}

            page.expose_function('localApi', local_api)
            html = (FRONTEND / 'index.html').read_text()
            body = re.search(r'<body>(.*)</body>', html, flags=re.S).group(1)
            body = re.sub(r'<script\b.*?</script>', '', body, flags=re.S | re.I)
            css = (FRONTEND / 'state-shell.css').read_text() + '\n' + (FRONTEND / 'context-tool.css').read_text()
            css += '\n' + '\n'.join(re.findall(r'<style[^>]*>(.*?)</style>', html, flags=re.S))
            page.set_content('<html><head><style>' + css + '</style></head><body>' + body + '</body></html>')
            page.add_script_tag(content="""
              history.replaceState=()=>{}; history.pushState=()=>{};
              window.STATE_API_BASE='http://local-api.test';
              window.fetch=async(url, options={})=>{
                const target=new URL(url,window.STATE_API_BASE);
                const result=await window.localApi(options.method||'GET',target.pathname+target.search,options.body||null,options.headers||{});
                return new Response(result.body,{status:result.status,headers:{'Content-Type':'application/json'}});
              };
              window.StateAnalytics={track(){},trackAskQuery(){}};
            """)
            for name in re.findall(r"'(context-[a-z-]+\.js)'", html):
                if name != 'context-analytics.js':
                    page.add_script_tag(content=(FRONTEND / name).read_text())
            page.wait_for_function("window.STATE_ASK_TEST_API?.state.backendStatus.reviews==='loaded'")
            try:
                yield page, client, project, headers, gate, errors
            finally:
                browser.close()


def open_review_dialog_while_analyzing(page, gate):
    """Open the draft dialog while analysis runs.

    While ``processing_evidence > 0`` the banner deliberately has no review button.
    This test used to click one that an older, second banner renderer briefly put
    back on every view re-render; #450 left a single renderer, so that window is
    gone. The dialog can still be open during analysis (for example, it reopens
    after adding a missing fact), so open it the way the app does, through
    STATE_BASELINE_SETUP.openDraft(), and check that it keeps itself current (#230).
    """
    gate['slow'] = True
    page.evaluate("() => window.STATE_BASELINE_SETUP.openDraft()")
    page.locator('.baseline-draft-dialog').wait_for()
    gate['slow'] = False


def test_dialog_opened_during_analysis_redraws_with_facts_when_analysis_finishes(flow):
    page, client, project, headers, gate, errors = flow
    open_review_dialog_while_analyzing(page, gate)
    dialog = page.locator('.baseline-draft-dialog')
    assert 'still being analyzed' in dialog.inner_text()
    assert dialog.locator('.baseline-draft-fact').count() == 0

    gate['analyzing'] = False  # analysis completes on the server
    page.evaluate("document.dispatchEvent(new Event('state-baseline-analysis-started'))")

    page.locator('.baseline-draft-fact').first.wait_for()
    assert page.locator('.baseline-draft-fact').count() == 2
    assert 'still being analyzed' not in page.locator('.baseline-draft-dialog').inner_text()
    assert page.locator('[data-baseline-confirm-starting]').is_enabled()
    assert errors == []


def test_edits_in_an_open_dialog_survive_the_redraw_when_analysis_finishes(flow):
    page, client, project, headers, gate, errors = flow
    gate['keep_facts'] = True  # a first source is done; another is still analyzing
    open_review_dialog_while_analyzing(page, gate)
    assert page.locator('.baseline-draft-fact').count() == 2
    first = page.locator('.baseline-draft-fact').first
    proposal_id = first.get_attribute('data-proposal-id')
    first.locator('[data-baseline-statement]').fill('My own wording, typed while analysis was running.')
    page.locator('.baseline-draft-fact').nth(1).locator('[data-baseline-remove-fact]').click()
    second_id = page.locator('.baseline-draft-fact').nth(1).get_attribute('data-proposal-id')

    gate['analyzing'] = False  # analysis finishes: the draft changes, so the dialog redraws
    page.wait_for_function("!document.querySelector('.baseline-draft-status')?.textContent.includes('still being analyzed')")

    edited = page.locator(f'.baseline-draft-fact[data-proposal-id="{proposal_id}"] [data-baseline-statement]')
    assert edited.input_value() == 'My own wording, typed while analysis was running.'
    assert page.locator(f'.baseline-draft-fact[data-proposal-id="{second_id}"]').get_attribute('data-removed') == 'true'
    assert errors == []


def test_adding_a_manual_fact_reopens_the_dialog_even_without_a_banner_review_button(flow):
    """Deep QA run 2: the fact saved (201) but the dialog kept showing the old rows.

    The reopen used to click the banner's review button, which is absent whenever
    the banner is mid-render, so the click silently did nothing.
    """
    page, client, project, headers, gate, errors = flow
    gate['analyzing'] = False
    page.locator('[data-baseline-review-starting]').first.click()
    page.locator('.baseline-draft-dialog').wait_for()
    assert page.locator('.baseline-draft-fact').count() == 2

    page.locator('[data-baseline-add-fact]').click()
    page.locator('[data-baseline-new-area]').fill('Success')
    page.locator('[data-baseline-new-topic]').fill('Success measure')
    page.locator('[data-baseline-new-statement]').fill('Weekly status preparation takes under 30 minutes.')
    gate['slow'] = True  # keeps the banner without its button for a while
    page.evaluate("document.querySelectorAll('[data-baseline-review-starting]').forEach(b => b.remove())")
    page.locator('[data-baseline-save-new-fact]').click()

    page.wait_for_function("document.querySelectorAll('.baseline-draft-fact').length === 3")
    assert errors == []


def _edit_first_and_remove_second(page):
    first, second = page.locator('.baseline-draft-fact').nth(0), page.locator('.baseline-draft-fact').nth(1)
    edited_id, removed_id = first.get_attribute('data-proposal-id'), second.get_attribute('data-proposal-id')
    first.locator('[data-baseline-statement]').fill('My own wording for this fact.')
    first.locator('[data-baseline-topic]').fill('My title')
    second.locator('[data-baseline-remove-fact]').click()
    return edited_id, removed_id


def _assert_edit_and_removal_kept(page, edited_id, removed_id):
    edited = page.locator(f'.baseline-draft-fact[data-proposal-id="{edited_id}"]')
    assert edited.locator('[data-baseline-statement]').input_value() == 'My own wording for this fact.'
    assert edited.locator('[data-baseline-topic]').input_value() == 'My title'
    removed = page.locator(f'.baseline-draft-fact[data-proposal-id="{removed_id}"]')
    assert removed.get_attribute('data-removed') == 'true'
    assert removed.locator('[data-baseline-remove-fact]').inner_text() == 'Restore'


def test_adding_a_fact_keeps_unsaved_edits_and_removed_facts(flow):
    """Dec 21 QA, E-01: "Add fact" reloaded the dialog through "Loading...", which dropped every edit and
    brought every removed fact back, so Confirm would have written facts the person had removed."""
    page, client, project, headers, gate, errors = flow
    gate['analyzing'] = False
    page.locator('[data-baseline-review-starting]').first.click()
    page.locator('.baseline-draft-dialog').wait_for()
    edited_id, removed_id = _edit_first_and_remove_second(page)

    page.locator('[data-baseline-add-fact]').click()
    page.locator('[data-baseline-new-area]').fill('Success')
    page.locator('[data-baseline-new-topic]').fill('Success measure')
    page.locator('[data-baseline-new-statement]').fill('Weekly status preparation takes under 30 minutes.')
    gate['slow'] = True  # a real round trip, so the "Loading..." step is on screen for a while
    page.locator('[data-baseline-save-new-fact]').click()
    page.wait_for_function("document.querySelectorAll('.baseline-draft-fact').length === 3")

    _assert_edit_and_removal_kept(page, edited_id, removed_id)
    # What Confirm would send: the removed fact is still rejected, the edit is still the edit.
    decisions = page.evaluate("""() => [...document.querySelectorAll('.baseline-draft-fact[data-proposal-id]')].map(card => ({
      id: card.dataset.proposalId, removed: card.dataset.removed === 'true', statement: card.querySelector('[data-baseline-statement]').value}))""")
    by_id = {d['id']: d for d in decisions}
    assert by_id[removed_id]['removed'] and by_id[edited_id]['statement'] == 'My own wording for this fact.'
    assert sum(d['removed'] for d in decisions) == 1
    assert errors == []


def test_a_refused_confirm_keeps_its_reason_and_the_edits(flow):
    """Dec 21 QA, E-09: when the draft changed elsewhere, Confirm is refused (409) and the dialog reloads. The reload
    used to overwrite the reason 0.3 s later and drop the person's edits (the same redraw as E-01)."""
    page, client, project, headers, gate, errors = flow
    gate['analyzing'] = False
    page.locator('[data-baseline-review-starting]').first.click()
    page.locator('.baseline-draft-dialog').wait_for()
    edited_id, removed_id = _edit_first_and_remove_second(page)

    added = client.post('/api/baseline/manual', headers=headers, json={'items': [
        {'area_name': 'Scope', 'topic': 'Other tab', 'statement': 'A fact added from another tab.'}]})
    assert added.status_code == 201, added.text
    page.locator('[data-baseline-confirm-starting]').click()

    page.wait_for_function("document.querySelectorAll('.baseline-draft-fact').length === 3")  # the reload happened
    page.wait_for_timeout(400)
    status = page.locator('.baseline-draft-status')
    assert 'draft changed, so nothing was confirmed' in status.inner_text()
    assert status.is_visible() and page.evaluate(
        "() => { const r = document.querySelector('.baseline-draft-status').getBoundingClientRect();"
        " return r.top >= 0 && r.bottom <= window.innerHeight; }")
    _assert_edit_and_removal_kept(page, edited_id, removed_id)
    assert client.get('/api/baseline', headers=headers).json()['status'] == 'baseline_setup'  # nothing was confirmed
    assert errors == []
