"""Meldungszentrale (lib/shared/meldungen.js, lib/data/meldungen.json): Node tests of the building block and structure rules."""
import json, os, re, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")


@unittest.skipUnless(NODE, "node fehlt")
class MeldungenNodeTests(unittest.TestCase):
    def test_node_tests_of_the_building_block_pass(self):
        d = os.path.join(ROOT, "tests", "meldungen")
        files = sorted(os.path.join("tests", "meldungen", f) for f in os.listdir(d) if f.endswith(".test.mjs"))
        r = subprocess.run([NODE, "--test", *files], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class MeldungenRules(unittest.TestCase):
    def test_the_table_is_data_not_code(self):
        # the assignment (which message goes where) lives only in lib/data/meldungen.json; the module knows no message id
        with open(os.path.join(ROOT, "lib", "shared", "meldungen.js"), encoding="utf-8") as fh:
            code = fh.read()
        with open(os.path.join(ROOT, "lib", "data", "meldungen.json"), encoding="utf-8") as fh:
            tab = json.load(fh)
        for mid in tab["meldungen"]:
            self.assertNotIn("'" + mid + "'", code, mid + " must not be hard-coded in meldungen.js")

    def test_the_module_is_pure(self):
        with open(os.path.join(ROOT, "lib", "shared", "meldungen.js"), encoding="utf-8") as fh:
            code = fh.read()
        self.assertFalse(re.search(r"localStorage|sessionStorage|HeinzStore|document\.|window\.", code), "the history lives in memory only (decision 30.11.2026)")


MELDE = "(a) => import('/lib/dashboard/meldungen.js').then((m) => m.melde(a[0], a[1]))"
ERLEDIGE = "(id) => import('/lib/dashboard/meldungen.js').then((m) => m.erledige(id))"


class DashboardBellTests(unittest.TestCase):
    """Dashboard (Schritt 2, 01.12.2026): Glocke statt Hinweisbänder. Nur simuliert; ob Blinken und Platz auf dem Pixel stimmen, prüft der Entwickler (docs/HANDYTEST.md)."""

    @classmethod
    def setUpClass(cls):
        cls.srv = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.srv.stop()

    def page(self, **kw):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803}, **kw)
        self.addCleanup(ctx.close)
        pg = ctx.new_page()
        pg.route("**/localhost:11434/**", lambda r: r.abort()); pg.route("**/127.0.0.1:9379/**", lambda r: r.abort())
        pg.goto(self.srv.base + "/dashboard.html")
        pg.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=20000)
        pg.wait_for_selector("#bell")
        return pg

    def cls(self, pg):
        return pg.get_attribute("#bell", "class").split()

    def test_no_message_bands_are_left_and_the_bell_sits_under_the_first_key_next_to_the_status_line(self):
        pg = self.page()
        for i in ("store-note", "cfg-auto", "draft-note", "bild-note"):
            self.assertEqual(pg.locator("#" + i).count(), 0, i + " is no band any more")
        ring, bell, line = pg.locator("#status-dot").bounding_box(), pg.locator("#bell").bounding_box(), pg.locator("#preload-status").bounding_box()
        key = pg.locator(".mode-pill").first.bounding_box()
        self.assertLess(abs((bell["x"] + bell["width"] / 2) - (key["x"] + key["width"] / 2)), 2, "horizontally centred under the first key (changed 01.12.2026: not under the logo)")
        self.assertGreaterEqual(bell["y"], ring["y"] + ring["height"] - 6, "below the logo")
        self.assertLess(abs((bell["y"] + bell["height"] / 2) - (line["y"] + line["height"] / 2)), 8, "vertically centred to the status line")
        self.assertLess(bell["x"] + bell["width"], line["x"] + 2, "left of the status line")
        self.assertIn("leer", self.cls(pg)); self.assertFalse(pg.is_visible("#bell .n"), "no counter without messages")

    def test_an_info_message_counts_blinks_then_is_gone_after_reading(self):
        pg = self.page()
        pg.evaluate(MELDE, ["cfg-auto", {"text": "Heinz loaded with gemma4-e2b."}])
        self.assertIn("info", self.cls(pg)); self.assertIn("blinkt", self.cls(pg)); self.assertEqual(pg.text_content("#bell .n"), "1")
        pg.click("#bell"); pg.wait_for_selector("#sh-meldungen.open")
        self.assertIn("leer", self.cls(pg), "opening reads it")
        self.assertIn("Heinz loaded", pg.text_content("#mv-list"))
        pg.click("#mv-close"); pg.wait_for_function("!document.getElementById('sh-meldungen').classList.contains('open')")
        pg.wait_for_function("document.querySelectorAll('#mv-list .mv-row').length === 0")

    def test_the_storage_warning_blinks_orange_until_it_is_acknowledged_reading_is_not_enough(self):
        pg = self.page()
        pg.evaluate(MELDE, ["store-note", {"key": "stQuota", "instanz": "quota"}])
        self.assertIn("warn", self.cls(pg)); self.assertIn("blinkt", self.cls(pg))
        pg.click("#bell"); pg.click("#mv-close"); pg.wait_for_function("!document.getElementById('sh-meldungen').classList.contains('open')")
        self.assertIn("warn", self.cls(pg)); self.assertIn("blinkt", self.cls(pg), "still blinking after reading")
        self.assertEqual(pg.text_content("#bell .n"), "1")
        pg.click("#bell"); pg.click(".mv-row[data-id='store-note'] .pill")
        self.assertNotIn("blinkt", self.cls(pg)); self.assertIn("leer", self.cls(pg))

    def test_an_error_stays_red_until_it_is_fixed(self):
        pg = self.page()
        pg.evaluate(MELDE, ["bild-note", {"text": "broken", "art": "fehler"}])
        pg.click("#bell"); pg.click("#mv-close")
        self.assertIn("fehler", self.cls(pg)); self.assertIn("blinkt", self.cls(pg))
        pg.evaluate(ERLEDIGE, "bild-note")
        self.assertIn("leer", self.cls(pg))

    def test_history_shows_the_last_three_and_more_shows_up_to_ten_with_the_time(self):
        pg = self.page()
        for i in range(12):
            pg.evaluate("(i) => import('/lib/dashboard/meldungen.js').then((m) => m.melde('bild-note', { text: 'n' + i, art: 'warn', instanz: 'n' + i }))", i)
        pg.click("#bell"); pg.wait_for_selector("#sh-meldungen.open")
        self.assertEqual(pg.locator("#mv-list .mv-row").count(), 3)
        self.assertIn("n11", pg.locator("#mv-list .mv-row").first.text_content(), "newest first")
        pg.click("#mv-more")
        self.assertEqual(pg.locator("#mv-list .mv-row").count(), 10)
        self.assertRegex(pg.locator("#mv-list .mv-row time").first.text_content(), r"^\d\d:\d\d$")

    def test_reduced_motion_replaces_blinking_by_a_calm_dot(self):
        pg = self.page(reduced_motion="reduce")
        pg.evaluate(MELDE, ["store-note", {"key": "stQuota", "instanz": "quota"}])
        self.assertIn("blinkt", self.cls(pg))
        self.assertEqual(pg.evaluate("getComputedStyle(document.getElementById('bell')).animationName"), "none")
        self.assertEqual(pg.evaluate("getComputedStyle(document.getElementById('bell'), '::after').content"), '""')

    def test_messages_before_the_start_wait_and_a_language_switch_translates_the_history(self):
        pg = self.page()
        pg.evaluate(MELDE, ["draft-note", {"key": "draftRestored"}])
        self.assertIn("Draft restored", pg.text_content("#mv-list"))
        pg.evaluate("HeinzDashboard.toggleLang()")
        pg.wait_for_function("document.getElementById('mv-list').textContent.indexOf('Entwurf wiederhergestellt') > -1")


if __name__ == "__main__":
    unittest.main()


MELDE_C = "(a) => import('/lib/chat/meldungen.js').then((m) => m.melde(a[0], a[1]))"
ERLEDIGE_C = "(id) => import('/lib/chat/meldungen.js').then((m) => m.erledige(id))"


class ChatBellTests(unittest.TestCase):
    """Heinz Chat (Schritt 3, 01.12.2026): gleiche Glocke; Fragen und „Engine nicht erreichbar“ bleiben Band. Nur simuliert."""

    @classmethod
    def setUpClass(cls):
        cls.srv = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.srv.stop()

    def page(self):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803})
        self.addCleanup(ctx.close)
        pg = ctx.new_page()
        pg.route("**/localhost:11434/**", lambda r: r.abort()); pg.route("**/127.0.0.1:9379/**", lambda r: r.abort())
        pg.goto(self.srv.base + "/chat.html")
        pg.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        pg.wait_for_selector("#bell")
        return pg

    def test_the_chat_has_a_bell_next_to_the_ring_and_no_note_bands(self):
        pg = self.page()
        for gone in ("#note", "#store-note", "#draft-note"):
            self.assertEqual(pg.locator(gone).count(), 0, gone)
        ring, bell, mod = (pg.locator(s).bounding_box() for s in ("#ring", "#bell", "#mod"))
        self.assertGreater(bell["x"], ring["x"] + ring["width"] - 1)
        self.assertLess(bell["x"] + bell["width"], mod["x"] + 1)
        self.assertIn("leer", pg.get_attribute("#bell", "class").split())

    def test_several_errors_stay_separate_until_the_next_send_clears_them(self):
        pg = self.page()
        pg.evaluate(MELDE_C, ["chat-note", {"text": "First error", "art": "fehler", "instanz": "First error"}])
        pg.evaluate(MELDE_C, ["chat-note", {"text": "Second error", "art": "fehler", "instanz": "Second error"}])
        self.assertEqual(pg.locator("#mv-list .mv-row.fehler[data-id='chat-note']").count(), 2)
        self.assertIn("fehler", pg.get_attribute("#bell", "class").split())
        pg.evaluate(ERLEDIGE_C, "chat-note")
        self.assertEqual(pg.locator("#mv-list .mv-row").count(), 0)

    def test_the_sheet_opens_and_closes_and_follows_the_language(self):
        pg = self.page()
        pg.evaluate(MELDE_C, ["store-note", {"key": "st_write"}])
        pg.click("#bell")
        pg.wait_for_selector("#sh-meldungen.open")
        self.assertIn("could not be saved", pg.inner_text("#mv-list"))
        pg.click("#mv-close")
        pg.wait_for_selector("#sh-meldungen:not(.open)")
        pg.evaluate("Heinz.setLang ? Heinz.setLang('de') : Heinz.toggleLang()")
        pg.wait_for_function("document.getElementById('mv-list').textContent.indexOf('konnte nicht') > -1")
