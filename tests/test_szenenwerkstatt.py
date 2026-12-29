"""Szenenwerkstatt (tools/szenenwerkstatt/): Kachel, Figuren, Modelle, Speichern, Sicherung, keine Anfrage nach außen. Nur erfundene Figuren."""
import json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server, ROOT
from playwright.sync_api import sync_playwright

SEITE = '/tools/szenenwerkstatt/index.html'
KEY = 'heinz_szenenwerkstatt'


class SzenenwerkstattTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start()
        cls.pw = sync_playwright().start(); cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def setUp(self):
        self.ctx = self.br.new_context(viewport={'width': 426, 'height': 803})
        self.pg = self.ctx.new_page()
        self.errors, self.outside = [], []
        self.pg.on('pageerror', lambda e: self.errors.append(str(e)))
        self.pg.on('request', lambda r: None if r.url.startswith((self.srv.base, 'data:', 'http://localhost:', 'http://127.0.0.1:')) else self.outside.append(r.url))

    def tearDown(self):
        self.ctx.close()
        self.assertEqual(self.errors, [])

    def auf(self, anker=''):
        self.pg.goto(self.srv.base + SEITE + anker); self.pg.wait_for_selector('html[data-sz=bereit]')

    def neue_figur(self):
        if not self.pg.locator('#sz-neu').count():
            self.pg.click('[data-seite="figuren"]')
        self.pg.click('#sz-neu')

    def neues_stueck(self, name):
        self.pg.click('[data-edit="@neu"]'); self.pg.fill('#sz-dlg-text', name); self.pg.click('#sz-dlg-ok'); self.pg.wait_for_selector('#sz-aufnehmen, #sz-szene-neu')

    def edit(self, pfad, text):
        self.pg.click('[data-edit="%s"]' % pfad); self.pg.fill('#sz-ed-text', text); self.pg.click('#sz-ed-ok')
        self.pg.wait_for_selector('#sz-editor', state='hidden'); self.pg.wait_for_selector('[data-edit="%s"] .sz-ok' % pfad)

    def daten(self):
        return self.pg.evaluate("HeinzStore.get('%s', null)" % KEY)

    def test_tool_json_and_hub_tile(self):
        with open(os.path.join(ROOT, 'tools', 'szenenwerkstatt', 'tool.json'), encoding='utf-8') as f:
            self.assertEqual(json.load(f)['id'], 'szenenwerkstatt')
        self.pg.goto(self.srv.base + '/'); self.pg.click('[data-area=tools]')
        self.pg.click('[data-tool=szenenwerkstatt]'); self.pg.wait_for_selector('html[data-sz=bereit]')

    def test_character_is_created_filled_and_survives_a_reload(self):
        self.auf(); self.neue_figur()
        self.edit('name', 'Testfigur Alba')
        for feld in ('kern', 'ziel', 'geheimnis'):
            self.edit('felder.' + feld, 'Text ' + feld)
        self.pg.reload(); self.pg.wait_for_selector('html[data-sz=bereit]')
        f = self.daten()['figuren'][0]
        self.assertEqual((f['name'], f['felder']['ziel'], f['felder']['geheimnis']), ('Testfigur Alba', 'Text ziel', 'Text geheimnis'))
        self.pg.click('a[href="#figuren"]'); self.assertIn('Testfigur Alba', self.pg.inner_text('.sz-figur'))
        self.assertEqual(self.pg.locator('input[type=file]').count(), 0)
        self.assertEqual(self.outside, [])

    def test_knowledge_people_sliders_and_delete(self):
        self.auf(); self.neue_figur()
        self.pg.click('[data-reiter=tWissen]'); self.pg.click('[data-neu=wissen]'); self.edit('wissen.0.titel', 'Hafen')
        self.pg.click('[data-reiter=tLeute]'); self.pg.click('[data-neu=personen]'); self.edit('personen.0.name', 'Onkel')
        self.pg.click('[data-reiter=tRegler]')
        self.pg.locator('[data-pfad="regler.1.stufe"]').fill('5'); self.edit('regler.1.saetze.4', 'Sehr frech.')
        f = self.daten()['figuren'][0]
        self.assertEqual((f['wissen'][0]['titel'], f['personen'][0]['name'], f['regler'][1]['stufe'], f['regler'][1]['saetze'][4]), ('Hafen', 'Onkel', 5, 'Sehr frech.'))
        self.pg.click('[data-reiter=tFigur]'); self.pg.click('#sz-loeschen'); self.assertEqual(len(self.daten()['figuren']), 1)
        self.pg.click('#sz-loeschen'); self.pg.wait_for_selector('#sz-neu'); self.assertEqual(self.daten()['figuren'], [])

    def test_piece_is_created_from_a_pasted_json_with_optional_first_scene(self):
        self.ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        self.auf(); self.pg.wait_for_selector('#sz-stueckki'); self.pg.click('#sz-stueckki'); self.pg.click('#sz-anweisung')
        text = self.pg.evaluate('navigator.clipboard.readText()')
        self.assertIn('"szene"', text); self.assertIn('I have not created any characters', text)
        self.pg.fill('#sz-json', 'Gern:\n```json\n' + json.dumps({'name': 'Waschsalon', 'szene': {'titel': 'Zwischenstopp', 'ort': 'Salon', 'lage': 'Es regnet.', 'will_a': 'Eine Auskunft'}}) + '\n```')
        self.pg.click('#sz-uebernehmen'); self.pg.wait_for_selector('#sz-einf-stand:has-text("first scene")')
        d = self.daten(); st = d['stuecke'][-1]
        self.assertEqual((st['name'], st['besetzung']), ('Waschsalon', []))
        sz = [x for x in d['szenen'] if x['stueck'] == st['id']]
        self.assertEqual((len(sz), sz[0]['titel'], sz[0]['heute']['a'], sz[0]['a']), (1, 'Zwischenstopp', 'Eine Auskunft', ''))
        self.pg.fill('#sz-json', json.dumps({'name': 'Nur Stück'})); self.pg.click('#sz-uebernehmen')
        self.pg.wait_for_selector('#sz-einf-stand:has-text("Nur St")'); d = self.daten(); self.assertEqual([x for x in d['szenen'] if x['stueck'] == d['stuecke'][-1]['id']], [])
        self.pg.fill('#sz-json', 'kein json'); self.pg.click('#sz-uebernehmen'); self.pg.wait_for_selector('#sz-einf-stand:has-text("JSON")')
        self.pg.click('#sz-exzu'); self.pg.evaluate("id => { location.hash = 'szene/' + id; }", sz[0]['id']); self.pg.wait_for_selector('#sz-aussenauf')

    def test_consequences_can_be_edited_saved_and_cleared_by_hand(self):
        self.auf()
        alt = {'figuren': [{'id': 'f1', 'name': 'Testfigur Anna'}, {'id': 'f2', 'name': 'Testfigur Ben'}], 'stuecke': [{'id': 's9', 'name': 'S', 'besetzung': ['f1', 'f2']}], 'einstellungen': {'stueck': 's9'},
               'szenen': [{'id': 'z1', 'stueck': 's9', 'titel': 'Erste', 'a': 'f1', 'b': 'f2', 'beitraege': [{'wer': 'a', 'text': 'Bleibt.'}, {'wer': 'b', 'text': 'Ok.'}],
                           'folgen': {'aenderung': 'Alt.', 'erinnerung': {'f1': 'EA', 'f2': 'EB'}, 'vorschlaege': [], 'stand': 2}}]}
        self.pg.evaluate("(d) => HeinzStore.set('%s', d)" % KEY, alt); self.pg.reload(); self.pg.wait_for_timeout(400)
        self.pg.evaluate("location.hash = 'dialog/z1'"); self.pg.wait_for_selector('#sz-folgenauf'); self.pg.click('#sz-folgenauf')
        ta = self.pg.locator('#sz-exinhalt textarea'); self.assertEqual(ta.count(), 3)
        ta.nth(0).fill('Neu getippt.'); ta.nth(2).fill('Ben merkt sich das.'); self.pg.click('#sz-folgen-ok')
        self.pg.wait_for_selector('#sz-exblatt', state='hidden'); f = self.daten()['szenen'][0]['folgen']
        self.assertEqual((f['aenderung'], f['erinnerung']['f1'], f['erinnerung']['f2']), ('Neu getippt.', 'EA', 'Ben merkt sich das.'))
        self.pg.click('#sz-folgenauf'); self.pg.click('#sz-folgen-leer'); self.assertEqual(self.daten()['szenen'][0]['folgen']['aenderung'], 'Neu getippt.')
        self.pg.click('#sz-folgen-leer'); self.pg.wait_for_function("() => [...document.querySelectorAll('#sz-exinhalt textarea')].every((x) => !x.value)")
        f = self.daten()['szenen'][0]['folgen']; self.assertEqual((f['aenderung'], f['erinnerung']['f1'], f['erinnerung']['f2']), ('', '', ''))
        self.pg.locator('#sz-exinhalt textarea').nth(0).fill('Ganz neu.'); self.pg.wait_for_timeout(900)
        self.assertEqual(self.daten()['szenen'][0]['folgen']['aenderung'], 'Ganz neu.')

    def test_piece_and_character_are_filled_by_the_model_as_a_draft_and_copy_way_stays(self):
        stueck = {'name': 'Kuestenwache', 'szene': {'titel': 'Nebel', 'lage': 'Der Hafen ist leer.'}}
        figur = {'name': 'Mara', 'unterzeile': 'Lotsin', 'gruppe': 'held', 'geschlecht': 'w', 'felder': {'kern': 'Ruhige Lotsin.'}}
        anfragen = []; self._strom(['```json\n' + json.dumps(stueck) + '\n```', 'das ist kein json'], anfragen)
        self.auf()
        self.pg.evaluate("""async () => { const P = (await import('/lib/providers.js')).HeinzProviders; P.setOnlineAllowed(true); P.setKey('openrouter', 'test-schluessel');
            const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { d.einstellungen.modell = 'test/standard'; }); }""")
        self.pg.wait_for_selector('#sz-stueckki'); self.pg.click('#sz-stueckki')
        self.pg.click('#sz-modell-los'); self.pg.wait_for_selector('#sz-modell-stand:has-text("Describe")')
        self.assertEqual(anfragen, [])
        self.pg.fill('#sz-beschr', 'Zwei Lotsen im Nebel'); self.pg.click('#sz-modell-los')
        self.pg.wait_for_function("() => document.getElementById('sz-json').value.includes('Kuestenwache')")
        self.assertEqual(len(anfragen), 1); self.assertEqual(self.daten()['stuecke'], [])
        msgs = anfragen[0]['messages']; self.assertEqual(msgs[0]['role'], 'system'); self.assertIn('"szene"', msgs[0]['content']); self.assertIn('IMPORTANT', msgs[0]['content'])
        self.assertEqual(msgs[1]['content'], 'Zwei Lotsen im Nebel')
        self.pg.click('#sz-uebernehmen'); self.pg.wait_for_selector('#sz-einf-stand:has-text("first scene")')
        self.assertEqual(self.daten()['stuecke'][-1]['name'], 'Kuestenwache')
        self.pg.fill('#sz-beschr', 'noch eins'); self.pg.click('#sz-modell-los'); self.pg.wait_for_selector('#sz-modell-stand:has-text("not valid JSON")')
        self.assertEqual(self.pg.input_value('#sz-json'), 'das ist kein json')
        self.pg.click('#sz-anweisung')      # der Kopier-Weg bleibt

    def test_character_is_filled_by_a_local_litert_model_in_four_steps(self):
        antworten = [json.dumps({'name': 'Mara', 'unterzeile': 'Lotsin', 'gruppe': 'held', 'geschlecht': 'w', 'felder': {'kern': 'Ruhige Lotsin.', 'vorgeschichte': 'Aufgewachsen am Hafen.'}}),
                     json.dumps({'felder': {'wesen': 'Gelassen.', 'sprechweise': 'Knapp.'}}),
                     'kein json hier',
                     json.dumps({'zurueck': 2, 'frech': 4, 'albern': 9, 'eigen': 3, 'schmollen': 1, 'laenge': 2, 'dialekt': 5})]
        anfragen = []
        def litert(route):
            if route.request.method == 'OPTIONS':
                return route.fulfill(status=204, headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'})
            kopf = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'}
            if route.request.url.endswith('/models'):
                return route.fulfill(status=200, headers=kopf, content_type='application/json', body=json.dumps({'data': [{'id': 'gemma-test'}]}))
            anfragen.append(route.request.post_data_json)
            text = antworten[min(len(anfragen), len(antworten)) - 1]
            body = 'data: ' + json.dumps({'choices': [{'delta': {'content': text}}]}) + '\n\ndata: [DONE]\n\n'
            route.fulfill(status=200, headers=kopf, content_type='text/event-stream', body=body)
        self.ctx.route('**/127.0.0.1:9379/**', litert)
        self.auf(); self.neue_figur()
        self.pg.click('#sz-jsonauf'); self.pg.select_option('#sz-weg', 'lokal')
        self.pg.wait_for_function("() => document.getElementById('sz-lokalmodell').value === 'gemma-test'")
        self.pg.fill('#sz-beschr', 'Eine Lotsin am Hafen'); self.pg.click('#sz-modell-los')
        self.pg.wait_for_selector('#sz-modell-stand:has-text("Steps 3")')
        self.assertEqual(len(anfragen), 4); self.assertEqual(anfragen[0]['model'], 'gemma-test')
        self.assertIn('Mara', anfragen[1]['messages'][0]['content'])      # Name und Kern gehen als Hintergrund mit
        j = json.loads(self.pg.input_value('#sz-json'))
        self.assertEqual(j['name'], 'Mara'); self.assertEqual(j['felder']['wesen'], 'Gelassen.'); self.assertEqual(j['felder']['kern'], 'Ruhige Lotsin.')
        self.assertEqual(j['regler']['frech']['stufe'], 4); self.assertNotIn('saetze', j['regler']['frech'])
        self.pg.click('#sz-uebernehmen'); self.pg.click('#sz-uebernehmen'); self.pg.wait_for_selector('#sz-einf-stand:has-text("applied")')
        f = [x for x in self.daten()['figuren'] if x['name'] == 'Mara'][0]
        self.assertEqual(f['felder']['wesen'], 'Gelassen.'); self.assertEqual([r['stufe'] for r in f['regler'] if r['key'] == 'frech'], [4])
        self.assertTrue(all(len(r['saetze']) == 5 for r in f['regler']))

    def test_character_as_json_is_pasted_and_copied_like_in_the_companion(self):
        self.ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        self.auf(); self.neue_figur(); self.pg.click('#sz-jsonauf')
        self.pg.click('#sz-ausgeben'); leer = json.loads(self.pg.evaluate('navigator.clipboard.readText()'))
        self.assertEqual((len(leer['felder']), leer['wissen'][0]['titel'], leer['personen'][0]['name']), (10, '', ''))
        self.pg.click('#sz-anweisung'); self.assertIn('"geheimnis"', self.pg.evaluate('navigator.clipboard.readText()'))
        antwort = 'Hier:\n```json\n' + json.dumps({'name': 'Testfigur Cora', 'felder': {'kern': 'Fischt.', 'ziel': 'Ein Boot.', 'beziehung': 'fällt weg'},
            'wissen': [{'titel': 'Netze', 'text': 'Knoten', 'immer': True}], 'personen': [{'name': 'Onkel', 'rolle': 'Wirt', 'notiz': 'meidet ihn'}],
            'regler': {'frech': {'stufe': 4, 'saetze': ['a', 'b', 'c', 'd', 'e']}}}) + '\n```'
        self.pg.fill('#sz-json', antwort); self.pg.click('#sz-uebernehmen')
        self.assertNotEqual(self.daten()['figuren'][0]['name'], 'Testfigur Cora')      # erst der zweite Tipp überschreibt
        self.pg.click('#sz-uebernehmen'); self.pg.wait_for_selector('.sz-wer:has-text("Testfigur Cora")')
        f = self.daten()['figuren'][0]
        self.assertEqual((f['felder']['ziel'], f['wissen'][0]['titel'], f['personen'][0]['rolle'], f['regler'][1]['stufe']), ('Ein Boot.', 'Netze', 'Wirt', 4))
        self.assertNotIn('beziehung', f['felder'])
        self.pg.click('#sz-ausgeben')
        kopie = json.loads(self.pg.evaluate('navigator.clipboard.readText()'))
        self.assertEqual((kopie['name'], kopie['regler']['frech']['saetze'][4]), ('Testfigur Cora', 'e')); self.assertNotIn('modell', kopie)
        self.pg.click('#sz-exzu'); self.pg.click('a[href="#figuren"]')
        self.pg.click('#sz-neu'); self.pg.click('#sz-jsonauf'); self.pg.click('#sz-ablage'); self.pg.click('#sz-uebernehmen'); self.pg.click('#sz-uebernehmen')
        zweite = self.daten()['figuren'][1]
        self.assertEqual((zweite['name'], zweite['felder']), (f['name'], f['felder']))
        self.pg.fill('#sz-json', 'kein json'); self.pg.click('#sz-uebernehmen'); self.pg.wait_for_selector('#sz-einf-stand:has-text("JSON")')
        self.assertEqual(self.outside, [])

    def test_pieces_have_a_cast_and_their_own_scenes(self):
        self.auf(); self.neue_figur(); self.pg.click('a[href="#figuren"]'); self.neue_figur(); self.pg.click('a[href="#figuren"]')
        self.pg.click('[data-seite="stuecke"]'); self.neues_stueck('Stück A')
        sid = self.daten()['stuecke'][0]['id']; ids = [f['id'] for f in self.daten()['figuren']]
        self.aufnehmen(ids[0]); self.pg.wait_for_selector('.sz-rolle')
        self.pg.click('#sz-szene-neu'); self.pg.wait_for_selector('[data-pfad="a"]', state='attached')
        d = self.daten(); self.assertEqual((d['szenen'][0]['stueck'], d['szenen'][0]['a'], d['szenen'][0]['b'], d['stuecke'][0]['besetzung']), (sid, ids[0], '', [ids[0]]))      # nur die Besetzung spielt, der Pool füllt nicht auf
        self.pg.click('#sz-haupt a'); self.pg.wait_for_selector('#sz-szene-neu'); self.assertEqual(self.pg.locator('#sz-menue').count(), 1)
        self.pg.click('#sz-szene-neu'); self.pg.wait_for_selector('[data-pfad="eltern"]', state='attached')
        self.pg.click('[data-blatt="eltern"]'); self.pg.wait_for_selector('#sz-exblatt:not([hidden])'); self.pg.click('[data-opt="%s"]' % d['szenen'][0]['id']); self.pg.wait_for_selector('#sz-exblatt', state='hidden'); self.pg.wait_for_timeout(200)
        self.assertEqual(self.daten()['szenen'][1]['eltern'], d['szenen'][0]['id'])
        self.pg.click('[data-laenge="lang"]'); self.pg.wait_for_timeout(200); self.assertEqual(self.daten()['szenen'][1]['laenge'], 'lang')
        self.assertEqual(self.pg.locator('.sz-ende #sz-szene-weg').count(), 1); self.assertEqual(self.pg.locator('#sz-aussenauf').count(), 1)
        self.pg.click('#sz-haupt a'); self.pg.wait_for_selector('.sz-kapitel >> nth=1')
        self.pg.click('#sz-menue'); self.pg.click('[data-mn=um]'); self.pg.fill('#sz-dlg-text', 'Stück B'); self.pg.click('#sz-dlg-ok'); self.pg.wait_for_selector('.sz-wer:has-text("Stück B")')
        self.pg.click('#sz-haupt a'); self.neues_stueck('Stück C'); self.aufnehmen(ids[0])      # dieselbe Figur in zwei Stücken
        self.pg.wait_for_selector('.sz-rolle')
        self.pg.click('#sz-haupt a'); self.pg.click('[data-seite="figuren"]'); self.assertIn('Stück B · Stück C', self.pg.inner_text('.sz-figur >> nth=0'))
        self.pg.select_option('#sz-filter', self.daten()['stuecke'][1]['id']); self.pg.wait_for_function('document.querySelectorAll(".sz-figur").length === 1')
        self.pg.click('.sz-figur'); self.pg.wait_for_selector('[data-stueckrolle] >> nth=1')
        box = self.pg.locator('[data-stueckrolle]').nth(1).bounding_box(); self.pg.mouse.move(box['x'] + 10, box['y'] + 10); self.pg.mouse.down(); self.pg.wait_for_timeout(800); self.pg.mouse.up(); self.pg.click('#sz-raus-ok')
        self.pg.wait_for_function('document.querySelectorAll("[data-stueckrolle]").length === 1')
        self.pg.click('#sz-zu-stueck'); self.pg.fill('#sz-suche', 'ck c'); self.pg.click('#sz-treffer [data-wert]'); self.pg.wait_for_selector('[data-stueckrolle] >> nth=1')
        self.pg.click('#sz-doppeln'); self.pg.wait_for_selector('.sz-wer:has-text("(copy)")')
        self.assertEqual(len(self.daten()['figuren']), 3)
        self.pg.evaluate("location.hash = 'stueck/%s'" % self.daten()['stuecke'][1]['id'])
        self.pg.click('#sz-menue'); self.pg.click('[data-mn=weg]'); self.pg.click('[data-mn=weg]'); self.pg.wait_for_selector('[data-edit="@neu"]')
        self.assertEqual((len(self.daten()['stuecke']), len(self.daten()['figuren'])), (1, 3))
        self.pg.evaluate("location.hash = 'figuren'"); self.pg.select_option('#sz-filter', '@ohne'); self.pg.wait_for_timeout(300)
        frei = [f for f in self.daten()['figuren'] if not any(f['id'] in s['besetzung'] for s in self.daten()['stuecke'])]
        self.assertEqual(self.pg.locator('.sz-figur').count(), len(frei))

    def test_numbers_path_line_and_help_page(self):
        self.auf()
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => {
            d.figuren.push(M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')); const st = M.neuesStueck('Stück A'); st.id = 's1'; d.stuecke.push(st);
            const neu = (id, eltern, zweig) => d.szenen.push(Object.assign(M.neueSzene(d.figuren[0].id, d.figuren[1].id), { id, eltern, zweig, stueck: 's1' }));
            neu('z1'); neu('b', 'z1', 1); neu('a', 'z1', 0); neu('a3', 'a', -1); neu('b3', 'b', 0); neu('frei', 'z1', -1); neu('x'); }); }""")
        self.pg.evaluate("location.hash = 'stueck/s1'"); self.pg.wait_for_selector('.sz-nr')
        nr = lambda: self.pg.locator('.sz-nr').all_inner_texts()
        zeigt = lambda: [h.split('/')[1] for h in self.pg.locator('.sz-kapitel a').evaluate_all('x => x.map(a => a.getAttribute("href"))')]
        self.assertEqual((zeigt(), nr()), (['x'], ['1']))      # ohne Wahl die neueste Fassung; zwei Anfänge lassen sich umschalten
        self.pg.click('.sz-einstiege button:text-is("I")'); self.pg.wait_for_selector('.sz-figur[href="#szene/frei"]')
        self.pg.click('.sz-weiche button[data-nach="b"]'); self.pg.wait_for_selector('.sz-figur[href="#szene/b3"]')
        self.assertEqual((zeigt(), nr()), (['z1', 'b', 'b3'], ['1', '2', '3']))
        self.pg.evaluate("location.hash = 'szene/a3'"); self.pg.wait_for_selector('.sz-weg'); self.pg.wait_for_timeout(200)
        self.pg.evaluate("location.hash = 'stueck/s1'"); self.pg.wait_for_selector('.sz-figur[href="#szene/a3"]')      # die geöffnete Szene bestimmt die Fassung
        self.assertEqual(zeigt(), ['z1', 'a', 'a3'])
        self.pg.evaluate("location.hash = 'szene/b3'"); self.pg.wait_for_selector('.sz-weg')
        self.assertEqual(self.pg.locator('.sz-weg a').all_inner_texts(), ['1', '2B'])
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { let vor = 'x';
            for (let i = 2; i <= 20; i++) { d.szenen.push(Object.assign(M.neueSzene(d.figuren[0].id, d.figuren[1].id), { id: 'k' + i, eltern: vor, zweig: i % 2, stueck: 's1' })); vor = 'k' + i; } }); }""")
        self.pg.evaluate("location.hash = 'szene/k20'"); self.pg.wait_for_selector('.sz-weg b:text-is("20A")')
        self.assertEqual(self.pg.locator('.sz-weg a').all_inner_texts(), ['II·1', '17B', '18A', '19B'])
        self.pg.evaluate("location.hash = 'stueck/s1'"); self.pg.wait_for_selector('.sz-kapitel >> nth=19')
        self.assertLessEqual(self.pg.evaluate('document.documentElement.scrollWidth'), 426)
        self.pg.evaluate("async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { d.szenen = d.szenen.filter((s) => s.id[0] !== 'k'); }); }")
        self.pg.evaluate("location.hash = 'szene/b'"); self.pg.click('#sz-szene-weg')
        self.assertIn('2 scenes', self.pg.inner_text('#sz-szene-weg')); self.assertEqual(len(self.daten()['szenen']), 7)
        self.pg.click('#sz-szene-weg'); self.pg.wait_for_selector('.sz-nr')
        self.assertEqual(sorted(z['id'] for z in self.daten()['szenen']), ['a', 'a3', 'frei', 'x', 'z1'])
        self.pg.evaluate("location.hash = 'stuecke'"); self.pg.click('[data-seite=einstellungen]'); self.pg.click('a[href="#hilfe"]'); self.pg.wait_for_selector('.sz-grafik')
        self.assertEqual(self.pg.locator('.sz-grafik').count(), 2); self.assertLessEqual(self.pg.evaluate('document.documentElement.scrollWidth'), 426)
        self.pg.click('#lang-btn'); self.pg.wait_for_selector('.sz-hilfetext:has-text("Die Bausteine")')

    def test_older_data_keeps_everything_and_moves_into_pieces(self):
        self.auf()
        alt = {'figuren': [{'id': 'f1', 'name': 'Testfigur Anna', 'stueck': 's9'}, {'id': 'f2', 'name': 'Testfigur Ben', 'stueck': ''}],
               'stuecke': [{'id': 's9', 'name': 'Altes Stück'}], 'einstellungen': {'stueck': 's9'},
               'szenen': [{'id': 'z1', 'titel': 'Erste', 'a': 'f1', 'b': 'f2', 'beitraege': [{'wer': 'a', 'text': 'Bleibt.'}], 'folgen': {'aenderung': 'Bleibt auch.', 'erinnerung': {}, 'vorschlaege': [], 'stand': 1}},
                          {'id': 'z2', 'titel': 'Zweite', 'eltern': 'z1', 'zweig': 1, 'a': 'f1', 'b': 'f2'}]}
        self.pg.evaluate("(d) => HeinzStore.set('%s', d)" % KEY, alt)
        self.pg.reload(); self.pg.wait_for_selector('.sz-figur:has-text("Altes Stück")')
        self.pg.click('.sz-figur'); self.pg.wait_for_selector('.sz-figur[href="#dialog/z1"]')
        self.assertEqual(self.pg.locator('[data-rolle]').count(), 2); self.assertEqual(self.pg.locator('.sz-figur[href="#szene/z2"] .sz-nr').inner_text(), '2')
        self.pg.click('.sz-figur[href="#dialog/z1"]'); self.pg.wait_for_selector('.sz-zug:has-text("Bleibt.")'); self.assertIn('Bleibt auch.', self.pg.inner_text('#sz-folgen'))
        ohne = dict(alt, stuecke=[], figuren=[dict(f, stueck='') for f in alt['figuren']])
        d = self.pg.evaluate("async (x) => (await import('/tools/szenenwerkstatt/mod/daten.js')).angleichen(x)", ohne)
        self.assertEqual((d['stuecke'], [z['stueck'] for z in d['szenen']]), ([{'id': 's1', 'name': 'Stück 1', 'besetzung': ['f1', 'f2']}], ['s1', 's1']))

    def _strom(self, antworten, anfragen):
        def antwort(route):
            anfragen.append(route.request.post_data_json)
            text = antworten[min(len(anfragen), len(antworten)) - 1]
            body = 'data: ' + json.dumps({'choices': [{'delta': {'content': text}}]}) + '\n\ndata: [DONE]\n\n'
            route.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'}, content_type='text/event-stream', body=body)
        self.ctx.route('**/openrouter.ai/**', antwort)

    def _konfig_strom(self, anfragen):
        def antwort(route):
            anfragen.append((route.request.url, route.request.post_data_json))
            body = 'data: ' + json.dumps({'choices': [{'delta': {'content': 'Antwort der Konfiguration.'}}]}) + '\n\ndata: [DONE]\n\n'
            route.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'}, content_type='text/event-stream', body=body)
        self.ctx.route('**/127.0.0.1:9379/**', antwort); self.ctx.route('**/openrouter.ai/**', antwort)

    def test_a_dashboard_configuration_is_a_model_entry_with_its_request_json_and_prompt_addition(self):
        anfragen = []; self._konfig_strom(anfragen)
        self.auf('#modelle')
        kid = self.pg.evaluate("""async () => { const P = (await import('/lib/providers.js')).HeinzProviders;
            return P.saveConfig({ name: 'Meine Konfig', provider: 'litert', model: 'gemma-lokal', person: 'neutral', prompt: 'ZUSATZ-PROMPT', requestJson: '{"temperature": 0.9, "x_custom": {"a": 1}}' }).id; }""")
        self.pg.reload(); self.pg.wait_for_selector('html[data-sz=bereit]')
        # picker: the tab Config lists it by name, the choice is stored as config:<id> and shown by name
        self.pg.click('[data-modell="modell"]'); self.pg.click('[data-verm="config"]')
        self.assertIn('Meine Konfig', self.pg.inner_text('#sz-mliste')); self.assertIn('gemma-lokal', self.pg.inner_text('#sz-mliste'))
        self.pg.click('.sz-mein[data-wert="config:%s"]' % kid); self.pg.wait_for_selector('#sz-mblatt', state='hidden')
        self.assertEqual(self.daten()['einstellungen']['modell'], 'config:' + kid)
        self.assertIn('Meine Konfig', self.pg.inner_text('[data-modell="modell"]'))
        self.assertNotIn('config:', self.pg.inner_text('[data-modell="modell"]'))
        # sending: own engine and model, the JSON wins over the tool's temperature, deep merge, the prompt addition stands before the figure's prompt
        r = self.pg.evaluate("""async (kid) => { const P = (await import('/lib/providers.js')).HeinzProviders, S = await import('/tools/szenenwerkstatt/mod/senden.js'); let live = '';
            const text = await S.senden(P, { model: 'config:' + kid, temperature: 0.3 }, [{ role: 'system', content: 'FIGUR' }, { role: 'user', content: 'Hallo' }], (x) => { live = x; }, undefined);
            return { text, live }; }""", kid)
        self.assertEqual(r, {'text': 'Antwort der Konfiguration.', 'live': 'Antwort der Konfiguration.'})
        url, body = anfragen[-1]
        self.assertIn('127.0.0.1:9379', url); self.assertEqual(body['model'], 'gemma-lokal')
        self.assertEqual(body['messages'][0]['content'], 'ZUSATZ-PROMPT\n\nFIGUR'); self.assertEqual(body['messages'][1]['content'], 'Hallo')
        self.assertEqual(body['temperature'], 0.9, 'the configuration\'s JSON wins over the tool\'s temperature'); self.assertEqual(body['x_custom'], {'a': 1})
        self.assertEqual(self.outside, [])
        # privacy switch: a local engine needs nothing, OpenRouter gets provider.zdr, another online engine is refused and nothing is sent
        r = self.pg.evaluate("""async () => { const P = (await import('/lib/providers.js')).HeinzProviders, S = await import('/tools/szenenwerkstatt/mod/senden.js');
            P.setOnlineAllowed(true); P.setKey('openrouter', 'k'); P.setKey('groq', 'k');
            const o = P.saveConfig({ name: 'OR', provider: 'openrouter', model: 'a/b', person: 'neutral', prompt: '' }), g = P.saveConfig({ name: 'GQ', provider: 'groq', model: 'x', person: 'neutral', prompt: '' });
            const m = [{ role: 'user', content: 'Hi' }]; let art = '';
            await S.senden(P, { model: 'config:' + o.id, provider: { zdr: true } }, m, () => {});
            try { await S.senden(P, { model: 'config:' + g.id, provider: { zdr: true } }, m, () => {}); } catch (e) { art = e.art; }
            return art; }""")
        self.assertEqual(r, 'zdr')
        self.assertEqual(anfragen[-1][1]['provider'], {'zdr': True}); self.assertIn('openrouter.ai', anfragen[-1][0]); n = len(anfragen)
        self.assertEqual(n, 2, 'the refused request was not sent (one local, one OpenRouter)')

    def test_scene_dialogue_direction_knowledge_and_script(self):
        self.ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        anfragen = []; self._strom(['Testfigur Anna: *hebt den Kopf* Wer da?', 'Nur ich.', 'Komm herein.', 'Gern.', 'Neu gesagt.'], anfragen)
        self.auf()
        for name, geheim in (('Testfigur Anna', 'GEHEIM-A'), ('Testfigur Ben', 'GEHEIM-B')):
            self.neue_figur(); self.pg.click('#sz-jsonauf'); self.pg.wait_for_selector('#sz-json')
            self.pg.fill('#sz-json', json.dumps({'name': name, 'felder': {'geheimnis': geheim}})); self.pg.click('#sz-uebernehmen'); self.pg.click('#sz-uebernehmen')
            self.pg.wait_for_selector('.sz-wer:has-text("%s")' % name); self.pg.click('#sz-exzu'); self.pg.click('a[href="#figuren"]'); self.pg.wait_for_selector('#sz-neu')
        self.pg.click('[data-seite="stuecke"]'); self.neues_stueck('Stück A')
        for f in self.daten()['figuren'][:2]: self.aufnehmen(f['id'])
        self.pg.click('#sz-szene-neu'); self.pg.wait_for_selector('[data-pfad="a"]', state='attached')
        self.pg.click('[data-edit="ort"]'); self.pg.fill('#sz-ed-text', 'Klostergarten'); self.pg.click('#sz-ed-ok'); self.pg.wait_for_selector('#sz-editor', state='hidden')
        self.pg.click('[data-figblatt="a"]'); self.pg.fill('[data-pfad="heute.a"]', 'HEUTE-A'); self.pg.press('[data-pfad="heute.a"]', 'Tab'); self.pg.wait_for_timeout(200); self.pg.click('#sz-exzu'); self.pg.wait_for_selector('#sz-exblatt', state='hidden')
        self.pg.click('a.pill.acc[href^="#dialog/"]'); self.pg.wait_for_selector('#sz-weiter')
        self.assertIn('allow online', self.pg.inner_text('#sz-inhalt')); self.assertEqual(anfragen, [])
        self.pg.evaluate("""async () => { const P = (await import('/lib/providers.js')).HeinzProviders; P.setOnlineAllowed(true); P.setKey('openrouter', 'test-schluessel');
            const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { d.einstellungen.modell = 'test/standard'; }); }""")
        self.pg.click('#sz-regie'); self.pg.fill('#sz-rtext', 'FLUESTER-B'); self.pg.click('[data-an=b]'); self.pg.click('#sz-regie-ok'); self.pg.wait_for_selector('.sz-zug.regie')
        self.runden(1); self.pg.click('#sz-weiter'); self.pg.wait_for_selector('.sz-zug.b:not(.laeuft)'); self.pg.wait_for_selector('#sz-weiter')
        erste, zweite = (json.dumps(x['messages'], ensure_ascii=False) for x in anfragen)
        for teil, drin, fehlt in ((erste, ('GEHEIM-A', 'HEUTE-A', 'Klostergarten'), ('GEHEIM-B', 'FLUESTER-B')), (zweite, ('GEHEIM-B', 'FLUESTER-B', 'Wer da?'), ('GEHEIM-A', 'HEUTE-A'))):
            for x in drin: self.assertIn(x, teil)
            for x in fehlt: self.assertNotIn(x, teil)
        self.assertEqual((anfragen[0]['model'], anfragen[0]['provider']), ('test/standard', {'zdr': True}))
        self.pg.click('#sz-export'); self.pg.wait_for_selector('#sz-exinhalt'); self.pg.click('#sz-skript'); self.assertEqual(self.pg.evaluate('navigator.clipboard.readText()'),
            'Testfigur Anna & Testfigur Ben\nPlace: Klostergarten\nTestfigur Anna: test/standard (OpenRouter)\nTestfigur Ben: test/standard (OpenRouter)\n\nTestfigur Anna: (hebt den Kopf) Wer da?\n\nTestfigur Ben: Nur ich.')
        self.pg.check('#sz-mitregie'); self.pg.click('#sz-skript'); self.assertIn('[Direction, only Testfigur Ben: FLUESTER-B]\n\nTestfigur Anna:', self.pg.evaluate('navigator.clipboard.readText()'))
        self.pg.check('#sz-anfuehrung'); self.pg.click('#sz-skript'); self.assertIn('“Nur ich.”', self.pg.evaluate('navigator.clipboard.readText()'))
        self.pg.click('#sz-exzu'); self.pg.click('#sz-weiter'); self.pg.wait_for_function('document.querySelectorAll(".sz-zug.a:not(.laeuft)").length === 2 && document.querySelectorAll(".sz-zug.b:not(.laeuft)").length === 2'); self.pg.wait_for_selector('#sz-weiter')
        self.pg.locator('.sz-zug.b').last.click(); self.pg.click('[data-b="neu"]'); self.pg.wait_for_selector('.sz-zug.b:has-text("Neu gesagt.")')
        self.pg.locator('.sz-zug.a').first.click(); self.pg.click('[data-b="text"]'); self.pg.fill('#sz-ed-text', 'Geändert.'); self.pg.click('#sz-ed-ok'); self.pg.wait_for_selector('.sz-zug.a:has-text("Geändert.")')
        self.pg.locator('.sz-zug.b').last.click(); self.pg.click('[data-b="weg"]'); self.pg.click('[data-b="weg"]')
        self.pg.wait_for_function('document.querySelectorAll(".sz-zug").length === 4')
        self.pg.reload(); self.pg.wait_for_selector('.sz-zug'); self.assertEqual(self.pg.locator('.sz-zug').count(), 4)

    def test_names_are_swapped_for_the_model_and_back(self):
        folgen = {'aenderung': 'Aurel geht.', 'erinnerung': {'a': 'Du sahst Korbin.', 'b': 'x'}, 'vorschlaege': [{'titel': 'Nach Falkenried', 'text': 't', 'ort': 'Falkenried', 'zeit': 'z', 'lage': 'Korbins Pferd'}] * 2}
        anfragen = []; self._strom(['Komm, Korbin. Aurels Weg führt aus Falkenried.', 'Ich bin Aurel, nicht Goldmund.', '```json\n' + json.dumps(folgen) + '\n```'], anfragen)
        self.auf()
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); const P = (await import('/lib/providers.js')).HeinzProviders; P.setOnlineAllowed(true); P.setKey('openrouter', 'test-schluessel');
            await M.aendern((d) => { const st = M.neuesStueck('S'); st.id = 's1'; d.stuecke.push(st); d.figuren.push(M.neueFigur('Narziss'), M.neueFigur('Goldmund')); st.besetzung = d.figuren.map((f) => f.id);
                d.figuren[0].felder = { kern: 'Narziss lehrt in Mariabronn. Goldmunds Freund.' }; d.einstellungen.modell = 'test/standard'; d.einstellungen.erzaehler = 'test/standard'; d.einstellungen.runden = 1;
                d.szenen.push(Object.assign(M.neueSzene(d.figuren[0].id, d.figuren[1].id), { id: 'x', stueck: 's1', ort: 'Mariabronn', lage: 'Narziss’ Zelle' })); }); }""")
        self.pg.evaluate("location.hash = 'stueck/s1'"); self.pg.check('#sz-tarn'); self.pg.wait_for_selector('.sz-name')
        self.pg.click('.sz-name >> nth=0 >> [data-art="m"]'); self.pg.wait_for_function("document.querySelector('[data-tn=\\'0\\'][data-tk=ersatz]').value === 'Aurel'")
        self.pg.click('.sz-name >> nth=1 >> [data-art="m"]'); self.pg.wait_for_function("document.querySelector('[data-tn=\\'1\\'][data-tk=ersatz]').value === 'Korbin'")
        self.pg.click('#sz-tarn-neu'); self.pg.wait_for_selector('.sz-name >> nth=2')
        for k, wert in (('klar', 'Mariabronn'), ('ersatz', 'Falkenried')):
            self.pg.fill('[data-tn="2"][data-tk="%s"]' % k, wert); self.pg.press('[data-tn="2"][data-tk="%s"]' % k, 'Tab'); self.pg.wait_for_timeout(150)
        self.assertLessEqual(self.pg.evaluate('document.documentElement.scrollWidth'), 426)
        self.pg.evaluate("location.hash = 'dialog/x'"); self.pg.click('#sz-weiter')
        self.pg.wait_for_selector('.sz-zug >> nth=1'); self.pg.wait_for_selector('#sz-ende:not([disabled])')
        gesendet = json.dumps([a['messages'] for a in anfragen], ensure_ascii=False)
        for name in ('Narziss', 'Goldmund', 'Mariabronn'):
            self.assertNotIn(name, gesendet)
        for name in ('Korbins Freund', 'Aurels Zelle', 'neue, eigenständige Geschichte' if 'neue,' in gesendet else 'new story of its own'):
            self.assertIn(name, gesendet)
        texte = [b['text'] for b in self.daten()['szenen'][0]['beitraege']]
        self.assertEqual(texte, ['Komm, Goldmund. Narziss’ Weg führt aus Mariabronn.', 'Ich bin Narziss, nicht Goldmund.'])
        self.assertIn('Goldmund', self.pg.inner_text('#sz-meldung'))
        self.pg.click('#sz-ende'); self.pg.wait_for_selector('#sz-folgen')
        f = self.daten()['szenen'][0]['folgen']
        self.assertEqual((f['aenderung'], f['vorschlaege'][0]['ort'], f['vorschlaege'][0]['lage']), ('Narziss geht.', 'Mariabronn', 'Goldmunds Pferd'))
        halb = self.pg.evaluate("""async () => { const T = await import('/tools/szenenwerkstatt/mod/tarnen.js'); const t = T.tarnung({ figuren: [] }, { besetzung: [], tarnung: { an: true, namen: [{ klar: 'Jörg', ersatz: 'Aurel' }] } }, 'de');
            return [t.zeigen('Hallo Au', true), t.zeigen('Hallo Au'), t.nachrichten([{ role: 'user', content: 'Jörg, Jörgs Hut, Jörgen' }])[0].content, t.pruefe('Aurelchen kommt').rest]; }""")
        self.assertEqual(halb, ['Hallo ', 'Hallo Au', 'Aurel, Aurels Hut, Jörgen', ['Aurel']])

    def test_script_becomes_a_book_with_chapters_narrator_and_formats(self):
        self.auf()
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { const st = M.neuesStueck('Testbuch'); st.id = 's1'; d.stuecke.push(st); d.figuren.push(M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')); st.besetzung = d.figuren.map((f) => f.id);
            const n = (x) => d.szenen.push(Object.assign(M.neueSzene(d.figuren[0].id, d.figuren[1].id), { stueck: 's1', sprache: 'de' }, x));
            n({ id: 'x', titel: 'Am Tor', ort: 'Tor', beitraege: [{ wer: 'a', text: '*winkt* Wer *da*?' }, { wer: 'regie', text: 'Regen.' }], folgen: { aenderung: 'a', erinnerung: {}, stand: 2, vorschlaege: [{ titel: 'W', text: 'Sie gingen fort.' }, { titel: 'B', text: 'Nicht gewählt.' }] } });
            n({ id: 'y', eltern: 'x', zweig: 0, titel: 'Im Wald', beitraege: [{ wer: 'b', text: '# Still <b>hier</b>.', modell: 'test/m' }] }); }); }""")
        self.pg.evaluate("location.hash = 'dialog/y'"); self.pg.click('#sz-export'); self.pg.wait_for_selector('[data-datei="epub"]')
        md = self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'), A = await import('/tools/szenenwerkstatt/mod/ausgabe.js'); const d = M.lesen(); return A.manuskript(d, d.szenen, { erzaehler: true, regie: true }).md; }""")
        for teil in ('# Testbuch', '## Kapitel 1: Am Tor', '## Kapitel 2A: Im Wald', '> Sie gingen fort.', '**TESTFIGUR ANNA**  \n*(winkt)*  \nWer *da*?', '> *Regie: Regen.*', '\n\n---\n\n', '\\# Still \\<b\\>hier'):
            self.assertIn(teil, md)
        self.assertNotIn('Nicht gewählt', md); self.assertNotIn('test/m', md)
        for art, kennung in (('epub', b'application/epub+zip'), ('docx', b'word/document.xml'), ('md', b'# Testbuch')):
            with self.pg.expect_download() as dl:
                self.pg.click('[data-datei="%s"]' % art)
            self.assertEqual(dl.value.suggested_filename, 'Testbuch.' + art)
            with open(dl.value.path(), 'rb') as f:
                inhalt = f.read()
            self.assertIn(kennung, inhalt)
        self.pg.click('[data-seg="sz-umfang|szene"]'); self.pg.wait_for_timeout(200)
        with self.pg.expect_download() as dl:
            self.pg.click('[data-datei="md"]')
        with open(dl.value.path(), encoding='utf-8') as f:
            eins = f.read()
        self.assertNotIn('Am Tor', eins); self.assertIn('Kapitel 2A', eins)
        self.pg.click('[data-datei="pdf"]'); self.pg.wait_for_selector('iframe.sz-druck', state='attached')
        self.assertLessEqual(self.pg.evaluate('document.documentElement.scrollWidth'), 426)

    def test_copied_writers_match_docheinz(self):
        import os
        wurzel = os.path.join(os.path.dirname(__file__), '..', 'tools')
        for f in ('zip', 'text'):
            a, b = (open(os.path.join(wurzel, w, 'mod', f + '.js'), encoding='utf-8').read() for w in ('docheinz', 'szenenwerkstatt'))
            ohne = lambda s: s.split('\n', 1)[1] if s.startswith('/* KOPIE') else s
            self.assertEqual(ohne(a), ohne(b), f)

    def test_backup_of_chosen_pieces_and_restore_without_deleting(self):
        self.auf()
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'), P = (await import('/lib/providers.js')).HeinzProviders; P.setKey('openrouter', 'test-schluessel');
            await M.aendern((d) => { const [a, b, c] = ['Anna', 'Ben', 'Cora'].map((n) => M.neueFigur('Testfigur ' + n)); d.figuren.push(a, b, c);
                const st = M.neuesStueck('Erstes'), zw = M.neuesStueck('Zweites'); st.besetzung = [a.id, b.id]; zw.besetzung = [c.id]; d.stuecke.push(st, zw);
                d.szenen.push(Object.assign(M.neueSzene(a.id, b.id), { id: 'x', stueck: st.id, titel: 'Alt' })); }); }""")
        self.pg.evaluate("location.hash = 'einstellungen'"); self.pg.check('input[value=auswahl]'); self.assertTrue(self.pg.is_disabled('#sz-sichern'))
        self.pg.check('.sz-wahlliste label:has-text("Erstes") input')
        with self.pg.expect_download() as dl:
            self.pg.click('#sz-sichern')
        self.assertEqual(dl.value.suggested_filename, 'Erstes.json')
        with open(dl.value.path(), encoding='utf-8') as f:
            text = f.read()
        x = json.loads(text)
        self.assertEqual(([s['name'] for s in x['stuecke']], len(x['szenen']), sorted(f['name'] for f in x['figuren'])), (['Erstes'], 1, ['Testfigur Anna', 'Testfigur Ben']))
        self.assertNotIn('test-schluessel', text); self.assertNotIn('einstellungen', x)
        # Szene ändern, eine zweite fehlt: erst behalten, dann ersetzen
        x['szenen'][0]['titel'] = 'Aus der Datei'; x['szenen'].append(dict(x['szenen'][0], id='y', titel='Neu'))
        datei = {'name': 's.json', 'mimeType': 'application/json', 'buffer': json.dumps(x).encode()}
        titel = lambda: sorted(s['titel'] for s in self.daten()['szenen'])
        self.pg.set_input_files('#sz-sichdatei', datei); self.pg.click('[data-ein=behalten]'); self.pg.wait_for_selector('[data-ein]', state='detached')
        self.assertEqual(titel(), ['Alt', 'Neu'])
        self.pg.set_input_files('#sz-sichdatei', datei); self.pg.click('[data-ein=ersetzen]'); self.pg.click('[data-ein=ersetzen]'); self.pg.wait_for_selector('[data-ein]', state='detached')
        self.assertEqual((titel(), len(self.daten()['figuren']), len(self.daten()['stuecke'])), (['Aus der Datei', 'Neu'], 3, 2))
        for kaputt in (b'kein json', json.dumps(dict(x, figuren=[{'id': '"><img>'}])).encode()):
            self.pg.set_input_files('#sz-sichdatei', dict(datei, buffer=kaputt)); self.pg.wait_for_selector('#sz-inhalt:has-text("keine Sicherungsdatei"), #sz-inhalt:has-text("not a backup file")')
            self.assertEqual(self.pg.locator('[data-ein]').count(), 0)
        self.assertLessEqual(self.pg.evaluate('document.documentElement.scrollWidth'), 426)

    def test_exchange_with_the_tablet_both_ways_and_the_phone_stays_closed(self):
        from test_phoneproxy import start_proxy
        proc, port = start_proxy(self.srv.base)
        tablet = self.br.new_context(viewport={'width': 426, 'height': 803}); tg = tablet.new_page(); fehler = []; tg.on('pageerror', lambda e: fehler.append(str(e)))
        try:
            # Handy: etwas anlegen und bereitstellen
            self.auf()
            self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'), P = (await import('/lib/providers.js')).HeinzProviders; P.setKey('openrouter', 'test-schluessel');
                await M.aendern((d) => { const [a, b] = ['Anna', 'Ben'].map((n) => M.neueFigur('Testfigur ' + n)); d.figuren.push(a, b);
                    const st = M.neuesStueck('Erstes'); st.besetzung = [a.id, b.id]; d.stuecke.push(st);
                    d.szenen.push(Object.assign(M.neueSzene(a.id, b.id), { id: 'x', stueck: st.id, titel: 'Vom Handy' })); }); }""")
            self.pg.evaluate("location.hash = 'einstellungen'"); self.pg.click('#sz-tausch-holen'); self.pg.wait_for_selector('#sz-inhalt:has-text("anything yet"), #sz-inhalt:has-text("noch nichts")')
            self.pg.click('#sz-tausch-geben'); self.pg.wait_for_selector('#sz-inhalt:has-text("fetch it now"), #sz-inhalt:has-text("jetzt holen")')
            paket = os.path.join(self.srv.data, 'austausch', 'vom-handy', 'szenenwerkstatt.json')
            with open(paket, encoding='utf-8') as f:
                text = f.read()
            self.assertNotIn('test-schluessel', text); self.assertNotIn('"einstellungen"', text); self.assertEqual(json.loads(text)['geraet'], 'handy')
            # Tablet (durch den Durchreicher, eigener Browserspeicher): holen, Vorschau, übernehmen
            tg.goto('http://localhost:%d%s' % (port, SEITE + '#einstellungen')); tg.wait_for_selector('html[data-sz=bereit]')
            tg.click('#sz-tausch-holen'); tg.wait_for_selector('[data-ein=behalten]')
            tg.click('[data-ein=behalten]'); tg.wait_for_selector('[data-ein]', state='detached')
            titel = tg.evaluate("HeinzStore.get('%s', null).szenen.map((s) => s.titel)" % KEY)
            self.assertEqual(titel, ['Vom Handy'])
            # Tablet ändert und stellt bereit: landet nur in vom-tablet, das Handy bleibt unverändert
            tg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { d.szenen[0].titel = 'Vom Tablet'; }); }""")
            tg.reload(); tg.wait_for_selector('html[data-sz=bereit]')
            tg.click('#sz-tausch-geben'); tg.wait_for_selector('#sz-inhalt:has-text("fetch it now"), #sz-inhalt:has-text("jetzt holen")')
            with open(os.path.join(self.srv.data, 'austausch', 'vom-tablet', 'szenenwerkstatt.json'), encoding='utf-8') as f:
                self.assertEqual(json.loads(f.read())['geraet'], 'tablet')
            with open(paket, encoding='utf-8') as f:
                self.assertEqual(f.read(), text)
            self.assertEqual([s['titel'] for s in self.daten()['szenen']], ['Vom Handy'])        # der Datenbestand des Handys ist unberührt
            # Handy holt: Vorschau zeigt Vorhandenes, ersetzen übernimmt die Änderung
            self.pg.reload(); self.pg.wait_for_selector('html[data-sz=bereit]'); self.pg.click('#sz-tausch-holen'); self.pg.wait_for_selector('[data-ein=ersetzen]')
            self.assertEqual([s['titel'] for s in self.daten()['szenen']], ['Vom Handy'])        # bis zum Einspielen bleibt alles, wie es war
            self.pg.click('[data-ein=ersetzen]'); self.pg.click('[data-ein=ersetzen]'); self.pg.wait_for_selector('[data-ein]', state='detached')
            self.assertEqual([s['titel'] for s in self.daten()['szenen']], ['Vom Tablet'])
            self.assertEqual(fehler, [])
        finally:
            tablet.close(); proc.terminate(); proc.wait(timeout=5)

    def test_export_tidies_text_and_every_format_is_well_formed(self):
        import base64, io, zipfile, xml.dom.minidom
        self.auf()
        aus = self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'), A = await import('/tools/szenenwerkstatt/mod/ausgabe.js');
            const d = M.angleichen({ figuren: [M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')] }), st = M.neuesStueck('Probe "A&B"'); d.stuecke.push(st); const [a, b] = d.figuren.map((f) => f.id);
            const s = Object.assign(M.neueSzene(a, b), { id: 'x', stueck: st.id, lage: 'Nacht  am <Tor>.', beitraege: [{ wer: 'a', text: '*steht  auf* () Er rief "Halt! *wartet* Sofort." und ging.' }, { wer: 'b', text: 'Nein!" sagte er.' }, { wer: 'regie', text: 'Lüg.', an: 'b' }] }); d.szenen.push(s);
            const b64 = async (x) => { let t = ''; new Uint8Array(await x.arrayBuffer()).forEach((c) => { t += String.fromCharCode(c); }); return btoa(t); };
            const m = A.manuskript(d, [s], { regie: true, erzaehler: true }), dr = A.manuskript(d, [s], { anfuehrung: true, stil: 'drehbuch' });
            return { md: m.md, dr: dr.md, epub: await b64((await A.datei(m, 'epub')).blob), docx: await b64((await A.datei(dr, 'docx')).blob), pdf: (await A.datei(dr, 'pdf')).html, modern: (await A.datei(m, 'pdf')).html }; }""")
        self.assertIn('*(steht auf)*  \nEr rief „Halt! *(wartet)* Sofort.“ und ging.', aus['md'])
        self.assertIn('„Nein!“ sagte er.', aus['md']); self.assertIn('> *Regie (nur Testfigur Ben): Lüg.*', aus['md']); self.assertNotIn('()', aus['md'])
        self.assertIn('„Er rief ‚Halt!‘“ *(wartet)* „‚Sofort.‘ und ging.“', aus['dr'])
        for art in ('epub', 'docx'):
            z = zipfile.ZipFile(io.BytesIO(base64.b64decode(aus[art])))
            self.assertIsNone(z.testzip())
            for n in z.namelist():
                if n.endswith(('.xml', '.xhtml', '.opf', '.ncx', '.rels')):
                    xml.dom.minidom.parseString(z.read(n))
            if art == 'epub':
                self.assertEqual(z.namelist()[0], 'mimetype'); self.assertIn('OEBPS/chapter_01.xhtml', z.namelist())
                css = z.read('OEBPS/style.css').decode()
                self.assertIn('#EFEFEF', css); self.assertNotRegex(css, r'[0-9](px|pt)\b'); self.assertNotIn('font-family', css)
                self.assertIn('[Nur für: Testfigur Ben]', z.read('OEBPS/chapter_01.xhtml').decode())
            else:
                doc, stile = z.read('word/document.xml').decode(), z.read('word/styles.xml').decode()
                for v in ('Heading1', 'Rollenname', 'Dialog', 'Erzaehler', 'Klammer'):
                    self.assertIn('w:val="%s"' % v, doc); self.assertIn('w:styleId="%s"' % v, stile)
                self.assertIn('Courier New', stile); self.assertNotIn('txbx', doc); self.assertIn('NUMPAGES', z.read('word/footer1.xml').decode())
        self.assertIn('counter(pages)', aus['pdf']); self.assertIn('Courier Prime', aus['pdf']); self.assertNotIn('Courier', aus['modern']); self.assertIn('print-color-adjust:exact', aus['pdf'])

    def test_every_figure_gets_style_rules_and_its_used_gestures(self):
        self.auf()
        system = self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'), P = await import('/tools/szenenwerkstatt/mod/prompt.js');
            const d = M.angleichen({ figuren: [M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')] }); const [a, b] = d.figuren.map((f) => f.id);
            const alt = Object.assign(M.neueSzene(a, b), { id: 'x', beitraege: [{ wer: 'a', text: '*winkt* Hallo.' }, { wer: 'b', text: '*nickt* Ja.' }] });
            const neu = Object.assign(M.neueSzene(b, a), { id: 'y', eltern: 'x', beitraege: [{ wer: 'b', text: '*lacht* Gut. *winkt*' }] });
            d.szenen.push(alt, neu); return P.nachrichten(d, neu, 'b', 1, 'de')[0].content; }""")
        self.assertIn('dritten Person', system)
        self.assertRegex(system, r'Testfigur (Anna|Ben) tritt näher')      # Handlungen mit dem Namen der Figur: „Reiner steht auf“, nicht „Ich stehe auf“
        gesten = system.split('Diese Gesten hattest du schon')[1]
        self.assertEqual((gesten.count('- winkt'), gesten.count('- lacht'), gesten.count('- nickt')), (1, 1, 0))

    def test_the_subline_helps_the_user_and_never_reaches_the_model(self):
        self.auf()
        aus = self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'), V = await import('/tools/szenenwerkstatt/mod/vorlage.js'), P = await import('/tools/szenenwerkstatt/mod/prompt.js'), F = await import('/tools/szenenwerkstatt/mod/folgen.js');
            const d = M.angleichen({ figuren: [M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')] }), f = d.figuren[0]; V.uebernehmen(f, V.lese('{"name":"Testfigur Anna","unterzeile":"Erfundenes Werk · Grüblerin"}'));
            const s = M.neueSzene(f.id, d.figuren[1].id); d.szenen.push(s); await M.aendern((x) => { x.figuren.push(...d.figuren); });
            return [f.unterzeile, V.ausgeben(f), JSON.stringify([P.nachrichten(d, s, 'a', 0, 'de'), F.nachrichten(d, s, 'de')])]; }""")
        self.assertEqual(aus[0], 'Erfundenes Werk · Grüblerin'); self.assertIn('"unterzeile": "Erfundenes', aus[1]); self.assertNotIn('Grüblerin', aus[2])
        self.pg.reload(); self.pg.wait_for_selector('html[data-sz=bereit]'); self.pg.evaluate("location.hash = 'figuren'"); self.pg.wait_for_selector('.sz-figur:has-text("Erfundenes Werk")')

    def test_groups_colour_filter_search_and_the_checked_suggestion(self):
        anfragen = []; self._strom(['```json\n' + json.dumps({'figuren': [{'nr': 1, 'gruppe': 'denker', 'geschlecht': 'w', 'unterzeile': 'Werk A · Grübler'}, {'nr': 2, 'gruppe': 'Narzissten & Verführer', 'geschlecht': 'male', 'unterzeile': 'Werk B'}]}) + '\n```'], anfragen)
        self.auf()
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'), P = (await import('/lib/providers.js')).HeinzProviders; P.setOnlineAllowed(true); P.setKey('openrouter', 'test-schluessel');
            await M.aendern((d) => { d.einstellungen.modell = 'test/standard'; d.figuren.push(M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')); }); }""")
        self.pg.evaluate("location.hash = 'figuren'"); self.pg.click('#sz-vorschlagen'); self.pg.wait_for_selector('#sz-gv-ok')
        self.assertFalse(any(f.get('gruppe') for f in self.daten()['figuren']))      # erst nach Übernehmen
        self.pg.select_option('[data-gv="1"][data-gk="gruppe"]', 'held'); self.pg.click('#sz-gv-ok'); self.pg.wait_for_selector('.sz-filterzeile')
        self.assertEqual([(f['gruppe'], f['unterzeile']) for f in self.daten()['figuren']], [('denker', 'Werk A · Grübler'), ('held', 'Werk B')])
        self.assertEqual(self.pg.locator('#sz-vorschlagen').count(), 0)
        sichtbar = lambda: self.pg.locator('.sz-figur:visible b').all_inner_texts()
        self.pg.fill('#sz-finden', 'ben werk'); self.assertEqual(sichtbar(), ['Testfigur Ben'])
        self.pg.fill('#sz-finden', ''); self.pg.click('#sz-gfilter'); self.pg.click('[data-gruppe="denker"]'); self.pg.wait_for_selector('[data-edit="@gruppe"]'); self.assertEqual(sichtbar(), ['Testfigur Anna'])
        self.pg.click('[data-edit="@gruppe"]'); self.pg.fill('#sz-ed-text', 'Kluge Köpfe'); self.pg.click('#sz-ed-ok'); self.pg.wait_for_selector('#sz-gfilter:has-text("Kluge Köpfe")'); self.pg.click('#sz-gfilter'); self.pg.wait_for_selector('[data-gruppe="denker"]:has-text("Kluge Köpfe")')
        self.assertLessEqual(self.pg.evaluate('document.documentElement.scrollWidth'), 426)
        self.assertEqual(self.pg.locator('.sz-drawer [data-gruppe][style]').count(), 8); self.assertLess(self.pg.locator('#sz-neu').bounding_box()['y'], 250)
        self.assertEqual([f['geschlecht'] for f in self.daten()['figuren']], ['w', 'm'])
        self.pg.click('[data-gruppe=""]'); self.pg.wait_for_selector('#sz-gfilter:not(.an)')
        for zeichen, wer in (('♀', ['Testfigur Anna']), ('♂', ['Testfigur Ben']), ('⚥', ['Testfigur Anna', 'Testfigur Ben'])):
            self.pg.click('#sz-geschlecht'); self.pg.wait_for_selector('#sz-geschlecht:has-text("%s")' % zeichen); self.assertEqual(sichtbar(), wer)

    def test_a_scene_is_filled_from_another_models_answer_and_tabs_mark_the_page(self):
        self.auf()
        sid = self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); let id;
            await M.aendern((d) => { const st = M.neuesStueck('Testgeschichte'); d.stuecke.push(st); const a = M.neueFigur('Testfigur Anna'), b = M.neueFigur('Testfigur Ben'); a.felder.kern = 'Erfundener Kern A'; d.figuren.push(a, b);
                const s = Object.assign(M.neueSzene(a.id, b.id), { stueck: st.id }); d.szenen.push(s); id = s.id; }); return id; }""")
        self.pg.evaluate("location.hash = 'figuren'"); self.pg.wait_for_selector('#sz-haupt.sz-register [data-seite="figuren"].an')
        text = self.pg.evaluate("""async (id) => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'), S = await import('/tools/szenenwerkstatt/mod/szenenvorlage.js'), d = M.lesen(); return S.anweisung(d, d.szenen.find((s) => s.id === id), 'de'); }""", sid)
        self.assertIn('Testfigur Anna', text); self.assertIn('Erfundener Kern A', text); self.assertIn('"will_b"', text)
        self.pg.evaluate("id => { location.hash = 'szene/' + id; }", sid); self.pg.wait_for_selector('#sz-aussenauf'); self.pg.click('#sz-aussenauf'); self.pg.wait_for_selector('#sz-json')
        self.pg.fill('#sz-json', 'Gern:\n```json\n' + json.dumps({'titel': 'Am Fluss', 'ort': 'Brücke', 'zeit': '', 'lage': 'Es regnet.', 'will_a': 'Ein Geständnis', 'laenge': 'kurz'}) + '\n```')
        self.pg.click('#sz-uebernehmen'); self.pg.click('#sz-uebernehmen'); self.pg.wait_for_selector('.sz-lese:has-text("Am Fluss")')
        s = self.daten()['szenen'][0]
        self.assertEqual((s['titel'], s['ort'], s['zeit'], s['heute'], s['laenge']), ('Am Fluss', 'Brücke', '', {'a': 'Ein Geständnis', 'b': ''}, 'kurz'))

    def test_strangers_learn_the_name_only_once_it_is_said(self):
        self.auf()
        erg = self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'), D = await import('/tools/szenenwerkstatt/mod/prompt.js');
            const d = M.lesen(), a = M.neueFigur('Anna Beispiel'), b = M.neueFigur('Ben Muster'); a.geschlecht = 'w'; d.figuren.push(a, b);
            const s = Object.assign(M.neueSzene(a.id, b.id), { fremd: true, lage: 'Ein Unfall. Annas Licht ist kaputt, Anna wartet.' }); d.szenen.push(s);
            const frag = () => D.nachrichten(d, s, 'b', s.beitraege.length, 'de').map((m) => m.content).join('\\n');
            const vorher = frag(); s.beitraege.push({ wer: 'a', text: '*Anna nickt.* Na toll.' }); const geste = frag();
            s.beitraege.push({ wer: 'a', text: 'Ich heiße Anna.' }); return { vorher, geste, nachher: frag() }; }""")
        self.assertNotIn('Anna', erg['vorher']); self.assertIn('ihr Licht ist kaputt, die Frau wartet', erg['vorher'].replace('Ihr Licht', 'ihr Licht'))
        self.assertIn('Ben Muster', erg['vorher']); self.assertNotIn('Anna', erg['geste']); self.assertIn('Ich heiße Anna.', erg['nachher'])

    def test_conversation_rules_belong_to_the_scene_and_inherit_from_a_default(self):
        self.auf()
        erg = self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'), D = await import('/tools/szenenwerkstatt/mod/prompt.js'), G = await import('/tools/szenenwerkstatt/mod/gespraech.js');
            const d = M.lesen(), a = M.neueFigur('Anna Beispiel'), b = M.neueFigur('Ben Muster'); d.figuren.push(a, b);
            const s1 = M.neueSzene(a.id, b.id), s2 = M.neueSzene(a.id, b.id); d.szenen.push(s1, s2);
            const frag = (s) => D.nachrichten(d, s, 'a', 0, 'de')[0].content, vorher = frag(s1);
            d.einstellungen.gespraech = ['subtext', 'zeigen']; s2.gespraech = ['schweigen'];
            return { vorher, s1: frag(s1), s2: frag(s2), g1: G.gilt(d, s1), g2: G.gilt(d, s2), erbt1: G.erbt(s1), erbt2: G.erbt(s2), figur: JSON.stringify(a).includes('subtext') }; }""")
        self.assertNotIn('Regie)', erg['vorher']); self.assertIn('nie direkt aus', erg['s1']); self.assertNotIn('Pausen', erg['s1'])
        self.assertIn('Nicht jeder Beitrag', erg['s2'])
        self.assertNotIn('nie direkt aus', erg['s2']); self.assertEqual((erg['g1'], erg['g2'], erg['erbt1'], erg['erbt2'], erg['figur']), (['subtext', 'zeigen'], ['schweigen'], True, False, False))

    def test_conversation_style_has_levels_custom_rules_default_and_a_note_when_changed_mid_scene(self):
        self.auf()
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { const a = M.neueFigur('Anna Beispiel'), b = M.neueFigur('Ben Muster'); d.figuren.push(a, b); const s = M.neueSzene(a.id, b.id); s.id = 'z1'; d.szenen.push(s); }); }""")
        self.pg.evaluate("location.hash = 'szene/z1'"); self.pg.wait_for_selector('[data-gstufe="subtext"]')
        self.assertEqual(self.pg.locator('[data-gesp]').count(), 0)          # Einzelregeln erst unter „Eigene“
        self.pg.wait_for_selector('.sz-gespintro'); self.assertIn('how the characters talk', self.pg.inner_text('.sz-gespintro'))
        self.pg.click('[data-gstufe="alltag"]'); self.pg.wait_for_selector('.sz-beispiel'); self.assertIn('Reply to', self.pg.inner_text('.sz-beispiel'))
        self.pg.click('[data-gstufe="subtext"]'); self.pg.wait_for_selector('[data-gstufe="subtext"][aria-pressed="true"]')
        s = self.daten()['szenen'][0]; self.assertEqual(sorted(s['gespraech']), ['ausweichen', 'subtext', 'zeigen']); self.assertEqual(s['beitraege'], [])   # noch kein Beitrag: keine Notiz
        self.pg.click('[data-gstufe="eigene"]'); self.pg.wait_for_selector('[data-gesp="subtext"]')
        self.assertEqual(self.pg.locator('[data-gesp][aria-checked="true"]').count(), 3)
        self.pg.click('[data-gstufe="alltag"]'); self.pg.wait_for_selector('[data-gstufe="alltag"][aria-pressed="true"]'); self.assertEqual(self.pg.locator('[data-gesp]').count(), 0)
        self.pg.click('#sz-gesp-merken'); self.pg.wait_for_selector('#sz-gesp-erbt', state='detached')
        d = self.daten(); self.assertEqual(sorted(d['einstellungen']['gespraech']), ['abbrueche', 'aufgreifen', 'schweigen']); self.assertNotIn('gespraech', d['szenen'][0])
        # Szene läuft schon: ein Wechsel setzt eine Regie-Notiz, ein zweiter Wechsel ersetzt sie
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { d.szenen[0].beitraege.push({ wer: 'a', text: 'Hallo.' }); }); }""")
        self.pg.evaluate("location.hash = 'szene/z1'"); self.pg.evaluate("location.hash = 'szene/z1'"); self.pg.click('[data-gstufe="subtext"]'); self.pg.wait_for_selector('[data-gstufe="subtext"][aria-pressed="true"]')
        b = self.daten()['szenen'][0]['beitraege']; self.assertEqual([x['wer'] for x in b], ['a', 'regie']); self.assertIn('From here on the conversation follows', b[1]['text']); self.assertIn('Evasion', b[1]['text'])
        self.pg.click('[data-gstufe="aus"]'); self.pg.wait_for_selector('[data-gstufe="aus"][aria-pressed="true"]')
        b = self.daten()['szenen'][0]['beitraege']; self.assertEqual(len(b), 2); self.assertIn('talk freely again', b[1]['text'])
        self.pg.click('#sz-gesp-erbt'); self.pg.wait_for_selector('#sz-gesp-erbt', state='detached')
        self.assertNotIn('gespraech', self.daten()['szenen'][0])

    def test_conversation_style_can_be_changed_in_the_dialog_through_the_direction_sheet(self):
        self.auf()
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { const a = M.neueFigur('Anna Beispiel'), b = M.neueFigur('Ben Muster'); d.figuren.push(a, b); const s = M.neueSzene(a.id, b.id); s.id = 'z1'; s.beitraege.push({ wer: 'a', text: 'Hallo.' }); d.szenen.push(s); }); }""")
        self.pg.evaluate("location.hash = 'dialog/z1'"); self.pg.wait_for_selector('#sz-regie'); self.pg.click('#sz-regie')
        self.pg.wait_for_selector('#sz-gesp-auf:has-text("Off")'); self.pg.click('#sz-gesp-auf')
        self.pg.wait_for_selector('#sz-exinhalt [data-gstufe="alltag"]'); self.pg.click('#sz-exinhalt [data-gstufe="alltag"]')
        self.pg.wait_for_selector('#sz-exinhalt [data-gstufe="alltag"][aria-pressed="true"]')
        b = self.daten()['szenen'][0]['beitraege']; self.assertEqual([x['wer'] for x in b], ['a', 'regie']); self.assertTrue(b[1]['gesp'])
        self.pg.screenshot(path='/tmp/out/gesp_blatt.png')

    def test_repeated_gestures_are_dropped_by_code(self):
        self.auf()
        erg = self.pg.evaluate("""async () => { const G = await import('/tools/szenenwerkstatt/mod/gesten.js');
            const alt = ['Zieht die Visitenkarte mit ausladender Geste hervor und fächelt sich Luft zu', 'nickt'];
            return [G.ohneWiederholung('*Zieht die Visitenkarte erneut hervor* Moment! *nickt* Nein.', alt), G.ohneWiederholung('*Lehnt sich an die Tür* Gut.', alt),
                G.ohneWiederholung('*nickt*', alt), G.ohneWiederholung('Ich meine *nickt* wirklich.', alt)]; }""")
        self.assertEqual(erg, ['Moment! Nein.', '*Lehnt sich an die Tür* Gut.', '*nickt*', 'Ich meine *nickt* wirklich.'])

    def test_narrator_insert_speaks_for_a_third_person_and_both_hear_it(self):
        anfragen = []; self._strom(['Ein Polizist tritt heran. „Die Papiere, bitte.“'], anfragen)
        self.auf()
        sid = self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'), P = (await import('/lib/providers.js')).HeinzProviders; P.setOnlineAllowed(true); P.setKey('openrouter', 'test-schluessel'); let id;
            await M.aendern((d) => { d.einstellungen.modell = 'test/standard'; const st = M.neuesStueck('Testgeschichte'); d.stuecke.push(st); const a = M.neueFigur('Testfigur Anna'), b = M.neueFigur('Testfigur Ben'); a.felder.geheimnis = 'NUR-ANNA'; d.figuren.push(a, b);
                const s = Object.assign(M.neueSzene(a.id, b.id), { stueck: st.id }); d.szenen.push(s); id = s.id; }); return id; }""")
        self.pg.evaluate("id => { location.hash = 'dialog/' + id; }", sid); self.pg.wait_for_selector('#sz-erzaehler'); self.pg.click('#sz-erzaehler')
        self.pg.wait_for_selector('.sz-zug.regie:not(.laeuft):has-text("Die Papiere")')
        self.assertNotIn('NUR-ANNA', json.dumps(anfragen))
        b = self.daten()['szenen'][0]['beitraege'][0]; self.assertEqual((b['wer'], b['von']), ('regie', 'erzaehler'))
        text = self.pg.evaluate("""async (id) => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'), D = await import('/tools/szenenwerkstatt/mod/prompt.js'), d = M.lesen(), s = d.szenen.find((x) => x.id === id);
            return D.nachrichten(d, s, 'b', 1, 'de').map((m) => m.content).join(' ') + ' | ' + D.skript(d, s, true); }""", sid)
        self.assertIn('[Es geschieht: Ein Polizist', text); self.assertIn('[Erzähler: Ein Polizist', text)
        self.assertLessEqual(self.pg.evaluate('document.documentElement.scrollWidth'), 426)

    def test_the_one_addressed_answers_first(self):
        self.auf()
        erg = self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'), D = await import('/tools/szenenwerkstatt/mod/prompt.js');
            const d = M.lesen(), a = M.neueFigur('Anna Beispiel'), b = M.neueFigur('Ben Muster'); d.figuren.push(a, b);
            const n = (...liste) => D.naechster(Object.assign(M.neueSzene(a.id, b.id), { beitraege: liste }), d), sagt = (wer) => ({ wer, text: 'Hm.' }), regie = (text, an) => ({ wer: 'regie', text, an });
            return [n(sagt('b'), regie('Ein Polizist: „Herr Muster, Ihre Papiere.“')), n(sagt('a'), regie('Bens Auto rollt weg.')), n(sagt('b'), regie('Anna und Ben warten.')), n(sagt('a'), regie('Los.', 'a')), n(sagt('a'), sagt('b'))]; }""")
        self.assertEqual(erg, ['b', 'b', 'a', 'a', 'a'])

    def test_start_button_shows_enough_letters_to_tell_similar_names_apart(self):
        self.auf()
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js');
            await M.aendern((d) => { d.figuren.push(M.neueFigur('Reiner'), M.neueFigur('Renate'), M.neueFigur('Anna')); const s = M.neueSzene(d.figuren[0].id, d.figuren[1].id); s.id = 'z1'; d.szenen.push(s);
                const u = M.neueSzene(d.figuren[2].id, d.figuren[1].id); u.id = 'z2'; d.szenen.push(u); }); }""")
        self.pg.evaluate("location.hash = 'dialog/z1'"); self.pg.wait_for_selector('#sz-weiter')
        erste = self.pg.inner_text('#sz-weiter b').strip()
        self.pg.click('#sz-tausch'); self.pg.wait_for_function("document.querySelector('#sz-weiter b').textContent.trim() !== '%s'" % erste)
        zweite = self.pg.inner_text('#sz-weiter b').strip()
        self.pg.evaluate("location.hash = 'dialog/z2'"); self.pg.wait_for_function("document.querySelector('#sz-weiter b').textContent.trim() === 'A'")
        self.assertEqual((erste, zweite), ('Rei', 'Ren'))

    def test_new_scene_in_empty_piece_does_not_pull_figures_from_the_pool(self):
        self.auf()
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js');
            await M.aendern((d) => { d.figuren.push(M.neueFigur('Alt Eins'), M.neueFigur('Alt Zwei')); }); }""")
        self.pg.click('[data-seite="stuecke"]'); self.neues_stueck('Leeres Stück'); self.pg.click('#sz-szene-neu'); self.pg.wait_for_selector('[data-figblatt="a"]')
        d = self.daten(); s = d['szenen'][-1]; st = d['stuecke'][-1]
        chips = [self.pg.inner_text('[data-figblatt="%s"] b' % x).strip() for x in 'ab']
        self.assertEqual((s['a'], s['b'], st['besetzung'], chips), ('', '', [], ['Choose character', 'Choose character']))

    def test_action_and_speech_are_set_apart_and_unmarked_action_is_found(self):
        self.auf()
        r = self.pg.evaluate("""async () => { const P = await import('/tools/szenenwerkstatt/mod/prompt.js'); return [
            P.saeubern('Narziss führt den Blick langsam entlang der gotischen Bögen. Wir haben kein Bier, nur Wasser.', 'Narziss'),
            P.saeubern('Narziss, wir haben kein Bier. Er lacht.', 'Narziss'),
            P.saeubern('*Narziss nickt.* Wasser gibt es.', 'Narziss'),
            P.saeubern('Narziss tritt ein.', 'Narziss'),
            P.saeubern('Ich bin Narziss. Willkommen.', 'Narziss')]; }""")
        self.assertEqual(r, ['*Narziss führt den Blick langsam entlang der gotischen Bögen.* Wir haben kein Bier, nur Wasser.',
                             'Narziss, wir haben kein Bier. Er lacht.', '*Narziss nickt.* Wasser gibt es.', '*Narziss tritt ein.*', 'Ich bin Narziss. Willkommen.'])
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js');
            await M.aendern((d) => { d.figuren.push(M.neueFigur('Reiner'), M.neueFigur('Renate')); const s = M.neueSzene(d.figuren[0].id, d.figuren[1].id); s.id = 'z1';
                s.beitraege.push({ wer: 'a', text: '*Reiner legt die Gabel hin.* Gegen uns? Der hat keine Ahnung.' }, { wer: 'b', text: 'Nein, wirklich nicht.' }, { wer: 'a', text: 'Reiner schiebt die Tür auf. Das ist doch kein Vergleich.' }); d.szenen.push(s); }); }""")
        self.pg.evaluate("location.hash = 'dialog/z1'"); self.pg.wait_for_selector('.sz-zug .sz-tat')
        self.assertEqual(self.pg.inner_text('.sz-zug.a .sz-tat').strip(), 'Reiner legt die Gabel hin.')
        self.assertEqual(self.pg.inner_text('.sz-zug.a .sz-rede').strip(), '„Gegen uns? Der hat keine Ahnung.“')
        self.assertEqual(self.pg.inner_text('.sz-zug.b .sz-rede').strip(), '„Nein, wirklich nicht.“')
        self.assertEqual(self.pg.evaluate("getComputedStyle(document.querySelector('.sz-zug.a .sz-tat')).display"), 'block')
        self.assertEqual(self.pg.inner_text('[data-zug="2"] .sz-tat').strip(), 'Reiner schiebt die Tür auf.')      # ältere Beiträge ohne Sternchen werden beim Anzeigen erkannt

    def test_one_answer_lets_only_the_addressed_one_speak(self):
        anfragen = []; self._strom(['Ja.', 'Nein.'], anfragen)
        self.auf()
        sid = self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'), P = (await import('/lib/providers.js')).HeinzProviders; P.setOnlineAllowed(true); P.setKey('openrouter', 'test-schluessel'); let id;
            await M.aendern((d) => { d.einstellungen.modell = 'test/standard'; const st = M.neuesStueck('Testgeschichte'); d.stuecke.push(st); const a = M.neueFigur('Testfigur Anna'), b = M.neueFigur('Testfigur Ben'); d.figuren.push(a, b);
                const s = Object.assign(M.neueSzene(a.id, b.id), { stueck: st.id }); s.beitraege.push({ wer: 'a', text: 'Hallo.' }); d.szenen.push(s); id = s.id; }); return id; }""")
        self.pg.evaluate("id => { location.hash = 'dialog/' + id; }", sid); self.pg.wait_for_selector('#sz-weiter')
        self.runden(0); self.pg.click('#sz-weiter'); self.pg.wait_for_selector('.sz-zug.b:not(.laeuft)'); self.pg.wait_for_selector('#sz-weiter')
        self.assertEqual((len(anfragen), [b['wer'] for b in self.daten()['szenen'][0]['beitraege']], self.pg.inner_text('#sz-runden .sz-wert').strip()), (1, ['a', 'b'], '1A'))

    def test_stop_and_refused_requests_add_nothing(self):
        self.auf()
        self.pg.evaluate("""async () => { const P = (await import('/lib/providers.js')).HeinzProviders; P.setOnlineAllowed(true); P.setKey('openrouter', 'test-schluessel');
            const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { d.einstellungen.modell = 'test/standard';
                d.figuren.push(M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')); const s = M.neueSzene(d.figuren[0].id, d.figuren[1].id); s.id = 'z1'; d.szenen.push(s); }); }""")
        haengt = []; self.ctx.route('**/openrouter.ai/**', lambda r: haengt.append(r))
        self.pg.evaluate("location.hash = 'dialog/z1'"); self.pg.click('#sz-weiter'); self.pg.click('#sz-halt'); self.pg.wait_for_selector('#sz-weiter')
        self.pg.wait_for_timeout(200)
        self.assertEqual((self.pg.locator('.sz-zug').count(), self.daten()['szenen'][0]['beitraege']), (0, []))
        self.ctx.unroute('**/openrouter.ai/**')
        self.ctx.route('**/openrouter.ai/**', lambda r: r.fulfill(status=404, headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'}, body='No endpoints found matching your data policy'))
        self.pg.click('#sz-weiter'); self.pg.wait_for_selector('#sz-meldung:has-text("ZDR")')
        self.assertEqual(self.daten()['szenen'][0]['beitraege'], [])

    def test_google_as_intermediary_lists_and_speaks_without_openrouter(self):
        anfragen = []
        def google(route):
            url = route.request.url; anfragen.append(url)
            kopf = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'}
            if ':streamGenerateContent' in url:
                body = 'data: ' + json.dumps({'candidates': [{'content': {'parts': [{'text': 'Von Google.'}]}, 'finishReason': 'STOP'}]}) + '\n\n'
                route.fulfill(status=200, headers=kopf, content_type='text/event-stream', body=body)
            else:
                route.fulfill(status=200, headers=kopf, content_type='application/json', body=json.dumps({'models': [{'name': 'models/gemini-test', 'supportedGenerationMethods': ['generateContent']}]}))
        self.ctx.route('**/generativelanguage.googleapis.com/**', google)
        self.auf()
        self.pg.evaluate("""async () => { const P = (await import('/lib/providers.js')).HeinzProviders; P.setOnlineAllowed(true); P.setKey('google', 'test-schluessel');
            const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => {
                d.figuren.push(M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')); const s = M.neueSzene(d.figuren[0].id, d.figuren[1].id); s.id = 'z1'; d.szenen.push(s); }); }""")
        self.pg.click('[data-seite="modelle"]'); self.pg.click('[data-modell=modell]'); self.pg.click('[data-verm=google]')      # die Liste lädt beim ersten Öffnen selbst
        self.pg.wait_for_selector('[data-wert="google:gemini-test"]'); self.assertEqual(self.pg.inner_text('[data-wert="google:gemini-test"] b'), 'gemini-test')
        self.pg.click('[data-wert="google:gemini-test"]'); self.pg.wait_for_selector('#sz-mblatt', state='hidden')
        self.pg.wait_for_timeout(200)
        self.assertEqual(self.daten()['einstellungen']['modell'], 'google:gemini-test')
        self.pg.evaluate("location.hash = 'dialog/z1'"); self.runden(1); self.pg.click('#sz-weiter')
        self.pg.wait_for_selector('.sz-zug.b:not(.laeuft):has-text("Von Google.")')
        self.assertTrue(any('gemini-test:streamGenerateContent' in u for u in anfragen))
        self.assertEqual([u for u in self.outside if 'openrouter' in u], [])

    def waehle(self, pfad, suche, wert=None):
        wert = wert or suche
        self.pg.click('[data-modell="%s"]' % pfad); self.pg.fill('#sz-msuche', suche); self.pg.click('[data-wert="%s"]' % wert)
        self.pg.wait_for_selector('#sz-mblatt', state='hidden'); self.pg.wait_for_selector('[data-modell="%s"] .pv:not(.leer)' % pfad)

    def test_scene_length_and_temperature_reach_the_request(self):
        anfragen = []; self._strom(['Eins.', 'Zwei.'], anfragen)
        self.auf()
        self.pg.evaluate("""async () => { const P = (await import('/lib/providers.js')).HeinzProviders; P.setOnlineAllowed(true); P.setKey('openrouter', 'test-schluessel');
            const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { d.einstellungen.modell = 'test/standard';
                d.figuren.push(M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')); d.figuren.forEach((f) => { f.regler.find((r) => r.key === 'laenge').saetze[2] = 'FIGURLAENGE'; });
                const s = M.neueSzene(d.figuren[0].id, d.figuren[1].id); s.id = 'z1'; d.szenen.push(s); }); }""")
        self.pg.click('[data-seite="modelle"]'); self.pg.select_option('select[data-pfad="temperatur"]', '0.9')
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); location.hash = 'figur/' + M.lesen().figuren[1].id + '/tModell'; }""")
        self.pg.select_option('select[data-pfad="temperatur"]', '0.3'); self.pg.wait_for_timeout(200)
        self.pg.evaluate("location.hash = 'szene/z1'"); self.pg.select_option('select[data-pfad="laenge"]', 'kurz', force=True); self.pg.wait_for_timeout(200)
        self.pg.evaluate("location.hash = 'dialog/z1'"); self.runden(1); self.pg.click('#sz-weiter')
        self.pg.wait_for_selector('.sz-zug.b:not(.laeuft)')
        self.assertEqual([x['temperature'] for x in anfragen], [0.9, 0.3])
        system = anfragen[0]['messages'][0]['content']
        self.assertIn('höchstens zwei Sätze' if 'Länge:' in system else 'two sentences at most', system); self.assertNotIn('FIGURLAENGE', system)

    def test_continue_adds_the_pending_direction_and_empties_the_field(self):
        anfragen = []; self._strom(['Eins.', 'Zwei.'], anfragen)
        self.auf()
        self.pg.evaluate("""async () => { const P = (await import('/lib/providers.js')).HeinzProviders; P.setOnlineAllowed(true); P.setKey('openrouter', 'test-schluessel');
            const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { d.einstellungen.modell = 'test/standard'; d.einstellungen.runden = 1;
                d.figuren.push(M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')); const s = M.neueSzene(d.figuren[0].id, d.figuren[1].id); s.id = 'z1'; d.szenen.push(s); }); }""")
        self.pg.evaluate("location.hash = 'dialog/z1'")
        klein = self.pg.locator('.sz-leiste').bounding_box()['height']
        self.regie('Die Fackel flackert. ' * 12)
        self.assertLess(self.pg.locator('.sz-leiste').bounding_box()['height'], klein + 6)      # die Leiste wächst nicht, ein Punkt zeigt den Entwurf
        self.pg.click('#sz-weiter'); self.pg.wait_for_selector('.sz-zug.b:not(.laeuft)')
        self.assertEqual([b['wer'] for b in self.daten()['szenen'][0]['beitraege']], ['regie', 'a', 'b'])
        self.assertNotIn('Not added yet', self.pg.inner_text('.sz-leiste')); self.assertNotIn('punkt', self.pg.get_attribute('#sz-regie', 'class'))
        self.assertIn('Die Fackel flackert.', anfragen[0]['messages'][1]['content'])

    def test_duplicate_keeps_the_tree_and_delete_takes_the_scenes_along(self):
        self.auf()
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => {
            d.figuren.push(M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')); d.stuecke.push({ id: 's9', name: 'Probe', besetzung: d.figuren.map((f) => f.id), wahl: { z1: 'z2' } });
            [['z1', ''], ['z2', 'z1'], ['z3', 'z1']].forEach(([id, eltern]) => { const s = M.neueSzene(d.figuren[0].id, d.figuren[1].id); Object.assign(s, { id, eltern, stueck: 's9' }); d.szenen.push(s); }); }); }""")
        self.pg.evaluate("location.hash = 'stuecke'"); self.pg.wait_for_selector('.sz-heimat:has-text("2 active / 3 in total")')
        self.pg.evaluate("location.hash = 'stueck/s9'"); self.pg.click('#sz-menue'); self.pg.click('[data-mn=doppeln]')
        self.pg.wait_for_selector('.sz-wer:has-text("Probe (")')
        d = self.daten(); kopie = d['stuecke'][-1]; neu = [s for s in d['szenen'] if s['stueck'] == kopie['id']]
        self.assertEqual(len(neu), 3); self.assertEqual({s['eltern'] for s in neu[1:]}, {neu[0]['id']}); self.assertEqual(kopie['wahl'], {neu[0]['id']: neu[1]['id']})
        self.pg.click('#sz-menue'); self.pg.click('[data-mn=weg]'); self.assertIn('3 scenes', self.pg.inner_text('#sz-mn')); self.pg.click('[data-mn=weg]')
        self.pg.wait_for_selector('[data-edit="@neu"]'); d = self.daten()
        self.assertEqual(([s['id'] for s in d['stuecke']], [s['id'] for s in d['szenen']]), (['s9'], ['z1', 'z2', 'z3']))

    def aufnehmen(self, figur):
        self.pg.click('#sz-aufnehmen'); self.pg.click('[data-figur="%s"]' % figur); self.pg.wait_for_selector('#sz-fblatt', state='hidden')

    def test_remove_from_cast_can_be_undone_and_sheet_marks_who_is_in(self):
        self.auf()
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => {
            d.figuren.push(M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')); d.stuecke.push({ id: 's9', name: 'Probe', besetzung: d.figuren.map((f) => f.id) }); }); }""")
        self.pg.evaluate("location.hash = 'stueck/s9'"); self.pg.wait_for_selector('.help:has-text("No scenes yet")')
        vorher = self.daten()['stuecke'][0]['besetzung']
        box = self.pg.locator('[data-rolle]').first.bounding_box(); self.pg.mouse.move(box['x'] + 10, box['y'] + 10); self.pg.mouse.down(); self.pg.wait_for_timeout(800); self.pg.mouse.up(); self.pg.click('#sz-raus-ok'); self.pg.wait_for_selector('#sz-zurueckholen:has-text("removed")')
        self.assertEqual(self.daten()['stuecke'][0]['besetzung'], vorher[1:])
        self.pg.click('#sz-zurueckholen button'); self.pg.wait_for_function("document.querySelectorAll('[data-rolle]').length === 2")
        self.assertEqual(self.daten()['stuecke'][0]['besetzung'], vorher)
        self.pg.click('#sz-aufnehmen'); self.assertEqual(self.pg.locator('[data-figur-raus]').count(), 2); self.assertIn('Already in', self.pg.inner_text('#sz-fliste'))
        self.pg.click('[data-figur-raus]'); self.pg.wait_for_selector('#sz-zurueckholen:has-text("removed")'); self.assertEqual(self.pg.locator('[data-figur-raus]').count(), 1)      # direkt im Auswahlblatt herausnehmen
        self.pg.go_back(); self.pg.wait_for_selector('#sz-fblatt', state='hidden'); self.pg.wait_for_selector('#sz-menue')

    def test_scene_character_can_be_changed_to_one_outside_the_cast(self):
        self.auf()
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => {
            d.figuren.push(M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben'), M.neueFigur('Testfigur Cara'));
            d.stuecke.push({ id: 's9', name: 'Probe', besetzung: [d.figuren[0].id, d.figuren[1].id] });
            d.szenen.push(Object.assign(M.neueSzene ? M.neueSzene('s9') : { id: 'z1', stueck: 's9', titel: 'X', beitraege: [], eltern: '' }, { id: 'z1', stueck: 's9', a: d.figuren[0].id, b: d.figuren[1].id })); }); }""")
        cara = self.daten()['figuren'][2]['id']
        self.pg.evaluate("location.hash = 'szene/z1'"); self.pg.wait_for_selector('[data-figblatt="a"]')
        self.pg.click('[data-figblatt="a"]'); self.pg.click('[data-opt="%s"]' % cara); self.pg.wait_for_selector('#sz-exblatt', state='hidden'); self.pg.wait_for_timeout(300)
        d = self.daten()
        self.assertEqual(d['szenen'][0]['a'], cara); self.assertIn(cara, d['stuecke'][0]['besetzung'])
        self.assertIn('Testfigur Cara', self.pg.inner_text('[data-figblatt="a"]'))

    def test_missing_memory_is_shown_and_fetched_on_tap_only(self):
        folgen = {'aenderung': 'Anders.', 'erinnerung': {'a': 'ERINNERT-A', 'b': 'ERINNERT-B'}, 'vorschlaege': [{'titel': 'x', 'text': 'y', 'lage': 'z'}, {'titel': 'u', 'text': 'v', 'lage': 'w'}]}
        anfragen = []; self._strom([json.dumps(folgen)], anfragen)
        self.auf()
        self.pg.evaluate("""async () => { const P = (await import('/lib/providers.js')).HeinzProviders; P.setOnlineAllowed(true); P.setKey('openrouter', 'test-schluessel');
            const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { d.einstellungen.modell = 'test/standard';
                d.figuren.push(M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')); d.stuecke.push({ id: 's9', name: 'Probe', besetzung: d.figuren.map((f) => f.id) });
                const s = M.neueSzene(d.figuren[0].id, d.figuren[1].id); Object.assign(s, { id: 'z1', stueck: 's9', beitraege: [{ wer: 'a', text: 'Eins.' }] });
                const k = M.neueSzene(s.a, s.b); Object.assign(k, { id: 'z2', stueck: 's9', eltern: 'z1', zweig: -1 }); d.szenen.push(s, k); }); }""")
        self.pg.evaluate("location.hash = 'stueck/s9'"); self.pg.wait_for_selector('.sz-luecke:has-text("no memory yet")')
        self.pg.evaluate("location.hash = 'szene/z2'"); self.pg.wait_for_selector('[data-erinnern="z1"]'); self.assertEqual(anfragen, [])
        self.pg.click('[data-erinnern="z1"]'); self.pg.wait_for_selector('[data-erinnern]', state='detached')
        self.assertEqual(len(anfragen), 1); z1 = self.daten()['szenen'][0]; self.assertEqual(z1['folgen']['erinnerung'][z1['a']], 'ERINNERT-A')
        self.pg.evaluate("location.hash = 'stueck/s9'"); self.pg.wait_for_selector('.sz-kapitel'); self.assertEqual(self.pg.locator('.sz-luecke').count(), 0)
        self.assertEqual(self.pg.locator('.sz-was').first.inner_text(), 'Anders.')
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { Object.assign(d.szenen[1], { zweig: 0, titel: 'Die Flucht' }); }); }""")
        self.pg.reload(); self.pg.wait_for_selector('.sz-weiche'); self.assertIn('Die Flucht', self.pg.inner_text('.sz-kette')); self.assertEqual(self.pg.locator('.sz-weiche button.an').count(), 0); self.assertEqual(self.pg.locator('.sz-weiche button.offen').count(), 1)      # die Weiche zeigt nur die inaktive Alternative

    def test_scene_header_stays_and_recipient_is_a_pill_group(self):
        self.auf(); self.pg.set_viewport_size({'width': 426, 'height': 803})
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => {
            d.figuren.push(M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')); d.stuecke.push({ id: 's9', name: 'Probe', besetzung: d.figuren.map((f) => f.id) });
            const s = M.neueSzene(d.figuren[0].id, d.figuren[1].id); Object.assign(s, { id: 'z1', stueck: 's9', beitraege: Array.from({ length: 40 }, (_, i) => ({ wer: i % 2 ? 'b' : 'a', text: 'Zeile ' + i + '. '.repeat(1) + 'Viel Text zum Scrollen.' })) }); d.szenen.push(s); }); }""")
        self.pg.evaluate("location.hash = 'dialog/z1'"); self.pg.wait_for_selector('.sz-zug'); self.pg.evaluate('window.scrollTo(0, 600)')
        top = self.pg.evaluate("document.querySelector('#sz-haupt .sz-zurueck').getBoundingClientRect().top")
        self.assertTrue(55 <= top <= 110, top)
        self.pg.click('#sz-regie'); self.pg.click('[data-an=b]'); self.assertEqual(self.pg.get_attribute('[data-an=b]', 'aria-pressed'), 'true'); self.assertIn('Testfigur', self.pg.inner_text('[data-an=b]'))

    def regie(self, text):
        self.pg.click('#sz-regie'); self.pg.fill('#sz-rtext', text); self.pg.click('#sz-exzu'); self.pg.wait_for_selector('#sz-exblatt', state='hidden')
        self.pg.wait_for_selector('#sz-regie.punkt')

    def runden(self, n):
        self.pg.click('#sz-runden'); self.pg.click('[data-runden="%d"]' % n); self.pg.wait_for_selector('.sz-pullout', state='detached')
        self.assertEqual(self.pg.inner_text('#sz-runden .sz-wert').strip(), '1A' if n == 0 else '%d×' % n)

    def test_end_of_scene_narrator_two_ways_and_memory_only_within_the_line(self):
        self.ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        folgen = {'aenderung': 'Etwas ist anders.', 'erinnerung': {'a': 'ERINNERT-A', 'b': 'ERINNERT-B'},
                  'vorschlaege': [{'titel': 'Weg eins', 'text': 'Erzählt eins.', 'lage': 'LAGE-EINS'}, {'titel': 'Weg zwei', 'text': 'Erzählt zwei.', 'ort': 'ORT-ZWEI', 'zeit': 'ZEIT-ZWEI', 'lage': 'LAGE-ZWEI'}]}
        anfragen = []; self._strom(['kein json', '```json\n' + json.dumps(folgen) + '\n```', 'Hallo.', 'Hallo.'], anfragen)
        self.auf()
        self.pg.evaluate("""async () => { const P = (await import('/lib/providers.js')).HeinzProviders; P.setOnlineAllowed(true); P.setKey('openrouter', 'test-schluessel');
            const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { d.einstellungen.modell = 'test/standard'; d.einstellungen.erzaehler = 'test/erzaehler'; d.einstellungen.runden = 1;
                d.figuren.push(M.neueFigur('Testfigur Anna'), M.neueFigur('Testfigur Ben')); d.figuren[0].felder.geheimnis = 'GEHEIM-A'; d.figuren[1].felder.geheimnis = 'GEHEIM-B';
                const s = M.neueSzene(d.figuren[0].id, d.figuren[1].id); s.id = 'z1'; s.beitraege = [{ wer: 'a', text: 'Eins.' }, { wer: 'b', text: 'Zwei.' }]; d.szenen.push(s); }); }""")
        self.pg.evaluate("location.hash = 'dialog/z1'"); self.pg.click('#sz-ende'); self.pg.wait_for_selector('#sz-meldung:has-text("expected form")')
        self.pg.click('#sz-ende'); self.pg.wait_for_selector('#sz-folgen')
        self.assertEqual(anfragen[1]['model'], 'test/erzaehler'); frage = anfragen[1]['messages'][1]['content']
        self.assertIn('GEHEIM-A', frage); self.assertIn('GEHEIM-B', frage)
        self.pg.click('[data-wegtab="1"]'); self.pg.wait_for_selector('#sz-exblatt:not([hidden])'); self.assertEqual(self.pg.input_value('[data-pfad="folgen.vorschlaege.1.ort"]'), 'ORT-ZWEI'); self.pg.click('#sz-exzu'); self.pg.wait_for_selector('#sz-exblatt', state='hidden')
        self.pg.click('#sz-mehr'); self.pg.click('#sz-folgen-kopie'); self.assertIn('B: Weg zwei\nErzählt zwei.', self.pg.evaluate('navigator.clipboard.readText()')); self.pg.click('#sz-exzu'); self.pg.wait_for_selector('#sz-exblatt', state='hidden')
        self.pg.click('[data-weg-spielen="1"]'); self.pg.wait_for_selector('[data-pfad="a"]', state='attached')
        neu = self.daten()['szenen'][1]; self.assertEqual((neu['eltern'], neu['zweig'], neu['lage'], neu['ort'], neu['zeit']), ('z1', 1, 'LAGE-ZWEI', 'ORT-ZWEI', 'ZEIT-ZWEI'))
        self.pg.click('a.pill.acc[href^="#dialog/"]'); self.pg.click('#sz-weiter'); self.pg.wait_for_selector('.sz-zug.b:not(.laeuft)')
        erste, zweite = (x['messages'][0]['content'] for x in anfragen[2:4])
        self.assertIn('ERINNERT-A', erste); self.assertNotIn('ERINNERT-B', erste); self.assertIn('ERINNERT-B', zweite); self.assertNotIn('ERINNERT-A', zweite)
        self.pg.evaluate("location.hash = 'dialog/z1'"); self.pg.wait_for_selector('[data-wegtab="0"]')
        self.pg.click('[data-wegtab="1"]'); self.pg.wait_for_selector('#sz-exblatt:not([hidden])'); self.assertEqual(self.pg.locator('a:has-text("Open this way")').count(), 1); self.pg.click('#sz-exzu')
        self.pg.evaluate("location.hash = 'dialog/%s'" % neu['id']); self.pg.click('#sz-export'); self.pg.click('#sz-weg-kopie')
        weg = self.pg.evaluate('navigator.clipboard.readText()'); self.assertLess(weg.index('Eins.'), weg.index('Hallo.'))
        folgen['vorschlaege'] = [dict(v, titel=v['titel'] + ' neu') for v in folgen['vorschlaege']]
        self.ctx.unroute('**/openrouter.ai/**'); self._strom([json.dumps(folgen)], [])
        self.pg.evaluate("location.hash = 'dialog/z1'"); self.pg.click('#sz-mehr'); self.pg.click('#sz-ende'); self.pg.wait_for_timeout(200)
        self.assertEqual(self.daten()['szenen'][0]['folgen']['vorschlaege'][0]['titel'], 'Weg eins')      # erst die Rückfrage
        self.pg.click('#sz-ende'); self.pg.wait_for_selector('.sz-weg-knopf:has-text("Weg eins neu")')
        self.assertEqual([v['titel'] for v in self.daten()['szenen'][0]['folgen']['vorschlaege']], ['Weg eins neu', 'Weg zwei'])
        self.pg.evaluate("location.hash = 'stueck/%s'" % neu['stueck']); self.pg.wait_for_selector('.sz-figur[href*="%s"]' % neu['id'])
        self.assertEqual(self.pg.locator('.sz-weiche button.an').count(), 0); self.assertTrue(self.pg.locator('.sz-weiche button.offen').first.inner_text().startswith('A'))

    def test_back_gesture_leaves_editor_then_character(self):
        self.auf(); self.neue_figur(); self.pg.click('[data-edit="felder.kern"]')
        self.pg.go_back(); self.pg.wait_for_selector('#sz-editor', state='hidden'); self.pg.wait_for_selector('[data-edit="felder.kern"]')
        self.pg.go_back(); self.pg.wait_for_selector('#sz-neu')

    def test_models_default_narrator_own_and_zdr_without_any_request_outside(self):
        self.auf('#modelle')
        self.assertTrue(self.pg.is_checked('[data-pfad=zdr]')); self.assertEqual(self.pg.locator('.sz-zdr.matt').count(), 1)
        self.pg.click('[data-modell=modell]'); self.assertTrue(self.pg.is_disabled('#sz-mladen')); self.assertEqual(self.pg.locator('[data-wert=""]').count(), 0); self.pg.go_back(); self.pg.wait_for_selector('#sz-mblatt', state='hidden')
        self.waehle('modell', 'test/standard'); self.waehle('erzaehler', 'test/erzaehler'); self.assertEqual(self.pg.locator('.sz-zdr.matt').count(), 0); self.pg.click('label.sw')
        self.assertEqual(self.daten()['einstellungen'], {'modell': 'test/standard', 'erzaehler': 'test/erzaehler', 'zdr': False, 'stueck': '', 'runden': 2, 'anfuehrung': False, 'mitRegie': False})
        self.pg.click('[data-seite=figuren]'); self.pg.click('#sz-neu'); self.pg.click('[data-reiter=tModell]')
        self.assertIn('test/standard', self.pg.inner_text('#sz-inhalt'))
        sprecher = "async () => { const m = await import('/tools/szenenwerkstatt/mod/daten.js'); const d = m.lesen(); return [m.modellVon(d, d.figuren[0].id), m.modellVon(d, 'erzaehler')]; }"
        self.assertEqual(self.pg.evaluate(sprecher), ['test/standard', 'test/erzaehler'])
        self.waehle('modell', 'test/eigen'); self.assertEqual(self.pg.evaluate(sprecher)[0], 'test/eigen')
        self.assertEqual(self.outside, [])

    def test_model_list_is_loaded_only_after_allow_online(self):
        self.pg.route('https://openrouter.ai/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'data': [{'id': 'test/b'}, {'id': 'test/a'}]})))
        self.auf('#modelle')
        self.pg.click('[data-modell=modell]'); self.pg.fill('#sz-key', 'testschluessel'); self.pg.click('#sz-key-ok')
        self.assertTrue(self.pg.is_disabled('#sz-mladen')); self.assertEqual(self.outside, [])
        self.pg.click('#sz-online'); self.pg.wait_for_selector('[data-wert="test/a"]')
        self.pg.fill('#sz-msuche', 'zz z'); self.assertIn('No model found', self.pg.inner_text('#sz-mliste'))
        self.pg.go_back(); self.pg.wait_for_selector('#sz-mblatt', state='hidden'); self.waehle('modell', 'a', 'test/a')
        self.assertEqual(self.daten()['einstellungen']['modell'], 'test/a')
        self.pg.click('[data-modell=modell]'); self.assertEqual(self.pg.locator('.sz-mein.an').get_attribute('data-wert'), 'test/a'); self.pg.click('#sz-mzu'); self.pg.wait_for_selector('#sz-mblatt', state='hidden')

    def test_data_is_in_indexeddb_and_in_the_backup(self):
        self.auf(); self.neue_figur()
        self.assertIsNone(self.pg.evaluate("localStorage.getItem('%s')" % KEY))
        self.assertIn(KEY, self.pg.evaluate("async () => Object.keys(await HeinzStore.exportAll(false))"))

    def test_german_and_narrow_height_without_sideways_scroll(self):
        self.auf(); self.pg.click('#lang-btn')
        self.assertIn('Neues Stück', self.pg.inner_text('#sz-inhalt'))
        self.neue_figur(); self.pg.set_viewport_size({'width': 426, 'height': 400})
        for r in ('tFigur', 'tRegler', 'tModell'):
            self.pg.click('[data-reiter=%s]' % r)
            self.assertLessEqual(self.pg.evaluate('document.documentElement.scrollWidth'), 426)


    # ---- Gleisnetz der Stück-Seite (AUFTRAG_Gleisnetz) ----
    def _netz_stueck(self, mit_folgen=True, kinder=1):
        """Stück s9: z1 mit Dialog und (optional) zwei Vorschlägen; kinder=1 spielt Weg A (z2, noch leer), 0 spielt keinen."""
        self.auf()
        self.pg.evaluate("""async ([mitFolgen, kinder]) => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => {
            d.figuren.push(M.neueFigur('Anna'), M.neueFigur('Ben')); d.stuecke.push({ id: 's9', name: 'Probe', besetzung: d.figuren.map((f) => f.id), wahl: {} });
            const s = M.neueSzene(d.figuren[0].id, d.figuren[1].id); Object.assign(s, { id: 'z1', stueck: 's9', titel: 'Anfang', beitraege: [{ wer: 'a', text: 'Eins.' }] });
            if (mitFolgen) s.folgen = { aenderung: 'x', erinnerung: {}, stand: 1, vorschlaege: [{ titel: 'Weg eins', text: 't', ort: 'Hof', zeit: '', lage: 'L1' }, { titel: 'Weg zwei', text: 't', ort: 'Haus', zeit: '', lage: 'L2' }] };
            d.szenen.push(s);
            if (kinder) { const k = M.neueSzene(s.a, s.b); Object.assign(k, { id: 'z2', stueck: 's9', eltern: 'z1', zweig: 0, titel: 'Weg eins' }); d.szenen.push(k); } }); }""", [mit_folgen, kinder])
        self.pg.evaluate("location.hash = 'stueck/s9'"); self.pg.wait_for_selector('.sz-kette')

    def test_track_map_module_computes_nodes_wires_and_flags(self):
        self.auf()
        r = self.pg.evaluate("""async () => { const G = await import('/tools/szenenwerkstatt/mod/gleisnetz.js'), M = await import('/tools/szenenwerkstatt/mod/daten.js');
            const mk = (id, eltern, zweig, extra) => Object.assign(M.neueSzene('f1', 'f2'), { id, stueck: 'st', eltern: eltern || '', zweig, beitraege: [] }, extra || {});
            const vs = (n) => ({ stand: 0, aenderung: '', erinnerung: {}, vorschlaege: Array.from({ length: n }, (_, i) => ({ titel: 'V' + i, text: '', ort: '', zeit: '', lage: '' })) });
            const lauf = (szenen) => { const d = { szenen, stuecke: [{ id: 'st', wahl: {} }], figuren: [], einstellungen: {} }; return G.baue(d, d.stuecke[0]); };
            const frei = (r) => r.knoten.every((a, i) => r.knoten.every((b, j) => i >= j || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y));
            const aus = {};
            aus.leer = lauf([]);
            aus.linie = lauf([mk('a', '', undefined), mk('b', 'a', 0), mk('c', 'b', 0)]);
            aus.starts = lauf([mk('a', '', undefined), mk('b', '', undefined)]);
            aus.gemischt = lauf([mk('a', '', undefined, { folgen: vs(2) }), mk('b', 'a', 0)]);
            aus.drei = lauf([mk('a', '', undefined), mk('b', 'a', -1), mk('c', 'a', -1), mk('d', 'a', -1)]);
            aus.zyklus = lauf([mk('a', 'b', 0), mk('b', 'a', 0)]);
            return Object.fromEntries(Object.entries(aus).map(([k, v]) => [k, { n: v.knoten.map((x) => x.id + ':' + x.art), k: v.kanten.length, offen: v.kanten.filter((x) => x.offen).length, aktiv: v.kanten.filter((x) => x.aktiv).length,
                flags: [v.hatStartWeiche, v.hatListenWeiche, v.hatOffeneWege, v.hatVerzweigung], frei: frei(v), breite: v.breite, hoehe: v.hoehe, cols: v.knoten.map((x) => x.col) }])); }""")
        self.assertEqual(r['leer']['n'], []); self.assertEqual(r['leer']['flags'], [False] * 4)
        self.assertEqual(r['linie']['n'], ['a:szene', 'b:szene', 'c:szene']); self.assertFalse(r['linie']['flags'][3]); self.assertEqual(r['linie']['aktiv'], 2)
        self.assertEqual(r['starts']['k'], 0); self.assertTrue(r['starts']['flags'][0]); self.assertEqual(r['starts']['cols'], [0, 1])
        self.assertEqual(r['gemischt']['n'], ['a:szene', 'b:szene', 'offen:a:1:offen']); self.assertEqual(r['gemischt']['offen'], 1); self.assertTrue(r['gemischt']['flags'][1] and r['gemischt']['flags'][2])
        self.assertEqual(len(r['drei']['n']), 4); self.assertTrue(r['drei']['flags'][1])
        self.assertEqual(len(r['zyklus']['n']), 0)      # ein reiner Kreis hat keinen Anfang und bleibt leer, ohne zu hängen
        for k, v in r.items(): self.assertTrue(v['frei'], k)

    def test_track_map_switch_is_saved_and_sideways_scroll_stays_inside(self):
        self._netz_stueck()
        self.assertEqual(self.pg.locator('.sz-ansicht button[aria-pressed=true]').inner_text(), 'List'); self.assertEqual(self.pg.locator('.sz-netz-wrap').count(), 0)
        self.assertIsNone(self.daten()['einstellungen'].get('stueckAnsicht'))
        self.pg.click('[data-stueckansicht=netz]'); self.pg.wait_for_selector('.sz-netz-wrap'); self.assertEqual(self.daten()['einstellungen']['stueckAnsicht'], 'netz')
        self.pg.reload(); self.pg.wait_for_selector('.sz-netz-wrap'); self.assertEqual(self.pg.locator('.sz-kette').count(), 0)
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { for (const id of ['z3', 'z4', 'z5']) d.szenen.push(Object.assign(M.neueSzene(d.szenen[0].a, d.szenen[0].b), { id, stueck: 's9', eltern: 'z1', zweig: -1, titel: id })); }); }""")
        self.pg.reload(); self.pg.wait_for_selector('.sz-netz-wrap')
        self.assertLessEqual(self.pg.evaluate('document.documentElement.scrollWidth'), 426)
        self.assertGreater(self.pg.evaluate("document.querySelector('.sz-netz-wrap').scrollWidth"), 426)
        self.pg.click('[data-stueckansicht=liste]'); self.pg.wait_for_selector('.sz-kette'); self.assertEqual(self.daten()['einstellungen']['stueckAnsicht'], 'liste')

    def test_track_map_node_taps_open_the_scene_or_the_preparation(self):
        self._netz_stueck(); self.pg.click('[data-stueckansicht=netz]'); self.pg.wait_for_selector('.sz-netz-wrap')
        self.pg.click('[data-netz-szene=z1]'); self.pg.wait_for_function("location.hash === '#dialog/z1'")
        self.pg.evaluate("location.hash = 'stueck/s9'"); self.pg.wait_for_selector('.sz-netz-wrap')
        self.pg.click('[data-netz-szene=z2]'); self.pg.wait_for_function("location.hash === '#szene/z2'")

    def test_track_map_unplayed_node_creates_the_branch_once_and_discard_goes_back(self):
        self._netz_stueck(kinder=0); self.pg.click('[data-stueckansicht=netz]'); self.pg.wait_for_selector('[data-netz-neu="z1|0"]')
        self.assertEqual(self.pg.locator('[data-netz-neu]').count(), 2)
        self.pg.click('[data-netz-neu="z1|0"]'); self.pg.wait_for_function("location.hash.startsWith('#szene/') && location.hash !== '#szene/z1'")
        szenen = self.daten()['szenen']; self.assertEqual(len(szenen), 2); neu = szenen[1]; self.assertEqual((neu['eltern'], neu['zweig'], neu['titel']), ('z1', 0, 'Weg eins'))
        self.pg.wait_for_selector('#sz-verwerfen')
        self.pg.click('#sz-verwerfen'); self.pg.wait_for_function("location.hash === '#stueck/s9'")      # unverändert: sofort weg
        self.assertEqual(len(self.daten()['szenen']), 1)
        self.pg.wait_for_selector('[data-netz-neu="z1|1"]'); self.pg.click('[data-netz-neu="z1|1"]'); self.pg.wait_for_selector('#sz-verwerfen')      # zweiter Zweig, Index 1
        self.assertEqual(len(self.daten()['szenen']), 2); self.assertEqual(self.daten()['szenen'][1]['zweig'], 1)
        self.edit('titel', 'Geändert'); self.pg.click('#sz-verwerfen'); self.assertEqual(len(self.daten()['szenen']), 2)      # erst Rückfrage
        self.assertIn('Tap again', self.pg.inner_text('#sz-verwerfen')); self.pg.click('#sz-verwerfen'); self.pg.wait_for_function("location.hash === '#stueck/s9'")
        self.assertEqual(len(self.daten()['szenen']), 1)

    def test_discard_removes_the_choice_and_is_hidden_on_a_scene_opened_otherwise(self):
        self._netz_stueck(kinder=0)
        self.pg.evaluate("location.hash = 'dialog/z1'"); self.pg.wait_for_selector('[data-weg-spielen="0"]'); self.pg.click('[data-weg-spielen="0"]'); self.pg.wait_for_selector('#sz-verwerfen')
        neu = self.daten()['szenen'][1]; self.pg.evaluate("async (id) => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { d.stuecke[0].wahl = { z1: id }; }); }", neu['id'])
        self.pg.click('#sz-verwerfen'); self.pg.wait_for_function("location.hash === '#dialog/z1'")
        self.assertEqual(len(self.daten()['szenen']), 1); self.assertNotIn(neu['id'], self.daten()['stuecke'][0]['wahl'].values()); self.assertNotIn('z1', self.daten()['stuecke'][0]['wahl'])
        self.pg.click('[data-weg-spielen="0"]'); self.pg.wait_for_selector('#sz-verwerfen'); nid = self.daten()['szenen'][1]['id']
        self.pg.evaluate("location.hash = 'stueck/s9'"); self.pg.wait_for_selector('.sz-kette'); self.pg.evaluate("location.hash = 'szene/%s'" % nid); self.pg.wait_for_selector('#sz-szene-weg')
        self.assertEqual(self.pg.locator('#sz-verwerfen').count(), 0)

    def test_list_hint_and_branch_switch_follow_the_forks(self):
        self._netz_stueck(mit_folgen=False, kinder=0); self.assertEqual(self.pg.locator('.sz-kette').locator('xpath=preceding-sibling::small[1]').count(), 0)
        self.assertNotIn('Active way', self.pg.inner_text('#sz-inhalt'))      # linear: kein Hinweis
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { d.szenen.push(Object.assign(M.neueSzene(d.szenen[0].a, d.szenen[0].b), { id: 'zz', stueck: 's9', titel: 'Zweiter Anfang' })); }); }""")
        self.pg.reload(); self.pg.wait_for_selector('.sz-einstiege'); self.assertIn('I / II switches the starting scene', self.pg.inner_text('#sz-inhalt'))
        self.assertNotIn('A / B', self.pg.inner_text('#sz-inhalt'))
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { d.szenen = d.szenen.filter((s) => s.id !== 'zz'); const s = d.szenen[0]; s.folgen = { aenderung: '', erinnerung: {}, stand: 1, vorschlaege: [{ titel: 'P', text: '', ort: '', zeit: '', lage: '' }, { titel: 'Q', text: '', ort: '', zeit: '', lage: '' }] };
            d.szenen.push(Object.assign(M.neueSzene(s.a, s.b), { id: 'z2', stueck: 's9', eltern: 'z1', zweig: 0 })); }); }""")
        self.pg.reload(); self.pg.wait_for_selector('.sz-weiche'); self.assertIn('A / B switches the branch', self.pg.inner_text('#sz-inhalt')); self.assertNotIn('I / II', self.pg.inner_text('#sz-inhalt'))
        self.assertEqual(self.pg.locator('.sz-weiche button').count(), 1); self.assertEqual(self.pg.locator('.sz-weiche button.an').count(), 0)

    def test_track_map_active_wire_glows_in_the_text_colour_in_both_themes(self):
        self._netz_stueck(); self.pg.click('[data-stueckansicht=netz]'); self.pg.wait_for_selector('.sz-netz-kern', state='attached')
        for thema in ('dk', 'lt'):
            self.pg.evaluate("document.documentElement.setAttribute('data-theme', '%s')" % thema)
            farben = self.pg.evaluate("""() => { const f = (q, p) => getComputedStyle(document.querySelector(q))[p], t = getComputedStyle(document.documentElement).getPropertyValue('--txt').trim();
                const probe = document.createElement('i'); probe.style.color = t; document.body.appendChild(probe); const txt = getComputedStyle(probe).color; probe.remove();
                return [f('.sz-netz-kern', 'stroke'), f('.sz-netz-glow', 'stroke'), txt, f('.sz-netz-knoten.an', 'borderTopColor')]; }""")
            self.assertEqual(farben[0], farben[2], thema); self.assertEqual(farben[1], farben[2], thema); self.assertEqual(farben[3], farben[2], thema)


    # ---- Gleisnetz Feinschliff: Spur-Layout und Zwei-Tipp-Weiche (AUFTRAG_Gleisnetz_Feinschliff) ----
    def test_track_map_layout_is_compact_stable_and_free_of_overlaps(self):
        self.auf()
        r = self.pg.evaluate("""async () => { const G = await import('/tools/szenenwerkstatt/mod/gleisnetz.js'), M = await import('/tools/szenenwerkstatt/mod/daten.js');
            const vs = (n) => ({ stand: 0, aenderung: '', erinnerung: {}, vorschlaege: Array.from({ length: n }, (_, i) => ({ titel: 'V' + i, text: '', ort: '', zeit: '', lage: '' })) });
            const mk = (id, eltern, zweig, extra) => Object.assign(M.neueSzene('f1', 'f2'), { id, stueck: 'st', eltern: eltern || '', zweig, beitraege: [] }, extra || {});
            const lauf = (szenen, wahl) => { const d = { szenen, stuecke: [{ id: 'st', wahl: wahl || {} }], figuren: [], einstellungen: {} }; return G.baue(d, d.stuecke[0]); };
            const frei = (r) => r.knoten.every((a, i) => r.knoten.every((b, j) => i >= j || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y));
            const kette = lauf([mk('z1', '', undefined, { folgen: vs(2) }), mk('z2', 'z1', 0, { folgen: vs(2) }), mk('z3', 'z2', 0, { folgen: vs(2) }), mk('z4', 'z3', 0, { folgen: vs(2) })]);
            const baum = () => [mk('z1', '', undefined, { folgen: vs(2) }), mk('z2a', 'z1', 0, { folgen: vs(2) }), mk('z2b', 'z1', 1, { folgen: vs(2) }), mk('z3a', 'z2a', 0), mk('z3b', 'z2b', 0)];
            const w1 = lauf(baum(), { '': 'z1', z1: 'z2a' }), w2 = lauf(baum(), { '': 'z1', z1: 'z2b' });
            const pos = (r) => r.knoten.map((n) => [n.id, n.x, n.y, n.w, n.h].join(':'));
            const zyklus = lauf([mk('a', 'b', 0), mk('b', 'a', 0)]);
            return { spalten: Math.max(...kette.knoten.map((n) => n.col)) + 1, breite: kette.breite, offen: kette.knoten.filter((n) => n.art === 'offen').length, hOffen: kette.knoten.filter((n) => n.art === 'offen').map((n) => n.h),
                stabil: JSON.stringify(pos(w1)) === JSON.stringify(pos(w2)), aktivAnders: JSON.stringify(w1.knoten.map((n) => n.aktiv)) !== JSON.stringify(w2.knoten.map((n) => n.aktiv)),
                frei: [frei(kette), frei(w1), frei(w2)], zyklus: zyklus.knoten.length, wohin: Object.fromEntries(w1.knoten.map((n) => [n.id, [n.row, n.col]])) }; }""")
        self.assertEqual(r['spalten'], 2); self.assertLessEqual(r['breite'], 390); self.assertEqual(r['offen'], 5); self.assertEqual(set(r['hOffen']), {44})      # z1 bis z3: je +B, z4: +A und +B
        self.assertTrue(r['stabil']); self.assertTrue(r['aktivAnders']); self.assertEqual(r['frei'], [True] * 3); self.assertEqual(r['zyklus'], 0)
        self.assertEqual(r['wohin']['z2a'], [1, 0]); self.assertEqual(r['wohin']['z2b'], [1, 1]); self.assertEqual(r['wohin']['z3a'], [2, 0]); self.assertEqual(r['wohin']['z3b'], [2, 1])

    def _netz_zwei_wege(self):
        """z1 mit den Fortsetzungen z2 (Weg A, aktiv) und z3 (Weg B, inaktiv), beide gespielt; zusätzlich z4, z5 als freie Nebenäste (macht das Netz breit)."""
        self._netz_stueck(kinder=0)
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { const z1 = d.szenen[0];
            const mk = (id, zweig) => Object.assign(M.neueSzene(z1.a, z1.b), { id, stueck: 's9', eltern: 'z1', zweig, titel: 'T' + id, beitraege: [{ wer: 'a', text: 'x.' }] });
            d.szenen.push(mk('z2', 0), mk('z3', 1), mk('z4', -1), mk('z5', -1)); d.stuecke[0].wahl = { '': 'z1', z1: 'z2' }; d.einstellungen.stueckAnsicht = 'netz'; }); }""")
        self.pg.reload(); self.pg.wait_for_selector('.sz-netz-wrap')

    def test_track_map_first_tap_selects_the_way_in_place_second_tap_opens(self):
        self._netz_zwei_wege()
        box = lambda i: self.pg.evaluate("(i) => { const e = document.querySelector('[data-netz-szene=' + i + ']'); return [e.style.left, e.style.top]; }", i)
        vorher = {i: box(i) for i in ('z1', 'z2', 'z3', 'z5')}
        self.assertEqual(self.pg.evaluate("[...document.querySelectorAll('.sz-netz-knoten.an')].map((e) => e.dataset.netzSzene)"), ['z1', 'z2'])
        self.assertGreater(self.pg.evaluate("(() => { const w = document.querySelector('.sz-netz-wrap'); return w.scrollWidth - w.clientWidth; })()"), 0)
        self.pg.evaluate("document.querySelector('.sz-netz-wrap').scrollLeft = 60")
        sl = self.pg.evaluate("document.querySelector('.sz-netz-wrap').scrollLeft"); self.assertGreater(sl, 0)
        self.pg.evaluate("document.querySelector('[data-netz-szene=z3]').click()")
        self.pg.wait_for_function("document.querySelector('[data-netz-szene=z3]').classList.contains('an')")
        self.assertEqual(self.pg.evaluate('location.hash'), '#stueck/s9'); self.assertEqual(self.daten()['stuecke'][0]['wahl']['z1'], 'z3')
        self.assertEqual(self.pg.evaluate("[...document.querySelectorAll('.sz-netz-knoten.an')].map((e) => e.dataset.netzSzene)"), ['z1', 'z3'])
        self.assertEqual({i: box(i) for i in vorher}, vorher)      # kein Kästchen wandert unter dem Finger
        self.assertEqual(self.pg.evaluate("document.querySelector('.sz-netz-wrap').scrollLeft"), sl)
        self.assertGreaterEqual(self.pg.locator('.sz-netz-kern.neu').count(), 1)      # nur der neu aktive Draht leuchtet auf
        self.assertEqual(self.pg.evaluate("document.querySelector('.sz-pfad a:last-child').getAttribute('href')"), '#dialog/z3')
        self.assertEqual(self.pg.evaluate("document.querySelector('[data-netz-szene=z3]').getAttribute('aria-current')"), 'true')
        self.pg.evaluate("document.querySelector('[data-netz-szene=z3]').click()"); self.pg.wait_for_function("location.hash === '#dialog/z3'")
        self.pg.evaluate("location.hash = 'stueck/s9'"); self.pg.wait_for_selector('.sz-netz-wrap')
        self.pg.evaluate("document.querySelector('[data-netz-szene=z1]').click()"); self.pg.wait_for_function("location.hash === '#dialog/z1'")      # schon aktiv: sofort öffnen

    def test_track_map_with_one_open_stub_per_scene_needs_no_sideways_scroll(self):
        self._netz_stueck(kinder=0)
        self.pg.evaluate("""async () => { const M = await import('/tools/szenenwerkstatt/mod/daten.js'); await M.aendern((d) => { let vor = d.szenen[0];
            for (const id of ['z2', 'z3', 'z4']) { const k = Object.assign(M.neueSzene(vor.a, vor.b), { id, stueck: 's9', eltern: vor.id, zweig: 0, beitraege: [{ wer: 'a', text: 'x.' }] });
                if (id !== 'z4') k.folgen = JSON.parse(JSON.stringify(d.szenen[0].folgen)); d.szenen.push(k); vor = k; } d.einstellungen.stueckAnsicht = 'netz'; }); }""")
        self.pg.reload(); self.pg.wait_for_selector('.sz-netz-wrap'); self.assertEqual(self.pg.locator('[data-netz-neu]').count(), 3)
        self.assertTrue(self.pg.evaluate("(() => { const w = document.querySelector('.sz-netz-wrap'); return w.scrollWidth <= w.clientWidth; })()"))
        self.assertEqual(self.pg.evaluate('document.documentElement.scrollWidth <= 426'), True)


if __name__ == '__main__':
    unittest.main()
