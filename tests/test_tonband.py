"""Werkzeug Tonband: Node-Tests der Destille und die Seite mit simuliertem Ollama und simuliertem Mikrofon. Nichts davon lief mit echtem Modell oder Mikrofon."""
import json, os, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
URL = "/tools/tonband/index.html"
POST = "async (an) => { const M = (await import('/lib/shared/postfach.js')).HeinzPostfach; await M.neuLaden(); return M.offen(an); }"


@unittest.skipUnless(NODE, "node fehlt")
class TonbandNodeTests(unittest.TestCase):
    def test_node_tests_pass(self):
        r = subprocess.run([NODE, "--test", "tests/tonband/destille.test.mjs"], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr)


class TonbandUiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server(); cls.server.start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"])

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def setUp(self):
        self.sent, self.outside, self.errors = [], [], []
        self.ctx = self.browser.new_context(viewport={"width": 426, "height": 803}, color_scheme="dark")
        self.addCleanup(self.ctx.close)
        self.ctx.grant_permissions(["clipboard-read", "clipboard-write", "microphone"], origin=self.server.base)
        self.ctx.add_init_script("if (!localStorage.getItem('heinz_settings')) localStorage.setItem('heinz_settings', JSON.stringify({lang: 'de'}))")
        self.page = self.ctx.new_page()
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.on("request", lambda r: None if r.url.startswith((self.server.base, "blob:", "data:", "http://localhost:11434")) else self.outside.append(r.url))

        def ollama(rt):
            u = rt.request.url
            if u.endswith("/api/chat"):
                self.sent.append(json.loads(rt.request.post_data))
                return rt.fulfill(status=200, content_type="application/x-ndjson", body=json.dumps({"message": {"content": "# Vom Modell"}, "done": True, "done_reason": "stop"}) + "\n")
            out = {"models": [{"name": "klein"}]} if u.endswith("/api/tags") else {"models": []}
            rt.fulfill(status=200, content_type="application/json", body=json.dumps(out))
        self.page.route("**/localhost:11434/**", ollama)
        self.page.goto(self.server.base + URL)
        self.warten()
        self.addCleanup(lambda: self.assertEqual((self.errors, self.outside), ([], [])))

    def warten(self):
        self.page.wait_for_selector("html[data-tb=bereit]", state="attached")

    def breite_ok(self):
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))

    def test_loads_switches_language_and_does_not_scroll_sideways(self):
        self.assertEqual(self.page.inner_text("#destillieren"), "Bereinigen und gliedern")
        self.breite_ok()
        self.page.click("#lang-btn")
        self.assertEqual(self.page.inner_text("#destillieren"), "Tidy and structure")
        self.breite_ok()

    def test_file_import_and_draft_survive_reload(self):
        self.page.fill("#roh", "Schon da.")
        self.page.set_input_files("#datei", files=[{"name": "a.srt", "mimeType": "text/plain", "buffer": "1\n00:00:01,000 --> 00:00:02,000\nÄh, das Dach ist undicht.\n".encode()}])
        self.page.wait_for_selector("#msg.ok")
        self.page.click("#destillieren")
        roh, entwurf = self.page.input_value("#roh"), self.page.input_value("#entwurf")
        self.assertTrue(roh.startswith("Schon da.") and "-->" not in roh)
        self.assertIn("- Das Dach ist undicht.", entwurf)
        self.page.reload()
        self.warten()
        self.assertEqual((self.page.input_value("#roh"), self.page.input_value("#entwurf")), (roh, entwurf))

    def test_mailbox_only_on_tap_with_merke_and_zitat(self):
        self.page.fill("#roh", "Das Dach ist alt.")
        self.page.click("#destillieren")
        self.assertEqual(self.page.evaluate(POST, "wikiheinz"), [])
        self.page.click("#postfach")
        self.page.wait_for_selector("#msg.ok")
        e = self.page.evaluate(POST, "wikiheinz")
        self.assertEqual([(x["art"], x["von"]) for x in e], [("merke", "tonband")])
        self.page.select_option("#ziel", "picco")
        self.assertTrue(self.page.is_visible("#zielhinweis"))
        self.page.eval_on_selector("#entwurf", "e => e.setSelectionRange(e.value.indexOf('Das'), e.value.indexOf('Das') + 8)")
        self.page.click("#postfach")
        self.page.wait_for_function("document.querySelector('#msg').textContent.includes('Picco')")
        z = self.page.evaluate(POST, "picco")
        self.assertEqual((z[0]["art"], z[0]["daten"]["zitat"]), ("zitat", "Das Dach"))

    def test_too_long_is_reported_and_nothing_is_cut(self):
        self.page.fill("#entwurf", "x" * 20001)
        self.page.click("#postfach")
        self.page.wait_for_selector("#msg.warn")
        self.assertEqual(self.page.evaluate(POST, "wikiheinz"), [])

    def test_model_rework_copy_and_export(self):
        self.page.fill("#roh", "Das Dach ist alt.")
        self.page.click("summary")
        self.page.wait_for_selector("#modell option", state="attached")
        self.page.click("#los")
        self.page.wait_for_function("document.querySelector('#entwurf').value === '# Vom Modell' && !document.querySelector('#los').hidden")
        self.assertIn("<<<", self.sent[-1]["messages"][-1]["content"])
        self.page.click("#kopieren")
        self.page.wait_for_selector("#msg.ok")
        self.assertEqual(self.page.evaluate("navigator.clipboard.readText()"), "# Vom Modell")
        with self.page.expect_download() as dl:
            self.page.click("#export")
        self.assertTrue(dl.value.suggested_filename.endswith(".md"))
        self.breite_ok()

    def test_cloud_engine_without_allow_online_sends_nothing(self):
        self.page.click("summary")
        self.page.select_option("#anbieter", "openrouter")
        self.page.wait_for_selector("#hinweis:not([hidden])")
        self.page.fill("#roh", "x")
        self.page.click("#los")
        self.page.wait_for_selector("#msg.warn")

    def test_recording_is_kept_across_reload_and_cancel_keeps_nothing(self):
        self.page.click("#rec")
        self.page.click("#recweg")
        self.assertTrue(self.page.is_hidden("#audiobox"))
        self.page.click("#rec")
        self.page.wait_for_timeout(1200)
        self.page.click("#recstopp")
        self.page.wait_for_selector("#audiobox:not([hidden])")
        self.page.wait_for_timeout(500)
        self.page.reload()
        self.warten()
        self.page.wait_for_selector("#audiobox:not([hidden])")
        self.breite_ok()

    def test_without_media_recorder_text_import_stays(self):
        self.page.add_init_script("delete window.MediaRecorder")
        self.page.reload()
        self.warten()
        self.assertTrue(self.page.is_visible("#keinrec"))
        self.assertTrue(self.page.is_hidden("#rec"))
        self.assertTrue(self.page.is_visible("#dateiknopf"))


if __name__ == "__main__":
    unittest.main()
