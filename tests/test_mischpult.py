"""Werkzeug Mischpult: Node-Tests (Prompt-Bau, Diff) und die Seite mit simuliertem Ollama. Nichts davon lief mit einem echten Modell."""
import json, os, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
URL = "/tools/mischpult/index.html"


@unittest.skipUnless(NODE, "node fehlt")
class MischpultNodeTests(unittest.TestCase):
    def test_node_tests_pass(self):
        r = subprocess.run([NODE, "--test", "tests/mischpult/rezepte.test.mjs"], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr)


class MischpultUiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server(); cls.server.start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def open(self, extra=""):
        self.sent, self.outside, self.errors = [], [], []
        self.ctx = self.browser.new_context(viewport={"width": 426, "height": 803}, color_scheme="dark")
        self.addCleanup(self.ctx.close)
        self.ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=self.server.base)
        self.ctx.add_init_script("if (!localStorage.getItem('heinz_settings')) { localStorage.setItem('heinz_settings', JSON.stringify({lang: 'de'})); %s }" % extra)
        self.page = self.ctx.new_page()
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.on("request", lambda r: None if r.url.startswith((self.server.base, "blob:", "data:", "http://localhost:11434")) else self.outside.append(r.url))

        def ollama(rt):
            u = rt.request.url
            if u.endswith("/api/chat"):
                self.sent.append(json.loads(rt.request.post_data))
                zeilen = [{"message": {"content": "Das neue "}}, {"message": {"content": "Haus."}, "done": True, "done_reason": "stop"}]
                return rt.fulfill(status=200, content_type="application/x-ndjson", body="".join(json.dumps(z) + "\n" for z in zeilen))
            out = {"models": [{"name": "klein"}]} if u.endswith("/api/tags") else {"models": []}
            rt.fulfill(status=200, content_type="application/json", body=json.dumps(out))
        self.page.route("**/localhost:11434/**", ollama)
        self.page.goto(self.server.base + URL)
        self.warten()
        self.addCleanup(lambda: self.assertEqual((self.errors, self.outside), ([], [])))

    def warten(self):
        self.page.wait_for_selector("html[data-mp=bereit]", state="attached")

    def breite_ok(self):
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))

    def test_loads_switches_language_and_does_not_scroll_sideways(self):
        self.open()
        self.assertEqual(self.page.inner_text("#los"), "Mischen")
        self.breite_ok()
        self.page.click("#lang-btn")
        self.assertEqual(self.page.inner_text("#los"), "Mix")
        self.breite_ok()

    def test_draft_and_settings_survive_reload(self):
        self.open()
        self.page.fill("#text", "Mein Entwurf")
        self.page.fill("#f-kuerzer", "3")
        self.page.wait_for_timeout(700)
        self.page.reload()
        self.warten()
        self.assertEqual(self.page.input_value("#text"), "Mein Entwurf")
        self.assertEqual(self.page.input_value("#f-kuerzer"), "3")
        self.assertTrue(self.page.evaluate("async () => { const S = (await import('/lib/store.js')).HeinzStore; await S.open(); return !!S.get('heinz_entwurf_mischpult', null); }"))

    def test_pad_and_axis_sliders_follow_each_other(self):
        self.open()
        self.assertFalse(self.page.is_visible("#x"))
        self.page.click(".mp-fein summary")
        self.page.fill("#x", "4")
        self.assertEqual(self.page.get_attribute(".xypad", "data-x"), "1")
        self.page.focus(".xypad")
        self.page.keyboard.press("ArrowDown")
        self.assertEqual(self.page.input_value("#y"), "1")

    def test_locked_engine_parameter_freezes_its_axis(self):
        self.open()
        frei = self.page.is_enabled("#x")
        self.page.evaluate("""async () => { const P = (await import('/lib/providers.js')).HeinzProviders;
            P.saveConfig({ name: 'Test', provider: 'ollama', model: 'klein' }); }""")
        self.page.reload()
        self.warten()
        wert = self.page.eval_on_selector("#anbieter", "s => [...s.options].find(o => o.value.startsWith('config:')).value")
        self.page.select_option("#anbieter", wert)
        self.assertTrue(frei)
        self.assertTrue(self.page.is_disabled("#x"))
        self.assertIn("lock-x", self.page.get_attribute(".xypad", "class"))
        vorher = self.page.get_attribute(".xypad", "data-x")
        self.page.focus(".xypad")
        self.page.keyboard.press("ArrowRight")
        self.assertEqual(self.page.get_attribute(".xypad", "data-x"), vorher)
        self.page.fill("#text", "Das alte Haus.")
        self.page.click("#los")
        self.page.wait_for_selector("#ergebnis ins")
        self.assertNotIn("top_p", self.sent[-1]["options"])

    def test_stream_diff_copy_and_mailbox(self):
        self.open()
        self.page.fill("#text", "Das alte Haus.")
        self.page.click("#los")
        self.page.wait_for_selector("#ergebnis ins")
        self.assertEqual(self.page.inner_text("#ergebnis del").strip(), "alte")
        self.assertEqual(self.page.inner_text("#zaehler").lower(), "1 änderung")
        o = self.sent[-1]["options"]
        self.assertEqual((o["temperature"], o["top_p"]), (0.5, 0.85))
        self.page.click("#kopieren")
        self.page.wait_for_selector("#msg.ok")
        self.assertEqual(self.page.evaluate("navigator.clipboard.readText()"), "Das neue Haus.")
        with self.page.expect_download() as dl:
            self.page.click("#export")
        self.assertTrue(dl.value.suggested_filename.endswith(".md"))
        post = "async () => { const M = (await import('/lib/shared/postfach.js')).HeinzPostfach; await M.neuLaden(); return M.offen('wikiheinz'); }"
        self.assertEqual(self.page.evaluate(post), [])
        self.page.click("#postfach")
        self.page.wait_for_function("document.querySelector('#msg').textContent.includes('Postfach')")
        z = self.page.evaluate(post)
        self.assertEqual((z[0]["art"], z[0]["daten"]["text"]), ("merke", "Das neue Haus."))
        self.breite_ok()

    def test_cloud_engine_without_allow_online_sends_nothing(self):
        self.open()
        self.page.select_option("#anbieter", "openrouter")
        self.page.wait_for_selector("#hinweis:not([hidden])")
        self.page.fill("#text", "x")
        self.page.click("#los")
        self.page.wait_for_selector("#msg.warn")


if __name__ == "__main__":
    unittest.main()
