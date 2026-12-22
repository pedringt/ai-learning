"""Dec 21 QA (A1): on a case study or Library page at phone width, the page picker preselects the
section the page belongs to ("Applied Work" or "Library"). Choosing that entry did nothing, because the
styled picker only acted when the value changed. It must open that section; on the homepage, choosing
the view already shown must still do nothing.

Pages are opened from disk; every network request is refused.
"""
from __future__ import annotations

from pathlib import Path

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright

from test_project_health_open_investigation_browser import _launch

ROOT = Path(__file__).resolve().parent.parent


def _page(browser, name):
    page = browser.new_page(viewport={"width": 375, "height": 800})
    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith("file://") else route.abort())
    page.goto((ROOT / name).as_uri())
    page.wait_for_selector(".mnav-trigger")
    return page


@pytest.mark.parametrize("name,entry,target", [
    ("tastemake.html", "Applied Work", "index.html#portfolio"),
    ("meridian.html", "Applied Work", "index.html#portfolio"),
    ("ai-governance-handbook.html", "Library", "index.html#learn"),
])
def test_choosing_the_preselected_section_opens_it(name, entry, target):
    pw = sync_playwright().start()
    browser = _launch(pw)
    try:
        page = _page(browser, name)
        assert page.locator(".mnav-label").inner_text() == entry
        page.locator(".mnav-trigger").click()
        page.locator(".mnav-item", has_text=entry).click()
        page.wait_for_url(f"**/{target}", timeout=5000)
    finally:
        browser.close(); pw.stop()


def test_another_entry_still_navigates_from_a_case_study():
    pw = sync_playwright().start()
    browser = _launch(pw)
    try:
        page = _page(browser, "tastemake.html")
        page.locator(".mnav-trigger").click()
        page.locator(".mnav-item", has_text="Library").click()
        page.wait_for_url("**/index.html#learn", timeout=5000)
    finally:
        browser.close(); pw.stop()


def test_homepage_choosing_the_current_view_changes_nothing():
    pw = sync_playwright().start()
    browser = _launch(pw)
    try:
        page = _page(browser, "index.html")
        page.evaluate("""() => { window.__changes = 0;
          document.getElementById('mobileNav').addEventListener('change', () => window.__changes++); }""")
        url, label = page.url, page.locator(".mnav-label").inner_text()
        page.locator(".mnav-trigger").click()
        page.locator(".mnav-item", has_text=label).first.click()
        page.wait_for_timeout(300)
        assert page.evaluate("window.__changes") == 0
        assert page.url == url
    finally:
        browser.close(); pw.stop()
