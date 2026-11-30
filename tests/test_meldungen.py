"""Meldungszentrale (lib/shared/meldungen.js, lib/data/meldungen.json): Node tests of the building block and structure rules."""
import json, os, re, shutil, subprocess, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")


@unittest.skipUnless(NODE, "node fehlt")
class MeldungenNodeTests(unittest.TestCase):
    def test_node_tests_of_the_building_block_pass(self):
        d = os.path.join(ROOT, "tests", "meldungen")
        files = sorted(os.path.join("tests", "meldungen", f) for f in os.listdir(d) if f.endswith(".test.mjs"))
        r = subprocess.run([NODE, "--test", *files], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class MeldungenRules(unittest.TestCase):
    def test_the_table_is_data_not_code(self):
        # the assignment (which message goes where) lives only in lib/data/meldungen.json; the module knows no message id
        with open(os.path.join(ROOT, "lib", "shared", "meldungen.js"), encoding="utf-8") as fh:
            code = fh.read()
        with open(os.path.join(ROOT, "lib", "data", "meldungen.json"), encoding="utf-8") as fh:
            tab = json.load(fh)
        for mid in tab["meldungen"]:
            self.assertNotIn("'" + mid + "'", code, mid + " must not be hard-coded in meldungen.js")

    def test_the_module_is_pure(self):
        with open(os.path.join(ROOT, "lib", "shared", "meldungen.js"), encoding="utf-8") as fh:
            code = fh.read()
        self.assertFalse(re.search(r"localStorage|sessionStorage|HeinzStore|document\.|window\.", code), "the history lives in memory only (decision 30.11.2026)")


if __name__ == "__main__":
    unittest.main()
