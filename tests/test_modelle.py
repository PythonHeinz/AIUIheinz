"""Modellverzeichnis (tools/models): Node-Tests der Blatt-Logik, Strukturregeln und Seite mit simuliertem Ollama."""
import os, re, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")


@unittest.skipUnless(NODE, "node fehlt")
class BlattNodeTests(unittest.TestCase):
    def test_node_tests_of_the_sheet_logic_pass(self):
        d = os.path.join(ROOT, "tests", "modelle")
        files = sorted(os.path.join("tests", "modelle", f) for f in os.listdir(d) if f.endswith(".test.mjs"))
        r = subprocess.run([NODE, "--test", *files], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class BlattRules(unittest.TestCase):
    def test_the_logic_is_pure(self):
        with open(os.path.join(ROOT, "tools", "models", "blatt.js"), encoding="utf-8") as fh:
            code = fh.read()
        self.assertFalse(re.search(r"localStorage|sessionStorage|document\.|window\.|fetch\(", code), "blatt.js reads data only, no network, no storage")

    def test_the_page_does_not_touch_the_foundation(self):
        with open(os.path.join(ROOT, "tools", "models", "modelle.js"), encoding="utf-8") as fh:
            code = fh.read()
        self.assertNotIn("setKey", code)
        self.assertNotIn("setOnlineAllowed", code)   # the page never switches “Allow online”; it only reads the switch


OLLAMA_TAGS = '{"models":[{"name":"gpt-oss:20b","size":13000000000},{"name":"gemma2:2b","size":1600000000}]}'


class ModelsPageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start(); cls.pw = sync_playwright().start(); cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def page(self):
        pg = self.br.new_page(viewport={"width": 426, "height": 803})
        self.addCleanup(pg.close)
        pg.route("**/localhost:11434/**", lambda r: r.fulfill(status=200, content_type="application/json", body=OLLAMA_TAGS))
        self.out = []
        pg.on("request", lambda rq: self.out.append(rq.url))
        pg.goto(self.srv.base + "/tools/models/index.html")
        return pg

    def test_local_list_and_sheet(self):
        pg = self.page()
        pg.wait_for_selector(".mrow")
        self.assertEqual(pg.locator(".mrow").count(), 2)
        pg.locator(".mrow").first.locator("summary").click()
        pg.wait_for_selector(".m-body .m-par")
        txt = pg.locator(".m-body").first.inner_text()
        self.assertIn("Thinking", txt)
        self.assertIn("cannot be switched off", txt)     # gpt-oss: Ollama rule draft
        self.assertGreater(pg.locator(".m-body .m-par").count(), 8)

    def test_google_catalog_without_key_makes_no_request_outside(self):
        pg = self.page()
        pg.wait_for_selector(".mrow")
        pg.locator("#chips [data-id=google]").click()
        pg.wait_for_function("document.querySelectorAll('.mrow').length > 30")
        self.assertIn("no network", pg.locator("#note").inner_text())
        pg.locator(".mrow", has_text="gemini-3.8-flash").first.locator("summary").click()
        pg.wait_for_selector(".mrow[open] .m-par")
        self.assertIn("1.5 / 7.5 USD", pg.locator(".mrow[open] .m-body").inner_text())
        outside = [u for u in self.out if not u.startswith(self.srv.base) and "localhost:11434" not in u and u.startswith("http")]
        self.assertEqual(outside, [], "no request to another address while Allow online is off")

    def test_online_engine_without_key_says_so(self):
        pg = self.page()
        pg.wait_for_selector(".mrow")
        pg.locator("#chips [data-id=groq]").click()
        pg.wait_for_function("document.getElementById('note').textContent.indexOf('No key') >= 0")
        self.assertEqual(pg.locator(".mrow").count(), 0)

    def test_german_texts(self):
        pg = self.page()
        pg.evaluate("() => { const s = JSON.parse(localStorage.getItem('heinz_settings') || '{}'); s.lang = 'de'; localStorage.setItem('heinz_settings', JSON.stringify(s)); }")
        pg.reload(); pg.wait_for_selector(".mrow")
        pg.locator(".mrow").first.locator("summary").click()
        pg.wait_for_selector(".m-body .m-par")
        self.assertIn("Denken", pg.locator(".m-body").first.inner_text())


if __name__ == "__main__":
    unittest.main()
