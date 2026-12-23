"""Dec 21 QA, E-04 in a real browser: a Review that goes stale while its card is on screen.

The page loads while the proposal still fits. The item then changes (another Review was accepted elsewhere), and the
person clicks Update. The refusal must read in plain words with no internal id, and the card must then show that the
proposal can no longer be applied, with Update and Adjust blocked and "Keep Current State as is" still working,
instead of offering the same refusal again. Local API, no model calls.
"""
import sqlite3

import pytest
from fastapi.testclient import TestClient

from api import Settings, create_app
from review_service import STALE_PROPOSAL_MESSAGES
from test_api import LaunchDateProvider
from test_preload_project_header_browser import _hydrated, _open_page


@pytest.fixture
def stale_setup(tmp_path):
    db_path = str(tmp_path / 'ui.db')
    settings = Settings(database_path=db_path, cors_origins=[], demo_bootstrap=True)
    with TestClient(create_app(settings, provider=LaunchDateProvider())) as client:
        headers = {'X-State-Project-Id': 'northstar'}
        with sqlite3.connect(db_path) as conn:
            conn.execute("INSERT INTO current_state_items(id, topic, statement, version, project_id) "
                         "VALUES ('state_launch','launch','Launch is October 1.',1,'northstar')")
            conn.commit()
        review = client.post('/api/evidence', headers=headers, json={'content': 'Launch moved to October 15.'}).json()['reviews'][0]
        yield client, db_path, review, headers


def test_a_review_that_goes_stale_on_screen_explains_itself_and_stops_offering_the_refusal(stale_setup):
    client, db_path, review, headers = stale_setup
    page, browser, _requests, errors, pw = _open_page(client, hold_bootstrap=False)
    try:
        _hydrated(page)
        page.evaluate("window.STATE_ASK_TEST_API.state.expandedReviewId = %r; document.querySelector('[data-view=\"open-items\"]').click()" % review['id'])
        card = page.locator(f'[data-review-card="{review["id"]}"]')
        if card.locator('[data-action="review-update"]').count() == 0:
            card.locator('[data-action="toggle-review-card"]').click()
        update = card.locator('[data-action="review-update"]')
        assert update.is_enabled() and card.locator('.review-blocked-note').count() == 0

        with sqlite3.connect(db_path) as conn:  # the item changes after the page loaded
            conn.execute("UPDATE current_state_items SET statement='Launch is October 8.', version=2 WHERE id='state_launch'")
            conn.commit()
        update.click()
        page.locator('[data-action="confirm-review-update"]').click()

        page.wait_for_function("document.getElementById('dialogTitle')?.textContent.trim()==='Nothing was changed.'")
        dialog = page.locator('#overlay').inner_text()
        assert STALE_PROPOSAL_MESSAGES['stale_state_version'] in dialog
        assert 'state_launch' not in dialog and 'refresh' not in dialog.lower()

        # The list reloads behind the dialog: the card now says why and blocks what cannot work.
        page.wait_for_function("id => window.STATE_ASK_TEST_API.state.data.reviews.find(r => r.id === id)?.staleReason === 'stale_state_version'", arg=review['id'])
        page.locator('#overlay [data-action="close-dialog"]').last.click()
        card = page.locator(f'[data-review-card="{review["id"]}"]')
        if card.locator('[data-action="review-update"]').count() == 0:
            card.locator('[data-action="toggle-review-card"]').click()
        assert 'Current State changed after this change was proposed' in card.locator('.review-blocked-note').inner_text()
        assert card.locator('[data-action="review-update"]').is_disabled()
        assert card.locator('[data-action="open-adjust-review"]').is_disabled()
        assert 'Launch is October 8.' in card.inner_text(), 'the card shows the item as it is now'

        card.locator('[data-action="review-keep"]').click()
        page.wait_for_function("id => ![...document.querySelectorAll('[data-review-card]')].some(c => c.dataset.reviewCard === id)", arg=review['id'])
        item = next(i for i in client.get('/api/state', headers=headers).json()['items'] if i['id'] == 'state_launch')
        assert (item['statement'], item['version']) == ('Launch is October 8.', 2)
        assert all(r['id'] != review['id'] for r in client.get('/api/reviews?status=open', headers=headers).json()['items'])
        assert errors == []
    finally:
        browser.close(); pw.stop()


def test_an_outdated_review_points_to_its_source_note_and_the_steps_it_gives_work(stale_setup):
    """Dec 23 (Paige, "point to the note"): the outdated card says how to get a new proposal and links to the note.

    The line gives an order: keep Current State as is first, then "Propose for Current State" on the note. This walks
    it: the note offers no Propose while the Review is open, and offers it once the Review is closed. Nothing here
    calls a model: the test stops at the button being offered.
    """
    client, db_path, review, headers = stale_setup
    with sqlite3.connect(db_path) as conn:  # the item changed before the page loaded: the card opens outdated
        conn.execute("UPDATE current_state_items SET statement='Launch is October 8.', version=2 WHERE id='state_launch'")
        conn.commit()
    page, browser, requests, errors, pw = _open_page(client, hold_bootstrap=False)
    try:
        _hydrated(page)

        def open_card():
            page.evaluate("window.STATE_ASK_TEST_API.state.expandedReviewId = %r; document.querySelector('[data-view=\"open-items\"]').click()" % review['id'])
            card = page.locator(f'[data-review-card="{review["id"]}"]')
            if card.locator('[data-action="review-keep"]').count() == 0:
                card.locator('[data-action="toggle-review-card"]').click()
            return card

        card = open_card()
        next_step = card.locator('.review-blocked-next')
        text = next_step.inner_text()
        assert 'Keep Current State as is' in text and 'Propose for Current State' in text
        link = next_step.locator('[data-action="open-review-source"]')
        assert link.inner_text().strip() == 'Open the source note' and link.is_enabled()
        assert card.locator('[data-action="promote-evidence"]').count() == 0, 'the card adds no Propose button of its own'

        writes_before = [r for r in requests if r['method'] != 'GET']
        link.click()
        row = page.locator('.note-index-row', has_text='Launch moved to October 15.')
        row.wait_for(state='visible')
        assert page.locator('[data-view="notes"][aria-current="page"], [data-view="notes"].active').count() >= 1
        assert row.locator('[data-action="promote-evidence"]').count() == 0, 'no Propose while the Review is still open'
        assert [r for r in requests if r['method'] != 'GET'] == writes_before, 'opening the note only reads'

        card = open_card()
        card.locator('[data-action="review-keep"]').click()
        page.wait_for_function("id => ![...document.querySelectorAll('[data-review-card]')].some(c => c.dataset.reviewCard === id)", arg=review['id'])
        page.evaluate("document.querySelector('[data-view=\"notes\"]').click()")
        row = page.locator('.note-index-row', has_text='Launch moved to October 15.')
        row.wait_for(state='visible')
        if row.locator('[data-action="promote-evidence"]').count() == 0:
            row.locator('button').first.click()
        row.locator('[data-action="promote-evidence"]').wait_for(state='visible')
        assert row.locator('[data-action="promote-evidence"]').inner_text().strip() == 'Propose for Current State'
        assert errors == []
    finally:
        browser.close(); pw.stop()
