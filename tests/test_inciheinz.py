"""Regression von INCIheinz (t83 bis t142, Node + Playwright) gegen tools/inciheinz/ auf einem statischen Server (Strang AIUIheinz-Portierung).
Herkunft: INCIheinz-app, Branch fundament/module. Der Runner tests/inciheinz/regression.py vergleicht die Ausgaben mit dem Ausgangsstand
(tests/inciheinz/golden). Ein auffaelliger Test wird einmal einzeln wiederholt (t89 und t90 enthalten Zufalls-Ids, die Maske trifft selten nicht).
Lauf:  python3 tests/test_inciheinz.py       (braucht node und das Node-Paket playwright)"""
import os, re, shutil, subprocess, sys, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUNNER = os.path.join(ROOT, "tests", "inciheinz", "regression.py")
GOLD = os.path.join(ROOT, "tests", "inciheinz", "golden")


def run(args):
    p = subprocess.run([sys.executable, "-B", "-I", RUNNER, "--http", "--vergleich", GOLD] + args, cwd=ROOT, capture_output=True, text=True)
    return p.returncode, p.stdout + p.stderr


class InciheinzRegression(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node fehlt")
    def test_regression_t83_to_t142_runs_clean_against_the_tool_folder(self):
        code, out = run(["--parallel", "2"])
        if code != 0:
            m = re.search(r"auffällig: (.*)", out)
            names = [n.strip() for n in m.group(1).split(",")] if m else []
            self.assertTrue(names, out[-2000:])
            again = []
            for n in names:
                nr = n.lstrip("t")
                c, o = run(["--von", nr, "--bis", nr])
                if c != 0:
                    again.append(n + "\n" + o[-800:])
            self.assertEqual(again, [], "auffaellig auch beim zweiten Lauf")
        self.assertRegex(run(["--von", "142", "--bis", "142"])[1], r"1 Tests, 0 auffällig")

    def test_the_package_is_tested_as_it_is_delivered(self):
        # die Tests lesen die App aus tools/inciheinz (tests/inciheinz/app.js), nicht aus einer Bauausgabe
        with open(os.path.join(ROOT, "tests", "inciheinz", "app.js"), encoding="utf-8") as fh:
            self.assertIn("'tools','inciheinz'", fh.read())
        self.assertTrue(os.path.isfile(os.path.join(ROOT, "tools", "inciheinz", "index.html")))


if __name__ == "__main__":
    unittest.main(verbosity=2)
