"""Werkzeug Feld-Logbuch: Node-Tests der Einträge und die Seite mit simuliertem Ollama und erfundenen Bildern. Nichts davon lief mit echtem Modell, Foto oder Gerät."""
import io, json, os, shutil, struct, subprocess, sys, unittest, zipfile, zlib
from xml.dom import minidom
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
URL = "/tools/logbuch/index.html"
POST = "async () => { const M = (await import('/lib/shared/postfach.js')).HeinzPostfach; await M.neuLaden(); return M.offen('wikiheinz'); }"
ENTWURF = "async () => { const S = (await import('/lib/store.js')).HeinzStore; await S.open(); return S.get('heinz_entwurf_logbuch', null); }"


def bild(w=40, h=30):
    def teil(a, d):
        return struct.pack(">I", len(d)) + a + d + struct.pack(">I", zlib.crc32(a + d) & 0xffffffff)
    roh = b"".join(b"\x00" + b"\xc0\x60\x20" * w for _ in range(h))
    return b"\x89PNG\r\n\x1a\n" + teil(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + teil(b"IDAT", zlib.compress(roh)) + teil(b"IEND", b"")


@unittest.skipUnless(NODE, "node fehlt")
class LogbuchNodeTests(unittest.TestCase):
    def test_node_tests_pass(self):
        r = subprocess.run([NODE, "--test", "tests/logbuch/eintrag.test.mjs"], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr)


class LogbuchUiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server(); cls.server.start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def setUp(self):
        self.sent, self.outside, self.errors, self.caps = [], [], [], ["completion", "vision"]
        self.ctx = self.browser.new_context(viewport={"width": 426, "height": 803}, color_scheme="dark")
        self.addCleanup(self.ctx.close)
        self.ctx.add_init_script("if (!localStorage.getItem('heinz_settings')) localStorage.setItem('heinz_settings', JSON.stringify({lang: 'de'}))")
        self.page = self.ctx.new_page()
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.on("dialog", lambda d: d.accept())
        self.page.on("request", lambda r: None if r.url.startswith((self.server.base, "blob:", "data:", "http://localhost:11434")) else self.outside.append(r.url))

        def ollama(rt):
            u = rt.request.url
            if u.endswith("/api/chat"):
                self.sent.append(json.loads(rt.request.post_data))
                return rt.fulfill(status=200, content_type="application/x-ndjson", body=json.dumps({"message": {"content": "Ein braunes Rechteck."}, "done": True, "done_reason": "stop"}) + "\n")
            if u.endswith("/api/show"):
                out = {"capabilities": self.caps}
            else:
                out = {"models": [{"name": "sehend"}]} if u.endswith("/api/tags") else {"models": []}
            rt.fulfill(status=200, content_type="application/json", body=json.dumps(out))
        self.page.route("**/localhost:11434/**", ollama)
        self.page.goto(self.server.base + URL)
        self.warten()
        self.addCleanup(lambda: self.assertEqual((self.errors, self.outside), ([], [])))

    def warten(self):
        self.page.wait_for_selector("html[data-lb=bereit]", state="attached")

    def breite_ok(self):
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))

    def foto(self):
        self.page.set_input_files("#galeriedatei", files=[{"name": "tor.png", "mimeType": "image/png", "buffer": bild()}])
        self.page.wait_for_selector("#fotos img")

    def eintrag(self, titel, tags="", text="Das Tor klemmt."):
        n = self.page.locator("#liste li").count()
        self.page.fill("#titel", titel)
        self.page.fill("#tags", tags)
        self.page.fill("#text", text)
        self.page.click("#speichern")
        self.page.wait_for_function("n => document.querySelectorAll('#liste li').length > n", arg=n)

    def test_loads_switches_language_and_does_not_scroll_sideways(self):
        self.assertEqual(self.page.inner_text("#speichern"), "Eintrag speichern")
        self.breite_ok()
        self.page.click("#lang-btn")
        self.assertEqual(self.page.inner_text("#speichern"), "Save entry")
        self.breite_ok()

    def css(self, sel, prop):
        return self.page.eval_on_selector(sel, "(e, p) => getComputedStyle(e)[p]", prop)

    def test_action_grid_two_channels_and_quiet_discard(self):
        a, b, c = (self.page.locator(s).bounding_box() for s in ("#speichern", "#postfach", "#neu"))
        self.assertAlmostEqual(a["y"], b["y"], delta=1)
        self.assertLess(a["x"] + a["width"], b["x"])
        self.assertLess(c["width"], a["width"])
        self.assertNotEqual(self.css("#speichern", "borderTopColor"), self.css("#postfach", "borderTopColor"))
        self.assertEqual(self.css("#kamera", "borderTopLeftRadius"), "10px")
        self.assertEqual(self.css("#md", "borderTopLeftRadius"), "8px")

    def test_export_is_disabled_without_shown_entries(self):
        self.assertTrue(self.page.is_disabled("#md") and self.page.is_disabled("#epub"))
        self.eintrag("Halle")
        self.assertTrue(self.page.is_enabled("#md") and self.page.is_enabled("#epub"))
        self.page.fill("#suche", "gibtesnicht")
        self.assertTrue(self.page.is_disabled("#md") and self.page.is_disabled("#epub"))

    def test_tiles_show_what_is_loaded_and_chips_remove_it(self):
        belegt = lambda: self.page.eval_on_selector_all(".lb-vier .belegt", "l => l.map(e => e.id)")
        self.assertEqual(belegt(), [])
        self.foto()
        self.page.set_input_files("#tondatei", files=[{"name": "a.wav", "mimeType": "audio/wav", "buffer": b"RIFF0000WAVE"}])
        self.page.wait_for_selector("#tonchip:not([hidden])")
        self.assertEqual(belegt(), ["galerie", "ton"])
        self.assertIn("tor.png", self.page.inner_text("#fotos .lb-chip"))
        self.assertIn("a.wav", self.page.inner_text("#tonchip"))
        self.page.wait_for_timeout(600)
        self.page.reload()
        self.warten()
        self.assertEqual(belegt(), ["galerie", "ton"])
        self.breite_ok()
        self.page.click("#fotos .lb-x")
        self.page.click("#tonweg")
        self.assertEqual(belegt(), [])
        self.assertTrue(self.page.is_hidden("#tonchip") and self.page.is_hidden("#audiobox"))

    def test_textarea_has_no_resize_handle_on_the_phone(self):
        self.assertEqual(self.css("#text", "resize"), "none")

    def test_draft_with_photo_and_sound_survives_reload(self):
        self.page.fill("#titel", "Halle")
        self.foto()
        self.page.set_input_files("#tondatei", files=[{"name": "a.wav", "mimeType": "audio/wav", "buffer": b"RIFF0000WAVE"}])
        self.page.wait_for_timeout(700)
        d = self.page.evaluate(ENTWURF)
        self.assertTrue(d["vorschau"][0]["bild"].startswith("data:image/jpeg"))
        self.assertLess(len(json.dumps(d)), 20000)
        self.page.reload()
        self.warten()
        self.assertEqual(self.page.input_value("#titel"), "Halle")
        self.assertEqual(self.page.locator("#fotos img").count(), 1)
        self.assertTrue(self.page.is_visible("#audiobox"))

    def test_save_filter_reopen_delete(self):
        self.foto()
        self.eintrag("Halle", "Rost")
        self.eintrag("Fluss", "Wasser", "Der Fluss steht hoch.")
        self.assertIsNone(self.page.evaluate(ENTWURF))
        self.page.fill("#suche", "klemmt")
        self.assertEqual(self.page.locator("#liste li").count(), 1)
        self.page.fill("#suche", "")
        self.page.select_option("#tagfilter", "Wasser")
        self.assertIn("Fluss", self.page.inner_text("#liste"))
        self.page.select_option("#tagfilter", "")
        self.page.reload()
        self.warten()
        self.page.locator("#liste li", has_text="Halle").get_by_text("Öffnen").click()
        self.page.wait_for_selector("#fotos img")
        self.assertEqual(self.page.input_value("#tags"), "Rost")
        self.breite_ok()
        self.page.locator("#liste li", has_text="Fluss").get_by_text("Löschen").click()
        self.page.wait_for_function("document.querySelectorAll('#liste li').length === 1")

    def test_export_markdown_and_epub(self):
        self.foto()
        self.eintrag("Halle", "Rost")
        with self.page.expect_download() as md:
            self.page.click("#md")
        self.assertTrue(md.value.suggested_filename.endswith(".md"))
        with self.page.expect_download() as ep:
            self.page.click("#epub")
        with open(ep.value.path(), "rb") as f:
            z = zipfile.ZipFile(io.BytesIO(f.read()))
        self.assertIsNone(z.testzip())
        self.assertEqual(z.infolist()[0].filename, "mimetype")
        self.assertEqual(z.infolist()[0].compress_type, zipfile.ZIP_STORED)
        for n in z.namelist():
            if n.endswith((".xml", ".opf", ".xhtml")):
                minidom.parseString(z.read(n))
        self.assertTrue(z.read("OEBPS/img/e1-1.jpg").startswith(b"\xff\xd8"))

    def test_mailbox_only_on_tap_and_text_only(self):
        self.foto()
        self.eintrag("Halle")
        self.page.locator("#liste li").get_by_text("Öffnen").click()
        self.page.wait_for_selector("#fotos img")
        self.assertEqual(self.page.evaluate(POST), [])
        self.page.click("#postfach")
        self.page.wait_for_selector("#msg.ok")
        e = self.page.evaluate(POST)
        self.assertEqual([(x["art"], x["von"], x["daten"]["titel"]) for x in e], [("merke", "logbuch", "Halle")])
        self.assertNotIn("data:image", json.dumps(e))
        self.page.fill("#text", "x" * 20001)
        self.page.click("#postfach")
        self.page.wait_for_selector("#msg.warn")
        self.assertEqual(len(self.page.evaluate(POST)), 1)

    def test_vision_analysis_sends_photo_and_keeps_note(self):
        self.page.fill("#text", "Erfundene Notiz.")
        self.foto()
        self.page.click("summary")
        self.page.wait_for_selector("#modell option", state="attached")
        self.page.click("#los")
        self.page.wait_for_function("document.querySelector('#analyse').value === 'Ein braunes Rechteck.' && !document.querySelector('#los').hidden")
        self.assertEqual(len(self.sent[-1]["messages"][-1]["images"]), 1)
        self.assertEqual(self.page.input_value("#text"), "Erfundene Notiz.")
        self.breite_ok()

    def test_model_without_vision_is_reported(self):
        self.caps = ["completion"]
        self.foto()
        self.page.click("summary")
        self.page.wait_for_selector("#modell option", state="attached")
        self.page.click("#los")
        self.page.wait_for_function("document.querySelector('#msg').textContent.includes('keine Bilder')")
        self.assertEqual(self.sent, [])

    def test_cloud_engine_without_allow_online_sends_nothing(self):
        self.page.click("summary")
        self.page.select_option("#anbieter", "openrouter")
        self.page.wait_for_selector("#hinweis:not([hidden])")
        self.page.fill("#text", "x")
        self.page.click("#los")
        self.page.wait_for_selector("#msg.warn")


if __name__ == "__main__":
    unittest.main()
