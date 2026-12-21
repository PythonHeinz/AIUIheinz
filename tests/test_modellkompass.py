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
        pg.click("[data-anw=lyrik]")
        txt = pg.locator("#k-empf").inner_text().lower()
        self.assertIn("no reliable ranking", txt)
        self.assertIn("price", txt)

    def test_suggestions_open_by_themselves_and_show_at_most_two_per_provider(self):
        pg = self.page()
        self.assertEqual(pg.locator(".k-top li").count(), 0, "ohne Zweck keine Vorschläge")
        pg.click("[data-anw=prosa]")
        n = pg.locator(".k-top li").count()
        self.assertTrue(1 <= n <= 5, n)
        provs = pg.locator(".k-top li small:first-of-type").all_inner_texts()
        for p in set(provs):
            self.assertLessEqual(provs.count(p), 2)

    def test_every_provider_is_a_filter_even_without_a_loaded_list(self):
        pg = self.page()
        pg.click("#k-more")
        for v in ("openrouter", "groq", "mistral", "google", "ollama"):
            self.assertEqual(pg.locator('[data-vm="%s"]' % v).count(), 1, v)

    def test_field_filter_shows_hint_and_known_field_models(self):
        pg = self.page()
        pg.click('[data-fach="medizin"]')
        t = pg.locator("#k-empf").inner_text().lower()
        self.assertIn("not validated for clinical decisions", t)
        self.assertIn("medgemma", t)
        pg.click('[data-fach="medizin"]')
        pg.click('[data-fach="code"]')
        self.assertIn("codestral", pg.locator("#k-empf").inner_text().lower())
        de = self.page("de")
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
        pg.click("#k-more")
        self.assertEqual(pg.locator('[data-vm="openrouter"]').count(), 1)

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
        self.assertIn("ollama|", pg.evaluate("localStorage.getItem('heinz_modellkompass_meine')"))
        self.assertEqual([u for u in self.out if "modellkompass" in u and u.startswith("http") and not u.startswith(self.srv.base)], [])


if __name__ == "__main__":
    unittest.main()
