"""Shared helpers: start server.py on a free port with a temp data folder."""
import os, socket, subprocess, sys, tempfile, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


class Server:
    def __init__(self, root=None, speicher=False, host=None, extra=None):
        self.root = root or ROOT
        self.speicher = speicher      # False: server.py --no-speicher, so tests that share one server do not get the state of earlier tests back (server copy: SicherungTest, test_server)
        self.port = free_port()
        self.data = tempfile.mkdtemp(prefix="heinz-test-")
        self.extra = extra or []      # more server.py arguments
        self.host = host              # None: default of server.py (127.0.0.1)
        self.proc = None

    @property
    def base(self):
        return "http://127.0.0.1:%d" % self.port

    def start(self):
        self.proc = subprocess.Popen(
            [sys.executable, os.path.join(self.root, "server.py"),
             "--port", str(self.port), "--data", self.data, "--vitals-interval", "0"] + ([] if self.speicher else ["--no-speicher"]) + (["--host", self.host] if self.host else []) + self.extra,
            cwd=self.root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(50):
            try:
                urllib.request.urlopen(self.base + "/api/ping", timeout=1).read()
                return self
            except Exception:
                time.sleep(0.1)
        raise RuntimeError("server did not start")

    def stop(self):
        if self.proc:
            self.proc.terminate()
            self.proc.wait(timeout=5)


# ---- Glocke (Meldungsverlauf) des Dashboards: seit 01.12.2026 statt der Hinweisbänder (#cfg-auto, #draft-note, #bild-note, #store-note) ----
def glocke_zeile(page, mid):
    return page.locator("#mv-list .mv-row[data-id='%s']" % mid)


def glocke_wait(page, mid, timeout=15000):
    page.wait_for_selector("#mv-list .mv-row[data-id='%s']" % mid, state="attached", timeout=timeout)


def glocke_text(page, mid):
    return glocke_zeile(page, mid).first.text_content() or ""


def glocke_leer(page, mid):
    return glocke_zeile(page, mid).count() == 0
