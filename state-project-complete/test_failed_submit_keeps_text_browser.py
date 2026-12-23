"""Dec 21 QA, D-01 / E-02: a submit that fails must not throw away what the person typed.

Add Evidence and "Add what you learned" on a Question used to replace the dialog with "Couldn't analyze ... Failed
to fetch" (or "API error 502") and a single Close button; reopening showed an empty box. Each production backend
deploy answers 502 for about a minute, so anyone submitting then lost their note. The dialog now comes back with the
text in it and a plain reason, and the same button sends it again.

Real browser + local API, no model calls. The fetch shim fails only the Evidence POST, either with no answer at all
(offline, a dropped connection) or with the bare 502 page a proxy returns while the API restarts.
"""
import pytest
from fastapi.testclient import TestClient

from api import Settings, create_app
from test_baseline_setup_lifecycle import BaselineFixtureProvider
from test_preload_project_header_browser import _hydrated, _open_page

NORTHSTAR = {'X-State-Project-Id': 'northstar'}
NOTE = 'Support confirmed <the> escalation queue moves to "Tier 2" & stays staffed on weekends.'
PLAIN = 'This didn’t go through. Your text is still here, so you can try again in a moment.'


@pytest.fixture
def client(tmp_path):
    settings = Settings(database_path=str(tmp_path / 'ui.db'), cors_origins=[], demo_bootstrap=True)
    with TestClient(create_app(settings, provider=BaselineFixtureProvider())) as c:
        yield c


def _fail_evidence_posts(page):
    """window.__failEvidence = 'network' | '502' | null decides what the next Evidence POST gets."""
    page.evaluate("""()=>{window.__failEvidence=null;const real=window.fetch;window.fetch=async(url,options={})=>{
        const path=new URL(url,window.STATE_API_BASE).pathname;
        if((options.method||'GET')==='POST'&&path==='/api/evidence'&&window.__failEvidence){
          if(window.__failEvidence==='network')throw new TypeError('Failed to fetch');
          return new Response('<html><body><h1>502 Bad Gateway</h1></body></html>',{status:502,headers:{'Content-Type':'text/html'}});
        }
        return real(url,options);};}""")


def _evidence(client):
    return [item['content'] for item in client.get('/api/evidence', headers=NORTHSTAR).json()['items']]


@pytest.mark.parametrize('failure', ['network', '502'])
def test_add_evidence_keeps_the_note_when_the_request_fails_and_the_same_button_resends_it(client, failure):
    page, browser, _requests, errors, pw = _open_page(client, hold_bootstrap=False)
    try:
        _hydrated(page)
        _fail_evidence_posts(page)
        before = _evidence(client)
        page.locator('[data-action="add-info"]:visible').first.click()
        page.locator('#addInfoText').fill(NOTE)
        page.evaluate('mode => { window.__failEvidence = mode }', failure)
        page.locator('[data-action="save-info"]').click()

        note = page.locator('#overlay [role="alert"]')
        note.wait_for()
        assert note.inner_text() == PLAIN
        dialog = page.locator('#overlay').inner_text()
        assert 'Failed to fetch' not in dialog and 'API error' not in dialog
        assert page.locator('#addInfoText').input_value() == NOTE, 'the typed note is back in the box'
        assert page.locator('[data-action="save-info"]').is_enabled()
        assert page.locator('#overlay .dialog-close').is_enabled(), 'the dialog can be closed again'
        assert _evidence(client) == before, 'nothing was saved by the failed request'

        page.evaluate('() => { window.__failEvidence = null }')
        page.locator('[data-action="save-info"]').click()  # no retyping
        page.wait_for_function("document.getElementById('dialogTitle')?.textContent.trim()==='Evidence added'")
        assert _evidence(client).count(NOTE) == 1
        assert errors == []
    finally:
        browser.close(); pw.stop()


def test_a_reopened_add_evidence_dialog_keeps_the_something_changed_wording(client):
    """The reopened dialog is the one the person was typing in, not the default one."""
    page, browser, _requests, errors, pw = _open_page(client, hold_bootstrap=False)
    try:
        _hydrated(page)
        _fail_evidence_posts(page)
        page.evaluate("window.STATE_ASK_TEST_API.showDialog('<button data-action=\"something-changed\">open</button>')")
        page.locator('[data-action="something-changed"]').click()
        assert 'What changed or what is incorrect?' in page.locator('#overlay').inner_text()
        page.locator('#addInfoText').fill(NOTE)
        page.evaluate("() => { window.__failEvidence = '502' }")
        page.locator('[data-action="save-info"]').click()
        page.locator('#overlay [role="alert"]').wait_for()
        assert 'What changed or what is incorrect?' in page.locator('#overlay').inner_text()
        assert page.locator('#addInfoText').input_value() == NOTE
        assert errors == []
    finally:
        browser.close(); pw.stop()


def test_answering_a_question_keeps_the_answer_when_the_request_fails(client):
    page, browser, _requests, errors, pw = _open_page(client, hold_bootstrap=False)
    try:
        _hydrated(page)
        _fail_evidence_posts(page)
        before = _evidence(client)
        question = page.evaluate("window.STATE_ASK_TEST_API.state.data.questions.find(q => q.status === 'open')")
        page.evaluate("id => window.STATE_ASK_TEST_API.showDialog(`<button data-action=\"answer-question\" data-question-id=\"${id}\">answer</button>`)", question['id'])
        page.locator('[data-action="answer-question"]').click()
        page.locator('#questionAnswer').fill(NOTE)
        page.evaluate("() => { window.__failEvidence = '502' }")
        page.locator('[data-action="submit-question-answer"]').click()

        note = page.locator('#overlay [role="alert"]')
        note.wait_for()
        assert note.inner_text() == PLAIN
        assert page.locator('#questionAnswer').input_value() == NOTE
        assert question['text'] in page.locator('#dialogTitle').inner_text(), 'still the same Question'
        assert _evidence(client) == before

        page.evaluate('() => { window.__failEvidence = null }')
        page.locator('[data-action="submit-question-answer"]').click()
        page.wait_for_function("!document.getElementById('questionAnswer')&&!document.querySelector('.analysis-state')")
        assert _evidence(client).count(NOTE) == 1
        assert errors == []
    finally:
        browser.close(); pw.stop()
