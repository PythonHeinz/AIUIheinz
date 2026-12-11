"""server.py passes a Picco book on (POST /api/picco/buch): multipart to /upload with overwrite, home network only."""
import io, os, sys, threading, unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import server  # noqa: E402


class FakePicco(BaseHTTPRequestHandler):
    seen = {}

    def do_POST(self):
        n = int(self.headers.get("Content-Length", "0"))
        FakePicco.seen = {"path": self.path, "type": self.headers.get("Content-Type", ""), "body": self.rfile.read(n)}
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"ok")

    def log_message(self, *a):
        pass


class PiccoBuchTest(unittest.TestCase):
    def test_only_home_network_addresses(self):
        self.assertTrue(server.picco_ip_ok("192.168.0.129"))
        self.assertTrue(server.picco_ip_ok("10.1.2.3"))
        self.assertTrue(server.picco_ip_ok("172.20.0.1"))
        for bad in ("8.8.8.8", "127.0.0.1", "172.32.0.1", "192.168.0.300", "picco.local", ""):
            self.assertFalse(server.picco_ip_ok(bad), bad)
        code, _ = server.picco_buch_weiter("8.8.8.8", "a.epub", 3, io.BytesIO(b"abc"))
        self.assertEqual(code, 400)

    def test_bad_names_refused(self):
        for name in ("", "../x.epub", "a/b.epub", 'a"b.epub'):
            code, _ = server.picco_buch_weiter("192.168.0.2", name, 3, io.BytesIO(b"abc"))
            self.assertEqual(code, 400, name)

    def test_book_reaches_upload_with_overwrite(self):
        httpd = HTTPServer(("127.0.0.1", 0), FakePicco)
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        orig = server.picco_ip_ok
        server.picco_ip_ok = lambda ip: True
        try:
            data = b"PK" + bytes(range(256)) * 600
            code, res = server.picco_buch_weiter("127.0.0.1", "Liebe - Precht, R.epub", len(data), io.BytesIO(data), port=httpd.server_address[1])
        finally:
            server.picco_ip_ok = orig
            httpd.shutdown()
        self.assertEqual((code, res), (200, {"ok": True}))
        s = FakePicco.seen
        self.assertEqual(s["path"], "/upload?path=%2F&overwrite=1")
        self.assertIn("multipart/form-data; boundary=", s["type"])
        self.assertIn(b'filename="Liebe - Precht, R.epub"', s["body"])
        self.assertIn(data, s["body"])

    def test_unreachable_picco_is_a_clear_error(self):
        orig = server.picco_ip_ok
        server.picco_ip_ok = lambda ip: True
        try:
            code, res = server.picco_buch_weiter("127.0.0.1", "a.epub", 3, io.BytesIO(b"abc"), port=1)
        finally:
            server.picco_ip_ok = orig
        self.assertEqual(code, 502)
        self.assertIn("not reachable", res["error"])


if __name__ == "__main__":
    unittest.main()
