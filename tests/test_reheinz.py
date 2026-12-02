"""ReHeinz (tools/reheinz/): Info- und Downloadseite zur nativen App ReHeinz338. Struktur, Links, EN/DE, keine Anfrage nach außen beim Laden."""
import json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APK = "https://github.com/PythonHeinz/ReHeinz338/releases/tag/latest"


class ReheinzStructureTests(unittest.TestCase):
    def test_tool_json_and_old_web_version_gone(self):
        with open(os.path.join(ROOT, "tools", "reheinz", "tool.json"), encoding="utf-8") as fh:
            tj = json.load(fh)
        self.assertEqual(tj["id"], "reheinz")
        for k in ("en", "de"):
            self.assertTrue(tj["name"][k] and tj["desc"][k])
        self.assertTrue(os.path.isfile(os.path.join(ROOT, tj["entry"])))
        for gone in ("mod", "ui", "main.js", "pruefstand.html", "pruefstand.js"):
            self.assertFalse(os.path.exists(os.path.join(ROOT, "tools", "reheinz", gone)), gone)


class ReheinzPageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start()
        cls.pw = sync_playwright().start()
        cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def test_links_texts_and_no_outside_request(self):
        ctx = self.br.new_context(viewport={"width": 426, "height": 803})
        pg = ctx.new_page()
        outside = []
        pg.on("request", lambda r: outside.append(r.url) if not r.url.startswith(self.srv.base) and not r.url.startswith("data:") else None)
        pg.goto(self.srv.base + "/tools/reheinz/index.html")
        pg.wait_for_selector("#rh-apk")
        self.assertEqual(pg.get_attribute("#rh-apk", "href"), APK)
        h = pg.get_attribute("#rh-open", "href")
        for part in ("package=de.heinz.reheinz338", "scheme=reheinz338", "S.browser_fallback_url="):
            self.assertIn(part, h)
        self.assertIn("k=C38", pg.get_attribute("#rh-doc", "href"))
        en = pg.inner_text("#rh-open")
        pg.evaluate("Heinz.setLang ? Heinz.setLang('de') : null")
        pg.wait_for_timeout(200)
        texts = pg.evaluate("[...document.querySelectorAll('[data-i]')].map(e => e.textContent)")
        self.assertTrue(all(t.strip() for t in texts))
        self.assertEqual(outside, [], outside)
        self.assertTrue(en)
        ctx.close()


if __name__ == "__main__":
    unittest.main()
