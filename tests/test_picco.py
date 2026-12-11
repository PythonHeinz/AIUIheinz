"""Picco (tools/picco/): Text per Web Bluetooth an den BOOX Picco. Datenformat (Rahmen), Seite, EN/DE, keine Anfrage nach außen, Senden mit simuliertem Bluetooth."""
import datetime, http.server, json, os, shutil, subprocess, sys, threading, unittest, urllib.error, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
sys.path.insert(0, ROOT)

# Simuliertes Web Bluetooth: ein Gerät „Picco-Heinz“, das alle geschriebenen Rahmen sammelt.
FAKE_BT = """
window.__rahmen = [];
const statusChar = { readValue: async () => new TextEncoder().encode('bereit;akku=87'), startNotifications: async () => {},
    addEventListener(t, f) { window.__statusMeldung = (txt) => f({ target: { value: new TextEncoder().encode(txt) } }); } };
// Ab Firmware v0.14: auf „wlan=an“ meldet der Picco window.__wlanAntwort (z. B. 'wlan=192.168.43.7' oder 'wlan-fehler') im Status.
const textChar = { writeValueWithResponse: async (v) => { window.__rahmen.push(Array.from(v)); } };
window.__haken = '';
const hakenChar = { readValue: async () => new TextEncoder().encode(window.__haken), startNotifications: async () => {}, addEventListener(t, f) { window.__hakenMeldung = f; } };
// Ab Firmware v0.5 (window.__v05 = true): Steuerung, Inhaltsliste und Aktionen. Ohne den Schalter verhält sich der Picco wie v0.4.
window.__v05 = false; window.__steuer = []; window.__inhalt = '';
window.__wlanAntwort = '';
const steuerChar = { writeValueWithResponse: async (v) => { const c = new TextDecoder().decode(v); window.__steuer.push(c);
    if (c === 'wlan=an' && window.__wlanAntwort) setTimeout(() => window.__statusMeldung && window.__statusMeldung(window.__wlanAntwort + ';akku=80'), 50); } };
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

    def test_shopping_list_select_all_then_remove(self):
        ctx, pg = self.page()
        self.assertFalse(pg.is_visible("#pc-alle"))  # empty list: no box
        pg.fill("#pc-eintrag", "Milch, Brot, Käse"); pg.press("#pc-eintrag", "Enter")
        self.assertTrue(pg.is_visible("#pc-alle")); self.assertFalse(pg.is_checked("#pc-alle"))
        pg.click("#pc-eintraege li:nth-child(1) input")
        self.assertTrue(pg.evaluate("document.getElementById('pc-alle').indeterminate"))
        pg.check("#pc-alle")
        self.assertEqual(pg.evaluate("HeinzPicco.zustand.liste.filter(e => e.erledigt).length"), 3)
        pg.uncheck("#pc-alle")
        self.assertEqual(pg.evaluate("HeinzPicco.zustand.liste.filter(e => e.erledigt).length"), 0)
        pg.check("#pc-alle"); pg.click("#pc-aufraeumen")
        self.assertEqual(pg.evaluate("HeinzPicco.zustand.liste.length"), 0)
        self.assertFalse(pg.is_visible("#pc-alle"))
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

    def test_month_view_dates_cover_window_and_fit_one_send(self):
        ctx, pg = self.page()
        r = pg.evaluate("""async () => {
            const K = await import('/tools/picco/mod/kalender.js'), r = await import('/tools/picco/mod/rahmen.js');
            const j = new Date(2026, 11, 11, 9, 0), t = (y, m, d, h, titel) => ({ ganztags: false, von: new Date(y, m, d, h).getTime(), bis: 0, titel });
            const liste = [t(2026, 11, 11, 14, 'Zahnarzt'), t(2027, 0, 20, 8, 'Januar'), t(2026, 9, 1, 8, 'zu alt'), t(2027, 5, 1, 8, 'zu weit'),
                           { ganztags: true, von: 0, bis: 0, titel: 'x' }];
            const tag = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
            liste[4] = { ganztags: true, von: tag(2026, 12, 24), bis: tag(2026, 12, 26), titel: 'Ferien' };
            const viele = Array.from({ length: 400 }, (_, i) => t(2026, 11, 11 + (i % 90), 10, 'Termin mit langem Titel Nummer ' + i));
            const f = K.abrufFenster(j);
            return { text: K.termineText(liste, j), gross: new TextEncoder().encode(K.termineText(viele, j)).length, max: r.MAX_BYTES,
                     start: f.start.getDate() + '.' + (f.start.getMonth() + 1), tage: f.tage };
        }""")
        self.assertEqual(r["text"].split("\n"), ["20261211 14:00 Zahnarzt", "20261224 - Ferien", "20261225 - Ferien", "20270120 08:00 Januar"])
        self.assertLess(r["gross"], r["max"])
        self.assertEqual((r["start"], r["tage"]), ("10.11", 124))
        ctx.close()

    def test_book_module_parses_status_and_guards_addresses(self):
        ctx, pg = self.page()
        r = pg.evaluate("""async () => {
            const b = await import('/tools/picco/mod/buch.js');
            return { bereit: b.wlanStand('wlan=192.168.43.7'), fehler: b.wlanStand('wlan-fehler').stand, oeffentlich: b.wlanStand('wlan=8.8.8.8').stand,
                     url: b.uploadAdresse('10.0.0.5', '/'), keineUrl: b.uploadAdresse('example.com'),
                     titel: b.buchTitel('Das_Tal_der_tausend_Schleusen.epub'), lang: new TextDecoder().decode(b.buchBefehl('Ä'.repeat(50) + '.epub')), epub: b.buchFehler({ name: 'a.EPUB', size: 10 }), pdf: b.buchFehler({ name: 'a.pdf', size: 10 }), gross: b.buchFehler({ name: 'a.epub', size: b.MAX_BUCH + 1 }) };
        }""")
        self.assertEqual(r["bereit"], {"stand": "bereit", "ip": "192.168.43.7"})
        self.assertEqual(r["fehler"], "fehler"); self.assertEqual(r["oeffentlich"], "")
        self.assertEqual(r["url"], "http://10.0.0.5/upload?path=%2F&overwrite=1"); self.assertEqual(r["keineUrl"], "")
        self.assertEqual((r["epub"], r["pdf"], r["gross"]), ("", "kein-epub", "zu-gross"))
        self.assertEqual(r["titel"], "Das Tal der tausend Schleusen")
        self.assertEqual(r["lang"], "buch=" + "Ä" * 30)  # 60 Byte, nie mitten im Zeichen
        ctx.close()

    def test_book_goes_through_heinz_server_when_chrome_blocks_the_home_network(self):
        ctx, pg = self.page()
        via = []
        pg.route("http://192.168.43.7/**", lambda route: route.abort("accessdenied"))
        def server(route):
            via.append((route.request.url, len(route.request.post_data_buffer or b""), route.request.headers.get("x-heinz")))
            route.fulfill(status=200, body='{"ok": true}', headers={"Content-Type": "application/json"})
        pg.route("**/api/picco/buch?**", server)
        pg.evaluate("Heinz.setLang('de'); window.__v05 = true; window.__wlanAntwort = 'wlan=192.168.43.7'"); pg.wait_for_timeout(100)
        pg.click("[data-reiter=buch]")
        pg.set_input_files("#pc-buch-datei", files=[{"name": "Liebe - Precht, R.epub", "mimeType": "application/epub+zip", "buffer": b"PK" + b"x" * 5000}])
        pg.click("#pc-buch-senden")
        pg.wait_for_function("!HeinzPicco.zustand.beschaeftigt && HeinzPicco.zustand.buch.meldung && HeinzPicco.zustand.buch.meldung.k !== 'buchWlan'")
        self.assertIn("ist auf dem Picco", pg.inner_text("#pc-buch-stand"))
        self.assertEqual(len(via), 1)
        self.assertIn("/api/picco/buch?ip=192.168.43.7&name=Liebe%20-%20Precht%2C%20R.epub", via[0][0])
        self.assertGreater(via[0][1], 5000); self.assertEqual(via[0][2], "1")
        ctx.close()

    def test_book_goes_over_wifi_and_wifi_is_switched_off(self):
        ctx, pg = self.page()
        got = []
        def picco(route):
            got.append((route.request.url, len(route.request.post_data_buffer or b"")))
            route.fulfill(status=200, body="File uploaded successfully: Testbuch.epub", headers={"Access-Control-Allow-Origin": "*"})
        pg.route("http://192.168.43.7/**", picco)
        pg.evaluate("Heinz.setLang('de'); window.__v05 = true; window.__wlanAntwort = 'wlan=192.168.43.7'"); pg.wait_for_timeout(100)
        pg.click("[data-reiter=buch]")
        self.assertTrue(pg.is_visible("#pc-buecher")); self.assertFalse(pg.is_visible("#pc-sendeteil"))
        pg.set_input_files("#pc-buch-datei", files=[{"name": "Testbuch.epub", "mimeType": "application/epub+zip", "buffer": b"PK" + b"x" * 5000}])
        # One tap: not connected yet, sending connects by itself
        self.assertFalse(pg.is_disabled("#pc-buch-senden"))
        self.assertFalse(pg.evaluate("HeinzPicco.zustand.verbunden"))
        pg.click("#pc-buch-senden")
        pg.wait_for_function("!HeinzPicco.zustand.beschaeftigt && HeinzPicco.zustand.buch.meldung && HeinzPicco.zustand.buch.meldung.k !== 'buchWlan'")
        self.assertIn("ist auf dem Picco", pg.inner_text("#pc-buch-stand"))
        self.assertEqual(len(got), 1); self.assertEqual(got[0][0], "http://192.168.43.7/upload?path=%2F&overwrite=1"); self.assertGreater(got[0][1], 5000)
        self.assertTrue(pg.evaluate("HeinzPicco.zustand.verbunden"))
        self.assertEqual(pg.evaluate("window.__steuer.filter(c => c.startsWith('wlan') || c.startsWith('buch'))"),
                         ["buch=Testbuch", "wlan=an", "wlan=aus", "buch=fertig"])
        # No saved Wi-Fi: a clear message, Wi-Fi off again, nothing uploaded
        pg.evaluate("window.__wlanAntwort = 'wlan-fehler'")
        pg.click("#pc-buch-senden")
        pg.wait_for_function("!HeinzPicco.zustand.beschaeftigt && HeinzPicco.zustand.buch.meldung.k === 'buchKeinWlan'")
        self.assertIn("kein gespeichertes WLAN", pg.inner_text("#pc-buch-stand"))
        self.assertEqual(len(got), 1)
        self.assertEqual(pg.evaluate("window.__steuer.slice(-1)[0]"), "buch=fehler")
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

    # ---- Kalender-Reiter ----
    SEITEN_JS = """() => { const out = []; let teil = [];
        for (const r of window.__rahmen) { const f = r[0], b = r.slice(1); if (f === 3) out.push(new TextDecoder().decode(new Uint8Array(b))); else { teil = teil.concat(b); if (f === 2) { out.push(new TextDecoder().decode(new Uint8Array(teil))); teil = []; } } }
        return out; }"""

    def kalender_seite(self, ics=None, online=True):
        ctx, pg = self.page()
        pg.anfragen = []
        def antwort(route):
            pg.anfragen.append(json.loads(route.request.post_data or "{}").get("url"))
            if pg.fehler:
                route.fulfill(status=502, content_type="application/json", body=json.dumps({"error": "x", "kind": "abruf"}))
            else:
                route.fulfill(status=200, content_type="application/json", body=json.dumps({"ics": ics or ical_heute()}))
        pg.fehler = False
        pg.route("**/api/kalender", antwort)
        pg.evaluate("Heinz.setLang('de')")
        if online:
            pg.evaluate("localStorage.setItem('heinz_online', 'true')")
        pg.click("[data-reiter=kal]")
        return ctx, pg

    def test_calendar_fetch_preview_and_privacy(self):
        ctx, pg = self.kalender_seite()
        self.assertTrue(pg.is_disabled("#pc-kal-abruf"))
        pg.fill("#pc-kal-link", LINK)
        self.assertTrue(pg.is_enabled("#pc-kal-abruf"))
        pg.click("#pc-kal-abruf")
        pg.wait_for_function("document.querySelector('#pc-kal-vorschau').textContent.includes('Zahnarzt')")
        v = pg.inner_text("#pc-kal-vorschau")
        self.assertRegex(v, r"# Kalender\n@ \d\d\.\d\d\. \d\d:\d\d\n\nHeute, \w\w \d\d\.\d\d\.\nganztägig Geburtstag Anna")
        self.assertRegex(v, r"\n\d\d:\d\d Zahnarzt")      # heute, oder morgen, wenn der Test kurz vor Mitternacht läuft
        self.assertIn("# Gleich", v); self.assertIn("! prio=1", v)
        self.assertNotIn("geheimer Text", v); self.assertNotIn("example.com", v)
        self.assertIn("2 Termine", pg.inner_text("#pc-kal-stand"))
        self.assertEqual(pg.anfragen, [LINK])
        # Die Adresse steht nur im Browser: weder in Schlüsseln mit „heinz“ noch in der Sicherung
        r = pg.evaluate("""async () => { const alle = JSON.stringify(await HeinzStore.exportAll(true)); let ls = '';
            for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.indexOf('heinz') === 0) ls += localStorage.getItem(k); }
            return { sicherung: alle.includes('GEHEIM123'), heinzKeys: ls.includes('GEHEIM123'), da: (localStorage.getItem('picco_kalender') || '').includes('GEHEIM123') }; }""")
        self.assertEqual(r, {"sicherung": False, "heinzKeys": False, "da": True})
        # nach dem Neuladen noch da
        pg.reload(); pg.wait_for_function("window.HeinzPicco && HeinzPicco.ready"); pg.click("[data-reiter=kal]")
        self.assertEqual(pg.input_value("#pc-kal-link"), LINK)
        self.assertIn("Zahnarzt", pg.inner_text("#pc-kal-vorschau"))
        self.assertEqual(pg.outside, [], pg.outside)
        ctx.close()

    def test_calendar_needs_allow_online_and_a_valid_address(self):
        ctx, pg = self.kalender_seite(online=False)
        pg.fill("#pc-kal-link", "hallo")
        self.assertTrue(pg.is_visible("#pc-kal-fehler")); self.assertTrue(pg.is_disabled("#pc-kal-abruf"))
        pg.fill("#pc-kal-link", LINK)
        self.assertFalse(pg.is_visible("#pc-kal-fehler"))
        pg.click("#pc-kal-abruf")
        pg.wait_for_function("document.querySelector('#pc-kal-stand').textContent.includes('Online erlauben')")
        self.assertEqual(pg.anfragen, [])                    # ohne den Haken geht nichts nach außen
        pg.click("#pc-kal-weg")
        self.assertEqual(pg.input_value("#pc-kal-link"), "")
        self.assertIsNone(pg.evaluate("localStorage.getItem('picco_kalender_termine')"))
        ctx.close()

    def test_calendar_is_sent_on_connect_and_kept_when_fetch_fails_and_deleted_when_off(self):
        ctx, pg = self.kalender_seite()
        pg.fill("#pc-kal-link", LINK); pg.check("#pc-kal-an")
        pg.evaluate("window.__v05 = true; window.__inhalt = ''")
        pg.click("#pc-verbinden")
        pg.wait_for_function("HeinzPicco.zustand.verbunden && !HeinzPicco.zustand.beschaeftigt && window.__rahmen.length >= 2")
        seiten = pg.evaluate(self.SEITEN_JS)
        titel = [x.split("\n")[0] for x in seiten]
        self.assertIn("# Kalender", titel); self.assertIn("# Gleich", titel)
        gleich = seiten[titel.index("# Gleich")]
        self.assertRegex(gleich, r"^# Gleich\n@ [^\n]+\n! prio=1\n\n\d\d:\d\d Zahnarzt$")
        self.assertEqual(pg.anfragen, [LINK])                # beim Verbinden einmal abgerufen
        self.assertEqual(sorted(pg.evaluate("HeinzPicco.zustand.gesendet")), ["Gleich", "Kalender", "_termine"])
        # Tipp am Picco: alles aktuell -> nichts gesendet, aber neu abgerufen
        stand = pg.evaluate("""async (seiten) => { const m = await import('/tools/picco/mod/rahmen.js'), h8 = (n) => n.toString(16).padStart(8, '0');
            return seiten.map((x) => h8(m.fnv1a(new TextEncoder().encode(m.idFuerTitel(m.titelVon(x))))) + h8(m.inhaltsHash(x))).join('\\n'); }""", seiten)
        pg.evaluate("(s) => { window.__inhalt = s; window.__rahmen = []; window.__aktionMeldung('1;abgleich'); }", stand)
        pg.wait_for_function("document.querySelector('#pc-ergebnis').textContent.includes('aktuell')")
        self.assertEqual(pg.evaluate("window.__rahmen.length"), 0)
        self.assertEqual(len(pg.anfragen), 2)
        # Abruf schlägt fehl: der alte Stand bleibt, die Seite am Picco wird NICHT gelöscht, Warnzeile erscheint
        pg.fehler = True
        pg.evaluate("window.__rahmen = []; window.__aktionMeldung('2;abgleich')")
        pg.wait_for_function("document.querySelector('#pc-ergebnis').textContent.includes('aktuell')")
        self.assertEqual(pg.evaluate("window.__rahmen.length"), 0)
        self.assertTrue(pg.is_visible("#pc-kal-sync")); self.assertIn("nicht aktualisiert", pg.inner_text("#pc-kal-sync"))
        # Kalender ausschalten: beim nächsten Abgleich werden beide Seiten am Picco gelöscht
        pg.uncheck("#pc-kal-an"); pg.fehler = False
        pg.evaluate("window.__rahmen = []; window.__aktionMeldung('3;abgleich')")
        pg.wait_for_function("window.__rahmen.length >= 2 && !HeinzPicco.zustand.beschaeftigt")
        weg = pg.evaluate(self.SEITEN_JS)
        self.assertEqual(sorted(weg), ["# Gleich\n\n", "# Kalender\n\n", "# _termine\n\n"])
        self.assertEqual(pg.evaluate("HeinzPicco.zustand.gesendet"), [])
        self.assertEqual(pg.outside, [], pg.outside)
        ctx.close()

    def test_calendar_pages_are_part_of_send_all_and_titles_are_reserved(self):
        ctx, pg = self.kalender_seite()
        pg.fill("#pc-kal-link", LINK); pg.check("#pc-kal-an"); pg.click("#pc-kal-abruf")
        pg.wait_for_function("HeinzPicco.allePaket().length >= 2")
        self.assertEqual(sorted(x.split("\n")[0] for x in pg.evaluate("HeinzPicco.allePaket()")), ["# Gleich", "# Kalender", "# _termine"])
        pg.uncheck("#pc-kal-an")
        self.assertEqual(pg.evaluate("HeinzPicco.allePaket().length"), 0)
        pg.click("[data-reiter=text]"); pg.click("#pc-neu-notiz"); pg.fill("#pc-titel", "Kalender"); pg.fill("#pc-text", "x")
        self.assertTrue(pg.is_visible("#pc-titel-fehler")); self.assertTrue(pg.is_disabled("#pc-senden"))
        pg.fill("#pc-titel", "Gleich"); self.assertTrue(pg.is_visible("#pc-titel-fehler"))
        ctx.close()

    def test_calendar_english(self):
        ctx, pg = self.kalender_seite()
        pg.evaluate("Heinz.setLang('en')"); pg.wait_for_timeout(100)
        pg.fill("#pc-kal-link", LINK); pg.check("#pc-kal-an"); pg.click("#pc-kal-abruf")
        pg.wait_for_function("document.querySelector('#pc-kal-vorschau').textContent.includes('Zahnarzt')")
        self.assertIn("Today,", pg.inner_text("#pc-kal-vorschau")); self.assertIn("all day Geburtstag Anna", pg.inner_text("#pc-kal-vorschau"))
        self.assertEqual(pg.inner_text("#pc-r-kal"), "Calendar")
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


# ---------- Kalender (Google Kalender per geheimer iCal-Adresse; Strang AIUIheinz-Picco-Kalender) ----------
LINK = "https://calendar.google.com/calendar/ical/abc%40gmail.com/private-GEHEIM123/basic.ics"


def ical_heute():
    """Kalender mit einem ganztägigen Termin heute und einem Termin in 30 Minuten (Zeiten so, dass der Test nicht von der Uhrzeit abhängt)."""
    jetzt = datetime.datetime.now(); heute = jetzt.date()
    bald = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=30)
    ende = bald + datetime.timedelta(minutes=30)
    f = "%Y%m%dT%H%M%SZ"
    return "\r\n".join(["BEGIN:VCALENDAR", "VERSION:2.0",
        "BEGIN:VEVENT", "UID:a", "DTSTART;VALUE=DATE:" + heute.strftime("%Y%m%d"), "DTEND;VALUE=DATE:" + (heute + datetime.timedelta(days=1)).strftime("%Y%m%d"), "SUMMARY:Geburtstag Anna", "DESCRIPTION:geheimer Text", "END:VEVENT",
        "BEGIN:VEVENT", "UID:b", "DTSTART:" + bald.strftime(f), "DTEND:" + ende.strftime(f), "SUMMARY:Zahnarzt", "ATTENDEE:mailto:x@example.com", "END:VEVENT", "END:VCALENDAR", ""])


@unittest.skipUnless(NODE, "node fehlt")
class KalenderNodeTests(unittest.TestCase):
    def test_node_tests_pass(self):
        env = dict(os.environ, TZ="Europe/Berlin")
        r = subprocess.run([NODE, "--test", "tests/picco/kalender.test.mjs"], cwd=ROOT, capture_output=True, text=True, timeout=120, env=env)
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr)


class KalenderStructureTests(unittest.TestCase):
    def test_module_is_pure_and_format_module_untouched(self):
        with open(os.path.join(ROOT, "tools", "picco", "mod", "kalender.js"), encoding="utf-8") as fh: src = fh.read()
        for verboten in ("fetch(", "XMLHttpRequest", "localStorage", "document.", "window."):
            self.assertNotIn(verboten, src, verboten)
        self.assertIn("from './rahmen.js'", src)

    def test_address_key_is_not_a_heinz_key(self):
        # Schlüssel mit „heinz“ am Anfang landen in Sicherung und Serverkopie; die geheime Adresse darf dort nie hin
        with open(os.path.join(ROOT, "tools", "picco", "ui", "main.js"), encoding="utf-8") as fh: src = fh.read()
        self.assertIn("const KAL = 'picco_kalender'", src)
        self.assertNotIn("HeinzStore.set(KAL", src)


class _Google(http.server.BaseHTTPRequestHandler):
    ics = ""
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path == "/calendar/ical/ok/basic.ics":
            self._send(200, self.ics.encode("utf-8"))
        elif self.path == "/calendar/ical/text/basic.ics":
            self._send(200, b"Hallo, das ist kein Kalender")
        elif self.path == "/calendar/ical/gross/basic.ics":
            self._send(200, b"BEGIN:VCALENDAR\r\n" + b"x" * (5 * 1024 * 1024))
        elif self.path == "/calendar/ical/weiter/basic.ics":
            self.send_response(302); self.send_header("Location", "https://evil.example.com/calendar/ical/x/basic.ics"); self.end_headers()
        else:
            self._send(404, b"nope")
    def _send(self, code, body):
        self.send_response(code); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)


class KalenderServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        _Google.ics = ical_heute()
        cls.google = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _Google)
        threading.Thread(target=cls.google.serve_forever, daemon=True).start()
        cls.host = "127.0.0.1:%d" % cls.google.server_address[1]
        cls.alt = os.environ.get("HEINZ_KALENDER_TESTHOST")
        os.environ["HEINZ_KALENDER_TESTHOST"] = cls.host     # nur für Tests: erlaubt diese eine http-Adresse
        cls.srv = Server(); cls.srv.start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.stop(); cls.google.shutdown()
        if cls.alt is None: os.environ.pop("HEINZ_KALENDER_TESTHOST", None)
        else: os.environ["HEINZ_KALENDER_TESTHOST"] = cls.alt

    def post(self, url, header=True, origin=None):
        h = {"Content-Type": "application/json"}
        if header: h["X-Heinz"] = "1"
        if origin: h["Origin"] = origin
        req = urllib.request.Request(self.srv.base + "/api/kalender", data=json.dumps({"url": url}).encode(), headers=h, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=20) as r: return r.status, json.loads(r.read())
        except urllib.error.HTTPError as e:
            return e.code, json.loads(e.read())

    def test_address_rules(self):
        import kalenderabruf as k
        ok = ["https://calendar.google.com/calendar/ical/a%40gmail.com/private-1/basic.ics", "webcal://calendar.google.com/calendar/ical/a/private-1/basic.ics",
              "https://www.google.com/calendar/ical/a/private-1/basic.ics", "  https://calendar.google.com/calendar/ical/a/basic.ics  "]
        for u in ok: self.assertIsNone(k.pruefe_adresse(u)[1], u)
        self.assertTrue(k.pruefe_adresse("webcal://calendar.google.com/calendar/ical/a/b.ics")[0].startswith("https://"))
        for u, grund in [("", "leer"), (None, "leer"), ("https://evil.example.com/calendar/ical/a/basic.ics", "host"), ("http://calendar.google.com/calendar/ical/a/basic.ics", "host"),
                         ("https://calendar.google.com.evil.com/calendar/ical/a/basic.ics", "host"), ("https://user:pw@calendar.google.com/calendar/ical/a/basic.ics", "host"),
                         ("https://calendar.google.com:8443/calendar/ical/a/basic.ics", "host"), ("https://calendar.google.com/calendar/u/0/r", "form"),
                         ("https://calendar.google.com/calendar/ical/a/basic.txt", "form"), ("https://calendar.google.com/calendar/ical/a b/basic.ics", "form"),
                         ("file:///etc/passwd", "host"), ("http://127.0.0.1:1/x.ics", "host"), ("http://localhost:3000/calendar/ical/a/basic.ics", "host")]:
            r = k.pruefe_adresse(u)
            self.assertEqual(r, (None, grund), u)

    def test_fetch_returns_text_unchanged(self):
        code, o = self.post("http://%s/calendar/ical/ok/basic.ics" % self.host)
        self.assertEqual(code, 200); self.assertEqual(o["ics"], _Google.ics)

    def test_errors_do_not_repeat_the_address(self):
        geheim = "http://%s/calendar/ical/%s/basic.ics"
        for pfad, code, kind in [("nichtda", 502, "abruf"), ("text", 502, "kein-kalender"), ("gross", 502, "zu-gross"), ("weiter", 502, "abruf")]:
            c, o = self.post(geheim % (self.host, pfad))
            self.assertEqual((c, o["kind"]), (code, kind), pfad)
            self.assertNotIn(pfad if pfad == "nichtda" else "///", json.dumps(o))
            self.assertNotIn(self.host, json.dumps(o))
        c, o = self.post("https://evil.example.com/calendar/ical/GEHEIM/basic.ics")
        self.assertEqual((c, o["kind"]), (400, "adresse")); self.assertNotIn("GEHEIM", json.dumps(o))

    def test_write_guard(self):
        u = "http://%s/calendar/ical/ok/basic.ics" % self.host
        self.assertEqual(self.post(u, header=False)[0], 403)
        self.assertEqual(self.post(u, origin="https://evil.example.com")[0], 403)
        with self.assertRaises(urllib.error.HTTPError) as e:
            urllib.request.urlopen(self.srv.base + "/api/kalender", timeout=5)       # GET gibt es nicht (die Adresse soll nicht in einer URL stehen)
        self.assertEqual(e.exception.code, 404)

    def test_module_is_not_served(self):
        with self.assertRaises(urllib.error.HTTPError) as e:
            urllib.request.urlopen(self.srv.base + "/kalenderabruf.py", timeout=5)
        self.assertIn(e.exception.code, (403, 404))


if __name__ == "__main__":
    unittest.main()
