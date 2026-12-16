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
        self.assertEqual(panel.locator("[data-gen=gen-model] option").all_text_contents(), ["moss", "flux"])
        self.assertIn("0.025", panel.locator(".gen-cost").text_content().replace(",", "."))
        panel.locator("[data-gen=gen-size]").select_option("2K")
        self.assertIn("0.085", panel.locator(".gen-cost").text_content().replace(",", "."))
        self.assertEqual(self.ws.urls, [], "choosing and typing sends nothing")

    def test_chat_sends_only_the_request_to_an_image_only_provider(self):
        page = self.page
        page.evaluate("localStorage.setItem('heinz_zuordnung', JSON.stringify({ chatBild: {provider: 'wavespeed', model: 'moss'}, compBild: '' }))")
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


if __name__ == "__main__":
    unittest.main()
