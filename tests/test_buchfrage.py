"""Werkzeug Buchfrage: Node-Tests (Rechnen, Belegprüfung) und die Seite mit erfundenem Buch und simuliertem OpenRouter. Nichts davon lief mit einem echten Modell."""
import json, os, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
URL = "/tools/buchfrage/index.html"
BUCH = "# Der Glimmerfuchs\n\nEr baut seinen Bau aus blauem Moos und schläft am Tag.\n\n# Winter\n\nIm Winter sammelt er Silbernüsse unter der alten Brücke von Quellheim.\n"


@unittest.skipUnless(NODE, "node fehlt")
class BuchfrageNodeTests(unittest.TestCase):
    def test_node_tests_pass(self):
        r = subprocess.run([NODE, "--test", "tests/buchfrage/buchfrage.test.mjs"], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr)


class BuchfrageUiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server(); cls.server.start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def open(self, online=True, context=100000, weg="ganz"):
        self.antwort, self.status, self.sent, self.outside = "", 200, [], []
        self.ctx = self.browser.new_context(viewport={"width": 426, "height": 803}, color_scheme="dark")
        self.addCleanup(self.ctx.close)
        self.ctx.add_init_script("""if (!localStorage.getItem('heinz_settings')) { localStorage.setItem('heinz_settings', JSON.stringify({lang: 'de'}));
            localStorage.setItem('heinz_online', '%s'); localStorage.setItem('heinz_keys', JSON.stringify({openrouter: 'test-key'})); }""" % ("true" if online else "false"))
        self.page = self.ctx.new_page()
        self.errors = []
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.on("request", lambda r: None if r.url.startswith(self.server.base) else self.outside.append(r.url))

        def route(rt):
            u = rt.request.url
            if u.endswith("/models"):
                return rt.fulfill(status=200, content_type="application/json", body=json.dumps({"data": [{"id": "test/gross", "context_length": context, "pricing": {"prompt": "0.000001", "completion": "0.000002"}}]}))
            self.sent.append(json.loads(rt.request.post_data))
            if self.status != 200:
                return rt.fulfill(status=self.status, content_type="application/json", body=json.dumps({"error": {"message": "kaputt"}}))
            chunks = [{"choices": [{"delta": {"content": self.antwort}, "finish_reason": "stop"}]}, {"choices": [], "usage": {"prompt_tokens": 120, "completion_tokens": 30, "cost": 0.0042}}]
            rt.fulfill(status=200, content_type="text/event-stream", body="".join("data: %s\n\n" % json.dumps(c) for c in chunks) + "data: [DONE]\n\n")
        self.page.route("https://openrouter.ai/**", route)
        self.page.goto(self.server.base + URL)
        self.page.wait_for_selector("html[data-buchfrage=ready]", state="attached")
        self.page.click("[data-weg=%s]" % weg)
        self.addCleanup(lambda: self.assertEqual(self.errors, []))

    def buch(self, inhalt=BUCH, name="fuchs.md"):
        self.page.set_input_files("#datei", files=[{"name": name, "mimeType": "text/markdown", "buffer": inhalt.encode()}])
        self.page.wait_for_function("document.getElementById('groesse').textContent.includes('Abschnitte')")

    def frage(self, antwort, text="Woraus baut er?"):
        self.antwort = antwort
        self.page.wait_for_selector("#modell option[value='test/gross']", state="attached")
        self.page.select_option("#modell", "test/gross")
        self.page.fill("#frage", text)
        self.page.click("#senden")

    def test_answer_with_checked_quote_cost_and_follow_up(self):
        self.open(); self.buch()
        self.frage('**Aus Moos** [S1].\nBELEG [S1]: "baut seinen Bau aus blauem Moos"')
        self.page.wait_for_selector(".bf-runde")
        runde = self.page.inner_text(".bf-runde")
        self.assertIn("Zitate im Buch gefunden", runde)
        self.assertIn("0,0042 $", runde)
        self.assertEqual(self.sent[0]["provider"], {"zdr": True})
        self.assertIn("Silbernüsse", self.sent[0]["messages"][0]["content"])
        self.assertIn("ganze Text", self.page.inner_text("#kosten"))
        self.assertEqual(self.page.inner_text(".bf-a strong"), "Aus Moos")
        self.page.click("button.bf-ref")
        self.page.click("#blatt-zu")
        self.page.click(".bf-runde summary")
        self.page.click("button.bf-beleg")
        self.assertEqual(self.page.inner_text("#blatt mark"), "baut seinen Bau aus blauem Moos")
        self.page.click("#blatt-zu")
        self.frage("NOT_FOUND", "Und im Sommer?")
        self.page.wait_for_function("document.querySelectorAll('.bf-runde').length === 2")
        self.assertEqual(len(self.sent[1]["messages"]), 4)
        self.page.reload()
        self.page.wait_for_function("document.querySelectorAll('.bf-runde').length === 2")

    def test_passages_from_two_books_send_only_the_hits(self):
        self.open(weg="stellen")
        self.page.set_input_files("#datei", files=[{"name": "fuchs.md", "mimeType": "text/markdown", "buffer": BUCH.encode()}])
        self.page.wait_for_function("document.getElementById('groesse').textContent.startsWith('1 ')")
        self.page.set_input_files("#datei", files=[{"name": "wetter.md", "mimeType": "text/markdown", "buffer": ("# Wolken\n\n" + "Regen fällt leise. " * 300).encode()}])
        self.page.wait_for_function("document.getElementById('groesse').textContent.startsWith('2 ')")
        self.frage('Unter der Brücke [S1].\nBELEG [S1]: "sammelt er Silbernüsse unter der alten Brücke"', "Wo sammelt er Silbernüsse?")
        self.page.wait_for_selector(".bf-runde")
        self.assertIn("Zitate im Buch gefunden", self.page.inner_text(".bf-runde"))
        system = self.sent[0]["messages"][0]["content"]
        self.assertIn("EXCERPTS", system)
        self.assertNotIn("Regen", system)
        self.page.reload()
        self.page.wait_for_selector(".bf-runde")
        self.page.click(".bf-runde summary")
        self.page.click("button.bf-beleg")
        self.assertEqual(self.page.inner_text("#blatt mark"), "sammelt er Silbernüsse unter der alten Brücke")
        self.page.click("#blatt-zu")
        self.page.click("#leeren")
        self.page.wait_for_function("!document.querySelector('.bf-runde')")
        self.page.fill("#frage", "Quantenphysik?")
        self.assertIn("Keine Stelle", self.page.inner_text("#kosten"))
        self.assertTrue(self.page.is_disabled("#senden"))

    def test_wrong_quote_is_marked(self):
        self.open(); self.buch()
        self.frage('Aus Laub.\nBELEG [S1]: "baut seinen Bau aus rotem Laub"')
        self.page.wait_for_selector(".bf-runde")
        self.assertIn("NICHT BELEGT", self.page.inner_text(".bf-runde"))
        self.assertEqual(self.page.locator(".bf-beleg.falsch").count(), 1)

    def test_too_big_blocks_and_a_part_helps(self):
        self.open(context=4600); self.buch("# Lang\n\n" + "wort " * 3000 + "\n\n# Kurz\n\nDer Schluss.\n")
        self.page.wait_for_selector("#modell option[value='test/gross']", state="attached")
        self.page.select_option("#modell", "test/gross")
        self.page.fill("#frage", "?")
        self.assertIn("Zu groß", self.page.inner_text("#hinweis"))
        self.assertTrue(self.page.is_disabled("#senden"))
        self.page.click("#ausschnitt summary")
        self.page.fill("#von", "2")
        self.assertFalse(self.page.is_disabled("#senden"))
        self.assertIn("ein Teil", self.page.inner_text("#kosten"))

    def test_send_error_keeps_the_question(self):
        self.open(); self.buch(); self.status = 500
        self.antwort = ""
        self.page.wait_for_selector("#modell option[value='test/gross']", state="attached")
        self.page.select_option("#modell", "test/gross")
        self.page.fill("#frage", "Woraus?")
        self.page.click("#senden")
        self.page.wait_for_function("document.getElementById('status').textContent.startsWith('Nicht beantwortet')")
        self.assertEqual(self.page.input_value("#frage"), "Woraus?")

    def test_without_allow_online_nothing_leaves(self):
        self.open(online=False); self.buch()
        self.page.fill("#frage", "Woraus?")
        self.assertIn("Online erlauben", self.page.inner_text("#hinweis"))
        self.assertTrue(self.page.is_disabled("#senden"))
        self.assertEqual(self.outside, [])

    def test_book_from_docheinz_is_only_read(self):
        self.open()
        self.page.evaluate("""async (text) => { const { openDb } = await import('/tools/docheinz/mod/db.js'); const db = await openDb();
            await db.put({ id: 'x1', title: 'Fuchsbuch', name: 'fuchs.md', format: 'md' }, new Blob([text])); db.close(); }""", BUCH)
        self.page.reload()
        self.page.wait_for_selector("#buch option[value='dh:x1']", state="attached")
        self.page.select_option("#buch", "dh:x1")
        self.page.wait_for_function("document.getElementById('groesse').textContent.includes('2 Abschnitte')")
        self.assertTrue(self.page.is_hidden("#weg"))

    def test_hub_shows_the_tile_and_phone_width(self):
        self.open()
        self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), 426)
        self.page.goto(self.server.base + "/")
        self.page.click("[data-area=tools]")
        self.page.click("[data-tool=buchfrage]")
        self.page.wait_for_url("**/tools/buchfrage/index.html")


if __name__ == "__main__":
    unittest.main()
