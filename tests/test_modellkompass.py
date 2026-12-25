"""Modellkompass (tools/modellkompass): Node-Tests der Logik, Strukturregeln und Seite mit simuliertem Ollama."""
import json, os, re, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
OLLAMA_TAGS = '{"models":[{"name":"qwen2.5:3b","size":1900000000},{"name":"gemma2:2b","size":1600000000}]}'


@unittest.skipUnless(NODE, "node fehlt")
class KompassNodeTests(unittest.TestCase):
    def test_node_tests_of_the_logic_pass(self):
        d = os.path.join(ROOT, "tests", "modellkompass")
        files = sorted(os.path.join("tests", "modellkompass", f) for f in os.listdir(d) if f.endswith(".test.mjs"))
        r = subprocess.run([NODE, "--test", *files], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class KompassRules(unittest.TestCase):
    def read(self, n):
        with open(os.path.join(ROOT, "tools", "modellkompass", n), encoding="utf-8") as fh:
            return fh.read()

    def test_the_logic_is_pure(self):
        self.assertFalse(re.search(r"localStorage|sessionStorage|document\.|window\.|fetch\(", self.read("logik.js")))

    def test_the_page_does_not_touch_the_foundation(self):
        code = self.read("kompass.js")
        self.assertNotIn("setKey", code)
        self.assertNotIn("setOnlineAllowed", code)

    def test_no_inline_script_and_no_own_colours(self):
        self.assertNotRegex(self.read("index.html"), r"<script(?![^>]*src=)")
        self.assertNotRegex(self.read("kompass.css"), r"#[0-9a-fA-F]{3,8}\b")

    def test_data_is_valid_json_with_sources(self):
        kd = json.loads(self.read("daten.json"))
        for k, v in kd["vermittler"].items():
            self.assertTrue(v.get("quelle") and v.get("stand"), k)


class KompassPageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start(); cls.pw = sync_playwright().start(); cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def page(self, lang=None, h=803):
        pg = self.br.new_page(viewport={"width": 426, "height": h})
        self.addCleanup(pg.close)
        pg.route("**/localhost:11434/**", lambda r: r.fulfill(status=200, content_type="application/json", body=OLLAMA_TAGS))
        self.out = []
        pg.on("request", lambda rq: self.out.append(rq.url))
        pg.goto(self.srv.base + "/tools/modellkompass/index.html")
        if lang:
            pg.evaluate("l => { const s = JSON.parse(localStorage.getItem('heinz_settings') || '{}'); s.lang = l; localStorage.setItem('heinz_settings', JSON.stringify(s)); }", lang)
            pg.reload()
        pg.wait_for_selector(".k-gh")
        return pg

    def drawer(self, pg, name):
        pg.click('#k-dr-' + name)

    def open_ollama(self, pg):
        pg.click('[data-grp=ollama]')
        pg.wait_for_selector('.k-head[data-k^="ollama|"]')

    def test_local_models_listed_and_no_request_outside(self):
        pg = self.page()
        self.assertEqual(pg.locator(".k-item").count(), 0, "Listen sind zunächst zu")
        self.open_ollama(pg)
        txt = pg.locator("#k-liste").inner_text()
        self.assertIn("qwen2.5:3b", txt)
        self.assertEqual([u for u in self.out if not u.startswith(self.srv.base) and "11434" not in u and "9379" not in u], [])
        self.assertTrue(pg.locator("#k-laden").is_disabled(), "ohne „Online erlauben“ kein Laden")

    def test_no_horizontal_overflow(self):
        for h in (803, 400):
            pg = self.page(h=h)
            self.assertLessEqual(pg.evaluate("document.documentElement.scrollWidth"), 426)

    def test_purpose_filter_and_recommendation_without_basis(self):
        pg = self.page()
        self.drawer(pg, "zweck"); pg.click("[data-anw=kreativ]"); pg.click(".k-zeig")
        txt = pg.locator("#k-empf").inner_text().lower()
        self.assertIn("by newness", txt)        # kein Rang nach Güte, nicht nach Preis: Neuheit, Kontext, Fähigkeiten
        pg.click("#k-empf [data-info]")
        self.assertIn("no reliable ranking", pg.locator("#k-sheet").inner_text().lower())

    def test_suggestions_open_by_themselves_and_show_at_most_two_per_provider(self):
        pg = self.page()
        self.assertEqual(pg.locator(".k-top li").count(), 0, "ohne Zweck keine Vorschläge")
        self.drawer(pg, "zweck"); pg.click("[data-anw=kreativ]"); pg.click(".k-zeig")
        n = pg.locator(".k-top li").count()
        self.assertTrue(1 <= n <= 5, n)
        provs = pg.locator(".k-top li .k-vb").all_inner_texts()
        for p in set(provs):
            self.assertLessEqual(provs.count(p), 2)

    def test_provider_filter_is_gone_because_the_list_is_grouped_by_provider(self):
        pg = self.page()
        self.drawer(pg, "filter")
        self.assertEqual(pg.locator("[data-vm]").count(), 0)
        self.assertGreaterEqual(pg.locator(".k-gh").count(), 1)

    def test_purpose_and_filter_open_as_bottom_sheets_with_live_count_and_reset(self):
        pg = self.page()
        self.assertEqual(pg.locator("[data-anw]").count(), 0, "Zweck-Chips nur im Sheet")
        self.assertEqual(pg.locator("[data-fach]").count(), 0)
        total = pg.locator(".k-gh span").all_inner_texts()
        self.drawer(pg, "zweck")
        pg.wait_for_selector("#k-sheet.open")
        self.assertEqual(pg.locator("#k-sheet [data-anw]").count(), 8)
        self.assertEqual(pg.locator("#k-sheet .k-x").count(), 1)          # × oben rechts
        before = pg.locator(".k-zeig").inner_text()
        pg.click("[data-anw=kreativ]")
        self.assertIn("creative", pg.locator("#k-dr-zweck").inner_text().lower())
        self.assertIn("creative", pg.locator(".k-aktiv").inner_text().lower())   # aktive Filter als Chips
        pg.click(".k-zeig"); pg.wait_for_function("!document.querySelector('#k-sheet').classList.contains('open')")
        self.drawer(pg, "filter")
        pg.wait_for_selector("#k-sheet.open")
        self.assertEqual(pg.locator("#k-sheet [data-anw]").count(), 0, "ein Sheet zur Zeit")
        self.assertEqual(pg.locator("#k-unbek").get_attribute("type"), "checkbox")
        self.assertTrue(pg.locator("label.k-sw .sw").count() == 1, "Schalter statt Standard-Checkbox")
        self.assertEqual(pg.locator("#k-sheet .k-lab").all_inner_texts(), ["QUICK PROFILES", "FIELD OF EXPERTISE", "ORIGIN AND PROTECTION", "ABILITIES AND PRICE"])
        self.assertEqual(pg.locator("#k-sheet .k-chips").first.evaluate("e => getComputedStyle(e).gridTemplateColumns.split(' ').length"), 3)
        n0 = int(re.search(r"\d+", pg.locator(".k-zeig").inner_text()).group())
        pg.click('[data-bool="gratis"]')
        n1 = int(re.search(r"\d+", pg.locator(".k-zeig").inner_text()).group())
        self.assertLessEqual(n1, n0)                                       # Live-Zähler folgt dem Filter
        self.assertEqual(pg.locator(".k-badge").inner_text(), "1")   # Zweck zählt nicht mit, er hat eine eigene Taste
        pg.click("#k-sheet [data-reset]")
        self.assertEqual(pg.locator(".k-badge").count(), 0)
        self.assertEqual(pg.locator(".k-aktiv").count(), 0)
        self.assertEqual(pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), True)

    def test_active_filter_chips_can_be_removed(self):
        pg = self.page()
        self.drawer(pg, "filter"); pg.click('[data-bool="gratis"]'); pg.click("[data-szu].k-zeig")
        pg.wait_for_function("!document.querySelector('#k-sheet').classList.contains('open')")
        self.assertEqual(pg.locator(".k-ac").count(), 1)
        pg.click(".k-ac")
        self.assertEqual(pg.locator(".k-ac").count(), 0)
        self.assertEqual(pg.locator(".k-badge").count(), 0)

    def test_recommendation_is_compact_with_info_icon_and_amber_numbers(self):
        pg = self.page()
        self.drawer(pg, "zweck"); pg.click("[data-anw=kreativ]"); pg.click(".k-zeig")
        pg.wait_for_function("!document.querySelector('#k-sheet').classList.contains('open')")
        head = pg.locator("#k-empf .k-eh").inner_text().lower()
        self.assertIn("by newness", head)
        self.assertNotIn("no reliable ranking", pg.locator("#k-empf").inner_text().lower())   # Hinweis steht hinter dem i
        self.assertEqual(pg.locator("#k-empf").inner_text().lower().count("fits your filters"), 0)
        self.assertGreaterEqual(pg.locator("#k-empf .k-top li .k-vb").count(), 1)
        pg.click("#k-empf [data-info]"); pg.wait_for_selector("#k-sheet.open")
        self.assertIn("no reliable ranking", pg.locator("#k-sheet").inner_text().lower())

    def test_recommended_models_can_be_remembered_directly(self):
        pg = self.page()
        self.drawer(pg, "zweck"); pg.click("[data-anw=kreativ]"); pg.click(".k-zeig")
        pg.wait_for_function("!document.querySelector('#k-sheet').classList.contains('open')")
        st = pg.locator("#k-empf .k-star").first
        self.assertEqual(st.get_attribute("aria-pressed"), "false")
        st.click()
        self.assertEqual(pg.locator("#k-empf .k-star").first.get_attribute("aria-pressed"), "true")
        store = json.loads(pg.evaluate("localStorage.getItem('heinz_modell_meine')"))
        self.assertTrue(any(v.get("gemerkt") for v in store.values()))

    def test_purposes_are_the_eight_real_uses_and_abilities_moved_to_the_filter(self):
        pg = self.page()
        self.drawer(pg, "zweck")
        self.assertEqual(pg.eval_on_selector_all("#k-sheet [data-anw]", "e => e.map(x => x.getAttribute('data-anw'))"),
                         ["rollenspiel", "kreativ", "alltag", "code", "denken", "uebersetzen", "lesen_lang", "bild_erzeugen"])
        pg.click("#k-sheet [data-szu].k-x"); pg.wait_for_function("!document.querySelector('#k-sheet').classList.contains('open')")
        self.drawer(pg, "filter")
        for k in ("json", "audio", "embed", "bildEin", "denken", "lora", "gratis"): self.assertEqual(pg.locator('#k-sheet [data-bool="%s"]' % k).count(), 1, k)
        self.assertEqual(pg.locator("#k-filt option[value=offen]").count(), 1)

    def test_enrichment_file_orders_the_recommendation_and_names_the_source_and_works_without_it(self):
        srv = Server(); srv.start()
        try:
            enr = {"version": 1, "stand": "t", "quellen": {}, "aliase": {}, "modelle": {
                "gemma2-2b": {"eignung": {"kreativ": {"score": 90, "quelle": "EQ-Bench"}}, "zensur": {"wert": "offen", "quelle": "UGI", "w10": 8}},
                "gpt-oss-20b": {"eignung": {"kreativ": {"score": 50, "quelle": "OpenRouter Top"}}}}}
            json.dump(enr, open(os.path.join(srv.data, "model_enrichment.json"), "w"))
            pg = self.br.new_page(viewport={"width": 426, "height": 803}); self.addCleanup(pg.close)
            pg.route("**/localhost:11434/**", lambda r: r.fulfill(status=200, content_type="application/json", body=OLLAMA_TAGS))
            pg.goto(srv.base + "/tools/modellkompass/index.html"); pg.wait_for_selector("#k-dr-zweck")
            pg.click("#k-dr-zweck"); pg.click("[data-anw=kreativ]"); pg.click(".k-zeig")
            pg.wait_for_function("!document.querySelector('#k-sheet').classList.contains('open')")
            first = pg.locator("#k-empf .k-top li").first
            self.assertIn("gemma2:2b", first.inner_text()); self.assertIn("EQ-Bench 90", first.inner_text())
            self.assertIn("by suitability", pg.locator("#k-empf .k-eh").inner_text().lower())
            pg.click("#k-dr-filter"); pg.select_option("#k-filt", "offen"); pg.click(".k-zeig")
            self.assertIn("UGI 8/10: open", pg.locator("#k-empf").inner_text())
        finally:
            srv.stop()
        pg = self.page()   # ohne Datei: kein Fehler, Empfehlung wie vorher
        self.drawer(pg, "zweck"); pg.click("[data-anw=kreativ]"); pg.click(".k-zeig")
        self.assertNotIn("EQ-Bench", pg.locator("#k-empf").inner_text())

    def test_quick_profiles_set_filter_combinations_with_one_tap(self):
        pg = self.page()
        self.drawer(pg, "filter")
        self.assertEqual(pg.locator("#k-sheet [data-preset]").count(), 4)
        pg.click('[data-preset=privat]')
        self.assertEqual(pg.locator('#k-sheet [data-reg].acc, #k-sheet [data-reg].on').count() + pg.locator('#k-sheet [data-bool=zdr].acc, #k-sheet [data-bool=zdr].on').count() >= 1, True)
        pg.click('[data-preset=figur]')
        self.assertEqual(pg.eval_on_selector("#k-filt", "e => e.value"), "offen")
        pg.click('[data-preset=selfie]')
        self.assertEqual(pg.eval_on_selector("#k-filt", "e => e.value"), "")   # ein Profil ersetzt die vorigen Filter
        pg.click('[data-preset=alltag]')
        pg.click(".k-zeig")
        self.assertIn("alltag", pg.locator(".k-aktiv").inner_text().lower().replace("everyday", "alltag"))

    def test_models_in_the_compass_link_to_the_fact_sheet_page(self):
        pg = self.page(); self.open_ollama(pg)
        pg.click('.k-head[data-k^="ollama|"]')
        href = pg.locator(".k-go-p").first.get_attribute("href")
        self.assertRegex(href, r"^\.\./models/index\.html\?e=ollama&m=")

    def test_recommendation_sorts_by_fit_by_default_and_switches_to_price(self):
        pg = self.page()
        self.drawer(pg, "zweck"); pg.click("[data-anw=rollenspiel]"); pg.click(".k-zeig")
        pg.wait_for_function("!document.querySelector('#k-sheet').classList.contains('open')")
        self.assertEqual(pg.get_attribute("[data-sort=eignung]", "aria-pressed"), "true")
        pg.click("[data-sort=preis]")
        self.assertEqual(pg.get_attribute("[data-sort=preis]", "aria-pressed"), "true")
        self.assertIn("by price", pg.locator("#k-eh").inner_text().lower())
        pg.click("[data-sort=eignung]")
        self.assertNotIn("by price", pg.locator("#k-eh").inner_text().lower())

    def test_uncensored_filter_switches_off_show_unknown_and_restores_it(self):
        pg = self.page()
        self.drawer(pg, "filter")
        on = lambda: pg.is_checked('#k-unbek')
        self.assertTrue(on())
        pg.select_option("#k-filt", "offen"); self.assertFalse(on())          # unbekannte Werte sind dort kein Treffer
        pg.select_option("#k-filt", "ja"); self.assertTrue(on())              # wieder da, weil automatisch ausgeschaltet
        pg.click('[data-preset=figur]'); self.assertFalse(on())
        pg.click('[data-preset=privat]'); self.assertTrue(on())               # andere Filter: Standard bleibt

    def test_status_line_sits_below_the_provider_lists(self):
        pg = self.page()
        y = lambda sel: pg.locator(sel).bounding_box()["y"]
        self.assertGreater(y("#k-status"), y("#k-liste"))

    def test_status_is_one_compact_line_and_details_open_on_demand(self):
        pg = self.page()
        txt = pg.locator("#k-status").inner_text()
        self.assertIn("Refresh lists", txt)
        self.assertNotIn("Failed to fetch", txt)
        self.assertNotIn("Choose a purpose", pg.locator("#k-liste").inner_text())
        pg.evaluate("localStorage.setItem('heinz_online', 'true')"); pg.reload(); pg.wait_for_selector("#k-laden:not([disabled])")
        pg.click("#k-laden")
        pg.wait_for_selector("#k-stb")
        self.assertEqual(pg.locator(".k-stdet").count(), 0, "Details zu")
        if pg.locator("#k-stb:not([disabled])").count():
            pg.click("#k-stb")
            self.assertEqual(pg.locator(".k-stdet").count(), 1)

    def test_oled_surfaces_use_the_page_background_not_grey_fills(self):
        pg = self.page()
        pg.emulate_media(color_scheme="dark")
        bg = pg.evaluate("getComputedStyle(document.body).backgroundColor")
        for sel in ("#app-header header", ".k-empf", ".k-grp", ".k-in", ".k-dr"):
            self.assertEqual(pg.evaluate("s => getComputedStyle(document.querySelector(s)).backgroundColor", sel), bg, sel)
        self.assertEqual(pg.evaluate("getComputedStyle(document.querySelector('.k-tabs button:not(.on)')).backgroundColor"), bg)
        on = pg.evaluate("getComputedStyle(document.querySelector('.k-tabs button.on')).backgroundColor")
        self.assertEqual(on, bg, "aktiver Reiter nicht vollflächig gefüllt")

    def test_field_filter_shows_hint_and_known_field_models(self):
        pg = self.page()
        self.drawer(pg, "filter")
        pg.click('[data-fach="medizin"]')
        t = pg.locator("#k-empf").inner_text().lower()
        self.assertIn("not validated for clinical decisions", t)
        self.assertIn("medgemma", t)
        pg.click('[data-fach="medizin"]')
        pg.click('[data-fach="code"]')
        self.assertIn("codestral", pg.locator("#k-empf").inner_text().lower())
        de = self.page("de")
        self.drawer(de, "filter")
        de.click('[data-fach="recht"]')
        self.assertIn("keine rechtsberatung", de.locator("#k-empf").inner_text().lower())

    def test_open_model_shows_parameters_and_request_json(self):
        pg = self.page()
        self.open_ollama(pg)
        pg.click('.k-head[data-k^="ollama|"]')
        body = pg.locator(".k-body").inner_text()
        self.assertIn("temperature", body.lower())
        self.assertIn("options", body)   # Request-JSON des Ollama-Formats

    def test_values_explained_tab_german(self):
        pg = self.page("de")
        pg.click("[data-ans=w]")
        t = pg.locator("#k-werte").inner_text()
        self.assertIn("Werte erklärt", t)
        self.assertIn("Request-JSON", t)
        self.assertIn("top_p", t)

    def test_values_explained_is_complete_and_has_no_english_ranges_in_german(self):
        pg = self.page("de")
        pg.click("[data-ans=w]")
        t = pg.locator("#k-werte").inner_text()
        for w in ("HARM_CATEGORY_HARASSMENT", "BLOCK_ONLY_HIGH", "BLOCK_NONE", "safetySettings", "reasoning_effort", "response_format", "Bildmodelle", "seed"):
            self.assertIn(w.lower(), t.lower())
        for en in ("per model rule", "list of strings", "upper limit per provider", "set per request", "in the app"):
            self.assertNotIn(en, t)
        self.assertIn("Liste von Zeichenfolgen", t)
        self.assertIn("gespeicherte Konfigurationen".lower(), t.lower())

    def test_openrouter_list_loads_without_key_only_when_online_is_allowed(self):
        pg = self.br.new_page(viewport={"width": 426, "height": 803}); self.addCleanup(pg.close)
        pg.route("**/localhost:11434/**", lambda r: r.fulfill(status=200, content_type="application/json", body=OLLAMA_TAGS))
        pg.route("**/openrouter.ai/**", lambda r: r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"},
                 body='{"data":[{"id":"a/free-model:free","context_length":32000,"pricing":{"prompt":"0","completion":"0"},"architecture":{"input_modalities":["text"],"output_modalities":["text"]}},{"id":"b/paid","context_length":128000,"pricing":{"prompt":"0.000001","completion":"0.000003"}}]}'))
        out = []; pg.on("request", lambda rq: out.append(rq.url))
        pg.goto(self.srv.base + "/tools/modellkompass/index.html"); pg.wait_for_selector(".k-gh")
        self.assertEqual([u for u in out if "openrouter" in u], [], "ohne Online erlauben keine Anfrage")
        pg.evaluate("localStorage.setItem('heinz_online', 'true')"); pg.reload(); pg.wait_for_selector("#k-laden:not([disabled])")
        pg.click("#k-laden")
        pg.wait_for_selector('[data-grp="openrouter"]')
        self.assertIn("2", pg.locator('[data-grp="openrouter"]').inner_text())
        self.drawer(pg, "filter")
        self.assertEqual(pg.locator('[data-grp="openrouter"]').count(), 1)

    def test_safety_checker_field_is_documented_in_both_languages_but_never_set_by_the_app(self):
        for lang, word in (("de", "Safety-Checker"), ("en", "safety checker")):
            pg = self.page(lang)
            pg.click("[data-ans=w]")
            t = pg.locator("#k-werte").inner_text()
            self.assertGreaterEqual(t.lower().count("enable_safety_checker"), 3)
            self.assertIn(word.lower(), t.lower())
        for f in ("lib/providers.js", "lib/shared/erzeugen.js", "tools/modellkompass/kompass.js", "tools/modellkompass/logik.js"):
            with open(os.path.join(ROOT, f), encoding="utf-8") as fh:
                self.assertNotIn("enable_safety_checker", fh.read(), f + ": keine App-Logik dazu")

    def test_own_notes_stay_local(self):
        pg = self.page()
        self.open_ollama(pg)
        pg.click('.k-head[data-k^="ollama|"]')
        pg.click("[data-merk]")
        self.assertIn("ollama|", pg.evaluate("localStorage.getItem('heinz_modell_meine')"))
        self.assertEqual([u for u in self.out if "modellkompass" in u and u.startswith("http") and not u.startswith(self.srv.base)], [])


if __name__ == "__main__":
    unittest.main()
