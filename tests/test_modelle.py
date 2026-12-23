"""Modellverzeichnis (tools/models): Node-Tests der Blatt-Logik, Strukturregeln und Seite mit simuliertem Ollama."""
import json, os, re, shutil, subprocess, sys, unittest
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
        pg.wait_for_selector("#sheet .m-tile")
        self.assertEqual(pg.locator("#mod-a option").count(), 2)
        self.assertIn("gpt-oss:20b", pg.locator(".m-name").first.inner_text())
        self.assertGreater(pg.locator(".m-row").count(), 8)
        self.assertIn("SETTINGS", pg.locator("#sheet").inner_text().upper())
        self.assertEqual(pg.locator("#eng-a optgroup").count(), 3)   # offline, online, image providers
        pg.close()

    def test_choose_another_model_and_compare(self):
        pg = self.page()
        pg.wait_for_selector("#sheet .m-tile")
        pg.select_option("#mod-a", "gemma2:2b")
        self.assertIn("gemma2:2b", pg.locator(".m-name").first.inner_text())
        pg.check("#cmp", force=True)
        pg.wait_for_function("document.querySelectorAll('.m-name').length === 2")
        self.assertIn("X", pg.locator(".m-name").first.inner_text())
        self.assertGreater(pg.locator(".m-cols.c2").count(), 5)
        pg.close()

    def test_google_catalog_without_key_makes_no_request_outside(self):
        pg = self.page()
        pg.wait_for_selector("#sheet .m-tile")
        pg.select_option("#eng-a", "google")
        pg.wait_for_function("document.querySelectorAll('#mod-a option').length > 30")
        self.assertIn("no network", pg.locator("#note").inner_text())
        pg.select_option("#mod-a", "gemini-3.8-flash")
        pg.wait_for_function("document.querySelector('#sheet').innerText.includes('1.5 / 7.5 USD')")
        self.assertEqual([u for u in self.out if "googleapis" in u], [])
        pg.close()

    def test_online_engine_without_key_says_so(self):
        pg = self.page()
        pg.wait_for_selector("#sheet .m-tile")
        pg.select_option("#eng-a", "groq")
        pg.wait_for_function("document.getElementById('note').textContent.indexOf('No key') >= 0")
        self.assertEqual(pg.locator("#sheet .m-tile").count(), 0)
        pg.close()

    def test_german_texts(self):
        pg = self.page()
        pg.evaluate("() => { const s = JSON.parse(localStorage.getItem('heinz_settings') || '{}'); s.lang = 'de'; localStorage.setItem('heinz_settings', JSON.stringify(s)); }")
        pg.reload(); pg.wait_for_selector("#sheet .m-tile")
        self.assertIn("DENKEN", pg.locator("#sheet").inner_text().upper())
        pg.close()

    def test_own_notes_and_measurements_stay_on_the_device(self):
        pg = self.page()
        pg.wait_for_selector("#sheet .m-tile")
        pg.fill(".m-note-in", "gut fuer JSON"); pg.locator(".m-note-in").blur()
        pg.fill("#sheet .m-meas-in", "1,2 s auf dem Handy"); pg.click("#sheet .m-add")
        pg.wait_for_selector(".m-meas")
        self.assertIn("1,2 s", pg.locator(".m-meas").inner_text())
        pg.reload(); pg.wait_for_selector(".m-note-in")
        self.assertEqual(pg.input_value(".m-note-in"), "gut fuer JSON")
        self.assertEqual(pg.locator(".m-meas").count(), 1)
        pg.select_option("#mod-a", "gemma2:2b")   # another model has its own notes
        pg.wait_for_function("document.querySelector('.m-name b').textContent === 'gemma2:2b'")
        self.assertEqual(pg.input_value(".m-note-in"), ""); self.assertEqual(pg.locator(".m-meas").count(), 0)
        pg.select_option("#mod-a", "gpt-oss:20b"); pg.wait_for_selector(".m-meas")
        pg.click(".m-del"); pg.wait_for_function("document.querySelectorAll('.m-meas').length === 0")
        self.assertEqual([u for u in self.out if "11434" not in u and "localhost:3000" not in u and "127.0.0.1" not in u], [])
        pg.close()

    def test_manage_pull_and_delete(self):
        pg = self.br.new_page(viewport={"width": 426, "height": 803}); self.addCleanup(pg.close)
        tags = {"models": [{"name": "gemma2:2b"}]}; seen = []
        def tags_route(r):
            if r.request.url.endswith("/api/tags"): r.fulfill(status=200, content_type="application/json", body=json.dumps(tags))
            elif r.request.url.endswith("/api/pull"):
                tags["models"].append({"name": "new:1b"})
                seen.append("pull"); r.fulfill(status=200, body=json.dumps({"status": "pulling x", "total": 10, "completed": 5}) + "\n" + json.dumps({"status": "success"}) + "\n")
            elif r.request.url.endswith("/api/delete"):
                tags["models"] = [m for m in tags["models"] if m["name"] != "new:1b"]; seen.append("delete"); r.fulfill(status=200, body="")
            else: r.fulfill(status=200, body="{}")
        pg.route("**/localhost:11434/**", tags_route)
        pg.goto(self.srv.base + "/tools/models/index.html"); pg.wait_for_selector("#manage:not([hidden])")
        pg.evaluate("localStorage.setItem('heinz_online', 'true')")
        pg.fill("#pull-name", "new:1b"); pg.click("#pull-go")
        pg.wait_for_function("document.querySelector('#verw-msg').textContent.includes('loaded')")
        self.assertEqual(pg.input_value("#mod-a"), "new:1b")
        pg.click("#del-go")
        self.assertIn("Tap again", pg.locator("#del-go").inner_text()); self.assertEqual(seen, ["pull"])   # first tap only arms it
        pg.click("#del-go")
        pg.wait_for_function("document.querySelector('#verw-msg').textContent.includes('deleted')")
        self.assertEqual(seen, ["pull", "delete"])
        self.assertEqual(pg.locator("#mod-a option").count(), 1)
        pg.select_option("#eng-a", "google"); self.assertTrue(pg.locator("#manage").is_hidden())

    def test_pull_without_online_shows_the_reason_and_sends_nothing(self):
        pg = self.page(); pg.wait_for_selector("#manage:not([hidden])")
        pg.fill("#pull-name", "x:1b"); pg.click("#pull-go")
        pg.wait_for_function("document.querySelector('#verw-msg').textContent.includes('aus')")
        self.assertEqual([u for u in self.out if "/api/pull" in u], [])

    def test_the_browser_is_not_offered_a_translation(self):
        pg = self.page(); pg.wait_for_selector("#sheet .m-tile")
        self.assertEqual(pg.get_attribute("html", "translate"), "no")
        self.assertEqual(pg.get_attribute("meta[name=google]", "content"), "notranslate")
        self.assertEqual(pg.evaluate("document.documentElement.lang"), "en")
        pg.close()

    def test_the_armed_delete_button_falls_back_by_itself(self):
        pg = self.page(); pg.wait_for_selector("#del-go")
        pg.click("#del-go"); self.assertIn("Tap again", pg.locator("#del-go").inner_text())
        pg.wait_for_function("!document.querySelector('#del-go').textContent.includes('Tap again')", timeout=8000)
        pg.close()

    def test_every_tool_page_with_the_shared_header_blocks_the_translation_offer(self):
        for url in ("/tools/avprompt/index.html", "/tools/handbuch/index.html", "/tools/filter/index.html"):
            pg = self.page(); pg.goto(self.srv.base + url); pg.wait_for_selector("#app-header header", state="attached")
            self.assertEqual(pg.get_attribute("html", "translate"), "no", url)
            self.assertEqual(pg.get_attribute("meta[name=google]", "content"), "notranslate", url)
            pg.close()


if __name__ == "__main__":
    unittest.main()


class ModelsImagePageTests(unittest.TestCase):
    """Seite Modelle mit Bildmodellen (Bildanbieter WaveSpeed), Filterschublade und den Angaben aus dem Modellkompass. Nur simuliert."""
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start(); cls.pw = sync_playwright().start(); cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def page(self, online=False):
        ctx = self.br.new_context(viewport={"width": 426, "height": 803}, service_workers="block")
        self.addCleanup(ctx.close)
        pg = ctx.new_page()
        pg.route("**/localhost:11434/**", lambda r: r.fulfill(status=200, content_type="application/json", body=OLLAMA_TAGS))
        self.out = []
        pg.on("request", lambda rq: self.out.append(rq.url))
        pg.goto(self.srv.base + "/tools/models/index.html")
        pg.wait_for_selector("#sheet .m-tile")
        if online:
            pg.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('wavespeed', 'WSKEY')")
            pg.route("**/relay/wavespeed-api/models", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"data": [
                {"model_id": "wavespeed-ai/flux-dev-lora", "type": "text-to-image"}, {"model_id": "acme/portrait-lora", "type": "text-to-image"},
                {"model_id": "acme/plain-image", "type": "text-to-image"}, {"model_id": "acme/clip", "type": "image-to-video"}]})))
        return pg

    def pick_engine(self, pg, eng):
        pg.select_option("#eng-a", eng); pg.wait_for_timeout(300)

    def test_image_provider_shows_fixed_models_with_a_lora_row_and_privacy(self):
        pg = self.page()
        self.pick_engine(pg, "wavespeed")
        pg.wait_for_function("document.querySelectorAll('#mod-a option').length >= 2")
        self.assertEqual(pg.eval_on_selector_all("#mod-a option", "o => o.map(x => x.value)"), ["moss", "flux"])
        t = pg.locator("#sheet").inner_text()
        self.assertIn("LORA", t.upper()); self.assertIn("moss-image/text-to-image-lora", t)
        self.assertIn("PROVIDER AND PRIVACY", t.upper())
        self.assertIn("seed", t)
        self.assertGreaterEqual(pg.locator(".m-tag").count(), 2)   # image out + LoRA

    def test_the_list_of_the_provider_is_added_with_key_and_online(self):
        pg = self.page(online=True)
        self.pick_engine(pg, "wavespeed")
        pg.wait_for_function("document.querySelectorAll('#mod-a option').length > 2")
        ids = pg.eval_on_selector_all("#mod-a option", "o => o.map(x => x.value)")
        self.assertIn("acme/portrait-lora", ids); self.assertNotIn("acme/clip", ids)
        pg.select_option("#mod-a", "acme/portrait-lora")
        self.assertIn("probably", pg.locator("#sheet").inner_text().lower())   # Namenshinweis, nicht bestätigt
        pg.select_option("#mod-a", "acme/plain-image")
        self.assertIn("unknown", pg.locator("#sheet").inner_text().lower())

    def test_filter_drawer_is_grouped_and_lora_filter_narrows_the_list(self):
        pg = self.page(online=True)
        pg.click("#fbtn")
        self.assertEqual(pg.locator("#fdrawer .m-fg").count(), 3)   # Art, Ort, Kann: Gruppen statt loser Pillen
        colours = pg.locator("#fdrawer .m-fl").evaluate_all("e => e.map(x => getComputedStyle(x).color)")
        self.assertEqual(len(set(colours)), 3)   # jede Gruppe hat ihre eigene Auszeichnungsfarbe
        pg.click('#fdrawer [data-f=art] [data-v=bild]')
        pg.click('#fdrawer [data-kann=lora]')
        pg.wait_for_function("document.querySelector('#eng-a').value === 'wavespeed'")
        pg.wait_for_function("document.querySelectorAll('#mod-a option').length >= 3")
        ids = pg.eval_on_selector_all("#mod-a option", "o => o.map(x => x.value)")
        self.assertEqual(sorted(ids), ["acme/portrait-lora", "flux", "moss", "wavespeed-ai/flux-dev-lora"])
        self.assertEqual(pg.locator("#fbtn .cnt").inner_text(), "2")
        pg.click("[data-reset]")
        self.assertEqual(pg.locator("#fbtn .cnt").count(), 0)

    def test_text_models_get_context_privacy_and_parameter_explanations(self):
        pg = self.page()
        t = pg.locator("#sheet").inner_text()
        self.assertIn("PROVIDER AND PRIVACY", t.upper())
        self.assertIn("offline", t.lower())
        self.assertIn("Spread of the word choice", t)   # Erklärung aus dem Modellkompass

    def test_nothing_leaves_the_device_without_online_and_page_stays_read_only(self):
        pg = self.page()
        self.pick_engine(pg, "wavespeed")
        pg.wait_for_timeout(300)
        self.assertEqual([u for u in self.out if u.startswith("http") and not u.startswith(self.srv.base) and "11434" not in u], [])
        self.assertEqual([u for u in self.out if "/relay/" in u], [])
