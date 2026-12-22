"""Bildstudio (tools/studio/): Browser-Tests ohne Netz (Editor: Bühne, Zuschnitt, Stift, Formen, Text, Rückgängig, Export; Bibliothek, Einstellungen, eigene Datenbank).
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

    def lib(self, page, name="a.png", w=800, h=600, rgb=(60, 120, 200)):
        """Bild importieren und im Editor öffnen."""
        page.set_input_files("#f-import", [{"name": name, "mimeType": "image/png", "buffer": png(w, h, rgb)}])
        page.click("#b-lib")
        page.wait_for_selector("#grid .st-th")
        page.click("#grid .st-th >> nth=0")
        page.wait_for_function("!document.getElementById('empty').offsetParent && !document.getElementById('sh-lib').classList.contains('open')")

    def mitte(self, page):
        b = page.locator("#cv").bounding_box()
        return b["x"] + b["width"] / 2, b["y"] + b["height"] / 2

    def rel(self, page, dx, dy):
        """rot() relativ zur Bildmitte; die Bühne ändert ihre Höhe, wenn die Optionszeile wechselt, die Bildmitte bleibt die Mitte der Bühne."""
        cx, cy = self.mitte(page)
        return self.rot(page, cx + dx, cy + dy)

    def zieh(self, page, x1, y1, x2, y2):
        page.mouse.move(x1, y1); page.mouse.down(); page.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, steps=4); page.mouse.move(x2, y2, steps=4); page.mouse.up()

    def rot(self, page, x, y):
        """Gibt es in der Nähe des Bildschirmpunkts einen roten Pixel auf der Bühne?"""
        return page.evaluate("""async ([x, y]) => {
            await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
            const c = document.getElementById('cv'), r = c.getBoundingClientRect(), d = c.width / r.width, g = c.getContext('2d');
            const im = g.getImageData(Math.round((x - r.left) * d) - 4, Math.round((y - r.top) * d) - 4, 9, 9).data;
            for (let i = 0; i < im.length; i += 4) if (im[i] > 200 && im[i + 1] < 90 && im[i + 2] < 90) return true;
            return false; }""", [x, y])

    def test_import_skips_unreadable_files_and_keeps_the_rest(self):
        ctx, page = self.open()
        try:
            page.set_input_files("#f-import", [
                {"name": "a.png", "mimeType": "image/png", "buffer": png(40, 20)},
                {"name": "notes.png", "mimeType": "image/png", "buffer": b"this is not a picture"},
            ])
            page.click("#b-lib")
            page.wait_for_selector("#grid .st-th")
            self.assertEqual(page.locator("#grid .st-th").count(), 1)
            self.assertIn("1 imported, 1 skipped", page.inner_text("#msg"))
            self.assertIn("1 pictures", page.inner_text("#bib-info"))
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_empty_stage_offers_a_photo_and_the_tools_wait(self):
        ctx, page = self.open()
        try:
            self.assertTrue(page.locator("#empty").is_visible())
            self.assertTrue(page.is_disabled("#b-undo") and page.is_disabled("#b-exp") and page.is_disabled("[data-tool='pen']"))
            self.assertNotIn("Recipes", page.inner_text("body"))
            page.click("#b-empty-ai")
            self.assertTrue(page.locator("#sh-ai.open").count() == 1)
            page.click("#sh-ai [data-close]")
            self.lib(page)
            self.assertFalse(page.locator("#empty").is_visible())
            self.assertEqual(page.inner_text("#st-name"), "a.png")
            self.assertFalse(page.is_disabled("[data-tool='pen']"))
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_pen_draws_and_undo_redo_step_back_and_forth(self):
        ctx, page = self.open()
        try:
            self.lib(page)
            cx, cy = self.mitte(page)
            self.assertFalse(self.rot(page, cx, cy))
            page.click("[data-tool='pen']")
            self.zieh(page, cx - 60, cy, cx + 60, cy)
            self.assertTrue(self.rot(page, cx, cy), "the stroke is red")
            self.assertFalse(page.is_disabled("#b-undo"))
            page.click("#b-undo")
            page.wait_for_function("document.getElementById('b-undo').disabled")
            self.assertFalse(self.rot(page, cx, cy), "undone")
            self.assertFalse(page.is_disabled("#b-redo"))
            page.click("#b-redo")
            self.assertTrue(self.rot(page, cx, cy), "redone")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_marker_shapes_and_text_become_elements_that_can_be_listed_and_removed(self):
        ctx, page = self.open()
        try:
            self.lib(page)
            cx, cy = self.mitte(page)
            page.click("[data-tool='marker']"); self.zieh(page, cx - 80, cy - 80, cx + 80, cy - 80)
            page.click("[data-tool='shape']")
            for form in ("rect", "ellipse", "line", "arrow"):
                page.click("[data-shape='%s']" % form)
                self.zieh(page, cx - 70, cy + 20, cx + 70, cy + 90)
                self.assertEqual(page.locator("[data-tool='select'].on").count(), 1, "after a shape the select tool takes over")
                page.click("[data-tool='shape']")
            page.click("[data-tool='text']"); page.mouse.click(cx, cy - 20)
            page.wait_for_selector("#o-text")
            page.fill("#o-text", "Hello"); page.dispatch_event("#o-text", "change")
            page.click("[data-sheet='elem']")
            page.wait_for_function("document.querySelectorAll('#elem-list .st-el').length === 6")
            rows = page.inner_text("#elem-list")
            for w in ("Marker stroke", "Rectangle", "Ellipse", "Line", "Arrow", "Text: Hello"):
                self.assertIn(w, rows)
            page.click("#elem-list .st-el >> nth=0 >> [data-a='del']")
            page.wait_for_function("document.querySelectorAll('#elem-list .st-el').length === 5")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_select_moves_a_shape_and_delete_removes_it(self):
        ctx, page = self.open()
        try:
            self.lib(page)
            page.click("[data-tool='shape']")
            cx, cy = self.mitte(page)
            self.zieh(page, cx - 60, cy - 30, cx + 60, cy + 30)
            page.wait_for_selector("#opts [data-act='del']")
            self.assertTrue(self.rel(page, -60, 0), "left edge of the rectangle")
            cx, cy = self.mitte(page)
            self.zieh(page, cx - 60, cy, cx - 60, cy + 100)       # selected: drag the edge = move
            self.assertFalse(self.rel(page, -60, 0), "gone from the old place")
            self.assertTrue(self.rel(page, -60, 100), "moved down")
            page.click("#opts [data-act='del']")
            self.assertFalse(self.rel(page, -60, 100))
            page.click("#b-undo")
            self.assertTrue(self.rel(page, -60, 100), "undo brings it back")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_crop_ratio_sets_the_export_size_and_the_export_contains_the_drawing(self):
        ctx, page = self.open()
        try:
            self.lib(page)
            page.click("[data-tool='crop']")
            self.assertIn("800 × 600", page.inner_text("#crop-info"))
            page.click("[data-ratio='1']")
            self.assertIn("600 × 600", page.inner_text("#crop-info"))
            page.click("[data-tool='select']")
            cx, cy = self.mitte(page)
            page.click("[data-tool='pen']"); self.zieh(page, cx - 50, cy, cx + 50, cy)
            self.assertTrue(self.rot(page, cx, cy))
            page.click("#b-exp")
            self.assertIn("600 × 600 px", page.inner_text("#ziel-info"))
            self.assertIn("Cropped area: 600 × 600", page.inner_text("#bea-info"))
            page.click("#seg-fmt [data-fmt='png']")
            with page.expect_download() as dl:
                page.click("#b-export")
            with open(dl.value.path(), "rb") as f:
                raw = f.read()
            self.assertEqual(raw[:4], b"\x89PNG")
            w, h = struct.unpack(">II", raw[16:24])
            self.assertEqual((w, h), (600, 600))
            res = page.evaluate("""async (b64) => {
                const bin = atob(b64), a = new Uint8Array(bin.length); for (let i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i);
                const bm = await createImageBitmap(new Blob([a], { type: 'image/png' })), c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height;
                const g = c.getContext('2d'); g.drawImage(bm, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let red = 0;
                for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 90 && d[i + 2] < 90) red++;
                return red; }""", __import__("base64").b64encode(raw).decode())
            self.assertGreater(res, 200, "the pen stroke is in the exported picture")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_colour_adjustment_changes_preview_and_export_and_can_be_undone(self):
        ctx, page = self.open()
        try:
            self.lib(page)
            page.click("[data-tool='farbe']")
            page.wait_for_selector("[data-f='h']")
            def mitte_rgb():
                cx, cy = self.mitte(page)
                return page.evaluate("""async ([x, y]) => {
                    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
                    const c = document.getElementById('cv'), r = c.getBoundingClientRect(), d = c.width / r.width;
                    return Array.from(c.getContext('2d').getImageData(Math.round((x - r.left) * d), Math.round((y - r.top) * d), 1, 1).data).slice(0, 3); }""", [cx, cy])
            vorher = mitte_rgb()
            self.assertTrue(abs(vorher[0] - 60) <= 2 and abs(vorher[2] - 200) <= 2, vorher)
            page.evaluate("""() => { const e = document.querySelector("[data-f='h']"); e.value = 80; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }""")
            nachher = mitte_rgb()
            self.assertGreater(nachher[0], vorher[0] + 60, "brighter")
            self.assertEqual(page.inner_text("#fv-h"), "80")
            page.click("#b-exp"); page.click("#seg-fmt [data-fmt='png']")
            with page.expect_download() as dl:
                page.click("#b-export")
            with open(dl.value.path(), "rb") as f:
                raw = f.read()
            px = page.evaluate("""async (b64) => {
                const bin = atob(b64), a = new Uint8Array(bin.length); for (let i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i);
                const bm = await createImageBitmap(new Blob([a], { type: 'image/png' })), c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height;
                const g = c.getContext('2d'); g.drawImage(bm, 0, 0); return Array.from(g.getImageData(10, 10, 1, 1).data).slice(0, 3); }""", __import__("base64").b64encode(raw).decode())
            self.assertGreater(px[0], 150, "the export is brighter too: %s" % px)
            page.click("#sh-exp [data-close]")
            page.click("#b-undo")
            self.assertTrue(abs(mitte_rgb()[0] - 60) <= 2, "undo restores the colours")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_the_working_state_survives_a_reload(self):
        ctx, page = self.open()
        try:
            self.lib(page)
            page.click("[data-tool='shape']")
            cx, cy = self.mitte(page)
            self.zieh(page, cx - 60, cy - 30, cx + 60, cy + 30)
            page.wait_for_timeout(700)                       # the state is saved with a short delay
            page.reload(); page.wait_for_selector("body[data-ready='1']")
            page.click("#b-lib"); page.wait_for_selector("#grid .st-th"); page.click("#grid .st-th")
            page.wait_for_function("!document.getElementById('empty').offsetParent")
            self.assertTrue(page.is_disabled("#b-undo"), "no step history across a reload")
            self.assertTrue(self.rel(page, -60, 0), "the rectangle is back")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_export_writes_the_chosen_format_and_size(self):
        ctx, page = self.open()
        try:
            self.lib(page, "IMG_0001.png", 40, 20)
            page.click("#b-exp")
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
            page.click("#sh-exp [data-close]"); page.click("#b-lib")
            page.wait_for_function("document.querySelectorAll('#grid .st-th').length === 2")
            page.click("#sh-lib [data-close]")
            page.click("#b-exp")
            page.click("#seg-fmt [data-fmt='png']")
            self.assertTrue(page.locator("#row-q").is_hidden())
            self.assertTrue(page.input_value("#dname").endswith(".png"))
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_delete_needs_a_second_tap(self):
        ctx, page = self.open()
        try:
            self.lib(page, "a.png", 8, 8)
            page.click("#b-exp")
            page.evaluate("() => document.getElementById('b-del').click()")
            self.assertIn("again", page.inner_text("#t-del"))
            page.evaluate("() => document.getElementById('b-del').click()")   # innerhalb des Zeitfensters, unabhängig von der Last des Testrechners
            page.wait_for_function("document.getElementById('sh-lib').classList.contains('open')")
            page.wait_for_function("document.querySelectorAll('#grid .st-th').length === 0")
            self.assertIn("empty", page.inner_text("#bib-info"))
            self.assertTrue(page.locator("#empty").is_visible(), "the stage is empty again")
        finally:
            ctx.close()

    def test_the_studio_has_its_own_database_and_the_dashboard_cleanup_does_not_touch_it(self):
        ctx, page = self.open()
        try:
            page.set_input_files("#f-import", [{"name": "a.png", "mimeType": "image/png", "buffer": png(8, 8)}])
            page.click("#b-lib"); page.wait_for_selector("#grid .st-th")
            names = page.evaluate("async () => (await indexedDB.databases()).map((d) => d.name)")
            self.assertIn("heinz_studio", names)
            r = page.evaluate("""async () => {
                const { HeinzMedien } = await import('/lib/shared/medien.js');
                const out = await HeinzMedien.aufraeumen(new Set());   // genau das tut „Aufräumen“ im Dashboard
                return out.entfernt;
            }""")
            self.assertEqual(r, 0)
            page.reload(); page.wait_for_selector("body[data-ready='1']")
            page.click("#b-lib"); page.wait_for_selector("#grid .st-th")
            self.assertEqual(page.locator("#grid .st-th").count(), 1, "the library survives a reload and the cleanup")
        finally:
            ctx.close()

    def test_a_picture_of_the_chat_is_copied_not_linked(self):
        ctx, page = self.open()
        try:
            page.evaluate("""async (b64) => {
                const { HeinzMedien } = await import('/lib/shared/medien.js');
                const bin = atob(b64), a = new Uint8Array(bin.length); for (let i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i);
                return HeinzMedien.legen(new Blob([a], { type: 'image/png' }), { w: 30, h: 30, art: 'erzeugt', ki: true });
            }""", __import__("base64").b64encode(png(30, 30)).decode())
            page.click("#b-lib")
            page.click("#b-chat")
            page.wait_for_selector("#chat-grid [data-cid]")
            page.click("#chat-grid [data-cid]")
            page.wait_for_selector("#grid .st-th")
            # the chat store is cleaned up: the library keeps its copy
            page.evaluate("async () => { const { HeinzMedien } = await import('/lib/shared/medien.js'); await HeinzMedien.aufraeumen(new Set()); }")
            page.reload(); page.wait_for_selector("body[data-ready='1']")
            page.click("#b-lib"); page.wait_for_selector("#grid .st-th")
            page.click("#grid .st-th")
            page.wait_for_function("!document.getElementById('empty').offsetParent")
            page.click("#b-exp")
            page.wait_for_function("document.getElementById('bea-info').textContent.includes('30 × 30 px')")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_settings_keep_the_cost_limit_and_probe_a_file(self):
        ctx, page = self.open()
        try:
            page.click("#b-set")
            self.assertEqual(page.input_value("#cap"), "5")
            self.assertEqual(page.input_value("#maxmp"), "24")
            page.fill("#cap", "2.5"); page.dispatch_event("#cap", "change")
            page.fill("#maxmp", "12"); page.dispatch_event("#maxmp", "change")
            page.reload(); page.wait_for_selector("body[data-ready='1']")
            page.click("#b-set")
            self.assertEqual(page.input_value("#cap"), "2.5")
            self.assertEqual(page.input_value("#maxmp"), "12")
            self.assertIn("JPEG yes", page.inner_text("#exp-probe"))
            page.set_input_files("#f-probe", [{"name": "p.png", "mimeType": "image/png", "buffer": png(16, 16)}, {"name": "x.heic", "mimeType": "image/heic", "buffer": b"\x00\x00\x00\x18ftypheic\x00\x00\x00\x00"}])
            page.wait_for_function("document.querySelectorAll('#probe-tbl tr').length === 3")
            rows = page.inner_text("#probe-tbl")
            self.assertIn("PNG", rows); self.assertIn("HEIC/HEIF", rows)
            self.assertEqual(page.locator("#probe-tbl .ok").count(), 1)
            self.assertEqual(page.locator("#probe-tbl .no").count(), 1)
            page.click("#sh-set [data-close]"); page.click("#b-lib")
            self.assertEqual(page.locator("#grid .st-th").count(), 0, "the probe stores nothing")
        finally:
            ctx.close()

    # ---------- KI (Ablauf B), Anbieter simuliert ----------
    MODEL = "models/gemini-3.1-flash-image"

    def ki_page(self, online=True, key=True, antwort="bild", cap=None):
        """Seite mit simuliertem Google (Modellliste und generateContent); liefert (ctx, page, aufrufe)."""
        import base64
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803})
        init = []
        if online:
            init.append("localStorage.setItem('heinz_online','true');")
        if key:
            init.append("localStorage.setItem('heinz_keys', JSON.stringify({google:'test-key'}));")
        if cap is not None:
            init.append("localStorage.setItem('heinz_studio_settings', JSON.stringify({maxMP:24,kostenGrenzeUsd:%s}));" % cap)
        ctx.add_init_script(" ".join(init) if init else "0")
        page = ctx.new_page()
        self.errors = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        aufrufe = []
        bild = base64.b64encode(png(64, 48, (10, 200, 10))).decode()

        def google(route):
            req = route.request
            if req.method == "GET":
                route.fulfill(status=200, content_type="application/json", body=json.dumps({"models": [{"name": self.MODEL, "supportedGenerationMethods": ["generateContent"]}, {"name": "models/gemini-3-flash", "supportedGenerationMethods": ["generateContent"]}]}))
                return
            aufrufe.append(json.loads(req.post_data))
            if antwort == "bild":
                body = {"candidates": [{"content": {"parts": [{"text": "ok"}, {"inlineData": {"mimeType": "image/png", "data": bild}}]}}]}
            else:
                body = {"candidates": [{"content": {"parts": [{"text": "I cannot do that."}]}}]}
            route.fulfill(status=200, content_type="application/json", body=json.dumps(body))
        page.route("**/generativelanguage.googleapis.com/**", google)
        page.goto(self.server.base + URL)
        page.wait_for_selector("body[data-ready='1']")
        return ctx, page, aufrufe

    def ki_offen(self, page):
        page.click("#b-empty-ai")
        page.wait_for_function("document.getElementById('sh-ai').classList.contains('open')")
        page.wait_for_function("document.getElementById('ki-model').value !== '' || document.getElementById('ki-kosten').textContent.length > 0")
        page.evaluate("document.getElementById('ki-more').open = true")   # Einstellungen sind standardmäßig eingeklappt

    def test_ai_settings_are_folded_away_with_a_summary_and_a_prompt_hint(self):
        ctx, page, calls = self.ki_page()
        try:
            page.click("#b-empty-ai")
            page.wait_for_function("document.getElementById('sh-ai').classList.contains('open')")
            self.assertFalse(page.evaluate("document.getElementById('ki-more').open"))
            self.assertFalse(page.is_visible("#ki-engine"))
            self.assertTrue(page.is_visible("#ki-prompt")); self.assertTrue(page.is_visible("#ki-go"))
            self.assertTrue(page.get_attribute("#ki-prompt", "placeholder"))
            page.click("#ki-more summary")
            self.assertTrue(page.is_visible("#ki-engine"))
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_ai_is_grey_with_a_reason_without_online_or_key(self):
        ctx, page, aufrufe = self.ki_page(online=False, key=False)
        try:
            self.ki_offen(page)
            self.assertTrue(page.is_disabled("#ki-go"))
            self.assertIn("Allow online", page.inner_text("#ki-kosten"))
            ctx.close()
            ctx, page, aufrufe = self.ki_page(online=True, key=False)
            self.ki_offen(page)
            self.assertTrue(page.is_disabled("#ki-go"))
            self.assertIn("API key missing", page.inner_text("#ki-kosten"))
            self.assertEqual(aufrufe, [])
        finally:
            ctx.close()

    def test_ai_creates_an_image_labelled_and_saved_as_a_new_library_image(self):
        ctx, page, aufrufe = self.ki_page()
        try:
            self.ki_offen(page)
            page.wait_for_function("document.getElementById('ki-model').value.indexOf('flash-image') >= 0")
            self.assertEqual(page.locator("#ki-model option").count(), 1, "only models that output images are offered")
            page.fill("#ki-prompt", "A green square")
            page.wait_for_function("!document.getElementById('ki-go').disabled")
            self.assertIn("$0.0670", page.inner_text("#ki-kosten"))
            self.assertIn("leaves this device", page.inner_text("#ki-leave"))
            page.click("#ki-go")
            page.wait_for_selector("#ki-res .st-th")
            self.assertEqual(len(aufrufe), 1)
            self.assertNotIn("inlineData", json.dumps(aufrufe[0]["contents"][0]["parts"]), "creating sends no picture")
            self.assertIn("A green square", aufrufe[0]["contents"][0]["parts"][-1]["text"])
            self.assertIn("Done", page.inner_text("#ki-msg"))
            page.click("#ki-res .st-th")
            page.wait_for_function("!document.getElementById('empty').offsetParent")
            page.click("#b-lib")
            self.assertEqual(page.locator("#grid .st-th").count(), 1)
            self.assertIn("AI", page.inner_text("#grid .st-tag"))
            meta = page.evaluate("""() => new Promise((ok) => { const r = indexedDB.open('heinz_studio'); r.onsuccess = () => { const q = r.result.transaction('meta').objectStore('meta').getAll(); q.onsuccess = () => ok(q.result); }; })""")
            self.assertEqual(len(meta), 1)
            self.assertTrue(meta[0]["herkunft"]["ki"])
            self.assertEqual(meta[0]["herkunft"]["modell"], self.MODEL)
            self.assertEqual(meta[0]["w"], 64)
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_ai_edits_the_open_image_and_keeps_the_original(self):
        ctx, page, aufrufe = self.ki_page()
        try:
            self.lib(page)
            page.click("[data-sheet='ai']")
            page.wait_for_function("document.getElementById('ki-model').value.indexOf('flash-image') >= 0")
            page.click("#ki-modus [data-m='bearbeiten']")
            self.assertTrue(page.is_hidden("#row-aspect"))
            page.click("#ki-presets [data-p='cut']")
            self.assertIn("Cut out the main subject", page.input_value("#ki-prompt"))
            page.fill("#ki-prompt", "Make it green")
            page.wait_for_function("!document.getElementById('ki-go').disabled")
            page.click("#ki-go")
            page.wait_for_selector("#ki-res .st-th")
            teile = aufrufe[0]["contents"][0]["parts"]
            self.assertEqual(teile[0]["inlineData"]["mimeType"], "image/jpeg", "the open image goes out with the instruction")
            self.assertEqual(teile[-1]["text"], "Make it green")
            page.click("#ki-all")
            page.wait_for_function("document.querySelectorAll('#ki-res .st-th.got').length === 1")
            page.click("#sh-ai [data-close]"); page.click("#b-lib")
            self.assertEqual(page.locator("#grid .st-th").count(), 2, "the result is a new image, the original stays")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_ai_edit_offers_wavespeed_edit_models_and_openrouter_but_creating_does_not_list_wavespeed(self):
        ctx, page, aufrufe = self.ki_page()
        try:
            self.lib(page)
            page.evaluate("HeinzProviders.setKey('wavespeed', 'WSKEY')")
            page.click("[data-sheet='ai']")
            page.wait_for_function("document.getElementById('ki-model').value.indexOf('flash-image') >= 0")
            self.assertNotIn("wavespeed", page.evaluate("[...document.querySelectorAll('#ki-engine option')].map((o) => o.value)"))
            page.click("#ki-modus [data-m='bearbeiten']")
            self.assertIn("wavespeed", page.evaluate("[...document.querySelectorAll('#ki-engine option')].map((o) => o.value)"))
            page.evaluate("() => { const e = document.getElementById('ki-engine'); e.value = 'wavespeed'; e.dispatchEvent(new Event('change', { bubbles: true })); }")
            page.wait_for_function("document.getElementById('ki-model').value.indexOf('nano-banana') >= 0")
            self.assertTrue(page.input_value("#ki-model").endswith("/edit"))
            self.assertIn("WaveSpeed", page.inner_text("#ki-leave")); self.assertIn("zero data retention", page.inner_text("#ki-leave"))
            page.click("#ki-modus [data-m='erzeugen']")
            page.wait_for_function("document.getElementById('ki-engine').value !== 'wavespeed'")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_ai_edit_needs_an_open_image_and_google(self):
        ctx, page, aufrufe = self.ki_page()
        try:
            self.ki_offen(page)
            page.click("#ki-modus [data-m='bearbeiten']")
            self.assertIn("Open a picture first", page.inner_text("#ki-kosten"))
            self.assertTrue(page.is_disabled("#ki-go"))
            self.assertEqual(aufrufe, [])
        finally:
            ctx.close()

    def test_ai_cost_limit_blocks_a_call_above_the_limit(self):
        for cap, text in ((0.05, "above the limit"), (0, "limit is 0")):
            ctx, page, aufrufe = self.ki_page(cap=cap)
            try:
                self.ki_offen(page)
                page.wait_for_function("document.getElementById('ki-model').value.indexOf('flash-image') >= 0")
                page.fill("#ki-prompt", "x")
                page.wait_for_function("document.getElementById('ki-kosten').textContent.indexOf('Blocked') >= 0")
                self.assertIn(text, page.inner_text("#ki-kosten"))
                self.assertTrue(page.is_disabled("#ki-go"))
                self.assertEqual(aufrufe, [])
            finally:
                ctx.close()
        ctx, page, aufrufe = self.ki_page(cap=0.1)   # 2 Bilder zu 0,067 überschreiten 0,1, eines nicht
        try:
            self.ki_offen(page)
            page.wait_for_function("document.getElementById('ki-model').value.indexOf('flash-image') >= 0")
            page.select_option("#ki-n", "2")
            page.wait_for_function("document.getElementById('ki-kosten').textContent.indexOf('Blocked') >= 0")
            page.select_option("#ki-n", "1")
            page.wait_for_function("!document.getElementById('ki-go').disabled")
        finally:
            ctx.close()

    def test_ai_reports_a_refusal_without_a_picture(self):
        ctx, page, aufrufe = self.ki_page(antwort="text")
        try:
            self.ki_offen(page)
            page.wait_for_function("document.getElementById('ki-model').value.indexOf('flash-image') >= 0")
            page.fill("#ki-prompt", "x")
            page.wait_for_function("!document.getElementById('ki-go').disabled")
            page.click("#ki-go")
            page.wait_for_function("document.getElementById('ki-msg').textContent.length > 0")
            self.assertIn("no image", page.inner_text("#ki-msg"))
            self.assertEqual(page.locator("#ki-res .st-th").count(), 0)
        finally:
            ctx.close()

    # ---------- Stapel, Ollama simuliert ----------
    def stapel_page(self, antworten, verzoegerung=0, cap=None, online=False, ctx_pre=None):
        """Seite mit simuliertem Ollama. `antworten`: Funktion (nr, body) -> Text der Modellantwort oder None für HTTP-Fehler."""
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803}, accept_downloads=True)
        init = []
        if online:
            init.append("localStorage.setItem('heinz_online','true'); localStorage.setItem('heinz_keys', JSON.stringify({google:'k'}));")
        if cap is not None:
            init.append("localStorage.setItem('heinz_studio_settings', JSON.stringify({maxMP:24,kostenGrenzeUsd:%s}));" % cap)
        ctx.add_init_script(" ".join(init) or "0")
        page = ctx.new_page()
        self.errors = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        calls = []

        def tags(route):
            route.fulfill(status=200, content_type="application/json", body=json.dumps({"models": [{"name": "gemma3:4b", "model": "gemma3:4b"}]}))

        def chat(route):
            body = json.loads(route.request.post_data)
            calls.append(body)
            if verzoegerung:
                import time; time.sleep(verzoegerung)
            txt = antworten(len(calls), body)
            if txt is None:
                route.fulfill(status=500, body="boom")
                return
            route.fulfill(status=200, content_type="application/x-ndjson", body=json.dumps({"message": {"content": txt}, "done": True, "eval_count": 5, "eval_duration": 1000000}) + "\n")
        page.route("**/localhost:11434/api/tags", tags)
        page.route("**/localhost:11434/api/chat", chat)
        page.route("**/localhost:11434/api/show", lambda r: r.fulfill(status=200, content_type="application/json", body="{}"))
        page.goto(self.server.base + URL)
        page.wait_for_selector("body[data-ready='1']")
        return ctx, page, calls

    def stapel_fotos(self, page, n=3):
        farben = [(200, 30, 30), (30, 30, 200), (30, 200, 30), (200, 200, 30)]
        page.set_input_files("#f-import", [{"name": "p%d.png" % (i + 1), "mimeType": "image/png", "buffer": png(40 + i, 30, farben[i % 4])} for i in range(n)])
        page.wait_for_function("document.querySelectorAll('#grid .st-th').length === %d" % n)

    def stapel_offen(self, page):
        page.click("#b-lib")
        page.click("#b-stapel")
        page.wait_for_function("document.getElementById('sh-batch').classList.contains('open') && document.getElementById('b-model').value !== ''")

    def test_batch_classifies_all_photos_locally_and_the_code_counts(self):
        klassen = ["red", "blue", "red"]
        ctx, page, calls = self.stapel_page(lambda nr, body: json.dumps({"klasse": klassen[nr - 1]}))
        try:
            self.stapel_fotos(page, 3)
            self.stapel_offen(page)
            self.assertIn("Select photos", page.inner_text("#b-kosten"))
            self.assertTrue(page.is_disabled("#b-go"), "no photos selected yet")
            page.click("#b-all")
            self.assertIn("no cost", page.inner_text("#b-kosten"))
            page.click("#b-task [data-a='classify']")
            page.fill("#b-klassen", "red, blue")
            page.wait_for_function("!document.getElementById('b-go').disabled")
            page.click("#b-go")
            page.wait_for_function("document.getElementById('b-prog').textContent.indexOf('3 of 3') === 0")
            self.assertEqual(len(calls), 3, "one request per photo")
            for c in calls:
                self.assertEqual(len(c["messages"][-1]["images"]), 1)
                self.assertIn("red, blue, none", c["messages"][-1]["content"])
                self.assertEqual(c["format"]["properties"]["klasse"]["enum"], ["red", "blue", "none"])
            summe = page.inner_text("#b-sum")
            self.assertIn("red: 2", summe); self.assertIn("blue: 1", summe)
            self.assertEqual(page.locator("#b-table img.st-rth").count(), 3, "every result row shows its photo")
            with page.expect_download() as d:
                page.click("#b-res [data-x='csv']")
            inhalt = open(d.value.path(), encoding="utf-8").read()
            self.assertIn("file,result,error", inhalt); self.assertIn("p1.png", inhalt)
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_batch_pause_saves_progress_and_resume_runs_only_the_rest(self):
        ctx, page, calls = self.stapel_page(lambda nr, body: json.dumps({"beschreibung": "photo %d" % nr}), verzoegerung=0.6)
        try:
            self.stapel_fotos(page, 3)
            self.stapel_offen(page)
            page.click("#b-all")
            page.click("#b-go")
            page.wait_for_function("document.getElementById('b-prog').textContent.indexOf('1 of 3') === 0")
            page.click("#b-stop")
            page.wait_for_function("document.getElementById('b-stop').hidden")
            self.assertIn("Paused", page.inner_text("#b-msg"))
            fertig = len(calls)
            self.assertLess(fertig, 3)
            page.reload(); page.wait_for_selector("body[data-ready='1']")
            page.click("#b-lib"); page.click("#b-stapel")
            page.wait_for_function("document.getElementById('b-go-t').textContent.indexOf('Continue') === 0")
            self.assertIn("1 of 3", page.inner_text("#b-prog"))
            page.click("#b-go")
            page.wait_for_function("document.getElementById('b-prog').textContent.indexOf('3 of 3') === 0", timeout=20000)
            texte = page.inner_text("#b-table")
            self.assertEqual(texte.count("photo"), 3, "every photo has exactly one result")
        finally:
            ctx.close()

    def test_batch_stops_after_three_errors_in_a_row_and_reports_them(self):
        ctx, page, calls = self.stapel_page(lambda nr, body: None)
        try:
            self.stapel_fotos(page, 4)
            self.stapel_offen(page)
            page.click("#b-all"); page.click("#b-go")
            page.wait_for_function("document.getElementById('b-msg').textContent.indexOf('Stopped after several errors') === 0")
            self.assertEqual(len(calls), 3)
        finally:
            ctx.close()

    def test_batch_needs_the_task_parameters_and_never_names_people(self):
        ctx, page, calls = self.stapel_page(lambda nr, body: json.dumps({"objekte": ["a", "b"]}))
        try:
            self.stapel_fotos(page, 1)
            self.stapel_offen(page)
            page.click("#b-all"); page.click("#b-task [data-a='count']")
            self.assertIn("what to count", page.inner_text("#b-kosten").lower())
            self.assertTrue(page.is_disabled("#b-go"))
            page.fill("#b-was", "cars")
            page.wait_for_function("!document.getElementById('b-go').disabled")
            page.click("#b-go")
            page.wait_for_function("document.getElementById('b-sum').textContent.indexOf('Total: 2') >= 0")
            self.assertIn("Never identify", calls[0]["messages"][0]["content"])
        finally:
            ctx.close()

    def test_batch_cloud_is_blocked_by_the_cost_limit_and_shows_the_leave_notice(self):
        ctx, page, calls = self.stapel_page(lambda nr, body: "{}", cap=0, online=True)
        try:
            page.route("**/generativelanguage.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"models": [{"name": "models/gemini-2.5-flash", "supportedGenerationMethods": ["generateContent"]}]})))
            self.stapel_fotos(page, 2)
            self.stapel_offen(page)
            page.click("#b-all")
            page.click("#b-wo [data-w='wolke']")
            page.wait_for_function("document.getElementById('b-model').value.indexOf('gemini-2.5-flash') >= 0")
            self.assertIn("leaves the device", page.inner_text("#b-leave").replace("leave the device", "leaves the device"))
            page.wait_for_function("document.getElementById('b-kosten').textContent.indexOf('Blocked') >= 0")
            self.assertTrue(page.is_disabled("#b-go"))
            self.assertEqual(calls, [])
        finally:
            ctx.close()

    def test_rotate_and_flip_move_photo_crop_and_export_size(self):
        import struct, zlib
        w, h = 400, 200
        raw = b"".join(b"\x00" + bytes((230, 30, 30)) * (w // 2) + bytes((30, 30, 200)) * (w // 2) for _ in range(h))
        def chunk(t, d):
            c = struct.pack(">I", len(d)) + t + d
            return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
        bild = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")
        ctx, page = self.open()
        try:
            page.set_input_files("#f-import", [{"name": "lr.png", "mimeType": "image/png", "buffer": bild}])
            page.click("#b-lib"); page.wait_for_selector("#grid .st-th"); page.click("#grid .st-th >> nth=0")
            page.wait_for_function("!document.getElementById('empty').offsetParent && !document.getElementById('sh-lib').classList.contains('open')")
            self.assertTrue(self.rel(page, -40, 0)); self.assertFalse(self.rel(page, 40, 0))
            page.click("[data-tool='crop']")
            page.click("[data-act='rot-r']")
            page.click("[data-tool='select']"); page.wait_for_timeout(300)
            self.assertTrue(self.rel(page, 0, -40), "left half is now on top"); self.assertFalse(self.rel(page, 0, 40))
            page.click("#b-exp"); self.assertIn("200 × 400", page.inner_text("#ziel-info")); page.click("#sh-exp [data-close]")
            page.click("#b-undo"); page.wait_for_timeout(300)
            self.assertTrue(self.rel(page, -40, 0)); self.assertFalse(self.rel(page, 40, 0))
            page.click("[data-tool='crop']"); page.click("[data-act='flip-h']"); page.click("[data-tool='select']"); page.wait_for_timeout(300)
            self.assertFalse(self.rel(page, -40, 0)); self.assertTrue(self.rel(page, 40, 0))
            page.reload(); page.wait_for_selector("body[data-ready='1']")
            page.click("#b-lib"); page.click("#grid .st-th >> nth=0")
            page.wait_for_function("!document.getElementById('empty').offsetParent && !document.getElementById('sh-lib').classList.contains('open')")
            self.assertTrue(self.rel(page, 40, 0), "the mirrored state survives a reload")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_metadata_panel_shows_the_colour_profile_and_offers_json(self):
        ctx, page = self.open()
        try:
            self.lib(page, "m.png", 40, 20)
            page.click("#b-exp"); page.click("#b-meta")
            page.wait_for_selector("#meta-table table")
            self.assertIn("Colour profile", page.inner_text("#meta-table"))
            self.assertIn("not stated", page.inner_text("#meta-table"))
            with page.expect_download() as d:
                page.click("#meta-out [data-mx='json']")
            self.assertTrue(d.value.suggested_filename.endswith("_meta.json"))
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_export_writes_edited_metadata_into_the_jpeg_only_on_request(self):
        ctx, page = self.open()
        try:
            self.lib(page, "m.png", 40, 20)
            page.click("#b-exp")
            with page.expect_download() as d:
                page.click("#b-export")
            self.assertNotIn(b"Exif", open(d.value.path(), "rb").read())
            page.click("#seg-mm [data-mm='bearbeiten']")
            page.fill("#mm-make", "TestCam"); page.fill("#mm-kuenstler", "Heinz"); page.fill("#mm-datum", "2026-12-03 10:15")
            page.check("#mm-ort"); page.fill("#mm-lat", "47,72"); page.fill("#mm-lon", "10.31")
            with page.expect_download() as d:
                page.click("#b-export")
            b = open(d.value.path(), "rb").read()
            self.assertEqual(b[:4], b"\xff\xd8\xff\xe1")
            for x in (b"Exif\x00\x00", b"TestCam", b"Heinz", b"2026:12:03 10:15:00"):
                self.assertIn(x, b)
            page.click("#seg-fmt [data-fmt='png']")
            self.assertIn("JPEG", page.inner_text("#mm-hint"))
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_sheet_closes_by_swiping_down_from_the_handle(self):
        ctx, page = self.open()
        try:
            page.click("#b-lib"); page.wait_for_selector("#sh-lib.open"); page.wait_for_timeout(400)
            b = page.locator("#sh-lib .grab").bounding_box()
            self.zieh(page, b["x"] + b["width"] / 2, b["y"] + 10, b["x"] + b["width"] / 2, b["y"] + 200)
            page.wait_for_function("!document.getElementById('sh-lib').classList.contains('open')")
            page.click("#b-lib"); page.wait_for_selector("#sh-lib.open"); page.wait_for_timeout(400)
            b = page.locator("#sh-lib .grab").bounding_box()
            self.zieh(page, b["x"] + b["width"] / 2, b["y"] + 10, b["x"] + b["width"] / 2, b["y"] + 20)   # zu kurz: bleibt offen
            page.wait_for_timeout(300)
            self.assertTrue(page.evaluate("document.getElementById('sh-lib').classList.contains('open')"))
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_library_select_mode_deletes_chosen_pictures_after_confirmation(self):
        ctx, page = self.open()
        try:
            page.set_input_files("#f-import", [{"name": "p%d.png" % i, "mimeType": "image/png", "buffer": png(40, 20, (i * 40, 50, 90))} for i in range(3)])
            page.click("#b-lib"); page.wait_for_function("document.querySelectorAll('#grid .st-th').length === 3")
            page.click("#b-sel")
            self.assertTrue(page.is_disabled("#sel-del"))
            page.click("#grid .st-th >> nth=0"); page.click("#grid .st-th >> nth=2")
            self.assertEqual(page.locator("#grid .st-th.on").count(), 2)
            page.click("#sel-del")
            self.assertEqual(page.locator("#grid .st-th").count(), 3)   # erst nach der Bestätigung
            page.click("#sel-del")
            page.wait_for_function("document.querySelectorAll('#grid .st-th').length === 1")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_two_finger_pinch_zooms_the_view_and_pinching_back_fits_again(self):
        ctx, page = self.open()
        try:
            self.lib(page, "z.png", 800, 600)
            b = page.locator("#cv").bounding_box(); cx, cy = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
            ev = """([t, id, x, y]) => { const c = document.getElementById('cv'); c.dispatchEvent(new PointerEvent(t, {pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: 'touch', isPrimary: id === 1})); }"""
            zoom = "import('/tools/studio/ui/buehne.js').then((m) => m.zoomWert())"
            self.assertEqual(page.evaluate(zoom), 1)
            page.evaluate(ev, ["pointerdown", 1, cx - 30, cy]); page.evaluate(ev, ["pointerdown", 2, cx + 30, cy])
            page.evaluate(ev, ["pointermove", 1, cx - 90, cy]); page.evaluate(ev, ["pointermove", 2, cx + 90, cy])
            z = page.evaluate(zoom); self.assertGreater(z, 2.5)
            page.evaluate(ev, ["pointerup", 1, cx - 90, cy]); page.evaluate(ev, ["pointerup", 2, cx + 90, cy])
            self.assertAlmostEqual(page.evaluate(zoom), z, places=3)   # bleibt nach dem Loslassen
            page.evaluate(ev, ["pointerdown", 1, cx - 90, cy]); page.evaluate(ev, ["pointerdown", 2, cx + 90, cy])
            page.evaluate(ev, ["pointermove", 1, cx - 10, cy]); page.evaluate(ev, ["pointermove", 2, cx + 10, cy])
            self.assertEqual(page.evaluate(zoom), 1)
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_back_gesture_returns_from_the_open_picture_to_the_library(self):
        ctx, page = self.open()
        try:
            self.lib(page, "b.png", 80, 60)
            self.assertIn("Library", page.inner_text("#b-lib"))
            page.go_back()
            page.wait_for_selector("#sh-lib.open")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_zip_export_packs_the_selection_with_edits_and_unique_names(self):
        import zipfile
        ctx, page, calls = self.stapel_page(lambda nr, body: "{}")
        try:
            page.set_input_files("#f-import", [{"name": "a.png", "mimeType": "image/png", "buffer": png(40, 20)}, {"name": "a.png", "mimeType": "image/png", "buffer": png(40, 20, (30, 30, 200))}])
            page.wait_for_function("document.querySelectorAll('#grid .st-th').length === 2")
            page.click("#b-lib"); page.click("#b-stapel"); page.click("#b-all")
            with page.expect_download() as d:
                page.click("#b-zip")
            self.assertTrue(d.value.suggested_filename.endswith(".zip"))
            z = zipfile.ZipFile(d.value.path())
            self.assertIsNone(z.testzip())
            namen = sorted(z.namelist())
            self.assertEqual(len(namen), 2); self.assertEqual(len(set(namen)), 2)
            self.assertTrue(all(n.endswith(".jpg") for n in namen))
            self.assertEqual(z.read(namen[0])[:3], b"\xff\xd8\xff")
            self.assertEqual(self.errors, [])
        finally:
            ctx.close()

    def test_german_and_small_screen(self):
        ctx, page = self.open()
        try:
            page.evaluate("() => { document.getElementById('lang-btn').click(); }")
            self.assertEqual(page.get_attribute("#b-lib", "aria-label"), "Bibliothek")
            self.assertIn("Zuschneiden", page.inner_text("#dock"))
            self.assertIn("Foto wählen", page.inner_text("#empty"))
            page.set_viewport_size({"width": 426, "height": 500})
            self.assertFalse(page.evaluate("() => document.documentElement.scrollWidth > innerWidth"))
            self.assertTrue(page.locator("#dock").is_visible())
        finally:
            ctx.close()


if __name__ == "__main__":
    unittest.main()
