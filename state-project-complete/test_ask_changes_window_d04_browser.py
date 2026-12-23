"""D-04 in a real browser: "What changed in the last 7 days?" typed into the Ask drawer.

The page sends the question with the browser's own date and time zone; software answers it from History by date
(ask_software_answers.changes_window_answer). The Ask provider fails the test if it is called. Local API, no model calls.
"""
import pytest
from fastapi.testclient import TestClient

from api import Settings, create_app
from test_ask_software_answers import NoModel
from test_baseline_setup_lifecycle import BaselineFixtureProvider
from test_preload_project_header_browser import _hydrated, _open_page


@pytest.fixture
def client(tmp_path):
    settings = Settings(database_path=str(tmp_path / 'ui.db'), cors_origins=[], demo_bootstrap=True)
    with TestClient(create_app(settings, provider=BaselineFixtureProvider(), ask_provider=NoModel())) as c:
        yield c


def _ask(page, query):
    page.locator('#askStateDrawerInput').fill(query)
    page.evaluate("document.querySelector('.ask-state-drawer-form').requestSubmit()")
    page.wait_for_selector('#askStateDrawerResult .ask-live-answer', timeout=10000)
    page.wait_for_function("!document.querySelector('#askStateDrawerResult .ask-live-loading')")
    return page.locator('#askStateDrawerResult').inner_text()


def test_the_drawer_says_nothing_changed_in_the_window_and_when_the_last_change_was(client):
    page, browser, requests, errors, pw = _open_page(client, hold_bootstrap=False)
    try:
        _hydrated(page)
        page.locator('#askStateLauncher').click()
        text = _ask(page, 'What changed in the last 7 days?')
        assert 'No accepted change to Current State in the last 7 days (' in text
        assert 'The last accepted change was on August 28' in text
        assert 'Last accepted change' in text and 'Rollout begins with a bounded intern' in text
        assert 'August 21' not in text and 'August 27' not in text, 'older changes are not listed as recent'
        sent = [r for r in requests if r['path'].startswith('/api/ask')]
        assert sent and all('"client_date"' in str(r['body']) for r in sent), 'the page sends its own date'

        text = _ask(page, 'What changed in August 2026?')
        assert '10 accepted changes to Current State in August' in text
        assert 'The 8 most recent are listed here; History lists all of them.' in text
        assert errors == []
    finally:
        browser.close(); pw.stop()
