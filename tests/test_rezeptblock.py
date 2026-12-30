"""Werkzeug Rezeptblock: Node-Tests (Zeilen, Gliederung) und die Seite mit erfundenen Zetteln und simuliertem Google, OpenRouter und Ollama. Nichts davon lief mit einem echten Modell."""
import base64, json, os, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
URL = "/tools/rezeptblock/index.html"
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpDZQAAAABJRU5ErkJggg==")
ROH = "Ringelblumensalbe\nFettphase\n10 g Bienenwachs\n50 ml Olivenöl\nim Wasserbad schmelzen"
GLIEDERUNG = json.dumps({"titel": "Ringelblumensalbe", "art": "kosmetik", "schlagworte": ["Salbe", "Ringelblume"],
                         "module": [{"name": "Fettphase", "zutaten": [3, 4], "schritte": [[5]], "notiz": []}]})


@unittest.skipUnless(NODE, "node fehlt")
class RezeptblockNodeTests(unittest.TestCase):
    def test_node_tests_pass(self):
        r = subprocess.run([NODE, "--test", "tests/rezeptblock/lesen.test.mjs"], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr)


class RezeptblockUiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server(); cls.server.start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def open(self, online=True, anbieter="openrouter", vision=("vision",)):
        self.antworten, self.status, self.sent, self.outside = [ROH, GLIEDERUNG], 200, [], []
        self.ctx = self.browser.new_context(viewport={"width": 426, "height": 803}, color_scheme="dark")
        self.addCleanup(self.ctx.close)
        self.ctx.add_init_script("""if (!localStorage.getItem('heinz_settings')) { localStorage.setItem('heinz_settings', JSON.stringify({lang: 'de'}));
            localStorage.setItem('heinz_online', '%s'); localStorage.setItem('heinz_keys', JSON.stringify({openrouter: 'test-key'}));
            localStorage.setItem('heinz_rezeptblock_einstellungen', JSON.stringify({anbieter: '%s'})); }""" % ("true" if online else "false", anbieter))
        self.page = self.ctx.new_page()
        self.errors = []
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.on("request", lambda r: None if r.url.startswith((self.server.base, "blob:", "data:", "http://localhost:11434")) else self.outside.append(r.url))

        def router(rt):
            if rt.request.url.endswith("/models"):
                return rt.fulfill(status=200, content_type="application/json", body=json.dumps({"data": [
                    {"id": "test/sieht", "architecture": {"input_modalities": ["text", "image"]}, "pricing": {"prompt": "0.000001", "completion": "0.000002"}},
                    {"id": "test/blind", "architecture": {"input_modalities": ["text"]}}]}))
            self.sent.append(json.loads(rt.request.post_data))
            if self.status != 200:
                return rt.fulfill(status=self.status, content_type="application/json", body='{"error":{"message":"kaputt"}}')
            chunks = [{"choices": [{"delta": {"content": self.antworten.pop(0)}, "finish_reason": "stop"}]}, {"choices": [], "usage": {"prompt_tokens": 900, "completion_tokens": 90, "cost": 0.002}}]
            rt.fulfill(status=200, content_type="text/event-stream", body="".join("data: %s\n\n" % json.dumps(c) for c in chunks) + "data: [DONE]\n\n")

        def ollama(rt):
            u = rt.request.url
            body = json.loads(rt.request.post_data) if rt.request.post_data else {}
            if u.endswith("/api/tags"):
                out = {"models": [{"name": "vision"}, {"name": "blind"}]}
            elif u.endswith("/api/show"):
                out = {"capabilities": ["completion"] + (["vision"] if body.get("model") in vision else [])}
            elif u.endswith("/api/ps"):
                out = {"models": []}
            elif u.endswith("/api/chat"):
                self.sent.append(body)
                out = {"message": {"content": self.antworten.pop(0)}, "done": True, "done_reason": "stop"}
                return rt.fulfill(status=200, content_type="application/x-ndjson", body=json.dumps(out) + "\n")
            else:
                out = {}
            rt.fulfill(status=200, content_type="application/json", body=json.dumps(out))
        self.page.route("https://openrouter.ai/**", router)
        self.page.route("**/localhost:11434/**", ollama)
        self.page.goto(self.server.base + URL)
        self.page.wait_for_selector("html[data-rezeptblock=ready]", state="attached")
        self.addCleanup(lambda: self.assertEqual(self.errors, []))

    def fotos(self, n=1):
        self.page.set_input_files("#ein-galerie", files=[{"name": "z%d.png" % i, "mimeType": "image/png", "buffer": PNG} for i in range(n)])
        self.page.wait_for_function("document.querySelectorAll('.rb-foto').length === %d" % n)

    def lesen(self, modell="test/sieht"):
        self.page.wait_for_selector("#modell option[value='%s']" % modell, state="attached")
        self.page.select_option("#modell", modell)
        self.page.click("#lesen")

    def notizen(self):
        return self.page.evaluate("""() => new Promise(ok => { const r = indexedDB.open('heinz_rezeptblock', 1); r.onupgradeneeded = () => r.result.createObjectStore('notizen', {keyPath: 'id'});
            r.onsuccess = () => { const q = r.result.transaction('notizen').objectStore('notizen').getAll(); q.onsuccess = () => ok(q.result.filter(n => n.id !== '_entwurf').map(n => ({...n, fotos: n.fotos.map(f => f.blob.size > 0)}))); }; })""")

    def test_read_check_save_and_reopen_with_folder(self):
        self.open(); self.fotos(2)
        self.page.wait_for_selector("#modell option[value='test/sieht']", state="attached")
        self.assertEqual(self.page.locator("#modell option[value='test/blind']").count(), 0)
        self.page.select_option("#modell", "test/sieht")
        self.assertIn("Verlässt das Gerät: 2 Foto(s)", self.page.inner_text("#kosten"))
        self.page.click("#lesen")
        self.page.wait_for_selector("#v-pruefen:not([hidden])")
        self.assertEqual(len(self.sent), 2)
        self.assertEqual(len([p for p in self.sent[0]["messages"][1]["content"] if p["type"] == "image_url"]), 2)
        self.assertEqual(self.sent[0]["provider"], {"zdr": True})
        self.assertNotIn("image_url", json.dumps(self.sent[1]))
        self.assertEqual(self.page.input_value("#titel"), "Ringelblumensalbe")
        self.assertEqual([self.page.locator(".rb-zutat .rb-menge").nth(i).input_value() for i in range(2)], ["10", "50"])
        self.assertEqual(self.notizen(), [])   # nichts ohne Speichern
        self.page.fill("#ordner", "Sonja Rezepte / Salben")
        self.page.locator(".rb-zutat").first.locator(".rb-akt").click()
        self.page.click("#menueliste >> text=Entfernen")
        self.assertEqual(self.page.locator(".rb-zutat").count(), 1)
        self.page.click("#zurueck")
        self.assertEqual(self.page.locator(".rb-zutat").count(), 2)
        self.page.click("#speichern")
        self.page.wait_for_selector("#v-liste:not([hidden]) .rb-notiz")
        n = self.notizen()[0]
        self.assertEqual((n["ordner"], n["rohtext"], n["fotos"]), ("Sonja Rezepte/Salben", ROH, [True, True]))
        self.page.reload()
        self.page.wait_for_selector("html[data-rezeptblock=ready]", state="attached")
        self.assertIn("Sonja Rezepte › Salben", self.page.inner_text("#notizen"))
        self.page.click(".rb-notiz")
        self.assertIn("10 g Bienenwachs", self.page.inner_text("#blatt"))
        self.page.click("#bearbeiten")
        self.assertEqual(self.page.input_value(".rb-zutat .rb-name >> nth=0"), "Bienenwachs")
        self.page.click("#mehr"); self.page.click("#loeschen"); self.assertEqual(len(self.notizen()), 1)
        self.page.click("#loeschen")
        self.page.wait_for_selector("#v-liste:not([hidden])")
        self.assertEqual(self.notizen(), [])

    def sae(self, *notizen):
        self.page.evaluate("""async (l) => { const DB = await import('/tools/rezeptblock/mod/db.js'); for (const n of l) await DB.lege(n); }""", [
            {"id": i, "ts": k + 1, "geaendert": 1, "titel": titel, "ordner": ordner, "art": art, "schlagworte": [wort], "rohtext": "roh " + titel, "fotos": [],
             "module": [{"name": "Teil", "zutaten": [{"menge": "5", "einheit": "g", "name": zutat}], "schritte": ["rühren"], "notiz": ""}], "modelle": {}, "usd": 0}
            for k, (i, titel, ordner, art, wort, zutat) in enumerate(notizen)])
        self.page.reload()
        self.page.wait_for_selector("html[data-rezeptblock=ready]", state="attached")

    def test_search_filter_read_and_export(self):
        self.open()
        self.sae(("a", "Salbe", "Sonja/Salben", "kosmetik", "Haut", "Bienenwachs"), ("b", "Pfannkuchen", "", "koch", "Süß", "Mehl"))
        self.page.fill("#suche", "wachs")
        self.assertEqual(self.page.locator(".rb-notiz b").all_inner_texts(), ["Salbe"])
        self.page.fill("#suche", "")
        self.page.select_option("#fart", "koch")
        self.assertEqual(self.page.locator(".rb-notiz b").all_inner_texts(), ["Pfannkuchen"])
        self.page.select_option("#fart", ""); self.page.select_option("#fwort", "Haut")
        self.page.click(".rb-notiz")
        self.assertIn("5 g Bienenwachs", self.page.inner_text("#blatt"))
        self.page.click("#mehrblatt")
        with self.page.expect_download() as d:
            self.page.click("#export")
        self.assertEqual(d.value.suggested_filename, "Salbe.md")
        with open(d.value.path(), encoding="utf-8") as f:
            self.assertIn("- 5 g Bienenwachs", f.read())
        self.assertEqual(self.outside, [])

    def test_rename_folder_and_move_notes(self):
        self.open()
        self.sae(("a", "Salbe", "Sonja/Salben", "kosmetik", "Haut", "Wachs"), ("b", "Kuchen", "", "koch", "Süß", "Mehl"))
        self.page.click("#ordnenauf")
        z = self.page.locator(".rb-ordnerzeile:has(input[aria-label=Sonja])"); z.locator("input").fill("Sonja Rezepte"); z.locator(".rb-um").click()
        self.page.wait_for_function("document.getElementById('notizen').textContent.includes('Sonja Rezepte › Salben')")
        self.page.click("#ordnen [data-zu]"); self.page.click("#waehlen"); self.page.click(".rb-notiz >> text=Kuchen"); self.page.click("#wahlschieben"); self.page.click("#menueliste button[data-ziel='Sonja Rezepte']")
        self.page.wait_for_function("!document.getElementById('wahlschieben').offsetParent")
        self.assertEqual(sorted(n["ordner"] for n in self.notizen()), ["Sonja Rezepte", "Sonja Rezepte/Salben"])

    def test_unsaved_note_survives_a_restart(self):
        self.open(); self.fotos(); self.lesen()
        self.page.wait_for_selector("#v-pruefen:not([hidden])")
        self.page.fill("#titel", "Mein Entwurf")
        self.page.wait_for_timeout(900)
        self.page.on("dialog", lambda d: d.accept())
        self.page.reload()
        self.page.wait_for_selector("html[data-rezeptblock=ready]", state="attached")
        self.assertEqual(self.notizen(), [])
        self.page.click("#weiter")
        self.assertEqual(self.page.input_value("#titel"), "Mein Entwurf")
        self.page.click("#speichern")
        self.page.wait_for_selector("#v-liste:not([hidden]) .rb-notiz")
        self.assertTrue(self.page.is_hidden("#weiter"))
        self.assertEqual(len(self.notizen()), 1)

    def test_read_again_replaces_the_saved_note(self):
        self.open(); self.fotos(); self.antworten = [ROH, GLIEDERUNG, ROH + "\nalles gut verrühren", GLIEDERUNG]
        self.lesen()
        self.page.wait_for_selector("#v-pruefen:not([hidden])")
        self.page.fill("#ordner", "Buch"); self.page.click("#speichern")
        self.page.click(".rb-notiz"); self.page.click("#bearbeiten"); self.page.click("#rohbox summary"); self.page.click("#neulesen")
        self.page.wait_for_selector("#v-neu:not([hidden]) .rb-foto")
        self.lesen()
        self.page.wait_for_selector("#v-pruefen:not([hidden])")
        self.assertNotIn("verrühren", self.notizen()[0]["rohtext"])   # erst „Speichern“ ersetzt
        self.page.click("#speichern")
        self.page.wait_for_selector("#v-lesen:not([hidden])")
        n = self.notizen()
        self.assertEqual((len(n), n[0]["ordner"]), (1, "Buch"))
        self.assertIn("alles gut verrühren", n[0]["rohtext"])

    def test_settings_key_language_and_first_start(self):
        self.open(online=False)
        self.page.evaluate("localStorage.setItem('heinz_keys', '{}')"); self.page.reload()
        self.page.wait_for_selector("#einst.open")
        self.page.fill("#schluessel", "erfunden"); self.page.click("#testen")
        self.page.wait_for_function("document.getElementById('kstand').textContent.includes('Online erlauben')")
        self.assertEqual(self.outside, [])
        self.page.click("[data-sprache=en]")
        self.assertIn("Recipe pad", self.page.inner_text("header"))
        self.page.click("#kweg")
        self.assertEqual(self.page.evaluate("localStorage.getItem('heinz_keys')"), "{}")
        self.page.reload(); self.page.wait_for_selector("html[data-rezeptblock=ready]", state="attached")
        self.assertEqual(self.page.locator("#einst.open").count(), 0)   # nur beim ersten Mal

    def test_json_export_and_import(self):
        self.open(); self.fotos(); self.lesen()
        self.page.wait_for_selector("#v-pruefen:not([hidden])"); self.page.click("#speichern")
        self.page.click("#zahnrad")
        with self.page.expect_download() as d:
            self.page.click("#jsonaus")
        with open(d.value.path(), "rb") as f:
            daten = f.read()
        self.assertNotIn(b"test-key", daten)
        self.page.evaluate("() => new Promise(ok => { const r = indexedDB.open('heinz_rezeptblock', 1); r.onsuccess = () => { const q = r.result.transaction('notizen', 'readwrite').objectStore('notizen').clear(); q.onsuccess = ok; }; })")
        self.page.reload(); self.page.wait_for_selector("html[data-rezeptblock=ready]", state="attached")
        self.page.set_input_files("#ein-json", files=[{"name": "r.json", "mimeType": "application/json", "buffer": daten}])
        self.page.wait_for_selector(".rb-notiz")
        self.assertEqual(self.notizen()[0]["fotos"], [True])

    def test_unassigned_line_moves_and_paste_splits(self):
        self.open(); self.fotos(); self.antworten = [ROH + "\n3 g Extra", GLIEDERUNG]; self.lesen()
        self.page.wait_for_selector(".rb-rest .rb-ziel")
        self.page.click(".rb-rest .rb-ziel"); self.page.click("#menueliste >> text=Fettphase")
        self.assertEqual(self.page.locator(".rb-rest").count(), 0)
        self.assertEqual(self.page.locator(".rb-zutat").count(), 3)
        self.page.evaluate("""() => { const f = document.querySelector('.rb-zutat .rb-name'); f.value = ''; const d = new DataTransfer(); d.setData('text', '1 g A\\n2 g B');
            f.dispatchEvent(new ClipboardEvent('paste', {clipboardData: d, bubbles: true, cancelable: true})); }""")
        self.assertEqual(self.page.locator(".rb-zutat").count(), 4)
        self.assertEqual(self.page.input_value(".rb-zutat .rb-menge >> nth=1"), "2")

    def test_scaling_with_two_columns(self):
        roh = ROH.replace("10 g Bienenwachs", "10 g | 25 g Bienenwachs")
        self.open(); self.fotos(); self.antworten = [roh, GLIEDERUNG]; self.lesen()
        self.page.wait_for_selector(".rb-2sp"); self.page.click("#speichern"); self.page.click(".rb-notiz")
        self.page.click(".rb-rechner summary")
        self.page.fill("#r-von", "100"); self.page.fill("#r-auf", "250")
        self.assertIn("25 g", self.page.inner_text(".rb-tab td.rb-neu >> nth=0"))
        self.page.select_option("#r-spalte", "2"); self.page.fill("#r-von", "100")
        self.assertEqual(self.page.inner_text(".rb-tab td.rb-neu >> nth=0"), "62,5 g")
        self.page.reload(); self.page.wait_for_selector("html[data-rezeptblock=ready]", state="attached")
        self.page.click(".rb-notiz")
        self.assertEqual(self.page.input_value("#r-auf"), "250")
        self.assertIn("10 g", self.page.inner_text(".rb-tab td.rb-z-r >> nth=0"))   # Zettel unverändert

    def test_new_amounts_are_saved(self):
        self.open(); self.fotos(); self.lesen()
        self.page.wait_for_selector("#v-pruefen:not([hidden])"); self.page.click("#speichern"); self.page.click(".rb-notiz")
        self.page.click(".rb-rechner summary"); self.page.fill("#r-von", "100"); self.page.fill("#r-auf", "250")
        self.page.click("#r-fest")
        self.page.wait_for_selector(".rb-tab th >> text=für 250")
        self.assertIn("25 g", self.page.inner_text(".rb-tab"))
        self.assertEqual(len(self.notizen()), 1)
        # zweite Spalte belegt: nächste Umrechnung wird eine neue Notiz, die alte bleibt
        self.page.click(".rb-rechner summary"); self.page.fill("#r-auf", "500")
        self.assertIn("neue Notiz", self.page.inner_text("#r-fest")); self.page.click("#r-fest")
        self.page.wait_for_selector("#blatt h2 >> text=(500)")
        self.assertEqual(len(self.notizen()), 2)

    def test_two_recipes_are_split(self):
        roh = "Gel\n5 g Xanthan\n---\nShampoo\n80 ml Plantapon"
        antwort = json.dumps({"titel": "Gel", "art": "kosmetik", "schlagworte": [], "module": [
            {"name": "Gel", "rezept": 1, "zutaten": [2], "schritte": [], "notiz": []}, {"name": "Shampoo", "rezept": 2, "zutaten": [5], "schritte": [], "notiz": []}]})
        self.open(); self.fotos(); self.antworten = [roh, antwort]; self.lesen()
        self.page.wait_for_selector("#teilen:not([hidden])"); self.page.click("#teilen")
        self.page.wait_for_selector(".rb-notiz >> nth=1")
        self.assertEqual(sorted(n["titel"] for n in self.notizen()), ["Gel", "Shampoo"])
        self.assertEqual([n["fotos"] for n in self.notizen()], [[True], [True]])

    def test_delete_from_list(self):
        self.open(); self.fotos(); self.lesen()
        self.page.wait_for_selector("#v-pruefen:not([hidden])"); self.page.click("#speichern")
        self.page.click(".rb-reihe .rb-akt"); self.page.click("#menueliste .gefahr")
        self.assertEqual(len(self.notizen()), 1)   # erst der zweite Tipp löscht
        self.page.click("#menueliste .gefahr")
        self.page.wait_for_selector(".rb-reihe", state="detached")
        self.assertEqual(self.notizen(), [])

    def test_back_steps_and_plus_minus_and_drag(self):
        self.open(); self.fotos(); self.lesen()
        self.page.wait_for_selector(".rb-zutat .rb-pm")
        self.page.locator(".rb-zutat .rb-pm >> nth=1").click()
        self.assertEqual(self.page.input_value(".rb-zutat .rb-menge >> nth=0"), "11")
        g = self.page.locator(".rb-zutat .rb-griff")
        a, b = g.nth(0).bounding_box(), g.nth(1).bounding_box()
        self.page.mouse.move(a["x"] + 5, a["y"] + 5); self.page.mouse.down()
        self.page.mouse.move(b["x"] + 5, b["y"] + b["height"] - 2, steps=5); self.page.mouse.up()
        self.assertEqual(self.page.input_value(".rb-zutat .rb-name >> nth=1"), "Bienenwachs")
        self.page.click("#speichern"); self.page.click(".rb-notiz"); self.page.click("#bearbeiten")
        self.page.click("#app-header a"); self.page.wait_for_selector("#v-lesen:not([hidden])")
        self.page.click("#app-header a"); self.page.wait_for_selector("#v-liste:not([hidden])")
        self.page.click(".rb-notiz"); self.page.go_back(); self.page.wait_for_selector("#v-liste:not([hidden])")
        self.page.click(".rb-notiz"); self.page.click(".rb-rechner summary"); self.page.fill("#r-auf", "250")
        self.page.locator(".rb-ziele .rb-pm >> nth=3").click()
        self.assertEqual(self.page.input_value("#r-auf"), "260")

    def test_new_empty_folder_and_move_from_list(self):
        self.open(); self.sae(("a", "Salbe", "", "kosmetik", "Haut", "Wachs"))
        self.page.click("#ordnenauf"); self.page.fill("#neuordner", "Heike"); self.page.click("#anlegen")
        self.page.click("#ordnen [data-zu]")
        self.assertEqual(self.page.locator("#ford option[value='o:Heike']").count(), 1)
        self.page.reload(); self.page.wait_for_selector("html[data-rezeptblock=ready]", state="attached")
        self.page.click(".rb-reihe .rb-akt"); self.page.click("#menueliste >> text=In Ordner"); self.page.click("#menueliste >> text=Heike")
        self.page.wait_for_function("document.getElementById('notizen').textContent.includes('Heike')")
        self.page.click("#ordnenauf"); w = self.page.locator(".rb-ordnerzeile .rb-weg"); w.click(); w.click()
        self.page.wait_for_function("!document.getElementById('notizen').textContent.includes('Heike')")
        self.assertEqual(len(self.notizen()), 1)

    def test_unit_is_picked_not_typed(self):
        self.open(); self.fotos(); self.lesen()
        self.page.wait_for_selector(".rb-zutat .rb-einheit")
        self.page.locator(".rb-zutat .rb-einheit").first.click()
        self.page.click("#menueliste button >> text=Tropfen")
        self.assertEqual(self.page.locator(".rb-zutat .rb-einheit").first.inner_text().strip(), "Tropfen")
        self.page.locator(".rb-zutat .rb-einheit").first.click()
        self.page.fill("#menueliste input", "Teile"); self.page.click("#menueliste .rb-ok")
        self.page.click("#speichern")
        self.assertEqual(self.page.evaluate("document.getElementById('einheiten')"), None)

    def test_select_many_and_search_folder(self):
        self.open(); self.sae(("a", "Salbe", "Alt", "kosmetik", "Haut", "Wachs"), ("b", "Creme", "", "kosmetik", "Haut", "Öl"), ("c", "Kuchen", "", "koch", "Süß", "Mehl"))
        self.page.click("#waehlen"); self.page.select_option("#fart", "kosmetik"); self.page.click("#wahlalle")
        self.assertIn("(2)", self.page.inner_text("#wahlschieben"))
        self.page.click("#wahlschieben"); self.page.fill("#menueliste input", "Heike"); self.page.click("#menueliste button[data-ziel=Heike]")
        self.page.wait_for_function("!document.getElementById('wahlschieben').offsetParent")
        self.assertEqual(sorted(n["ordner"] for n in self.notizen()), ["", "Heike", "Heike"])
        self.page.click("#waehlen"); self.page.go_back(); self.page.wait_for_selector("#wahlleiste", state="hidden")

    def test_flat_list_folder_filter(self):
        self.open(); self.sae(("a", "Salbe", "Sonja/Seifen", "kosmetik", "Haut", "Wachs"), ("b", "Creme", "Sonja", "kosmetik", "Haut", "Öl"), ("c", "Kuchen", "", "koch", "Süß", "Mehl"))
        namen = lambda: sorted(self.page.locator(".rb-notiz b").all_inner_texts())
        self.assertEqual(namen(), ["Creme", "Kuchen", "Salbe"]); self.assertEqual(self.page.locator("#notizen summary").count(), 0)
        self.page.select_option("#ford", "o:Sonja"); self.assertEqual(namen(), ["Creme", "Salbe"])
        self.page.select_option("#ford", "-"); self.assertEqual(namen(), ["Kuchen"])

    def test_paste_text(self):
        self.open(); self.ctx.grant_permissions(["clipboard-read", "clipboard-write"]); self.antworten = [GLIEDERUNG]
        self.page.evaluate("t => navigator.clipboard.writeText(t)", ROH)
        self.page.click("#textquelle"); self.page.click("#einfuegen")
        self.page.wait_for_selector("#modell option[value='test/sieht']", state="attached"); self.page.select_option("#modell", "test/sieht")
        self.assertEqual(self.page.input_value("#textein"), ROH)
        self.page.click("#lesen"); self.page.wait_for_selector("#v-pruefen:not([hidden])")
        self.assertFalse(self.page.is_visible("#neulesen"))
        self.page.click("#speichern"); self.page.wait_for_selector("#v-liste:not([hidden]) .rb-notiz")
        self.assertEqual((self.notizen()[0]["rohtext"], self.notizen()[0]["fotos"], len(self.sent)), (ROH, [], 1))
        self.assertEqual(self.errors, [])

    def test_link_is_fetched_then_sorted(self):
        self.open(); self.antworten = [GLIEDERUNG]
        self.page.route("**/api/seite", lambda r: r.fulfill(json={"title": "Salbe", "text": ROH, "chars": len(ROH), "lang": "de"}))
        self.page.click("#textquelle"); self.page.fill("#textein", "https://example.org/salbe")
        self.assertTrue(self.page.is_disabled("#lesen"))
        self.page.click("#holen"); self.page.wait_for_function("document.getElementById('textein').value.includes('Bienenwachs')")
        self.page.wait_for_selector("#modell option[value='test/sieht']", state="attached"); self.page.select_option("#modell", "test/sieht")
        self.page.click("#lesen"); self.page.wait_for_selector("#v-pruefen:not([hidden])"); self.page.click("#speichern")
        self.page.wait_for_selector("#v-liste:not([hidden]) .rb-notiz"); self.page.click(".rb-notiz")
        self.assertEqual(self.page.get_attribute(".rb-quelle", "href"), "https://example.org/salbe")

    def test_link_needs_online(self):
        self.open(online=False); calls = []
        self.page.route("**/api/seite", lambda r: (calls.append(1), r.abort()))
        self.page.click("#textquelle"); self.page.fill("#textein", "https://example.org/salbe"); self.page.click("#holen")
        self.assertIn("Online", self.page.inner_text("body"))
        self.assertEqual(calls, [])

    def schnell(self, **kw):
        self.open(**kw)
        self.page.check("#schnell")
        self.page.evaluate("""() => new Promise(ok => { const s = JSON.parse(localStorage.getItem('heinz_rezeptblock_einstellungen')); s.modell = 'test/sieht'; localStorage.setItem('heinz_rezeptblock_einstellungen', JSON.stringify(s)); ok(); })""")
        self.page.reload(); self.page.wait_for_selector("html[data-rezeptblock=ready]", state="attached")

    def knips(self, n):
        self.page.set_input_files("#ein-galerie", files=[{"name": "z%d.png" % i, "mimeType": "image/png", "buffer": PNG} for i in range(n)])

    def test_quick_capture_reads_and_saves_unchecked(self):
        self.schnell(); self.antworten = [ROH, GLIEDERUNG, ROH, GLIEDERUNG]
        self.knips(2)
        self.page.wait_for_function("document.querySelectorAll('.rb-notiz').length === 2")
        self.page.wait_for_selector("#schlange", state="hidden")
        self.assertEqual([n["ungeprueft"] for n in self.notizen()], [True, True]); self.assertEqual(len(self.sent), 4)
        self.assertIn("Ungeprüft (2)", self.page.inner_text("#ungepr"))
        self.page.click(".rb-notiz >> nth=0"); self.page.click("#geprueft"); self.page.wait_for_selector("#geprueft", state="detached")
        self.assertEqual(sum(1 for n in self.notizen() if n.get("ungeprueft")), 1)
        self.assertEqual(self.errors, [])

    def test_queue_waits_without_network_and_resumes(self):
        self.schnell(); self.antworten = [ROH, GLIEDERUNG]
        self.ctx.set_offline(True)
        self.knips(1)
        self.page.wait_for_selector("#schlange:not([hidden])")
        self.assertIn("Kein Netz", self.page.inner_text("#schlangestand")); self.assertEqual(len(self.sent), 0)
        self.ctx.set_offline(False)
        self.page.wait_for_selector("#schlange", state="hidden")
        self.page.wait_for_function("document.querySelectorAll('.rb-notiz').length === 1")

    def test_queue_keeps_failed_entry(self):
        self.schnell(); self.status = 500
        self.knips(1)
        self.page.wait_for_function("document.querySelector('.rb-wartet span') && document.querySelector('.rb-wartet span').textContent.includes('·')")
        self.page.reload(); self.page.wait_for_selector(".rb-wartet")
        self.status = 200; self.antworten = [ROH, GLIEDERUNG]; self.page.click("#jetzt")
        self.page.wait_for_selector("#schlange", state="hidden")

    def test_bad_json_falls_back_to_the_text_and_can_be_sorted_again(self):
        self.open(); self.fotos(); self.antworten = [ROH, "kein json", GLIEDERUNG]
        self.lesen()
        self.page.wait_for_selector("#v-pruefen:not([hidden])")
        self.assertIn("Gliedern misslungen", self.page.inner_text("#msg"))
        self.assertIn("10 g Bienenwachs", self.page.input_value(".rb-notizfeld"))
        self.page.click("#rohbox summary"); self.page.click("#neugliedern")
        self.page.wait_for_selector(".rb-zutat")

    def test_send_error_keeps_the_photos(self):
        self.open(); self.fotos(); self.status = 500
        self.lesen()
        self.page.wait_for_selector("#msg.err")
        self.assertEqual(self.page.locator(".rb-foto").count(), 1)

    def test_online_off_sends_nothing(self):
        self.open(online=False); self.fotos()
        self.page.wait_for_selector("#hinweis:not([hidden])")
        self.assertIn("Online erlauben", self.page.inner_text("#hinweis"))
        self.assertTrue(self.page.is_disabled("#lesen"))
        self.assertEqual(self.outside, [])

    def test_local_offers_only_models_that_read_images(self):
        self.open(online=False, anbieter="ollama"); self.fotos()
        self.page.wait_for_selector("#modell option[value=vision]", state="attached")
        self.assertEqual(self.page.locator("#modell option[value=blind]").count(), 0)
        self.lesen("vision")
        self.page.wait_for_selector("#v-pruefen:not([hidden])")
        chats = [b for b in self.sent if b.get("messages")]
        self.assertTrue(chats[0]["messages"][1]["images"])
        self.assertIn("format", chats[1])
        self.assertEqual(self.outside, [])

    def test_local_without_vision_model_says_so(self):
        self.open(online=False, anbieter="ollama", vision=()); self.fotos()
        self.page.wait_for_function("document.getElementById('hinweis').textContent.includes('kein Modell')")

    def test_hub_shows_the_tile(self):
        self.open()
        self.page.goto(self.server.base + "/")
        self.page.click("[data-area=tools]")
        self.page.wait_for_selector("[data-tool=rezeptblock]")


if __name__ == "__main__":
    unittest.main()
