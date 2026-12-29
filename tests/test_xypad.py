"""XY-Pad (lib/shared/xypad.js, Strang AIUIheinz-Design, 29.12.2026): Baustein, Design-Katalog, Dashboard (Top-P und Temperatur), Szenenwerkstatt und Companion (frech und eigensinnig).
Nur simuliert getestet (Playwright, Maus statt Daumen). Nur erfundene Figuren."""
import json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server, ROOT
from playwright.sync_api import sync_playwright

VIEW = {'width': 426, 'height': 803}
RAND = 11


def punkt(pg, sel, fx, fy):
    """Bildschirmpunkt für (x, y) auf dem Pad (y = 0 unten), innerhalb des Rahmens wie der Puck"""
    b = pg.locator(sel).bounding_box()
    w, h = b['width'] - 2 - 2 * RAND, b['height'] - 2 - 2 * RAND
    return b['x'] + 1 + RAND + fx * w, b['y'] + 1 + RAND + (1 - fy) * h


def ziehe(pg, sel, fx, fy, los=True):
    pg.locator(sel).scroll_into_view_if_needed()
    x, y = punkt(pg, sel, fx, fy)
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 0.3, y + 0.3); pg.mouse.move(x, y)
    if los: pg.mouse.up()


def pad_xy(pg, sel):
    return pg.evaluate("(s) => { const e = document.querySelector(s); return [parseFloat(e.dataset.x), parseFloat(e.dataset.y)]; }", sel)


class Basis(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start()
        cls.pw = sync_playwright().start(); cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def seite(self, pfad, scheme='dark'):
        ctx = self.br.new_context(viewport=VIEW, color_scheme=scheme)
        self.addCleanup(ctx.close)
        pg = ctx.new_page()
        self.errors, self.outside = [], []
        pg.on('pageerror', lambda e: self.errors.append(str(e)))
        pg.on('console', lambda m: self.errors.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        pg.on('request', lambda r: None if r.url.startswith((self.srv.base, 'data:', 'blob:', 'http://localhost:', 'http://127.0.0.1:')) else self.outside.append(r.url))
        pg.route('**/localhost:11434/**', lambda r: r.abort())
        pg.route('**/127.0.0.1:9379/**', lambda r: r.abort())
        pg.goto(self.srv.base + pfad)
        return pg

    def tearDown(self):
        self.assertEqual(self.errors, [])
        self.assertEqual(self.outside, [])


class BausteinTests(Basis):
    def neues_pad(self, snap=5):
        pg = self.seite('/tools/design/index.html')
        pg.wait_for_selector('#b-xypad .xypad')
        pg.evaluate("""async (snap) => {
            const m = await import('/lib/shared/xypad.js');
            window.__ev = { input: 0, change: 0, tick: 0, last: null, lastChange: null };
            const p = m.baueXYPad({ x: 0.5, y: 0.5, snap, labels: { left: 'l', right: 'r', top: 't', bottom: 'b' }, ariaLabel: 'Test',
                onInput: (v) => { window.__ev.input++; window.__ev.last = v; }, onChange: (v) => { window.__ev.change++; window.__ev.lastChange = v; }, onTick: () => { window.__ev.tick++; } });
            p.el.id = 'tpad'; p.el.style.margin = '8px auto'; document.body.prepend(p.el); window.__p = p;
        }""", snap)
        return pg

    def test_snap_five_lands_exactly_on_the_five_steps_and_change_fires_on_release_only(self):
        pg = self.neues_pad(5)
        self.assertEqual(pg.evaluate("window.__p.get()"), {'x': 0.5, 'y': 0.5})
        self.assertEqual(pg.evaluate("window.__p.set(0.3, 0.9), window.__p.get()"), {'x': 0.25, 'y': 1})
        ziehe(pg, '#tpad', 0.8, 0.1, los=False)
        ev = pg.evaluate("window.__ev")
        self.assertEqual(ev['change'], 0, 'onChange erst beim Loslassen')
        self.assertEqual(ev['last'], {'x': 0.75, 'y': 0})
        self.assertGreaterEqual(ev['tick'], 1)
        pg.mouse.up()
        ev = pg.evaluate("window.__ev")
        self.assertEqual(ev['change'], 1)
        self.assertEqual(ev['lastChange'], {'x': 0.75, 'y': 0})
        for fx in (0, 0.26, 0.5, 0.74, 1):
            ziehe(pg, '#tpad', fx, 0.5)
            self.assertIn(pg.evaluate("window.__p.get().x"), (0, 0.25, 0.5, 0.75, 1))
        ziehe(pg, '#tpad', 0, 0.5); self.assertEqual(pg.evaluate("window.__p.get().x"), 0)
        ziehe(pg, '#tpad', 1, 0.5); self.assertEqual(pg.evaluate("window.__p.get().x"), 1)

    def test_y_zero_is_at_the_bottom_and_the_puck_follows(self):
        pg = self.neues_pad(0)
        pg.evaluate("window.__p.set(0, 0)")
        b, pk = pg.locator('#tpad').bounding_box(), pg.locator('#tpad .xypad-puck').bounding_box()
        self.assertGreater(pk['y'] + pk['height'] / 2, b['y'] + b['height'] * 0.8, 'y = 0 liegt unten')
        self.assertLess(pk['x'] + pk['width'] / 2, b['x'] + b['width'] * 0.2)
        pg.evaluate("window.__p.set(1, 1)")
        pk = pg.locator('#tpad .xypad-puck').bounding_box()
        self.assertLess(pk['y'] + pk['height'] / 2, b['y'] + b['height'] * 0.2, 'y = 1 liegt oben')
        self.assertEqual(pg.evaluate("window.__ev.input"), 0, 'set() ruft keinen Rückruf')

    def test_continuous_mode_follows_the_pointer(self):
        pg = self.neues_pad(0)
        ziehe(pg, '#tpad', 0.3, 0.6)
        v = pg.evaluate("window.__p.get()")
        self.assertAlmostEqual(v['x'], 0.3, delta=0.02); self.assertAlmostEqual(v['y'], 0.6, delta=0.02)

    def test_a_locked_axis_stays_frozen_and_the_other_one_moves(self):
        pg = self.neues_pad(5)
        pg.evaluate("window.__p.set(0.5, 0.5), window.__p.setLocked({ x: true })")
        self.assertTrue(pg.evaluate("document.getElementById('tpad').classList.contains('lock-x')"))
        ziehe(pg, '#tpad', 1, 1)
        self.assertEqual(pg.evaluate("window.__p.get()"), {'x': 0.5, 'y': 1})
        pg.evaluate("window.__p.setLocked({ x: false, y: true })")
        self.assertFalse(pg.evaluate("document.getElementById('tpad').classList.contains('lock-x')"))
        ziehe(pg, '#tpad', 0, 0)
        self.assertEqual(pg.evaluate("window.__p.get()"), {'x': 0, 'y': 1})
        pg.evaluate("window.__p.setLocked({})")
        ziehe(pg, '#tpad', 1, 0)
        self.assertEqual(pg.evaluate("window.__p.get()"), {'x': 1, 'y': 0})

    def test_arrow_keys_step_one_level_and_fire_input_and_change(self):
        pg = self.neues_pad(5)
        self.assertEqual(pg.evaluate("[document.getElementById('tpad').tabIndex, document.getElementById('tpad').getAttribute('role'), document.getElementById('tpad').getAttribute('aria-label')]"), [0, 'group', 'Test'])
        pg.focus('#tpad')
        pg.keyboard.press('ArrowRight'); pg.keyboard.press('ArrowUp'); pg.keyboard.press('ArrowUp'); pg.keyboard.press('ArrowUp')
        self.assertEqual(pg.evaluate("window.__p.get()"), {'x': 0.75, 'y': 1})
        ev = pg.evaluate("window.__ev")
        self.assertEqual((ev['input'], ev['change']), (3, 3), 'der vierte Druck am Anschlag ändert nichts')
        pg.keyboard.press('ArrowLeft'); pg.keyboard.press('ArrowDown')
        self.assertEqual(pg.evaluate("window.__p.get()"), {'x': 0.5, 'y': 0.75})
        pg.evaluate("window.__p.set(0.5, 0.5); window.__p.destroy()")
        self.assertEqual(pg.locator('#tpad').count(), 0, 'destroy nimmt das Pad aus der Seite')

    def test_continuous_arrow_step_is_five_percent(self):
        pg = self.neues_pad(0)
        pg.focus('#tpad'); pg.keyboard.press('ArrowRight')
        self.assertAlmostEqual(pg.evaluate("window.__p.get().x"), 0.55, places=6)


class KatalogTests(Basis):
    def test_the_catalog_shows_a_working_pad_in_both_themes_without_sideways_scrolling(self):
        for scheme, lang in (('dark', 'en'), ('light', 'de')):
            pg = self.seite('/tools/design/index.html', scheme)
            if lang == 'de': pg.click('#lang')
            pg.wait_for_selector('#b-xypad .xypad .xypad-puck')
            self.assertLessEqual(pg.evaluate("document.documentElement.scrollWidth"), 426, scheme)
            self.assertGreater(pg.locator('#b-xypad .xypad-lbl').count(), 3)
            self.assertEqual(pg.locator('#b-xypad .xypad-grid i').count(), 25, 'snap 5: 5 × 5 Rasterpunkte')
            ziehe(pg, '#b-xypad .demo .xypad', 0, 1)
            self.assertEqual(pad_xy(pg, '#b-xypad .demo .xypad'), [0, 1])
            b = pg.locator('#b-xypad .demo .xypad').bounding_box()
            self.assertLessEqual(b['width'], 241); self.assertGreater(b['x'], 0); self.assertLess(b['x'] + b['width'], 426)
            self.assertEqual(self.errors, [])
        self.assertIn('Eigensinnig'.lower(), pg.inner_text('#b-xypad .xypad-lbl.t').lower())

    def test_copied_markup_has_no_catalog_internals(self):
        pg = self.seite('/tools/design/index.html')
        pg.wait_for_selector('#b-xypad .xypad')
        pg.evaluate("window.__c = null; Heinz.copy = function (t) { window.__c = t; return Promise.resolve(); }")
        pg.click('#b-xypad .cmd button')
        txt = pg.evaluate("window.__c")
        self.assertIn('class="xypad"', txt); self.assertNotIn('data-bind', txt)


class DashboardTests(Basis):
    def dash(self):
        pg = self.seite('/dashboard.html')
        pg.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        pg.click('.burger-btn')
        pg.wait_for_selector('#xy-host .xypad')
        return pg

    def test_dragging_changes_top_p_and_temperature_and_saves_on_release(self):
        pg = self.dash()
        mx = pg.evaluate("parseFloat(document.getElementById('param-temp').max)")
        ziehe(pg, '#xy-host .xypad', 0.5, 0.5, los=False)
        self.assertEqual(pg.input_value('#param-topp'), '0.5')
        self.assertAlmostEqual(float(pg.input_value('#param-temp')), 0.5 * mx, places=2)
        self.assertEqual(pg.inner_text('#val-topp'), '0.5')
        saved = pg.evaluate("HeinzStore.get('heinz_settings', null).params.topp")
        self.assertNotEqual(saved, 0.5, 'während des Ziehens wird nicht gespeichert')
        pg.mouse.up()
        self.assertEqual(pg.evaluate("HeinzStore.get('heinz_settings', null).params.topp"), 0.5)
        self.assertAlmostEqual(pg.evaluate("HeinzStore.get('heinz_settings', null).params.temp"), 0.5 * mx, places=2)
        ziehe(pg, '#xy-host .xypad', 1, 1)
        self.assertEqual(pg.input_value('#param-topp'), '1')
        self.assertEqual(float(pg.input_value('#param-temp')), mx)
        ziehe(pg, '#xy-host .xypad', 0, 0)
        self.assertEqual((pg.input_value('#param-topp'), float(pg.input_value('#param-temp'))), ('0', 0.0))

    def test_the_puck_follows_the_sliders_and_a_new_person(self):
        pg = self.dash()
        mx = pg.evaluate("parseFloat(document.getElementById('param-temp').max)")
        pg.evaluate("var e=document.getElementById('param-topp'); e.value=0.2; e.dispatchEvent(new Event('input', {bubbles: true}))")
        x, y = pad_xy(pg, '#xy-host .xypad')
        self.assertAlmostEqual(x, 0.2, places=2)
        pg.evaluate("var e=document.getElementById('param-temp'); e.value=0.3; e.dispatchEvent(new Event('input', {bubbles: true}))")
        self.assertAlmostEqual(pad_xy(pg, '#xy-host .xypad')[1], 0.3 / mx, places=2)
        pg.keyboard.press('Escape'); pg.click('#mode-bar [data-mode=wilson]'); pg.click('.burger-btn')
        pg.wait_for_selector('#xy-host .xypad')
        x2, y2 = pad_xy(pg, '#xy-host .xypad')
        self.assertAlmostEqual(x2, float(pg.input_value('#param-topp')), places=2, msg='nach dem Personenwechsel steht der Puck auf dem Regler')
        self.assertAlmostEqual(y2, float(pg.input_value('#param-temp')) / mx, places=2)

    def test_the_labels_follow_the_language(self):
        pg = self.dash()
        en = pg.inner_text('#xy-host .xypad-lbl.l')
        pg.evaluate("document.querySelector('[data-click=toggleLang]') && document.querySelector('[data-click=toggleLang]').click()")
        pg.wait_for_timeout(200)
        de = pg.inner_text('#xy-host .xypad-lbl.l')
        self.assertNotEqual(en, de)

    def test_a_blocked_parameter_freezes_its_axis(self):
        with open(os.path.join(ROOT, 'lib', 'capabilities.json'), encoding='utf-8') as fh:
            caps = json.load(fh)

        def sperre(o):
            if isinstance(o, dict):
                if isinstance(o.get('top_p'), dict) and 'state' in o['top_p']: o['top_p']['state'] = 'off'
                for v in o.values(): sperre(v)
            elif isinstance(o, list):
                for v in o: sperre(v)
        sperre(caps)
        ctx = self.br.new_context(viewport=VIEW, service_workers='block'); self.addCleanup(ctx.close)
        pg = ctx.new_page(); self.errors, self.outside = [], []
        pg.on('pageerror', lambda e: self.errors.append(str(e)))
        pg.route('**/lib/capabilities.json*', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(caps)))
        pg.route('**/localhost:11434/**', lambda r: r.abort()); pg.route('**/127.0.0.1:9379/**', lambda r: r.abort())
        pg.goto(self.srv.base + '/dashboard.html')
        pg.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        pg.click('.burger-btn'); pg.wait_for_selector('#xy-host .xypad')
        pg.wait_for_function("document.querySelector('#xy-host .xypad').classList.contains('lock-x')", timeout=3000)
        self.assertFalse(pg.evaluate("document.querySelector('#xy-host .xypad').classList.contains('lock-y')"))
        vorher = pg.input_value('#param-topp')
        ziehe(pg, '#xy-host .xypad', 0.9, 0.5)
        self.assertEqual(pg.input_value('#param-topp'), vorher, 'der gesperrte Parameter bleibt stehen')
        self.assertAlmostEqual(float(pg.input_value('#param-temp')), 0.5 * pg.evaluate("parseFloat(document.getElementById('param-temp').max)"), places=2)


class SzenenwerkstattTests(Basis):
    def figur(self):
        pg = self.seite('/tools/szenenwerkstatt/index.html')
        pg.wait_for_selector('html[data-sz=bereit]')
        pg.click('[data-seite="figuren"]'); pg.click('#sz-neu')
        pg.click('[data-reiter=tRegler]'); pg.wait_for_selector('#sz-xy .xypad')
        return pg

    def stufen(self, pg):
        return pg.evaluate("""(() => { const d = HeinzStore.get('heinz_szenenwerkstatt', null); const f = d.figuren[d.figuren.length - 1];
            return [f.regler.find((r) => r.key === 'frech').stufe, f.regler.find((r) => r.key === 'eigen').stufe]; })()""")

    def test_dragging_sets_frech_and_eigen_live_and_saves_on_release(self):
        pg = self.figur()
        self.assertEqual(pad_xy(pg, '#sz-xy .xypad'), [0.5, 0.5])
        ziehe(pg, '#sz-xy .xypad', 1, 0.25, los=False)
        i_frech = pg.evaluate("[...document.querySelectorAll('[data-pfad^=\"regler.\"]')].findIndex((e) => e.closest('.slidercard').querySelector('b').textContent.includes('frech') || e.closest('.slidercard').querySelector('b').textContent.includes('cheeky'))")
        self.assertGreaterEqual(i_frech, 0)
        vals = pg.evaluate("[...document.querySelectorAll('.slidercard input[type=range]')].map((e) => Number(e.value))")
        self.assertIn(5, vals); self.assertIn(2, vals)
        self.assertEqual(self.stufen(pg), [3, 3], 'während des Ziehens wird nicht gespeichert')
        pg.mouse.up(); pg.wait_for_timeout(300)
        self.assertEqual(self.stufen(pg), [5, 2])
        pg.reload(); pg.wait_for_selector('html[data-sz=bereit]')
        pg.click('[data-reiter=tRegler]'); pg.wait_for_selector('#sz-xy .xypad')
        self.assertEqual(self.stufen(pg), [5, 2])
        self.assertEqual(pad_xy(pg, '#sz-xy .xypad'), [1, 0.25], 'das Pad steht nach dem Neuladen auf den gespeicherten Stufen')

    def test_the_single_sliders_move_the_puck_and_the_cards_follow_the_pad(self):
        pg = self.figur()
        idx = pg.evaluate("(() => { const d = HeinzStore.get('heinz_szenenwerkstatt', null); const f = d.figuren[d.figuren.length - 1]; return [f.regler.findIndex((r) => r.key === 'frech'), f.regler.findIndex((r) => r.key === 'eigen')]; })()")
        pg.evaluate("(i) => { const e = document.querySelector('[data-pfad=\"regler.' + i + '.stufe\"]'); e.value = 1; e.dispatchEvent(new Event('input', {bubbles: true})); }", idx[0])
        pg.wait_for_timeout(300)
        self.assertEqual(pad_xy(pg, '#sz-xy .xypad')[0], 0, 'ein Einzelregler bewegt den Puck')
        ziehe(pg, '#sz-xy .xypad', 0.75, 1); pg.wait_for_timeout(300)
        self.assertEqual(self.stufen(pg), [4, 5])
        karte = pg.evaluate("(i) => document.querySelector('[data-pfad=\"regler.' + i + '.stufe\"]').closest('.slidercard').querySelector('.sz-lese').dataset.edit", idx[1])
        self.assertTrue(karte.endswith('saetze.4'), 'die Lesekarte zeigt den Satz der neuen Stufe: ' + karte)


class CompanionTests(Basis):
    def admin(self):
        pg = self.seite('/tools/companion/admin.html')
        pg.wait_for_selector('.cp-taste')
        pg.click('[data-reiter=tVerh]'); pg.wait_for_selector('#ad-xy .xypad')
        return pg

    def stufen(self, pg):
        return pg.evaluate("""(async () => { const m = await import('/tools/companion/mod/daten.js'); await m.neuLesen(); const d = m.lesen(); const c = m.finde(d, d.aktiv);
            return [c.regler.find((r) => r.key === 'frech').stufe, c.regler.find((r) => r.key === 'eigen').stufe]; })()""")

    def test_dragging_sets_frech_and_eigen_and_the_step_texts_follow(self):
        pg = self.admin()
        self.assertEqual(pad_xy(pg, '#ad-xy .xypad'), [0.5, 0.5])
        ziehe(pg, '#ad-xy .xypad', 0, 1); pg.wait_for_timeout(400)
        self.assertEqual(self.stufen(pg), [1, 5])
        self.assertEqual(pg.evaluate("document.querySelectorAll('#ad-xy ~ .slidercard output, .slidercard output').length > 2"), True)
        idx = pg.evaluate("(async () => { const m = await import('/tools/companion/mod/daten.js'); const d = m.lesen(); const c = m.finde(d, d.aktiv); return [c.regler.findIndex((r) => r.key === 'frech'), c.regler.findIndex((r) => r.key === 'eigen')]; })()")
        for i, s in zip(idx, (1, 5)):
            self.assertEqual(pg.evaluate("(i) => Number(document.querySelector('[data-pfad=\"regler.' + i + '.stufe\"]').value)", i), s)
            self.assertTrue(pg.evaluate("(i) => document.querySelector('[data-pfad=\"regler.' + i + '.stufe\"]').closest('.slidercard').querySelector('.cp-lese').dataset.edit", i).endswith('saetze.%d' % (s - 1)))
        pg.reload(); pg.wait_for_selector('.cp-taste'); pg.click('[data-reiter=tVerh]'); pg.wait_for_selector('#ad-xy .xypad')
        self.assertEqual(pad_xy(pg, '#ad-xy .xypad'), [0, 1])

    def test_a_single_slider_moves_the_puck(self):
        pg = self.admin()
        i = pg.evaluate("(async () => { const m = await import('/tools/companion/mod/daten.js'); const d = m.lesen(); const c = m.finde(d, d.aktiv); return c.regler.findIndex((r) => r.key === 'eigen'); })()")
        pg.evaluate("(i) => { const e = document.querySelector('[data-pfad=\"regler.' + i + '.stufe\"]'); e.value = 5; e.dispatchEvent(new Event('input', {bubbles: true})); }", i)
        pg.wait_for_timeout(400)
        self.assertEqual(pad_xy(pg, '#ad-xy .xypad')[1], 1)
        self.assertEqual(self.stufen(pg)[1], 5)


if __name__ == '__main__':
    unittest.main()
