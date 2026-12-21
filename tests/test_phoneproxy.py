"""phoneproxy.py: the tablet as a thin window on the phone (AIUIheinz-EInk). The "phone" is a real server.py with a fake Ollama behind it."""
import http.client, http.server, json, os, subprocess, sys, tempfile, threading, time, unittest, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server, free_port, ROOT
from playwright.sync_api import sync_playwright

TMP = tempfile.mkdtemp(prefix="heinz-phoneproxy-")      # the saved address goes here (data/ does not exist in a fresh clone)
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


def start_proxy(phone_url, extra=None, env=None):
    port = free_port()
    args = ["--phone", phone_url] if phone_url else []
    e = dict(os.environ, HEINZ_PHONE_FILE=os.path.join(TMP, "test_phone_%d.txt" % port)); e.update(env or {})
    proc = subprocess.Popen([sys.executable, os.path.join(ROOT, "phoneproxy.py")] + args + ["--port", str(port)] + (extra or []), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=e)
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

    def test_backup_of_the_phone_stays_the_phones(self):
        o = "http://127.0.0.1:%d" % self.port
        st, d = self.req("GET", "/api/speicher"); self.assertEqual(st, 200); self.assertTrue(json.loads(d)["aus"])      # the tablet browser sees the backup as switched off
        st, _ = self.req("PUT", "/api/speicher/heinz_proxytest", b'{"a": 1}', dict(H, Origin=o)); self.assertEqual(st, 200)
        st, _ = self.req("GET", "/api/speicher/heinz_proxytest", port=self.phone.port); self.assertEqual(st, 404)       # nothing arrived at the phone
        self.assertEqual(self.req("GET", "/api/speicher/heinz_proxytest")[0], 404)

    def test_only_reading_and_model_requests_pass(self):
        o = dict(H, Origin="http://127.0.0.1:%d" % self.port)
        for method, path in (("POST", "/api/share"), ("POST", "/api/wissen/import"), ("DELETE", "/api/wissen/quelle/x"),
                             ("POST", "/api/woerterbuch/import"), ("POST", "/teilen"), ("POST", "/api/teilen/abholen"), ("POST", "/api/seite"), ("PUT", "/api/files/x.txt"), ("DELETE", "/api/files/x.txt"),
                             ("POST", "/engine/ollama/api/pull"), ("POST", "/engine/ollama/api/delete"), ("DELETE", "/engine/ollama/api/delete")):
            st, d = self.req(method, path, b"{}" if method != "DELETE" else None, o)
            self.assertEqual(st, 403, (method, path)); self.assertEqual(json.loads(d)["kind"], "tablet_blocked")
        self.assertEqual(self.req("POST", "/api/share", b'{"on": true}', o, port=self.phone.port)[0], 403)    # and the phone itself still says no to a foreign origin
        self.assertFalse(json.loads(self.req("GET", "/api/share", port=self.phone.port)[1])["on"])
        self.assertEqual(self.req("GET", "/api/wissen")[0], 200)                                              # reading passes

    def _paket(self, wid, geraet, inhalt):
        return json.dumps({"art": "heinz-austausch", "version": 1, "werkzeug": wid, "geraet": geraet, "datum": "2026-12-19T20:00:00Z", "inhalt": inhalt}).encode()

    def test_austausch_tablet_reads_both_compartments_but_writes_only_its_own(self):
        o = dict(H, Origin="http://127.0.0.1:%d" % self.port)
        self.assertEqual(json.loads(self.req("GET", "/api/austausch/geraet")[1])["geraet"], "tablet")                  # the proxy answers for itself
        self.assertEqual(json.loads(self.req("GET", "/api/austausch/geraet", port=self.phone.port)[1])["geraet"], "handy")
        self.assertEqual(self.req("PUT", "/api/austausch/vom-handy/pt", self._paket("pt", "handy", {"a": 1}), dict(H, Origin="http://127.0.0.1:%d" % self.phone.port), port=self.phone.port)[0], 200)
        st, d = self.req("GET", "/api/austausch/vom-handy/pt"); self.assertEqual(st, 200); self.assertEqual(json.loads(d)["inhalt"], {"a": 1})       # reading passes
        self.assertTrue(any(e["werkzeug"] == "pt" for e in json.loads(self.req("GET", "/api/austausch")[1])["pakete"]))
        st, d = self.req("PUT", "/api/austausch/vom-handy/pt", self._paket("pt", "tablet", {"a": 99}), o)           # the compartment of the phone is closed to the tablet
        self.assertEqual(st, 403); self.assertEqual(json.loads(d)["kind"], "tablet_blocked")
        self.assertEqual(json.loads(self.req("GET", "/api/austausch/vom-handy/pt", port=self.phone.port)[1])["inhalt"], {"a": 1})
        for method, path in (("DELETE", "/api/austausch/vom-tablet/pt"), ("POST", "/api/austausch/vom-tablet/pt"), ("PUT", "/api/austausch/vom-tablet/Pt"), ("PUT", "/api/austausch/vom-tablet/a/b")):
            self.assertEqual(self.req(method, path, b"{}", o)[0], 403, (method, path))
        self.assertEqual(self.req("PUT", "/api/austausch/vom-tablet/pt", self._paket("pt", "tablet", {"b": 2}), o)[0], 200)      # its own compartment
        self.assertEqual(json.loads(self.req("GET", "/api/austausch/vom-tablet/pt", port=self.phone.port)[1])["inhalt"], {"b": 2})
        # a header forged by the page does not help: the proxy sets it itself, and with --allow-writes the compartment of the phone stays closed
        proc, port = start_proxy(self.phone.base, ["--allow-writes"])
        try:
            oo = dict(H, Origin="http://127.0.0.1:%d" % port, **{"X-Heinz-Geraet": "handy"})
            self.assertEqual(self.req("PUT", "/api/austausch/vom-handy/pt", self._paket("pt", "tablet", {"a": 99}), oo, port=port)[0], 403)
        finally:
            proc.terminate(); proc.wait(timeout=5)
        self.assertEqual(json.loads(self.req("GET", "/api/austausch/vom-handy/pt", port=self.phone.port)[1])["inhalt"], {"a": 1})

    def test_allow_writes_lifts_the_block(self):
        proc, port = start_proxy(self.phone.base, ["--allow-writes"])
        try:
            st, d = self.req("POST", "/api/share", b'{"on": true}', dict(H, Origin="http://127.0.0.1:%d" % port), port=port)
            self.assertNotEqual(json.loads(d).get("kind"), "tablet_blocked")      # reaches the phone, which answers for itself
            self.req("POST", "/api/share", b'{"on": false}', dict(H, Origin="http://127.0.0.1:%d" % port), port=port)      # leave the shared phone as it was
        finally:
            proc.terminate(); proc.wait(timeout=5)

    def test_streamed_answer_arrives_in_pieces(self):
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        c.request("POST", "/engine/ollama/api/chat", body=b"{}", headers={"Content-Type": "application/json", "Origin": "http://127.0.0.1:%d" % self.port})
        r = c.getresponse(); self.assertIn(b'"i": 0', r.readline()); self.assertIn(b'"i": 2', r.read()); c.close()

    def test_phone_not_reachable_says_so(self):
        proc, port = start_proxy("http://127.0.0.1:1")
        try:
            st, d = self.req("GET", "/", port=port)
            self.assertEqual(st, 502); self.assertIn(b"not reachable", d); self.assertIn(b"Search the phone", d)
        finally:
            proc.terminate(); proc.wait(timeout=5)

    def test_update_button_pulls_only_the_tablets_own_copy(self):
        import shutil, tempfile
        tmp = tempfile.mkdtemp(); env = dict(os.environ, GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@t", GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@t")
        def git(*a, cwd): subprocess.run(["git"] + list(a), cwd=cwd, env=env, check=True, capture_output=True)
        bare, work, tab = os.path.join(tmp, "bare.git"), os.path.join(tmp, "work"), os.path.join(tmp, "tab")
        git("init", "-q", "--bare", "-b", "main", bare, cwd=tmp); git("clone", "-q", bare, work, cwd=tmp)
        shutil.copy(os.path.join(ROOT, "phoneproxy.py"), work); git("add", ".", cwd=work); git("commit", "-qm", "one", cwd=work); git("push", "-q", "origin", "HEAD:main", cwd=work)
        git("clone", "-q", bare, tab, cwd=tmp)
        port = free_port()
        proc = subprocess.Popen([sys.executable, os.path.join(tab, "phoneproxy.py"), "--phone", self.phone.base, "--port", str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            for _ in range(50):
                try: self.req("GET", "/api/engines", port=port); break
                except OSError: time.sleep(0.1)
            h = dict(H, Origin="http://127.0.0.1:%d" % port)
            self.assertEqual(self.req("POST", "/api/update", b"{}", {"Origin": h["Origin"]}, port=port)[0], 403)         # without X-Heinz
            st, d = self.req("POST", "/api/update", b"{}", h, port=port); j = json.loads(d)
            self.assertEqual(st, 200); self.assertFalse(j["changed"])
            open(os.path.join(work, "notes.txt"), "w").write("x"); git("add", ".", cwd=work); git("commit", "-qm", "two", cwd=work); git("push", "-q", "origin", "HEAD:main", cwd=work)
            j = json.loads(self.req("POST", "/api/update", b"{}", h, port=port)[1])
            self.assertTrue(j["changed"]); self.assertFalse(j["restarting"]); self.assertEqual(j["files"], ["notes.txt"])
            self.assertTrue(os.path.isfile(os.path.join(tab, "notes.txt")))
            with open(os.path.join(work, "phoneproxy.py"), "a") as f: f.write("\n# changed\n")
            git("commit", "-qam", "three", cwd=work); git("push", "-q", "origin", "HEAD:main", cwd=work)
            j = json.loads(self.req("POST", "/api/update", b"{}", h, port=port)[1]); self.assertTrue(j["restarting"])
            for _ in range(60):                                          # restarts itself and answers again
                time.sleep(0.2)
                try:
                    if self.req("GET", "/api/ping", port=port)[0] == 200: break
                except OSError: pass
            else: self.fail("proxy did not come back")
            self.assertIn("# changed", open(os.path.join(tab, "phoneproxy.py")).read())
        finally:
            proc.terminate(); proc.wait(timeout=5); shutil.rmtree(tmp, ignore_errors=True)

    def test_short_commands_script_is_safe_to_repeat(self):
        import tempfile
        home = tempfile.mkdtemp(); env = dict(os.environ, HOME=home)
        run = lambda *a: subprocess.run(["bash", os.path.join(ROOT, "kurzbefehle.sh")] + list(a), env=env, capture_output=True, text=True)
        self.assertNotEqual(run().returncode, 0)                        # without pixel/tablet it explains and does nothing
        for _ in range(2): self.assertEqual(run("pixel").returncode, 0)
        rc = open(os.path.join(home, ".bashrc")).read()
        for a in ("heinzfreunde", "heinzstop", "heinzstatus", "tabletan", "tabletaus", "heinzstart"): self.assertEqual(rc.count("alias %s=" % a), 1)
        self.assertNotIn("alias heinztablet=", rc)
        sc = os.listdir(os.path.join(home, ".shortcuts")); self.assertEqual(sorted(sc), ["Heinz-Freunde", "Heinz-Start", "Heinz-Status", "Heinz-Stopp", "Tablet-An", "Tablet-Aus"])
        self.assertIn("--warten", open(os.path.join(home, ".shortcuts", "Heinz-Status")).read())
        self.assertNotIn("--warten", open(os.path.join(home, ".shortcuts", "Heinz-Freunde")).read())          # a server button must not wait for Enter
        self.assertEqual(run("tablet").returncode, 0)                   # the tablet gets only its own buttons and loses the phone's
        rc = open(os.path.join(home, ".bashrc")).read()
        self.assertEqual(rc.count("alias heinztablet="), 1); self.assertNotIn("alias heinzfreunde=", rc)
        self.assertEqual(sorted(os.listdir(os.path.join(home, ".shortcuts"))), ["Heinz-Tablet", "Heinz-Tablet-Stopp"])
        self.assertTrue(os.access(os.path.join(home, ".shortcuts", "Heinz-Tablet"), os.X_OK))

    def test_control_script_status_and_switching_the_tablet_on_and_off(self):
        env = dict(os.environ, HEINZ_URL=self.phone.base)
        sh = lambda c: subprocess.run(["bash", os.path.join(ROOT, "heinzsteuer.sh"), c], env=env, capture_output=True, text=True, timeout=30).stdout
        out = sh("status"); self.assertIn("Heinz-Server:   läuft", out); self.assertIn("Modelle teilen:", out)
        try:
            out = sh("tabletan"); self.assertIn("darf die Modelle nutzen", out); self.assertIn("Modelle teilen: AN", out)
            self.assertTrue(json.loads(self.req("GET", "/api/share", port=self.phone.port)[1])["on"])
            out = sh("tabletaus"); self.assertIn("abgeklemmt", out); self.assertIn("Modelle teilen: aus", out)
            self.assertFalse(json.loads(self.req("GET", "/api/share", port=self.phone.port)[1])["on"])
        finally:
            sh("tabletaus")
        env["HEINZ_URL"] = "http://127.0.0.1:1"                         # no server: says so instead of failing silently
        self.assertIn("Heinz-Server:   aus", sh("status")); self.assertIn("läuft nicht", sh("tabletan"))
        self.assertEqual(subprocess.run(["bash", "-n", os.path.join(ROOT, "heinzsteuer.sh")]).returncode, 0)

    def test_finds_the_phone_itself_and_remembers_it(self):
        env = {"HEINZ_SCAN_PREFIX": "127.0.0", "HEINZ_SCAN_HOSTS": "127.0.0.1", "HEINZ_SCAN_PORT": str(self.phone.port)}
        proc, port = start_proxy(None, env=env)                         # no --phone: found at start, exactly one candidate
        try:
            self.assertEqual(self.req("GET", "/api/ping", port=port)[0], 200)
            f = os.path.join(TMP, "test_phone_%d.txt" % port)
            self.assertIn(str(self.phone.port), open(f).read())
        finally:
            proc.terminate(); proc.wait(timeout=5)
        proc, port = start_proxy(None, env=dict(env, HEINZ_SCAN_PREFIX="127.0.9", HEINZ_SCAN_HOSTS="127.0.9.1", HEINZ_SCAN_PORT="1"))      # nothing to find: the page offers buttons, a choice switches
        try:
            st, d = self.req("GET", "/", port=port); self.assertEqual(st, 502); self.assertIn(b"Search the phone", d)
            o = {"Origin": "http://127.0.0.1:%d" % port, "Content-Type": "application/x-www-form-urlencoded"}
            self.assertEqual(self.req("POST", "/_proxy/find", b"", dict(o, Origin="http://evil.example"), port=port)[0], 403)
            st, d = self.req("POST", "/_proxy/use", b"addr=127.0.0.1:1", o, port=port); self.assertIn(b"does not answer", d)
            st, d = self.req("POST", "/_proxy/use", ("addr=127.0.0.1:%d" % self.phone.port).encode(), o, port=port); self.assertEqual(st, 303)
            self.assertEqual(self.req("GET", "/api/ping", port=port)[0], 200)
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
