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


PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63fcffff3f0300050001a5f645400000000049454e44ae426082")
BILDSEITE = "Standheizung Display"
SEITEN[BILDSEITE] = ("== Display ==\nSo sieht das [[Display]] aus:\n[[Datei:Display Standheizung.jpg|thumb|300px|Das [[Display]] der Standheizung]]\nTaste drücken, bis die Uhrzeit blinkt.\n"
                     "<gallery>\nDatei:Zweites Bild.png|Zeitschaltuhr\nDatei:Nicht da.jpg|Fehlt\nDatei:Unbekannt.xyz|Format nicht unterstützt\n</gallery>\nSchluss der Seite mit genug Text.")


class Wiki(BaseHTTPRequestHandler):
    extrakte = True
    bild_seite = False
    anfragen = []

    def log_message(self, *a):
        pass

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        if u.path.startswith("/img/"):
            self.send_response(200); self.send_header("Content-Type", "image/png"); self.end_headers(); self.wfile.write(PNG); return
        if not u.path.endswith("/api.php"):
            self.send_response(404); self.end_headers(); return
        q = {k: v[0] for k, v in urllib.parse.parse_qs(u.query).items()}
        Wiki.anfragen.append(q)
        out = {}
        if q.get("meta") == "siteinfo":
            out = {"query": {"general": {}}}
        elif q.get("list") == "allpages":
            start = int(q.get("apcontinue") or 0)
            alle = TITEL + ([BILDSEITE] if Wiki.bild_seite else [])
            seite = alle[start:start + 3]
            out = {"query": {"allpages": [{"title": t} for t in seite]}}
            if start + 3 < len(alle):
                out["continue"] = {"apcontinue": str(start + 3)}
        elif q.get("prop") == "extracts":
            if not Wiki.extrakte:
                out = {"query": {"pages": [{"title": q["titles"]}]}, "warnings": {"main": {"warnings": "Unrecognized value for parameter prop"}}}
            else:
                t = q["titles"]
                out = {"query": {"pages": [{"title": t, "extract": "AUSZUG " + SEITEN[t]}]}}
        elif q.get("prop") == "imageinfo":
            host = "http://" + self.headers["Host"]
            pages = []
            for t in q["titles"].split("|"):
                nm = t.replace("Datei:", "").replace(" ", "_")
                pages.append({"title": t.replace("Datei:", "Datei:"), "missing": True} if "Nicht" in t else {"title": t, "imageinfo": [{"thumburl": host + "/img/" + urllib.parse.quote(nm), "url": host + "/img/orig"}]})
            out = {"query": {"pages": pages}}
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
        Wiki.bild_seite = False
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
        for rest in ("{{", "'''", "<ref", "Datei", "Kategorie", "=="):
            self.assertNotIn(rest, t)
        self.assertNotRegex(t, r"\[\[(?!h3?:)")                          # Links weg, nur Überschriftsmarken bleiben
        self.assertIn("Motoröl wechseln: Motor warm fahren", t)
        self.assertIn("Filter tauschen", t)
        self.assertIn("Werkstatt", z["Zahnriemen"])
        self.assertNotIn("Tabelle", z["Zahnriemen"])
        self.assertTrue(any(q.get("prop") == "revisions" and "|" in q["titles"] for q in Wiki.anfragen), "Wikitext kommt in Stapeln")

    def test_headings_become_markers_in_wikitext_and_extracts(self):
        t = wh.wikitext_zu_text("Einleitung\n== Funktion ==\nText mit [[Link|Anzeige]].\n=== Einbau hinten ===\nMehr.\n= Titel =")
        self.assertEqual(t, "Einleitung\n[[h:Funktion]]\nText mit Anzeige.\n[[h3:Einbau hinten]]\nMehr.\n[[h:Titel]]")
        self.assertEqual(wh.kopf_marken("Eins\n== Aus dem Auszug ==\nZwei"), "Eins\n[[h:Aus dem Auszug]]\nZwei")

    def test_meta_file_describes_the_source(self):
        self.assertEqual(wh.main([self.url, "--out", self.out, "--pause", "0", "--limit", "1", "--domaene", "technik_kfz", "--name", "T4-Wiki", "--praefix", "t4wiki"]), 0)
        with open(self.out + ".meta", encoding="utf-8") as f:
            m = json.load(f)
        self.assertEqual((m["name"], m["domaene"], m["praefix"]), ("T4-Wiki", "technik_kfz", "t4wiki")); self.assertRegex(m["stand"], r"^20\d\d-\d\d-\d\d$"); self.assertTrue(m["url"].startswith("http"))
        self.assertEqual(wh.main([self.url, "--out", self.out, "--pause", "0", "--limit", "1"]), 0)
        with open(self.out + ".meta", encoding="utf-8") as f:
            self.assertEqual(json.load(f)["domaene"], "allgemein_lexikon")

    def test_neu_fetches_again_and_keeps_the_old_file(self):
        self.assertEqual(wh.main([self.url, "--out", self.out, "--pause", "0"]), 0)
        n = len(self.lies())
        Wiki.anfragen = []
        self.assertEqual(wh.main([self.url, "--out", self.out, "--pause", "0"]), 0)
        bekannt = {e["word"] for e in self.lies()}
        self.assertFalse(any(q.get("prop") == "extracts" and q["titles"] in bekannt for q in Wiki.anfragen), "ohne --neu wird nichts erneut geholt")
        Wiki.anfragen = []
        self.assertEqual(wh.main([self.url, "--out", self.out, "--pause", "0", "--neu"]), 0)
        self.assertTrue(any(q.get("prop") == "extracts" and q["titles"] in bekannt for q in Wiki.anfragen), "mit --neu wird alles erneut geholt")
        self.assertEqual(len(self.lies()), n); self.assertTrue(os.path.isfile(self.out + ".alt"))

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

    def test_images_are_marked_in_the_text_and_downloaded(self):
        Wiki.bild_seite = True
        self.assertEqual(wh.main([self.url, "--out", self.out, "--bilder", "--pause", "0"]), 0)
        z = {e["word"]: e for e in self.lies()}
        e = z[BILDSEITE]
        text = e["senses"][0]["glosses"][0]
        zeilen = text.split("\n")
        marken = [l for l in zeilen if l.startswith("[[img:")]
        self.assertEqual(len(marken), 3, marken)
        self.assertIn("|Das Display der Standheizung]]", marken[0])
        self.assertTrue(marken[1].endswith("|Zeitschaltuhr]]"))
        self.assertNotIn("Unbekannt", text)
        self.assertIn("Taste drücken, bis die Uhrzeit blinkt.", text)
        self.assertEqual(len(e["bilder"]), 3)
        ordner = os.path.join(self.tmp, "bilder", "t4-wiki")
        dateien = sorted(os.listdir(ordner))
        self.assertEqual(len(dateien), 3, "Bild.jpg der Seite Ölwechsel, Display, Zweites Bild; das fehlende Bild wird übersprungen: " + str(dateien))
        self.assertFalse(any("nicht" in d for d in dateien))
        for d in dateien:
            self.assertRegex(d, r"^[a-z0-9]{8}-[a-z0-9-]+\.(jpg|png)$")
            with open(os.path.join(ordner, d), "rb") as f:
                self.assertEqual(f.read(), PNG)
        self.assertEqual(wh.main([self.url, "--out", self.out, "--nur-bilder", "--pause", "0"]), 0)
        self.assertEqual(sorted(os.listdir(ordner)), dateien)
        self.assertEqual(wh.bild_name("Datei:Röhre Größe.JPG"), wh.bild_name("File:Röhre_Größe.JPG"))
        self.assertTrue(wh.bild_name("Datei:Plan.svg").endswith(".png"))
        self.assertEqual(wh.bild_name("Datei:Film.ogv"), "")
        z2 = {e["word"] for e in self.lies()}
        self.assertNotIn("Kurz", z2)

    def test_server_delivers_the_images_and_the_page_shows_them(self):
        from helpers import Server
        from playwright.sync_api import sync_playwright
        Wiki.bild_seite = True
        wh.main([self.url, "--out", self.out, "--bilder", "--pause", "0"])
        srv = Server(speicher=True).start()
        self.addCleanup(srv.stop)
        wiki = os.path.join(srv.data, "wiki"); os.makedirs(wiki, exist_ok=True)
        shutil.copy(self.out, os.path.join(wiki, "t4-wiki.jsonl.gz"))
        shutil.copytree(os.path.join(self.tmp, "bilder"), os.path.join(wiki, "bilder"))
        import http.client
        name = sorted(os.listdir(os.path.join(wiki, "bilder", "t4-wiki")))[0]
        def get(p):
            c = http.client.HTTPConnection("127.0.0.1", srv.port, timeout=10); c.request("GET", p); r = c.getresponse(); d = r.read(); c.close(); return r.status, r.getheader("Content-Type"), d
        code, typ, daten = get("/api/wissen/bild?q=t4-wiki&n=" + name)
        self.assertEqual((code, daten), (200, PNG)); self.assertTrue(typ.startswith("image/"))
        for bad in ("/api/wissen/bild?q=t4-wiki&n=../../server.py", "/api/wissen/bild?q=..&n=" + name, "/api/wissen/bild?q=t4-wiki&n=nicht-da.png", "/api/wissen/bild?q=t4-wiki&n=" + name.rsplit(".", 1)[0] + ".exe"):
            self.assertEqual(get(bad)[0], 404, bad)
        with sync_playwright() as pw:
            b = pw.chromium.launch(); ctx = b.new_context(viewport={"width": 426, "height": 803}); page = ctx.new_page()
            page.goto(srv.base + "/tools/wikiheinz/index.html"); page.wait_for_function("window.__wikiReady === true")
            page.click("#tabs [data-tab=quellen]"); page.wait_for_selector("#srv-files [data-srv]")
            page.click("#srv-files [data-srv]")
            page.wait_for_function("document.querySelector('#quellen').textContent.includes('complete')", timeout=20000)
            page.click("#tabs [data-tab=stoebern]"); page.fill("#q", "standheizung")
            page.wait_for_selector(".wh-hit"); page.click(".wh-hit")
            page.wait_for_selector("#a-text img", timeout=10000)
            page.wait_for_function("document.querySelectorAll('#a-text figure').length === 2 && [...document.querySelectorAll('#a-text img')].every(i => i.complete && i.naturalWidth > 0)", timeout=10000)   # das dritte Bild fehlt auf dem Server und wird ausgeblendet
            self.assertIn("Das Display der Standheizung", page.inner_text("#a-text"))
            self.assertNotIn("[[img:", page.inner_text("#a-text"))
            b.close()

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
