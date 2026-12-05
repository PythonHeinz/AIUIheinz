"""Backup tests (lib/shared/sicherung.js, tools/sicherung/) with Playwright and real IndexedDB in Chromium (strand AIUIheinz-Sicherung).

Run: python3 tests/test_sicherung.py
Idea: browser context A holds data in all databases of the tools; the page "Sicherung" writes one file; a fresh context B (what Chrome looks like after
"clear cookies and site data") restores it through the page and the data must be there again. Only simulated in Chromium on the test machine; the Pixel is open (docs/HANDYTEST.md).
"""
import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

VIEWPORT = {"width": 426, "height": 803}

SEED = """async () => {
  const open = (name, ver, up) => new Promise((ok, no) => { const r = indexedDB.open(name, ver); r.onupgradeneeded = () => up(r.result); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const done = (tx) => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => no(tx.error); });
  // docHeinz as the app builds it (version 3, with the dictionary stores that are not backed up)
  let db = await open('docheinz', 3, (d) => {
    d.createObjectStore('books', { keyPath: 'id' }); d.createObjectStore('files', { keyPath: 'id' }); d.createObjectStore('texts', { keyPath: 'id' }); d.createObjectStore('dictmeta', { keyPath: 'id' });
    const x = d.createObjectStore('dict', { autoIncrement: true }); x.createIndex('w', 'w'); });
  let tx = db.transaction(['books', 'files', 'texts', 'dict'], 'readwrite');
  tx.objectStore('books').put({ id: 'b1', title: 'Ein Buch', pos: 0.42, added: new Date(1700000000000) });
  tx.objectStore('files').put({ id: 'b1', blob: new Blob(['EPUB-BYTES-\\u00e4\\u00f6\\u00fc'], { type: 'application/epub+zip' }) });
  tx.objectStore('texts').put({ id: 'b1', key: 'k', chapters: ['eins', 'zwei'] });
  tx.objectStore('dict').put({ w: 'x', d: 'never backed up' });
  await done(tx); db.close();
  // Mein Wiki and an imported Wikipedia source (not backed up: it can be rebuilt)
  db = await open('heinz_wikiheinz', 1, (d) => { d.createObjectStore('quellen', { keyPath: 'id' }); d.createObjectStore('eintraege', { keyPath: ['q', 'k', 't'] }); });
  tx = db.transaction(['quellen', 'eintraege'], 'readwrite');
  tx.objectStore('quellen').put({ id: 'mein-wiki', name: 'Mein Wiki', art: 'eigen' }); tx.objectStore('quellen').put({ id: 'wikipedia-de', name: 'Wikipedia', art: 'import' });
  tx.objectStore('eintraege').put({ q: 'mein-wiki', k: 'rezept', t: 'Rezept', text: 'Brot' }); tx.objectStore('eintraege').put({ q: 'wikipedia-de', k: 'berg', t: 'Berg', text: 'Fels' });
  await done(tx); db.close();
  // heinzPAD, Studio (out-of-line keys), Filter
  db = await open('heinz_heinzpad', 1, (d) => { d.createObjectStore('klaenge', { keyPath: 'id' }); d.createObjectStore('sets', { keyPath: 'id' }); });
  tx = db.transaction(['klaenge', 'sets'], 'readwrite'); tx.objectStore('klaenge').put({ id: 'k1', blob: new Blob([new Uint8Array([1, 2, 3, 250])]), name: 'Kick' }); tx.objectStore('sets').put({ id: 's1', pads: ['k1', null] }); await done(tx); db.close();
  db = await open('heinz_studio', 1, (d) => { ['bilder', 'meta', 'kv'].forEach((n) => d.createObjectStore(n)); });
  tx = db.transaction(['bilder', 'meta', 'kv'], 'readwrite'); tx.objectStore('bilder').put({ blob: new Blob(['PNG']) }, 'i1'); tx.objectStore('meta').put({ id: 'i1', thumb: new Blob(['T'], { type: 'image/png' }) }, 'i1'); tx.objectStore('kv').put({ $ref: 1, n: NaN }, 'doc:i1'); await done(tx); db.close();
  db = await open('heinz_filter', 1, (d) => d.createObjectStore('kv')); tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put({ liste: ['a', 'b'], f32: new Float32Array([1.5, 2.5]), m: new Map([[1, 'x']]), s: new Set([1, 2]), u: undefined, d: new Date(5) }, ['k', 1]); await done(tx); db.close();
  // the rebuildable index must never be saved
  db = await open('heinz_embed', 1, (d) => d.createObjectStore('meta', { keyPath: 'quelle' })); tx = db.transaction('meta', 'readwrite'); tx.objectStore('meta').put({ quelle: 'q' }); await done(tx); db.close();
  // the main database: settings and one image
  const m = await import('/lib/store.js'); await m.HeinzStore.open();
  await m.HeinzStore.set('heinz_settings', { lang: 'de', provider: 'ollama' }); await m.HeinzStore.set('heinz_keys', { openai: 'SECRET-KEY' });
  const h = await new Promise((ok, no) => { const r = indexedDB.open('heinz'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  tx = h.transaction('media', 'readwrite'); tx.objectStore('media').put({ id: 'm1', mime: 'image/png', blob: new Blob(['IMG'], { type: 'image/png' }) }, 'm1'); await done(tx); h.close();
  await new Promise((r) => setTimeout(r, 300));
}"""

READ = """async () => {
  const open = (name) => new Promise((ok, no) => { const r = indexedDB.open(name); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const all = (db, s) => new Promise((ok, no) => { const r = db.transaction(s).objectStore(s).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const out = {}; out.names = (await indexedDB.databases()).map((d) => d.name).sort();
  let db = await open('docheinz'); out.docStores = [...db.objectStoreNames].sort(); const b = await all(db, 'books'), f = await all(db, 'files'); out.book = b[0]; out.bookDateOk = b[0].added instanceof Date && b[0].added.getTime() === 1700000000000;
  out.file = await f[0].blob.text(); out.fileType = f[0].blob.type; out.texts = (await all(db, 'texts'))[0]; db.close();
  db = await open('heinz_wikiheinz'); out.quellen = (await all(db, 'quellen')).map((x) => x.id); out.eintraege = (await all(db, 'eintraege')).map((x) => x.t); db.close();
  db = await open('heinz_heinzpad'); const k = (await all(db, 'klaenge'))[0]; out.klang = [...new Uint8Array(await k.blob.arrayBuffer())]; out.set = (await all(db, 'sets'))[0]; db.close();
  db = await open('heinz_studio'); out.bild = await (await all(db, 'bilder'))[0].blob.text(); const kv = await all(db, 'kv'); out.kv = { ref: kv[0].$ref, nan: Number.isNaN(kv[0].n) }; out.thumb = (await all(db, 'meta'))[0].thumb.type; db.close();
  db = await open('heinz_filter'); const v = (await all(db, 'kv'))[0];
  out.filter = { liste: v.liste, f32: Array.from(v.f32), f32cls: v.f32.constructor.name, m: Array.from(v.m), s: Array.from(v.s), hasU: 'u' in v, u: v.u === undefined, d: v.d.getTime() }; db.close();
  db = await open('heinz'); out.media = (await all(db, 'media')).map((x) => x.id); db.close();
  return out; }"""


class SicherungTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()
        cls.tmp = tempfile.mkdtemp(prefix="heinz-sicherung-")
        cls.datei = os.path.join(cls.tmp, "sicherung.heinzbak")
        # context A: fill everything, back up through the page
        ctx = cls.browser.new_context(viewport=VIEWPORT, accept_downloads=True)
        page = ctx.new_page()
        cls.errors = []
        page.on("pageerror", lambda e: cls.errors.append(str(e)))
        page.goto(cls.srv.base + "/tools/sicherung/index.html")
        page.wait_for_selector("html[data-heinz-sicherung=ready]", timeout=15000)
        page.evaluate(SEED)
        page.reload()
        page.wait_for_selector("html[data-heinz-sicherung=ready]", timeout=15000)
        cls.liste_a = page.inner_text("#list")
        cls.last_vorher = page.inner_text("#last")
        with page.expect_download() as d:
            page.click("#b-save")
        d.value.save_as(cls.datei)
        page.wait_for_selector("#msg.ok", timeout=15000)
        cls.msg_a = page.inner_text("#msg")
        cls.last_nachher = page.inner_text("#last")
        ctx.close()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.srv.stop()

    def neue_seite(self, accept=False):
        ctx = self.browser.new_context(viewport=VIEWPORT)
        page = ctx.new_page()
        self.errs = []
        page.on("pageerror", lambda e: self.errs.append(str(e)))
        self.addCleanup(ctx.close)
        page.goto(self.srv.base + "/tools/sicherung/index.html")
        page.wait_for_selector("html[data-heinz-sicherung=ready]", timeout=15000)
        return page

    def test_a_sichern_zeigt_inhalt_und_datei_ist_gueltig(self):
        self.assertEqual(self.errors, [])
        self.assertIn("docHeinz", self.liste_a)
        self.assertIn("Mein Wiki", self.liste_a)
        self.assertNotIn("embed", self.liste_a.lower())                   # the rebuildable index is not offered
        self.assertIn("Noch keine Sicherung", self.last_vorher) if "Noch" in self.last_vorher else self.assertIn("No backup", self.last_vorher)
        self.assertTrue(os.path.getsize(self.datei) > 200)
        with open(self.datei, "rb") as f:
            kopf = f.readline()
            self.assertEqual(kopf, b"HEINZ-SICHERUNG 1\n")
            f.seek(-11, 2)
            self.assertEqual(f.read(), b"HEINZ-ENDE\n")
        self.assertIn("heinz-sicherung-", self.msg_a)
        self.assertRegex(self.last_nachher, r"(Letzte Sicherung|Last backup):")

    def test_b_api_schluessel_nicht_in_der_datei(self):
        with open(self.datei, "rb") as f:
            raw = f.read()
        self.assertNotIn(b"SECRET-KEY", raw)
        self.assertNotIn(b"never backed up", raw)                          # docHeinz dictionary store
        self.assertNotIn(b"Fels", raw)                                     # imported Wikipedia source
        self.assertIn(b"Brot", raw)                                        # Mein Wiki entry

    def test_c_rundlauf_in_frischem_browser(self):
        page = self.neue_seite()
        names0 = page.evaluate("async () => (await indexedDB.databases()).map((d) => d.name)")
        self.assertNotIn("docheinz", names0)
        page.set_input_files("#f-pick", self.datei)
        page.wait_for_selector("#b-restore", timeout=10000)
        self.assertIn("docHeinz", page.inner_text("#load-info"))
        page.click("#b-restore")                                           # first click arms
        self.assertIn("danger", page.get_attribute("#b-restore", "class"))
        page.click("#b-restore")
        page.wait_for_selector("#msg.ok", timeout=20000)
        self.assertEqual(self.errs, [])
        r = page.evaluate(READ)
        self.assertEqual(r["book"]["title"], "Ein Buch"); self.assertTrue(r["bookDateOk"])
        self.assertEqual(r["file"], "EPUB-BYTES-äöü"); self.assertEqual(r["fileType"], "application/epub+zip")
        self.assertEqual(r["texts"]["chapters"], ["eins", "zwei"])
        self.assertEqual(r["docStores"], ["books", "files", "texts"])      # no dictionary stores
        self.assertEqual(r["quellen"], ["mein-wiki"]); self.assertEqual(r["eintraege"], ["Rezept"])
        self.assertEqual(r["klang"], [1, 2, 3, 250]); self.assertEqual(r["set"]["pads"], ["k1", None])
        self.assertEqual(r["bild"], "PNG"); self.assertEqual(r["thumb"], "image/png")
        self.assertEqual(r["kv"], {"ref": 1, "nan": True})                 # key `$ref` and NaN survive
        f = r["filter"]
        self.assertEqual(f["liste"], ["a", "b"]); self.assertEqual(f["f32"], [1.5, 2.5]); self.assertEqual(f["f32cls"], "Float32Array")
        self.assertEqual(f["m"], [[1, "x"]]); self.assertEqual(f["s"], [1, 2]); self.assertTrue(f["hasU"] and f["u"]); self.assertEqual(f["d"], 5)
        self.assertEqual(r["media"], ["m1"])
        self.assertNotIn("heinz_embed", r["names"])
        settings = page.evaluate("async () => { const m = await import('/lib/store.js'); await m.HeinzStore.open(); return [m.HeinzStore.get('heinz_settings', null), m.HeinzStore.get('heinz_keys', null)]; }")
        self.assertEqual(settings[0]["lang"], "de"); self.assertIsNone(settings[1])
        # the app opens the restored docheinz with its own version 3 and gets the missing stores
        stores = page.evaluate("""() => new Promise((ok, no) => { const r = indexedDB.open('docheinz', 3);
            r.onupgradeneeded = () => { const d = r.result; ['books', 'files', 'texts', 'dictmeta'].forEach((n) => { if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: 'id' }); });
              if (!d.objectStoreNames.contains('dict')) { const x = d.createObjectStore('dict', { autoIncrement: true }); x.createIndex('w', 'w'); } };
            r.onsuccess = () => { const s = [...r.result.objectStoreNames].sort(); r.result.close(); ok(s); }; r.onerror = () => no(r.error); })""")
        self.assertEqual(stores, ["books", "dict", "dictmeta", "files", "texts"])

    def test_d_teilauswahl_beim_einspielen(self):
        page = self.neue_seite()
        page.set_input_files("#f-pick", self.datei)
        page.wait_for_selector("#b-restore", timeout=10000)
        page.evaluate("() => document.querySelectorAll('#load-info input[data-db]').forEach((c) => { c.checked = c.getAttribute('data-db') === 'heinz_filter'; })")
        page.evaluate("() => { document.getElementById('r-keys').checked = false; }")
        page.click("#b-restore"); page.click("#b-restore")
        page.wait_for_selector("#msg.ok", timeout=20000)
        names = page.evaluate("async () => (await indexedDB.databases()).map((d) => d.name)")
        self.assertIn("heinz_filter", names); self.assertNotIn("docheinz", names); self.assertNotIn("heinz_wikiheinz", names)

    def test_e_abgeschnittene_und_fremde_datei(self):
        page = self.neue_seite()
        cut = os.path.join(self.tmp, "cut.heinzbak")
        with open(self.datei, "rb") as f, open(cut, "wb") as g:
            g.write(f.read()[:-40])
        page.set_input_files("#f-pick", cut)
        page.wait_for_selector("#msg.err", timeout=10000)
        self.assertEqual(page.locator("#b-restore").count(), 0)
        self.assertEqual(page.evaluate("async () => (await indexedDB.databases()).map((d) => d.name).includes('docheinz')"), False)
        bad = os.path.join(self.tmp, "bad.json")
        with open(bad, "w") as f:
            f.write('{"app": "heinz-ui"}')
        page.set_input_files("#f-pick", bad)
        page.wait_for_function("() => document.getElementById('msg').textContent.length > 0 && document.querySelector('#b-restore') === null")
        self.assertEqual(page.locator("#b-restore").count(), 0)
        self.assertEqual(self.errs, [])

    def test_f_nichts_gewaehlt_und_eine_zweite_sicherung_ueber_bestehendes(self):
        # restoring over an existing, partly different state merges: same keys overwritten, others stay
        page = self.neue_seite()
        page.evaluate("""async () => { const r = indexedDB.open('heinz_filter', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv');
            await new Promise((ok) => { r.onsuccess = () => ok(); }); const tx = r.result.transaction('kv', 'readwrite'); tx.objectStore('kv').put('stay', 'other'); await new Promise((ok) => { tx.oncomplete = ok; }); r.result.close(); }""")
        page.set_input_files("#f-pick", self.datei)
        page.wait_for_selector("#b-restore", timeout=10000)
        page.click("#b-restore"); page.click("#b-restore")
        page.wait_for_selector("#msg.ok", timeout=20000)
        n = page.evaluate("""async () => { const r = indexedDB.open('heinz_filter'); await new Promise((ok) => { r.onsuccess = () => ok(); });
            const g = r.result.transaction('kv').objectStore('kv').getAllKeys(); await new Promise((ok) => { g.onsuccess = () => ok(); }); const k = g.result.map(String).sort(); r.result.close(); return k; }""")
        self.assertEqual(n, ["k,1", "other"])
    def test_i_viele_datensaetze_und_grosse_blobs(self):
        # more records than one batch (400) and a blob larger than the byte limit of a batch (12 MB): the reader has to jump over binary parts
        ctx = self.browser.new_context(viewport=VIEWPORT, accept_downloads=True)
        self.addCleanup(ctx.close)
        page = ctx.new_page()
        page.goto(self.srv.base + "/tools/sicherung/index.html")
        page.wait_for_selector("html[data-heinz-sicherung=ready]", timeout=15000)
        page.evaluate("""async () => {
            const db = await new Promise((ok, no) => { const r = indexedDB.open('heinz_filter', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
            const tx = db.transaction('kv', 'readwrite'), st = tx.objectStore('kv');
            for (let i = 0; i < 1250; i++) st.put({ i, text: 'zeile \u00e4 ' + i + ' ' + 'x'.repeat(1500) }, 'k' + String(i).padStart(5, '0'));
            await new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = () => no(tx.error); });
            db.close();
            const d2 = await new Promise((ok, no) => { const r = indexedDB.open('heinz_studio', 1); r.onupgradeneeded = () => ['bilder', 'meta', 'kv'].forEach((n) => r.result.createObjectStore(n)); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
            const big = new Uint8Array(14 * 1048576); for (let i = 0; i < big.length; i += 4096) big[i] = (i / 4096) % 251;
            const t2 = d2.transaction('bilder', 'readwrite'); t2.objectStore('bilder').put({ blob: new Blob([big]) }, 'gross'); t2.objectStore('bilder').put({ blob: new Blob(['klein']) }, 'zz');
            await new Promise((ok, no) => { t2.oncomplete = ok; t2.onerror = () => no(t2.error); }); d2.close(); }""")
        page.reload()
        page.wait_for_selector("html[data-heinz-sicherung=ready]", timeout=15000)
        datei = os.path.join(self.tmp, "gross.heinzbak")
        with page.expect_download() as d:
            page.click("#b-save")
        d.value.save_as(datei)
        page.wait_for_selector("#msg.ok", timeout=60000)
        self.assertGreater(os.path.getsize(datei), 14 * 1048576)
        page2 = self.neue_seite()
        page2.set_input_files("#f-pick", datei)
        page2.wait_for_selector("#b-restore", timeout=20000)
        page2.click("#b-restore"); page2.click("#b-restore")
        page2.wait_for_selector("#msg.ok", timeout=60000)
        r = page2.evaluate("""async () => {
            const open = (n) => new Promise((ok, no) => { const r = indexedDB.open(n); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
            let db = await open('heinz_filter'); const c = await new Promise((ok) => { const q = db.transaction('kv').objectStore('kv').count(); q.onsuccess = () => ok(q.result); });
            const l = await new Promise((ok) => { const q = db.transaction('kv').objectStore('kv').get('k01249'); q.onsuccess = () => ok(q.result); }); db.close();
            db = await open('heinz_studio'); const g = await new Promise((ok) => { const q = db.transaction('bilder').objectStore('bilder').get('gross'); q.onsuccess = () => ok(q.result); });
            const k = await new Promise((ok) => { const q = db.transaction('bilder').objectStore('bilder').get('zz'); q.onsuccess = () => ok(q.result); });
            const b = new Uint8Array(await g.blob.arrayBuffer()); db.close();
            return { count: c, last: l.i, lastText: l.text.slice(0, 12), size: b.length, b1: b[4096], b2: b[4096 * 3000], klein: await k.blob.text() }; }""")
        self.assertEqual(r["count"], 1250); self.assertEqual(r["last"], 1249); self.assertEqual(r["lastText"], "zeile \u00e4 1249")
        self.assertEqual(r["size"], 14 * 1048576); self.assertEqual(r["b1"], 1); self.assertEqual(r["b2"], (3000) % 251); self.assertEqual(r["klein"], "klein")
        self.assertEqual(self.errs, [])

    def test_g_hub_zeigt_die_kachel(self):
        ctx = self.browser.new_context(viewport=VIEWPORT)
        self.addCleanup(ctx.close)
        page = ctx.new_page()
        page.add_init_script("localStorage.setItem('heinz_hub2', JSON.stringify({area: 'setup'}))")
        page.goto(self.srv.base + "/")
        page.wait_for_selector("a[href*='tools/sicherung']", timeout=15000)

    def test_h_tool_json_gueltig(self):
        with open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "tools", "sicherung", "tool.json"), encoding="utf-8") as f:
            j = json.load(f)
        self.assertEqual(j["id"], "sicherung")
        for k in ("name", "desc"):
            self.assertTrue(j[k]["en"] and j[k]["de"])
        self.assertEqual(j["area"], "hub2")


if __name__ == "__main__":
    unittest.main()
