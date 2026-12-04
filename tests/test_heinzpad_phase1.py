#!/usr/bin/env python3
"""heinzPAD Phase 1 (tools/heinzpad/): Datenlogik (Node) und Oberfläche (Playwright, 426 x 803). Chromium im Container hat keinen Lautsprecher und kein Mikrofon:
geprüft werden Logik, Ablage, Bedienung und dass nichts nach außen geht; Klang, Latenz, Aufnahme und Lyria nur am Pixel 9 Pro (docs/HANDYTEST.md HP1)."""
import json, os, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
URL = "/tools/heinzpad/index.html"

JS_TEST = r"""
import * as S from '%s/tools/heinzpad/mod/set.js';
const ok = (c, m) => { if (!c) { console.error('FEHLER: ' + m); process.exit(1); } };
const p = S.padBereinigen({ name: 'x'.repeat(40), farbe: 99, modus: 'quatsch', vol: 7, ton: 99, fadeIn: 99999, start: 5, ende: 2, klang: 5 });
ok(p.name.length === 24 && p.farbe === 0 && p.modus === 'einmal' && p.vol === 1 && p.ton === 24 && p.fadeIn === 5000 && p.start === 0 && p.ende === 2 && p.klang === null, 'padBereinigen ' + JSON.stringify(p));
ok(S.padBereinigen(null).modus === 'einmal', 'padBereinigen null');
const s = S.setBereinigen({ id: 'a', name: 'n', bpm: 999, quant: 'ja', pads: { '0': { klang: 'k1' }, '64': {}, 'x': {}, '5': { name: 'b' } } });
ok(s.bpm === 240 && s.quant === false && Object.keys(s.pads).join() === '0,5', 'setBereinigen ' + JSON.stringify(s));
ok(Math.abs(S.naechsterSchlag(10.1, 10, 120, 4) - 12) < 1e-9 && Math.abs(S.naechsterSchlag(10.1, 10, 120, 0.25) - 10.125) < 1e-9, 'Raster');
ok(S.setBereinigen({ raster: 2, klick: false }).raster === 2 && S.setBereinigen({ raster: 3 }).raster === 1 && S.setBereinigen({ klick: false }).klick === false && S.setBereinigen({}).klick === true, 'Raster/Klick im Set');
ok(S.naechsterSchlag(10, 10, 120) === 10 && Math.abs(S.naechsterSchlag(10.1, 10, 120) - 10.5) < 1e-9 && Math.abs(S.naechsterSchlag(10.5, 10, 120) - 10.5) < 1e-9, 'Schlagraster');
const pl = S.plan({ start: 1, ende: 3, ton: 12, fadeOut: 5000 }, 10);
ok(pl.start === 1 && pl.ende === 3 && pl.laenge === 2 && pl.rate === 2 && pl.uhr === 1 && pl.fadeOut === 0.5, 'plan ' + JSON.stringify(pl));
const pL = S.plan({ laenge: 1 }, 10, 120);   // 1 Schlag bei 120 BPM = 0,5 s
ok(Math.abs(pL.uhr - 0.5) < 1e-9 && pL.beschnitten && pL.fadeOut >= 0.008, 'Länge 1 Schlag ' + JSON.stringify(pL));
ok(!S.plan({ laenge: 16 }, 2, 120).beschnitten && S.plan({ laenge: 16 }, 2, 120).uhr === 2, 'kürzerer Klang spielt aus');
ok(Math.abs(S.plan({ laenge: 4, ton: 12 }, 10, 120).uhr - 2) < 1e-9, 'Länge gilt auf der Uhr, auch bei geänderter Tonhöhe');
ok(S.padBereinigen({ laenge: 3 }).laenge === null && S.padBereinigen({ laenge: 0.25 }).laenge === 0.25, 'erlaubte Längen');
ok(S.bpmAus(2, 1) === 120 && S.bpmAus(8, 4) === 120 && S.bpmAus(0.5, 1) === null && S.bpmAus(0, 1) === null && S.bpmAus(4, 1) === 60, 'bpmAus');
const pT = S.plan({ ton: 12, tempo: true }, 2, 120);   // Oktave hoch, Dauer bleibt 2 s; Puffer 2× gedehnt
ok(pT.rate === 2 && Math.abs(pT.uhr - 2) < 1e-9 && Math.abs(pT.ende - 4) < 1e-9 && pT.gedehnt, 'plan tempo ' + JSON.stringify(pT));
const pT2 = S.plan({ ton: -12, tempo: true, laenge: 4 }, 10, 120);   // 1 Takt = 2 s auf der Uhr
ok(Math.abs(pT2.uhr - 2) < 1e-9 && Math.abs(pT2.laenge - 1) < 1e-9, 'plan tempo Länge ' + JSON.stringify(pT2));
ok(!S.plan({ ton: 0, tempo: true }, 2, 120).gedehnt && S.padBereinigen({ tempo: 'ja' }).tempo === false, 'tempo Randfälle');
const mu = S.musterBereinigen({ schritte: 7, spuren: [{ pad: 3, an: [1, 0, 1], stumm: 1 }, { pad: 99 }, { pad: 0 }, null, ...Array(12).fill({ pad: 1 })] });
ok(mu.schritte === 16 && mu.spuren.length === 14 && mu.spuren[0].pad === 3 && mu.spuren[0].an.length === 64 && mu.spuren[0].an[0] === true && mu.spuren[0].an[1] === false && mu.spuren[0].stumm === false, 'musterBereinigen ' + JSON.stringify(mu).slice(0, 200));
const bf = S.beatFuellen([{ nr: 0, name: 'Kick', farbe: 0 }, { nr: 1, name: 'Snare', farbe: 0 }, { nr: 2, name: 'Hat', farbe: 0 }, { nr: 3, name: 'Git', farbe: 1 }], 16, 0);
ok(Object.keys(bf).join() === '0,1,2' && bf[0][0] && bf[0][8] && !bf[0][1] && bf[1][4] && bf[1][12] && !bf[1][0] && bf[2][0] && bf[2][2] && !bf[2][1], 'beatFuellen ' + JSON.stringify(bf).slice(0, 120));
ok(JSON.stringify(S.beatFuellen([{ nr: 0, name: 'Kick', farbe: 0 }], 16, 0)) !== JSON.stringify(S.beatFuellen([{ nr: 0, name: 'Kick', farbe: 0 }], 16, 1)) && Object.keys(S.beatFuellen([{ nr: 3, name: 'Git', farbe: 1 }], 16, 0)).length === 0, 'beatFuellen Variante und ohne Drums');
const sl = S.sliceGrenzen(1, 3, 4); ok(sl.length === 4 && sl[0].start === 1 && sl[3].ende === 3 && Math.abs(sl[1].start - 1.5) < 1e-9 && S.sliceGrenzen(3, 1, 4).length === 0 && S.sliceGrenzen(0, 1, 1).length === 0, 'sliceGrenzen');
ok(S.setBereinigen({ bpm: 120.46 }).bpm === 120.5, 'BPM mit Zehnteln');
ok(S.setBereinigen({ muster: { schritte: 32, spuren: [{ pad: 2, stumm: true }] } }).muster.schritte === 32 && S.setBereinigen({}).muster.spuren.length === 0, 'Muster im Set');
const V = await import(new URL('../tools/heinzpad/mod/vorlagen.js', import.meta.url));
ok(V.VORLAGEN.length === 20 && V.VORLAGEN.every((v) => v.id && v.prompt && v.en && v.de), 'Vorlagen vollständig');
ok(V.vorlageText(V.VORLAGEN[5], 93.4, 'A minor').includes('in A minor') && V.vorlageText(V.VORLAGEN[5], 93.4, 'A minor').includes('93 BPM') && !V.vorlageText(V.VORLAGEN[5], 90).includes('{'), 'Platzhalter ersetzt');
ok(V.bpmEinfuegen('funky drum loop', 100) === 'funky drum loop, 100 BPM' && V.bpmEinfuegen('drum loop 90 BPM', 100) === 'drum loop 90 BPM' && V.bpmEinfuegen('a single kick', 100) === 'a single kick', 'BPM einfügen');
const LA = await import(new URL('../tools/heinzpad/mod/latenz.js', import.meta.url));
{ const rate = 48000, n = rate * 4, dig = new Float32Array(n), mic = new Float32Array(n), v = Math.round(0.087 * rate), kl = [0, 1, 2, 3].map((i) => Math.round((0.6 + i * 0.6) * rate));
  kl.forEach((k) => { for (let j = 0; j < 400; j++) { const x = Math.sin(2 * Math.PI * 2000 * j / rate) * 0.9; dig[k + j] = x; mic[k + j + v] += x * 0.3; } });
  const r = LA.auswerten(mic, dig, rate, kl, 500); ok(r && r.ms === 87 && r.n === 4, 'Latenz 87 ms ' + JSON.stringify(r)); ok(LA.auswerten(new Float32Array(n), dig, rate, kl, 500) === null, 'Latenz ohne Mikro-Signal'); }
{ const st = 10, tp = (k, ms) => st + k * 0.75 + ms / 1000, ok4 = [2, 3, 4, 5, 6, 7].map((k, i) => tp(k, 260 + (i & 1) * 20));
  const r = LA.auswertenTippen(ok4, st); ok(r && r.n === 6 && r.ms >= 315 && r.ms <= 325 && r.tippen, 'Tipp-Messung ' + JSON.stringify(r));
  ok(LA.auswertenTippen([tp(2, 260), tp(3, 260)], st) === null, 'Tipp-Messung zu wenige Tipps'); ok(LA.auswertenTippen([2, 3, 4, 5, 6].map((k, i) => tp(k, (i & 1) ? 50 : 400)), st) === null, 'Tipp-Messung zu unruhig');
  ok(LA.auswertenTippen([2, 3, 4, 5].map((k) => tp(k, -40)), st).ms === 0, 'Tipp-Messung nie negativ'); }
const LP = await import(new URL('../tools/heinzpad/mod/looper.js', import.meta.url));
{ const rate = 8000, n = rate * 3, dig = new Float32Array(n), mic = new Float32Array(n), d = 4000, lat = 87, dl = Math.round(lat * rate / 1000);
  for (let j = 0; j < 20; j++) dig[d + j] = 0.9;
  for (let j = 0; j < rate; j++) mic[d + dl + j] = j === 0 ? 0.5 : 0.2;   // Signal beginnt genau um den Versatz nach dem Impuls
  const cut = LP.schneiden(mic, dig, rate, lat, 1); ok(cut && cut.length === rate && cut[0] === 0.5 && Math.abs(cut[1] - 0.2) < 1e-6, 'schneiden: Ausschnitt beginnt am Taktanfang plus Versatz');
  ok(LP.schneiden(mic, new Float32Array(n), rate, lat, 1) === null, 'schneiden ohne Impuls');
  const kd = LP.kanten(new Float32Array(rate).fill(1), rate); ok(kd[kd.length - 1] === 0 && kd[0] === 0 && kd[rate >> 1] === 1 && kd[kd.length - 10] < 0.2, 'kanten: Ende und Anfang ausgeblendet, Mitte unberührt');
  const kurz = LP.schneiden(mic.subarray(0, d + dl + 100), dig, rate, lat, 1); ok(kurz.length === rate && kurz[200] === 0, 'schneiden: fehlender Rest bleibt still'); }
const WV = await import(new URL('../tools/heinzpad/mod/wav.js', import.meta.url));
{ const w = WV.wavKodieren([new Float32Array([0, 1, -1, 0.5])], 8000), v = new DataView(w.buffer); ok(w.length === 44 + 8 && String.fromCharCode(w[0], w[1], w[2], w[3]) === 'RIFF' && v.getUint32(24, true) === 8000 && v.getInt16(46, true) === 32767 && v.getInt16(48, true) === -32768, 'WAV-Kopf und Werte'); }
const TA = await import(new URL('../tools/heinzpad/mod/tonart.js', import.meta.url));
{ const sr = 48000, y = new Float32Array(sr * 3), f = (m) => 440 * Math.pow(2, (m - 69) / 12); for (let i = 0; i < y.length; i++) y[i] = 0.3 * (Math.sin(2 * Math.PI * f(57) * i / sr) + 0.7 * Math.sin(2 * Math.PI * f(61) * i / sr) + 0.7 * Math.sin(2 * Math.PI * f(64) * i / sr) + Math.sin(2 * Math.PI * f(45) * i / sr));
  const r = TA.tonartErkennen(y, sr); ok(r && r.name === 'A major', 'Tonart A-Dur ' + JSON.stringify(r)); ok(TA.tonartErkennen(new Float32Array(sr), sr) === null, 'Tonart bei Stille'); }
const KM = await import(new URL('../tools/heinzpad/mod/kimuster.js', import.meta.url));
{ const sp = [{ pad: 0, name: 'Kick', rolle: 'kick', lock: false, an: [1,0,0,0,1,0,0,0] }, { pad: 1, name: 'Snare', rolle: 'snare', lock: true, an: [0,0,0,0,0,0,0,0] }, { pad: 2, name: 'Hat', rolle: 'hat', lock: false, an: [0,0,0,0,0,0,0,0] }];
  const r = KM.ghostPruefen('Text {"ghost_tracks":[{"pad":0,"pattern":[0,0,0,0,0,0,1,0]},{"pad":1,"pattern":[1,1,1,1,1,1,1,1]},{"pad":2,"pattern":[1,0,1,0,1,0,1,0,1,1]},{"pad":9,"pattern":[1]}]}', sp, 8);
  ok(r.ghost.length === 2 && r.verworfen === 2, 'ghostPruefen verwirft gesperrte und unbekannte Spuren');
  ok(r.ghost[0].an[0] === true && r.ghost[0].an[4] === true && r.ghost[0].an[6] === true, 'vorhandene Einsen bleiben');
  ok(r.ghost[1].an.length === 8, 'auf Länge gekürzt');
  ok(KM.ghostPruefen('kein json', sp, 8).fehler === true, 'ungültige Antwort');
  const v1 = KM.variieren([1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0], 16, 3, 0.25), v2 = KM.variieren([1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0], 16, 3, 0.25);
  ok(JSON.stringify(v1) === JSON.stringify(v2) && v1.filter((x, i) => !!x !== !![1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0][i]).length === 4, 'variieren: reproduzierbar, 25 Prozent');
  ok(KM.rolleVon('Hammond', 3) === 'sonst' && KM.rolleVon('Kick 2', 0) === 'kick', 'rolleVon');
  const ac = KM.akzenteAus(Float32Array.from({ length: 16000 }, (_, i) => ((i - 4000 * Math.floor(i / 4000)) < 200 ? 0.8 : 0.0)), 8000, 4); ok(ac.every((x) => x === 1), 'akzenteAus findet Anschläge'); }
{ const a = KM.begleitungAuftrag({ bpm: 90, tonart: 'E minor', pads: ['Kick', 'Gitarre'] }); ok(a.user.includes('90 BPM') && a.user.includes('E minor') && a.user.includes('Gitarre'), 'begleitungAuftrag');
  ok(KM.begleitungBereinigen('```\n"warm   organ loop"\n```') === 'warm organ loop', 'begleitungBereinigen'); }
const sd = new Float32Array(1000); for (let i = 300; i < 600; i++) sd[i] = Math.sin(i) * 0.5;
const sg = S.stilleGrenzen(sd, 1000, 0.03, 0); ok(sg && sg.start >= 0.29 && sg.start <= 0.31 && sg.ende >= 0.59 && sg.ende <= 0.61, 'stilleGrenzen ' + JSON.stringify(sg));
ok(S.stilleGrenzen(new Float32Array(100), 1000) === null, 'ganz still');
ok(S.plan({ ende: 99 }, 4).ende === 4, 'Ende wird auf Puffer gekappt');
ok(S.puffergroesseMB([{ dauer: 10, rate: 48000, kanaele: 2 }]) === 3.7, 'Puffergröße ' + S.puffergroesseMB([{ dauer: 10, rate: 48000, kanaele: 2 }]));
const set = S.setBereinigen({ id: 's1', name: 'T', pads: { '0': { klang: 'a' }, '1': { klang: 'b' } } });
const ex = S.exportBauen(set, [{ id: 'a', data: 'QUJD' }, { id: 'zz', data: 'QUJD' }]);
ok(ex.format === 'heinzpad-set' && ex.klaenge.length === 1, 'Export nimmt nur genutzte Klänge');
const im = S.importPruefen(JSON.parse(JSON.stringify(ex)));
ok(im.ok && im.set.pads['0'].klang === 'a' && im.set.pads['1'].klang === null, 'Import entfernt Verweis auf fehlenden Klang');
ok(!S.importPruefen({ format: 'x' }).ok && !S.importPruefen(null).ok && S.importPruefen({ format: 'heinzpad-set', version: 2 }).fehler === 'version', 'Import prüft Format');
ok(S.importPruefen({ format: 'heinzpad-set', version: 1, set: {}, klaenge: [{ id: 'a', data: '<script>' }] }).klaenge.length === 0, 'Import lehnt Müll ab');
""" % ROOT.replace("\\", "/")


@unittest.skipUnless(NODE, "node fehlt")
class Rechnen(unittest.TestCase):
    def test_set_js(self):
        p = os.path.join(ROOT, "tests", "_heinzpad1_tmp.mjs")
        with open(p, "w", encoding="utf-8") as f:
            f.write(JS_TEST)
        try:
            r = subprocess.run([NODE, p], capture_output=True, text=True)
        finally:
            os.remove(p)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class Oberflaeche(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    @staticmethod
    def menue(page):   # SEQ: Mehr-Menü öffnen, falls zu
        if page.is_hidden("#mu-menue"): page.click("#mu-menue-knopf")

    @staticmethod
    def ki(page):   # SEQ: KI-Zeile öffnen, falls zu
        if page.is_hidden("#mu-ki"): page.click("#mu-ki-knopf")

    def seite(self, lang="en", ctx=None):
        ctx = ctx or self.browser.new_context(viewport={"width": 426, "height": 803}, has_touch=True)
        page = ctx.new_page()
        self.fehler, self.extern = [], []
        page.on("pageerror", lambda e: self.fehler.append(str(e)))
        page.on("request", lambda r: self.extern.append(r.url) if not r.url.startswith(self.server.base) and not r.url.startswith("data:") and not r.url.startswith("blob:") else None)
        page.add_init_script("if(!localStorage.getItem('heinz_settings')) localStorage.setItem('heinz_settings', JSON.stringify({lang:'%s'}))" % lang)
        page.goto(self.server.base + URL)
        page.wait_for_function("window.__heinzpadGeladen === true", timeout=8000)
        return ctx, page

    WAV = """(()=>{const sr=8000,n=sr/2,b=new ArrayBuffer(44+n*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};
        w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
        for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.sin(i/8)*12000,true);return new File([b],'ping.wav',{type:'audio/wav'});})()"""

    def test_aufbau_leer_und_deutsch(self):
        ctx, page = self.seite()
        try:
            self.assertIn("heinzPAD", page.title())
            self.assertEqual(page.locator(".hp-pad").count(), 16)
            self.assertEqual(page.locator("#banken button").count(), 4)
            self.assertIn("STOP", page.inner_text("#stop"))
            self.assertTrue(page.is_visible("#stop"))
            self.assertFalse(page.is_visible("#editor"))
            self.assertEqual(page.inner_text(".hp-pad >> nth=0").strip().replace("1\n", ""), "+")
            self.assertTrue(page.is_visible("#kontext") and page.is_visible("#deck"))
            self.assertTrue(page.evaluate("document.documentElement.scrollHeight <= window.innerHeight + 1"), "Hauptseite scrollt nicht")
            self.assertEqual(page.eval_on_selector("#grid", "e => getComputedStyle(e).display"), "grid")
            self.assertEqual(self.fehler, [])
            self.assertEqual(self.extern, [])
        finally:
            ctx.close()
        ctx, page = self.seite("de")
        try:
            self.assertEqual(page.get_attribute("#stop", "aria-label"), "Alles stoppen")
            self.assertIn("Spielen", page.text_content("#modus"))
        finally:
            ctx.close()

    def test_datei_zuweisen_speichern_und_neu_laden(self):
        ctx, page = self.seite()
        try:
            page.click(".hp-pad >> nth=0")
            self.assertTrue(page.is_visible("#editor"))
            page.fill("#ed-name", "Ping")
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000)
            self.assertIn("File: ping", page.inner_text("#ed-klang"))
            page.click("#ed-tabs [data-t='1']")
            page.click("#ed-farben [data-f='3']")   # Befund Handytest 14:58: Auswahl und Wiedergabeart zeigten ihre Änderung nicht
            self.assertIn("on", page.get_attribute("#ed-farben [data-f='3']", "class").split())
            page.click("#ed-tabs [data-t='2']")
            page.click("#ed-modus [data-m='halten']")
            self.assertIn("on", page.get_attribute("#ed-modus [data-m='halten']", "class").split())
            self.assertNotIn("on", page.get_attribute("#ed-modus [data-m='einmal']", "class").split())
            page.click("#wave-play")   # Anhören und Stoppen im Zuschnitt-Fenster
            page.wait_for_function("document.getElementById('wave-play').textContent.includes('Stop')", timeout=4000)
            page.click("#wave-play")
            page.wait_for_function("document.getElementById('wave-play').textContent.includes('Listen')", timeout=4000)
            page.click("#ed-modus [data-m='schleife']")
            page.click("#ed-tabs [data-t='3']")
            page.fill("#ed-vol", "50"); page.dispatch_event("#ed-vol", "input")
            page.click("#ed-zu")
            self.assertIn("PING", page.inner_text(".hp-pad >> nth=0").upper())
            self.assertNotIn("leer", page.get_attribute(".hp-pad >> nth=0", "class").split())
            page.wait_for_timeout(600)   # entprellte Sicherung
            page.reload()
            page.wait_for_function("window.__heinzpadGeladen === true", timeout=8000)
            self.assertIn("PING", page.inner_text(".hp-pad >> nth=0").upper())
            self.assertIn("1 sounds", page.text_content("#set-info"))
            page.click("#modus [data-m='bearbeiten']")
            page.click(".hp-pad >> nth=0")
            self.assertEqual(page.input_value("#ed-vol"), "50")
            self.assertIn("on", page.get_attribute("#ed-modus [data-m='schleife']", "class"))
            self.assertTrue(page.is_visible("#editor") and page.is_hidden("#grid") and page.is_visible("#deck"), "Editor ersetzt das Feld, das Deck bleibt")
            self.assertTrue(page.evaluate("document.documentElement.scrollHeight <= window.innerHeight + 1"))
            self.assertEqual(self.fehler, [])
            self.assertEqual(self.extern, [])
        finally:
            ctx.close()

    def test_laenge_bpm_und_zuschnitt(self):
        ctx, page = self.seite()
        try:
            page.click(".hp-pad >> nth=0")
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000)
            self.assertTrue(page.is_visible("#ed-wave"), "nach dem Laden springt der Editor zu Wellenform")
            page.click("#ed-laenge [data-l='0.5']")
            self.assertIn("on", page.get_attribute("#ed-laenge [data-l='0.5']", "class").split())
            self.assertIn("0.25 s", page.inner_text("#ed-laenge-h"))   # 1/8 bei 120 BPM
            page.click("#ed-laenge [data-l='']")
            page.click(".hp-bpmaus [data-takte='1']")   # 0,5 s sollen 1 Takt sein: 480 BPM, außerhalb
            page.wait_for_function("document.getElementById('msg').textContent.includes('outside')", timeout=4000)
            page.click("#ed-stille")
            self.assertIn("beats", page.inner_text("#ed-zeit"))
            self.assertIn("120 BPM", page.inner_text("#ed-bpm-stand")); self.assertIn("bars long", page.inner_text("#ed-bpm-stand"))   # Befund Handytest 16:25: der Stand muss sichtbar bleiben
            self.assertEqual(page.eval_on_selector_all(".hp-bpmaus button.on", "e => e.length"), 0)
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_leeren_und_ablage_holt_den_klang_zurueck(self):   # Befund Handytest 15:25: Klang „verschwand“ von der Taste
        ctx, page = self.seite()
        try:
            page.click(".hp-pad >> nth=0")
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000)
            page.click("#ed-leeren")
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('No sound yet')", timeout=4000)
            page.click("#ed-q [data-q='lib']")
            page.wait_for_selector(".hp-libitem", timeout=4000)
            self.assertIn("unused", page.inner_text(".hp-libitem"))
            page.click(".hp-libitem")
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=4000)
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_modus_oben_sichtbar(self):
        ctx, page = self.seite()
        try:
            y = page.evaluate("document.getElementById('modus').getBoundingClientRect().top")
            self.assertGreater(y, 650, "Spielen/Bearbeiten steht in der festen Fußleiste, immer sichtbar")
            self.assertTrue(page.is_visible("#modus"))
            page.click("#modus [data-m='bearbeiten']")
            self.assertEqual(page.evaluate("document.body.dataset.modus"), "bearbeiten")
        finally:
            ctx.close()

    def test_antippen_schleife_und_stopp(self):
        ctx, page = self.seite()
        try:
            page.click(".hp-pad >> nth=0")
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000)
            page.click("#ed-modus [data-m='schleife']"); page.click("#ed-zu")
            page.click("#modus [data-m='spielen']")
            page.dispatch_event(".hp-pad >> nth=0", "pointerdown")
            page.wait_for_function("document.querySelector('.hp-pad').classList.contains('an')", timeout=4000)
            page.click("#stop")
            page.wait_for_function("!document.querySelector('.hp-pad').classList.contains('an')", timeout=4000)
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_dehnen_haelt_tonhoehe(self):
        js = r"""
import { dehnen } from '%s/tools/heinzpad/mod/dehnen.js';
const sr = 48000, x = new Float32Array(sr); for (let i = 0; i < sr; i++) x[i] = Math.sin(2 * Math.PI * 220 * i / sr) * 0.5;
for (const fk of [0.5, 2]) {
  const [y] = dehnen([x], sr, fk); let z = 0; for (let i = 1000; i < y.length - 1000; i++) if (y[i - 1] < 0 && y[i] >= 0) z++;
  const hz = z / ((y.length - 2000) / sr);
  if (Math.abs(y.length / sr - fk) > 0.01 || Math.abs(hz - 220) > 3) { console.error('FEHLER ' + fk + ' ' + y.length + ' ' + hz); process.exit(1); }
}
""" % ROOT
        r = subprocess.run([NODE, "--input-type=module", "-e", js], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)

    def test_laenge_behalten_schalter(self):
        ctx, page = self.seite()
        try:
            page.click(".hp-pad >> nth=0")
            page.click("#ed-tabs [data-t='3']")
            page.check("#ed-tempo")
            page.wait_for_function("document.getElementById('ed-tempo').checked", timeout=3000)
            page.wait_for_timeout(600)
            page.reload(); page.wait_for_function("window.__heinzpadReady === true", timeout=8000)
            page.click(".hp-pad >> nth=0")
            page.click("#ed-tabs [data-t='3']")
            self.assertTrue(page.is_checked("#ed-tempo"))
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_muster_spuren_und_wiedergabe(self):
        ctx, page = self.seite()
        try:
            for i, nm in enumerate(["Kick", "Snare"]):
                page.click(".hp-pad >> nth=%d" % i); page.fill("#ed-name", nm)
                page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
                page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000)
                page.click("#ed-zu")
            page.click("#ansicht [data-a='seq']")
            self.assertTrue(page.is_hidden("#grid")); self.assertTrue(page.is_visible("#muster")); self.assertTrue(page.is_visible("#play")); self.assertTrue(page.is_hidden("#mu-play")); self.assertTrue(page.is_hidden("#kontext"))
            self.assertEqual(page.eval_on_selector_all(".mu-spur", "e => e.length"), 2, "Spuren entstehen automatisch aus den Pads der Bank")
            page.click(".mu-spur .mu-s >> nth=0"); page.click(".mu-spur .mu-s >> nth=4")
            self.assertEqual(page.eval_on_selector_all(".mu-s.on", "e => e.length"), 2)
            page.click("#play")
            page.wait_for_function("document.querySelector('.mu-s.cur') !== null && document.getElementById('mu-play').classList.contains('lauf')", timeout=6000)
            self.assertIn("sync", page.inner_text("#mu-status"))
            page.click("#play")
            page.wait_for_function("document.querySelector('.mu-s.cur') === null", timeout=4000)
            self.assertTrue(page.is_hidden("#mu-bar"))
            page.click("#mu-laenge [data-s='32']")
            self.assertTrue(page.is_visible("#mu-bar"))
            page.click("#mu-bar [data-b='1']")
            self.assertEqual(page.inner_text("#mu-nummern i >> nth=0"), "17")
            self.assertEqual(page.eval_on_selector_all(".mu-spur:first-of-type .mu-s", "e => e.length"), 16)
            page.click("#mu-laenge [data-s='16']")
            self.menue(page); page.click("#mu-aus")   # erster Tipp fragt nur nach
            self.assertEqual(page.eval_on_selector_all(".mu-s.on", "e => e.length"), 2)
            self.menue(page); page.click("#mu-aus")
            self.assertEqual(page.eval_on_selector_all(".mu-s.on", "e => e.length"), 0)
            self.ki(page); page.click("#mu-beat")   # Kick: 1, 9 (+Füllschlag), Snare: 5, 13
            self.assertGreaterEqual(page.eval_on_selector_all(".mu-s.on", "e => e.length"), 4)
            self.assertTrue(page.eval_on_selector(".mu-spur .mu-s[data-i='0']", "e => e.classList.contains('on')"))
            n = page.eval_on_selector_all(".mu-s.on", "e => e.length")
            page.wait_for_timeout(600)
            page.reload(); page.wait_for_function("window.__heinzpadReady === true", timeout=8000)
            page.click("#ansicht [data-a='seq']")
            self.assertEqual(page.eval_on_selector_all(".mu-spur", "e => e.length"), 2)
            self.assertEqual(page.eval_on_selector_all(".mu-s.on", "e => e.length"), n)
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_looper_ansicht(self):
        ctx, page = self.seite()
        try:
            self.assertEqual(page.eval_on_selector_all("#ansicht button", "e => e.length"), 4)
            page.click("#ansicht [data-a='looper']")
            self.assertTrue(page.is_visible("#looper")); self.assertTrue(page.is_hidden("#grid")); self.assertTrue(page.is_hidden("#kontext")); self.assertTrue(page.is_visible("#rec"))
            self.assertTrue(page.evaluate("document.documentElement.scrollHeight <= window.innerHeight + 1"))
            self.assertTrue(page.inner_text("#lo-status-t").strip() != "")
            self.assertTrue(page.is_disabled("#lo-t2-play")); self.assertTrue(page.is_disabled("#lo-gen"))   # offline und ohne Schlüssel
            self.assertIn("Online is off", page.inner_text("#lo-ki-hinweis"))
            page.click("#lo-t1-lock"); self.assertEqual(page.get_attribute("#lo-t1-lock", "aria-pressed"), "true")
            self.assertTrue(page.is_disabled("#lo-t1-rs"))   # kein Muster: nichts zum Einfrieren
            page.click("#lo-takte [data-b='8']"); self.assertIn("on", page.get_attribute("#lo-takte [data-b='8']", "class").split())
            self.assertGreaterEqual(page.eval_on_selector_all("#lo-vorschlag option", "o => o.length"), 14); page.select_option("#lo-vorschlag", index=3); self.assertEqual(page.input_value("#lo-vorschlag"), "3")   # Instrument direkt aus der Liste wählen
            # Vorlauf: Standard 2 Takte, wählbar, bleibt gespeichert
            self.assertIn("on", page.get_attribute("#lo-vor [data-v='2']", "class").split())
            page.click("#lo-vor [data-v='4']"); self.assertIn("on", page.get_attribute("#lo-vor [data-v='4']", "class").split())
            self.assertEqual(page.evaluate("localStorage.getItem('hp-vorlauf')"), "4")
            self.assertTrue(page.evaluate("document.documentElement.scrollHeight <= window.innerHeight + 1"))
            # simuliertes Mikrofon: Countdown erscheint, Klick wird erzwungen, Abbrechen räumt auf
            page.evaluate("""() => { navigator.mediaDevices.getUserMedia = async () => { const c = new AudioContext(), d = c.createMediaStreamDestination(); return d.stream; }; }""")
            page.click("#lo-t2-rec")
            page.wait_for_function("!document.getElementById('lo-count').hidden && /\\d/.test(document.getElementById('lo-count').textContent)", timeout=6000)
            self.assertIn("Count-in", page.inner_text("#lo-count"))
            page.click("#lo-t2-rec")
            page.wait_for_function("document.getElementById('lo-count').hidden", timeout=4000)
            # Aufnahme ohne Mikrofon: klare Meldung, nichts bleibt hängen
            page.evaluate("() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('x')); }")
            page.click("#lo-t2-rec")
            page.wait_for_function("document.getElementById('msg').textContent.includes('microphone')", timeout=6000)
            self.assertFalse(page.evaluate("document.getElementById('rec').classList.contains('lauf')"))
            # RESAMPLE: Pattern mit einem Klang einfrieren (Master wird takt-genau mitgeschnitten)
            page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'); await S.K.starten(); const c = S.K.kontext(), b = c.createBuffer(1, 22050, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.sin(i / 8) * 0.6 * (1 - i / d.length);
                S.K.merke('t-rs', b); S.padSetzen(0, { klang: 't-rs', name: 'T', farbe: 0, modus: 'einmal', start: 0, ende: null }); const m = S.S.set.muster; m.spuren.push({ pad: 0, stumm: false, lock: false, vol: 1, an: [true, false, false, false, true, false, false, false].concat(new Array(56).fill(false)) }); }""")
            page.click("#lo-t1-lock"); page.click("#lo-takte [data-b='1']"); page.click("#ansicht [data-a='seq']"); page.click("#ansicht [data-a='looper']")
            page.wait_for_function("!document.getElementById('lo-t1-rs').disabled", timeout=4000)
            page.click("#lo-t1-rs"); page.wait_for_function("!document.getElementById('lo-t1-play').disabled", timeout=15000)
            self.assertIn("RESAMPLE", page.inner_text("#lo-t1-titel")); self.assertFalse(page.is_disabled("#lo-t1-song"))
            page.click("#lo-t1-song"); self.assertTrue(page.inner_text("#msg").strip() != "")
            page.click("#stop")
            self.assertEqual(self.fehler, []); self.assertEqual(self.extern, [])
        finally:
            ctx.close()

    def test_zurueck_schliesst_ebenen(self):
        ctx, page = self.seite()
        try:
            page.click("#menue-btn"); self.assertTrue(page.is_visible("#menue"))
            page.go_back(); page.wait_for_timeout(200); self.assertTrue(page.is_hidden("#menue"))
            page.click("#ansicht [data-a='looper']"); page.wait_for_timeout(100); self.assertTrue(page.is_visible("#looper"))
            page.click("#menue-btn"); page.go_back(); page.wait_for_timeout(200)
            self.assertTrue(page.is_hidden("#menue")); self.assertTrue(page.is_visible("#looper"))
            page.go_back(); page.wait_for_timeout(200); self.assertTrue(page.is_visible("#grid"))
            self.assertIn("heinzpad", page.url)
            page.click("#ansicht [data-a='seq']"); page.click("#ansicht [data-a='pads']"); page.wait_for_timeout(200)
            self.assertIn("heinzpad", page.url)
        finally:
            ctx.close()

    def test_sequencer_zoom_und_scroll(self):
        ctx, page = self.seite()
        try:
            page.click(".hp-pad >> nth=0"); page.fill("#ed-name", "Kick")
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000); page.click("#ed-zu")
            page.click("#ansicht [data-a='seq']"); page.wait_for_selector(".mu-s")
            b1 = page.evaluate("document.querySelector('.mu-s').getBoundingClientRect().width")
            self.assertTrue(page.is_hidden("#mu-scroll"))
            self.menue(page); page.click("#mu-zoom [data-z='3']"); page.wait_for_timeout(100)
            b3 = page.evaluate("document.querySelector('.mu-s').getBoundingClientRect().width")
            self.assertGreater(b3, b1 * 2.2); self.assertTrue(page.is_visible("#mu-scroll"))
            self.assertTrue(page.evaluate("document.getElementById('mu-matrix').scrollWidth > document.getElementById('mu-matrix').clientWidth + 10"))
            page.evaluate("() => { const s = document.getElementById('mu-scroll'); s.value = 1000; s.dispatchEvent(new Event('input')); }")
            self.assertGreater(page.evaluate("document.getElementById('mu-matrix').scrollLeft"), 50)
            self.menue(page); page.click("#mu-zoom [data-z='1']"); self.assertEqual(page.evaluate("document.getElementById('mu-matrix').scrollLeft"), 0)
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_meldestreifen_fest(self):
        ctx, page = self.seite()
        try:
            page.click("#ansicht [data-a='seq']"); page.wait_for_timeout(150)
            h0 = page.evaluate("document.getElementById('msg').getBoundingClientRect().height")
            self.menue(page); page.click("#mu-aus"); page.wait_for_function("document.getElementById('msg').classList.contains('an')", timeout=4000)
            r = page.evaluate("() => { const m = document.getElementById('msg').getBoundingClientRect(); const o = (i) => { const b = document.getElementById(i).getBoundingClientRect(); return !(b.bottom <= m.top || b.top >= m.bottom || b.right <= m.left || b.left >= m.right); }; return { h: m.height, ueber: ['mu-beat','mu-var','mu-hum','mu-fuellen','mu-mehr','mu-aus'].filter(o), pos: getComputedStyle(document.getElementById('msg')).position }; }")
            self.assertEqual(r["pos"], "fixed")   # Meldung ist ein Hinweis oben, keine reservierte Zeile (Sampler-Design)
            page.click("#msg"); self.assertEqual(page.evaluate("document.getElementById('msg').textContent"), "")
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_song_mischpult_hochformat(self):
        ctx, page = self.seite()
        try:
            page.click("#ansicht [data-a='song']"); page.wait_for_selector("#so-spuren .so-kopf2")
            self.assertTrue(page.is_visible("#so-matrix")); self.assertTrue(page.is_visible("#so-pal")); self.assertFalse(page.is_visible("#so-spuren .so-extra >> nth=0")); page.click("#so-spuren .so-mehr >> nth=0"); self.assertTrue(page.is_visible("#so-spuren .so-extra >> nth=0")); self.assertEqual(page.get_attribute("#so-spuren .so-mehr >> nth=0", "aria-expanded"), "true");   # Regler klappen über ⋯ auf
            self.assertIn("sideways", page.inner_text("#song .so-drehen"))
            self.assertEqual(page.eval_on_selector_all("#so-spuren .so-kopf2", "e => e.length"), 8)
            page.click("#so-spuren .so-lp >> nth=0"); self.assertEqual(page.get_attribute("#so-spuren .so-lp >> nth=0", "aria-pressed"), "true")
            page.click("#so-spuren .so-mehr >> nth=1"); page.click("#so-spuren .so-l >> nth=1"); self.assertEqual(page.get_attribute("#so-spuren .so-l >> nth=1", "aria-pressed"), "true")
            page.click("#so-spuren .so-r >> nth=1"); self.assertIn("locked", page.inner_text("#msg")); self.assertEqual(page.get_attribute("#so-spuren .so-r >> nth=1", "aria-pressed"), "false")
            page.click("#so-spuren .so-mehr >> nth=2"); page.fill("#so-spuren .so-pan >> nth=2", "-50"); page.fill("#so-spuren .so-filter >> nth=2", "40")
            r = page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'), sp = S.S.set.arr.spuren; return [sp[0].schleife, sp[1].sperre, sp[2].pan, sp[2].filter]; }""")
            self.assertEqual(r, [True, True, -0.5, 0.4])
            page.set_viewport_size({"width": 803, "height": 426})   # Querformat: Raster sichtbar, Mischpult-Zeile weg
            self.assertTrue(page.is_visible("#so-matrix")); self.assertTrue(page.is_visible("#so-pal")); self.assertTrue(page.is_visible("#so-spuren .so-extra >> nth=2"))   # in Spur 3 aufgeklappt (Zustand bleibt beim Drehen)
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_sequencer_vier_takte(self):
        ctx, page = self.seite()
        try:
            page.click("#ansicht [data-a='seq']"); page.wait_for_selector("#mu-laenge")
            page.click("#mu-laenge [data-s='64']")
            self.menue(page); self.assertEqual(page.eval_on_selector_all("#mu-bar button:not([hidden])", "e => e.length"), 4); self.assertTrue(page.is_visible("#mu-kopie"))
            self.assertTrue(page.is_disabled("#mu-einfuegen")); self.assertEqual(page.eval_on_selector_all("#mu-nummern i", "e => e.length"), 16)   # Hochformat: ein Takt
            page.click("#mu-bar [data-b='3']"); self.assertEqual(page.inner_text("#mu-nummern i >> nth=0"), "49")
            page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'); S.S.set.muster.spuren.push({ pad: 0, stumm: false, lock: false, vol: 1, an: [true, false, false, true].concat(new Array(60).fill(false)) }); }""")
            self.menue(page); page.click("#mu-kopie")
            r = page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'), a = S.S.set.muster.spuren[0].an; return [a[16], a[19], a[32], a[48], a[51], a[17]]; }""")
            self.assertEqual(r, [True, True, True, True, True, False])
            page.set_viewport_size({"width": 803, "height": 426})   # Querformat: alle 64 Schritte, keine Reiter
            page.wait_for_function("document.querySelectorAll('#mu-nummern i').length === 64", timeout=4000); self.assertTrue(page.is_hidden("#mu-bar"))
            page.set_viewport_size({"width": 426, "height": 803})
            # Takt kopieren (Takt 4) und in Takt 2 einfügen
            self.menue(page); page.click("#mu-kopieren"); self.assertFalse(page.is_disabled("#mu-einfuegen"))
            page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'); S.S.set.muster.spuren[0].an[19] = false; S.S.set.muster.spuren[0].an[20] = true; }""")
            self.menue(page); page.click("#mu-bar [data-b='1']"); page.click("#mu-einfuegen")
            r = page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'), a = S.S.set.muster.spuren[0].an; return [a[16], a[19], a[20]]; }""")
            self.assertEqual(r, [True, True, False]); self.assertIn("Pasted into bar 2", page.inner_text("#msg"))
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_workbench_rein_und_im_song(self):
        ctx, page = self.seite()
        page.set_viewport_size({"width": 803, "height": 426})
        try:
            r = page.evaluate("""async () => {
                const W = await import('/tools/heinzpad/mod/werk.js');
                const sin = (f, n) => new Float32Array(n).map((_, i) => Math.sin(2 * Math.PI * f * i / 44100) * 0.6);
                const tief = sin(100, 44100), hoch = sin(8000, 44100), p = { beats: 4, hp: 0.6, lp: 1 };
                const rt = await W.rendern(tief, 44100, 120, p), rh = await W.rendern(hoch, 44100, 120, p), rms = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length);
                const lang = await W.rendern(tief, 44100, 120, { beats: 8, hall: 0.8, delay: 0.5, drive: 0.5, mod: 0.6, modZiel: 'tremolo' });
                const f = await W.rendern(hoch, 44100, 120, { lp: 0.4, mod: 0.5, modZiel: 'filter' });
                const sp = W.spektrum(sin(1000, 4096), 44100, 48);
                return { n: rt.length, hpTief: rms(rt), hpHoch: rms(rh), lang: lang.length, langMax: lang.reduce((m, x) => Math.max(m, Math.abs(x)), 0), fOk: f.every(Number.isFinite), spMax: sp.indexOf(1), b: W.werkBereinigen({ beats: 7, hp: 5 }) };
            }""")
            self.assertEqual(r["n"], 88200); self.assertEqual(r["lang"], 44100 * 4)   # 4 Beats bei 120 BPM = 2 s, 8 Beats = 4 s
            self.assertLess(r["hpTief"], 0.15 * r["hpHoch"]); self.assertLessEqual(r["langMax"], 0.981); self.assertTrue(r["fOk"]); self.assertEqual(r["spMax"], 27)
            self.assertEqual((r["b"]["beats"], r["b"]["hp"]), (0, 1))
            page.evaluate("""async () => { const So = await import('/tools/heinzpad/ui/song.js'); await So.clipUebernehmen({ daten: new Float32Array(44100 * 3).map((_, i) => Math.sin(i / 15) * 0.5), rate: 44100, name: 'KI X', ki: true }); }""")
            page.click("#ansicht [data-a='song']"); page.wait_for_selector("#so-pal .so-cl")
            page.click("#so-pal .so-p >> nth=0"); self.assertTrue(page.is_disabled("#so-werk-auf")); page.click("#so-pal .so-cl >> nth=0"); self.assertTrue(page.is_enabled("#so-werk-auf"))
            page.click("#so-werk-auf"); page.wait_for_selector("#so-werk:not([hidden])")
            page.wait_for_function("document.getElementById('so-werk-info').textContent.includes('original stays')", timeout=8000)
            page.click("#so-werk-beats [data-beats='4']"); page.fill("#so-werk-hall", "50")
            page.wait_for_function("document.getElementById('so-werk-info').textContent.includes('4 beats')", timeout=8000)
            page.click("#so-werk-song"); page.wait_for_function("document.querySelectorAll('#so-pal .so-cl').length === 2", timeout=8000)
            r = page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'); return { c: S.S.set.clips.map((x) => x.name + ':' + x.dauer), b: S.S.set.arr.spuren.map((x) => x.bloecke.length) }; }""")
            self.assertTrue(r["c"][1].startswith("KI X FX:2")); self.assertEqual(r["b"][1], 1)   # Original-Clip liegt auf Spur 1, der bearbeitete auf Spur 2
            self.assertIn("track 3", page.inner_text("#msg")); page.click("#so-werk-zu"); self.assertTrue(page.is_hidden("#so-werk"))
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_melodie_spur(self):
        ctx, page = self.seite()
        try:
            r = page.evaluate("""async () => { const M = await import('/tools/heinzpad/mod/set.js'); const m = M.musterBereinigen({ schritte: 16, spuren: [{ pad: 0, melodie: true, ton: [0, 7, 99, -50, 'x'], an: [true, true] }, { pad: 1, an: [true] }] });
                return { a: m.spuren[0].melodie, t: m.spuren[0].ton.slice(0, 5), l: m.spuren[0].ton.length, b: m.spuren[1].melodie === undefined && m.spuren[1].ton === undefined }; }""")
            self.assertEqual((r["a"], r["t"], r["l"], r["b"]), (True, [0, 7, 24, -24, 0], 64, True))
            page.click(".hp-pad >> nth=0"); page.fill("#ed-name", "Kick")
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000); page.click("#ed-zu")
            page.click("#ansicht [data-a='seq']"); page.wait_for_selector("#mu-spuren .mu-spur")
            self.assertTrue(page.is_hidden("#mu-klavier")); page.click("#mu-spuren .mu-mel >> nth=0"); self.assertTrue(page.is_visible("#mu-klavier"))
            self.assertEqual(page.eval_on_selector_all("#mu-tasten .mu-key", "e => e.length"), 12)
            page.click("#mu-tasten [data-k='7']"); page.click("#mu-spuren .mu-spur >> nth=0 >> .mu-s >> nth=2"); self.assertEqual(page.inner_text("#mu-spuren .mu-spur >> nth=0 >> .mu-s >> nth=2"), "G")
            page.click("#mu-okt-plus"); page.click("#mu-tasten [data-k='0']"); page.click("#mu-spuren .mu-spur >> nth=0 >> .mu-s >> nth=2")   # anderer Ton auf aktivem Schritt: Ton ändern
            self.assertEqual(page.inner_text("#mu-spuren .mu-spur >> nth=0 >> .mu-s >> nth=2"), "C\u207A")
            page.click("#mu-spuren .mu-spur >> nth=0 >> .mu-s >> nth=2"); self.assertEqual(page.get_attribute("#mu-spuren .mu-spur >> nth=0 >> .mu-s >> nth=2", "aria-pressed"), "false")   # derselbe Ton: aus
            page.click("#mu-spuren .mu-spur >> nth=0 >> .mu-s >> nth=5")
            r = page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'), sp = S.S.set.muster.spuren[0]; return [sp.melodie, sp.an[2], sp.an[5], sp.ton[5]]; }""")
            self.assertEqual(r, [True, False, True, 12]); self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_buendel_rein(self):
        ctx, page = self.seite()
        try:
            r = page.evaluate("""async () => {
                const B = await import('/tools/heinzpad/mod/buendel.js'), M = await import('/tools/heinzpad/mod/set.js');
                const set = M.neuesSet('X', 'x1'); set.pads['0'] = Object.assign(M.neuesPad ? M.neuesPad() : {}, { klang: 'k1' }); set.clips = [{ klang: 'k2', name: 'A', dauer: 2, ki: false, peaks: [] }, { klang: 'k3', name: 'B', dauer: 4, ki: false, peaks: [] }];
                set.arr = M.arrBereinigen({ spuren: [{ bloecke: [{ ab: 0, len: 1, klang: 'k2' }] }] }, set.clips);
                const pr = B.projektBauen(set, [{ id: 'k1', mime: 'audio/wav', name: 'a' }, { id: 'k2', mime: 'audio/mpeg', name: 'b' }, { id: 'zz', mime: 'audio/wav' }]);
                const ok = B.projektPruefen(JSON.parse(JSON.stringify(pr.projekt))), schlecht = B.projektPruefen({ format: 'heinzsong', version: 1, set: {}, klaenge: [{ id: 'a', datei: '../x.wav' }, { id: 'b', datei: 'audio/b.wav' }] });
                const neu = B.idsAbbilden(JSON.parse(JSON.stringify(ok.set)), { k1: 'n1', k2: 'n2' }), u = B.ungenutzteClips(set);
                return { n: pr.projekt.klaenge.length, d: pr.dateien.map((x) => x.datei), f: B.projektPruefen({ format: 'x' }).ok, bad: schlecht.klaenge.length, pad: neu.pads['0'].klang, clips: neu.clips.map((c) => c.klang), blk: neu.arr.spuren[0].bloecke.map((b) => b.klang), u: [u.clips.map((c) => c.klang), u.mb] };
            }""")
            self.assertEqual(r["n"], 2); self.assertEqual(r["d"], ["audio/k1.wav", "audio/k2.mp3"]); self.assertFalse(r["f"]); self.assertEqual(r["bad"], 1)
            self.assertEqual(r["pad"], "n1"); self.assertEqual(r["clips"], ["n2"]); self.assertEqual(r["blk"], ["n2"]); self.assertEqual(r["u"][0], ["k3"]); self.assertEqual(r["u"][1], 0.3)
        finally:
            ctx.close()

    def test_buendel_sichern_laden_bereinigen(self):
        import zipfile, tempfile
        ctx, page = self.seite(); page.set_viewport_size({"width": 803, "height": 426})
        try:
            page.click(".hp-pad >> nth=0"); page.fill("#ed-name", "Kick")
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000); page.click("#ed-zu")
            page.evaluate("""async () => { const So = await import('/tools/heinzpad/ui/song.js'), S = await import('/tools/heinzpad/ui/state.js');
                S.S.set.muster.spuren.push({ pad: 0, stumm: false, lock: false, vol: 1, an: [true, false, false, false, true].concat(new Array(59).fill(false)) });
                await So.clipUebernehmen({ daten: new Float32Array(44100 * 2).map((_, i) => Math.sin(i / 15) * 0.5), rate: 44100, name: 'KI X', ki: true });
                await So.clipUebernehmen({ daten: new Float32Array(44100 * 2).map((_, i) => Math.sin(i / 9) * 0.5), rate: 44100, name: 'Frei', ki: false }); }""")
            page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'); S.S.set.arr.spuren[1].bloecke = []; }""")   # „Frei“ bleibt ohne Block
            page.click("#ansicht [data-a='song']"); page.wait_for_selector("#so-pal .so-cl")
            page.click("#so-pal .so-p >> nth=0"); page.locator("#so-innen .so-zeile >> nth=0").click(position={"x": 132, "y": 12})   # Pattern P01 auf Spur 1
            with page.expect_download(timeout=20000) as d:
                page.click("#so-zip")
            pfad = tempfile.mkdtemp() + "/t.heinzsong.zip"; d.value.save_as(pfad); self.assertTrue(d.value.suggested_filename.endswith(".heinzsong.zip"))
            z = zipfile.ZipFile(pfad); namen = z.namelist(); self.assertIn("project.json", namen); self.assertIn("mixdown.wav", namen); self.assertGreaterEqual(len([n for n in namen if n.startswith("audio/")]), 3)
            mw = z.read("mixdown.wav"); self.assertEqual(mw[:4], b"RIFF"); self.assertGreater(len(mw), 100000); self.assertTrue(any(mw[i] or mw[i + 1] for i in range(44, len(mw) - 1, 2)));   # Stereo-WAV mit hörbarem Inhalt
            pj = json.loads(z.read("project.json")); self.assertEqual(pj["format"], "heinzsong")
            n0 = page.evaluate("() => document.getElementById('set-wahl').options.length")
            page.set_input_files("#so-zip-datei", pfad); page.wait_for_function("document.getElementById('msg').textContent.includes('loaded as a new set')", timeout=20000)
            self.assertEqual(page.evaluate("() => document.getElementById('set-wahl').options.length"), n0 + 1)
            r = page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'), s = S.S.set; return { clips: s.clips.length, ids: s.clips.every((c) => S.S.klaenge.has(c.klang)), pad: S.S.klaenge.has(s.pads['0'].klang), bl: s.arr.spuren.map((x) => x.bloecke.length) }; }""")
            self.assertEqual((r["clips"], r["ids"], r["pad"]), (2, True, True)); self.assertEqual(sum(r["bl"]), 2)
            # Bereinigen: der Clip „Frei“ liegt in keinem Block
            page.click("#ansicht [data-a='looper']"); page.click("#ansicht [data-a='song']"); page.wait_for_function("document.getElementById('so-bereinigen').textContent.includes('1 clips')", timeout=4000)
            page.click("#so-bereinigen"); page.click("#so-bereinigen"); page.wait_for_function("document.querySelectorAll('#so-pal .so-cl').length === 1", timeout=6000); self.assertTrue(page.is_disabled("#so-bereinigen"))
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_wischen_und_anschlag(self):
        ctx, page = self.seite()
        try:
            r = page.evaluate("""async () => { const M = await import('/tools/heinzpad/mod/set.js'); const a = M.musterBereinigen({ schritte: 16, spuren: [{ pad: 0, an: [true, true], vel: [1, 2, 9, 0, 'x'] }, { pad: 1, an: [true], vel: [3, 3] }] });
                return { v: a.spuren[0].vel.slice(0, 5), l: a.spuren[0].vel.length, kein: a.spuren[1].vel === undefined, f: [M.velFaktor(a.spuren[0], 0), M.velFaktor(a.spuren[0], 1), M.velFaktor(a.spuren[0], 2), M.velFaktor(a.spuren[1], 0)] }; }""")
            self.assertEqual(r["v"], [1, 2, 3, 1, 3]); self.assertEqual(r["l"], 64); self.assertTrue(r["kein"]); self.assertEqual(r["f"], [0.4, 0.7, 1, 1])
            page.click(".hp-pad >> nth=0"); page.fill("#ed-name", "Kick")
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000); page.click("#ed-zu")
            page.click("#ansicht [data-a='seq']"); page.wait_for_selector("#mu-spuren .mu-spur")
            sp = "#mu-spuren .mu-spur >> nth=0 >> .mu-s >> nth=%d"
            def box(n): return page.locator(sp % n).bounding_box()
            def an(): return page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'); const s = S.S.set.muster.spuren[0]; return s ? s.an.slice(0, 16).map((x) => x ? 1 : 0).join('') : '0'.repeat(16); }""")
            def wischen(a, b):
                x0, y0, x1 = box(a)["x"] + 4, box(a)["y"] + 8, box(b)["x"] + 4
                page.mouse.move(x0, y0); page.mouse.down(); page.wait_for_timeout(320); page.mouse.move((x0 + x1) / 2, y0, steps=6); page.mouse.move(x1, y0, steps=6); page.mouse.up()
            x0, y0 = box(2)["x"] + 4, box(2)["y"] + 8; page.mouse.move(x0, y0); page.mouse.down(); page.mouse.move(x0 + 60, y0, steps=4); page.mouse.up()   # schnelles Wischen malt nicht
            self.assertEqual(an(), "0000000000000000")
            page.click("#mu-malen")   # erst im MALEN-Modus malt Ziehen
            wischen(2, 6); self.assertEqual(an(), "0011111000000000")   # Darüberziehen setzt durchgehend
            wischen(4, 8); self.assertEqual(an(), "0011000000000000")   # Start auf aktivem Schritt: Löschen bis Schritt 9
            page.click(sp % 14); self.assertEqual(an()[14], "1"); page.click(sp % 14); self.assertEqual(an()[14], "0")   # einfaches Tippen schaltet weiter um
            wischen(3, 5); self.assertEqual(an()[3:6], "000")   # Start auf aktivem Schritt: Löschen
            page.click("#mu-vel [data-v='1']"); page.click(sp % 10); self.assertEqual(page.get_attribute(sp % 10, "data-v"), "1")
            r = page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'); return S.S.set.muster.spuren[0].vel[10]; }""")
            self.assertEqual(r, 1); page.click("#mu-vel [data-v='3']"); page.click(sp % 10); self.assertEqual(page.get_attribute(sp % 10, "data-v"), "3")   # andere Stärke auf aktivem Schritt ändert nur die Stärke
            self.assertEqual(an()[10], "1"); self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_spur_und_aufnahme_loeschen(self):
        ctx, page = self.seite(); page.set_viewport_size({"width":816,"height":366})
        try:
            page.evaluate("""async () => { const So = await import('/tools/heinzpad/ui/song.js'); for (const n of ['A', 'B']) await So.clipUebernehmen({ daten: new Float32Array(44100 * 2).map((_, i) => Math.sin(i / 15) * 0.5), rate: 44100, name: 'Clip ' + n, ki: false }); }""")
            page.click("#ansicht [data-a='song']"); page.wait_for_selector("#so-innen .so-blk")
            self.assertEqual(page.eval_on_selector_all(".so-blk", "e => e.length"), 2)
            page.click("#so-innen .so-tn >> nth=1"); self.assertTrue(page.is_visible("#so-spuren .so-weg >> nth=1"))
            page.click("#so-spuren .so-weg >> nth=1"); self.assertEqual(page.eval_on_selector_all(".so-blk", "e => e.length"), 2); self.assertIn("Tap the bin again", page.inner_text("#msg"))   # erst Rückfrage
            page.click("#so-spuren .so-weg >> nth=1"); self.assertEqual(page.eval_on_selector_all(".so-blk", "e => e.length"), 1); self.assertEqual(page.eval_on_selector_all("#so-pal .so-cl", "e => e.length"), 2)   # Block weg, Clips bleiben
            page.click("#ansicht [data-a='looper']"); self.assertTrue(page.is_disabled("#lo-t2-weg"))
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_raster_modell(self):
        ctx, page = self.seite()
        try:
            r = page.evaluate("""async () => {
                const M = await import('/tools/heinzpad/mod/set.js');
                const alt = M.setBereinigen({ muster: { schritte: 32, spuren: [{ pad: 1, an: [true, false] }] } });
                const mig = M.setBereinigen({ patterns: [{ schritte: 16, spuren: [] }, { schritte: 32, spuren: [] }], kette: [0, 1, 99, 1], tape: [{ klang: 'k', dauer: 8, schleife: true, vol: 0.5 }] });
                const a = M.neuesArr(), cl = [{ klang: 'c', name: 'c', dauer: 8, peaks: [], ki: false }], sp = a.spuren[0];
                const ok1 = M.arrSetzen(sp, { ab: 0, len: 1, p: 0 }, 120, cl), ok2 = M.arrSetzen(sp, { ab: 1, len: 2, p: 1 }, 120, cl), ok3 = M.arrSetzen(sp, { ab: 2, len: 1, p: 0 }, 120, cl);   // ersetzt P02 (1..2)
                const nach = sp.bloecke.map((b) => b.ab + ':' + b.len + ':' + b.p);
                const au = a.spuren[1]; M.arrSetzen(au, { ab: 4, len: 1, klang: 'c' }, 120, cl);
                const f = a.spuren[2], n = M.arrFuellen(f, { ab: 2, len: 1, p: 0 }, 6, 120, cl);
                const sch = M.arrSchritt(a, [{ schritte: 16, spuren: [] }, { schritte: 32, spuren: [] }], 36), solo = (() => { a.spuren[2].solo = true; return M.arrSchritt(a, [{ schritte: 16, spuren: [] }, { schritte: 32, spuren: [] }], 36).length; })();
                return { altLen: alt.patterns.length, altRef: alt.muster === alt.patterns[0], migK: mig.arr.spuren[0].bloecke, migB: mig.arr.spuren[1].bloecke, migV: mig.arr.spuren[1].vol, migC: mig.clips.length, ok: [ok1, ok2, ok3], nach, bl: M.blockLaenge({ klang: 'c', len: 1 }, 120, cl), blBpm: M.blockLaenge({ klang: 'c', len: 1 }, 60, cl),
                    laenge: M.arrLaenge(a, 120, cl), fuell: n, schritt: sch.length, schrittIdx: sch.map((x) => x.idx), solo, fehlt: M.arrBlockBei(sp, 9, 120, cl), da: M.arrBlockBei(sp, 2, 120, cl), neu: M.neuesSet('x').arr.spuren.length,
                    grenze: M.arrSetzen(a.spuren[3], { ab: 159, len: 2, p: 1 }, 120, cl) };
            }""")
            self.assertEqual(r, {"altLen": 16, "altRef": True, "migK": [{"ab": 0, "len": 1, "p": 0}, {"ab": 1, "len": 2, "p": 1}, {"ab": 3, "len": 2, "p": 1}], "migB": [{"ab": 0, "len": 4, "klang": "k"}], "migV": 0.5, "migC": 1,
                "ok": [True, True, True], "nach": ["0:1:0", "2:1:0"], "bl": 4, "blBpm": 2, "laenge": 8, "fuell": 4, "schritt": 2, "schrittIdx": [4, 4], "solo": 1, "fehlt": -1, "da": 1, "neu": 8, "grenze": False})
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_looper_ki_trimmer_auto_fit_pad_und_song(self):   # Etappe C: KI-Klang mit Trimmer, Auto-Fit, → Pad / → Song-Spur
        ctx, page = self.seite()
        try:
            page.click("#ansicht [data-a='looper']"); page.wait_for_selector("#looper", state="visible")
            page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'), L = await import('/tools/heinzpad/ui/looper.js'); await S.K.starten(); const c = S.K.kontext(), b = c.createBuffer(1, Math.round(c.sampleRate * 9), c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.sin(i / 20) * 0.5;
                L.kiAnbieten({ buf: b, blob: new Blob([]), r: { prompt: 'x', usd: null }, takte: 4, name: 'KI T', text: 'x' }); }""")
            page.wait_for_selector("#lo-ghost", state="visible"); self.assertIn("8.00", page.inner_text("#lo-zeit"))   # 4 Takte bei 120 BPM = 8 s
            page.click("#lo-fit [data-n='2']"); self.assertIn("4.00", page.inner_text("#lo-zeit"))
            page.click("#lo-fit [data-n='8']"); self.assertIn("9.00", page.inner_text("#lo-zeit")); self.assertIn("shorter", page.inner_text("#msg"))   # Klang nur 9 s: ganze Länge
            page.click("#lo-fit [data-n='1']")
            page.click("#lo-pad"); page.wait_for_function("document.getElementById('msg').textContent.includes('pad')", timeout=6000)
            page.click("#lo-song"); page.wait_for_function("/track|bar|library/i.test(document.getElementById('msg').textContent)", timeout=6000)
            n = page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'); let n = 0; for (let i = 0; i < 64; i++) { const p = S.pad(i); if (p && p.klang && p.name === 'KI T') n++; } return n; }""")
            self.assertEqual(n, 1)
        finally:
            ctx.close()

    def test_looper_ki_play_tonart_dehnen(self):   # KI-Vorschau: Play koppelt, Tonart wählbar, auf Takt dehnen
        ctx, page = self.seite()
        try:
            page.click("#ansicht [data-a='looper']"); page.wait_for_selector("#looper", state="visible")
            page.evaluate("""async () => { const S = await import('/tools/heinzpad/ui/state.js'), L = await import('/tools/heinzpad/ui/looper.js'); await S.K.starten(); const c = S.K.kontext(), b = c.createBuffer(1, Math.round(c.sampleRate * 4.4), c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = 0.3 * Math.sin(i / 20);
                L.kiAnbieten({ buf: b, blob: new Blob([]), r: { prompt: 'x', usd: null }, takte: 2, name: 'KI T', text: 'x' }); }""")
            page.wait_for_selector("#lo-ghost", state="visible")
            self.assertIn("lauf", page.get_attribute("#lo-g-play", "class") or "")   # Vorschau läuft nach dem Erzeugen
            page.click("#lo-g-play"); self.assertNotIn("lauf", page.get_attribute("#lo-g-play", "class") or "")
            page.click("#play"); page.wait_for_function("document.getElementById('lo-g-play').classList.contains('lauf')", timeout=4000)   # oberes PLAY startet die KI-Vorschau
            self.assertIn("lauf", page.get_attribute("#mu-play", "class") or "")   # und den Sequencer mit
            page.select_option("#lo-tonart", "D minor"); self.assertIn("D", page.inner_text("#lo-ki-hinweis") + page.inner_text("#lo-tonart"))
            page.click("#lo-dehnen"); self.assertIn("4.00", page.inner_text("#lo-zeit"))   # 4,4 s werden auf 2 Takte = 4 s gedehnt
            self.assertEqual(page.eval_on_selector("#lo-fit [data-n='2']", "e => e.classList.contains('on')"), True)
        finally:
            ctx.close()

    def test_song_kette_anhaengen_und_info(self):   # Etappe D: Ketten-Modus hängt Patterns an Spur 1 an
        ctx, page = self.seite()
        try:
            page.click("#ansicht [data-a='song']"); page.wait_for_selector("#so-pal .so-p")
            page.click("#so-kette")
            page.click("#so-pal .so-p >> nth=0"); page.click("#so-pal .so-p >> nth=0"); page.click("#so-pal .so-p >> nth=1")
            self.assertEqual(page.eval_on_selector_all("#so-innen .so-zeile >> nth=0 >> .so-blk", "e => e.map((x) => x.textContent)"), ["P01", "P01", "P02"])
            self.assertIn("P01\u00D72", page.inner_text("#so-kette-info")); self.assertIn("P02", page.inner_text("#so-kette-info"))
            page.click("#so-kette"); page.click("#so-pal .so-p >> nth=2")   # Modus aus: nichts wird angehängt
            self.assertEqual(page.eval_on_selector_all("#so-innen .so-zeile >> nth=0 >> .so-blk", "e => e.length"), 3)
            # Duplizieren-Dialog erst nach Antippen von DUPLIZIEREN
            page.locator("#so-innen .so-zeile >> nth=0").click(position={"x": 100 + 50 * 2 - 20, "y": 12})
            self.assertTrue(page.is_hidden("#so-dup")); page.click("#so-dup-an"); self.assertTrue(page.is_visible("#so-dup"))
        finally:
            ctx.close()

    def test_song_langdruck_menue_verschieben_oeffnen_zoom(self):   # Etappe F: Lang drücken, Verschieben, Doppeltippen, Zoom
        ctx, page = self.seite()
        try:
            page.click("#ansicht [data-a='song']"); page.wait_for_selector("#so-pal .so-p")
            page.click("#so-kette"); page.click("#so-pal .so-p >> nth=0"); page.click("#so-kette")
            blk = page.locator("#so-innen .so-zeile >> nth=0 >> .so-blk >> nth=0")
            box = blk.bounding_box(); page.mouse.move(box["x"] + 10, box["y"] + 10); page.mouse.down(); page.wait_for_timeout(750); page.mouse.up()
            self.assertTrue(page.is_visible("#so-klon"))   # lang gedrückt: Block gewählt, Menü sichtbar, Info im Status
            self.assertIn("P01", page.inner_text("#msg") if page.query_selector("#msg") else "P01")
            ab = lambda: page.eval_on_selector("#so-innen .so-zeile >> nth=0 >> .so-blk", "e => parseFloat(e.style.left)")
            x0 = ab(); page.click("#so-rechts"); self.assertGreater(ab(), x0); page.click("#so-links"); self.assertEqual(ab(), x0)
            # Zoom: Block wird breiter
            w0 = page.eval_on_selector("#so-innen .so-blk", "e => parseFloat(e.style.width)"); page.click("#so-zoom-plus")
            self.assertGreater(page.eval_on_selector("#so-innen .so-blk", "e => parseFloat(e.style.width)"), w0)
            page.click("#so-zoom-wert"); self.assertEqual(page.inner_text("#so-zoom-wert"), "100%")
            # Doppeltippen öffnet das Pattern im Sequencer
            box = page.locator("#so-innen .so-zeile >> nth=0 >> .so-blk >> nth=0").bounding_box(); page.mouse.click(box["x"] + 10, box["y"] + 10); page.mouse.click(box["x"] + 10, box["y"] + 10)
            page.wait_for_selector("#muster", state="visible")
        finally:
            ctx.close()

    def test_sequencer_schritt_langdruck_velocity(self):   # Etappe F: lange drücken schaltet die Anschlagstärke eines Schritts
        ctx, page = self.seite()
        try:
            page.click(".hp-pad >> nth=0"); page.fill("#ed-name", "Kick")
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000); page.click("#ed-zu")
            page.click("#ansicht [data-a='seq']"); page.wait_for_selector("#mu-spuren .mu-spur")
            sp = "#mu-spuren .mu-spur >> nth=0 >> .mu-s >> nth=3"
            page.click(sp); self.assertEqual(page.get_attribute(sp, "aria-pressed"), "true")
            box = page.locator(sp).bounding_box(); page.mouse.move(box["x"] + 5, box["y"] + 8); page.mouse.down(); page.wait_for_timeout(750); page.mouse.up()
            self.assertEqual(page.get_attribute(sp, "data-v"), "1"); self.assertEqual(page.get_attribute(sp, "aria-pressed"), "true")   # Schritt bleibt gesetzt
        finally:
            ctx.close()

    def test_sequencer_auswahlrahmen_kopieren_schieben_tonhoehe(self):   # Etappe G: Auswahlrahmen, Tonhöhe je Schritt
        ctx, page = self.seite()
        try:
            page.click(".hp-pad >> nth=0"); page.fill("#ed-name", "Kick")
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000); page.click("#ed-zu")
            page.click("#ansicht [data-a='seq']"); page.wait_for_selector("#mu-spuren .mu-spur")
            sp = "#mu-spuren .mu-spur >> nth=0 >> .mu-s >> nth=%d"
            an = lambda: page.evaluate("async () => { const s = (await import('/tools/heinzpad/ui/state.js')).S.set; const t = s.patterns[s.aktiv].spuren[0]; return t ? [t.an.slice(0, 16).map((x) => x ? 1 : 0).join(''), t.ton ? t.ton.slice(0, 16).join(',') : ''] : ['', '']; }")
            page.click(sp % 0); page.click(sp % 2)
            self.assertTrue(page.is_hidden("#mu-wahlzeile")); page.click("#mu-wahl"); self.assertTrue(page.is_visible("#mu-wahlzeile"))
            def ziehen(a, b):
                x0, y0, x1 = page.locator(sp % a).bounding_box(), page.locator(sp % a).bounding_box()["y"] + 8, page.locator(sp % b).bounding_box()
                page.mouse.move(x0["x"] + 4, y0); page.mouse.down(); page.mouse.move(x1["x"] + 4, y0, steps=5); page.mouse.up()
            ziehen(0, 3); self.assertEqual(page.eval_on_selector_all("#mu-spuren .mu-s.wahl", "e => e.length"), 4)
            page.click("#mu-w-kopieren"); ziehen(8, 8); page.click("#mu-w-einfuegen")
            self.assertEqual(an()[0][8:12], "1010")   # kopiert ab Schritt 9
            ziehen(8, 11); page.click("#mu-w-rechts"); self.assertEqual(an()[0][8:13], "01010")   # um einen Schritt verschoben
            ziehen(9, 9); page.click("#mu-w-ton-plus"); page.click("#mu-w-okt-plus")
            self.assertEqual(an()[1].split(",")[9], "13"); self.assertEqual(page.inner_text(sp % 9), "+13")
            ziehen(8, 12); page.click("#mu-w-weg"); self.assertEqual(an()[0][8:13], "00000")
            page.click("#mu-wahl"); self.assertTrue(page.is_hidden("#mu-wahlzeile"))
        finally:
            ctx.close()

    def test_bearbeiten_endet_mit_dem_editor(self):
        ctx, page = self.seite()
        try:
            page.click("#modus [data-m='bearbeiten']"); page.click(".hp-pad >> nth=3"); page.wait_for_selector("#editor:not([hidden])")
            page.click("#ed-zu")   # Fertig
            self.assertEqual(page.evaluate("document.body.dataset.modus"), "spielen")
            self.assertTrue(page.evaluate("document.querySelector(\"#modus [data-m='spielen']\").classList.contains('on')"))
        finally:
            ctx.close()

    def test_pad_aufnahme_im_takt(self):   # Pad-Mikrofon: Start am Taktanfang, genau n Takte, danach Schleife im Takt
        ctx, page = self.seite()
        try:
            page.evaluate("""() => { navigator.mediaDevices.getUserMedia = async () => { const c = new AudioContext(), o = c.createOscillator(), d = c.createMediaStreamDestination(); o.frequency.value = 220; o.connect(d); o.start(); return d.stream; }; }""")
            page.evaluate("async () => { const S = (await import('/tools/heinzpad/ui/state.js')).S; S.set.bpm = 240; S.set.klick = false; }")   # 1 Takt = 1 s
            page.click(".hp-pad >> nth=0"); page.click("#ed-q [data-q='mik']")
            page.click("#ed-mik-takte [data-n='4']")
            page.click("#ed-mik-vor [data-v='2']")
            page.click("#ed-mik"); page.wait_for_timeout(400)
            n = int("".join(c for c in page.inner_text("#ed-mik").split("\u2026")[0] if c.isdigit()))
            self.assertIn(n, (7, 8))   # 2 Takte Einzähler = 8 Schläge, nicht mehr (kein Warten auf den nächsten Taktanfang, wenn nichts läuft)
            for _ in range(80):   # Take für Take: erst wenn der erste Take fertig ist (Text „keep take 1“), behält Tippen ihn
                if "keep take 1" in page.inner_text("#ed-mik"): break
                page.wait_for_timeout(250)
            self.assertIn("keep take 1", page.inner_text("#ed-mik"))
            page.click("#ed-mik")
            for _ in range(80):
                if page.evaluate("async () => { const S = await import('/tools/heinzpad/ui/state.js'); const p = S.pad(0); return !!p.klang && p.modus === 'schleife'; }"): break
                page.wait_for_timeout(250)
            r = page.evaluate("async () => { const S = await import('/tools/heinzpad/ui/state.js'), p = S.pad(0), k = S.S.klaenge.get(p.klang) || S.K.gepuffert(p.klang); return { modus: p.modus, laenge: p.laenge, start: p.start, ende: p.ende, dauer: k ? (k.dauer || k.duration) : -1, id: String(p.klang), n: S.S.klaenge.size }; }")
            self.assertEqual(r["modus"], "schleife"); self.assertEqual(r["laenge"], 16); self.assertEqual(r["start"], 0); self.assertIsNone(r["ende"])
            self.assertAlmostEqual(r["dauer"], 4.0, delta=0.01)   # genau 4 Takte, nicht zugeschnitten
            self.assertEqual(page.get_attribute("#ed-mik-takte [data-n='4']", "class") and "on" in page.get_attribute("#ed-mik-takte [data-n='4']", "class"), True)
            # zweites Pad über den laufenden Loop: wartet auf dessen Anfang und nimmt wieder Take für Take auf
            page.click("#ed-zu") if page.query_selector("#ed-zu") and page.is_visible("#ed-zu") else None
            page.click(".hp-pad >> nth=0"); page.wait_for_timeout(300)   # Loop von Pad 1 starten
            page.click(".hp-pad >> nth=1"); page.click("#ed-q [data-q='mik']"); page.click("#ed-mik")
            warte = False
            for _ in range(40):
                tx = page.inner_text("#ed-mik")
                if "loop to start" in tx: warte = True
                if "keep take 1" in tx: break
                page.wait_for_timeout(250)
            self.assertTrue(warte or "keep take 1" in page.inner_text("#ed-mik"))
            self.assertIn("keep take 1", page.inner_text("#ed-mik")); page.click("#ed-mik")
            for _ in range(80):
                if page.evaluate("async () => { const S = await import('/tools/heinzpad/ui/state.js'); const p = S.pad(1); return !!p.klang && p.modus === 'schleife'; }"): break
                page.wait_for_timeout(250)
            self.assertAlmostEqual(page.evaluate("async () => { const S = await import('/tools/heinzpad/ui/state.js'), p = S.pad(1), k = S.S.klaenge.get(p.klang) || S.K.gepuffert(p.klang); return k ? (k.dauer || k.duration) : -1; }"), 4.0, delta=0.01)
        finally:
            ctx.close()

    def test_sequencer_pads_einspielen(self):   # REC PADS: Pads erscheinen, Antippen im laufenden Muster setzt einen Schritt
        ctx, page = self.seite()
        try:
            page.set_viewport_size({"width": 426, "height": 859})
            page.click(".hp-pad >> nth=0"); page.fill("#ed-name", "Kick")
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000); page.click("#ed-zu")
            page.click("#ansicht [data-a='seq']"); page.wait_for_selector("#mu-spuren .mu-spur")
            self.assertTrue(page.is_hidden("#mu-pads"))
            page.click("#mu-ein"); self.assertEqual(page.eval_on_selector_all("#mu-pads .mu-pd", "e => e.length"), 16)
            page.click("#play")   # Einzähler: 1 Takt (bei 120 BPM 2 s), danach läuft das Muster
            page.wait_for_timeout(4800)
            page.dispatch_event("#mu-pads .mu-pd >> nth=0", "pointerdown", {"bubbles": True, "pointerId": 1})
            page.wait_for_timeout(300)
            self.assertGreaterEqual(page.eval_on_selector_all("#mu-spuren .mu-s.on", "e => e.length"), 1)
            page.click("#mu-ein"); self.assertTrue(page.is_hidden("#mu-pads"))
        finally:
            ctx.close()

    def test_sequencer_hochformat_wischen_blaettert_takte(self):   # Hochformat: waagerecht wischen wechselt 1 Takt ↔ 2 Takt
        ctx, page = self.seite()
        try:
            page.set_viewport_size({"width": 426, "height": 859})
            page.click(".hp-pad >> nth=0"); page.fill("#ed-name", "Kick")
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000); page.click("#ed-zu")
            page.click("#ansicht [data-a='seq']"); page.wait_for_selector("#mu-spuren .mu-spur"); page.click("#mu-bar [data-b='1']") if False else None
            page.click("#mu-takte [data-n='2']") if page.query_selector("#mu-takte [data-n='2']") else page.click("text=2 BARS")
            page.wait_for_selector("#mu-bar button")
            erst = lambda: page.eval_on_selector("#mu-spuren .mu-s", "e => e.dataset.i")
            self.assertEqual(erst(), "0")
            b = page.locator("#mu-spuren .mu-s >> nth=8").bounding_box(); y = b["y"] + 8
            page.mouse.move(b["x"] + 200 if b["x"] + 200 < 420 else 400, y); page.mouse.down(); page.mouse.move(b["x"] - 80, y, steps=5); page.mouse.up()
            self.assertEqual(erst(), "16")   # nach links gewischt: Takt 2
            self.assertEqual(page.eval_on_selector_all("#mu-spuren .mu-s.on", "e => e.length"), 0)   # nichts gemalt
            b = page.locator("#mu-spuren .mu-s >> nth=2").bounding_box(); y = b["y"] + 8
            page.mouse.move(b["x"] - 20 if b["x"] > 100 else 60, y); page.mouse.down(); page.mouse.move(b["x"] + 160, y, steps=5); page.mouse.up()
            self.assertEqual(erst(), "0")
            wisch = """([x0, x1]) => { const el = document.querySelectorAll('#mu-spuren .mu-s')[4], r = el.getBoundingClientRect(), y = r.top + 8;
                const T = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y }), o = (list) => ({ bubbles: true, cancelable: true, touches: list, targetTouches: list, changedTouches: list });
                el.dispatchEvent(new TouchEvent('touchstart', o([T(x0)]))); for (let k = 1; k <= 5; k++) el.dispatchEvent(new TouchEvent('touchmove', o([T(x0 + (x1 - x0) * k / 5)]))); el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [T(x1)] })); }"""
            page.evaluate(wisch, [300, 100]); self.assertEqual(erst(), "16")   # Berührung: nach links gewischt = Takt 2, ohne Schritt zu setzen
            self.assertEqual(page.eval_on_selector_all("#mu-spuren .mu-s.on", "e => e.length"), 0)
            page.evaluate(wisch, [100, 300]); self.assertEqual(erst(), "0")
        finally:
            ctx.close()

    def test_pattern_live_wechsel_snap_und_sofort(self):   # Etappe E: Pattern-Wechsel während des Spielens
        ctx, page = self.seite()
        try:
            page.click("#ansicht [data-a='seq']"); page.wait_for_selector("#muster", state="visible")
            aktiv = lambda: page.evaluate("async () => (await import('/tools/heinzpad/ui/state.js')).S.set.aktiv")
            page.click("#play"); page.wait_for_function("document.getElementById('mu-play').classList.contains('lauf')", timeout=6000)
            page.evaluate("async () => { (await import('/tools/heinzpad/ui/state.js')).S.set.quant = true; }")
            page.select_option("#mu-pat", "1")
            self.assertEqual(aktiv(), 0)   # SNAP an: wartet bis zum Taktende
            for _ in range(30):   # ein Takt bei 120 BPM = 2 s; großzügig warten
                if aktiv() == 1: break
                page.wait_for_timeout(200)
            self.assertEqual(aktiv(), 1)
            page.evaluate("async () => { (await import('/tools/heinzpad/ui/state.js')).S.set.quant = false; }")
            page.select_option("#mu-pat", "2")   # ohne SNAP: sofort (nächster Schritt)
            for _ in range(15):
                if aktiv() == 2: break
                page.wait_for_timeout(200)
            self.assertEqual(aktiv(), 2)
            page.click("#stop")
            page.select_option("#mu-pat", "3"); self.assertEqual(aktiv(), 3)   # steht still: gleich umgeschaltet
        finally:
            ctx.close()

    def test_sequencer_start_haelt_song_an(self):   # Etappe A: es klingt immer nur eine Quelle
        ctx, page = self.seite()
        page.set_viewport_size({"width": 803, "height": 426})
        try:
            page.click("#ansicht [data-a='song']"); page.wait_for_selector("#so-innen .so-zeile")
            page.click("#so-pal .so-p >> nth=0"); page.locator("#so-innen .so-zeile >> nth=0").click(position={"x": 132, "y": 12})
            page.click("#play"); page.wait_for_function("document.getElementById('so-play').classList.contains('lauf')", timeout=6000)
            page.click("#ansicht [data-a='seq']"); page.wait_for_selector("#muster", state="visible")
            page.click("#play"); page.wait_for_function("document.getElementById('mu-play').classList.contains('lauf')", timeout=6000)
            page.click("#ansicht [data-a='song']")
            self.assertFalse(page.eval_on_selector("#so-play", "e => e.classList.contains('lauf')"))
            page.click("#stop")
        finally:
            ctx.close()

    def test_song_mehrfachauswahl_kopieren_wisch_und_beat(self):
        ctx, page = self.seite()
        page.set_viewport_size({"width": 803, "height": 426})
        try:
            page.click("#ansicht [data-a='song']"); page.wait_for_selector("#so-innen .so-zeile")
            z0 = page.locator("#so-innen .so-zeile >> nth=0"); zk = lambda x: z0.click(position={"x": x, "y": 12}); blk = lambda: page.eval_on_selector_all("#so-innen .so-zeile >> nth=0 >> .so-blk", "e => e.length")
            zk(132); zk(172); self.assertEqual(blk(), 2)
            # Wisch (Finger zieht >8 px) setzt nichts
            box = z0.bounding_box(); x0 = box["x"] + 112 + 40 * 9 + 10; y0 = box["y"] + 12
            page.mouse.move(x0, y0); page.mouse.down(); page.mouse.move(x0 + 30, y0 + 2, steps=4); page.mouse.up(); self.assertEqual(blk(), 2)
            # Mehrfachauswahl: beide Blöcke, kopieren, an Takt 6 einfügen
            page.click("#so-multi"); zk(132); self.assertIn("2 blocks", page.inner_text("#so-sel-info"))
            page.click("#so-kopieren"); page.click("#so-einfuegen"); zk(112 + 40 * 5 + 10); self.assertEqual(blk(), 4)
            self.assertEqual(page.eval_on_selector_all("#so-innen .so-zeile >> nth=0 >> .so-blk", "e => e.map((x) => x.style.left)"), ["113px", "153px", "313px", "353px"])
            page.click("#so-blkweg"); self.assertEqual(blk(), 2)   # alle gewählten (die eingefügten) entfernt
            # Brücke: leere Spur 1 bekommt den Beat über die Clip-Länge
            r = page.evaluate("""async () => {
                const So = await import('/tools/heinzpad/ui/song.js'), S = await import('/tools/heinzpad/ui/state.js');
                S.S.set.arr.spuren.forEach((x) => { x.bloecke = []; }); const m = S.S.set.patterns[S.S.set.aktiv]; m.spuren = [{ pad: 0, stumm: false, vol: 1, an: new Array(64).fill(false).map((_, i) => i % 4 === 0) }];
                const d = new Float32Array(44100 * 4).map((_, i) => Math.sin(i / 20) * 0.5);
                const a = await So.clipUebernehmen({ daten: d, rate: 44100, name: 'KI B', ki: true });
                return { a, s1: S.S.set.arr.spuren[0].bloecke.length };
            }""")
            self.assertEqual(r["a"]["beat"], "P01"); self.assertGreaterEqual(r["s1"], 1)
        finally:
            ctx.close()

    def test_song_raster_ansicht(self):
        ctx, page = self.seite()
        page.set_viewport_size({"width": 803, "height": 426})   # Querformat = Arrangement-Studio
        try:
            page.click("#ansicht [data-a='song']"); page.wait_for_selector("#so-innen .so-zeile")
            self.assertEqual(page.eval_on_selector_all("#so-innen .so-zeile", "e => e.length"), 8); self.assertEqual(page.eval_on_selector_all("#so-spuren .so-kopf2", "e => e.length"), 8)
            self.assertTrue(page.is_disabled("#so-play", strict=False)); self.assertIn("pattern or clip", page.inner_text("#so-info"))
            # P01 ist vorgewählt: Takt 1 und 2 in Spur 1, Spur 2 Takt 3
            z0 = page.locator("#so-innen .so-zeile >> nth=0"); zk = lambda x: z0.click(position={"x": x, "y": 12})
            zk(132); zk(172)
            self.assertEqual(page.eval_on_selector_all("#so-innen .so-zeile >> nth=0 >> .so-blk", "e => e.map((x) => x.textContent)"), ["P01", "P01"])
            self.assertTrue(page.is_enabled("#so-play")); self.assertIn("2 bars", page.inner_text("#so-info"))
            # frisch gesetzter Block ist gewählt; Entfernen-Knopf löscht ihn
            self.assertTrue(page.is_visible("#so-klon")); page.click("#so-blkweg")
            self.assertEqual(page.eval_on_selector_all("#so-innen .so-zeile >> nth=0 >> .so-blk", "e => e.length"), 1)
            # N× klonen: Block wählen, 5 Blöcke insgesamt
            zk(132); page.click("#so-dup-an"); page.fill("#so-klon-n", "5"); self.assertIn("5", page.inner_text("#so-klon-go")); page.click("#so-klon-go")
            self.assertEqual(page.eval_on_selector_all("#so-innen .so-zeile >> nth=0 >> .so-blk", "e => e.length"), 5)
            # Startmarke, Umbenennen, Mute, Solo
            page.click("#so-innen .so-lz >> nth=2"); self.assertIn("Play song from bar 3", page.text_content("#so-play"))
            page.click("#so-innen .so-tn >> nth=1"); page.click("#so-spuren .so-kopf2 >> nth=1 >> .so-name"); page.fill("#so-spuren input.so-name", "BASS"); page.keyboard.press("Enter")
            self.assertEqual(page.inner_text("#so-spuren .so-kopf2 >> nth=1 >> .so-name"), "BASS"); self.assertEqual(page.inner_text("#so-innen .so-tn >> nth=1"), "BASS"); page.click("#so-innen .so-tn >> nth=1"); self.assertFalse(page.is_visible("#so-spuren"))   # Schublade wieder zu
            page.click("#so-innen .so-tm >> nth=0"); self.assertEqual(page.get_attribute("#so-innen .so-tm >> nth=0", "aria-pressed"), "true")
            page.click("#so-innen .so-ts >> nth=1"); self.assertEqual(page.get_attribute("#so-innen .so-ts >> nth=1", "aria-pressed"), "true")
            # Pattern P02 im Sequencer-Sinn wählen und in Spur 2 setzen
            page.click("#so-pal .so-p >> nth=1"); page.locator("#so-innen .so-zeile >> nth=1").click(position={"x": 140, "y": 12}); self.assertIn("only audio clips", page.inner_text("#msg"))   # Patterns nur auf Spur 1
            self.assertEqual(page.eval_on_selector_all("#so-innen .so-zeile >> nth=1 >> .so-blk", "e => e.length"), 0)
            page.locator("#so-innen .so-zeile >> nth=0").click(position={"x": 382, "y": 12})
            self.assertEqual(page.eval_on_selector_all("#so-innen .so-zeile >> nth=0 >> .so-blk", "e => e.map((x) => x.textContent)")[-1], "P02")
            # Song abspielen, endet von selbst, Kopf läuft
            page.click("#so-innen .so-tm >> nth=0"); page.click("#so-innen .so-ts >> nth=1"); page.click("#so-innen .so-lz >> nth=0")
            page.click("#play"); page.wait_for_function("document.getElementById('so-play').classList.contains('lauf')", timeout=6000)
            page.wait_for_function("document.getElementById('so-kopf') && !document.getElementById('so-kopf').hidden", timeout=8000)
            page.click("#play"); page.wait_for_function("!document.getElementById('so-play').classList.contains('lauf')", timeout=6000)
            # Leeren (zweimal tippen)
            page.click("#so-leeren"); self.assertEqual(page.eval_on_selector_all("#so-innen .so-blk", "e => e.length"), 6); page.click("#so-leeren"); self.assertEqual(page.eval_on_selector_all("#so-innen .so-blk", "e => e.length"), 0)
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_band_reine_funktionen(self):
        ctx, page = self.seite()
        try:
            r = page.evaluate("""async () => {
                const B = await import('/tools/heinzpad/mod/band.js'), W = await import('/tools/heinzpad/mod/wav.js');
                const sp = B.spitzen(Int16Array.from([0, 16384, 0, -32768]), 2);
                const imp = 5, lat = 3, bloecke = [Int16Array.from([9, 9, 9]), Int16Array.from([9, 9, 9, 1, 2]), Int16Array.from([3, 4, 5, 6, 7, 8])];   // Impuls bei Index 5
                const z = Array.from(B.zuschneiden(bloecke, imp, lat, 4));   // ab Index 8: 1? -> Gesamtfolge 9 9 9 9 9 9 1 2 3 4 5 6 7 8, Index 8 = 3
                const wav = W.wavVonInt16(Int16Array.from([1, -1, 300]), 44100), dv = new DataView(wav.buffer);
                return { sp, z, riff: String.fromCharCode(...wav.slice(0, 4)), rate: dv.getUint32(24, true), bits: dv.getUint16(34, true), len: wav.length, d0: dv.getInt16(44, true), d2: dv.getInt16(48, true) };
            }""")
            self.assertEqual(r["z"], [3, 4, 5, 6]); self.assertEqual((r["riff"], r["rate"], r["bits"], r["len"], r["d0"], r["d2"]), ("RIFF", 44100, 16, 50, 1, 300))
            self.assertEqual(r["sp"][0] < r["sp"][1], True)
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_aufnahme_und_bruecke_ins_raster(self):
        ctx, page = self.seite()
        page.set_viewport_size({"width": 803, "height": 426})   # Querformat = Arrangement-Studio
        try:
            page.evaluate("localStorage.setItem('hp-vorlauf', '0')")
            page.evaluate("""() => { navigator.mediaDevices.getUserMedia = async () => { const c = new AudioContext(), o = c.createOscillator(), d = c.createMediaStreamDestination(); o.frequency.value = 220; o.connect(d); o.start(); return d.stream; }; }""")
            page.click("#ansicht [data-a='song']"); page.wait_for_selector("#so-innen .so-zeile")
            page.click("#so-innen .so-lz >> nth=1")   # Startmarke Takt 2
            page.click("#so-innen .so-tr >> nth=2"); self.assertEqual(page.get_attribute("#so-innen .so-tr >> nth=2", "aria-pressed"), "true")
            self.assertIn("Record track 3 from bar 2", page.text_content("#so-play"))
            page.click("#play")
            page.wait_for_function("document.getElementById('so-info').textContent.includes('Recording track 3')", timeout=9000)
            page.wait_for_timeout(1500); page.click("#play")
            page.wait_for_function("document.querySelectorAll('#so-innen .so-zeile')[2].querySelectorAll('.so-blk').length === 1", timeout=9000)
            self.assertIn("recorded", page.inner_text("#msg"))
            self.assertEqual(page.eval_on_selector("#so-innen .so-zeile >> nth=2 >> .so-blk", "e => e.style.left"), "153px")   # Takt 2 = 40 px + 1
            self.assertEqual(page.get_attribute("#so-innen .so-tr >> nth=2", "aria-pressed"), "false")
            self.assertGreaterEqual(page.eval_on_selector_all("#so-pal .so-cl", "e => e.length"), 1)
            # Brücke: Clip aus dem Looper in die erste freie Spur, Palette
            r = page.evaluate("""async () => {
                const So = await import('/tools/heinzpad/ui/song.js'), S = await import('/tools/heinzpad/ui/state.js');
                const d = new Float32Array(44100 * 4).map((_, i) => Math.sin(i / 20) * 0.5);
                const a = await So.clipUebernehmen({ daten: d, rate: 44100, name: 'KI X', ki: true });
                return { a, spuren: S.S.set.arr.spuren.map((x) => x.bloecke.length), clips: S.S.set.clips.length };
            }""")
            self.assertEqual(r["a"], {"spur": 2, "takt": 2, "beat": None}); self.assertEqual(r["spuren"][1], 1); self.assertEqual(r["clips"], 2)
            page.click("#ansicht [data-a='looper']"); self.assertTrue(page.is_disabled("#lo-t2-song"))
            # Clip löschen (zweimal tippen)
            page.click("#ansicht [data-a='song']"); page.click("#so-pal .so-cl >> nth=1"); page.click("#so-clipweg"); page.click("#so-clipweg")
            page.wait_for_function("document.querySelectorAll('#so-pal .so-cl').length === 1", timeout=4000)
            self.assertEqual(page.eval_on_selector_all("#so-innen .so-zeile >> nth=0 >> .so-blk", "e => e.length"), 0)   # Block des gelöschten Clips ist mit weg
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_spur_stumm_und_pegel(self):
        ctx, page = self.seite()
        try:
            page.click(".hp-pad >> nth=0"); page.fill("#ed-name", "Kick")
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000); page.click("#ed-zu")
            page.click("#ansicht [data-a='seq']"); page.wait_for_selector(".mu-mute")
            self.assertEqual(page.get_attribute(".mu-mute", "aria-pressed"), "false")
            page.click(".mu-mute"); self.assertEqual(page.get_attribute(".mu-mute", "aria-pressed"), "true")
            self.assertTrue(page.evaluate("document.querySelector('.mu-spur').classList.contains('stumm')"))
            page.evaluate("() => { const r = document.querySelector('.mu-pegel'); r.value = 35; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); }")
            page.click("#ansicht [data-a='pads']"); page.click("#ansicht [data-a='seq']"); page.wait_for_selector(".mu-mute")
            self.assertEqual(page.get_attribute(".mu-mute", "aria-pressed"), "true")
            self.assertEqual(page.evaluate("document.querySelector('.mu-pegel').value"), "35")
            r = page.evaluate("""async () => { const M = await import('/tools/heinzpad/mod/set.js'); const m = M.musterBereinigen({ schritte: 16, spuren: [{ pad: 0, vol: 0.4, an: [] }, { pad: 1, vol: 'x', an: [] }, { pad: 2, vol: 7, an: [] }] }); return m.spuren.map((x) => x.vol); }""")
            self.assertEqual(r, [0.4, 1, 1])
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_kopf_panel_play_stop_vu_menue(self):
        ctx, page = self.seite()
        try:
            self.assertTrue(page.is_hidden("#app-header")); self.assertTrue(page.is_hidden("#fuss") if page.query_selector("#fuss") else True)
            self.assertEqual(page.eval_on_selector_all("#vu .hp-vur i", "e => e.length"), 28)
            page.click(".hp-pad >> nth=0"); page.fill("#ed-name", "Kick")
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000); page.click("#ed-zu")
            page.click("#play")
            page.wait_for_function("document.getElementById('takt').classList.contains('lauf') && document.getElementById('play').classList.contains('lauf')", timeout=4000)
            page.click("#stop")
            page.wait_for_function("!document.getElementById('takt').classList.contains('lauf') && !document.getElementById('play').classList.contains('lauf')", timeout=4000)
            page.click(".hp-pad >> nth=0")
            page.wait_for_function("document.querySelectorAll('#vu .hp-vur i.an').length > 0", timeout=4000)
            page.click("#menue-btn"); self.assertTrue(page.is_visible("#menue-zurueck")); self.assertEqual(page.get_attribute("#menue-zurueck", "href"), "/")
            page.click("#menue-lang"); page.wait_for_function("document.documentElement.lang === 'de'", timeout=3000)
            self.assertIn("Hub", page.text_content("#menue-zurueck"))
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_sequencer_unten_nicht_verdeckt(self):
        ctx, page = self.seite()
        try:
            page.click("#ansicht [data-a='seq']"); page.wait_for_timeout(150)
            page.wait_for_timeout(200)
            r = page.evaluate("() => { const f = window.innerHeight; return ['mu-beat','mu-var','mu-hum','mu-fuellen'].map((i) => document.getElementById(i).getBoundingClientRect().bottom <= f + 1); }")
            self.assertEqual(r, [True, True, True, True])
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_ki_steuerung_sequencer(self):
        ctx, page = self.seite()
        try:
            for i, nm in enumerate(["Kick", "Snare"]):
                page.click(".hp-pad >> nth=%d" % i); page.fill("#ed-name", nm)
                page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
                page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000); page.click("#ed-zu")
            page.click("#ansicht [data-a='seq']"); self.ki(page); page.click("#mu-beat")
            n0 = page.eval_on_selector_all(".mu-s.on", "e => e.length")
            page.click(".mu-spur >> nth=0 >> .mu-lock")   # Kick sperren
            self.assertEqual(page.get_attribute(".mu-spur >> nth=0 >> .mu-lock", "aria-pressed"), "true")
            self.ki(page); page.click("#mu-var")
            self.assertTrue(page.is_visible("#mu-ghostbar")); self.assertTrue(page.is_hidden("#mu-ki"))
            self.assertEqual(page.eval_on_selector_all(".mu-spur >> nth=0 >> .mu-s.geist, .mu-spur >> nth=0 >> .mu-s.weg", "e => e.length"), 0)   # gesperrte Spur bleibt
            self.assertGreater(page.eval_on_selector_all(".mu-s.geist, .mu-s.weg", "e => e.length"), 0)
            page.click("#mu-g-nein"); self.assertTrue(page.is_hidden("#mu-ghostbar")); self.assertEqual(page.eval_on_selector_all(".mu-s.on", "e => e.length"), n0)
            self.ki(page); page.click("#mu-var"); page.click("#mu-g-neu"); self.assertTrue(page.is_visible("#mu-ghostbar"))
            page.click("#mu-g-ok"); self.assertTrue(page.is_hidden("#mu-ghostbar")); self.assertEqual(page.eval_on_selector_all(".mu-s.geist, .mu-s.weg", "e => e.length"), 0)
            self.ki(page); page.click("#mu-hum"); self.assertEqual(page.get_attribute("#mu-hum", "aria-pressed"), "true")
            self.ki(page); page.click("#mu-fuellen")   # ohne gewähltes Modell: Hinweis, nichts geht raus
            page.wait_for_function("document.getElementById('msg').textContent.includes('model')", timeout=4000)
            # Lücken füllen mit simuliertem lokalem Ollama
            page.evaluate("localStorage.setItem('heinz_chat_default', JSON.stringify({provider:'ollama', model:'qwen2.5:3b'}))")
            antwort = json.dumps({"ghost_tracks": [{"pad": 1, "pattern": [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0]}, {"pad": 0, "pattern": [1] * 16}]})
            def ollama(route):
                u = route.request.url
                if u.endswith("/api/tags"): return route.fulfill(status=200, content_type="application/json", body=json.dumps({"models": [{"name": "qwen2.5:3b"}]}))
                if u.endswith("/api/ps"): return route.fulfill(status=200, content_type="application/json", body=json.dumps({"models": [{"name": "qwen2.5:3b"}]}))
                if u.endswith("/api/show"): return route.fulfill(status=200, content_type="application/json", body="{}")
                if u.endswith("/api/chat"):
                    b = json.loads(route.request.post_data)
                    if (b.get("options") or {}).get("num_predict") == 1: return route.fulfill(status=200, content_type="application/json", body=json.dumps({"done": True}))
                    self.chatbody = b
                    return route.fulfill(status=200, content_type="application/x-ndjson", body=json.dumps({"message": {"role": "assistant", "content": antwort}, "done": False}) + "\n" + json.dumps({"done": True}) + "\n")
                return route.fulfill(status=200, content_type="application/json", body="{}")
            page.route("**/localhost:11434/**", ollama)
            self.chatbody = None
            self.ki(page); page.click("#mu-fuellen"); page.wait_for_selector("#mu-ghostbar:not([hidden])", timeout=8000)
            user = json.loads([m for m in self.chatbody["messages"] if m["role"] == "user"][-1]["content"])
            self.assertEqual(user["task"], "fill_gaps"); self.assertEqual(user["steps"], 16)
            self.assertTrue(any(x["locked"] for x in user["tracks"]))
            self.assertGreater(page.eval_on_selector_all(".mu-spur >> nth=1 >> .mu-s.geist", "e => e.length"), 0)
            self.assertEqual(page.eval_on_selector_all(".mu-spur >> nth=0 >> .mu-s.geist", "e => e.length"), 0)   # gesperrte Spur ignoriert
            page.click("#mu-g-ok"); self.assertGreater(page.eval_on_selector_all(".mu-s.on", "e => e.length"), n0 - 1)
            self.assertEqual(self.fehler, [])
            self.assertEqual([u for u in self.extern if "localhost:11434" not in u], [])
        finally:
            ctx.close()

    def test_passende_begleitung_und_fusszeile(self):
        ctx, page = self.seite()
        try:
            page.click("#ansicht [data-a='looper']"); self.assertTrue(page.is_hidden("#modus"))
            page.click("#ansicht [data-a='pads']"); self.assertTrue(page.is_visible("#modus"))
            page.click(".hp-pad >> nth=0"); page.click("#ed-q [data-q='ki']")
            page.click("#ki-passend"); page.wait_for_function("document.getElementById('msg').textContent.includes('model')", timeout=4000)
            page.evaluate("localStorage.setItem('heinz_chat_default', JSON.stringify({provider:'ollama', model:'qwen2.5:3b'}))")
            def ollama(route):
                u = route.request.url
                if u.endswith("/api/chat"):
                    b = json.loads(route.request.post_data)
                    if (b.get("options") or {}).get("num_predict") == 1: return route.fulfill(status=200, content_type="application/json", body=json.dumps({"done": True}))
                    self.prompt = [m for m in b["messages"] if m["role"] == "user"][-1]["content"]
                    return route.fulfill(status=200, content_type="application/x-ndjson", body=json.dumps({"message": {"role": "assistant", "content": "Warm walking bass loop"}, "done": False}) + "\n" + json.dumps({"done": True}) + "\n")
                return route.fulfill(status=200, content_type="application/json", body=json.dumps({"models": [{"name": "qwen2.5:3b"}]}) if u.endswith("/api/tags") else "{}")
            page.route("**/localhost:11434/**", ollama)
            page.click("#ki-passend"); page.wait_for_function("document.getElementById('cl-text').value.includes('Warm walking')", timeout=8000)
            self.assertIn("120 BPM", self.prompt); self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_synth_kit_und_bass(self):
        ctx, page = self.seite()
        try:
            r = page.evaluate("""async () => {
                const SY = await import('/tools/heinzpad/mod/synth.js');
                const zcr = (d) => { let z = 0; for (let i = 1; i < d.length; i++) if ((d[i - 1] < 0) !== (d[i] < 0)) z++; return z / (d.length / 44100); };
                const peak = (d) => { let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); return m; };
                const kit = await SY.drumKit('808'), bass = await SY.bassBank('pluck', 36), sub = await SY.bassBank('sub', 36);
                const f0 = (d) => { const n = 20000; let best = 0, bl = 0; for (let l = 200; l < 1200; l++) { let s = 0; for (let i = 2000; i < 2000 + n; i += 2) s += d[i] * d[i + l]; if (s > best) { best = s; bl = l; } } return 44100 / bl; };
                return { namen: kit.map((k) => k.name), peaks: kit.map((k) => peak(k.daten)), kickZ: zcr(kit[0].daten.subarray(0, 8000)), hatZ: zcr(kit[2].daten), bassN: bass.map((b) => b.name), c2: f0(sub[0].daten), g2: f0(sub[7].daten), nan: kit.concat(bass).some((k) => k.daten.some((x) => Number.isNaN(x))) };
            }""")
            self.assertEqual(r["namen"], ["Kick", "Snare", "Hat", "Open", "Clap", "Tom", "Stick", "Crash"])
            self.assertTrue(all(p > 0.8 for p in r["peaks"]), r["peaks"]); self.assertFalse(r["nan"])
            self.assertLess(r["kickZ"], 300); self.assertGreater(r["hatZ"], 3000)
            self.assertEqual(r["bassN"][0], "C2"); self.assertEqual(r["bassN"][11], "B2")
            self.assertAlmostEqual(r["c2"], 65.4, delta=3); self.assertAlmostEqual(r["g2"], 98.0, delta=4)
            page.click(".hp-pad >> nth=0"); page.click("#ed-q [data-q='synth']"); page.click("#sy-kit-go")
            page.wait_for_function("document.querySelectorAll('.hp-pad:not(.leer)').length === 8", timeout=40000)
            page.click("#ed-zu") if page.is_visible("#editor") else None
            page.click(".hp-pad >> nth=9"); page.click("#ed-q [data-q='synth']"); page.click("#sy-bass-go")   # nur 8 Tasten frei: weicht auf Bank B aus
            page.wait_for_function("document.querySelector('#banken .on').textContent.trim() === 'B'", timeout=40000)
            self.assertEqual(page.eval_on_selector_all("#grid .hp-pad:not(.leer)", "e => e.length"), 12)
            page.click("#ansicht [data-a='seq']"); page.click("#banken button >> nth=0"); self.ki(page); page.click("#mu-beat")
            self.assertGreaterEqual(page.eval_on_selector_all(".mu-s.on", "e => e.length"), 4)   # „Beat füllen“ erkennt Kick, Snare, Hat
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_slice_und_reiter_ohne_scrollen(self):
        ctx, page = self.seite()
        try:
            page.click(".hp-pad >> nth=0")
            self.assertTrue(page.is_visible("#ed-tabs")); self.assertTrue(page.is_hidden("#fuss"))
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000)
            for tab in ("1", "2", "3"):
                page.click("#ed-tabs [data-t='%s']" % tab)
                self.assertTrue(page.evaluate("document.documentElement.scrollHeight <= window.innerHeight + 1"), "Reiter " + tab)
            page.click("#ed-tabs [data-t='2']")
            page.select_option("#ed-slice-n", "4"); page.click("#ed-slice")
            page.click("#ed-zu")
            self.assertEqual(page.eval_on_selector_all(".hp-pad:not(.leer)", "e => e.length"), 4)
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_transportleiste_tap_kontext_und_kategorien(self):
        ctx, page = self.seite()
        try:
            self.assertEqual(page.get_attribute("html", "translate"), "no")
            self.assertEqual(page.input_value("#bpm-wert"), "120")
            page.click("#bpm-plus"); self.assertEqual(page.input_value("#bpm-wert"), "121")
            page.click("#bpm-minus"); page.click("#bpm-minus"); self.assertEqual(page.input_value("#bpm-wert"), "119")
            for _ in range(4):
                page.dispatch_event("#tap", "pointerdown"); page.wait_for_timeout(300)
            bpm = float(page.input_value("#bpm-wert")); self.assertTrue(150 <= bpm <= 240, bpm)   # 300 ms Abstand = rund 200 BPM, deutlich weg vom Ausgangswert 119   # Messwert hängt von der Last des Prüfrechners ab (Genauigkeit: Handytest)
            page.click(".hp-pad >> nth=0")
            self.assertEqual(page.eval_on_selector_all("#ed-farben button", "e => e.length"), 4)
            page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
            page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000)
            page.click("#ed-zu")
            self.assertTrue(page.is_visible("#kontext")); self.assertTrue(page.is_disabled("#k-mute"))
            page.dispatch_event(".hp-pad >> nth=0", "pointerdown"); page.dispatch_event(".hp-pad >> nth=0", "pointerup")
            page.wait_for_function("!document.getElementById('k-mute').disabled", timeout=3000)
            page.click("#k-mute")
            page.wait_for_function("document.querySelector('.hp-pad').classList.contains('stumm')", timeout=3000)
            page.click("#k-edit"); self.assertTrue(page.is_visible("#editor")); self.assertEqual(page.inner_text("#pad-badge"), "1")
            page.click("#ed-zu")
            page.fill("#bpm-wert", "97.5"); page.dispatch_event("#bpm-wert", "change"); self.assertEqual(page.input_value("#bpm-wert"), "97.5")
            page.click("#snap"); self.assertEqual(page.get_attribute("#snap", "aria-pressed"), "true")
            page.click("#ansicht [data-a='seq']"); self.assertTrue(page.is_hidden("#modus")); self.assertTrue(page.is_visible("#takt")); self.assertTrue(page.is_visible("#play"))
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_takt_geber_und_raster(self):
        ctx, page = self.seite()
        try:
            self.assertEqual(page.eval_on_selector_all("#set-raster option", "o => o.length"), 5)
            page.click("#menue-btn")
            page.select_option("#set-raster", "4")
            page.click("#menue-zu")
            page.click("#takt")
            page.wait_for_function("document.getElementById('takt').classList.contains('lauf') && document.querySelectorAll('#takt .hp-dots i.on').length === 1", timeout=4000)
            page.click("#takt")
            page.wait_for_function("!document.getElementById('takt').classList.contains('lauf') && !document.querySelector('#takt .hp-dots i.on')", timeout=4000)
            page.wait_for_timeout(1500)
            page.reload(); page.wait_for_function("window.__heinzpadReady === true", timeout=8000)
            self.assertEqual(page.input_value("#set-raster"), "4")
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_sets_export_import_und_bpm(self):
        ctx, page = self.seite()
        try:
            page.click("#menue-btn")
            page.fill("#set-name", "Regen"); page.fill("#set-bpm", "90"); page.dispatch_event("#set-bpm", "change"); page.check("#set-quant")
            page.click("#set-neu")
            page.wait_for_function("document.getElementById('set-wahl').options.length === 2", timeout=4000)
            page.select_option("#set-wahl", label="Regen")
            page.wait_for_function("document.getElementById('set-bpm').value === '90'", timeout=4000)
            self.assertTrue(page.is_checked("#set-quant"))
            with page.expect_download() as d:
                page.click("#set-exp")
            data = json.load(open(d.value.path(), encoding="utf-8"))
            self.assertEqual((data["format"], data["version"], data["set"]["name"], data["set"]["bpm"]), ("heinzpad-set", 1, "Regen", 90))
            page.set_input_files("#set-imp-datei", {"name": "falsch.json", "mimeType": "application/json", "buffer": b'{"a":1}'})
            page.wait_for_function("document.getElementById('msg').textContent.includes('not a heinzPAD set')", timeout=4000)
            page.set_input_files("#set-imp-datei", {"name": "ok.json", "mimeType": "application/json", "buffer": json.dumps(data).encode()})
            page.wait_for_function("document.getElementById('set-wahl').options.length === 3", timeout=4000)
            self.assertEqual(self.fehler, [])
            self.assertEqual(self.extern, [])
        finally:
            ctx.close()

    def test_ki_klang_ohne_online_und_ohne_schluessel(self):
        ctx, page = self.seite()
        try:
            page.click(".hp-pad >> nth=0")
            page.click("#ed-q [data-q='ki']")
            page.wait_for_function("document.getElementById('cl-go').disabled && document.getElementById('cl-preis').textContent.includes('0.04')", timeout=4000)
            self.assertTrue(page.is_disabled("#cl-go"))
            self.assertIn("Online is off", page.inner_text("#cl-status"))
            self.assertIn("0.04", page.inner_text("#cl-preis"))
            self.assertEqual(self.extern, [])
        finally:
            ctx.close()

    def test_latenz_feld_und_ohne_mikrofon(self):
        ctx, page = self.seite()
        try:
            page.click("#menue-btn")
            page.fill("#lat-ms", "85"); page.dispatch_event("#lat-ms", "change")
            page.reload(); page.wait_for_function("window.__heinzpadGeladen === true", timeout=8000)
            self.assertEqual(page.input_value("#lat-ms"), "85")
            page.click("#menue-btn")
            page.evaluate("() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('x')); }")
            page.click("#lat-messen")
            page.wait_for_function("document.getElementById('lat-status').textContent.includes('microphone')", timeout=6000)
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_schleife_zweites_tippen_stoppt(self):   # Befund Handytest 16:26
        for teil, quant in (({}, False), ({"fadeOut": 5000}, False), ({"laenge": 4}, True)):
            ctx, page = self.seite()
            try:
                page.click(".hp-pad >> nth=0")
                page.evaluate("""async () => { const f = %s; const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('ed-datei'); i.files = dt.files; i.dispatchEvent(new Event('change')); }""" % self.WAV)
                page.wait_for_function("document.getElementById('ed-klang').textContent.includes('ping')", timeout=8000)
                page.click("#ed-modus [data-m='schleife']"); page.click("#ed-zu"); page.click("#modus [data-m='spielen']")
                page.evaluate("async (a) => { const s = await import('/tools/heinzpad/ui/state.js'); s.padSetzen(0, a.teil); s.S.set.quant = a.q; s.sichern(); }", {"teil": teil, "q": quant})
                page.wait_for_timeout(300)
                page.dispatch_event(".hp-pad >> nth=0", "pointerdown"); page.dispatch_event(".hp-pad >> nth=0", "pointerup")
                page.wait_for_function("document.querySelector('.hp-pad').classList.contains('an')", timeout=4000)
                page.dispatch_event(".hp-pad >> nth=0", "pointerdown"); page.dispatch_event(".hp-pad >> nth=0", "pointerup")
                page.wait_for_function("!document.querySelector('.hp-pad').classList.contains('an')", timeout=1500)
                self.assertEqual(self.fehler, [])
            finally:
                ctx.close()

    def test_bpm_gedrueckt_halten_wiederholt(self):
        ctx, page = self.seite()
        try:
            page.dispatch_event("#bpm-plus", "pointerdown")
            self.assertGreaterEqual(float(page.input_value("#bpm-wert")), 121)   # unter Last kann die Wiederholung schon begonnen haben
            page.wait_for_timeout(1300)
            page.dispatch_event("#bpm-plus", "pointerup")
            gehalten = int(page.input_value("#bpm-wert")); self.assertGreater(gehalten, 125, gehalten)
            page.wait_for_timeout(400); self.assertEqual(int(page.input_value("#bpm-wert")), gehalten)   # nach dem Loslassen Ruhe
            page.dispatch_event("#bpm-minus", "pointerdown"); page.dispatch_event("#bpm-minus", "pointerup")
            self.assertEqual(int(page.input_value("#bpm-wert")), gehalten - 1)
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_scrollen_loest_nichts_aus(self):   # Befund Handytest 16:13: Scrollversuch über den Tasten öffnete den Editor
        ctx, page = self.seite()
        try:
            page.dispatch_event(".hp-pad >> nth=0", "pointerdown")   # Berühren allein (ohne Loslassen) öffnet nichts
            self.assertTrue(page.is_hidden("#editor"))
            page.dispatch_event(".hp-pad >> nth=0", "pointercancel")   # Browser übernimmt das Scrollen
            self.assertTrue(page.is_hidden("#editor"))
            self.assertEqual(page.eval_on_selector(".hp-pad", "e => getComputedStyle(e).touchAction"), "pan-y")   # leere Taste: Seite scrollt darüber
            page.click(".hp-pad >> nth=0")   # echtes Antippen öffnet
            self.assertTrue(page.is_visible("#editor"))
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_ki_vorlagen(self):
        ctx, page = self.seite()
        try:
            page.click(".hp-pad >> nth=0"); page.click("#ed-q [data-q='ki']")
            self.assertEqual(page.eval_on_selector_all("#ki-chips .hp-chip", "o => o.length"), 20)
            self.assertEqual(page.locator("#ki-modus").count(), 0)   # kein totes Umwandeln mehr
            self.assertNotIn("Hammond", page.inner_text("#ki-chips")); self.assertNotIn("->", page.inner_text("#ki-chips"))
            page.select_option("#cl-tonart", "A minor"); page.click("#ki-chips [data-id='back_walking_bass']")
            txt = page.input_value("#cl-text"); self.assertIn("in A minor", txt); self.assertIn("120 BPM", txt); self.assertNotIn("{", txt)
            self.assertTrue(page.is_checked("#cl-ohne"))
            page.click("#ki-chips [data-id='drum_rock_blues']"); self.assertIn("120 BPM", page.input_value("#cl-text"))
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()

    def test_ki_klang_simuliert(self):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803}, has_touch=True)
        ctx.add_init_script("localStorage.setItem('heinz_online','true');localStorage.setItem('heinz_keys', JSON.stringify({google:'TESTKEY'}))")
        page_calls = []
        wav = """(()=>{const sr=8000,n=sr/4,b=new Uint8Array(44+n*2),v=new DataView(b.buffer),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};
            w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
            for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.sin(i/6)*9000,true);let s='';b.forEach(x=>s+=String.fromCharCode(x));return btoa(s);})()"""
        ctx_, page = self.seite("en", ctx)
        try:
            b64 = page.evaluate(wav)
            def antwort(route):
                page_calls.append(route.request.post_data)
                route.fulfill(status=200, content_type="application/json", body=json.dumps({"steps": [{"type": "model_output", "content": [{"type": "audio", "data": b64}, {"type": "text", "text": "ok"}]}]}))
            page.route("**/v1beta/interactions", antwort)
            page.click(".hp-pad >> nth=0")
            page.click("#ed-q [data-q='ki']")
            page.wait_for_function("!document.getElementById('cl-go').disabled", timeout=4000)
            page.fill("#cl-text", "soft rain")
            page.click("#cl-go")
            try:
                page.wait_for_function("document.getElementById('cl-status').textContent.includes('AI-generated')", timeout=8000)
            except Exception:
                self.fail("Status: " + page.inner_text("#cl-status") + " | Fehler: " + str(self.fehler))
            self.assertEqual(len(page_calls), 1)
            body = json.loads(page_calls[0])
            self.assertEqual(body["model"], "lyria-3-clip-preview")
            self.assertIn("soft rain", json.dumps(body["input"]))
            self.assertIn("no vocals", json.dumps(body["input"]).lower())
            self.assertIn("AI-generated · lyria-3-clip-preview", page.inner_text("#ed-klang"))
            page.click("#ed-zu")
            self.assertIn("KI", page.inner_text(".hp-pad >> nth=0"))
            self.assertEqual(self.fehler, [])
        finally:
            ctx.close()


if __name__ == "__main__":
    unittest.main()
