"""phoneproxy.py: the tablet as a thin window on the phone (AIUIheinz-EInk). The "phone" is a real server.py with a fake Ollama behind it."""
import http.client, http.server, json, os, subprocess, sys, threading, time, unittest, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server, free_port, ROOT
from playwright.sync_api import sync_playwright

H = {"X-Heinz": "1", "Content-Type": "application/json"}


class Fake(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.0"
    def log_message(self, *a): pass
    def do_GET(self):
        body = b'{"models": [{"name": "fake:1b"}]}'
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_POST(self):
        self.rfile.read(int(self.headers.get("Content-Length") or 0))
        self.send_response(200); self.send_header("Content-Type", "application/x-ndjson"); self.end_headers()
        for i in range(3):
            self.wfile.write(b'{"i": %d}\n' % i); self.wfile.flush(); time.sleep(0.2)


def start_proxy(phone_url):
    port = free_port()
    proc = subprocess.Popen([sys.executable, os.path.join(ROOT, "phoneproxy.py"), "--phone", phone_url, "--port", str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        try:
            c = http.client.HTTPConnection("127.0.0.1", port, timeout=1); c.request("GET", "/api/engines"); c.getresponse().read(); c.close()
            return proc, port
        except OSError:
            time.sleep(0.1)
    proc.terminate(); raise RuntimeError("proxy did not start")


class PhoneProxyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fake = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Fake)
        threading.Thread(target=cls.fake.serve_forever, daemon=True).start()
        cls.phone = Server(speicher=True, host="0.0.0.0", extra=["--ollama-url", "http://127.0.0.1:%d" % cls.fake.server_port]).start()
        cls.proc, cls.port = start_proxy(cls.phone.base)
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.proc.terminate(); cls.proc.wait(timeout=5); cls.phone.stop(); cls.fake.shutdown()

    def req(self, method, path, body=None, headers=None, port=None):
        c = http.client.HTTPConnection("127.0.0.1", port or self.port, timeout=10)
        c.request(method, path, body=body, headers=headers or {}); r = c.getresponse(); d = r.read(); c.close()
        return r.status, d

    def test_pages_and_data_come_from_the_phone(self):
        st, d = self.req("GET", "/")
        self.assertEqual(st, 200); self.assertIn(b"AIUI", d)
        st, d = self.req("GET", "/api/ping"); self.assertEqual(json.loads(d)["data"], self.phone.data)    # the phone's data folder, not a local one
        st, d = self.req("GET", "/tools/convert2/index.html"); self.assertEqual(st, 200)
        self.assertEqual(self.req("GET", "/nothing-here.html")[0], 404)

    def test_engines_are_reached_through_the_origin_of_the_page(self):
        self.assertTrue(json.loads(self.req("GET", "/api/engines")[1])["via"])
        self.assertFalse(json.loads(self.req("GET", "/api/engines", port=self.phone.port)[1])["via"])
        st, d = self.req("GET", "/engine/ollama/api/tags"); self.assertEqual(st, 200); self.assertEqual(json.loads(d)["models"][0]["name"], "fake:1b")

    def test_writes_reach_the_phone_with_the_origin_of_the_page(self):
        o = "http://127.0.0.1:%d" % self.port
        st, _ = self.req("PUT", "/api/speicher/heinz_proxytest", b'{"a": 1}', dict(H, Origin=o)); self.assertEqual(st, 200)
        st, d = self.req("GET", "/api/speicher/heinz_proxytest", port=self.phone.port); self.assertEqual(st, 200); self.assertIn(b'"a"', d)
        st, _ = self.req("PUT", "/api/speicher/heinz_proxytest", b'{"a": 2}', dict(H, Origin="http://evil.example")); self.assertEqual(st, 403)
        self.req("DELETE", "/api/speicher/heinz_proxytest", None, dict(H, Origin=o))

    def test_streamed_answer_arrives_in_pieces(self):
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        c.request("POST", "/engine/ollama/api/chat", body=b"{}", headers={"Content-Type": "application/json", "Origin": "http://127.0.0.1:%d" % self.port})
        r = c.getresponse(); self.assertIn(b'"i": 0', r.readline()); self.assertIn(b'"i": 2', r.read()); c.close()

    def test_phone_not_reachable_says_so(self):
        proc, port = start_proxy("http://127.0.0.1:1")
        try:
            st, d = self.req("GET", "/", port=port)
            self.assertEqual(st, 502); self.assertIn(b"not reachable", d)
        finally:
            proc.terminate(); proc.wait(timeout=5)

    def test_hub_through_the_proxy_shows_the_models_of_the_phone(self):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803}); page = ctx.new_page()
        errors = []; page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto("http://localhost:%d/" % self.port)
        page.wait_for_function("document.getElementById('stat').textContent.indexOf('1 models') >= 0", timeout=15000)
        self.assertIn("Ollama running", page.inner_text("#stat")); self.assertEqual(errors, [])
        ctx.close()


if __name__ == "__main__":
    unittest.main(verbosity=2)
