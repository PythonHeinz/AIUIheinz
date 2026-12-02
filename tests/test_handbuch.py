#!/usr/bin/env python3
"""Guards the structure of the user manual under docs/benutzer/ (see docs/agent/AUFTRAG_Handbuch.md).
Every chapter has complete head data, ids are unique and match the file name, prerequisites point to existing ids,
task chapters (parts B and C) contain every section of the template, paths use the separator, and status 'stabil' needs a 'stand'."""
import glob
import os
import re
import sys
import unittest

sys.dont_write_bytecode = True   # the manifest script is imported by a test; no __pycache__ in the tree (test_rules)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, "docs", "benutzer")
FIELDS = ["id", "typ", "titel_de", "titel_en", "status", "stand", "pfad", "voraussetzungen", "tags"]
TYPES = {"konzept", "aufgabe", "referenz"}
STATES = {"stabil", "beta", "in-arbeit"}
SECTIONS = ["Ziel", "Wozu / wann", "Voraussetzungen", "Schritte", "Woran du erkennst, dass es geklappt hat",
            "Wenn etwas nicht klappt", "Siehe auch", "Stand und Status"]
OUTSIDE = "außerhalb der App"


def read(path):
    with open(path, encoding="utf-8") as fh:
        return fh.read()


def chapters():
    out = []
    for f in sorted(glob.glob(os.path.join(DIR, "*.md"))):
        name = os.path.basename(f)
        if name == "README.md" or name.startswith("_"):
            continue
        out.append((name, f))
    return out


def head(path):
    text = read(path)
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    if not m:
        return None, text
    data = {}
    for line in m.group(1).split("\n"):
        k, _, v = line.partition(":")
        data[k.strip()] = v.strip()
    return data, text[m.end():]


def id_list(value):
    m = re.fullmatch(r"\[(.*)\]", value)
    return [x.strip() for x in m.group(1).split(",") if x.strip()] if m else None


class ManualTest(unittest.TestCase):
    def test_there_are_chapters(self):
        self.assertTrue(os.path.isfile(os.path.join(DIR, "README.md")))
        self.assertTrue(os.path.isfile(os.path.join(DIR, "_vorlage.md")))
        self.assertGreaterEqual(len(chapters()), 8)

    def test_head_data_complete_and_valid(self):
        for name, f in chapters():
            data, _ = head(f)
            self.assertIsNotNone(data, name + ": head data block missing")
            for k in FIELDS:
                self.assertIn(k, data, name + ": field " + k + " missing")
                if k not in ("voraussetzungen", "tags"):
                    self.assertTrue(data[k], name + ": field " + k + " empty")
            self.assertIn(data["typ"], TYPES, name)
            self.assertIn(data["status"], STATES, name)
            self.assertIsNotNone(id_list(data["voraussetzungen"]), name + ": voraussetzungen must be a list like [A1, A2]")
            self.assertIsNotNone(id_list(data["tags"]), name + ": tags must be a list")
            self.assertRegex(data["stand"], r"^\d{4}-\d{2}-\d{2} \(Version [\d.]+\)$", name + ": stand")

    def test_id_unique_and_equal_to_file_prefix(self):
        seen = {}
        for name, f in chapters():
            data, _ = head(f)
            prefix = name[:-3].split("-")[0]
            self.assertEqual(data["id"], prefix, name + ": id must equal the file name prefix")
            self.assertNotIn(data["id"], seen, name + ": id used twice")
            seen[data["id"]] = name

    def test_prerequisites_exist(self):
        ids = {head(f)[0]["id"] for _, f in chapters()}
        for name, f in chapters():
            for v in id_list(head(f)[0]["voraussetzungen"]):
                self.assertIn(v, ids, name + ": prerequisite " + v + " does not exist")

    def test_task_chapters_have_all_template_sections(self):
        for name, f in chapters():
            data, body = head(f)
            if data["typ"] != "aufgabe":
                continue
            titles = re.findall(r"^## (.+)$", body, re.M)
            for s in SECTIONS:
                self.assertIn(s, titles, name + ": section '" + s + "' missing")

    def test_content_chapters_have_search_words_and_typical_questions(self):
        """Online-Hilfe (WIKI_VORGABE_Handbuch.md, Regel 2 und 2a): jedes Kapitel mit Inhalt hat Synonyme und 3 bis 5 Fragen.
        Gerüstkapitel mit Platzhaltern (Teil B, wartet auf die Probe) sind ausgenommen."""
        for name, f in chapters():
            data, body = head(f)
            if not re.match(r"[A-E]\d+-", name) or re.search(r"noch aus der Probe|\(Phase 2\)", body):
                continue
            titles = re.findall(r"^## (.+)$", body, re.M)
            self.assertIn("Auch gesucht als", titles, name + ": 'Auch gesucht als' missing")
            self.assertIn("Typische Fragen", titles, name + ": 'Typische Fragen' missing")
            sec = re.search(r"^## Typische Fragen\n(.*?)(?=^## |\Z)", body, re.M | re.S).group(1)
            qs = [l for l in sec.split("\n") if l.startswith("- ")]
            self.assertTrue(3 <= len(qs) <= 5, name + ": 3 to 5 questions needed, found " + str(len(qs)))
            for q in qs:
                self.assertTrue(q.rstrip().endswith("?"), name + ": question without '?': " + q)

    def test_paths_use_the_separator(self):
        for name, f in chapters():
            pfad = head(f)[0]["pfad"]
            self.assertTrue(pfad == OUTSIDE or "›" in pfad, name + ": pfad must be '" + OUTSIDE + "' or use ›, found: " + pfad)

    def test_part_b_and_c_are_tasks(self):
        for name, f in chapters():
            data, _ = head(f)
            if data["id"][0] in "BC":
                self.assertEqual(data["typ"], "aufgabe", name)

    def test_stable_needs_stand(self):
        for name, f in chapters():
            data, _ = head(f)
            if data["status"] == "stabil":
                self.assertTrue(data["stand"], name)

    def test_no_personal_paths_or_keys(self):
        bad = re.compile(r"/home/[a-z]+|C:\\Users\\|AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{20,}")
        for f in glob.glob(os.path.join(DIR, "*.md")):
            self.assertIsNone(bad.search(read(f)), os.path.basename(f))

    def test_manifest_is_up_to_date_and_tool_is_valid(self):
        import importlib.util, json
        spec = importlib.util.spec_from_file_location("mk", os.path.join(ROOT, "tools", "handbuch", "make_manifest.py"))
        mk = importlib.util.module_from_spec(spec); spec.loader.exec_module(mk)
        self.assertEqual(json.loads(read(os.path.join(DIR, "manifest.json"))), mk.build(),
                         "docs/benutzer/manifest.json is out of date: run python3 tools/handbuch/make_manifest.py")
        tool = json.loads(read(os.path.join(ROOT, "tools", "handbuch", "tool.json")))
        self.assertEqual(tool["id"], "handbuch")
        for k in ("name", "desc"):
            self.assertTrue(tool[k]["en"] and tool[k]["de"])
        self.assertIn("'handbuch'", read(os.path.join(ROOT, "index.html")))

    def test_chat_is_never_alone(self):
        # 'Chat' stands alone only in names: Heinz Chat, Hub tab 'Chat', 'Chatmenü', 'Chat und', 'Chat:'. Flag the old phrasing "im Chat".
        for name, f in chapters():
            self.assertNotRegex(read(f), r"\bim Chat\b", name)


if __name__ == "__main__":
    unittest.main()
