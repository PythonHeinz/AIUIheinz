"""Bildstudio (tools/studio/): Browser-Tests ohne Netz (Phase 1a: Bibliothek, Import, Export, Einstellungen, eigene Datenbank).
Node-Tests der reinen Logik liegen in tests/studio/ und laufen über diese Datei."""
import json, os, shutil, struct, subprocess, sys, unittest, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
URL = "/tools/studio/index.html"


def png(w, h, rgb=(200, 30, 30)):
    raw = b"".join(b"\x00" + bytes(rgb) * w for _ in range(h))
    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


@unittest.skipUnless(NODE, "node fehlt")
class StudioModuleTests(unittest.TestCase):
    def test_node_tests_of_the_pure_logic_pass(self):
        d = os.path.join(ROOT, "tests", "studio")
        files = sorted(os.path.join("tests", "studio", f) for f in os.listdir(d) if f.endswith(".test.mjs"))
        r = subprocess.run([NODE, "--test", *files], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class StudioFiles(unittest.TestCase):
    def test_tool_json_is_valid_and_the_hub_lists_the_tool(self):
        with open(os.path.join(ROOT, "tools", "studio", "tool.json"), encoding="utf-8") as f:
            j = json.load(f)
        self.assertEqual((j["id"], j["status"], j["area"]), ("studio", "beta", "tools"))
        self.assertEqual(j["entry"], "tools/studio/index.html")
        for k in ("name", "desc"):
            self.assertTrue(j[k]["en"] and j[k]["de"])
        with open(os.path.join(ROOT, "index.html"), encoding="utf-8") as f:
            self.assertIn("'studio'", f.read())


class StudioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.stop()

    def open(self, accept_downloads=True):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803}, accept_downloads=accept_downloads)
        page = ctx.new_page()
        self.errors = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        page.goto(self.server.base + URL)
        page.wait_for_selector("body[data-ready='1']")
        return ctx, page

    def test_import_skips_unreadable_files_and_keeps_the_rest(self):
        ctx, page = self.open()
        try:
            page.set_input_files("#f-import", [
                {"name": "a.png", "mimeType": "image/png", "buffer": png(40, 20)},
                {"name": "notes.png", "mimeType": "image/png", "buffer": b"this is not a picture"},
            ])
            page.wait_for_selector("#grid .st-th")
            self.assertEqual(page.locator("#grid .st-th").count(), 1)
            self.assertIn("1 imported, 1 skipped", page.inner_text("#msg"))
            self.assertIn("1 pictures", page.inner_text("#bib-info"))
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_export_writes_the_chosen_format_and_size(self):
        ctx, page = self.open()
        try:
            page.set_input_files("#f-import", [{"name": "IMG_0001.png", "mimeType": "image/png", "buffer": png(40, 20)}])
            page.wait_for_selector("#grid .st-th")
            page.click("#grid .st-th")
            page.wait_for_selector("#bea-box:not([hidden])")
            self.assertIn("40 × 20 px", page.inner_text("#bea-info"))
            page.click("#seg-size [data-size='langkante']")
            page.fill("#wert", "20")
            self.assertIn("20 × 10 px", page.inner_text("#ziel-info"))
            self.assertEqual(page.input_value("#dname"), "IMG_0001_20x10.jpg")
            page.check("#in-bib")
            with page.expect_download() as dl:
                page.click("#b-export")
            d = dl.value
            self.assertEqual(d.suggested_filename, "IMG_0001_20x10.jpg")
            with open(d.path(), "rb") as f:
                self.assertEqual(f.read(3), b"\xff\xd8\xff")
            page.click("#tabs [data-tab='bib']")
            page.wait_for_function("document.querySelectorAll('#grid .st-th').length === 2")
            # PNG: Qualitätsregler weg, Dateiendung folgt
            page.click("#grid .st-th >> nth=0")
            page.click("#seg-fmt [data-fmt='png']")
            self.assertTrue(page.locator("#row-q").is_hidden())
            self.assertTrue(page.input_value("#dname").endswith(".png"))
            with page.expect_download() as dl2:
                page.click("#b-export")
            with open(dl2.value.path(), "rb") as f:
                self.assertEqual(f.read(4), b"\x89PNG")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_delete_needs_a_second_tap(self):
        ctx, page = self.open()
        try:
            page.set_input_files("#f-import", [{"name": "a.png", "mimeType": "image/png", "buffer": png(8, 8)}])
            page.wait_for_selector("#grid .st-th")
            page.click("#grid .st-th")
            page.wait_for_selector("#bea-box:not([hidden])")
            page.evaluate("() => document.getElementById('b-del').click()")
            self.assertIn("again", page.inner_text("#t-del"))
            self.assertEqual(page.locator("#grid .st-th").count(), 1, "first tap only asks")
            page.evaluate("() => document.getElementById('b-del').click()")   # innerhalb des Zeitfensters, unabhängig von der Last des Testrechners
            page.wait_for_function("document.querySelectorAll('#grid .st-th').length === 0")
            self.assertIn("empty", page.inner_text("#bib-info"))
        finally:
            ctx.close()

    def test_the_studio_has_its_own_database_and_the_dashboard_cleanup_does_not_touch_it(self):
        ctx, page = self.open()
        try:
            page.set_input_files("#f-import", [{"name": "a.png", "mimeType": "image/png", "buffer": png(8, 8)}])
            page.wait_for_selector("#grid .st-th")
            names = page.evaluate("async () => (await indexedDB.databases()).map((d) => d.name)")
            self.assertIn("heinz_studio", names)
            r = page.evaluate("""async () => {
                const { HeinzMedien } = await import('/lib/shared/medien.js');
                const out = await HeinzMedien.aufraeumen(new Set());   // genau das tut „Aufräumen“ im Dashboard
                return out.entfernt;
            }""")
            self.assertEqual(r, 0)
            page.reload(); page.wait_for_selector("body[data-ready='1']")
            page.wait_for_selector("#grid .st-th")
            self.assertEqual(page.locator("#grid .st-th").count(), 1, "the library survives a reload and the cleanup")
        finally:
            ctx.close()

    def test_a_picture_of_the_chat_is_copied_not_linked(self):
        ctx, page = self.open()
        try:
            mid = page.evaluate("""async (b64) => {
                const { HeinzMedien } = await import('/lib/shared/medien.js');
                const bin = atob(b64), a = new Uint8Array(bin.length); for (let i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i);
                return HeinzMedien.legen(new Blob([a], { type: 'image/png' }), { w: 30, h: 30, art: 'erzeugt', ki: true });
            }""", __import__("base64").b64encode(png(30, 30)).decode())
            page.click("#b-chat")
            page.wait_for_selector("#chat-grid [data-cid]")
            page.click("#chat-grid [data-cid]")
            page.wait_for_selector("#grid .st-th")
            # the chat store is cleaned up: the library keeps its copy
            page.evaluate("async () => { const { HeinzMedien } = await import('/lib/shared/medien.js'); await HeinzMedien.aufraeumen(new Set()); }")
            page.reload(); page.wait_for_selector("body[data-ready='1']")
            page.wait_for_selector("#grid .st-th")
            page.click("#grid .st-th")
            page.wait_for_function("document.getElementById('bea-info').textContent.includes('30 × 30 px')")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_settings_keep_the_cost_limit_and_probe_a_file(self):
        ctx, page = self.open()
        try:
            page.click("#tabs [data-tab='ein']")
            self.assertEqual(page.input_value("#cap"), "5")
            self.assertEqual(page.input_value("#maxmp"), "24")
            page.fill("#cap", "2.5"); page.dispatch_event("#cap", "change")
            page.fill("#maxmp", "12"); page.dispatch_event("#maxmp", "change")
            page.reload(); page.wait_for_selector("body[data-ready='1']")
            page.click("#tabs [data-tab='ein']")
            self.assertEqual(page.input_value("#cap"), "2.5")
            self.assertEqual(page.input_value("#maxmp"), "12")
            self.assertIn("JPEG yes", page.inner_text("#exp-probe"))
            page.set_input_files("#f-probe", [{"name": "p.png", "mimeType": "image/png", "buffer": png(16, 16)}, {"name": "x.heic", "mimeType": "image/heic", "buffer": b"\x00\x00\x00\x18ftypheic\x00\x00\x00\x00"}])
            page.wait_for_function("document.querySelectorAll('#probe-tbl tr').length === 3")
            rows = page.inner_text("#probe-tbl")
            self.assertIn("PNG", rows); self.assertIn("HEIC/HEIF", rows)
            self.assertEqual(page.locator("#probe-tbl .ok").count(), 1)
            self.assertEqual(page.locator("#probe-tbl .no").count(), 1)
            self.assertEqual(page.locator("#grid .st-th").count(), 0, "the probe stores nothing")
        finally:
            ctx.close()

    def test_german_and_small_screen(self):
        ctx, page = self.open()
        try:
            page.evaluate("() => { document.getElementById('lang-btn').click(); }")
            self.assertEqual(page.inner_text("#tabs [data-tab='bib']"), "Bibliothek")
            self.assertIn("leer", page.inner_text("#bib-info"))
            page.set_viewport_size({"width": 426, "height": 400})
            self.assertFalse(page.evaluate("() => document.documentElement.scrollWidth > innerWidth"))
        finally:
            ctx.close()


if __name__ == "__main__":
    unittest.main()
