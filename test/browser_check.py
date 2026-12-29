from functools import partial
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urljoin
import os

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, _format, *_args):
        pass


site_dir = Path(__file__).resolve().parents[1] / "site"
screens_path = os.environ.get("TEST_SHIFT_SCREENSHOTS")
screens = Path(screens_path) if screens_path else None
fixed_time = datetime(2026, 12, 3, 8, tzinfo=timezone.utc)


def check_test_review(browser, origin):
    page = browser.new_page(viewport={"width": 320, "height": 680})
    with page.context:
        page.goto(urljoin(origin, "?practice=podium"))
        choices = page.locator("#cases button")
        choices.nth(1).press("Space")
        page.locator("#run").click()
        expect(page.locator("#score")).to_have_text("3 of 5 bugs caught")
        page.locator("#review summary").press("Enter")
        expect(page.locator("#contributions")).to_contain_text("3 unique")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth"), page.evaluate(
            "Array.from(document.querySelectorAll('*')).filter(el => el.getBoundingClientRect().right > innerWidth)"
            ".map(el => [el.tagName, el.className, el.getBoundingClientRect().right])"
        )
        page.locator("#apply-edit").press("Enter")
        expect(page.locator("#run")).to_be_focused()
        expect(page.locator("#results")).to_be_hidden()
        expect(page.locator("#budget")).to_have_text("2 / 3 selected")
        expect(page.locator("#daily-status")).to_contain_text("Best 3/5")
        page.locator("#run").press("Enter")
        expect(page.locator("#score")).to_have_text("4 of 5 bugs caught")
        page.locator("#review summary").click()
        page.locator("#apply-edit").click()
        page.locator("#run").click()
        page.locator("#review summary").click()
        expect(page.locator("#score")).to_have_text("5 of 5 bugs caught")
        expect(page.locator("#apply-edit")).to_be_hidden()
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth"), page.evaluate(
            "Array.from(document.querySelectorAll('*')).filter(el => el.getBoundingClientRect().right > innerWidth)"
            ".map(el => [el.tagName, el.className, el.getBoundingClientRect().right])"
        )
        page.locator("#mode").select_option("clip")
        expect(page.locator("#review")).to_be_hidden()
        expect(page.locator("#puzzle-title")).to_have_text("Emoji ticker")


def check_copy_handoff(browser, origin):
    page = browser.new_page()
    with page.context:
        page.add_init_script("""
            Object.defineProperty(navigator, "clipboard", {
              value: {
                writeText: () => new Promise((resolve, reject) => {
                  window.copySucceeded = resolve;
                  window.copyFailed = () => reject(new Error("Clipboard denied"));
                })
              }
            });
        """)
        page.goto(urljoin(origin, "?practice=invoice"))
        page.locator("#copy-puzzle").click()
        page.locator("#mode").select_option("loot")
        page.evaluate("copyFailed()")
        expect(page.locator("#puzzle-link")).to_be_hidden(timeout=1000)
        expect(page.locator("#puzzle-status")).to_have_text("")

        page.locator("#copy-puzzle").click()
        page.evaluate("copyFailed()")
        expect(page.locator("#puzzle-link")).to_be_visible()
        assert page.locator("#puzzle-link").input_value().endswith("?practice=loot")
        page.locator("#copy-puzzle").click()
        page.evaluate("copySucceeded()")
        expect(page.locator("#puzzle-link")).to_be_hidden()
        expect(page.locator("#puzzle-status")).to_have_text("Puzzle link copied.")


def check_midnight_handoff(browser, origin):
    page = browser.new_page()
    with page.context:
        page.clock.install(time=datetime(2026, 12, 3, 19, 59, 30, tzinfo=timezone.utc))
        page.goto(origin)
        expect(page.locator("#shift")).to_have_text("Daily puzzle · Dec 3, 2026")
        old_plan = page.evaluate("TestShift.bestPlan(TestShift.puzzleFor(TestShift.dayKey())).plan")
        choices = page.locator("#cases button")
        for index in old_plan:
            choices.nth(index).click()

        page.clock.fast_forward(35_000)
        expect(page.locator("#shift")).to_have_text("Archive puzzle · Dec 3, 2026")
        expect(page.locator("#daily")).to_have_attribute("aria-pressed", "false")
        expect(page.locator("#daily-status")).to_contain_text("A new puzzle is ready")
        assert page.url == urljoin(origin, "?date=2026-12-03")
        expect(page.locator("#cases button[aria-pressed=true]")).to_have_count(len(old_plan))
        expect(choices.nth(old_plan[0])).to_have_attribute("aria-pressed", "true")
        page.locator("#run").click()
        expect(page.locator("#score")).to_have_text("5 of 5 bugs caught")
        expect(page.locator("#daily-status")).not_to_contain_text("First run")
        assert page.locator("#share-copy").input_value().endswith("?date=2026-12-03")

        page.locator("#daily").click()
        expect(page.locator("#shift")).to_have_text("Daily puzzle · Dec 4, 2026")
        expect(page.locator("#daily-status")).to_have_text("")
        expect(page.locator("#results")).to_be_hidden()
        assert page.url == origin
        new_plan = page.evaluate("TestShift.bestPlan(TestShift.puzzleFor(TestShift.dayKey())).plan")
        for index in new_plan:
            choices.nth(index).click()
        page.locator("#run").click()
        expect(page.locator("#daily-status")).to_contain_text("First run 5/5")

        page.locator("#practice").click()
        page.locator("#mode").select_option("invoice")
        choices.first.click()
        page.clock.set_system_time(datetime(2026, 12, 4, 20, 0, 1, tzinfo=timezone.utc))
        page.evaluate("window.dispatchEvent(new Event('pageshow'))")
        expect(page.locator("#shift")).to_have_text("Practice puzzle")
        expect(choices.first).to_have_attribute("aria-pressed", "true")


def check_reopening_challenge(browser, origin):
    page = browser.new_page(viewport={"width": 1280, "height": 840})
    with page.context:
        page.clock.set_fixed_time(fixed_time)
        page.goto(urljoin(origin, "?date=2026-12-03"))
        choices = page.locator("#cases button")
        choices.nth(2).press("Space")
        choices.nth(3).press("Space")

        page.locator("#daily").press("Enter")
        expect(page.locator("#budget")).to_have_text("2 / 3 selected")
        expect(choices.nth(2)).to_have_attribute("aria-pressed", "true")
        expect(choices.nth(3)).to_have_attribute("aria-pressed", "true")
        assert page.url == origin

        page.locator("#archive-toggle").press("Enter")
        page.locator("#archive-list button").first.press("Enter")
        expect(page.get_by_role("dialog")).to_be_hidden()
        expect(page.locator("#budget")).to_have_text("2 / 3 selected")

        puzzle_id = page.evaluate("TestShift.puzzleFor(TestShift.dayKey()).id")
        page.locator("#practice").press("Enter")
        page.locator("#mode").select_option(puzzle_id)
        expect(page.locator("#mode")).to_have_value(puzzle_id)
        expect(page.locator("#budget")).to_have_text("0 / 3 selected")
        choices.nth(2).press("Space")
        page.locator("#run").press("Enter")
        page.locator("#solution summary").press("Space")
        page.locator("#practice").press("Enter")
        expect(page.locator("#results")).to_be_visible()
        expect(page.locator("#solution")).to_have_attribute("open", "")
        expect(choices.nth(2)).to_have_attribute("aria-pressed", "true")
        assert page.url == urljoin(origin, "?practice=" + puzzle_id)

        page.locator("#restart").press("Enter")
        expect(page.locator("#results")).to_be_hidden()
        expect(page.locator("#budget")).to_have_text("0 / 3 selected")
        choices.nth(2).press("Space")
        page.locator("#daily").press("Enter")
        expect(page.locator("#budget")).to_have_text("0 / 3 selected")
        assert page.url == origin


with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=site_dir)) as server:
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    local = f"http://localhost:{server.server_port}/"
    origin = os.environ.get("TEST_SHIFT_QA_URL", local)
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        check_copy_handoff(browser, origin)
        check_midnight_handoff(browser, origin)
        check_reopening_challenge(browser, origin)
        check_test_review(browser, origin)
        page = browser.new_page(viewport={"width": 1440, "height": 960})
        page.clock.set_fixed_time(fixed_time)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.context.grant_permissions(["clipboard-read", "clipboard-write"], origin=origin)
        page.goto(urljoin(origin, "?practice=invoice"), wait_until="networkidle")
        expect(page.locator("#puzzle-title")).to_have_text("Invoice cents")
        expect(page.locator("#run")).to_be_disabled()
        assert page.request.get(urljoin(origin, "assets/circuit-board.jpg")).ok
        expect(page.locator("#mode option")).to_have_count(24)
        expect(page.locator("#practice")).to_have_attribute("aria-pressed", "true")
        if screens:
            page.screenshot(path=screens / "Test Shift desktop.png")
        page.locator("#copy-puzzle").click()
        expect(page.locator("#puzzle-status")).to_have_text("Puzzle link copied.")
        assert page.evaluate("navigator.clipboard.readText()").endswith("?practice=invoice")

        choices = page.locator("#cases button")
        expect(choices).to_have_count(7)
        choices.nth(2).focus()
        page.keyboard.press("Space")
        expect(choices.nth(2)).to_have_attribute("aria-pressed", "true")
        choices.nth(3).click()
        choices.nth(5).click()
        expect(page.locator("#budget")).to_have_text("3 / 3 selected")
        expect(choices.nth(0)).to_be_disabled()
        page.locator("#run").click()
        expect(page.locator("#results")).to_be_focused()
        expect(page.locator("#score")).to_have_text("5 of 5 bugs caught")
        expect(page.locator("#findings .caught")).to_have_count(5)
        expect(page.locator("#coverage thead th")).to_have_count(4)
        expect(page.locator("#coverage .matrix-hit")).not_to_have_count(0)
        page.get_by_role("button", name="Missed quantity boundary").click()
        expect(page.locator("#finding-0")).to_have_attribute("open", "")
        expect(page.locator("#finding-0")).to_contain_text("Expected 404 · Got 505")
        expect(page.locator("#solution ul")).to_be_hidden()
        page.locator("#solution summary").click()
        expect(page.locator("#solution-cases li")).to_have_count(3)
        if screens:
            page.screenshot(path=screens / "Test Shift results.png", full_page=True)
        page.locator("#share").click()
        expect(page.locator("#share-status")).to_have_text("Result copied.")
        clip = page.evaluate("navigator.clipboard.readText()")
        assert "5/5 bugs caught in 3 tests" in clip
        assert clip.endswith("?practice=invoice")

        page.locator("#restart").click()
        expect(page.locator("#results")).to_be_hidden()
        expect(choices.first).to_be_focused()
        page.reload()
        choices.first.click()
        page.locator("#run").click()
        expect(page.locator("#daily-status")).to_have_text("Best 5/5 in 3 tests")

        page.goto(urljoin(origin, "?date=2026-11-23"))
        expect(page.locator("#shift")).to_have_text("Archive puzzle · Nov 23, 2026")
        page.locator("#daily").click()
        assert page.url == origin
        day_plan = page.evaluate("TestShift.bestPlan(TestShift.puzzleFor(TestShift.dayKey())).plan")
        for index in day_plan:
            choices.nth(index).click()
        page.locator("#run").click()
        expect(page.locator("#daily-status")).to_contain_text("First run 5/5")
        page.locator("#archive-toggle").click()
        expect(page.get_by_role("dialog")).to_be_visible()
        expect(page.locator("#archive-streak")).to_have_text("1-day streak of full clears")
        expect(page.locator("#archive-list li")).to_have_count(7)
        if screens:
            page.screenshot(path=screens / "Test Shift archive.png")
        page.locator("#older").click()
        expect(page.locator("#archive-list li")).to_have_count(14)
        page.locator("#archive-list button").nth(8).click()
        expect(page.get_by_role("dialog")).to_be_hidden()
        expect(page.locator("#shift")).to_contain_text("Archive puzzle")
        assert "?date=" in page.url
        page.locator("#practice").click()
        page.locator("#mode").select_option("loot")
        expect(page.locator("#puzzle-title")).to_have_text("Goblin loot split")

        mobile = browser.new_page(viewport={"width": 390, "height": 844},
                                  is_mobile=True, has_touch=True, reduced_motion="reduce")
        mobile.clock.set_fixed_time(fixed_time)
        mobile.on("pageerror", lambda error: errors.append(str(error)))
        mobile.goto(urljoin(origin, "?practice=window"), wait_until="networkidle")
        expect(mobile.locator("#puzzle-title")).to_have_text("Event window")
        assert mobile.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert mobile.eval_on_selector(".hero-image", "el => getComputedStyle(el, '::after').animationName") == "none"
        if screens:
            mobile.screenshot(path=screens / "Test Shift mobile.png", full_page=True)
        mobile.locator("#cases button").nth(2).tap()
        mobile.locator("#run").tap()
        expect(mobile.locator("#results")).to_be_visible()
        assert mobile.eval_on_selector("#results", "el => getComputedStyle(el).animationName") == "none"
        mobile.set_viewport_size({"width": 320, "height": 640})
        assert mobile.evaluate("document.documentElement.scrollWidth === innerWidth")
        mobile.locator("#practice").tap()
        expect(mobile.locator("#results")).to_be_visible()
        expect(mobile.locator("#budget")).to_have_text("1 / 3 selected")
        mobile.locator("#archive-toggle").tap()
        expect(mobile.get_by_role("dialog")).to_be_visible()
        mobile.get_by_role("button", name="Close archive").tap()
        expect(mobile.get_by_role("dialog")).to_be_hidden()

        offline = browser.new_page()
        offline.add_init_script("Object.defineProperty(navigator, 'clipboard', {value: undefined});")
        offline.goto(origin)
        offline.locator("#copy-puzzle").click()
        expect(offline.locator("#puzzle-link")).to_be_focused()
        expect(offline.locator("#puzzle-status")).to_have_text("Copy the selected text.")
        if screens:
            social = browser.new_page(viewport={"width": 1200, "height": 630}, reduced_motion="reduce")
            social.goto(urljoin(origin, "?practice=loot"), wait_until="networkidle")
            social.screenshot(path=screens / "Test Shift link preview.jpg", type="jpeg", quality=82)
        assert not errors, errors
        browser.close()
    server.shutdown()
    thread.join()

print("Browser checks passed: test review, midnight handoff, keyboard controls, reopening a challenge, coverage, optimal set, sharing, first-run records, archive, mobile, and reduced motion")
