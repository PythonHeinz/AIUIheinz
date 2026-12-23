#!/usr/bin/env python3
"""Heinz UI server: serves the pages and stores tables as real files.

Start (in Termux, inside the ollama_ui folder):   python server.py
Options:                                          python server.py --port 3000 --data data

Uses only the Python standard library (nothing to install).
POST /api/update runs `git pull --ff-only` in this folder (needs X-Heinz header); if server.py changed, the server restarts itself.
GET /api/wiki/status and /api/wiki/artikel?titel=... read whole Wikipedia articles from a ZIM file (WikiHeinz, wikizim.py, read only):
python server.py --zim file.zim, or the environment variable HEINZ_ZIM, or the first *.zim in data/wiki/. Newer ZIM files need: pip install zstandard
Listens on 127.0.0.1 only by default, so other devices in the Wi-Fi cannot reach it.
Other devices can use the models on this device only if you also switch on "share models" (hub: Set up, or --share-engines):
the server then forwards /engine/ollama/... and /engine/litert/... to the local engines (they stay bound to localhost).
Models of another device (the tablet's own copy uses the phone's models): python server.py --engines-from http://<phone>:3000
Home network (e.g. for the e-ink tablet): python server.py --host 0.0.0.0   (or: bash start.sh --host 0.0.0.0). There is no password: use it only in a network where all devices are yours.
"""
import argparse
import http.client
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlparse

try:
    import wissenserver
except ImportError:        # an older checkout without the file: the server import stays off
    wissenserver = None
try:
    import dictserver
except ImportError:        # an older checkout without the file: the dictionary server import stays off
    dictserver = None
try:
    import seitenabruf
except ImportError:        # an older checkout without the file: fetching shared pages stays off
    seitenabruf = None
try:
    import kalenderabruf
except ImportError:        # an older checkout without the file: the Picco calendar fetch stays off
    kalenderabruf = None

VERSION = "1"
MAX_BYTES = 5 * 1024 * 1024
NAME_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9 _.\-]{0,63}\.(csv|json|txt)$")
BLOCKED_STATIC = ("/data", "/server.py", "/start.sh", "/wikizim.py", "/wissenserver.py", "/dictserver.py", "/kalenderabruf.py", "/seitenabruf.py", "/wikiholen.py")

VITALS_COLS = ["ts", "batt", "status", "plugged", "batt_temp", "cpu_temp", "mem_avail_mb", "mem_total_mb", "load1", "pressure"]
VITALS_INTERVAL = 60
VITALS_MAX_BYTES = 2 * 1024 * 1024
_vitals_lock = threading.Lock()
_vitals_latest = {}

APP_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(APP_DIR, "data")


# ---------- Wikipedia from a ZIM file (WikiHeinz, read only) ----------
WIKI_ZIM = ""            # explicit path (--zim or HEINZ_ZIM); empty = first *.zim in data/wiki/
_wiki = {"zim": None, "path": None, "error": None}
_wiki_lock = threading.Lock()


def wiki_zim():
    """-> (Zim | None, error dict | None). Opens the file once (lazily); an error is {"code": ..., "text": ...}."""
    with _wiki_lock:
        try:
            import wikizim
        except ImportError as e:
            return None, {"code": "module", "text": str(e)}
        path = wikizim.finde_zim(WIKI_ZIM, os.path.join(DATA_DIR, "wiki"))
        if not path:
            return None, {"code": "none", "text": "no ZIM file (data/wiki/*.zim, --zim or HEINZ_ZIM)"}
        if _wiki["zim"] is not None and _wiki["path"] == path:
            return _wiki["zim"], None
        try:
            _wiki["zim"], _wiki["path"] = wikizim.Zim(path), path
        except wikizim.ZimFehler as e:
            return None, {"code": e.code, "text": e.args[0]}
        return _wiki["zim"], None


def wiki_status():
    z, err = wiki_zim()
    if err:
        return {"available": False, "error": err["code"], "text": err["text"]}
    try:
        import wikizim
        z.cluster(0)             # tests decompression (zstd needs the package `zstandard`)
        out = {"available": True, **z.status()}
    except Exception as e:
        code = getattr(e, "code", "format")
        return {"available": False, "error": code, "text": str(e.args[0] if e.args else e)}
    return out


_update_lock = threading.Lock()
_app_version = None


def app_version(refresh=False):
    """Version number (VERSION.txt) plus short commit and date ({'version','commit','date'}); keys missing
    when unknown, None when nothing is known. Cached; read again after an update."""
    global _app_version
    if _app_version is None or refresh:
        _app_version = {}
        try:
            with open(os.path.join(APP_DIR, "VERSION.txt"), encoding="utf-8") as f:
                v = f.read().strip()[:20]
            if v:
                _app_version["version"] = v
        except OSError:
            pass
        if os.path.isdir(os.path.join(APP_DIR, ".git")):
            try:
                c = _git(["rev-parse", "--short", "HEAD"], timeout=10).stdout.strip()
                d = _git(["log", "-1", "--format=%cs"], timeout=10).stdout.strip()
                if c:
                    _app_version.update({"commit": c, "date": d})
            except Exception:
                pass
    return _app_version or None


def _git(args, timeout=90):
    env = dict(os.environ, GIT_TERMINAL_PROMPT="0", LC_ALL="C")   # never wait for a password
    return subprocess.run(["git", "-C", APP_DIR] + args, capture_output=True, text=True, timeout=timeout, env=env)


def update_from_git():
    """git pull --ff-only in the app folder (fixed command, no user input).
    Returns (http status, result dict). 'restarting' is true when server.py itself changed."""
    if not os.path.isdir(os.path.join(APP_DIR, ".git")):
        return 409, {"ok": False, "error": "not a git checkout"}
    if not _update_lock.acquire(blocking=False):
        return 409, {"ok": False, "error": "update already running"}
    try:
        old = _git(["rev-parse", "HEAD"]).stdout.strip()
        pull = _git(["pull", "--ff-only"])
        out = (pull.stdout + pull.stderr).strip()[-500:]
        if pull.returncode != 0:
            return 409, {"ok": False, "error": "git pull failed", "output": out}
        new = _git(["rev-parse", "HEAD"]).stdout.strip()
        files = []
        if new != old:
            files = [f for f in _git(["diff", "--name-only", old, new]).stdout.split("\n") if f]
        ver = app_version(refresh=True) or {}
        old_short = _git(["rev-parse", "--short", old]).stdout.strip() if old else ""
        return 200, {"ok": True, "changed": new != old, "files": files, "restarting": "server.py" in files or "wikizim.py" in files or "wissenserver.py" in files or "dictserver.py" in files or "kalenderabruf.py" in files or "seitenabruf.py" in files, "output": out,
                     "from": old_short, "to": ver.get("commit", ""), "date": ver.get("date", ""), "version": ver.get("version", "")}
    except FileNotFoundError:
        return 500, {"ok": False, "error": "git is not installed"}
    except subprocess.TimeoutExpired:
        return 504, {"ok": False, "error": "git pull timed out (no internet?)"}
    finally:
        _update_lock.release()


def _restart_self():
    """Start the (possibly updated) server.py with the same options in this process."""
    print("server.py changed: restarting ...")
    sys.stdout.flush()
    os.execv(sys.executable, [sys.executable, os.path.join(APP_DIR, "server.py")] + sys.argv[1:])


TOOL_ID_RE = re.compile(r"^[a-z][a-z0-9\-]{0,31}$")
TOOL_KEYS = ("id", "name", "desc", "icon", "entry", "color", "status", "order", "legacy", "area", "symbol", "appicon")


def load_tools():
    """Tool registry: every tools/<id>/tool.json describes one tool of the hub.

    Optional data/apps.json {"enabled": ["chat", ...]} limits the list.
    Broken or unknown entries are skipped, never fatal.
    """
    tools = []
    base = os.path.join(APP_DIR, "tools")
    if os.path.isdir(base):
        for d in sorted(os.listdir(base)):
            f = os.path.join(base, d, "tool.json")
            if not (TOOL_ID_RE.match(d) and os.path.isfile(f)):
                continue
            try:
                with open(f, encoding="utf-8") as fh:
                    raw = json.load(fh)
            except (OSError, ValueError):
                continue
            if not isinstance(raw, dict) or raw.get("id") != d or not isinstance(raw.get("entry"), str):
                continue
            entry = raw["entry"]
            if "://" in entry or entry.startswith("//") or ".." in entry:
                continue
            tools.append({k: raw[k] for k in TOOL_KEYS if k in raw})
    enabled = None
    try:
        with open(os.path.join(DATA_DIR, "apps.json"), encoding="utf-8") as fh:
            e = json.load(fh).get("enabled")
            if isinstance(e, list):
                enabled = [str(x) for x in e]
    except (OSError, ValueError, AttributeError):
        pass
    if enabled is not None:
        tools = [t for t in tools if t["id"] in enabled]
    tools.sort(key=lambda t: (t.get("order", 100) if isinstance(t.get("order", 100), (int, float)) else 100, t["id"]))
    return tools


def _run_json(cmd, timeout=6):
    """Run a Termux:API command and parse its JSON output. None on any problem."""
    if not shutil.which(cmd[0]):
        return None
    try:
        out = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout).stdout
        return json.loads(out)
    except Exception:
        return None


def _read_meminfo():
    try:
        d = {}
        with open("/proc/meminfo") as f:
            for line in f:
                k, v = line.split(":", 1)
                d[k] = int(v.split()[0])
        return round(d.get("MemAvailable", 0) / 1024), round(d.get("MemTotal", 0) / 1024)
    except Exception:
        return None, None


def _read_cpu_temp():
    best = None
    try:
        base = "/sys/class/thermal"
        for z in os.listdir(base):
            if not z.startswith("thermal_zone"):
                continue
            try:
                with open(os.path.join(base, z, "temp")) as f:
                    v = int(f.read().strip())
                v = v / 1000.0 if abs(v) > 200 else float(v)
                if 5 < v < 120 and (best is None or v > best):
                    best = v
            except Exception:
                pass
    except Exception:
        pass
    return None if best is None else round(best, 1)


def _read_pressure():
    j = _run_json(["termux-sensor", "-s", "pressure", "-n", "1"], timeout=3)
    try:
        for _, v in j.items():
            return round(float(v["values"][0]), 1)
    except Exception:
        return None
    return None


def sample_vitals():
    """One reading. Every field may be None when the phone does not expose it."""
    b = _run_json(["termux-battery-status"]) or {}
    avail, total = _read_meminfo()
    try:
        load1 = round(os.getloadavg()[0], 2)
    except Exception:
        load1 = None
    row = {
        "ts": int(time.time()),
        "batt": b.get("percentage"),
        "status": b.get("status"),
        "plugged": b.get("plugged"),
        "batt_temp": b.get("temperature"),
        "cpu_temp": _read_cpu_temp(),
        "mem_avail_mb": avail,
        "mem_total_mb": total,
        "load1": load1,
        "pressure": _read_pressure(),
    }
    with _vitals_lock:
        _vitals_latest.clear()
        _vitals_latest.update(row)
    return row


def _vitals_path():
    d = os.path.join(DATA_DIR, "vitals")
    os.makedirs(d, exist_ok=True)
    return os.path.join(d, "vitals.csv")


def _log_vitals(row):
    p = _vitals_path()
    new = not os.path.exists(p)
    if not new and os.path.getsize(p) > VITALS_MAX_BYTES:
        os.replace(p, p.replace("vitals.csv", "vitals.old.csv"))
        new = True
    with open(p, "a", encoding="utf-8") as f:
        if new:
            f.write(",".join(VITALS_COLS) + "\n")
        f.write(",".join("" if row[c] is None else str(row[c]) for c in VITALS_COLS) + "\n")


def vitals_loop(interval):
    while True:
        try:
            _log_vitals(sample_vitals())
        except Exception as e:
            sys.stderr.write("vitals error: %s\n" % e)
        time.sleep(interval)


def vitals_history(hours, max_points=500):
    p = _vitals_path()
    if not os.path.exists(p):
        return []
    since = time.time() - hours * 3600
    rows = []
    with open(p, encoding="utf-8") as f:
        next(f, None)
        for line in f:
            parts = line.rstrip("\n").split(",")
            if len(parts) != len(VITALS_COLS):
                continue
            try:
                if int(parts[0]) < since:
                    continue
            except ValueError:
                continue
            row = []
            for c, v in zip(VITALS_COLS, parts):
                if v == "":
                    row.append(None)
                elif c in ("status", "plugged"):
                    row.append(v)
                else:
                    try:
                        row.append(float(v))
                    except ValueError:
                        row.append(None)
            rows.append(row)
    if len(rows) > max_points:
        step = len(rows) / float(max_points)
        rows = [rows[int(i * step)] for i in range(max_points)]
    return rows


# ---------- Anreicherung der Modelle (scripts/sync_benchmarks.py) ----------
# Nur lesen: data/model_enrichment.json (Seiten dürfen /data nicht lesen). Fehlt die Datei oder ist sie unlesbar: leerer Stand, kein Fehler.
def load_anreicherung():
    try:
        with open(os.path.join(DATA_DIR, "model_enrichment.json"), encoding="utf-8") as f:
            d = json.load(f)
        d.pop("_roh", None)   # Rohdaten der Quellen sind nur für das nächste Zusammenführen
        return d if isinstance(d, dict) else {"version": 1, "modelle": {}}
    except (OSError, ValueError):
        return {"version": 1, "stand": None, "quellen": {}, "aliase": {}, "modelle": {}}


# ---------- Sicherung der Browserdaten (docs/agent/AUFTRAG_Sicherung.md) ----------
# GET /api/speicher (list), GET/PUT/DELETE /api/speicher/<key>: the pages mirror their settings, models and conversations here, so a cleared browser loses nothing.
# Files: data/speicher/<key>.json, written atomically; the first change of a day keeps the old file in data/speicher/_alt/<day>/ (last 7 days). Only keys that
# match SPEICHER_KEY_RE and are not on the deny list; the key is the file name, never a path from the client.
SPEICHER_KEY_RE = re.compile(r"^heinz[a-z0-9_]{1,80}$")
SPEICHER_DENY = {"heinz_keys", "heinz_postfach", "heinz_idb_migration", "heinz_sicherung"}   # API keys, mailbox between tools, bookkeeping: never on the server
SPEICHER_DENY_PREFIX = ("heinz_entwurf_",)       # drafts of the pages
SPEICHER_MAX_BYTES = 64 * 1024 * 1024
SPEICHER_DAYS = 7
SPEICHER_AUS = False      # --no-speicher: the list says "aus", the other endpoints answer 404 (tests with a shared server; a page then works without the server copy)


def speicher_dir():
    return os.path.join(DATA_DIR, "speicher")


def speicher_key_ok(key):
    return bool(SPEICHER_KEY_RE.match(key)) and key not in SPEICHER_DENY and not key.startswith(SPEICHER_DENY_PREFIX)


def _speicher_snapshot(key, today=None):
    """Keeps the current file of a key once per day in _alt/<day>/ and drops days beyond the last SPEICHER_DAYS."""
    p = os.path.join(speicher_dir(), key + ".json")
    if not os.path.isfile(p):
        return
    day = today or time.strftime("%Y-%m-%d")
    alt = os.path.join(speicher_dir(), "_alt")
    d = os.path.join(alt, day)
    target = os.path.join(d, key + ".json")
    if not os.path.exists(target):
        os.makedirs(d, exist_ok=True)
        shutil.copy2(p, target)
    days = sorted(n for n in os.listdir(alt) if re.match(r"^\d{4}-\d{2}-\d{2}$", n) and os.path.isdir(os.path.join(alt, n)))
    for n in days[:-SPEICHER_DAYS]:
        shutil.rmtree(os.path.join(alt, n), ignore_errors=True)


def speicher_list():
    d = speicher_dir()
    out = []
    if os.path.isdir(d):
        for n in sorted(os.listdir(d)):
            if n.endswith(".json") and speicher_key_ok(n[:-5]) and os.path.isfile(os.path.join(d, n)):
                st = os.stat(os.path.join(d, n))
                out.append({"key": n[:-5], "size": st.st_size, "mtime": int(st.st_mtime)})
    return out


def speicher_put(key, data):
    """data: bytes of valid JSON text. Returns None or an error text."""
    if len(data) > SPEICHER_MAX_BYTES:
        return "too large"
    try:
        json.loads(data.decode("utf-8"))
    except (UnicodeDecodeError, ValueError):
        return "not valid JSON"        # a damaged value never replaces a good file
    os.makedirs(speicher_dir(), exist_ok=True)
    _speicher_snapshot(key)
    p = os.path.join(speicher_dir(), key + ".json")
    tmp = p + ".tmp"
    with open(tmp, "wb") as f:
        f.write(data)
    os.replace(tmp, p)                 # atomic: never a half-written file
    return None


def speicher_delete(key):
    p = os.path.join(speicher_dir(), key + ".json")
    if not os.path.isfile(p):
        return False
    _speicher_snapshot(key)
    os.remove(p)
    return True


# ---------- Austausch von Text zwischen Pixel und Tablet (docs/agent/AUFTRAG_Austausch.md, 19.12.2026) ----------
# Zwei Fächer: data/austausch/vom-handy/<werkzeug>.json (schreibt das Handy) und data/austausch/vom-tablet/<werkzeug>.json (schreibt das Tablet über phoneproxy.py).
# GET /api/austausch (Liste beider Fächer), GET /api/austausch/geraet, GET/PUT /api/austausch/<fach>/<werkzeug>. Nur reiner Text als JSON-Paket
# {art: "heinz-austausch", version: 1, werkzeug, geraet, datum, inhalt}; nichts wird gelöscht (das alte Paket bleibt in _alt/<fach>/).
# Der Durchreicher des Tablets setzt X-Heinz-Geraet: tablet; dann darf nur in vom-tablet geschrieben werden (zweite Sperre neben der des Durchreichers).
AUSTAUSCH_FAECHER = ("vom-handy", "vom-tablet")
AUSTAUSCH_ART = "heinz-austausch"
AUSTAUSCH_ID_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{0,39}$")
AUSTAUSCH_MAX_BYTES = 8 * 1024 * 1024


def austausch_dir():
    return os.path.join(DATA_DIR, "austausch")


def austausch_list():
    out = []
    for fach in AUSTAUSCH_FAECHER:
        d = os.path.join(austausch_dir(), fach)
        if not os.path.isdir(d):
            continue
        for n in sorted(os.listdir(d)):
            p = os.path.join(d, n)
            if not (n.endswith(".json") and AUSTAUSCH_ID_RE.match(n[:-5]) and os.path.isfile(p)):
                continue
            try:
                with open(p, "rb") as f:
                    x = json.loads(f.read().decode("utf-8"))
            except (OSError, ValueError):
                continue
            if not isinstance(x, dict) or x.get("art") != AUSTAUSCH_ART:
                continue
            st = os.stat(p)
            out.append({"fach": fach, "werkzeug": n[:-5], "datum": str(x.get("datum") or ""), "geraet": str(x.get("geraet") or ""), "size": st.st_size, "mtime": int(st.st_mtime)})
    return out


def austausch_put(fach, werkzeug, data):
    """data: bytes des Pakets. Gibt None oder einen Fehlertext zurück."""
    if fach not in AUSTAUSCH_FAECHER or not AUSTAUSCH_ID_RE.match(werkzeug):
        return "invalid name"
    if len(data) > AUSTAUSCH_MAX_BYTES:
        return "too large"
    try:
        x = json.loads(data.decode("utf-8"))
    except (UnicodeDecodeError, ValueError):
        return "not valid JSON"
    if not isinstance(x, dict) or x.get("art") != AUSTAUSCH_ART or x.get("werkzeug") != werkzeug or not isinstance(x.get("inhalt"), (dict, list)):
        return "not an exchange package"
    d = os.path.join(austausch_dir(), fach)
    os.makedirs(d, exist_ok=True)
    p = os.path.join(d, werkzeug + ".json")
    if os.path.isfile(p):
        alt = os.path.join(austausch_dir(), "_alt", fach)
        os.makedirs(alt, exist_ok=True)
        shutil.copy2(p, os.path.join(alt, "%s-%s.json" % (werkzeug, time.strftime("%Y%m%d-%H%M%S"))))
        olds = sorted(n for n in os.listdir(alt) if n.startswith(werkzeug + "-"))
        for n in olds[:-5]:
            os.remove(os.path.join(alt, n))
    tmp = p + ".tmp"
    with open(tmp, "wb") as f:
        f.write(data)
    os.replace(tmp, p)
    return None


# ---------- sharing the local engines with other devices (08.12.2026, AIUIheinz-EInk) ----------
# Off by default. Needs --host 0.0.0.0 (otherwise no other device reaches the server). The engines themselves stay on localhost:
# other devices talk to this server (/engine/ollama/..., /engine/litert/...), which forwards to them. Only the device itself may switch it.
ENGINE_UP = {"ollama": "http://127.0.0.1:11434", "litert": "http://127.0.0.1:9379"}
ENGINE_PREFIX = {"ollama": "/api/", "litert": "/v1/"}
ENGINE_PATH = re.compile(r"^/engine/(ollama|litert)(/[^?#]*)(\?.*)?$")
# ---------- relay to cloud providers that refuse browser access (CORS) (21.12.2026, AIUIheinz-Modelle) ----------
# The page calls /relay/<name>/... on its own server, which forwards to ONE fixed host per name (no open relay). The key travels only inside the
# request (Authorization) and is never stored or logged here. Wall "Allow online": the page declares it with X-Heinz-Online: 1; only the device itself may use it.
RELAY_UP = {"wavespeed-llm": "https://llm.wavespeed.ai/v1", "wavespeed-api": "https://api.wavespeed.ai/api/v3"}
if os.environ.get("HEINZ_RELAY_TEST_UP"):   # tests only: every name points to a fake provider on this machine
    RELAY_UP = {k: os.environ["HEINZ_RELAY_TEST_UP"] for k in RELAY_UP}
RELAY_PATH = re.compile(r"^/relay/(wavespeed-llm|wavespeed-api)(/[A-Za-z0-9_./:~-]*)?(\?[^#]*)?$")
SHARE = {"on": False, "open": False}
ENGINES_VIA = {"via": False}   # True: this server was started with --engines-from (models of another device, e.g. the phone); pages then use /engine/... even at localhost
_clients = {}            # ip -> {first, last, active, requests}; active = answers being generated right now (POST requests in flight)
_share_lock = threading.Lock()


def _termux_notify(args):
    exe = shutil.which(args[0])
    if not exe:
        return
    def run():
        try:
            subprocess.run([exe] + args[1:], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=10)
        except (OSError, subprocess.SubprocessError):
            pass
    threading.Thread(target=run, daemon=True).start()


def share_begin(ip):
    now = time.time()
    with _share_lock:
        c = _clients.setdefault(ip, {"first": now, "last": now, "active": 0, "requests": 0})
        c["active"] += 1
        c["requests"] += 1
        c["last"] = now
        total = sum(x["active"] for x in _clients.values())
    if total == 1:
        print("[share] %s is using your models" % ip, flush=True)
        _termux_notify(["termux-notification", "--id", "heinz-share", "--title", "Heinz UI", "--content", "%s is using your AI models" % ip, "--ongoing"])


def share_touch(ip):
    with _share_lock:
        if ip in _clients:
            _clients[ip]["last"] = time.time()


def share_end(ip):
    with _share_lock:
        c = _clients.get(ip)
        if c:
            c["active"] = max(0, c["active"] - 1)
            c["last"] = time.time()
        total = sum(x["active"] for x in _clients.values())
    if total == 0:
        _termux_notify(["termux-notification-remove", "heinz-share"])


def share_state(own):
    now = time.time()
    with _share_lock:
        cl = [{"ip": ip, "active": c["active"], "requests": c["requests"], "idle": int(now - c["last"]), "since": int(now - c["first"])} for ip, c in _clients.items()]
    cl.sort(key=lambda c: (-c["active"], c["idle"]))
    return {"on": SHARE["on"], "open": SHARE["open"], "mayChange": own, "clients": cl}


PICCO_MAX_BUCH = 64 * 1024 * 1024
_PICCO_IP = re.compile(r"^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$")


def picco_ip_ok(ip):
    """Only private IPv4 addresses (10/8, 172.16/12, 192.168/16): the proxy never reaches the internet."""
    m = _PICCO_IP.match(ip or "")
    if not m:
        return False
    b = [int(x) for x in m.groups()]
    if any(x > 255 for x in b):
        return False
    return b[0] == 10 or (b[0] == 172 and 16 <= b[1] <= 31) or (b[0] == 192 and b[1] == 168)


def picco_buch_weiter(ip, name, length, rfile, port=80):
    """Passes an EPUB from the page on to the Picco's upload endpoint. Returns (code, json)."""
    if not picco_ip_ok(ip):
        return 400, {"error": "address not in the home network"}
    if not name or "/" in name or "\\" in name or name in (".", "..") or len(name.encode("utf-8")) > 200 or '"' in name:
        return 400, {"error": "invalid file name"}
    if length <= 0 or length > PICCO_MAX_BUCH:
        return 413, {"error": "too large"}
    grenze = "heinzbuch%d" % int(time.time() * 1000)
    kopf = ('--%s\r\nContent-Disposition: form-data; name="file"; filename="%s"\r\n'
            "Content-Type: application/epub+zip\r\n\r\n" % (grenze, name)).encode("utf-8")
    fuss = ("\r\n--%s--\r\n" % grenze).encode("ascii")
    try:
        c = http.client.HTTPConnection(ip, port, timeout=60)
        c.putrequest("POST", "/upload?path=%2F&overwrite=1")
        c.putheader("Content-Type", "multipart/form-data; boundary=" + grenze)
        c.putheader("Content-Length", str(len(kopf) + length + len(fuss)))
        c.endheaders()
        c.send(kopf)
        rest = length
        while rest > 0:
            teil = rfile.read(min(65536, rest))
            if not teil:
                return 400, {"error": "upload cut off"}
            c.send(teil)
            rest -= len(teil)
        c.send(fuss)
        r = c.getresponse()
        text = r.read(2000).decode("utf-8", "replace").strip()
        c.close()
    except OSError as e:
        print("[picco] book to %s failed: %s" % (ip, e), flush=True)
        return 502, {"error": "Picco not reachable (%s)" % e.__class__.__name__}
    print("[picco] book %s to %s: HTTP %d" % (name, ip, r.status), flush=True)
    if 200 <= r.status < 300:
        return 200, {"ok": True}
    return 502, {"error": text or "HTTP %d" % r.status}


# ---------- Teilen › Heinz UI (Strang AIUIheinz-Teilen, docs/agent/AUFTRAG_Teilen.md) ----------
# Android schickt den geteilten Inhalt als POST (Formular) an /teilen (manifest.webmanifest, share_target). Ein Formular-POST der Seite kann keinen Header X-Heinz tragen,
# deshalb gilt hier die Herkunftsprüfung (fremde Herkunft: abgelehnt) und die Annahme ist harmlos: Der Inhalt liegt nur kurz im Arbeitsspeicher (höchstens 8 Stück, 5 Minuten),
# der Browser bekommt eine Weiterleitung auf den Chat mit einer Marke, und erst der Chat holt den Inhalt mit X-Heinz ab (/api/teilen/abholen, einmalig).
# Grund für POST statt GET: Die Adresszeile des Servers ist auf 64 KB begrenzt, mit Umlauten und Leerzeichen (je 3 Zeichen) passen nur rund 20 KB Text hinein.
TEILEN = {}
TEILEN_LOCK = threading.Lock()
TEILEN_MAX = 8
TEILEN_SEKUNDEN = 300
TEILEN_LIMIT = 1024 * 1024       # Formular insgesamt
TEILEN_FELD = {"titel": 500, "text": 900000, "url": 2000}


def teilen_ablegen(titel, text, url, jetzt=None):
    """Legt einen geteilten Inhalt ab -> Marke. Zu alte und überzählige Einträge fallen weg."""
    jetzt = time.time() if jetzt is None else jetzt
    marke = secrets.token_urlsafe(12)
    with TEILEN_LOCK:
        for k in [k for k, v in TEILEN.items() if jetzt - v["ts"] > TEILEN_SEKUNDEN]:
            del TEILEN[k]
        while len(TEILEN) >= TEILEN_MAX:
            del TEILEN[min(TEILEN, key=lambda k: TEILEN[k]["ts"])]
        TEILEN[marke] = {"titel": titel, "text": text, "url": url, "ts": jetzt}
    return marke


def teilen_abholen(marke, jetzt=None):
    """Holt und löscht einen Inhalt (einmalig). None: unbekannt oder abgelaufen."""
    jetzt = time.time() if jetzt is None else jetzt
    with TEILEN_LOCK:
        e = TEILEN.pop(str(marke), None)
    if not e or jetzt - e["ts"] > TEILEN_SEKUNDEN:
        return None
    return {"titel": e["titel"], "text": e["text"], "url": e["url"]}


class Handler(SimpleHTTPRequestHandler):
    server_version = "HeinzServer/" + VERSION
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".webmanifest": "application/manifest+json", ".js": "text/javascript"}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=APP_DIR, **kwargs)

    # ---------- helpers ----------
    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _own_client(self):
        """True if the request comes from this device itself (loopback or the device's own network address)."""
        ip = self.client_address[0]
        return ip in ("127.0.0.1", "::1") or ip == self.request.getsockname()[0]

    def _engine_proxy(self):
        m = ENGINE_PATH.match(self.path)
        if not m or ".." in m.group(2) or not m.group(2).startswith(ENGINE_PREFIX[m.group(1)]):
            return self._json(404, {"error": "unknown endpoint"})
        own = self._own_client()
        if not own and not SHARE["on"]:
            return self._json(403, {"error": "sharing is off on the phone", "kind": "sharing_off"})
        method = self.command
        if method != "GET":
            origin = self.headers.get("Origin")
            if origin and urlparse(origin).netloc != self.headers.get("Host", ""):
                return self._json(403, {"error": "foreign origin"})
        body = None
        if method in ("POST", "DELETE"):
            try:
                n = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                n = -1
            if n < 0 or n > 32 * 1024 * 1024:
                return self._json(413, {"error": "body too large"})
            body = self.rfile.read(n) if n else None
        up = urlparse(ENGINE_UP[m.group(1)])
        upath = up.path.rstrip("/") + m.group(2) + (m.group(3) or "")
        hdr = {k: self.headers[k] for k in ("Content-Type", "Accept") if self.headers.get(k)}
        ip = self.client_address[0]
        track = (not own) and method == "POST"
        if track:
            share_begin(ip)
        conn = None
        try:
            conn = http.client.HTTPConnection(up.hostname, up.port, timeout=900)
            try:
                conn.request(method, upath, body=body, headers=hdr)
                resp = conn.getresponse()
            except OSError:
                return self._json(502, {"error": "engine not reachable"})
            self.send_response(resp.status)
            ct = resp.getheader("Content-Type")
            if ct:
                self.send_header("Content-Type", ct)
            self.send_header("Cache-Control", "no-store")
            self.send_header("Connection", "close")
            self.end_headers()
            self.close_connection = True
            while True:
                chunk = resp.read1(8192)
                if not chunk:
                    break
                self.wfile.write(chunk)
                self.wfile.flush()
                if not own:
                    share_touch(ip)
        except OSError:
            pass          # the other device went away: closing the upstream connection stops the engine
        finally:
            if conn:
                conn.close()
            if track:
                share_end(ip)

    def _relay(self):
        m = RELAY_PATH.match(self.path)
        if not m or ".." in (m.group(2) or ""):
            return self._json(404, {"error": "unknown endpoint"})
        if self.headers.get("X-Heinz") != "1" or self.headers.get("X-Heinz-Online") != "1":
            return self._json(403, {"error": "relay needs Allow online", "kind": "online"})
        origin = self.headers.get("Origin")
        if origin and urlparse(origin).netloc != self.headers.get("Host", ""):
            return self._json(403, {"error": "foreign origin"})
        if not self._own_client():
            return self._json(403, {"error": "only the device itself may use the relay"})
        method = self.command
        if method not in ("GET", "POST"):
            return self._json(405, {"error": "method not allowed"})
        body = None
        if method == "POST":
            try:
                n = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                n = -1
            if n < 0 or n > 32 * 1024 * 1024:
                return self._json(413, {"error": "body too large"})
            body = self.rfile.read(n) if n else None
        up = urlparse(RELAY_UP[m.group(1)])
        upath = up.path.rstrip("/") + (m.group(2) or "") + (m.group(3) or "")
        hdr = {k: self.headers[k] for k in ("Authorization", "Content-Type", "Accept") if self.headers.get(k)}
        conn = None
        try:
            cls = http.client.HTTPSConnection if up.scheme == "https" else http.client.HTTPConnection
            conn = cls(up.hostname, up.port, timeout=900)
            try:
                conn.request(method, upath, body=body, headers=hdr)
                resp = conn.getresponse()
            except OSError:
                return self._json(502, {"error": "provider not reachable", "kind": "netz"})
            self.send_response(resp.status)
            ct = resp.getheader("Content-Type")
            if ct:
                self.send_header("Content-Type", ct)
            self.send_header("Cache-Control", "no-store")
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
            pass          # the page went away: closing the upstream connection ends the request
        finally:
            if conn:
                conn.close()

    def _guard_write(self):
        """Writes must carry a custom header. A foreign web page cannot send it
        without a CORS preflight, which this server never allows."""
        if self.headers.get("X-Heinz") != "1":
            self._json(403, {"error": "missing X-Heinz header"})
            return False
        origin = self.headers.get("Origin")
        if origin:
            host = self.headers.get("Host", "")
            if urlparse(origin).netloc != host:
                self._json(403, {"error": "foreign origin"})
                return False
        return True

    def _file_path(self, raw_name):
        name = unquote(raw_name)
        if not NAME_RE.match(name):
            return None, name
        return os.path.join(DATA_DIR, name), name


    def _wissen(self):
        """Server import and query of the Wikipedia extracts (wissenserver.py); None answers for the caller (off or no SQLite)."""
        if SPEICHER_AUS or wissenserver is None or wissenserver.wissen_fuer(DATA_DIR) is None:
            self._json(200, {"aus": True, "aktiv": False, "quellen": [], "dateien": [], "import": None})
            return None
        return wissenserver.wissen_fuer(DATA_DIR)

    def _dict(self):
        """Server import and query of the docHeinz dictionaries (dictserver.py); None answers for the caller (off or no SQLite)."""
        if SPEICHER_AUS or dictserver is None or dictserver.woerterbuch_fuer(DATA_DIR) is None:
            self._json(200, {"aus": True, "aktiv": False, "woerterbuecher": [], "dateien": [], "import": None})
            return None
        return dictserver.woerterbuch_fuer(DATA_DIR)

    def _teilen_annehmen(self):
        """POST /teilen: Formular des Android-Teilen-Eintrags (share_target) -> Weiterleitung auf den Chat. Siehe Block TEILEN oben."""
        origin = self.headers.get("Origin")
        if origin and origin != "null" and urlparse(origin).netloc != self.headers.get("Host", ""):
            return self._json(403, {"error": "foreign origin"})
        try:
            n = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            n = -1
        if n < 0 or n > TEILEN_LIMIT:
            return self._json(413 if n > TEILEN_LIMIT else 400, {"error": "shared content too large or without length"})
        if (self.headers.get("Content-Type") or "").split(";")[0].strip().lower() != "application/x-www-form-urlencoded":
            return self._json(415, {"error": "expected a form (application/x-www-form-urlencoded)"})
        form = parse_qs(self.rfile.read(n).decode("utf-8", "replace"), keep_blank_values=True)
        feld = lambda name: (form.get("teilen_" + name) or [""])[0][:TEILEN_FELD[name]]
        marke = teilen_ablegen(feld("titel"), feld("text"), feld("url"))
        self.send_response(303)
        self.send_header("Location", "/chat.html?teilen=" + marke)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _body_json(self, limit=65536):
        try:
            n = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            n = -1
        if n < 0 or n > limit:
            self._json(400, {"error": "bad body"})
            return None
        try:
            o = json.loads(self.rfile.read(n).decode("utf-8") or "{}")
        except (UnicodeDecodeError, ValueError):
            self._json(400, {"error": "not valid JSON"})
            return None
        return o if isinstance(o, dict) else {}

    # ---------- GET ----------
    def do_GET(self):
        path = urlparse(self.path).path
        if path.startswith("/engine/"):
            return self._engine_proxy()
        if path.startswith("/relay/"):
            return self._relay()
        if path == "/api/share":
            return self._json(200, share_state(self._own_client()))
        if path == "/api/engines":
            return self._json(200, dict(ENGINES_VIA))
        if path == "/api/ping":
            return self._json(200, {"ok": True, "version": VERSION, "data": DATA_DIR, "app": app_version()})
        if path == "/api/anreicherung":
            return self._json(200, load_anreicherung())
        if path == "/api/tools":
            return self._json(200, {"tools": load_tools()})
        if path == "/api/vitals":
            with _vitals_lock:
                cur = dict(_vitals_latest)
            if not cur or time.time() - cur.get("ts", 0) > 150:
                cur = sample_vitals()   # only when the logger is off or stalled
            return self._json(200, cur)
        if path == "/api/vitals/history":
            q = parse_qs(urlparse(self.path).query)
            try:
                hours = max(0.1, min(float(q.get("hours", ["6"])[0]), 24 * 14))
            except ValueError:
                hours = 6
            return self._json(200, {"cols": VITALS_COLS, "rows": vitals_history(hours)})
        if path == "/api/wiki/status":
            return self._json(200, wiki_status())
        if path == "/api/wiki/artikel":
            q = parse_qs(urlparse(self.path).query)
            titel = (q.get("titel", [""])[0] or "").strip()
            if not titel or len(titel) > 200:
                return self._json(400, {"error": "missing or too long titel"})
            z, err = wiki_zim()
            if err:
                return self._json(503, {"error": err["code"], "text": err["text"]})
            try:
                import wikizim
                a = wikizim.artikel(z, titel)
            except Exception as e:
                return self._json(500, {"error": getattr(e, "code", "read"), "text": str(e.args[0] if e.args else e)})
            if a is None:
                return self._json(404, {"error": "not found"})
            return self._json(200, a)
        if path == "/api/wissen":
            w = self._wissen()
            return self._json(200, w.status()) if w else None
        if path == "/api/wissen/bild":
            w = None if SPEICHER_AUS or wissenserver is None else wissenserver.wissen_fuer(DATA_DIR)
            qs = parse_qs(urlparse(self.path).query)
            b = w.bild((qs.get("q") or [""])[0], (qs.get("n") or [""])[0]) if w else None
            if not b:
                return self._json(404, {"error": "not found"})
            with open(b[0], "rb") as f:
                data = f.read()
            self.send_response(200)
            self.send_header("Content-Type", b[1])
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "public, max-age=31536000, immutable")
            self.end_headers()
            self.wfile.write(data)
            return
        if path in ("/api/wissen/hole", "/api/wissen/praefix"):
            w = self._wissen()
            if not w:
                return None
            qs = parse_qs(urlparse(self.path).query)
            qid, k = (qs.get("q") or [""])[0], (qs.get("k") or [""])[0]
            if not wissenserver.ID_RE.match(qid):
                return self._json(400, {"error": "invalid source"})
            if path.endswith("/hole"):
                return self._json(200, {"eintraege": w.hole(qid, k)})
            return self._json(200, {"eintraege": w.praefix(qid, k, (qs.get("limit") or ["50"])[0])})
        if path == "/api/woerterbuch":
            w = self._dict()
            return self._json(200, w.status()) if w else None
        if path == "/api/woerterbuch/finde":
            w = self._dict()
            if not w:
                return None
            ks = [k for k in parse_qs(urlparse(self.path).query).get("k", []) if k][:8]
            return self._json(200, {"eintraege": w.finde(ks)})
        if path == "/api/austausch":
            return self._json(200, {"pakete": austausch_list()})
        if path == "/api/austausch/geraet":
            return self._json(200, {"geraet": "handy"})
        if path.startswith("/api/austausch/"):
            teile = path[len("/api/austausch/"):].split("/")
            if len(teile) != 2 or teile[0] not in AUSTAUSCH_FAECHER or not AUSTAUSCH_ID_RE.match(teile[1]):
                return self._json(400, {"error": "invalid name"})
            p = os.path.join(austausch_dir(), teile[0], teile[1] + ".json")
            if not os.path.isfile(p):
                return self._json(404, {"error": "not found"})
            with open(p, "rb") as f:
                body = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)
            return
        if path == "/api/speicher":
            return self._json(200, {"aus": True, "keys": []} if SPEICHER_AUS else {"keys": speicher_list()})      # off: a quiet 200, so no error line appears in the browser console
        if path.startswith("/api/speicher/") and not SPEICHER_AUS:
            key = unquote(path[len("/api/speicher/"):])
            if not speicher_key_ok(key):
                return self._json(400, {"error": "invalid key"})
            p = os.path.join(speicher_dir(), key + ".json")
            if not os.path.isfile(p):
                return self._json(404, {"error": "not found"})
            with open(p, "rb") as f:
                body = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)
            return
        if path == "/api/files":
            items = []
            for n in sorted(os.listdir(DATA_DIR)):
                p = os.path.join(DATA_DIR, n)
                if NAME_RE.match(n) and os.path.isfile(p):
                    st = os.stat(p)
                    items.append({"name": n, "size": st.st_size, "mtime": int(st.st_mtime)})
            return self._json(200, {"files": items})
        if path.startswith("/api/files/"):
            p, name = self._file_path(path[len("/api/files/"):])
            if not p:
                return self._json(400, {"error": "invalid file name"})
            if not os.path.isfile(p):
                return self._json(404, {"error": "not found"})
            with open(p, "rb") as f:
                body = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)
            return
        if path.startswith("/api/"):
            return self._json(404, {"error": "unknown endpoint"})
        low = path.lower().rstrip("/")
        if any(low == b or low.startswith(b + "/") for b in BLOCKED_STATIC):
            self.send_error(404)
            return
        return super().do_GET()

    # ---------- PUT / DELETE ----------
    def do_PUT(self):
        path = urlparse(self.path).path
        if path.startswith("/api/austausch/"):
            if not self._guard_write():
                return
            teile = path[len("/api/austausch/"):].split("/")
            if len(teile) != 2 or teile[0] not in AUSTAUSCH_FAECHER or not AUSTAUSCH_ID_RE.match(teile[1]):
                return self._json(400, {"error": "invalid name"})
            if self.headers.get("X-Heinz-Geraet") == "tablet" and teile[0] != "vom-tablet":
                return self._json(403, {"error": "the tablet writes only into vom-tablet"})
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                return self._json(400, {"error": "bad length"})
            if length > AUSTAUSCH_MAX_BYTES:
                return self._json(413, {"error": "too large"})
            err = austausch_put(teile[0], teile[1], self.rfile.read(length))
            if err:
                return self._json(400 if err != "too large" else 413, {"error": err})
            return self._json(200, {"ok": True, "fach": teile[0], "werkzeug": teile[1], "size": length})
        if path.startswith("/api/speicher/") and not SPEICHER_AUS:
            if not self._guard_write():
                return
            key = unquote(path[len("/api/speicher/"):])
            if not speicher_key_ok(key):
                return self._json(400, {"error": "invalid key"})
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                return self._json(400, {"error": "bad length"})
            if length > SPEICHER_MAX_BYTES:
                return self._json(413, {"error": "too large"})
            err = speicher_put(key, self.rfile.read(length))
            if err:
                return self._json(400 if err != "too large" else 413, {"error": err})
            return self._json(200, {"ok": True, "key": key, "size": length})
        if path == "/api/wissen/bild" and not SPEICHER_AUS:
            if not self._guard_write():
                return
            w = None if wissenserver is None else wissenserver.wissen_fuer(DATA_DIR)
            if not w:
                return self._json(503, {"error": "wissen off"})
            qs = parse_qs(urlparse(self.path).query)
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                return self._json(400, {"error": "bad length"})
            if length > w.MAX_BILD:
                return self._json(413, {"error": "too large"})
            code, res = w.bild_speichern((qs.get("q") or [""])[0], (qs.get("n") or [""])[0], self.rfile.read(length))
            return self._json(code, res)
        if not path.startswith("/api/files/"):
            return self._json(404, {"error": "unknown endpoint"})
        if not self._guard_write():
            return
        p, name = self._file_path(path[len("/api/files/"):])
        if not p:
            return self._json(400, {"error": "invalid file name"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return self._json(400, {"error": "bad length"})
        if length > MAX_BYTES:
            return self._json(413, {"error": "file too large"})
        data = self.rfile.read(length)
        tmp = p + ".tmp"
        with open(tmp, "wb") as f:
            f.write(data)
        os.replace(tmp, p)  # atomic: never a half-written file
        return self._json(200, {"ok": True, "name": name, "size": len(data)})

    def do_DELETE(self):
        path = urlparse(self.path).path
        if path.startswith("/engine/"):
            return self._engine_proxy()
        if path.startswith("/api/woerterbuch/") and not SPEICHER_AUS:
            if not self._guard_write():
                return
            w = dictserver.woerterbuch_fuer(DATA_DIR) if dictserver else None
            if w is None:
                return self._json(404, {"error": "unknown endpoint"})
            code, res = w.loesche(unquote(path[len("/api/woerterbuch/"):]))
            return self._json(code, res)
        if path.startswith("/api/wissen/quelle/") and not SPEICHER_AUS:
            if not self._guard_write():
                return
            w = wissenserver.wissen_fuer(DATA_DIR) if wissenserver else None
            if w is None:
                return self._json(404, {"error": "unknown endpoint"})
            code, res = w.loesche_quelle(unquote(path[len("/api/wissen/quelle/"):]))
            return self._json(code, res)
        if path.startswith("/api/speicher/") and not SPEICHER_AUS:
            if not self._guard_write():
                return
            key = unquote(path[len("/api/speicher/"):])
            if not speicher_key_ok(key):
                return self._json(400, {"error": "invalid key"})
            if not speicher_delete(key):
                return self._json(404, {"error": "not found"})
            return self._json(200, {"ok": True})
        if not path.startswith("/api/files/"):
            return self._json(404, {"error": "unknown endpoint"})
        if not self._guard_write():
            return
        p, name = self._file_path(path[len("/api/files/"):])
        if not p:
            return self._json(400, {"error": "invalid file name"})
        if not os.path.isfile(p):
            return self._json(404, {"error": "not found"})
        trash = os.path.join(DATA_DIR, "_trash")
        os.makedirs(trash, exist_ok=True)
        os.replace(p, os.path.join(trash, "%d_%s" % (int(time.time()), name)))
        return self._json(200, {"ok": True})

    def do_POST(self):
        path = urlparse(self.path).path
        if path.startswith("/engine/"):
            return self._engine_proxy()
        if path.startswith("/relay/"):
            return self._relay()
        if path == "/teilen":
            return self._teilen_annehmen()
        if path == "/api/teilen/abholen":
            if not self._guard_write():
                return
            o = self._body_json(limit=512)
            if o is None:
                return
            e = teilen_abholen(o.get("marke"))
            return self._json(200, e) if e else self._json(404, {"error": "nothing shared under this mark (expired or already taken)", "kind": "weg"})
        if path == "/api/share":
            if not self._guard_write():
                return
            if not self._own_client():
                return self._json(403, {"error": "only the device itself can change this"})
            o = self._body_json(limit=1024)
            if not isinstance(o, dict) or not isinstance(o.get("on"), bool):
                return self._json(400, {"error": "expected {\"on\": true|false}"})
            SHARE["on"] = o["on"]
            print("[share] models %s for other devices" % ("shared" if o["on"] else "not shared"), flush=True)
            return self._json(200, share_state(True))
        if path == "/api/kalender":
            # Picco calendar: fetches the secret iCal address of a Google calendar (read only, Google hosts only, see kalenderabruf.py).
            # POST so that the address stays out of the URL and the log.
            if not self._guard_write():
                return
            if kalenderabruf is None:
                return self._json(404, {"error": "unknown endpoint"})
            o = self._body_json(limit=4096)
            if o is None:
                return
            code, res = kalenderabruf.hole(o.get("url"))
            return self._json(code, res)
        if path == "/api/seite":
            # Teilen › Heinz UI: fetches a shared page address and returns the article text (protection and limits: seitenabruf.py).
            # POST so that the address stays out of the log; the wall "Allow online" is declared by the page with X-Heinz-Online: 1.
            if not self._guard_write():
                return
            if seitenabruf is None:
                return self._json(404, {"error": "unknown endpoint"})
            if self.headers.get("X-Heinz-Online") != "1":
                return self._json(403, {"error": "fetching a page needs Allow online", "kind": "online"})
            o = self._body_json(limit=4096)
            if o is None:
                return
            code, res = seitenabruf.hole(o.get("url"))
            return self._json(code, res)
        if path == "/api/picco/buch":
            # Picco books: Chrome may refuse the phone page a direct upload into the home network; this server passes the book on.
            if not self._guard_write():
                return
            qs = parse_qs(urlparse(self.path).query)
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                return self._json(400, {"error": "bad length"})
            code, res = picco_buch_weiter((qs.get("ip") or [""])[0], (qs.get("name") or [""])[0], length, self.rfile)
            return self._json(code, res)
        if path == "/api/update":
            if not self._guard_write():
                return
            code, res = update_from_git()
            self._json(code, res)
            if res.get("restarting"):
                threading.Timer(0.7, _restart_self).start()   # after the answer is sent
            return
        if path == "/api/woerterbuch/aufnehmen" and not SPEICHER_AUS:
            if not self._guard_write():
                return
            w = dictserver.woerterbuch_fuer(DATA_DIR) if dictserver else None
            if w is None:
                return self._json(404, {"error": "unknown endpoint"})
            o = self._body_json(limit=24 * 1024 * 1024)
            if o is None:
                return
            code, res = w.nimm_auf(o.get("id"), o.get("name"), o.get("eintraege"), bool(o.get("erster")), bool(o.get("letzter")))
            return self._json(code, res)
        if path in ("/api/woerterbuch/import", "/api/woerterbuch/stop", "/api/woerterbuch/benenne") and not SPEICHER_AUS:
            if not self._guard_write():
                return
            w = dictserver.woerterbuch_fuer(DATA_DIR) if dictserver else None
            if w is None:
                return self._json(404, {"error": "unknown endpoint"})
            if path.endswith("/stop"):
                code, res = w.stoppe()
                return self._json(code, res)
            o = self._body_json()
            if o is None:
                return
            code, res = w.benenne(o.get("id"), o.get("name")) if path.endswith("/benenne") else w.starte(o.get("datei"), o.get("name"))
            return self._json(code, res)
        if path in ("/api/wissen/import", "/api/wissen/import/stop") and not SPEICHER_AUS:
            if not self._guard_write():
                return
            w = wissenserver.wissen_fuer(DATA_DIR) if wissenserver else None
            if w is None:
                return self._json(404, {"error": "unknown endpoint"})
            if path.endswith("/stop"):
                code, res = w.stoppe()
                return self._json(code, res)
            o = self._body_json()
            if o is None:
                return
            code, res = w.starte(o.get("datei"), o.get("quelle"))
            return self._json(code, res)
        self._json(405, {"error": "method not allowed"})

    def handle_one_request(self):
        # a browser that reloads mid-response is normal, not an error
        try:
            super().handle_one_request()
        except (BrokenPipeError, ConnectionResetError):
            self.close_connection = True

    # no cache for pages, so a reload always shows the newest version
    def end_headers(self):
        if not self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        # keep the terminal readable: hide the 3-second status polling
        line = fmt % args
        if "/api/ping" in line or "/api/vitals" in line:
            return
        sys.stderr.write("%s  %s\n" % (time.strftime("%H:%M:%S"), line))


def lan_address():
    """Own address in the local network (UDP connect sends nothing); '' if there is none."""
    import socket
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        a = s.getsockname()[0]
        s.close()
        return a
    except OSError:
        return ""


def main():
    global DATA_DIR, WIKI_ZIM, SPEICHER_AUS
    ap = argparse.ArgumentParser(description="Heinz UI server")
    ap.add_argument("--port", type=int, default=3000)
    ap.add_argument("--share-engines", action="store_true", help="let other devices use the local models from the start (needs --host 0.0.0.0); otherwise switch it on in the hub (Set up)")
    ap.add_argument("--engines-from", default="", help="use the models of another Heinz server, e.g. the phone: --engines-from http://192.168.0.146:3000 (the phone must have \"share models\" switched on); pages here then call /engine/... of this server")
    ap.add_argument("--ollama-url", default=ENGINE_UP["ollama"], help=argparse.SUPPRESS)
    ap.add_argument("--litert-url", default=ENGINE_UP["litert"], help=argparse.SUPPRESS)
    ap.add_argument("--host", default="127.0.0.1", help="address to listen on; default 127.0.0.1 (this device only); 0.0.0.0 = every device in the same network can open the pages and read and write the data (no password)")
    ap.add_argument("--data", default=DATA_DIR, help="folder for saved tables")
    ap.add_argument("--vitals-interval", type=int, default=VITALS_INTERVAL, help="seconds between phone readings, 0 = off")
    ap.add_argument("--no-speicher", action="store_true", help="switch off the server copy of the browser data (/api/speicher)")
    ap.add_argument("--zim", default=os.environ.get("HEINZ_ZIM", ""), help="Wikipedia ZIM file for WikiHeinz (default: first *.zim in data/wiki/)")
    args = ap.parse_args()
    ENGINE_UP["ollama"] = args.ollama_url.rstrip("/")
    ENGINE_UP["litert"] = args.litert_url.rstrip("/")
    if args.engines_from:
        base = args.engines_from.rstrip("/")
        ENGINE_UP["ollama"] = base + "/engine/ollama"
        ENGINE_UP["litert"] = base + "/engine/litert"
        ENGINES_VIA["via"] = True
    SHARE["open"] = args.host not in ("127.0.0.1", "localhost", "::1")
    SHARE["on"] = bool(args.share_engines) and SHARE["open"]
    DATA_DIR = os.path.abspath(args.data)
    WIKI_ZIM = os.path.abspath(args.zim) if args.zim else ""
    SPEICHER_AUS = bool(args.no_speicher)
    if WIKI_ZIM and not os.path.isfile(WIKI_ZIM):
        print("Warning: ZIM file not found: %s (WikiHeinz works with the imported file only)" % WIKI_ZIM)
    os.makedirs(DATA_DIR, exist_ok=True)
    try:
        httpd = ThreadingHTTPServer((args.host, args.port), Handler)
    except OSError as e:
        print("Cannot start on port %d: %s" % (args.port, e))
        print("Probably an old server is still running. Stop it with:")
        print("    pkill -f http.server ; pkill -f server.py")
        sys.exit(1)
    if args.vitals_interval > 0:
        threading.Thread(target=vitals_loop, args=(args.vitals_interval,), daemon=True).start()
        print("Phone vitals logged every %d s" % args.vitals_interval)
    print("Heinz server running:  http://localhost:%d/" % args.port)
    if args.host not in ("127.0.0.1", "localhost", "::1"):
        print("WARNING: listening on %s, no password. Every device in this network can open the pages and read and write your data. Use only at home." % args.host)
        print("Models for other devices: %s (hub, Set up, switches it)" % ("SHARED" if SHARE["on"] else "not shared"))
        lan = lan_address()
        if lan:
            print("From other devices:    http://%s:%d/" % (lan, args.port))
    if ENGINES_VIA["via"]:
        print("Models from:           %s (the other device must have \"share models\" switched on)" % args.engines_from)
    print("Pages from:            %s" % APP_DIR)
    print("Tables saved in:       %s" % DATA_DIR)
    print("Stop with Ctrl+C")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
