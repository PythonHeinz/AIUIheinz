"""wikiholen.py (MediaWiki als jsonl für WikiHeinz), Standardbibliothek: python3 tests/test_wikiholen.py
Prüft gegen ein simuliertes MediaWiki (api.php): Seitenliste mit Fortsetzung, Klartext-Auszüge, Rückfall auf Wikitext, Fortsetzen, .gz, Import in den Server.
Nicht geprüft: das echte t4-wiki.de (das Netz ist im Testlauf gesperrt), siehe docs/HANDYTEST.md WH1."""
import gzip, json, os, shutil, sys, tempfile, threading, unittest, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import wikiholen as wh
import wissenserver as ws

SEITEN = {"Ölwechsel": "== Ölwechsel ==\nDas '''Motoröl''' wechseln: [[Motor|Motor]] warm fahren, {{Hinweis|Vorsicht heiß}} Ablassschraube lösen.<ref>Quelle</ref>\n* Filter tauschen\n[[Datei:Bild.jpg|thumb|Bild]]\n[[Kategorie:Wartung]]",
          "Zahnriemen": "Der Zahnriemen wird alle 60.000 km gewechselt, siehe [http://example.org Werkstatt].\n{| class=\"x\"\n| Tabelle\n|}\nEnde des Textes ist hier.",
          "Kurz": "x"}
TITEL = sorted(SEITEN) + ["Weitere A", "Weitere B"]
for t in ("Weitere A", "Weitere B"):
    SEITEN[t] = "Text der Seite " + t + " mit genug Zeichen dahinter."


class Wiki(BaseHTTPRequestHandler):
    extrakte = True
    anfragen = []

    def log_message(self, *a):
        pass

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        if not u.path.endswith("/api.php"):
            self.send_response(404); self.end_headers(); return
        q = {k: v[0] for k, v in urllib.parse.parse_qs(u.query).items()}
        Wiki.anfragen.append(q)
        out = {}
        if q.get("meta") == "siteinfo":
            out = {"query": {"general": {}}}
        elif q.get("list") == "allpages":
            start = int(q.get("apcontinue") or 0)
            seite = TITEL[start:start + 3]
            out = {"query": {"allpages": [{"title": t} for t in seite]}}
            if start + 3 < len(TITEL):
                out["continue"] = {"apcontinue": str(start + 3)}
        elif q.get("prop") == "extracts":
            if not Wiki.extrakte:
                out = {"query": {"pages": [{"title": q["titles"]}]}, "warnings": {"main": {"warnings": "Unrecognized value for parameter prop"}}}
            else:
                t = q["titles"]
                out = {"query": {"pages": [{"title": t, "extract": "AUSZUG " + SEITEN[t]}]}}
        elif q.get("prop") == "revisions":
            out = {"query": {"pages": [{"title": t, "revisions": [{"slots": {"main": {"content": SEITEN[t]}}}]} for t in q["titles"].split("|")]}}
        body = json.dumps(out).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.end_headers(); self.wfile.write(body)


class Test(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = ThreadingHTTPServer(("127.0.0.1", 0), Wiki)
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()
        cls.url = "http://127.0.0.1:%d/" % cls.srv.server_address[1]

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()

    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="heinz-wh-")
        self.addCleanup(shutil.rmtree, self.tmp, True)
        self.out = os.path.join(self.tmp, "t4-wiki.jsonl.gz")
        Wiki.extrakte = True
        Wiki.anfragen = []

    def lies(self, pfad=None):
        with gzip.open(pfad or self.out, "rt", encoding="utf-8") as f:
            return [json.loads(l) for l in f]

    def test_extracts_mode_with_continuation_and_min_length(self):
        self.assertEqual(wh.main([self.url, "--out", self.out, "--pause", "0"]), 0)
        z = {e["word"]: e["senses"][0]["glosses"][0] for e in self.lies()}
        self.assertEqual(sorted(z), sorted(TITEL[:0] + ["Zahnriemen", "Ölwechsel", "Weitere A", "Weitere B"]), "Kurz (1 Zeichen) wird ausgelassen")
        self.assertTrue(z["Weitere B"].startswith("AUSZUG "))

    def test_fallback_to_wikitext_cleans_markup(self):
        Wiki.extrakte = False
        self.assertEqual(wh.main([self.url, "--out", self.out, "--pause", "0"]), 0)
        z = {e["word"]: e["senses"][0]["glosses"][0] for e in self.lies()}
        t = z["Ölwechsel"]
        for rest in ("{{", "[[", "'''", "<ref", "Datei", "Kategorie", "=="):
            self.assertNotIn(rest, t)
        self.assertIn("Motoröl wechseln: Motor warm fahren", t)
        self.assertIn("Filter tauschen", t)
        self.assertIn("Werkstatt", z["Zahnriemen"])
        self.assertNotIn("Tabelle", z["Zahnriemen"])
        self.assertTrue(any(q.get("prop") == "revisions" and "|" in q["titles"] for q in Wiki.anfragen), "Wikitext kommt in Stapeln")

    def test_forced_wikitext_mode_and_plain_file_and_limit(self):
        out = os.path.join(self.tmp, "w.jsonl")
        self.assertEqual(wh.main([self.url, "--out", out, "--modus", "wikitext", "--limit", "2", "--pause", "0"]), 0)
        with open(out, encoding="utf-8") as f:
            self.assertEqual(len(f.readlines()), 1, "2 Seiten gesehen: Kurz ist zu kurz, Zahnriemen und Ölwechsel liegen davor")

    def test_resume_skips_known_titles(self):
        self.assertEqual(wh.main([self.url, "--out", self.out, "--pause", "0", "--limit", "3"]), 0)
        erste = len(self.lies())
        Wiki.anfragen = []
        self.assertEqual(wh.main([self.url, "--out", self.out, "--pause", "0"]), 0)
        titel = [e["word"] for e in self.lies()]
        self.assertEqual(len(titel), len(set(titel)), "keine Doppelten")
        self.assertGreater(len(titel), erste)
        self.assertFalse(any(q.get("prop") == "extracts" and q["titles"] in titel[:erste] for q in Wiki.anfragen), "bekannte Seiten werden nicht erneut geholt")

    def test_no_api_found(self):
        self.assertEqual(wh.main(["http://127.0.0.1:9/", "--out", self.out]), 2)

    def test_output_imports_into_the_server(self):
        wh.main([self.url, "--out", self.out, "--pause", "0"])
        ordner = os.path.join(self.tmp, "wiki"); os.makedirs(ordner)
        shutil.copy(self.out, os.path.join(ordner, "t4-wiki.jsonl.gz"))
        w = ws.Wissen(ordner)
        self.assertEqual(w.starte("t4-wiki.jsonl.gz", {"id": "t4-wiki", "name": "T4-Wiki"})[0], 200)
        ende = __import__("time").time() + 20
        while w.job.laeuft and __import__("time").time() < ende:
            __import__("time").sleep(0.05)
        self.assertEqual(w.job.fehler, "")
        self.assertEqual(w.quelle("t4-wiki")["anzahl"], 4)
        self.assertIn("Zahnriemen", [e["t"] for e in w.hole("t4-wiki", ws.key_of("Zahnriemen"))])


if __name__ == "__main__":
    unittest.main(verbosity=2)
