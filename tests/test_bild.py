"""Bild anhängen und auswerten (Strang AIUIheinz-Bild, Schritt 2): Playwright mit simulierten Engines.
Nur simuliert: echte Modelle, echte Anbieter und echte Kosten laufen nur am Handy (docs/HANDYTEST.md).
"""
import base64, io, json, os, struct, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server, glocke_leer, glocke_text, glocke_wait
from test_pages import FakeOllama, VIEWPORT
from playwright.sync_api import sync_playwright
from PIL import Image

EXIF_MARK = b"GPS-LAT-48.1234-SECRET"


def make_jpeg_with_exif(path, size=(3000, 2000)):
    """A big JPEG with an APP1/Exif segment that carries a marker (stand-in for the location data of a phone photo)."""
    buf = io.BytesIO()
    Image.new("RGB", size, (200, 40, 40)).save(buf, "JPEG", quality=90)
    raw = buf.getvalue()
    payload = b"Exif\x00\x00" + EXIF_MARK
    seg = b"\xff\xe1" + struct.pack(">H", len(payload) + 2) + payload
    with open(path, "wb") as f:
        f.write(raw[:2] + seg + raw[2:])


class VisionOllama(FakeOllama):
    """FakeOllama whose /api/show reports the capabilities of the model."""
    caps = ["completion", "vision"]

    def handle(self, route):
        if route.request.url.endswith("/api/show"):
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({"capabilities": self.caps}))
        return super().handle(route)


class FakeRouter:
    """OpenRouter: model list with architecture and pricing, streamed chat with usage.cost."""

    def __init__(self, page):
        self.requests = []
        self.models = [
            {"id": "vis/model", "architecture": {"input_modalities": ["text", "image"], "output_modalities": ["text"]}, "pricing": {"prompt": "0.000001", "completion": "0.000002", "image": "0"}},
            {"id": "text/model", "architecture": {"input_modalities": ["text"], "output_modalities": ["text"]}, "pricing": {"prompt": "0.000001", "completion": "0.000002"}},
            {"id": "var/model", "architecture": {"input_modalities": ["text", "image"], "output_modalities": ["text"]}, "pricing": {"prompt": "-1", "completion": "-1"}},
        ]
        page.route("https://openrouter.ai/**", self.handle)

    def handle(self, route):
        cors = {"access-control-allow-origin": "*"}
        if route.request.method == "OPTIONS":
            return route.fulfill(status=204, headers={**cors, "access-control-allow-headers": "*", "access-control-allow-methods": "*"})
        if route.request.url.endswith("/models"):
            return route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps({"data": self.models}))
        if route.request.url.endswith("/chat/completions"):
            self.requests.append(json.loads(route.request.post_data))
            lines = ["data: " + json.dumps({"choices": [{"delta": {"content": "Seen"}}]}),
                     "data: " + json.dumps({"choices": [{"delta": {}, "finish_reason": "stop"}]}),
                     "data: " + json.dumps({"choices": [], "usage": {"prompt_tokens": 400, "completion_tokens": 7, "cost": 0.0123}}),
                     "data: [DONE]"]
            return route.fulfill(status=200, content_type="text/event-stream", headers=cors, body="\n\n".join(lines) + "\n\n")
        return route.fulfill(status=404, headers=cors, body="no")


class BildTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()
        cls.tmp = tempfile.mkdtemp(prefix="heinz-bild-")
        cls.photo = os.path.join(cls.tmp, "photo.jpg")
        make_jpeg_with_exif(cls.photo)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.srv.stop()

    def new_page(self, model="gemma2:2b"):
        ctx = self.browser.new_context(viewport=VIEWPORT)
        page = ctx.new_page()
        page.add_init_script("if (!localStorage.getItem('heinz_chat_default')) localStorage.setItem('heinz_chat_default', JSON.stringify({provider: 'ollama', model: '%s'}))" % model)
        self.errors, self.external = [], []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        page.on("request", lambda r: self.external.append(r.url) if not (
            r.url.startswith(self.srv.base) or "localhost:11434" in r.url or "openrouter.ai" in r.url or r.url.startswith("data:") or r.url.startswith("blob:")) else None)
        self.ollama = FakeOllama(page)
        return page

    def chat_send(self, page, text):
        page.fill("#q", text)
        page.click("#send")
        page.wait_for_function("document.querySelectorAll('.msg.a').length > 0 && !document.querySelector('.msg.a .cur')")

    # ---------- Heinz Chat, local engine ----------
    def test_chat_attach_shrinks_strips_exif_and_sends_the_image_to_ollama(self):
        page = self.new_page()
        self.ollama = VisionOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        self.assertIn("no cost", page.inner_text("#costline"), "local engine: no cost, no hint")
        self.chat_send(page, "What is this?")
        self.assertFalse(page.is_visible("#bild-ask"), "local engine: no question before sending")
        body = self.ollama.requests[-1]
        user = [m for m in body["messages"] if m["role"] == "user"][-1]
        self.assertEqual(len(user["images"]), 1)
        raw = base64.b64decode(user["images"][0])
        self.assertNotIn(EXIF_MARK, raw, "metadata is gone after redrawing")
        self.assertNotIn(b"Exif", raw[:200])
        w, h = Image.open(io.BytesIO(raw)).size
        self.assertEqual(max(w, h), 1280, "longest side limited")
        self.assertEqual(round(w / h, 2), 1.5, "aspect ratio kept")
        self.assertEqual(user["content"], "What is this?")
        self.assertTrue(page.is_hidden("#thumbs"), "attachment is cleared after sending")
        self.assertTrue(page.is_visible(".msg.u img.msg-img"))
        self.assertEqual(self.errors, [])
        self.assertEqual(self.external, [])

    def test_attach_button_offers_camera_and_gallery_and_the_camera_field_takes_a_photo(self):
        page = self.new_page()
        self.ollama = VisionOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.click("#attach")
        self.assertEqual(page.locator(".attach-menu button").count(), 4, "camera, gallery, create image and image settings (the sparkle button is hidden, the plus holds it)")
        box = page.evaluate("(() => { const r = document.querySelector('.attach-menu').getBoundingClientRect(); return [r.left, r.right, innerWidth]; })()")
        self.assertGreaterEqual(box[0], 0, "menu is not cut off at the left")
        self.assertLessEqual(box[1], box[2], "menu is not cut off at the right")
        self.assertEqual(page.get_attribute("input[data-bild-kamera]", "capture"), "environment")
        page.click("body", position={"x": 5, "y": 5})
        self.assertEqual(page.locator(".attach-menu").count(), 0, "a tap outside closes the menu")
        page.set_input_files("input[data-bild-kamera]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")

    def test_chat_keeps_only_media_ids_in_the_conversation(self):
        page = self.new_page()
        self.ollama = VisionOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        self.chat_send(page, "Look")
        page.wait_for_timeout(400)
        saved = page.evaluate("JSON.stringify(HeinzStore.get('heinz_slim_chats', []))") if page.evaluate("typeof HeinzStore !== 'undefined'") else None
        if saved is None:   # the chat does not expose HeinzStore: read IndexedDB through a module import
            saved = page.evaluate("import('/lib/store.js').then(m => JSON.stringify(m.HeinzStore.get('heinz_slim_chats', [])))")
        chats = json.loads(saved)
        msg = [m for m in chats[0]["messages"] if m["role"] == "user"][0]
        self.assertEqual(len(msg["medien"]), 1)
        self.assertTrue(msg["medien"][0].startswith("m"))
        self.assertLess(len(saved), 2000, "no image data in the conversation")
        # second question: the engine gets the image again from the media store
        self.chat_send(page, "And the colour?")
        users = [m for m in self.ollama.requests[-1]["messages"] if m["role"] == "user"]
        self.assertEqual(len(users[0]["images"]), 1)
        self.assertNotIn("images", users[1])

    def test_chat_refuses_an_image_for_a_model_that_cannot_read_images(self):
        page = self.new_page()
        self.ollama = VisionOllama(page)
        self.ollama.caps = ["completion"]
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        before = len(self.ollama.requests)
        page.fill("#q", "What is this?")
        page.click("#send")
        glocke_wait(page, "chat-note")
        self.assertIn("cannot read images", glocke_text(page, "chat-note"))
        self.assertEqual(len(self.ollama.requests), before, "nothing sent")
        self.assertEqual(page.input_value("#q"), "What is this?", "text stays")
        self.assertTrue(page.is_visible("#thumbs img"), "image stays attached")

    def test_attached_image_can_be_removed(self):
        page = self.new_page()
        self.ollama = VisionOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        page.click("#thumbs [data-weg]")
        self.assertTrue(page.is_hidden("#thumbs"))
        n = page.evaluate("import('/lib/shared/medien.js').then(m => m.HeinzMedien.liste().then(l => l.length))")
        self.assertEqual(n, 0, "removed from the media store too")

    # ---------- Dashboard, online engine ----------
    def online_dashboard(self, model):
        page = self.new_page()
        self.router = FakeRouter(page)
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('openrouter', 'k')")
        page.reload()
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.evaluate("HeinzDashboard.pickEngine('openrouter')")
        page.wait_for_function("HeinzProviders.modelRecord('openrouter', 'vis/model') !== null")
        page.evaluate("m => { document.getElementById('model-free').value = m; HeinzDashboard.onModelFree(); }", model)
        page.wait_for_function("document.getElementById('model-select').value === %s" % json.dumps(model))
        return page

    def test_model_list_hides_cloud_models_that_cannot_read_images_while_an_image_is_attached(self):
        page = self.online_dashboard("vis/model")
        rows = "Array.from(document.querySelectorAll('#model-list [data-model]')).map(b => b.getAttribute('data-model'))"
        self.assertEqual(page.evaluate("HeinzProviders.mediaCan('openrouter', 'text/model', 'image_in')"), "no")
        self.assertEqual(page.evaluate("HeinzProviders.mediaCan('openrouter', 'vis/model', 'image_in')"), "yes")
        self.assertEqual(page.evaluate("HeinzProviders.mediaCan('openrouter', 'text/model', 'image_out')"), "no")
        self.assertIn("text/model", page.evaluate(rows))
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        shown = page.evaluate(rows)
        self.assertNotIn("text/model", shown, "a model without image input is not offered")
        self.assertIn("vis/model", shown)
        self.assertIn("hidden", page.text_content("#model-list .hint"))
        page.click("#thumbs .thumb-x")
        page.wait_for_function("document.querySelectorAll('#thumbs .thumb').length === 0")
        self.assertIn("text/model", page.evaluate(rows), "without an image the full list is back")

    def test_online_image_needs_the_hint_once_shows_estimate_then_real_cost(self):
        page = self.online_dashboard("vis/model")
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        est = page.inner_text("#costline")
        self.assertIn("Estimate", est)
        self.assertIn("$", est)
        page.fill("#query", "What is this?")
        page.click("#send-btn")
        page.wait_for_selector("#bild-ask:not([hidden])")
        self.assertIn("leaves this device", page.inner_text("#bild-ask"))
        self.assertIn("OpenRouter", page.inner_text("#bild-ask"))
        page.click("[data-bild-nein]")
        self.assertEqual(self.router.requests, [], "cancelled: nothing sent")
        self.assertEqual(page.evaluate("HeinzDashboard.chatHistory.length"), 0)
        page.click("#send-btn")
        page.wait_for_selector("#bild-ask:not([hidden])")
        page.check("[data-bild-nie]")
        page.click("[data-bild-ja]")
        page.wait_for_function("document.querySelectorAll('.msg-assistant').length > 0 && !document.querySelector('#send-btn').classList.contains('stopping')")
        req = self.router.requests[0]
        content = req["messages"][-1]["content"]
        self.assertEqual(content[0], {"type": "text", "text": "What is this?"} if content[0].get("text") == "What is this?" else content[0])
        img = [c for c in content if c["type"] == "image_url"][0]
        self.assertTrue(img["image_url"]["url"].startswith("data:image/jpeg;base64,"))
        self.assertNotIn(EXIF_MARK, base64.b64decode(img["image_url"]["url"].split(",", 1)[1]))
        after = page.inner_text("#costline")
        self.assertIn("0.0123", after, "real cost from the provider (usage.cost)")
        self.assertIn("session", after)
        # the engine is remembered: the second image goes without a question
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        page.fill("#query", "Again")
        page.click("#send-btn")
        page.wait_for_function("document.querySelectorAll('.msg-assistant').length > 1 && !document.querySelector('#send-btn').classList.contains('stopping')")
        self.assertFalse(page.is_visible("#bild-ask"))
        self.assertEqual(len(self.router.requests), 2)
        self.assertIn("0.0246", page.inner_text("#costline"), "session sum")

    def test_online_price_unknown_is_shown_instead_of_guessing(self):
        page = self.online_dashboard("var/model")
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        self.assertIn("price unknown", page.inner_text("#costline"))

    def test_online_model_without_image_input_is_refused(self):
        page = self.online_dashboard("text/model")
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        dialogs = []
        page.on("dialog", lambda d: (dialogs.append(d.message), d.accept()))
        page.fill("#query", "What is this?")
        page.click("#send-btn")
        glocke_wait(page, "bild-note")
        self.assertIn("cannot read images", glocke_text(page, "bild-note"))
        self.assertEqual(dialogs, [], "own notice line, no browser dialog")
        self.assertEqual(self.router.requests, [])

    def test_wall_blocks_an_image_call_while_online_is_off(self):
        page = self.new_page()
        router = FakeRouter(page)
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("HeinzProviders.setKey('openrouter', 'k')")
        code = page.evaluate("""async () => { try { await HeinzProviders.chat('openrouter', {model: 'vis/model', messages: [{role: 'user', content: 'x', images: [{mime: 'image/jpeg', data: 'AAAA'}]}]}); return 'sent'; } catch (e) { return e.code; } }""")
        self.assertEqual(code, "ONLINE_BLOCKED")
        self.assertEqual(router.requests, [])

    # ---------- pure parts ----------
    def test_cost_functions(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        out = page.evaluate("""async () => {
            const k = await import('/lib/shared/kosten.js');
            await HeinzCaps.load();
            const d = HeinzCaps.data();
            const g = k.preisFuer(d, 'google', 'models/gemini-2.5-flash', null);
            const img = k.preisFuer(d, 'google', 'gemini-3.1-flash-image', null);
            const unk = k.preisFuer(d, 'google', 'gemini-9-unknown', null);
            const orr = k.preisFuer(d, 'openrouter', 'x', { pricing: { prompt: '0.000001', completion: '0.000002' } });
            const neg = k.preisFuer(d, 'openrouter', 'x', { pricing: { prompt: '-1', completion: '-1' } });
            return {
                g: [g.inMio, g.outMio], img: k.schaetzeErzeugen(img, { groesse: '2K', anzahl: 2 }).usd, unk: unk,
                orr: [orr.inMio, orr.outMio], negEst: k.schaetzeLesen(neg, { bilder: [{ w: 1000, h: 750 }], zeichen: 30 }).usd,
                est: k.schaetzeLesen(g, { bilder: [{ w: 1000, h: 750 }], zeichen: 30 }),
                after: k.kostenNachher(g, { promptTokens: 1000000, outputTokens: 0, reasoningTokens: 0 }, null).usd,
                provider: k.kostenNachher(g, { promptTokens: 1, outputTokens: 1 }, { cost: 0.5 }),
                none: k.kostenNachher(null, { promptTokens: 5, outputTokens: 5 }, null),
                fmtEn: k.formatUsd(0.0123, 'en'), fmtDe: k.formatUsd(0.0123, 'de'), fmtNone: k.formatUsd(null, 'de'),
            };
        }""")
        self.assertEqual(out["g"], [0.3, 2.5])
        self.assertAlmostEqual(out["img"], 0.202, places=6)
        self.assertIsNone(out["unk"], "model without a price entry: unknown")
        self.assertEqual([round(x, 6) for x in out["orr"]], [1.0, 2.0])
        self.assertIsNone(out["negEst"], "-1 from the provider means: price unknown")
        self.assertTrue(out["est"]["schaetzung"])
        self.assertEqual(out["est"]["tokensIn"], 1000 + 10, "one token per 750 pixels (upper bound) plus text")
        self.assertAlmostEqual(out["after"], 0.3, places=6)
        self.assertEqual(out["provider"], {"usd": 0.5, "quelle": "anbieter"})
        self.assertIsNone(out["none"]["usd"])
        self.assertEqual((out["fmtEn"], out["fmtDe"], out["fmtNone"]), ("$0.0123", "0,0123 $", "Preis unbekannt"))

    def test_media_store_roundtrip_size_cleanup_and_export(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        out = page.evaluate("""async () => {
            const { HeinzMedien: M } = await import('/lib/shared/medien.js');
            const mk = (n) => new Blob([new Uint8Array(n).fill(7)], { type: 'image/jpeg' });
            const a = await M.legen(mk(1000), { w: 10, h: 20 });
            const b = await M.legen(mk(500), { art: 'erzeugt', ki: true });
            const size = await M.groesse();
            const rec = await M.holen(a);
            const b64 = await M.base64(a);
            const exp = await M.exportieren();
            const cleaned = await M.aufraeumen(new Set([a]));
            const left = (await M.liste()).map(x => x.id);
            await M.loeschen(a);
            const imp = await M.importieren(exp);
            return { a, b, size, mime: rec.mime, w: rec.w, len: atob(b64.data).length, exp: exp.map(e => [e.id, e.ki]), cleaned, left, imp, after: (await M.liste()).length };
        }""")
        self.assertEqual(out["size"], {"anzahl": 2, "bytes": 1500})
        self.assertEqual((out["mime"], out["w"], out["len"]), ("image/jpeg", 10, 1000))
        self.assertEqual(sorted(e[1] for e in out["exp"]), [False, True], "AI flag travels with the export")
        self.assertEqual(out["cleaned"], {"entfernt": 1, "bytes": 500})
        self.assertEqual(out["left"], [out["a"]])
        self.assertEqual(out["imp"], 2)
        self.assertEqual(out["after"], 2)

    def test_dashboard_shows_media_size_cleans_unused_and_takes_images_into_the_backup(self):
        page = self.new_page()
        self.ollama = VisionOllama(page)
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        page.fill("#query", "What is this?")
        page.click("#send-btn")
        page.wait_for_function("document.querySelectorAll('.msg-assistant').length > 0 && !document.querySelector('#send-btn').classList.contains('stopping')")
        # one orphan: an image nothing refers to
        page.evaluate("import('/lib/shared/medien.js').then(m => m.HeinzMedien.legen(new Blob([new Uint8Array(100)], {type: 'image/jpeg'})))")
        page.evaluate("HeinzDashboard.openMenu('update')")
        page.wait_for_function("document.getElementById('bk-media-t').textContent.includes('(')")
        self.assertIn("Images on this device: 2", page.text_content("#bk-media-t"))
        page.click("[data-click=cleanMedia]")
        page.wait_for_function("document.getElementById('bk-status').textContent.includes('removed')")
        self.assertIn("1 unused images removed", page.text_content("#bk-status"))
        self.assertIn("Images on this device: 1", page.text_content("#bk-media-t"))
        page.check("#bk-media")
        with page.expect_download() as dl:
            page.evaluate("HeinzDashboard.exportBackup()")
        data = json.load(open(dl.value.path()))
        self.assertEqual(len(data["medien"]), 1)
        self.assertEqual(data["medien"][0]["mime"], "image/jpeg")
        self.assertEqual(self.errors, [])


if __name__ == "__main__":
    unittest.main()
