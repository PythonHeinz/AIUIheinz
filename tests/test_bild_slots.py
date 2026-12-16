"""Plätze „Bild lesen“ und „Bild erzeugen“ in der Konfiguration (Strang AIUIheinz-Bild, Schritt 4 vorgezogen): Playwright mit simulierten Engines.
Nur simuliert: echte Modelle laufen nur am Handy (docs/HANDYTEST.md).
"""
import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server, glocke_text, glocke_wait
from test_pages import FakeOllama, FakeOpenAI, VIEWPORT
from test_bild import make_jpeg_with_exif
from playwright.sync_api import sync_playwright


class SlotOllama(FakeOllama):
    """Ollama with two models: `txt-model` cannot read images, `vis-model` can. A request with images and stream:false is the reading request."""

    def __init__(self, page):
        super().__init__(page, tags=("txt-model", "vis-model", "vis-two"))
        self.reads = []

    def handle(self, route):
        url = route.request.url
        if url.endswith("/api/show"):
            m = json.loads(route.request.post_data).get("model")
            caps = ["completion", "vision"] if str(m).startswith("vis") else ["completion"]
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({"capabilities": caps}))
        if url.endswith("/api/chat"):
            body = json.loads(route.request.post_data)
            if any(m.get("images") for m in body.get("messages", [])) and body.get("stream") is False:
                self.reads.append(body)
                return route.fulfill(status=200, content_type="application/json", body=json.dumps({
                    "message": {"role": "assistant", "content": "A red rectangle with the text HELLO."}, "done": True}))
        return super().handle(route)


class SlotTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()
        cls.photo = os.path.join(tempfile.mkdtemp(), "foto.jpg")
        make_jpeg_with_exif(cls.photo, (600, 400))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.srv.stop()

    def new_page(self):
        ctx = self.browser.new_context(viewport=VIEWPORT)
        page = ctx.new_page()
        self.errors = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.ollama = SlotOllama(page)
        return page

    def chat_with(self, page, **slots):
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.evaluate("""(s) => { const c = HeinzProviders.saveConfig(Object.assign({ name: 'Bild', provider: 'ollama', model: 'txt-model', person: 'heinz', prompt: '' }, s));
            HeinzProviders.setChatConfig(c.id); localStorage.removeItem('heinz_zuordnung'); }""", slots)   # erste Übernahme: der Bildplatz der Konfiguration wird zur Zuordnung
        page.reload()
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")

    def test_configuration_keeps_and_exports_the_two_slots_and_older_files_stay_valid(self):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        r = page.evaluate("""() => {
            const P = HeinzProviders;
            const a = P.saveConfig({ name: 'mit', provider: 'ollama', model: 'm', bildLesen: { provider: 'ollama', model: 'vis-model' }, bildErzeugen: { provider: 'openrouter', model: 'img/maker', aspect: '16:9', n: 2 } });
            const b = P.saveConfig({ name: 'ohne', provider: 'ollama', model: 'm2' });
            const bad = P.saveConfig({ name: 'kaputt', provider: 'ollama', model: 'm3', bildLesen: { provider: 'ollama' }, bildErzeugen: 'x' });
            const ex = P.exportConfig(a), back = P.importConfig(JSON.parse(JSON.stringify(ex)));
            return { a: a, b: b, bad: bad, ex: ex, back: back };
        }""")
        self.assertEqual(r["a"]["bildLesen"], {"provider": "ollama", "model": "vis-model"})
        self.assertEqual(r["a"]["bildErzeugen"], {"provider": "openrouter", "model": "img/maker", "aspect": "16:9", "n": 2})
        self.assertNotIn("bildLesen", r["b"], "older configurations have no slots")
        self.assertNotIn("bildLesen", r["bad"]); self.assertNotIn("bildErzeugen", r["bad"])
        self.assertEqual(r["ex"]["bildLesen"]["model"], "vis-model")
        self.assertEqual(r["back"]["bildErzeugen"]["n"], 2)

    def test_chat_model_cannot_read_images_so_the_slot_model_reads_and_the_chat_model_answers_from_text(self):
        page = self.new_page()
        self.chat_with(page, bildLesen={"provider": "ollama", "model": "vis-model"})
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        page.fill("#q", "What is on it?")
        page.click("#send")
        page.wait_for_function("document.querySelectorAll('.msg.a').length >= 1 && !document.querySelector('.msg.a .cur') && document.querySelector('.msg.a') && document.querySelector('.msg.a').innerText.length > 2", timeout=20000)
        self.assertEqual(len(self.ollama.reads), 1, "the slot model got the image once")
        self.assertEqual(self.ollama.reads[0]["model"], "vis-model")
        self.assertTrue(self.ollama.reads[0]["messages"][-1]["images"])
        chat = self.ollama.requests[-1]
        self.assertEqual(chat["model"], "txt-model")
        users = [m for m in chat["messages"] if m["role"] == "user"]
        self.assertTrue(all("images" not in m for m in chat["messages"]), "the chat model gets text, never the image")
        self.assertIn("What is on it?", users[-1]["content"])
        self.assertIn("A red rectangle with the text HELLO.", users[-1]["content"])
        glocke_wait(page, "chat-note"); self.assertIn("vis-model", glocke_text(page, "chat-note"), "the notice names who read the image")
        self.assertEqual(self.errors, [])
        # next question: the description stays in the context, the image is not sent again
        page.fill("#q", "And the colour?")
        page.click("#send")
        page.wait_for_function("document.querySelectorAll('.msg.a').length >= 2 && !document.querySelector('.msg.a .cur')", timeout=20000)
        again = self.ollama.requests[-1]
        self.assertTrue(all("images" not in m for m in again["messages"]))
        self.assertIn("A red rectangle", json.dumps(again["messages"]))
        self.assertEqual(len(self.ollama.reads), 1, "the image is read only once")

    def test_without_a_slot_the_chat_still_refuses_and_a_chat_model_that_reads_images_reads_them_itself(self):
        page = self.new_page()
        self.chat_with(page)
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        page.fill("#q", "What is this?"); page.click("#send")
        glocke_wait(page, "chat-note")
        self.assertIn("cannot read images", glocke_text(page, "chat-note"))
        self.assertEqual(self.ollama.reads, [])
        page2 = self.new_page()
        page2.goto(self.srv.base + "/chat.html")
        page2.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page2.evaluate("""() => { const c = HeinzProviders.saveConfig({ name: 'Sieht', provider: 'ollama', model: 'vis-model', person: 'heinz', prompt: '', bildLesen: { provider: 'ollama', model: 'txt-model' } }); HeinzProviders.setChatConfig(c.id); }""")
        page2.reload(); page2.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page2.set_input_files("input[data-bild-input]", self.photo)
        page2.wait_for_selector("#thumbs img", state="visible")
        page2.fill("#q", "What is this?"); page2.click("#send")
        page2.wait_for_function("document.querySelectorAll('.msg.a').length >= 1 && !document.querySelector('.msg.a .cur')", timeout=20000)
        self.assertEqual(self.ollama.reads, [], "the chat model reads itself: no slot call")
        self.assertTrue(any(m.get("images") for m in self.ollama.requests[-1]["messages"]))

    def test_dashboard_saves_the_slots_into_the_configuration_and_loads_them_again(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.wait_for_function("document.querySelectorAll('#slot-lesen option').length >= 2", timeout=15000)
        opts = page.evaluate("Array.from(document.querySelectorAll('#slot-lesen option')).map(o => o.value)")
        self.assertIn("ollama|vis-model", opts)
        self.assertNotIn("ollama|txt-model", opts, "only models that read images are offered")
        page.evaluate("(() => { const s = document.getElementById('slot-lesen'); s.value = 'ollama|vis-model'; s.dispatchEvent(new Event('change')); })()")   # the page of the list is hidden
        page.evaluate("localStorage.setItem('heinz_gen', JSON.stringify({ provider: 'openrouter', model: 'img/maker', aspect: '1:1', n: 1 })); HeinzProviders.setOnlineAllowed(true)")
        page.reload()
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        self.assertIn("img/maker", page.text_content("#slot-erz"))
        page.evaluate("HeinzProviders.setOnlineAllowed(false)"); page.reload()
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        self.assertIn("needs online", page.text_content("#slot-erz"), "offline: no image creation, the value stays stored but inactive")
        page.evaluate("HeinzProviders.setOnlineAllowed(true)"); page.reload()
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.evaluate("document.getElementById('cfg-name').value = 'Mit Bild'")
        page.evaluate("document.querySelector('[data-click=saveConfig]').click()")
        c = page.evaluate("HeinzProviders.configs().filter(c => c.name === 'Mit Bild')[0]")
        self.assertEqual(c["bildLesen"], {"provider": "ollama", "model": "vis-model"})
        self.assertEqual(c["bildErzeugen"]["model"], "img/maker")

    def test_a_set_slot_is_always_used_even_when_the_chat_model_reads_images_unless_it_is_the_chat_model_itself(self):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.evaluate("""() => { const c = HeinzProviders.saveConfig({ name: 'Lokal lesen', provider: 'ollama', model: 'vis-two', person: 'heinz', prompt: '', bildLesen: { provider: 'ollama', model: 'vis-model' } }); HeinzProviders.setChatConfig(c.id); }""")
        page.reload(); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        page.fill("#q", "What is on it?"); page.click("#send")
        page.wait_for_function("document.querySelectorAll('.msg.a').length >= 1 && !document.querySelector('.msg.a .cur')", timeout=20000)
        self.assertEqual(len(self.ollama.reads), 1, "the chat model reads images, yet the set slot reads them (the photo stays with the slot model)")
        self.assertEqual(self.ollama.reads[0]["model"], "vis-model")
        self.assertTrue(all("images" not in m for m in self.ollama.requests[-1]["messages"]))
        # slot = chat model itself: no extra call, the model reads the image directly
        page2 = self.new_page()
        page2.goto(self.srv.base + "/chat.html")
        page2.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page2.evaluate("""() => { const c = HeinzProviders.saveConfig({ name: 'Selbst', provider: 'ollama', model: 'vis-model', person: 'heinz', prompt: '', bildLesen: { provider: 'ollama', model: 'vis-model' } }); HeinzProviders.setChatConfig(c.id); }""")
        page2.reload(); page2.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page2.set_input_files("input[data-bild-input]", self.photo)
        page2.wait_for_selector("#thumbs img", state="visible")
        page2.fill("#q", "What is on it?"); page2.click("#send")
        page2.wait_for_function("document.querySelectorAll('.msg.a').length >= 1 && !document.querySelector('.msg.a .cur')", timeout=20000)
        self.assertEqual(self.ollama.reads, [], "the slot is the chat model itself: no second call")
        self.assertTrue(any(m.get("images") for m in self.ollama.requests[-1]["messages"]))

    def test_litert_gemma_counts_as_reading_images_from_the_measured_rule(self):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        r = page.evaluate("""async () => { await HeinzCaps.load(); const P = HeinzProviders;
            return [P.mediaCan('litert', 'gemma4-e2b', 'image_in'), P.mediaCan('litert', 'qwen2.5-3b', 'image_in'), await P.vision('litert', 'gemma4-e2b')]; }""")
        self.assertEqual(r, ["yes", "unknown", "yes"])

    def test_the_reading_list_is_refreshed_when_the_engine_becomes_reachable_after_the_start(self):
        page = self.new_page()
        page.route("**/127.0.0.1:9379/**", lambda route: route.abort())   # LiteRT-LM not reachable at the start
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.wait_for_function("document.querySelectorAll('#slot-lesen option').length >= 2", timeout=15000)   # Ollama: vis-model
        opts = page.evaluate("Array.from(document.querySelectorAll('#slot-lesen option')).map(o => o.value)")
        self.assertNotIn("litert|gemma4-e2b", opts)
        page.unroute("**/127.0.0.1:9379/**")
        FakeOpenAI(page, "**/127.0.0.1:9379/**", models=("gemma4-e2b",))
        page.wait_for_timeout(3200)
        page.evaluate("document.getElementById('model-select').dispatchEvent(new Event('change'))")   # the quick area is drawn again, like when the sheet opens
        page.wait_for_function("Array.from(document.querySelectorAll('#slot-lesen option')).some(o => o.value === 'litert|gemma4-e2b')", timeout=15000)

    def test_per_image_switch_device_or_cloud_only_with_online_chat_and_local_slot(self):
        # Versuch: Symbol an der Vorschau; Gerät = Platz liest (Standard), Wolke = Chatmodell liest selbst. Test mit Entfernen des Versuchs wieder löschen.
        page = self.new_page()
        page.route("**/openrouter.ai/**", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"data": []})))
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.evaluate("""() => { const P = HeinzProviders; P.setOnlineAllowed(true); P.setKey('openrouter', 'k');
            const c = P.saveConfig({ name: 'Online', provider: 'openrouter', model: 'x/chat', bildLesen: { provider: 'ollama', model: 'vis-model' } }); P.setChatConfig(c.id); }""")
        page.reload(); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        self.assertEqual(page.locator("#thumbs [data-wo]").count(), 1, "online chat + local slot: the switch shows")
        self.assertEqual(page.get_attribute("#thumbs [data-wo]", "aria-pressed"), "false", "default: device")
        page.click("#thumbs [data-wo]")
        self.assertEqual(page.get_attribute("#thumbs [data-wo]", "aria-pressed"), "true", "cloud chosen")
        page.click("#thumbs [data-weg]")
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        self.assertEqual(page.get_attribute("#thumbs [data-wo]", "aria-pressed"), "false", "a new attachment starts on device again")
        # local chat: no switch
        self.chat_with(page, bildLesen={"provider": "ollama", "model": "vis-model"})
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        self.assertEqual(page.locator("#thumbs [data-wo]").count(), 0, "local chat: nothing to choose")
        self.assertEqual(self.errors, [])

    def test_tapping_a_read_image_shows_and_hides_the_text_the_chat_model_got(self):
        page = self.new_page()
        self.chat_with(page, bildLesen={"provider": "ollama", "model": "vis-model"})
        page.set_input_files("input[data-bild-input]", self.photo)
        page.wait_for_selector("#thumbs img", state="visible")
        page.fill("#q", "What is on it?")
        page.click("#send")
        page.wait_for_function("document.querySelectorAll('.msg.a').length >= 1 && !document.querySelector('.msg.a .cur')", timeout=20000)
        self.assertEqual(page.locator(".bild-text").count(), 0, "hidden by default, no extra control")
        page.click(".msg.u .msg-img")
        self.assertIn("red rectangle", page.inner_text(".bild-text"))
        page.click(".msg.u .msg-img")
        self.assertEqual(page.locator(".bild-text").count(), 0)
        self.assertEqual(self.errors, [])

    def test_model_list_shows_a_marker_for_reading_images_yes_no_unknown(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.click("#model-chip")
        page.wait_for_selector("#model-list .mrow")
        page.wait_for_function("document.querySelectorAll('#model-list .vis-yes').length >= 1 && document.querySelectorAll('#model-list .vis-no').length >= 1", timeout=15000)
        row = lambda n: page.locator('#model-list .mwrap', has=page.locator('[data-model="%s"]' % n))
        self.assertEqual(row("vis-model").locator(".vis-yes").count(), 1, "reads images")
        self.assertEqual(row("txt-model").locator(".vis-no").count(), 1, "does not read images")
        self.assertEqual(self.errors, [])

    def test_chat_uses_the_image_slot_of_its_configuration_for_creating_images(self):
        page = self.new_page()
        self.chat_with(page, bildErzeugen={"provider": "openrouter", "model": "img/maker", "aspect": "16:9", "n": 2})
        st = page.evaluate("HeinzProviders.chatSlot('bildErzeugen')")
        self.assertEqual(st["model"], "img/maker")
        page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('openrouter', 'k')")
        page.reload(); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.dispatch_event(".gen-knopf", "click")
        self.assertTrue(page.evaluate("document.querySelector('.gen-knopf').classList.contains('on')"), "slot assigned and online allowed: the mode switches on")
        self.assertEqual(self.errors, [])

    def test_configuration_keeps_the_backup_model_of_both_slots(self):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        r = page.evaluate("""() => {
            const P = HeinzProviders;
            const a = P.saveConfig({ name: 'ersatz', provider: 'ollama', model: 'm', bildLesen: { provider: 'ollama', model: 'vis-model', ersatz: 'vis-2' }, bildErzeugen: { provider: 'openrouter', model: 'img/maker', ersatz: 'img/b' } });
            const same = P.saveConfig({ name: 'gleich', provider: 'ollama', model: 'm', bildLesen: { provider: 'ollama', model: 'vis-model', ersatz: 'vis-model' } });
            return { a: a, same: same, back: P.importConfig(JSON.parse(JSON.stringify(P.exportConfig(a)))) };
        }""")
        self.assertEqual(r["a"]["bildLesen"]["ersatz"], "vis-2")
        self.assertEqual(r["a"]["bildErzeugen"]["ersatz"], "img/b")
        self.assertNotIn("ersatz", r["same"]["bildLesen"], "a backup equal to the model is dropped")
        self.assertEqual(r["back"]["bildErzeugen"]["ersatz"], "img/b")

    def test_dashboard_offers_a_backup_for_reading_and_stores_it_in_the_configuration(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.wait_for_function("document.querySelectorAll('#slot-lesen option').length >= 3", timeout=15000)
        page.evaluate("(() => { const s = document.getElementById('slot-lesen'); s.value = 'ollama|vis-model'; s.dispatchEvent(new Event('change')); })()")
        self.assertEqual(page.evaluate("Array.from(document.querySelectorAll('#slot-lesen-ers option')).map(o => o.value)"), ["", "vis-two"], "only other models of the same engine")
        page.evaluate("(() => { const s = document.getElementById('slot-lesen-ers'); s.value = 'vis-two'; s.dispatchEvent(new Event('change')); })()")
        page.evaluate("document.getElementById('cfg-name').value = 'Mit Ersatz'")
        page.evaluate("document.querySelector('[data-click=saveConfig]').click()")
        c = page.evaluate("HeinzProviders.configs().filter(c => c.name === 'Mit Ersatz')[0]")
        self.assertEqual(c["bildLesen"], {"provider": "ollama", "model": "vis-model", "ersatz": "vis-two"})
        page.evaluate("(() => { const s = document.getElementById('slot-lesen'); s.value = 'ollama|vis-two'; s.dispatchEvent(new Event('change')); })()")
        self.assertEqual(page.input_value("#slot-lesen-ers"), "", "a new main model clears the backup")

    def test_chat_reads_with_the_backup_when_the_model_of_the_slot_is_gone_and_the_bell_says_so(self):
        page = self.new_page()
        self.chat_with(page, bildLesen={"provider": "ollama", "model": "gone-vis", "ersatz": "vis-model"})
        page.wait_for_selector("#bell .n", state="attached", timeout=10000)
        page.click("#bell"); page.wait_for_selector("#sh-meldungen.open")
        self.assertIn("Image model replaced: gone-vis by vis-model", page.inner_text("#sh-meldungen"))
        self.assertEqual(self.errors, [])

    def test_chat_creates_images_with_the_backup_when_the_model_of_the_slot_is_gone(self):
        page = self.new_page()
        page.route("**/openrouter.ai/**", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"data": [{"id": "img/maker"}]})))
        self.chat_with(page, bildErzeugen={"provider": "openrouter", "model": "gone/model", "ersatz": "img/maker"})
        page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('openrouter', 'k')")
        page.reload(); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_selector("#bell .n", state="attached", timeout=10000)
        page.click("#bell"); page.wait_for_selector("#sh-meldungen.open")
        self.assertIn("Image model replaced: gone/model by img/maker", page.inner_text("#sh-meldungen"))
        self.assertEqual(page.evaluate("HeinzProviders.chatSlot('bildErzeugen').model"), "gone/model", "the configuration itself is not changed")

    def test_the_images_page_of_the_side_bar_shows_and_sets_everything_about_images_and_gives_the_window_back(self):
        page = self.new_page()
        page.route("**/openrouter.ai/**", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"data": [{"id": "img/maker"}]})))
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('openrouter', 'k')")
        page.evaluate("localStorage.setItem('heinz_gen', JSON.stringify({ provider: 'openrouter', model: 'img/maker', aspect: '1:1', n: 1 }))")
        page.reload(); page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.evaluate("(async () => { const m = await import('/lib/dashboard/menu.js'); m.openMenu('bild'); })()")
        page.wait_for_selector("#menu-sheet.open")
        self.assertEqual(page.inner_text("#sh-title"), "Images")
        self.assertTrue(page.is_visible("#bild-erz #gen-aspect"), "the image window is built into the page")
        self.assertTrue(page.is_visible("#slot-lesen"), "reading slot is on this page")
        self.assertFalse(page.is_visible("#cfg-slots") and page.evaluate("!!document.querySelector('[data-pg=cfgs] #cfg-slots')"), "no longer on the configurations page")
        page.wait_for_function("document.getElementById('bild-info').textContent.indexOf('reads images') >= 0", timeout=10000)
        page.wait_for_selector("#bild-erz #gen-model", state="attached", timeout=10000)
        self.assertEqual(page.input_value("#gen-model"), "img/maker")
        page.select_option("#gen-aspect", "16:9")
        self.assertEqual(json.loads(page.evaluate("localStorage.getItem('heinz_gen')"))["aspect"], "16:9")
        page.evaluate("(async () => { const m = await import('/lib/dashboard/menu.js'); m.showPage('person'); })()")
        self.assertEqual(page.evaluate("document.querySelector('#bild-erz .gen-panel')"), None, "the window went back to the sparkle button")
        self.assertEqual(self.errors, [])


if __name__ == "__main__":
    unittest.main()
