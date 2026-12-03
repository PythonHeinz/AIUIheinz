"""WikiHeinz (tools/wikiheinz/): Node tests of the modules (tests/wikiheinz/) and browser tests of the IndexedDB layer (no request leaves the device)."""
import gzip, importlib.util, io, contextlib, json, os, struct, shutil, subprocess, sys, tempfile, unittest, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from zimbau import baue_zim
from helpers import Server
from playwright.sync_api import sync_playwright
from test_pages import FakeOllama

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")
HB_ANZAHL = len(json.load(open(os.path.join(ROOT, "docs", "meinwiki", "heinz-handbuch.json"), encoding="utf-8"))["seiten"])      # Seiten des Handbuch-Wikis (Platzhalterseiten sind schon aussortiert)


@unittest.skipUnless(NODE, "node fehlt")
class WikiModuleTests(unittest.TestCase):
    def test_node_tests_of_all_modules_pass(self):
        d = os.path.join(ROOT, "tests", "wikiheinz")
        files = sorted(os.path.join("tests", "wikiheinz", f) for f in os.listdir(d) if f.endswith(".test.mjs"))
        r = subprocess.run([NODE, "--test", *files], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


DB_JS = """async () => {
  const { oeffne } = await import('/lib/wissen/db.js');
  const { suche } = await import('/lib/wissen/suche.js');
  const { importiere } = await import('/lib/wissen/import.js');
  const { neueQuelle } = await import('/lib/wissen/quelle.js');
  const { speichere, seiten } = await import('/lib/wissen/eigene.js');
  const sp = await oeffne(); const out = { art: sp.info().art };
  const art = (t, x) => JSON.stringify({ word: t, senses: [{ glosses: [x] }] });
  const weg = (t, z) => JSON.stringify({ word: t, senses: [{ form_of: [{ word: z }] }] });
  const text = [art('Sokrates', 'Philosoph.'), weg('Socrates', 'Sokrates'), art('Äpfel', 'Mehrzahl.'), art('Apfel', 'Frucht.')].join('\\n') + '\\n';
  // gz im Browser: wie in der Oberfläche über CompressionStream/DecompressionStream
  const gz = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  const chunks = gz.pipeThrough(new DecompressionStream('gzip'));
  const q = neueQuelle({ id: 'wikipedia-de', wikipedia: true });
  const r = await importiere({ chunks, speicher: sp, quelle: q, stapel: 2 });
  out.gespeichert = r.gespeichert;
  out.treffer = (await suche(sp, 'socr')).map(x => x.titel + '<' + x.via);
  out.apf = (await suche(sp, 'ap')).map(x => x.titel);
  await speichere(sp, 'mein-wiki', { titel: 'Notiz', text: 'x [[Apfel]]' }, '2026-11-25');
  out.seiten = (await seiten(sp, 'mein-wiki')).length;
  await sp.quelleSetzen(neueQuelle({ id: 'mein-wiki', art: 'eigen' }));
  let p = 0; await sp.quelleLoeschen('wikipedia-de', (n) => { p = n; });
  out.nachLoeschen = (await sp.alle('wikipedia-de')).length; out.quellen = (await sp.quellen()).map(x => x.id); out.eigeneBleibt = (await sp.alle('mein-wiki')).length; out.fortschritt = p;
  return out;
}"""


class WikiDbTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.stop()

    def test_indexeddb_import_search_delete_in_chunks(self):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803})
        try:
            page = ctx.new_page()
            page.goto(self.server.base + "/chat.html")
            o = page.evaluate(DB_JS)
            self.assertEqual(o["art"], "indexeddb")
            self.assertEqual(o["gespeichert"], 4)
            self.assertEqual(o["treffer"], ["Sokrates<Socrates"])
            self.assertCountEqual(o["apf"], ["Apfel", "Äpfel"], "Umlaute sind im Schlüssel gefaltet: 'ap' findet beide")
            self.assertEqual(o["seiten"], 1)
            self.assertEqual(o["nachLoeschen"], 0)
            self.assertEqual(o["quellen"], ["mein-wiki"])
            self.assertEqual(o["eigeneBleibt"], 1, "Löschen der Wikipedia lässt Mein Wiki unberührt")
            self.assertEqual(o["fortschritt"], 4)
        except AssertionError:
            raise
        finally:
            ctx.close()


URL = "/tools/wikiheinz/index.html"


def art(t, x):
    return json.dumps({"word": t, "senses": [{"glosses": [x]}], "lang_code": "de"}, ensure_ascii=False)


def weg(t, z):
    return json.dumps({"word": t, "senses": [{"form_of": [{"word": z}]}]}, ensure_ascii=False)


LINES = [art("Sokrates", "Sokrates war ein antiker Philosoph aus Athen."), weg("Socrates", "Sokrates"), art("Köln", "Köln ist eine Stadt am Rhein."), art("Platon", "[[img:ab12cd34-bueste.jpg|Büste Platons]]\nPlaton war ein Schüler des Sokrates.\n[[h:Werk]]\nDie Politeia.\n[[h3:Dialoge]]\nViele.")]


class Modell:
    """Simulated Ollama: /api/chat answers the search-term call with JSON and the answer call with text; records every body."""
    def __init__(self, page, begriffe='{"begriffe":["Sokrates"]}', antwort="Sokrates war ein Philosoph aus Athen [1].", fail_answer=False):
        self.bodies, self.begriffe, self.antwort, self.fail_answer = [], begriffe, antwort, fail_answer
        self.fake = FakeOllama(page)
        page.route("**/localhost:11434/api/chat", self.chat)

    def chat(self, route):
        body = json.loads(route.request.post_data)
        if (body.get("options") or {}).get("num_predict") == 1:
            return route.fallback()
        self.bodies.append(body)
        sysm = [m for m in body["messages"] if m["role"] == "system"]
        suche = bool(sysm) and "search terms" in sysm[0]["content"]
        if not suche and self.fail_answer:
            return route.fulfill(status=500, body="boom")
        text = self.begriffe if suche else self.antwort
        lines = [json.dumps({"message": {"role": "assistant", "content": text}, "done": False}), json.dumps({"done": True, "eval_count": 5})]
        return route.fulfill(status=200, content_type="application/x-ndjson", body="\n".join(lines) + "\n")


class WikiUiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()
        cls.tmp = tempfile.mkdtemp()
        cls.gz = os.path.join(cls.tmp, "wikipedia-de_2026-10.jsonl.gz")
        with gzip.open(cls.gz, "wt", encoding="utf-8") as f:
            f.write("\n".join(LINES) + "\n")
        cls.bad = os.path.join(cls.tmp, "wikipedia-xx.jsonl")
        with open(cls.bad, "w") as f:
            f.write("das ist kein Auszug\n")

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.stop()
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def open(self, lang="en", w=426, h=803):
        ctx = self.browser.new_context(viewport={"width": w, "height": h}, accept_downloads=True)
        page = ctx.new_page()
        self.outside = []
        page.on("request", lambda r: self.outside.append(r.url) if not r.url.startswith(self.server.base) and not r.url.endswith("localhost:11434/api/ps") and not r.url.startswith("blob:") and not r.url.startswith("data:") else None)
        page.add_init_script("localStorage.setItem('heinz_settings', JSON.stringify({lang: '%s'}))" % lang)
        page.goto(self.server.base + URL)
        page.wait_for_function("window.__wikiReady === true")
        return ctx, page

    def importieren(self, page):
        page.click("#tabs [data-tab=quellen]")
        page.set_input_files("#f-import", self.gz)
        page.wait_for_function("document.querySelector('#quellen').textContent.includes('4 entries') && document.querySelector('#quellen').textContent.includes('complete')", timeout=15000)

    def test_import_search_article_and_source_line_without_any_outside_request(self):
        ctx, page = self.open()
        try:
            self.assertIn("No sources yet", page.inner_text("#suchinfo"))
            self.importieren(page)
            self.assertIn("Wikipedia (de, offline)", page.inner_text("#quellen"))
            self.assertIn("2026-10", page.inner_text("#quellen"))
            page.click("#tabs [data-tab=stoebern]")
            page.fill("#q", "socr")
            page.wait_for_selector(".wh-hit")
            self.assertEqual(page.locator(".wh-hit b").first.inner_text(), "Sokrates")
            self.assertIn("Redirect from", page.locator(".wh-hit").first.inner_text())
            page.fill("#q", "koln")
            page.wait_for_selector(".wh-hit b:text-is('Köln')")
            page.click(".wh-hit")
            page.wait_for_selector("#v-art:not([hidden])")
            self.assertEqual(page.inner_text("#a-titel"), "Köln")
            self.assertIn("am Rhein", page.inner_text("#a-text"))
            q = page.inner_text("#a-quelle")
            self.assertIn("CC BY-SA 4.0", q); self.assertIn("Stand 2026-10", q)
            self.assertEqual(page.get_attribute("#a-quelle a", "href"), "https://de.wikipedia.org/wiki/K%C3%B6ln")
            page.click("#b-back")
            self.assertTrue(page.is_visible("#v-suche"))
            page.fill("#q", "zzzz")
            page.wait_for_function("document.querySelector('#suchinfo').textContent.includes('Nothing found')")
            self.assertEqual(self.outside, [], "no request leaves the device")
        finally:
            ctx.close()

    def test_wrong_file_is_refused_and_existing_source_is_not_overwritten(self):
        ctx, page = self.open()
        try:
            page.click("#tabs [data-tab=quellen]")
            page.set_input_files("#f-import", self.bad)
            page.wait_for_function("document.querySelector('#msg').textContent.includes('does not look like')")
            self.assertEqual(page.locator(".wh-src").count(), 0)
            self.importieren(page)
            page.set_input_files("#f-import", self.gz)
            page.wait_for_function("document.querySelector('#msg').textContent.includes('already imported')")
        finally:
            ctx.close()

    def test_delete_source_needs_second_tap_and_keeps_my_wiki(self):
        ctx, page = self.open()
        try:
            self.importieren(page)
            page.click("#tabs [data-tab=wiki]"); page.click("#b-neu"); page.fill("#e-titel", "Notiz"); page.fill("#e-text", "Hallo"); page.click("#b-save")
            page.wait_for_function("document.querySelectorAll('#seiten .wh-hit').length === 1")
            page.click("#tabs [data-tab=quellen]")
            page.click("[data-del]")
            self.assertIn("Tap again", page.inner_text("#msg"))
            self.assertEqual(page.locator(".wh-src").count(), 2)
            page.click("[data-del]")
            page.wait_for_function("document.querySelectorAll('.wh-src').length === 1")
            page.click("#tabs [data-tab=wiki]")
            self.assertIn("Notiz", page.inner_text("#seiten"))
        finally:
            ctx.close()

    def test_notes_from_other_tools_wait_for_a_decision_and_never_write_by_themselves(self):
        ctx, page = self.open()
        try:
            page.click("#tabs [data-tab=wiki]"); page.click("#b-neu"); page.fill("#e-titel", "Platon"); page.fill("#e-text", "Schüler."); page.click("#b-save")
            page.wait_for_selector(".wh-hit b:text-is('Platon')")
            r = page.evaluate("""async () => {
                const { HeinzPostfach } = await import('/lib/shared/postfach.js');
                const a = await HeinzPostfach.legen('wikiheinz', 'merke', { titel: 'Platon', text: 'Notiz aus dem Buch', herkunft: { buch: 'Politeia', autor: 'Platon' }, tags: ['lesen'] }, { von: 'docHeinz' });
                const b = await HeinzPostfach.legen('wikiheinz', 'zitat', { titel: 'Zitate', zitat: 'Erkenne dich selbst', notiz: 'Meine Randnotiz', herkunft: { autor: 'Delphi' } }, { von: 'docHeinz' });
                return [a.zustand, b.zustand];
            }""")
            self.assertEqual(r, ["abgelegt", "abgelegt"])
            page.wait_for_function("document.querySelector('#tabs [data-tab=wiki]').dataset.n === '2'")
            self.assertIn("2 notes wait", page.inner_text("#msg"))
            self.assertIn("Add them to My wiki?", page.inner_text("#zettelkopf"))
            self.assertIn('Meine Randnotiz', page.evaluate("document.getElementById('zettel').textContent"), 'a note sent with a quote is shown with it')
            pages = lambda: page.evaluate("""async () => { const sp = await (await import('/lib/wissen/db.js')).oeffne(); return (await sp.alle('mein-wiki')).map(e => [e.t, e.x]); }""")
            self.assertEqual([t for t, x in pages()], ["Platon"], "nothing is written before the user says yes")
            page.reload(); page.wait_for_function("window.__wikiReady === true")                           # the notes survive a reload (IndexedDB)
            page.click("#tabs [data-tab=wiki]")
            page.wait_for_function("document.querySelectorAll('#zettel .wh-zettel').length === 2")
            page.click("#zettel .wh-zettel:has-text('Platon') button[data-act=add]")
            page.wait_for_function("document.querySelectorAll('#zettel .wh-zettel').length === 1")
            platon = dict(pages())["Platon"]
            self.assertIn("Schüler.", platon, "an existing page is appended to, not overwritten"); self.assertIn("Notiz aus dem Buch", platon); self.assertIn("#lesen", platon)
            self.assertIn("Platon", page.inner_text("#msg"))
            btn = page.locator("#zettel .wh-zettel button[data-act=drop]")
            btn.click(); self.assertEqual(btn.inner_text(), "Really discard?")                           # discarding needs a second tap
            btn.click()
            page.wait_for_function("document.querySelectorAll('#zettel .wh-zettel').length === 0")
            self.assertTrue(page.is_hidden("#zettelbox"))
            self.assertIsNone(page.get_attribute("#tabs [data-tab=wiki]", "data-n"))
            self.assertEqual(sorted(t for t, x in pages()), ["Platon"], "the discarded note created no page")
            page.reload(); page.wait_for_function("window.__wikiReady === true")
            self.assertIsNone(page.get_attribute("#tabs [data-tab=wiki]", "data-n"))
            self.assertEqual(self.outside, [])
        finally:
            ctx.close()

    def test_headings_render_and_the_same_title_in_two_sources_can_be_chosen(self):
        ctx, page = self.open()
        try:
            self.importieren(page)
            page.click("#tabs [data-tab=stoebern]")
            self.assertTrue(page.locator("#qfilter").is_hidden())                    # eine Quelle: keine Auswahl nötig
            page.fill("#q", "platon"); page.wait_for_selector(".wh-hit")
            self.assertNotIn("Abbildung", page.inner_text(".wh-hit"))               # Trefferauszug beginnt nicht mit einer Bildbeschriftung
            self.assertIn("Schüler des Sokrates", page.inner_text(".wh-hit")); page.click(".wh-hit")
            page.wait_for_selector("#a-text h3.wh-h")
            self.assertEqual(page.inner_text("#a-text h3.wh-h"), "Werk"); self.assertEqual(page.inner_text("#a-text h4.wh-h"), "Dialoge")
            self.assertNotIn("[[h", page.inner_text("#a-text"))
            page.click("#b-back")
            page.click("#tabs [data-tab=wiki]"); page.click("#b-neu"); page.fill("#e-titel", "Platon"); page.fill("#e-text", "Meine Notiz zu Platon."); page.click("#b-save")
            page.wait_for_function("document.querySelectorAll('#seiten .wh-hit').length === 1")
            page.click("#tabs [data-tab=stoebern]")
            page.fill("#q", "platon")
            page.wait_for_function("document.querySelectorAll('#treffer .wh-hit').length === 2")
            self.assertEqual(page.locator("#qfilter [data-qf]").count(), 3)          # Alle Quellen, Wikipedia, Mein Wiki
            page.click("#qfilter [data-qf=mein-wiki]")
            page.wait_for_function("document.querySelectorAll('#treffer .wh-hit').length === 1")
            self.assertIn("Mein Wiki", page.inner_text("#treffer .wh-tag"))
            page.click("#qfilter [data-qf='']")
            page.wait_for_function("document.querySelectorAll('#treffer .wh-hit').length === 2")
            page.click("#treffer .wh-hit:has(.wh-tag:text-is('Wikipedia (de, offline)'))")
            page.wait_for_selector("#a-auch:not([hidden])")
            self.assertIn("Mein Wiki", page.inner_text("#a-auch"))
            page.click("#a-auch button")
            page.wait_for_function("document.getElementById('a-text').textContent.includes('Meine Notiz')")
            page.wait_for_selector("#a-auch:not([hidden])")
            self.assertIn("Wikipedia", page.inner_text("#a-auch"))                   # und zurück
            self.assertEqual(self.outside, [])
        finally:
            ctx.close()

    def test_my_wiki_pages_links_backlinks_search_edit_delete_export_restore(self):
        ctx, page = self.open(lang="de")
        try:
            page.click("#tabs [data-tab=wiki]")
            self.assertIn("Noch keine Seiten", page.inner_text("#wikiinfo"))
            page.click("#b-neu"); page.click("#b-save")
            self.assertIn("Titel eintragen", page.inner_text("#msg"))
            page.fill("#e-titel", "Sokrates"); page.fill("#e-text", "Lehrer von [[Platon]]. #antike"); page.click("#b-save")
            page.wait_for_function("document.querySelectorAll('#seiten .wh-hit').length === 1")
            self.assertIn("nur auf diesem Gerät", page.inner_text("#wikiwarn"))
            page.click("#b-neu"); page.fill("#e-titel", "Platon"); page.fill("#e-text", "Schüler. **Wichtig**"); page.click("#b-save")
            page.wait_for_function("document.querySelectorAll('#seiten .wh-hit').length === 2")
            page.click(".wh-hit:has-text('Sokrates')")
            page.wait_for_selector("#v-art:not([hidden])")
            self.assertEqual(page.locator("#a-text a[data-wh]").inner_text(), "Platon")
            self.assertIn("#antike", page.inner_text("#a-quelle"))
            page.click("#a-text a[data-wh]")
            page.wait_for_function("document.querySelector('#a-titel').textContent === 'Platon'")
            self.assertIn("Sokrates", page.inner_text("#a-rueck"))
            self.assertEqual(page.locator("#a-text strong").inner_text(), "Wichtig")
            page.click("#b-edit")
            self.assertEqual(page.input_value("#e-titel"), "Platon")
            page.fill("#e-text", "Neuer Text"); page.click("#b-save")
            page.click("#tabs [data-tab=wiki]")
            page.fill("#wq", "neuer")
            page.wait_for_function("document.querySelectorAll('#seiten .wh-hit').length === 1")
            with page.expect_download() as dl:
                page.click("#b-exp-zip")
            z = os.path.join(self.tmp, "w.zip"); dl.value.save_as(z)
            names = zipfile.ZipFile(z).namelist(); self.assertIn("Platon.md", names); self.assertIn("_wikiheinz.json", names)
            self.assertTrue(page.is_hidden("#wikiwarn"), "nach dem Export keine Warnung")
            with page.expect_download() as dl2:
                page.click("#b-exp-json")
            js = os.path.join(self.tmp, "w.json"); dl2.value.save_as(js)
            self.assertEqual(sorted(s["titel"] for s in json.load(open(js))["seiten"]), ["Platon", "Sokrates"])
            page.fill("#wq", "")
            page.click(".wh-hit:has-text('Platon')"); page.click("#b-edit"); page.click("#b-del")
            self.assertIn("?", page.inner_text("#msg"))
            page.click("#b-del")
            page.click("#tabs [data-tab=wiki]")
            page.wait_for_function("document.querySelectorAll('#seiten .wh-hit').length === 1")
            page.set_input_files("#f-rest", js)
            page.wait_for_function("document.querySelectorAll('#seiten .wh-hit').length === 2")
            self.assertEqual(self.outside, [])
        finally:
            ctx.close()

    def test_handbook_collection_is_sorted_linked_and_deletes_in_one_go(self):
        ctx, page = self.open()
        try:
            page.click("#tabs [data-tab=wiki]")
            page.click("#b-neu"); page.fill("#e-titel", "Meine Notiz"); page.fill("#e-text", "x"); page.click("#b-save")
            page.set_input_files("#f-rest", os.path.join(ROOT, "docs", "meinwiki", "heinz-handbuch.json"))
            page.wait_for_function("document.querySelectorAll('#seiten .wh-hit').length > 40")
            page.select_option("#w-samml", "Heinz Handbuch")
            page.wait_for_function("document.querySelectorAll('#seiten .wh-hit').length === %d" % HB_ANZAHL)
            first = page.locator("#seiten .wh-hit").first.inner_text()
            self.assertIn("Inhalt", first)
            self.assertIn("A1 · ", page.locator("#seiten .wh-hit").nth(1).inner_text())
            page.click("#seiten .wh-hit >> nth=0"); page.wait_for_selector("#v-art:not([hidden])")
            page.click("#a-text a[data-wh] >> nth=1")               # Link im Inhaltsverzeichnis -> Kapitel A1
            page.wait_for_function("document.querySelector('#a-text a[data-wh]') && document.querySelector('#a-text').innerText.includes('Weiter lesen')")
            page.click("#tabs [data-tab=wiki]")
            page.select_option("#w-samml", "Heinz Handbuch")
            page.wait_for_selector("#b-samml-del:not([hidden])")
            page.click("#b-samml-del"); page.wait_for_function("document.querySelector('#msg').innerText.includes('?')")
            page.click("#b-samml-del")
            page.wait_for_function("document.querySelectorAll('#seiten .wh-hit').length === 1")
            self.assertEqual(page.inner_text("#seiten .wh-hit b"), "Meine Notiz")
            self.assertTrue(page.locator("#w-sammlbox").is_hidden())
            self.assertEqual(self.outside, [])
        finally:
            ctx.close()

    def test_handbook_json_imports_as_its_own_source_browsable_and_deletable(self):
        ctx, page = self.open()
        try:
            page.click("#tabs [data-tab=quellen]")
            page.set_input_files("#f-buch", os.path.join(ROOT, "docs", "meinwiki", "heinz-handbuch.json"))
            page.wait_for_selector("#quellen .wh-src:has-text('Heinz Handbuch')")
            self.assertIn("%d entries" % HB_ANZAHL, page.inner_text("#quellen .wh-src:has-text('Heinz Handbuch') small"))
            page.click("#tabs [data-tab=wiki]")
            self.assertEqual(page.locator("#seiten .wh-hit").count(), 0, "Mein Wiki bleibt leer")
            page.click("#tabs [data-tab=stoebern]"); page.fill("#q", "Heinz Handbuch")
            page.click(".wh-hit:has-text('Inhalt')"); page.wait_for_selector("#v-art:not([hidden])")
            page.click("#a-text a[data-wh] >> nth=1")
            page.wait_for_function("document.querySelector('#a-text').innerText.includes('Weiter lesen')")
            self.assertTrue(page.locator("#b-edit").is_hidden() or page.locator("#a-tools").is_hidden(), "nicht änderbar")
            page.click("#b-back"); page.click("#tabs [data-tab=quellen]")
            page.click("#quellen .wh-src:has-text('Heinz Handbuch') [data-del]"); page.click("#quellen .wh-src:has-text('Heinz Handbuch') [data-del]")
            page.wait_for_function("!document.querySelector('#quellen').innerText.includes('Heinz Handbuch')")
            self.assertEqual(self.outside, [])
        finally:
            ctx.close()

    def test_pdf_book_is_added_with_one_entry_per_page_and_is_searchable_and_deletable(self):
        from test_embed import bau_pdf
        pdf = bau_pdf([["Kraft ist Masse mal Beschleunigung, sagt das zweite Gesetz."], [], ["Der Impuls bleibt in einem geschlossenen System erhalten."]], titel="Physik Kompakt")
        datei = os.path.join(self.tmp, "physik_kompakt.pdf")
        with open(datei, "wb") as f: f.write(pdf)
        ctx, page = self.open("de")
        try:
            page.click("#tabs [data-tab=quellen]")
            page.set_input_files("#f-pdf", datei)
            page.wait_for_selector("#quellen .wh-src:has-text('Physik Kompakt')", timeout=30000)
            self.assertIn("3 Einträge", page.inner_text("#quellen .wh-src:has-text('Physik Kompakt') small"))
            self.assertIn("ohne Text", page.inner_text("#msg"))
            page.click("#tabs [data-tab=stoebern]"); page.fill("#q", "Impuls")
            page.wait_for_selector(".wh-hit:has-text('Seite 3')")
            page.click("#tabs [data-tab=quellen]")
            page.click("#quellen .wh-src:has-text('Physik Kompakt') [data-del]"); page.click("#quellen .wh-src:has-text('Physik Kompakt') [data-del]")
            page.wait_for_function("!document.querySelector('#quellen').innerText.includes('Physik Kompakt')")
            self.assertEqual(self.outside, [])
        finally:
            ctx.close()

    def test_meaning_search_panel_lists_small_sources_switches_on_and_checks_the_build(self):
        from test_embed import bau_pdf
        pdf = bau_pdf([["Kraft ist Masse mal Beschleunigung, sagt das zweite Gesetz."], ["Der Impuls bleibt in einem geschlossenen System erhalten."]], titel="Physik Kompakt")
        datei = os.path.join(self.tmp, "physik_kompakt.pdf")
        with open(datei, "wb") as f: f.write(pdf)
        ctx, page = self.open("de")
        try:
            page.click("#tabs [data-tab=quellen]")
            page.wait_for_function("document.querySelector('#sem-status').innerText.includes('Noch keine passende Quelle')", timeout=10000)
            page.set_input_files("#f-pdf", datei)
            page.wait_for_selector("#sem-q option:has-text('Physik Kompakt')", state="attached", timeout=30000)
            page.wait_for_function("document.querySelector('#sem-status').innerText.includes('ist aus')", timeout=10000)
            page.click("#sem-an")
            page.wait_for_function("document.querySelector('#sem-status').innerText.includes('noch keinen Index')")
            page.click("#sem-go")
            page.wait_for_selector("#sem-plan:not([hidden])")
            self.assertTrue("Stücke" in page.inner_text("#sem-need") or "Kein Einbettungsmodell" in page.inner_text("#sem-need"))
            self.assertEqual([u for u in self.outside if "127.0.0.1" not in u and "localhost" not in u], [], "nur die lokalen Engines werden gefragt")
        finally:
            ctx.close()

    def test_image_modules_of_a_wiki_file_are_shown_with_caption_and_a_missing_image_leaves_no_hole(self):
        # Testbild: docs/benutzer/bilder/test-1x1.png (ein Pixel; Testdatei, der Handbuch-Agent lässt sie unberührt)
        wiki = {"format": "wikiheinz-1", "quelle": {"id": "bildtest", "name": "Bildtest"}, "seiten": [{"titel": "Menue oeffnen", "text": "Schritt mit Bild", "typ": "anleitung", "module": [
            {"id": "a", "t": "schritt", "titel": "", "text": "Öffne das Chatmenü."},
            {"id": "b", "t": "bild", "titel": "Das Chatmenü ist offen und Konfiguration ist markiert", "text": "bilder/test-1x1.png"},
            {"id": "c", "t": "bild", "titel": "Dieses Bild gibt es nicht", "text": "bilder/fehlt.png"},
            {"id": "d", "t": "bild", "titel": "Fremder Pfad", "text": "https://fremd.example/x.png"}]}]}
        datei = os.path.join(self.tmp, "bildtest.json"); json.dump(wiki, open(datei, "w", encoding="utf-8"))
        ctx, page = self.open()
        try:
            page.click("#tabs [data-tab=quellen]"); page.set_input_files("#f-buch", datei)
            page.wait_for_selector("#quellen .wh-src:has-text('Bildtest')")
            page.click("#tabs [data-tab=stoebern]"); page.fill("#q", "Menue oeffnen"); page.click(".wh-hit"); page.wait_for_selector("#v-art:not([hidden])")
            page.wait_for_function("document.querySelectorAll('#a-text figure img').length === 1 && document.querySelector('#a-text figure img').complete && document.querySelector('#a-text figure img').naturalWidth > 0")
            self.assertIn("Konfiguration ist markiert", page.inner_text("#a-text figcaption"))
            self.assertEqual(page.locator("#a-text figure").count(), 1, "fehlendes Bild und fremder Pfad lassen keine Lücke")
            self.assertEqual(self.outside, [])
        finally:
            ctx.close()

    def test_capture_sorts_raw_text_checks_it_and_saves_to_my_wiki(self):
        raw = open(os.path.join(ROOT, "tests", "wissen", "ifixit-beispiel.txt"), encoding="utf-8").read()
        ctx, page = self.open("de")
        try:
            page.click("#tabs [data-tab=erfassen]"); page.fill("#c-roh", raw); page.fill("#c-quelle", "iFixit"); page.click("#c-sortieren")
            page.wait_for_selector("#c-vorschau:not([hidden])")
            self.assertEqual(page.input_value("#c-titel"), "Nintendo DS Rückabdeckung Austausch"); self.assertEqual(page.input_value("#c-typ2"), "anleitung")
            self.assertIn("Zeitaufwand: 5 Minuten", page.input_value("#c-kennz")); self.assertIn("### Schritt 1 – Akku", page.input_value("#c-text")); self.assertNotIn("Warenkorb", page.input_value("#c-text"))
            self.assertGreaterEqual(page.locator("#c-module .wh-mk").count(), 5); self.assertEqual(page.locator("#c-module .wh-mk.wh-m-schritt").count(), 3)   # je Schritt ein Modul
            page.click("#c-md summary"); self.assertGreater(page.locator("#c-text").bounding_box()["height"], 300); self.assertLess(page.locator("#c-kennz").bounding_box()["height"], 120)   # Text groß, Kennzahlen klein
            page.fill("#c-module .wh-mk.wh-m-schritt >> nth=1 >> textarea", "Heble den Akku heraus.\nAkku nicht knicken."); page.select_option("#c-module .wh-mk >> nth=0 >> select", "text")
            page.select_option("#c-dom", "it_elektronik"); page.click("#c-save")
            page.wait_for_selector("#c-eingabe:not([hidden])")
            page.click("#tabs [data-tab=wiki]"); page.click(".wh-hit"); page.wait_for_selector("#v-art:not([hidden])")
            self.assertIn("Schritt 1", page.inner_text("#a-text")); self.assertIn("meinwiki:nintendo_ds_ruckabdeckung_austausch", page.inner_text("#a-quelle"))
            self.assertEqual(page.locator("#a-text .wh-m-schritt").count(), 3); self.assertIn("Zeitaufwand", page.inner_text("#a-kz"))
            page.click("#tabs [data-tab=erfassen]"); page.fill("#c-roh", raw); page.click("#c-sortieren"); page.wait_for_selector("#c-vorschau:not([hidden])"); page.click("#c-save")
            page.wait_for_function("document.querySelector('#c-vorschau').hidden === false"); self.assertTrue(page.is_visible("#c-vorschau"), "doppelter Titel wird nicht überschrieben")
        finally:
            ctx.close()

    def test_capture_with_ai_labels_lines_on_the_device_and_the_text_stays_the_raw_text(self):
        import re
        raw = open(os.path.join(ROOT, "tests", "wissen", "ifixit-beispiel.txt"), encoding="utf-8").read()
        ctx, page, be = self.open_asking()
        gesehen = []
        def chat(route):
            body = json.loads(route.request.post_data)
            if (body.get("options") or {}).get("num_predict") == 1:
                return route.fallback()
            user = body["messages"][-1]["content"]; gesehen.append(user)
            if "Word 1" in user:
                text = "anleitung it_elektronik"
            else:
                out = []
                for nr, z in re.findall(r"^(\d+) \| (.*)$", user, re.M):
                    c = "X"
                    if z.startswith("Nintendo DS R"): c = "T"
                    elif re.match(r"(Zeitaufwand|Schwierigkeitsgrad|5 Minuten|Leicht)", z): c = "K"
                    elif re.search(r"Öffnungswerkzeug|^Spudger|Tri-Point", z): c = "W"
                    elif z.startswith("Der Austausch"): c = "E"
                    elif re.match(r"Schritt \d", z): c = "H"
                    elif re.match(r"(Entferne|Der Deckel|Heble)", z): c = "S"
                    elif z.startswith("Um dein"): c = "A"
                    out.append(nr + c)
                text = " ".join(out)
            lines = [json.dumps({"message": {"role": "assistant", "content": text}, "done": False}), json.dumps({"done": True, "eval_count": 5})]
            return route.fulfill(status=200, content_type="application/x-ndjson", body="\n".join(lines) + "\n")
        page.route("**/localhost:11434/api/chat", chat)
        try:
            page.click("#tabs [data-tab=erfassen]"); page.fill("#c-roh", raw); page.fill("#c-quelle", "iFixit"); page.click("#c-ki")
            page.wait_for_selector("#c-vorschau:not([hidden])", timeout=20000)
            self.assertEqual(page.input_value("#c-titel"), "Nintendo DS Rückabdeckung Austausch"); self.assertEqual(page.input_value("#c-typ2"), "anleitung"); self.assertEqual(page.input_value("#c-dom"), "it_elektronik")
            self.assertIn("Zeitaufwand: 5 Minuten", page.input_value("#c-kennz")); self.assertIn("### Schritt 1 – Akku", page.input_value("#c-text")); self.assertIn("- Spudger", page.input_value("#c-text"))
            self.assertTrue(any("Word 1" in u for u in gesehen) and any("Labels:" in u for u in gesehen))
            self.assertEqual(self.outside, [], "nichts verlässt das Gerät")
        finally:
            ctx.close()

    def test_capture_has_its_own_model_choice_separate_from_ask(self):
        ctx, page, be = self.open_asking()
        modelle = []
        def chat(route):
            body = json.loads(route.request.post_data)
            if (body.get("options") or {}).get("num_predict") == 1:
                return route.fallback()
            modelle.append(body["model"])
            return route.fulfill(status=200, content_type="application/x-ndjson", body=json.dumps({"message": {"role": "assistant", "content": "notiz allgemein_lexikon"}, "done": False}) + "\n" + json.dumps({"done": True, "eval_count": 5}) + "\n")
        page.route("**/localhost:11434/api/chat", chat)
        page.route("**/localhost:11434/api/tags", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"models": [{"name": "qwen2.5:3b"}, {"name": "gemma2:2b"}]})))
        try:
            page.click("#tabs [data-tab=erfassen]")
            self.assertIn("qwen2.5:3b", page.inner_text("#c-par-sum"))                       # beim ersten Mal wie unter „Fragen“
            page.click("#c-params summary"); page.wait_for_function("document.querySelectorAll('#c-model option').length >= 2")
            page.select_option("#c-model", "gemma2:2b"); self.assertIn("gemma2:2b", page.inner_text("#c-par-sum"))
            self.assertEqual(page.evaluate("JSON.parse(localStorage.getItem('heinz_wikiheinz_settings')).erfassen.model"), "gemma2:2b")
            self.assertNotEqual(page.evaluate("((JSON.parse(localStorage.getItem('heinz_wikiheinz_settings')) || {}).fragen || {}).model || ''"), "gemma2:2b", "„Fragen“ bleibt unberührt")
            page.fill("#c-roh", "Ein kurzer Text"); page.click("#c-ki"); page.wait_for_selector("#c-vorschau:not([hidden])", timeout=20000)
            self.assertTrue(modelle and set(modelle) == {"gemma2:2b"}, modelle)
            self.assertEqual(self.outside, [])
        finally:
            ctx.close()

    def test_capture_offers_cloud_engines_only_with_allow_online_and_asks_before_sending(self):
        ctx, page, be = self.open_asking()
        try:
            page.click("#tabs [data-tab=erfassen]"); page.click("#c-params summary")
            opts = page.eval_on_selector_all("#c-provider option", "els => els.map(e => e.value)")
            self.assertNotIn("openrouter", opts, "ohne „Online erlauben“ keine Cloud-Engine")
            page.evaluate("localStorage.setItem('heinz_online', 'true')")
            page.click("#tabs [data-tab=stoebern]"); page.click("#tabs [data-tab=erfassen]")
            self.assertIn("openrouter", page.eval_on_selector_all("#c-provider option", "els => els.map(e => e.value)"))
            page.evaluate("localStorage.setItem('heinz_wikiheinz_settings', JSON.stringify({erfassen: {provider: 'openrouter', model: 'meta/modell', config: ''}}))")
            page.reload(); page.wait_for_function("window.__wikiReady === true"); page.click("#tabs [data-tab=erfassen]")
            page.fill("#c-roh", "Ein kurzer Text"); page.click("#c-ki")
            page.wait_for_selector("#c-fehler button")                                                    # Rückfrage, noch nichts gesendet
            self.assertIn("OpenRouter", page.inner_text("#c-fehler")); self.assertTrue(page.is_hidden("#c-vorschau"))
            self.assertEqual([u for u in self.outside if "openrouter" in u], [], "vor der Bestätigung geht nichts raus")
        finally:
            ctx.close()

    def test_capture_reads_a_photo_into_the_raw_text_with_the_chosen_model(self):
        import base64
        png = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
        srv = Server(speicher=True).start()
        ctx, page, be = self.open_asking(server=srv)
        gesehen = []
        def chat(route):
            body = json.loads(route.request.post_data)
            if (body.get("options") or {}).get("num_predict") == 1:
                return route.fallback()
            gesehen.append(body)
            return route.fulfill(status=200, content_type="application/x-ndjson", body=json.dumps({"message": {"role": "assistant", "content": "Zutaten\n3 Eier"}, "done": False}) + "\n" + json.dumps({"done": True, "eval_count": 5}) + "\n")
        page.route("**/localhost:11434/api/chat", chat)
        try:
            page.click("#tabs [data-tab=erfassen]")
            page.set_input_files("#c-fotodatei", [{"name": "a.png", "mimeType": "image/png", "buffer": png}, {"name": "b.png", "mimeType": "image/png", "buffer": png}])
            page.wait_for_selector("#c-vorschau:not([hidden])", timeout=20000)             # nach dem Lesen wird gleich sortiert
            self.assertGreaterEqual(len(gesehen), 3)
            for b in gesehen[:2]:
                m = b["messages"][-1]; self.assertEqual(len(m["images"]), 1); self.assertTrue(len(m["images"][0]) > 50)
            self.assertEqual(page.locator("#c-fotos img").count(), 2)
            page.fill("#c-titel", "Seite mit Foto"); page.click("#c-save"); page.wait_for_selector("#c-eingabe:not([hidden])")
            page.click("#tabs [data-tab=wiki]"); page.click(".wh-hit"); page.wait_for_selector("#v-art:not([hidden])")
            page.wait_for_function("document.querySelectorAll('#a-medien img').length === 2 && [...document.querySelectorAll('#a-medien img')].every(i => i.complete && i.naturalWidth > 0)", timeout=10000)
            self.assertEqual(self.outside, [])
            self.assertEqual(len(os.listdir(os.path.join(srv.data, "wiki", "bilder", "mein-wiki"))), 1, "dasselbe Foto wird nur einmal abgelegt")
        finally:
            ctx.close(); srv.stop()

    def test_type_domain_and_id_of_my_pages_are_saved_and_shown(self):
        ctx, page = self.open()
        try:
            page.click("#tabs [data-tab=wiki]"); page.click("#b-neu")
            page.fill("#e-titel", "Zuheizer Umbau"); page.fill("#e-text", "Text")
            self.assertEqual(page.input_value("#e-typ"), "begriff")
            page.select_option("#e-typ", "anleitung"); page.select_option("#e-dom", "technik_kfz"); page.click("#b-save")
            page.click(".wh-hit"); page.wait_for_selector("#v-art:not([hidden])")
            q = page.inner_text("#a-quelle")
            self.assertIn("meinwiki:zuheizer_umbau", q)
            page.click("#b-edit")
            self.assertEqual((page.input_value("#e-typ"), page.input_value("#e-dom")), ("anleitung", "technik_kfz"))
        finally:
            ctx.close()

    def test_new_link_target_opens_the_editor_with_that_title(self):
        ctx, page = self.open()
        try:
            page.click("#tabs [data-tab=wiki]"); page.click("#b-neu"); page.fill("#e-titel", "Start"); page.fill("#e-text", "Siehe [[Fehlt|das Fehlende]]"); page.click("#b-save")
            page.click(".wh-hit"); page.wait_for_selector("#a-text a.neu")
            page.click("#a-text a.neu")
            page.wait_for_selector("#v-edit:not([hidden])")
            self.assertEqual(page.input_value("#e-titel"), "Fehlt")
        finally:
            ctx.close()

    def test_layout_small_screen_and_dark_theme_have_no_horizontal_overflow(self):
        for w, h in ((426, 803), (426, 400)):
            ctx, page = self.open(w=w, h=h)
            try:
                self.importieren(page)
                page.click("#tabs [data-tab=stoebern]"); page.fill("#q", "so"); page.wait_for_selector(".wh-hit")
                self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), w)
                bad = page.evaluate("Array.from(document.querySelectorAll('[hidden]')).filter(e => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0).map(e => e.id || e.className)")
                self.assertEqual(bad, [])
            finally:
                ctx.close()

    def open_asking(self, server=None, **kw):
        base = (server or self.server).base
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803})
        page = ctx.new_page()
        self.outside = []
        page.on("request", lambda r: self.outside.append(r.url) if not (r.url.startswith(base) or "localhost:11434" in r.url or r.url.startswith("blob:") or r.url.startswith("data:")) else None)
        be = Modell(page, **kw)
        page.add_init_script("localStorage.setItem('heinz_settings', JSON.stringify({lang: 'en'}))")
        page.goto(base + URL)
        page.wait_for_function("window.__wikiReady === true")
        return ctx, page, be

    def test_model_status_line_and_configuration_from_the_dashboard_with_reset(self):
        ctx, page, be = self.open_asking()
        try:
            cfgs = json.dumps([{"id": "c1", "name": "Schnell", "provider": "ollama", "model": "gemma2:2b", "person": "heinz", "prompt": "", "tone": {"temperature": 0.7, "top_k": 20}, "stop": [], "runtime": {"ctx": 2048, "threads": 2}}])
            page.evaluate("c => localStorage.setItem('heinz_configs', c)", cfgs)
            page.reload(); page.wait_for_function("window.__wikiReady === true")
            self.importieren(page)
            page.click("#tabs [data-tab=fragen]")
            page.wait_for_function("document.querySelector('#mstat .ring-btn') !== null")
            self.assertRegex(page.get_attribute("#mstat .ring-btn", "class"), r"s-(red|orange|blue|green|yellow)")
            self.assertNotEqual(page.inner_text("#mstat").strip(), "")
            self.assertRegex(page.get_attribute("#app-header .ring", "class"), r"wh-status s-(red|orange|blue|green|yellow)")      # der Ring der Kopfzeile zeigt den Zustand
            self.assertEqual(page.locator("#cfgsel option").count(), 2)
            page.evaluate("document.getElementById('params').open = true")
            page.select_option("#cfgsel", "c1")
            page.wait_for_function("document.querySelector('#model').value === 'gemma2:2b'")
            self.assertEqual(page.input_value("#temp"), "0.7")
            self.assertIn("gemma2:2b", page.inner_text("#par-sum")); self.assertIn("0.7", page.inner_text("#par-sum"))   # die Zeile „Parameter“ nennt den Zustand
            page.fill("#f-frage", "Wer war Sokrates?"); page.click("#b-ask")
            page.wait_for_selector("#antwort:not([hidden])")
            self.assertEqual(page.inner_text("#askstatus").strip(), "")
            self.assertRegex(page.get_attribute("#app-header .ring", "class"), r"s-(red|orange|blue|green)")
            opts = be.bodies[-1]["options"]
            self.assertEqual(be.bodies[-1]["model"], "gemma2:2b"); self.assertEqual(opts["top_k"], 20); self.assertEqual(opts["num_ctx"], 2048)
            page.select_option("#cfgsel", "")
            page.wait_for_function("document.querySelector('#model').value === 'qwen2.5:3b'")
            self.assertEqual(page.input_value("#model"), "qwen2.5:3b"); self.assertEqual(page.input_value("#temp"), "0.2")
            self.assertEqual(self.outside, [])
        finally:
            ctx.close()

    def test_full_articles_from_the_zim_file_in_the_article_view_and_in_the_answer(self):
        html = ("<html><body><table class='infobox'><tr><th>Geboren</th><td>469 v. Chr.</td></tr></table><p>Sokrates war ein antiker Philosoph aus Athen.</p>"
                "<h2>Tod</h2><p>Er wurde 399 v. Chr. verurteilt und trank den Schierlingsbecher.</p></body></html>")
        srv = Server()
        os.makedirs(os.path.join(srv.data, "wiki")); baue_zim(os.path.join(srv.data, "wiki", "w.zim"), [("Sokrates", "Sokrates", html)])
        srv.start()
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803}); page = ctx.new_page()
        be = Modell(page, begriffe='{"begriffe":["Sokrates","Tod"]}', antwort="Durch den Schierlingsbecher [1].")
        page.add_init_script("localStorage.setItem('heinz_settings', JSON.stringify({lang: 'en'}))")
        try:
            page.goto(srv.base + URL); page.wait_for_function("window.__wikiReady === true")
            self.importieren(page)
            page.wait_for_function("document.querySelector('#zimstat').textContent.includes('w.zim')", timeout=15000)
            page.click("#tabs [data-tab=stoebern]"); page.fill("#q", "sokrates"); page.wait_for_selector(".wh-hit"); page.click(".wh-hit")
            page.wait_for_selector("#a-voll:not([hidden])")
            self.assertIn("Schierlingsbecher", page.inner_text("#a-voll")); self.assertIn("469 v. Chr.", page.inner_text("#a-voll"))
            page.click("#b-back"); page.click("#tabs [data-tab=fragen]")
            page.fill("#f-frage", "Wie starb Sokrates?"); page.click("#b-ask"); page.wait_for_selector("#antwort:not([hidden])")
            self.assertIn("Schierlingsbecher", be.bodies[-1]["messages"][1]["content"])
            self.assertIn("full articles", page.inner_text("#ant-fact"))
        finally:
            ctx.close(); srv.stop()

    def test_question_answers_from_excerpts_with_sources_and_nothing_leaves_the_device(self):
        ctx, page, be = self.open_asking()
        try:
            self.importieren(page)
            page.click("#tabs [data-tab=fragen]")
            page.fill("#f-frage", "Wer war Sokrates?"); page.click("#b-ask")
            page.wait_for_selector("#antwort:not([hidden])")
            self.assertIn("Philosoph aus Athen", page.inner_text("#ant-text"))
            self.assertEqual(page.locator("#ant-quellen .wh-ex").count(), 1)
            self.assertIn("CC BY-SA 4.0", page.text_content("#ant-quellen"))
            self.assertIn("search terms from the model", page.inner_text("#ant-fact"))
            self.assertEqual(len(be.bodies), 2)
            ants = be.bodies[1]
            self.assertIn("ONLY the numbered excerpts", ants["messages"][0]["content"])
            self.assertIn("[1] Sokrates\nSokrates war ein antiker Philosoph aus Athen.", ants["messages"][1]["content"])
            self.assertEqual(be.bodies[0]["format"]["properties"]["begriffe"]["maxItems"], 4)
            self.assertEqual(be.bodies[0]["options"]["temperature"], 0)
            self.assertEqual(ants["options"]["num_predict"], 300)
            self.assertEqual(self.outside, [])
        finally:
            ctx.close()

    def test_nothing_found_means_not_found_without_asking_the_model_for_an_answer(self):
        ctx, page, be = self.open_asking(begriffe='{"begriffe":["Zaphod Beeblebrox"]}')
        try:
            self.importieren(page)
            page.click("#tabs [data-tab=fragen]")
            page.fill("#f-frage", "Wer ist Zaphod Beeblebrox?"); page.click("#b-ask")
            page.wait_for_selector("#antwort:not([hidden])")
            self.assertIn("Not found in your sources", page.inner_text("#ant-text"))
            self.assertEqual(len(be.bodies), 1, "only the search-term call, no answer call")
            self.assertEqual(page.locator("#ant-quellen .wh-ex").count(), 0)
        finally:
            ctx.close()

    def test_model_says_not_found_and_bad_search_terms_fall_back_to_the_words_of_the_question(self):
        ctx, page, be = self.open_asking(begriffe="keine Ahnung", antwort="NOT_FOUND")
        try:
            self.importieren(page)
            page.click("#tabs [data-tab=fragen]")
            page.fill("#f-frage", "Wie alt wurde Sokrates?"); page.click("#b-ask")
            page.wait_for_selector("#antwort:not([hidden])")
            self.assertIn("Not found in your sources", page.inner_text("#ant-text"))
            self.assertIn("sokrates", page.inner_text("#ant-text"), "the fallback words appear in the note")
        finally:
            ctx.close()

    def test_answer_without_numbers_is_flagged_and_my_wiki_is_searched_too(self):
        ctx, page, be = self.open_asking(begriffe='{"begriffe":["Notiz"]}', antwort="Das steht in der Notiz.")
        try:
            page.click("#tabs [data-tab=wiki]"); page.click("#b-neu"); page.fill("#e-titel", "Notiz"); page.fill("#e-text", "Mein Gedanke."); page.click("#b-save")
            page.wait_for_function("document.querySelectorAll('#seiten .wh-hit').length === 1")
            page.click("#tabs [data-tab=fragen]")
            page.fill("#f-frage", "Was steht in der Notiz?"); page.click("#b-ask")
            page.wait_for_selector("#antwort:not([hidden])")
            self.assertIn("no excerpt numbers", page.inner_text("#ant-hinweis"))
            self.assertIn("Mein Wiki", page.text_content("#ant-quellen"))
            self.assertEqual(page.locator("#ant-quellen a[href^='https']").count(), 0, "no outside link for my own pages")
            page.click("#ant-quellen summary"); page.click("#ant-quellen a[data-q]")
            page.wait_for_function("document.querySelector('#v-art') && !document.querySelector('#v-art').hidden && document.querySelector('#a-titel').textContent === 'Notiz'")
        finally:
            ctx.close()

    def test_engine_error_is_shown_and_online_engines_are_blocked_without_the_switch(self):
        ctx, page, be = self.open_asking(fail_answer=True)
        try:
            self.importieren(page)
            page.click("#tabs [data-tab=fragen]")
            page.fill("#f-frage", "Wer war Sokrates?"); page.click("#b-ask")
            page.wait_for_function("document.querySelector('#msg').textContent.includes('Stopped')")
            self.assertTrue(page.is_visible("#b-ask"))
            page.fill("#f-frage", ""); page.click("#b-ask")
            self.assertIn("Type a question", page.inner_text("#msg"))
            page.click("#params summary")
            opts = page.eval_on_selector_all("#provider option", "els => els.map(e => e.value)")
            self.assertEqual(opts, ["ollama", "litertlm"] if "litertlm" in opts else opts)
            self.assertNotIn("openrouter", opts, "online engines are hidden while 'Allow online' is off")
        finally:
            ctx.close()

    def test_zip_file_is_valid_for_python(self):
        script = "import {zip} from './lib/wissen/zip.js'; import {writeFileSync} from 'node:fs'; writeFileSync(process.argv[1], zip([{name:'Äpfel.md', text:'Größe'}]));"
        out = os.path.join(tempfile.mkdtemp(), "t.zip")
        r = subprocess.run([NODE, "--input-type=module", "-e", script, out], cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        z = zipfile.ZipFile(out); self.assertIsNone(z.testzip()); self.assertEqual(z.read("Äpfel.md").decode(), "Größe")

    def test_draft_brings_back_the_question_the_filter_and_the_open_entry_after_a_reload(self):
        ctx, page = self.open()
        hide = "Object.defineProperty(document, 'visibilityState', {value: 'hidden', configurable: true}); document.dispatchEvent(new Event('visibilitychange'))"
        read = "async (k) => { await HeinzStore.reload(k); return HeinzStore.get(k, null); }"
        page.click("#tabs [data-tab=fragen]")
        page.fill("#f-frage", "Who was Socrates?")
        d = (page.evaluate(hide), page.evaluate(read, "heinz_entwurf_wikiheinz"))[1]
        self.assertEqual(d["frage"], "Who was Socrates?")
        page.reload(); page.wait_for_function("window.__wikiReady === true")
        self.assertEqual(page.input_value("#f-frage"), "Who was Socrates?")
        self.assertFalse(page.is_hidden("#p-fragen"), "the tab comes back too")
        self.assertTrue(page.is_visible("#msg"))
        # an open entry in My wiki (new): title and text come back, the editor is open
        page.evaluate("document.getElementById('f-frage').value = ''")
        page.click("#tabs [data-tab=wiki]"); page.click("#b-neu")
        page.fill("#e-titel", "Draft title"); page.fill("#e-text", "Draft body")
        page.evaluate(hide)
        page.reload(); page.wait_for_function("window.__wikiReady === true")
        self.assertTrue(page.is_visible("#v-edit"))
        self.assertEqual((page.input_value("#e-titel"), page.input_value("#e-text")), ("Draft title", "Draft body"))
        # saving the entry empties the draft
        page.click("#b-save"); page.wait_for_selector("#v-liste:not([hidden])")
        page.evaluate(hide)
        self.assertIsNone(page.evaluate(read, "heinz_entwurf_wikiheinz"))
        # older than twelve hours: dropped
        page.evaluate("HeinzStore.set('heinz_entwurf_wikiheinz', {v: 1, ts: Date.now() - 13 * 3600 * 1000, tab: 'fragen', frage: 'old', filter: '', ed: null})")
        page.reload(); page.wait_for_function("window.__wikiReady === true")
        self.assertEqual(page.input_value("#f-frage"), "")
        ctx.close()


class ZimRohTests(unittest.TestCase):
    def test_roh_script_finds_articles_follows_redirects_and_reports_infobox(self):
        spec = importlib.util.spec_from_file_location("zim_roh", os.path.join(ROOT, "tools", "wikiheinz", "skripte", "zim_roh.py"))
        z = importlib.util.module_from_spec(spec); spec.loader.exec_module(z)
        mit = "<html><body><table class='infobox'><tr><td>Geboren 470 v. Chr.</td></tr></table><p>Sokrates war Philosoph.</p></body></html>"
        ohne = "<html><body><p>Koeln ist eine Stadt.</p></body></html>"
        with tempfile.TemporaryDirectory() as d:
            pfad = os.path.join(d, "t.zim")
            baue_zim(pfad, [("Sokrates", "Sokrates", mit), ("Socrates", "Socrates", ("->", "Sokrates")), ("Koeln", "Köln", ohne), ("Zebra", "Zebra", ohne)])
            leser = z.ZimLeser(pfad)
            titel, html = z.finde(leser, "Socrates")
            self.assertEqual(titel, "Sokrates"); self.assertIn(b"Geboren 470", html)
            self.assertEqual(z.finde(leser, "Zebra")[0], "Zebra"); self.assertEqual(z.finde(leser, "Nichts"), (None, None))
            self.assertEqual(z.untersuche(html)["tabellen"], 1); self.assertGreaterEqual(z.untersuche(html)["infobox"], 1)
            self.assertEqual(z.untersuche(ohne.encode())["infobox"], 0)
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                z.main([pfad, "Sokrates", "Koeln", "Fehlt", "--aus", os.path.join(d, "roh")])
            text = out.getvalue()
            self.assertIn("1 Tabellen", text); self.assertIn("nicht gefunden", text)
            self.assertTrue(os.path.exists(os.path.join(d, "roh", "Sokrates.html")))


class WikiServerImportTests(unittest.TestCase):
    """Import on the server in the background (wissenserver.py): the page only starts it and shows the progress; the data lies in the SQLite file, not in the browser."""
    @classmethod
    def setUpClass(cls):
        cls.server = Server(speicher=True).start()
        os.makedirs(os.path.join(cls.server.data, "wiki"), exist_ok=True)
        with gzip.open(os.path.join(cls.server.data, "wiki", "wikipedia-de_2026-10.jsonl.gz"), "wt", encoding="utf-8") as f:
            f.write("\n".join(LINES) + "\n")
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.stop()

    def open(self, ctx=None):
        ctx = ctx or self.browser.new_context(viewport={"width": 426, "height": 803})
        page = ctx.new_page()
        self.outside = []
        page.on("request", lambda r: self.outside.append(r.url) if not r.url.startswith(self.server.base) and not r.url.endswith("localhost:11434/api/ps") and not r.url.startswith("blob:") and not r.url.startswith("data:") else None)
        page.goto(self.server.base + URL)
        page.wait_for_function("window.__wikiReady === true")
        return ctx, page

    def test_server_import_runs_in_the_background_and_survives_cleared_browser_data(self):
        ctx, page = self.open()
        try:
            page.click("#tabs [data-tab=quellen]")
            page.wait_for_selector("#srv-panel:not([hidden])")
            self.assertTrue(page.locator("#imp-panel").is_hidden(), "with the server import, the browser import is hidden")
            self.assertIn("ZIM", page.inner_text("#p-quellen"))
            self.assertIn("docHeinz", page.inner_text("#p-quellen"), "the explanation names the dictionary lookup in docHeinz")
            self.assertIn("wikipedia-de_2026-10.jsonl.gz", page.inner_text("#srv-files"))
            page.click("#srv-files [data-srv]")
            page.wait_for_function("document.querySelector('#quellen').textContent.includes('complete')", timeout=20000)
            self.assertIn("Wikipedia (de, offline)", page.inner_text("#quellen"))
            page.click("#tabs [data-tab=stoebern]")
            page.fill("#q", "socr")
            page.wait_for_selector(".wh-hit")
            self.assertEqual(page.locator(".wh-hit b").first.inner_text(), "Sokrates")
            n = page.evaluate("""() => new Promise((res) => { const r = indexedDB.open('heinz_wikiheinz'); r.onsuccess = () => { const c = r.result.transaction('eintraege').objectStore('eintraege').count(); c.onsuccess = () => { r.result.close(); res(c.result); }; }; })""")
            self.assertEqual(n, 0, "nothing of the Wikipedia lies in the browser, it is on the server")
            self.assertEqual(self.outside, [], "no request leaves the device")
        finally:
            ctx.close()
        ctx2, page2 = self.open()        # a new context = cleared browser data
        try:
            page2.click("#tabs [data-tab=quellen]")
            page2.wait_for_function("document.querySelector('#quellen').textContent.includes('complete')")
            page2.click("#tabs [data-tab=stoebern]")
            page2.fill("#q", "koln")
            page2.wait_for_selector(".wh-hit b:text-is('Köln')")
            page2.click(".wh-hit")
            page2.wait_for_selector("#v-art:not([hidden])")
            self.assertIn("am Rhein", page2.inner_text("#a-text"))
        finally:
            ctx2.close()


if __name__ == "__main__":
    unittest.main()
