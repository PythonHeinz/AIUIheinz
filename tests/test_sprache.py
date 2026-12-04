"""Sprachzeile und Laune-Zeile (lib/sprache.js): Node-Tests der Spracherkennung und der Laune-Regel; die Seitentests (Dashboard, Heinz Chat) stehen in test_pages.py."""
import os, shutil, subprocess, sys, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")


@unittest.skipUnless(NODE, "node fehlt")
class SpracheNodeTests(unittest.TestCase):
    def test_node_tests_pass(self):
        r = subprocess.run([NODE, "--test", "tests/sprache/sprache.test.mjs"], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


@unittest.skipUnless(NODE, "node fehlt")
class FormelTests(unittest.TestCase):
    def test_latex_in_answers_becomes_plain_text(self):
        r = subprocess.run([NODE, "--test", "tests/markdown/latex.test.mjs"], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class SpracheStructureTests(unittest.TestCase):
    def test_the_module_is_a_leaf(self):
        with open(os.path.join(ROOT, "lib", "sprache.js"), encoding="utf-8") as fh:
            src = fh.read()
        self.assertNotIn("import ", src.replace("import {", "import{").split("export const")[0].replace("Blatt: importiert nichts", ""), "lib/sprache.js importiert nichts")


if __name__ == "__main__":
    unittest.main()
