"""Companions (tools/companion/): Kachel und Eintrag im Hub, Chatseite, Admin-Board, Speichern auf dem Gerät, keine Anfrage nach außen. Nur erfundene Platzhalter."""
import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright


class CompanionPageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start()
        cls.pw = sync_playwright().start()
        cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def page(self, path):
        ctx = self.br.new_context(viewport={'width': 426, 'height': 803})
        pg = ctx.new_page()
        self.errors, self.outside = [], []
        pg.on('pageerror', lambda e: self.errors.append(str(e)))
        pg.on('request', lambda r: None if r.url.startswith((self.srv.base, 'data:', 'http://localhost:', 'http://127.0.0.1:')) else self.outside.append(r.url))
        pg.goto(self.srv.base + path)
        return ctx, pg

    def check(self, ctx):
        self.assertEqual(self.errors, []); self.assertEqual(self.outside, [])
        ctx.close()

    def test_icon_sprite_is_well_formed_and_has_the_masks(self):
        import xml.dom.minidom
        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        doc = xml.dom.minidom.parse(os.path.join(root, 'lib', 'icons.svg'))
        self.assertEqual([x.getAttribute('id') for x in doc.getElementsByTagName('symbol')].count('i-masks'), 1)

    def test_hub_has_tile_and_admin_entry(self):
        ctx, pg = self.page('/index.html')
        pg.click('[data-area=tools]'); pg.wait_for_selector('.app[data-tool=companion]')
        pg.click('[data-area=setup]'); pg.wait_for_selector('.row[data-tool=companionadmin]')
        pg.click('.row[data-tool=companionadmin]'); pg.wait_for_selector('#ad-leiste .cp-taste')
        self.check(ctx)

    def test_admin_keeps_input_and_chat_shows_it(self):
        ctx, pg = self.page('/tools/companion/admin.html')
        pg.fill('[data-pfad=name]', 'Testfigur')
        pg.fill('[data-pfad="felder.kern"]', 'Platzhalter')
        pg.click('[data-reiter=tVerh]')
        satz = '[data-pfad="regler.0.saetze.4"]'
        pg.locator('[data-pfad="regler.0.stufe"]').fill('5')
        pg.fill(satz, 'Stufe fuenf')
        pg.locator('.slidercard input[type=range]').first.fill('1')
        self.assertEqual(pg.input_value('.slidercard textarea >> nth=0'), '')
        pg.locator('.slidercard input[type=range]').first.fill('5')
        self.assertEqual(pg.input_value(satz), 'Stufe fuenf')
        pg.click('[data-reiter=tLeute]'); pg.click('[data-neu=personen]')
        pg.fill('[data-pfad="personen.0.name"]', 'Person X')
        pg.reload(); pg.click('[data-reiter=tLeute]')
        self.assertEqual(pg.input_value('[data-pfad="personen.0.name"]'), 'Person X')
        pg.click('#ad-chat'); pg.wait_for_selector('#cp-leiste .cp-taste')
        self.assertIn('Testfigur', pg.inner_text('#cp-leiste'))
        self.assertEqual(pg.locator('#cp-leiste .cp-taste').count(), 2)
        self.check(ctx)

    def test_add_and_delete_needs_two_taps(self):
        ctx, pg = self.page('/tools/companion/admin.html')
        pg.click('#ad-neu'); self.assertEqual(pg.locator('#ad-leiste .cp-taste[data-id]').count(), 3)
        pg.click('#ad-loeschen'); self.assertEqual(pg.locator('#ad-leiste .cp-taste[data-id]').count(), 3)
        pg.click('#ad-loeschen'); pg.wait_for_function("document.querySelectorAll('#ad-leiste [data-id]').length === 2")
        self.check(ctx)

    def test_zdr_is_per_companion_visible_and_never_switched_silently(self):
        ctx, pg = self.page('/tools/companion/index.html')
        pg.wait_for_selector('#cp-zdr.an')
        anfrage = "async () => { const m = await import('/tools/companion/mod/daten.js'); const d = m.lesen(); return m.anfrage(Object.assign(m.finde(d, d.aktiv), { modell: 'x/y' })); }"
        self.assertEqual(pg.evaluate(anfrage), {'model': 'x/y', 'provider': {'zdr': True}})
        pg.click('#cp-zdr a'); pg.wait_for_selector('[data-pfad=zdr]', state='attached')
        pg.click('[data-pfad=zdr]'); pg.click('#ad-chat'); pg.wait_for_selector('#cp-zdr.aus')
        self.assertEqual(pg.evaluate(anfrage), {'model': 'x/y'})
        pg.click('#cp-leiste [data-id=ich]'); pg.wait_for_selector('#cp-zdr.an')
        self.check(ctx)

    def test_chat_is_offline_until_allowed_and_cannot_send(self):
        ctx, pg = self.page('/tools/companion/index.html')
        pg.wait_for_selector('#cp-online')
        self.assertTrue(pg.is_disabled('#cp-laden')); self.assertTrue(pg.is_disabled('#cp-senden'))
        pg.fill('#cp-key-feld', 'test-key'); pg.click('#cp-key-ok')
        self.assertEqual(pg.locator('#cp-key').count(), 0)
        pg.click('#lang-btn')
        pg.wait_for_function("document.querySelector('#cp-admin').textContent === 'Admin-Board'")
        self.check(ctx)


if __name__ == '__main__':
    unittest.main()
