"""Bildanbieter WaveSpeed hinter P.generate (Strang AIUIheinz-BildLoRA): simulierter Server.
Nur simuliert: echte Aufrufe laufen nur vom Handy (probe/wavespeed.html, HANDYTEST)."""
import base64, json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from test_pages import FakeOllama, VIEWPORT
from playwright.sync_api import sync_playwright

CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
JPEG = b"\xff\xd8\xff\xe0fake"


class FakeWaveSpeed:
    def __init__(self, page):
        self.posts, self.gets, self.urls, self.sent = [], 0, [], []
        self.statuses = ["processing", "completed"]   # "net" = the request fails, a number = that HTTP status
        self.image_ok = True
        page.route("https://api.wavespeed.ai/**", self.api)
        page.route("https://cdn.example.test/**", self.image)
        self.relay_hits = []
        self.relay_body = json.dumps({"data": [
            {"model_id": "wavespeed-ai/qwen-image/text-to-image", "type": "text-to-image"},
            {"model_id": "wavespeed-ai/flux-dev-lora", "type": "text-to-image"},
            {"model_id": "wavespeed-ai/wan-2.2/i2v-480p", "type": "image-to-video"},
            {"model_id": "elevenlabs/eleven-v3", "type": "text-to-speech"}]})
        page.route("**/relay/wavespeed-api/**", self.relay)

    def api(self, route):
        r = route.request
        if r.method == "OPTIONS":
            return route.fulfill(status=204, headers=CORS)
        self.urls.append(r.url)
        self.sent.append(r.headers.get("authorization", ""))
        if r.method == "POST":
            self.posts.append(json.loads(r.post_data))
            return route.fulfill(headers=CORS, content_type="application/json", body=json.dumps({"data": {"id": "job1"}}))
        step = self.statuses[min(self.gets, len(self.statuses) - 1)]
        self.gets += 1
        if step == "net":
            return route.abort()
        if isinstance(step, int):
            return route.fulfill(status=step, headers=CORS, body="x")
        data = {"id": "job1", "status": step, "outputs": ["https://cdn.example.test/a.jpg"] if step == "completed" else [],
                "error": "rejected https://x.test/l?token=SECRETTOKEN" if step == "failed" else ""}
        return route.fulfill(headers=CORS, content_type="application/json", body=json.dumps({"data": data}))

    def relay(self, route):
        r = route.request
        self.relay_hits.append((r.url.split("/relay/")[1], r.headers.get("authorization", ""), r.headers.get("x-heinz-online", "")))
        route.fulfill(content_type="application/json", body=self.relay_body)

    def image(self, route):
        if not self.image_ok:
            return route.abort()
        route.fulfill(headers=CORS, content_type="image/jpeg", body=JPEG)


CALL = """async req => {
  const c = new AbortController();
  if (req.abortAfter) setTimeout(() => c.abort(), req.abortAfter);
  try { return await HeinzProviders.generate(req.id || 'wavespeed', Object.assign({ prompt: 'a bowl of apples', pollMs: 30, signal: c.signal }, req)); }
  catch (e) { return { error: { name: e.name, code: e.code || '', kind: e.kind || '', message: e.message, jobId: e.jobId || '', status: e.status || '' } }; }
}"""


class WaveSpeedTest(unittest.TestCase):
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

    def setUp(self):
        self.ctx = self.browser.new_context(viewport=VIEWPORT)
        self.page = self.ctx.new_page()
        FakeOllama(self.page)
        self.ws = FakeWaveSpeed(self.page)
        self.page.goto(self.srv.base + "/chat.html")
        self.page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        self.page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('wavespeed', 'WSKEY')")

    def tearDown(self):
        self.ctx.close()

    def call(self, **req):
        return self.page.evaluate(CALL, req)

    def test_job_is_submitted_polled_and_the_image_loaded(self):
        r = self.call(aspect="3:4", seed=7, loras=[{"path": "https://x.test/l.safetensors", "scale": 9}, {"path": "b", "scale": 0}])
        self.assertEqual(base64.b64decode(r["images"][0]["data"]), JPEG)
        self.assertEqual((r["images"][0]["mime"], r["cost"], r["costEstimated"]), ("image/jpeg", 0.025, True))
        self.assertEqual(self.ws.posts, [{"prompt": "a bowl of apples", "aspect_ratio": "3:4", "resolution": "1k", "output_format": "jpeg",
                                          "loras": [{"path": "https://x.test/l.safetensors", "scale": 4}], "seed": 7}])
        self.assertTrue(self.ws.urls[0].endswith("/wavespeed-ai/moss-image/text-to-image-lora"))
        self.assertEqual(set(self.ws.sent), {"Bearer WSKEY"})
        self.assertFalse([u for u in self.ws.urls if "WSKEY" in u])

    def test_without_lora_no_loras_field_and_flux_takes_a_size(self):
        r = self.call(model="flux", aspect="3:4", loras=[{"path": "a", "scale": 0}])
        self.assertIsNone(r["cost"])
        self.assertEqual(self.ws.posts[0]["size"], "896*1152")
        self.assertNotIn("loras", self.ws.posts[0])

    def test_failed_reads_are_repeated_but_the_job_is_submitted_once(self):
        self.ws.statuses = ["net", 500, 404, "processing", "completed"]
        r = self.call()
        self.assertEqual(len(r["images"]), 1)
        self.assertEqual((len(self.ws.posts), self.ws.gets), (1, 5))

    def test_error_states_time_limit_and_resume(self):
        for state, kind in (("failed", "dienst"), ("cancelled", "dienst"), ("timeout", "zeit"), ("deleted", "dienst")):
            self.ws.statuses, self.ws.gets = [state], 0
            e = self.call()["error"]
            self.assertEqual((e["code"], e["kind"], e["status"], e["jobId"]), ("PREDICTION", kind, state, "job1"))
            self.assertNotIn("SECRETTOKEN", e["message"])
        self.ws.statuses = ["processing"]
        e = self.call(timeoutMs=300)["error"]
        self.assertEqual((e["code"], e["kind"], e["jobId"]), ("TIMEOUT", "zeit", "job1"))
        before, self.ws.statuses, self.ws.gets = len(self.ws.posts), ["completed"], 0
        self.assertEqual(len(self.call(jobId="job1")["images"]), 1)
        self.assertEqual(len(self.ws.posts), before)

    def test_abort_wall_key_and_unsupported_lora(self):
        self.ws.statuses = ["processing"]
        self.assertEqual(self.call(abortAfter=200)["error"]["name"], "AbortError")
        n = len(self.ws.urls)
        self.page.evaluate("HeinzProviders.setOnlineAllowed(false)")
        self.assertEqual(self.call()["error"]["code"], "ONLINE_BLOCKED")
        self.page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('wavespeed', '')")
        self.assertEqual(self.call()["error"]["code"], "NO_KEY")
        self.page.evaluate("HeinzProviders.setKey('openrouter', 'k')")
        e = self.call(id="openrouter", model="m", loras=[{"path": "a", "scale": 1}])["error"]
        self.assertEqual(e["code"], "LORA_UNSUPPORTED")
        self.assertEqual(len(self.ws.urls), n)

    def test_url_is_returned_if_the_image_cannot_be_loaded(self):
        self.ws.statuses, self.ws.image_ok = ["completed"], False
        r = self.call()
        self.assertEqual(r["images"][0]["url"], "https://cdn.example.test/a.jpg")

    def test_dashboard_panel_takes_the_key_and_shows_the_privacy_note(self):
        page = self.page
        page.evaluate("HeinzProviders.setKey('wavespeed', ''); localStorage.setItem('heinz_gen', JSON.stringify({provider: 'wavespeed', model: 'moss'}))")
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready")
        page.dispatch_event(".gen-knopf", "click")
        panel = page.locator(".gen-panel")
        self.assertIn("WaveSpeed", panel.inner_text())
        self.assertIn("7 days", panel.locator(".gen-privat").text_content())
        key = panel.locator("[data-gen=apikey]")
        page.wait_for_function("document.querySelector('.gen-panel [data-gen=gen-model]')")   # list is there without a key
        key.click(timeout=3000)   # a real tap: a greyed-out field would not take it
        page.keyboard.type("NEWKEY")
        key.dispatch_event("change")
        self.assertEqual(page.evaluate("HeinzProviders.getKey('wavespeed')"), "NEWKEY")
        page.wait_for_function("document.querySelector('.gen-panel [data-gen=gen-model]')")
        self.assertEqual(panel.locator("[data-gen=gen-model] option").all_text_contents(), ["moss", "flux", "wavespeed-ai/flux-dev-lora", "wavespeed-ai/qwen-image/text-to-image"])
        self.assertIn("0.025", panel.locator(".gen-cost").text_content().replace(",", "."))
        panel.locator("[data-gen=gen-size]").select_option("2K")
        self.assertIn("0.085", panel.locator(".gen-cost").text_content().replace(",", "."))
        self.assertEqual(self.ws.urls, [], "choosing and typing sends nothing")

    def test_chat_sends_only_the_request_to_an_image_only_provider(self):
        page = self.page
        page.evaluate("localStorage.setItem('heinz_zuordnung', JSON.stringify({ chatBild: {provider: 'wavespeed', model: 'moss'} }))")
        page.reload()
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        self.ws.statuses = ["completed"]
        page.dispatch_event(".gen-knopf", "click")
        page.fill("#q", "a red apple")
        page.click("#send")
        page.wait_for_function("document.querySelector('img[data-medium]')", timeout=15000)
        self.assertEqual(self.ws.posts[0]["prompt"], "a red apple")

    def test_provider_stays_out_of_the_chat_engines(self):
        ids = self.page.evaluate("[HeinzProviders.list().map(p => p.id), HeinzProviders.imageProviders().map(p => p.id)]")
        self.assertNotIn("wavespeed", ids[0])
        self.assertEqual(ids[1], ["wavespeed"])

    # ---- Schritt 2 (21.12.2026): freie Modell-ID, Modellliste, LoRA-Zeilen, Zusatzparameter ----
    def test_a_free_model_id_is_posted_to_its_own_path_with_only_what_was_chosen(self):
        r = self.call(model="wavespeed-ai/qwen-image/text-to-image", aspect="3:4", resolution="2k", extra={"seed": 5, "prompt": "evil", "num_inference_steps": 8})
        self.assertEqual(len(r["images"]), 1)
        self.assertTrue(self.ws.urls[0].endswith("/wavespeed-ai/qwen-image/text-to-image"))
        self.assertEqual(self.ws.posts, [{"prompt": "evil", "aspect_ratio": "3:4", "seed": 5, "num_inference_steps": 8}])   # no resolution, no output_format; no key filter: the custom JSON may replace the prompt too
        self.assertIsNone(r["cost"])   # unknown model: no price list entry
        self.ws.posts.clear()
        self.call(extra='{"seed": 9}')   # moss with parameters given as text; they win over the app's value
        self.assertEqual(self.ws.posts[0]["seed"], 9)

    def test_bad_model_ids_and_bad_extra_parameters_send_nothing(self):
        for m in ("abc", "../x/y", "a/../b", "https://x.test/y", ""):
            if m == "":
                continue
            e = self.call(model=m)["error"]
            self.assertEqual((e["code"], e["kind"]), ("BAD_REQUEST", "modell"), m)
        for x in ("{nope", "[1]", "3"):
            e = self.call(extra=x)["error"]
            self.assertEqual((e["code"], e["kind"]), ("BAD_REQUEST", "format"), x)
        self.assertEqual(self.ws.posts, [])

    def test_a_token_in_a_lora_link_is_removed_before_sending_and_when_saving(self):
        self.call(loras=[{"path": "https://civitai.test/api/download/models/1?type=Model&token=SECRET&format=SafeTensor", "scale": 0.8}])
        self.assertEqual(self.ws.posts[0]["loras"], [{"path": "https://civitai.test/api/download/models/1?type=Model&format=SafeTensor", "scale": 0.8}])
        self.assertNotIn("SECRET", json.dumps(self.ws.posts))
        c = self.page.evaluate("[HeinzProviders.cleanLoraUrl('https://a.test/l?token=SECRET'), HeinzProviders.cleanLoraUrl('https://a.test/l?x=1&api_key=SECRET'), HeinzProviders.cleanLoraUrl(' https://a.test/l.safetensors ')]")
        self.assertEqual(c, ["https://a.test/l", "https://a.test/l?x=1", "https://a.test/l.safetensors"])

    def test_the_model_list_comes_through_the_relay_and_keeps_only_image_models(self):
        r = self.page.evaluate("HeinzProviders.wavespeedModelList()")
        self.assertEqual(r["models"], ["wavespeed-ai/flux-dev-lora", "wavespeed-ai/qwen-image/text-to-image"])
        self.assertEqual(r["total"], 4)
        self.assertEqual(self.ws.relay_hits[-1], ("wavespeed-api/models", "Bearer WSKEY", "1"))
        self.assertEqual(self.ws.urls, [], "the list is not fetched directly from api.wavespeed.ai")
        self.page.evaluate("HeinzProviders.setOnlineAllowed(false)")
        n = len(self.ws.relay_hits)
        e = self.page.evaluate("HeinzProviders.wavespeedModelList().then(() => 'ok', (e) => e.code)")
        self.assertEqual((e, len(self.ws.relay_hits)), ("ONLINE_BLOCKED", n))

    def test_dashboard_shows_lora_rows_and_parameters_only_for_wavespeed_and_keeps_them(self):
        page = self.page
        page.evaluate("localStorage.setItem('heinz_gen', JSON.stringify({provider: 'wavespeed', model: 'moss'}))")
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready")
        page.dispatch_event(".gen-knopf", "click")
        panel = page.locator(".gen-panel")
        page.wait_for_function("document.querySelector('.gen-panel').innerText.indexOf('2 image models') >= 0 || document.querySelector('.gen-panel').innerText.indexOf('2 Bildmodelle') >= 0")
        self.assertEqual(panel.locator("[data-gen^=lora-path-]").count(), 3)
        self.assertEqual(panel.locator(".rj-ta").count(), 1, "the Request JSON section (all image engines) replaces the old WaveSpeed field")
        self.assertEqual(panel.locator("[data-gen=extra]").count(), 0)
        panel.locator("[data-gen=free]").fill("wavespeed-ai/some/new-model"); panel.locator("[data-gen=free]").dispatch_event("change")
        panel.locator("[data-gen=lora-path-0]").fill("https://a.test/l.safetensors?token=SECRET"); panel.locator("[data-gen=lora-path-0]").dispatch_event("change")
        panel.locator("[data-gen=lora-scale-0]").fill("9"); panel.locator("[data-gen=lora-scale-0]").dispatch_event("change")
        panel.locator(".rj > summary").click()
        panel.locator(".rj-ta").fill('{"seed": 3}')
        self.assertIn('"seed": 3', panel.locator(".rj-pre").inner_text(), "the preview of the image request shows the merge")
        self.assertIn("/wavespeed-ai/some/new-model", panel.locator(".rj-pre").inner_text())
        s = page.evaluate("JSON.parse(localStorage.getItem('heinz_gen'))")
        self.assertEqual((s["model"], s["loras"], s["extra"]), ("wavespeed-ai/some/new-model", [{"path": "https://a.test/l.safetensors", "scale": 4}], '{"seed": 3}'))
        self.assertNotIn("SECRET", json.dumps(s))
        panel.locator(".rj-ta").fill("{bad")
        self.assertIn("Not valid JSON", panel.locator(".rj-hint").inner_text())
        panel.locator("[data-gen=gen-engine]").select_option("openrouter")
        page.wait_for_function("!document.querySelector('.gen-panel [data-gen^=lora-path-]')")
        self.assertEqual(panel.locator(".rj-ta").count(), 1, "the section is there for every image engine, the LoRA rows are not")

    def test_every_image_engine_gets_the_custom_json_merged_without_a_filter_and_a_preview(self):
        r = self.page.evaluate("""() => { const P = HeinzProviders, x = '{"n": 3, "prompt": "over", "extra_key": {"a": 1}}';
          return { or: P.previewGenerate('openrouter', { model: 'm', prompt: 'p', aspect: '1:1', extra: x }),
                   go: P.previewGenerate('google', { model: 'gemini-x-image', prompt: 'p', extra: '{"generationConfig": {"seed": 4}}' }),
                   plain: P.previewGenerate('openrouter', { model: 'm', prompt: 'p' }),
                   ws: P.previewGenerate('wavespeed', { model: 'flux', prompt: 'p', extra: '{"seed": 1}' }) }; }""")
        self.assertEqual((r["or"]["body"]["n"], r["or"]["body"]["prompt"], r["or"]["body"]["extra_key"]), (3, "over", {"a": 1}))
        self.assertTrue(r["or"]["url"].endswith("/images"))
        self.assertEqual(r["go"]["body"]["generationConfig"]["seed"], 4); self.assertEqual(r["go"]["body"]["generationConfig"]["responseModalities"], ["TEXT", "IMAGE"], "deep merge keeps the app's other values")
        self.assertEqual(r["plain"]["body"], {"model": "m", "prompt": "p"})
        self.assertEqual(r["ws"]["body"]["seed"], 1)


    def test_template_image_wavespeed_edit_model_uploads_once_and_sends_the_url(self):
        ups = []
        def upload(route):
            r = route.request
            if "media/upload/binary" in r.url:
                ups.append((r.method, r.headers.get("content-type", ""), r.headers.get("authorization", ""), r.headers.get("x-heinz-online", ""), len(r.post_data_buffer or b"")))
                return route.fulfill(content_type="application/json", body=json.dumps({"code": 200, "data": {"download_url": "https://cdn.example.test/vorlage.jpg"}}))
            route.fallback()
        self.page.route("**/relay/wavespeed-api/**", upload)
        img = {"mime": "image/jpeg", "data": base64.b64encode(JPEG).decode()}
        r = self.call(model="google/nano-banana-2.1/edit", prompt="make it blue", images=[img], aspect="1:1")
        self.assertEqual(base64.b64decode(r["images"][0]["data"]), JPEG)
        self.assertEqual(len(ups), 1); self.assertEqual(ups[0][0], "POST"); self.assertIn("multipart/form-data", ups[0][1]); self.assertEqual(ups[0][2:4], ("Bearer WSKEY", "1"))
        self.assertEqual(self.ws.posts, [{"prompt": "make it blue", "aspect_ratio": "1:1", "images": ["https://cdn.example.test/vorlage.jpg"]}])
        self.assertTrue(self.ws.urls[0].endswith("/google/nano-banana-2.1/edit"))
        self.assertFalse([u for u in self.ws.urls if "WSKEY" in u])

    def test_template_image_is_refused_for_text_only_models_and_without_an_upload_link(self):
        img = {"mime": "image/jpeg", "data": base64.b64encode(JPEG).decode()}
        r = self.call(model="moss", images=[img])
        self.assertEqual(r["error"]["code"], "EDIT_UNSUPPORTED"); self.assertEqual(self.ws.posts, [])
        self.page.route("**/relay/wavespeed-api/**", lambda route: route.fulfill(content_type="application/json", body=json.dumps({"data": {}})) if "upload" in route.request.url else route.fallback())
        r = self.call(model="google/nano-banana/edit", images=[img])
        self.assertEqual(r["error"]["code"], "UPLOAD"); self.assertEqual(self.ws.posts, [], "nothing is submitted without an image link")

    def test_template_image_openrouter_input_references_preview_and_other_engines_get_a_clear_message(self):
        got = []
        def orr(route):
            got.append(json.loads(route.request.post_data))
            route.fulfill(headers=CORS, content_type="application/json", body=json.dumps({"data": [{"b64_json": base64.b64encode(JPEG).decode()}]}))
        self.page.route("https://openrouter.ai/**", lambda route: route.fulfill(status=204, headers=CORS) if route.request.method == "OPTIONS" else orr(route))
        r = self.page.evaluate("""async () => {
            const P = HeinzProviders, img = { mime: 'image/png', data: 'QUJD' }; P.setKey('openrouter', 'k');
            const prev = P.previewGenerate('openrouter', { model: 'google/gemini-2.5-flash-image', prompt: 'p', images: [img] });
            const res = await P.generate('openrouter', { model: 'google/gemini-2.5-flash-image', prompt: 'p', images: [img] });
            let code = '';
            try { await P.generate('mistral', { model: 'x', prompt: 'p', images: [img] }); } catch (e) { code = e.code; }
            return { prev: prev.body, n: res.images.length, code, no: P.editSupport('wavespeed', 'moss'), yes: P.editSupport('wavespeed', 'google/nano-banana/edit'), orYes: P.editSupport('openrouter', 'google/gemini-2.5-flash-image') }; }""")
        self.assertEqual(got[0]["input_references"], [{"type": "image_url", "image_url": {"url": "data:image/png;base64,QUJD"}}])
        self.assertEqual(r["prev"]["input_references"][0]["image_url"]["url"], "data:image/png;base64,…", "the preview holds no image data")
        self.assertEqual((r["n"], r["no"], r["yes"], r["orYes"]), (1, "no", "yes", "yes"))
        self.assertIn(r["code"], ("EDIT_UNSUPPORTED", "NO_KEY", "BAD_REQUEST"))
        msg = self.page.evaluate("async () => (await import('/lib/shared/vorlage.js')).vorlageFehler({ code: 'EDIT_UNSUPPORTED' }, 'de', true)")
        self.assertIn("anderes Bildmodell", msg); self.assertIn("Vermittler", msg)
        msg = self.page.evaluate("async () => (await import('/lib/shared/vorlage.js')).vorlageFehler({ code: 'HTTP', http: 400, message: 'HTTP 400 x' }, 'en', true)")
        self.assertIn("another provider", msg); self.assertIsNone(self.page.evaluate("import('/lib/shared/vorlage.js').then((m) => m.vorlageFehler({ code: 'HTTP', http: 400 }, 'en', false))"))


if __name__ == "__main__":
    unittest.main()
