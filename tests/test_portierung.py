"""Portierung (Strang AIUIheinz-Portierung, Phase 0): tools/portierung/paket.py erzeugt aus tools/convert2/ eine eigenstaendige statische App.

Geprueft wird mit einem statischen Server ohne server.py (python3 -m http.server) und Playwright (simuliert, nicht am Geraet).
Lauf:  python3 tests/test_portierung.py
"""
import sys
sys.dont_write_bytecode = True
import filecmp, hashlib, json, os, re, shutil, subprocess, sys, tempfile, time, unittest, urllib.request, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "tools", "portierung"))
import paket as P
from helpers import Server, free_port, ROOT
from playwright.sync_api import sync_playwright

MD = "# Einkauf\n\nText **fett**.\n\n| Name | Menge |\n|---|---|\n| Öl | 5 |\n| Salz | 7 |\n"
GENERATED = {"index.html", "manifest.webmanifest", "paket-start.js", "sw.js"}
ENTRY = "tools/convert2/index.html"


def files_of(base):
    out = []
    for r, _, fs in os.walk(base):
        for f in fs:
            out.append(os.path.relpath(os.path.join(r, f), base).replace(os.sep, "/"))
    return sorted(out)


def tree_hash(base):
    h = hashlib.sha256()
    for f in files_of(base):
        with open(os.path.join(base, f), "rb") as fh:
            h.update(f.encode() + b"\0" + fh.read())
    return h.hexdigest()


class PaketBauTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="heinz-paket-")
        cls.res = P.build("convert2", os.path.join(cls.tmp, "a"))
        cls.dir = cls.res["target"]

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def test_everything_is_byte_equal_to_the_platform_except_the_named_files(self):
        diff = []
        for f in files_of(self.dir):
            if f in GENERATED or f == ENTRY:
                continue
            if not os.path.isfile(os.path.join(ROOT, f)) or not filecmp.cmp(os.path.join(ROOT, f), os.path.join(self.dir, f), shallow=False):
                diff.append(f)
        self.assertEqual(diff, [], "nicht byte-gleich oder nicht in der Plattform")
        self.assertEqual(sorted(set(files_of(self.dir)) - set(self.res["copied"]) - GENERATED - {ENTRY}), [])

    def test_the_entry_page_differs_in_exactly_one_line(self):
        with open(os.path.join(ROOT, ENTRY), encoding="utf-8") as fh:
            a = fh.read().split("\n")
        with open(os.path.join(self.dir, ENTRY), encoding="utf-8") as fh:
            b = fh.read().split("\n")
        self.assertEqual(len(a), len(b))
        d = [(x, y) for x, y in zip(a, b) if x != y]
        self.assertEqual(len(d), 1)
        self.assertEqual(d[0][0], P.MANIFEST_LINE)
        self.assertIn('href="../../manifest.webmanifest"', d[0][1])
        self.assertIn('src="../../paket-start.js"', d[0][1])

    def test_a_second_run_is_byte_equal(self):
        again = P.build("convert2", os.path.join(self.tmp, "b"))["target"]
        self.assertEqual(files_of(self.dir), files_of(again))
        self.assertEqual(tree_hash(self.dir), tree_hash(again))

    def test_only_what_the_tool_needs_is_in_the_package(self):
        fs = files_of(self.dir)
        for nope in ("tools/convert2/tool.json", "tools/convert2/paket.json", "server.py", "lib/providers.js", "lib/store.js.bak"):
            self.assertNotIn(nope, fs)
        self.assertEqual([f for f in fs if f.startswith("tools/") and not f.startswith("tools/convert2/")], [])
        self.assertTrue(all(f.startswith(("tools/convert2/", "lib/", "icons/")) or f in GENERATED for f in fs))

    def test_no_reference_leaves_the_package(self):
        for f in files_of(self.dir):
            if not f.endswith((".html", ".js", ".css")):
                continue
            with open(os.path.join(self.dir, f), encoding="utf-8", errors="ignore") as fh:
                text = fh.read()
            for ref in P.refs_of(f, text):
                self.assertFalse(ref.startswith("/"), "%s: absoluter Pfad %s" % (f, ref))
                rel = P.resolve(f, ref, self.dir)
                self.assertTrue(os.path.isfile(os.path.join(self.dir, rel)), "%s verweist auf %s, das nicht im Paket liegt" % (f, rel))
        # der Einstieg verweist auf das eigene Manifest, nicht auf das des Hubs
        with open(os.path.join(self.dir, ENTRY), encoding="utf-8") as fh:
            self.assertNotIn("/manifest.webmanifest", fh.read().replace("../../manifest.webmanifest", ""))

    def test_manifest_and_service_worker(self):
        with open(os.path.join(self.dir, "manifest.webmanifest"), encoding="utf-8") as fh:
            m = json.load(fh)
        self.assertEqual((m["name"], m["start_url"], m["scope"]), ("Convert2", ENTRY, "./"))
        self.assertTrue(all(os.path.isfile(os.path.join(self.dir, i["src"])) for i in m["icons"]))
        with open(os.path.join(self.dir, "sw.js"), encoding="utf-8") as fh:
            sw = fh.read()
        self.assertIn("var FILES =", sw)
        self.assertNotIn("/api/", sw)
        self.assertIn(ENTRY, sw)

    def test_the_script_is_not_a_tool_of_the_hub(self):
        self.assertFalse(os.path.exists(os.path.join(ROOT, "tools", "portierung", "tool.json")))
        srv = Server().start()
        try:
            ids = [t["id"] for t in json.load(urllib.request.urlopen(srv.base + "/api/tools"))["tools"]]
        finally:
            srv.stop()
        self.assertNotIn("portierung", ids)
        self.assertIn("convert2", ids)


class PaketRegelnTests(unittest.TestCase):
    """Jede Regel des Skripts schlaegt an (Gegenprobe: ohne die Regel waere das Ergebnis gruen)."""

    def setUp(self):
        self.root = tempfile.mkdtemp(prefix="heinz-paket-root-")
        self.addCleanup(shutil.rmtree, self.root, ignore_errors=True)
        for d in ("tools/convert2", "lib", "icons"):
            shutil.copytree(os.path.join(ROOT, d), os.path.join(self.root, d))
        self.out = os.path.join(self.root, "out")

    def edit(self, rel, fn):
        p = os.path.join(self.root, rel)
        with open(p, encoding="utf-8") as fh:
            s = fh.read()
        with open(p, "w", encoding="utf-8") as fh:
            fh.write(fn(s))

    def build(self):
        return P.build("convert2", self.out, root=self.root)

    def test_baseline_builds(self):
        self.build()

    def test_an_import_outside_tool_and_lib_is_refused(self):
        os.makedirs(os.path.join(self.root, "server_nebenan"))
        with open(os.path.join(self.root, "server_nebenan", "x.js"), "w") as fh:
            fh.write("export const x = 1;\n")
        self.edit("tools/convert2/ui/main.js", lambda s: "import '../../../server_nebenan/x.js';\n" + s)
        with self.assertRaisesRegex(P.PaketError, "ausserhalb"):
            self.build()

    def test_a_reference_above_the_package_root_is_refused(self):
        self.edit("tools/convert2/ui/main.js", lambda s: "import '../../../../x.js';\n" + s)
        with self.assertRaisesRegex(P.PaketError, "ausserhalb des Pakets"):
            self.build()

    def test_an_absolute_path_is_refused(self):
        self.edit("tools/convert2/index.html", lambda s: s.replace('href="convert2.css"', 'href="/tools/convert2/convert2.css"'))
        with self.assertRaisesRegex(P.PaketError, "absoluter Pfad"):
            self.build()

    def test_a_missing_file_is_refused(self):
        self.edit("tools/convert2/ui/main.js", lambda s: "import './gibtsnicht.js';\n" + s)
        with self.assertRaisesRegex(P.PaketError, "Datei fehlt"):
            self.build()

    def test_an_unlisted_lib_file_is_refused_and_so_is_an_unused_one(self):
        self.edit("tools/convert2/paket.json", lambda s: s.replace('"lib/icons.svg", ', ""))
        with self.assertRaisesRegex(P.PaketError, "fehlt in paket.json"):
            self.build()
        self.edit("tools/convert2/paket.json", lambda s: s.replace('"lib/core.css"', '"lib/core.css", "lib/icons.svg", "lib/providers.js"'))
        with self.assertRaisesRegex(P.PaketError, "unnoetig"):
            self.build()

    def test_the_database_must_not_be_heinz(self):
        self.edit("tools/convert2/paket.json", lambda s: s.replace('"convert2-app"', '"heinz"'))
        with self.assertRaisesRegex(P.PaketError, "eigener Name"):
            self.build()

    def test_the_entry_needs_exactly_one_manifest_line(self):
        self.edit("tools/convert2/index.html", lambda s: s.replace(P.MANIFEST_LINE, ""))
        with self.assertRaisesRegex(P.PaketError, "nicht genau eine Zeile"):
            self.build()


class PaketFlachTests(unittest.TestCase):
    """Flache Form (INCIheinz): das Paket ist der Inhalt von tools/inciheinz/, Datei fuer Datei byte-gleich, in der Wurzel."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="heinz-paket-flach-")
        cls.res = P.build("inciheinz", os.path.join(cls.tmp, "a"))
        cls.dir = cls.res["target"]
        cls.src = os.path.join(ROOT, "tools", "inciheinz")

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def test_every_file_is_byte_equal_and_nothing_else_is_in_the_package(self):
        want = [f for f in files_of(self.src) if f not in ("tool.json", "paket.json") and f != "src" and not f.startswith("src/")]
        self.assertEqual(files_of(self.dir), want)
        self.assertTrue(any(f.startswith("src/") for f in files_of(self.src)), "die Quelle liegt in tools/inciheinz/src/")
        for f in want:
            self.assertTrue(filecmp.cmp(os.path.join(self.src, f), os.path.join(self.dir, f), shallow=False), f)
        for nope in ("tool.json", "paket.json"):
            self.assertFalse(os.path.exists(os.path.join(self.dir, nope)))
        for need in ("index.html", "sw.js", "manifest.webmanifest", "katalog.json", "ocr/worker.min.js", "wissen/app-landkarte.md", "icon-192.png"):
            self.assertIn(need, want)

    def test_the_service_worker_lists_only_files_that_are_in_the_package(self):
        with open(os.path.join(self.dir, "sw.js"), encoding="utf-8") as fh:
            sw = fh.read()
        liste = json.loads(re.search(r"const SHELL=(\[.*?\]);", sw).group(1))
        fehlt = [f for f in liste if f not in ("./",) and not os.path.isfile(os.path.join(self.dir, f))]
        self.assertEqual(fehlt, [])
        self.assertFalse([f for f in liste if f.startswith("src/")])

    def test_a_second_run_is_byte_equal(self):
        again = P.build("inciheinz", os.path.join(self.tmp, "b"))["target"]
        self.assertEqual(tree_hash(self.dir), tree_hash(again))

    def test_the_manifest_start_url_and_scope_stay_relative(self):
        with open(os.path.join(self.dir, "manifest.webmanifest"), encoding="utf-8") as fh:
            m = json.load(fh)
        self.assertEqual((m["start_url"], m["scope"]), ("./", "./"))

    def test_the_tool_json_does_not_mark_the_page_as_legacy_any_more(self):
        with open(os.path.join(self.src, "tool.json"), encoding="utf-8") as fh:
            d = json.load(fh)
        self.assertFalse(d.get("legacy"))
        self.assertEqual(d["area"], "tools")

    def test_rules_of_the_flat_form(self):
        root = tempfile.mkdtemp(prefix="heinz-paket-flach-root-")
        self.addCleanup(shutil.rmtree, root, ignore_errors=True)
        shutil.copytree(self.src, os.path.join(root, "tools", "inciheinz"))
        out = os.path.join(root, "out")

        def edit(rel, fn):
            p = os.path.join(root, "tools", "inciheinz", rel)
            with open(p, encoding="utf-8") as fh:
                t = fh.read()
            with open(p, "w", encoding="utf-8") as fh:
                fh.write(fn(t))
        P.build("inciheinz", out, root=root)      # Grundlinie
        edit("index.html", lambda t: t.replace("</head>", '<link rel="stylesheet" href="https://evil.example/x.css"></head>', 1))
        with self.assertRaisesRegex(P.PaketError, "fremden Host"):
            P.build("inciheinz", out, root=root)
        edit("index.html", lambda t: t.replace('https://evil.example/x.css', '/lib/core.css', 1))
        with self.assertRaisesRegex(P.PaketError, "absoluter Pfad"):
            P.build("inciheinz", out, root=root)
        edit("index.html", lambda t: t.replace('/lib/core.css', '../../lib/core.css', 1))
        with self.assertRaisesRegex(P.PaketError, "ausserhalb"):
            P.build("inciheinz", out, root=root)
        edit("index.html", lambda t: t.replace('<link rel="stylesheet" href="../../lib/core.css">', "", 1))
        edit("js/zustand.js", lambda t: "import '../../../lib/store.js';\n" + t)
        with self.assertRaisesRegex(P.PaketError, "ausserhalb"):
            P.build("inciheinz", out, root=root)

    def test_the_package_runs_on_a_static_server_with_its_own_database(self):
        port = free_port()
        http = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1", "-d", self.dir], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.addCleanup(lambda: (http.terminate(), http.wait(timeout=5)))
        base = "http://127.0.0.1:%d" % port
        for _ in range(50):
            try:
                urllib.request.urlopen(base + "/", timeout=1).read()
                break
            except Exception:
                time.sleep(0.1)
        with sync_playwright() as pw:
            br = pw.chromium.launch()
            ctx = br.new_context(viewport={"width": 426, "height": 803})
            page = ctx.new_page()
            errors, urls = [], []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("request", lambda r: urls.append(r.url))
            page.goto(base + "/")
            page.wait_for_selector("#view > *", timeout=20000)
            page.wait_for_timeout(1500)
            outside = sorted({u.split("/")[2] for u in urls if not u.startswith((base, "data:", "blob:"))})
            self.assertEqual([h for h in outside if h not in ("fonts.googleapis.com", "fonts.gstatic.com")], [], "nur die Schrift darf nach aussen")
            self.assertEqual([u for u in urls if "/api/" in u], [], "kein Aufruf von server.py")
            self.assertEqual(errors, [])
            names = page.evaluate("indexedDB.databases().then(d => d.map(x => x.name))")
            self.assertNotIn("heinz", names)
            br.close()


class PaketLaufTests(unittest.TestCase):
    """Das Paket im Browser: statischer Server ohne server.py."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="heinz-paket-run-")
        cls.dir = P.build("convert2", cls.tmp)["target"]
        cls.port = free_port()
        cls.http = subprocess.Popen([sys.executable, "-m", "http.server", str(cls.port), "--bind", "127.0.0.1", "-d", cls.dir],
                                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        cls.base = "http://127.0.0.1:%d" % cls.port
        for _ in range(50):
            try:
                urllib.request.urlopen(cls.base + "/", timeout=1).read()
                break
            except Exception:
                time.sleep(0.1)
        cls.hub = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.hub.stop()
        cls.http.terminate()
        cls.http.wait(timeout=5)
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def open(self, base, path, ctx=None):
        ctx = ctx or self.browser.new_context(viewport={"width": 426, "height": 803}, accept_downloads=True)
        page = ctx.new_page()
        page.errors, page.urls = [], []
        page.on("pageerror", lambda e: page.errors.append(str(e)))
        page.on("console", lambda m: page.errors.append(m.text) if m.type == "error" else None)
        page.on("request", lambda r: page.urls.append(r.url))
        page.goto(base + path)
        page.wait_for_selector("html[data-c2=ready]")
        self.addCleanup(ctx.close)
        return page

    def put(self, page, text):
        page.fill("#in", text)
        page.wait_for_function("(t) => document.getElementById('in').value === t", arg=text)
        page.wait_for_timeout(350)

    def test_the_root_page_leads_to_convert2_and_nothing_goes_outside(self):
        p = self.open(self.base, "/")
        self.assertTrue(p.url.endswith("/tools/convert2/index.html"), p.url)
        self.assertEqual(p.errors, [])
        self.assertEqual([u for u in p.urls if not u.startswith(self.base) and not u.startswith(("data:", "blob:"))], [], "keine Anfrage nach aussen")
        self.assertEqual([u for u in p.urls if "/api/" in u], [], "kein Aufruf von server.py")
        self.assertIsNone(p.evaluate("localStorage.getItem('heinz_online')"), "Haken Online erlauben bleibt aus")
        self.assertEqual(p.get_attribute("link[rel=manifest]", "href"), "../../manifest.webmanifest")

    def test_the_database_is_apart_from_the_hub(self):
        p = self.open(self.base, "/")
        self.put(p, MD)
        p.wait_for_function("indexedDB.databases().then(d => d.some(x => x.name === 'convert2-app'))")
        names = p.evaluate("indexedDB.databases().then(d => d.map(x => x.name).sort())")
        self.assertIn("convert2-app", names)
        self.assertNotIn("heinz", names, "keine Datenbank heinz im Paket")
        q = self.open(self.hub.base, "/tools/convert2/index.html")
        self.assertIn("heinz", q.evaluate("indexedDB.databases().then(d => d.map(x => x.name))"))
        self.assertNotIn("convert2-app", q.evaluate("indexedDB.databases().then(d => d.map(x => x.name))"))

    def test_state_survives_a_restart_and_the_hub_does_not_see_it(self):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803})
        p = self.open(self.base, "/", ctx)
        self.put(p, MD)
        p.select_option("#fmt", "latex")
        p.reload()
        p.wait_for_selector("html[data-c2=ready]")
        self.assertEqual(p.input_value("#in"), MD)
        self.assertEqual(p.input_value("#fmt"), "latex")
        # anderer Ursprung (Hub, anderer Port): nichts davon zu sehen
        q = self.open(self.hub.base, "/tools/convert2/index.html")
        self.assertEqual(q.input_value("#in"), "")

    def test_the_service_worker_serves_the_app_offline(self):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803})
        p = self.open(self.base, "/", ctx)
        p.evaluate("navigator.serviceWorker.ready.then(() => 1)")
        p.wait_for_function("navigator.serviceWorker.controller !== null || navigator.serviceWorker.getRegistration().then(r => !!(r && r.active))", timeout=10000)
        p.wait_for_function("caches.keys().then(k => k.some(n => n.startsWith('paket-convert2-')))", timeout=10000)
        ctx.set_offline(True)
        q = ctx.new_page()
        q.goto(self.base + "/tools/convert2/index.html")
        q.wait_for_selector("html[data-c2=ready]", timeout=10000)
        self.assertTrue(q.locator("#b-copy").count() == 1)

    def test_a_conversion_gives_the_same_result_as_in_the_hub(self):
        res = {}
        for name, base, path in (("paket", self.base, "/"), ("hub", self.hub.base, "/tools/convert2/index.html")):
            p = self.open(base, path)
            self.put(p, MD)
            p.click("#seg-view button[data-view=code]")
            out = {"tsv": p.input_value("#out")}
            p.select_option("#fmt", "csv")
            p.wait_for_function("() => document.getElementById('out').value.startsWith('\"Name\"')")
            out["csv"] = p.input_value("#out")
            p.select_option("#fmt", "markdown")
            p.wait_for_timeout(300)
            with p.expect_download() as d:
                p.click("#b-download")
            with open(d.value.path(), encoding="utf-8") as fh:
                out["md"] = fh.read()
            p.select_option("#fmt", "epub")
            p.wait_for_selector("#epubopts:not([hidden])")
            p.fill("#eauthor", "Ich")
            p.wait_for_timeout(300)
            with p.expect_download() as d:
                p.click("#b-download")
            z = zipfile.ZipFile(d.value.path())
            out["epub_names"] = z.namelist()
            out["epub_body"] = {n: z.read(n) for n in z.namelist() if n.startswith("OEBPS/") and n.endswith(".xhtml")}
            out["creator"] = b"<dc:creator>Ich</dc:creator>" in z.read("OEBPS/content.opf")
            res[name] = out
        self.assertEqual(res["paket"], res["hub"])
        self.assertEqual(res["paket"]["tsv"], "Name\tMenge\nÖl\t5\nSalz\t7")
        self.assertEqual(res["paket"]["md"], MD.strip())
        self.assertTrue(res["paket"]["creator"])
        self.assertEqual(res["paket"]["epub_names"][0], "mimetype")


if __name__ == "__main__":
    unittest.main(verbosity=2)
