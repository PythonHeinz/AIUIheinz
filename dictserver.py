"""dictserver.py – docHeinz-Wörterbücher auf dem Server importieren und abfragen (nur Standardbibliothek, SQLite).

Der Import läuft als Hintergrundaufgabe des Servers: Er liest eine Datei aus data/woerterbuch/ (tsv, csv, json, jsonl, auch .gz, auch das Wiktionary-Format von
kaikki.org), schreibt die Einträge in data/woerterbuch/woerterbuch.sqlite3 und merkt sich den Stand je Stapel. Die Seite fragt nur nach dem Fortschritt; sie kann
geschlossen werden, der Import läuft weiter und lässt sich nach einem Neustart des Servers mit derselben Datei fortsetzen (Formate tsv, csv, jsonl). Löscht der
Browser seine Daten, bleiben die Wörterbücher erhalten.

Schnittstelle (server.py reicht die Anfragen durch):
  status()                  -> { aktiv, woerterbuecher, dateien, import }
  finde(schluessel)         -> [{ dict, w, d, o, r }]     (wie dictFind in tools/docheinz/mod/db.js; höchstens 20 je Schlüssel)
  starte(datei, name)       -> (code, antwort)            ein Import gleichzeitig
  stoppe(), benenne(id, name), loesche(id)
Die Dateinamen kommen nie als Pfad vom Browser: nur Namen, die in data/woerterbuch/ liegen und FILE_RE entsprechen.
key_of / parse_zeile / parse_json / erkenne / gewollt sind die Python-Fassung von tools/docheinz/mod/woerterbuch.js (keyOf, parseLine, parseJson, detect, wanted);
tests/test_dictserver.py vergleicht beide Fassungen.
"""
import gzip
import io
import json
import os
import re
import threading
import time
import unicodedata

try:
    import sqlite3
except ImportError:          # a Python without SQLite: the server copy stays off, the browser import still works
    sqlite3 = None

ID_RE = re.compile(r"^s-[a-z0-9][a-z0-9-]{0,38}$")
FILE_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9 _.\-]{0,95}\.(tsv|csv|txt|json|jsonl|ndjson)(\.gz)?$")
STAPEL = 20000
DB_NAME = "woerterbuch.sqlite3"
MAX_DEF = 1500
KEEP_LANGS = ("de", "en")
MAX_JSON_BYTES = 400 * 1024 * 1024      # one JSON document is read whole


# ---------- Fassung von tools/docheinz/mod/woerterbuch.js ----------
def key_of(w):
    s = unicodedata.normalize("NFC", "" if w is None else str(w))
    a, b = 0, len(s)
    while a < b and unicodedata.category(s[a])[0] not in ("L", "N"):
        a += 1
    while b > a and unicodedata.category(s[b - 1])[0] not in ("L", "N"):
        b -= 1
    s = s[a:b].lower().replace("ß", "ss")
    for c in "’‘`´":
        s = s.replace(c, "'")
    return s


def erkenne(probe):
    t = (probe or "").lstrip("﻿").lstrip()
    if t[:1] == "[":
        return "json"
    if t[:1] == "{":
        ls = [l for l in re.split(r"\r?\n", t) if l.strip()]
        try:
            json.loads(ls[0])
            eins = True
        except ValueError:
            eins = False
        return "jsonl" if eins and len(ls) > 1 and ls[1].strip()[:1] == "{" else "json"
    lines = [l for l in re.split(r"\r?\n", t) if l and l[0] != "#"][:20]
    tab = sum(1 for l in lines if "\t" in l)
    semi = sum(1 for l in lines if ";" in l)
    return "tsv" if tab >= semi else "csv"


def _wahr(x):
    return bool(x) and x != 0


def gloss_of(o):
    if o is None:
        return ""
    if isinstance(o, str):
        return o
    if isinstance(o, list):
        return "; ".join(g for g in (gloss_of(x) for x in o) if g)
    if not isinstance(o, dict):
        return ""
    for k in ("definition", "definitions", "text", "gloss", "glosses", "meaning", "translation", "d"):
        if _wahr(o.get(k)):
            return gloss_of(o[k])
    if _wahr(o.get("senses")):
        pos = "(" + str(o["pos"]) + ") " if _wahr(o.get("pos")) else ""
        sn = o["senses"]
        if isinstance(sn, list):
            teile = [(str(i + 1) + ". " if len(sn) > 1 else "") + gloss_of(s) for i, s in enumerate(sn)]
            return pos + "\n".join(x for x in teile if x.strip())
        return pos + gloss_of(sn)
    return ""


FORM = re.compile(r"\b(?:des|der|das|von|vom|of)\s+(?:Adjektivs|Substantivs|Verbs|Pronomens|Artikels|Partizips|Adverbs|Nomens|adjective|noun|verb|participle)\s+(\S+?)\s*$", re.I)


def ref_of(o):
    ss = o.get("senses") if isinstance(o, dict) else None
    if not isinstance(ss, list) or not ss:
        return ""
    lemma = ""
    for sn in ss:
        sn = sn if isinstance(sn, dict) else {}
        l = ""
        fo = sn.get("form_of")
        if isinstance(fo, list) and fo and isinstance(fo[0], dict) and fo[0].get("word"):
            l = str(fo[0]["word"])
        else:
            m = FORM.search(gloss_of(sn.get("glosses") or sn.get("gloss") or ""))
            if m:
                l = m.group(1)
        l = re.sub(r"[.,;:]+$", "", l)
        if not l:
            return ""
        if not lemma:
            lemma = l
        elif key_of(l) != key_of(lemma):
            return ""
    return lemma


def entry_of(o):
    """-> (schluessel, text, original, sprache, verweis) | None"""
    if not isinstance(o, dict):
        return None
    w = None
    for k in ("word", "w", "term", "headword", "key"):
        if _wahr(o.get(k)):
            w = o[k]
            break
    if w is None:
        return None
    lang = str(o["lang_code"]) if _wahr(o.get("lang_code")) else ""
    r = ref_of(o)
    if r and key_of(r) != key_of(w):
        return (key_of(w), "→ " + r, str(w), lang, r)
    d = gloss_of(o).strip()[:MAX_DEF]
    return (key_of(w), d, str(w), lang, "") if d else None


def gewollt(e):
    return bool(e) and (not e[3] or e[3] in KEEP_LANGS)


def parse_json(text):
    try:
        j = json.loads(text.lstrip("﻿"))
    except ValueError:
        return []
    out = []
    if isinstance(j, list):
        for o in j:
            e = entry_of(o)
            if e:
                out.append(e)
    elif isinstance(j, dict):
        for w in j:
            d, k = gloss_of(j[w]), key_of(w)
            if k and d:
                out.append((k, d.strip(), w, "", ""))
    return out


_QUOTE = re.compile(r'^"|"$')


def parse_zeile(zeile, fmt):
    l = zeile.lstrip("﻿")
    if not l.strip() or l[0] == "#":
        return None
    if fmt == "jsonl":
        try:
            return entry_of(json.loads(l))
        except ValueError:
            return None
    sep = (";" if ";" in l else ",") if fmt == "csv" else "\t"
    i = l.find(sep)
    if i < 1:
        return None
    w = _QUOTE.sub("", l[:i])
    d = _QUOTE.sub("", l[i + 1:]).replace("\\n", "\n").strip()
    k = key_of(w)
    return (k, d, w.strip(), "", "") if k and d else None


def schoener_name(datei):
    n = re.sub(r"\.gz$", "", datei, flags=re.I)
    n = re.sub(r"\.[A-Za-z0-9]+$", "", n)
    return re.sub(r"[_]+", " ", n).strip()[:60] or datei[:60]


def _slug(datei):
    s = re.sub(r"[^a-z0-9]+", "-", re.sub(r"\.gz$", "", datei, flags=re.I).lower()).strip("-")[:30] or "wb"
    return "s-" + s


# ---------- Datenbank ----------
class Woerterbuch:
    def __init__(self, ordner):
        self.ordner = ordner
        self.pfad = os.path.join(ordner, DB_NAME)
        self.job = None
        self._lock = threading.Lock()
        self._bereit = False

    def verbinde(self):
        os.makedirs(self.ordner, exist_ok=True)
        c = sqlite3.connect(self.pfad, timeout=60)
        if not self._bereit:
            c.execute("PRAGMA journal_mode=WAL")
            c.execute("CREATE TABLE IF NOT EXISTS meta (id TEXT PRIMARY KEY, daten TEXT NOT NULL)")
            c.execute("CREATE TABLE IF NOT EXISTS eintraege (d TEXT NOT NULL, w TEXT NOT NULL, t TEXT NOT NULL, o TEXT NOT NULL, r TEXT NOT NULL)")
            c.execute("CREATE INDEX IF NOT EXISTS ix_w ON eintraege (w)")
            c.execute("CREATE INDEX IF NOT EXISTS ix_d ON eintraege (d)")
            c.commit()
            self._bereit = True
        c.execute("PRAGMA synchronous=NORMAL")
        return c

    def liste(self):
        if not os.path.isfile(self.pfad):
            return []
        c = self.verbinde()
        try:
            return [json.loads(r[0]) for r in c.execute("SELECT daten FROM meta ORDER BY id")]
        finally:
            c.close()

    def meta(self, wid):
        return next((m for m in self.liste() if m.get("id") == wid), None)

    def dateien(self):
        out = []
        if os.path.isdir(self.ordner):
            for n in sorted(os.listdir(self.ordner)):
                p = os.path.join(self.ordner, n)
                if FILE_RE.match(n) and os.path.isfile(p):
                    out.append({"name": n, "size": os.path.getsize(p), "id": _slug(n)})
        return out

    def finde(self, schluessel):
        if not os.path.isfile(self.pfad):
            return []
        c = self.verbinde()
        try:
            out = []
            for k in schluessel[:8]:
                for r in c.execute("SELECT d, w, t, o, r FROM eintraege WHERE w = ? LIMIT 20", (k,)):
                    out.append({"dict": r[0], "w": r[1], "d": r[2], "o": r[3], "r": r[4]})
            return out
        finally:
            c.close()

    def status(self):
        j = self.job
        return {"aktiv": True, "woerterbuecher": self.liste(), "dateien": self.dateien(), "import": j.zustand() if j else None}

    def starte(self, datei, name=None):
        if not isinstance(datei, str) or not FILE_RE.match(datei) or not os.path.isfile(os.path.join(self.ordner, datei)):
            return 400, {"error": "unknown file"}
        with self._lock:
            if self.job and self.job.laeuft:
                return 409, {"error": "an import is already running"}
            wid = _slug(datei)
            alt = self.meta(wid)
            if alt and alt.get("fertig"):
                return 409, {"error": "dictionary exists"}
            m = {"id": wid, "name": str((alt or {}).get("name") or name or schoener_name(datei))[:60], "datei": datei, "count": int((alt or {}).get("count") or 0),
                 "gelesen": int((alt or {}).get("gelesen") or 0), "size": os.path.getsize(os.path.join(self.ordner, datei)), "added": int((alt or {}).get("added") or time.time() * 1000),
                 "fertig": False, "server": True}
            self.job = Import(self, datei, m)
            self.job.start()
        return 200, {"ok": True, "id": wid}

    def stoppe(self):
        if self.job and self.job.laeuft:
            self.job.stopp.set()
            return 200, {"ok": True}
        return 200, {"ok": True, "laeuft": False}

    def nimm_auf(self, wid, name, eintraege, erster, letzter):
        """Ein Stapel [w, text, original, verweis] aus dem Browser (docHeinz › „Auf den Server sichern“); erster löscht Altes, letzter schließt ab."""
        if not isinstance(wid, str) or not ID_RE.match(wid):
            return 400, {"error": "invalid dictionary"}
        if not isinstance(eintraege, list) or len(eintraege) > STAPEL:
            return 400, {"error": "invalid batch"}
        zeilen = []
        for e in eintraege:
            if not (isinstance(e, list) and len(e) >= 2 and all(isinstance(x, str) for x in e[:4])):
                return 400, {"error": "invalid entry"}
            w, d = e[0][:300], e[1][:5000]
            if w and d:
                zeilen.append((wid, w, d, (e[2] if len(e) > 2 and e[2] else w)[:300], (e[3] if len(e) > 3 else "")[:300]))
        with self._lock:
            if self.job and self.job.laeuft:
                return 409, {"error": "an import is running"}
            m = self.meta(wid)
            c = self.verbinde()
            try:
                if erster:
                    c.execute("DELETE FROM eintraege WHERE d = ?", (wid,))
                    m = {"id": wid, "name": str(name or wid)[:60], "datei": "", "count": 0, "gelesen": 0, "size": 0, "added": int(time.time() * 1000), "fertig": False, "server": True}
                elif not m or m.get("fertig"):
                    return 409, {"error": "no upload in progress"}
                c.executemany("INSERT INTO eintraege (d, w, t, o, r) VALUES (?, ?, ?, ?, ?)", zeilen)
                m["count"] = int(m["count"]) + len(zeilen)
                if letzter:
                    m["fertig"] = True
                    if not m["count"]:
                        c.execute("DELETE FROM meta WHERE id = ?", (wid,))
                        c.commit()
                        return 400, {"error": "empty"}
                c.execute("INSERT OR REPLACE INTO meta (id, daten) VALUES (?, ?)", (wid, json.dumps(m, ensure_ascii=False)))
                c.commit()
            finally:
                c.close()
        return 200, {"ok": True, "count": m["count"]}

    def benenne(self, wid, name):
        if not ID_RE.match(str(wid)):
            return 400, {"error": "invalid dictionary"}
        m = self.meta(wid)
        if not m:
            return 404, {"error": "not found"}
        m["name"] = str(name or "")[:60] or m["name"]
        c = self.verbinde()
        try:
            c.execute("INSERT OR REPLACE INTO meta (id, daten) VALUES (?, ?)", (wid, json.dumps(m, ensure_ascii=False)))
            c.commit()
        finally:
            c.close()
        return 200, {"ok": True}

    def loesche(self, wid):
        if not ID_RE.match(str(wid)):
            return 400, {"error": "invalid dictionary"}
        if self.job and self.job.laeuft:
            return 409, {"error": "an import is running"}
        if not self.meta(wid):
            return 404, {"error": "not found"}
        c = self.verbinde()
        try:
            c.execute("DELETE FROM eintraege WHERE d = ?", (wid,))
            c.execute("DELETE FROM meta WHERE id = ?", (wid,))
            c.commit()
            c.execute("PRAGMA wal_checkpoint(TRUNCATE)")
        finally:
            c.close()
        return 200, {"ok": True}


class Import(threading.Thread):
    def __init__(self, wb, datei, meta):
        super().__init__(daemon=True)
        self.w, self.datei, self.m = wb, datei, meta
        self.stopp = threading.Event()
        self.laeuft = True
        self.gelesen, self.gespeichert = meta["gelesen"], meta["count"]
        self.bytes, self.size = 0, 0
        self.fehler, self.abgebrochen, self.fertig = "", False, False

    def zustand(self):
        return {"laeuft": self.laeuft, "datei": self.datei, "id": self.m["id"], "name": self.m["name"], "gelesen": self.gelesen, "gespeichert": self.gespeichert,
                "bytes": self.bytes, "size": self.size, "fehler": self.fehler, "abgebrochen": self.abgebrochen, "fertig": self.fertig}

    def _sichere(self, c, puffer):
        if puffer:
            c.executemany("INSERT INTO eintraege (d, w, t, o, r) VALUES (?, ?, ?, ?, ?)", [(self.m["id"], e[0], e[1], e[2] or e[0], e[4] if len(e) > 4 else "") for e in puffer])
            self.gespeichert += len(puffer)
        self.m["gelesen"], self.m["count"] = self.gelesen, self.gespeichert
        c.execute("INSERT OR REPLACE INTO meta (id, daten) VALUES (?, ?)", (self.m["id"], json.dumps(self.m, ensure_ascii=False)))
        c.commit()

    def _text(self, raw):
        if self.datei.endswith(".gz"):
            return gzip.open(raw, "rt", encoding="utf-8", errors="replace", newline="\n")
        return io.TextIOWrapper(raw, encoding="utf-8", errors="replace", newline="\n")

    def run(self):
        c = raw = None
        try:
            pfad = os.path.join(self.w.ordner, self.datei)
            self.size = os.path.getsize(pfad)
            with open(pfad, "rb") as r0, self._text(r0) as t0:             # Format aus dem Anfang erkennen
                probe = t0.read(65536)
            fmt = erkenne(probe)
            raw = open(pfad, "rb")
            f = self._text(raw)
            c = self.w.verbinde()
            if self.m["gelesen"] and fmt == "json":
                self.m["gelesen"] = self.gelesen = 0                       # one document: no resume point
            if not self.m["gelesen"]:
                c.execute("DELETE FROM eintraege WHERE d = ?", (self.m["id"],))
                self.gespeichert = self.m["count"] = 0
            c.execute("INSERT OR REPLACE INTO meta (id, daten) VALUES (?, ?)", (self.m["id"], json.dumps(self.m, ensure_ascii=False)))
            c.commit()
            if fmt == "json":
                text = f.read(MAX_JSON_BYTES)
                alle = [e for e in parse_json(text) if gewollt(e)]
                for i in range(0, len(alle), STAPEL):
                    self._sichere(c, alle[i:i + STAPEL])
                    self.bytes = min(self.size, int(self.size * (i + STAPEL) / max(1, len(alle))))
                    if self.stopp.is_set():
                        self.abgebrochen = True
                        break
                if not self.abgebrochen:
                    self.gelesen = len(alle)
                    self.m["fertig"] = True
                    self._sichere(c, [])
                    self.bytes = self.size
                    self.fertig = True
            else:
                skip, nr, puffer = int(self.m["gelesen"] or 0), 0, []
                for zeile in f:
                    nr += 1
                    if nr <= skip:
                        continue
                    e = parse_zeile(zeile.rstrip("\r\n"), fmt)
                    if e and gewollt(e):
                        puffer.append(e)
                    if len(puffer) >= STAPEL:
                        self.gelesen = nr
                        self._sichere(c, puffer)
                        puffer = []
                        self.bytes = raw.tell()
                        if self.stopp.is_set():
                            self.abgebrochen = True
                            break
                if not self.abgebrochen:
                    self.gelesen = nr
                    self.m["fertig"] = True
                    self._sichere(c, puffer)
                    self.bytes = self.size
                    self.fertig = True
            if self.fertig and not self.gespeichert:
                c.execute("DELETE FROM meta WHERE id = ?", (self.m["id"],))
                c.commit()
                self.fehler = "empty"
                self.fertig = False
        except Exception as e:        # shown in the page; the state of the last batch stays, the import can be continued
            self.fehler = "%s: %s" % (type(e).__name__, e)
        finally:
            try:
                if c:
                    c.close()
                if raw:
                    raw.close()
            finally:
                self.laeuft = False


_instanzen = {}


def woerterbuch_fuer(daten_ordner):
    """One object per data folder (the server can be started with --data)."""
    if sqlite3 is None:
        return None
    ordner = os.path.join(daten_ordner, "woerterbuch")
    if ordner not in _instanzen:
        _instanzen[ordner] = Woerterbuch(ordner)
    return _instanzen[ordner]
