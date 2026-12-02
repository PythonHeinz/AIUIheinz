"""Frag Heinz (lib/hilfe/ and tools/hilfe/): Node tests (parser, ranking, hit rate against tests/hilfe/fragen.json), structure rules, tool.json, browser test of the page."""
import json, os, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from test_embed import ollama_routes
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")


@unittest.skipUnless(NODE, "node fehlt")
class HilfeNodeTests(unittest.TestCase):
    def test_node_tests_pass(self):
        r = subprocess.run([NODE, "--test", "tests/hilfe/hilfe.test.mjs"], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_hit_rate_report(self):
        r = subprocess.run([NODE, "tests/hilfe/bericht.mjs"], cwd=ROOT, capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)
        print("\n" + r.stdout.strip().split("\n")[0])


class HilfeStructureTests(unittest.TestCase):
    def test_tool_json_and_foundation_independence(self):
        with open(os.path.join(ROOT, "tools", "hilfe", "tool.json"), encoding="utf-8") as fh:
            tj = json.load(fh)
        self.assertEqual(tj["id"], "hilfe")
        for k in ("en", "de"):
            self.assertTrue(tj["name"][k] and tj["desc"][k])
        self.assertTrue(os.path.isfile(os.path.join(ROOT, tj["entry"])))
        for f in os.listdir(os.path.join(ROOT, "lib", "hilfe")):                       # the building block never reaches into a tool or the network
            with open(os.path.join(ROOT, "lib", "hilfe", f), encoding="utf-8") as fh:
                src = fh.read()
            self.assertNotIn("/tools/", src.replace("/tools/handbuch/index.html?k=", ""), f)
            self.assertNotIn("XMLHttpRequest", src)


class HilfePageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def page(self):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803})
        page = ctx.new_page()
        self.errors = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.outside = []
        page.on("request", lambda r: self.outside.append(r.url) if not r.url.startswith(self.server.base) and "localhost:11434" not in r.url and "127.0.0.1:9379" not in r.url and not r.url.startswith("data:") else None)   # local engines are not outside
        return ctx, page

    def test_ask_find_chapter_open_and_honest_empty(self):
        ctx, page = self.page()
        page.goto(self.server.base + "/tools/hilfe/index.html")
        page.wait_for_selector("html[data-hilfe=ready]")
        page.evaluate("window.Heinz.setLang('de')")
        self.assertGreaterEqual(page.locator("#vorschlaege .pill").count(), 4)
        page.fill("#q", "Wie weise ich dem Heinz Chat eine Konfiguration zu?")
        page.click("#go")
        page.wait_for_selector(".hl-k.top")
        self.assertEqual(page.locator(".hl-k.top .hl-id").inner_text(), "C4")
        self.assertIn("nicht am Gerät bestätigt", page.inner_text(".hl-k.top"))
        self.assertIn("q=", page.url)
        page.fill("#q", "Wie koche ich Nudeln?")
        page.click("#go")
        page.wait_for_selector(".hl-n")
        self.assertEqual(page.locator(".hl-k").count(), 0)
        page.fill("#q", "Wie lege ich Heinz UI als App auf den Startbildschirm?")
        page.click("#go")
        self.assertIn("noch nicht geschrieben", page.inner_text(".hl-n"))
        page.fill("#q", "Wie hänge ich ein Foto an?")
        page.click("#go")
        page.click(".hl-k.top")
        page.wait_for_url("**/tools/handbuch/index.html?k=*")
        self.assertEqual(self.errors, [])
        self.assertEqual(self.outside, [], "nothing leaves the device")
        ctx.close()

    def test_english_ui_and_deep_link(self):
        ctx, page = self.page()
        page.goto(self.server.base + "/tools/hilfe/index.html?q=Online-Modelle")
        page.wait_for_selector(".hl-k")
        page.evaluate("window.Heinz.setLang('en')")
        page.wait_for_function("document.getElementById('go').textContent === 'Search'")
        self.assertIn("manual", page.inner_text("#intro"))
        ctx.close()

    def test_context_from_a_tool_prefers_its_chapters_and_leads_back(self):
        ctx, page = self.page()
        page.goto(self.server.base + "/tools/hilfe/index.html?von=docheinz&q=Wie%20mache%20ich%20Fotos%3F")
        page.wait_for_selector(".hl-k.top")
        page.evaluate("window.Heinz.setLang('de')")
        self.assertEqual(page.locator(".hl-k.top .hl-id").inner_text(), "C31")       # docHeinz photographs book pages
        self.assertIn("Gefragt aus", page.inner_text("#ctx"))
        self.assertTrue(page.locator("header .ib").get_attribute("href").startswith("/tools/docheinz"))
        page.click("#ctx-off")
        page.wait_for_function("document.querySelector('.hl-k.top .hl-id').textContent === 'C21'")   # without context the chat chapter wins the tie
        self.assertEqual(page.locator("#ctx").inner_text(), "")
        self.assertNotIn("von=", page.url)
        page.goto(self.server.base + "/tools/hilfe/index.html?von=%3Cb%3Ex%3C%2Fb%3E")      # unsafe id is ignored, nothing is injected
        page.wait_for_selector("html[data-hilfe=ready]")
        self.assertEqual(page.locator("#ctx b").count(), 0)
        self.assertEqual(self.errors, [])
        ctx.close()

    def sem_page(self, **kw):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803})
        page = ctx.new_page(); self.errors = []; self.calls = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.outside = []
        page.on("request", lambda r: self.outside.append(r.url) if not r.url.startswith(self.server.base) and "11434" not in r.url and "9379" not in r.url and not r.url.startswith("data:") else None)
        page.route("**/localhost:11434/**", ollama_routes(self, **kw))
        page.route("**/127.0.0.1:9379/**", lambda route: route.abort())                    # LiteRT-LM not running
        page.goto(self.server.base + "/tools/hilfe/index.html"); page.wait_for_selector("html[data-hilfe=ready]")
        page.evaluate("window.Heinz.setLang('de')")
        return ctx, page

    def embed_calls(self): return [c for c in self.calls if c[0] == "/api/embed"]

    def test_meaning_switch_default_off_asks_before_building_and_can_be_cancelled(self):
        ctx, page = self.sem_page()
        self.assertFalse(page.is_checked("#sem-sw"))
        self.assertEqual(self.embed_calls(), [])                                        # off: no engine call at all
        page.click("#sem-sw")
        page.wait_for_selector("#sem-plan")
        self.assertIn("Speicher", page.inner_text("#sem-plan")); self.assertIn("Abschnitte", page.inner_text("#sem-plan"))
        self.assertEqual(self.embed_calls(), [])                                        # nothing is built before the confirmation
        self.assertIn("embeddinggemma", page.inner_text("#sem-model"))                  # engine and model can be chosen
        page.click("#sem-cancel")
        self.assertFalse(page.is_checked("#sem-sw")); self.assertEqual(page.locator("#sem-plan").count(), 0)
        self.assertEqual(page.evaluate("localStorage.getItem('heinz_embed_on')"), "false")
        self.assertEqual(self.embed_calls(), []); self.assertEqual(self.errors, []); self.assertEqual(self.outside, [])
        ctx.close()

    def test_meaning_switch_builds_index_survives_reload_and_switches_off(self):
        ctx, page = self.sem_page()
        page.click("#sem-sw"); page.wait_for_selector("#sem-go"); page.click("#sem-go")
        page.wait_for_function("document.getElementById('sem-msg') && document.getElementById('sem-msg').textContent.includes('bereit')", timeout=30000)
        self.assertTrue(len(self.embed_calls()) >= 1)
        page.fill("#q", "Wie exportiere ich?"); page.click("#go")
        page.wait_for_selector(".hl-k")
        page.reload(); page.wait_for_selector("html[data-hilfe=ready]")                 # IndexedDB keeps the index, the switch stays on
        self.assertTrue(page.is_checked("#sem-sw")); self.assertEqual(page.locator("#sem-plan").count(), 0)
        n = len(self.embed_calls())
        page.fill("#q", "Wie hänge ich ein Foto an?"); page.click("#go"); page.wait_for_function("decodeURIComponent(location.search).includes('Foto')")
        self.assertGreater(len(self.embed_calls()), n)                                  # the question itself is embedded
        page.click("#sem-sw")
        self.assertFalse(page.is_checked("#sem-sw"))
        n = len(self.embed_calls()); page.fill("#q", "Wie sichere ich meine Daten?"); page.click("#go"); page.wait_for_function("decodeURIComponent(location.search).includes('sichere')"); page.wait_for_timeout(200)
        self.assertEqual(len(self.embed_calls()), n)                                    # off again: word search only
        page.click("#sem-sw"); page.wait_for_timeout(300)
        self.assertEqual(page.locator("#sem-plan").count(), 0)                          # still built, no second confirmation
        self.assertEqual(self.errors, []); self.assertEqual(self.outside, [])
        ctx.close()

    def test_meaning_failure_keeps_word_search_working(self):
        ctx, page = self.sem_page(fail=404)
        page.click("#sem-sw"); page.wait_for_selector("#sem-go"); page.click("#sem-go")
        page.wait_for_selector("#sem-msg", timeout=30000)
        self.assertNotEqual(page.inner_text("#sem-msg").strip(), "")
        page.fill("#q", "Wie exportiere ich?"); page.click("#go")
        page.wait_for_selector(".hl-k")                                                 # word search still answers
        self.assertEqual(self.errors, [])
        ctx.close()

    def test_not_found_button_stores_locally_and_copies_list(self):
        ctx, page = self.page()
        page.goto(self.server.base + "/tools/hilfe/index.html"); page.wait_for_selector("html[data-hilfe=ready]")
        page.evaluate("window.Heinz.setLang('de')")
        self.assertEqual(page.locator("#miss").count(), 0)                              # nothing asked yet
        page.fill("#q", "Wie viele Planeten hat das Sonnensystem?"); page.click("#go")
        page.wait_for_selector("#miss"); page.click("#miss")
        self.assertIn("gemerkt", page.inner_text("#vermisst"))
        stored = json.loads(page.evaluate("localStorage.getItem('heinz_hilfe_vermisst')"))
        self.assertEqual(stored, [{"frage": "Wie viele Planeten hat das Sonnensystem?", "erwartet": []}])
        self.assertIn("(1)", page.inner_text("#miss-copy"))
        self.assertEqual(self.errors, []); self.assertEqual(self.outside, [])           # no network for this
        ctx.close()

    def ai_page(self, chat):
        ctx, page = self.sem_page(tags=("gemma2:2b", "embeddinggemma:latest"))
        base = ollama_routes(self, tags=("gemma2:2b", "embeddinggemma:latest"))
        def h(route):
            if route.request.url.endswith("/api/chat"):
                self.chats.append(json.loads(route.request.post_data or "{}")); return chat(route)
            return base(route)
        page.unroute("**/localhost:11434/**"); page.route("**/localhost:11434/**", h)
        return ctx, page

    def test_write_answer_with_button_streams_checks_chapters_and_falls_back(self):
        self.chats = []
        def ok(route):
            lines = [{"message": {"content": "Tippe auf Exportieren [C22] "}, "done": False}, {"message": {"content": "und erfundene [C99] bleibt weg."}, "done": False}, {"done": True}]
            route.fulfill(status=200, content_type="application/x-ndjson", body="\n".join(json.dumps(x) for x in lines) + "\n")
        ctx, page = self.ai_page(ok)
        page.fill("#q", "Wie sichere ich alle meine Daten?"); page.click("#go"); page.wait_for_selector(".hl-k")
        self.assertEqual(self.chats, [])                                              # not before the button
        page.wait_for_selector("#ai-go"); page.click("#ai-go")
        page.wait_for_selector(".hl-at", timeout=15000)
        page.wait_for_function("document.querySelector('.hl-at') && document.querySelector('.hl-at').textContent.includes('bleibt weg')", timeout=15000)
        txt = page.inner_text(".hl-at"); self.assertIn("Exportieren", txt); self.assertNotIn("C99", txt)
        self.assertIn("gemma2:2b", page.inner_text("#antwort")); self.assertIn("irren", page.inner_text("#antwort"))
        body = self.chats[-1]; self.assertTrue(body["stream"]); self.assertIn("Auszüge aus dem Handbuch", json.dumps(body["messages"], ensure_ascii=False))
        self.assertIn("Frage: Wie sichere", json.dumps(body["messages"], ensure_ascii=False))
        self.assertEqual(page.locator(".hl-k").count() > 0, True)                      # the cards stay
        self.assertEqual(self.errors, []); ctx.close()

    def test_write_answer_failure_keeps_cards_and_explains(self):
        self.chats = []
        ctx, page = self.ai_page(lambda route: route.fulfill(status=500, body="boom"))
        page.fill("#q", "Wie sichere ich alle meine Daten?"); page.click("#go"); page.wait_for_selector("#ai-go"); page.click("#ai-go")
        page.wait_for_selector("#antwort .hl-n", timeout=15000)
        self.assertIn("nicht geantwortet", page.inner_text("#antwort")); self.assertGreater(page.locator(".hl-k").count(), 0)
        self.assertEqual(page.locator("#ai-go").count(), 1)                            # can be tried again
        ctx.close()

    def test_choosing_litert_runs_the_answer_on_litert_and_says_so(self):
        self.chats = []; posts = []
        ctx, page = self.sem_page(tags=("gemma2:2b", "embeddinggemma:latest"))
        def lit(route):
            if route.request.method == "GET":
                return route.fulfill(status=200, content_type="application/json", body=json.dumps({"data": [{"id": "gemma4-e2b"}, {"id": "embeddinggemma2"}]}))
            posts.append(route.request.url)
            route.fulfill(status=200, content_type="text/event-stream", body='data: {"choices":[{"delta":{"content":"LITERT-ANTWORT [C22]"}}]}\n\ndata: [DONE]\n\n')
        page.unroute("**/127.0.0.1:9379/**"); page.route("**/127.0.0.1:9379/**", lit)
        page.fill("#q", "Wie sichere ich alle meine Daten?"); page.click("#go"); page.wait_for_selector("#ai-model")
        self.assertIn("Gefunden", page.inner_text("#antwort"))                         # German text, not the English fallback
        self.assertNotIn("embeddinggemma2", page.inner_text("#antwort"))              # embedding models are no answer models
        page.select_option("#ai-model", label="litert · gemma4-e2b"); page.click("#ai-go")
        page.wait_for_function("document.querySelector('.hl-at') && document.querySelector('.hl-at').textContent.includes('LITERT-ANTWORT')", timeout=15000)
        self.assertIn("litert · gemma4-e2b", page.inner_text("#antwort")); self.assertEqual(len(posts), 1)
        self.assertEqual([c for c in self.calls if c[0] == "/api/chat"], [])          # nothing went to Ollama
        ctx.close()


if __name__ == "__main__":
    unittest.main()
