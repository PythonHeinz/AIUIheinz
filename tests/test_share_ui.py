"""Hub: switch "share models with other devices" and engine status of a page opened from another device (AIUIheinz-EInk).
A page opened under 127.0.0.2 counts as another device for the page (host is not localhost), so it must use /engine/... of its own server."""
import http.server, json, os, sys, threading, unittest, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright


class Fake(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.0"
    def log_message(self, *a): pass
    def do_GET(self):
        body = b'{"models": [{"name": "fake:1b"}]}'
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)


class ShareUiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fake = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Fake)
        threading.Thread(target=cls.fake.serve_forever, daemon=True).start()
        cls.server = Server(host="0.0.0.0", extra=["--ollama-url", "http://127.0.0.1:%d" % cls.fake.server_port, "--litert-url", "http://127.0.0.1:1"]).start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop(); cls.fake.shutdown()

    def page(self):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803})
        page = ctx.new_page()
        self.errors = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        return ctx, page

    def state(self):
        with urllib.request.urlopen(self.server.base + "/api/share", timeout=3) as r:
            return json.loads(r.read())

    def test_page_on_another_device_uses_the_engines_of_its_server(self):
        ctx, page = self.page()
        page.goto("http://127.0.0.2:%d/" % self.server.port)
        page.wait_for_function("document.getElementById('stat').textContent.indexOf('1 models') >= 0", timeout=15000)
        txt = page.inner_text("#stat")
        self.assertIn("Ollama running", txt)
        self.assertIn("LiteRT-LM not reachable", txt)      # engine behind the server is down: 502, not a false "running"
        self.assertEqual(self.errors, [])
        ctx.close()

    def test_own_copy_with_engines_from_shows_the_models_of_the_phone(self):
        # the phone (self.server) shares; the "tablet" (second server at localhost) takes its models from it
        req = urllib.request.Request(self.server.base + "/api/share", data=b'{"on": true}', headers={"X-Heinz": "1", "Content-Type": "application/json"}, method="POST")
        urllib.request.urlopen(req, timeout=3).read()
        tab = Server(extra=["--engines-from", self.server.base]).start()
        try:
            ctx, page = self.page()
            page.goto(tab.base + "/")
            page.wait_for_function("document.getElementById('stat').textContent.indexOf('1 models') >= 0", timeout=15000)
            self.assertIn("Ollama running", page.inner_text("#stat"))
            self.assertEqual(self.errors, [])
            ctx.close()
        finally:
            tab.stop()
            req = urllib.request.Request(self.server.base + "/api/share", data=b'{"on": false}', headers={"X-Heinz": "1", "Content-Type": "application/json"}, method="POST")
            urllib.request.urlopen(req, timeout=3).read()

    def test_switch_in_setup(self):
        ctx, page = self.page()
        page.goto(self.server.base + "/")
        page.click("[data-area=setup]")
        page.wait_for_selector("#share-btn:not([disabled])", timeout=15000)
        self.assertIn("off", page.inner_text("#share-row"))
        page.click("#share-btn")
        page.wait_for_function("document.getElementById('share-row').textContent.indexOf('shared') >= 0", timeout=10000)
        self.assertTrue(self.state()["on"])
        page.click("#share-btn")
        page.wait_for_function("document.getElementById('share-row').textContent.indexOf('off') >= 0", timeout=10000)
        self.assertFalse(self.state()["on"])
        self.assertEqual(self.errors, [])
        ctx.close()

    def test_switch_is_disabled_when_the_server_is_not_open(self):
        srv = Server().start()
        try:
            ctx, page = self.page()
            page.goto(srv.base + "/")
            page.click("[data-area=setup]")
            page.wait_for_selector("#share-row", timeout=15000)
            self.assertTrue(page.is_disabled("#share-btn"))
            self.assertIn("--host 0.0.0.0", page.inner_text("#share-row"))
            ctx.close()
        finally:
            srv.stop()


if __name__ == "__main__":
    unittest.main(verbosity=2)
