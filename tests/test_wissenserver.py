"""Server import of the Wikipedia extracts (wissenserver.py, /api/wissen), standard library only: python3 tests/test_wissenserver.py
Checks: key and line format identical to the browser version (node), import in the background with resume, queries, delete, access rules.
Not checked here: speed with the real file on the phone (docs/HANDYTEST.md, WS1 to WS4)."""
import gzip
import json, http.client, json, os, random, shutil, subprocess, sys, tempfile, time, unittest
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tests"))
sys.path.insert(0, ROOT)
import wissenserver as ws
from helpers import Server

H = {"X-Heinz": "1"}


def node(code, data):
    p = subprocess.run(["node", "--input-type=module", "-e", code], input=json.dumps(data), capture_output=True, text=True, cwd=ROOT, timeout=60)
    if p.returncode:
        raise RuntimeError(p.stderr)
    return json.loads(p.stdout)


def zeilen(n, mit_weiterleitung=True):
    out = []
    for i in range(n):
        out.append(json.dumps({"word": "Eintrag %03d" % i, "senses": [{"glosses": ["Text %d" % i, "zweite Zeile"]}]}, ensure_ascii=False))
    if mit_weiterleitung:
        out.append(json.dumps({"word": "Köln", "senses": [{"glosses": ["Stadt am Rhein"]}]}, ensure_ascii=False))
        out.append(json.dumps({"word": "Cologne", "senses": [{"form_of": [{"word": "Köln"}], "glosses": ["x"]}]}, ensure_ascii=False))
        out.append("kein json")
        out.append("")
        out.append(json.dumps({"word": "Leer", "senses": [{"glosses": []}]}))
    return out


def warte(fn, sek=20):
    ende = time.time() + sek
    while time.time() < ende:
        r = fn()
        if r:
            return r
        time.sleep(0.05)
    raise AssertionError("timeout")


class FormatTest(unittest.TestCase):
    def test_key_is_the_same_as_in_the_browser(self):
        rnd = random.Random(7)
        teile = ["Köln", "ß", "Straße", "İ", "ǅ", "ﬁ", "Σ", "ς", "’", "'", "-", "_", " ", "\t", "(", ")", "日", "本", "é", "é", "Å", "Å", "1", "²", "٣", "—", "Ω", "ὀ", "Ὀ", "ΟΔΟΣ", ".", "&", "a", "Z", "😀", "ａ"]
        sam = ["".join(rnd.choice(teile) for _ in range(rnd.randint(0, 9))) for _ in range(1500)] + ["Ärger & Öl", "  --Hello_World--  ", "d’Artagnan", "naïve café", "42nd Street"]
        js = node("import { keyOf } from './lib/wissen/schluessel.js'; let s = ''; process.stdin.on('data', d => s += d).on('end', () => console.log(JSON.stringify(JSON.parse(s).map(keyOf))));", sam)
        diff = [(a, ws.key_of(a), b) for a, b in zip(sam, js) if ws.key_of(a) != b]
        self.assertEqual(diff[:5], [])

    def test_line_format_is_the_same_as_in_the_browser(self):
        sam = zeilen(5) + ['{"word":"A","senses":[{"gloss":"nur gloss"}]}', '{"word":"B","senses":[]}', '{"word":"B","senses":[{}]}', '[1]', '{"senses":[{"glosses":["x"]}]}',
                           '{"word":"C","senses":[{"form_of":[{"word":"C"}],"glosses":["g"]}]}', '{"word":"  D  ","senses":[{"glosses":["  t  "]}]}', '{"word":"--","senses":[{"glosses":["t"]}]}']
        js = node("import { parseZeile } from './lib/wissen/import.js'; let s = ''; process.stdin.on('data', d => s += d).on('end', () => console.log(JSON.stringify(JSON.parse(s).map(z => { const e = parseZeile(z); return e ? [e.k, e.t, e.x, e.v] : null; }))));", sam)
        py = [list(e) if e else None for e in (ws.parse_zeile(z) for z in sam)]
        self.assertEqual(py, js)


class DirektTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="heinz-wissen-")
        self.addCleanup(shutil.rmtree, self.tmp, True)
        self.w = ws.Wissen(os.path.join(self.tmp, "wiki"))
        os.makedirs(self.w.ordner)
        self.alt = ws.STAPEL
        ws.STAPEL = 10
        self.addCleanup(setattr, ws, "STAPEL", self.alt)

    def datei(self, name, n=25):
        p = os.path.join(self.w.ordner, name)
        text = "\n".join(zeilen(n)) + "\n"
        if name.endswith(".gz"):
            with gzip.open(p, "wt", encoding="utf-8") as f:
                f.write(text)
        else:
            with open(p, "w", encoding="utf-8") as f:
                f.write(text)
        return name

    def quelle(self, i="wikipedia-de"):
        return {"id": i, "name": "Wikipedia (de, offline)", "sprache": "de", "lizenz": "CC BY-SA 4.0", "stand": "2026-10", "wikipedia": True}

    def fertig(self):
        return warte(lambda: self.w.job and not self.w.job.laeuft)

    def test_import_gz_and_plain_then_queries(self):
        for name in ("a.jsonl.gz", "b.jsonl"):
            n = self.datei(name)
            q = self.quelle("wiki-" + name[0])
            self.assertEqual(self.w.starte(n, q)[0], 200)
            self.fertig()
            self.assertEqual(self.w.job.fehler, "")
            src = self.w.quelle("wiki-" + name[0])
            self.assertTrue(src["fertig"])
            self.assertEqual(src["anzahl"], 27)        # 25 entries, Köln, Cologne (redirect); the broken, empty and gloss-less lines are skipped
            self.assertEqual(self.w.hole("wiki-" + name[0], "koln")[0]["x"], "Stadt am Rhein")
            self.assertEqual(self.w.hole("wiki-" + name[0], "cologne")[0]["v"], "Köln")
            pre = self.w.praefix("wiki-" + name[0], "eintrag 01", 50)
            self.assertEqual([e["t"] for e in pre], ["Eintrag %03d" % i for i in range(10, 20)])
            self.assertEqual(len(self.w.praefix("wiki-" + name[0], "eintrag", 5)), 5)
            self.assertEqual(self.w.hole("andere", "koln"), [])

    def test_source_description_next_to_the_file_and_domain_are_kept(self):
        n = self.datei("t4.jsonl.gz", 12)
        with open(os.path.join(self.w.ordner, n + ".meta"), "w", encoding="utf-8") as f:
            json.dump({"name": "T4-Wiki", "url": "https://www.t4-wiki.de/", "stand": "2026-12-02", "domaene": "technik_kfz", "praefix": "t4wiki", "boese": "x", "lizenz": 5}, f)
        d = next(x for x in self.w.dateien() if x["name"] == n)
        self.assertEqual(d["meta"], {"name": "T4-Wiki", "url": "https://www.t4-wiki.de/", "stand": "2026-12-02", "domaene": "technik_kfz", "praefix": "t4wiki"})
        self.assertEqual([x["name"] for x in self.w.dateien()], [n], "die .meta-Datei ist keine importierbare Datei")
        q = {"id": "t4-wiki", "name": "T4-Wiki", "domaene": "technik_kfz", "praefix": "t4wiki", "url": "https://www.t4-wiki.de/"}
        self.assertEqual(self.w.starte(n, q)[0], 200); self.fertig()
        src = self.w.quelle("t4-wiki")
        self.assertEqual((src["domaene"], src["praefix"], src["url"]), ("technik_kfz", "t4wiki", "https://www.t4-wiki.de/"))
        self.assertEqual(self.w.starte(self.datei("c.jsonl", 3), {"id": "c", "domaene": "unsinn", "praefix": "Bad Prefix"})[0], 200); self.fertig()
        self.assertEqual((self.w.quelle("c")["domaene"], self.w.quelle("c")["praefix"]), ("allgemein_lexikon", ""))
        with open(os.path.join(self.w.ordner, "kaputt.jsonl.meta"), "w") as f:
            f.write("{nicht json")
        self.assertEqual(ws.Wissen._meta(os.path.join(self.w.ordner, "kaputt.jsonl")), {})

    def test_stop_and_resume_without_duplicates(self):
        n = self.datei("a.jsonl.gz", 25)
        job = ws.Import(self.w, n, dict(self.quelle(), anzahl=0, gelesen=0, fertig=False))
        self.w.job = job
        job.stopp.set()
        job.run()                                           # one batch (10 entries), then stop
        src = self.w.quelle("wikipedia-de")
        self.assertTrue(job.abgebrochen)
        self.assertFalse(src["fertig"])
        self.assertEqual((src["gelesen"], src["anzahl"]), (10, 10))
        self.assertEqual(self.w.starte(n, self.quelle())[0], 200)         # continues at the saved position
        self.fertig()
        src = self.w.quelle("wikipedia-de")
        self.assertTrue(src["fertig"])
        self.assertEqual(src["anzahl"], 27)
        self.assertEqual(len(self.w.praefix("wikipedia-de", "", 500)), 27)
        self.assertEqual(self.w.starte(n, self.quelle())[0], 409, "a finished source is not imported twice")

    def test_only_known_files_and_ids(self):
        self.datei("a.jsonl")
        for bad in ("../a.jsonl", "a.jsonl/../x", "nicht-da.jsonl", "a.exe", "", None, 5, "wissen.sqlite3"):
            self.assertEqual(self.w.starte(bad, self.quelle())[0], 400, bad)
        for bad in ("../x", "A B", "", "x" * 50, None):
            self.assertEqual(self.w.starte("a.jsonl", {"id": bad})[0], 400, bad)
        self.assertEqual([d["name"] for d in self.w.dateien()], ["a.jsonl"])

    def test_one_import_at_a_time_and_delete_source(self):
        n = self.datei("a.jsonl", 5)
        self.assertEqual(self.w.starte(n, self.quelle())[0], 200)
        self.fertig()
        self.assertEqual(self.w.loesche_quelle("../x")[0], 400)
        self.assertEqual(self.w.loesche_quelle("gibt-es-nicht")[0], 404)
        self.assertEqual(self.w.loesche_quelle("wikipedia-de")[0], 200)
        self.assertEqual(self.w.quellen(), [])
        self.assertEqual(self.w.praefix("wikipedia-de", "", 50), [])

    def test_error_is_reported_and_the_state_stays(self):
        n = os.path.join(self.w.ordner, "kaputt.jsonl.gz")
        with open(n, "wb") as f:
            f.write(b"das ist kein gzip")
        self.assertEqual(self.w.starte("kaputt.jsonl.gz", self.quelle())[0], 200)
        self.fertig()
        self.assertIn("Gzip", self.w.job.fehler)
        self.assertFalse(self.w.quelle("wikipedia-de")["fertig"])


class HttpTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(speicher=True).start()
        cls.wiki = os.path.join(cls.srv.data, "wiki")
        os.makedirs(cls.wiki, exist_ok=True)
        with gzip.open(os.path.join(cls.wiki, "wikipedia-de-test-2026-10.jsonl.gz"), "wt", encoding="utf-8") as f:
            f.write("\n".join(zeilen(30)) + "\n")

    @classmethod
    def tearDownClass(cls):
        cls.srv.stop()

    def req(self, method, path, body=None, headers=None):
        c = http.client.HTTPConnection("127.0.0.1", self.srv.port, timeout=10)
        c.request(method, path, body=body, headers=headers or {})
        r = c.getresponse()
        data = r.read()
        c.close()
        return r.status, (json.loads(data) if data[:1] in (b"{", b"[") else data)

    def test_roundtrip_start_status_query_delete(self):
        st, a = self.req("GET", "/api/wissen")
        self.assertEqual(st, 200)
        self.assertTrue(a["aktiv"])
        self.assertEqual([d["name"] for d in a["dateien"]], ["wikipedia-de-test-2026-10.jsonl.gz"])
        q = {"id": "wikipedia-de", "name": "Wikipedia (de, offline)", "sprache": "de", "lizenz": "CC BY-SA 4.0", "stand": "2026-10", "wikipedia": True}
        body = json.dumps({"datei": "wikipedia-de-test-2026-10.jsonl.gz", "quelle": q}).encode()
        self.assertEqual(self.req("POST", "/api/wissen/import", body, {"Content-Length": str(len(body))})[0], 403, "needs the X-Heinz header")
        self.assertEqual(self.req("POST", "/api/wissen/import", body, dict(H, Origin="http://evil.example"))[0], 403)
        self.assertEqual(self.req("POST", "/api/wissen/import", body, H)[0], 200)

        def fertig():
            s = self.req("GET", "/api/wissen")[1]
            return s if s["import"] and not s["import"]["laeuft"] else None
        s = warte(fertig)
        self.assertEqual(s["import"]["fehler"], "")
        self.assertTrue(s["import"]["fertig"])
        self.assertEqual([x["anzahl"] for x in s["quellen"]], [32])
        self.assertEqual(self.req("GET", "/api/wissen/hole?q=wikipedia-de&k=koln")[1]["eintraege"][0]["t"], "Köln")
        self.assertEqual(len(self.req("GET", "/api/wissen/praefix?q=wikipedia-de&k=eintrag%200&limit=7")[1]["eintraege"]), 7)
        self.assertEqual(self.req("GET", "/api/wissen/hole?q=..%2Fx&k=a")[0], 400)
        self.assertEqual(self.req("DELETE", "/api/wissen/quelle/wikipedia-de", None, {})[0], 403)
        self.assertEqual(self.req("DELETE", "/api/wissen/quelle/wikipedia-de", None, H)[0], 200)
        self.assertEqual(self.req("GET", "/api/wissen")[1]["quellen"], [])

    def test_own_photo_upload_is_checked_and_served(self):
        jpg = b"\xff\xd8\xff\xe0" + b"x" * 200
        url = "/api/wissen/bild?q=mein-wiki&n=foto1.jpg"
        self.assertEqual(self.req("PUT", url, jpg, {})[0], 403, "needs the X-Heinz header")
        self.assertEqual(self.req("PUT", url, jpg, dict(H, Origin="http://evil.example"))[0], 403)
        self.assertEqual(self.req("PUT", url, jpg, H)[0], 200)
        self.assertEqual(self.req("PUT", url, jpg + b"y", H)[1].get("vorhanden"), True, "never overwritten")
        st, data = self.req("GET", url)
        self.assertEqual((st, data), (200, jpg))
        self.assertEqual(self.req("PUT", "/api/wissen/bild?q=wikipedia-de&n=foto2.jpg", jpg, H)[0], 400, "only my wiki")
        self.assertEqual(self.req("PUT", "/api/wissen/bild?q=mein-wiki&n=..%2Fa.jpg", jpg, H)[0], 400)
        self.assertEqual(self.req("PUT", "/api/wissen/bild?q=mein-wiki&n=foto3.jpg", b"<html>not an image</html>", H)[0], 400)
        self.assertEqual(self.req("PUT", "/api/wissen/bild?q=mein-wiki&n=foto4.png", jpg, H)[0], 400, "extension must match the file header")
        try:
            self.assertEqual(self.req("PUT", "/api/wissen/bild?q=mein-wiki&n=gross.jpg", jpg + b"0" * (5 * 1024 * 1024), H)[0], 413)
        except (BrokenPipeError, ConnectionResetError):
            pass                                                         # der Server lehnt vor dem Lesen ab und schließt die Verbindung
        self.assertEqual(self.req("GET", "/api/wissen/bild?q=mein-wiki&n=gross.jpg")[0], 404)

    def test_source_files_are_not_served_and_off_switch(self):
        self.assertEqual(self.req("GET", "/wissenserver.py")[0], 404)
        self.assertEqual(self.req("GET", "/data/wiki/wissen.sqlite3")[0], 404)
        aus = Server(speicher=False).start()
        try:
            c = http.client.HTTPConnection("127.0.0.1", aus.port, timeout=5)
            c.request("GET", "/api/wissen")
            r = c.getresponse()
            self.assertEqual((r.status, json.loads(r.read())["aus"]), (200, True))
            c.close()
            c = http.client.HTTPConnection("127.0.0.1", aus.port, timeout=5)
            c.request("POST", "/api/wissen/import", body=b"{}", headers=H)
            self.assertEqual(c.getresponse().status, 405)
            c.close()
        finally:
            aus.stop()


if __name__ == "__main__":
    unittest.main(verbosity=2)
