"""Frag Heinz (lib/hilfe/ and tools/hilfe/): Node tests (parser, ranking, hit rate against tests/hilfe/fragen.json), structure rules, tool.json, browser test of the page."""
import json, os, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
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
        page.on("request", lambda r: self.outside.append(r.url) if not r.url.startswith(self.server.base) and not r.url.startswith("data:") else None)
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


if __name__ == "__main__":
    unittest.main()
