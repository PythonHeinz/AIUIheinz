#!/usr/bin/env python3
"""ReHeinz Stufe 1 (tools/reheinz/): Datenmodell (Node), Drum-Synthese (OfflineAudioContext im Browser), Oberfläche und Takt (Playwright, Pixel-Viewport 426 x 803).
Chromium im Container hat keinen Lautsprecher: geprüft werden Logik, geplante Zeiten und gerenderte Kurven, nicht der Klang am Ohr und nicht die Gleichmäßigkeit
des Zeitgebers auf dem Handy (das steht in docs/HANDYTEST.md, Abschnitt RH)."""
import json, os, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
URL = "/tools/reheinz/index.html"

JS_TEST = r"""
import { klemmeBpm, schrittSekunden, leeresMuster, bereinigen, tapBpm, hoerbar, umschalten, SPUREN, SCHRITTE, KITS } from '%s/tools/reheinz/mod/muster.js';
const ok = (c, m) => { if (!c) { console.error('FEHLER: ' + m); process.exit(1); } };
ok(klemmeBpm(30) === 60 && klemmeBpm(500) === 180 && klemmeBpm('x') === 120 && klemmeBpm(120.04) === 120 && klemmeBpm(97.26) === 97.3, 'klemmeBpm');
ok(schrittSekunden(120) === 0.125 && Math.abs(schrittSekunden(60) - 0.25) < 1e-9 && Math.abs(schrittSekunden(180) - 1 / 12) < 1e-9, 'schrittSekunden');
const m = leeresMuster();
ok(SPUREN.length === 6 && SCHRITTE === 16 && KITS.join() === '808,909', 'Konstanten');
ok(SPUREN.every((n) => m.spuren[n].an.length === 16 && m.spuren[n].an.every((x) => x === 0) && m.spuren[n].vol === 80), 'leer');
for (const muell of [null, undefined, 'x', 5, [], { spuren: 5 }, { spuren: { kick: 'x' } }]) { const b = bereinigen(muell); ok(b.bpm === 120 && b.kit === '808' && b.spuren.kick.an.length === 16, 'Müll ' + JSON.stringify(muell)); }
const b = bereinigen({ bpm: 200, kit: '909', spuren: { kick: { an: [1, 0, 'x', 1], vol: 150, stumm: true, solo: 'ja' }, snare: { an: new Array(40).fill(1), vol: -5 } } });
ok(b.bpm === 180 && b.kit === '909' && b.spuren.kick.an.join('') === '1011' + '0'.repeat(12) && b.spuren.kick.vol === 100 && b.spuren.kick.stumm === true && b.spuren.kick.solo === false, 'bereinigen kick ' + JSON.stringify(b.spuren.kick));
ok(b.spuren.snare.an.length === 16 && b.spuren.snare.vol === 0, 'bereinigen snare');
ok(bereinigen(bereinigen(b)).spuren.kick.an.join('') === b.spuren.kick.an.join(''), 'idempotent');
ok(tapBpm([0]) === null && tapBpm([]) === null && tapBpm('x') === null, 'tap zu wenig');
ok(tapBpm([0, 500, 1000, 1500]) === 120 && tapBpm([0, 1000]) === 60 && tapBpm([0, 250]) === 180 && tapBpm([0, 100]) === 180 && tapBpm([0, 1900]) === 60, 'tap Werte');
ok(tapBpm([0, 500, 1000, 5000, 5400, 5800]) === 150, 'tap Pause beginnt neu ' + tapBpm([0, 500, 1000, 5000, 5400, 5800]));
let h = hoerbar(m); ok(SPUREN.every((n) => h[n]), 'alle hörbar');
m.spuren.kick.stumm = true; h = hoerbar(m); ok(!h.kick && h.snare, 'stumm');
m.spuren.snare.solo = true; h = hoerbar(m); ok(h.snare && !h.kick && !h.hatc, 'solo schlägt stumm');
ok(umschalten(m, 'clap', 3) === 1 && m.spuren.clap.an[3] === 1 && umschalten(m, 'clap', 3) === 0 && umschalten(m, 'clap', 99) === 0 && umschalten(m, 'nix', 0) === 0, 'umschalten');
""" % ROOT.replace("\\", "/")


@unittest.skipUnless(NODE, "node fehlt")
class Rechnen(unittest.TestCase):
    def test_muster_js(self):
        p = os.path.join(ROOT, "tests", "_reheinz_tmp.mjs")
        with open(p, "w", encoding="utf-8") as f:
            f.write(JS_TEST)
        try:
            r = subprocess.run([NODE, p], capture_output=True, text=True)
        finally:
            os.remove(p)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class Seite(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def seite(self, lang="en", vor=None):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803}, has_touch=False, color_scheme="dark")
        ctx.add_init_script("localStorage.setItem('heinz_settings', JSON.stringify({lang:'%s'}));" % lang)
        if vor:
            ctx.add_init_script(vor)
        page = ctx.new_page()
        self.fehler = []
        self.anfragen = []
        page.on("pageerror", lambda e: self.fehler.append(str(e)))
        page.on("console", lambda m: self.fehler.append(m.text) if m.type == "error" else None)
        page.on("request", lambda r: self.anfragen.append(r.url))
        page.goto(self.server.base + URL)
        page.wait_for_selector("html[data-reheinz=ready]")
        return page

    def stimmen(self, page, spur=None):
        return page.evaluate("(s) => HeinzReheinz.klang.protokoll.filter((x) => !s || x.spur === s).map((x) => x.t)", spur)

    def test_aufbau_ohne_scrollen_und_ohne_netz(self):
        page = self.seite()
        self.assertEqual(page.locator(".rh-spur").count(), 6)
        self.assertEqual(page.locator(".rh-step").count(), 96)
        self.assertEqual(page.locator("#nummern span").count(), 16)
        dim = page.evaluate("({sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth, bh: document.body.scrollHeight})")
        self.assertLessEqual(dim["sh"], dim["ih"], "Hauptansicht scrollt senkrecht: %s" % dim)
        self.assertLessEqual(dim["sw"], dim["iw"], "Hauptansicht scrollt seitlich: %s" % dim)
        # alles liegt im Bild
        for sel in ("#play", "#tap", "#bpm", "#kit", "#leeren", ".rh-spur:last-child .rh-steps"):
            box = page.locator(sel).first.bounding_box()
            self.assertLessEqual(box["y"] + box["height"], 803, sel)
            self.assertLessEqual(box["x"] + box["width"], 426.5, sel)
        # flache Taster, keine Pillen: Radius höchstens 6 px
        for sel in (".rh-taste", ".rh-step", ".rh-name"):
            rad = page.evaluate("(s) => parseFloat(getComputedStyle(document.querySelector(s)).borderTopLeftRadius)", sel)
            self.assertLessEqual(rad, 6, sel)
        self.assertEqual(page.evaluate("getComputedStyle(document.querySelector('.rh-knob')).touchAction"), "none")
        # gesetzter Schritt ist sichtbar gefüllt (auch in den vorderen Vierergruppen)
        page.locator(".rh-spur[data-s=kick] .rh-step").nth(0).click()
        self.assertEqual(page.evaluate("getComputedStyle(document.querySelector('.rh-spur[data-s=kick] .rh-step')).backgroundColor"), "rgb(255, 176, 32)")
        page.locator(".rh-spur[data-s=kick] .rh-step").nth(0).click()
        self.assertEqual(page.evaluate("getComputedStyle(document.querySelector('#bpm')).touchAction"), "none")
        # nichts geht nach außen
        fremd = [u for u in self.anfragen if not u.startswith(self.server.base) and not u.startswith("data:") and not u.startswith("blob:")]
        self.assertEqual(fremd, [])
        self.assertEqual(self.fehler, [])
        # ohne Berührung kein Kontext und der Hinweis steht da
        self.assertEqual(page.evaluate("HeinzReheinz.klang.zustand()"), "aus")
        self.assertIn("PLAY", page.locator("#hinweis").inner_text())

    def test_link_zum_pruefstand(self):
        page = self.seite("de")
        a = page.locator("#pslink")
        self.assertEqual(a.inner_text().lower(), "prüfstand")
        self.assertEqual(a.get_attribute("href"), "pruefstand.html")
        box = a.bounding_box()
        self.assertLessEqual(box["y"] + box["height"], 803)
        a.click()
        page.wait_for_selector("html[data-ps=ready]")
        self.assertTrue(page.url.endswith("/tools/reheinz/pruefstand.html"))

    def test_schritte_setzen_und_sichern(self):
        page = self.seite()
        st = page.locator(".rh-spur[data-s=snare] .rh-step")
        st.nth(4).click(); st.nth(12).click()
        self.assertEqual(st.nth(4).get_attribute("aria-pressed"), "true")
        self.assertEqual(page.evaluate("HeinzReheinz.muster.spuren.snare.an.join('')"), "0000100000001000")
        st.nth(4).click()
        self.assertEqual(st.nth(4).get_attribute("aria-pressed"), "false")
        page.wait_for_timeout(400)
        page.reload(); page.wait_for_selector("html[data-reheinz=ready]")
        self.assertEqual(page.evaluate("HeinzReheinz.muster.spuren.snare.an.join('')"), "0000000000001000")
        self.assertEqual(page.locator(".rh-spur[data-s=snare] .rh-step").nth(12).get_attribute("aria-pressed"), "true")

    def test_takt_zeiten_bei_60_120_180(self):
        for bpm, abstand in ((120, 0.125), (60, 0.25), (180, 1 / 12)):
            page = self.seite()
            for i in range(16):
                page.locator(".rh-spur[data-s=hatc] .rh-step").nth(i).click()
            page.evaluate("(b) => HeinzReheinz.setzeBpm(b)", bpm)
            page.click("#play")
            page.wait_for_function("HeinzReheinz.klang.protokoll.length >= 12", timeout=15000)
            zeiten = self.stimmen(page, "hatc")
            diffs = [round(b - a, 5) for a, b in zip(zeiten, zeiten[1:])]
            self.assertTrue(diffs and all(abs(d - abstand) < 0.0005 for d in diffs), "bei %s BPM: %s" % (bpm, diffs))
            self.assertEqual(page.evaluate("HeinzReheinz.takt.art()"), "worker", "Taktgeber läuft im Worker")
            self.assertIn("Worker", page.locator("#info").inner_text())
            page.context.close()

    def test_vorlauf_und_kein_doppelter_schritt(self):
        page = self.seite()
        for i in (0, 4, 8, 12):
            page.locator(".rh-spur[data-s=kick] .rh-step").nth(i).click()
        page.click("#play")
        page.wait_for_function("HeinzReheinz.klang.protokoll.length >= 6", timeout=15000)
        z = self.stimmen(page, "kick")
        self.assertEqual(len(z), len(set(z)), "kein Schritt zweimal geplant")
        self.assertTrue(all(abs((b - a) - 0.5) < 0.0005 for a, b in zip(z, z[1:])), z)
        # Vorlauf höchstens 100 ms plus ein Taktschritt: nichts liegt weiter als das in der Zukunft
        voraus = page.evaluate("(() => { const c = HeinzReheinz.klang.kontext(); return Math.max(...HeinzReheinz.klang.protokoll.map((x) => x.t)) - c.currentTime; })()")
        self.assertLess(voraus, 0.7)   # ein Kick liegt höchstens eine Viertel (0,5 s) voraus, weil Schritte ohne Treffer nichts planen

    def test_stumm_solo_kit_und_stopp(self):
        page = self.seite()
        for sp in ("kick", "snare"):
            for i in range(0, 16, 2):
                page.locator(".rh-spur[data-s=%s] .rh-step" % sp).nth(i).click()
        page.click(".rh-spur[data-s=kick] .m")
        self.assertEqual(page.locator(".rh-spur[data-s=kick] .m").get_attribute("aria-pressed"), "true")
        page.click("#play")
        page.wait_for_function("HeinzReheinz.klang.protokoll.length >= 8", timeout=15000)
        spuren = set(page.evaluate("HeinzReheinz.klang.protokoll.map((x) => x.spur)"))
        self.assertEqual(spuren, {"snare"}, "stumme Spur klingt nicht")
        page.click("#play")   # stopp
        self.assertEqual(page.locator("#play").get_attribute("aria-pressed"), "false")
        self.assertFalse(page.evaluate("HeinzReheinz.takt.laeuft()"))
        n = page.evaluate("HeinzReheinz.klang.protokoll.length")
        page.wait_for_timeout(500)
        self.assertEqual(page.evaluate("HeinzReheinz.klang.protokoll.length"), n, "nach dem Stopp wird nichts mehr geplant")
        # Solo gewinnt gegen Stumm
        page.click(".rh-spur[data-s=kick] .m"); page.click(".rh-spur[data-s=kick] .s")
        page.evaluate("HeinzReheinz.klang.protokoll.length = 0")
        page.click("#play")
        page.wait_for_function("HeinzReheinz.klang.protokoll.length >= 6", timeout=15000)
        self.assertEqual(set(page.evaluate("HeinzReheinz.klang.protokoll.map((x) => x.spur)")), {"kick"})
        page.click("#play")
        # Kit
        page.click("#kit [data-k='909']")
        page.evaluate("HeinzReheinz.klang.protokoll.length = 0")
        page.click("#play")
        page.wait_for_function("HeinzReheinz.klang.protokoll.length >= 2", timeout=15000)
        self.assertEqual(set(page.evaluate("HeinzReheinz.klang.protokoll.map((x) => x.kit)")), {"909"})
        page.click("#play")

    def test_playhead_und_leds_folgen_dem_ton(self):
        page = self.seite()
        page.locator(".rh-spur[data-s=kick] .rh-step").nth(0).click()
        page.click("#play")
        page.wait_for_function("document.querySelectorAll('.rh-step.jetzt').length > 0", timeout=15000)
        self.assertEqual(page.locator("#nummern .jetzt").count(), 1)
        self.assertEqual(page.locator(".rh-step.jetzt").count(), 6, "ein Schritt je Spur ist markiert")
        gesehen = set()
        for _ in range(40):
            gesehen.add(page.evaluate("[...document.querySelectorAll('#nummern span')].findIndex((e) => e.classList.contains('jetzt'))"))
            page.wait_for_timeout(60)
        self.assertGreater(len(gesehen), 8, "der Playhead läuft weiter: %s" % sorted(gesehen))
        page.click("#play")
        self.assertEqual(page.locator(".jetzt").count(), 0, "nach dem Stopp keine Markierung")

    def test_tap_und_bpm_regler(self):
        page = self.seite()
        page.evaluate("window.__t = 1000; performance.now = () => window.__t")   # feste Zeitpunkte: der Test hängt nicht an der Last des Rechners
        for _ in range(4):
            page.dispatch_event("#tap", "pointerdown")
            page.evaluate("window.__t += 500")
        bpm = page.evaluate("HeinzReheinz.muster.bpm")
        self.assertEqual(bpm, 120.0)
        self.assertEqual(page.locator("#bpm-wert").inner_text(), "%.1f" % bpm)
        page.click("#bpm-plus"); page.click("#bpm-plus")
        self.assertAlmostEqual(page.evaluate("HeinzReheinz.muster.bpm"), round(bpm + 0.2, 1), places=1)
        # vertikal ziehen: nach oben schneller, nach unten langsamer, Grenzen halten
        page.evaluate("HeinzReheinz.setzeBpm(100)")
        b = page.locator("#bpm").bounding_box()
        x, y = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
        page.mouse.move(x, y); page.mouse.down()
        for i in range(1, 31):
            page.mouse.move(x, y - i * 4)
        page.mouse.up()
        oben = page.evaluate("HeinzReheinz.muster.bpm")
        self.assertGreater(oben, 105, oben)
        page.mouse.move(x, y); page.mouse.down()
        for i in range(1, 80):
            page.mouse.move(x, y + i * 6)
        page.mouse.up()
        self.assertEqual(page.evaluate("HeinzReheinz.muster.bpm"), 60.0, "untere Grenze")
        # Doppeltipp: Standardwert 120
        page.mouse.click(x, y); page.mouse.click(x, y)
        self.assertEqual(page.evaluate("HeinzReheinz.muster.bpm"), 120.0)
        # Kreisbewegung ohne vertikale Differenz ändert nichts
        page.mouse.move(x - 20, y); page.mouse.down(); page.mouse.move(x + 20, y); page.mouse.up()
        self.assertEqual(page.evaluate("HeinzReheinz.muster.bpm"), 120.0)

    def test_lautstaerkeregler_je_spur(self):
        page = self.seite()
        k = page.locator(".rh-spur[data-s=snare] .rh-knob").bounding_box()
        x, y = k["x"] + k["width"] / 2, k["y"] + k["height"] / 2
        page.mouse.move(x, y); page.mouse.down()
        for i in range(1, 25):
            page.mouse.move(x, y + i * 5)
        page.mouse.up()
        self.assertLess(page.evaluate("HeinzReheinz.muster.spuren.snare.vol"), 80)
        self.assertEqual(page.evaluate("HeinzReheinz.muster.spuren.kick.vol"), 80, "andere Spuren bleiben")
        page.mouse.click(x, y); page.mouse.click(x, y)
        self.assertEqual(page.evaluate("HeinzReheinz.muster.spuren.snare.vol"), 80, "Doppeltipp setzt Standard")

    def test_hintergrund_stoppt_und_spielt_nicht_von_allein_weiter(self):
        page = self.seite()
        page.locator(".rh-spur[data-s=kick] .rh-step").nth(0).click()
        page.click("#play")
        page.wait_for_function("HeinzReheinz.klang.protokoll.length >= 1", timeout=15000)
        page.evaluate("Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'))")
        self.assertFalse(page.evaluate("HeinzReheinz.takt.laeuft()"))
        self.assertEqual(page.locator("#play").get_attribute("aria-pressed"), "false")
        page.evaluate("Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange'))")
        n = page.evaluate("HeinzReheinz.klang.protokoll.length")
        page.wait_for_timeout(500)
        self.assertFalse(page.evaluate("HeinzReheinz.takt.laeuft()"), "kein automatisches Weiterspielen")
        self.assertEqual(page.evaluate("HeinzReheinz.klang.protokoll.length"), n)
        self.assertIn("PLAY", page.locator("#hinweis").inner_text())
        page.click("#play")
        self.assertTrue(page.evaluate("HeinzReheinz.takt.laeuft()"), "PLAY startet wieder")

    def test_spurname_spielt_den_klang_und_startet_den_ton(self):
        page = self.seite()
        page.dispatch_event(".rh-spur[data-s=clap] .rh-name", "pointerdown")
        page.wait_for_function("HeinzReheinz.klang.zustand() === 'running'", timeout=15000)
        self.assertEqual(page.evaluate("HeinzReheinz.klang.protokoll.map((x) => x.spur)"), ["clap"])
        self.assertEqual(page.locator("#hinweis").inner_text(), "", "Hinweis verschwindet, wenn der Ton läuft")

    def test_leeren_braucht_zweiten_tipp(self):
        page = self.seite()
        page.locator(".rh-spur[data-s=rim] .rh-step").nth(2).click()
        page.click("#leeren")
        self.assertEqual(page.evaluate("HeinzReheinz.muster.spuren.rim.an[2]"), 1)
        page.click("#leeren")
        self.assertEqual(page.evaluate("HeinzReheinz.muster.spuren.rim.an[2]"), 0)

    def test_texte_en_und_de_vollstaendig(self):
        for lang, erwartet in (("en", "OPEN HAT"), ("de", "HAT AUF")):
            page = self.seite(lang)
            self.assertIn(erwartet, page.locator(".rh-spur[data-s=hato] .rh-name").inner_text())
            leer = page.evaluate("[...document.querySelectorAll('[data-i]')].filter((e) => !e.textContent.trim() || e.textContent === e.dataset.i && e.dataset.i.length > 4).map((e) => e.dataset.i)")
            self.assertEqual(leer, [], lang)
            self.assertEqual(page.evaluate("[...document.querySelectorAll('.rh-step')].filter((e) => e.textContent.trim()).length"), 0, "Schritte tragen keinen Text")
            ohne = page.evaluate("[...document.querySelectorAll('button, [role=slider]')].filter((e) => !e.textContent.trim() && !e.getAttribute('aria-label')).length")
            self.assertEqual(ohne, 0, "Bedienelemente ohne Beschriftung: " + lang)
            page.context.close()
        page = self.seite("en")
        page.click("#lang-btn")
        self.assertIn("HAT ZU", page.locator(".rh-spur[data-s=hatc] .rh-name").inner_text())
        self.assertEqual(page.evaluate("document.documentElement.lang"), "de")

    def test_tool_json_und_hub(self):
        with open(os.path.join(ROOT, "tools", "reheinz", "tool.json"), encoding="utf-8") as f:
            d = json.load(f)
        self.assertEqual(d["id"], "reheinz")
        self.assertEqual(d["entry"], "tools/reheinz/index.html")
        self.assertIn(d["status"], ("placeholder", "beta", "ready"))
        for k in ("name", "desc"):
            self.assertTrue(d[k]["en"] and d[k]["de"])
        self.assertTrue(os.path.exists(os.path.join(ROOT, d["entry"])))
        # Abhängigkeiten von lib/ klein halten und nennen (Beschluss: später als eigene App portierbar)
        src = ""
        for dp, _, fn in os.walk(os.path.join(ROOT, "tools", "reheinz")):
            for f in fn:
                if f.endswith((".js", ".html", ".css")):
                    with open(os.path.join(dp, f), encoding="utf-8") as fh:
                        src += fh.read()
        import re
        gebraucht = set(re.findall(r"/?(lib/[\w./-]+\.(?:js|css))", src))
        self.assertEqual(sorted(gebraucht - set(d.get("deps", []))), [], "Abhängigkeiten von lib/ stehen in tool.json (deps)")


class Pruefstand(unittest.TestCase):
    """Stufe 0: der Prüfstand misst Takt und Kodierer. Im Container nur die Logik; die Werte, die zählen, kommen vom Pixel 9 Pro (docs/HANDYTEST.md, RH0)."""

    @classmethod
    def setUpClass(cls):
        cls.server = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def test_takt_messung_und_bericht(self):
        page = self.browser.new_page(viewport={"width": 426, "height": 803})
        fehler = []
        page.on("pageerror", lambda e: fehler.append(str(e)))
        page.goto(self.server.base + "/tools/reheinz/pruefstand.html?ms=800")
        page.wait_for_selector("html[data-ps=ready]")
        r = page.evaluate("(async () => { const P = window.HeinzReheinzPruefstand; return [await P.messeTakt('worker', 800, false), await P.messeTakt('haupt', 800, true)]; })()")
        self.assertEqual(r[0]["art"], "worker")
        self.assertEqual(r[1]["art"], "haupt")
        for x in r:
            self.assertGreater(x["n"], 15)
            self.assertTrue(10 < x["median"] < 60, x)
        page.click("#ps-takt")
        page.wait_for_function("document.querySelector('#ps-bericht').textContent.split('Hauptthread').length > 2 && document.querySelector('#ps-bericht').textContent.includes('Worker unter Last')", timeout=20000)
        self.assertEqual(fehler, [])
        st = page.evaluate("window.HeinzReheinzPruefstand.statistik([1, 2, 3, 4, 100])")
        self.assertEqual((st["n"], st["median"], st["max"], st["ueber50"]), (5, 3, 100, 1))

    def test_kodierer_pruefung(self):
        page = self.browser.new_page(viewport={"width": 426, "height": 803})
        page.goto(self.server.base + "/tools/reheinz/pruefstand.html")
        page.wait_for_selector("html[data-ps=ready]")
        r = page.evaluate("window.HeinzReheinzPruefstand.pruefeKodierer(1)")
        self.assertIn("MediaRecorder", r["bericht"][0])
        self.assertIn("WebCodecs", r["bericht"][1])
        self.assertIn("Quelle: 1 s", r["bericht"][2])
        for a in r["aufnahmen"]:
            if "fehler" not in a:
                self.assertGreater(a["bytes"], 500, a)   # die Aufnahme enthält Daten; ob sie am Ohr stimmt, prüft der Handytest


class Klang(unittest.TestCase):
    """Synthese im OfflineAudioContext: jede Stimme beider Kits ist hörbar, endlich, begrenzt und die Kits unterscheiden sich."""

    @classmethod
    def setUpClass(cls):
        cls.server = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def test_alle_stimmen_beider_kits(self):
        page = self.browser.new_page()
        page.goto(self.server.base + URL)
        page.wait_for_selector("html[data-reheinz=ready]")
        res = page.evaluate("""async () => {
            const D = await import('/tools/reheinz/mod/drums.js');
            const out = {};
            for (const kit of ['808', '909']) for (const spur of ['kick', 'snare', 'hatc', 'hato', 'clap', 'rim']) {
                const c = new OfflineAudioContext(1, 44100, 44100);
                const g = c.createGain(); g.connect(c.destination);
                D.spiele(c, g, kit, spur, 0.01, 1);
                const b = await c.startRendering(); const d = b.getChannelData(0);
                let pk = 0, rms = 0, ende = 0;
                for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (!Number.isFinite(a)) { pk = Infinity; break; } pk = Math.max(pk, a); rms += d[i] * d[i]; if (a > 0.003) ende = i; }
                out[kit + '/' + spur] = { pk, rms: Math.sqrt(rms / d.length), ende: ende / 44100, probe: Array.from(d.slice(500, 520)) };
            }
            return out;
        }""")
        for k, v in res.items():
            self.assertTrue(0.05 < v["pk"] < 4, "%s Spitze %s" % (k, v["pk"]))
            self.assertLess(v["ende"], 0.95, "%s klingt aus" % k)
        for spur in ("kick", "snare", "hatc", "hato", "clap", "rim"):
            self.assertNotEqual(res["808/" + spur]["probe"], res["909/" + spur]["probe"], "Kits unterscheiden sich: " + spur)
        self.assertGreater(res["808/hato"]["ende"], res["808/hatc"]["ende"] + 0.1, "offene Hat länger als geschlossene")
        self.assertGreater(res["808/kick"]["ende"], res["909/kick"]["ende"], "808-Kick länger")

    def test_gleiche_stimme_klingt_gleich(self):
        page = self.browser.new_page()
        page.goto(self.server.base + URL)
        page.wait_for_selector("html[data-reheinz=ready]")
        gleich = page.evaluate("""async () => {
            const D = await import('/tools/reheinz/mod/drums.js');
            const r = async () => { const c = new OfflineAudioContext(1, 8000, 44100); D.spiele(c, c.destination, '909', 'snare', 0, 1); return Array.from((await c.startRendering()).getChannelData(0)); };
            const a = await r(), b = await r();
            return a.length === b.length && a.every((x, i) => x === b[i]);
        }""")
        self.assertTrue(gleich)


if __name__ == "__main__":
    unittest.main()
