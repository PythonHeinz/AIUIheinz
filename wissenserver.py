"""wissenserver.py – Wikipedia-Auszüge auf dem Server importieren und abfragen (nur Standardbibliothek, SQLite).

Der Import läuft als Hintergrundaufgabe des Servers: Er liest eine Datei aus data/wiki/ (jsonl, jsonl.gz, Format des ZIM-Skripts), schreibt die Einträge in
data/wiki/wissen.sqlite3 und merkt sich den Stand je Stapel. Die Seite fragt nur nach dem Fortschritt; sie kann geschlossen werden, der Import läuft weiter
und lässt sich nach einem Neustart des Servers mit derselben Datei fortsetzen. Löscht der Browser seine Daten, bleibt dieser Bestand erhalten.

Schnittstelle (server.py reicht die Anfragen durch):
  status()                         -> { aktiv, quellen, dateien, import }
  hole(q, k) / praefix(q, k, n)    -> [Eintrag]   Eintrag: { q, k, t, x, v }  (wie lib/wissen/speicher.js)
  starte(datei, quelle)            -> (code, antwort)   ein Import gleichzeitig; setzt bei quelle.gelesen fort
  stoppe()                         -> hält nach dem laufenden Stapel an
  loesche_quelle(id)               -> (code, antwort)
Der Dateiname kommt nie als Pfad vom Browser: nur Namen, die in data/wiki/ liegen und FILE_RE entsprechen. Schlüssel (`key_of`) und Zeilenformat (`parse_zeile`)
sind die Python-Fassung von lib/wissen/schluessel.js und lib/wissen/import.js; tests/test_wissenserver.py vergleicht beide Fassungen.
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

ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,39}$")
FILE_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9 _.\-]{0,95}\.(jsonl|json|txt)(\.gz)?$")
STAPEL = 20000
DB_NAME = "wissen.sqlite3"
DOMAENEN = ("technik_kfz", "chemie_kosmetik", "it_elektronik", "outdoor_werkstatt", "allgemein_lexikon")      # Hauptgebiete, wie lib/wissen/quelle.js
PRAEFIX_RE = re.compile(r"^[a-z0-9]{1,20}$")
BILD_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,80}\.(jpg|png|gif|webp)$")
BILD_TYPEN = {"jpg": "image/jpeg", "png": "image/png", "gif": "image/gif", "webp": "image/webp"}


# ---------- Schlüssel und Zeilenformat (Fassung von lib/wissen/schluessel.js und import.js) ----------
def _buchstabe_oder_ziffer(c):
    return unicodedata.category(c)[0] in ("L", "N")


def key_of(text):
    s = unicodedata.normalize("NFD", "" if text is None else str(text))
    s = "".join(c for c in s if unicodedata.category(c)[0] != "M")
    s = re.sub(r"[_\s]+", " ", s)
    a, b = 0, len(s)
    while a < b and not _buchstabe_oder_ziffer(s[a]):
        a += 1
    while b > a and not _buchstabe_oder_ziffer(s[b - 1]):
        b -= 1
    s = s[a:b].lower().replace("ß", "ss")
    for c in "’‘`´":
        s = s.replace(c, "'")
    return s


def parse_zeile(zeile):
    """-> (k, t, x, v) | None   (Weiterleitung: v = Zieltitel, x leer; Artikel: x = Einleitung)"""
    if not zeile or zeile[0] != "{":
        return None
    try:
        o = json.loads(zeile)
    except ValueError:
        return None
    if not isinstance(o, dict):
        return None
    t = str(o.get("word") or "").strip()
    if not t:
        return None
    senses = o.get("senses")
    s = senses[0] if isinstance(senses, list) and senses else None
    if not isinstance(s, dict):
        return None
    k = key_of(t)
    if not k:
        return None
    fo = s.get("form_of")
    if isinstance(fo, list) and fo and isinstance(fo[0], dict) and fo[0].get("word"):
        v = str(fo[0]["word"]).strip()
        return (k, t, "", v) if v and v != t else None
    g = s.get("glosses")
    x = ("\n".join(str(i) for i in g) if isinstance(g, list) else str(g or s.get("gloss") or "")).strip()
    return (k, t, x, "") if x else None


# ---------- Datenbank ----------
class Wissen:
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
            c.execute("CREATE TABLE IF NOT EXISTS quellen (id TEXT PRIMARY KEY, daten TEXT NOT NULL)")
            c.execute("CREATE TABLE IF NOT EXISTS eintraege (q TEXT NOT NULL, k TEXT NOT NULL, t TEXT NOT NULL, x TEXT NOT NULL, v TEXT NOT NULL, PRIMARY KEY (q, k, t)) WITHOUT ROWID")
            c.commit()
            self._bereit = True
        c.execute("PRAGMA synchronous=NORMAL")
        return c

    def quellen(self):
        if not os.path.isfile(self.pfad):
            return []
        c = self.verbinde()
        try:
            return [json.loads(r[0]) for r in c.execute("SELECT daten FROM quellen ORDER BY id")]
        finally:
            c.close()

    def quelle(self, qid):
        return next((q for q in self.quellen() if q.get("id") == qid), None)

    def dateien(self):
        out = []
        if os.path.isdir(self.ordner):
            for n in sorted(os.listdir(self.ordner)):
                p = os.path.join(self.ordner, n)
                if FILE_RE.match(n) and os.path.isfile(p):
                    out.append({"name": n, "size": os.path.getsize(p), "meta": self._meta(p)})
        return out

    @staticmethod
    def _meta(pfad):
        """Beschreibung der Quelle neben der Datei (<Datei>.meta, von wikiholen.py): name, url, stand, lizenz, domaene, praefix; nur bekannte Felder."""
        try:
            if not os.path.isfile(pfad + ".meta") or os.path.getsize(pfad + ".meta") > 10000:
                return {}
            with open(pfad + ".meta", "r", encoding="utf-8") as f:
                d = json.load(f)
        except (OSError, ValueError):
            return {}
        if not isinstance(d, dict):
            return {}
        out = {k: str(d[k])[:300] for k in ("name", "url", "stand", "lizenz") if isinstance(d.get(k), str)}
        if d.get("domaene") in DOMAENEN:
            out["domaene"] = d["domaene"]
        if isinstance(d.get("praefix"), str) and PRAEFIX_RE.match(d["praefix"]):
            out["praefix"] = d["praefix"]
        return out

    def hole(self, qid, k):
        return self._abfrage("SELECT q, k, t, x, v FROM eintraege WHERE q = ? AND k = ? ORDER BY t", (qid, k))

    def praefix(self, qid, k, limit):
        limit = max(1, min(int(limit or 50), 500))
        return self._abfrage("SELECT q, k, t, x, v FROM eintraege WHERE q = ? AND k >= ? AND k < ? ORDER BY k, t LIMIT ?", (qid, k, k + "￿", limit))

    def _abfrage(self, sql, args):
        if not os.path.isfile(self.pfad):
            return []
        c = self.verbinde()
        try:
            return [{"q": r[0], "k": r[1], "t": r[2], "x": r[3], "v": r[4]} for r in c.execute(sql, args)]
        finally:
            c.close()

    def bild(self, qid, name):
        """-> (Pfad, Inhaltstyp) | None; Bilder liegen in data/wiki/bilder/<Quelle>/ (von wikiholen.py)."""
        if not isinstance(qid, str) or not isinstance(name, str) or not ID_RE.match(qid) or not BILD_RE.match(name):
            return None
        p = os.path.join(self.ordner, "bilder", qid, name)
        return (p, BILD_TYPEN[name.rsplit(".", 1)[1]]) if os.path.isfile(p) else None

    MAX_BILD = 4 * 1024 * 1024
    MAGIE = {"jpg": (b"\xff\xd8\xff",), "png": (b"\x89PNG\r\n\x1a\n",), "gif": (b"GIF87a", b"GIF89a"), "webp": (b"RIFF",)}

    def bild_speichern(self, qid, name, daten):
        """Eigenes Foto ablegen (nur Quelle mein-wiki): -> (Status, Antwort). Endung, Dateikopf und Größe werden geprüft; nie überschreiben."""
        if qid != "mein-wiki" or not isinstance(name, str) or not BILD_RE.match(name):
            return 400, {"error": "invalid name"}
        if not daten or len(daten) > self.MAX_BILD:
            return 413, {"error": "too large"}
        endung = name.rsplit(".", 1)[1]
        if not any(daten.startswith(m) for m in self.MAGIE[endung]) or (endung == "webp" and daten[8:12] != b"WEBP"):
            return 400, {"error": "not an image"}
        ziel = os.path.join(self.ordner, "bilder", qid); os.makedirs(ziel, exist_ok=True)
        p = os.path.join(ziel, name)
        if os.path.isfile(p):
            return 200, {"ok": True, "name": name, "vorhanden": True}
        tmp = p + ".tmp"
        with open(tmp, "wb") as f:
            f.write(daten)
        os.replace(tmp, p)
        return 200, {"ok": True, "name": name, "size": len(daten)}

    def status(self):
        j = self.job
        return {"aktiv": True, "quellen": self.quellen(), "dateien": self.dateien(), "import": j.zustand() if j else None}

    def starte(self, datei, quelle):
        if not isinstance(datei, str) or not FILE_RE.match(datei) or not os.path.isfile(os.path.join(self.ordner, datei)):
            return 400, {"error": "unknown file"}
        if not isinstance(quelle, dict) or not ID_RE.match(str(quelle.get("id") or "")):
            return 400, {"error": "invalid source"}
        with self._lock:
            if self.job and self.job.laeuft:
                return 409, {"error": "an import is already running"}
            alt = self.quelle(quelle["id"])
            if alt and alt.get("fertig"):
                return 409, {"error": "source exists"}
            q = {"id": quelle["id"], "name": str(quelle.get("name") or quelle["id"])[:200], "sprache": str(quelle.get("sprache") or "de")[:10], "lizenz": str(quelle.get("lizenz") or "")[:80],
                 "stand": str(quelle.get("stand") or "")[:20], "art": "import", "wikipedia": bool(quelle.get("wikipedia")),
                 "domaene": quelle.get("domaene") if quelle.get("domaene") in DOMAENEN else "allgemein_lexikon",
                 "praefix": quelle.get("praefix") if isinstance(quelle.get("praefix"), str) and PRAEFIX_RE.match(quelle["praefix"]) else "", "url": str(quelle.get("url") or "")[:300],
                 "anzahl": int((alt or {}).get("anzahl") or 0), "gelesen": int((alt or {}).get("gelesen") or 0), "fertig": False}
            self.job = Import(self, datei, q)
            self.job.start()
        return 200, {"ok": True}

    def stoppe(self):
        if self.job and self.job.laeuft:
            self.job.stopp.set()
            return 200, {"ok": True}
        return 200, {"ok": True, "laeuft": False}

    def loesche_quelle(self, qid):
        if not ID_RE.match(str(qid)):
            return 400, {"error": "invalid source"}
        if self.job and self.job.laeuft:
            return 409, {"error": "an import is running"}
        if not self.quelle(qid):
            return 404, {"error": "not found"}
        c = self.verbinde()
        try:
            c.execute("DELETE FROM eintraege WHERE q = ?", (qid,))
            c.execute("DELETE FROM quellen WHERE id = ?", (qid,))
            c.commit()
            c.execute("PRAGMA wal_checkpoint(TRUNCATE)")
        finally:
            c.close()
        return 200, {"ok": True}


class Import(threading.Thread):
    def __init__(self, wissen, datei, quelle):
        super().__init__(daemon=True)
        self.w, self.datei, self.q = wissen, datei, quelle
        self.stopp = threading.Event()
        self.laeuft = True
        self.gelesen, self.gespeichert = quelle["gelesen"], quelle["anzahl"]
        self.bytes, self.size = 0, 0
        self.fehler, self.abgebrochen, self.fertig = "", False, False

    def zustand(self):
        return {"laeuft": self.laeuft, "datei": self.datei, "quelle": self.q["id"], "gelesen": self.gelesen, "gespeichert": self.gespeichert,
                "bytes": self.bytes, "size": self.size, "fehler": self.fehler, "abgebrochen": self.abgebrochen, "fertig": self.fertig}

    def _sichere(self, c, puffer):
        if puffer:
            c.executemany("INSERT OR REPLACE INTO eintraege (q, k, t, x, v) VALUES (?, ?, ?, ?, ?)", [(self.q["id"],) + e for e in puffer])
            self.gespeichert += len(puffer)
        self.q["gelesen"], self.q["anzahl"] = self.gelesen, self.gespeichert
        c.execute("INSERT OR REPLACE INTO quellen (id, daten) VALUES (?, ?)", (self.q["id"], json.dumps(self.q, ensure_ascii=False)))
        c.commit()

    def run(self):
        c = raw = None
        try:
            pfad = os.path.join(self.w.ordner, self.datei)
            self.size = os.path.getsize(pfad)
            raw = open(pfad, "rb")
            f = gzip.open(raw, "rt", encoding="utf-8", errors="replace") if self.datei.endswith(".gz") else io.TextIOWrapper(raw, encoding="utf-8", errors="replace")
            c = self.w.verbinde()
            c.execute("INSERT OR REPLACE INTO quellen (id, daten) VALUES (?, ?)", (self.q["id"], json.dumps(self.q, ensure_ascii=False)))
            c.commit()
            skip, nr, puffer = int(self.q["gelesen"] or 0), 0, []
            for zeile in f:
                nr += 1
                if nr <= skip:
                    continue
                e = parse_zeile(zeile.rstrip("\r\n"))
                if e:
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
                self.q["fertig"] = True
                self._sichere(c, puffer)
                self.bytes = self.size
                self.fertig = True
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


def wissen_fuer(daten_ordner):
    """One object per data folder (the server can be started with --data)."""
    if sqlite3 is None:
        return None
    ordner = os.path.join(daten_ordner, "wiki")
    if ordner not in _instanzen:
        _instanzen[ordner] = Wissen(ordner)
    return _instanzen[ordner]
