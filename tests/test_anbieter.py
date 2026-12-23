"""Anbieter-Schicht (lib/providers.js): JSON-Modus mit Schema je Wire-Format, Zeitgrenze, Fehlerart e.kind. Simulierte Anbieter über page.route."""
import json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server
from playwright.sync_api import sync_playwright

SCHEMA = {"type": "object", "properties": {"name": {"type": "string"}}, "required": ["name"]}
OLLAMA_OK = json.dumps({"message": {"content": "{\"name\":\"Shea\"}"}, "done": True, "done_reason": "stop"}) + "\n"
GEMINI_OK = 'data: ' + json.dumps({"candidates": [{"content": {"parts": [{"text": "{\"name\":\"Shea\"}"}]}, "finishReason": "STOP"}]}) + "\n\n"
def oai(text, finish="stop"):
    return 'data: ' + json.dumps({"choices": [{"delta": {"content": text}, "finish_reason": finish}]}) + "\n\ndata: [DONE]\n\n"

CALL = """async ([id, req, setup]) => {
  const { HeinzProviders: P } = await import('/lib/providers.js');
  if (setup && setup.key) { P.setKey(id, setup.key); P.setOnlineAllowed(true); }
  const t0 = Date.now();
  const hang = new Promise((res) => setTimeout(() => res({ ok: false, kind: 'HANG' }), 4000));
  try { const r = await Promise.race([hang, P.chat(id, Object.assign({ model: 'm', messages: [{ role: 'user', content: 'x' }], stream: true }, req))]);
        if (r.ok === false) return r;
        return { ok: true, text: r.text, ms: Date.now() - t0, ex: P.lastExchange || null }; }
  catch (e) { return { ok: false, kind: e.kind || null, code: e.code || null, name: e.name, partial: e.partial === undefined ? null : e.partial, ms: Date.now() - t0 }; }
}"""


class AnbieterTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server(); cls.srv.start(); cls.pw = sync_playwright().start(); cls.br = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.br.close(); cls.pw.stop(); cls.srv.stop()

    def page(self, routes):
        pg = self.br.new_context(service_workers="block").new_page(); self.addCleanup(pg.context.close)
        self.bodies = []
        def mk(fn):
            def h(route):
                try: self.bodies.append(json.loads(route.request.post_data or '{}'))
                except Exception: self.bodies.append({})
                fn(route)
            return h
        for pat, fn in routes.items(): pg.route(pat, mk(fn))
        pg.goto(self.srv.base + "/tools/models/index.html")
        return pg

    def call(self, pg, id, req=None, key=None):
        return pg.evaluate(CALL, [id, req or {}, {"key": key} if key else None])

    def test_takeover_targets_only_reads(self):
        pg = self.page({})
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js');
            localStorage.setItem('heinz_configs', JSON.stringify([{ id: 'c1', name: 'Figur', provider: 'ollama', model: 'qwen2.5:3b', person: 'heinz' }, { id: 'c2', name: 'Alltag', provider: 'ollama', model: 'x', person: 'wilson' }]));
            localStorage.setItem("heinz_chat_config", JSON.stringify("c2"));
            const snap = () => JSON.stringify(['heinz_configs', 'heinz_chat_config', 'heinz_chat_default'].map((k) => localStorage.getItem(k))), before = snap();
            const a = P.takeoverTargets('ollama', 'qwen2.5:3b'), b = P.takeoverTargets('wavespeed', 'flux');
            return { a, b, unchanged: before === snap() }; }""")
        self.assertTrue(r["unchanged"])
        self.assertTrue(r["a"]["usable"]); self.assertEqual([c["same"] for c in r["a"]["configs"]], [True, False]); self.assertEqual(r["a"]["assigned"]["id"], "c2")
        self.assertFalse(r["b"]["usable"])   # reiner Bildanbieter: kein Chat

    # ---- schema in the body, per wire format ----
    def test_schema_ollama(self):
        pg = self.page({"**/localhost:11434/api/chat": lambda r: r.fulfill(status=200, body=OLLAMA_OK)})
        r = self.call(pg, "ollama", {"schema": SCHEMA})
        self.assertTrue(r["ok"], r); self.assertEqual(self.bodies[-1]["format"], SCHEMA)

    def test_schema_wins_over_format_and_format_still_works(self):
        pg = self.page({"**/localhost:11434/api/chat": lambda r: r.fulfill(status=200, body=OLLAMA_OK)})
        self.call(pg, "ollama", {"schema": SCHEMA, "format": {"type": "string"}})
        self.assertEqual(self.bodies[-1]["format"], SCHEMA)
        self.call(pg, "ollama", {"format": {"type": "string"}})
        self.assertEqual(self.bodies[-1]["format"], {"type": "string"})
        self.call(pg, "ollama", {})
        self.assertNotIn("format", self.bodies[-1])

    def test_schema_google(self):
        pg = self.page({"**/generativelanguage.googleapis.com/**": lambda r: r.fulfill(status=200, content_type="text/event-stream", body=GEMINI_OK)})
        r = self.call(pg, "google", {"schema": SCHEMA}, key="k")
        self.assertTrue(r["ok"], r)
        gc = self.bodies[-1]["generationConfig"]
        self.assertEqual(gc["responseMimeType"], "application/json"); self.assertEqual(gc["responseJsonSchema"], SCHEMA)
        self.call(pg, "google", {})
        self.assertNotIn("generationConfig", self.bodies[-1])

    def test_schema_openai_style_json_schema_and_object_mode(self):
        pg = self.page({"**/api.groq.com/**": lambda r: r.fulfill(status=200, content_type="text/event-stream", body=oai("{\"name\":\"Shea\"}"))})
        r = self.call(pg, "groq", {"schema": SCHEMA}, key="k")
        self.assertTrue(r["ok"], r)
        self.assertEqual(self.bodies[-1]["response_format"]["type"], "json_schema")
        self.assertEqual(self.bodies[-1]["response_format"]["json_schema"]["schema"], SCHEMA)
        self.call(pg, "groq", {})
        self.assertNotIn("response_format", self.bodies[-1])

    # ---- LiteRT-LM serve: top_k always along with sampler values, max_completion_tokens (docs/SCHNITTSTELLEN.md 2.2) ----
    def litert(self, options):
        pg = self.page({"**/127.0.0.1:9379/**": lambda r: r.fulfill(status=200, content_type="text/event-stream", body=oai("Hi"))})
        r = self.call(pg, "litert", {"model": "gemma4-e2b", "options": options})
        self.assertTrue(r["ok"], r)
        return self.bodies[-1]

    def test_litert_sends_the_default_top_k_with_temperature_and_uses_max_completion_tokens(self):
        b = self.litert({"temperature": 1.2, "num_predict": 60})
        self.assertEqual(b["temperature"], 1.2)
        self.assertEqual(b["top_k"], 40)                       # without top_k the server fills in 1 (always the same text)
        self.assertEqual(b["max_completion_tokens"], 60)
        self.assertNotIn("max_tokens", b)

    def test_litert_chosen_top_k_and_seed_go_through(self):
        b = self.litert({"temperature": 0.8, "top_k": 64, "seed": 7})
        self.assertEqual((b["top_k"], b["seed"]), (64, 7))
        b = self.litert({"top_p": 0.9})
        self.assertEqual(b["top_k"], 40)                       # top_p alone is a sampler value as well
        b = self.litert({"seed": 3})
        self.assertEqual((b["top_k"], b["seed"]), (40, 3))

    def test_litert_without_sampler_values_sends_none_of_them(self):
        b = self.litert({})
        for k in ("top_k", "temperature", "top_p", "seed", "max_tokens", "max_completion_tokens"):
            self.assertNotIn(k, b)

    def test_other_openai_style_engines_keep_max_tokens_and_get_no_top_k(self):
        pg = self.page({"**/api.groq.com/**": lambda r: r.fulfill(status=200, content_type="text/event-stream", body=oai("Hi"))})
        r = self.call(pg, "groq", {"options": {"temperature": 1.2, "top_k": 50, "seed": 5, "num_predict": 60}}, key="k")
        self.assertTrue(r["ok"], r)
        b = self.bodies[-1]
        self.assertEqual(b["max_tokens"], 60)
        for k in ("top_k", "seed", "max_completion_tokens"):
            self.assertNotIn(k, b)

    def test_litert_sampler_cells_are_on_in_the_data(self):
        pg = self.page({})
        cells = pg.evaluate("""async () => { const r = await fetch('/lib/capabilities.json'); const d = await r.json(); const p = d.engines.litert.params; return ['temperature','top_p','top_k','seed','max_tokens'].map(k => [k, p[k].state, p[k].via || '']); }""")
        for k, state, via in cells:
            self.assertEqual(state, "on", k)
        self.assertIn("max_completion_tokens", dict((c[0], c[2]) for c in cells)["max_tokens"])

    def test_object_mode_from_the_data(self):
        # engine with mode "object": no schema on the wire, the schema goes into the system prompt
        pg = self.page({"**/api.groq.com/**": lambda r: r.fulfill(status=200, content_type="text/event-stream", body=oai("{\"name\":\"x\"}"))})
        pg.evaluate("""async () => { await import('/lib/providers.js'); window.HeinzCaps.data = () => ({ engines: { groq: { json: { mode: 'object' } } } }); window.HeinzCaps.engineFor = () => 'groq'; }""")
        r = self.call(pg, "groq", {"schema": SCHEMA}, key="k")
        self.assertTrue(r["ok"], r)
        b = self.bodies[-1]
        self.assertEqual(b["response_format"], {"type": "json_object"})
        self.assertIn("JSON schema", b["messages"][0]["content"])

    def test_no_json_mode_is_a_format_error_without_a_request(self):
        pg = self.page({"**/api.groq.com/**": lambda r: r.fulfill(status=200, body="")})
        pg.evaluate("""async () => { await import('/lib/providers.js'); window.HeinzCaps.data = () => ({ engines: { groq: { json: { mode: 'none' } } } }); window.HeinzCaps.engineFor = () => 'groq'; }""")
        r = self.call(pg, "groq", {"schema": SCHEMA}, key="k")
        self.assertEqual((r["ok"], r["kind"]), (False, "format")); self.assertEqual(self.bodies, [])

    # ---- error kinds ----
    def test_http_status_to_kind(self):
        for status, kind in ((401, "key"), (403, "key"), (404, "modell"), (429, "limit"), (500, "dienst"), (503, "dienst")):
            pg = self.page({"**/api.groq.com/**": lambda r, s=status: r.fulfill(status=s, body="{}")})
            r = self.call(pg, "groq", {}, key="k")
            self.assertEqual((r["kind"], r["code"]), (kind, "HTTP"), (status, r))
            pg.close()

    def test_400_key_text_is_key_and_400_with_schema_is_format(self):
        pg = self.page({"**/generativelanguage.googleapis.com/**": lambda r: r.fulfill(status=400, body='{"error":{"message":"API key not valid"}}')})
        self.assertEqual(self.call(pg, "google", {}, key="k")["kind"], "key")
        pg2 = self.page({"**/api.groq.com/**": lambda r: r.fulfill(status=400, body='{"error":"schema not supported"}')})
        self.assertEqual(self.call(pg2, "groq", {"schema": SCHEMA}, key="k")["kind"], "format")
        self.assertEqual(self.call(pg2, "groq", {}, key="k")["kind"], "dienst")

    def test_block_and_key_kinds_send_nothing(self):
        pg = self.page({"**/api.groq.com/**": lambda r: r.fulfill(status=200, body="")})
        r = pg.evaluate(CALL, ["groq", {}, None])   # no key, online off
        self.assertEqual((r["kind"], r["code"]), ("aus", "ONLINE_BLOCKED"))
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js'); P.setOnlineAllowed(true);
            try { await P.chat('groq', { model: 'm', messages: [] }); } catch (e) { return [e.kind, e.code]; } }""")
        self.assertEqual(r, ["key", "NO_KEY"])
        r = pg.evaluate(CALL, ["nonexistent", {}, None]); self.assertEqual(r["kind"], "modell")
        self.assertEqual(self.bodies, [])

    def test_network_failure_is_netz(self):
        pg = self.page({"**/api.groq.com/**": lambda r: r.abort()})
        self.assertEqual(self.call(pg, "groq", {}, key="k")["kind"], "netz")

    def test_engine_error_is_dienst_and_code_stays(self):
        pg = self.page({"**/localhost:11434/api/chat": lambda r: r.fulfill(status=200, body=json.dumps({"error": "boom"}) + "\n")})
        r = self.call(pg, "ollama"); self.assertEqual((r["kind"], r["code"]), ("dienst", "ENGINE"))

    def test_empty_and_cut_off_answers_in_json_mode_only(self):
        pg = self.page({"**/api.groq.com/**": lambda r: r.fulfill(status=200, content_type="text/event-stream", body=oai(""))})
        self.assertEqual(self.call(pg, "groq", {"schema": SCHEMA}, key="k")["kind"], "leer")
        self.assertTrue(self.call(pg, "groq", {})["ok"])   # without schema an empty answer stays as it was
        pg2 = self.page({"**/api.groq.com/**": lambda r: r.fulfill(status=200, content_type="text/event-stream", body=oai("{\"na", "length"))})
        r = self.call(pg2, "groq", {"schema": SCHEMA}, key="k")
        self.assertEqual((r["kind"], r["partial"]), ("zu-lang", "{\"na"))

    # ---- time limit ----
    def test_timeout_is_zeit_and_user_cancel_is_not(self):
        pg = self.page({"**/localhost:11434/api/chat": lambda r: None})   # never answered
        r = self.call(pg, "ollama", {"timeoutMs": 300})
        self.assertEqual((r["kind"], r["code"]), ("zeit", "TIMEOUT")); self.assertLess(r["ms"], 3000)
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js'); const ac = new AbortController();
            setTimeout(() => ac.abort(), 200);
            try { await P.chat('ollama', { model: 'm', messages: [], signal: ac.signal, timeoutMs: 5000 }); } catch (e) { return [e.name, e.kind || null]; } }""")
        self.assertEqual(r, ["AbortError", None])

    def test_no_timeout_without_the_field_and_fast_answer_within_limit(self):
        pg = self.page({"**/localhost:11434/api/chat": lambda r: r.fulfill(status=200, body=OLLAMA_OK)})
        self.assertTrue(self.call(pg, "ollama", {"timeoutMs": 5000, "schema": SCHEMA})["ok"])
        self.assertTrue(self.call(pg, "ollama", {})["ok"])

    # ---- parseJson ----
    def test_parse_json(self):
        pg = self.page({})
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js'); const out = [];
            out.push(P.parseJson('{"a":1}').a, P.parseJson('```json\\n{"a":2}\\n```').a, P.parseJson('Hier: {"a":3} Ende').a, P.parseJson('[1,2]').length, P.parseJson('```\\n"x"\\n```'));
            try { P.parseJson('kein json'); } catch (e) { out.push(e.kind); }
            try { P.parseJson('{"a":'); } catch (e) { out.push(e.kind); } return out; }""")
        self.assertEqual(r, [1, 2, 3, 2, "x", "format", "format"])

    def test_capabilities_have_a_json_cell_per_engine(self):
        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        d = json.load(open(os.path.join(root, "lib", "capabilities.json"), encoding="utf-8"))
        for k, e in d["engines"].items():
            self.assertIn(e["json"]["mode"], ("schema", "object", "none"), k)
            self.assertIn(e["json"]["status"], ("belegt", "drittquelle", "vermutet", "gemessen"), k)

    # ---- model management (Ollama) ----
    PULL_OK = "\n".join(json.dumps(x) for x in ({"status": "pulling manifest"}, {"status": "pulling abc", "total": 100, "completed": 40}, {"status": "success"})) + "\n"

    def test_pull_streams_progress_and_needs_online(self):
        calls = []
        pg = self.page({"**/localhost:11434/api/pull": lambda r: (calls.append(r.request.method), r.fulfill(status=200, body=self.PULL_OK))})
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js'); try { await P.pull('ollama', 'm:1b'); } catch (e) { return [e.kind, e.code]; } }""")
        self.assertEqual(r, ["aus", "ONLINE_BLOCKED"]); self.assertEqual(calls, [])   # nothing sent without "Allow online"
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js'); P.setOnlineAllowed(true); const seen = [];
            const ok = await P.pull('ollama', 'm:1b', { onProgress: (p) => seen.push(p.status + ':' + p.completed + '/' + p.total) }); return [ok, seen]; }""")
        self.assertEqual(r[0], True); self.assertIn("pulling abc:40/100", r[1]); self.assertEqual(self.bodies[-1], {"model": "m:1b", "stream": True})

    def test_pull_error_line_and_missing_success(self):
        pg = self.page({"**/localhost:11434/api/pull": lambda r: r.fulfill(status=200, body=json.dumps({"error": "pull model manifest: file does not exist"}) + "\n")})
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js'); P.setOnlineAllowed(true); try { await P.pull('ollama', 'x'); } catch (e) { return [e.kind, e.code, e.message]; } }""")
        self.assertEqual(r, ["dienst", "ENGINE", "pull model manifest: file does not exist"])
        pg2 = self.page({"**/localhost:11434/api/pull": lambda r: r.fulfill(status=200, body=json.dumps({"status": "pulling manifest"}) + "\n")})
        r = pg2.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js'); P.setOnlineAllowed(true); try { await P.pull('ollama', 'x'); } catch (e) { return [e.kind]; } }""")
        self.assertEqual(r, ["dienst"])

    def test_remove_uses_delete_and_only_ollama(self):
        seen = []
        pg = self.page({"**/localhost:11434/api/delete": lambda r: (seen.append(r.request.method), r.fulfill(status=200, body=""))})
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js'); return await P.remove('ollama', 'm:1b'); }""")
        self.assertEqual((r, seen, self.bodies[-1]), (True, ["DELETE"], {"model": "m:1b"}))
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js'); try { await P.remove('litert', 'x'); } catch (e) { return e.kind; } }""")
        self.assertEqual(r, "modell")
        pg2 = self.page({"**/localhost:11434/api/delete": lambda r: r.fulfill(status=404, body='{"error":"model not found"}')})
        r = pg2.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js'); try { await P.remove('ollama', 'zz'); } catch (e) { return e.kind; } }""")
        self.assertEqual(r, "modell")

    def test_wavespeed_chat_uses_the_shared_wavespeed_key_and_the_llm_endpoint(self):
        seen = []
        def h(route):
            seen.append((route.request.url, route.request.headers.get("authorization")))
            self.sent_headers = getattr(self, "sent_headers", []) + [{k: route.request.headers.get(k) for k in ("x-heinz", "x-heinz-online")}]
            if route.request.url.endswith("/models"):
                route.fulfill(status=200, content_type="application/json", body=json.dumps({"data": [{"id": "anthropic/claude-opus-4.7"}, {"id": "deepseek/deepseek-r1"}]}))
            else:
                route.fulfill(status=200, content_type="text/event-stream", body=oai("Hi"))
        pg = self.page({"**/relay/wavespeed-llm/**": h})
        # the key saved for the image provider is the one the chat entry uses; saving under the chat entry writes the same slot
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js');
          P.setKey('wavespeed', 'ws-key'); P.setOnlineAllowed(true);
          const a = P.getKey('wavespeed-llm'); P.setKey('wavespeed-llm', 'ws-key2');
          return { a, b: P.getKey('wavespeed'), listed: P.list().some((p) => p.id === 'wavespeed-llm'), images: P.imageProviders().map((p) => p.id) }; }""")
        self.assertEqual(r, {"a": "ws-key", "b": "ws-key2", "listed": True, "images": ["wavespeed"]})
        r = self.call(pg, "wavespeed-llm", {"model": "anthropic/claude-opus-4.7"})
        self.assertTrue(r["ok"], r); self.assertEqual(r["text"], "Hi")
        self.assertEqual(seen[-1], (self.srv.base + "/relay/wavespeed-llm/chat/completions", "Bearer ws-key2"))
        self.assertEqual(self.sent_headers[-1], {"x-heinz": "1", "x-heinz-online": "1"})
        self.assertEqual(self.bodies[-1]["model"], "anthropic/claude-opus-4.7")
        names = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js'); return (await P.models('wavespeed-llm')).map((m) => m.id || m); }""")
        self.assertEqual(names, ["anthropic/claude-opus-4.7", "deepseek/deepseek-r1"])

    def test_the_request_preview_shows_every_parameter_and_the_custom_json_wins_for_every_chat_format(self):
        pg = self.page({})
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js');
          const req = { model: 'm1', messages: [{ role: 'system', content: 'S' }, { role: 'user', content: 'U' }], options: { temperature: 0.4, top_p: 0.8, num_predict: 50, stop: ['x'] }, reasoningEffort: 'low' };
          const ex = '{"temperature": 1.5, "stream": false, "tools": []}';
          return { ol: P.previewChat('ollama', Object.assign({}, req, { extra: ex })), op: P.previewChat('openrouter', Object.assign({}, req, { extra: ex })), op0: P.previewChat('openrouter', req),
                   ge: P.previewChat('google', Object.assign({}, req, { extra: '{"generationConfig": {"topP": 0.1}}' })),
                   bad: (() => { try { P.previewChat('openrouter', Object.assign({}, req, { extra: '{x' })); return 'no error'; } catch (e) { return e.code; } })(),
                   parse: [P.parseExtra(''), P.parseExtra('[1]'), P.parseExtra('{"a":1}')] }; }""")
        self.assertEqual(r["ol"]["body"]["stream"], False); self.assertEqual(r["ol"]["body"]["tools"], [])
        self.assertTrue(r["ol"]["url"].endswith("/api/chat"))
        self.assertEqual(r["op0"]["body"]["temperature"], 0.4); self.assertEqual(r["op0"]["body"]["reasoning_effort"], "low")
        self.assertEqual(r["op0"]["body"]["messages"][0], {"role": "system", "content": "S"}, "the system prompt is shown, the conversation is a placeholder")
        self.assertEqual(r["op"]["body"]["temperature"], 1.5, "the custom value replaces the app's value")
        self.assertEqual(r["op"]["body"]["top_p"], 0.8, "everything else stays visible")
        self.assertEqual(r["ge"]["body"]["generationConfig"]["topP"], 0.1); self.assertEqual(r["ge"]["body"]["generationConfig"]["temperature"], 0.4, "deep merge keeps the app's other values"); self.assertIn("systemInstruction", r["ge"]["body"])
        self.assertEqual(r["bad"], "BAD_REQUEST", "an invalid JSON stops the call")
        self.assertEqual([x["ok"] for x in r["parse"]], [True, False, True]); self.assertTrue(r["parse"][0]["empty"])

    def test_wavespeed_chat_sends_nothing_while_online_is_off(self):
        pg = self.page({"**/relay/**": lambda r: r.fulfill(status=200, body="")})
        n = len(self.bodies)
        r = pg.evaluate("""async () => { const { HeinzProviders: P } = await import('/lib/providers.js'); P.setKey('wavespeed', 'k'); P.setOnlineAllowed(false);
          try { await P.chat('wavespeed-llm', { model: 'm', messages: [{ role: 'user', content: 'x' }] }); return 'sent'; } catch (e) { return e.code; } }""")
        self.assertNotEqual(r, "sent"); self.assertEqual(len(self.bodies), n)


if __name__ == "__main__":
    unittest.main()
