"""Storage tests (lib/store.js) with Playwright and a real IndexedDB in Chromium (strand AIUIheinz-Speicher).

Setup (once):  pip install playwright && playwright install chromium
Run:           python3 tests/test_store.py
What is checked here is the browser storage of Chromium on the test machine, not the phone: persistence, quota and eviction on the Pixel are
open (docs/HANDYTEST.md).
"""
import json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server, glocke_leer, glocke_text, glocke_wait
from playwright.sync_api import sync_playwright

VIEWPORT = {"width": 426, "height": 803}  # Pixel 9 Pro

IDB_DUMP = """() => new Promise((res, rej) => {
  const r = indexedDB.open('heinz');
  r.onerror = () => rej(r.error);
  r.onsuccess = () => {
    const db = r.result, names = [...db.objectStoreNames], out = {}, t = db.transaction(names, 'readonly');
    names.forEach(n => { out[n] = {}; const c = t.objectStore(n).openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { out[n][cur.key] = cur.value; cur.continue(); } }; });
    t.oncomplete = () => { db.close(); res(out); };
  };
})"""

CHATS = [{"id": 1, "title": "first", "mode": "wilson", "messages": [{"role": "user", "content": "Hi"}], "ts": "", "model": "m"},
         {"id": 2, "title": "second", "mode": "heinz", "messages": [], "ts": "", "model": "m"}]
SERIES = {"unfinished": False, "meta": {"planned": 3, "model": "m", "provider": "ollama", "spec": {}, "prompts": ["a"], "fixed": {}},
          "runs": [{"n": i, "prompt": "a", "params": {}, "answer": "x", "stats": {}, "totalMs": 1000, "checks": []} for i in (1, 2, 3)]}


class StoreTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.srv.stop()

    def new_page(self):
        ctx = self.browser.new_context(viewport=VIEWPORT)
        page = ctx.new_page()
        self.errors = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        page.route("**/localhost:11434/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"models":[]}'))
        page.route("**/127.0.0.1:9379/**", lambda r: r.abort())
        self.addCleanup(ctx.close)
        return page

    def dash(self, page):
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)

    def reload_dash(self, page):
        page.reload()
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)

    def ls(self, page, key):
        return page.evaluate("k => localStorage.getItem(k)", key)

    # ---- write, reload ----
    def test_conversations_and_results_live_in_indexeddb_small_switches_stay_in_localstorage(self):
        page = self.new_page()
        self.dash(page)
        page.evaluate("([c, s]) => Promise.all([HeinzStore.set('heinz_chats', c), HeinzStore.set('heinz_series', s), HeinzStore.set('heinz_lab', {x: 1})])", [CHATS, SERIES])
        self.reload_dash(page)
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_chats', null)"), CHATS)
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_series', null)"), SERIES)
        dump = page.evaluate(IDB_DUMP)
        self.assertEqual(json.loads(dump["conversations"]["heinz_chats"]), CHATS)
        self.assertEqual(json.loads(dump["results"]["heinz_series"]), SERIES)
        self.assertEqual(dump["media"], {}, "media store is prepared and empty")
        self.assertIsNone(self.ls(page, "heinz_chats"), "no copy of the conversations in localStorage")
        self.assertIsNone(self.ls(page, "heinz_series"))
        self.assertEqual(json.loads(self.ls(page, "heinz_lab")), {"x": 1})
        self.assertNotIn("heinz_lab", dump["conversations"])
        self.assertEqual(page.evaluate("HeinzStore.info().backend"), "indexeddb")
        self.assertEqual(self.errors, [])

    def test_remove_deletes_from_indexeddb(self):
        page = self.new_page()
        self.dash(page)
        page.evaluate("c => HeinzStore.set('heinz_chats', c)", CHATS)
        page.evaluate("HeinzStore.remove('heinz_chats')")
        self.reload_dash(page)
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_chats', [])"), [])
        self.assertNotIn("heinz_chats", page.evaluate(IDB_DUMP)["conversations"])

    # ---- migration ----
    def seed_old(self, page):
        page.evaluate("""([c, s]) => {
            localStorage.setItem('heinz_chats', JSON.stringify(c)); localStorage.setItem('heinz_series', JSON.stringify(s));
            localStorage.setItem('heinz_current', JSON.stringify({messages: [{role: 'user', content: 'x'}], model: 'm'}));
        }""", [CHATS, SERIES])

    def test_migration_copies_the_old_localstorage_data_and_leaves_the_old_entries_in_place(self):
        page = self.new_page()
        self.dash(page)
        self.seed_old(page)
        old_chats = self.ls(page, "heinz_chats")
        self.reload_dash(page)
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_chats', null)"), CHATS)
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_series', null)"), SERIES)
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_current', null)")["model"], "m")
        dump = page.evaluate(IDB_DUMP)
        self.assertEqual(dump["conversations"]["heinz_chats"], old_chats, "exact copy")
        self.assertIn("heinz_series", dump["results"])
        self.assertEqual(self.ls(page, "heinz_chats"), old_chats, "old entry stays (way back stays open)")
        flag = json.loads(self.ls(page, "heinz_idb_migration"))["done"]
        self.assertEqual(sorted(flag), ["heinz_chats", "heinz_current", "heinz_series"])
        self.assertEqual(flag["heinz_chats"]["n"], 2, "count recorded")
        self.assertEqual(flag["heinz_series"]["n"], 1, "one object, counted as 1")
        self.assertEqual(page.evaluate("HeinzStore.info().problems"), [])

    def test_companion_data_is_moved_to_indexeddb_and_new_writes_go_there(self):
        page = self.new_page()
        self.dash(page)
        page.evaluate("""() => { localStorage.setItem('heinz_companion', JSON.stringify({ liste: [{ id: 'a', name: 'Test' }] }));
            localStorage.setItem('heinz_companion_chat_a', JSON.stringify([{ rolle: 'user', text: 'Hi', zeit: 1 }]));
            localStorage.setItem('heinz_companion_entwurf', 'x'); }""")
        self.reload_dash(page)
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_companion_chat_a', null)")[0]["text"], "Hi")
        page.evaluate("HeinzStore.set('heinz_companion_chat_b', [{ rolle: 'user', text: 'Neu', zeit: 2 }])")
        page.wait_for_timeout(300)
        conv = page.evaluate(IDB_DUMP)["conversations"]
        self.assertEqual(sorted(k for k in conv if k.startswith("heinz_companion")), ["heinz_companion", "heinz_companion_chat_a", "heinz_companion_chat_b"])
        self.assertIsNone(self.ls(page, "heinz_companion_chat_b"), "new writes no longer fill localStorage")
        self.assertEqual(self.ls(page, "heinz_companion_entwurf"), "x", "the small draft stays in localStorage")
        self.assertIn("heinz_companion_chat_a", page.evaluate("HeinzStore.exportAll(false)"), "still part of the backup")
        self.assertEqual(page.evaluate("HeinzStore.info().problems"), [])

    def test_a_list_emptied_after_the_migration_does_not_come_back_from_the_old_copy(self):
        page = self.new_page()
        self.dash(page)
        self.seed_old(page)
        self.reload_dash(page)
        page.evaluate("HeinzStore.remove('heinz_chats')")
        self.reload_dash(page)
        self.assertIsNotNone(self.ls(page, "heinz_chats"), "old copy still there")
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_chats', [])"), [], "but it is not read again")

    def test_a_copy_that_differs_is_detected_and_the_old_data_stays_in_use(self):
        """Mutation: the copy is written with one extra character. The check must catch it, keep working from localStorage and say so."""
        page = self.new_page()
        self.dash(page)
        self.seed_old(page)
        page.add_init_script("(() => { const p = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v, k) { return p.call(this, typeof v === 'string' ? v + ' ' : v, k); }; })()")
        self.reload_dash(page)
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_chats', null)"), CHATS, "nothing lost")
        info = page.evaluate("HeinzStore.info()")
        self.assertEqual(info["backend"], "localstorage")
        self.assertIn("migrate", [p["code"] for p in info["problems"]])
        self.assertIsNone(self.ls(page, "heinz_idb_migration"), "not marked as moved")
        self.assertEqual(page.evaluate(IDB_DUMP)["conversations"], {}, "no half copy stays behind")
        glocke_wait(page, "store-note")
        self.assertIn("old data stays in use", glocke_text(page, "store-note"))
        # writes go to localStorage and are not lost
        page.evaluate("HeinzStore.set('heinz_chats', [])")
        self.assertEqual(self.ls(page, "heinz_chats"), "[]")

    # ---- fallback ----
    def test_without_indexeddb_everything_works_from_localstorage_with_a_visible_note_on_both_pages(self):
        page = self.new_page()
        page.add_init_script("Object.defineProperty(window, 'indexedDB', { value: undefined, configurable: true })")
        self.dash(page)
        info = page.evaluate("HeinzStore.info()")
        self.assertEqual(info["backend"], "localstorage")
        self.assertEqual([p["code"] for p in info["problems"]], ["fallback"])
        glocke_wait(page, "store-note")
        self.assertIn("not available", glocke_text(page, "store-note"))
        self.assertIn("blinkt", page.get_attribute("#bell", "class"), "orange and blinking until fixed or acknowledged")
        self.assertIn("warn", page.get_attribute("#bell", "class"))
        page.evaluate("c => HeinzStore.set('heinz_chats', c)", CHATS)
        self.assertEqual(json.loads(self.ls(page, "heinz_chats")), CHATS)
        self.reload_dash(page)
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_chats', null)"), CHATS)
        page.click("button.burger-btn")
        page.evaluate("HeinzDashboard.showPage('update')")
        page.wait_for_function("document.getElementById('store-status').textContent.indexOf('fallback') > -1")
        # language switch re-renders the message in the bell
        page.evaluate("HeinzDashboard.toggleLang()")
        page.wait_for_function("document.getElementById('mv-list').textContent.indexOf('nicht verfügbar') > -1")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        glocke_wait(page, "store-note")
        self.assertEqual(self.errors, [])

    # ---- quota ----
    def test_a_full_storage_stops_the_write_keeps_the_old_value_and_says_so(self):
        page = self.new_page()
        self.dash(page)
        page.evaluate("c => HeinzStore.set('heinz_chats', c)", CHATS)
        page.evaluate("(() => { IDBObjectStore.prototype.put = function () { throw new DOMException('full', 'QuotaExceededError'); }; })()")
        page.evaluate("HeinzStore.set('heinz_chats', [])")
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_chats', null)"), CHATS, "old value is back")
        self.assertIn("quota", [p["code"] for p in page.evaluate("HeinzStore.info().problems")])
        glocke_wait(page, "store-note")
        self.assertIn("Storage is full", glocke_text(page, "store-note"))

    # ---- backup ----
    def test_backup_export_has_the_moved_keys_but_no_keys_and_no_marker_and_old_backups_import(self):
        page = self.new_page()
        self.dash(page)
        self.seed_old(page)
        self.reload_dash(page)
        page.evaluate("HeinzStore.set('heinz_keys', {custom: 'SECRET'})")
        data = page.evaluate("HeinzStore.exportAll(false)")
        self.assertIn("heinz_chats", data)
        self.assertEqual(json.loads(data["heinz_chats"]), CHATS)
        self.assertNotIn("heinz_keys", data)
        self.assertNotIn("heinz_idb_migration", data)
        self.assertIn("heinz_keys", page.evaluate("HeinzStore.exportAll(true)"))
        # a backup file of the old version: plain strings per key, including the marker key of a foreign device (ignored)
        old = {"heinz_chats": json.dumps([CHATS[1]]), "heinz_settings": json.dumps({"lang": "de"}), "heinz_idb_migration": "{}", "other": "x"}
        page.evaluate("d => HeinzStore.importAll(d)", old)
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_chats', null)"), [CHATS[1]])
        self.reload_dash(page)
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_chats', null)"), [CHATS[1]], "imported into IndexedDB, survives reload")
        self.assertEqual(json.loads(self.ls(page, "heinz_settings"))["lang"], "de")
        self.assertNotEqual(self.ls(page, "heinz_idb_migration"), "{}")
        self.assertIsNone(self.ls(page, "other"))

    # ---- mailbox between tools (heinz_postfach, 26.11.2026) ----
    # ---- optional database name (strand AIUIheinz-Portierung: a ported package keeps its data apart from the hub) ----
    def blank_store_page(self):
        page = self.new_page()
        page.route("**/_blank.html", lambda r: r.fulfill(status=200, content_type="text/html", body="<!doctype html><title>x</title>"))
        page.goto(self.srv.base + "/_blank.html")
        return page

    def idb_names(self, page):
        return sorted(d["name"] for d in page.evaluate("indexedDB.databases()"))

    def test_the_database_name_is_heinz_without_configure(self):
        page = self.blank_store_page()
        page.evaluate("import('/lib/store.js').then(m => m.HeinzStore.open())")
        page.evaluate("HeinzStore.set('heinz_chats', [{id: 1}])")
        self.assertEqual(self.idb_names(page), ["heinz"])

    def test_configure_opens_another_database_and_the_key_prefix_and_backup_stay_the_same(self):
        page = self.blank_store_page()
        self.assertEqual(page.evaluate("import('/lib/store.js').then(m => m.HeinzStore.configure({ db: 'paket-x' }))"), "paket-x")
        page.evaluate("HeinzStore.open()")
        page.evaluate("HeinzStore.set('heinz_chats', [{id: 7}])")
        page.evaluate("HeinzStore.set('heinz_settings', {lang: 'de'})")
        self.assertEqual(self.idb_names(page), ["paket-x"], "no database called heinz")
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_chats', [])"), [{"id": 7}])
        data = page.evaluate("HeinzStore.exportAll(false)")
        self.assertEqual(sorted(data), ["heinz_chats", "heinz_settings"], "keys still start with heinz, the backup format is unchanged")

    def test_configure_after_open_and_invalid_names_change_nothing(self):
        page = self.blank_store_page()
        self.assertEqual(page.evaluate("import('/lib/store.js').then(m => m.HeinzStore.configure({ db: 'a b/../x' }))"), "heinz")
        self.assertEqual(page.evaluate("HeinzStore.configure({ db: 5 })"), "heinz")
        page.evaluate("HeinzStore.open()")
        self.assertEqual(page.evaluate("HeinzStore.configure({ db: 'zu-spaet' })"), "heinz", "too late after open()")
        self.assertEqual(self.idb_names(page), ["heinz"])

    def test_the_hub_pages_do_not_call_configure(self):
        for root, _, files in os.walk(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")):
            if any(x in root for x in (".git", "node_modules", os.sep + "paket", os.sep + "tests", os.sep + "docs")):
                continue
            for f in files:
                if f.endswith((".html", ".js")) and f != "store.js":
                    with open(os.path.join(root, f), encoding="utf-8", errors="ignore") as fh:
                        self.assertNotIn("HeinzStore.configure(", fh.read(), os.path.join(root, f))

    def test_the_mailbox_lives_in_indexeddb_and_is_never_exported_or_imported(self):
        page = self.new_page()
        self.dash(page)
        page.evaluate("HeinzStore.set('heinz_postfach', [{id: 'p1', an: 'wikiheinz'}])")
        dump = page.evaluate(IDB_DUMP)
        self.assertIn("heinz_postfach", dump["results"])
        self.assertIsNone(self.ls(page, "heinz_postfach"), "no copy in localStorage")
        self.assertNotIn("heinz_postfach", page.evaluate("HeinzStore.exportAll(false)"))
        self.assertNotIn("heinz_postfach", page.evaluate("HeinzStore.exportAll(true)"), "not even in the backup with API keys")
        page.evaluate("d => HeinzStore.importAll(d)", {"heinz_postfach": json.dumps([{"id": "fremd"}]), "heinz_settings": json.dumps({"lang": "de"})})
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_postfach', [])"), [{"id": "p1", "an": "wikiheinz"}], "a backup file does not overwrite the mailbox")
        self.assertEqual(self.errors, [])

    def test_reload_reads_a_routed_key_again_that_another_page_wrote(self):
        a = self.new_page()
        self.dash(a)
        b = a.context.new_page()
        b.goto(self.srv.base + "/dashboard.html")
        b.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        b.evaluate("HeinzStore.set('heinz_postfach', [{id: 'p2'}])")
        self.assertEqual(a.evaluate("HeinzStore.get('heinz_postfach', [])"), [], "page A still has the old memory copy")
        a.evaluate("HeinzStore.reload('heinz_postfach')")
        self.assertEqual(a.evaluate("HeinzStore.get('heinz_postfach', [])"), [{"id": "p2"}])
        b.evaluate("HeinzStore.remove('heinz_postfach')")
        a.evaluate("HeinzStore.reload('heinz_postfach')")
        self.assertEqual(a.evaluate("HeinzStore.get('heinz_postfach', [])"), [], "a deleted key disappears after reload")
        self.assertIsNone(a.evaluate("HeinzStore.reload('heinz_settings')"), "keys in localStorage: nothing to do")

    def test_menu_backup_import_reports_a_failed_write(self):
        page = self.new_page()
        self.dash(page)
        page.evaluate("(() => { IDBObjectStore.prototype.put = function () { throw new DOMException('full', 'QuotaExceededError'); }; })()")
        page.evaluate("""() => {
            window.confirm = () => true;
            const f = new File([JSON.stringify({app: 'heinz-ui', data: {heinz_chats: '[]'}})], 'b.json', {type: 'application/json'});
            const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('bk-file'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true }));
        }""")
        page.wait_for_function("document.getElementById('bk-status').textContent.indexOf('could not be written') > -1")

    # ---- status ----
    def test_status_reports_backend_persistence_and_quota(self):
        page = self.new_page()
        self.dash(page)
        st = page.evaluate("HeinzStore.status()")
        self.assertEqual(st["backend"], "indexeddb")
        self.assertIn(st["persisted"], (True, False, None))
        self.assertTrue(st["quota"] is None or st["quota"] > 0)
        page.evaluate("HeinzDashboard.showPage('update')")
        page.wait_for_function("document.getElementById('store-status').textContent.indexOf('IndexedDB') > -1")

    # ---- Chat ----
    def test_heinz_chat_reads_old_conversations_moves_them_and_writes_changes_to_indexeddb(self):
        page = self.new_page()
        page.goto(self.srv.base + "/manifest.webmanifest")     # same origin, no store.js: seeds the old version's data before the first start
        chat = {"id": 111, "title": "Old talk", "ts": 1700000000000, "provider": "ollama", "model": "gemma2:2b",
                "messages": [{"role": "user", "content": "Hello old"}, {"role": "assistant", "content": "Hi again"}]}
        page.evaluate("c => { localStorage.setItem('heinz_slim_chats', JSON.stringify([c])); localStorage.setItem('heinz_slim', JSON.stringify({provider: 'ollama', model: 'gemma2:2b', chat: c.id})); }", chat)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        self.assertIn("Hello old", page.inner_text("#log"))
        self.assertEqual(json.loads(page.evaluate(IDB_DUMP)["conversations"]["heinz_slim_chats"])[0]["id"], 111)
        page.click("#hist")
        page.click("[data-more='111']")
        page.click("[data-act=del][data-id='111']")
        page.wait_for_function("document.querySelectorAll('#chats [data-open]').length === 0")
        for _ in range(50):   # the deletion is written asynchronously: reload only after it is stored (the test was flaky on a busy machine, 12.11.2026)
            if json.loads(page.evaluate(IDB_DUMP)["conversations"]["heinz_slim_chats"]) == []:
                break
            page.wait_for_timeout(100)
        page.reload()
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        self.assertNotIn("Hello old", page.inner_text("#log"))
        self.assertEqual(json.loads(page.evaluate(IDB_DUMP)["conversations"]["heinz_slim_chats"]), [])
        self.assertEqual(self.errors, [])


class SicherungTest(unittest.TestCase):
    """Server copy (docs/agent/AUFTRAG_Sicherung.md): what the pages keep is mirrored to data/speicher/ and comes back into an emptied browser.
    Real server.py, real Chromium; what this does not prove is the behaviour of Chrome on the phone (docs/HANDYTEST.md)."""
    SETTINGS = {"lang": "de"}
    ASSIGN = {"chat": "gemma3:1b", "wiki": "qwen2.5:3b"}      # model assignments: a key written directly, like the engines

    @classmethod
    def setUpClass(cls):
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()

    def setUp(self):
        self.srv = Server(speicher=True).start()
        self.addCleanup(self.srv.stop)

    def page(self, ctx=None):
        ctx = ctx or self.browser.new_context(viewport=VIEWPORT)
        self.addCleanup(ctx.close)
        page = ctx.new_page()
        page.route("**/localhost:11434/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"models":[]}'))
        page.route("**/127.0.0.1:9379/**", lambda r: r.abort())
        return page

    def dash(self, page):
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=20000)

    def on_server(self, key):
        p = os.path.join(self.srv.data, "speicher", key + ".json")
        if not os.path.isfile(p):
            return None
        with open(p, encoding="utf-8") as f:
            return f.read()

    def write_all(self, page):
        page.evaluate("""async (d) => {
            await HeinzStore.set('heinz_settings', d.s);
            await HeinzStore.set('heinz_chats', d.c);
            localStorage.setItem('heinz_engines', JSON.stringify({ollama: ['x']}));      // a direct writer (lib/core.js, lib/providers.js)
            localStorage.setItem('heinz_zuweisung', JSON.stringify(d.a));
            localStorage.setItem('heinz_keys', JSON.stringify({gemini: 'SECRET'}));
            await HeinzStore.sicherungJetzt();
        }""", {"s": self.SETTINGS, "c": CHATS, "a": self.ASSIGN})
        page.wait_for_timeout(300)
        page.evaluate("HeinzStore.sicherungJetzt()")

    def test_values_are_mirrored_but_never_keys_or_mailbox(self):
        page = self.page(); self.dash(page)
        self.assertEqual(page.evaluate("HeinzStore.info().sicherung"), "server")
        self.write_all(page)
        page.evaluate("HeinzStore.set('heinz_postfach', [{id: 'p'}])")
        page.evaluate("HeinzStore.sicherungJetzt()"); page.wait_for_timeout(1200)
        self.assertEqual(json.loads(self.on_server("heinz_settings")), self.SETTINGS)
        self.assertEqual(json.loads(self.on_server("heinz_chats")), CHATS)
        self.assertEqual(json.loads(self.on_server("heinz_engines")), {"ollama": ["x"]})
        self.assertEqual(json.loads(self.on_server("heinz_zuweisung")), self.ASSIGN)
        self.assertIsNone(self.on_server("heinz_keys"), "API keys never leave the browser")
        self.assertIsNone(self.on_server("heinz_postfach"))

    def test_emptied_browser_gets_everything_back(self):
        a = self.page(); self.dash(a); self.write_all(a)
        a.close()
        b = self.page()       # a new context = a browser whose site data was cleared
        errs = []; b.on("pageerror", lambda e: errs.append(str(e)))
        self.dash(b)
        b.wait_for_function("localStorage.getItem('heinz_sicherung') !== null", timeout=10000)
        self.assertEqual(json.loads(b.evaluate("localStorage.getItem('heinz_zuweisung')")), self.ASSIGN)
        self.assertEqual(json.loads(b.evaluate("localStorage.getItem('heinz_engines')")), {"ollama": ["x"]})
        self.assertEqual(b.evaluate("HeinzStore.get('heinz_chats', [])"), CHATS)
        self.assertEqual(b.evaluate("HeinzStore.get('heinz_settings', {}).lang"), "de")
        self.assertIsNone(b.evaluate("localStorage.getItem('heinz_keys')"), "keys were never on the server, so they are not back")
        self.assertEqual(errs, [])

    def test_deleting_in_the_browser_deletes_on_the_server_but_keeps_the_day_copy(self):
        page = self.page(); self.dash(page); self.write_all(page)
        page.evaluate("HeinzStore.set('heinz_chats', [])"); page.evaluate("HeinzStore.sicherungJetzt()"); page.wait_for_timeout(500)
        self.assertEqual(json.loads(self.on_server("heinz_chats")), [])
        page.evaluate("HeinzStore.remove('heinz_chats')"); page.evaluate("HeinzStore.sicherungJetzt()"); page.wait_for_timeout(500)
        self.assertIsNone(self.on_server("heinz_chats"))
        alt = os.path.join(self.srv.data, "speicher", "_alt")
        snaps = [os.path.join(alt, d, "heinz_chats.json") for d in os.listdir(alt)]
        def lese(x):
            with open(x, encoding="utf-8") as f:
                return json.load(f)
        self.assertTrue(any(os.path.isfile(x) and lese(x) == CHATS for x in snaps), "the state of the day before the change is kept")

    def test_a_delete_right_before_a_page_switch_still_reaches_the_server_and_the_key_does_not_come_back(self):
        a = self.page(); self.dash(a)
        a.evaluate("localStorage.setItem('heinz_chat_config', JSON.stringify('k1')); HeinzStore.sicherungJetzt()"); a.wait_for_timeout(1200)
        self.assertIsNotNone(self.on_server("heinz_chat_config"))
        a.evaluate("localStorage.removeItem('heinz_chat_config')")
        a.goto(self.srv.base + "/chat.html")            # leaves at once, before the delay of the delete has passed
        a.wait_for_timeout(1500)
        self.assertIsNone(self.on_server("heinz_chat_config"), "the DELETE survives the page switch")
        self.assertIsNone(a.evaluate("localStorage.getItem('heinz_chat_config')"), "and the key is not restored from the server")

    def test_server_off_page_works_and_catches_up_later(self):
        ctx = self.browser.new_context(viewport=VIEWPORT)
        page = self.page(ctx); self.dash(page)
        self.write_all(page)
        page.route("**/api/speicher**", lambda r: r.abort())          # the server stops answering
        page.evaluate("localStorage.setItem('heinz_zuweisung', JSON.stringify({chat: 'neu'}))"); page.evaluate("HeinzStore.sicherungJetzt()"); page.wait_for_timeout(500)
        self.assertEqual(json.loads(self.on_server("heinz_zuweisung"))["chat"], "gemma3:1b", "the server still holds the old value")
        self.assertEqual(page.evaluate("HeinzStore.info().sicherung"), "fehler")
        self.assertTrue([p for p in page.evaluate("HeinzStore.info().problems") if p["code"] == "sicherung"])
        page.unroute("**/api/speicher**")
        page.reload(); page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=20000)
        page.wait_for_timeout(1500)
        self.assertEqual(json.loads(self.on_server("heinz_zuweisung"))["chat"], "neu", "marked browser: its newer value is pushed at the next start")
        self.assertEqual(json.loads(page.evaluate("localStorage.getItem('heinz_zuweisung')"))["chat"], "neu", "and not overwritten by the older server value")

    def test_without_server_copy_nothing_is_reported_and_all_works(self):
        page = self.page()
        page.route("**/api/speicher**", lambda r: r.fulfill(status=404, body="{}"))
        self.dash(page)
        page.evaluate("HeinzStore.set('heinz_settings', {lang: 'de'})")
        self.assertEqual(page.evaluate("HeinzStore.info().sicherung"), "aus")
        self.assertEqual(page.evaluate("HeinzStore.info().problems"), [])
        self.assertFalse(os.path.isdir(os.path.join(self.srv.data, "speicher")))

    def test_restore_does_not_loop(self):
        a = self.page(); self.dash(a); self.write_all(a); a.close()
        b = self.page(); self.dash(b)
        b.wait_for_function("localStorage.getItem('heinz_sicherung') !== null", timeout=10000)
        b.reload(); b.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=20000)
        self.assertEqual(json.loads(b.evaluate("localStorage.getItem('heinz_zuweisung')")), self.ASSIGN)


if __name__ == "__main__":
    unittest.main(verbosity=2)
