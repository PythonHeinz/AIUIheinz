"""Bild erzeugen (Strang AIUIheinz-Bild, Schritt 3): Playwright mit simulierten Anbietern.
Nur simuliert: echte Bildmodelle, echte Kosten und Wasserzeichen laufen nur am Handy (docs/HANDYTEST.md).
"""
import base64, io, json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from test_pages import FakeOllama, VIEWPORT
from test_bild import make_jpeg_with_exif
from playwright.sync_api import sync_playwright
from PIL import Image

_buf = io.BytesIO()
Image.new("RGB", (64, 48), (10, 120, 200)).save(_buf, "PNG")
PNG_B64 = base64.b64encode(_buf.getvalue()).decode()


class FakeImageRouter:
    """OpenRouter: Bildmodellliste, Images-API mit usage.cost, Chatmodellliste ohne Bildausgabe."""

    def __init__(self, page):
        self.images = []
        page.route("https://openrouter.ai/**", self.handle)

    def handle(self, route):
        cors = {"access-control-allow-origin": "*"}
        url = route.request.url
        if route.request.method == "OPTIONS":
            return route.fulfill(status=204, headers={**cors, "access-control-allow-headers": "*", "access-control-allow-methods": "*"})
        if url.endswith("/images/models"):
            return route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps({"data": [{"id": "img/maker"}, {"id": "img/other"}]}))
        if url.endswith("/models"):
            return route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps({"data": [
                {"id": "text/model", "architecture": {"input_modalities": ["text"], "output_modalities": ["text"]}}]}))
        if url.endswith("/images"):
            self.images.append(json.loads(route.request.post_data))
            return route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps(
                {"created": 1, "data": [{"b64_json": PNG_B64, "media_type": "image/png"}], "usage": {"cost": 0.0421}}))
        return route.fulfill(status=404, headers=cors, body="no")


class ErzeugenTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.srv.stop()

    def new_page(self):
        ctx = self.browser.new_context(viewport=VIEWPORT)
        page = ctx.new_page()
        page.add_init_script("if (!localStorage.getItem('heinz_chat_default')) localStorage.setItem('heinz_chat_default', JSON.stringify({provider: 'ollama', model: 'gemma2:2b'}))")
        self.errors = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.ollama = FakeOllama(page)
        self.router = FakeImageRouter(page)
        return page

    def go_chat(self, online):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        if online:
            page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('openrouter', 'k')")
            page.reload()
            page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        return page

    def tap_gen(self, page):
        """Funken-Knopf antippen. Im Dashboard ist er unsichtbar (das Plus-Menü löst ihn aus), dort geht nur das Ereignis."""
        if page.locator(".gen-knopf").is_visible():
            page.click(".gen-knopf")
        else:
            page.dispatch_event(".gen-knopf", "click")

    def open_panel(self, page):
        """Funken-Knopf antippen; öffnet das Overlay nicht von selbst (Chat, verfügbar), dann langer Druck."""
        self.tap_gen(page)
        if not page.locator(".gen-panel").is_visible():
            if page.locator(".gen-knopf").is_visible():
                box = page.locator(".gen-knopf").bounding_box()
                page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
                page.mouse.down(); page.wait_for_timeout(700); page.mouse.up()
            else:
                page.dispatch_event(".gen-knopf", "pointerdown"); page.wait_for_timeout(700); page.dispatch_event(".gen-knopf", "pointerup"); page.dispatch_event(".gen-knopf", "click")   # wie im Browser: dem langen Druck folgt ein Klick
        page.wait_for_selector(".gen-panel", state="visible")

    def close_panel(self, page):
        if page.locator(".gen-panel").is_visible():
            page.click(".gen-x")   # das × schließt nur das Overlay, der Bildmodus bleibt
            page.wait_for_selector(".gen-panel", state="hidden")

    # ---------- Chat ----------
    def test_chat_panel_is_grey_without_an_assignment_from_the_dashboard(self):
        page = self.go_chat(online=True)
        self.open_panel(page)
        self.assertIn("dashboard", page.inner_text(".gen-off"))
        self.assertEqual(page.locator("#gen-engine").count(), 0, "the chat does not choose the engine")
        self.assertFalse(page.evaluate("document.querySelector('.gen-knopf').classList.contains('on')"), "unavailable: image mode does not switch on")
        self.close_panel(page)
        self.assertEqual(self.router.images, [])

    def test_panel_is_grey_with_a_reason_and_nothing_is_sent_while_online_is_off(self):
        page = self.go_chat(online=False)
        page.evaluate("localStorage.setItem('heinz_zuordnung', JSON.stringify({ chatBild: { provider: 'openrouter', model: 'img/maker' } }))")
        self.open_panel(page)
        self.assertIn("Allow online", page.inner_text(".gen-off"))
        self.assertTrue(page.evaluate("document.querySelector('.gen-panel').classList.contains('gen-grau')"))
        self.assertFalse(page.evaluate("document.querySelector('.gen-knopf').classList.contains('on')"), "unavailable: image mode does not switch on")
        self.close_panel(page)
        self.assertTrue(page.evaluate("document.querySelector('.gen-knopf').classList.contains('gen-aus')"), "the button is grey")
        self.assertEqual(self.router.images, [])
        self.assertEqual(self.errors, [])

    def test_the_chat_uses_the_engine_assigned_in_the_dashboard_and_the_result_is_marked_and_saved(self):
        page = self.go_chat(online=True)
        page.evaluate("localStorage.setItem('heinz_zuordnung', JSON.stringify({ chatBild: { provider: 'openrouter', model: 'img/maker' } }))")
        self.open_panel(page)
        self.assertIn("img/maker", page.inner_text(".gen-fix"))
        self.assertEqual(page.locator("#gen-engine, #gen-model").count(), 0, "engine and model are fixed in the chat")
        page.select_option("#gen-aspect", "16:9")
        self.assertIn("Estimate", page.inner_text(".gen-cost"))
        self.close_panel(page)
        page.fill("#q", "a blue cube")
        page.click("#send")
        page.wait_for_selector(".msg.a.ki .ki-badge", state="visible")
        self.assertEqual(self.router.images[-1]["model"], "img/maker")
        self.assertEqual(self.router.images[-1]["prompt"], "a blue cube")
        self.assertEqual(self.router.images[-1]["aspect_ratio"], "16:9")
        self.assertIn("AI-generated", page.inner_text(".ki-badge"))
        page.wait_for_function("document.querySelector('.msg.a.ki img').getAttribute('src')")
        self.assertIn("0.0421", page.inner_text(".ki-badge"), "actual cost from the provider, under the image")
        # Medienspeicher: ki true, art erzeugt; die Unterhaltung hält nur die ID
        rec = page.evaluate("import('/lib/shared/medien.js').then(m => m.HeinzMedien.liste())")
        self.assertEqual(len(rec), 1)
        self.assertTrue(rec[0]["ki"])
        self.assertEqual(rec[0]["art"], "erzeugt")
        saved = page.evaluate("import('/lib/store.js').then(m => JSON.stringify(m.HeinzStore.get('heinz_slim_chats', [])))")
        self.assertLess(len(saved), 2500, "no image data in the conversation")
        msgs = json.loads(saved)[0]["messages"]
        self.assertTrue(msgs[0].get("gen"))
        self.assertTrue(msgs[1]["ki"] and len(msgs[1]["medien"]) == 1)
        self.assertEqual(self.errors, [])

    def test_a_normal_message_after_an_image_sends_the_job_and_a_text_note_but_never_the_image(self):
        page = self.go_chat(online=True)
        page.evaluate("localStorage.setItem('heinz_zuordnung', JSON.stringify({ chatBild: { provider: 'openrouter', model: 'img/maker' } }))")
        self.open_panel(page)
        self.close_panel(page)
        page.fill("#q", "a blue cube")
        page.click("#send")
        page.wait_for_selector(".msg.a.ki .ki-badge", state="visible")
        self.tap_gen(page)                              # Bildmodus aus
        page.fill("#q", "Thanks")
        page.click("#send")
        page.wait_for_function("document.querySelectorAll('.msg.a').length > 1 && !document.querySelector('.msg.a .cur')")
        msgs = self.ollama.requests[-1]["messages"]
        users = [m["content"] for m in msgs if m["role"] == "user"]
        self.assertEqual(users, ["a blue cube", "Thanks"], "the model knows what was asked for")
        self.assertTrue(any(m["role"] == "assistant" and "Image generated" in m["content"] for m in msgs), "a text note stands for the image")
        self.assertTrue(all("images" not in m for m in msgs), "the image itself never goes to the chat model")

    def test_an_image_job_carries_the_text_of_the_conversation_so_that_this_diagram_is_clear(self):
        page = self.go_chat(online=True)
        page.evaluate("localStorage.setItem('heinz_zuordnung', JSON.stringify({ chatBild: { provider: 'openrouter', model: 'img/maker' } }))")
        page.fill("#q", "Draw an ASCII process diagram of the repair")
        page.click("#send")
        page.wait_for_function("document.querySelectorAll('.msg.a').length >= 1 && !document.querySelector('.msg.a .cur')")
        self.open_panel(page)
        self.close_panel(page)
        page.fill("#q", "A picture of this diagram in modern style")
        page.click("#send")
        page.wait_for_selector(".msg.a.ki .ki-badge", state="visible")
        prompt = self.router.images[-1]["prompt"]
        self.assertIn("Draw an ASCII process diagram of the repair", prompt, "the earlier user text is context")
        self.assertIn("Assistant:", prompt)
        self.assertTrue(prompt.rstrip().endswith("Request: A picture of this diagram in modern style"), prompt)
        self.assertIn("with conversation", page.inner_text(".msg.a.ki .ki-badge"), "the note under the image says the conversation went along")
        self.assertEqual(self.errors, [])

    def test_job_context_prefers_the_newest_text_skips_earlier_jobs_and_images_and_respects_the_limit(self):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        r = page.evaluate("""import('/lib/shared/erzeugen.js').then(m => {
            const v = [{ role: 'user', content: 'old question' }, { role: 'user', content: 'a cat', gen: true }, { role: 'assistant', content: '', ki: true, medien: ['x'] },
                       { role: 'assistant', content: 'A'.repeat(500) }];
            return { none: m.bildAuftrag('draw a cat', [], 'en', 3000), jobsOnly: m.bildAuftrag('x', [v[1], v[2]], 'en', 3000), full: m.bildAuftrag('draw', v, 'de', 3000),
                     cut: m.bildAuftrag('draw', [{ role: 'assistant', content: 'B'.repeat(5000) }], 'en', 300) };
        })""")
        self.assertEqual(r["none"], {"prompt": "draw a cat", "n": 0})
        self.assertEqual(r["jobsOnly"]["n"], 0, "earlier image jobs and images are no context")
        self.assertEqual(r["full"]["n"], 2)
        self.assertIn("Assistent:", r["full"]["prompt"]); self.assertIn("Auftrag: draw", r["full"]["prompt"])
        self.assertLessEqual(r["cut"]["prompt"].count("B"), 300, "the newest message is cut to the limit")

    def test_chat_overlay_has_aspect_and_count_and_a_change_stays_in_the_chat(self):
        page = self.go_chat(online=True)
        page.evaluate("localStorage.setItem('heinz_zuordnung', JSON.stringify({ chatBild: { provider: 'openrouter', model: 'img/maker', aspect: '1:1', n: 1 } }))")
        self.open_panel(page)
        self.assertTrue(page.is_visible("#gen-aspect") and page.is_visible("#gen-n"), "format and count can be set in the Chat")
        page.select_option("#gen-aspect", "16:9")
        self.assertEqual(page.evaluate("JSON.parse(localStorage.getItem('heinz_zuordnung')).chatBild.aspect"), "1:1", "the assigned value stays")
        self.assertEqual(self.errors, [])

    def test_tapping_a_generated_image_opens_it_fullscreen_with_save_and_share_and_closes_again(self):
        page = self.go_chat(online=True)
        page.evaluate("localStorage.setItem('heinz_zuordnung', JSON.stringify({ chatBild: { provider: 'openrouter', model: 'img/maker' } }))")
        self.open_panel(page)
        self.close_panel(page)
        page.fill("#q", "a blue cube")
        page.click("#send")
        page.wait_for_selector(".msg.a.ki .msg-img[src]", state="visible")
        self.assertTrue(page.locator(".vb").count() == 0 or not page.is_visible(".vb"))
        page.click(".msg.a.ki .msg-img")
        page.wait_for_selector(".vb", state="visible")
        self.assertTrue(page.evaluate("document.querySelector('.vb-bild').src.startsWith('blob:')"))
        with page.expect_download() as d:
            page.click(".vb [data-vb=speichern]")
        self.assertTrue(d.value.suggested_filename.startswith("heinz-bild-"))
        page.click(".vb-x")
        self.assertFalse(page.is_visible(".vb"))
        self.assertEqual(self.errors, [])

    # ---------- Dashboard ----------
    def test_dashboard_creates_an_image_with_the_label_and_exports_the_line(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('openrouter', 'k')")
        page.reload()
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        self.open_panel(page)
        page.select_option("#gen-engine", "openrouter")
        page.wait_for_selector("#gen-model", state="attached")
        models = page.evaluate("Array.from(document.querySelectorAll('#gen-model option')).map(o => o.value)")
        self.assertEqual(models, ["img/maker", "img/other"], "chat models without image output are not offered")
        page.select_option("#gen-model", "img/other")
        saved = json.loads(page.evaluate("localStorage.getItem('heinz_gen')"))
        self.assertEqual((saved["provider"], saved["model"]), ("openrouter", "img/other"), "the dashboard choice is the assignment for the chat")
        self.close_panel(page)
        page.fill("#query", "a blue cube")
        page.click("#send-btn")
        page.wait_for_selector(".msg-assistant.ki .ki-badge", state="visible")
        self.assertEqual(len(self.router.images), 1)
        self.assertIn("AI-generated", page.inner_text(".msg-assistant.ki .ki-badge"))
        hist = page.evaluate("HeinzDashboard.state ? JSON.stringify(HeinzDashboard.state.chatHistory) : null")
        if hist:
            self.assertIn('"ki":true', hist)
        self.assertEqual(self.errors, [])

    def test_custom_engine_pointing_at_google_uses_the_native_route_and_lists_only_image_models(self):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        cors = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
        sent = []

        def google(route):
            if route.request.method == "OPTIONS":
                return route.fulfill(status=204, headers=cors)
            if route.request.url.endswith("/openai/models"):
                return route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps(
                    {"data": [{"id": "models/gemini-3.1-flash-image"}, {"id": "models/gemini-3.8-flash"}]}))
            if ":generateContent" in route.request.url:
                sent.append((route.request.url, route.request.headers.get("x-goog-api-key"), json.loads(route.request.post_data)))
                return route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps(
                    {"candidates": [{"content": {"parts": [{"inlineData": {"mimeType": "image/png", "data": PNG_B64}}]}}]}))
            return route.fulfill(status=404, headers=cors, body="no")
        page.route("https://generativelanguage.googleapis.com/**", google)
        page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setCustomUrl('https://generativelanguage.googleapis.com/v1beta/openai'); HeinzProviders.setKey('custom', 'AIza-x')")
        lst = page.evaluate("HeinzProviders.imageModels('custom')")
        self.assertEqual(lst, {"models": ["models/gemini-3.1-flash-image"], "verified": True}, "the text model is not offered")
        out = page.evaluate("HeinzProviders.generate('custom', { model: 'models/gemini-3.1-flash-image', prompt: 'a cube', aspect: '1:1' }).then(r => r.images.length)")
        self.assertEqual(out, 1)
        url, key, body = sent[-1]
        self.assertIn("/v1beta/models/gemini-3.1-flash-image:generateContent", url)
        self.assertNotIn("/openai", url)
        self.assertEqual(key, "AIza-x")
        self.assertEqual(body["generationConfig"]["imageConfig"], {"aspectRatio": "1:1"})
        page.evaluate("HeinzProviders.generate('custom', { model: 'models/gemini-3.1-flash-image', prompt: 'a cube', aspect: '16:9', size: '2K' })")
        self.assertEqual(sent[-1][2]["generationConfig"]["imageConfig"], {"aspectRatio": "16:9", "imageSize": "2K"}, "resolution goes to Google as imageSize")

    def test_image_plus_instruction_edits_with_google_and_is_refused_by_other_engines(self):
        photo = os.path.join(__import__("tempfile").mkdtemp(), "foto.jpg"); make_jpeg_with_exif(photo, (400, 300))
        page = self.go_chat(online=True)
        cors = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
        sent = []

        def google(route):
            if route.request.method == "OPTIONS":
                return route.fulfill(status=204, headers=cors)
            if route.request.url.endswith("/openai/models"):
                return route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps({"data": [{"id": "models/gemini-3.1-flash-image"}]}))
            if ":generateContent" in route.request.url:
                sent.append(json.loads(route.request.post_data))
                return route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps(
                    {"candidates": [{"content": {"parts": [{"inlineData": {"mimeType": "image/png", "data": PNG_B64}}]}}]}))
            return route.fulfill(status=404, headers=cors, body="no")
        page.route("https://generativelanguage.googleapis.com/**", google)
        page.evaluate("""() => { const P = HeinzProviders; P.setOnlineAllowed(true); P.setCustomUrl('https://generativelanguage.googleapis.com/v1beta/openai'); P.setKey('custom', 'AIza-x');
            localStorage.setItem('heinz_zuordnung', JSON.stringify({ chatBild: { provider: 'custom', model: 'models/gemini-3.1-flash-image' } })); }""")
        page.reload(); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        self.tap_gen(page)                                   # Bildmodus an
        page.set_input_files("input[data-bild-input]", photo)
        page.wait_for_selector("#thumbs img", state="visible")
        page.fill("#q", "make it black and white")
        page.click("#send")
        page.click("[data-bild-ja]")                              # das Foto verlässt das Gerät: Hinweis bestätigen
        page.wait_for_selector(".msg.a.ki .msg-img[src]", state="visible", timeout=20000)
        parts = sent[-1]["contents"][0]["parts"]
        self.assertTrue(parts[0].get("inlineData", {}).get("data"), "the photo goes along as input")
        self.assertEqual(parts[-1], {"text": "make it black and white"})
        self.assertEqual(page.locator(".msg.u .msg-img").count(), 1, "the original shows in the job message")
        self.assertFalse(page.is_visible("#thumbs img"), "the attachment strip is empty again")
        # normal message after it: the chat model never gets an image
        self.tap_gen(page)
        page.fill("#q", "Thanks"); page.click("#send")
        page.wait_for_function("document.querySelectorAll('.msg.a').length > 1 && !document.querySelector('.msg.a .cur')", timeout=20000)
        self.assertTrue(all("images" not in m for m in self.ollama.requests[-1]["messages"]), "no image for the chat model")
        # engines without a template image input (local Ollama) refuse with a clear code; Google, OpenRouter, WaveSpeed edit models take it
        err = page.evaluate("HeinzProviders.generate('ollama', { model: 'img/maker', prompt: 'x', images: [{ mime: 'image/png', data: 'AA==' }] }).then(() => 'ok', e => e.code)")
        self.assertEqual(err, "EDIT_UNSUPPORTED")
        self.assertEqual(self.errors, [])

    def test_the_image_panel_says_whether_the_model_can_use_a_template_image(self):
        page = self.go_chat(online=True)
        page.evaluate("""() => { const P = HeinzProviders; P.setOnlineAllowed(true); P.setKey('openrouter', 'k'); P.setKey('wavespeed', 'k'); }""")
        # panel texts for the three cases come from the provider's editSupport; checked on the panel helper through the provider
        r = page.evaluate("""() => { const P = HeinzProviders; return [P.editSupport('wavespeed', 'moss'), P.editSupport('wavespeed', 'google/nano-banana-2.1/edit'), P.editSupport('openrouter', 'some/unknown-image-model'), P.editSupport('ollama', 'x')]; }""")
        self.assertEqual(r, ["no", "yes", "unknown", "no"])

    def test_dashboard_plus_menu_holds_image_creation_and_the_plus_turns_into_an_x_while_the_mode_is_on(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        self.assertFalse(page.is_visible("#prompt-wrap .gen-knopf"), "the sparkle button is out of the input row")
        self.assertTrue(page.evaluate("!!(document.querySelector('#attach').compareDocumentPosition(document.getElementById('query')) & Node.DOCUMENT_POSITION_FOLLOWING)"), "the plus sits left of the text field")
        page.click("#attach")
        self.assertEqual(page.locator(".attach-menu button").count(), 4, "camera, gallery, create image, image settings")
        self.assertIn("Create image", page.inner_text(".attach-menu"))
        page.evaluate("window.__gen = 0; document.querySelector('.gen-knopf').addEventListener('click', () => { window.__gen++; })")
        page.click(".attach-menu [data-bild-extra='0']")
        self.assertEqual(page.evaluate("window.__gen"), 1, "the menu entry triggers the sparkle button")
        self.assertEqual(page.locator(".attach-menu").count(), 0, "the menu closes after the choice")
        if page.locator(".gen-x").is_visible():
            page.click(".gen-x")
        page.evaluate("document.body.classList.add('gen-bild')")   # Bildmodus an (der Zustand selbst ist in den Tests oben geprüft)
        page.click("#attach")
        self.assertEqual(page.evaluate("window.__gen"), 2, "while the mode is on, the x ends it")
        self.assertEqual(page.locator(".attach-menu").count(), 0, "and does not open the menu")
        page.evaluate("document.body.classList.remove('gen-bild')")
        page.click("#attach")
        page.click(".attach-menu [data-bild-extra='1']")
        self.assertEqual(self.errors, [])

    def test_chat_plus_menu_holds_image_creation_and_settings_and_the_plus_becomes_an_x(self):
        page = self.go_chat(online=True)
        self.assertFalse(page.is_visible(".gen-knopf"), "the sparkle button is out of the input row")
        page.click("#attach")
        self.assertEqual(page.locator(".attach-menu button").count(), 4)
        page.evaluate("window.__gen = 0; document.querySelector('.gen-knopf').addEventListener('click', () => { window.__gen++; })")
        page.click(".attach-menu [data-bild-extra='0']")
        self.assertEqual(page.evaluate("window.__gen"), 1, "the entry triggers the sparkle button")
        if page.locator(".gen-x").is_visible():
            page.click(".gen-x")
        page.evaluate("document.body.classList.add('gen-bild')")
        page.click("#attach")
        self.assertEqual(page.evaluate("window.__gen"), 2, "while the mode is on, the x ends it")
        self.assertEqual(page.locator(".attach-menu").count(), 0)
        page.evaluate("document.body.classList.remove('gen-bild')")
        if page.locator(".gen-x").is_visible():
            page.click(".gen-x")
        page.click("#attach")
        page.click(".attach-menu [data-bild-extra='1']")
        page.wait_for_selector(".gen-panel", state="visible")
        self.assertEqual(self.errors, [])

    def test_price_list_knows_nano_banana_pro_by_its_second_name_and_the_size(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        r = page.evaluate("""import('/lib/shared/kosten.js').then(async k => {
            await HeinzCaps.load();
            const d = HeinzCaps.data();
            const a = k.preisFuer(d, 'google', 'models/nano-banana-pro-preview', null), b = k.preisFuer(d, 'google', 'models/gemini-3-pro-image-preview', null), c = k.preisFuer(d, 'custom', 'models/gemini-nano-banana-2.1', null);
            return { a: k.schaetzeErzeugen(a, { anzahl: 1, groesse: '1K' }).usd, a4: k.schaetzeErzeugen(a, { anzahl: 1, groesse: '4K' }).usd, b: k.schaetzeErzeugen(b, { anzahl: 2, groesse: '2K' }).usd, c: k.schaetzeErzeugen(c, { anzahl: 1, groesse: '1K' }).usd }; })""")
        self.assertEqual(r, {"a": 0.134, "a4": 0.24, "b": 0.268, "c": 0.0336})

    def test_engine_choice_stays_usable_in_the_grey_dashboard_panel_so_one_can_leave_an_engine_without_key(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.evaluate("HeinzProviders.setOnlineAllowed(true)")   # no key for OpenRouter
        self.open_panel(page)
        page.select_option("#gen-engine", "openrouter")
        self.assertEqual(page.locator("#gen-size").count(), 0, "resolution is offered for Google engines only")
        self.assertTrue(page.evaluate("document.querySelector('.gen-panel').classList.contains('gen-grau')"), "grey: key missing")
        self.assertEqual(page.evaluate("getComputedStyle(document.querySelector('.gen-eng')).pointerEvents"), "auto", "the engine field is not blocked")
        page.click(".gen-key")
        page.wait_for_selector("#engine-box.on, .pg.on[data-pg=engine]", state="attached")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.provider"), "openrouter", "jumped to the engine page of that engine")
        page.evaluate("HeinzDashboard.closeAll()")
        self.open_panel(page)
        page.evaluate("HeinzProviders.setKey('openrouter', 'k')")
        other = page.evaluate("[...document.querySelectorAll('#gen-engine option')].map(o => o.value).filter(v => v !== 'openrouter')[0]")
        page.select_option("#gen-engine", other)
        self.assertEqual(page.input_value("#gen-engine"), other)
        self.assertEqual(self.errors, [])

    def test_price_field_placeholder_and_estimate_show_the_list_price_for_a_google_model_on_a_custom_engine(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        cors = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}

        def google(route):
            if route.request.method == "OPTIONS":
                return route.fulfill(status=204, headers=cors)
            return route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps(
                {"data": [{"id": "models/gemini-3.1-flash-image"}], "models": [{"name": "models/gemini-3.1-flash-image", "supportedGenerationMethods": ["generateContent"]}]}))
        page.route("https://generativelanguage.googleapis.com/**", google)
        page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setCustomUrl('https://generativelanguage.googleapis.com/v1beta/openai'); HeinzProviders.setKey('custom', 'AIza-x')")
        page.reload()
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        self.open_panel(page)
        page.select_option("#gen-engine", "custom")
        page.wait_for_selector("#gen-model, #gen-model-free", state="attached")
        if page.locator("#gen-model-free").count():
            page.fill("#gen-model-free", "models/gemini-3.1-flash-image")
            page.dispatch_event("#gen-model-free", "change")
        self.assertEqual(page.get_attribute("#gen-preis", "placeholder"), "0.067")
        self.assertIn("0.0670", page.inner_text(".gen-cost"))
        self.assertIn("price list", page.inner_text(".gen-cost"))

    def test_a_disappeared_image_model_is_replaced_by_the_backup_and_the_bell_says_so(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        cors = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}

        def google(route):
            if route.request.method == "OPTIONS":
                return route.fulfill(status=204, headers=cors)
            return route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps(
                {"data": [{"id": "models/gemini-3.1-flash-image"}, {"id": "models/gemini-3-pro-image-preview"}],
                 "models": [{"name": "models/gemini-3.1-flash-image", "supportedGenerationMethods": ["generateContent"]},
                            {"name": "models/gemini-3-pro-image-preview", "supportedGenerationMethods": ["generateContent"]}]}))
        page.route("https://generativelanguage.googleapis.com/**", google)
        page.evaluate("""HeinzProviders.setOnlineAllowed(true); HeinzProviders.setCustomUrl('https://generativelanguage.googleapis.com/v1beta/openai'); HeinzProviders.setKey('custom', 'AIza-x');
            localStorage.setItem('heinz_gen', JSON.stringify({ provider: 'custom', model: 'models/gemini-old-image', ersatz: 'models/gemini-3-pro-image-preview' }))""")
        page.reload()
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        self.open_panel(page)
        page.wait_for_selector("#gen-model", state="attached")
        self.assertEqual(page.input_value("#gen-model"), "models/gemini-3-pro-image-preview", "the backup steps in")
        self.assertEqual(page.locator("#gen-backup").count(), 1, "backup field is offered with more than one model")
        page.click(".gen-x")
        page.click("#bell"); page.wait_for_selector("#sh-meldungen.open")
        txt = page.inner_text("#sh-meldungen")
        self.assertIn("Image model replaced: models/gemini-old-image by models/gemini-3-pro-image-preview", txt)
        self.assertEqual(json.loads(page.evaluate("localStorage.getItem('heinz_gen')"))["model"], "models/gemini-3-pro-image-preview")

    def test_a_price_per_image_entered_in_the_dashboard_is_used_for_estimate_and_after_cost_without_provider_amount(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('openrouter', 'k')")
        page.reload()
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        self.open_panel(page)
        page.select_option("#gen-engine", "openrouter")
        page.wait_for_selector("#gen-model", state="attached")
        page.fill("#gen-preis", "0,05")
        page.dispatch_event("#gen-preis", "change")
        page.select_option("#gen-n", "2")
        self.assertIn("0.100", page.inner_text(".gen-cost"), "two images at 0.05")
        self.assertIn("entered by you", page.inner_text(".gen-cost"))
        page.fill("#gen-preis", "")
        page.dispatch_event("#gen-preis", "change")
        self.assertNotIn("entered by you", page.inner_text(".gen-cost"))

    def test_the_sparkle_button_switches_the_mode_and_the_look_shows_it_without_extra_text(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        ph = page.get_attribute("#query", "placeholder")
        self.assertEqual(page.locator(".gen-bar, .gen-sum, .gen-seg").count(), 0, "no extra row around the input")
        self.tap_gen(page)
        self.assertTrue(page.evaluate("document.querySelector('.gen-knopf').classList.contains('on')"))
        self.assertEqual(page.get_attribute("#query", "placeholder"), "Image …")
        self.assertTrue(page.evaluate("document.querySelector('#send-btn').classList.contains('gen-an')"))
        self.assertTrue(page.evaluate("document.querySelector('#query').parentNode.classList.contains('gen-modus')"))
        self.assertTrue(page.evaluate("document.body.classList.contains('gen-bild')"))
        op = page.evaluate("getComputedStyle(document.querySelector('#context-wrapper')).opacity")
        self.assertLess(float(op), 0.5, "controls that do not apply to images are dimmed")
        self.close_panel(page)
        self.assertTrue(page.evaluate("document.querySelector('.gen-knopf').classList.contains('on')"), "the x does not end the image mode")
        self.tap_gen(page)
        self.assertFalse(page.evaluate("document.querySelector('.gen-knopf').classList.contains('on')"))
        self.assertEqual(page.get_attribute("#query", "placeholder"), ph)
        self.assertFalse(page.evaluate("document.querySelector('#send-btn').classList.contains('gen-an')"))
        self.assertFalse(page.evaluate("document.body.classList.contains('gen-bild')"))

    # ---------- Schnittstelle ----------
    def test_openai_style_engine_uses_images_generations_and_the_wall_blocks_cloud_without_online(self):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        sent = []
        page.route("http://localhost:9999/v1/images/generations", lambda r: (sent.append(json.loads(r.request.post_data)), r.fulfill(
            status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps({"data": [{"b64_json": PNG_B64}]}))))
        page.route("http://localhost:9999/v1/models", lambda r: r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps({"data": [{"id": "local-img"}]})))
        page.evaluate("HeinzProviders.setCustomUrl('http://localhost:9999/v1')")
        out = page.evaluate("HeinzProviders.generate('custom', { model: 'local-img', prompt: 'x', n: 2 }).then(r => ({ n: r.images.length, cost: r.cost, mime: r.images[0].mime }))")
        self.assertEqual(out, {"n": 1, "cost": None, "mime": "image/png"})
        self.assertEqual(sent[-1], {"model": "local-img", "prompt": "x", "n": 2})
        lst = page.evaluate("HeinzProviders.imageModels('custom')")
        self.assertEqual(lst, {"models": ["local-img"], "verified": False}, "an engine without model data lists everything, marked as not confirmed")
        # Mauer: Cloud-Engine ohne „Online erlauben“
        code = page.evaluate("HeinzProviders.generate('openrouter', { model: 'img/maker', prompt: 'x' }).then(() => 'sent', e => e.code)")
        self.assertEqual(code, "ONLINE_BLOCKED")
        self.assertEqual(self.router.images, [])


if __name__ == "__main__":
    unittest.main()
