"""Server tests, standard library only: python3 tests/test_server.py"""
import http.client, json, os, shutil, subprocess, sys, tempfile, time, unittest, urllib.error, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server

H = {"X-Heinz": "1"}


class ServerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(speicher=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.stop()

    def req(self, method, path, body=None, headers=None):
        c = http.client.HTTPConnection("127.0.0.1", self.srv.port, timeout=5)
        c.request(method, path, body=body, headers=headers or {})
        r = c.getresponse()
        data = r.read()
        c.close()
        return r.status, data

    def test_ping(self):
        st, data = self.req("GET", "/api/ping")
        self.assertEqual(st, 200)
        self.assertTrue(json.loads(data)["ok"])

    def test_app_has_a_version_number(self):
        with open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "VERSION.txt")) as f:
            v = f.read().strip()
        self.assertRegex(v, r"^\d+\.\d+")
        self.assertEqual(json.loads(self.req("GET", "/api/ping")[1])["app"]["version"], v)

    def test_pages_served(self):
        for p in ("/", "/dashboard.html", "/sheet.html", "/vitals.html", "/lib/core.js", "/lib/core.css", "/manifest.webmanifest", "/sw.js", "/icons/icon-192.png", "/tools/models/index.html", "/tools/filter/index.html"):
            st, _ = self.req("GET", p)
            self.assertEqual(st, 200, p)

    def test_blocked_paths(self):
        for p in ("/server.py", "/data", "/data/x.csv", "/start.sh", "/SERVER.PY"):
            st, _ = self.req("GET", p)
            self.assertEqual(st, 404, p)

    def test_tools_listing(self):
        st, data = self.req("GET", "/api/tools")
        self.assertEqual(st, 200)
        ids = [t["id"] for t in json.loads(data)["tools"]]
        self.assertEqual(ids, ["chat", "dashboard", "convert2", "models", "docheinz", "wikiheinz", "buchfrage", "rezeptblock", "mischpult", "modellkompass", "avprompt", "logbuch", "tonband", "satzkasten", "picco", "companion", "configs", "filter", "szenenwerkstatt", "hoerspiel", "stimmen", "sicherung", "companionadmin", "handbuch", "scan", "setup", "sheet", "hilfe", "studio", "inciheinz", "vitals"])

    def test_tools_apps_json_and_invalid_entries(self):
        d = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "tools", "zz-bad")
        os.makedirs(d, exist_ok=True)
        try:
            with open(os.path.join(d, "tool.json"), "w") as f:
                json.dump({"id": "zz-bad", "name": {"en": "x"}, "entry": "https://evil.example/"}, f)
            ids = [t["id"] for t in json.loads(self.req("GET", "/api/tools")[1])["tools"]]
            self.assertNotIn("zz-bad", ids)
        finally:
            os.remove(os.path.join(d, "tool.json")); os.rmdir(d)
        with open(os.path.join(self.srv.data, "apps.json"), "w") as f:
            json.dump({"enabled": ["chat", "sheet"]}, f)
        try:
            ids = [t["id"] for t in json.loads(self.req("GET", "/api/tools")[1])["tools"]]
            self.assertEqual(ids, ["chat", "sheet"])
        finally:
            os.remove(os.path.join(self.srv.data, "apps.json"))

    def test_unknown_api(self):
        st, _ = self.req("GET", "/api/nope")
        self.assertEqual(st, 404)

    def test_write_needs_header(self):
        st, _ = self.req("PUT", "/api/files/a.csv", b"x", {"Content-Length": "1"})
        self.assertEqual(st, 403)

    def test_foreign_origin(self):
        h = dict(H, Origin="http://evil.example")
        st, _ = self.req("PUT", "/api/files/a.csv", b"x", h)
        self.assertEqual(st, 403)

    def test_same_origin_roundtrip_and_trash(self):
        h = dict(H, Origin=self.srv.base)
        st, _ = self.req("PUT", "/api/files/test_a.csv", b"a,b\n1,2\n", h)
        self.assertEqual(st, 200)
        st, data = self.req("GET", "/api/files/test_a.csv")
        self.assertEqual((st, data), (200, b"a,b\n1,2\n"))
        st, data = self.req("GET", "/api/files")
        self.assertIn("test_a.csv", [f["name"] for f in json.loads(data)["files"]])
        st, _ = self.req("DELETE", "/api/files/test_a.csv", None, h)
        self.assertEqual(st, 200)
        st, _ = self.req("GET", "/api/files/test_a.csv")
        self.assertEqual(st, 404)
        trash = os.listdir(os.path.join(self.srv.data, "_trash"))
        self.assertEqual(len(trash), 1)
        self.assertTrue(trash[0].endswith("_test_a.csv"))

    def test_bad_names(self):
        for name in ("..%2Fserver.py", "a.exe", ".hidden.csv", "a%2Fb.csv", "x" * 80 + ".csv"):
            st, _ = self.req("PUT", "/api/files/" + name, b"x", H)
            self.assertEqual(st, 400, name)

    def test_too_large(self):
        c = http.client.HTTPConnection("127.0.0.1", self.srv.port, timeout=5)
        c.putrequest("PUT", "/api/files/big.csv")
        for k, v in H.items():
            c.putheader(k, v)
        c.putheader("Content-Length", str(50 * 1024 * 1024))
        c.endheaders()
        self.assertEqual(c.getresponse().status, 413)
        c.close()

    # ---------- Sicherung der Browserdaten: /api/speicher ----------
    def test_speicher_roundtrip_list_delete(self):
        sd = os.path.join(self.srv.data, "speicher")
        self.assertEqual(self.req("GET", "/api/speicher/heinz_settings")[0], 404)
        raw = json.dumps({"model": "gemma", "ä": 1}, ensure_ascii=False).encode("utf-8")
        st, _ = self.req("PUT", "/api/speicher/heinz_settings", raw, H)
        self.assertEqual(st, 200)
        st, data = self.req("GET", "/api/speicher/heinz_settings")
        self.assertEqual((st, data), (200, raw))
        keys = [k["key"] for k in json.loads(self.req("GET", "/api/speicher")[1])["keys"]]
        self.assertIn("heinz_settings", keys)
        self.assertTrue(os.path.isfile(os.path.join(sd, "heinz_settings.json")))
        self.assertFalse([n for n in os.listdir(sd) if n.endswith(".tmp")])
        st, _ = self.req("DELETE", "/api/speicher/heinz_settings", None, H)
        self.assertEqual(st, 200)
        self.assertEqual(self.req("GET", "/api/speicher/heinz_settings")[0], 404)
        self.assertEqual(self.req("DELETE", "/api/speicher/heinz_settings", None, H)[0], 404)

    # ---------- Austausch Pixel/Tablet: /api/austausch ----------
    def _paket(self, wid, datum="2026-12-19T20:00:00Z", geraet="handy", inhalt=None):
        return json.dumps({"art": "heinz-austausch", "version": 1, "werkzeug": wid, "geraet": geraet, "datum": datum, "inhalt": inhalt if inhalt is not None else {"x": 1}}).encode()

    def test_austausch_roundtrip_two_compartments_and_nothing_is_lost(self):
        self.assertEqual(json.loads(self.req("GET", "/api/austausch/geraet")[1])["geraet"], "handy")
        self.assertEqual(self.req("GET", "/api/austausch/vom-handy/szenenwerkstatt")[0], 404)
        self.assertEqual(self.req("PUT", "/api/austausch/vom-handy/szenenwerkstatt", self._paket("szenenwerkstatt"), H)[0], 200)
        self.assertEqual(self.req("PUT", "/api/austausch/vom-tablet/szenenwerkstatt", self._paket("szenenwerkstatt", geraet="tablet", inhalt={"y": 2}), H)[0], 200)
        liste = json.loads(self.req("GET", "/api/austausch")[1])["pakete"]
        self.assertEqual(sorted((e["fach"], e["werkzeug"], e["geraet"]) for e in liste if e["werkzeug"] == "szenenwerkstatt"), [("vom-handy", "szenenwerkstatt", "handy"), ("vom-tablet", "szenenwerkstatt", "tablet")])
        self.assertEqual(json.loads(self.req("GET", "/api/austausch/vom-handy/szenenwerkstatt")[1])["inhalt"], {"x": 1})
        self.assertEqual(json.loads(self.req("GET", "/api/austausch/vom-tablet/szenenwerkstatt")[1])["inhalt"], {"y": 2})
        self.assertEqual(self.req("PUT", "/api/austausch/vom-handy/szenenwerkstatt", self._paket("szenenwerkstatt", inhalt={"x": 3}), H)[0], 200)      # a newer package: the old one stays in _alt
        alt = os.path.join(self.srv.data, "austausch", "_alt", "vom-handy")
        self.assertTrue([n for n in os.listdir(alt) if n.startswith("szenenwerkstatt-")])
        self.assertEqual(json.loads(self.req("GET", "/api/austausch/vom-handy/szenenwerkstatt")[1])["inhalt"], {"x": 3})

    def test_austausch_rules(self):
        self.assertEqual(self.req("PUT", "/api/austausch/vom-handy/wiki", self._paket("wiki"), {})[0], 403)                                  # needs X-Heinz
        self.assertEqual(self.req("PUT", "/api/austausch/vom-handy/wiki", self._paket("wiki"), dict(H, Origin="http://evil.example"))[0], 403)
        for fach, wid in (("anderes", "wiki"), ("vom-handy", "..%2Fserver"), ("vom-handy", "Wiki"), ("vom-handy", "a" * 50)):
            self.assertEqual(self.req("PUT", "/api/austausch/%s/%s" % (fach, wid), self._paket("wiki"), H)[0], 400, (fach, wid))
            self.assertEqual(self.req("GET", "/api/austausch/%s/%s" % (fach, wid))[0], 400, (fach, wid))
        self.assertEqual(self.req("PUT", "/api/austausch/vom-handy/wiki", b'{"art": "heinz-austausch"', H)[0], 400)                    # damaged JSON
        self.assertEqual(self.req("PUT", "/api/austausch/vom-handy/wiki", self._paket("anderes"), H)[0], 400)                           # name in the package differs
        self.assertEqual(self.req("PUT", "/api/austausch/vom-handy/wiki", b'{"art": "x", "werkzeug": "wiki", "inhalt": {}}', H)[0], 400)
        self.assertEqual(self.req("GET", "/api/austausch/vom-handy/wiki")[0], 404)
        self.assertEqual(self.req("GET", "/data/austausch/vom-handy/wiki.json")[0], 404)                                                  # data/ is never served as a page

    def test_austausch_marked_tablet_writes_only_its_own_compartment(self):
        t = dict(H, **{"X-Heinz-Geraet": "tablet"})
        self.assertEqual(self.req("PUT", "/api/austausch/vom-handy/gesperrt", self._paket("gesperrt"), t)[0], 403)
        self.assertEqual(self.req("GET", "/api/austausch/vom-handy/gesperrt")[0], 404)
        self.assertEqual(self.req("PUT", "/api/austausch/vom-tablet/gesperrt", self._paket("gesperrt", geraet="tablet"), t)[0], 200)

    def test_speicher_write_needs_header_and_same_origin(self):
        self.assertEqual(self.req("PUT", "/api/speicher/heinz_a", b"1", {"Content-Length": "1"})[0], 403)
        h = dict(H, Origin="http://evil.example")
        self.assertEqual(self.req("PUT", "/api/speicher/heinz_a", b"1", h)[0], 403)
        self.assertEqual(self.req("DELETE", "/api/speicher/heinz_a", None, {})[0], 403)

    def test_speicher_only_allowed_keys(self):
        for key in ("..%2Fserver", "heinz_keys", "heinz_postfach", "heinz_idb_migration", "heinz_entwurf_chat", "other", "heinz", "heinz.x", "heinz_" + "a" * 90, "HEINZ_A"):
            self.assertEqual(self.req("PUT", "/api/speicher/" + key, b"1", H)[0], 400, key)
            self.assertEqual(self.req("GET", "/api/speicher/" + key)[0], 400, key)
        self.assertFalse(os.path.exists(os.path.join(self.srv.data, "heinz_keys.json")))

    def test_speicher_damaged_value_does_not_replace_good_file(self):
        self.assertEqual(self.req("PUT", "/api/speicher/heinz_good", b'{"a":1}', H)[0], 200)
        self.assertEqual(self.req("PUT", "/api/speicher/heinz_good", b'{"a":', H)[0], 400)
        self.assertEqual(self.req("PUT", "/api/speicher/heinz_good", b"\xff\xfe", H)[0], 400)
        self.assertEqual(self.req("GET", "/api/speicher/heinz_good")[1], b'{"a":1}')

    def test_speicher_keeps_old_state_per_day_for_seven_days(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location("server_mod", SERVER_PY)
        mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
        tmp = tempfile.mkdtemp(prefix="heinz-speicher-")
        try:
            mod.DATA_DIR = tmp
            self.assertIsNone(mod.speicher_put("heinz_x", b'{"v":1}'))
            day = time.strftime("%Y-%m-%d")
            self.assertIsNone(mod.speicher_put("heinz_x", b'{"v":2}'))
            snap = os.path.join(tmp, "speicher", "_alt", day, "heinz_x.json")
            self.assertEqual(open(snap, "rb").read(), b'{"v":1}')            # the first change of the day keeps the earlier state
            self.assertIsNone(mod.speicher_put("heinz_x", b'{"v":3}'))
            self.assertEqual(open(snap, "rb").read(), b'{"v":1}')            # one snapshot per day, not per write
            alt = os.path.join(tmp, "speicher", "_alt")
            for i in range(1, 10):
                os.makedirs(os.path.join(alt, "2020-01-%02d" % i))
            mod._speicher_snapshot("heinz_x")
            days = sorted(os.listdir(alt))
            self.assertEqual(len(days), 7)
            self.assertIn(day, days)
            self.assertTrue(mod.speicher_delete("heinz_x"))                  # a delete keeps the file in the day folder too
            self.assertFalse(os.path.exists(os.path.join(tmp, "speicher", "heinz_x.json")))
            self.assertTrue(os.path.exists(snap))
        finally:
            shutil.rmtree(tmp, ignore_errors=True)

    def test_speicher_can_be_switched_off(self):
        srv = Server(speicher=False).start()
        try:
            with urllib.request.urlopen(srv.base + "/api/speicher", timeout=3) as r:
                self.assertEqual(json.loads(r.read()), {"aus": True, "keys": []})
            c = http.client.HTTPConnection("127.0.0.1", srv.port, timeout=5)
            c.request("PUT", "/api/speicher/heinz_a", body=b"1", headers=H); self.assertEqual(c.getresponse().status, 404); c.close()
            self.assertFalse(os.path.exists(os.path.join(srv.data, "speicher")))
        finally:
            srv.stop()

    def test_host_default_is_local_only(self):
        # without --host the server listens on 127.0.0.1 only (not on 0.0.0.0)
        import socket
        lan = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            lan.connect(("8.8.8.8", 80)); ip = lan.getsockname()[0]
        except OSError:
            self.skipTest("no network address besides loopback")
        finally:
            lan.close()
        if ip.startswith("127."):
            self.skipTest("no network address besides loopback")
        with self.assertRaises(OSError):
            http.client.HTTPConnection(ip, self.srv.port, timeout=2).request("GET", "/api/ping")

    def test_host_option_opens_the_server(self):
        import socket
        lan = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            lan.connect(("8.8.8.8", 80)); ip = lan.getsockname()[0]
        except OSError:
            self.skipTest("no network address besides loopback")
        finally:
            lan.close()
        if ip.startswith("127."):
            self.skipTest("no network address besides loopback")
        srv = Server(host="0.0.0.0").start()
        try:
            c = http.client.HTTPConnection(ip, srv.port, timeout=5)
            c.request("GET", "/api/ping"); r = c.getresponse()
            self.assertEqual(r.status, 200); self.assertTrue(json.loads(r.read())["ok"]); c.close()
        finally:
            srv.stop()

    def test_post_not_allowed(self):
        st, _ = self.req("POST", "/api/files/a.csv", b"x", H)
        self.assertEqual(st, 405)



class ShareTest(unittest.TestCase):
    """Sharing the local engines with other devices (/engine/..., /api/share). Other devices are simulated with the source address 127.0.0.3
    (the server listens on 0.0.0.0 and sees a client address that is neither 127.0.0.1 nor its own address); Linux only."""

    @classmethod
    def setUpClass(cls):
        import http.server, threading

        class Fake(http.server.BaseHTTPRequestHandler):
            protocol_version = "HTTP/1.0"
            def log_message(self, *a): pass
            def do_GET(self):
                body = b'{"models": [{"name": "fake:1b"}]}'
                self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
            def do_POST(self):
                n = int(self.headers.get("Content-Length") or 0); self.rfile.read(n)
                self.send_response(200); self.send_header("Content-Type", "application/x-ndjson"); self.end_headers()
                for i in range(3):
                    self.wfile.write(b'{"i": %d}\n' % i); self.wfile.flush(); time.sleep(0.4)

        cls.fake = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Fake)
        threading.Thread(target=cls.fake.serve_forever, daemon=True).start()
        cls.srv = Server(host="0.0.0.0", extra=["--ollama-url", "http://127.0.0.1:%d" % cls.fake.server_port, "--litert-url", "http://127.0.0.1:1"]).start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.stop(); cls.fake.shutdown()

    def own(self, method, path, body=None, headers=None):
        c = http.client.HTTPConnection("127.0.0.1", self.srv.port, timeout=5)
        c.request(method, path, body=body, headers=headers or {}); r = c.getresponse(); d = r.read(); c.close()
        return r.status, d

    def other(self, method, path, body=None, headers=None, timeout=5):
        c = http.client.HTTPConnection("127.0.0.2", self.srv.port, timeout=timeout, source_address=("127.0.0.3", 0))
        c.request(method, path, body=body, headers=headers or {})
        return c

    def set_share(self, on):
        st, d = self.own("POST", "/api/share", json.dumps({"on": on}).encode(), dict(H, **{"Content-Type": "application/json"}))
        self.assertEqual(st, 200); self.assertEqual(json.loads(d)["on"], on)

    def test_flow(self):
        self.set_share(False)
        st, d = self.own("GET", "/api/share"); j = json.loads(d)
        self.assertTrue(j["open"]); self.assertFalse(j["on"]); self.assertTrue(j["mayChange"])
        # off: another device is refused, the device itself still passes
        c = self.other("GET", "/engine/ollama/api/tags"); r = c.getresponse()
        self.assertEqual(r.status, 403); self.assertEqual(json.loads(r.read())["kind"], "sharing_off"); c.close()
        self.assertEqual(self.own("GET", "/engine/ollama/api/tags")[0], 200)
        # another device may neither switch it on nor read it as changeable
        c = self.other("POST", "/api/share", json.dumps({"on": True}).encode(), dict(H, **{"Content-Type": "application/json"})); r = c.getresponse()
        self.assertEqual(r.status, 403); r.read(); c.close()
        c = self.other("GET", "/api/share"); self.assertFalse(json.loads(c.getresponse().read())["mayChange"]); c.close()
        # on: the request is forwarded
        self.set_share(True)
        c = self.other("GET", "/engine/ollama/api/tags"); r = c.getresponse()
        self.assertEqual(r.status, 200); self.assertEqual(json.loads(r.read())["models"][0]["name"], "fake:1b"); c.close()
        # a streamed answer arrives piece by piece and shows as "in use" meanwhile
        c = self.other("POST", "/engine/ollama/api/chat", b"{}", {"Content-Type": "application/json"}, timeout=10); r = c.getresponse()
        first = r.readline(); self.assertIn(b'"i": 0', first)
        st, d = self.own("GET", "/api/share"); cl = json.loads(d)["clients"]
        self.assertEqual(cl[0]["ip"], "127.0.0.3"); self.assertEqual(cl[0]["active"], 1)
        rest = r.read(); self.assertIn(b'"i": 2', rest); c.close()
        time.sleep(0.3)
        st, d = self.own("GET", "/api/share"); cl = json.loads(d)["clients"]
        self.assertEqual(cl[0]["active"], 0); self.assertEqual(cl[0]["requests"], 1)
        # guards: foreign page origin, paths outside the engine API, engine that is down
        c = self.other("POST", "/engine/ollama/api/chat", b"{}", {"Origin": "http://evil.example"}); r = c.getresponse(); self.assertEqual(r.status, 403); r.read(); c.close()
        for bad in ("/engine/ollama/etc/passwd", "/engine/ollama/api/../x", "/engine/other/api/tags"):
            c = self.other("GET", bad); r = c.getresponse(); self.assertEqual(r.status, 404, bad); r.read(); c.close()
        c = self.other("GET", "/engine/litert/v1/models"); r = c.getresponse(); self.assertEqual(r.status, 502); r.read(); c.close()
        # off again: refused again
        self.set_share(False)
        c = self.other("GET", "/engine/ollama/api/tags"); r = c.getresponse(); self.assertEqual(r.status, 403); r.read(); c.close()

    def test_engines_from_chains_to_another_server(self):
        # a second server (the tablet's own copy) that takes its models from the first one (the phone, sharing is on there)
        self.set_share(True)
        srv2 = Server(extra=["--engines-from", self.srv.base]).start()
        try:
            with urllib.request.urlopen(srv2.base + "/api/engines", timeout=3) as r:
                self.assertTrue(json.loads(r.read())["via"])
            with urllib.request.urlopen(self.srv.base + "/api/engines", timeout=3) as r:
                self.assertFalse(json.loads(r.read())["via"])
            with urllib.request.urlopen(srv2.base + "/engine/ollama/api/tags", timeout=5) as r:
                self.assertEqual(json.loads(r.read())["models"][0]["name"], "fake:1b")
        finally:
            srv2.stop()

    def test_not_open_without_host(self):
        srv = Server().start()
        try:
            with urllib.request.urlopen(srv.base + "/api/share", timeout=3) as r:
                j = json.loads(r.read())
            self.assertFalse(j["open"]); self.assertFalse(j["on"])
        finally:
            srv.stop()


GITENV = dict(os.environ, GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@t", GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@t")
SERVER_PY = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "server.py")


def git(*args, cwd):
    return subprocess.run(["git"] + list(args), cwd=cwd, check=True, capture_output=True, text=True, env=GITENV)


class RelayTest(unittest.TestCase):
    """/relay/<name>: forwards to one fixed provider host; only with X-Heinz and X-Heinz-Online, only for the device itself."""
    @classmethod
    def setUpClass(cls):
        import http.server, threading
        cls.seen = []
        outer = cls
        class Fake(http.server.BaseHTTPRequestHandler):
            def log_message(self, *a): pass
            def _go(self):
                n = int(self.headers.get("Content-Length") or 0)
                body = self.rfile.read(n) if n else b""
                outer.seen.append((self.command, self.path, self.headers.get("Authorization"), body))
                if self.path.endswith("/boom"):
                    out = b'{"error":"nope"}'; code = 401
                else:
                    out = json.dumps({"data": [{"id": "anthropic/claude-opus-4.7"}]}).encode(); code = 200
                self.send_response(code); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out)
            do_GET = do_POST = _go
        cls.fake = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Fake)
        threading.Thread(target=cls.fake.serve_forever, daemon=True).start()
        os.environ["HEINZ_RELAY_TEST_UP"] = "http://127.0.0.1:%d/v1" % cls.fake.server_address[1]
        try:
            cls.srv = Server().start()
        finally:
            del os.environ["HEINZ_RELAY_TEST_UP"]

    @classmethod
    def tearDownClass(cls):
        cls.srv.stop(); cls.fake.shutdown()

    def req(self, method, path, body=None, headers=None):
        c = http.client.HTTPConnection("127.0.0.1", self.srv.port, timeout=5)
        c.request(method, path, body=body, headers=headers or {})
        r = c.getresponse(); data = r.read(); c.close()
        return r.status, data

    OK = {"X-Heinz": "1", "X-Heinz-Online": "1", "Authorization": "Bearer k1"}

    def test_the_service_worker_never_caches_relay_answers(self):
        st, d = self.req("GET", "/sw.js")
        self.assertIn(b"'/relay/'", d)   # a model list fetched with a key must not end up in the offline cache

    def test_get_and_post_are_forwarded_with_the_key_and_the_upstream_status_comes_back(self):
        st, d = self.req("GET", "/relay/wavespeed-llm/models", headers=self.OK)
        self.assertEqual((st, json.loads(d)["data"][0]["id"]), (200, "anthropic/claude-opus-4.7"))
        self.assertEqual(self.seen[-1][:3], ("GET", "/v1/models", "Bearer k1"))
        st, d = self.req("POST", "/relay/wavespeed-llm/chat/completions", body=b'{"model":"m"}', headers=dict(self.OK, **{"Content-Type": "application/json"}))
        self.assertEqual(st, 200); self.assertEqual(self.seen[-1], ("POST", "/v1/chat/completions", "Bearer k1", b'{"model":"m"}'))
        st, d = self.req("GET", "/relay/wavespeed-llm/boom", headers=self.OK)
        self.assertEqual(st, 401)

    def test_without_the_online_declaration_nothing_is_forwarded(self):
        n = len(self.seen)
        for h in ({"Authorization": "Bearer k1"}, {"X-Heinz": "1"}, {"X-Heinz-Online": "1"}):
            self.assertEqual(self.req("GET", "/relay/wavespeed-llm/models", headers=h)[0], 403)
        self.assertEqual(self.req("GET", "/relay/wavespeed-llm/models", headers=dict(self.OK, Origin="http://evil.example"))[0], 403)
        self.assertEqual(len(self.seen), n)

    def test_only_the_named_providers_and_clean_paths(self):
        n = len(self.seen)
        for p in ("/relay/other/models", "/relay/wavespeed-llm/../x", "/relay/wavespeed-llm/%2e%2e/x", "/relay/"):
            self.assertEqual(self.req("GET", p, headers=self.OK)[0], 404, p)
        self.assertIn(self.req("DELETE", "/relay/wavespeed-llm/models", headers=self.OK)[0], (404, 405, 501))
        self.assertEqual(len(self.seen), n)


class UpdateTest(unittest.TestCase):
    """POST /api/update with a local 'GitHub' (bare repo), a developer clone and the 'phone' clone that runs the server."""

    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="heinz-upd-")
        self.origin = os.path.join(self.tmp, "origin.git")
        self.work = os.path.join(self.tmp, "work")
        self.phone = os.path.join(self.tmp, "phone")
        git("init", "--bare", "-b", "main", self.origin, cwd=self.tmp)
        git("clone", self.origin, self.work, cwd=self.tmp)
        shutil.copy(SERVER_PY, os.path.join(self.work, "server.py"))
        with open(os.path.join(self.work, "index.html"), "w") as f:
            f.write("version one")
        with open(os.path.join(self.work, "VERSION.txt"), "w") as f:
            f.write("1.0\n")
        git("add", "-A", cwd=self.work)
        git("commit", "-m", "one", cwd=self.work)
        git("push", "origin", "HEAD:main", cwd=self.work)
        git("clone", self.origin, self.phone, cwd=self.tmp)
        self.srv = Server(root=self.phone).start()
        self.addCleanup(self.srv.stop)
        self.addCleanup(shutil.rmtree, self.tmp, True)

    def push_change(self, name, content):
        with open(os.path.join(self.work, name), "w") as f:
            f.write(content)
        git("add", "-A", cwd=self.work)
        git("commit", "-m", "change " + name, cwd=self.work)
        git("push", "origin", "HEAD:main", cwd=self.work)

    def post(self, headers=None):
        c = http.client.HTTPConnection("127.0.0.1", self.srv.port, timeout=30)
        c.request("POST", "/api/update", headers=headers if headers is not None else dict(H, Origin=self.srv.base))
        r = c.getresponse()
        data = json.loads(r.read())
        c.close()
        return r.status, data

    def get(self, path):
        with urllib.request.urlopen(self.srv.base + path, timeout=5) as r:
            return r.read().decode()

    def test_guard_header_and_origin(self):
        self.push_change("index.html", "version two")
        self.assertEqual(self.post({})[0], 403)
        self.assertEqual(self.post(dict(H, Origin="http://evil.example"))[0], 403)
        self.assertEqual(self.get("/index.html"), "version one", "a refused call must not update anything")

    def head(self):
        return git("rev-parse", "--short", "HEAD", cwd=self.phone).stdout.strip()

    def test_up_to_date(self):
        st, res = self.post()
        self.assertEqual(st, 200)
        self.assertTrue(res["ok"])
        self.assertFalse(res["changed"])
        self.assertFalse(res["restarting"])
        self.assertEqual(res["to"], self.head())

    def test_ping_and_update_report_the_version(self):
        app = json.loads(self.get("/api/ping"))["app"]
        first = self.head()
        self.assertEqual(app["commit"], first)
        self.assertEqual(app["version"], "1.0")
        self.assertRegex(app["date"], r"^\d{4}-\d{2}-\d{2}$")
        self.push_change("index.html", "version two")
        st, res = self.post()
        new = git("rev-parse", "--short", "HEAD", cwd=self.work).stdout.strip()
        self.assertEqual((res["from"], res["to"]), (first, new))
        self.assertEqual(json.loads(self.get("/api/ping"))["app"]["commit"], new, "ping shows the new version without restart")
        self.push_change("VERSION.txt", "1.1\n")
        self.assertEqual(self.post()[1]["version"], "1.1")
        self.assertEqual(json.loads(self.get("/api/ping"))["app"]["version"], "1.1", "version number is read again after an update")

    def test_page_change_is_pulled_without_restart(self):
        self.push_change("index.html", "version two")
        st, res = self.post()
        self.assertEqual((st, res["ok"], res["changed"], res["restarting"]), (200, True, True, False))
        self.assertEqual(res["files"], ["index.html"])
        self.assertEqual(self.get("/index.html"), "version two")
        self.assertEqual(json.loads(self.get("/api/ping"))["version"], "1")

    def test_server_change_restarts_the_server(self):
        with open(os.path.join(self.work, "server.py")) as f:
            src = f.read()
        self.assertIn('VERSION = "1"', src)
        self.push_change("server.py", src.replace('VERSION = "1"', 'VERSION = "2"'))
        st, res = self.post()
        self.assertEqual((st, res["restarting"]), (200, True))
        for _ in range(60):
            time.sleep(0.2)
            try:
                if json.loads(self.get("/api/ping"))["version"] == "2":
                    return
            except Exception:
                pass
        self.fail("server did not come back with the new version")

    def test_diverged_clone_fails_cleanly(self):
        with open(os.path.join(self.phone, "index.html"), "w") as f:
            f.write("local edit")
        git("commit", "-am", "local", cwd=self.phone)
        self.push_change("index.html", "version two")
        st, res = self.post()
        self.assertEqual(st, 409)
        self.assertFalse(res["ok"])
        self.assertTrue(res["output"])
        self.assertEqual(self.get("/index.html"), "local edit")

    def test_not_a_git_checkout(self):
        plain = os.path.join(self.tmp, "plain")
        os.makedirs(plain)
        shutil.copy(SERVER_PY, plain)
        srv = Server(root=plain).start()
        self.addCleanup(srv.stop)
        c = http.client.HTTPConnection("127.0.0.1", srv.port, timeout=5)
        c.request("POST", "/api/update", headers=dict(H, Origin=srv.base))
        r = c.getresponse()
        self.assertEqual(r.status, 409)
        self.assertEqual(json.loads(r.read())["error"], "not a git checkout")
        with urllib.request.urlopen(srv.base + "/api/ping", timeout=5) as p:
            self.assertIsNone(json.loads(p.read())["app"], "no version without git")

if __name__ == "__main__":
    unittest.main(verbosity=2)
