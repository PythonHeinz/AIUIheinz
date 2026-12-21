#!/usr/bin/env python3
"""phoneproxy.py: the Heinz UI of the phone as a thin window on another device (e-ink tablet). Standard library only.

The tablet keeps no libraries, no models and no data of its own: this script listens on localhost and passes every request on to the Heinz server
of the phone (pages, saved data, Wikipedia, models). Because the browser sees "localhost", Chrome treats the page as secure and can install it as an app
without a browser bar (an address like http://192.168.x.y:3000 cannot).

Start (Termux on the tablet):   python phoneproxy.py            (finds the phone itself; the address is remembered in ~/.heinz_phone)
                                python phoneproxy.py --phone http://192.168.0.146:3000   (fixed address, never searches)
Needs on the phone: bash start.sh --host 0.0.0.0  and, for the models, "share models with other devices" switched on (hub, Set up).
Other network (hotspot, other Wi-Fi): nothing to type. When the saved address does not answer, the page offers "Search the phone" and lists what it found.
Port: --port 3000 (default). Open http://localhost:3000 in Chrome, then "Install app".

Protection of the phone (the phone is the master, the tablet must never change it): only reading passes. The proxy
- answers the server backup (/api/speicher) itself as "switched off": the tablet browser neither restores from nor writes into the phone's copy,
- lets only model requests through as POST (/engine/..., without pull, delete, create, copy, push of Ollama),
- refuses every other write on /api (update, sharing switch, imports, deleting sources, files) with 403.
The update button of the page does not touch the phone: this script answers POST /api/update itself with "git pull --ff-only" in its own folder
(the tablet's copy of the repo, which holds only this script) and restarts itself when phoneproxy.py changed.
Exchange of text with the phone (AIUIheinz-Austausch): the tablet may read /api/austausch (both compartments) and write ONLY /api/austausch/vom-tablet/<tool>; the proxy
answers /api/austausch/geraet itself ("tablet") and marks every forwarded request with X-Heinz-Geraet: tablet, so the phone refuses any other compartment too.
--allow-writes lifts the last two rules (not the backup rule and not the update rule). Test: tests/test_phoneproxy.py.
"""
import argparse
import http.client
import json
import os
import re
import socket
import subprocess
import sys
import threading
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

PHONE = {"host": "", "port": 3000, "fixed": False}
OPTS = {"allow_writes": False, "port": 3000}
SAVE = os.environ.get("HEINZ_PHONE_FILE") or os.path.join(os.path.expanduser("~"), ".heinz_phone")
SCAN_PORT = int(os.environ.get("HEINZ_SCAN_PORT") or 3000)
TABLET_PUT_OK = re.compile(r"^/api/austausch/vom-tablet/[a-z0-9][a-z0-9_-]{0,39}$")      # the only write of the tablet on /api besides the update of its own copy
ENGINE_WRITE_OK = re.compile(r"^/engine/(ollama/api/(chat|generate|embed|embeddings|show|tags|ps|version)|litert/v1/.*)$")
HOP = {"connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailers", "transfer-encoding", "upgrade", "content-length", "host"}
PAGE_HEAD = ("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>Heinz UI</title>"
             "<style>body{font-family:sans-serif;margin:1.5rem;max-width:34rem}button,input{font-size:1.1rem;padding:.7rem 1rem;margin:.3rem 0;width:100%;box-sizing:border-box}"
             "button{background:#222;color:#fff;border:0;border-radius:.5rem}</style><body>")


def lan_prefix():
    """First three parts of this device's address in the network (UDP connect sends nothing); '' if none."""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        a = s.getsockname()[0]
        s.close()
        return a.rsplit(".", 1)[0] if a and not a.startswith("127.") else ""
    except OSError:
        return ""


def is_heinz(host, port, timeout=0.5):
    """True if a Heinz server answers there (the signature of /api/ping)."""
    try:
        c = http.client.HTTPConnection(host, port, timeout=timeout)
        c.request("GET", "/api/ping")
        r = c.getresponse()
        d = json.loads(r.read(4096).decode("utf-8", "replace"))
        c.close()
        return r.status == 200 and d.get("ok") is True and "version" in d and "data" in d
    except (OSError, ValueError, AttributeError):
        return False


def find_phones(prefix=None):
    """Heinz servers in this network (scans the 254 addresses of the own /24, a short second); the own device is left out."""
    env = os.environ.get("HEINZ_SCAN_PREFIX")           # tests only
    prefix = env or (lan_prefix() if prefix is None else prefix)
    if not prefix:
        return []
    own = set()
    try:
        if not env:
            own.add(socket.gethostbyname(socket.gethostname()))
    except OSError:
        pass
    hosts = ["%s.%d" % (prefix, n) for n in range(1, 255)]
    if os.environ.get("HEINZ_SCAN_HOSTS"):               # tests only
        hosts = os.environ["HEINZ_SCAN_HOSTS"].split(",")
    with ThreadPoolExecutor(max_workers=64) as ex:
        res = list(ex.map(lambda h: is_heinz(h, SCAN_PORT, 0.4), hosts))
    return [h for h, ok in zip(hosts, res) if ok and h not in own]


APP_DIR = os.path.dirname(os.path.abspath(__file__))


def _git(args):
    return subprocess.run(["git"] + args, cwd=APP_DIR, capture_output=True, text=True, timeout=90, env=dict(os.environ, GIT_TERMINAL_PROMPT="0"))


def tablet_update():
    """git pull --ff-only in the folder of this script (fixed command, no user input). Same answer shape as the phone's /api/update."""
    if not os.path.isdir(os.path.join(APP_DIR, ".git")):
        return 409, {"ok": False, "error": "not a git checkout"}
    try:
        old = _git(["rev-parse", "HEAD"]).stdout.strip()
        pull = _git(["pull", "--ff-only"])
        out = (pull.stdout + pull.stderr).strip()[-500:]
        if pull.returncode != 0:
            return 409, {"ok": False, "error": "git pull failed", "output": out}
        new = _git(["rev-parse", "HEAD"]).stdout.strip()
        files = [f for f in _git(["diff", "--name-only", old, new]).stdout.split("\n") if f] if new != old else []
        short = lambda h: _git(["rev-parse", "--short", h]).stdout.strip() if h else ""
        return 200, {"ok": True, "changed": new != old, "files": files, "restarting": "phoneproxy.py" in files, "output": out, "from": short(old), "to": short(new), "date": "", "version": "tablet"}
    except FileNotFoundError:
        return 500, {"ok": False, "error": "git is not installed"}
    except subprocess.TimeoutExpired:
        return 504, {"ok": False, "error": "git pull timed out (no internet?)"}


def restart_self():
    """Start the (possibly updated) script with the same options in this process."""
    print("phoneproxy.py changed: restarting ...")
    sys.stdout.flush()
    os.execv(sys.executable, [sys.executable, os.path.join(APP_DIR, "phoneproxy.py")] + sys.argv[1:])


def load_saved():
    try:
        with open(SAVE, encoding="utf-8") as f:
            u = urlparse(f.read().strip())
        if u.hostname:
            return u.hostname, u.port or 80
    except OSError:
        pass
    return None


def remember():
    try:
        with open(SAVE, "w", encoding="utf-8") as f:
            f.write("http://%s:%d" % (PHONE["host"], PHONE["port"]))
    except OSError:
        pass


def find_page(found=None, msg=""):
    """Page shown when the phone does not answer: search button, found phones as buttons, field for an address."""
    h = PAGE_HEAD + "<h2>The phone is not reachable</h2><p>Saved address: %s</p>" % ("%s:%d" % (PHONE["host"], PHONE["port"]) if PHONE["host"] else "none")
    if msg:
        h += "<p>%s</p>" % msg
    for ip in found or []:
        h += "<form method=post action='/_proxy/use'><input type=hidden name=addr value='%s:%d'><button>Use the phone at %s</button></form>" % (ip, SCAN_PORT, ip)
    h += "<form method=post action='/_proxy/find'><button>Search the phone</button></form>"
    h += "<form method=post action='/_proxy/use'><input name=addr placeholder='192.168.0.146:3000'><button>Use this address</button></form>"
    h += "<p>On the phone: start with <code>heinzfreunde</code> (or <code>bash start.sh --host 0.0.0.0</code>) and switch on \"share models\" in the hub.</p>"
    return h.encode()


class Proxy(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.0"      # the end of the connection ends the answer: streamed answers need no length
    server_version = "HeinzPhoneProxy/1"

    def log_message(self, fmt, *args):
        pass

    def _send(self, code, body, ctype="text/html; charset=utf-8"):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _own_origin(self):
        o = self.headers.get("Origin")
        return not o or urlparse(o).netloc == self.headers.get("Host", "")

    def _control(self, path):
        """Own pages of the proxy (/_proxy/...): search, choose, enter. Only POST from the own origin."""
        if self.command != "POST" or not self._own_origin():
            self._send(403, b"forbidden", "text/plain")
            return
        n = int(self.headers.get("Content-Length") or 0)
        form = parse_qs(self.rfile.read(n).decode("utf-8", "replace")) if n else {}
        if path == "/_proxy/find":
            found = find_phones()
            self._send(200, find_page(found, "" if found else "No phone found in this network. Is it started with heinzfreunde?"))
            return
        if path == "/_proxy/use":
            u = urlparse("http://" + (form.get("addr") or [""])[0].strip().replace("http://", ""))
            if u.hostname and is_heinz(u.hostname, u.port or 80, 2):
                PHONE["host"], PHONE["port"] = u.hostname, u.port or 80
                remember()
                self.send_response(303)
                self.send_header("Location", "/")
                self.send_header("Content-Length", "0")
                self.end_headers()
            else:
                self._send(200, find_page(None, "That address does not answer as a Heinz server."))
            return
        self._send(404, b"not found", "text/plain")

    def _blocked(self, path):
        """Why this request must not reach the phone (None: let it pass)."""
        if self.command in ("GET", "HEAD", "OPTIONS"):
            return None
        if path.startswith("/engine/"):
            return None if (self.command == "POST" and ENGINE_WRITE_OK.match(path)) or OPTS["allow_writes"] else "engine"
        if path.startswith("/api/austausch/") and self.command == "PUT" and TABLET_PUT_OK.match(path):
            return None
        if (path.startswith("/api/") or path == "/teilen") and not OPTS["allow_writes"]:
            return "write"          # /teilen is the share entry of the phone (Teilen › Heinz UI): the tablet does not feed the phone's store
        if path.startswith("/api/austausch/"):
            return "austausch"          # even with --allow-writes the tablet never writes into the compartment of the phone
        return None

    def _forward(self):
        path = urlparse(self.path).path
        if path.startswith("/_proxy/"):
            self._control(path)
            return
        if path == "/api/speicher" or path.startswith("/api/speicher/"):
            # the server backup of the phone stays the phone's: the tablet browser sees it as switched off (same answer as the phone's own --no-speicher)
            if path == "/api/speicher":
                self._send(200, json.dumps({"aus": True, "keys": []}).encode(), "application/json; charset=utf-8")
            elif self.command in ("GET", "HEAD"):
                self._send(404, b'{"error": "not found"}', "application/json; charset=utf-8")
            else:
                self.rfile.read(int(self.headers.get("Content-Length") or 0))
                self._send(200, b'{"ok": true, "aus": true}', "application/json; charset=utf-8")
            return
        if path == "/api/update" and self.command == "POST":
            self.rfile.read(int(self.headers.get("Content-Length") or 0))
            if not self.headers.get("X-Heinz") or not self._own_origin():
                self._send(403, b'{"error": "forbidden"}', "application/json; charset=utf-8")
                return
            code, res = tablet_update()
            self._send(code, json.dumps(res).encode(), "application/json; charset=utf-8")
            if res.get("restarting"):
                threading.Timer(0.7, restart_self).start()
            return
        if path == "/api/austausch/geraet" and self.command in ("GET", "HEAD"):
            self._send(200, b'{"geraet": "tablet"}', "application/json; charset=utf-8")
            return
        why = self._blocked(path)
        if why:
            self.rfile.read(int(self.headers.get("Content-Length") or 0))
            self._send(403, json.dumps({"error": "blocked by the tablet window: the phone is the master", "kind": "tablet_blocked", "what": why}).encode(), "application/json; charset=utf-8")
            return
        if path == "/api/engines":
            # the pages must talk to /engine/... of this origin, which the phone forwards to its models
            body = json.dumps({"via": True}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)
            return
        if not PHONE["host"]:
            self.rfile.read(int(self.headers.get("Content-Length") or 0))
            self._send(502, find_page())
            return
        body = None
        n = int(self.headers.get("Content-Length") or 0)
        if n:
            body = self.rfile.read(n)
        conn = None
        try:
            conn = http.client.HTTPConnection(PHONE["host"], PHONE["port"], timeout=900)
            try:
                conn.putrequest(self.command, self.path, skip_host=True, skip_accept_encoding=True)
                # Host and Origin stay as the browser sent them (localhost): the phone only accepts writes from the page's own origin
                conn.putheader("Host", self.headers.get("Host", "localhost"))
                for k, v in self.headers.items():
                    if k.lower() not in HOP and k.lower() != "x-heinz-geraet":
                        conn.putheader(k, v)
                conn.putheader("X-Heinz-Geraet", "tablet")
                if body is not None:
                    conn.putheader("Content-Length", str(len(body)))
                conn.endheaders(body)
                resp = conn.getresponse()
            except OSError:
                page = find_page()
                self.send_response(502)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(page)))
                self.end_headers()
                self.wfile.write(page)
                return
            self.send_response(resp.status)
            for k, v in resp.getheaders():
                if k.lower() not in HOP:
                    self.send_header(k, v)
            self.send_header("Connection", "close")
            self.end_headers()
            self.close_connection = True
            while True:
                chunk = resp.read1(8192)
                if not chunk:
                    break
                self.wfile.write(chunk)
                self.wfile.flush()
        except OSError:
            pass      # the browser went away: closing the connection to the phone stops a running answer
        finally:
            if conn:
                conn.close()

    do_GET = do_POST = do_PUT = do_DELETE = do_HEAD = do_PATCH = _forward


def main():
    ap = argparse.ArgumentParser(description="Heinz UI: thin window on the phone")
    ap.add_argument("--phone", help="fixed address of the Heinz server on the phone, e.g. http://192.168.0.146:3000 (without it the saved address is used and the phone can be searched)")
    ap.add_argument("--port", type=int, default=3000, help="port on this device (default 3000)")
    ap.add_argument("--allow-writes", action="store_true", help="also let writes, update and imports through to the phone (default: only reading and model requests)")
    args = ap.parse_args()
    OPTS["allow_writes"], OPTS["port"] = args.allow_writes, args.port
    if args.phone:
        u = urlparse(args.phone if "://" in args.phone else "http://" + args.phone)
        if not u.hostname:
            sys.exit("Cannot read the --phone address.")
        PHONE["host"], PHONE["port"], PHONE["fixed"] = u.hostname, u.port or 80, True
    else:
        saved = load_saved()
        if saved:
            PHONE["host"], PHONE["port"] = saved
        if not saved or not is_heinz(PHONE["host"], PHONE["port"], 1.5):
            print("Searching the phone in this network ...")
            found = find_phones()
            if len(found) == 1:
                PHONE["host"], PHONE["port"] = found[0], SCAN_PORT
                remember()
    try:
        httpd = ThreadingHTTPServer(("127.0.0.1", args.port), Proxy)
    except OSError as e:
        sys.exit("Cannot start on port %d: %s\nProbably an old copy is still running. Stop it with: pkill -f phoneproxy.py" % (args.port, e))
    print("Heinz UI of the phone: %s" % ("%s:%d" % (PHONE["host"], PHONE["port"]) if PHONE["host"] else "not found yet (the page offers a search)"))
    print("Open in Chrome:        http://localhost:%d/" % args.port)
    print("Stop with Ctrl+C")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
