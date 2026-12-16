"""Zuordnung der Bildmodelle (heinz_zuordnung): Ausprobieren im Dashboard ändert nichts, erst die Knöpfe auf der Seite „Bilder“. Nur simuliert."""
import json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from test_bild_erzeugen import FakeImageRouter
from test_pages import FakeOllama, VIEWPORT
from playwright.sync_api import sync_playwright

GEN = lambda model, provider="openrouter": json.dumps({"provider": provider, "model": model, "aspect": "1:1", "n": 1})


class ZuordnungTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server().start(); cls.pw = sync_playwright().start(); cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.srv.stop()

    def new_page(self, speicher):
        page = self.browser.new_context(viewport=VIEWPORT).new_page()
        page.add_init_script("if (!sessionStorage.getItem('da')) { sessionStorage.setItem('da', '1'); const s = %s; Object.keys(s).forEach((k) => localStorage.setItem(k, s[k])); }" % json.dumps(speicher))
        self.errors = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.ollama = FakeOllama(page); self.router = FakeImageRouter(page)
        return page

    def chat(self, page):
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")

    def z(self, page):
        return page.evaluate("HeinzProviders.zuordnung()")

    def test_first_read_takes_over_once_and_later_trying_changes_nothing(self):
        page = self.new_page({"heinz_gen": GEN("img/a")})
        self.chat(page)
        self.assertEqual((self.z(page)["chatBild"]["model"], self.z(page)["compBild"]), ("img/a", "img/a"))
        page.evaluate("localStorage.setItem('heinz_gen', %s)" % json.dumps(GEN("img/b")))
        self.chat(page)
        self.assertEqual((self.z(page)["chatBild"]["model"], self.z(page)["compBild"]), ("img/a", "img/a"))
        self.assertEqual(self.errors, [])

    def test_an_image_only_provider_is_never_taken_over_for_the_chat(self):
        page = self.new_page({"heinz_gen": GEN("moss", "wavespeed")})
        self.chat(page)
        self.assertEqual(self.z(page), {"chatBild": None, "compBild": ""})

    def test_only_the_buttons_on_the_images_page_change_the_assignment(self):
        page = self.new_page({"heinz_online": "true", "heinz_keys": json.dumps({"openrouter": "k"}), "heinz_zuordnung": json.dumps({"chatBild": None, "compBild": ""}), "heinz_gen": GEN("img/maker")})
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.evaluate("(async () => { const m = await import('/lib/dashboard/menu.js'); m.openMenu('bild'); })()")
        page.wait_for_selector("#bild-erz #gen-model", state="attached", timeout=10000)
        self.assertEqual(page.inner_text("#zu-chat"), "none")
        page.click("#zu-chat-setzen"); page.click("#zu-comp-setzen")
        self.assertEqual((self.z(page)["chatBild"]["model"], self.z(page)["compBild"]), ("img/maker", "img/maker"))
        self.assertIn("img/maker", page.inner_text("#zu-chat"))
        page.click("#zu-chat-weg")
        self.assertIsNone(self.z(page)["chatBild"])
        self.assertEqual(page.inner_text("#zu-chat"), "none")
        self.assertEqual(self.errors, [])


if __name__ == "__main__":
    unittest.main()
