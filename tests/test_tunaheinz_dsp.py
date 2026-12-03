"""tunaHeinz: Tonerkennung (tools/tunaheinz/dsp.js) mit synthetischen Signalen unter Node (tests/tunaheinz/test_dsp.mjs)."""
import os, shutil, subprocess, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class TunaDspTest(unittest.TestCase):
    def test_pitch_detection_with_synthetic_signals(self):
        node = shutil.which("node")
        if not node:
            self.skipTest("node not available")
        r = subprocess.run([node, os.path.join(ROOT, "tests", "tunaheinz", "test_dsp.mjs")], capture_output=True, text=True, cwd=ROOT)
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr[-1000:])
        self.assertNotIn("FAIL", r.stdout)


if __name__ == "__main__":
    unittest.main()
