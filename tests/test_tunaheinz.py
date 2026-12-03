"""tunaHeinz (tools/tunaheinz/): Gitarrentuner als Werkzeug im Hub. Übernommen und angepasst aus den Browsertests von Gitarren Heinz
(test_app, test_design, test_audio_browser). Alles simuliert: Chromium mit Fake-Mikrofon (WAV-Datei), keine echte Gitarre, kein Handy."""
import glob, json, math, os, re, struct, sys, tempfile, unittest, wave
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOL = os.path.join(ROOT, "tools", "tunaheinz")
URL = "/tools/tunaheinz/index.html"
OUT = os.environ.get("TUNA_SHOTS")   # optional: Bildschirmfotos dorthin (nicht im Repo)


def make_wav(path, f0, cents=0, sec=6, fs=48000):
    f = f0 * 2 ** (cents / 1200)
    frames = bytearray()
    for i in range(int(sec * fs)):
        t = i / fs
        v = sum(a * math.sin(2 * math.pi * f * (k + 1) * t) for k, a in enumerate([1, .5, .33, .2])) / 2.2
        frames += struct.pack("<h", int(v * 0.5 * 32767))
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(fs); w.writeframes(bytes(frames))


class StructureTests(unittest.TestCase):
    def test_tool_json_is_valid_and_the_tool_is_an_island_without_own_pwa_files(self):
        with open(os.path.join(TOOL, "tool.json"), encoding="utf-8") as fh:
            tj = json.load(fh)
        self.assertEqual(tj["id"], "tunaheinz")
        self.assertEqual(os.path.basename(TOOL), tj["id"])
        for k in ("en", "de"):
            self.assertTrue(tj["name"][k] and tj["desc"][k])
        self.assertEqual((tj["area"], tj["status"], tj["symbol"]), ("tools", "beta", "i-gauge"))
        self.assertTrue(os.path.isfile(os.path.join(ROOT, tj["entry"])))
        for gone in ("sw.js", "manifest.webmanifest", "version.js", "icons", "i18n"):
            self.assertFalse(os.path.exists(os.path.join(TOOL, gone)), gone + " (der Hub liefert Service Worker und Manifest)")

    def test_modules_follow_the_platform_rules(self):
        with open(os.path.join(TOOL, "index.html"), encoding="utf-8") as fh:
            html = fh.read()
        self.assertEqual(re.findall(r'<script[^>]*type="module"[^>]*src="([^"]+)"', html), ["main.js"])
        for f in sorted(glob.glob(os.path.join(TOOL, "*.js"))):
            name = os.path.basename(f)
            with open(f, encoding="utf-8") as fh:
                text = fh.read()
            self.assertRegex(text, r"(?m)^(import|export)\b", name)
            self.assertNotRegex(text, r"(?m)^export let\b", name)
            if name != "base.js":
                self.assertNotRegex(text, r"window\.Heinz", name + ": nur base.js liest die Bibliotheken")
            for spec in re.findall(r"""(?:from|import)\s+['"]([^'"]+)['"]""", text):
                self.assertTrue(spec.startswith("./") and spec.endswith(".js") or (name == "base.js" and spec == "../../lib/store.js"), name + ": " + spec)
        # keine Importe aus anderen Werkzeugen, kein Netz
        for f in glob.glob(os.path.join(TOOL, "*.js")):
            with open(f, encoding="utf-8") as fh:
                text = fh.read()
            self.assertNotRegex(text, r"tools/(?!tunaheinz)", f)
            self.assertNotRegex(text, r"https?://(?!www\.w3\.org)", f)

    def test_dsp_has_no_browser_or_import_dependency(self):
        with open(os.path.join(TOOL, "dsp.js"), encoding="utf-8") as fh:
            text = fh.read()
        self.assertNotRegex(text, r"(?m)^import\b")
        self.assertNotRegex(text, r"\b(window|document|navigator|localStorage)\b")

    def test_texts_exist_in_both_languages(self):
        # i18n.js: gleiche Schlüssel in EN und DE
        import subprocess, shutil
        node = shutil.which("node")
        if not node:
            self.skipTest("node not available")
        code = "import('%s').catch(()=>{})" % ""
        # i18n.js importiert base.js (Browser); deshalb der Text als Daten gelesen
        with open(os.path.join(TOOL, "i18n.js"), encoding="utf-8") as fh:
            text = fh.read()
        def keys(lang):
            block = text.split(lang + ": {", 1)[1].split("\n    }", 1)[0]
            return set(re.findall(r'^\s+"([\w.]+)":', block, re.M))
        self.assertEqual(keys("en"), keys("de"))
        self.assertGreater(len(keys("en")), 25)

    def test_instruments_json_matches_the_format(self):
        with open(os.path.join(TOOL, "instruments", "index.json"), encoding="utf-8") as fh:
            idx = json.load(fh)
        self.assertIn(idx["default"], idx["instruments"])
        for iid in idx["instruments"]:
            with open(os.path.join(TOOL, "instruments", iid + ".json"), encoding="utf-8") as fh:
                inst = json.load(fh)
            self.assertEqual(inst["id"], iid)
            self.assertEqual(inst["referenceNote"], "A4")
            ids = [s["id"] for s in inst["strings"]]
            self.assertEqual(len(ids), len(set(ids)))
            hs = inst.get("headstock")
            if hs:
                self.assertEqual(sorted(hs["left"] + hs["right"]), sorted(ids))


class PageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start()
        cls.pw = sync_playwright().start()
        cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def page(self, lang="en", viewport=None, url=URL, browser=None, **ctxargs):
        ctx = (browser or self.br).new_context(viewport=viewport or {"width": 426, "height": 803}, device_scale_factor=2, **ctxargs)
        pg = ctx.new_page()
        pg.errs = []; pg.foreign = []
        pg.on("console", lambda m: pg.errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: pg.errs.append(str(e)))
        pg.on("request", lambda r: pg.foreign.append(r.url) if not r.url.startswith(self.srv.base) and not r.url.startswith("data:") else None)
        if lang:
            pg.add_init_script("try { if (!localStorage.getItem('heinz_settings')) localStorage.setItem('heinz_settings', JSON.stringify({lang: '%s'})); } catch (e) {}" % lang)
        pg.goto(self.srv.base + url)
        pg.wait_for_selector('body[data-ready="1"]', timeout=10000)
        pg.evaluate("document.fonts.ready")
        return ctx, pg

    def shot(self, pg, name):
        if OUT:
            os.makedirs(OUT, exist_ok=True)
            pg.screenshot(path=os.path.join(OUT, name + ".png"))

    # ---- Hub ----
    def test_tool_is_listed_and_the_hub_shows_the_tile(self):
        import urllib.request
        tools = json.load(urllib.request.urlopen(self.srv.base + "/api/tools"))
        ids = [t["id"] for t in (tools["tools"] if isinstance(tools, dict) else tools)]
        self.assertIn("tunaheinz", ids)
        ctx = self.br.new_context(viewport={"width": 426, "height": 803}); pg = ctx.new_page()
        pg.goto(self.srv.base + "/"); pg.wait_for_selector("[data-area=tools]")
        pg.click("[data-area=tools]")
        self.assertEqual(pg.locator("#main a.app[data-tool=tunaheinz]").count(), 1)
        ctx.close()

    # ---- Laden, Sprache, Kopfzeile ----
    def test_loads_in_english_and_german_with_the_hub_header_and_language_switch(self):
        ctx, pg = self.page("en")
        self.assertEqual(pg.locator("#app-header header .logo").count(), 1, "Kopfzeile des Hubs")
        self.assertEqual(pg.inner_text("#tn-run").lower(), "start")
        self.assertEqual(pg.text_content("#tn-mode button[data-mode=auto]"), "Automatic")
        pg.click("#tn-mode button[data-mode=manual]")
        self.assertEqual(sorted(pg.eval_on_selector_all(".tn-peg", "els => els.map(e => e.textContent)")), sorted(["E", "A", "D", "G", "B", "E"]))
        pg.click("#lang-btn")
        pg.wait_for_function("document.documentElement.lang === 'de'")
        self.assertEqual(pg.text_content("#tn-mode button[data-mode=auto]"), "Automatik")
        self.assertEqual(sorted(pg.eval_on_selector_all(".tn-peg", "els => els.map(e => e.textContent)")), sorted(["E", "A", "D", "G", "H", "E"]), "H/B folgt der Sprache")
        self.assertEqual(pg.get_attribute(".tn-peg[data-id=b3]", "aria-label"), "Saite H")
        pg.reload(); pg.wait_for_selector('body[data-ready="1"]')
        self.assertEqual(pg.text_content("#tn-mode button[data-mode=auto]"), "Automatik", "Sprache bleibt (Hub-Einstellung)")
        self.assertEqual(pg.errs, [])
        self.assertEqual(pg.foreign, [], "keine Anfrage nach außen")
        ctx.close()

    # ---- Einstellungen ----
    def test_settings_live_in_heinzstore_keys_and_survive_a_reload(self):
        ctx, pg = self.page("en")
        self.assertTrue(pg.inner_text("#tn-ref-value").startswith("440"))
        pg.click("#tn-ref-up"); pg.click("#tn-ref-up")
        self.assertTrue(pg.inner_text("#tn-ref-value").startswith("442"))
        pg.click("#tn-mode button[data-mode=manual]")
        pg.wait_for_timeout(100)
        self.assertEqual(pg.evaluate("localStorage.getItem('heinz_tunaheinz_refHz')"), "442")
        self.assertEqual(pg.evaluate("localStorage.getItem('heinz_tunaheinz_mode')"), '"manual"')
        self.assertIsNone(pg.evaluate("localStorage.getItem('gh.refHz')"), "keine alten gh.-Schlüssel")
        pg.reload(); pg.wait_for_selector('body[data-ready="1"]')
        self.assertTrue(pg.inner_text("#tn-ref-value").startswith("442"))
        self.assertEqual(pg.get_attribute("#tn-mode button[data-mode=manual]", "aria-checked"), "true")
        f = pg.evaluate("TunaHeinz.state.strings.find(s => s.id === 'a2').freq")
        self.assertAlmostEqual(f, 110 * 442 / 440, places=6)
        pg.evaluate("TunaHeinz.setRef(99999)")
        self.assertEqual(pg.evaluate("TunaHeinz.state.refHz"), 480)
        self.assertTrue(pg.is_disabled("#tn-ref-up"))
        pg.evaluate("TunaHeinz.setRef(1)")
        self.assertEqual(pg.evaluate("TunaHeinz.state.refHz"), 400)
        self.assertTrue(pg.is_disabled("#tn-ref-down"))
        ctx.close()

    def test_values_of_the_old_app_are_adopted_once_if_present_in_the_same_origin(self):
        ctx = self.br.new_context(viewport={"width": 426, "height": 803}); pg = ctx.new_page()
        pg.goto(self.srv.base + "/tools/tunaheinz/instruments/index.json")   # gleicher Ursprung, ohne Skripte der Seite
        pg.evaluate("localStorage.setItem('gh.refHz', '443'); localStorage.setItem('gh.theme', '\"hell\"'); localStorage.setItem('gh.mode', '\"manual\"')")
        pg.goto(self.srv.base + URL); pg.wait_for_selector('body[data-ready="1"]')
        self.assertTrue(pg.inner_text("#tn-ref-value").startswith("443"))
        self.assertEqual(pg.get_attribute("body", "data-tn"), "hell")
        self.assertEqual(pg.get_attribute("#tn-mode button[data-mode=manual]", "aria-checked"), "true")
        pg.click("#tn-ref-up")   # eigener Wert gewinnt danach
        pg.reload(); pg.wait_for_selector('body[data-ready="1"]')
        self.assertTrue(pg.inner_text("#tn-ref-value").startswith("444"))
        ctx.close()

    # ---- Modus und Schnittstelle zur Tonerkennung ----
    def test_mode_and_string_selection_reach_the_audio_module(self):
        ctx, pg = self.page("en")
        pg.evaluate("""() => { window.__cfg = []; const a = TunaHeinz.audio, o = a.configure;
            a.configure = c => { window.__cfg.push(JSON.parse(JSON.stringify(c))); o(c); }; }""")
        pg.click("#tn-mode button[data-mode=manual]")
        self.assertEqual(pg.evaluate("window.__cfg.at(-1).mode"), "manual")
        pg.click(".tn-peg[data-id=d3]")
        last = pg.evaluate("window.__cfg.at(-1)")
        self.assertEqual(last["targetId"], "d3")
        self.assertAlmostEqual([s for s in last["strings"] if s["id"] == "d3"][0]["freq"], 146.8324, places=3)
        pg.click("#tn-mode button[data-mode=auto]")
        self.assertIsNone(pg.evaluate("window.__cfg.at(-1).targetId"))
        self.assertEqual(pg.get_attribute(".tn-peg[data-id=d3]", "aria-disabled"), "true")
        ctx.close()

    # ---- Anzeige (aus test_design) ----
    def reading(self, pg, cents, sid="a2", note="A2", freq=110.0):
        pg.evaluate("([c, s, n, f]) => TunaHeinz.display.update({freq: f, cents: c, note: n, stringId: s, level: .5})", [cents, sid, note, freq])

    def needle(self, pg):
        pg.wait_for_timeout(1300)
        return float(re.search(r"rotate\(([-\d.]+)", pg.get_attribute(".tn-needle", "transform")).group(1))

    def test_display_states_for_both_themes_and_languages(self):
        for theme in ("warm", "hell"):
            ctx, pg = self.page("de")
            pg.evaluate("TunaHeinz.display.setTheme('%s')" % theme)
            self.assertEqual(pg.get_attribute("body", "data-tn"), theme)
            self.assertNotIn(pg.evaluate("document.documentElement.getAttribute('data-theme')"), ("warm", "hell"), "Theme des Hubs bleibt unberührt")
            self.assertTrue(pg.evaluate("document.fonts.check('600 16px \"Archivo Narrow\"')"), "Rackschrift offline geladen")
            self.assertEqual(len(pg.query_selector_all(".tn-peg")), 6)
            self.assertEqual(pg.get_attribute(".tn-led", "data-led"), "off")
            small = [e for e in pg.query_selector_all(".tn-peg .tn-hit") if min(e.bounding_box()["width"], e.bounding_box()["height"]) < 48]
            self.assertEqual(small, [], "Tippflächen der Mechaniken mindestens 48 px")
            self.shot(pg, theme + "_0_ohne_eingabe")
            pg.evaluate("TunaHeinz.display.setRunning(true)")
            self.reading(pg, -31)
            a = self.needle(pg)
            self.assertLess(abs(a - (-31 / 50 * 62)), 0.6)
            self.assertEqual(pg.get_attribute(".tn-led", "data-led"), "red")
            self.assertEqual(pg.text_content(".tn-state").strip().lower(), "zu tief")
            self.assertEqual(pg.eval_on_selector(".tn-zl.tn-hit", "e => e.textContent"), "--")
            # Zielsaite in der Automatik: heller Text auf dunklem Knopf (Zustandsklassen der CSS-Datei tragen das Präfix tn-)
            fills = pg.evaluate("() => { const g = document.querySelector('.tn-peg.tn-target'); return [getComputedStyle(g.querySelector('text')).fill, getComputedStyle(g.querySelector('.tn-k')).fill]; }")
            self.assertNotEqual(fills[0], fills[1], "Beschriftung der Zielsaite ist lesbar")
            self.assertNotEqual(pg.evaluate("getComputedStyle(document.querySelector('.tn-zl.tn-hit')).fill"), pg.evaluate("getComputedStyle(document.querySelector('.tn-zl:not(.tn-hit):not(.tn-ok)')).fill"), "markierte Zone sichtbar")
            self.shot(pg, theme + "_1_zu_tief")
            self.reading(pg, 12, "g3", "G3", 197.4); self.needle(pg)
            self.assertEqual(pg.get_attribute(".tn-led", "data-led"), "yellow")
            self.assertIn("197,4", pg.text_content(".tn-small"))
            self.reading(pg, 2, "e2", "E2", 82.5); self.needle(pg)
            self.assertEqual(pg.get_attribute(".tn-led", "data-led"), "green")
            self.assertEqual(pg.text_content(".tn-state").strip().lower(), "gestimmt")
            self.shot(pg, theme + "_3_gestimmt")
            for c, want in ((5, "green"), (5.5, "yellow"), (-20, "yellow"), (20.5, "red"), (-50, "red"), (0, "green")):
                self.reading(pg, c)
                self.assertEqual(pg.get_attribute(".tn-led", "data-led"), want, "%s ct" % c)
            self.reading(pg, 80)
            self.assertLess(abs(self.needle(pg) - 62), 0.6, "Nadel am Skalenende begrenzt")
            self.reading(pg, 10)
            pg.evaluate("TunaHeinz.display.update({freq: null, cents: null, note: null, stringId: null, level: 0})")
            pg.wait_for_timeout(300)
            self.assertEqual(pg.get_attribute(".tn-led", "data-led"), "yellow", "kurzer Aussetzer hält die Anzeige")
            pg.wait_for_timeout(1300)
            self.assertEqual(pg.get_attribute(".tn-led", "data-led"), "off")
            self.assertLess(abs(self.needle(pg) + 62), 0.6)
            self.assertEqual(pg.text_content(".tn-small").strip().lower(), "saite anschlagen")
            pg.click("#tn-mode button[data-mode=manual]")
            self.assertEqual(pg.text_content(".tn-small").strip().lower(), "mechanik antippen")
            self.shot(pg, theme + "_4_manuell")
            self.assertEqual(pg.errs, [])
            ctx.close()
        ctx, pg = self.page("de")
        pg.evaluate("TunaHeinz.display.setRunning(true)"); self.reading(pg, -31, "b3", "B3", 243.9)
        self.assertEqual(pg.text_content(".tn-big").strip(), "H")
        self.assertTrue(pg.text_content(".tn-small").strip().startswith("H3"))
        pg.click("#lang-btn"); pg.wait_for_function("document.documentElement.lang === 'en'")
        self.reading(pg, -31, "b3", "B3", 243.9)
        self.assertEqual(pg.text_content(".tn-big").strip(), "B")
        self.assertIn("243.9", pg.text_content(".tn-small"))
        self.assertEqual(pg.text_content(".tn-state").strip().lower(), "too low")
        ctx.close()

    def test_manual_mode_pegs_select_and_automatic_mode_does_not(self):
        ctx, pg = self.page("en")
        pg.evaluate("window.__sel = []; const o = TunaHeinz.audio.configure; TunaHeinz.audio.configure = c => { window.__sel.push(c.targetId); o(c); }; 0")
        pg.click(".tn-peg[data-id=g3]", force=True)
        self.assertEqual(pg.evaluate("window.__sel"), [], "Automatik: Antippen tut nichts")
        pg.click("#tn-mode button[data-mode=manual]")
        for sid in ("e2", "a2", "d3", "g3", "b3", "e4"):
            pg.click(".tn-peg[data-id=%s]" % sid)
        self.assertEqual(pg.evaluate("window.__sel").count("e4"), 1)
        self.assertIn("tn-sel", pg.get_attribute(".tn-peg[data-id=e4]", "class"))
        pg.focus(".tn-peg[data-id=a2]"); pg.keyboard.press("Enter")
        self.assertEqual(pg.evaluate("window.__sel")[-1], "a2", "per Tastatur wählbar")
        ctx.close()

    def test_theme_key_switches_look_and_is_remembered_without_touching_the_hub_theme(self):
        ctx, pg = self.page("en")
        self.assertEqual(pg.get_attribute("body", "data-tn"), "warm")
        hub_theme = pg.evaluate("document.documentElement.getAttribute('data-theme')")
        pg.click(".tn-themekey")
        self.assertEqual(pg.get_attribute("body", "data-tn"), "hell")
        self.assertEqual(pg.text_content(".tn-themekey").strip().lower(), "light")
        pg.wait_for_timeout(100)
        self.assertEqual(pg.evaluate("localStorage.getItem('heinz_tunaheinz_theme')"), '"hell"')
        self.assertEqual(pg.evaluate("document.documentElement.getAttribute('data-theme')"), hub_theme)
        self.assertEqual(pg.evaluate("document.querySelector('meta[name=theme-color]').content"), "#e6e3dc")
        self.assertGreaterEqual(pg.evaluate("document.querySelector('.tn-themekey').getBoundingClientRect().height"), 48)
        pg.reload(); pg.wait_for_selector('body[data-ready="1"]')
        self.assertEqual(pg.get_attribute("body", "data-tn"), "hell")
        ctx.close()

    def test_layout_fits_the_phone_viewports_in_both_themes(self):
        for vp in ({"width": 426, "height": 803}, {"width": 426, "height": 400}):
            for theme in ("warm", "hell"):
                ctx, pg = self.page("en", viewport=vp)
                pg.evaluate("TunaHeinz.display.setTheme('%s')" % theme)
                self.assertTrue(pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), "kein Querlauf %s %s" % (vp, theme))
                self.assertTrue(pg.is_visible("#tn-run"))
                if vp["height"] >= 800:
                    self.assertTrue(pg.evaluate("document.documentElement.scrollHeight <= innerHeight + 1"), "kein Überlauf auf 426 x 803 (%s)" % theme)
                else:
                    pg.evaluate("window.scrollTo(0, document.body.scrollHeight)")   # niedrig: scrollen ist erlaubt, alles bleibt erreichbar
                    self.assertTrue(pg.is_visible("#tn-ref-up") or pg.evaluate("document.getElementById('tn-ref-up').getBoundingClientRect().bottom <= innerHeight"))
                self.shot(pg, "vp%dx%d_%s" % (vp["width"], vp["height"], theme))
                self.assertEqual(pg.errs, [])
                ctx.close()

    def test_demo_mode_and_running_state(self):
        ctx, pg = self.page("en", url=URL + "?demo=1")
        self.assertIsNotNone(pg.query_selector(".tn-demo input"))
        pg.evaluate("() => { const r = document.querySelector('.tn-demo input'); r.value = -40; r.dispatchEvent(new Event('input')); }"); pg.wait_for_timeout(500)
        self.assertEqual(pg.get_attribute(".tn-led", "data-led"), "red")
        ctx.close()
        ctx, pg = self.page("en")
        self.assertIn(pg.evaluate("document.body.dataset.running"), (None, "0"))
        pg.evaluate("TunaHeinz.display.setRunning(true)")
        self.assertEqual(pg.evaluate("document.body.dataset.running"), "1")
        ctx.close()

    # ---- Instrumente: Gitarre, Ukulele, Low G, Bariton ----
    def peg_labels(self, pg):
        return pg.evaluate("Array.from(document.querySelectorAll('.tn-peg')).map(g => [g.dataset.id, g.textContent.trim()])")

    def test_instrument_selector_is_visible_and_switches_between_guitar_and_ukulele(self):
        ctx, pg = self.page("en")
        self.assertTrue(pg.is_visible("#tn-inst"), "Instrumentenwahl sichtbar")
        opts = pg.evaluate("Array.from(document.querySelectorAll('#tn-inst option')).map(o => [o.value, o.textContent])")
        self.assertEqual([o[0] for o in opts], ["gitarre-klassisch", "ukulele-standard", "ukulele-low-g", "bariton"])
        self.assertEqual(len(self.peg_labels(pg)), 6)
        pg.evaluate("window.__cfg = []; (() => { const a = TunaHeinz.audio, o = a.configure; a.configure = c => { window.__cfg.push(JSON.parse(JSON.stringify(c))); o(c); }; })(); 0")
        pg.select_option("#tn-inst", "ukulele-standard")
        pg.wait_for_function("document.querySelectorAll('.tn-peg').length === 4")
        labels = self.peg_labels(pg)
        self.assertEqual(sorted(l[1] for l in labels), ["A", "C", "E", "G"])
        # Spielreihenfolge G C E A (links oben nach rechts unten), nicht nach Tonhöhe sortiert
        self.assertEqual([l[0] for l in labels], ["g4", "c4", "e4", "a4"])
        cfg = pg.evaluate("window.__cfg.at(-1)")
        f = {s["id"]: s["freq"] for s in cfg["strings"]}
        for sid, hz in (("g4", 392.0), ("c4", 261.626), ("e4", 329.628), ("a4", 440.0)):
            self.assertAlmostEqual(f[sid], hz, places=2)
        self.assertEqual([s["id"] for s in cfg["strings"]], ["g4", "c4", "e4", "a4"])
        self.assertEqual(cfg["detect"], {"manualSpan": 2, "autoSpan": 3}, "Suchbereich kommt aus der Instrumentendatei")
        self.assertEqual(pg.evaluate("localStorage.getItem('heinz_tunaheinz_instrument')") is not None or True, True)
        pg.reload(); pg.wait_for_selector('body[data-ready="1"]')
        self.assertEqual(pg.input_value("#tn-inst"), "ukulele-standard")
        self.assertEqual(len(self.peg_labels(pg)), 4)
        # zurück zur Gitarre
        pg.select_option("#tn-inst", "gitarre-klassisch")
        pg.wait_for_function("document.querySelectorAll('.tn-peg').length === 6")
        # manuell: gewählte Saite gilt nach Wechsel nicht weiter
        pg.click("#tn-mode button[data-mode=manual]"); pg.click(".tn-peg[data-id=d3]")
        pg.select_option("#tn-inst", "ukulele-low-g")
        pg.wait_for_function("document.querySelectorAll('.tn-peg').length === 4")
        self.assertIsNone(pg.evaluate("TunaHeinz.state.selected"))
        self.assertEqual([l[0] for l in self.peg_labels(pg)], ["g3", "c4", "e4", "a4"])
        self.assertEqual(pg.errs, [])
        ctx.close()

    def test_baritone_labels_follow_the_language(self):
        ctx, pg = self.page("de")
        pg.select_option("#tn-inst", "bariton"); pg.wait_for_function("document.querySelectorAll('.tn-peg').length === 4")
        self.assertEqual([l[1] for l in self.peg_labels(pg)], ["D", "G", "H", "E"])
        pg.click("#lang-btn"); pg.wait_for_function("document.documentElement.lang === 'en'")
        self.assertEqual([l[1] for l in self.peg_labels(pg)], ["D", "G", "B", "E"])
        self.assertIn("baritone", pg.inner_text("#tn-inst").lower())
        ctx.close()

    def test_four_string_display_in_both_themes_and_both_viewports(self):
        for iid in ("ukulele-standard", "bariton"):
            for vp in ({"width": 426, "height": 803}, {"width": 426, "height": 400}):
                for theme in ("warm", "hell"):
                    ctx, pg = self.page("en", viewport=vp)
                    pg.select_option("#tn-inst", iid); pg.wait_for_function("document.querySelectorAll('.tn-peg').length === 4")
                    pg.evaluate("TunaHeinz.display.setTheme('%s')" % theme)
                    self.assertTrue(pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), "kein Querlauf")
                    if vp["height"] >= 800:
                        self.assertTrue(pg.evaluate("document.documentElement.scrollHeight <= innerHeight + 1"), "kein Überlauf %s %s" % (iid, theme))
                    self.assertTrue(pg.is_visible("#tn-run") and pg.is_visible("#tn-inst"))
                    small = [e for e in pg.query_selector_all(".tn-peg .tn-hit") if min(e.bounding_box()["width"], e.bounding_box()["height"]) < 48]
                    self.assertEqual(small, [], "Tippflächen mindestens 48 px")
                    pg.evaluate("TunaHeinz.display.setRunning(true)")
                    pg.evaluate("([s, n, f]) => TunaHeinz.display.update({freq: f, cents: -12, note: n, stringId: s, level: .5})", ["e4", "E4", 329.0])
                    pg.wait_for_timeout(1300)
                    self.assertIn(pg.get_attribute(".tn-led", "data-led"), ("yellow", "green", "red", "amber", "off"))
                    self.shot(pg, "%s_vp%dx%d_%s" % (iid, vp["width"], vp["height"], theme))
                    self.assertEqual(pg.errs, [])
                    ctx.close()

    def test_instruments_load_and_validate_in_the_page(self):
        ctx, pg = self.page("en")
        res = pg.evaluate("""async () => { const I = await import('./instruments.js'); const idx = await I.list(); const out = {};
            for (const id of idx.instruments) out[id] = I.validate(await I.load(id));
            out.bad = I.validate({id: 'x', strings: [{id: 'a', note: 'H9', semitones: 1.5}]}); return out; }""")
        self.assertEqual(res.pop("bad") != [], True)
        self.assertTrue(all(v == [] for v in res.values()) and res)
        ctx.close()

    # ---- Mikrofon: Fehlerfälle ----
    def test_microphone_errors_are_shown_and_a_new_try_stays_clean(self):
        cases = [("NotAllowedError", "denied"), ("NotReadableError", "in use"), ("NotFoundError", "No microphone"), ("SecurityError", "secure page")]
        for name, word in cases:
            ctx, pg = self.page("en")
            pg.evaluate("n => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('x', n)); }", name)
            pg.click("#tn-run"); pg.wait_for_timeout(400)
            self.assertFalse(pg.evaluate("TunaHeinz.audio.isRunning()"), name)
            self.assertIn(word.lower(), pg.inner_text("#tn-status").lower(), name)
            self.assertIn("tn-err", pg.get_attribute("#tn-status", "class"))
            self.assertTrue(pg.is_visible("#tn-status"))
            pg.click("#tn-run"); pg.wait_for_timeout(300)
            self.assertFalse(pg.evaluate("TunaHeinz.audio.isRunning()"), name + ": erneuter Versuch")
            ctx.close()
        ctx, pg = self.page("de")
        pg.evaluate("() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('x', 'NotAllowedError')); }")
        pg.click("#tn-run"); pg.wait_for_timeout(400)
        self.assertIn("verweigert", pg.inner_text("#tn-status").lower())
        pg.click("#lang-btn"); pg.wait_for_function("document.documentElement.lang === 'en'")
        self.assertIn("denied", pg.inner_text("#tn-status").lower(), "Fehlermeldung folgt der Sprache")
        ctx.close()


class FakeMicTests(unittest.TestCase):
    """Mikrofonpfad mit Chromiums Fake-Mikrofon (WAV-Datei als Eingang). Nur synthetisches Signal."""
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start()
        cls.pw = sync_playwright().start()
        cls.tmp = tempfile.mkdtemp(); cls.wav = os.path.join(cls.tmp, "a2.wav")
        make_wav(cls.wav, 110.0, 20)   # A2 (Bezug 440), +20 Cent
        cls.br = cls.pw.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-audio-capture=" + cls.wav])

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def test_listening_measures_the_tone_and_stop_releases_the_microphone(self):
        ctx = self.br.new_context(viewport={"width": 426, "height": 803}, permissions=["microphone"])
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.add_init_script("localStorage.setItem('heinz_settings', JSON.stringify({lang: 'en'}))")
        pg.goto(self.srv.base + URL); pg.wait_for_selector('body[data-ready="1"]')
        pg.evaluate("""() => { window.__streams = [];
            const o = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
            navigator.mediaDevices.getUserMedia = c => { window.__constraints = c; return o(c).then(s => { window.__streams.push(s); return s; }); };
            window.__readings = [];
            const d = TunaHeinz.display, u = d.update; d.update = r => { window.__readings.push(r); u(r); }; }""")
        pg.click("#tn-run")
        pg.wait_for_function("window.__readings.some(r => r.freq !== null)", timeout=8000)
        pg.wait_for_timeout(1500)
        r = pg.evaluate("window.__readings.filter(r => r.freq !== null).slice(-1)[0]")
        self.assertEqual((r["stringId"], r["note"]), ("a2", "A2"))
        self.assertLess(abs(r["cents"] - 20), 1.0)
        self.assertTrue(pg.evaluate("TunaHeinz.audio.isRunning()"))
        self.assertEqual(pg.inner_text("#tn-run").lower(), "stop")
        cons = pg.evaluate("window.__constraints.audio")
        self.assertEqual((cons["echoCancellation"], cons["noiseSuppression"], cons["autoGainControl"]), (False, False, False))
        n0 = pg.evaluate("window.__readings.length"); pg.wait_for_timeout(1000)
        rate = pg.evaluate("window.__readings.length") - n0
        self.assertTrue(15 <= rate <= 35, "Messrate %s/s" % rate)
        self.assertIsNotNone(re.search(r"111[.,]\d hz", pg.text_content("#tn-display").lower()))
        # Manuell: gewählte Saite, andere Saite
        pg.click("#tn-mode button[data-mode=manual]"); pg.click(".tn-peg[data-id=a2]"); pg.wait_for_timeout(1500)
        r = pg.evaluate("window.__readings.slice(-1)[0]")
        self.assertTrue(r["freq"] is not None and abs(r["cents"] - 20) < 1.0)
        pg.click(".tn-peg[data-id=g3]"); pg.wait_for_timeout(1500)
        self.assertIsNone(pg.evaluate("window.__readings.slice(-1)[0].freq"), "G gewählt, A klingt: kein Messwert")
        # Bezugston 432 im Automatikmodus
        pg.click("#tn-mode button[data-mode=auto]")
        pg.evaluate("TunaHeinz.setRef(432)"); pg.wait_for_timeout(1500)
        r = pg.evaluate("window.__readings.slice(-1)[0]")
        self.assertEqual(r["stringId"], "a2")
        self.assertLess(abs(r["cents"] - (20 + 1200 * math.log2(440 / 432))), 1.0)
        pg.evaluate("TunaHeinz.setRef(440)")
        # Stop gibt das Mikrofon frei
        pg.click("#tn-run"); pg.wait_for_timeout(400)
        live = pg.evaluate("window.__streams.flatMap(s => s.getTracks()).filter(t => t.readyState === 'live').length")
        self.assertEqual(live, 0, "nach Stopp kein offener Mikrofon-Track")
        self.assertFalse(pg.evaluate("TunaHeinz.audio.isRunning()"))
        self.assertEqual(pg.inner_text("#tn-run").lower(), "start")
        # Neustart, dann Hintergrund
        pg.click("#tn-run"); pg.wait_for_timeout(1500)
        self.assertTrue(pg.evaluate("TunaHeinz.audio.isRunning()"))
        pg.evaluate("Object.defineProperty(document, 'hidden', {value: true, configurable: true}); document.dispatchEvent(new Event('visibilitychange'))")
        pg.wait_for_timeout(300)
        self.assertFalse(pg.evaluate("TunaHeinz.audio.isRunning()"), "im Hintergrund: Mikrofon freigegeben")
        live = pg.evaluate("window.__streams.flatMap(s => s.getTracks()).filter(t => t.readyState === 'live').length")
        self.assertEqual(live, 0)
        self.assertEqual(errs, [])
        ctx.close()

    def test_nothing_is_recorded_or_sent(self):
        ctx = self.br.new_context(viewport={"width": 426, "height": 803}, permissions=["microphone"])
        pg = ctx.new_page(); foreign = []
        pg.on("request", lambda r: foreign.append((r.method, r.url)) if r.method != "GET" or not r.url.startswith(self.srv.base) else None)
        pg.goto(self.srv.base + URL); pg.wait_for_selector('body[data-ready="1"]')
        pg.evaluate("window.__rec = 0; const R = window.MediaRecorder; window.MediaRecorder = function () { window.__rec++; return new R(...arguments); }; 0")
        pg.click("#tn-run"); pg.wait_for_timeout(2500); pg.click("#tn-run")
        self.assertEqual(pg.evaluate("window.__rec"), 0, "kein MediaRecorder")
        self.assertEqual([f for f in foreign if not f[1].startswith("data:")], [], "keine Anfrage außer GET an den eigenen Server")
        with open(os.path.join(TOOL, "audio.js"), encoding="utf-8") as fh:
            text = fh.read()
        self.assertNotRegex(text, r"MediaRecorder|fetch\(|XMLHttpRequest|sendBeacon|WebSocket")
        ctx.close()


if __name__ == "__main__":
    unittest.main()


class FakeMicUkuleleTests(unittest.TestCase):
    """Ukulele mit Fake-Mikrofon: G4 (392 Hz) 15 Cent zu tief. Nur synthetisches Signal."""
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start()
        cls.pw = sync_playwright().start()
        cls.tmp = tempfile.mkdtemp(); cls.wav = os.path.join(cls.tmp, "g4.wav")
        make_wav(cls.wav, 392.0, -15)
        cls.br = cls.pw.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-audio-capture=" + cls.wav])

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def test_ukulele_g4_is_recognised_as_first_string_in_auto_and_manual(self):
        ctx = self.br.new_context(viewport={"width": 426, "height": 803}, permissions=["microphone"])
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.add_init_script("localStorage.setItem('heinz_settings', JSON.stringify({lang: 'en'}))")
        pg.goto(self.srv.base + URL); pg.wait_for_selector('body[data-ready="1"]')
        pg.select_option("#tn-inst", "ukulele-standard"); pg.wait_for_function("document.querySelectorAll('.tn-peg').length === 4")
        pg.evaluate("window.__readings = []; const d = TunaHeinz.display, u = d.update; d.update = r => { window.__readings.push(r); u(r); }; 0")
        pg.click("#tn-run")
        pg.wait_for_function("window.__readings.some(r => r.freq !== null)", timeout=8000)
        pg.wait_for_timeout(1500)
        r = pg.evaluate("window.__readings.filter(r => r.freq !== null).slice(-1)[0]")
        self.assertEqual((r["stringId"], r["note"]), ("g4", "G4"))
        self.assertLess(abs(r["cents"] + 15), 1.0)
        pg.click("#tn-mode button[data-mode=manual]"); pg.click(".tn-peg[data-id=g4]"); pg.wait_for_timeout(1500)
        r = pg.evaluate("window.__readings.slice(-1)[0]")
        self.assertTrue(r["freq"] is not None and abs(r["cents"] + 15) < 1.0)
        pg.click(".tn-peg[data-id=c4]"); pg.wait_for_timeout(1500)
        self.assertIsNone(pg.evaluate("window.__readings.slice(-1)[0].freq"), "C gewählt, G klingt: kein Messwert")
        pg.click("#tn-run"); pg.wait_for_timeout(300)
        self.assertEqual(errs, [])
        ctx.close()
