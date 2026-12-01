#!/usr/bin/env python3
"""heinzPAD Phase 0 (tools/heinzpad/): Web-Audio-Prüfstand und Rechenhelfer. Playwright mit Pixel-Viewport 426 x 803, Node-Test der Statistik.
Chromium im Container hat keinen Lautsprecher und kein Mikrofon: geprüft wird die Logik (Kontext, Verlauf, Statistik, Bericht), nicht die Latenz.
Echte Messwerte gibt es nur am Pixel 9 Pro (docs/HEINZPAD_PHASE0.md, Handytest HP0)."""
import json, os, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
URL = "/tools/heinzpad/pruefstand.html"

JS_TEST = r"""
import { statistik, rund, logHinzu, bericht } from '%s/tools/heinzpad/messung.js';
const ok = (c, m) => { if (!c) { console.error('FEHLER: ' + m); process.exit(1); } };
ok(statistik([]) === null, 'leer');
ok(statistik(['a', NaN, null]) === null, 'Nicht-Zahlen');
const s = statistik([5, 1, 3, 2, 4]);
ok(s.n === 5 && s.min === 1 && s.median === 3 && s.max === 5 && s.p95 === 5, 'Statistik ' + JSON.stringify(s));
ok(statistik([1, 2, 3, 4]).median === 2.5, 'Median gerade Anzahl');
ok(statistik(Array.from({ length: 100 }, (_, i) => i + 1)).p95 === 95, 'p95');
ok(rund(1.2345, 2) === 1.23 && rund(NaN) === null && rund('x') === null, 'rund');
let l = []; for (let i = 0; i < 70; i++) l = logHinzu(l, { n: i }, 60);
ok(l.length === 60 && l[0].n === 10 && l[59].n === 69, 'Log gekappt');
ok(logHinzu('kaputt', { n: 1 }).length === 1, 'Log aus Müll');
const b = bericht({ geraet: 'X', kontext: { sampleRate: 48000, baseLatency: 0.01, outputLatency: 0.02, state: 'running', renderCapacity: true, worklet: true },
  tipp: { ereignis: statistik([1, 2, 3]), gesamt: statistik([31, 32, 33]) }, rundlauf: statistik([60, 62]),
  stimmen: [{ anzahl: 16, renderCapacity: true, spitzenlast: 0.3, aussetzer: 0, startMs: 2 }, { anzahl: 64, renderCapacity: false, gehoert: 'knackst', startMs: 9 }],
  dekodiert: [{ name: 'a.mp3', ms: 40, sekunden: 5, kanaele: 2 }], hintergrund: [{ zeit: '10:00:00', art: 'Kontext', detail: 'suspended' }], mikrofon: 'ok' });
ok(b.includes('48000 Hz') && b.includes('Median 2') && b.includes('Stimmen 16: Last max 0.3') && b.includes('Hören: knackst') && b.includes('a.mp3: 40 ms') && b.includes('10:00:00 Kontext – suspended'), 'Bericht\n' + b);
ok(!bericht({}).includes('Median'), 'Bericht ohne Messwerte lässt Zeilen weg');
""" % ROOT.replace("\\", "/")


@unittest.skipUnless(NODE, "node fehlt")
class Rechnen(unittest.TestCase):
    def test_messung_js(self):
        p = os.path.join(ROOT, "tests", "_heinzpad_tmp.mjs")
        with open(p, "w", encoding="utf-8") as f:
            f.write(JS_TEST)
        try:
            r = subprocess.run([NODE, p], capture_output=True, text=True)
        finally:
            os.remove(p)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class Pruefstand(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def seite(self, lang="en"):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803}, has_touch=True)
        page = ctx.new_page()
        self.fehler = []
        self.extern = []
        page.on("pageerror", lambda e: self.fehler.append(str(e)))
        page.on("request", lambda r: self.extern.append(r.url) if not r.url.startswith(self.server.base) and not r.url.startswith("data:") else None)
        page.add_init_script("if(!localStorage.getItem('heinz_settings')) localStorage.setItem('heinz_settings', JSON.stringify({lang:'%s'}))" % lang)
        page.goto(self.server.base + URL)
        page.wait_for_function("window.__heinzpadReady === true", timeout=8000)
        return ctx, page

    def test_start_pad_und_bericht(self):
        ctx, page = self.seite()
        try:
            self.assertIn("test bench", page.title())
            self.assertIn("Start audio", page.inner_text("#start"))
            page.click("#start")
            page.wait_for_function("document.querySelector('#info').textContent.includes('sampleRate')", timeout=5000)
            info = json.loads(page.inner_text("#info"))
            self.assertGreater(info["sampleRate"], 8000)
            self.assertIn(info["state"], ("running", "suspended"))
            for _ in range(4):   # der erste Tipp zählt nicht, die weiteren drei schon
                page.dispatch_event("#pad", "pointerdown")
                page.wait_for_timeout(60)
            self.assertIn("n=3", page.inner_text("#tipp-aus"))
            self.assertIn("Median", page.inner_text("#ber-aus"))
            self.assertIn("Antippen bis Ereignis", page.inner_text("#ber-aus"))
            self.assertNotIn("undefined", page.inner_text("#ber-aus"))   # Befund HP0: Bericht zeigte „Median undefined“
            self.assertEqual(self.fehler, [])
            self.assertEqual(self.extern, [], "der Prüfstand darf nichts nach außen senden")
        finally:
            ctx.close()

    def test_stimmen_dekodieren_und_deutsch(self):
        ctx, page = self.seite("de")
        try:
            self.assertIn("Audio starten", page.inner_text("#start"))
            page.click("#start")
            page.wait_for_function("document.querySelector('#info').textContent.includes('sampleRate')", timeout=5000)
            page.click("#dek-erzeugt")
            page.wait_for_function("document.querySelector('#dek-aus').textContent.includes('WAV 5 s erzeugt')", timeout=8000)
            self.assertIn("2 ch", page.inner_text("#dek-aus"))
            page.click("[data-stimmen='8']")
            page.wait_for_function("document.querySelector('#stimmen-aus').textContent.startsWith('8:')", timeout=9000)
            page.select_option("#gehoert", "sauber")
            self.assertIn("Stimmen 8", page.inner_text("#ber-aus"))
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_verlauf_bleibt_nach_neuladen(self):
        ctx, page = self.seite()
        try:
            page.evaluate("document.dispatchEvent(new Event('freeze'))")
            self.assertIn("freeze", page.inner_text("#hg-aus"))
            page.reload()
            page.wait_for_function("window.__heinzpadReady === true")
            txt = page.inner_text("#hg-aus")
            self.assertIn("freeze", txt)
            self.assertIn("Seite geladen", txt)
            page.click("#hg-leer")
            self.assertNotIn("freeze", page.inner_text("#hg-aus"))
        finally:
            ctx.close()

    def test_ohne_audio_start_sagt_der_block_es(self):
        ctx, page = self.seite()
        try:
            page.click("#ton")
            self.assertIn("Start the audio first", page.inner_text("#hg-aus"))
        finally:
            ctx.close()


if __name__ == "__main__":
    unittest.main()
