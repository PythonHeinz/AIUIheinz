"""Picco (tools/picco/): Text per Web Bluetooth an den BOOX Picco. Datenformat (Rahmen), Seite, EN/DE, keine Anfrage nach außen, Senden mit simuliertem Bluetooth."""
import json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Simuliertes Web Bluetooth: ein Gerät „Picco-Heinz“, das alle geschriebenen Rahmen sammelt.
FAKE_BT = """
window.__rahmen = [];
const statusChar = { readValue: async () => new TextEncoder().encode('bereit;akku=87'), startNotifications: async () => {}, addEventListener() {} };
const textChar = { writeValueWithResponse: async (v) => { window.__rahmen.push(Array.from(v)); } };
window.__haken = '';
const hakenChar = { readValue: async () => new TextEncoder().encode(window.__haken), startNotifications: async () => {}, addEventListener(t, f) { window.__hakenMeldung = f; } };
// Ab Firmware v0.5 (window.__v05 = true): Steuerung, Inhaltsliste und Aktionen. Ohne den Schalter verhält sich der Picco wie v0.4.
window.__v05 = false; window.__steuer = []; window.__inhalt = '';
const steuerChar = { writeValueWithResponse: async (v) => { window.__steuer.push(new TextDecoder().decode(v)); } };
const inhaltChar = { readValue: async () => new TextEncoder().encode(window.__inhalt) };
const aktionChar = { startNotifications: async () => {}, addEventListener(t, f) { window.__aktionMeldung = (txt) => f({ target: { value: new TextEncoder().encode(txt) } }); } };
const dienst = { getCharacteristic: async (u) => {
    const k = u.slice(0, 8);
    if (k === '7b3e1001') return textChar;
    if (k === '7b3e1002') return statusChar;
    if (k === '7b3e1003') return hakenChar;
    if (window.__v05 && k === '7b3e1004') return steuerChar;
    if (window.__v05 && k === '7b3e1005') return inhaltChar;
    if (window.__v05 && k === '7b3e1006') return aktionChar;
    throw new Error('NotFoundError: no characteristic ' + u);
} };
const geraet = { name: 'Picco-Heinz', addEventListener() {}, gatt: { connected: false,
    connect: async function () { this.connected = true; return { getPrimaryService: async () => dienst }; }, disconnect() { this.connected = false; } } };
Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => geraet } });
"""


class PiccoStructureTests(unittest.TestCase):
    def test_tool_json(self):
        with open(os.path.join(ROOT, "tools", "picco", "tool.json"), encoding="utf-8") as fh:
            tj = json.load(fh)
        self.assertEqual(tj["id"], "picco")
        for k in ("en", "de"):
            self.assertTrue(tj["name"][k] and tj["desc"][k])
        self.assertTrue(os.path.isfile(os.path.join(ROOT, tj["entry"])))


class PiccoPageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start()
        cls.pw = sync_playwright().start()
        cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def page(self, fake=True):
        ctx = self.br.new_context(viewport={"width": 426, "height": 803})
        if fake:
            ctx.add_init_script(FAKE_BT)
        pg = ctx.new_page()
        pg.outside = []
        pg.on("request", lambda r: pg.outside.append(r.url) if not r.url.startswith(self.srv.base) and not r.url.startswith("data:") else None)
        pg.goto(self.srv.base + "/tools/picco/index.html")
        pg.wait_for_function("window.HeinzPicco && HeinzPicco.ready")
        return ctx, pg

    def test_frames_roundtrip_with_umlauts(self):
        ctx, pg = self.page()
        r = pg.evaluate("""async () => {
            const m = await import('/tools/picco/mod/rahmen.js');
            const text = 'Größe ÄÖÜ ß € '.repeat(40);
            const f = m.zerlege(text, 20);
            const flags = f.map(x => x[0]);
            const einzeln = m.zerlege('kurz');
            let zuLang = ''; try { m.zerlege('x'.repeat(m.MAX_BYTES + 1)); } catch (e) { zuLang = e.code; }
            return { gleich: m.setzeZusammen(f) === text, erster: flags[0], letzter: flags[flags.length - 1], mitte: flags.slice(1, -1).every(x => x === 0),
                     max: Math.max(...f.map(x => x.length)), einzeln: einzeln.length === 1 && einzeln[0][0] === 3, zuLang,
                     text: m.baueText({ titel: 'To-dos\\n', text: 'a\\r\\nb', zeit: '10.12. 08:00' }) };
        }""")
        self.assertTrue(r["gleich"]); self.assertEqual(r["erster"], 1); self.assertEqual(r["letzter"], 2); self.assertTrue(r["mitte"])
        self.assertEqual(r["max"], 21); self.assertTrue(r["einzeln"]); self.assertEqual(r["zuLang"], "zu-lang")
        self.assertEqual(r["text"], "# To-dos\n@ 10.12. 08:00\n\na\nb")
        ctx.close()

    def test_connect_send_texts_and_no_outside_request(self):
        ctx, pg = self.page()
        self.assertTrue(pg.is_disabled("#pc-senden"))
        pg.click("#pc-verbinden")
        pg.wait_for_function("HeinzPicco.zustand.verbunden")
        self.assertIn("Picco-Heinz", pg.inner_text("#pc-name"))
        self.assertIn("ready · battery 87 %", pg.inner_text("#pc-status"))
        pg.click("[data-reiter=text]")
        pg.click("#pc-neu-notiz")
        pg.fill("#pc-titel", "Einkauf")
        self.assertTrue(pg.is_visible("#pc-titel-fehler"))
        self.assertTrue(pg.is_disabled("#pc-senden"))
        pg.fill("#pc-titel", "Vorrat")
        pg.uncheck("#pc-zeit")
        pg.fill("#pc-text", "Milch\nBrötchen " * 30)
        pg.click("#pc-senden")
        pg.wait_for_function("!HeinzPicco.zustand.beschaeftigt && window.__rahmen.length > 1")
        got = pg.evaluate("new TextDecoder().decode(new Uint8Array(window.__rahmen.flatMap(r => r.slice(1))))")
        self.assertEqual(got, "# Vorrat\n\n" + ("Milch\nBrötchen " * 30).strip())
        self.assertTrue(pg.evaluate("window.__rahmen.every(r => r.length <= 181)"))
        pg.evaluate("Heinz.setLang('de')"); pg.wait_for_timeout(150)
        self.assertEqual(pg.inner_text("#pc-senden"), "An Picco senden")
        texts = pg.evaluate("[...document.querySelectorAll('[data-i]')].map(e => e.textContent)")
        self.assertTrue(all(t.strip() for t in texts))
        self.assertEqual(pg.outside, [], pg.outside)
        ctx.close()

    def test_shopping_list_add_tick_persist_and_send(self):
        ctx, pg = self.page()
        self.assertTrue(pg.is_visible("#pc-liste"))
        self.assertTrue(pg.is_visible("#pc-leer"))
        pg.fill("#pc-eintrag", "Milch, Brot; Käse")
        pg.press("#pc-eintrag", "Enter")
        pg.fill("#pc-eintrag", "milch")
        pg.click("#pc-hinzu")
        self.assertEqual(pg.eval_on_selector_all("#pc-eintraege li span", "els => els.map(e => e.textContent)"), ["Milch", "Brot", "Käse"])
        pg.click("#pc-eintraege li:nth-child(2) input")
        self.assertIn("fertig", pg.get_attribute("#pc-eintraege li:nth-child(2)", "class"))
        pg.wait_for_timeout(200)
        pg.reload(); pg.wait_for_function("window.HeinzPicco && HeinzPicco.ready")
        self.assertEqual(pg.evaluate("HeinzPicco.zustand.liste.map(e => e.text + (e.erledigt ? '+' : ''))"), ["Milch", "Brot+", "Käse"])
        pg.click("#pc-verbinden"); pg.wait_for_function("HeinzPicco.zustand.verbunden")
        pg.uncheck("#pc-zeit")
        pg.evaluate("Heinz.setLang('de')"); pg.wait_for_timeout(100)
        pg.click("#pc-senden")
        pg.wait_for_function("!HeinzPicco.zustand.beschaeftigt && window.__rahmen.length > 0")
        got = pg.evaluate("new TextDecoder().decode(new Uint8Array(window.__rahmen.flatMap(r => r.slice(1))))")
        self.assertEqual(got, "# Einkauf\n\n[ ] Milch\n[ ] Käse\n[x] Brot")
        pg.evaluate("window.__rahmen = []")
        pg.click("#pc-loeschen")
        self.assertIn("Einkauf", pg.inner_text("#pc-loeschen"))
        self.assertEqual(pg.evaluate("window.__rahmen.length"), 0)
        pg.click("#pc-loeschen")
        pg.wait_for_function("window.__rahmen.length === 1 && !HeinzPicco.zustand.beschaeftigt")
        got = pg.evaluate("new TextDecoder().decode(new Uint8Array(window.__rahmen[0].slice(1)))")
        self.assertEqual(got, "# Einkauf\n\n")
        self.assertIn("gelöscht", pg.inner_text("#pc-ergebnis"))
        pg.uncheck("#pc-mit-erledigt")
        self.assertNotIn("Brot", pg.evaluate("HeinzPicco.inhalt()"))
        pg.click("#pc-aufraeumen")
        self.assertEqual(pg.evaluate("HeinzPicco.zustand.liste.length"), 2)
        pg.click("#pc-eintraege li:first-child .pc-weg")
        self.assertEqual(pg.evaluate("HeinzPicco.zustand.liste.map(e => e.text)"), ["Käse"])
        self.assertEqual(pg.outside, [], pg.outside)
        ctx.close()

    def test_ticks_from_picco_are_taken_over_by_name(self):
        ctx, pg = self.page()
        pg.fill("#pc-eintrag", "Milch, Brot, Käse"); pg.press("#pc-eintrag", "Enter")
        pg.evaluate("window.__haken = 'käse\\nGibtsNicht'")
        pg.click("#pc-verbinden"); pg.wait_for_function("HeinzPicco.zustand.verbunden")
        pg.wait_for_function("HeinzPicco.zustand.liste.some(e => e.erledigt)")
        self.assertEqual(pg.evaluate("HeinzPicco.zustand.liste.map(e => e.text + (e.erledigt ? '+' : ''))"), ["Milch", "Brot", "Käse+"])
        pg.evaluate("window.__haken = 'Käse\\nMilch'; window.__hakenMeldung()")
        pg.wait_for_function("HeinzPicco.zustand.liste[0].erledigt")
        self.assertIn("1", pg.inner_text("#pc-ergebnis"))
        self.assertFalse(pg.evaluate("HeinzPicco.zustand.liste[1].erledigt"))
        ctx.close()

    def test_several_notes_manage_persist_and_send_all(self):
        ctx, pg = self.page()
        pg.evaluate("Heinz.setLang('de')"); pg.wait_for_timeout(100)
        pg.click("[data-reiter=text]")
        self.assertTrue(pg.is_visible("#pc-keine-notiz"))
        self.assertFalse(pg.is_visible("#pc-senden"))
        pg.click("#pc-neu-notiz")
        self.assertEqual(pg.input_value("#pc-titel"), "Notiz 1")
        pg.fill("#pc-titel", "To-dos"); pg.fill("#pc-text", "Zahnarzt\nSteuer")
        pg.click("#pc-zurueck")
        pg.click("#pc-neu-notiz")
        pg.fill("#pc-titel", "to-dos")
        self.assertIn("schon diesen Titel", pg.inner_text("#pc-titel-fehler"))
        pg.fill("#pc-titel", "Ideen"); pg.fill("#pc-text", "Schach am Picco")
        pg.click("#pc-zurueck")
        self.assertEqual(pg.eval_on_selector_all("#pc-notizliste b", "els => els.map(e => e.textContent)"), ["To-dos", "Ideen"])
        self.assertIn("Zahnarzt", pg.inner_text("#pc-notizliste"))
        pg.wait_for_timeout(200)
        pg.reload(); pg.wait_for_function("window.HeinzPicco && HeinzPicco.ready")
        self.assertEqual(pg.evaluate("HeinzPicco.zustand.notizen.map(n => n.titel + ':' + n.text)"), ["To-dos:Zahnarzt\nSteuer", "Ideen:Schach am Picco"])
        pg.click("#pc-notizliste li:nth-child(2) button")
        self.assertEqual(pg.input_value("#pc-text"), "Schach am Picco")
        pg.click("#pc-entfernen"); self.assertIn("Nochmal", pg.inner_text("#pc-entfernen"))
        pg.click("#pc-entfernen")
        self.assertEqual(pg.evaluate("HeinzPicco.zustand.notizen.length"), 1)
        self.assertTrue(pg.is_visible("#pc-notizliste"))
        pg.click("[data-reiter=liste]")
        pg.fill("#pc-eintrag", "Milch"); pg.press("#pc-eintrag", "Enter")
        pg.uncheck("#pc-zeit")
        pg.click("#pc-verbinden"); pg.wait_for_function("HeinzPicco.zustand.verbunden")
        self.assertIn("1 Notizen", pg.inner_text("#pc-alles"))
        pg.click("#pc-alles")
        pg.wait_for_function("!HeinzPicco.zustand.beschaeftigt && window.__rahmen.length === 2")
        seiten = pg.evaluate("window.__rahmen.map(r => new TextDecoder().decode(new Uint8Array(r.slice(1))))")
        self.assertEqual(seiten, ["# Einkauf\n\n[ ] Milch", "# To-dos\n\nZahnarzt\nSteuer"])
        self.assertIn("2 Seiten", pg.inner_text("#pc-ergebnis"))
        self.assertEqual(pg.outside, [], pg.outside)
        ctx.close()

    def test_tiles_button_creates_the_tiles_note_once(self):
        ctx, pg = self.page()
        pg.evaluate("Heinz.setLang('de')"); pg.wait_for_timeout(100)
        pg.click("[data-reiter=text]")
        self.assertEqual(pg.inner_text("#pc-kacheln"), "Kacheln der Startseite")
        pg.click("#pc-kacheln")
        self.assertEqual(pg.input_value("#pc-titel"), "_kacheln")
        text = pg.input_value("#pc-text")
        self.assertIn("dashboard | Dashboard | raster", text)
        self.assertNotIn("seite:Einkauf", text)  # the list lives under Dashboard
        self.assertEqual(len([z for z in text.split("\n") if z and not z.startswith("//")]), 7)
        pg.fill("#pc-text", text + "\nmenue | CrossPoint")
        pg.click("#pc-zurueck")
        pg.click("#pc-kacheln")  # opens the same note, keeps the change
        self.assertIn("menue | CrossPoint", pg.input_value("#pc-text"))
        self.assertEqual(pg.evaluate("HeinzPicco.zustand.notizen.length"), 1)
        ctx.close()

    def test_long_press_on_note_offers_only_delete(self):
        ctx, pg = self.page()
        pg.evaluate("Heinz.setLang('de')"); pg.wait_for_timeout(100)
        pg.click("[data-reiter=text]")
        for titel in ("Eins", "Zwei"):
            pg.click("#pc-neu-notiz"); pg.fill("#pc-titel", titel); pg.fill("#pc-text", "Text " + titel); pg.click("#pc-zurueck")
        pg.click("#pc-verbinden"); pg.wait_for_function("HeinzPicco.zustand.verbunden")
        pg.evaluate("window.__rahmen = []")
        knopf = pg.locator("#pc-notizliste li:nth-child(1) > button")
        box = knopf.bounding_box()
        pg.mouse.move(box["x"] + 20, box["y"] + 20); pg.mouse.down(); pg.wait_for_timeout(800); pg.mouse.up()
        self.assertTrue(pg.is_hidden("#pc-textteil"))
        self.assertEqual(pg.locator(".pc-menue button").count(), 1)
        self.assertEqual(pg.inner_text(".pc-menue button").strip(), "Löschen")
        self.assertEqual(pg.get_attribute(".pc-menue button", "aria-label"), "„Eins“ löschen")
        pg.click(".pc-menue button")
        pg.wait_for_function("window.__rahmen.length === 1 && !HeinzPicco.zustand.beschaeftigt")
        self.assertEqual(pg.evaluate("new TextDecoder().decode(new Uint8Array(window.__rahmen[0].slice(1)))"), "# Eins\n\n")
        self.assertIn("auch am Picco", pg.inner_text("#pc-ergebnis"))
        self.assertEqual(pg.evaluate("HeinzPicco.zustand.notizen.map(n => n.titel)"), ["Zwei"])
        pg.click("#pc-notizliste li:nth-child(1) > button", button="right")
        self.assertEqual(pg.locator(".pc-menue").count(), 1)
        pg.click("#pc-lang-tipp")
        self.assertEqual(pg.locator(".pc-menue").count(), 0)
        pg.click("#pc-notizliste li:nth-child(1) > button")
        self.assertEqual(pg.input_value("#pc-titel"), "Zwei")
        ctx.close()

    def test_old_single_text_becomes_first_note(self):
        ctx, pg = self.page()
        pg.evaluate("""async () => { const m = await import('/lib/shared/entwurf.js'); await m.entwurfSchreiben('picco', { titel: 'Alt', text: 'alter Text' }); }""")
        pg.wait_for_timeout(200)
        pg.reload(); pg.wait_for_function("window.HeinzPicco && HeinzPicco.ready")
        self.assertEqual(pg.evaluate("HeinzPicco.zustand.notizen.map(n => n.titel + ':' + n.text)"), ["Alt:alter Text"])
        ctx.close()

    def test_sync_ids_and_hashes_match_firmware_rules(self):
        ctx, pg = self.page()
        r = pg.evaluate("""async () => {
            const m = await import('/tools/picco/mod/rahmen.js');
            const a = m.baueText({ titel: 'Einkauf', text: '[ ] Milch', zeit: '10.12. 08:00' }), b = m.baueText({ titel: 'Einkauf', text: '[ ] Milch', zeit: '' });
            return { ids: ['Einkauf', 'Größe & Maß!', '', '  --Hallo Welt--  ', 'x'.repeat(50)].map(m.idFuerTitel),
                     ohneZeit: m.inhaltsHash(a) === m.inhaltsHash(b), roh: m.inhaltsHash(b) === m.fnv1a(new TextEncoder().encode(b)),
                     leer: m.fnv1a(new Uint8Array(0)), abc: m.fnv1a(new TextEncoder().encode('a')),
                     aktion: m.leseAktion('3;abgleich'), uhr: new TextDecoder().decode(m.uhrBefehl(new Date(Date.UTC(2026, 11, 10, 21, 0, 0)))) };
        }""")
        self.assertEqual(r["ids"], ["einkauf", "groesse-mass", "ohne-titel", "hallo-welt", "x" * 40])
        self.assertTrue(r["ohneZeit"]); self.assertTrue(r["roh"])
        self.assertEqual(r["leer"], 0x811c9dc5); self.assertEqual(r["abc"], 0xe40c292c)  # FNV-1a-Prüfwerte
        self.assertEqual(r["aktion"], {"nr": 3, "aktion": "abgleich"})
        self.assertEqual(r["uhr"], "uhr=1796936400")
        ctx.close()

    def test_connect_v05_sets_clock_and_sends_only_changes(self):
        ctx, pg = self.page()
        pg.evaluate("Heinz.setLang('de')"); pg.wait_for_timeout(100)
        pg.uncheck("#pc-zeit")
        pg.fill("#pc-eintrag", "Milch"); pg.press("#pc-eintrag", "Enter")
        pg.click("[data-reiter=text]")
        pg.click("#pc-neu-notiz"); pg.fill("#pc-titel", "To-dos"); pg.fill("#pc-text", "Zahnarzt"); pg.click("#pc-zurueck")
        # Am Picco: Einkauf unverändert, „Alt“ (früher von der App gesendet, hier gelöscht), „Fremd“ (nie von der App gesendet).
        pg.evaluate("""async () => {
            const m = await import('/tools/picco/mod/rahmen.js'), h8 = (n) => n.toString(16).padStart(8, '0');
            const zeile = (titel, text) => h8(m.fnv1a(new TextEncoder().encode(m.idFuerTitel(titel)))) + h8(m.inhaltsHash(m.baueText({ titel, text, zeit: '' })));
            window.__inhalt = [zeile('Einkauf', '[ ] Milch'), zeile('Alt', 'weg'), zeile('Fremd', 'bleibt')].join('\\n') + '\\n';
            window.__v05 = true; HeinzPicco.zustand.gesendet = ['Alt'];
        }""")
        pg.click("#pc-verbinden")
        pg.wait_for_function("HeinzPicco.zustand.verbunden && !HeinzPicco.zustand.beschaeftigt && window.__rahmen.length === 2")
        self.assertEqual(len(pg.evaluate("window.__steuer")), 1)
        self.assertRegex(pg.evaluate("window.__steuer[0]"), r"^uhr=\d{10}$")
        seiten = pg.evaluate("window.__rahmen.map(r => new TextDecoder().decode(new Uint8Array(r.slice(1))))")
        self.assertEqual(seiten, ["# To-dos\n\nZahnarzt", "# Alt\n\n"])
        self.assertIn("1 Seite(n) gesendet, 1 gelöscht", pg.inner_text("#pc-ergebnis"))
        self.assertEqual(pg.evaluate("HeinzPicco.zustand.gesendet"), ["To-dos"])
        # Tipp am Picco: alles ist aktuell, nichts wird gesendet.
        pg.evaluate("""async () => {
            const m = await import('/tools/picco/mod/rahmen.js'), h8 = (n) => n.toString(16).padStart(8, '0');
            const zeile = (titel, text) => h8(m.fnv1a(new TextEncoder().encode(m.idFuerTitel(titel)))) + h8(m.inhaltsHash(m.baueText({ titel, text, zeit: '' })));
            window.__inhalt = [zeile('To-dos', 'Zahnarzt'), zeile('Einkauf', '[ ] Milch'), zeile('Fremd', 'bleibt')].join('\\n');
            window.__rahmen = []; window.__aktionMeldung('2;abgleich');
        }""")
        pg.wait_for_function("document.querySelector('#pc-ergebnis').textContent.includes('aktuell')")
        self.assertEqual(pg.evaluate("window.__rahmen.length"), 0)
        self.assertEqual(pg.outside, [], pg.outside)
        ctx.close()

    def test_without_bluetooth_shows_hint(self):
        ctx, pg = self.page(fake=False)
        pg.evaluate("Object.defineProperty(navigator, 'bluetooth', { value: undefined, configurable: true })")
        pg.reload(); pg.wait_for_function("window.HeinzPicco && HeinzPicco.ready")
        if pg.evaluate("!!navigator.bluetooth"):
            self.skipTest("Chromium bringt Web Bluetooth mit")
        self.assertTrue(pg.is_visible("#pc-hinweis"))
        self.assertTrue(pg.is_disabled("#pc-verbinden"))
        ctx.close()


if __name__ == "__main__":
    unittest.main()
