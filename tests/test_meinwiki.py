"""Personal pages for My wiki (docs/meinwiki/): Markdown sources, links resolve, one to two A4 pages each, no secrets, JSON import file
up to date and readable by WikiHeinz (round trip through lib/wissen/eigene.js with Node when Node is present)."""
import glob, json, os, re, shutil, subprocess, sys, tempfile, unittest
sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools", "handbuch"))
import make_meinwiki as mm

TYPEN = ["begriff", "komponente", "anleitung", "stoerung"]
DOMAENEN = ["technik_kfz", "chemie_kosmetik", "it_elektronik", "outdoor_werkstatt", "allgemein_lexikon"]


def read(p):
    with open(p, encoding="utf-8") as fh:
        return fh.read()


class MeinWikiTests(unittest.TestCase):
    def setUp(self):
        self.files = sorted(glob.glob(os.path.join(mm.DIR, "[0-9][0-9]-*.md")))
        self.pages = [mm.parse(f) for f in self.files]

    def test_pages_exist_and_are_valid(self):
        self.assertGreaterEqual(len(self.pages), 6)
        titles = [p["titel"] for p in self.pages]
        self.assertEqual(len(titles), len(set(t.lower() for t in titles)), "titles must be unique")
        for f, p in zip(self.files, self.pages):
            n = os.path.basename(f)
            self.assertIn(p["typ"], TYPEN, n)
            self.assertIn(p["domaene"], DOMAENEN, n)
            self.assertTrue(p["tags"], n + ": needs tags (#word in the last line)")
            self.assertLessEqual(len(p["text"].split("\n")), 110, n + ": longer than two A4 pages")

    def test_links_resolve(self):
        titles = {p["titel"] for p in self.pages}
        for f, p in zip(self.files, self.pages):
            for l in p["links"]:
                self.assertIn(l, titles, os.path.basename(f) + ": link to a missing page")

    def test_no_secrets_or_personal_paths(self):
        bad = re.compile(r"AIza[0-9A-Za-z_-]{10}|sk-[A-Za-z0-9]{16}|Bearer [A-Za-z0-9]|ghp_[A-Za-z0-9]|C:\\Users|/home/|/Users/")
        for f in self.files + [mm.OUT]:
            self.assertIsNone(bad.search(read(f)), os.path.basename(f))

    def test_json_up_to_date(self):
        self.assertEqual(read(mm.OUT), mm.build(), "run: python3 tools/handbuch/make_meinwiki.py")

    @unittest.skipUnless(shutil.which("node"), "Node not installed")
    def test_wikiheinz_restores_it(self):
        script = ("import { neuerSpeicher } from %s; import * as W from %s; import { readFileSync } from 'node:fs';"
                  "const sp = neuerSpeicher(); const n = await W.wiederherstellen(sp, 'mein-wiki', readFileSync(%s, 'utf8'));"
                  "const s = await W.seiten(sp, 'mein-wiki'); const rv = await W.rueckverweise(sp, 'mein-wiki', 'Neues Handy einrichten');"
                  "console.log(JSON.stringify({ n, typen: s.map(e => e.typ), tags: s.every(e => e.tags.length > 0), rv: rv.length }));") % (
            json.dumps("file://" + os.path.join(ROOT, "lib", "wissen", "speicher.js")), json.dumps("file://" + os.path.join(ROOT, "lib", "wissen", "eigene.js")), json.dumps(mm.OUT))
        r = subprocess.run(["node", "--input-type=module", "-e", script], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)
        o = json.loads(r.stdout.strip().split("\n")[-1])
        self.assertEqual(o["n"], len(self.pages))
        self.assertIn("stoerung", o["typen"])
        self.assertTrue(o["tags"])
        self.assertGreaterEqual(o["rv"], 2)   # other pages link to it


if __name__ == "__main__":
    unittest.main()
