#!/usr/bin/env python3
"""AVprompt (tools/avprompt/): Hub-Kachel, Oberfläche (Playwright, Pixel-Viewport 426 x 803), Node-Test des Zusammenbaus.
Es gehen keine Anfragen nach außen. Echte Tastatur-Diktat und Handy-Zwischenablage gibt es nur am Gerät."""
import json, os, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
URL = "/tools/avprompt/index.html"


@unittest.skipUnless(NODE, "node fehlt")
class Zusammenbau(unittest.TestCase):
    def test_node_test_besteht(self):
        r = subprocess.run([NODE, os.path.join(ROOT, "tests", "avprompt", "bauen.test.mjs")], capture_output=True, text=True, cwd=ROOT)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class Oberflaeche(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def seite(self, w=426, h=803, lang="en", theme=None):
        ctx = self.browser.new_context(viewport={"width": w, "height": h})
        page = ctx.new_page()
        self.extern = []
        page.on("request", lambda r: self.extern.append(r.url) if not r.url.startswith(self.server.base) and not r.url.startswith("data:") else None)
        page.add_init_script("localStorage.setItem('heinz_settings', JSON.stringify({lang:'%s'%s}))" % (lang, (",theme:'%s'" % theme) if theme else ""))
        page.goto(self.server.base + URL)
        page.wait_for_function("window.__avpromptReady === true || window.__avpromptFail === true", timeout=8000)
        self.assertFalse(page.evaluate("!!window.__avpromptFail"), "Katalog nicht geladen")
        return ctx, page

    def test_tool_json_und_hub(self):
        tj = json.load(open(os.path.join(ROOT, "tools", "avprompt", "tool.json"), encoding="utf-8"))
        self.assertEqual(tj["id"], "avprompt"); self.assertEqual(tj["area"], "tools")
        for k in ("name", "desc"):
            self.assertTrue(tj[k]["en"] and tj[k]["de"])
        ctx, page = self.seite()
        try:
            page.goto(self.server.base + "/")
            page.click("[data-area=tools]")
            page.wait_for_timeout(300)
            kachel = page.locator("[data-tool=avprompt]")
            self.assertEqual(kachel.count(), 1)
            kachel.click()
            page.wait_for_url("**/tools/avprompt/index.html")
        finally:
            ctx.close()

    def test_seite_laedt_und_zeigt_karten(self):
        ctx, page = self.seite()
        try:
            self.assertGreaterEqual(page.locator(".av-card").count(), 10)
            self.assertEqual(page.locator("#profil option").first.get_attribute("value"), "gemini-bild")
            self.assertEqual(self.extern, [], "keine Anfragen nach außen")
            self.assertEqual(page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), True, "kein Querlauf auf 426 px")
        finally:
            ctx.close()

    def test_prompt_wird_live_gebaut_und_kopiert(self):
        ctx, page = self.seite()
        try:
            ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=self.server.base)
            page.fill("#f-subjekt", "an old fisherman")
            page.fill("#f-handlung", "mends a net")
            page.fill("#f-ort", "on a pier")
            page.locator(".av-card[data-gruppe=licht] > summary").click()
            page.locator(".av-card[data-gruppe=licht] .av-chip[data-id='licht.weich']").click()
            val = page.input_value("#v-text")
            self.assertEqual(val, "An old fisherman, mends a net, on a pier, soft diffused light.")
            page.click("#v-copy")
            page.wait_for_timeout(200)
            self.assertEqual(page.evaluate("navigator.clipboard.readText()"), val)
        finally:
            ctx.close()

    def test_szenenvorlage_belegt_vor_und_laesst_aendern(self):
        ctx, page = self.seite()
        try:
            page.locator("#szene-card > summary").click()
            page.locator("[data-szene='szene.portraet']").click()
            self.assertEqual(page.locator(".av-chip[data-id='linse.85'][aria-pressed=true]").count(), 1)
            page.locator(".av-card[data-gruppe=kamera] > summary").click()
            page.locator(".av-chip[data-id='linse.50']").click()
            self.assertEqual(page.locator(".av-chip[data-id='linse.85'][aria-pressed=true]").count(), 0)
            self.assertEqual(page.locator(".av-chip[data-id='linse.50'][aria-pressed=true]").count(), 1)
        finally:
            ctx.close()

    def test_videoart_zeigt_videokarten_und_veo_einstellungen(self):
        ctx, page = self.seite()
        try:
            self.assertEqual(page.locator(".av-card[data-gruppe=bewegung]").count(), 0)
            page.click("#art [data-art=video]")
            self.assertEqual(page.locator(".av-card[data-gruppe=bewegung]").count(), 1)
            self.assertEqual(page.input_value("#profil"), "veo")
            page.fill("#f-subjekt", "a fox"); page.fill("#f-handlung", "trots"); page.fill("#f-ort", "in snow")
            page.locator(".av-card[data-gruppe=dauer] > summary").click()
            page.locator(".av-chip[data-id='dauer.8s']").click()
            self.assertIn("8 s", page.inner_text("#v-set"))
            self.assertNotIn("8 s", page.input_value("#v-text"))
        finally:
            ctx.close()

    def test_ausschluss_je_profil(self):
        ctx, page = self.seite()
        try:
            page.locator(".av-more > summary").click()
            page.fill("#f-ausschluss", "cars")
            self.assertNotIn("cars", page.input_value("#v-text"))
            self.assertIn("cars", page.inner_text("#v-hints"))
        finally:
            ctx.close()

    def test_handbearbeitung_und_neu_bauen(self):
        ctx, page = self.seite()
        try:
            page.fill("#f-subjekt", "a cat"); page.fill("#f-handlung", "sleeps"); page.fill("#f-ort", "on a sofa")
            page.fill("#v-text", "my own text")
            self.assertTrue(page.locator("#v-rebuild").is_visible())
            page.fill("#f-ort", "on a bed")
            self.assertEqual(page.input_value("#v-text"), "my own text", "Handtext bleibt")
            page.click("#v-rebuild")
            self.assertIn("on a bed", page.input_value("#v-text"))
        finally:
            ctx.close()

    def test_entwurf_bleibt_nach_neuladen_und_looks(self):
        ctx, page = self.seite()
        try:
            page.fill("#f-subjekt", "a lighthouse")
            page.locator(".av-card[data-gruppe=stimmung] > summary").click()
            page.locator(".av-chip[data-id='stimmung.ruhig']").click()
            page.locator("#looks-card > summary").click()
            page.fill("#look-name", "Mein Look")
            page.click("#look-save")
            page.wait_for_timeout(700)
            page.reload()
            page.wait_for_function("window.__avpromptReady === true")
            self.assertEqual(page.input_value("#f-subjekt"), "a lighthouse")
            self.assertEqual(page.locator(".av-chip[data-id='stimmung.ruhig'][aria-pressed=true]").count(), 1)
            self.assertEqual(page.locator("#looks .av-chip").first.text_content(), "Mein Look")
        finally:
            ctx.close()

    def test_eigener_begriff_und_platzhalter(self):
        ctx, page = self.seite()
        try:
            page.locator(".av-card[data-gruppe=stimmung] > summary").click()
            page.locator(".av-card[data-gruppe=stimmung] .av-own input").fill("quietly hopeful")
            page.locator(".av-card[data-gruppe=stimmung] .av-own button").click()
            page.fill("#f-subjekt", "a girl"); page.fill("#f-handlung", "waits"); page.fill("#f-ort", "at a station")
            self.assertIn("quietly hopeful", page.input_value("#v-text"))
            page.click("#art [data-art=video]")
            page.locator(".av-card[data-gruppe=ton] > summary").click()
            page.locator(".av-chip[data-id='ton.musik']").click()
            page.fill("#t-ton\\.musik", "calm piano")
            self.assertIn("Music: calm piano.", page.input_value("#v-text"))
        finally:
            ctx.close()

    def test_deutsch_und_hell_ohne_ueberlauf(self):
        ctx, page = self.seite(lang="de", theme="lt")
        try:
            self.assertIn("Deutsch", page.inner_text("#sprache"))
            self.assertEqual(page.text_content("#art [data-art=bild]"), "Bild")
            self.assertTrue(page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
            page.set_viewport_size({"width": 426, "height": 400})
            page.wait_for_timeout(300)
            box = page.locator("#vorschau").bounding_box()
            foot = page.locator(".av-foot").bounding_box()
            self.assertLessEqual(box["y"] + box["height"], foot["y"] + 1)
            self.assertLessEqual(foot["y"] + foot["height"], 401)
            self.assertGreaterEqual(page.locator("#vorschau").evaluate("e => e.clientHeight"), 100)
            self.assertTrue(page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        finally:
            ctx.close()

    def test_sprachwechsel_aendert_prompttext_nur_ueber_umschalter(self):
        ctx, page = self.seite()
        try:
            page.fill("#f-subjekt", "ein Fischer"); page.fill("#f-handlung", "flickt"); page.fill("#f-ort", "am Steg")
            page.locator(".av-card[data-gruppe=licht] > summary").click()
            page.locator(".av-chip[data-id='licht.weich']").click()
            page.click("#sprache [data-s=de]")
            self.assertIn("Weiches", page.input_value("#v-text"))
        finally:
            ctx.close()


if __name__ == "__main__":
    unittest.main()
