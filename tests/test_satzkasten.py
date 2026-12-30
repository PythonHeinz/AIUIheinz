"""Werkzeug Satzkasten: Node-Tests von Layout, Dithering und Export, dazu die Seite im Browser. Nicht am Handy und nicht auf E-Ink geprüft."""
import json, os, shutil, subprocess, sys, unittest, zlib, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
URL = "/tools/satzkasten/index.html"
ENTWURF = "async () => { const S = (await import('/lib/store.js')).HeinzStore; await S.open(); return S.get('heinz_entwurf_satzkasten', null); }"
BILD = "() => document.getElementById('blatt').toDataURL()"
WERTE = """() => { const c = document.getElementById('blatt'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set();
  for (let i = 0; i < d.length; i += 4) s.add(d[i]); return [...s].sort((a, b) => a - b); }"""
PNG = b"\x89PNG\r\n\x1a\n"


@unittest.skipUnless(NODE, "node fehlt")
class SatzkastenNodeTests(unittest.TestCase):
    def test_node_tests_pass(self):
        r = subprocess.run([NODE, "--test", "tests/satzkasten/satz.test.mjs"], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr)


class SatzkastenUiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server(); cls.server.start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def setUp(self):
        self.outside, self.errors = [], []
        self.ctx = self.browser.new_context(viewport={"width": 426, "height": 803}, color_scheme="dark", accept_downloads=True)
        self.addCleanup(self.ctx.close)
        self.ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=self.server.base)
        self.ctx.add_init_script("if (!localStorage.getItem('heinz_settings')) localStorage.setItem('heinz_settings', JSON.stringify({lang: 'de'}))")
        self.page = self.ctx.new_page()
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.on("request", lambda r: None if r.url.startswith((self.server.base, "blob:", "data:", "http://localhost:11434", "http://127.0.0.1:9379")) else self.outside.append(r.url))
        self.page.goto(self.server.base + URL)
        self.warten()
        self.addCleanup(lambda: self.assertEqual((self.errors, self.outside), ([], [])))

    def warten(self):
        self.page.wait_for_selector("html[data-sk=bereit]", state="attached")

    def breite_ok(self):
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))

    def laden(self, knopf):
        with self.page.expect_download() as d:
            self.page.click(knopf)
        with open(d.value.path(), "rb") as f:
            return d.value.suggested_filename, f.read()

    def test_loads_switches_language_and_does_not_scroll_sideways(self):
        self.assertEqual(self.page.inner_text("#presets [data-wert=boox]"), "E-Ink-Seite")
        self.breite_ok()
        self.page.click("#lang-btn")
        self.assertEqual(self.page.inner_text("#presets [data-wert=boox]"), "E-ink page")
        self.breite_ok()

    def test_draft_and_settings_survive_reload(self):
        self.page.fill("#titel", "Mein Titel")
        self.page.fill("#text", "Erster Absatz.\nZweiter Absatz.")
        self.page.click("#presets [data-wert=picco]")
        self.page.wait_for_timeout(700)
        self.assertEqual(self.page.evaluate(ENTWURF)["titel"], "Mein Titel")
        self.page.reload()
        self.warten()
        self.assertEqual((self.page.input_value("#titel"), self.page.input_value("#text")), ("Mein Titel", "Erster Absatz.\nZweiter Absatz."))
        self.assertEqual(self.page.get_attribute("#blatt", "data-preset"), "picco")

    def test_preset_pad_and_dithering_change_preview(self):
        self.page.fill("#titel", "Titel")
        self.page.fill("#untertitel", "Untertitel in Grau")
        self.page.click("#presets [data-wert=cover]")
        self.page.wait_for_function("document.getElementById('blatt').width === 1600")
        vorher = self.page.evaluate(BILD)
        self.page.focus(".xypad")
        self.page.keyboard.press("ArrowRight")
        self.page.keyboard.press("ArrowUp")
        self.page.wait_for_function("document.getElementById('blatt').dataset.stand.startsWith('0.5,0.5')")
        self.assertNotEqual(self.page.evaluate(BILD), vorher)
        self.page.click("#modi [data-wert=floyd]")
        self.page.wait_for_function("document.getElementById('blatt').dataset.modus === 'floyd'")
        self.assertEqual(self.page.evaluate(WERTE), [0, 255])
        self.page.click("#modi [data-wert=gray4]")
        self.page.wait_for_function("document.getElementById('blatt').dataset.modus === 'gray4'")
        self.assertTrue(set(self.page.evaluate(WERTE)) <= {0, 85, 170, 255})

    def test_image_import_and_all_exports(self):
        self.page.fill("#titel", "A & B")
        self.page.fill("#text", "Text mit Umlaut: Größe.")
        png = self.page.evaluate("() => { const c = document.createElement('canvas'); c.width = 40; c.height = 20; const k = c.getContext('2d'); k.fillStyle = '#c00'; k.fillRect(0, 0, 40, 20); return c.toDataURL().split(',')[1]; }")
        import base64
        self.page.set_input_files("#datei", files=[{"name": "a.png", "mimeType": "image/png", "buffer": base64.b64decode(png)}])
        self.page.wait_for_selector("#motivweg", state="visible")
        self.page.click("#presets [data-wert=picco]")
        name, data = self.laden("#png")
        self.assertTrue(name.startswith("satzkasten-picco-") and data.startswith(PNG))
        self.assertEqual((int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big")), (480, 800))
        _, svg = self.laden("#svg")
        self.assertIn("A &amp; B", svg.decode())
        self.assertIn("data:image/png", svg.decode())
        _, pdf = self.laden("#pdf")
        self.assertIn(b"/DeviceRGB", pdf)
        strom = re.search(rb"/FlateDecode /Length (\d+) >>\nstream\n", pdf)
        self.assertEqual(len(zlib.decompress(pdf[strom.end():strom.end() + int(strom.group(1))])), 480 * 800 * 3)
        self.page.click("#modi [data-wert=bayer4]")
        _, pdf = self.laden("#pdf")
        self.assertIn(b"/DeviceGray", pdf)
        self.page.click("#kopieren")
        self.page.wait_for_selector("#msg.ok")
        self.assertIn("Größe", self.page.evaluate("navigator.clipboard.readText()"))
        self.page.wait_for_timeout(600)
        self.page.reload()
        self.warten()
        self.assertTrue(self.page.is_visible("#motivweg"))
        self.breite_ok()

    def test_tool_json_and_hub_tile(self):
        with open(os.path.join(ROOT, "tools", "satzkasten", "tool.json"), encoding="utf-8") as f:
            self.assertEqual(json.load(f)["id"], "satzkasten")
        self.page.goto(self.server.base + "/")
        self.page.wait_for_selector("#main a[data-tool]")
        self.page.click("[data-area=tools]")
        self.page.wait_for_selector("#main a[data-tool=satzkasten]", state="attached")


if __name__ == "__main__":
    unittest.main()
