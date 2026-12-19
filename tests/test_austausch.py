"""Hub: Austausch Handy/Tablet (Strang AIUIheinz-Austausch, Stufe 2): Bereitstellen mit Auswahl, wartende Pakete, Hinweisband.
Simuliert: der Hub am Handy gegen einen echten server.py; das Paket des Tablets wird per PUT ins Fach vom-tablet gelegt."""
import json, os, shutil, sys, unittest, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

SEED = """async () => { const { HeinzStore } = await import('/lib/store.js'); await HeinzStore.open();
    await HeinzStore.set('heinz_szenenwerkstatt', { stuecke: [{ id: 's1', name: 'Erstes', besetzung: ['f1'] }], szenen: [], figuren: [{ id: 'f1', name: 'Anna', kern: 'Test' }] }); }"""


SEED_COMPANION = """async () => { const M = await import('/tools/companion/mod/daten.js'); await M.start(); const c = M.neu('figur', 'Anna Tausch');
    await M.aendern((d) => { d.liste.push(c); }); await M.verlaufSetzen(c.id, [{ role: 'user', text: 'Hallo Anna' }, { role: 'assistant', text: 'Hallo!' }]);
    const a = M.neu('figur', 'Geheim Archiv'); a.archiv = true; await M.aendern((d) => { d.liste.push(a); }); return c.id; }"""


class AustauschHubTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server(extra=["--ollama-url", "http://127.0.0.1:1", "--litert-url", "http://127.0.0.1:1"]).start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def setUp(self):
        shutil.rmtree(os.path.join(self.server.data, "austausch"), ignore_errors=True)      # jede Probe beginnt ohne Pakete (der Server ist für alle gemeinsam)
        self.ctx = self.browser.new_context(viewport={"width": 426, "height": 803}); self.pg = self.ctx.new_page()
        self.errors = []; self.pg.on("pageerror", lambda e: self.errors.append(str(e)))

    def tearDown(self):
        self.ctx.close()

    def hub(self):
        self.pg.goto(self.server.base + "/"); self.pg.wait_for_selector("[data-area=setup]"); self.pg.click("[data-area=setup]"); self.pg.wait_for_selector("#ex-sec")

    def tablet_legt_paket(self, datum):
        paket = {"art": "heinz-austausch", "version": 1, "werkzeug": "szenenwerkstatt", "geraet": "tablet", "datum": datum, "inhalt": {"art": "heinz-szenenwerkstatt", "stuecke": [], "szenen": [], "figuren": []}}
        req = urllib.request.Request(self.server.base + "/api/austausch/vom-tablet/szenenwerkstatt", data=json.dumps(paket).encode(), method="PUT", headers={"X-Heinz": "1", "Content-Type": "application/json"})
        urllib.request.urlopen(req, timeout=3).read()

    def test_provide_with_tick_and_the_waiting_package_with_notice(self):
        self.pg.goto(self.server.base + "/"); self.pg.evaluate(SEED)
        self.hub()
        self.assertEqual(self.pg.locator("[data-ex-tw=szenenwerkstatt]").is_checked(), True)
        self.assertEqual(self.pg.locator(".notice [data-ex-holen]").count(), 0)                     # nothing waits yet
        self.pg.click("[data-ex-tw=szenenwerkstatt]")                                               # untick: nothing is provided
        self.pg.click("#ex-geben"); self.pg.wait_for_function("document.querySelector('#ex-sec .help').textContent.trim() !== ''")
        self.assertFalse(os.path.exists(os.path.join(self.server.data, "austausch", "vom-handy", "szenenwerkstatt.json")))
        self.pg.click("[data-ex-tw=szenenwerkstatt]"); self.pg.click("#ex-geben")
        paket = os.path.join(self.server.data, "austausch", "vom-handy", "szenenwerkstatt.json")
        for _ in range(50):
            if os.path.exists(paket): break
            self.pg.wait_for_timeout(100)
        with open(paket, encoding="utf-8") as f:
            p = json.load(f)
        self.assertEqual((p["geraet"], p["werkzeug"], [x["name"] for x in p["inhalt"]["figuren"]]), ("handy", "szenenwerkstatt", ["Anna"]))
        self.assertNotIn("einstellungen", p["inhalt"])
        # das Tablet legt ein Paket ab: der Hub zeigt Hinweisband und „neu“, nach dem Ansehen verschwindet das Band
        self.tablet_legt_paket("2026-12-20T10:00:00.000Z")
        self.hub(); self.pg.wait_for_selector(".notice [data-ex-holen=szenenwerkstatt]")
        self.assertIn("/tools/szenenwerkstatt/index.html#einstellungen", self.pg.get_attribute(".notice [data-ex-holen=szenenwerkstatt]", "href"))
        self.pg.evaluate("async () => { const A = await import('/lib/shared/austausch.js'); A.markiereGesehen('szenenwerkstatt', '2026-12-20T10:00:00.000Z'); }")
        self.hub(); self.pg.wait_for_selector("#ex-sec [data-ex-holen=szenenwerkstatt]"); self.assertEqual(self.pg.locator(".notice [data-ex-holen]").count(), 0)
        self.tablet_legt_paket("2026-12-20T11:00:00.000Z")                                         # ein neueres Paket meldet sich wieder
        self.hub(); self.pg.wait_for_selector(".notice [data-ex-holen=szenenwerkstatt]")
        self.assertEqual(self.errors, [])

    def test_companions_travel_as_text_without_archive_and_the_tablet_takes_them_over(self):
        from test_phoneproxy import start_proxy
        proc, port = start_proxy(self.server.base)
        tablet = self.browser.new_context(viewport={"width": 426, "height": 803}); tg = tablet.new_page(); fehler = []; tg.on("pageerror", lambda e: fehler.append(str(e)))
        try:
            self.pg.goto(self.server.base + "/"); cid = self.pg.evaluate(SEED_COMPANION)
            self.hub(); self.pg.click("#ex-geben")
            paket = os.path.join(self.server.data, "austausch", "vom-handy", "companion.json")
            for _ in range(50):
                if os.path.exists(paket): break
                self.pg.wait_for_timeout(100)
            with open(paket, encoding="utf-8") as f:
                text = f.read(); p = json.loads(text)
            namen = [x["figur"]["name"] for x in p["inhalt"]["figuren"]]
            self.assertIn("Anna Tausch", namen); self.assertNotIn("Geheim Archiv", namen); self.assertNotIn("Geheim Archiv", text)
            self.assertEqual([m["text"] for x in p["inhalt"]["figuren"] if x["figur"]["name"] == "Anna Tausch" for m in x["verlauf"]], ["Hallo Anna", "Hallo!"])
            # Tablet: holen, Liste mit „neu“, übernehmen; Verlauf kommt mit
            tg.goto("http://localhost:%d/tools/companion/admin.html" % port); tg.wait_for_selector("#ad-tausch-holen"); tg.click("#ad-tausch-holen")
            tg.wait_for_selector("[data-tausch-ein]"); self.assertGreaterEqual(tg.locator("[data-tausch-ein]").count(), 2)
            tg.evaluate("() => { const b = [...document.querySelectorAll('[data-tausch-ein]')].find((x) => x.parentElement.textContent.includes('Anna Tausch')); b.click(); }")
            tg.wait_for_function("async () => { const M = await import('/tools/companion/mod/daten.js'); return M.lesen().liste.some((c) => c.name === 'Anna Tausch'); }")
            self.assertEqual(tg.evaluate("async (id) => { const M = await import('/tools/companion/mod/daten.js'); return M.verlauf(id).map((m) => m.text); }", cid), ["Hallo Anna", "Hallo!"])
            self.assertEqual(fehler, []); self.assertEqual(self.errors, [])
        finally:
            tablet.close(); proc.terminate(); proc.wait(timeout=5)


if __name__ == "__main__":
    unittest.main()
