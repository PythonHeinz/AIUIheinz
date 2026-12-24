"""Modellverzeichnis (tools/models): Node-Tests der Blatt-Logik, Strukturregeln und Seite mit simuliertem Ollama."""
import json, os, re, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")


def oeffne_details(pg):
    # die Technik (Regler, Daten, Datenschutz) ist eingeklappt; öffnen wie ein Nutzer
    pg.wait_for_selector("#m-det")
    if not pg.evaluate("document.querySelector('#m-det').open"):
        pg.click("#m-det > summary")


@unittest.skipUnless(NODE, "node fehlt")
class BlattNodeTests(unittest.TestCase):
    def test_node_tests_of_the_sheet_logic_pass(self):
        d = os.path.join(ROOT, "tests", "modelle")
        files = sorted(os.path.join("tests", "modelle", f) for f in os.listdir(d) if f.endswith(".test.mjs"))
        r = subprocess.run([NODE, "--test", *files], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class BlattRules(unittest.TestCase):
    def test_the_logic_is_pure(self):
        with open(os.path.join(ROOT, "tools", "models", "blatt.js"), encoding="utf-8") as fh:
            code = fh.read()
        self.assertFalse(re.search(r"localStorage|sessionStorage|document\.|window\.|fetch\(", code), "blatt.js reads data only, no network, no storage")

    def test_the_page_does_not_touch_the_foundation(self):
        with open(os.path.join(ROOT, "tools", "models", "modelle.js"), encoding="utf-8") as fh:
            code = fh.read()
        self.assertNotIn("setKey", code)
        self.assertNotIn("setOnlineAllowed", code)   # the page never switches “Allow online”; it only reads the switch


OLLAMA_TAGS = '{"models":[{"name":"gpt-oss:20b","size":13000000000},{"name":"gemma2:2b","size":1600000000}]}'


class ModelsPageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start(); cls.pw = sync_playwright().start(); cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def page(self):
        pg = self.br.new_page(viewport={"width": 426, "height": 803})
        self.addCleanup(pg.close)
        pg.route("**/localhost:11434/**", lambda r: r.fulfill(status=200, content_type="application/json", body=OLLAMA_TAGS))
        self.out = []
        pg.on("request", lambda rq: self.out.append(rq.url))
        pg.goto(self.srv.base + "/tools/models/index.html")
        return pg

    def test_local_list_and_sheet(self):
        pg = self.page()
        pg.wait_for_selector("#sheet .m-tile")
        self.assertEqual(pg.locator("#mod-a option").count(), 2)
        self.assertIn("gpt-oss:20b", pg.locator(".m-name").first.inner_text())
        self.assertGreater(pg.locator(".m-row").count(), 8)
        self.assertIn("SETTINGS", pg.locator("#sheet").inner_text().upper())
        self.assertEqual(pg.locator("#eng-a optgroup").count(), 3)   # offline, online, image providers
        pg.close()

    def test_enrichment_shows_derived_content_filter_and_best_uses_in_the_fact_sheet(self):
        enr = {"version": 1, "modelle": {"gpt-oss-20b": {"zensur": {"wert": "moderat", "quelle": "UGI", "w10": 5},
               "eignung": {"rollenspiel": {"score": 82, "quelle": "EQ-Bench"}, "code": {"score": 40, "quelle": "EQ-Bench"}}}}}
        pg = self.br.new_page(viewport={"width": 426, "height": 803}); self.addCleanup(pg.close)
        pg.route("**/localhost:11434/**", lambda r: r.fulfill(status=200, content_type="application/json", body=OLLAMA_TAGS))
        pg.route("**/api/anreicherung", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(enr)))
        pg.goto(self.srv.base + "/tools/models/index.html")
        pg.wait_for_selector("#sheet .m-tile")
        txt = pg.locator("#sheet").inner_text()
        self.assertIn("UGI 5/10", txt)
        self.assertIn("EQ-Bench 82", txt)
        self.assertNotIn("EQ-Bench 40", txt)   # nur gute Eignung (ab 70) wird genannt

    def test_jump_from_the_compass_opens_the_fact_sheet_of_that_model(self):
        pg = self.br.new_page(viewport={"width": 426, "height": 803}); self.addCleanup(pg.close)
        pg.route("**/localhost:11434/**", lambda r: r.fulfill(status=200, content_type="application/json", body=OLLAMA_TAGS))
        pg.goto(self.srv.base + "/tools/models/index.html?e=ollama&m=qwen2.5%3A3b")
        pg.wait_for_selector("#sheet .m-tile")
        self.assertIn("qwen2.5:3b", pg.locator(".m-name b").first.inner_text())

    def test_quick_test_sends_the_prompt_shows_answer_and_time_and_keeps_a_measurement(self):
        pg = self.page(); pg.wait_for_selector("#sheet .m-tile")
        sent = []
        def chat(r):
            sent.append(r.request.post_data or "")
            r.fulfill(status=200, content_type="application/json", body=json.dumps({"model": "x", "message": {"role": "assistant", "content": "Paris."}, "done": True, "eval_count": 3}))
        pg.route("**/localhost:11434/api/chat", chat)
        pg.fill("#m-probe-in", "Sag Hallo")
        pg.click("#m-probe-go"); pg.wait_for_selector(".m-answer")
        self.assertIn("Paris.", pg.locator(".m-answer").inner_text())
        self.assertRegex(pg.locator(".m-probe").inner_text(), r"\d+\.\d s")
        self.assertTrue(any("Sag Hallo" in x for x in sent))
        pg.click("#m-probe-keep")
        self.assertIn("Quick test", pg.locator("#sheet").inner_text())
        pg.reload(); pg.wait_for_selector("#m-probe-in")
        self.assertEqual(pg.input_value("#m-probe-in"), "Sag Hallo")

    def test_json_builder_blocks_switch_on_and_off_without_residue_and_start_empty(self):
        pg = self.page(); pg.wait_for_selector("#bk-text")
        self.assertEqual(pg.locator(".m-bk-chip").count(), 0)          # keine festen Bausteine
        pg.click("#bk-new"); pg.fill("#bk-name", "Seed"); pg.fill("#bk-json", '{"options": {"seed": 7}}'); pg.click("#bk-save")
        self.assertEqual(pg.locator(".m-bk-chip").count(), 1)
        pg.fill("#bk-text", '{"options": {"top_k": 40}, "keep_alive": "5m"}')
        pg.click("[data-bk-tog]")
        self.assertEqual(json.loads(pg.input_value("#bk-text")), {"options": {"top_k": 40, "seed": 7}, "keep_alive": "5m"})
        pg.click("[data-bk-tog]")
        self.assertEqual(json.loads(pg.input_value("#bk-text")), {"options": {"top_k": 40}, "keep_alive": "5m"})
        pg.reload(); pg.wait_for_selector("#bk-text")
        self.assertEqual(pg.locator(".m-bk-chip").count(), 1)          # Baustein bleibt lokal gespeichert
        pg.click("[data-bk-edit]"); pg.click("#bk-del"); self.assertEqual(pg.locator(".m-bk-chip").count(), 0)

    def test_json_builder_status_format_clear_copy_and_field_assistant(self):
        pg = self.page(); pg.wait_for_selector("#bk-text")
        pg.fill("#bk-text", '{"a": 1,}')
        self.assertIn("bad", pg.get_attribute("#bk-status", "class")); self.assertIn("line 1", pg.inner_text("#bk-status"))
        pg.fill("#bk-text", '{"a":[1]}')
        self.assertIn("ok", pg.get_attribute("#bk-status", "class")); self.assertEqual(pg.inner_text("#bk-status"), "Valid JSON")
        pg.click("#bk-fmt"); self.assertEqual(pg.input_value("#bk-text"), '{\n  "a": [\n    1\n  ]\n}')
        pg.select_option("#bk-field", "options")
        self.assertEqual(json.loads(pg.input_value("#bk-text")), {"a": [1], "options": {}})
        pg.select_option("#bk-field", "options"); self.assertIn("already", pg.inner_text("#bk-status"))
        pg.click("#bk-copy"); pg.wait_for_function("document.querySelector('#bk-copy').textContent === 'Copied'")
        pg.click("#bk-clear"); self.assertEqual(pg.input_value("#bk-text"), "")

    def test_choose_another_model_and_compare(self):
        pg = self.page()
        pg.wait_for_selector("#sheet .m-tile")
        pg.select_option("#mod-a", "gemma2:2b")
        self.assertIn("gemma2:2b", pg.locator(".m-name").first.inner_text())
        pg.check("#cmp", force=True)
        pg.wait_for_function("document.querySelectorAll('.m-name').length === 2")
        self.assertIn("X", pg.locator(".m-name").first.inner_text())
        self.assertGreater(pg.locator(".m-cols.c2").count(), 5)
        pg.close()

    def test_google_catalog_without_key_makes_no_request_outside(self):
        pg = self.page()
        pg.wait_for_selector("#sheet .m-tile")
        pg.select_option("#eng-a", "google")
        pg.wait_for_function("document.querySelectorAll('#mod-a option').length > 30")
        self.assertIn("no network", pg.locator("#note").inner_text())
        pg.select_option("#mod-a", "gemini-3.8-flash")
        pg.wait_for_function("document.querySelector('#sheet').innerText.includes('1.5 / 7.5 USD')")
        self.assertEqual([u for u in self.out if "googleapis" in u], [])
        pg.close()

    def test_online_engine_without_key_says_so(self):
        pg = self.page()
        pg.wait_for_selector("#sheet .m-tile")
        pg.select_option("#eng-a", "groq")
        pg.wait_for_function("document.getElementById('note').textContent.indexOf('No key') >= 0")
        self.assertEqual(pg.locator("#sheet .m-tile").count(), 0)
        pg.close()

    def test_german_texts(self):
        pg = self.page()
        pg.evaluate("() => { const s = JSON.parse(localStorage.getItem('heinz_settings') || '{}'); s.lang = 'de'; localStorage.setItem('heinz_settings', JSON.stringify(s)); }")
        pg.reload(); pg.wait_for_selector("#sheet .m-tile")
        oeffne_details(pg)
        self.assertIn("DENKEN", pg.locator("#sheet").inner_text().upper())
        self.assertIn("INHALTSFILTER", pg.locator("#sheet").inner_text().upper())   # Steckbrief steht oben
        pg.close()

    def test_own_notes_and_measurements_stay_on_the_device(self):
        pg = self.page()
        pg.wait_for_selector("#sheet .m-tile")
        pg.fill(".m-note-in", "gut fuer JSON"); pg.locator(".m-note-in").blur()
        pg.fill("#sheet .m-meas-in", "1,2 s auf dem Handy"); pg.click("#sheet .m-add")
        pg.wait_for_selector(".m-meas")
        self.assertIn("1,2 s", pg.locator(".m-meas").inner_text())
        pg.reload(); pg.wait_for_selector(".m-note-in")
        self.assertEqual(pg.input_value(".m-note-in"), "gut fuer JSON")
        self.assertEqual(pg.locator(".m-meas").count(), 1)
        pg.select_option("#mod-a", "gemma2:2b")   # another model has its own notes
        pg.wait_for_function("document.querySelector('.m-name b').textContent === 'gemma2:2b'")
        self.assertEqual(pg.input_value(".m-note-in"), ""); self.assertEqual(pg.locator(".m-meas").count(), 0)
        pg.select_option("#mod-a", "gpt-oss:20b"); pg.wait_for_selector(".m-meas")
        pg.click(".m-del"); pg.wait_for_function("document.querySelectorAll('.m-meas').length === 0")
        self.assertEqual([u for u in self.out if "11434" not in u and "localhost:3000" not in u and "127.0.0.1" not in u], [])
        pg.close()

    def test_manage_pull_and_delete(self):
        pg = self.br.new_page(viewport={"width": 426, "height": 803}); self.addCleanup(pg.close)
        tags = {"models": [{"name": "gemma2:2b"}]}; seen = []
        def tags_route(r):
            if r.request.url.endswith("/api/tags"): r.fulfill(status=200, content_type="application/json", body=json.dumps(tags))
            elif r.request.url.endswith("/api/pull"):
                tags["models"].append({"name": "new:1b"})
                seen.append("pull"); r.fulfill(status=200, body=json.dumps({"status": "pulling x", "total": 10, "completed": 5}) + "\n" + json.dumps({"status": "success"}) + "\n")
            elif r.request.url.endswith("/api/delete"):
                tags["models"] = [m for m in tags["models"] if m["name"] != "new:1b"]; seen.append("delete"); r.fulfill(status=200, body="")
            else: r.fulfill(status=200, body="{}")
        pg.route("**/localhost:11434/**", tags_route)
        pg.goto(self.srv.base + "/tools/models/index.html"); pg.wait_for_selector("#manage:not([hidden])")
        pg.evaluate("localStorage.setItem('heinz_online', 'true')")
        pg.fill("#pull-name", "new:1b"); pg.click("#pull-go")
        pg.wait_for_function("document.querySelector('#verw-msg').textContent.includes('loaded')")
        pg.wait_for_function("document.querySelector('#mod-a').value === 'new:1b'")   # the list reloads after the message appears
        pg.click("#del-go")
        self.assertIn("Tap again", pg.locator("#del-go").inner_text()); self.assertEqual(seen, ["pull"])   # first tap only arms it
        pg.click("#del-go")
        pg.wait_for_function("document.querySelector('#verw-msg').textContent.includes('deleted')")
        self.assertEqual(seen, ["pull", "delete"])
        self.assertEqual(pg.locator("#mod-a option").count(), 1)
        pg.select_option("#eng-a", "google"); self.assertTrue(pg.locator("#manage").is_hidden())

    def test_pull_without_online_shows_the_reason_and_sends_nothing(self):
        pg = self.page(); pg.wait_for_selector("#manage:not([hidden])")
        pg.fill("#pull-name", "x:1b"); pg.click("#pull-go")
        pg.wait_for_function("document.querySelector('#verw-msg').textContent.includes('aus')")
        self.assertEqual([u for u in self.out if "/api/pull" in u], [])

    def test_the_browser_is_not_offered_a_translation(self):
        pg = self.page(); pg.wait_for_selector("#sheet .m-tile")
        self.assertEqual(pg.get_attribute("html", "translate"), "no")
        self.assertEqual(pg.get_attribute("meta[name=google]", "content"), "notranslate")
        self.assertEqual(pg.evaluate("document.documentElement.lang"), "en")
        pg.close()

    def test_the_armed_delete_button_falls_back_by_itself(self):
        pg = self.page(); pg.wait_for_selector("#del-go")
        pg.click("#del-go"); self.assertIn("Tap again", pg.locator("#del-go").inner_text())
        pg.wait_for_function("!document.querySelector('#del-go').textContent.includes('Tap again')", timeout=8000)
        pg.close()

    def test_every_tool_page_with_the_shared_header_blocks_the_translation_offer(self):
        for url in ("/tools/avprompt/index.html", "/tools/handbuch/index.html", "/tools/filter/index.html"):
            pg = self.page(); pg.goto(self.srv.base + url); pg.wait_for_selector("#app-header header", state="attached")
            self.assertEqual(pg.get_attribute("html", "translate"), "no", url)
            self.assertEqual(pg.get_attribute("meta[name=google]", "content"), "notranslate", url)
            pg.close()


if __name__ == "__main__":
    unittest.main()


class ModelsImagePageTests(unittest.TestCase):
    """Seite Modelle mit Bildmodellen (Bildanbieter WaveSpeed), Filterschublade und den Angaben aus dem Modellkompass. Nur simuliert."""
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start(); cls.pw = sync_playwright().start(); cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def page(self, online=False):
        ctx = self.br.new_context(viewport={"width": 426, "height": 803}, service_workers="block")
        self.addCleanup(ctx.close)
        pg = ctx.new_page()
        pg.route("**/localhost:11434/**", lambda r: r.fulfill(status=200, content_type="application/json", body=OLLAMA_TAGS))
        self.out = []
        pg.on("request", lambda rq: self.out.append(rq.url))
        pg.goto(self.srv.base + "/tools/models/index.html")
        pg.wait_for_selector("#sheet .m-tile")
        if online:
            pg.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('wavespeed', 'WSKEY')")
            pg.route("**/relay/wavespeed-api/models", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"data": [
                {"model_id": "wavespeed-ai/flux-dev-lora", "type": "text-to-image"}, {"model_id": "acme/portrait-lora", "type": "text-to-image"},
                {"model_id": "acme/plain-image", "type": "text-to-image", "base_price": 0.04, "api_schema": {"api_schemas": [{"type": "model_run", "request_schema": {"properties": {"prompt": {"type": "string", "description": "What to draw"}, "size": {"type": "string", "default": "1024*1024"}}, "required": ["prompt"]}}]}},
                {"model_id": "acme/with-lora", "type": "text-to-image", "api_schema": {"api_schemas": [{"request_schema": {"properties": {"prompt": {"type": "string"}, "loras": {"type": "array"}, "enable_safety_checker": {"type": "boolean", "default": True}}}}]}},
                {"model_id": "acme/clip", "type": "image-to-video"}]})))
        return pg

    def details(self, pg):
        oeffne_details(pg)

    def pick_engine(self, pg, eng):
        pg.select_option("#eng-a", eng); pg.wait_for_timeout(300)

    def test_image_provider_shows_fixed_models_with_a_lora_row_and_privacy(self):
        pg = self.page()
        self.pick_engine(pg, "wavespeed")
        pg.wait_for_function("document.querySelectorAll('#mod-a option').length >= 2")
        self.assertEqual(pg.eval_on_selector_all("#mod-a option", "o => o.map(x => x.value)"), ["moss", "flux"])
        self.details(pg)
        t = pg.locator("#sheet").inner_text()
        self.assertIn("LORA", t.upper()); self.assertIn("moss-image/text-to-image-lora", t)
        self.assertIn("PROVIDER AND PRIVACY", t.upper())
        self.assertIn("seed", t)
        self.assertGreaterEqual(pg.locator(".m-tag").count(), 2)   # image out + LoRA

    def test_the_list_of_the_provider_is_added_with_key_and_online(self):
        pg = self.page(online=True)
        self.pick_engine(pg, "wavespeed")
        pg.wait_for_function("document.querySelectorAll('#mod-a option').length > 2")
        ids = pg.eval_on_selector_all("#mod-a option", "o => o.map(x => x.value)")
        self.assertIn("acme/portrait-lora", ids); self.assertNotIn("acme/clip", ids)
        pg.select_option("#mod-a", "acme/portrait-lora"); self.details(pg)
        self.assertIn("probably", pg.locator("#sheet").inner_text().lower())   # Namenshinweis, nicht bestätigt
        pg.select_option("#mod-a", "acme/plain-image")
        t = pg.locator("#sheet").inner_text()
        self.assertIn("names no lora field", t.lower())     # Schema liegt vor und nennt kein LoRA-Feld
        self.assertIn("What to draw", pg.locator("#sheet").text_content()); self.assertIn("1024*1024", t)   # Beschreibung steht hinter dem i; self.assertIn("$0.040", t)
        pg.select_option("#mod-a", "acme/with-lora")
        self.assertRegex(pg.locator("#sheet").inner_text().lower(), r"lora\s*\n?\s*yes")
        self.assertIn("Accepted schema fields", pg.locator("#sheet").text_content())
        self.assertEqual(pg.locator(".m-fld").all_inner_texts(), ["prompt", "loras", "enable_safety_checker"])   # nur informativ und ungefiltert: jedes Feld des Schemas, ohne Sonderbehandlung

    def test_filter_drawer_is_grouped_and_lora_filter_narrows_the_list(self):
        pg = self.page(online=True)
        pg.click("#fbtn")
        pg.wait_for_selector("#m-fsheet.open")
        self.assertEqual(pg.locator("#m-fsheet .m-fg").count(), 4)   # Art, Ort, Kann, Preis & Schutz: Gruppen im 3-Spalten-Raster (eine Zeile je Gruppe)
        self.assertEqual(pg.locator("#m-fsheet .m-fgrid").first.evaluate("e => getComputedStyle(e).gridTemplateColumns.split(' ').length"), 3)
        self.assertEqual(pg.locator("#m-fsheet .m-x").count(), 1)
        for k in ("cheap", "privat", "offen"): self.assertEqual(pg.locator('#m-fsheet [data-kann=%s]' % k).count(), 1)
        pg.click('#m-fsheet [data-f=art] [data-v=bild]')
        pg.click('#m-fsheet [data-kann=lora]')
        pg.wait_for_function("document.querySelector('#eng-a').value === 'wavespeed'")
        pg.wait_for_function("document.querySelectorAll('#mod-a option').length >= 3")
        ids = pg.eval_on_selector_all("#mod-a option", "o => o.map(x => x.value)")
        self.assertEqual(sorted(ids), ["acme/portrait-lora", "acme/with-lora", "flux", "moss", "wavespeed-ai/flux-dev-lora"])   # with-lora: Schema nennt das Feld
        self.assertEqual(pg.locator("#fbtn .cnt").inner_text(), "2")
        self.assertRegex(pg.locator("#m-fsheet .m-zeig").inner_text(), r"Show \d+ model")   # Live-Trefferzahl im Fuß
        pg.click("#m-fsheet [data-reset]")
        self.assertEqual(pg.locator("#fbtn .cnt").count(), 0)

    def test_text_models_get_context_privacy_and_parameter_explanations(self):
        pg = self.page(); self.details(pg)
        t = pg.locator("#sheet").inner_text()
        self.assertIn("PROVIDER AND PRIVACY", t.upper())
        self.assertIn("offline", t.lower())
        self.assertNotIn("Spread of the word choice", t)   # Erklärung steht hinter dem i, nicht offen
        pg.locator("#sheet .m-ib").first.click()
        self.assertIn("Spread of the word choice", pg.locator("#sheet .m-hint:not([hidden])").first.inner_text())

    def test_steckbrief_sits_on_top_with_remember_rating_and_four_cells(self):
        pg = self.page()
        pos = lambda sel: pg.locator(sel).first.bounding_box()["y"]
        self.assertLess(pos(".m-name"), pos(".m-sb")); self.assertLess(pos(".m-sb"), pos(".m-mine")); self.assertLess(pos(".m-mine"), pos("#m-det"))
        self.assertEqual(pg.locator(".m-sb .m-sb-c").count(), 4)
        self.assertEqual(pg.locator(".m-name .m-merk").count(), 1); self.assertEqual(pg.locator(".m-name .m-note-sel").count(), 1)
        self.assertEqual(pg.evaluate("document.querySelector('#m-det').open"), False)      # Technik eingeklappt
        txt = pg.locator(".m-sb").inner_text().lower()
        self.assertNotIn("null", txt)
        pg.click(".m-merk"); pg.wait_for_selector(".m-merk.on")
        self.assertEqual(pg.locator(".m-merk").evaluate("e => getComputedStyle(e).color"), pg.evaluate("(() => { const d = document.createElement('i'); d.style.color = 'var(--orange)'; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; })()"))   # Amber

    def test_thinking_appears_once_in_the_technical_block(self):
        pg = self.page(); oeffne_details(pg)
        rows = pg.locator("#m-det .m-lab").all_inner_texts()
        self.assertEqual([r for r in rows if r.lower() in ("thinking", "denken")].__len__(), 1)
        self.assertEqual(pg.locator("#m-det .m-set .m-lab:text-is('Thinking')").count(), 1)

    def test_filter_has_price_privacy_and_content_filter_and_they_narrow_engines(self):
        pg = self.page(online=True)
        pg.click("#fbtn"); pg.click("#m-fsheet [data-kann=privat]")
        pg.wait_for_function("[...document.querySelectorAll('#eng-a option')].every(o => ['ollama','litert','wavespeed'].includes(o.value))")
        pg.click("#m-fsheet [data-kann=offen]")
        pg.wait_for_function("[...document.querySelectorAll('#eng-a option')].every(o => ['ollama','litert'].includes(o.value))")   # WaveSpeed: Filter laut Daten „ja“ -> nicht offen
        pg.click("#m-fsheet [data-reset]"); pg.click("#m-fsheet [data-kann=cheap]")
        self.assertEqual(pg.locator("#fbtn .cnt").inner_text(), "1")

    def test_nothing_leaves_the_device_without_online_and_page_stays_read_only(self):
        pg = self.page()
        self.pick_engine(pg, "wavespeed")
        pg.wait_for_timeout(300)
        self.assertEqual([u for u in self.out if u.startswith("http") and not u.startswith(self.srv.base) and "11434" not in u], [])
        self.assertEqual([u for u in self.out if "/relay/" in u], [])


class SharedNotesTests(unittest.TestCase):
    """Gemeinsamer Speicher für Merken, Note, Notiz und Messungen (lib/shared/modellnotizen.js): beide Seiten, alte Speicher werden einmal übernommen."""
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start(); cls.pw = sync_playwright().start(); cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def ctx(self):
        c = self.br.new_context(viewport={"width": 426, "height": 803}, service_workers="block")
        self.addCleanup(c.close)
        c.route("**/localhost:11434/**", lambda r: r.fulfill(status=200, content_type="application/json", body=OLLAMA_TAGS))
        return c

    def test_old_stores_are_taken_over_once_and_left_in_place(self):
        c = self.ctx(); pg = c.new_page()
        pg.goto(self.srv.base + "/tools/models/index.html")
        pg.evaluate("""() => { localStorage.removeItem('heinz_modell_meine'); localStorage.removeItem('heinz_modell_meine_uebernommen');
            localStorage.setItem('heinz_modellkompass_meine', JSON.stringify({'ollama|gpt-oss:20b': {gemerkt: true, note: 4, text: 'aus dem Kompass'}}));
            localStorage.setItem('heinz_model_notes', JSON.stringify({'ollama|gpt-oss:20b': {note: 'von Modelle', meas: [{text: '12 t/s', date: '2026-12-01'}]}})); }""")
        pg.reload(); pg.wait_for_selector(".m-note-in")
        self.assertEqual(pg.locator(".m-note-in").first.input_value(), "aus dem Kompass\nvon Modelle")
        self.assertIn("12 t/s", pg.locator("#sheet").inner_text())
        self.assertEqual(pg.locator(".m-note-sel").first.input_value(), "4")
        self.assertEqual(pg.evaluate("JSON.parse(localStorage.getItem('heinz_modellkompass_meine'))['ollama|gpt-oss:20b'].note"), 4)   # alt bleibt liegen

    def test_a_rating_on_models_shows_in_the_compass_and_back(self):
        c = self.ctx(); pg = c.new_page()
        pg.goto(self.srv.base + "/tools/models/index.html"); pg.wait_for_selector(".m-merk")
        pg.click(".m-merk"); pg.select_option(".m-note-sel", "5")
        pg.fill(".m-note-in", "läuft flott"); pg.dispatch_event(".m-note-in", "change")
        d = pg.evaluate("JSON.parse(localStorage.getItem('heinz_modell_meine'))['ollama|gpt-oss:20b']")
        self.assertEqual((d["gemerkt"], d["note"], d["text"]), (True, 5, "läuft flott"))
        k = c.new_page(); k.goto(self.srv.base + "/tools/modellkompass/index.html"); k.wait_for_selector(".k-gh")
        k.click("[data-grp=ollama]"); k.wait_for_selector('.k-head[data-k="ollama|gpt-oss:20b"]')
        k.click('.k-head[data-k="ollama|gpt-oss:20b"]')
        self.assertEqual(k.locator("[data-note]").first.input_value(), "5")
        self.assertIn("läuft flott", k.locator("[data-text]").first.input_value())
        k.select_option("[data-note]", "2")
        d = k.evaluate("JSON.parse(localStorage.getItem('heinz_modell_meine'))['ollama|gpt-oss:20b']")
        self.assertEqual((d["note"], d["gemerkt"]), (2, True))   # Merken bleibt, nur die Note ändert sich

    def test_measurements_survive_a_change_in_the_compass(self):
        c = self.ctx(); pg = c.new_page()
        pg.goto(self.srv.base + "/tools/models/index.html"); pg.wait_for_selector("#sheet .m-meas-in")
        pg.fill("#sheet .m-meas-in", "9 t/s"); pg.click("#sheet .m-add")
        k = c.new_page(); k.goto(self.srv.base + "/tools/modellkompass/index.html"); k.wait_for_selector(".k-gh")
        k.click("[data-grp=ollama]"); k.wait_for_selector('.k-head[data-k="ollama|gpt-oss:20b"]')
        k.click('.k-head[data-k="ollama|gpt-oss:20b"]'); k.click("[data-merk]")
        self.assertEqual(k.evaluate("JSON.parse(localStorage.getItem('heinz_modell_meine'))['ollama|gpt-oss:20b'].meas[0].text"), "9 t/s")


class KompassUsesSharedSourceTests(unittest.TestCase):
    """Der Modellkompass nimmt die Bildmodelle der WaveSpeed-Liste aus der gemeinsamen Quelle; LoRA nur mit Beleg."""
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start(); cls.pw = sync_playwright().start(); cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def test_list_models_appear_and_lora_is_only_yes_for_the_fixed_ones(self):
        ctx = self.br.new_context(viewport={"width": 426, "height": 803}, service_workers="block"); self.addCleanup(ctx.close)
        pg = ctx.new_page()
        pg.route("**/localhost:11434/**", lambda r: r.fulfill(status=200, content_type="application/json", body=OLLAMA_TAGS))
        pg.route("**/relay/wavespeed-api/models", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"data": [
            {"model_id": "acme/portrait-lora", "type": "text-to-image"}, {"model_id": "acme/clip", "type": "image-to-video"}]})))
        pg.goto(self.srv.base + "/tools/modellkompass/index.html"); pg.wait_for_selector(".k-gh")
        pg.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('wavespeed', 'WSKEY')")
        pg.reload(); pg.wait_for_selector(".k-gh")
        if pg.locator("#k-laden").count(): pg.click("#k-laden"); pg.wait_for_timeout(600)
        pg.click("[data-grp=wavespeed]")
        names = pg.locator('.k-head[data-k^="wavespeed|"] .k-name').all_inner_texts()
        self.assertEqual(sorted(names), ["acme/portrait-lora", "flux", "moss"])   # ohne Schema im Fixture: Namenshinweis bleibt „unbekannt“ im Kompass
        pg.click('.k-head[data-k="wavespeed|acme/portrait-lora"]')
        body = pg.locator(".k-body").inner_text()
        self.assertRegex(body, r"LORA\s*\n?\s*unknown")   # nur ein Namenshinweis: der Kompass sagt nicht „ja“
        pg.click('.k-head[data-k="wavespeed|moss"]')
        self.assertRegex(pg.locator(".k-body").last.inner_text(), r"LORA\s*\n?\s*yes")


class OpenRouterImageFilterTests(unittest.TestCase):
    """Filter „Bilder“ findet Bildmodelle auch bei OpenRouter: Bildausgabe steht in der Liste des Anbieters, nicht in der Medienliste der App."""
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start(); cls.pw = sync_playwright().start(); cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def test_image_filter_lists_openrouter_models_with_image_output(self):
        ctx = self.br.new_context(viewport={"width": 426, "height": 803}, service_workers="block"); self.addCleanup(ctx.close)
        pg = ctx.new_page()
        pg.route("**/localhost:11434/**", lambda r: r.fulfill(status=200, content_type="application/json", body=OLLAMA_TAGS))
        pg.route("**/openrouter.ai/**", lambda r: r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps({"data": [
            {"id": "acme/draw-1", "context_length": 8000, "pricing": {"prompt": "0.000001", "completion": "0.000002"}, "architecture": {"input_modalities": ["text", "image"], "output_modalities": ["text", "image"]}},
            {"id": "acme/chat-1", "context_length": 32000, "pricing": {"prompt": "0", "completion": "0"}, "architecture": {"input_modalities": ["text"], "output_modalities": ["text"]}}]})))
        pg.goto(self.srv.base + "/tools/models/index.html"); pg.wait_for_selector("#sheet .m-tile")
        pg.evaluate("HeinzProviders.setOnlineAllowed(true)")
        pg.reload(); pg.wait_for_selector("#sheet .m-tile")
        pg.click("#fbtn"); pg.click('#m-fsheet [data-f=art] [data-v=bild]'); pg.click("#m-fsheet .m-zeig")
        pg.select_option("#eng-a", "openrouter")
        pg.wait_for_function("document.querySelectorAll('#mod-a option').length >= 1 && document.querySelector('#mod-a').value === 'acme/draw-1'")
        self.assertEqual(pg.eval_on_selector_all("#mod-a option", "o => o.map(x => x.value)"), ["acme/draw-1"])
        self.assertIn("makes images", pg.locator("#sheet").inner_text().lower())
        pg.click("#fbtn"); pg.click('#m-fsheet [data-f=art] [data-v=text]'); pg.click("#m-fsheet .m-zeig")
        pg.wait_for_function("document.querySelector('#mod-a').value === 'acme/chat-1'")
        self.assertEqual(pg.eval_on_selector_all("#mod-a option", "o => o.map(x => x.value)"), ["acme/chat-1"])
