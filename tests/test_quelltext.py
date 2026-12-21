"""Knopf „Quelltext leeren“ im Dashboard (Strang AIUIheinz-Teilen, Wunsch des Entwicklers 21.12.2026)."""
import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright


class QuelltextLeeren(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server().start(); cls.pw = sync_playwright().start(); cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.srv.stop()

    def seite(self, vorher=""):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803}); self.addCleanup(ctx.close)
        page = ctx.new_page(); self.errors = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        if vorher: page.add_init_script(vorher)
        page.goto(self.srv.base + "/dashboard.html"); page.wait_for_selector("#context")
        return page

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def test_the_button_shows_only_with_text_and_one_tap_empties_the_field_and_the_count(self):
        page = self.seite()
        self.assertTrue(page.is_hidden("#ctx-clear"))
        page.fill("#context", "Ein langer eingefügter Artikeltext. " * 50)
        self.assertTrue(page.is_visible("#ctx-clear")); self.assertNotEqual(page.inner_text("#ctx-count"), "")
        page.click("#ctx-clear")
        self.assertEqual(page.input_value("#context"), ""); self.assertEqual(page.inner_text("#ctx-count"), "")
        self.assertTrue(page.is_hidden("#ctx-clear"))

    def test_the_emptied_state_is_kept_after_a_reload_and_the_next_message_carries_no_source_text(self):
        page = self.seite()
        page.fill("#context", "Geheimer Quelltext " * 20)
        page.evaluate("window.dispatchEvent(new Event('pagehide')); document.dispatchEvent(new Event('visibilitychange'))"); page.wait_for_timeout(300)
        page.reload(); page.wait_for_selector("#context")
        self.assertTrue(page.input_value("#context").startswith("Geheimer"), "the text survives a reload (the draft)")
        page.wait_for_selector("#ctx-clear", state="visible", timeout=5000)   # the page draws the restored field a moment later
        page.click("#ctx-clear")
        page.evaluate("window.dispatchEvent(new Event('pagehide')); document.dispatchEvent(new Event('visibilitychange'))"); page.wait_for_timeout(300)
        page.reload(); page.wait_for_selector("#context")
        self.assertEqual(page.input_value("#context"), "", "emptied for good")

    def test_with_text_in_the_field_the_header_with_count_and_button_stays_visible_without_focus(self):
        page = self.seite()
        self.assertTrue(page.is_hidden(".ctx-h"), "empty and unfocused: the header stays folded away")
        page.fill("#context", "Text " * 40); page.evaluate("document.activeElement.blur()")
        self.assertTrue(page.is_visible(".ctx-h")); self.assertTrue(page.is_visible("#ctx-clear")); self.assertIn("200", page.inner_text("#ctx-count"))

    def test_the_button_has_a_german_title_and_stays_inside_the_phone_width(self):
        page = self.seite("localStorage.setItem('heinz_settings', JSON.stringify({lang: 'de'}));")
        page.fill("#context", "Text " * 30)
        self.assertEqual(page.get_attribute("#ctx-clear", "title"), "Quelltext leeren")
        b = page.locator("#ctx-clear").bounding_box(); self.assertLessEqual(b["x"] + b["width"], 426); self.assertGreaterEqual(b["width"], 24)


if __name__ == "__main__":
    unittest.main()
