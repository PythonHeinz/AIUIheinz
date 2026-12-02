"""Einbettungssuche (Strang Embedding): Node-Tests des Bausteins lib/embed/, Aufbau-Regeln, P.embed() in lib/providers.js und HeinzEmbed im Browser mit simuliertem Ollama/LiteRT-LM.
Nichts davon lief mit einem echten Modell am Gerät (nur simuliert)."""
import json, os, shutil, subprocess, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node")


@unittest.skipUnless(NODE, "node fehlt")
class EmbedNodeTests(unittest.TestCase):
    def test_node_tests_pass(self):
        r = subprocess.run([NODE, "--test", "tests/embed/embed.test.mjs"], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr)


class EmbedStructureTests(unittest.TestCase):
    def test_block_has_no_network_and_only_anbieter_knows_providers(self):
        d = os.path.join(ROOT, "lib", "embed")
        for f in sorted(os.listdir(d)):
            with open(os.path.join(d, f), encoding="utf-8") as fh: src = fh.read()
            self.assertNotIn("fetch(", src, f)
            self.assertNotIn("XMLHttpRequest", src, f)
            self.assertNotIn("/lib/hilfe", src, f); self.assertNotIn("../hilfe/", src, f); self.assertNotIn("../wissen/", src, f)
            if f != "anbieter.js":
                self.assertNotIn("providers.js", src, f)

    def test_embed_is_not_a_chat_model(self):
        with open(os.path.join(ROOT, "lib", "providers.js"), encoding="utf-8") as fh: src = fh.read()
        self.assertIn("/embed/i.test(n); });", src)                       # P.models() still hides embedding models


def ollama_routes(self, loaded=("gemma2:2b",), tags=("gemma2:2b", "nomic-embed-text:latest", "embeddinggemma:latest"), dim=8, fail=None):
    self.calls = []

    def vec(text):
        v = [0.0] * dim
        for w in text.split():
            v[sum(map(ord, w)) % dim] += 1.0
        return v

    def h(route):
        u = route.request.url; body = {}
        try: body = json.loads(route.request.post_data or "{}")
        except Exception: pass
        self.calls.append((u.split("11434")[-1], body))
        if u.endswith("/api/ps"): return route.fulfill(status=200, content_type="application/json", body=json.dumps({"models": [{"name": n} for n in loaded]}))
        if u.endswith("/api/tags"): return route.fulfill(status=200, content_type="application/json", body=json.dumps({"models": [{"name": n} for n in tags]}))
        if u.endswith("/api/generate"): return route.fulfill(status=200, content_type="application/json", body="{}")
        if u.endswith("/api/embed"):
            if fail: return route.fulfill(status=fail, body="model not found")
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({"embeddings": [vec(t) for t in body["input"]]}))
        route.fulfill(status=404, body="")
    return h


class EmbedBrowserTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server().start(); cls.pw = sync_playwright().start(); cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def page(self, handler=None, **kw):
        ctx = self.br.new_context(); self.addCleanup(ctx.close)
        pg = ctx.new_page(); self.errors = []; self.outside = []; self.calls = []
        pg.on("pageerror", lambda e: self.errors.append(str(e)))
        pg.on("request", lambda r: self.outside.append(r.url) if not r.url.startswith(self.srv.base) and "11434" not in r.url and "9379" not in r.url and not r.url.startswith("data:") else None)
        h = handler or ollama_routes(self, **kw)
        pg.route("**/localhost:11434/**", h)
        pg.goto(self.srv.base + "/tools/models/index.html"); pg.wait_for_timeout(300)
        self.calls.clear()                                                               # the models page itself asks Ollama on load
        return pg

    def test_embed_ollama_releases_other_models_and_returns_vectors(self):
        pg = self.page()
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js');
            const x = await P.embed('ollama', { model: 'embeddinggemma:latest', input: ['a b', 'c'] }); return { n: x.vectors.length, dim: x.dim, model: x.model }; }""")
        self.assertEqual(r, {"n": 2, "dim": 8, "model": "embeddinggemma:latest"})
        kinds = [c[0] for c in self.calls]
        self.assertEqual(kinds[:3], ["/api/ps", "/api/generate", "/api/embed"])
        self.assertEqual(self.calls[1][1], {"model": "gemma2:2b", "keep_alive": 0})   # the chat model is released first (one model in memory)
        emb = self.calls[2][1]; self.assertEqual(emb["input"], ["a b", "c"]); self.assertTrue(emb["truncate"]); self.assertEqual(emb["keep_alive"], "5m")
        self.assertEqual(self.errors, []); self.assertEqual(self.outside, [])

    def test_embed_release_false_and_dimensions(self):
        pg = self.page()
        pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js'); await P.embed('ollama', { model: 'nomic-embed-text', input: 'x', release: false, dimensions: 256 }); }""")
        self.assertEqual([c[0] for c in self.calls], ["/api/embed"]); self.assertEqual(self.calls[0][1]["dimensions"], 256)

    def test_embed_errors_have_kinds(self):
        pg = self.page(fail=404)
        js = """async (req) => { const { HeinzProviders: P } = await import('/lib/providers.js');
            try { await P.embed(req.id, req.req); return { ok: true }; } catch (e) { return { ok: false, kind: e.kind || null, code: e.code || null }; } }"""
        self.assertEqual(pg.evaluate(js, {"id": "ollama", "req": {"model": "gibtsnicht", "input": "x"}}), {"ok": False, "kind": "modell", "code": "HTTP"})
        self.assertEqual(pg.evaluate(js, {"id": "ollama", "req": {"input": "x"}})["kind"], "modell")                          # no model chosen
        self.assertEqual(pg.evaluate(js, {"id": "ollama", "req": {"model": "m", "input": []}})["code"], "BAD_REQUEST")
        self.assertEqual(pg.evaluate(js, {"id": "google", "req": {"model": "m", "input": "x"}})["kind"], "aus")               # online blocked before anything is sent

    def test_embed_timeout_and_bad_answer(self):
        def slow(route): pass                                                            # never answers
        pg = self.page(handler=slow)
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js');
            try { await P.embed('ollama', { model: 'm', input: 'x', timeoutMs: 300, release: false }); return null; } catch (e) { return { kind: e.kind, code: e.code }; } }""")
        self.assertEqual(r, {"kind": "zeit", "code": "TIMEOUT"})
        pg2 = self.page(handler=lambda route: route.fulfill(status=200, content_type="application/json", body=json.dumps({"embeddings": [[1, 2]]})) if route.request.url.endswith("/api/embed") else route.fulfill(status=200, content_type="application/json", body='{"models":[]}'))
        r2 = pg2.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js');
            try { await P.embed('ollama', { model: 'm', input: ['a', 'b'] }); return null; } catch (e) { return { kind: e.kind, code: e.code }; } }""")
        self.assertEqual(r2, {"kind": "format", "code": "EMBED_BAD"})                  # 1 vector for 2 texts

    def test_embed_openai_style_litert_and_model_choice(self):
        pg = self.page()
        seen = []
        def lit(route):
            if route.request.method == "GET":
                return route.fulfill(status=200, content_type="application/json", body=json.dumps({"data": [{"id": "gemma4-e2b"}, {"id": "embeddinggemma2"}]}))
            body = json.loads(route.request.post_data or "{}"); seen.append(body)
            route.fulfill(status=200, content_type="application/json", body=json.dumps({"data": [{"index": 0, "embedding": [1, 0] if body["input"] == "a" else [0, 1]}]}))
        pg.route("**/127.0.0.1:9379/**", lit)
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js');
            const x = await P.embed('litert', { model: 'embeddinggemma2', input: ['a', 'b'] });
            const lm = await P.embedModels('litert');
            P.setEmbedModel('ollama', 'embeddinggemma'); const m = P.embedModel(); const names = await P.embedModels('ollama'); const chat = await P.models('ollama');
            return { v: x.vectors, m, names, chat, lm }; }""")
        self.assertEqual(r["v"], [[1, 0], [0, 1]])                                       # in input order
        self.assertEqual([b["input"] for b in seen], ["a", "b"])                         # LiteRT-LM: one request per text, plain string
        self.assertEqual(seen[0]["model"], "embeddinggemma2")
        self.assertEqual(r["lm"], ["embeddinggemma2"])                                   # chat models are filtered out of the embedding list
        self.assertEqual(r["m"], {"provider": "ollama", "model": "embeddinggemma"})
        self.assertEqual(r["names"], ["nomic-embed-text:latest", "embeddinggemma:latest"])
        self.assertEqual(r["chat"], ["gemma2:2b"])                                        # embedding models never show up in the chat list

    def test_anbieter_picks_engine_and_model_when_nothing_is_stored(self):
        pg = self.page()
        # Ollama has no embedding model installed, LiteRT-LM has one: the provider falls back to LiteRT-LM and embeds there.
        pg.route("**/localhost:11434/**", lambda route: route.fulfill(status=200, content_type="application/json", body='{"models":[{"name":"gemma2:2b"}]}'))
        def lit(route):
            if route.request.method == "GET":
                return route.fulfill(status=200, content_type="application/json", body=json.dumps({"data": [{"id": "gemma4-e2b"}, {"id": "embeddinggemma2"}]}))
            route.fulfill(status=200, content_type="application/json", body=json.dumps({"data": [{"index": 0, "embedding": [0.5, 0.5]}]}))
        pg.route("**/127.0.0.1:9379/**", lit)
        r = pg.evaluate("""async () => { localStorage.removeItem('heinz_embed_model');
            const { HeinzProviders: P } = await import('/lib/providers.js'); const { neuerAnbieter } = await import('/lib/embed/anbieter.js');
            const a = neuerAnbieter(P); const modell = await a.modell(); const x = await a.embed(['t']); await a.freigeben();
            return { modell, dim: x.dim, model: x.model }; }""")
        self.assertEqual(r, {"modell": "embeddinggemma2", "dim": 2, "model": "embeddinggemma2"})

    def test_pdf_reader_reads_pages_joins_hyphens_and_reports_scans(self):
        import base64
        pdf = bau_pdf([["Verbin-", "dung der Teile ist wichtig fuer das Buch.", "Zweite Zeile."], [], ["Dritte Seite (mit Klammern) und genug Text."]])
        pg = self.page()
        r = pg.evaluate("""async (b64) => {
            const { liesPdf } = await import('/lib/embed/pdf.js');
            const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const fort = [];
            const x = await liesPdf(bytes, { id: 'buch1', onSeite: (p) => fort.push(p.seite) });
            const { HeinzEmbed: E } = await import('/lib/embed/index.js');
            const plan = await E.plane({ id: 'buch1', stand: 'v1', einheiten: x.einheiten, teilen: { max: 1200, min: 300 } });
            return { x, fort, plan }; }""", base64.b64encode(pdf).decode())
        x = r["x"]
        self.assertEqual((x["titel"], x["seiten"], x["ohneText"]), ("Testbuch", 3, 1))      # Seite 2 hat keinen Text (Scan)
        self.assertEqual([e["ref"]["seite"] for e in x["einheiten"]], [1, 3]); self.assertEqual(r["fort"], [1, 2, 3])
        self.assertIn("Verbindung der Teile", x["einheiten"][0]["text"])                    # Silbentrennung am Zeilenende aufgelöst
        self.assertIn("(mit Klammern)", x["einheiten"][1]["text"])
        self.assertEqual(x["einheiten"][0]["abschnitt"], "Seite 1")
        self.assertEqual(r["plan"]["stuecke"], 1)                                            # beide Seiten in einem Stück, Herkunft läuft von Seite 1 bis 3
        self.assertEqual(self.errors, [])
        self.assertEqual(self.outside, [])                                                   # nichts verlässt das Gerät


    def test_heinzembed_end_to_end_with_indexeddb(self):
        pg = self.page()
        res = pg.evaluate("""async () => {
            localStorage.setItem('heinz_embed_on', 'true');
            const { HeinzEmbed: E } = await import('/lib/embed/index.js');
            const q = { id: 'probe', stand: 'v1', teilen: { max: 80, min: 20 }, einheiten: [
                { gruppe: 'A1', abschnitt: 'Foto', text: 'Ein Foto an den Chat anhängen' }, { gruppe: 'A2', abschnitt: 'Sichern', text: 'Alle Daten sichern und umziehen' },
                { gruppe: 'A3', abschnitt: 'Wiki', text: 'Wikipedia offline laden' } ] };
            const vor = await E.status('probe'); const fort = [];
            const b = await E.baue(q, { stapel: 2, onFortschritt: (p) => fort.push(p.fertig) });
            const s = await E.suche('probe', 'Ein Foto an den Chat anhängen', { max: 2, stand: 'v1' });
            const st = await E.status('probe'); const dbs = (await indexedDB.databases()).map(d => d.name).sort();
            await E.verwirf('probe'); const nach = await E.status('probe');
            return { vor: vor.zustand, b, fort, s, st, dbs, nach: nach.zustand }; }""")
        self.assertEqual(res["vor"], "kein-index"); self.assertEqual(res["b"]["zustand"], "bereit"); self.assertEqual(res["fort"], [2, 3])
        self.assertEqual(res["s"]["zustand"], "bereit"); self.assertEqual(res["s"]["treffer"][0]["id"], "A1")
        self.assertEqual(res["st"]["modell"], "embeddinggemma:latest")                   # preferred over nomic-embed-text (multilingual)
        self.assertIn("heinz_embed", res["dbs"]); self.assertNotIn("heinz_wikiheinz", res["dbs"])
        self.assertEqual(res["nach"], "kein-index")
        embeds = [c for c in self.calls if c[0] == "/api/embed"]
        self.assertTrue(embeds[0][1]["input"][0].startswith("title: Foto | text: "))   # document prefix of EmbeddingGemma
        self.assertEqual(embeds[-1][1]["input"], ["task: search result | query: Ein Foto an den Chat anhängen"])
        self.assertIn({"model": "embeddinggemma:latest", "keep_alive": 0}, [c[1] for c in self.calls if c[0] == "/api/generate"])   # memory freed after the build
        self.assertEqual(self.errors, []); self.assertEqual(self.outside, [])

    def test_off_by_default_means_no_request(self):
        pg = self.page()
        r = pg.evaluate("""async () => { const { HeinzEmbed: E } = await import('/lib/embed/index.js'); return { an: E.an(), s: (await E.suche('x', 'Frage')).zustand, st: (await E.status('x')).zustand }; }""")
        self.assertEqual(r, {"an": False, "s": "aus", "st": "aus"}); self.assertEqual(self.calls, [])

def bau_pdf(seiten, titel="Testbuch"):
    """Kleine gültige PDF-Datei (Helvetica) aus Seiten; jede Seite eine Liste von Zeilen (leer = Seite ohne Text)."""
    def esc(t): return t.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
    objs = {1: "<< /Type /Catalog /Pages 2 0 R >>", 3: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>", 4: "<< /Title (%s) >>" % esc(titel)}
    objs[2] = "<< /Type /Pages /Kids [%s] /Count %d >>" % (" ".join("%d 0 R" % (6 + 2 * i) for i in range(len(seiten))), len(seiten))
    for i, zeilen in enumerate(seiten):
        inhalt = ("BT /F1 12 Tf 14 TL 50 740 Td " + " ".join("(%s) Tj T*" % esc(z) for z in zeilen) + " ET") if zeilen else ""
        objs[5 + 2 * i] = "<< /Length %d >>\nstream\n%s\nendstream" % (len(inhalt.encode("latin-1")), inhalt)
        objs[6 + 2 * i] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents %d 0 R /Resources << /Font << /F1 3 0 R >> >> >>" % (5 + 2 * i)
    out = b"%PDF-1.4\n"; offs = {}
    for n in sorted(objs):
        offs[n] = len(out); out += ("%d 0 obj\n%s\nendobj\n" % (n, objs[n])).encode("latin-1")
    x = len(out); out += ("xref\n0 %d\n0000000000 65535 f \n" % (len(objs) + 1)).encode()
    for n in sorted(objs): out += ("%010d 00000 n \n" % offs[n]).encode()
    out += ("trailer\n<< /Size %d /Root 1 0 R /Info 4 0 R >>\nstartxref\n%d\n%%%%EOF" % (len(objs) + 1, x)).encode()
    return out


@unittest.skipUnless(NODE, "node fehlt")
class MessenSkriptTests(unittest.TestCase):
    """tests/embed/messen.mjs (Messwerkzeug für Termux) gegen einen simulierten Ollama-Server: nur die Mechanik des Skripts, keine Aussage über ein echtes Modell."""
    def test_messen_runs_against_fake_ollama(self):
        import http.server, threading, zlib
        gesehen = []

        class H(http.server.BaseHTTPRequestHandler):
            def log_message(self, *a): pass
            def _j(self, o, code=200):
                b = json.dumps(o).encode(); self.send_response(code); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
            def do_GET(self):
                gesehen.append(self.path); self._j({"models": [{"name": "schein:latest", "size": 123456789}]})
            def do_POST(self):
                n = int(self.headers.get("Content-Length", 0)); body = json.loads(self.rfile.read(n) or b"{}"); gesehen.append(self.path)
                if self.path == "/api/embed":
                    def vec(t):
                        v = [0.0] * 64
                        for w in t.lower().split(): v[zlib.crc32(w.strip(".,?!:|").encode()) % 64] += 1
                        return v
                    return self._j({"embeddings": [vec(x) for x in body["input"]]})
                self._j({})
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
        try:
            r = subprocess.run([NODE, "tests/embed/messen.mjs", "--ollama", "http://127.0.0.1:%d" % srv.server_port, "--modell", "schein", "--stapel", "32"], cwd=ROOT, capture_output=True, text=True, timeout=180)
        finally:
            srv.shutdown()
        self.assertEqual(r.returncode, 0, r.stdout[-2000:] + r.stderr[-2000:])
        for marker in ("EM1/EM5", "EM4", "EM6", "Aufbau", "Wortsuche", "Bedeutung", "Beides", "Suchzeit je Frage"):
            self.assertIn(marker, r.stdout)
        self.assertIn("/api/embed", gesehen)

    def test_messen_runs_against_fake_litert(self):
        """--litert: OpenAI-artige Einzelanfragen an /v1/embeddings, Ollama wird nicht angesprochen."""
        import http.server, threading, zlib
        gesehen = []

        class H(http.server.BaseHTTPRequestHandler):
            def log_message(self, *a): pass
            def do_POST(self):
                n = int(self.headers.get("Content-Length", 0)); body = json.loads(self.rfile.read(n) or b"{}"); gesehen.append((self.path, body.get("model"), type(body.get("input")).__name__))
                v = [0.0] * 64
                for w in str(body["input"]).lower().split(): v[zlib.crc32(w.strip(".,?!:|").encode()) % 64] += 1
                b = json.dumps({"object": "list", "data": [{"object": "embedding", "index": 0, "embedding": v}], "model": body.get("model")}).encode()
                self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
        try:
            r = subprocess.run([NODE, "tests/embed/messen.mjs", "--litert", "http://127.0.0.1:%d" % srv.server_port, "--modell", "embeddinggemma2", "--stapel", "8"], cwd=ROOT, capture_output=True, text=True, timeout=180)
        finally:
            srv.shutdown()
        self.assertEqual(r.returncode, 0, r.stdout[-2000:] + r.stderr[-2000:])
        for marker in ("EM1/EM5", "Aufbau", "Wortsuche", "Bedeutung", "Beides"):
            self.assertIn(marker, r.stdout)
        self.assertTrue(gesehen and all(g[0] == "/v1/embeddings" and g[2] == "str" for g in gesehen))


if __name__ == "__main__":
    unittest.main()
