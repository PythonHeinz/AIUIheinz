"""Server import of the docHeinz dictionaries (dictserver.py, /api/woerterbuch), standard library plus Playwright: python3 tests/test_dictserver.py
Checks: parsing identical to the browser version (node), import in the background with resume, lookup, rename, delete, access rules, docHeinz page (import, lookup,
survives cleared browser data). Not checked here: speed with the real Wiktionary files on the phone (docs/HANDYTEST.md, WB1 to WB4)."""
import gzip, http.client, json, os, shutil, subprocess, sys, tempfile, time, unittest
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tests"))
sys.path.insert(0, ROOT)
import dictserver as ds
from helpers import Server
from playwright.sync_api import sync_playwright

H = {"X-Heinz": "1"}


def node(code, data):
    p = subprocess.run(["node", "--input-type=module", "-e", code], input=json.dumps(data), capture_output=True, text=True, cwd=ROOT, timeout=60)
    if p.returncode:
        raise RuntimeError(p.stderr)
    return json.loads(p.stdout)


def warte(fn, sek=20):
    ende = time.time() + sek
    while time.time() < ende:
        r = fn()
        if r:
            return r
        time.sleep(0.05)
    raise AssertionError("timeout")


WIK = [
    {"word": "dumm", "lang_code": "de", "pos": "adj", "senses": [{"glosses": ["nicht klug"]}, {"glosses": ["unsinnig"]}]},
    {"word": "dummen", "lang_code": "de", "senses": [{"form_of": [{"word": "dumm"}], "glosses": ["Flexionsform"]}]},
    {"word": "dümmer", "lang_code": "de", "senses": [{"glosses": ["Form des Adjektivs dumm."]}]},
    {"word": "Straße", "lang_code": "de", "pos": "noun", "senses": [{"glosses": ["Verkehrsweg"]}]},
    {"word": "chat", "lang_code": "fr", "senses": [{"glosses": ["Katze"]}]},
    {"word": "run", "lang_code": "en", "senses": [{"glosses": ["to move fast"]}, {"glosses": ["a jog"]}]},
    {"word": "", "senses": [{"glosses": ["leer"]}]},
    {"word": "Ohne", "senses": []},
]
TSV = ["# Kommentar", "Haus\tGebäude zum Wohnen", "\"Buch\"\t\"Gedrucktes\\nWerk\"", "kaputt", "Straße\tWeg", "\tohne Wort"]
LINES = {
    "jsonl": [json.dumps(o, ensure_ascii=False) for o in WIK] + ["kein json", ""],
    "tsv": TSV,
    "csv": ["a;b", "Katze,Tier", "x"],
}


class FormatTest(unittest.TestCase):
    def test_parsing_is_the_same_as_in_the_browser(self):
        sam = [(f, l) for f, ls in LINES.items() for l in ls] + [("jsonl", '{"word":"x","senses":[{"glosses":["a","b"]},{"gloss":"c"}],"pos":"verb"}'),
                                                                  ("jsonl", '{"w":"Ärger","d":"Streit"}'), ("jsonl", '{"term":"Ärger","definitions":["a","b"]}'),
                                                                  ("jsonl", '{"word":"Ä’b","text":"x"}'), ("jsonl", '[1]'), ("tsv", "  Wort  \t  Erklärung  ")]
        js = node("import { parseLine, wanted } from './tools/docheinz/mod/woerterbuch.js'; let s = ''; process.stdin.on('data', d => s += d).on('end', () => console.log(JSON.stringify(JSON.parse(s).map(([f, l]) => { const e = parseLine(l, f); return e ? [e[0], e[1], e[2] || null, e[3] || '', e[4] || '', wanted(e)] : null; }))));", sam)
        py = []
        for f, l in sam:
            e = ds.parse_zeile(l, f)
            py.append([e[0], e[1], e[2] or None, e[3] if len(e) > 3 else "", e[4] if len(e) > 4 else "", ds.gewollt(e)] if e else None)
        self.assertEqual(py, js)

    def test_json_documents_and_detect_are_the_same(self):
        docs = ['{"Haus": "Gebäude", "Ärger": ["a", "b"], "": "x"}', json.dumps(WIK, ensure_ascii=False), "nichts", '[{"word":"a","definition":"b"}]']
        js = node("import { parseJson, detect } from './tools/docheinz/mod/woerterbuch.js'; let s = ''; process.stdin.on('data', d => s += d).on('end', () => console.log(JSON.stringify(JSON.parse(s).map(t => parseJson(t).map(e => [e[0], e[1], e[2] || null, e[3] || '', e[4] || ''])))));", docs)
        self.assertEqual([[[e[0], e[1], e[2] or None, e[3] if len(e) > 3 else "", e[4] if len(e) > 4 else ""] for e in ds.parse_json(t)] for t in docs], js)
        proben = ['[{"a":1}]', '{"a":1}\n{"b":2}', '{"a":1}', "x\ty\nz\tw", "a;b\nc;d", "# c\na,b", "﻿{\"a\":1}\n{\"b\":1}", ""]
        js = node("import { detect } from './tools/docheinz/mod/woerterbuch.js'; let s = ''; process.stdin.on('data', d => s += d).on('end', () => console.log(JSON.stringify(JSON.parse(s).map(detect))));", proben)
        self.assertEqual([ds.erkenne(p) for p in proben], js)

    def test_keys_are_the_same(self):
        sam = ["Köln", "Straße", "  --Hello_World--  ", "d’Artagnan", "naïve café", "42nd Street", "İ", "Σ", "ǅ", "日本", "Ärger", "(x)", "ﬁ", "é"]
        js = node("import { keyOf } from './tools/docheinz/mod/woerterbuch.js'; let s = ''; process.stdin.on('data', d => s += d).on('end', () => console.log(JSON.stringify(JSON.parse(s).map(keyOf))));", sam)
        self.assertEqual([ds.key_of(a) for a in sam], js)


class DirektTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="heinz-dict-")
        self.addCleanup(shutil.rmtree, self.tmp, True)
        self.w = ds.Woerterbuch(os.path.join(self.tmp, "woerterbuch"))
        os.makedirs(self.w.ordner)
        self.alt = ds.STAPEL
        ds.STAPEL = 2
        self.addCleanup(setattr, ds, "STAPEL", self.alt)

    def datei(self, name, art="jsonl"):
        p = os.path.join(self.w.ordner, name)
        text = "\n".join(LINES[art]) + "\n"
        if name.endswith(".gz"):
            with gzip.open(p, "wt", encoding="utf-8") as f:
                f.write(text)
        else:
            with open(p, "w", encoding="utf-8") as f:
                f.write(text)
        return name

    def fertig(self):
        return warte(lambda: self.w.job and not self.w.job.laeuft)

    def test_import_jsonl_gz_filters_languages_and_makes_references(self):
        self.assertEqual(self.w.starte(self.datei("de-extract.jsonl.gz"), "Deutsch")[0], 200)
        self.fertig()
        self.assertEqual(self.w.job.fehler, "")
        m = self.w.meta("s-de-extract-jsonl")
        self.assertTrue(m["fertig"])
        self.assertEqual((m["name"], m["count"]), ("Deutsch", 5))          # dumm, dummen, dümmer, Straße, run; the French, empty and sense-less entries are dropped
        r = {(e["w"], e["r"]) for e in self.w.finde(["dummen", "dümmer", "chat", "ohne"])}
        self.assertEqual(r, {("dummen", "dumm"), ("dümmer", "dumm")})
        e = self.w.finde(["strasse"])[0]
        self.assertEqual((e["o"], e["d"], e["dict"]), ("Straße", "(noun) Verkehrsweg", "s-de-extract-jsonl"))
        self.assertEqual(self.w.finde(["dumm"])[0]["d"], "(adj) 1. nicht klug\n2. unsinnig")

    def test_tsv_and_csv(self):
        self.assertEqual(self.w.starte(self.datei("liste.tsv", "tsv"))[0], 200)
        self.fertig()
        self.assertEqual(self.w.meta("s-liste-tsv")["count"], 3)         # Haus, Buch, Straße
        self.assertEqual(self.w.finde(["buch"])[0]["d"], "Gedrucktes\nWerk")
        self.assertEqual(self.w.meta("s-liste-tsv")["name"], "liste")
        self.assertEqual(self.w.starte(self.datei("c.csv", "csv"))[0], 200)
        self.fertig()
        self.assertEqual(self.w.finde(["katze"])[0]["d"], "Tier")

    def test_json_object_file(self):
        with open(os.path.join(self.w.ordner, "o.json"), "w", encoding="utf-8") as f:
            json.dump({"Haus": "Gebäude", "Baum": "Pflanze"}, f)
        self.assertEqual(self.w.starte("o.json")[0], 200)
        self.fertig()
        self.assertEqual(self.w.meta("s-o-json")["count"], 2)
        self.assertEqual(self.w.finde(["baum"])[0]["d"], "Pflanze")

    def test_stop_and_resume_without_duplicates(self):
        n = self.datei("de-extract.jsonl")
        m = {"id": "s-de-extract-jsonl", "name": "X", "datei": n, "count": 0, "gelesen": 0, "size": 1, "added": 1, "fertig": False, "server": True}
        job = ds.Import(self.w, n, m)
        self.w.job = job
        job.stopp.set()
        job.run()                                                         # one batch (2 entries), then stop
        self.assertTrue(job.abgebrochen)
        m = self.w.meta("s-de-extract-jsonl")
        self.assertFalse(m["fertig"])
        self.assertEqual(m["count"], 2)
        self.assertEqual(self.w.starte(n)[0], 200)                        # continues at the saved line
        self.fertig()
        m = self.w.meta("s-de-extract-jsonl")
        self.assertTrue(m["fertig"])
        self.assertEqual((m["count"], m["name"]), (5, "X"))
        self.assertEqual(sum(len(self.w.finde([k])) for k in ("dumm", "dummen", "dümmer", "strasse", "run")), 5)
        self.assertEqual(self.w.starte(n)[0], 409, "a finished dictionary is not imported twice")

    def test_only_known_files(self):
        self.datei("a.jsonl")
        for bad in ("../a.jsonl", "nicht-da.jsonl", "a.exe", "", None, 5, "woerterbuch.sqlite3"):
            self.assertEqual(self.w.starte(bad)[0], 400, bad)
        self.assertEqual([d["name"] for d in self.w.dateien()], ["a.jsonl"])

    def test_rename_and_delete(self):
        self.w.starte(self.datei("a.jsonl"))
        self.fertig()
        self.assertEqual(self.w.benenne("s-a-jsonl", "Neu")[0], 200)
        self.assertEqual(self.w.meta("s-a-jsonl")["name"], "Neu")
        self.assertEqual(self.w.benenne("../x", "x")[0], 400)
        self.assertEqual(self.w.benenne("s-gibt-es-nicht", "x")[0], 404)
        self.assertEqual(self.w.loesche("../x")[0], 400)
        self.assertEqual(self.w.loesche("s-gibt-es-nicht")[0], 404)
        self.assertEqual(self.w.loesche("s-a-jsonl")[0], 200)
        self.assertEqual((self.w.liste(), self.w.finde(["dumm"])), ([], []))

    def test_upload_from_the_browser_in_batches(self):
        a = [["haus", "Gebäude", "Haus", ""], ["dummen", "→ dumm", "dummen", "dumm"]]
        self.assertEqual(self.w.nimm_auf("s-b-x1", "Mein Wörterbuch", a, True, False), (200, {"ok": True, "count": 2}))
        self.assertFalse(self.w.meta("s-b-x1")["fertig"])
        self.assertEqual(self.w.nimm_auf("s-b-x1", "egal", [["baum", "Pflanze", "Baum"]], False, True)[1]["count"], 3)
        m = self.w.meta("s-b-x1")
        self.assertEqual((m["fertig"], m["name"], m["count"]), (True, "Mein Wörterbuch", 3))
        self.assertEqual(self.w.finde(["baum"])[0]["o"], "Baum")
        self.assertEqual(self.w.finde(["dummen"])[0]["r"], "dumm")
        self.assertEqual(self.w.nimm_auf("s-b-x1", "x", [["a", "b"]], False, True)[0], 409, "a finished upload takes no more")
        self.assertEqual(self.w.nimm_auf("s-b-x1", "Neu", [["eins", "1"]], True, True)[1]["count"], 1, "a new start replaces the old content")
        self.assertEqual(self.w.finde(["haus"]), [])
        for bad in (("../x", [["a", "b"]]), ("s-b-x2", "kein array"), ("s-b-x2", [["nur"]]), ("s-b-x2", [[1, 2]])):
            self.assertEqual(self.w.nimm_auf(bad[0], "n", bad[1], True, True)[0], 400, bad)
        self.assertEqual(self.w.nimm_auf("s-b-x3", "n", [], True, True)[0], 400)
        self.assertIsNone(self.w.meta("s-b-x3"))

    def test_error_and_empty_file(self):
        with open(os.path.join(self.w.ordner, "kaputt.jsonl.gz"), "wb") as f:
            f.write(b"das ist kein gzip")
        self.assertEqual(self.w.starte("kaputt.jsonl.gz")[0], 200)
        self.fertig()
        self.assertIn("Gzip", self.w.job.fehler)
        with open(os.path.join(self.w.ordner, "leer.tsv"), "w") as f:
            f.write("# nur Kommentar\nohne tab\n")
        self.assertEqual(self.w.starte("leer.tsv")[0], 200)
        self.fertig()
        self.assertEqual(self.w.job.fehler, "empty")
        self.assertIsNone(self.w.meta("s-leer-tsv"))


class HttpTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(speicher=True).start()
        cls.ordner = os.path.join(cls.srv.data, "woerterbuch")
        os.makedirs(cls.ordner, exist_ok=True)
        with gzip.open(os.path.join(cls.ordner, "de-extract.jsonl.gz"), "wt", encoding="utf-8") as f:
            f.write("\n".join(LINES["jsonl"]) + "\n")
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.srv.stop()

    def req(self, method, path, body=None, headers=None):
        c = http.client.HTTPConnection("127.0.0.1", self.srv.port, timeout=10)
        c.request(method, path, body=body, headers=headers or {})
        r = c.getresponse()
        data = r.read()
        c.close()
        try:
            return r.status, (json.loads(data) if data else None)
        except ValueError:
            return r.status, None

    def test_api_rules(self):
        code, st = self.req("GET", "/api/woerterbuch")
        self.assertEqual(code, 200)
        self.assertIn("de-extract.jsonl.gz", [d["name"] for d in st["dateien"]])
        self.assertEqual(self.req("POST", "/api/woerterbuch/import", json.dumps({"datei": "de-extract.jsonl.gz"}))[0], 403, "no write without the header")
        self.assertEqual(self.req("POST", "/api/woerterbuch/import", json.dumps({"datei": "../server.py"}), H)[0], 400)
        self.assertEqual(self.req("DELETE", "/api/woerterbuch/s-x")[0], 403)
        self.assertEqual(self.req("GET", "/dictserver.py")[0], 404, "the module is not delivered as a file")

    def open(self):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803})
        page = ctx.new_page()
        self.outside = []
        page.on("request", lambda r: self.outside.append(r.url) if not r.url.startswith(self.srv.base) and not r.url.startswith("blob:") and not r.url.startswith("data:") else None)
        page.goto(self.srv.base + "/tools/docheinz/index.html")
        page.wait_for_selector("html[data-dh=ready]")
        return ctx, page

    def test_page_imports_in_the_background_and_looks_up_after_cleared_browser_data(self):
        ctx, page = self.open()
        try:
            page.click("#b-dict")
            page.wait_for_selector("#dict:not([hidden]) [data-dc=srv]")
            self.assertIn("de-extract.jsonl.gz", page.inner_text("#dict"))
            page.click("#dict [data-dc=srv]")
            page.wait_for_function("(() => { const t = document.querySelector('#dict').textContent; return t.includes('5 entries') && t.includes('on the server') && !document.querySelector('#dict [data-dc=srv]'); })()", timeout=20000)
            res = page.evaluate("""async () => { const W = await import('/tools/docheinz/ui/woerterbuch.js'); const r = await W.lookup('dummen', 'de'); return r.groups.map(g => [g.word, g.items.map(i => i.d)]); }""")
            self.assertEqual(res[0][0], "dummen")
            self.assertTrue(any("nicht klug" in d for d in res[0][1]), res)
            n = page.evaluate("""() => new Promise((res) => { const r = indexedDB.open('docheinz'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('dict')) return res(0); const c = db.transaction('dict').objectStore('dict').count(); c.onsuccess = () => res(c.result); }; r.onerror = () => res(-1); })""")
            self.assertEqual(n, 0, "nothing lies in the browser, it is on the server")
            self.assertEqual(self.outside, [])
        finally:
            ctx.close()
        ctx3, page3 = self.open()                                          # copy of a browser dictionary to the server
        try:
            r = page3.evaluate("""async () => {
                const Db = await import('/tools/docheinz/mod/db.js'), S = await import('/tools/docheinz/mod/dictserver.js');
                const db = await Db.openDb('docheinz_up_' + Date.now());
                await db.dictCreate({ id: 'dtest1', name: 'Browser DE', count: 0 }); await db.dictCreate({ id: 'dtest2', name: 'Anderes', count: 0 });
                const rows = []; for (let i = 0; i < 9000; i++) rows.push(['wort' + i, 'Erklärung ' + i, 'Wort' + i]);
                await db.dictAdd('dtest1', rows.slice(0, 4500)); await db.dictAdd('dtest2', [['fremd', 'nicht meins', 'fremd']]); await db.dictAdd('dtest1', rows.slice(4500));
                const out = await S.serverSichern(db, { id: 'dtest1', name: 'Browser DE' });
                const w = S.withServer(db), list = await w.dictList(), hit = await w.dictFind(['wort8999', 'fremd']);
                return { out, list: list.map(m => [m.id, m.count, !!m.server]), hit: hit.map(h => [h.dict, h.w]) };
            }""")
            self.assertEqual(r["out"], {"id": "s-b-dtest1", "count": 9000})
            self.assertIn(["s-b-dtest1", 9000, True], r["list"])
            self.assertEqual([h for h in r["hit"] if h[0].startswith("s-")], [["s-b-dtest1", "wort8999"]], "only the chosen dictionary was copied")
            self.assertIn(["dtest1", "wort8999"], r["hit"], "the browser copy stays until the user deletes it")
        finally:
            ctx3.close()
        ctx2, page2 = self.open()                                          # a new context = cleared browser data
        try:
            res = page2.evaluate("""async () => { const W = await import('/tools/docheinz/ui/woerterbuch.js'); const r = await W.lookup('Straße', 'de'); return r.none ? null : r.groups.map(g => g.items.map(i => i.d)); }""")
            self.assertIsNotNone(res)
            self.assertIn("Verkehrsweg", res[0][0])
        finally:
            ctx2.close()


if __name__ == "__main__":
    unittest.main(verbosity=2)
