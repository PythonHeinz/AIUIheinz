"""Page tests with Playwright and a simulated Ollama.

Setup (once):  pip install playwright && playwright install chromium
Run:           python3 tests/test_pages.py
Real models only run on the phone; here Ollama is answered by page.route().
"""
import glob, json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server, ROOT, glocke_leer, glocke_text, glocke_wait, own_voice
import re
from playwright.sync_api import sync_playwright

VIEWPORT = {"width": 426, "height": 803}  # Pixel 9 Pro
PAGES = ["/", "/hub.html", "/dashboard.html", "/sheet.html", "/vitals.html", "/tools/models/index.html", "/tools/filter/index.html", "/tools/design/index.html", "/tools/design/modus.html", "/chat.html", "/tools/setup/index.html", "/tools/configs/index.html", "/tools/scan/index.html", "/tools/studio/index.html", "/tools/convert2/index.html", "/tools/docheinz/index.html", "/tools/wikiheinz/index.html", "/tools/mischpult/index.html", "/tools/tonband/index.html", "/tools/satzkasten/index.html", "/tools/logbuch/index.html"]


def missing_classes(css, classes):
    """class names (without the dot) that have no selector in the css text (comments do not count)"""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    return [c for c in classes if not re.search(r"\." + re.escape(c) + r"(?![\w-])", css)]


class FakeOllama:
    """Answers /api/tags, /api/ps and /api/chat (NDJSON stream) for a page."""

    def __init__(self, page, chunks=("Hello", " world"), status=200, tags=("gemma2:2b", "qwen2.5:3b", "gemma:2b")):
        self.requests = []   # parsed /api/chat bodies (without preload requests)
        self.preloads = []   # preload requests (num_predict 1, stream false)
        self.unloads = []    # /api/generate bodies (model unload)
        self.loaded = False
        self.tags = tags
        self.chunks = chunks
        self.status = status
        page.route("**/localhost:11434/**", self.handle)

    def handle(self, route):
        url = route.request.url
        if url.endswith("/api/tags"):
            body = {"models": [{"name": n} for n in self.tags]}
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(body))
        if url.endswith("/api/ps"):
            return route.fulfill(status=200, content_type="application/json",
                                 body=json.dumps({"models": [{"name": "gemma2:2b"}]}))
        if url.endswith("/api/show"):
            return route.fulfill(status=200, content_type="application/json",
                                 body=json.dumps({"parameters": "temperature 1\ntop_k 64\nstop \"<end>\""}))
        if url.endswith("/api/generate"):
            self.unloads.append(json.loads(route.request.post_data))
            self.loaded = False
            return route.fulfill(status=200, content_type="application/json", body="{}")
        if url.endswith("/api/chat"):
            body = json.loads(route.request.post_data)
            if (body.get("options") or {}).get("num_predict") == 1:   # model preload
                self.preloads.append(body)
                return route.fulfill(status=200, content_type="application/json", body=json.dumps({
                    "done": True, "load_duration": 1000000000, "prompt_eval_count": 10, "eval_count": 1}))
            self.requests.append(body)
            if body.get("stream") is False:   # speed test: one JSON object, speed = 2.5 tokens/s per thread
                n = body["options"]["num_thread"]
                load = 100000000 if self.loaded else 5000000000
                self.loaded = True
                return route.fulfill(status=200, content_type="application/json", body=json.dumps({
                    "done": True, "load_duration": load, "prompt_eval_count": 25, "prompt_eval_duration": 500000000,
                    "eval_count": 32, "eval_duration": int(32 / (2.5 * n) * 1e9)}))
            if self.status != 200:
                return route.fulfill(status=self.status, body="nope")
            lines = [json.dumps({"message": {"role": "assistant", "content": c}, "done": False}) for c in self.chunks]
            lines.append(json.dumps({"done": True, "prompt_eval_count": 60, "eval_count": 92, "eval_duration": 4000000000, "load_duration": 2000000000, "prompt_eval_duration": 500000000}))
            return route.fulfill(status=200, content_type="application/x-ndjson", body="\n".join(lines) + "\n")
        return route.fulfill(status=404, body="")


class FakeOpenAI:
    """OpenAI-style engine (LiteRT-LM on 127.0.0.1:9379, or an online provider): /models and streamed /chat/completions."""

    def __init__(self, page, pattern, models=("gemma4-e2b",), chunks=("Hi", " there"), status=200, usage=True, finish="stop", reasoning=0, native=None, total=0):
        self.requests = []    # (headers, body) of /chat/completions
        self.native, self.native_calls = native, []    # Google: native list (/v1beta/models) as dicts; calls = (url, headers)
        self.model_calls = 0
        self.models, self.chunks, self.status, self.usage = models, chunks, status, usage
        self.finish, self.reasoning, self.total = finish, reasoning, total
        page.route(pattern, self.handle)

    def handle(self, route):
        url = route.request.url
        if route.request.method == "OPTIONS":
            return route.fulfill(status=204, headers={"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"})
        cors = {"access-control-allow-origin": "*"}
        if "/v1beta/models" in url:
            self.native_calls.append((url, route.request.headers))
            if self.native is None:
                return route.fulfill(status=404, headers=cors, body="no")
            return route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps({"models": self.native}))
        if url.endswith("/models"):
            self.model_calls += 1
            if self.status != 200:
                return route.fulfill(status=self.status, headers=cors, body="nope")
            return route.fulfill(status=200, content_type="application/json", headers=cors,
                                 body=json.dumps({"data": [{"id": m} for m in self.models]}))
        if url.endswith("/chat/completions"):
            self.requests.append((route.request.headers, json.loads(route.request.post_data)))
            if self.status != 200:
                return route.fulfill(status=self.status, headers=cors, body="nope")
            lines = ["data: " + json.dumps({"choices": [{"delta": {"content": c}}]}) for c in self.chunks]
            lines.append("data: " + json.dumps({"choices": [{"delta": {}, "finish_reason": self.finish}]}))
            if self.usage:
                use = {"prompt_tokens": 21, "completion_tokens": 7}
                if self.total:
                    use["total_tokens"] = self.total
                if self.reasoning:
                    use["completion_tokens_details"] = {"reasoning_tokens": self.reasoning}
                lines.append("data: " + json.dumps({"choices": [], "usage": use}))
            lines.append("data: [DONE]")
            return route.fulfill(status=200, content_type="text/event-stream", headers=cors, body="\n\n".join(lines) + "\n\n")
        return route.fulfill(status=404, body="")


class FakeGemini:
    """Google AI Studio, native route: GET /v1beta/models and streamed POST /v1beta/models/<id>:streamGenerateContent."""

    def __init__(self, page, chunks=("Hi", " there"), status=200, thoughts=0, finish="STOP", models=None):
        self.requests = []      # (url, headers, body)
        self.list_calls = []
        self.chunks, self.status, self.thoughts, self.finish = chunks, status, thoughts, finish
        self.models = models if models is not None else [
            {"name": "models/gemini-3.8-flash", "inputTokenLimit": 1048576, "outputTokenLimit": 65536, "thinking": True, "supportedGenerationMethods": ["generateContent"]},
            {"name": "models/gemini-2.5-flash", "inputTokenLimit": 1048576, "outputTokenLimit": 65536, "thinking": True, "supportedGenerationMethods": ["generateContent"]},
            {"name": "models/gemini-embedding-2", "supportedGenerationMethods": ["embedContent"]}]
        page.route("https://generativelanguage.googleapis.com/v1beta/**", self.handle)

    def handle(self, route):
        url = route.request.url
        cors = {"access-control-allow-origin": "*"}
        if route.request.method == "OPTIONS":
            return route.fulfill(status=204, headers={**cors, "access-control-allow-headers": "*", "access-control-allow-methods": "*"})
        if ":streamGenerateContent" in url:
            self.requests.append((url, route.request.headers, json.loads(route.request.post_data)))
            if self.status != 200:
                return route.fulfill(status=self.status, headers=cors, body='{"error":{"message":"nope"}}')
            lines = []
            for c in self.chunks:
                lines.append("data: " + json.dumps({"candidates": [{"content": {"role": "model", "parts": [{"text": c}]}}]}))
            usage = {"promptTokenCount": 21, "candidatesTokenCount": 7, "totalTokenCount": 28 + self.thoughts}
            if self.thoughts:
                usage["thoughtsTokenCount"] = self.thoughts
            lines.append("data: " + json.dumps({"candidates": [{"content": {"role": "model", "parts": [{"text": ""}]}, "finishReason": self.finish}], "usageMetadata": usage}))
            return route.fulfill(status=200, content_type="text/event-stream", headers=cors, body="\r\n\r\n".join(lines) + "\r\n\r\n")
        if "/v1beta/models" in url:
            self.list_calls.append((url, route.request.headers))
            return route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps({"models": self.models}))
        return route.fulfill(status=404, body="")


class PageTest(unittest.TestCase):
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

    def new_page(self, chat_model="gemma2:2b", **fake):
        ctx = self.browser.new_context(viewport=VIEWPORT)
        page = ctx.new_page()
        if chat_model:   # the Chat has no model until the first start: tests start with the default configuration set (chat_model=None: first start)
            page.add_init_script("localStorage.setItem('heinz_chat_default_v3', 'true'); if (!localStorage.getItem('heinz_chat_default')) localStorage.setItem('heinz_chat_default', JSON.stringify({provider: 'ollama', model: '%s'}))" % chat_model)
        self.errors, self.external = [], []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        page.on("request", lambda r: self.external.append(r.url) if not (
            r.url.startswith(self.srv.base) or "localhost:11434" in r.url or "127.0.0.1:9379" in r.url or r.url.startswith("data:") or r.url.startswith("blob:")) else None)
        self.ollama = FakeOllama(page, **fake)
        goto = page.goto

        def goto_ready(url, *a, **k):   # the bench loads its data files before it starts: wait until it is built
            wait = k.pop("ready", True)
            r = goto(url, *a, **k)
            if wait and url.split("?")[0].endswith("/dashboard.html"):
                page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
            return r
        page.goto = goto_ready
        reload = page.reload

        def reload_ready(*a, **k):
            r = reload(*a, **k)
            if page.url.split("?")[0].endswith("/dashboard.html"):
                page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
            return r
        page.reload = reload_ready
        # Das Menü hat Unterseiten: liegt das Zielfeld auf einer anderen Unterseite als der offenen, wechselt der Test dorthin, wie es ein Nutzer täte
        def zur_seite(sel):
            try:
                page.evaluate("""(s) => { const e = document.querySelector(s), m = document.getElementById('menu-sheet'), pg = e && e.closest('.pg');
                    if (pg && m && m.classList.contains('open') && pg.dataset.pg && !pg.classList.contains('on')) HeinzDashboard.showPage(pg.dataset.pg); }""", sel)
            except Exception:
                pass
        for name in ("click", "fill", "select_option"):
            orig = getattr(page, name)
            def wrapped(sel, *a, _o=orig, **k):
                if isinstance(sel, str) and ">>" not in sel: zur_seite(sel)
                return _o(sel, *a, **k)
            setattr(page, name, wrapped)
        page.route("**/127.0.0.1:9379/**", lambda route: route.abort())   # LiteRT-LM not running in tests
        self.addCleanup(ctx.close)
        return page

    def cfg_do(self, page, name, action):
        """Konfigurationsliste: Aktion einer Zeile (load, model, chat, rename, del); die Zeile wird über ihren Namen gefunden, ⋯ öffnet das Menü"""
        row = page.locator(".cfg-row", has=page.locator(".cfg-name", has_text=name)).first
        if action != "load":
            if not row.locator(".cfg-menu").is_visible(): row.locator(".cfg-more").click()
            row.locator(".cfg-do-" + action).click()
        else:
            row.locator(".cfg-do-load").click()

    def menu(self, page, pg=None):
        """open the menu sheet (and one of its sub pages)"""
        page.click(".burger-btn")
        if pg:
            page.evaluate("(p) => HeinzDashboard.showPage(p)", pg)       # Seiten der Seitenleiste und Unterseiten: der Test springt direkt (Seitenleiste: eigener Test)

    def chat_switch(self, page, model, provider="ollama"):
        """the Chat has no model choice: put the model into its default configuration and reload (stands in for the first-start choice)"""
        page.evaluate("([p, m]) => HeinzProviders.setChatDefaultModel(p, m)", [provider, model])
        page.reload()
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("m => document.getElementById('mod-t').textContent.indexOf(m) >= 0", arg=model)

    def set_model(self, page, name):
        page.click("#model-chip")
        page.click('#model-list [data-model="%s"]' % name)

    def capture_copy(self, page, key):
        """replaces the clipboard (navigator.clipboard.writeText) by a recorder: the copied text lands in window.<key>"""
        page.evaluate("k => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window[k] = t; return Promise.resolve(); } }, configurable: true }); }", key)

    def proto(self, page, index=-1):
        """text of the test log under the answer with this index (default: the last one)"""
        self.capture_copy(page, "__proto")
        page.evaluate("i => { const b = document.querySelectorAll('.msg-assistant .msg-proto'); b[i < 0 ? b.length + i : i].click(); }", index)
        return page.evaluate("window.__proto")

    def send(self, page, text):
        page.fill("#query", text)
        page.click("#send-btn")
        page.wait_for_function("document.querySelectorAll('.msg-assistant').length > 0 && !document.querySelector('#send-btn').classList.contains('stopping')")

    # ---------- Markdown shared by the Dashboard and the Chat (lib/shared/markdown.js, Phase 2, 13.11.2026) ----------
    MD_SAMPLE = "# Title\n\nSome **bold** and *it* and `code`.\n\n> quote\n\n- a\n- b\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n```python\nprint('x')\nfor i in range(3): pass\n```\n"
    MD_PICK = ("(root) => ['h1', 'p', 'blockquote', 'ul', 'table', '.code-wrap'].map(s => { const e = root.querySelector(s); return e ? e.outerHTML : s + ' missing'; }).join('\\n')")
    MD_STYLE = ("(root) => ['.code-wrap pre', '.code-wrap pre code', '.tok-k', '.md-table th', '.md-table td', 'blockquote', 'h1'].map(s => { const e = root.querySelector(s); if (!e) return s + ' missing'; const c = getComputedStyle(e); "
                "return [s, c.backgroundColor, c.color, c.padding, s === '.code-wrap pre code' ? '' : c.borderRadius, c.borderTopColor, ['.code-wrap pre code', '.md-table th', '.md-table td'].includes(s) ? c.fontSize : '', c.margin].join('|'); }).join('\\n')")

    def _markdown_of_both_pages(self, fn):
        out = {}
        page = self.new_page()
        FakeOllama(page, chunks=(self.MD_SAMPLE,))
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.fill("#q", "Hi"); page.click("#send")
        page.wait_for_selector("#log .msg.a .code-wrap")
        out["chat"] = page.evaluate(fn, page.query_selector("#log .msg.a"))
        page = self.new_page()
        FakeOllama(page, chunks=(self.MD_SAMPLE,))
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Hi")
        page.wait_for_selector(".msg-assistant .code-wrap")
        out["dashboard"] = page.evaluate(fn, page.query_selector(".msg-assistant"))
        return out

    def test_chat_and_dashboard_render_markdown_with_the_same_markup(self):
        out = self._markdown_of_both_pages(self.MD_PICK)
        for v in out.values():
            self.assertNotIn(" missing", v, "every element of the sample is drawn")
        self.assertEqual(out["chat"], out["dashboard"])
        self.assertIn("tok-k", out["chat"], "syntax colouring in the chat")

    def test_chat_and_dashboard_style_markdown_blocks_the_same(self):
        out = self._markdown_of_both_pages(self.MD_STYLE)
        for v in out.values():
            self.assertNotIn(" missing", v)
        self.assertEqual(out["chat"], out["dashboard"], "code block, table, colours and headings come from lib/core.css")

    def test_reading_above_during_an_answer_is_not_pulled_down(self):
        page = self.new_page()
        FakeOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        r = page.evaluate("""async () => {
            const v = await import('/lib/chat/view.js'), s = await import('/lib/chat/state.js'), box = document.getElementById('log'), out = {};
            const para = (n) => Array.from({ length: n }, (_, i) => 'Absatz ' + i + ' mit etwas Text, damit die Antwort lang wird.').join('\\n\\n');
            s.state.msgs = [{ role: 'user', content: 'Frage' }, { role: 'assistant', content: para(40) }];
            s.state.gen = true;
            v.renderLog(true);
            await new Promise(r => setTimeout(r, 50));
            out.unten1 = box.scrollHeight - box.scrollTop - box.clientHeight;      // first answer render: at the bottom
            box.scrollTo({ top: 200, behavior: 'instant' }); box.dispatchEvent(new Event('scroll'));            // the reader scrolls up
            await new Promise(r => setTimeout(r, 50));
            s.state.msgs[1].content += '\\n\\n' + para(10);                           // more text arrives
            v.renderLog(true);
            await new Promise(r => setTimeout(r, 50));
            out.gehalten = box.scrollTop;
            v.renderLog(false);                                                     // the answer is done
            await new Promise(r => setTimeout(r, 50));
            out.fertig = box.scrollTop;
            box.scrollTo({ top: box.scrollHeight, behavior: 'instant' }); box.dispatchEvent(new Event('scroll'));   // back to the bottom: follows again
            await new Promise(r => setTimeout(r, 50));
            s.state.msgs[1].content += '\\n\\n' + para(10);
            v.renderLog(true);
            await new Promise(r => setTimeout(r, 50));
            out.unten2 = box.scrollHeight - box.scrollTop - box.clientHeight;
            s.state.gen = false;
            return out;
        }""")
        self.assertLess(r["unten1"], 2, r)
        self.assertEqual(r["gehalten"], 200, "reading position is kept while text arrives: %r" % r)
        self.assertEqual(r["fertig"], 200, "and after the answer is done: %r" % r)
        self.assertLess(r["unten2"], 2, "at the bottom the view follows the text again: %r" % r)

    def test_numbered_list_keeps_counting_after_sub_bullets(self):
        md = "1. **Eins**\n   * a\n2. **Zwei**\n   * b\n3. **Drei**\n\nNeu:\n\n1. Anfang\n2. Mitte"
        page = self.new_page()
        FakeOllama(page, chunks=(md,))
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.fill("#q", "Hi"); page.click("#send")
        page.wait_for_selector("#log .msg.a ol")
        starts = page.evaluate("[...document.querySelectorAll('#log .msg.a ol')].map(o => o.getAttribute('start'))")
        self.assertEqual(starts, [None, "2", "3", None], "interrupted list continues at 2 and 3, a new list starts at 1")

    def test_first_message_starts_below_the_fade_of_the_top_bar(self):
        page = self.new_page()
        FakeOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.fill("#q", "Hi"); page.click("#send")
        page.wait_for_selector("#log .msg.u")
        d = page.evaluate("(() => { const bar = document.querySelector('.top').getBoundingClientRect(), m = document.querySelector('#log .msg.u').getBoundingClientRect(); return m.top - bar.bottom; })()")
        self.assertGreaterEqual(d, 22, "the first bubble is not inside the 22 px fade under the bar: %r" % d)

    def test_chat_top_bar_fades_the_text_out_softly_like_the_dashboard(self):
        page = self.new_page()
        FakeOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        s = page.evaluate("(() => { const c = getComputedStyle(document.querySelector('.top'), '::after'); return [c.height, c.position, c.backdropFilter || c.webkitBackdropFilter, c.pointerEvents]; })()")
        self.assertEqual(s[0], "22px"); self.assertEqual(s[1], "absolute"); self.assertIn("blur", s[2]); self.assertEqual(s[3], "none")

    def test_chat_input_row_is_centered_also_with_the_side_margin_on(self):
        page = self.new_page()
        FakeOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.evaluate("document.body.classList.add('sl-an')")   # side bar on: text moves in, the input row must not
        r = page.evaluate("(() => { const b = document.querySelector('.comp').getBoundingClientRect(); return [b.left, innerWidth - b.right]; })()")
        self.assertLess(abs(r[0] - r[1]), 1, "left and right distance of the input row to the screen edge are equal: %r" % r)
        lg = page.evaluate("getComputedStyle(document.getElementById('log')).marginLeft")
        self.assertEqual(lg, "24px", "the answer text still moves in")

    HAPTIK_STUB = ("window.__vib = []; window.__wl = { req: 0, rel: 0 };"
                   "Object.defineProperty(navigator, 'vibrate', { value: (p) => { window.__vib.push(p); return true; }, configurable: true });"
                   "Object.defineProperty(navigator, 'wakeLock', { value: { request: () => { window.__wl.req++; return Promise.resolve({ release: () => { window.__wl.rel++; return Promise.resolve(); } }); } }, configurable: true });")

    def test_chat_gives_one_short_tap_when_the_answer_is_done_and_keeps_the_screen_on_meanwhile(self):
        page = self.new_page()
        page.add_init_script(self.HAPTIK_STUB)
        FakeOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        self.assertEqual(page.evaluate("window.__vib"), [], "no tap before an answer")
        page.fill("#q", "Hi"); page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        page.wait_for_function("window.__vib.length === 1")
        self.assertEqual(page.evaluate("window.__vib"), [30], "one short tap")
        self.assertEqual(page.evaluate("window.__wl"), {"req": 1, "rel": 1}, "screen held during the answer, released after it")

    def test_chat_does_not_vibrate_or_hold_the_screen_when_the_switch_is_off(self):
        page = self.new_page()
        page.add_init_script(self.HAPTIK_STUB)
        page.add_init_script("localStorage.setItem('heinz_vibration', '0')")
        FakeOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.fill("#q", "Hi"); page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        page.wait_for_timeout(500)
        self.assertEqual(page.evaluate("window.__vib"), [])
        self.assertEqual(page.evaluate("window.__wl"), {"req": 0, "rel": 0})

    def test_chat_does_not_vibrate_when_the_answer_is_stopped(self):
        page = self.new_page()
        page.add_init_script(self.HAPTIK_STUB)
        FakeOllama(page)
        # the answer request hangs (never fulfilled); other requests fall back to the fake
        page.route("**/localhost:11434/api/chat", lambda route: route.fallback() if (json.loads(route.request.post_data).get("options") or {}).get("num_predict") == 1 else None)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.fill("#q", "Hi"); page.click("#send")
        page.wait_for_function("window.__wl.req === 1")
        page.click("#send")   # the send button is the stop button while it answers
        page.wait_for_function("window.__wl.rel === 1")
        page.wait_for_timeout(400)
        self.assertEqual(page.evaluate("window.__vib"), [], "stopped answer: no tap")

    def test_dashboard_menu_has_the_vibration_switch_under_appearance_default_on(self):
        page = self.new_page()
        page.add_init_script(self.HAPTIK_STUB)
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length >= 1")
        self.menu(page, "look")
        self.assertTrue(page.is_checked("#vib-on"), "on by default")
        page.click("label.row:has(#vib-on)")   # switch off
        self.assertEqual(page.evaluate("localStorage.getItem('heinz_vibration')"), "0")
        self.assertEqual(page.evaluate("window.__vib"), [])
        page.click("label.row:has(#vib-on)")   # on again: a short tap as feedback
        self.assertEqual(page.evaluate("localStorage.getItem('heinz_vibration')"), "1")
        self.assertEqual(page.evaluate("window.__vib"), [30])

    def test_code_block_copy_button_works_in_the_chat(self):
        page = self.new_page()
        page.add_init_script("Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copied = t; return Promise.resolve(); } }, configurable: true })")
        FakeOllama(page, chunks=(self.MD_SAMPLE,))
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.fill("#q", "Hi"); page.click("#send")
        page.wait_for_selector("#log .msg.a .code-copy")
        page.click("#log .msg.a .code-copy")
        page.wait_for_function("document.querySelector('#log .code-copy').textContent === '\u2713'")
        self.assertEqual(page.evaluate("window.__copied"), "print('x')\nfor i in range(3): pass")

    def test_conversation_row_has_the_same_structure_in_the_chat_and_the_dashboard(self):
        # one row builder (lib/shared/conversations.js), five pills with symbol and text in both lists (decision of the developer, 13.11.2026)
        skel = ("(row) => Array.from(row.querySelectorAll('*')).map(e => e.tagName.toLowerCase() + '.' + (e.getAttribute('class') || '').split(' ').filter(c => c !== 'sel').join('.') + (e.dataset.act ? '#' + e.dataset.act : '') "
                "+ (e.tagName === 'use' ? '=' + e.getAttribute('href').split('#')[1] : '') + (e.tagName === 'SPAN' || e.tagName === 'span' ? ':text' + (e.textContent.trim() ? '' : '-empty') : '')).join(' ')")
        out = {}
        page = self.new_page()
        FakeOllama(page)
        page.add_init_script("if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); localStorage.setItem('heinz_slim_chats', JSON.stringify([{id: 1, title: 'Hallo', ts: 1762000000000, model: 'gemma2:2b', provider: 'ollama', pinned: true, messages: [{role: 'user', content: 'Hi'}]}])); }")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.click("#hist")
        page.wait_for_selector("#chats .saved-item")
        out["chat"] = page.evaluate(skel, page.query_selector("#chats .saved-item"))
        texts = page.evaluate("Array.from(document.querySelectorAll('#chats .pill span')).map(e => e.textContent)")
        self.assertEqual(len(texts), 5)
        self.assertTrue(all(texts), "every pill has a text in the chat list")
        page = self.new_page()
        FakeOllama(page)
        page.add_init_script("if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); localStorage.setItem('heinz_chats', JSON.stringify([{id: 1, title: 'Hallo', ts: '12.11.2026, 10:00:00', model: 'gemma2:2b', provider: 'ollama', mode: 'wilson', pinned: true, messages: [{role: 'user', content: 'Hi'}]}])); }")
        page.goto(self.srv.base + "/dashboard.html")
        page.click("#mode-bar [data-mode=wilson]")   # the list shows the chats of the chosen person; the app starts on Heinz
        page.wait_for_selector("#saved-list .saved-item", state="attached")
        out["dashboard"] = page.evaluate(skel, page.query_selector("#saved-list .saved-item"))
        self.assertEqual(out["chat"], out["dashboard"])
        self.assertIn("#del", out["chat"])

    def test_chat_list_title_tap_closes_only_the_pills_and_long_press_selects_several(self):
        page = self.new_page()
        FakeOllama(page)
        chats = [{"id": 10 + i, "title": "Chat " + str(i), "ts": 1762000000000 + i * 1000, "model": "gemma2:2b", "messages": [{"role": "user", "content": "hi"}]} for i in range(3)]
        page.add_init_script("if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); localStorage.setItem('heinz_slim_chats', %s); }" % json.dumps(json.dumps(chats)))
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.click("#hist")
        page.wait_for_selector("#chats .saved-item")
        row = page.locator("#chats .saved-item").first
        self.assertEqual(page.locator("#chats .ibtn.more").count(), 0, "no three-dots button")
        geo = page.evaluate("""(() => { const sr = document.querySelector('#chats .saved-item .sr'), m = sr.querySelector('.more').getBoundingClientRect(), r = sr.getBoundingClientRect(), c = getComputedStyle(sr, '::before'); return {h: r.height, mw: m.width, mh: m.height, cw: parseFloat(c.width), ch: parseFloat(c.height), rad: c.borderRadius}; })()""")
        self.assertAlmostEqual(geo["mh"], geo["h"], delta=1.5, msg="tap area spans the row height")
        self.assertGreaterEqual(geo["mw"], geo["cw"] - 1, "tap area covers the whole groove")
        self.assertAlmostEqual(geo["ch"], geo["h"] / 2, delta=1.5, msg="groove is half the row height")
        self.assertEqual(geo["rad"], "999px 0px 0px 999px", "finger groove: half circle left, rectangle to the right cell edge")
        row.locator(".more").click()
        self.assertTrue(page.evaluate("document.querySelector('#chats .saved-item').classList.contains('open')"))
        row.locator(".more").click()
        self.assertFalse(page.evaluate("document.querySelector('#chats .saved-item').classList.contains('open')"), "second tap on the line hides the pills")
        row.locator(".more").click()
        page.evaluate("window.scrollTo(0, 0)")
        box = page.evaluate("(() => { const r = document.querySelector('#chats .saved-item.open .acts2').getBoundingClientRect(), q = document.querySelector('#chats .saved-item.open').getBoundingClientRect(); return [r.left - q.left, q.right - r.right]; })()")
        self.assertLessEqual(box[0], 1, "the aluminium plate starts at the left edge of the entry")
        self.assertGreater(box[1], 5, "black ground remains to the right of the plate (plate = 90 % of the pill row)")
        self.assertLess(box[1], 80)
        row.locator(".load").click()
        self.assertFalse(page.evaluate("document.querySelector('#chats .saved-item').classList.contains('open')"), "tap on the title closes the pills")
        self.assertTrue(page.evaluate("document.getElementById('sh-hist').classList.contains('open')"), "the list stays open")
        # long press selects, a tap adds, delete removes the selected ones
        def press(loc):
            b = loc.bounding_box()
            page.mouse.move(b["x"] + 30, b["y"] + b["height"] / 2); page.mouse.down(); page.wait_for_timeout(650); page.mouse.up()
        press(page.locator("#chats .saved-item .load").nth(0))
        self.assertFalse(page.is_hidden("#sel-bar"))
        self.assertEqual(page.inner_text("#sel-count"), "1 selected")
        page.locator("#chats .saved-item .load").nth(1).click()
        self.assertEqual(page.inner_text("#sel-count"), "2 selected")
        self.assertEqual(page.locator("#chats .saved-item.sel").count(), 2)
        page.once("dialog", lambda d: d.accept())
        page.click("#sel-del")
        self.assertEqual(page.locator("#chats .saved-item").count(), 1)
        self.assertTrue(page.is_hidden("#sel-bar"))
        press(page.locator("#chats .saved-item .load").nth(0))
        page.click("#sel-x")
        self.assertTrue(page.is_hidden("#sel-bar"))
        self.assertEqual(page.locator("#chats .saved-item").count(), 1, "cancel keeps the chat")
        self.assertEqual(self.errors, [])

    def test_dashboard_list_title_tap_closes_only_the_pills(self):
        page = self.new_page()
        FakeOllama(page)
        chats = [{"id": 20 + i, "title": "Chat " + str(i), "ts": "12.11.2026, 10:00:0" + str(i), "model": "gemma2:2b", "mode": "wilson", "messages": []} for i in range(2)]
        page.add_init_script("if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); localStorage.setItem('heinz_chats', %s); }" % json.dumps(json.dumps(chats)))
        page.goto(self.srv.base + "/dashboard.html")
        page.click("#mode-bar [data-mode=wilson]")
        page.wait_for_selector("#saved-list .saved-item", state="attached")
        page.evaluate("document.querySelector('#saved-list .saved-item .more').click()")
        self.assertTrue(page.evaluate("document.querySelector('#saved-list .saved-item').classList.contains('open')"))
        before = page.evaluate("HeinzDashboard.getSaved().length")
        page.evaluate("document.querySelector('#saved-list .saved-item .load').click()")
        self.assertFalse(page.evaluate("document.querySelector('#saved-list .saved-item').classList.contains('open')"), "tap on the title closes the pills")
        self.assertEqual(page.evaluate("HeinzDashboard.getSaved().length"), before)
        self.assertEqual(self.errors, [])

    def test_every_module_file_loads_as_the_first_module_of_a_page(self):
        # Cycles between files are allowed (docs/MODULE.md) as long as nothing uses an import while its file loads.
        # Importing each file first, in a fresh page, makes such a use fail (use of a binding before its file ran).
        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        bad = {}
        for page_file, folder in (("dashboard.html", "lib/dashboard"), ("chat.html", "lib/chat")):
            names = sorted(os.path.basename(f) for f in glob.glob(os.path.join(root, folder, "*.js")))
            names = [n for n in names if n not in ("failsafe.js", "main.js")]
            self.assertGreater(len(names), 8)
            for n in names:
                ctx = self.browser.new_context(viewport=VIEWPORT, service_workers="block")
                try:
                    page = ctx.new_page()
                    page.route("**/localhost:11434/**", lambda route: route.abort())
                    page.route("**/" + folder + "/main.js", lambda route: route.fulfill(status=200, content_type="text/javascript", body=""))   # the real start is not wanted here
                    page.goto(self.srv.base + "/" + page_file)
                    res = page.evaluate("async f => { try { await import(f); return ''; } catch (e) { return String(e); } }", "/" + folder + "/" + n)
                    if res:
                        bad[folder + "/" + n] = res
                finally:
                    ctx.close()
        self.assertEqual(bad, {})

    def test_a_failed_start_of_the_bench_is_shown_on_the_page(self):
        # without the data files the bench cannot start; the page must say so instead of staying half built
        ctx = self.browser.new_context(viewport=VIEWPORT, service_workers="block")   # the service worker would bypass the route
        self.addCleanup(ctx.close)
        page = ctx.new_page()
        page.route("**/localhost:11434/**", lambda route: route.abort())
        page.route("**/lib/data/modes.json", lambda route: route.fulfill(status=404, body=""))
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_selector("#init-error", timeout=8000)
        self.assertIn("modes.json", page.inner_text("#init-error"))
        self.assertFalse(page.evaluate("HeinzDashboard.ready"))
        self.assertEqual(page.inner_text("#init-error button >> nth=0"), "Update", "a way out of the error: update, reload, close")
        page.click("#init-error button >> nth=2")
        self.assertEqual(page.locator("#init-error").count(), 0, "the message can be closed so the menu is reachable")

    def test_all_pages_load_without_errors_and_stay_offline(self):
        page = self.new_page()
        for p in PAGES:
            page.goto(self.srv.base + p)
            page.wait_for_timeout(300)
        self.assertEqual(self.errors, [])
        self.assertEqual(self.external, [], "page made a request outside localhost")

    def test_chat_streams_answer_and_badges(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Hi there")
        self.assertEqual(page.inner_text(".msg-assistant").replace("📋", "").strip(), "Hello world")
        # every bubble has its own copy button (user and assistant)
        self.assertEqual(page.locator(".msg-user .msg-copy").count(), 1)
        self.assertEqual(page.locator(".msg-assistant .msg-copy").count(), 1)
        self.assertEqual(page.inner_text("#dash-p-tok"), "60")
        self.assertEqual(page.inner_text("#dash-a-tok"), "92")
        self.assertEqual(page.inner_text("#dash-speed"), "23.0")
        self.assertEqual(page.inner_text("#dash-start"), "2.5", "load + prompt processing time")
        body = self.ollama.requests[0]
        self.assertTrue(body["stream"])
        self.assertEqual(body["messages"][0]["role"], "system")
        self.assertEqual(body["messages"][-1], {"role": "user", "content": "Hi there"})
        self.assertIn('start your reply with "Dude,"', body["messages"][0]["content"])
        self.assertEqual(self.errors, [])

    def test_language_switch_changes_system_prompt(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.click("#lang-btn")
        self.send(page, "Hallo")
        self.assertIn('start your reply with "Digger,"', self.ollama.requests[0]["messages"][0]["content"])

    def pick_model(self, page, model):
        page.wait_for_function("(m) => [...document.querySelectorAll('#model-select option')].some(o => o.value === m)", arg=model)   # the list comes from the engine (no fallback list since 04.12.2026)
        page.evaluate("(m) => { const s = document.getElementById('model-select'); s.value = m; s.dispatchEvent(new Event('change', {bubbles: true})); }", model)

    def test_mode_switch_sets_prompt_and_params_for_the_chosen_model(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.pick_model(page, "qwen2.5:3b")
        page.click("#mode-bar [data-mode=audit]")
        page.fill("#context", "Some context text")
        self.send(page, "Check it")
        body = self.ollama.requests[0]
        self.assertEqual(body["model"], "qwen2.5:3b")
        self.assertAlmostEqual(body["options"]["temperature"], 0.15)
        self.assertEqual(body["messages"][0]["role"], "system")
        self.assertIn("Some context text", body["messages"][0]["content"], "audit keeps the context in the system message")
        self.assertEqual(body["messages"][-1]["content"], "Check it", "the user message stays the plain question")

    def test_http_error_is_shown_and_question_removed_from_history(self):
        page = self.new_page(status=404)
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Hi")
        self.assertIn("404", page.inner_text(".msg-assistant"))
        self.ollama.status = 200   # next attempt succeeds
        self.send(page, "Again")
        users = [m for m in self.ollama.requests[-1]["messages"] if m["role"] == "user"]
        self.assertEqual([m["content"] for m in users], ["Again"], "failed question must not stay in history")
        self.assertEqual(self.errors, [])

    # ---- Chat-Strang, Schritt 1 ----
    def test_num_thread_is_sent_saved_per_model_and_survives_default_values(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.send(page, "one")
        self.assertEqual(self.ollama.requests[0]["options"]["num_thread"], 2, "default is 2")
        page.evaluate("var e=document.getElementById('param-threads'); e.value=3; e.dispatchEvent(new Event('input', {bubbles: true}))")
        self.send(page, "two")
        self.assertEqual(self.ollama.requests[1]["options"]["num_thread"], 3)
        # saved per model: other model keeps default, original model keeps 3 after reload
        self.set_model(page, "gemma:2b")
        self.assertEqual(page.input_value("#param-threads"), "2")
        self.set_model(page, "gemma2:2b")
        self.assertEqual(page.input_value("#param-threads"), "3")
        page.reload()
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.assertEqual(page.input_value("#param-threads"), "3")
        # sent together with the context, whatever the person (threads are speed, not sampling)
        page.click("#mode-bar [data-mode=native]")
        self.send(page, "three")
        self.assertEqual(self.ollama.requests[-1]["options"], {"num_thread": 3, "num_ctx": self.ollama.requests[-1]["options"]["num_ctx"]})
        # 0 = Ollama default: not sent at all
        page.evaluate("var e=document.getElementById('param-threads'); e.value=0; e.dispatchEvent(new Event('input', {bubbles: true}))")
        self.send(page, "four")
        self.assertNotIn("num_thread", self.ollama.requests[-1]["options"])

    HF = "hf.co/mradermacher/Qwen2.5-3B-Instruct-abliterated-GGUF:Q4_K_M"

    def test_model_list_comes_from_ollama_and_heinz_mode_uses_the_native_abliterated_model_with_the_persona_prompt(self):
        page = self.new_page(tags=("qwen2.5:3b", self.HF, "nomic-embed-text:latest", "gemma2:2b"))
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        opts = page.eval_on_selector_all("#model-select option", "els => els.map(e => e.value)")
        self.assertIn(self.HF, opts)
        self.assertNotIn("nomic-embed-text:latest", opts, "embedding models are not chat models")
        page.evaluate("(m) => { const s = document.getElementById('model-select'); s.value = m; s.dispatchEvent(new Event('change', {bubbles: true})); }", self.HF)
        page.click("#mode-bar [data-mode=heinz]")
        self.assertEqual(page.input_value("#model-select"), self.HF, "the mode keeps the chosen model")
        self.assertFalse(page.is_disabled("#model-chip"), "model stays selectable in every mode")
        self.send(page, "Hey")
        body = self.ollama.requests[0]
        self.assertEqual(body["model"], self.HF)
        self.assertEqual(body["options"]["stop"], ["Als KI", "As an AI"])
        self.assertEqual((body["options"]["temperature"], body["options"]["top_p"], body["options"]["top_k"]), (0.6, 0.9, 40))
        self.assertEqual(body["messages"][0]["role"], "system")
        self.assertTrue(body["messages"][0]["content"].startswith("You are Heinz: completely unfiltered"), "persona text from lib/personas.js, sent with the request")
        self.assertTrue(body["messages"][0]["content"].endswith('The user writes English. Reply in English and start your reply with "Dude,".'), "the language line of the message (short text: the language of the interface) is the last line")

    def test_changing_the_mode_keeps_the_chosen_model(self):
        page = self.new_page(tags=("gemma2:2b", "qwen2.5:3b", self.HF))
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.evaluate("(m) => { const s = document.getElementById('model-select'); s.value = m; s.dispatchEvent(new Event('change', {bubbles: true})); }", "qwen2.5:3b")
        for mode in ("heinz", "wilson", "audit", "creative", "code"):
            page.click("#mode-bar [data-mode=%s]" % mode)
            self.assertEqual(page.input_value("#model-select"), "qwen2.5:3b", mode)
        self.assertEqual(page.evaluate("HeinzProviders.activeModel().model"), "qwen2.5:3b", "the shared choice is not changed by a mode click")

    def test_old_source_settings_are_ignored_but_kept_and_the_persona_is_sent(self):
        page = self.new_page(tags=("gemma2:2b", "qwen2.5:3b", self.HF))
        page.add_init_script("if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('heinz_settings', JSON.stringify({model: 'qwen2.5:3b', mode: 'heinz', sysSrc: 'model', paramSrcBy: {x: 'own'}, modesOnly: true, useDefault: true, ownSystem: true})); }")
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.send(page, "Hey")
        self.assertEqual(self.ollama.requests[0]["messages"][0]["role"], "system")
        self.assertIn("You are Heinz", self.ollama.requests[0]["messages"][0]["content"])
        self.assertIn("num_ctx", self.ollama.requests[0]["options"], "the old default-values switch no longer drops the context")
        page.evaluate("HeinzDashboard.saveSettings()")
        stored = page.evaluate("JSON.parse(localStorage.getItem('heinz_settings'))")
        self.assertEqual(stored.get("sysSrc"), "model", "old keys stay in the stored settings, unused")

    def test_wilson_mode_sends_the_persona_with_its_sampling_to_the_native_gemma(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.evaluate("(m) => { const s = document.getElementById('model-select'); s.value = m; s.dispatchEvent(new Event('change', {bubbles: true})); }", "gemma2:2b")
        page.click("#mode-bar [data-mode=creative]")
        page.click("#mode-bar [data-mode=wilson]")
        self.assertEqual(page.input_value("#model-select"), "gemma2:2b")
        self.send(page, "Hey")
        body = self.ollama.requests[0]
        self.assertTrue(body["messages"][0]["content"].startswith("You are Wilson: the imaginary friend"))
        self.assertEqual((body["options"]["temperature"], body["options"]["top_p"], body["options"]["top_k"]), (0.7, 0.9, 40))

    def test_personas_live_outside_the_models(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("typeof HeinzPersonas !== 'undefined'")
        self.assertEqual(page.evaluate("HeinzPersonas.list()"), ["wilson", "heinz"])
        p = page.evaluate("HeinzPersonas.get('heinz')")
        self.assertEqual((p["model"], p["alt"], p["stop"]), ("gemma4-e4b", ["gemma4-e2b"], ["Als KI", "As an AI"]))   # since 04.12.2026 every person runs on LiteRT gemma4-e4b (alt gemma4-e2b)
        page.evaluate("HeinzPersonas.get('heinz').system = 'changed'")
        self.assertTrue(page.evaluate("HeinzPersonas.get('heinz').system").startswith("You are Heinz"), "get returns a copy")

    def _heinz_dashboard(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#mode-bar [data-mode=heinz]")
        return page

    def _send_again(self, page, text, n):
        page.fill("#query", text)
        page.click("#send-btn")
        page.wait_for_function("(n) => document.querySelectorAll('.msg-assistant').length >= n && !document.querySelector('#send-btn').classList.contains('stopping')", arg=n)
        return self.ollama.requests[-1]["messages"][0]["content"]

    def test_heinz_language_line_follows_the_language_of_each_message(self):
        # docs/PERSONEN.md: the start word (Digger / Dude) comes from the code per message, not from the fixed prompt
        page = self._heinz_dashboard()
        de = self._send_again(page, "Wie viele Kalorien hat ein Apfel?", 1)
        self.assertTrue(de.endswith('The user writes German. Reply in German and start your reply with "Digger,".'), de[-140:])
        self.assertNotIn("Respond in English.", de)
        self.assertNotIn("The user writes", page.evaluate("HeinzDashboard.basePromptText ? HeinzDashboard.basePromptText() : document.getElementById('ps-text').value"), "the prompt field shows the prompt without the per-message line")
        en = self._send_again(page, "How long should I steep green tea?", 2)
        self.assertTrue(en.endswith('The user writes English. Reply in English and start your reply with "Dude,".'), en[-140:])
        self.assertEqual(de.split("\n\nThe user writes")[0], en.split("\n\nThe user writes")[0], "only the last line changes, the prompt stays the same")

    def test_heinz_mood_line_comes_rarely_and_never_twice_in_a_row(self):
        page = self._heinz_dashboard()
        first = self._send_again(page, "Wie viele Kalorien hat ein Apfel?", 1)
        self.assertNotIn("unexpectedly warm and empathic", first, "the counter starts at zero: no mood in the first messages")
        page.evaluate("HeinzSprache.zufall = function () { return 0; }; localStorage.setItem('heinz_laune', JSON.stringify({seit: 10}))")
        mood = self._send_again(page, "Wie lange braucht Pasta?", 2)
        self.assertTrue(mood.endswith("This time, for once, you are unexpectedly warm and empathic. One short reply, then back to normal."), mood[-160:])
        self.assertIn('start your reply with "Digger,".', mood)
        after = self._send_again(page, "Und Reis?", 3)
        self.assertNotIn("unexpectedly warm and empathic", after, "never twice in a row")

    def test_heinz_chat_adds_the_language_line_only_to_an_unchanged_heinz_configuration(self):
        page = self.new_page(chat_model=None)
        fake = FakeOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        def ask(prompt_suffix):
            page.evaluate("(suf) => { const p = HeinzPersonas.get('heinz'); localStorage.setItem('heinz_configs', JSON.stringify([{id: 'h1', name: 'H', provider: 'ollama', model: 'qwen2.5:3b', person: 'heinz', prompt: p.system + suf, tone: null, stop: [], runtime: null}])); localStorage.setItem('heinz_chat_config', JSON.stringify('h1')); }", prompt_suffix)
            page.reload()
            page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
            page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('qwen2.5:3b') >= 0")
            n = len(fake.requests)
            page.fill("#q", "Wie lange braucht Pasta?"); page.click("#send")
            page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
            for _ in range(60):   # the saved conversation is shown after the reload: wait for the new request itself
                if len(fake.requests) > n:
                    break
                page.wait_for_timeout(100)
            self.assertGreater(len(fake.requests), n)
            return fake.requests[-1]["messages"][0]["content"]
        same = ask("")
        self.assertTrue(same.endswith('The user writes German. Reply in German and start your reply with "Digger,".'), same[-140:])
        edited = ask(" Extra rule.")
        self.assertTrue(edited.endswith("Extra rule."), "an edited prompt is sent exactly as the user wrote it: no line is added")
        self.assertNotIn("The user writes German", edited)

    def _chat_person_page(self, assign=None):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        return page

    def _pick_person(self, page, person):
        page.click(".sl-kragen")
        page.click(".psw-zeile")
        page.click("[data-person=%s]" % person)

    def test_greeting_and_input_hint_follow_the_person_in_both_languages_and_never_repeat_at_once(self):
        page = self._chat_person_page()
        B = "HeinzBegruessung"
        for person in ("neutral", "heinz", "wilson"):
            for ort in ("gruss", "hinweis"):
                en = page.evaluate("%s.liste('%s','%s','en')" % (B, person, ort)); de = page.evaluate("%s.liste('%s','%s','de')" % (B, person, ort))
                self.assertEqual((len(en), len(de)), (12, 12), person + ort)
                self.assertEqual(len(set(en)), 12); self.assertEqual(len(set(de)), 12)
        # a person without its own list (native, own persons) uses the neutral one; the small modes only have hints
        self.assertEqual(page.evaluate("%s.liste('native','gruss','en')" % B), page.evaluate("%s.liste('neutral','gruss','en')" % B))
        self.assertGreaterEqual(len(page.evaluate("%s.liste('code','hinweis','de')" % B)), 4)
        # own persons: "Ask {name} …"
        self.assertEqual(page.evaluate("%s.hinweis('own-x','en','Karen')" % B), "Ask Karen …")
        self.assertEqual(page.evaluate("%s.hinweis('own-x','de','Karen')" % B), "Frag Karen …")
        # never the same text twice in a row, even if the random source keeps returning the same index
        seen = page.evaluate("(() => { %s.zufall = () => 0.5; const r = []; for (let i = 0; i < 6; i++) { %s.neu(); r.push(%s.gruss('heinz','en')); } return r; })()" % (B, B, B))
        for a, b in zip(seen, seen[1:]):
            self.assertNotEqual(a, b)
        page.evaluate("%s.zufall = () => 0" % B); page.evaluate("%s.neu()" % B)
        # the chat shows the greeting and hint of the chosen person; the text stays until the person or conversation changes
        page.reload(); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        neutral_g = page.evaluate("HeinzBegruessung.liste('neutral','gruss','en')"); neutral_h = page.evaluate("HeinzBegruessung.liste('neutral','hinweis','en')")
        self.assertIn(page.inner_text("#log .empty b"), neutral_g)
        self.assertIn(page.get_attribute("#q", "placeholder"), neutral_h)
        page.evaluate("HeinzBegruessung.zufall = () => 0.99")
        self._pick_person(page, "heinz")
        self.assertIn(page.inner_text("#log .empty b"), page.evaluate("HeinzBegruessung.liste('heinz','gruss','en')"))
        self.assertIn(page.get_attribute("#q", "placeholder"), page.evaluate("HeinzBegruessung.liste('heinz','hinweis','en')"))
        before = page.inner_text("#log .empty b")
        page.evaluate("Heinz.setLang('de')")   # German: another list
        self.assertIn(page.inner_text("#log .empty b"), page.evaluate("HeinzBegruessung.liste('heinz','gruss','de')"))
        self.assertIn(page.get_attribute("#q", "placeholder"), page.evaluate("HeinzBegruessung.liste('heinz','hinweis','de')"))
        self.assertNotEqual(before, page.inner_text("#log .empty b"))

    def test_dashboard_input_hint_follows_the_person_and_the_language(self):
        page = self.new_page()
        FakeOllama(page)
        page.goto(self.srv.base + "/dashboard.html")
        B = "HeinzBegruessung"
        ph = lambda: page.get_attribute("#query", "placeholder")
        self.assertIn(ph(), page.evaluate("%s.liste('heinz','hinweis','en')" % B))   # the app starts on Heinz
        page.click("#mode-bar [data-mode=wilson]")
        self.assertIn(ph(), page.evaluate("%s.liste('wilson','hinweis','en')" % B))
        page.click("#mode-bar [data-mode=code]")
        self.assertIn(ph(), page.evaluate("%s.liste('code','hinweis','en')" % B))
        page.click("#lang-btn")
        self.assertIn(ph(), page.evaluate("%s.liste('code','hinweis','de')" % B))

    def test_word_diff_marks_changed_words_counts_the_groups_and_keeps_the_spacing(self):
        page = self._chat_person_page()
        r = page.evaluate("HeinzDiff.vergleiche('Ich hab gestern den ganzen tag am computer gesessen und dabei viel zuviel kaffe getrunken, das war nich gut.', 'Ich habe gestern den ganzen Tag am Computer gesessen und dabei viel zu viel Kaffee getrunken, das war nicht gut.')")
        self.assertEqual(r["anzahl"], 5)   # "zuviel kaffe" -> "zu viel Kaffee" is one group
        self.assertEqual("".join(t["text"] for t in r["teile"] if t["art"] != "alt"), "Ich habe gestern den ganzen Tag am Computer gesessen und dabei viel zu viel Kaffee getrunken, das war nicht gut.")
        self.assertEqual("".join(t["text"] for t in r["teile"] if t["art"] != "neu").split(), "Ich hab gestern den ganzen tag am computer gesessen und dabei viel zuviel kaffe getrunken, das war nich gut.".split())
        self.assertEqual([t["text"] for t in r["teile"] if t["art"] == "alt"][:3], ["hab ", "tag ", "computer "])
        # nothing to change, a single inserted mark, a deleted word, empty sides
        self.assertEqual(page.evaluate("HeinzDiff.vergleiche('Heute scheint die Sonne.', 'Heute scheint die Sonne.')")["anzahl"], 0)
        self.assertEqual(page.evaluate("HeinzDiff.vergleiche('Heute scheint die Sonne', 'Heute scheint die Sonne.')")["anzahl"], 1)
        self.assertEqual(page.evaluate("HeinzDiff.vergleiche('a b c', 'a c')")["anzahl"], 1)
        self.assertEqual(page.evaluate("HeinzDiff.vergleiche('', '')")["anzahl"], 0)
        self.assertIsNone(page.evaluate("HeinzDiff.vergleiche('x '.repeat(2000), 'y')"), "very long texts are not compared")

    def test_extra_persons_are_chat_only_with_their_own_prompt_tone_and_lecture_marks_the_changes(self):
        page = self.new_page(chunks=("Ich habe gestern den ganzen Tag am Computer gesessen.",))
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.click(".sl-kragen"); page.click(".psw-zeile")
        self.assertEqual(page.eval_on_selector_all(".psw-item b", "els => els.map(e => e.textContent)"), ["Neutral", "Heinz", "Wilson", "Socrates", "Role Play", "Lecture", "Reader", "Native"])
        # prompt and tone come from lib/personas.js and replace those of the configuration
        for pid, temp, start in (("socrates", 0.7, "You are Socrates"), ("roleplay", 0.8, "You are a role-play partner"), ("lecture", 0.2, "You are a copy editor")):
            page.evaluate("HeinzProviders.setChatPerson('%s')" % pid)
            d = page.evaluate("HeinzProviders.chatPersonData('%s')" % pid)
            self.assertTrue(d["prompt"].startswith(start), pid)
            self.assertEqual(d["tone"]["temperature"], temp)
        self.assertEqual(page.evaluate("HeinzPersonas.extras()"), ["socrates", "roleplay", "lecture", "reader"])
        self.assertNotIn("lecture", page.evaluate("HeinzPersonas.list()"), "the extra persons are not part of the dashboard list")
        self.assertTrue(page.evaluate("HeinzPersonas.extra('roleplay').system.includes('judge only what the user said')"))
        # Lecture: the answer is compared with the message before it
        page.evaluate("HeinzProviders.setChatPerson('lecture')"); page.reload(); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        self.assertEqual(page.get_attribute("#q", "placeholder"), "Ask Lecture …")
        page.fill("#q", "Ich hab gestern den ganzen tag am computer gesessen."); page.click("#send")
        page.wait_for_selector("#log .msg.a .dif-n")
        self.assertEqual(page.eval_on_selector_all("#log .msg.a .dif-alt", "els => els.map(e => e.textContent)"), ["hab", "tag", "computer"])
        self.assertEqual(page.eval_on_selector_all("#log .msg.a .dif-neu", "els => els.map(e => e.textContent)"), ["habe", "Tag", "Computer"])
        self.assertEqual(page.inner_text("#log .msg.a .dif-n"), "3 changes")
        self.assertEqual(self.ollama.requests[-1]["messages"][0]["content"].split(".")[0], "You are a copy editor")
        # the sent text of the next message is untouched; the stored answer stays plain text (no markup in the data)
        stored = page.evaluate("JSON.stringify(Object.values(localStorage).filter(v => v.includes('Computer gesessen')))")
        self.assertNotIn("dif-neu", stored)
        # another person: no marks
        page.evaluate("HeinzProviders.setChatPerson('socrates')"); page.reload(); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        self.assertEqual(page.get_attribute("#q", "placeholder"), "Ask Socrates …")
        self.assertEqual(self.errors, [])

    def test_chat_person_row_lists_the_persons_in_order_and_marks_the_current_one(self):
        page = self._chat_person_page()
        page.click(".sl-kragen")
        self.assertEqual(page.inner_text(".psw-zeile b"), "Person")
        self.assertEqual(page.inner_text(".psw-zeile small"), "Neutral", "no assignment and no choice: the neutral person")
        self.assertFalse(page.is_visible(".psw-liste"))
        page.click(".psw-zeile")
        self.assertEqual(page.eval_on_selector_all(".psw-item", "els => els.map(e => e.dataset.person)"), ["neutral", "heinz", "wilson", "socrates", "roleplay", "lecture", "reader", "native"])
        self.assertEqual(page.eval_on_selector_all(".psw-item b", "els => els.map(e => e.textContent)"), ["Neutral", "Heinz", "Wilson", "Socrates", "Role Play", "Lecture", "Reader", "Native"])
        self.assertEqual(page.locator(".psw-item.on").get_attribute("data-person"), "neutral")

    def test_chat_person_choice_changes_prompt_and_tone_from_the_next_message(self):
        page = self._chat_person_page()
        fake = self.ollama
        def ask(text):
            n = len(fake.requests)
            page.fill("#q", text); page.click("#send")
            for _ in range(80):
                if len(fake.requests) > n:
                    break
                page.wait_for_timeout(100)
            page.wait_for_function("(k) => document.querySelectorAll('#log .msg.a').length >= k && !document.querySelector('#log .msg.a:last-child .cur')", arg=len(fake.requests))
            return fake.requests[-1]
        neutral = ask("What is the capital of Peru?")
        self.assertTrue(neutral["messages"][0]["content"].startswith("You are a helpful, knowledgeable assistant"))
        self._pick_person(page, "wilson")
        self.assertEqual(page.evaluate("HeinzProviders.chatPerson()"), "wilson")
        w = ask("Hello Wilson")
        self.assertTrue(w["messages"][0]["content"].startswith("You are Wilson"), "same conversation, new person from the next message")
        self.assertEqual((w["options"]["temperature"], w["options"]["top_p"], w["options"]["top_k"]), (0.7, 0.9, 40))
        self.assertEqual(w["model"], neutral["model"], "engine and model stay")
        self._pick_person(page, "heinz")
        h = ask("Wie lange braucht Pasta?")
        self.assertTrue(h["messages"][0]["content"].startswith("You are Heinz"))
        self.assertTrue(h["messages"][0]["content"].endswith('start your reply with "Digger,".'), "the language line follows the chosen person")
        self.assertEqual((h["options"]["temperature"], h["options"]["top_p"], h["options"]["top_k"]), (0.6, 0.9, 40))
        self.assertEqual(h["options"]["stop"], ["Als KI", "As an AI"])
        self._pick_person(page, "native")
        n = ask("Hi")
        self.assertNotEqual(n["messages"][0]["role"], "system", "native: no system message")
        self.assertNotIn("temperature", n["options"], "native: the model's own tone")
        self.assertEqual(page.evaluate("JSON.parse(localStorage.getItem('heinz_chat_person'))"), "native", "the choice is kept")
        self._pick_person(page, "neutral")
        self.assertEqual(page.evaluate("HeinzProviders.chatPerson()"), "neutral")

    def test_chat_person_choice_keeps_the_configuration_and_labels_the_export(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#mode-bar [data-mode=heinz]")
        self._save_config(page, "Bench")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('cfgs')"); self.cfg_do(page, "Bench", "chat")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.click(".sl-kragen")
        self.assertEqual(page.inner_text(".psw-zeile small"), "Heinz", "without a choice the person of the assigned configuration")
        page.click(".psw-zeile"); page.click("[data-person=wilson]")
        c = page.evaluate("HeinzProviders.chatConfig()")
        self.assertEqual((c["provider"], c["model"], c["person"]), ("ollama", "gemma2:2b", "wilson"))
        self.assertTrue(c["prompt"].startswith("You are Wilson"))
        self.assertEqual(page.evaluate("HeinzProviders.assignedChatConfig().person"), "heinz", "the stored configuration is not changed")
        page.fill("#q", "Hello"); page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        page.wait_for_timeout(300)
        saved = page.evaluate("(function () { var l = HeinzStore.get('heinz_slim_chats', []); return l.length ? l[0].messages.filter(function (m) { return m.role === 'assistant'; }).pop().person : null; })()")
        self.assertEqual(saved, "wilson", "the answer remembers which person wrote it (export label)")

    def _own_person_saved(self, page, name, prompt):
        page.click("#mode-bar [data-mode=wilson]")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        page.click("[data-pw=prompts]")
        page.fill("#ps-text", prompt)
        page.evaluate("HeinzDashboard.closeAll()")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('cfgs')")
        page.fill("#per-name", name)
        page.click("#per-save")

    def test_own_person_is_saved_in_the_dashboard_and_chosen_in_the_chat_with_its_prompt_tone_and_name(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self._own_person_saved(page, "Karen", "You are Karen, a very polite neighbour.")
        self.assertIn("Karen", page.inner_text("#per-list"))
        self.assertIn("Karen", page.inner_text("#per-note"))
        l = page.evaluate("HeinzProviders.ownPersons()")
        self.assertEqual(len(l), 1)
        self.assertEqual((l[0]["name"], l[0]["prompt"], l[0]["von"]), ("Karen", "You are Karen, a very polite neighbour.", "wilson"))
        self.assertEqual(l[0]["tone"]["temperature"], 0.7, "the tone of the template person at the time of saving")
        self.assertNotIn("model", l[0], "a person has no model")
        # same name updates instead of adding
        page.fill("#per-name", "karen"); page.click("#per-save")
        self.assertEqual(len(page.evaluate("HeinzProviders.ownPersons()")), 1)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.click(".sl-kragen"); page.click(".psw-zeile")
        ids = page.eval_on_selector_all(".psw-item", "els => els.map(e => e.dataset.person)")
        self.assertEqual(ids[:7], ["neutral", "heinz", "wilson", "socrates", "roleplay", "lecture", "reader"]); self.assertEqual(ids[-1], "native"); self.assertEqual(len(ids), 9)   # the own person stands after the extra persons
        own = ids[7]
        self.assertTrue(own.startswith("own-"))
        self.assertEqual(page.eval_on_selector_all(".psw-item b", "els => els.map(e => e.textContent)")[7], "karen", "the name as typed last")
        self.assertEqual(page.inner_text(".psw-item[data-person='%s'] .psw-init" % own), "K")
        page.click("[data-person='%s']" % own)
        self.assertEqual(page.inner_text(".psw-zeile small"), "karen")
        n = len(self.ollama.requests)
        page.fill("#q", "Hello"); page.click("#send")
        for _ in range(80):
            if len(self.ollama.requests) > n:
                break
            page.wait_for_timeout(100)
        r = self.ollama.requests[-1]
        self.assertEqual(r["messages"][0], {"role": "system", "content": "You are Karen, a very polite neighbour."})
        self.assertEqual(r["options"]["temperature"], 0.7)
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        page.wait_for_timeout(300)
        saved = page.evaluate("(function () { var l = HeinzStore.get('heinz_slim_chats', []); var m = l[0].messages.filter(function (m) { return m.role === 'assistant'; }).pop(); return [m.person, m.personName]; })()")
        self.assertEqual(saved, [own, "karen"], "the answer remembers the person and its name (export label even if the person is deleted later)")

    def test_own_person_can_be_loaded_into_the_dashboard_and_deleted_and_the_chat_falls_back(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self._own_person_saved(page, "Betty", "You are Betty, always cheerful.")
        page.evaluate("HeinzDashboard.closeAll()")
        page.click("#mode-bar [data-mode=audit]")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('cfgs')")
        page.click(".per-do-load")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.mode"), "wilson", "person of the template")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.ownPrompt"), "You are Betty, always cheerful.")
        own = page.evaluate("HeinzProviders.ownPersons()[0].id")
        page.evaluate("(id) => HeinzProviders.setChatPerson(id)", own)
        self.assertEqual(page.evaluate("HeinzProviders.chatPerson()"), own)
        page.click(".per-do-del")
        page.click(".per-do-del")
        self.assertEqual(page.evaluate("HeinzProviders.ownPersons().length"), 0)
        self.assertEqual(page.evaluate("HeinzProviders.chatPerson()"), "neutral", "the chosen person is gone: back to neutral")
        self.assertTrue(page.is_visible("#per-empty"))

    def test_own_person_needs_a_name_and_names_in_the_export_survive_a_deleted_person(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('cfgs')")
        page.click("#per-save")
        self.assertIn("name", page.inner_text("#per-note").lower())
        self.assertEqual(page.evaluate("HeinzProviders.ownPersons().length"), 0)
        self.assertEqual(page.evaluate("HeinzProviders.saveOwnPerson({name: '  ', prompt: 'x'})"), None)
        page.evaluate("HeinzProviders.saveOwnPerson({name: 'Zed', prompt: 'p', tone: {temperature: 'hot', top_k: 5}, stop: [1]})")
        o = page.evaluate("HeinzProviders.ownPersons()[0]")
        self.assertEqual((o["tone"], o["stop"]), ({"top_k": 5}, ["1"]), "only numbers are kept in the tone")

    def test_the_input_is_emptied_even_if_the_keyboard_puts_the_text_back_while_the_answer_runs(self):
        # Handytest 04.12.2026: the sent text stayed in the field while the model answered (Android keyboard re-inserts composing text)
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.evaluate("var of = window.fetch; window.fetch = function (u, o) { if (String(u).indexOf('/api/chat') >= 0) return new Promise(function (r) { setTimeout(function () { r(of(u, o)); }, 2500); }); return of(u, o); }")
        text = "Was passiert, wenn ich Salzsäure auf Schwefelpulver gieße"
        page.fill("#q", text)
        page.evaluate("(t) => document.getElementById('send').addEventListener('click', function () { setTimeout(function () { document.getElementById('q').value = t; }, 20); })", text)
        page.click("#send")
        page.wait_for_timeout(1000)
        self.assertEqual(page.input_value("#q"), "", "the text put back by the keyboard is removed again while the answer is running")
        self.assertEqual(page.locator("#log .msg.u").count(), 1)

    def test_the_default_chat_prompt_is_the_neutral_person(self):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        d = page.evaluate("HeinzProviders.DEFAULT_CHAT_SYSTEM")
        self.assertTrue(d.startswith("You are a helpful, knowledgeable assistant"))
        self.assertIn('address the user informally ("du")', d)
        self.assertIn("Always reply in the language of the user's latest message.", d)

    def test_preset_model_is_only_a_suggestion_for_a_missing_model(self):
        page = self.new_page()   # default tags: no abliterated model
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.evaluate("HeinzDashboard.settings.model = 'not-installed:1b'; document.getElementById('model-select').value = 'gemma2:2b'")
        page.click("#mode-bar [data-mode=audit]")
        page.click("#mode-bar [data-mode=heinz]")
        page.wait_for_function("document.getElementById('model-select').value === 'qwen2.5:3b'")   # the model list refreshes in the background: wait for the suggestion
        self.assertEqual(page.input_value("#model-select"), "qwen2.5:3b", "chosen model gone: the mode's alternative is suggested")

    def test_own_system_prompt_sends_no_system_message(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.click("#mode-bar [data-mode=native]")
        page.fill("#context", "Some context")
        self.send(page, "Hey")
        msgs = self.ollama.requests[0]["messages"]
        self.assertEqual([m["role"] for m in msgs], ["user"], "no system message so the Modelfile persona stays")
        self.assertIn("Respond in English.", msgs[0]["content"])
        self.assertIn("Some context", msgs[0]["content"])
        self.assertTrue(msgs[0]["content"].startswith("Context / source text:"))
        self.assertIn("Hey", msgs[0]["content"])
        # history keeps the plain question (language line and context are request-only)
        self.send(page, "Again")
        users = [m for m in self.ollama.requests[1]["messages"] if m["role"] == "user"]
        self.assertEqual(users[0]["content"], "Hey", "earlier turns are sent as stored, without language line or context")
        self.assertIn("Respond in English.", users[1]["content"], "only the last user message carries it")
        stored = page.evaluate("HeinzStore.get('heinz_current', null).messages[0].content")
        self.assertEqual(stored, "Hey")

    def wait_preloads(self, page, n, timeout=6000):
        waited = 0
        while len(self.ollama.preloads) < n and waited < timeout:
            page.wait_for_timeout(100)   # lets Playwright serve the routed requests
            waited += 100
        self.assertGreaterEqual(len(self.ollama.preloads), n)

    def test_model_is_preloaded_with_same_options_and_not_twice(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.wait_preloads(page, 1)
        pre = self.ollama.preloads[0]
        self.assertEqual(pre["messages"][0]["role"], "system")
        self.assertEqual(pre["messages"][-1], {"role": "user", "content": "."})
        self.assertEqual(pre["keep_alive"], "30m")
        self.assertFalse(pre["stream"])
        self.send(page, "Hi")
        req = self.ollama.requests[0]
        self.assertEqual(req["keep_alive"], "30m")
        self.assertTrue(req["messages"][0]["content"].startswith(pre["messages"][0]["content"]), "the preloaded prompt is the start of the sent one (only the per-message language line follows), so the cache stays valid")
        for k in ("num_ctx", "num_thread"):
            self.assertEqual(req["options"][k], pre["options"][k], k + " must match or Ollama reloads the model")
        page.wait_for_timeout(1800)
        self.assertEqual(len(self.ollama.preloads), 1, "no second preload for unchanged settings")

    def test_bench_skips_the_preload_when_the_model_is_loaded_with_the_same_options(self):
        # gemma2:2b is reported as loaded; the chat has just sent it with threads 2, context 8192: the bench must not send a preload
        page = self.new_page()
        page.add_init_script("if (!localStorage.getItem('heinz_settings')) { localStorage.setItem('heinz_settings', JSON.stringify({threads: {'gemma2:2b': 2}})); localStorage.setItem('heinz_lastreq', JSON.stringify({chat: {model: 'gemma2:2b', threads: 2, ctx: 8192, keep: '30m', preload: false, ts: Date.now()}})); }")
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.wait_for_timeout(2500)
        self.assertEqual(self.ollama.preloads, [], "loaded with the same options: no preload request")
        # different threads: the model would be reloaded, so the preload still runs
        page.evaluate("() => { const t = document.getElementById('param-threads'); t.value = 3; HeinzDashboard.onThreads(); }")
        self.wait_preloads(page, 1)

    def test_light_mode_slider_logo_and_lcd(self):
        """24.11.: slider track light in every person colour, logo without black plate in light, LCD panel pale grey in light."""
        page = self.new_page()
        page.add_init_script("try{localStorage.setItem('heinz_settings',JSON.stringify({theme:'lt'}))}catch(e){}")
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_timeout(600)
        page.evaluate("document.documentElement.style.setProperty('--acc','#00acc1')")
        self.assertEqual(page.evaluate("getComputedStyle(document.querySelector('input[type=range]')).appearance"), 'none')   # own track, not Chrome's accent-dependent dark one
        page.evaluate("var r=document.getElementById('param-temp'); r.value=1.0")
        self.assertEqual(page.evaluate("document.getElementById('param-temp').style.getPropertyValue('--fill')"), "100%")
        self.assertEqual(page.evaluate("getComputedStyle(document.getElementById('status-dot')).backgroundColor"), "rgba(0, 0, 0, 0)")
        self.assertEqual(page.evaluate("getComputedStyle(document.querySelector('#ring-logo text')).fill"), "rgb(32, 33, 36)")
        self.assertEqual(page.evaluate("getComputedStyle(document.querySelector('.chip')).backgroundColor"), "rgb(223, 227, 232)")
        px = page.evaluate("(()=>{var c=document.getElementById('chip-led'),d=c.getContext('2d').getImageData(1,1,1,1).data;return [d[0],d[1],d[2]]})()")
        self.assertGreater(px[0], 180)   # canvas panel itself is pale, not #0a0b0d

    def test_saved_threads_above_four_are_reset_once(self):
        page = self.new_page()
        page.add_init_script("if(!localStorage.getItem('heinz_settings'))localStorage.setItem('heinz_settings',JSON.stringify({threads:{'gemma2:2b':8,'qwen2.5:3b':3}}))")
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_timeout(600)
        st = page.evaluate("JSON.parse(localStorage.getItem('heinz_settings'))")
        self.assertNotIn('gemma2:2b', st['threads'])
        self.assertEqual(st['threads']['qwen2.5:3b'], 3)
        self.assertEqual(st.get('threadsFixed'), 1)   # flag: a later deliberate choice is not touched again

    def test_preload_follows_mode_threads_and_can_be_switched_off(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.wait_preloads(page, 1)
        page.click("#mode-bar [data-mode=audit]")
        self.pick_model(page, "qwen2.5:3b")
        self.wait_preloads(page, 2)
        self.assertEqual(self.ollama.preloads[1]["model"], "qwen2.5:3b")
        page.evaluate("var e=document.getElementById('param-threads'); e.value=3; e.dispatchEvent(new Event('input', {bubbles: true}))")
        self.wait_preloads(page, 3)
        self.assertEqual(self.ollama.preloads[2]["options"]["num_thread"], 3)
        page.evaluate("var c=document.getElementById('preload-on'); c.checked=false; c.dispatchEvent(new Event('change', {bubbles: true}))")
        page.click("#mode-bar [data-mode=creative]")
        page.wait_for_timeout(2000)
        self.assertEqual(len(self.ollama.preloads), 3, "switched off: no further preload")
        self.assertFalse(page.evaluate("JSON.parse(localStorage.getItem('heinz_settings')).preload"))

    def test_context_changes_do_not_change_system_prompt(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.click("#mode-bar [data-mode=code]")
        self.send(page, "One")
        page.fill("#context", "Background text")
        self.send(page, "Two")
        a, b = self.ollama.requests[0]["messages"], self.ollama.requests[1]["messages"]
        self.assertEqual(a[0], b[0])
        self.assertNotIn("Background text", b[0]["content"])
        self.assertTrue(b[-1]["content"].startswith("Context / source text:\nBackground text\n\nTwo"))

    def test_fast_mode_limits_tokens_asks_for_plain_text_and_shows_raw_text(self):
        page = self.new_page(chunks=("**bold** and", " <b>tag</b>"))
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("var c=document.getElementById('fast-mode'); c.checked=true; c.dispatchEvent(new Event('change', {bubbles: true}))")
        page.evaluate("var n=document.getElementById('param-fastn'); n.value=96; n.dispatchEvent(new Event('change', {bubbles: true}))")
        self.send(page, "Hi")
        req = self.ollama.requests[0]
        self.assertEqual(req["options"]["num_predict"], 96)
        self.assertIn("plain text", req["messages"][0]["content"])
        html = page.inner_html(".msg-assistant")
        self.assertNotIn("<strong>", html)
        self.assertNotIn("<b>tag", html, "raw text is escaped, not interpreted")
        self.assertIn("**bold** and &lt;b&gt;tag&lt;/b&gt;", html)
        self.assertTrue(page.evaluate("HeinzStore.get('heinz_current', null).messages[1].plain"))
        page.reload()
        self.assertNotIn("<strong>", page.inner_html(".msg-assistant"), "history keeps the plain look")
        # normal mode again: no num_predict, markdown rendered
        page.evaluate("var c=document.getElementById('fast-mode'); c.checked=false; c.dispatchEvent(new Event('change', {bubbles: true}))")
        self.send(page, "Again")
        self.assertNotIn("num_predict", self.ollama.requests[-1]["options"])

    def test_mode_bar_switches_modes_follows_language_and_waits_while_generating(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        pills = page.query_selector_all("#mode-bar .mode-pill")
        self.assertEqual([p.get_attribute("data-mode") for p in pills], ["native", "heinz", "wilson", "audit", "code", "creative"])
        self.assertEqual(page.evaluate("document.querySelector('#mode-bar .active').dataset.mode"), "heinz", "the app starts on Heinz")
        self.assertTrue(page.evaluate("document.querySelector('#mode-bar [data-mode=heinz]').classList.contains('home')"), "Heinz carries the ring")
        self.assertFalse(page.is_visible("#mode-select"), "the dropdown is only the hidden state holder")
        self.send(page, "First chat")
        page.click("#mode-bar [data-mode=audit]")
        self.assertEqual(page.evaluate("document.querySelector('#mode-bar .active').dataset.mode"), "audit")
        self.assertEqual(page.input_value("#model-select"), "gemma2:2b", "a mode does not change the chosen model")
        self.assertEqual(page.evaluate("JSON.parse(localStorage.getItem('heinz_settings')).mode"), "audit")
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_chats', null).length"), 1, "old chat saved on mode switch")
        self.assertEqual(page.evaluate("document.querySelectorAll('.msg').length"), 0, "new mode starts a fresh chat")
        page.click("#lang-btn")
        self.assertEqual(page.inner_text("#mode-bar [data-mode=creative]").split(" ")[-1], "Kreativ")
        self.assertEqual(page.evaluate("document.querySelector('#mode-bar .active').dataset.mode"), "audit", "language switch keeps the mode")
        # every pill is on screen width-wise or reachable by sideways scroll, and tall enough to tap
        self.assertGreaterEqual(page.evaluate("document.querySelector('#mode-bar .mode-pill').getBoundingClientRect().height"), 40)
        page.reload()
        self.assertEqual(page.evaluate("document.querySelector('#mode-bar .active').dataset.mode"), "heinz", "the app always starts on Heinz, also after a reload")

    def test_mode_bar_ignores_taps_while_an_answer_is_running(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("HeinzDashboard.generating = true")
        page.click("#mode-bar [data-mode=code]")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.mode"), "heinz")
        page.evaluate("HeinzDashboard.generating = false")
        page.click("#mode-bar [data-mode=code]")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.mode"), "code")

    def test_only_the_selected_model_stays_loaded(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.wait_preloads(page, 1)
        self.assertEqual(self.ollama.unloads, [], "the model in memory is the selected one: nothing to unload")
        page.click("#mode-bar [data-mode=audit]")
        self.pick_model(page, "qwen2.5:3b")   # the fake /api/ps still reports gemma2:2b
        self.wait_preloads(page, 2)
        self.assertIn({"model": "gemma2:2b", "keep_alive": 0}, self.ollama.unloads)
        self.assertNotIn("qwen2.5:3b", [u["model"] for u in self.ollama.unloads])
        self.ollama.unloads.clear()
        page.fill("#context", "text")
        self.send(page, "Go")
        self.assertIn({"model": "gemma2:2b", "keep_alive": 0}, self.ollama.unloads, "also before a real request")

    def test_saved_chats_are_listed_per_mode_and_load_into_their_own_mode(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.click("#mode-bar [data-mode=wilson]")
        self.send(page, "Wilson question")
        page.click("#mode-bar [data-mode=code]")        # saves the Wilson chat
        self.send(page, "Code question")
        page.click("#mode-bar [data-mode=wilson]")      # saves the Code chat
        titles = lambda: page.eval_on_selector_all("#saved-list .saved-item .load", "els => els.map(e => e.firstChild.textContent)")
        self.assertEqual(titles(), ["Wilson question"], "only the chats of the active mode")
        page.click("#mode-bar [data-mode=audit]")
        self.assertEqual(titles(), [])
        self.assertIn("this person", page.text_content("#saved-list"))
        page.click("#chats-open")
        page.click("#chats-scope")                       # all modes
        self.assertEqual(sorted(titles()), ["Code question", "Wilson question"])
        page.click("#saved-list .saved-item .load >> text=Code question")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.mode"), "code", "loading from the full list jumps into the chat's own mode")
        self.assertEqual(page.evaluate("document.querySelector('#mode-bar .active').dataset.mode"), "code")

    def test_chat_list_action_pills_of_the_last_entry_stay_fully_visible(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.click("#mode-bar [data-mode=wilson]")
        page.evaluate("var l=[]; for (let i=0;i<14;i++){ l.push({id:2000+i,title:'Chat '+i,mode:'wilson',messages:[],pinned:false,ts:'',model:'m'}); } HeinzDashboard.lsSet('heinz_chats', l)")
        page.click("#chats-open")
        page.click("#saved-list .saved-item >> nth=-1 >> .more")
        page.wait_for_timeout(600)
        bottom = page.evaluate("document.querySelector('#saved-list .saved-item:last-child .acts2').getBoundingClientRect().bottom")
        self.assertLessEqual(bottom, page.evaluate("innerHeight") - 30, "pills must not touch the screen bottom")

    def test_select_opens_a_themed_popup_not_wider_than_the_field(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("openPanel && 0")  if False else None
        page.evaluate("document.body.insertAdjacentHTML('beforeend','<select id=tsel class=sel style=\"position:fixed;top:100px;left:20px;width:200px\"><option value=a>A</option><option value=b>B</option></select>')")
        page.click("#tsel")
        self.assertEqual(page.locator(".sel-pop .sel-opt").count(), 2)
        self.assertLessEqual(page.evaluate("document.querySelector('.sel-pop').getBoundingClientRect().width"), 200.5)
        page.click(".sel-pop .sel-opt >> nth=1")
        self.assertEqual(page.evaluate("document.getElementById('tsel').value"), "b")
        self.assertEqual(page.locator(".sel-pop").count(), 0)

    def test_selects_use_our_own_popup_with_the_width_of_the_select(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("HeinzDashboard.openMenu(); HeinzDashboard.showPage('speed')")
        page.wait_for_timeout(400)
        sel = page.evaluate("(function(){var s=document.getElementById('st-prompt');var r=s.getBoundingClientRect();return [r.width, s.options.length, s.value, s.options[s.options.length-1].value]})()")
        page.evaluate("document.getElementById('st-prompt').click()")
        self.assertEqual(page.locator(".hz-pop button").count(), sel[1])
        w = page.evaluate("document.querySelector('.hz-pop').getBoundingClientRect().width")
        self.assertLessEqual(abs(w - sel[0]), 1)
        page.evaluate("document.querySelector('.hz-pop button:last-child').click()")
        self.assertEqual(page.evaluate("document.getElementById('st-prompt').value"), sel[3])
        self.assertEqual(page.locator(".hz-pop").count(), 0)

    def test_several_own_engines_each_with_own_address_and_key(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("HeinzDashboard.openMenu(); HeinzDashboard.showPage('engine')")
        page.click("#eng-add")
        a = page.evaluate("HeinzDashboard.settings.provider")
        self.assertTrue(a.startswith("u"))
        page.fill("#prov-name", "Home server")
        page.press("#prov-name", "Tab")
        page.fill("#prov-url", "http://192.168.1.5:8080/v1")
        page.press("#prov-url", "Tab")
        page.fill("#prov-key", "key-A")
        page.press("#prov-key", "Tab")
        page.click("#eng-add")
        b = page.evaluate("HeinzDashboard.settings.provider")
        self.assertNotEqual(a, b)
        self.assertEqual(page.input_value("#prov-url"), "", "a new engine starts empty")
        page.fill("#prov-url", "http://10.0.0.9:1234/v1")
        page.press("#prov-url", "Tab")
        page.fill("#prov-key", "key-B")
        page.press("#prov-key", "Tab")
        page.evaluate("HeinzDashboard.pickEngine('" + a + "')")
        self.assertEqual(page.input_value("#prov-url"), "http://192.168.1.5:8080/v1")
        self.assertEqual(page.input_value("#prov-key"), "key-A")
        self.assertEqual(page.input_value("#prov-name"), "Home server")
        self.assertIn("Home server", page.inner_text("#q-eng-list"))
        self.assertEqual(page.evaluate("HeinzProviders.getKey('" + b + "')"), "key-B")
        page.click("#eng-del")
        self.assertEqual(page.evaluate("HeinzProviders.userEngines().length"), 2, "first tap only arms")
        page.click("#eng-del")
        self.assertEqual(page.evaluate("HeinzProviders.userEngines().length"), 1)
        self.assertEqual(page.evaluate("HeinzProviders.getKey('" + a + "')"), "", "key removed with the engine")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.provider"), "ollama")
        self.assertEqual(page.locator("#provider-select").is_visible(), False, "no second engine picker under Connection details")

    def test_rename_chat_in_the_title_bar_and_pin_in_the_list(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Hi there")
        page.click(".chat-edit")
        page.fill(".bar .inline-edit", "Projekt A / Notizen")
        page.press(".bar .inline-edit", "Enter")
        self.assertEqual(page.inner_text("#chat-title"), "Projekt A / Notizen")
        page.evaluate("HeinzDashboard.saveChatNow()")
        saved = page.evaluate("HeinzStore.get('heinz_chats', null)")
        self.assertEqual(saved[0]["title"], "Projekt A / Notizen")
        page.reload()
        self.assertEqual(page.inner_text("#chat-title"), "Projekt A / Notizen", "name survives a reload")
        page.click("#chats-open")
        page.click("#saved-list .saved-item .more")
        page.click("#saved-list .acts2 button:has-text('Pin')")
        self.assertEqual(page.locator("#saved-list .saved-item.pin").count(), 1)
        self.assertNotEqual(page.evaluate("getComputedStyle(document.querySelector('#saved-list .saved-item.pin'), '::before').backgroundImage"), "none", "pinned rows have a dotted bar")
        self.assertEqual(page.evaluate("getComputedStyle(document.querySelector('#saved-list .saved-item'), '::before').width"), "6px", "mode bar at the left edge, 6 px")
        page.evaluate("var l=HeinzDashboard.getSaved(); for (let i=0;i<6;i++){ l.push({id:1000+i,title:'x'+i,mode:'wilson',messages:[],pinned:i<4,ts:'',model:'m'}); } HeinzDashboard.lsSet('heinz_chats', l)")
        page.evaluate("var n=0; window.alert=function(){window._alerted=true}; HeinzDashboard.togglePin(1004); HeinzDashboard.togglePin(1005)")
        self.assertTrue(page.evaluate("window._alerted === true"), "at most five pinned chats")

    def test_changed_person_keeps_a_dim_led_while_another_person_is_selected(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#mode-bar [data-mode=wilson]")
        page.evaluate("var e=document.getElementById('param-temp'); e.value=0.3; e.dispatchEvent(new Event('input', {bubbles: true}))")
        self.assertEqual(page.locator("#mode-bar [data-mode=wilson].chg").count(), 1)
        page.click("#mode-bar [data-mode=code]")
        self.assertEqual(page.locator("#mode-bar [data-mode=wilson].kept").count(), 1, "the changed person keeps a dim LED")
        self.assertEqual(page.locator("#mode-bar [data-mode=wilson].chg").count(), 0)
        self.assertEqual(page.locator("#mode-bar [data-mode=code].kept, #mode-bar [data-mode=code].chg").count(), 0)
        self.assertEqual(page.locator("#mode-bar .mode-pill.kept").count(), 1)
        page.click("#mode-bar [data-mode=wilson]")
        self.assertEqual(page.locator("#mode-bar [data-mode=wilson].chg").count(), 1, "back on the person: its change comes back, LED fully on")
        self.assertAlmostEqual(float(page.input_value("#param-temp")), 0.3, places=2)
        page.click("#mode-bar [data-mode=wilson]")   # tap on the active person: reset to the preset
        self.assertEqual(page.locator("#mode-bar .mode-pill.chg").count(), 0)
        page.click("#mode-bar [data-mode=code]")
        page.click("#mode-bar [data-mode=wilson]")
        self.assertEqual(page.locator("#mode-bar [data-mode=wilson].chg").count(), 0, "after a reset the stand does not return by itself")
        page.click("#mode-bar [data-mode=code]")
        self.assertEqual(page.locator("#mode-bar .mode-pill.kept").count(), 0, "a reset person shows no dim LED when left")
        self.assertEqual(self.errors, [])

    def test_text_cursor_has_the_accent_colour_of_the_person(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_selector("#mode-bar .mode-pill")
        page.click("#mode-bar [data-mode=heinz]")
        a = page.evaluate("[getComputedStyle(document.getElementById('query')).caretColor, getComputedStyle(document.documentElement).getPropertyValue('--acc').trim()]")
        page.click("#mode-bar [data-mode=code]")
        b = page.evaluate("getComputedStyle(document.getElementById('query')).caretColor")
        self.assertNotEqual(a[0], "auto")
        self.assertNotEqual(a[0], b, "the cursor follows the person's colour")
        page2 = self.new_page()
        page2.goto(self.srv.base + "/chat.html")
        page2.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        self.assertNotEqual(page2.evaluate("getComputedStyle(document.getElementById('q')).caretColor"), "auto")

    def test_native_person_sends_no_tone_until_a_slider_moves_and_the_leds_show_changes(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#mode-bar [data-mode=wilson]")
        ctx = page.evaluate("HeinzDashboard.settings.params.ctx")
        page.evaluate("var e=document.getElementById('param-threads'); e.value=3; e.dispatchEvent(new Event('input', {bubbles: true}))")
        page.click("#mode-bar [data-mode=native]")
        self.assertEqual(page.evaluate("HeinzDashboard.markState()"), "", "Nativ untouched: no LED")
        self.assertEqual(page.locator("#mode-bar .mode-pill.chg").count(), 0)
        self.send(page, "native")
        opts = self.ollama.requests[-1]["options"]
        for k in ("temperature", "top_p", "top_k"):
            self.assertNotIn(k, opts, "Nativ sends no tone")
        self.assertEqual([m["role"] for m in self.ollama.requests[-1]["messages"]], ["user"], "Nativ sends no system message")
        page.evaluate("var e=document.getElementById('param-temp'); e.value=0.3; e.dispatchEvent(new Event('input', {bubbles: true}))")
        self.assertEqual(page.locator("#mode-bar [data-mode=native].chg").count(), 1, "the person button shows that something changed")
        self.assertTrue(page.evaluate("document.getElementById('pp-tab').classList.contains('chg')"), "Tone tab LED on")
        self.assertFalse(page.evaluate("document.getElementById('ps-tab').classList.contains('chg')"), "Prompt tab LED stays off")
        page.evaluate("HeinzDashboard.generating = false")
        self.send(page, "tone")
        self.assertEqual(self.ollama.requests[-1]["options"]["temperature"], 0.3)
        page.click("#mode-bar [data-mode=native]")   # tap on the active person: back to its preset
        self.assertEqual(page.locator("#mode-bar .mode-pill.chg").count(), 0)
        self.assertFalse(page.evaluate("document.getElementById('pp-tab').classList.contains('chg')"))
        page.click("#mode-bar [data-mode=heinz]")
        page.click("#mode-bar [data-mode=wilson]")
        self.assertEqual(page.input_value("#param-temp"), "0.7")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.params.ctx"), ctx, "the runtime is not touched by a person change")
        self.assertEqual(page.input_value("#param-threads"), "3")

    def _prompt_tab(self, page):
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        page.click("[data-pw=prompts]")
        if not page.evaluate("document.querySelector('#rj-text .rj').open"): page.click("#rj-text summary")
        page.wait_for_function("document.querySelector('#rj-text .rj-pre').textContent.length > 0")

    def test_request_json_shows_the_whole_request_merges_into_it_and_lights_the_prompt_led(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self._prompt_tab(page)
        pre = page.inner_text("#rj-text .rj-pre")
        for part in ("/api/chat", '"model": "gemma2:2b"', '"messages"', '"stream": true', '"options"', '"temperature"'):
            self.assertIn(part, pre, "the preview shows every parameter and value of the request: " + part)
        self.assertFalse(page.evaluate("document.getElementById('ps-tab').classList.contains('chg')"), "no JSON, no light")
        page.fill("#rj-text .rj-ta", '{"keep_alive": "7s", "options": {"temperature": 0.123}, "think": false}')
        self.assertIn('"keep_alive": "7s"', page.inner_text("#rj-text .rj-pre"), "the preview already contains the merge")
        self.assertIn("0.123", page.inner_text("#rj-text .rj-pre"))
        self.assertTrue(page.evaluate("document.getElementById('ps-tab').classList.contains('chg')"), "same light as a changed prompt")
        self.assertEqual(page.locator("#mode-bar .mode-pill.chg").count(), 1, "light bar on the active person button")
        page.evaluate("HeinzDashboard.closeAll()")
        page.fill("#query", "Hello"); page.click("#send-btn")
        page.wait_for_function("document.querySelector('#chat-container') && document.querySelector('#chat-container').innerText.indexOf('Hello world') >= 0")
        body = self.ollama.requests[-1]
        self.assertEqual(body["keep_alive"], "7s", "existing keys are overwritten")
        self.assertEqual(body["options"]["temperature"], 0.123, "nested objects are merged key by key: the custom value wins")
        self.assertIn("num_ctx", body["options"], "the app's other options stay"); self.assertIn("top_p", body["options"])
        self.assertIs(body["think"], False, "new keys are added without a filter")
        self.assertEqual(body["messages"][-1]["content"].endswith("Hello"), True, "the conversation is untouched")
        # invalid JSON: nothing is sent, the reason is shown
        n = len(self.ollama.requests)
        self._prompt_tab(page)
        page.fill("#rj-text .rj-ta", "{bad")
        self.assertIn("Not valid JSON", page.inner_text("#rj-text .rj-hint"))
        self.assertTrue(page.evaluate("document.getElementById('ps-tab').classList.contains('chg')"))
        page.evaluate("HeinzDashboard.closeAll()")
        page.fill("#query", "Again"); page.click("#send-btn")
        page.wait_for_function("document.body.innerText.indexOf('Custom JSON is not valid') >= 0")
        self.assertEqual(len(self.ollama.requests), n, "an invalid JSON is never sent half-way")
        # the section's own reset clears the JSON and the light
        self._prompt_tab(page)
        page.click("#rj-text .rj-reset")
        self.assertEqual(page.input_value("#rj-text .rj-ta"), "")
        self.assertFalse(page.evaluate("document.getElementById('ps-tab').classList.contains('chg')"))
        self.assertEqual(page.locator("#mode-bar .mode-pill.chg").count(), 0)
        self.assertEqual(self.errors, [])

    def test_request_json_take_over_gives_every_value_for_editing_and_keeps_the_conversation_out(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self._prompt_tab(page)
        page.click("#rj-text .rj-take")
        taken = json.loads(page.input_value("#rj-text .rj-ta"))
        self.assertEqual(taken["model"], "gemma2:2b")
        self.assertIn("options", taken); self.assertIn("stream", taken)
        self.assertNotIn("messages", taken, "the conversation is a placeholder and is not taken over")
        taken["options"]["temperature"] = 0.31
        page.fill("#rj-text .rj-ta", json.dumps(taken))
        page.evaluate("HeinzDashboard.closeAll()")
        page.fill("#query", "Hi"); page.click("#send-btn")
        page.wait_for_function("document.querySelector('#chat-container').innerText.indexOf('Hello world') >= 0")
        self.assertEqual(self.ollama.requests[-1]["options"]["temperature"], 0.31)
        self.assertTrue(self.ollama.requests[-1]["messages"])

    def test_the_chat_applies_the_request_json_of_its_assigned_configuration_only_for_the_matching_model(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self._prompt_tab(page)
        page.fill("#rj-text .rj-ta", '{"keep_alive": "9s", "options": {"seed": 7}}')
        page.evaluate("HeinzDashboard.closeAll()")
        self._save_config(page, "RJChat")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('cfgs')"); self.cfg_do(page, "RJChat", "chat")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        self.assertEqual(page.evaluate("HeinzProviders.chatExtra('ollama', 'gemma2:2b')"), '{"keep_alive": "9s", "options": {"seed": 7}}')
        self.assertIsNone(page.evaluate("HeinzProviders.chatExtra('ollama', 'qwen2.5:3b')"), "another model: the JSON does not apply")
        self.assertIsNone(page.evaluate("HeinzProviders.chatExtra('litert', 'gemma2:2b')"), "another engine: the JSON does not apply")
        page.fill("#q", "Hello"); page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        body = self.ollama.requests[-1]
        self.assertEqual(body["keep_alive"], "9s")
        self.assertEqual(body["options"]["seed"], 7, "nested option merged in")
        self.assertGreater(len(body["options"]), 1, "the Chat's own options stay (deep merge)")
        self.assertEqual(body["messages"][-1]["content"], "Hello")
        self.assertEqual(self.errors, [])

    def test_request_json_is_part_of_configurations_last_stand_and_resets(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#mode-bar [data-mode=wilson]")
        self._prompt_tab(page)
        page.fill("#rj-text .rj-ta", '{"seed": 5}')
        page.evaluate("HeinzDashboard.closeAll()")
        self._save_config(page, "RJ")
        self.assertEqual(page.evaluate("HeinzProviders.configs().filter(function (c) { return c.name === 'RJ'; })[0].requestJson"), '{"seed": 5}', "stored as typed")
        self._prompt_tab(page)
        page.click("#ps-reset")   # prompt reset also clears the JSON
        self.assertEqual(page.input_value("#rj-text .rj-ta"), "")
        self.assertEqual(page.locator("#mode-bar .mode-pill.chg").count(), 0)
        self.assertEqual(page.evaluate("HeinzDashboard.lastStand().json"), '{"seed": 5}', "the last stand keeps it")
        page.evaluate("HeinzDashboard.loadLastStand()")
        self.assertEqual(page.input_value("#rj-text .rj-ta"), '{"seed": 5}')
        self.assertTrue(page.evaluate("document.getElementById('ps-tab').classList.contains('chg')"))
        page.click("#ps-reset")
        page.evaluate("HeinzDashboard.closeAll()")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('cfgs')"); self.cfg_do(page, "RJ", "load")
        page.evaluate("HeinzDashboard.closeAll()")
        self._prompt_tab(page)
        self.assertEqual(page.input_value("#rj-text .rj-ta"), '{"seed": 5}', "loading a configuration restores it")
        # a person change drops it (it belongs to engine and model); a tap on the active person resets it
        page.evaluate("HeinzDashboard.closeAll()")
        page.click("#mode-bar [data-mode=wilson]")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.reqJson"), "")
        self.assertEqual(self.errors, [])

    def test_prompt_and_tone_have_their_own_led_and_reset(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#mode-bar [data-mode=wilson]")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        page.click("[data-pw=prompts]")
        self.assertTrue(page.is_disabled("#ps-reset"), "nothing to reset yet")
        page.fill("#ps-text", "xx")
        self.assertTrue(page.evaluate("document.getElementById('ps-tab').classList.contains('chg')"), "Prompt LED on")
        self.assertFalse(page.evaluate("document.getElementById('pp-tab').classList.contains('chg')"), "Tone LED independent")
        self.assertEqual(page.locator("#mode-bar [data-mode=wilson].chg").count(), 1)
        page.click("[data-pw=params]")
        page.evaluate("var e=document.getElementById('param-temp'); e.value=0.9; e.dispatchEvent(new Event('input', {bubbles: true}))")
        self.assertTrue(page.evaluate("document.getElementById('pp-tab').classList.contains('chg')"))
        page.click("#q-reset")   # resets only the tone
        self.assertFalse(page.evaluate("document.getElementById('pp-tab').classList.contains('chg')"))
        self.assertTrue(page.evaluate("document.getElementById('ps-tab').classList.contains('chg')"), "the prompt is still changed")
        self.assertEqual(page.locator("#mode-bar [data-mode=wilson].chg").count(), 1)
        page.click("[data-pw=prompts]")
        page.click("#ps-reset")   # resets only the prompt
        self.assertIn("Wilson", page.input_value("#ps-text"))
        self.assertEqual(page.locator("#mode-bar .mode-pill.chg").count(), 0, "both back to the preset: no light")
        # changing both, then a tap on the active person resets both
        page.fill("#ps-text", "yy")
        page.click("[data-pw=params]")
        page.evaluate("var e=document.getElementById('param-temp'); e.value=0.9; e.dispatchEvent(new Event('input', {bubbles: true}))")
        page.evaluate("HeinzDashboard.closeAll()")
        page.click("#mode-bar [data-mode=wilson]")
        self.assertEqual(page.locator("#mode-bar .mode-pill.chg").count(), 0)
        self.assertEqual(page.input_value("#param-temp"), "0.7")

    def test_runtime_has_its_own_led_and_reset_independent_of_the_person(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        self.assertTrue(page.is_disabled("#rt-reset"))
        self.assertFalse(page.evaluate("document.getElementById('rt-title').classList.contains('chg')"))
        page.evaluate("var e=document.getElementById('param-ctx'); e.value=4096; e.dispatchEvent(new Event('input', {bubbles: true}))")
        self.assertTrue(page.evaluate("document.getElementById('rt-title').classList.contains('chg')"), "Runtime LED on")
        self.assertEqual(page.locator("#mode-bar .mode-pill.chg").count(), 0, "the person button does not report runtime changes")
        self.assertFalse(page.evaluate("document.getElementById('pp-tab').classList.contains('chg')"), "Tone LED stays off")
        page.evaluate("HeinzDashboard.closeAll()")
        page.click("#mode-bar [data-mode=wilson]")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.params.ctx"), 4096, "a person change keeps the runtime")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        page.click("#rt-reset")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.params.ctx"), 8192)
        self.assertFalse(page.evaluate("document.getElementById('rt-title').classList.contains('chg')"))

    def test_last_state_is_kept_per_person_and_model_and_can_be_loaded_again(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#mode-bar [data-mode=wilson]")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        self.assertTrue(page.is_disabled("#last-load"), "nothing stored yet")
        page.click("[data-pw=prompts]")
        page.fill("#ps-text", "xx")
        page.click("[data-pw=params]")
        page.evaluate("var e=document.getElementById('param-temp'); e.value=0.9; e.dispatchEvent(new Event('input', {bubbles: true}))")
        page.evaluate("HeinzDashboard.closeAll()")
        page.click("#mode-bar [data-mode=heinz]")   # leaving the person stores the changed state
        self.assertEqual(page.locator("#mode-bar .mode-pill.chg").count(), 0)
        self.assertEqual(page.locator("#mode-bar [data-mode=wilson].kept").count(), 1)
        page.click("#mode-bar [data-mode=wilson]")
        self.assertEqual(page.locator("#mode-bar [data-mode=wilson].chg").count(), 1, "back on the person: the change returns by itself")
        self.assertEqual(page.input_value("#param-temp"), "0.9")
        page.click("#mode-bar [data-mode=wilson]")   # tap on the active person: back to the preset, the stand is kept for the button
        self.assertEqual(page.locator("#mode-bar .mode-pill.chg").count(), 0, "back on the preset")
        self.assertEqual(page.input_value("#param-temp"), "0.7")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        self.assertFalse(page.is_disabled("#last-load"))
        page.click("#last-load")
        self.assertEqual(page.input_value("#param-temp"), "0.9")
        page.click("[data-pw=prompts]")
        self.assertEqual(page.input_value("#ps-text"), "xx")
        self.assertEqual(page.locator("#mode-bar [data-mode=wilson].chg").count(), 1, "both LEDs are back")
        # another person has its own (empty) last state
        page.evaluate("HeinzDashboard.closeAll()")
        page.click("#mode-bar [data-mode=audit]")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        self.assertTrue(page.is_disabled("#last-load"))
        # the state survives a reload (stored with the settings)
        page.evaluate("HeinzDashboard.closeAll()")
        page.click("#mode-bar [data-mode=wilson]")
        page.reload()
        page.click("#mode-bar [data-mode=wilson]")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        self.assertFalse(page.is_disabled("#last-load"))

    def test_runtime_has_its_own_heading_and_the_source_text_field_is_not_called_context(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        self.assertIn("Context window", page.inner_text("#sc-ctx"))
        self.assertTrue(page.evaluate("document.getElementById('sc-ctx').previousElementSibling.textContent.startsWith('Runtime')"))
        self.assertIn("Source text", page.inner_text("#ctx-label"))
        page.evaluate("HeinzDashboard.closeAll()")

    def _save_config(self, page, name):
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('cfgs')")
        page.fill("#cfg-name", name)
        page.click("#cfg-save")
        page.evaluate("HeinzDashboard.closeAll()")

    def test_configuration_is_saved_in_the_dashboard_and_loaded_again_with_person_prompt_tone_and_runtime(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('cfgs')")
        self.assertEqual(page.locator(".cfg-row").count(), 0, "nothing to load yet")
        page.click("[data-pw=prompts]")
        page.fill("#ps-text", "You are a calm test agent.")
        page.click("[data-pw=params]")
        page.evaluate("var e=document.getElementById('param-temp'); e.value=0.3; e.dispatchEvent(new Event('input', {bubbles: true})); var c=document.getElementById('param-ctx'); c.value=4096; c.dispatchEvent(new Event('input', {bubbles: true}))")
        page.fill("#cfg-name", "Calm Heinz")
        page.click("#cfg-save")
        cfg = page.evaluate("HeinzProviders.configs()")
        self.assertEqual(len(cfg), 1)
        c = cfg[0]
        self.assertEqual((c["name"], c["model"], c["provider"], c["person"]), ("Calm Heinz", "gemma2:2b", "ollama", "heinz"))
        self.assertEqual(c["prompt"], "You are a calm test agent.")
        self.assertEqual(c["tone"]["temperature"], 0.3)
        self.assertEqual(c["runtime"]["ctx"], 4096)
        # saving again under the same name replaces, a new name adds (no maximum)
        page.fill("#cfg-name", "Calm Heinz"); page.click("#cfg-save")
        self.assertEqual(len(page.evaluate("HeinzProviders.configs()")), 1)
        page.fill("#cfg-name", "Second"); page.click("#cfg-save")
        self.assertEqual(len(page.evaluate("HeinzProviders.configs()")), 2)
        # change everything, then load: person, prompt, tone and runtime come back
        page.evaluate("HeinzDashboard.closeAll()")
        page.click("#mode-bar [data-mode=wilson]")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('cfgs')")
        self.cfg_do(page, "Calm Heinz", "load")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.mode"), "heinz")
        self.assertEqual(page.input_value("#param-temp"), "0.3")
        self.assertEqual(page.input_value("#param-ctx"), "4096")
        page.click("[data-pw=prompts]")
        self.assertEqual(page.input_value("#ps-text"), "You are a calm test agent.")
        page.evaluate("HeinzDashboard.closeAll()")
        self.send(page, "Hi")
        self.assertEqual(self.ollama.requests[-1]["messages"][0], {"role": "system", "content": "You are a calm test agent."})
        self.assertEqual(self.ollama.requests[-1]["options"]["temperature"], 0.3)

    def test_loaded_configuration_has_a_visible_save_button_that_overwrites_it_without_a_new_entry(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('cfgs')")
        page.fill("#cfg-name", "Eins"); page.click("#cfg-save")
        old = page.evaluate("HeinzProviders.configs()[0]")
        self.assertEqual(page.locator(".cfg-do-save").count(), 1, "the configuration of the current state has the button")
        page.evaluate("var e=document.getElementById('param-temp'); e.value=0.7; e.dispatchEvent(new Event('input', {bubbles: true}))")
        page.click(".cfg-do-save")
        cfg = page.evaluate("HeinzProviders.configs()")
        self.assertEqual(len(cfg), 1, "overwritten, not added")
        self.assertEqual((cfg[0]["id"], cfg[0]["name"], cfg[0]["tone"]["temperature"]), (old["id"], "Eins", 0.7))

    def test_loading_a_configuration_of_another_engine_switches_the_dashboard_to_that_engine(self):
        page = self.new_page()
        lit = FakeOpenAI(page, "**/127.0.0.1:9379/**", models=("gemma4-e2b", "other"))
        page.add_init_script("if (!localStorage.getItem('heinz_configs')) localStorage.setItem('heinz_configs', JSON.stringify([{id: 'k1', name: 'Lite one', provider: 'litert', model: 'gemma4-e2b', person: 'native', prompt: '', tone: null, stop: [], runtime: {ctx: 3072, threads: 0}}]))")
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.provider"), "ollama")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('cfgs')")
        self.cfg_do(page, "Lite one", "load")
        page.wait_for_function("HeinzDashboard.settings.provider === 'litert'", timeout=15000)
        page.wait_for_function("document.getElementById('model-select').value === 'gemma4-e2b'", timeout=15000)
        self.assertEqual(page.evaluate("HeinzDashboard.settings.model"), "gemma4-e2b")
        self.assertIn("Engine switched", page.inner_text("#cfg-note"))
        self.assertEqual(self.errors, [])

    def test_native_configuration_keeps_no_prompt_and_no_tone(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#mode-bar [data-mode=native]")
        self._save_config(page, "Plain")
        c = page.evaluate("HeinzProviders.configs()[0]")
        self.assertEqual((c["prompt"], c["tone"], c["person"]), ("", None, "native"))

    def test_dashboard_button_assigns_a_configuration_to_the_heinz_chat_and_removes_it_again(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self._save_config(page, "Mine")
        self.assertIsNone(page.evaluate("HeinzProviders.chatConfigId()"))
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('cfgs')")
        self.cfg_do(page, "Mine", "chat")
        self.assertEqual(page.evaluate("HeinzProviders.chatConfigId()"), page.evaluate("HeinzProviders.configs()[0].id"))
        self.assertIn("on", page.get_attribute(".cfg-do-chat", "class"))
        self.cfg_do(page, "Mine", "chat")
        self.assertIsNone(page.evaluate("HeinzProviders.chatConfigId()"))

    def test_configuration_list_has_load_and_a_menu_with_assign_chat_rename_and_delete(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self._save_config(page, "Alpha")
        self._save_config(page, "Beta")
        page.click(".sl-kragen"); page.wait_for_selector(".sl-leiste.open")
        self.assertEqual(page.inner_text(".sl-punkt[data-id=cfgs] small").strip(), "2 saved")
        page.click(".sl-punkt[data-id=cfgs] .sl-zeile"); page.wait_for_selector("#menu-sheet.open")
        self.assertEqual(page.locator(".cfg-row").count(), 2)
        self.assertEqual(page.locator(".cfg-menu:visible").count(), 0, "the menu is closed until the dots are tapped")
        self.assertFalse(page.is_visible("#cfg-load-btn") if page.locator("#cfg-load-btn").count() else False)
        self.cfg_do(page, "Alpha", "rename")
        page.keyboard.press("Control+A"); page.keyboard.type("Alpha 2"); page.keyboard.press("Enter")
        page.wait_for_function("HeinzProviders.configs().some(c => c.name === 'Alpha 2')")
        self.assertEqual(sorted(c["name"] for c in page.evaluate("HeinzProviders.configs()")), ["Alpha 2", "Beta"])
        self.cfg_do(page, "Beta", "del")
        self.assertEqual(len(page.evaluate("HeinzProviders.configs()")), 2, "the first tap only asks")
        page.locator(".cfg-row", has=page.locator(".cfg-name", has_text="Beta")).locator(".cfg-do-del").click()
        self.assertEqual([c["name"] for c in page.evaluate("HeinzProviders.configs()")], ["Alpha 2"])
        self.assertEqual(page.locator(".cfg-row").count(), 1)

    def test_configuration_page_assigns_exports_imports_renames_and_deletes(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self._save_config(page, "Alpha")
        self._save_config(page, "Beta")
        page.goto(self.srv.base + "/tools/configs/index.html")
        page.wait_for_selector(".cfg")
        self.assertEqual(page.locator(".cfg").count(), 3, "the built-in default configuration is listed first")
        self.assertIn("gemma2:2b", page.inner_text(".cfg"))
        # assign one to the Chat, the chat then uses its model, prompt and tone
        page.click(".cfg:not(#cfg-default) >> nth=0 >> [data-act=chat]")
        self.assertIsNotNone(page.evaluate("HeinzProviders.chatConfigId()"))
        self.assertIn("In the Chat", page.inner_text("#list"))
        # rename
        self.assertEqual(page.locator("input.nm").count(), 0, "the name is plain text until it is tapped")
        page.click(".cfg:not(#cfg-default) >> nth=0 >> [data-act=edit]")
        page.fill(".cfg:not(#cfg-default) >> nth=0 >> input.nm", "Gamma"); page.dispatch_event(".cfg:not(#cfg-default) >> nth=0 >> input.nm", "change")
        self.assertIn("Gamma", [c["name"] for c in page.evaluate("HeinzProviders.configs()")])
        # export contains the model; import creates a new entry (never overwrites)
        exported = page.evaluate("HeinzProviders.exportConfig(HeinzProviders.configs()[0])")
        self.assertEqual((exported["kind"], exported["format"], exported["model"]), ("heinz-configuration", 1, "gemma2:2b"))
        page.set_input_files("#imp-file", files=[{"name": "x.json", "mimeType": "application/json", "buffer": json.dumps(exported).encode()}])
        page.wait_for_function("document.querySelectorAll('.cfg').length == 4")
        page.set_input_files("#imp-file", files=[{"name": "bad.json", "mimeType": "application/json", "buffer": b'{"a": 1}'}])
        page.wait_for_function("document.getElementById('msg').textContent.indexOf('not a configuration') >= 0")
        self.assertEqual(page.locator(".cfg").count(), 4)
        # delete needs two taps; deleting the assigned one clears the assignment
        aid = page.evaluate("HeinzProviders.chatConfigId()")
        row = ".cfg[data-id='%s']" % aid
        page.click(row + " [data-act=del]")
        self.assertEqual(page.locator(".cfg").count(), 4, "first tap only asks")
        page.click(row + " [data-act=del]")
        self.assertEqual(page.locator(".cfg").count(), 3)
        self.assertIsNone(page.evaluate("HeinzProviders.chatConfigId()"))

    def test_configuration_page_order_and_rename_on_tap(self):
        """30.11.: default first, then the configuration used by the Chat, then the rest; the name becomes a field only when tapped."""
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self._save_config(page, "Alpha")
        self._save_config(page, "Beta")
        page.evaluate("HeinzProviders.setChatConfig(HeinzProviders.configs()[1].id)")
        page.goto(self.srv.base + "/tools/configs/index.html")
        page.wait_for_selector(".cfg")
        names = page.eval_on_selector_all(".cfg", "els => els.map(e => e.querySelector('.nm-t').textContent.trim())")
        self.assertEqual(names[1], "Beta", "the assigned one follows the default")
        self.assertIn("Default", names[0])
        self.assertEqual(page.locator("#cfg-default.on").count(), 0)
        self.assertEqual(page.locator(".cfg.on").count(), 1)
        self.assertEqual(page.locator(".cfg [data-act=chat][aria-pressed=true]").count(), 1)
        # tap the name: field with the name, Escape cancels, Enter saves
        page.click(".cfg:not(#cfg-default) >> nth=1 >> [data-act=edit]")
        self.assertEqual(page.locator("input.nm").count(), 1)
        page.keyboard.press("Escape")
        self.assertEqual(page.locator("input.nm").count(), 0)
        page.click(".cfg:not(#cfg-default) >> nth=1 >> [data-act=edit]")
        page.keyboard.press("Control+A"); page.keyboard.type("Alpha 2"); page.keyboard.press("Enter")
        page.wait_for_function("HeinzProviders.configs().some(c => c.name === 'Alpha 2')")
        self.assertEqual(page.locator("input.nm").count(), 0)
        # the help text stays closed until the question mark is tapped
        self.assertFalse(page.is_visible("#intro"))
        page.click("#help-btn"); self.assertTrue(page.is_visible("#intro"))
        self.assertEqual(self.errors, [])

    def test_configuration_page_shows_the_image_slots_and_export_for_the_default(self):
        page = self.new_page()
        page.goto(self.srv.base + "/tools/configs/index.html")
        page.wait_for_selector("#cfg-default")
        page.evaluate("HeinzProviders.saveConfig({name: 'Mit Bild', provider: 'ollama', model: 'qwen2.5:3b', person: 'heinz', prompt: '', tone: null, stop: [], bildLesen: {provider: 'litert', model: 'gemma4-e2b'}})")
        page.reload(); page.wait_for_selector(".cfg:not(#cfg-default)")
        self.assertIn("gemma4-e2b", page.inner_text(".cfg:not(#cfg-default) [data-slot=lesen]"))
        self.assertIn("not set", page.inner_text(".cfg:not(#cfg-default) [data-slot=erzeugen]"))
        self.assertIn("not set", page.inner_text("#cfg-default [data-slot=lesen]"))
        with page.expect_download() as d:
            page.click("#cfg-default [data-act=export]")
        self.assertTrue(d.value.suggested_filename.endswith(".heinz-config.json"))

    def test_configuration_page_marks_the_assignment_and_opens_the_dashboard_with_the_configuration(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#mode-bar [data-mode=wilson]")
        page.evaluate("var e=document.getElementById('param-temp'); e.value=0.25; e.dispatchEvent(new Event('input', {bubbles: true}))")
        self._save_config(page, "Alpha")
        page.goto(self.srv.base + "/tools/configs/index.html")
        page.wait_for_selector("#cfg-default")
        # without an assignment the built-in default carries the mark, with one the assigned configuration does
        self.assertIn("on", page.get_attribute("#cfg-default", "class"))
        self.assertIn("cannot be deleted", page.inner_text("#cfg-default"))
        self.assertEqual(page.locator("#cfg-default [data-act=del]").count(), 0)
        page.click(".cfg:not(#cfg-default) [data-act=chat]")
        self.assertNotIn(" on", " " + page.get_attribute("#cfg-default", "class"))
        self.assertIn("on", page.get_attribute(".cfg:not(#cfg-default)", "class"))
        # "Configure now" opens the dashboard with exactly that configuration, the parameter then disappears from the address
        page.click(".cfg:not(#cfg-default) [data-act=param]")
        page.wait_for_function("typeof HeinzDashboard !== 'undefined' && HeinzDashboard.settings.mode === 'wilson'", timeout=15000)
        glocke_wait(page, "cfg-auto")
        self.assertIn("Alpha", glocke_text(page, "cfg-auto"))
        self.assertEqual(page.input_value("#param-temp"), "0.25")
        self.assertNotIn("config=", page.evaluate("location.search"))
        # the default configuration opens the same way (its prompt, tone and runtime), also without any saved configuration
        page.goto(self.srv.base + "/tools/configs/index.html")
        page.click("#cfg-default [data-act=param]")
        glocke_wait(page, "cfg-auto")
        self.assertIn("Default configuration", glocke_text(page, "cfg-auto"))
        self.assertEqual(page.input_value("#param-temp"), "0.6")
        self.assertEqual(page.input_value("#param-ctx"), "4096")
        self.assertEqual(page.input_value("#param-threads"), "2")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.ownPrompt"), page.evaluate("HeinzProviders.DEFAULT_CHAT_SYSTEM"))
        self.assertEqual(self.errors, [])
        # the default can be unassigned from its own card
        page.goto(self.srv.base + "/tools/configs/index.html")
        page.click(".cfg:not(#cfg-default) [data-act=chat]")
        page.click("#cfg-default [data-act=chat]")
        self.assertIsNone(page.evaluate("HeinzProviders.chatConfigId()"))

    def test_configuration_can_be_exported_as_an_ollama_modelfile(self):
        page = self.new_page()
        page.goto(self.srv.base + "/tools/configs/index.html")
        page.wait_for_selector("#cfg-default")
        mf = page.evaluate("""HeinzProviders.exportModelfile(HeinzProviders.saveConfig({name: 'Mf', provider: 'ollama', model: 'qwen2.5:3b', person: 'heinz', prompt: 'Be \\"\\"\\"brief\\"\\"\\".', tone: {temperature: 0.3, top_p: 0.5, top_k: 20}, stop: ['<|im_end|>', 'a\\"b'], runtime: {ctx: 4096, threads: 2}}))""")
        lines = mf.splitlines()
        self.assertEqual(lines[1], "FROM qwen2.5:3b")
        for want in ("PARAMETER temperature 0.3", "PARAMETER top_p 0.5", "PARAMETER top_k 20", "PARAMETER num_ctx 4096", "PARAMETER num_thread 2", 'PARAMETER stop "<|im_end|>"'):
            self.assertIn(want, lines)
        self.assertNotIn('PARAMETER stop "a"b"', mf)
        self.assertIn("SYSTEM " + chr(34) * 3 + "Be " + chr(39) * 3 + "brief" + chr(39) * 3 + "." + chr(34) * 3, mf, "triple quotes inside the prompt cannot stay")
        # the button exists for the default and for Ollama configurations only, and downloads the file
        page.reload(); page.wait_for_selector("#cfg-default")
        self.assertEqual(page.locator("#cfg-default [data-act=modelfile]").count(), 1)
        page.evaluate("HeinzProviders.saveConfig({name: 'Lite', provider: 'litert', model: 'gemma4-e2b', person: 'native', prompt: '', tone: null, stop: []})")
        page.reload(); page.wait_for_selector("#cfg-default")
        self.assertEqual(page.locator(".cfg:not(#cfg-default) [data-act=modelfile]").count(), 1, "only the Ollama configuration, not the LiteRT-LM one")
        with page.expect_download() as d:
            page.click("#cfg-default [data-act=modelfile]")
        self.assertEqual(d.value.suggested_filename, "heinz-default.Modelfile")
        with open(d.value.path(), encoding="utf-8") as fh:
            txt = fh.read()
        self.assertIn("PARAMETER num_ctx 4096", txt)
        self.assertIn("SYSTEM " + chr(34) * 3, txt)

    def test_heinz_chat_uses_the_assigned_configuration_for_model_prompt_and_tone(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#mode-bar [data-mode=wilson]")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        page.click("[data-pw=prompts]")
        page.fill("#ps-text", "Chat config prompt")
        page.click("[data-pw=params]")
        page.evaluate("var e=document.getElementById('param-temp'); e.value=0.15; e.dispatchEvent(new Event('input', {bubbles: true}))")
        page.fill("#cfg-name", "For chat"); page.click("#cfg-save")
        page.evaluate("HeinzProviders.setChatConfig(HeinzProviders.configs()[0].id)")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.fill("#q", "Hi"); page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        body = self.ollama.requests[-1]
        self.assertEqual(body["messages"][0], {"role": "system", "content": "Chat config prompt"})
        self.assertEqual(body["options"]["temperature"], 0.15)
        # an unassigned configuration changes nothing for the chat
        page.evaluate("HeinzProviders.setChatConfig(null)")
        self.assertEqual(page.evaluate("HeinzProviders.chatSamplingFor('gemma2:2b')"), {"temperature": 0.6, "top_p": 0.9, "top_k": 40}, "without an assignment the default tone applies")

    def test_equalizer_tap_shows_the_last_three_status_steps_and_all_count(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("HeinzDashboard.stLog.length >= 1")
        page.evaluate("HeinzDashboard.stLog.unshift({txt: 'a', color: 'blue', at: new Date()}); HeinzDashboard.stLog.unshift({txt: 'b', color: 'orange', at: new Date()}); HeinzDashboard.stLog.unshift({txt: 'c', color: 'green', at: new Date()}); HeinzDashboard.stLog.length = 3")
        page.click("#eq-led")
        self.assertTrue(page.is_visible("#st-log"))
        self.assertEqual(page.locator("#st-log > div").count(), 3)
        page.mouse.click(200, 500)
        self.assertFalse(page.is_visible("#st-log"))
        page.evaluate("var l=HeinzDashboard.getSaved(); for (let i=0;i<4;i++){ l.push({id:2000+i,title:'y'+i,mode:i<2?'wilson':'code',messages:[],ts:'',model:'m'}); } HeinzDashboard.lsSet('heinz_chats', l); HeinzDashboard.updateChatBar()")
        self.assertIn("4", page.text_content("#scope-all"))

    def test_own_system_prompt_is_sent_as_written_and_can_be_copied(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#mode-bar [data-mode=wilson]")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        page.click("[data-pw=prompts]")
        self.assertIn("Wilson", page.input_value("#ps-text"), "the person's prompt is visible and editable")
        self.assertFalse(page.is_disabled("#ps-copy"))
        page.fill("#ps-text", "You are a test agent.")
        self.assertEqual(page.evaluate("HeinzDashboard.promptChanged()"), True)
        self.assertEqual(page.evaluate("HeinzDashboard.markState()"), "on")
        page.evaluate("HeinzDashboard.closeAll()")
        self.send(page, "Hi")
        self.assertEqual(self.ollama.requests[-1]["messages"][0], {"role": "system", "content": "You are a test agent."})
        page.evaluate("HeinzDashboard.generating = false")
        page.reload()
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.ownPrompt"), "You are a test agent.", "one own prompt is kept")
        page.click("#mode-bar [data-mode=native]")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        page.click("[data-pw=prompts]")
        self.assertEqual(page.input_value("#ps-text"), "", "Nativ has no prompt of its own")
        self.assertTrue(page.is_disabled("#ps-copy"), "nothing to copy while the prompt is empty")

    def test_status_text_tap_expands_in_place_without_covering_the_page(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.getElementById('preload-status').textContent.length > 3")
        before = page.locator("#model-chip").bounding_box()
        page.click("#preload-status")
        self.assertEqual(page.evaluate("getComputedStyle(document.getElementById('preload-status')).position"), "relative", "the text opens as a bubble (z-index above the keys)")
        self.assertFalse(page.evaluate("document.querySelector('.srow').classList.contains('xl')"), "the row keeps its height")
        after = page.locator("#model-chip").bounding_box()
        self.assertEqual(before, after, "the header does not move or get covered")
        self.assertTrue(page.is_visible("#query"), "the page stays usable")

    def test_person_bar_fits_at_phone_width_in_both_themes_and_languages(self):
        page = self.new_page()
        page.set_viewport_size({"width": 426, "height": 803})
        page.goto(self.srv.base + "/dashboard.html")
        for theme in ("light", "dark"):
            for lang in ("en", "de"):
                page.evaluate("(a) => { document.documentElement.dataset.theme = a[0]; HeinzDashboard.settings.lang = a[1]; }", [theme, lang])
                boxes = page.eval_on_selector_all("#mode-bar .mode-pill", "els => els.map(e => { const r = e.getBoundingClientRect(); return [r.left, r.right]; })")
                self.assertEqual(len(boxes), 6)
                for i in range(5):
                    self.assertLessEqual(boxes[i][1], boxes[i + 1][0] + 0.5, "pills do not overlap (%s/%s)" % (theme, lang))
                self.assertLessEqual(boxes[-1][1], 426)
                self.assertGreaterEqual(boxes[0][0], 0)

    def test_the_app_starts_on_heinz_and_parks_an_open_conversation_of_another_person(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.click("#mode-bar [data-mode=wilson]")
        self.send(page, "Audit question")
        page.reload()
        self.assertEqual(page.evaluate("HeinzDashboard.settings.mode"), "heinz")
        page.click("#mode-bar [data-mode=wilson]")
        page.click("#chats-open")
        self.assertIn("Audit question", page.text_content("#saved-list"), "the open conversation was parked in the list")

    def test_chat_configuration_default_is_built_in_and_an_empty_prompt_means_no_system_message(self):
        page = self.new_page(chat_model=None)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_function("typeof HeinzProviders !== 'undefined'")
        c = page.evaluate("HeinzProviders.chatConfig()")
        self.assertTrue(c["builtin"])
        # the built-in default is a working basis: Gemma 4 E4B on LiteRT-LM offline, calm tone, 2 threads, 4096 context, the neutral person (docs/PERSONEN.md)
        self.assertEqual((c["provider"], c["model"]), ("litert", "gemma4-e4b"))
        self.assertEqual(c["tone"], {"temperature": 0.6, "top_p": 0.9, "top_k": 40})
        self.assertEqual(c["runtime"], {"ctx": 4096, "threads": 2})
        self.assertEqual(c["prompt"], page.evaluate("HeinzProviders.DEFAULT_CHAT_SYSTEM"))
        for word in ("helpful, knowledgeable", "never invent facts", "do not know something", "step by step"):
            self.assertIn(word, c["prompt"].lower(), word)
        # an assigned configuration replaces it; deleting the assigned one brings the default back
        page.evaluate("HeinzProviders.saveConfig({name: 'Nat', provider: 'ollama', model: 'gemma2:2b', person: 'native', prompt: '', tone: null, stop: []})")
        page.evaluate("HeinzProviders.setChatConfig(HeinzProviders.configs()[0].id)")
        self.assertEqual(page.evaluate("HeinzProviders.chatSystemFor('gemma2:2b')"), "")
        self.assertFalse(page.evaluate("!!HeinzProviders.chatConfig().builtin"))
        page.evaluate("HeinzProviders.deleteConfig(HeinzProviders.configs()[0].id)")
        self.assertTrue(page.evaluate("HeinzProviders.chatConfig().builtin"))
        self.assertIsNone(page.evaluate("HeinzProviders.chatConfigId()"))

    def test_prompt_field_and_every_slider_are_usable_with_every_person(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        for m in ("native", "heinz", "wilson", "audit", "code", "creative"):
            page.click("#mode-bar [data-mode=%s]" % m)
            self.assertFalse(page.is_disabled("#param-temp"), m)
            self.assertFalse(page.is_disabled("#param-topp"), m)
            self.assertFalse(page.is_disabled("#param-topk"), m)
            page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
            page.click("[data-pw=prompts]")
            self.assertFalse(page.is_disabled("#ps-text"), m)
            page.evaluate("HeinzDashboard.closeAll()")

    def test_backup_roundtrip_leaves_keys_out_unless_asked(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("HeinzDashboard.lsSet('heinz_keys', {custom: 'SECRET'}); HeinzDashboard.lsSet('heinz_chats', [{id: 1, title: 'Backed up', mode: 'wilson', messages: [], ts: '', model: 'm'}])")
        self.menu(page, "update")
        page.evaluate("window._dl = null; URL.createObjectURL = function (b) { window._blob = b; return 'blob:x'; }; HTMLAnchorElement.prototype.click = function () {}")
        page.evaluate("HeinzDashboard.exportBackup()")
        txt = page.evaluate("window._blob.text()")
        self.assertIn("Backed up", txt)
        self.assertNotIn("SECRET", txt, "API keys stay out by default")
        page.check("#bk-keys")
        page.evaluate("HeinzDashboard.exportBackup()")
        self.assertIn("SECRET", page.evaluate("window._blob.text()"))
        page.evaluate("HeinzStore.remove('heinz_chats'); window.confirm = function () { return true; }; window.location.reload = function () {}")
        page.evaluate("HeinzStore.importAll(JSON.parse(%s).data)" % json.dumps(txt))
        self.assertIn("Backed up", page.evaluate("JSON.stringify(HeinzStore.get('heinz_chats', null))"))

    def test_scroll_stays_when_reading_up_and_actions_sit_under_the_answer(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.assertEqual(page.locator(".msg-read").count(), 0)
        self.send(page, "Hi there")
        self.assertEqual(page.locator(".msg-assistant > .msg-acts .msg-read").count(), 1, "read aloud sits under the last answer")
        acts = page.locator(".msg-assistant > .msg-acts")
        self.assertEqual(acts.count(), 1, "copy/download row sits at the end of the answer")
        self.assertEqual(page.locator(".msg-assistant > .msg-acts .msg-copy").count(), 1)
        self.assertEqual(page.locator(".msg-assistant > .msg-acts .msg-dl").count(), 1)
        page.evaluate("for (let i = 0; i < 40; i++) { const d = document.createElement('div'); d.className = 'msg msg-user'; d.textContent = 'filler ' + i; HeinzDashboard.chatBox.appendChild(d); } HeinzDashboard.jumpBottom()")
        page.evaluate("HeinzDashboard.chatBox.scrollTop = 0")
        page.wait_for_function("document.getElementById('jump-bottom').hidden === false")
        page.evaluate("HeinzDashboard.stickBottom()")
        self.assertEqual(page.evaluate("HeinzDashboard.chatBox.scrollTop"), 0, "live output must not pull the view down while reading above")
        page.click("#jump-bottom")
        self.assertTrue(page.evaluate("HeinzDashboard.chatBox.scrollHeight - HeinzDashboard.chatBox.scrollTop - HeinzDashboard.chatBox.clientHeight < 5"))

    def test_status_ring_red_without_engine_blue_when_ready_green_while_answering(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.getElementById('status-dot').classList.contains('status-online')")
        self.assertIn("s-blue", page.evaluate("document.getElementById('status-dot').className"), "engine answers: blue")
        page.evaluate("HeinzDashboard.generating = true; HeinzDashboard.gotToken = false; HeinzDashboard.renderRing()")
        self.assertTrue(page.evaluate("document.getElementById('status-dot').classList.contains('s-blue') && document.getElementById('status-dot').classList.contains('status-active')"), "waiting for the first token: blue")
        page.evaluate("HeinzDashboard.gotToken = true; HeinzDashboard.renderRing()")
        self.assertTrue(page.evaluate("document.getElementById('status-dot').classList.contains('s-green') && document.getElementById('status-dot').classList.contains('status-active')"), "answering: green")
        page.evaluate("HeinzDashboard.generating = false; HeinzDashboard.renderRing()")
        page.evaluate("HeinzDashboard.preloadAbort = new AbortController(); HeinzDashboard.renderRing()")
        self.assertTrue(page.evaluate("document.getElementById('status-dot').classList.contains('s-orange')"), "model loading: orange")
        page.evaluate("HeinzDashboard.preloadAbort = null; HeinzDashboard.renderRing()")
        page.route("**/localhost:11434/**", lambda r: r.abort())   # server gone: red
        page.evaluate("HeinzDashboard.checkServer()")
        page.wait_for_function("document.getElementById('status-dot').classList.contains('s-red')")
        self.assertEqual(page.get_attribute("#status-dot", "href"), "index.html", "the ring leads to the hub")

    def set_free_model(self, page, name):
        self.menu(page, "engine")
        page.fill("#model-free", name)
        page.dispatch_event("#model-free", "change")
        page.keyboard.press("Escape")

    def pick_engine(self, page, engine):
        self.menu(page, "engine")
        page.evaluate("HeinzDashboard.pickEngine(\'" + engine + "\')")
        page.keyboard.press("Escape")

    def test_online_is_off_by_default_nothing_leaves_and_online_engines_are_hidden(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        opts = page.eval_on_selector_all("#provider-select option", "els => els.map(e => e.value)")
        self.assertEqual(opts, ["ollama", "litert", "custom"])
        self.assertFalse(page.evaluate("HeinzProviders.onlineAllowed()"))
        code = page.evaluate("""async () => { try { await HeinzProviders.chat('openrouter', {model:'x', messages:[{role:'user',content:'hi'}]}); return 'sent'; } catch (e) { return e.code; } }""")
        self.assertEqual(code, "ONLINE_BLOCKED")
        self.send(page, "Hello")
        self.assertEqual(self.external, [], "no request left this device")

    def test_litert_engine_models_backend_stats_and_traffic_light(self):
        page = self.new_page()
        lit = FakeOpenAI(page, "**/127.0.0.1:9379/**", models=("gemma4-e2b", "other"))
        page.goto(self.srv.base + "/dashboard.html")
        self.pick_engine(page, "litert")
        page.wait_for_function("document.querySelectorAll('#model-select option').length === 2")
        self.assertEqual(page.input_value("#model-select"), "gemma4-e2b")
        page.wait_for_function("document.getElementById('status-dot').classList.contains('status-online')")
        n_preloads = len(self.ollama.preloads)
        page.fill("#query", "Hi")
        page.click("#send-btn")
        page.wait_for_function("document.querySelector('.msg-assistant') && document.querySelector('.msg-assistant').innerText.includes('Hi there')")
        h, body = lit.requests[0]
        self.assertEqual(body["model"], "gemma4-e2b", "CPU: plain model name")
        self.assertEqual(body["messages"][0]["role"], "system")
        self.assertNotIn("num_thread", json.dumps(body))
        self.assertEqual(page.inner_text("#dash-p-tok"), "21")
        self.assertEqual(page.inner_text("#dash-a-tok"), "7")
        self.menu(page, "engine")
        page.select_option("#backend-select", "gpu")
        page.keyboard.press("Escape")
        self.send(page, "Again")
        self.assertEqual(lit.requests[1][1]["model"], "gemma4-e2b,gpu", "GPU is chosen through the model field")
        self.assertEqual(len(self.ollama.preloads), n_preloads, "no Ollama preload while another engine is active")
        self.assertEqual(self.external, [])
        self.assertTrue(page.evaluate("HeinzStore.get('heinz_current', null).provider") == "litert")

    def test_online_engine_needs_switch_and_key_and_sends_only_the_current_chat(self):
        page = self.new_page()
        orr = FakeOpenAI(page, "https://openrouter.ai/**", models=("meta/free-model:free",))
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Private earlier question")      # an Ollama chat that must never reach the provider
        page.click("#mode-bar [data-mode=wilson]")       # saves it to the chat list
        page.click("#mode-bar [data-mode=heinz]")        # Heinz sends stop words
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('conn')")
        page.evaluate("var c=document.getElementById('online-on'); c.checked=true; c.dispatchEvent(new Event('change', {bubbles: true}))")
        page.click("#q-engine")
        self.assertFalse(page.locator("#q-eng-list [data-eng=openrouter]").evaluate("e => e.classList.contains('locked')"), "online engine unlocked in the engine list")
        opts = page.eval_on_selector_all("#provider-select option", "els => els.map(e => e.value)")
        self.assertIn("openrouter", opts)
        page.evaluate("HeinzDashboard.pickEngine(\'" + "openrouter" + "\')")
        self.assertIn("API key", page.inner_text("#eng-key"))
        page.fill("#model-free", "meta/free-model:free")
        page.dispatch_event("#model-free", "change")
        page.keyboard.press("Escape")
        page.fill("#query", "Public question")
        page.click("#send-btn")
        page.wait_for_function("document.querySelector('.msg-assistant') && document.querySelector('.msg-assistant').innerText.includes('API key')")
        self.assertEqual(orr.requests, [], "no key: refused before anything is sent")
        self.menu(page, "engine")
        page.fill("#prov-key", "sk-test-123")
        page.dispatch_event("#prov-key", "change")
        page.keyboard.press("Escape")
        page.fill("#query", "Public question")
        page.click("#send-btn")
        page.wait_for_function("document.querySelector('.msg-assistant:last-of-type') && document.querySelector('.msg-assistant:last-of-type').innerText.includes('Hi there')")
        headers, body = orr.requests[0]
        self.assertEqual(headers["authorization"], "Bearer sk-test-123")
        self.assertEqual(body["model"], "meta/free-model:free")
        sent = json.dumps(body)
        self.assertNotIn("Private earlier question", sent, "only the current chat leaves the device")
        self.assertIn("Public question", sent)
        self.assertEqual(sorted(body.keys()), ["messages", "model", "stop", "stream", "stream_options", "temperature", "top_p"])
        self.assertEqual(page.evaluate("document.getElementById('status-dot').className"), "ring-btn metal status-dot status-cloud s-blue")
        self.assertIn("ONLINE", page.inner_text("#chip-engine").upper(), "header chip tells that this engine is online")
        # switching online off returns to Ollama
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('conn')")
        page.evaluate("var c=document.getElementById('online-on'); c.checked=false; c.dispatchEvent(new Event('change', {bubbles: true}))")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.provider"), "ollama")
        self.assertNotIn("openrouter", page.eval_on_selector_all("#provider-select option", "els => els.map(e => e.value)"))

    def test_online_errors_are_explained(self):
        page = self.new_page()
        orr = FakeOpenAI(page, "https://openrouter.ai/**", status=401)
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('openrouter', 'bad')")
        page.reload()
        self.pick_engine(page, "openrouter")
        self.set_free_model(page, "m")
        self.send(page, "Hi")
        text = page.inner_text(".msg-assistant")
        self.assertIn("HTTP 401", text)
        self.assertIn("API key rejected", text)

    def test_custom_endpoint_local_works_offline_and_remote_counts_as_online(self):
        page = self.new_page()
        loc = FakeOpenAI(page, "http://127.0.0.1:8080/**", models=("local-model",))
        remote = FakeOpenAI(page, "https://example.test/**")
        page.goto(self.srv.base + "/dashboard.html")
        self.pick_engine(page, "custom")
        self.menu(page, "engine")
        page.fill("#prov-url", "http://127.0.0.1:8080/v1"); page.dispatch_event("#prov-url", "change")
        page.wait_for_function("document.querySelectorAll('#model-select option').length === 1")
        page.keyboard.press("Escape")
        self.send(page, "Hi")
        self.assertEqual(len(loc.requests), 1, "a local address needs no online switch")
        self.menu(page, "engine")
        page.fill("#prov-url", "https://example.test/v1"); page.dispatch_event("#prov-url", "change")
        page.keyboard.press("Escape")
        self.send(page, "Hi again")
        self.assertEqual(remote.requests, [], "a remote address is blocked while online is off")
        self.assertIn("Online is switched off", page.inner_text(".msg-assistant:last-of-type"))

    def test_speed_test_is_ollama_only_and_online_chat_opens_locally_when_online_is_off(self):
        page = self.new_page()
        orr = FakeOpenAI(page, "https://openrouter.ai/**")
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('openrouter', 'k')")
        page.reload()
        self.pick_engine(page, "openrouter")
        self.set_free_model(page, "m")
        self.send(page, "Online chat")
        page.evaluate("HeinzDashboard.saveChatNow()")
        self.menu(page, "speed")
        self.assertTrue(page.is_disabled("#st-start"), "speed test is greyed out for cloud engines")
        self.assertTrue(page.is_disabled("#st-termux"))
        page.evaluate("var c=document.getElementById('online-on'); c.checked=false; c.dispatchEvent(new Event('change', {bubbles: true}))")
        page.reload()
        page.click("#chats-open")
        page.click("#chats-scope")
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_chats', null)[0].provider"), "openrouter")
        page.click("#saved-list .saved-item .load")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.provider"), "ollama", "an online chat opens locally while online is off")
        self.assertEqual(page.evaluate("HeinzDashboard.chatHistory.length"), 2)

    def test_openai_stream_without_usage_is_marked_approximate(self):
        page = self.new_page()
        FakeOpenAI(page, "**/127.0.0.1:9379/**", chunks=("a", "b", "c"), usage=False)
        page.goto(self.srv.base + "/dashboard.html")
        r = page.evaluate("""async () => { const x = await HeinzProviders.chat('litert', {model:'m', messages:[{role:'user',content:'hi'}]}); return [x.text, x.stats.outputTokens, x.stats.approx]; }""")
        self.assertEqual(r, ["abc", 3, True])

    def test_cloud_answer_cut_by_token_limit_is_explained(self):
        # Handytest 10.11.2026 (Google AI Studio): Antworten wurden immer kürzer und endeten mitten im Wort.
        # Denk-Modelle zählen Denk-Token zur Grenze; die Seite muss den Abbruchgrund (finish_reason) zeigen.
        page = self.new_page()
        FakeOpenAI(page, "**/127.0.0.1:9379/**", chunks=("Ye",), finish="length", reasoning=90)
        page.goto(self.srv.base + "/dashboard.html")
        r = page.evaluate("""async () => { const x = await HeinzProviders.chat('litert', {model:'m', messages:[{role:'user',content:'hi'}]}); return [x.stats.finishReason, x.stats.reasoningTokens]; }""")
        self.assertEqual(r, ["length", 90])
        self.pick_engine(page, "litert")
        page.wait_for_function("document.querySelectorAll('#model-select option').length === 1")
        page.fill("#query", "Hi")
        page.click("#send-btn")
        page.wait_for_function("document.querySelector('.msg-assistant') && document.querySelector('.msg-assistant').innerText.includes('cut off')")
        self.assertIn("Ye", page.inner_text(".msg-assistant"))
        self.assertEqual(page.evaluate("HeinzDashboard.chatHistory[HeinzDashboard.chatHistory.length-1].content"), "Ye", "the note is not stored in the history")

    # ===== Schnittstellenwissen (docs/AUFTRAG_Chat_Schnittstellen.md): Regler nach Zustand, Denken =====
    GOOGLE = "https://generativelanguage.googleapis.com/v1beta/openai"

    def google_page(self, model, **fake):
        page = self.new_page()
        g = FakeOpenAI(page, "https://generativelanguage.googleapis.com/**", models=(model, "gemini-2.5-flash"), **fake)
        self.g_native_default = None
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("HeinzProviders.setOnlineAllowed(true)")
        page.reload()
        self.pick_engine(page, "custom")
        self.menu(page, "engine")
        page.fill("#prov-url", self.GOOGLE); page.dispatch_event("#prov-url", "change")
        page.wait_for_function("document.querySelectorAll('#model-select option').length >= 1")
        page.keyboard.press("Escape")
        page.evaluate("m => { document.getElementById('model-free').value = m; HeinzDashboard.onModelFree(); }", model)
        page.wait_for_function("window.HeinzCaps && HeinzCaps.ready()")
        page.evaluate("HeinzDashboard.renderCaps(); HeinzDashboard.renderThink()")
        return page, g

    def test_blocked_controls_are_greyed_out_and_not_sent_while_unknown_ones_stay_active_with_tag(self):
        page, g = self.google_page("gemini-2.5-flash")   # top_k is only measured off on Gemini 3
        self.assertEqual(page.evaluate("document.getElementById('sc-ctx').dataset.capState"), "fixed")
        self.assertTrue(page.evaluate("document.getElementById('sc-ctx').classList.contains('cap-blocked')"))
        self.assertTrue(page.evaluate("document.querySelector('#sc-ctx input').disabled"))
        self.assertTrue(page.evaluate("document.getElementById('sc-threads').classList.contains('cap-blocked')"))
        # top_k is unknown on the compatible route: active, with tag
        self.assertEqual(page.evaluate("document.getElementById('sc-topk').dataset.capState"), "unknown")
        self.assertFalse(page.evaluate("document.getElementById('sc-topk').classList.contains('cap-blocked')"))
        self.assertIn("unverified", page.inner_text("#sc-topk .cap-tag").lower())
        # tapping a blocked card shows the reason
        page.evaluate("document.getElementById('sc-ctx').click()")
        self.assertIn("Fixed per model", page.inner_text("#sc-ctx .cap-text"))
        opts = page.evaluate("HeinzDashboard.buildOptions(HeinzDashboard.MODE_PRESETS[HeinzDashboard.settings.mode])")
        self.assertNotIn("num_ctx", opts)
        self.assertNotIn("num_thread", opts)
        self.assertIn("temperature", opts)
        self.assertIn("top_k", opts, "unknown state is still sent")
        self.send(page, "Hi")
        body = g.requests[-1][1]
        self.assertNotIn("num_ctx", body)
        self.assertNotIn("num_thread", body)
        # counter test: the same controls are active and sent on Ollama
        page.evaluate("HeinzDashboard.switchProvider('ollama')")
        page.wait_for_timeout(200)
        self.assertFalse(page.evaluate("document.getElementById('sc-ctx').classList.contains('cap-blocked')"))
        self.assertIn("num_ctx", page.evaluate("HeinzDashboard.buildOptions(HeinzDashboard.MODE_PRESETS[HeinzDashboard.settings.mode])"))

    def test_thinking_switch_sends_reasoning_effort_never_with_thinking_level(self):
        page, g = self.google_page("gemini-3-flash")
        self.assertFalse(page.is_hidden("#think-row"))
        self.assertIn("model default", page.text_content("#think-note").lower())
        self.send(page, "default")
        b0 = g.requests[-1][1]
        self.assertNotIn("reasoning_effort", b0, "default = send nothing")
        page.click("#think-pill")
        page.click("#think-deep")
        self.send(page, "deep")
        b1 = g.requests[-1][1]
        self.assertEqual(b1.get("reasoning_effort"), "high")
        for k in ("thinking_level", "thinking_budget"):
            self.assertNotIn(k, b1)
        self.assertNotIn("thinking_config", json.dumps(b1))
        page.click("#think-pill")
        page.click("#think-fast")
        self.send(page, "fast")
        self.assertEqual(g.requests[-1][1].get("reasoning_effort"), "low", "fast = the rule's fast stage")
        # state is saved per model and survives a reload
        page.reload()
        page.wait_for_function("window.HeinzCaps && HeinzCaps.ready()")
        self.assertEqual(page.evaluate("HeinzDashboard.thinkStage()"), "fast")
        # tapping the active stage again goes back to the model default
        page.evaluate("HeinzDashboard.renderThink()")
        page.click("#think-pill")
        page.click("#think-fast")
        self.assertEqual(page.evaluate("HeinzDashboard.thinkEffort()"), "")

    def test_model_without_thinking_rule_shows_no_switch_and_sends_no_effort(self):
        page, g = self.google_page("some-unknown-model")
        self.assertTrue(page.is_hidden("#think-row"))
        self.send(page, "Hi")
        self.assertNotIn("reasoning_effort", g.requests[-1][1])
        # counter test: Ollama has no thinking switch either
        page.evaluate("HeinzDashboard.switchProvider('ollama')")
        page.wait_for_timeout(200)
        self.assertTrue(page.is_hidden("#think-row"))

    def test_recommended_temperature_is_offered_never_set_silently(self):
        page, g = self.google_page("gemini-3-flash")
        before = page.evaluate("parseFloat(document.getElementById('param-temp').value)")
        self.assertNotEqual(before, 1.0)
        self.assertIn("Recommended: 1", page.inner_text("#sc-temp .cap-row"))
        self.assertEqual(page.evaluate("parseFloat(document.getElementById('param-temp').value)"), before, "nothing set silently")
        presets = page.evaluate("JSON.stringify(HeinzDashboard.MODE_PRESETS)")
        page.evaluate("document.querySelector('#sc-temp [data-cap-apply]').click()")
        self.assertEqual(page.evaluate("parseFloat(document.getElementById('param-temp').value)"), 1.0)
        self.assertEqual(page.evaluate("JSON.stringify(HeinzDashboard.MODE_PRESETS)"), presets, "mode presets untouched")
        self.assertEqual(page.locator("#sc-temp [data-cap-apply]").count(), 0, "button gone once applied")
        # counter test: a model without a recommendation shows no button
        page.evaluate("HeinzDashboard.settings.model='gemini-2.5-flash'; document.getElementById('model-select').value='gemini-2.5-flash'; HeinzDashboard.renderCaps()")
        self.assertEqual(page.locator("[data-cap-apply]").count(), 0)

    def test_reasoning_tokens_shown_separately_and_estimate_marked(self):
        page, g = self.google_page("gemini-3-flash", reasoning=40)
        self.send(page, "Hi")
        self.assertFalse(page.is_hidden("#m-think"))
        self.assertEqual(page.inner_text("#dash-think"), "40")
        self.assertEqual(page.inner_text("#dash-a-tok"), "7", "output tokens are not reduced by thinking tokens")
        txt = self.proto(page)
        self.assertIn("reasoningTokens 40", txt)
        self.assertIn("not comparable", txt)
        self.assertIn("frequency_penalty: error", txt)
        self.assertNotIn("AIza", txt)
        # counter test: no reasoning tokens, no chip
        page2, _ = self.google_page("gemini-3-flash")
        self.send(page2, "Hi")
        self.assertTrue(page2.is_hidden("#m-think"))
        # estimate (stream without usage) carries the tilde
        page3, _ = self.google_page("gemini-3-flash", usage=False)
        self.send(page3, "Hi")
        self.assertTrue(page3.inner_text("#dash-a-tok").startswith("~"))

    def test_capabilities_load_failure_keeps_all_controls_active(self):
        page = self.new_page()
        page.route("**/lib/capabilities.json", lambda route: route.fulfill(status=404, body=""))
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_timeout(300)
        self.assertEqual(page.locator(".cap-blocked").count(), 0)
        self.assertTrue(page.is_hidden("#think-row"))
        self.assertIn("num_ctx", page.evaluate("HeinzDashboard.buildOptions(HeinzDashboard.MODE_PRESETS[HeinzDashboard.settings.mode])"))

    def test_online_off_sends_nothing_and_chosen_model_stays_per_engine(self):
        page = self.new_page()
        g = FakeOpenAI(page, "https://generativelanguage.googleapis.com/**", models=("a", "b"))
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("HeinzProviders.setOnlineAllowed(true)")
        page.reload()
        self.pick_engine(page, "custom")
        self.menu(page, "engine")
        page.fill("#prov-url", self.GOOGLE); page.dispatch_event("#prov-url", "change")
        page.wait_for_function("document.querySelectorAll('#model-select option').length >= 2")
        page.keyboard.press("Escape")
        page.evaluate("document.getElementById('model-free').value = 'gemini-3-flash'; HeinzDashboard.onModelFree()")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.model"), "gemini-3-flash")
        # a list that does not contain the chosen model does not replace it
        page.evaluate("HeinzDashboard.loadModels()")
        page.wait_for_timeout(300)
        self.assertEqual(page.evaluate("HeinzDashboard.settings.model"), "gemini-3-flash")
        # engine and model survive a reload as a pair
        page.reload()
        page.wait_for_timeout(400)
        self.assertEqual(page.evaluate("[HeinzDashboard.settings.provider, HeinzDashboard.settings.model]"), ["custom", "gemini-3-flash"])
        # online off: back to local, no request to Google
        n = len(g.requests)
        page.evaluate("var c=document.getElementById('online-on'); c.checked=false; c.dispatchEvent(new Event('change', {bubbles: true}))")
        page.reload()
        self.send(page, "Hi")
        self.assertEqual(len(g.requests), n)
        self.assertEqual(page.evaluate("HeinzDashboard.settings.provider"), "ollama")
        self.assertNotIn("gemini", page.evaluate("HeinzDashboard.settings.model"), "no cloud model on a local engine")

    NATIVE = [
        {"name": "models/gemini-3.8-flash", "displayName": "Gemini 3.8 Flash", "inputTokenLimit": 1048576, "outputTokenLimit": 65536, "thinking": True, "supportedGenerationMethods": ["generateContent", "countTokens"]},
        {"name": "models/gemini-embedding-2", "inputTokenLimit": 8192, "outputTokenLimit": 1, "supportedGenerationMethods": ["embedContent"]},
        {"name": "models/gemini-2.5-flash", "inputTokenLimit": 1048576, "outputTokenLimit": 65536, "thinking": True, "supportedGenerationMethods": ["generateContent"]},
    ]

    def test_google_native_model_list_filters_to_chat_models_and_shows_limits(self):
        page, g = self.google_page("models/gemini-3.8-flash", native=self.NATIVE)
        page.evaluate("HeinzProviders.setKey('custom', 'AIza-test'); HeinzDashboard.loadModels()")
        page.wait_for_function("HeinzDashboard.MODELS.length === 2")
        self.assertEqual(page.evaluate("HeinzDashboard.MODELS"), ["models/gemini-3.8-flash", "models/gemini-2.5-flash"], "no embedding model, newest first")
        url, hdr = g.native_calls[-1]
        self.assertNotIn("AIza", url, "the key never appears in the URL")
        self.assertEqual(hdr.get("x-goog-api-key"), "AIza-test")
        page.evaluate("HeinzDashboard.renderModelSheet()")
        sheet = page.text_content("#model-list")
        self.assertIn("1M", sheet)
        self.assertIn("thinking", sheet)
        self.send(page, "Hi")
        self.assertIn("inputTokenLimit 1048576", self.proto(page))
        # counter test: another engine never asks Google for its list
        n = len(g.native_calls)
        page.evaluate("HeinzDashboard.switchProvider('ollama')"); page.wait_for_timeout(200)
        self.assertEqual(len(g.native_calls), n)

    def test_google_native_list_failure_is_reported_and_compatible_list_is_used(self):
        page = self.new_page()
        g = FakeOpenAI(page, "https://generativelanguage.googleapis.com/v1beta/openai/**", models=("models/a", "models/b"))
        page.route("https://generativelanguage.googleapis.com/v1beta/models**", lambda r: r.abort())   # e.g. CORS: no workaround
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("HeinzProviders.setOnlineAllowed(true)")
        page.reload()
        self.pick_engine(page, "custom")
        self.menu(page, "engine")
        page.fill("#prov-url", self.GOOGLE); page.dispatch_event("#prov-url", "change")
        page.wait_for_function("HeinzDashboard.MODELS.length === 2")
        self.assertIn("Native Google list not readable", page.text_content("#eng-status"))

    def test_google_native_list_is_not_requested_while_online_is_off(self):
        page = self.new_page()
        g = FakeOpenAI(page, "https://generativelanguage.googleapis.com/**", native=self.NATIVE)
        page.goto(self.srv.base + "/dashboard.html")
        code = page.evaluate("""async () => { HeinzProviders.setCustomUrl('https://generativelanguage.googleapis.com/v1beta/openai'); try { await HeinzProviders.models('custom'); return 'sent'; } catch (e) { return e.code; } }""")
        self.assertEqual(code, "ONLINE_BLOCKED")
        self.assertEqual(g.native_calls, [])

    def test_gemini_38_flash_fast_stage_is_low_because_minimal_is_rejected(self):
        # Handytest 11.11.2026: HTTP 400 "Thinking level MINIMAL is not supported" bei gemini-3.8-flash
        page, g = self.google_page("models/gemini-3.8-flash")
        page.click("#think-pill")
        page.click("#think-fast")
        self.send(page, "Hi")
        self.assertEqual(g.requests[-1][1].get("reasoning_effort"), "low")
        # all Gemini 3 flash versions use low (the user's rule from 11.11.2026); flash-lite keeps its own rule
        for m in ("models/gemini-3-flash-preview", "models/gemini-3.5-flash", "models/gemini-3.7-flash"):
            page.evaluate("m => { HeinzDashboard.settings.model = m; document.getElementById('model-select').value = m; }", m)
            self.assertEqual(page.evaluate("HeinzDashboard.thinkRule().fast"), "low", m)
        page.evaluate("HeinzDashboard.settings.model='models/gemini-3.1-flash-lite'; document.getElementById('model-select').value='models/gemini-3.1-flash-lite'")
        self.assertEqual(page.evaluate("HeinzDashboard.thinkRule().fast"), "minimal", "counter test: flash-lite is not changed")

    def test_very_short_answers_show_no_speed(self):
        page, g = self.google_page("gemini-3-flash", chunks=("OK",), usage=False)
        self.send(page, "Hi")
        self.assertEqual(page.inner_text("#dash-speed"), "–")

    def test_export_contains_last_request_body_and_raw_usage_without_key(self):
        page, g = self.google_page("gemini-3-flash", reasoning=5)
        page.evaluate("HeinzProviders.setKey('custom', 'AIza-secret')")
        page.evaluate("document.getElementById('param-temp').value = 0.3; HeinzDashboard.onSlider()")
        self.send(page, "Hi")
        txt = self.proto(page)
        self.assertIn("Last request (custom, HTTP 200)", txt)
        self.assertIn('"temperature":0.3', txt)
        self.assertIn('"reasoning_tokens":5', txt)
        self.assertIn("chunks 2", txt)
        self.assertNotIn("AIza", txt)
        self.assertNotIn("Hi", txt.split("Last request")[1].split("Last response")[0].replace("[", ""), "message text is not exported")

    def test_online_back_on_does_not_return_to_cloud_engine(self):
        # Entwicklerbeschluss 11.11.2026: Standard ist offline; nach Online aus und wieder an bleibt die lokale Engine
        page, g = self.google_page("gemini-3-flash")
        page.evaluate("var c=document.getElementById('online-on'); c.checked=false; c.dispatchEvent(new Event('change', {bubbles: true}))")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.provider"), "ollama")
        page.evaluate("var c=document.getElementById('online-on'); c.checked=true; c.dispatchEvent(new Event('change', {bubbles: true}))")
        page.wait_for_timeout(200)
        self.assertEqual(page.evaluate("HeinzDashboard.settings.provider"), "ollama")

    def test_thinking_tokens_are_derived_from_total_when_not_reported_separately(self):
        # Handytest 11.11.2026: Google meldet total_tokens 5563 bei Prompt 78 und Ausgabe 165, aber keine reasoning_tokens
        page, g = self.google_page("gemini-3-flash", total=5000)
        self.send(page, "Hi")
        self.assertFalse(page.is_hidden("#m-think"))
        self.assertEqual(page.inner_text("#dash-think"), "~" + str(5000 - 21 - 7))
        self.assertEqual(page.inner_text("#dash-a-tok"), "7", "output stays as reported")
        self.assertIn("derived", self.proto(page))
        # counter test: total equals prompt + output, so no thinking tokens appear
        page2, _ = self.google_page("gemini-3-flash", total=28)
        self.send(page2, "Hi")
        self.assertTrue(page2.is_hidden("#m-think"))

    def test_every_answer_has_its_own_test_log_taken_at_send_time_and_copy_values_has_no_log(self):
        page, g = self.google_page("gemini-3-flash")
        page.evaluate("document.getElementById('param-temp').value = 0.3; HeinzDashboard.onSlider()")
        self.send(page, "first")
        page.evaluate("document.getElementById('param-temp').value = 0.9; HeinzDashboard.onSlider()")
        self.send(page, "second")
        self.assertIn("temperature 0.3", self.proto(page, 0), "older answer keeps the values it was sent with")
        self.assertIn("temperature 0.9", self.proto(page, 1))
        self.assertIn('"temperature":0.3', self.proto(page, 0))
        # the settings button no longer carries a log (counter test)
        txt = page.evaluate("HeinzDashboard.paramsText()")
        self.assertNotIn("Last request", txt)
        self.assertNotIn("Capabilities", txt)
        self.assertIn("PARAMETER temperature 0.9", txt)

    def test_test_log_of_a_failed_request_contains_status_and_error(self):
        page, g = self.google_page("gemini-3-flash")
        g.status = 400
        self.send(page, "Hi")
        txt = self.proto(page)
        self.assertIn("HTTP 400", txt)
        self.assertIn("Error:", txt)

    def test_sliders_use_full_width_with_short_label_even_when_hints_are_shown(self):
        # Handytest 11.11.2026: Temperatur-Regler war winzig, weil der Hinweis zwischen Name und Regler lag
        page, g = self.google_page("gemini-3-flash")
        self.menu(page, "person")
        page.evaluate("HeinzDashboard.renderCaps()")
        self.assertIn("Recommended", page.text_content("#sc-temp .cap-row"))
        w = page.evaluate("['param-temp','param-topp','param-topk','param-ctx'].map(id => Math.round(document.getElementById(id).getBoundingClientRect().width))")
        self.assertTrue(all(x > 100 for x in w), w)
        self.assertLess(max(w) - min(w), 3, "all sliders are equally wide")
        r = page.evaluate("""() => { const c = document.getElementById('sc-temp'), s = c.querySelector('input').getBoundingClientRect(), n = c.querySelector('.cap-row').getBoundingClientRect(), b = c.querySelector('b').getBoundingClientRect(); return [s.top, n.top, b.right <= s.left + 1]; }""")
        self.assertGreater(r[1], r[0], "the note sits below the slider")
        self.assertTrue(r[2], "the name sits to the left of the slider")
        self.assertEqual(page.inner_text("#sc-temp b"), "T°")
        # counter test: same widths on Ollama (no notes)
        page.evaluate("HeinzDashboard.switchProvider('ollama')"); page.wait_for_timeout(300)
        w2 = page.evaluate("['param-temp','param-topp','param-topk','param-ctx'].map(id => Math.round(document.getElementById(id).getBoundingClientRect().width))")
        self.assertLess(max(w2) - min(w2), 3)
        self.assertLess(abs(w2[0] - w[0]), 3)

    # ===== Google AI Studio, native route (provider "google") =====
    def gemini_page(self, model="models/gemini-3.8-flash", **fake):
        page = self.new_page()
        g = FakeGemini(page, **fake)
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('google', 'AIza-native')")
        page.reload()
        self.pick_engine(page, "google")
        page.wait_for_function("HeinzDashboard.MODELS.length >= 1")
        page.evaluate("m => { document.getElementById('model-select').value = m; HeinzDashboard.onModelChange(); }", model)
        page.wait_for_function("window.HeinzCaps && HeinzCaps.ready()")
        page.evaluate("HeinzDashboard.renderCaps(); HeinzDashboard.renderThink()")
        return page, g

    def test_images_in_messages_go_only_to_the_native_google_route(self):
        page, g = self.gemini_page()
        out = page.evaluate("""async () => (await HeinzProviders.chat('google', { model: 'models/gemini-3.8-flash', stream: true,
            messages: [{ role: 'user', content: 'read', images: [{ mime: 'image/jpeg', data: 'QUJD' }] }] })).text""")
        self.assertEqual(out, "Hi there")
        parts = g.requests[-1][2]["contents"][0]["parts"]
        self.assertEqual(parts[0], {"text": "read"})
        self.assertEqual(parts[1], {"inlineData": {"mimeType": "image/jpeg", "data": "QUJD"}})
        # Ollama gets images as base64 in message.images (Auftrag Bild Schritt 2), no data URL
        sent = []
        page.route("http://localhost:11434/api/chat", lambda r: (sent.append(r.request.post_data), r.fulfill(status=200, content_type="application/x-ndjson", headers={"access-control-allow-origin": "*"}, body='{"message":{"content":"ok"},"done":true}\n')))
        page.evaluate("""async () => { await HeinzProviders.chat('ollama', { model: 'm', messages: [{ role: 'user', content: 'x', images: [{ mime: 'image/jpeg', data: 'QUJD' }] }] }); }""")
        body = json.loads(sent[-1])
        self.assertEqual(body["messages"][-1]["images"], ["QUJD"])

    def test_native_google_sends_generation_config_with_top_k_and_key_only_in_header(self):
        page, g = self.gemini_page()
        self.assertEqual(page.evaluate("HeinzDashboard.MODELS"), ["models/gemini-3.8-flash", "models/gemini-2.5-flash"], "embedding model filtered")
        page.evaluate("document.getElementById('param-temp').value = 0.4; HeinzDashboard.onSlider()")
        self.send(page, "Hi there")
        url, hdr, body = g.requests[-1]
        self.assertIn("/v1beta/models/gemini-3.8-flash:streamGenerateContent?alt=sse", url)
        self.assertNotIn("AIza", url)
        self.assertEqual(hdr.get("x-goog-api-key"), "AIza-native")
        gc = body["generationConfig"]
        self.assertEqual(gc["temperature"], 0.4)
        self.assertNotIn("topK", gc, "top_k is measured without effect on gemini-3.8-flash: not sent")
        self.assertIn("topP", gc)
        for k in ("num_ctx", "num_thread", "max_tokens", "reasoning_effort", "messages", "stream"):
            self.assertNotIn(k, body)
            self.assertNotIn(k, gc)
        self.assertNotIn("thinkingConfig", gc, "thinking stays at the model default")
        self.assertEqual(body["contents"][-1], {"role": "user", "parts": [{"text": "Hi there"}]})
        self.assertIn("systemInstruction", body, "the system prompt goes to systemInstruction")
        self.assertEqual(page.inner_text(".msg-assistant"), "Hi there")
        self.assertEqual(self.external and [u for u in self.external if "AIza" in u], [])
        # counter test: Gemini 2.5 is not measured, top_k stays active and is sent
        page.evaluate("document.getElementById('model-select').value = 'models/gemini-2.5-flash'; HeinzDashboard.onModelChange()")
        self.send(page, "again")
        self.assertIn("topK", g.requests[-1][2]["generationConfig"])

    def test_native_google_thinking_level_and_budget_never_both_and_real_thought_tokens(self):
        page, g = self.gemini_page(thoughts=40)
        page.click("#think-pill")
        page.click("#think-deep")
        self.send(page, "deep")
        gc = g.requests[-1][2]["generationConfig"]
        self.assertEqual(gc["thinkingConfig"], {"thinkingLevel": "high"})
        self.assertNotIn("reasoning_effort", g.requests[-1][2])
        self.assertEqual(page.inner_text("#dash-think"), "40", "real value, no tilde")
        self.assertEqual(page.inner_text("#dash-a-tok"), "7")
        # budget kind for Gemini 2.5 (counter test: not a level)
        page.evaluate("document.getElementById('model-select').value = 'models/gemini-2.5-flash'; HeinzDashboard.onModelChange()")
        page.click("#think-pill")
        page.click("#think-fast")
        self.send(page, "fast")
        tc = g.requests[-1][2]["generationConfig"]["thinkingConfig"]
        self.assertEqual(list(tc), ["thinkingBudget"])
        self.assertIsInstance(tc["thinkingBudget"], int)

    def test_native_google_temperature_goes_up_to_two_while_local_engine_stays_at_one(self):
        page, g = self.gemini_page()
        self.assertEqual(page.evaluate("document.getElementById('param-temp').max"), "2")
        page.evaluate("document.getElementById('param-temp').value = 2; HeinzDashboard.onSlider()")
        self.send(page, "hot")
        self.assertEqual(g.requests[-1][2]["generationConfig"]["temperature"], 2)
        # honest labels for the native route
        page.click("#think-pill")
        page.click("#think-deep")
        self.assertEqual(page.text_content("#think-note"), "sends thinkingLevel high")
        self.assertIn("-> thinkingLevel high", page.evaluate("HeinzDashboard.capsStates()"))
        self.assertNotIn("reasoning_effort", page.evaluate("HeinzDashboard.capsStates()"))
        # counter test: the local engine keeps the old limit
        page2 = self.new_page(); FakeOllama(page2)
        page2.goto(self.srv.base + "/dashboard.html")
        self.assertEqual(page2.evaluate("document.getElementById('param-temp').max"), "1.0")

    # ---------- test series (docs/KONZEPT.md 21, lib/testreihe.js) ----------
    def series_open(self, page):
        self.menu(page, "series")
        page.wait_for_selector("#sr-start")

    def series_fill(self, page, **v):
        for k, val in v.items():
            page.fill("#sr-" + k, val)

    def test_series_logic_parses_lists_expands_cross_product_threads_outermost_and_splits_export(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.assertEqual(page.evaluate("HeinzSeries.parseList('0, 0.5; 1 x 1', 'float')"), [0, 0.5, 1])
        self.assertEqual(page.evaluate("HeinzSeries.parseList('2 4 4 abc', 'int')"), [2, 4])
        rows = page.evaluate("HeinzSeries.expand({ axes: { temperature: [0, 1], top_k: [1, 64], num_thread: [2, 4] }, reps: 2 })")
        self.assertEqual(len(rows), 16)
        self.assertEqual([r["params"]["num_thread"] for r in rows], [2] * 8 + [4] * 8, "threads change least often")
        self.assertEqual([r["rep"] for r in rows[:4]], [1, 2, 1, 2], "repetitions are innermost")
        self.assertEqual([r["n"] for r in rows], list(range(1, 17)))
        self.assertEqual(page.evaluate("HeinzSeries.count({ axes: { temperature: [0, 1, 2] }, reps: 4 })"), 12)
        self.assertEqual(page.evaluate("HeinzSeries.count({ axes: {}, reps: 1 })"), 1, "no axis = one run")
        # export: split into parts, every run in exactly one part, no key anywhere
        parts = page.evaluate("""() => {
            const runs = []; for (let i = 1; i <= 30; i++) runs.push({ n: i, row: i, rep: 1, params: { temperature: i }, answer: 'x'.repeat(500), stats: { outputTokens: 10 }, at: 'now' });
            return HeinzSeries.exportParts({ model: 'm', engine: 'e', prompt: 'p', axes: {}, planned: 30 }, runs, { maxChars: 4000 });
        }""")
        self.assertGreater(len(parts), 1)
        self.assertEqual(sum(p.count('"run":') for p in parts), 30)
        self.assertIn("[Part 1 of %d]" % len(parts), parts[0])
        self.assertTrue(all(len(p) < 4600 for p in parts), [len(p) for p in parts])

    def test_series_runs_the_matrix_without_system_prompt_and_history_and_exports_runs(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.series_open(page)
        self.series_fill(page, prompt="Name one animal.", temp="0, 1", topk="1, 64", reps="1", max="50")
        self.assertIn("Runs: 4", page.inner_text("#sr-plan"))
        page.click("#sr-start")
        page.wait_for_function("document.getElementById('sr-status').textContent.startsWith('Done')", timeout=30000)
        reqs = self.ollama.requests
        self.assertEqual(len(reqs), 4)
        for r in reqs:
            self.assertEqual([m["role"] for m in r["messages"]], ["user"], "no system prompt, no history")
            self.assertEqual(r["messages"][0]["content"], "Name one animal.")
            self.assertEqual(r["options"]["num_predict"], 50)
        got = sorted((r["options"]["temperature"], r["options"]["top_k"]) for r in reqs)
        self.assertEqual(got, [(0, 1), (0, 64), (1, 1), (1, 64)])
        self.assertEqual(page.evaluate("HeinzDashboard.chatHistory.length"), 0)
        self.assertEqual(page.locator("#chat-container .msg-assistant").count(), 0, "the chat stays untouched")
        self.assertEqual(page.evaluate("document.getElementById('sr-prog-i').style.width"), "100%")
        self.assertEqual(page.locator("#sr-table tr").count(), 5)
        self.capture_copy(page, "__sr")
        page.click("#sr-copies [data-sr-copy='0']")
        txt = page.evaluate("window.__sr")
        self.assertIn("# Heinz UI test series", txt)
        self.assertIn("model gemma2:2b", txt)
        self.assertIn("system prompt: none", txt)
        self.assertEqual(txt.count('"run":'), 4)
        self.assertIn('"answer":"Hello world"', txt)
        self.assertIn("Capabilities", txt)
        # survives a reload
        page.reload()
        self.series_open(page)
        self.assertEqual(page.locator("#sr-table tr").count(), 5)

    def test_series_threads_axis_outermost_and_too_many_runs_block_the_start(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.series_open(page)
        self.series_fill(page, temp="0, 1", thr="2, 4", reps="1")
        page.click("#sr-start")
        page.wait_for_function("document.getElementById('sr-status').textContent.startsWith('Done')", timeout=30000)
        self.assertEqual([r["options"]["num_thread"] for r in self.ollama.requests], [2, 2, 4, 4])
        # counter test: 31 runs are refused
        self.series_fill(page, temp="0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1", thr="2, 4", reps="2")
        self.assertIn("too many", page.inner_text("#sr-plan"))
        self.assertTrue(page.is_disabled("#sr-start"))
        self.series_fill(page, reps="1")
        self.assertFalse(page.is_disabled("#sr-start"))

    def test_series_refuses_values_outside_the_allowed_range_before_any_request(self):
        page, g = self.gemini_page()
        self.series_open(page)
        n0 = len(g.requests)
        self.series_fill(page, temp="0", topp="2")   # the typo from the phone test: 2 belongs to temperature
        self.assertIn("Top-p: 2", page.inner_text("#sr-plan"))
        self.assertTrue(page.is_disabled("#sr-start"))
        self.series_fill(page, topp="", temp="0, 2")
        self.assertFalse(page.is_disabled("#sr-start"), "temperature goes up to 2 on Gemini")
        self.series_fill(page, temp="0, 3")
        self.assertIn("T\u00b0: 3", page.inner_text("#sr-plan"))
        self.assertTrue(page.is_disabled("#sr-start"))
        page.evaluate("HeinzDashboard.srStart()"); page.evaluate("HeinzDashboard.srStart()")   # the second call would confirm the cloud question
        page.wait_for_timeout(1500)
        self.assertEqual(len(g.requests), n0, "no request with a bad value, even when start is forced")

    def test_series_checks_parse_and_evaluate_by_code_with_counter_cases(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        pp = page.evaluate("HeinzSeries.parsePrompts('How many? => number:16 | max:20\\n\\nSecond one')")
        self.assertEqual([q["id"] for q in pp["prompts"]], ["p1", "p2"])
        self.assertEqual([r["type"] for r in pp["prompts"][0]["rules"]], ["number", "max"])
        self.assertEqual(pp["prompts"][1]["rules"], [])
        self.assertEqual(pp["error"], "")
        self.assertEqual(page.evaluate("HeinzSeries.parsePrompts('a => foo:1').errorInfo.code"), "unknown")
        self.assertEqual(page.evaluate("HeinzSeries.parsePrompts('a => contains').errorInfo.code"), "value")
        self.assertEqual(page.evaluate("HeinzSeries.parsePrompts('a => regex:(').errorInfo.code"), "regex")
        self.assertEqual(page.evaluate("HeinzSeries.parsePrompts('a => max:abc').errorInfo.code"), "number")

        def ok(rule, answer, finish="stop"):
            return page.evaluate("([r, a, f]) => HeinzSeries.check(HeinzSeries.parsePrompts('x => ' + r).prompts[0].rules, { answer: a, finish: f }).every(c => c.ok)", [rule, answer, finish])
        self.assertTrue(ok("number:16", "There are 16 primes."))
        self.assertFalse(ok("number:16", "There are 116 primes."), "a number is a whole number, not a part of one")
        self.assertFalse(ok("number:16", "Not 160 but 17."))
        self.assertTrue(ok("number:16", "16."))
        self.assertTrue(ok("contains:Hello", "oh, hello you"))
        self.assertFalse(ok("contains:xyz", "hello"))
        self.assertTrue(ok("not:xyz", "hello"))
        self.assertFalse(ok("not:hello", "Hello"))
        self.assertTrue(ok("json", '```json\n{"a": 1}\n```'))
        self.assertFalse(ok("json", "no json here"))
        self.assertTrue(ok("regex:^ok", "OK, fine"))
        self.assertFalse(ok("regex:^ok", "not ok"))
        self.assertTrue(ok("max:5", "abc"))
        self.assertFalse(ok("max:5", "abcdef"))
        self.assertFalse(ok("min:5", "abc"))
        self.assertTrue(ok("stop", "x", "stop"))
        self.assertFalse(ok("stop", "x", "length"))

    def test_series_runs_several_prompts_with_checks_and_reports_pass_and_fail(self):
        page = self.new_page(chunks=("Hello", " world"))
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.series_open(page)
        page.fill("#sr-prompt", "Say hello. => contains:hello | not:bye\nSay xyz. => contains:xyz | max:5\nPlain prompt without checks")
        self.assertIn("Runs: 3", page.inner_text("#sr-plan"))
        page.click("#sr-start")
        page.wait_for_function("document.getElementById('sr-status').textContent.startsWith('Done')", timeout=30000)
        self.assertEqual([r["messages"][0]["content"] for r in self.ollama.requests], ["Say hello.", "Say xyz.", "Plain prompt without checks"])
        self.assertIn("Checks: 1 of 2 runs passed.", page.inner_text("#sr-status"), "the prompt without checks is not counted")
        cells = page.eval_on_selector_all("#sr-table tr td:last-child", "els => els.map(e => e.textContent)")
        self.assertEqual(cells, ["\u2713", "fail", "\u2713"])
        self.capture_copy(page, "__sr")
        page.click("#sr-copies [data-sr-copy='0']")
        txt = page.evaluate("window.__sr")
        self.assertIn("p2: Say xyz. => contains:xyz | max:5", txt)
        self.assertIn("checks: 1 of 2 runs passed all checks", txt)
        self.assertIn('"prompt":"p2"', txt)
        self.assertIn('"pass":false', txt)
        self.assertIn('"why":"text not found"', txt)
        self.assertIn('"pass":true', txt)
        # a bad rule blocks the start and nothing is sent
        n = len(self.ollama.requests)
        page.fill("#sr-prompt", "Say hello. => nonsense:1")
        self.assertIn("Unknown check", page.inner_text("#sr-plan"))
        self.assertTrue(page.is_disabled("#sr-start"))
        page.evaluate("HeinzDashboard.srStart()")
        page.wait_for_timeout(500)
        self.assertEqual(len(self.ollama.requests), n)

    def test_series_after_reload_shows_no_running_bar_but_keeps_every_finished_run(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.series_open(page)
        self.series_fill(page, temp=", ".join(str(i / 20) for i in range(20)))
        page.click("#sr-start")
        page.wait_for_function("HeinzDashboard.srRuns.length >= 2")
        saved = page.evaluate("HeinzStore.get('heinz_series', null)")   # still running: every finished run is already saved
        self.assertTrue(saved["unfinished"])
        self.assertGreaterEqual(len(saved["runs"]), 2)
        page.reload()   # the run is gone with the page; the saved rest must not look like a running test
        self.series_open(page)
        self.assertEqual(page.evaluate("document.getElementById('sr-prog-i').style.width"), "0px")
        self.assertIn("Nothing is running", page.inner_text("#sr-status"))
        self.assertIn("interrupted", page.inner_text("#sr-status"))
        self.assertTrue(page.is_visible("#sr-start"))
        self.assertFalse(page.is_visible("#sr-stop"))
        self.assertIn("app closed or page reloaded", page.evaluate("HeinzDashboard.srExportParts().join('\\n')"), "the export says that the series was cut")
        # a series that ended normally is saved as finished
        self.series_fill(page, temp="0, 1")
        page.click("#sr-start")
        page.wait_for_function("document.getElementById('sr-status').textContent.startsWith('Done')", timeout=30000)
        self.assertFalse(page.evaluate("HeinzStore.get('heinz_series', null).unfinished"))
        self.assertEqual(page.evaluate("document.getElementById('sr-prog-i').style.width"), "100%", "a complete series shows a full bar")

    def test_series_estimate_uses_history_per_thinking_level_and_defaults_without(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        rows = "[{params:{think:'fast'}},{params:{think:'deep'}},{params:{think:'deep'}}]"
        hist = "[{params:{think:'fast'},totalMs:2000},{params:{think:'deep'},totalMs:10000},{params:{think:'deep'},totalMs:20000},{params:{think:'deep'},totalMs:99000,error:'x'},{params:{think:'fast'},totalMs:99000,aborted:true}]"
        r = page.evaluate("HeinzSeries.estimateSec(" + rows + "," + hist + ",{local:true})")
        self.assertAlmostEqual(r["sec"], 2 + 15 + 15, places=3, msg="mean per level; errors and aborted runs do not count")
        self.assertTrue(r["fromHistory"])
        r = page.evaluate("HeinzSeries.estimateSec(" + rows + ",[],{local:true})")   # counter case: no history
        self.assertAlmostEqual(r["sec"], 4 + 12 + 12, places=3)
        self.assertFalse(r["fromHistory"])
        r = page.evaluate("HeinzSeries.estimateSec(" + rows + "," + hist + ",{cloud:true})")
        self.assertAlmostEqual(r["sec"], 32 + 3 * 1.2, places=3, msg="cloud adds the pause between runs")

    def test_series_resume_runs_only_the_missing_runs_after_stop_and_after_reload(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.series_open(page)
        self.assertFalse(page.is_visible("#sr-resume"), "nothing to resume yet")
        self.series_fill(page, temp=", ".join(str(i / 20) for i in range(20)))
        page.click("#sr-start")
        page.wait_for_function("HeinzDashboard.srRuns.length >= 2")
        page.click("#sr-stop")
        page.wait_for_function("document.getElementById('sr-status').textContent.startsWith('Stopped.')", timeout=30000)
        self.assertTrue(page.is_visible("#sr-resume"))
        self.assertRegex(page.inner_text("#sr-resume"), r"Resume \(\d+ open\)")
        page.reload()   # also works after the page was closed: spec and fixed values are saved with the series
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.series_open(page)
        self.assertTrue(page.is_visible("#sr-resume"))
        page.fill("#sr-temp", "1")   # changed form must not change the resumed series
        before = len(self.ollama.requests)
        kept = page.evaluate("HeinzDashboard.srRuns.filter(r => !r.aborted && !r.error).length")
        page.click("#sr-resume")
        page.wait_for_function("document.getElementById('sr-status').textContent.startsWith('Done')", timeout=30000)
        self.assertEqual(len(self.ollama.requests) - before, 20 - kept, "only the open runs are requested")
        self.assertEqual(page.evaluate("HeinzDashboard.srRuns.map(r => r.n)"), list(range(1, 21)), "no duplicates, no gaps")
        self.assertTrue(page.evaluate("HeinzDashboard.srRuns.every(r => !r.aborted && !r.error)"))
        self.assertEqual(page.evaluate("HeinzDashboard.srRuns.map(r => r.params.temperature)"), [i / 20 for i in range(20)])
        self.assertFalse(page.is_visible("#sr-resume"), "complete series: nothing left")
        self.assertEqual(page.evaluate("HeinzDashboard.srMeta.stopped"), "")

    def test_series_resume_is_hidden_when_the_model_was_changed(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.series_open(page)
        self.series_fill(page, temp=", ".join(str(i / 20) for i in range(20)))
        page.click("#sr-start")
        page.wait_for_function("HeinzDashboard.srRuns.length >= 1")
        page.click("#sr-stop")
        page.wait_for_function("document.getElementById('sr-status').textContent.startsWith('Stopped.')", timeout=30000)
        self.assertTrue(page.is_visible("#sr-resume"))
        other = page.evaluate("[...document.querySelectorAll('#model-select option')].map(o => o.value).find(v => v !== HeinzDashboard.srMeta.model)")
        page.evaluate("(m) => { const e = document.getElementById('model-select'); e.value = m; e.dispatchEvent(new Event('change', {bubbles: true})); HeinzDashboard.srRender(); HeinzDashboard.srResumeBtn(); }", other)
        self.assertFalse(page.is_visible("#sr-resume"), "another model: results would be mixed")

    def test_series_start_and_stop_do_not_wait_for_a_hanging_wake_lock(self):
        page = self.new_page()
        # a wake lock that never answers (seen as a risk on the phone): the series must run and stop anyway
        page.add_init_script("Object.defineProperty(navigator, 'wakeLock', { value: { request: () => new Promise(() => {}) } })")
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.series_open(page)
        self.series_fill(page, temp="0, 1")
        page.click("#sr-start")
        page.wait_for_function("document.getElementById('sr-status').textContent.startsWith('Done')", timeout=30000)
        self.assertEqual(len(self.ollama.requests), 2)
        # stop between two runs: the loop checks the signal itself
        self.series_fill(page, temp="0, 0.2, 0.4, 0.6, 0.8, 1", reps="2")
        page.click("#sr-start")
        page.wait_for_function("HeinzDashboard.srRuns.length >= 1")
        page.click("#sr-stop")
        page.wait_for_function("document.getElementById('sr-status').textContent.startsWith('Stopped.')", timeout=30000)
        self.assertTrue(page.evaluate("!HeinzDashboard.seriesRunning"))
        self.assertTrue(page.is_visible("#sr-start"))

    def test_series_can_be_stopped_and_stops_after_three_errors_in_a_row(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.series_open(page)
        self.series_fill(page, temp="0, 0.5, 1", topk="1, 2, 3", reps="1")
        self.ollama.status = 500
        page.click("#sr-start")
        page.wait_for_function("document.getElementById('sr-status').textContent.startsWith('Stopped after three errors')", timeout=30000)
        self.assertEqual(len(self.ollama.requests), 3)
        self.assertIn("three errors in a row", page.evaluate("HeinzDashboard.srMeta.stopped"))
        self.assertEqual(page.eval_on_selector_all("#sr-table tr td:last-child", "els => els.map(e => e.textContent)"), ["\u2715"] * 3)
        # stop by the user (slow answers are not simulated: stop right after the first run)
        self.ollama.status = 200
        page.click("#sr-start")
        page.wait_for_function("HeinzDashboard.srRuns.length >= 1")
        page.click("#sr-stop")
        page.wait_for_function("document.getElementById('sr-status').textContent.startsWith('Stopped.')", timeout=30000)
        self.assertEqual(page.evaluate("HeinzDashboard.srMeta.stopped"), "by user")
        self.assertIn('"aborted":true', page.evaluate("HeinzDashboard.srExportParts().join('\\n')"), "an interrupted run is marked, not shown as ok")
        self.assertEqual(page.eval_on_selector_all("#sr-table tr td:last-child", "els => els.map(e => e.textContent)")[-1], "\u2013")
        self.assertLess(page.evaluate("HeinzDashboard.srRuns.length"), 9)

    def test_series_native_google_sends_thinking_levels_greys_out_top_k_and_asks_before_cloud_requests(self):
        page, g = self.gemini_page()
        self.series_open(page)
        self.assertTrue(page.is_disabled("#sr-topk"), "top_k is measured without effect on gemini-3.8-flash: locked")
        self.assertFalse(page.is_hidden("#sr-think-box"))
        self.assertTrue(page.is_hidden("#sr-thr-box"), "threads are an Ollama setting")
        self.series_fill(page, temp="1, 2", max="40")
        page.evaluate("document.getElementById('sr-topk').value = '5'")   # typed before the lock: must still not be sent
        page.click("#sr-think label:has(input[value=fast])"); page.click("#sr-think label:has(input[value=deep])")
        self.assertIn("Runs: 4", page.inner_text("#sr-plan"))
        n0 = len(g.requests)
        page.click("#sr-start")
        self.assertEqual(len(g.requests), n0, "the first tap only asks")
        self.assertIn("4 requests", page.inner_text("#sr-status"))
        page.click("#sr-start")
        page.wait_for_function("document.getElementById('sr-status').textContent.startsWith('Done')", timeout=30000)
        gcs = [r[2]["generationConfig"] for r in g.requests[n0:]]
        self.assertEqual(len(gcs), 4)
        self.assertEqual(sorted((c["thinkingConfig"]["thinkingLevel"], c["temperature"]) for c in gcs), [("high", 1), ("high", 2), ("low", 1), ("low", 2)])
        for c in gcs:
            self.assertNotIn("topK", c, "locked parameter is never sent, even when typed")
            self.assertEqual(c["maxOutputTokens"], 40)
        for r in g.requests[n0:]:
            self.assertEqual(len(r[2]["contents"]), 1)
        self.assertNotIn("top_k", page.evaluate("HeinzDashboard.srMeta.axes"), "a locked parameter is not part of the matrix")
        txt = page.evaluate("HeinzDashboard.srExportParts().join('\\n')")
        self.assertNotIn("AIza", txt)
        self.assertIn("thinkingLevel", txt)
        # online off: no request
        n1 = len(g.requests)
        page.evaluate("var c=document.getElementById('online-on'); c.checked=false; c.dispatchEvent(new Event('change', {bubbles: true}))")
        self.assertEqual(len(g.requests), n1)

    def test_native_google_length_cut_and_error_are_reported_and_online_off_sends_nothing(self):
        page, g = self.gemini_page(chunks=("Ye",), finish="MAX_TOKENS")
        page.fill("#query", "Hi"); page.click("#send-btn")
        page.wait_for_function("document.querySelector('.msg-assistant') && document.querySelector('.msg-assistant').innerText.includes('cut off')")
        self.assertIn("finish length", self.proto(page))
        g.status = 400
        self.send(page, "again")
        self.assertIn("HTTP 400", page.inner_text(".msg-assistant:last-of-type"))
        self.assertNotIn("AIza", self.proto(page))
        # online off: nothing is requested any more
        n = len(g.requests)
        page.evaluate("var c=document.getElementById('online-on'); c.checked=false; c.dispatchEvent(new Event('change', {bubbles: true}))")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.provider"), "ollama")
        code = page.evaluate("""async () => { try { await HeinzProviders.chat('google', {model:'x', messages:[{role:'user',content:'hi'}]}); return 'sent'; } catch (e) { return e.code; } }""")
        self.assertEqual(code, "ONLINE_BLOCKED")
        self.assertEqual(len(g.requests), n)

    def test_native_google_cells_differ_from_compatible_route_and_penalties_stay_blocked_on_gemini_3(self):
        page, g = self.gemini_page()
        self.assertEqual(page.evaluate("HeinzCaps.engineFor('google', 'https://generativelanguage.googleapis.com/v1beta')"), "google")
        self.assertEqual(page.evaluate("HeinzCaps.engineFor('custom', 'https://generativelanguage.googleapis.com/v1beta/openai')"), "gemini-compat", "compatible route unchanged")
        self.assertEqual(page.evaluate("HeinzCaps.cell('google', 'https://generativelanguage.googleapis.com/v1beta', 'models/gemini-3.8-flash', 'frequency_penalty').state"), "error", "model rules are shared")
        self.assertEqual(page.evaluate("HeinzCaps.cell('google', 'https://generativelanguage.googleapis.com/v1beta', 'models/gemini-2.5-flash', 'frequency_penalty').state"), "unknown")
        self.assertEqual(page.evaluate("HeinzCaps.cell('google', 'https://generativelanguage.googleapis.com/v1beta', 'models/gemini-3.8-flash', 'top_k').state"), "off", "measured 11.11.2026")
        self.assertEqual(page.evaluate("document.getElementById('sc-topk').dataset.capState"), "off")
        self.assertTrue(page.evaluate("document.getElementById('sc-topk').classList.contains('cap-blocked')"))
        self.assertEqual(page.evaluate("document.getElementById('sc-ctx').dataset.capState"), "fixed")
        txt = None
        self.send(page, "Hi")
        txt = self.proto(page)
        self.assertIn("Last request (google, HTTP 200)", txt)
        self.assertIn('"generationConfig"', txt)
        self.assertIn("[1 contents]", txt)
        self.assertIn("[system]", txt)
        self.assertNotIn("Hi", txt.split("Last request")[1].split("Last response")[0])

    def test_model_list_only_newest_request_counts_and_shows_progress(self):
        # Handytest 10.11.2026: Modellliste mal 5, mal 15 Einträge – ein älterer, langsamerer Abruf überschrieb den neueren.
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("""() => {
            window.__res = [];
            HeinzProviders.models = () => new Promise(r => window.__res.push(r));
            HeinzDashboard.settings.provider = 'litert';
            window.__a = HeinzDashboard.loadModels();
            window.__b = HeinzDashboard.loadModels();
        }""")
        self.assertIn("Loading", page.text_content("#eng-status"))
        page.evaluate("window.__res[1](['n1','n2','n3'])")      # newer request answers first
        page.evaluate("window.__res[0](['old'])")               # older, slower request answers last
        page.evaluate("Promise.all([window.__a, window.__b])")
        self.assertEqual(page.evaluate("HeinzDashboard.MODELS"), ["n1", "n2", "n3"])
        self.assertIn("3", page.text_content("#eng-status"))

    def test_copy_whole_chat_labels_follow_language(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Hi")
        self.capture_copy(page, "__copied")
        page.click("button[data-click='copyWholeChat']")
        self.assertTrue(page.evaluate("window.__copied").startswith("You:\nHi"))
        page.click("#lang-btn")
        page.click("button[data-click='copyWholeChat']")
        self.assertTrue(page.evaluate("window.__copied").startswith("Du:\nHi"))

    def test_tap_outside_closes_menu_values_stay_and_reload_keeps_chat(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Hi")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        self.assertTrue(page.evaluate("document.getElementById('menu-sheet').classList.contains('open')"))
        page.evaluate("var e=document.getElementById('param-threads'); e.value=3; e.dispatchEvent(new Event('input', {bubbles: true}))")
        # tap on the dimmed area next to the sheet: the menu closes, the setting is already applied
        page.mouse.click(60, 400)
        page.wait_for_function("!document.getElementById('menu-sheet').classList.contains('open')")
        self.send(page, "Again")
        self.assertEqual(self.ollama.requests[-1]["options"]["num_thread"], 3)
        # taps inside the sheet do not close it
        page.click(".burger-btn")
        page.click("#sh-title")
        self.assertTrue(page.evaluate("document.getElementById('menu-sheet').classList.contains('open')"))
        # reload entry: chat and thread setting survive
        page.click("#q-reload")
        page.wait_for_selector(".msg-assistant")
        self.assertEqual(page.locator(".msg-user").count(), 2)
        self.assertEqual(page.input_value("#param-threads"), "3")
        self.assertEqual(self.errors, [])

    def test_new_chat_button_and_copy_button_sit_in_the_chat_bar(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Hi")
        self.assertEqual(page.locator("button[data-click='newChat'] svg").count(), 1, "line icon, not an emoji")
        bar = page.locator(".bar").bounding_box()
        box = page.locator("#chat-container").bounding_box()
        for sel in (".chat-copy", ".new-btn", "#chats-open"):
            b = page.locator(sel).bounding_box()
            self.assertLessEqual(b["y"] + b["height"], box["y"] + 1, sel + " sits above the chat window")
            self.assertGreaterEqual(b["y"], bar["y"] - 1)
        self.assertEqual(page.inner_text("#chat-title"), "Hi", "chat bar shows the title of the chat")
        self.assertEqual(page.locator("button[data-click='copyWholeChat']").count(), 1)
        page.click("button[data-click='newChat']")
        self.assertEqual(page.locator(".msg-user").count(), 0)
        self.assertEqual(len(page.evaluate("HeinzStore.get('heinz_chats', null)")), 1, "old chat is saved in the list")
        self.assertEqual(page.inner_text("#dash-start"), "0.0")
        self.assertEqual(page.inner_text("#chats-count"), "1", "counter on the chats button")

    def test_model_chip_is_a_pixel_display_with_token_pulse(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.assertGreater(page.evaluate("document.querySelector('#chip-led').width"), 150)
        self.assertGreater(page.evaluate("HeinzDashboard.chipPx.buf.filter(Boolean).length"), 80, "mode, engine and model are drawn")
        self.assertEqual(page.inner_text("#chip-model"), "gemma2:2b")
        self.send(page, "Hi there")
        self.assertGreater(page.evaluate("HeinzDashboard.pulse.e"), -1)
        self.assertEqual(self.errors, [])

    def test_speed_test_runs_threads_cold_and_warm_and_copies_table(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.menu(page, "speed")
        page.evaluate("var e=document.getElementById('param-threads'); e.value=3; e.dispatchEvent(new Event('input', {bubbles: true}))")
        page.evaluate("document.querySelectorAll('#st-threads input').forEach(i => i.checked = ['2','4'].includes(i.value))")
        page.uncheck("#st-termux")
        page.click("#st-start")
        self.assertEqual(page.locator("#st-bars .st-card").count(), 2, "cards for all planned thread counts exist from the start")
        self.assertEqual(page.locator("#st-bars .st-bar").count(), 4)
        page.wait_for_selector("#st-bars .st-bar.act, #st-bars .st-bar.done", timeout=10000)
        page.wait_for_function("document.getElementById('st-status').textContent.startsWith('Done')", timeout=20000)
        self.assertEqual(page.locator("#st-bars .st-bar.done").count(), 4)
        self.assertEqual(page.evaluate("document.getElementById('st-prog-i').style.width"), "100%")
        rows = page.eval_on_selector_all("#st-table tr:not(:first-child)", "trs => trs.map(t => Array.from(t.cells).map(c => c.textContent))")
        self.assertEqual([r[:2] for r in rows], [["2", "1"], ["2", "2"], ["4", "1"], ["4", "2"]])
        self.assertEqual(rows[0][2], "5.0", "run 1 after unload shows the load time")
        self.assertEqual(rows[1][2], "0.1", "run 2 is warm")
        self.assertEqual(rows[0][4:6], ["0.5", "50.0"], "run 1: prompt seconds and prompt speed")
        self.assertEqual(rows[1][4:6], ["0.5", "–"], "run 2: prompt speed is not shown (cached prefix would inflate it)")
        self.assertEqual(rows[1][6], "5.0", "2 threads = 5 tokens/s in the simulation")
        self.assertEqual(rows[3][6], "10.0")
        self.assertEqual(page.inner_text("#st-best"), "Best: 4 threads (10.0 tokens/s)")
        self.assertEqual(len(self.ollama.unloads), 2, "model unloaded before each thread value")
        self.assertTrue(all(u["keep_alive"] == 0 for u in self.ollama.unloads))
        reqs = [r for r in self.ollama.requests if r.get("stream") is False]
        self.assertEqual([r["options"]["num_thread"] for r in reqs], [2, 2, 4, 4])
        for r in reqs:
            self.assertEqual((r["options"]["temperature"], r["options"]["num_predict"], r["options"]["seed"]), (0, 32, 1))
            self.assertEqual([m["role"] for m in r["messages"]], ["user"])
        self.assertNotEqual(reqs[0]["messages"][0]["content"], reqs[1]["messages"][0]["content"], "random tag defeats the prompt cache")
        self.capture_copy(page, "__copied")
        page.click("#st-copy")
        text = page.evaluate("window.__copied")
        self.assertTrue(text.startswith("Heinz UI speed test |"))
        self.assertIn("Termux hidden", text)
        self.assertIn("4 | 2 | 0.1 | 25 | 0.5 | - | 10.0", text)
        self.assertIn("Best: 4 threads (10.0 tokens/s)", text)
        # take over the best value for the tested model
        self.assertEqual(page.input_value("#param-threads"), "3")
        page.click("#st-apply")
        self.assertEqual(page.input_value("#param-threads"), "4")
        self.assertEqual(json.loads(page.evaluate("localStorage.getItem('heinz_settings')"))["threads"]["gemma2:2b"], 4)
        # last result is restored after a reload
        page.reload()
        self.assertEqual(page.locator("#st-table tr").count(), 5)
        self.assertGreaterEqual(page.locator("#st-bars .st-card").count(), 1)
        self.assertGreaterEqual(page.locator("#st-bars .st-bar").count(), 2)
        self.assertEqual(self.errors, [])

    def test_speed_test_needs_a_thread_value_and_can_be_stopped(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.menu(page, "speed")
        page.evaluate("document.querySelectorAll('#st-threads input').forEach(i => i.checked = false)")
        page.click("#st-start")
        self.assertIn("at least one", page.inner_text("#st-status"))
        self.assertEqual(len(self.ollama.requests), 0)

    def test_update_button_reports_states_and_reloads_after_update(self):
        page = self.new_page()
        calls = []
        answers = [
            (200, {"ok": True, "changed": False, "files": [], "restarting": False, "from": "abc1234", "to": "abc1234"}),
            (409, {"ok": False, "error": "git pull failed", "output": "Could not resolve host"}),
            (200, {"ok": True, "changed": True, "files": ["dashboard.html"], "restarting": False, "from": "abc1234", "to": "def5678"}),
        ]
        def handle(route):
            calls.append((route.request.method, route.request.headers.get("x-heinz")))
            code, body = answers[len(calls) - 1]
            route.fulfill(status=code, content_type="application/json", body=json.dumps(body))
        page.route("**/api/update", handle)
        page.route("**/api/ping", lambda route: route.fulfill(status=200, content_type="application/json",
                   body=json.dumps({"ok": True, "version": "1", "app": {"version": "1.0", "commit": "abc1234", "date": "2026-11-09"}})))
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Hi")
        self.menu(page, "update")
        page.wait_for_function("document.getElementById('upd-ver').textContent.includes('abc1234')")
        self.assertEqual(page.inner_text("#upd-ver"), "v1.0 · abc1234 · 2026-11-09", "pill shows version, commit and date")
        self.assertIn("abc1234", page.text_content("#menu-ver"), "version is also the subtitle of the menu entry")
        page.click("#upd-btn")
        page.wait_for_function("document.getElementById('upd-status').textContent.includes('up to date')")
        self.assertIn("(abc1234)", page.inner_text("#upd-status"))
        self.assertEqual(page.evaluate("HeinzDashboard.updState.mode"), "current")
        page.click("#sh-back")
        page.click("#menu-sheet [data-go=update]")
        self.assertEqual(page.evaluate("HeinzDashboard.updState.mode"), "idle", "reopening the entry shows the version, not the old result")
        page.click("#upd-btn")
        page.wait_for_function("document.getElementById('upd-status').textContent.includes('Could not resolve host')")
        page.wait_for_function("HeinzDashboard.updState.mode === 'idle'", timeout=8000)   # the result fades back to the version
        self.assertFalse(page.is_disabled("#upd-btn"), "button usable again after an error")
        with page.expect_navigation():
            page.click("#upd-btn")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)   # the page builds itself after loading its data
        self.assertEqual(calls, [("POST", "1")] * 3)
        self.assertEqual(page.locator(".msg-user").count(), 1, "chat survives the reload")
        self.assertEqual(self.errors, [])

    def test_pull_to_refresh_is_disabled(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.assertEqual(page.evaluate("getComputedStyle(document.body).overscrollBehaviorY"), "none")
        self.assertEqual(page.evaluate("getComputedStyle(document.documentElement).overscrollBehaviorY"), "none")

    # ---- Design-Strang: neues Layout, Themes, Bausteine ----
    def test_header_has_ring_model_chip_language_toggle_and_burger_in_one_row(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        boxes = {k: page.locator(sel).bounding_box() for k, sel in
                 (("ring", "#status-dot"), ("chip", "#model-chip"), ("lang", "#lang-btn"), ("burger", ".burger-btn"))}
        ys = [b["y"] + b["height"] / 2 for b in boxes.values()]
        self.assertLess(max(ys) - min(ys), 12, "one row")
        self.assertGreaterEqual(boxes["ring"]["width"], 50, "big round status ring")
        for b in boxes.values():
            self.assertLessEqual(b["x"] + b["width"], VIEWPORT["width"], "nothing is cut off at the right edge")
        self.assertIn("OLLAMA", page.inner_text("#chip-engine").upper())
        self.assertEqual(page.inner_text("#chip-model"), "gemma2:2b")
        self.assertEqual(page.get_attribute("#ring-logo", "aria-label"), "Heinz UI")
        self.assertEqual(self.errors, [])

    def test_model_picker_lists_models_without_emoji_and_selects(self):
        page = self.new_page(tags=("qwen2.5:3b", "heinz-fakt:latest", "gemma2:2b"))
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#model-chip")
        self.assertTrue(page.is_visible("#model-sheet"))
        rows = page.eval_on_selector_all("#model-list .mrow", "els => els.map(e => e.dataset.model)")
        self.assertEqual(sorted(rows), ["gemma2:2b", "heinz-fakt:latest", "qwen2.5:3b"])
        self.assertNotIn("🧠", page.inner_text("#model-sheet"))
        self.assertNotIn("🧠", page.eval_on_selector_all("#model-select option", "els => els.map(e => e.textContent).join()"))
        self.assertEqual(page.locator("#model-list .mrow.on").count(), 1, "the current model is marked")
        self.assertEqual(page.inner_text("#model-sheet .mrow.on b"), "qwen2.5")   # the person's model (gemma4-e4b) is not an Ollama model: the first installed one is shown
        page.click('#model-list [data-model="qwen2.5:3b"]')
        self.assertFalse(page.evaluate("document.getElementById('model-sheet').classList.contains('open')"), "sheet closes after the choice")
        self.assertEqual(page.inner_text("#chip-model"), "qwen2.5:3b")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.model"), "qwen2.5:3b")

    def test_model_list_with_many_models_has_search_recent_favorites_and_a_collapsed_rest(self):
        names = ["m%02d:3b" % i for i in range(12)]
        page = self.new_page(tags=tuple(names))
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 12")
        page.click("#model-chip")
        self.assertTrue(page.is_visible("#model-search"))
        heads = page.eval_on_selector_all("#model-list .caps", "els => els.map(e => e.textContent)")
        self.assertEqual(heads, ["Recently used"], "the current model is the first recent one")
        self.assertEqual(page.locator("#model-list .mrow").count(), 1, "the rest is collapsed")
        self.assertIn("Other models (11)", page.inner_text("#model-rest-toggle"))
        page.click("#model-rest-toggle")
        self.assertEqual(page.locator("#model-list .mrow").count(), 12)
        self.assertEqual(len(set(page.eval_on_selector_all("#model-list .mrow", "els => els.map(e => e.dataset.model)"))), 12, "every model appears once")
        page.click('#model-list .mwrap:has([data-model="m07:3b"]) .mstar')
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_model_fav', {}).ollama"), ["m07:3b"])
        heads = page.eval_on_selector_all("#model-list .caps", "els => els.map(e => e.textContent)")
        self.assertEqual(heads, ["Recently used", "Favorites"])
        page.fill("#model-search", "m1")
        self.assertEqual(page.eval_on_selector_all("#model-list .mrow", "els => els.map(e => e.dataset.model)"), ["m10:3b", "m11:3b"], "search: a flat list of hits")
        page.click('#model-list [data-model="m11:3b"]')
        self.assertEqual(page.evaluate("HeinzStore.get('heinz_model_recent', {}).ollama[0]"), "m11:3b")
        page.click("#model-chip"); page.fill("#model-search", "")
        self.assertEqual(page.eval_on_selector_all("#model-list .mrow", "els => els.map(e => e.dataset.model)")[0], "m11:3b")

    def test_metric_chips_stay_on_one_line_and_prompt_grows(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Hi")
        tops = page.eval_on_selector_all("#dashboard .m:not([hidden])", "els => els.map(e => Math.round(e.getBoundingClientRect().top))")
        self.assertEqual(len(tops), 4)
        self.assertEqual(len(set(tops)), 1, "four chips on one line")
        ws = page.eval_on_selector_all("#dashboard .m:not([hidden])", "els => els.map(e => e.scrollWidth <= e.clientWidth)")
        self.assertTrue(all(ws), "no text overflows its chip")
        h1 = page.locator("#query").bounding_box()["height"]
        page.fill("#query", "\n".join(["line %d" % i for i in range(30)]))
        h2 = page.locator("#query").bounding_box()["height"]
        self.assertGreater(h2, h1 + 40, "the prompt field grows while typing")
        self.assertLessEqual(h2, VIEWPORT["height"] * 0.4 + 2, "... up to 40 percent of the screen")
        self.assertGreater(page.evaluate("document.getElementById('query').scrollHeight"), h2 - 1, "then it scrolls inside")
        page.click("#prompt-wrap .xp")
        self.assertTrue(page.evaluate("document.getElementById('prompt-wrap').classList.contains('full')"))
        self.assertGreater(page.locator("#query").bounding_box()["height"], VIEWPORT["height"] * 0.6, "full screen editor")
        page.click("#prompt-wrap .xp")
        self.assertFalse(page.evaluate("document.getElementById('prompt-wrap').classList.contains('full')"))

    def test_context_card_sits_below_the_prompt_and_only_exists_in_modes_with_context(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.assertTrue(page.is_visible("#context-wrapper"), "Heinz has an optional context")
        page.click("#mode-bar [data-mode=wilson]")
        self.assertFalse(page.is_visible("#context-wrapper"), "Wilson has no context")
        page.click("#mode-bar [data-mode=audit]")
        self.assertTrue(page.is_visible("#context-wrapper"))
        q, c = page.locator("#query").bounding_box(), page.locator("#context").bounding_box()
        self.assertGreater(c["y"], q["y"] + q["height"], "context below the prompt, never above")
        self.assertIn("REQUIRED", page.inner_text("#ctx-label").upper())
        page.fill("#context", "abc")
        self.assertIn("3", page.inner_text("#ctx-count"))
        page.click("#context-wrapper .ctx-h button")
        self.assertTrue(page.evaluate("document.getElementById('context-wrapper').classList.contains('full')"))
        page.click("#context-wrapper .ctx-h button")
        page.click("#mode-bar [data-mode=code]")
        self.assertIn("OPTIONAL", page.inner_text("#ctx-label").upper())
        # empty required context: warning instead of sending
        page.click("#mode-bar [data-mode=audit]")
        page.fill("#context", ""); page.fill("#query", "Check")
        page.click("#send-btn")
        self.assertEqual(len(self.ollama.requests), 0)
        self.assertTrue(page.evaluate("document.getElementById('context').classList.contains('req-warn')"))

    def test_mode_colour_is_the_one_accent_of_the_page(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        acc = lambda: page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--acc').trim()")
        self.assertEqual(acc(), "#e91e63", "the app starts on Heinz")
        page.click("#mode-bar [data-mode=wilson]")
        self.assertEqual(acc(), "#00acc1")
        page.click("#mode-bar [data-mode=creative]")
        self.assertEqual(acc(), "#b184ec")
        self.assertEqual(page.evaluate("getComputedStyle(document.getElementById('send-btn')).backgroundColor"), "rgb(177, 132, 236)")
        page.click("#mode-bar [data-mode=audit]")
        self.assertEqual(page.evaluate("getComputedStyle(document.getElementById('send-btn')).color"), "rgb(28, 26, 20)", "dark arrow on the sand-gold audit button")

    def test_theme_light_dark_auto_persists_and_menu_shows_it(self):
        ctx = self.browser.new_context(viewport=VIEWPORT, color_scheme="dark")
        page = ctx.new_page()
        self.addCleanup(ctx.close)
        self.errors = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        FakeOllama(page)
        page.route("**/127.0.0.1:9379/**", lambda route: route.abort())
        page.goto(self.srv.base + "/dashboard.html")
        bg = lambda: page.evaluate("getComputedStyle(document.body).backgroundColor")
        self.assertEqual(page.evaluate("document.documentElement.dataset.theme"), "auto")
        self.assertEqual(bg(), "rgb(0, 0, 0)", "auto follows the system: dark here")
        self.menu(page, "look")
        page.click("#th-lt")
        self.assertEqual(page.evaluate("document.documentElement.dataset.theme"), "lt")
        self.assertEqual(bg(), "rgb(244, 246, 248)")
        self.assertEqual(json.loads(page.evaluate("localStorage.getItem('heinz_settings')"))["theme"], "lt")
        self.assertTrue(page.evaluate("document.getElementById('th-lt').classList.contains('sel-on')"))
        page.reload()
        self.assertEqual(bg(), "rgb(244, 246, 248)", "theme survives a reload")
        page.goto(self.srv.base + "/")
        page.wait_for_selector("a.row[data-tool]")
        self.assertEqual(page.evaluate("document.documentElement.dataset.theme"), "lt", "the hub uses the same theme")
        page.evaluate("Heinz.setTheme('dk')")
        self.assertEqual(bg(), "rgb(0, 0, 0)")
        page.evaluate("Heinz.setTheme('auto')")
        self.assertEqual(self.errors, [])

    def test_auto_theme_follows_system_light(self):
        ctx = self.browser.new_context(viewport=VIEWPORT, color_scheme="light")
        page = ctx.new_page()
        self.addCleanup(ctx.close)
        FakeOllama(page)
        page.goto(self.srv.base + "/dashboard.html")
        self.assertEqual(page.evaluate("getComputedStyle(document.body).backgroundColor"), "rgb(244, 246, 248)")
        self.assertEqual(page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--ol').trim()"), "transparent", "light: no outlines on controls")

    def test_menu_pages_back_arrow_and_groups(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.click(".burger-btn")
        self.assertEqual(page.inner_text("#sh-title"), "Model & person", "the gear opens the model and person page directly")
        self.assertFalse(page.is_visible("#sh-back"))
        self.assertTrue(page.locator("#param-temp").count() == 1)
        self.assertEqual(page.locator("#fast-mode, #preload-on").count(), 2)
        page.keyboard.press("Escape")
        # die vier übrigen Seiten liegen in der Seitenleiste und öffnen dasselbe Blatt auf ihrer Seite; Zurück schließt das Blatt
        for pid, title in (("cfgs", "Configurations"), ("perf", "Performance"), ("conn", "Connection & privacy"), ("app", "App")):
            page.click(".sl-kragen"); page.wait_for_selector(".sl-leiste.open")
            self.assertNotEqual(page.inner_text(".sl-punkt[data-id=%s] small" % pid).strip(), "", "state line of " + pid)
            page.click(".sl-punkt[data-id=%s] .sl-zeile" % pid)
            page.wait_for_selector("#menu-sheet.open")
            self.assertEqual(page.inner_text("#sh-title"), title)
            if pid == "conn":
                page.click("#menu-sheet [data-go=engine]")
                self.assertEqual(page.inner_text("#sh-title"), "Engine")
                page.click("#sh-back")
                self.assertEqual(page.inner_text("#sh-title"), "Connection & privacy", "one level up")
            page.click("#sh-back")
            page.wait_for_function("() => !document.getElementById('menu-sheet').classList.contains('open')")
        page.click("#lang-btn")
        page.click(".burger-btn")
        self.assertEqual(page.inner_text("#sh-title"), "Modell & Person", "menu follows the language")

    def test_language_switch_stays_in_the_chat_header_and_retries_in_the_other_language(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Hallo")
        page.click("#lang-btn")
        self.assertTrue(page.is_visible("#lang-btn"))
        self.send(page, "Hallo")
        self.assertIn('start your reply with "Digger,"', self.ollama.requests[-1]["messages"][0]["content"])
        page.click("#lang-btn")
        self.send(page, "Hello there, how are you?")
        self.assertIn('start your reply with "Dude,"', self.ollama.requests[-1]["messages"][0]["content"])

    def test_chat_drawer_opens_from_the_left_filters_and_deletes(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Alpha question")
        page.click("button[data-click='newChat']")
        self.send(page, "Beta question")
        page.click("button[data-click='newChat']")
        page.click("#chats-open")
        self.assertLess(page.locator("#drawer").bounding_box()["x"], 1, "drawer comes in from the left edge")
        self.assertEqual(page.locator("#saved-list .saved-item").count(), 2)
        page.fill("#chat-search", "beta")
        self.assertEqual(page.locator("#saved-list .saved-item").count(), 1)
        page.fill("#chat-search", "")
        page.click("#saved-list .saved-item >> nth=0 >> .more")
        self.assertNotIn("0, 0, 0, 0", page.eval_on_selector("#saved-list .saved-item >> nth=0", "e => getComputedStyle(e).backgroundColor"), "the row being edited is highlighted like a selected one")
        page.click("#saved-list .saved-item >> nth=0 >> .del")
        self.assertEqual(page.locator("#saved-list .saved-item").count(), 1)
        self.assertEqual(len(page.evaluate("HeinzStore.get('heinz_chats', null)")), 1)
        page.mouse.click(400, 300)   # scrim
        self.assertFalse(page.evaluate("document.getElementById('drawer').classList.contains('open')"))

    def test_read_chip_speaks_with_the_own_default_voice(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Hi")
        sent, asked = own_voice(page), []
        page.on("dialog", lambda d: (asked.append(d.message), d.accept()))
        page.click(".msg-read")
        page.wait_for_selector(".msg-ai")                              # als KI-Stimme gekennzeichnet
        page.wait_for_function("!document.querySelector('.msg-ai')", timeout=10000)
        self.assertEqual((len(sent), len(asked)), (1, 1))
        self.assertIn("OpenRouter", asked[0])
        self.assertIn("i-volume", page.get_attribute(".msg-read use", "href"))
        self.assertEqual(self.errors, [])
        self.external.clear()

    def test_chat_has_a_read_chip_under_the_last_answer_with_the_own_voice(self):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        sent, asked = own_voice(page), []
        page.on("dialog", lambda d: (asked.append(d.message), d.accept()))
        for text in ("Hi", "Und noch eine Frage"):
            page.fill("#q", text); page.click("#send")
            page.wait_for_function("(n) => document.querySelectorAll('#log [data-cp]').length >= n && document.querySelector('#log [data-vl]') && !document.querySelector('#log .cur')", arg=1 if text == "Hi" else 2)
        self.assertEqual(page.locator("#log [data-vl]").count(), 1, "nur unter der letzten Antwort")
        page.click("#log [data-vl]")
        page.wait_for_selector("#log .vl-ai")
        page.wait_for_function("!document.querySelector('#log .vl-ai')", timeout=10000)
        self.assertEqual((len(sent), len(asked)), (1, 1))
        self.assertIn("i-volume", page.get_attribute("#log [data-vl] use", "href"))
        self.assertEqual(self.errors, [])
        self.external.clear()

    def test_read_aloud_button_turns_into_stop_reading(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Hi")
        self.assertIn("i-volume", page.get_attribute(".msg-read use", "href"))
        page.evaluate("HeinzDashboard.updateReadBtn(true)")
        self.assertIn("i-stop", page.get_attribute(".msg-read use", "href"))
        page.evaluate("HeinzDashboard.updateReadBtn(false)")
        self.assertIn("i-volume", page.get_attribute(".msg-read use", "href"))
        page.evaluate("HeinzDashboard.setGenerating(true)")
        self.assertFalse(page.is_visible(".msg-assistant:last-child .msg-acts"), "actions appear only when the output is finished")
        self.assertIn("i-stop", page.get_attribute("#send-btn use", "href"), "stop replaces send while answering")
        page.evaluate("HeinzDashboard.setGenerating(false)")
        self.assertIn("i-send", page.get_attribute("#send-btn use", "href"))

    def test_every_symbol_used_exists_in_the_sprite_and_no_emoji_icons_remain(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        self.send(page, "Hi")
        page.click("#chats-open"); page.keyboard.press("Escape")
        page.click("#model-chip"); page.keyboard.press("Escape")
        sprite = page.evaluate("fetch('lib/icons.svg').then(r => r.text())")
        import re
        have = set(re.findall(r'<symbol id="(i-[a-z0-9-]+)"', sprite))
        self.assertGreaterEqual(len(have), 40)
        used = set(h.split("#")[1] for h in page.eval_on_selector_all("use", "els => els.map(e => e.getAttribute('href'))"))
        self.assertTrue(used, "page uses symbols")
        self.assertEqual(used - have, set(), "every used symbol is drawn in lib/icons.svg")
        text = page.evaluate("document.body.innerText")
        for e in "🧠🏕🕵📄👨🎨⚙🔊🛑📋✅🎤💬💾🗑⏱":
            self.assertNotIn(e, text)

    def test_short_viewport_with_keyboard_gives_the_space_to_the_chat(self):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 400})
        page = ctx.new_page()
        self.addCleanup(ctx.close)
        FakeOllama(page)
        page.goto(self.srv.base + "/dashboard.html")
        page.click("#mode-bar [data-mode=audit]")
        page.focus("#query")
        page.wait_for_function("document.body.classList.contains('kbd')")
        self.assertFalse(page.is_visible("#mode-bar"))
        self.assertFalse(page.is_visible("#context-wrapper"))
        self.assertTrue(page.is_visible("#query"))
        page.wait_for_timeout(400)
        self.assertEqual(page.evaluate("document.querySelector('.top').getBoundingClientRect().height"), 0, "header slides away while typing")
        page.evaluate("document.activeElement.blur()")
        page.wait_for_function("!document.body.classList.contains('kbd')")
        self.assertTrue(page.is_visible("#mode-bar"))
        page.wait_for_timeout(400)
        self.assertGreater(page.evaluate("document.querySelector('.top').getBoundingClientRect().height"), 50, "header returns")

    def test_context_field_is_one_line_until_focused_and_telemetry_labels(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.click("#mode-bar [data-mode=audit]")
        h0 = page.evaluate("document.getElementById('context').getBoundingClientRect().height")
        self.assertLessEqual(h0, 28)
        page.focus("#context")
        page.wait_for_timeout(300)
        self.assertGreater(page.evaluate("document.getElementById('context').getBoundingClientRect().height"), 40)
        self.assertEqual(page.inner_text("#dashboard .m1 i"), "In")
        self.assertEqual(page.inner_text("#dashboard .m2 i"), "Out")

    def test_telemetry_colours_follow_performance_thresholds(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("document.getElementById('dash-speed').textContent='22.0'; document.getElementById('dash-start').textContent='12.0'; HeinzDashboard.perfColors()")
        self.assertEqual(page.evaluate("document.getElementById('dash-speed').style.color"), "var(--green)")
        self.assertEqual(page.evaluate("document.getElementById('dash-start').style.color"), "var(--orange)")
        page.evaluate("document.getElementById('dash-speed').textContent='3.0'; HeinzDashboard.perfColors()")
        self.assertEqual(page.evaluate("document.getElementById('dash-speed').style.color"), "var(--orange)")

    def test_hub_areas_switch_and_persist(self):
        page = self.new_page()
        page.goto(self.srv.base + "/")
        page.wait_for_selector("#main a[data-tool]")
        self.assertEqual(page.locator("#ring svg").count(), 1)
        self.assertIn("AIUI", page.inner_text(".top .ttl b"))
        ids = page.eval_on_selector_all("#main a[data-tool]", "els => els.map(e => e.dataset.tool)")
        self.assertEqual(ids, ["chat", "dashboard", "vitals"])
        page.click("[data-area=tools]")
        ids = page.eval_on_selector_all("#main a.app[data-tool]", "els => els.map(e => e.dataset.tool)")
        self.assertEqual(set(ids), {"convert2", "docheinz", "wikiheinz", "buchfrage", "filter", "rezeptblock", "studio", "avprompt", "inciheinz", "picco", "companion", "szenenwerkstatt", "hoerspiel", "mischpult", "tonband", "satzkasten", "logbuch"})
        self.assertEqual(page.eval_on_selector_all("#main .pager .grid", "els => els.map(e => e.children.length)"), [12, 5])   # zweite Seite ab der 13. Kachel (29.12.2026)
        page.click(".dots [data-seite='1']")
        page.wait_for_function("document.querySelector('.dots [data-seite=\\'1\\']').classList.contains('on')")
        self.assertEqual(len(ids), 17)   # Sheet und Einlesen (Entwickler 10.12.2026) ausgeblendet; die Musik-Apps sind aus main entfernt (10.12.2026)
        page.click("[data-area=setup]")
        ids = page.eval_on_selector_all("#main a.row[data-tool]", "els => els.map(e => e.dataset.tool)")
        self.assertEqual(ids[:3], ["setup", "configs", "models"])
        page.click("[data-area=tools]")
        page.reload()
        page.wait_for_selector("a.app[data-tool]")
        self.assertEqual(page.get_attribute("[data-area=tools]", "class"), "on")
        self.assertEqual(page.locator("#main a.app[data-tool=picco]").count(), 1)
        self.assertEqual(self.errors, [])

    def test_hub_opens_convert2_from_the_tools_area(self):
        page = self.new_page()
        page.goto(self.srv.base + "/")
        page.wait_for_selector("#main a[data-tool]")
        page.click("[data-area=tools]")
        page.click("#main a.app[data-tool=convert2]")
        page.wait_for_url("**/tools/convert2/index.html")
        page.wait_for_selector("html[data-c2=ready]")
        self.assertEqual(self.errors, [])

    def test_hub_opens_docheinz_from_the_tools_area(self):
        page = self.new_page()
        page.goto(self.srv.base + "/")
        page.wait_for_selector("#main a[data-tool]")
        page.click("[data-area=tools]")
        page.click("#main a.app[data-tool=docheinz]")
        page.wait_for_url("**/tools/docheinz/index.html")
        page.wait_for_selector("html[data-dh=ready]")
        self.assertEqual(self.errors, [])

    def test_hub_theme_button_cycles(self):
        page = self.new_page()
        page.goto(self.srv.base + "/")
        page.click("#theme")
        self.assertEqual(page.get_attribute("html", "data-theme"), "dk")
        page.click("#theme")
        self.assertEqual(page.get_attribute("html", "data-theme"), "lt")

    def test_language_toggle_switches_hub_and_persists(self):
        page = self.new_page()
        page.goto(self.srv.base + "/")
        page.wait_for_selector("#main a[data-tool]")
        page.click("#lang-btn")
        self.assertIn("Einrichten", page.inner_text("#areas"))
        self.assertEqual(json.loads(page.evaluate("localStorage.getItem('heinz_settings')"))["lang"], "de")
        page.goto(self.srv.base + "/tools/filter/index.html")
        page.wait_for_function("document.getElementById('sec-in') && document.getElementById('sec-in').textContent.trim().length > 0")   # the page builds itself after load (flaky under load without this)
        self.assertIn("EINGABE", page.inner_text("#sec-in").upper(), "the language set in the hub carries over to Filter")
        self.assertIn("Einfügen", page.inner_text("#sec-in"))

    def test_models_page_lists_ollama_models(self):
        # was a placeholder; the full page tests live in tests/test_modelle.py
        page = self.new_page()
        page.route("**/localhost:11434/**", lambda route: route.fulfill(status=200, content_type="application/json", body='{"models":[{"name":"gemma2:2b"}]}'))
        page.goto(self.srv.base + "/tools/models/index.html")
        page.wait_for_function("document.querySelector('#mod-a') && document.querySelector('#mod-a').textContent.includes('gemma2:2b')")
        self.assertEqual(self.errors, [])

    def test_no_element_with_the_hidden_attribute_is_visible_on_any_page_with_core_css(self):
        # a class that sets display (.notice: flex) overrides [hidden]: an empty band stayed visible under the header of the Chat (13.11.2026)
        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        shown = {}
        for url in PAGES:
            rel = "index.html" if url == "/" else url.lstrip("/")
            with open(os.path.join(root, rel), encoding="utf-8") as fh:
                if "core.css" not in fh.read():
                    continue
            page = self.new_page()
            page.route("**/localhost:11434/**", lambda route: route.abort())
            page.goto(self.srv.base + url)
            page.wait_for_timeout(700)
            bad = page.evaluate("Array.from(document.querySelectorAll('[hidden]')).filter(e => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0).map(e => (e.id || e.className || e.tagName))")
            if bad:
                shown[url] = bad
        self.assertEqual(shown, {})

    def test_design_page_blocks_symbols_theme_and_language(self):
        page = self.new_page()
        page.goto(self.srv.base + "/tools/design/index.html")
        page.wait_for_function("document.querySelectorAll('.icons .ic').length > 40")
        self.assertGreater(page.evaluate("document.querySelector('#pd2').width"), 300)
        page.click("[data-th=dk]")
        self.assertEqual(page.get_attribute("html", "data-theme"), "dk")
        page.click("[data-th=lt]")
        self.assertEqual(page.get_attribute("html", "data-theme"), "lt")
        page.click("#lang")
        self.assertIn("Katalog", page.inner_text("h1"))
        page.click("#open-sheet")
        self.assertTrue(page.locator("#sheet.open").count() == 1)
        page.click("#close-sheet")
        self.assertEqual(page.locator("#sheet.open").count(), 0)
        self.assertEqual(self.errors, [])
        self.assertEqual(self.external, [])

    # ---- design catalog (AIUIheinz-Menu, phase 0) ----
    def catalog(self, scheme="dark", lang="en"):
        ctx = self.browser.new_context(viewport=VIEWPORT, color_scheme=scheme)
        self.addCleanup(ctx.close)
        page = ctx.new_page()
        self.errors, self.external = [], []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        page.on("console", lambda m: self.errors.append(m.text) if m.type == "error" else None)
        page.on("request", lambda r: self.external.append(r.url) if not (r.url.startswith(self.srv.base) or r.url.startswith("data:")) else None)
        page.goto(self.srv.base + "/tools/design/index.html")
        if lang == "de":
            page.click("#lang")
        page.wait_for_function("document.querySelectorAll('.icons .ic').length > 40")
        return page

    def core_css(self):
        with open(os.path.join(ROOT, "lib", "core.css"), encoding="utf-8") as f:
            return f.read()

    def test_design_catalog_every_named_class_is_in_core_css_and_shown(self):
        page = self.catalog()
        classes = page.evaluate("[].concat.apply([], CATALOG.map(b => b.cls))")
        self.assertGreater(len(classes), 40)
        self.assertEqual(missing_classes(self.core_css(), sorted(set(classes))), [], "class named in the catalog but not in lib/core.css")
        absent = page.evaluate("Array.from(new Set([].concat.apply([], CATALOG.map(b => b.cls)))).filter(c => !document.querySelector('.' + c))")
        self.assertEqual(absent, [], "class named in the catalog but not shown in any example")
        self.assertEqual(page.evaluate("CATALOG.filter(b => !b.en[0] || !b.en[1] || !b.de[0] || !b.de[1] || !b.where).length"), 0, "every block needs EN, DE and a place of use")
        self.assertEqual(page.locator(".blk").count(), page.evaluate("CATALOG.length"))

    def test_catalog_check_detects_a_class_removed_from_core_css(self):
        css = self.core_css()
        self.assertEqual(missing_classes(css, ["seg2", "pill", "sw"]), [])
        broken = re.sub(r"\.seg2[^{]*\{[^}]*\}", "", css)
        self.assertEqual(missing_classes(broken, ["seg2", "pill", "sw"]), ["seg2"])
        self.assertEqual(missing_classes("/* .seg2 only in a comment */ .pill { }", ["seg2", "pill"]), ["seg2"])

    def test_design_catalog_symbols_exist_in_the_sprite_and_functions_exist(self):
        page = self.catalog()
        with open(os.path.join(ROOT, "lib", "icons.svg"), encoding="utf-8") as f:
            sprite = f.read()
        ids = set(re.findall(r'id="i-([a-z0-9-]+)"', sprite))
        used = page.evaluate("Array.from(new Set(CATALOG.map(b => b.h).join(' ').match(/\\{\\{i:[a-z0-9-]+\\}\\}/g).map(x => x.slice(4, -2))))")
        self.assertGreater(len(used), 5)
        self.assertEqual([u for u in used if u not in ids], [])
        shown = page.evaluate("Array.from(document.querySelectorAll('use')).map(u => u.getAttribute('href').split('#i-')[1])")
        self.assertEqual([u for u in shown if u not in ids], [])
        self.assertEqual(page.locator(".icons .ic").count(), len(ids), "the symbol list comes from the sprite")
        missing = page.evaluate("FUNCS.map(f => f.n).filter(n => typeof Heinz[n] === 'undefined')")
        self.assertEqual(missing, [], "function named in the catalog but missing in lib/core.js")

    def test_design_catalog_fits_the_phone_in_both_themes_and_languages(self):
        for scheme, lang in (("dark", "en"), ("light", "de")):
            page = self.catalog(scheme, lang)
            self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), 426, scheme + " " + lang)
            self.assertEqual(self.errors, [])
            self.assertEqual(self.external, [])
        self.assertIn("Katalog", page.inner_text("h1"))

    def test_catalog_bell_is_a_52_by_30_pill_with_a_44_px_tap_target_and_holds_99_plus(self):
        page = self.catalog()
        r = page.evaluate("""(() => { var b = document.querySelectorAll('#b-bell .bell'), o = [];
            b.forEach(e => { var q = e.getBoundingClientRect(); o.push([Math.round(q.width), Math.round(q.height), getComputedStyle(e, '::before').top]); });
            return o; })()""")
        self.assertEqual(len(r), 4)
        for w, h, top in r:
            self.assertEqual(h, 30); self.assertGreaterEqual(w, 52); self.assertLessEqual(w, 64)
            self.assertEqual(top, "-7px", "tap target reaches 44 px")
        self.assertTrue(page.evaluate("document.querySelector('#b-bell .bell.blinkt').getAnimations().length > 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches"))
        self.assertTrue(page.evaluate("!!document.querySelector('#b-bell .bell use[href$=\"#i-bell\"]')"))

    def test_catalog_copy_button_hands_over_markup_without_catalog_internals(self):
        page = self.catalog()
        page.evaluate("window.__c = null; Heinz.copy = function (t) { window.__c = t; return Promise.resolve(); }")
        page.click("#b-sw .cmd button")
        txt = page.evaluate("window.__c")
        self.assertIn('class="sw"', txt)
        self.assertNotIn("data-bind", txt)

    def test_core_helpers_switch_slider_and_setting_store_and_restore(self):
        page = self.catalog()
        sw = page.locator("#b-sw [data-bind-switch=demoA]")
        self.assertFalse(sw.is_checked())
        page.click("#b-sw label.sw:first-of-type")
        self.assertTrue(sw.is_checked())
        self.assertEqual(page.evaluate("localStorage.getItem('heinz.design.demoA')"), "true")
        page.reload()
        page.wait_for_selector("#b-sw [data-bind-switch=demoA]")
        self.assertTrue(page.locator("#b-sw [data-bind-switch=demoA]").is_checked())
        page.evaluate("document.querySelector('#b-slider input[type=range]').value = '1.5'; document.querySelector('#b-slider input[type=range]').dispatchEvent(new Event('input', {bubbles: true}))")
        self.assertEqual(page.inner_text("#b-slider output"), "1.5")
        page.evaluate("Heinz.setSetting('catalogProbe', 7)")
        self.assertEqual(page.evaluate("Heinz.setting('catalogProbe', 0)"), 7)
        self.assertEqual(page.evaluate("Heinz.setting('nothingHere', 'fb')"), "fb")
        self.assertEqual(page.evaluate("JSON.parse(localStorage.getItem('heinz_settings')).catalogProbe"), 7)
        self.assertEqual(self.errors, [])

    def test_person_keys_are_plastic_caps_in_dark_and_metal_toggles_in_light(self):
        page = self.new_page()
        page.set_viewport_size({"width": 426, "height": 803})
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_selector(".mode-pill")
        self.assertEqual(page.locator(".mode-pill svg.tg").count(), 6, "one toggle drawing per person")
        page.evaluate("document.documentElement.dataset.theme = 'dk'")
        self.assertEqual(page.evaluate("getComputedStyle(document.querySelector('.mode-pill .tg')).display"), "none", "dark: plastic caps, no toggle")
        page.evaluate("document.documentElement.dataset.theme = 'lt'")
        self.assertEqual(page.evaluate("getComputedStyle(document.querySelector('.mode-pill .tg')).display"), "block", "light: metal toggles")
        up = page.evaluate("[...document.querySelectorAll('.mode-pill')].map(b => getComputedStyle(b.querySelector('.tg .up')).display)")
        self.assertEqual(up.count("inline"), 1, "exactly the chosen person has its lever up")
        boxes = page.eval_on_selector_all("#mode-bar .mode-pill", "els => els.map(e => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.height]; })")
        self.assertLessEqual(boxes[-1][1], 426)
        self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), 426, "nothing runs out of the phone width")
        page.click("#mode-bar [data-mode=audit]")
        self.assertTrue(page.evaluate("document.querySelector('#mode-bar [data-mode=audit]').classList.contains('active')"))
        self.assertEqual(page.evaluate("getComputedStyle(document.querySelector('#mode-bar [data-mode=audit] .tg .up')).display"), "inline", "a tap throws the lever")
        self.assertEqual(self.errors, [])

    def test_bell_sits_under_the_first_key_and_the_status_text_opens_without_moving_its_neighbours(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_selector(".mode-pill")
        pos = "(() => { const c = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top, r.height, r.width]; }; return { bell: c('#bell'), key: c('.mode-pill'), eq: c('#eq-led') }; })()"
        a = page.evaluate(pos)
        self.assertAlmostEqual(a["bell"][0], a["key"][0], delta=1.5, msg="the bell is centred under the first key")
        self.assertLessEqual(a["bell"][3], 46, "the bell pill is about 85 % of its former size")
        ring = page.evaluate("(() => { const r = document.querySelector('#status-dot').getBoundingClientRect(); return r.left + r.width / 2; })()")
        self.assertAlmostEqual(ring, a["key"][0], delta=1.5, msg="logo, bell and first key share one vertical axis")
        page.evaluate("document.getElementById('preload-status').textContent = 'Cloud engine connected (nothing is sent until you send what is in this line, and more text so that it wraps)'")
        page.click("#preload-status")
        b = page.evaluate(pos)
        self.assertEqual(a["bell"], b["bell"], "the bell stays where it is while the status text is open")
        self.assertEqual(a["eq"], b["eq"], "the equaliser stays where it is while the status text is open")
        self.assertEqual(self.errors, [])

    def test_panel_metrics_and_prompt_share_one_width_and_the_thinking_pill_sits_in_the_prompt(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_selector(".mode-pill")
        box = "s => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.left * 10) / 10, Math.round(r.right * 10) / 10]; }"
        house, bar, met, prm = (page.evaluate(box, s) for s in (".house", ".bar", ".metrics", "#prompt-wrap"))
        self.assertEqual(house, bar, "chat bar as wide as the panel")
        self.assertEqual(house, met, "the figure pills run over the whole panel width, same distance left and right")
        self.assertEqual(house, prm, "the input row has no indent of the chat text")
        self.assertLessEqual(house[0], 10, "the panel reaches further out")
        self.assertEqual(page.evaluate("getComputedStyle(document.querySelector('.house')).borderTopLeftRadius"), "36px")
        # thinking: no own strip and no word, the pill is part of the input row
        page.evaluate("HeinzDashboard.renderThink = HeinzDashboard.renderThink; document.getElementById('think-row').hidden = false; document.getElementById('prompt-wrap').classList.add('tk')")
        self.assertTrue(page.evaluate("document.getElementById('prompt-wrap').contains(document.getElementById('think-pill'))"))
        self.assertEqual(page.locator("#think-row .caps").count(), 0, "no word 'Thinking' next to the pill")
        pill = page.evaluate("(() => { const r = document.getElementById('think-pill').getBoundingClientRect(), p = document.getElementById('query').getBoundingClientRect(); return [r.top, p.bottom]; })()")
        self.assertGreater(pill[0], pill[1] - 1, "the pill sits in the button row under the text field")
        self.assertEqual(page.evaluate("(() => { document.documentElement.dataset.theme = 'dk'; return getComputedStyle(document.documentElement).getPropertyValue('--screw').includes('#000'); })()"), True, "dark: the screws are black holes")
        self.assertEqual(self.errors, [])

    def test_moved_blocks_work_in_the_test_bench_and_do_not_leak_into_other_pages(self):
        css = re.sub(r"/\*.*?\*/", "", self.core_css(), flags=re.S)   # comments may name the old class
        self.assertIsNone(re.search(r"(?<![\w-])\.chk(?![\w-])", css), ".chk belongs to the setup page (status text), the checkbox row is .chkrow")
        self.assertIsNone(re.search(r"(?<![\w-])\.sel(?![\w-])", css), "a bare .sel would restyle .row.sel in the Chat; the field is select.sel")
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_selector(".burger-btn")
        style = "s => getComputedStyle(document.querySelector(s))"
        self.assertEqual(page.evaluate(style + ".position", "#chats-open .cnt"), "absolute")
        self.assertEqual(page.evaluate("(() => { const d = document.createElement('div'); d.className = 'seg2'; document.body.appendChild(d); return getComputedStyle(d).display; })()"), "flex")   # the dashboard itself no longer uses .seg2 (thinking is a pill with a popup)
        self.assertEqual(page.evaluate(style + ".display", ".chkrow"), "flex")
        self.assertEqual(page.evaluate(style + ".height", "select.sel"), "46px")
        self.assertEqual(self.errors, [])

    # ---- DR2 phase A: new hub, Chat, setup, mode slider ----
    def test_new_hub_groups_names_and_footer(self):
        page = self.new_page()
        page.goto(self.srv.base + "/")
        page.wait_for_selector("#main a, #main .row, #main button", timeout=5000)
        txt = page.inner_text("body")
        self.assertIn("Chat", txt)
        page.click("[data-area=tools]")
        self.assertIn("Filter", page.inner_text("#main"))
        self.assertNotIn("privacy", page.inner_text("body").lower().replace("private", ""))
        self.assertEqual(self.errors, [])
        self.assertEqual(self.external, [])

    def test_start_page_is_the_new_hub_and_old_hub_url_forwards_to_it(self):
        page = self.new_page()
        page.goto(self.srv.base + "/")
        page.wait_for_selector("#areas [data-area]")
        self.assertEqual(page.locator("#areas [data-area]").count(), 3, "new hub: Chat, Tools, Setup")
        self.assertEqual(page.locator(".tile, .hero").first.count(), 1)
        self.assertNotIn("Hub (Ollama", page.content())
        page.goto(self.srv.base + "/hub.html")
        page.wait_for_url(self.srv.base + "/")
        page.wait_for_selector("#areas [data-area]")
        self.assertEqual(self.errors, [])

    def test_hub_has_the_update_button_with_lcd_at_the_bottom_and_uses_the_same_endpoint(self):
        page = self.new_page()
        calls = []
        answers = [
            (200, {"ok": True, "changed": False, "files": [], "restarting": False, "from": "abc1234", "to": "abc1234"}),
            (409, {"ok": False, "error": "git pull failed", "output": "Could not resolve host"}),
            (200, {"ok": True, "changed": True, "files": ["index.html"], "restarting": False, "from": "abc1234", "to": "def5678"}),
        ]
        def handle(route):
            calls.append((route.request.method, route.request.headers.get("x-heinz")))
            code, body = answers[len(calls) - 1]
            route.fulfill(status=code, content_type="application/json", body=json.dumps(body))
        page.route("**/api/update", handle)
        page.route("**/api/ping", lambda route: route.fulfill(status=200, content_type="application/json",
                   body=json.dumps({"ok": True, "version": "1", "app": {"version": "1.0", "commit": "abc1234", "date": "2026-11-09"}})))
        page.goto(self.srv.base + "/")
        page.wait_for_function("document.getElementById('ver').textContent.includes('abc1234')")
        self.assertEqual(page.inner_text("#ver"), "v1.0 · abc1234 · 2026-11-09")
        self.assertEqual(page.inner_text("#upd-btn"), "UPDATE")
        box = page.locator("#updbox").bounding_box()
        self.assertGreater(box["y"] + box["height"], VIEWPORT["height"] - 60, "the update box sits at the bottom of the page")
        self.assertGreater(page.locator("#upd-led").bounding_box()["width"], 200, "the LCD is drawn with the width of the page")
        self.assertGreater(page.evaluate("(function(){var c=document.getElementById('upd-led');var d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;var n=0;for(var i=0;i<d.length;i+=4){if(d[i+2]>80)n++;}return n;})()"), 0, "lit LEDs show the version")
        page.click("#upd-btn")
        page.wait_for_function("document.getElementById('upd-status').textContent.includes('up to date')")
        self.assertIn("(abc1234)", page.inner_text("#upd-status"))
        page.click("#upd-btn")
        page.wait_for_function("document.getElementById('upd-status').textContent.includes('Could not resolve host')")
        page.wait_for_function("!document.getElementById('upd-btn').disabled")
        with page.expect_navigation():
            page.click("#upd-btn")
        page.wait_for_selector("#updbox")
        self.assertEqual(calls, [("POST", "1")] * 3)
        self.assertEqual(self.errors, [])

    def test_hub_update_texts_follow_the_language_and_the_hub_asks_nothing_outside_on_load(self):
        page = self.new_page()
        outside = []
        page.on("request", lambda r: outside.append(r.url) if not r.url.startswith(self.srv.base) and not r.url.startswith("data:") and "localhost:11434" not in r.url and "127.0.0.1:9379" not in r.url else None)
        page.goto(self.srv.base + "/")
        page.wait_for_selector("#upd-btn")
        page.evaluate("Heinz.setLang('de')")
        page.wait_for_function("document.getElementById('upd-btn').title.indexOf('Tippen') >= 0")
        self.assertEqual(outside, [])

    def test_start_page_shows_app_version_from_ping(self):
        page = self.new_page()
        page.route("**/api/ping", lambda r: r.fulfill(json={"ok": True, "version": "x", "app": {"version": "1.0", "commit": "abc1234", "date": "2026-11-11 12:30:00"}}))
        page.goto(self.srv.base + "/")
        page.wait_for_function("document.getElementById('ver').textContent.indexOf('abc1234') >= 0")
        self.assertIn("v1.0", page.inner_text("#ver"))

    def test_slim_chat_sends_and_streams_with_the_model_of_its_configuration(self):
        page = self.new_page(chat_model="qwen2.5:3b")
        fake = FakeOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('qwen2.5:3b') >= 0")
        page.fill("#q", "Hi there")
        page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        self.assertEqual(fake.requests[-1]["model"], "qwen2.5:3b")
        self.assertEqual(fake.requests[-1]["messages"][-1]["content"], "Hi there")
        page.click("#new")
        self.assertEqual(page.locator("#log .msg").count(), 0)
        page.click("#hist")
        page.wait_for_selector("#sh-hist.open")
        self.assertEqual(page.locator("#chats [data-open]").count(), 1)
        self.assertEqual(self.errors, [])
        self.assertEqual(self.external, [])

    def _slim_send_options(self, settings_js):
        page = self.new_page()
        fake = FakeOllama(page)
        page.add_init_script(settings_js)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        self.chat_switch(page, "qwen2.5:3b")
        page.fill("#q", "Hi")
        page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        return fake.requests[-1], page

    def test_heinz_chat_sends_context_and_threads_of_its_configuration_not_the_dashboard_values(self):
        # the dashboard has 3 threads and 9999 tokens of context saved; the built-in default configuration of the chat says 2 and 4096
        req, _ = self._slim_send_options("localStorage.setItem('heinz_settings', JSON.stringify({threads: {'qwen2.5:3b': 3}, params: {ctx: 9999}}))")
        self.assertEqual((req["options"].get("num_thread"), req["options"].get("num_ctx")), (2, 4096))

    def _chat_with_runtime(self, runtime_js):
        page = self.new_page(chat_model=None)
        fake = FakeOllama(page)
        page.add_init_script("localStorage.setItem('heinz_settings', JSON.stringify({threads: {'qwen2.5:3b': 3}, params: {ctx: 9999}})); localStorage.setItem('heinz_configs', JSON.stringify([{id: 'k1', name: 'K', provider: 'ollama', model: 'qwen2.5:3b', person: 'native', prompt: '', tone: null, stop: [], runtime: %s}])); localStorage.setItem('heinz_chat_config', JSON.stringify('k1'));" % runtime_js)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('qwen2.5:3b') >= 0")
        page.fill("#q", "Hi"); page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        return fake.requests[-1]

    def test_heinz_chat_takes_context_and_threads_from_an_assigned_configuration(self):
        req = self._chat_with_runtime("{ctx: 3000, threads: 3}")
        self.assertEqual((req["options"].get("num_thread"), req["options"].get("num_ctx")), (3, 3000))
        req = self._chat_with_runtime("{ctx: 3000, threads: 0}")
        self.assertNotIn("num_thread", req["options"], "0 threads = engine default: nothing is sent")

    def test_heinz_chat_falls_back_to_the_saved_working_values_for_a_configuration_without_runtime(self):
        req = self._chat_with_runtime("null")
        self.assertEqual((req["options"].get("num_thread"), req["options"].get("num_ctx")), (3, 9999))

    def test_slim_chat_sends_no_threads_for_other_engines(self):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.evaluate("localStorage.setItem('heinz_settings', JSON.stringify({threads: {'m': 3}}))")
        self.assertEqual(page.evaluate("HeinzProviders.runtime('ollama','m').options"), {"num_thread": 3, "num_ctx": 8192})
        for prov in ("litert", "google-native", "openai", "custom"):
            self.assertEqual(page.evaluate("p => HeinzProviders.runtime(p, 'm').options", prov), {})

    def test_slim_chat_sends_context_and_keep_alive_and_releases_other_models_like_the_test_bench(self):
        req, page = self._slim_send_options("localStorage.setItem('heinz_settings', JSON.stringify({threads: {'qwen2.5:3b': 2}, params: {ctx: 4096}}))")
        self.assertEqual(req["options"].get("num_ctx"), 4096)
        self.assertEqual(req["options"].get("num_thread"), 2)
        self.assertEqual(req.get("keep_alive"), "30m")
        # the old "default values" switch is gone: the context is always sent
        req, _ = self._slim_send_options("localStorage.setItem('heinz_settings', JSON.stringify({useDefault: true, threads: {'qwen2.5:3b': 2}}))")
        self.assertIn("num_ctx", req["options"])
        self.assertEqual(req["options"].get("num_thread"), 2)

    def test_slim_chat_unloads_other_models_before_sending(self):
        page = self.new_page()
        fake = FakeOllama(page)   # the fake /api/ps always reports gemma2:2b as loaded
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        self.chat_switch(page, "qwen2.5:3b")
        page.fill("#q", "Hi")
        page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        self.assertIn({"model": "gemma2:2b", "keep_alive": 0}, fake.unloads)
        self.assertNotIn({"model": "qwen2.5:3b", "keep_alive": 0}, fake.unloads, "the chosen model stays")

    def test_test_bench_sends_its_own_runtime_and_the_chat_that_of_its_configuration(self):
        page = self.new_page(chat_model="qwen2.5:3b")
        fake = FakeOllama(page)
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        # values as the developer sets them on the dashboard: sliders for context and threads, model qwen2.5:3b
        page.evaluate("""() => { const m = document.getElementById('model-select'); m.value = 'qwen2.5:3b'; m.dispatchEvent(new Event('change', {bubbles: true})); }""")
        page.wait_for_timeout(800)   # the model switch re-applies its parameter source asynchronously
        page.evaluate("""() => { const c = document.getElementById('param-ctx'); c.value = 6144; HeinzDashboard.onSlider(); const t = document.getElementById('param-threads'); t.value = 3; HeinzDashboard.onThreads(); }""")
        self.send(page, "Hi")
        bench = fake.requests[-1]
        self.assertEqual((bench["options"]["num_thread"], bench["options"]["num_ctx"]), (3, 6144))
        self.assertEqual(bench["model"], "qwen2.5:3b")
        # the chat page (same browser storage) must send exactly the same load options for the same model
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('qwen2.5:3b') >= 0")   # the chat configuration has the same model
        page.fill("#q", "Hi")
        page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        slim = fake.requests[-1]
        self.assertIsNot(slim, bench)
        # the chat is not running while the dashboard is used: its context and threads come from its own configuration, only the keep-alive rule is shared
        self.assertEqual((slim["options"].get("num_thread"), slim["options"].get("num_ctx")), (2, 4096))
        self.assertEqual(slim.get("keep_alive"), bench.get("keep_alive"))

    def test_shared_status_codes_and_colours_for_every_kind_of_engine(self):
        page = self.new_page()
        FakeOllama(page)   # /api/ps reports gemma2:2b as loaded
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        st = lambda js: page.evaluate("(async () => { const r = await " + js + "; return [r.code, r.color, r.key]; })()")
        self.assertEqual(st("HeinzProviders.status('ollama', 'gemma2:2b')"), ["loaded", "blue", "stDefault"])
        self.assertEqual(st("HeinzProviders.status('ollama', 'qwen2.5:3b')"), ["asleep", "orange", "stOnline"], "reachable but this model is not in memory")
        # online engine: never asked, only the switch and the key decide
        self.assertEqual(st("HeinzProviders.status('google', 'm')"), ["cloudOff", "red", "stCloudOff"])
        page.evaluate("HeinzProviders.setOnlineAllowed(true)")
        self.assertEqual(st("HeinzProviders.status('google', 'm')"), ["cloudNoKey", "red", "stCloudNoKey"])
        page.evaluate("HeinzProviders.setKey('google', 'k')")
        self.assertEqual(st("HeinzProviders.status('google', 'm')"), ["cloudReady", "blue", "stCloudReady"])
        self.assertEqual(st("HeinzProviders.status('google', 'm', { handshake: false })"), ["handshake", "yellow", "stHandshake"])
        # counter case: local engine not reachable
        page.unroute("**/localhost:11434/**")
        page.route("**/localhost:11434/**", lambda r: r.abort())
        self.assertEqual(st("HeinzProviders.status('ollama', 'gemma2:2b')"), ["offline", "red", "stOffline"])

    def test_slim_chat_ring_shows_the_connection_state_and_what_the_model_does(self):
        page = self.new_page()
        fake = FakeOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        ring = lambda: page.evaluate("document.getElementById('ring').className")
        page.wait_for_function("document.getElementById('ring').classList.contains('s-blue')")   # gemma2:2b is in memory
        self.assertIn("Model is loaded in RAM", page.evaluate("document.getElementById('ring').title"))
        self.assertEqual(page.evaluate("document.getElementById('ring').getAttribute('href')"), "/", "the ring leads back to the hub")
        # another model: reachable, but asleep -> orange
        self.chat_switch(page, "qwen2.5:3b")
        page.wait_for_function("document.getElementById('ring').classList.contains('s-orange')")
        # while the model works the ring says so (answer is held back by the fake engine)
        page.unroute("**/localhost:11434/**")
        def slow(route):
            if route.request.url.endswith("/api/chat"):
                import time; time.sleep(1.5)
            fake.handle(route)
        page.route("**/localhost:11434/**", slow)
        page.fill("#q", "Hi")
        page.click("#send")
        page.wait_for_function("document.getElementById('ring').classList.contains('s-blue') && document.getElementById('ring').title.indexOf('Thinking') >= 0")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        # engine gone: red
        page.unroute("**/localhost:11434/**")
        page.route("**/localhost:11434/**", lambda r: r.abort())
        page.wait_for_function("document.getElementById('ring').classList.contains('s-red')", timeout=15000)
        self.assertEqual(page.evaluate("document.getElementById('mod-dot')"), None, "the old dot is gone")

    def test_heinz_chat_model_sheet_is_a_read_only_display_of_its_configuration(self):
        page = self.new_page()
        page.add_init_script("localStorage.setItem('heinz_settings', JSON.stringify({threads: {'gemma2:2b': 7}, params: {ctx: 6144}}))")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.click("#mod")
        page.wait_for_selector("#sh-model.open")
        rows = page.inner_text("#cfg-rows")
        for part in ("Default configuration", "Ollama", "gemma2:2b", "Threads 2, context 4096", "part of the configuration", "T 0.6, Top-P 0.9, Top-K 40"):
            self.assertIn(part, rows)
        self.assertIn("helpful", page.input_value("#cfg-prompt"))
        self.assertIsNotNone(page.get_attribute("#cfg-prompt", "readonly"), "the prompt is shown, not edited")
        self.assertEqual(page.get_attribute("#cfg-manage", "href"), "/tools/configs/index.html")
        # nothing to choose: no engine bar, no model list, no prompt field, no reset, no online switch
        self.assertFalse(page.is_visible("#sh-setup"))
        for gone in ("#sys", "#sys-reset", "#smp-reset", "#onl", "#rt-h", "#sh-model [data-model]", "#sh-model [data-eng]"):
            self.assertEqual(page.locator(gone).count(), 0, gone)
        self.assertEqual(page.locator("#models .row").count(), 0)

    def test_slim_chat_preloads_its_model_with_the_runtime_of_its_configuration_and_shows_it_in_the_ring(self):
        page = self.new_page()
        fake = FakeOllama(page)
        page.add_init_script("localStorage.setItem('heinz_settings', JSON.stringify({threads: {'qwen2.5:3b': 2}, params: {ctx: 6144}}))")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.wait_for_function("document.getElementById('ring').title.indexOf('Preparing model') < 0", timeout=15000)
        # pick another model; the preload is slow so the ring has to say "preparing"
        page.unroute("**/localhost:11434/**")
        def slow(route):
            if route.request.url.endswith("/api/chat"):
                import time; time.sleep(1.5)
            fake.handle(route)
        page.route("**/localhost:11434/**", slow)
        n = len(fake.preloads)
        page.evaluate("HeinzProviders.setChatDefaultModel('ollama', 'qwen2.5:3b')")
        page.reload()
        page.wait_for_function("document.getElementById('ring').title.indexOf('Preparing model') >= 0 && document.getElementById('ring').classList.contains('s-orange')")
        page.wait_for_function("document.getElementById('ring').title.indexOf('Preparing model') < 0", timeout=15000)
        self.assertGreater(len(fake.preloads), n)
        pre = fake.preloads[-1]
        self.assertEqual(pre["model"], "qwen2.5:3b")
        self.assertEqual((pre["options"].get("num_thread"), pre["options"].get("num_ctx"), pre["options"].get("num_predict")), (2, 4096, 1))
        self.assertEqual(pre.get("keep_alive"), "30m")
        self.assertIn({"model": "gemma2:2b", "keep_alive": 0}, fake.unloads, "other models are released before the preload")

    def test_model_choice_is_not_coupled_between_chat_and_dashboard(self):
        # the chat runs with its own configuration (here: qwen); what the dashboard has loaded or chosen does not move it, and it does not move the dashboard
        page = self.new_page(chat_model="qwen2.5:3b")
        fake = FakeOllama(page)
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.evaluate("() => { const s = document.getElementById('model-select'); s.value = 'gemma:2b'; s.dispatchEvent(new Event('change', {bubbles: true})); }")
        page.wait_for_timeout(500)
        self.assertEqual(page.evaluate("HeinzProviders.activeModel().model"), "gemma:2b")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('qwen2.5:3b') >= 0", timeout=15000)
        page.wait_for_timeout(1500)
        self.assertTrue(all(p_["model"] == "qwen2.5:3b" for p_ in fake.preloads[-1:]), "the chat preloads its own model, not the dashboard's")
        self.assertEqual(page.evaluate("HeinzProviders.activeModel().model"), "gemma:2b", "the chat does not write the shared choice")
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.getElementById('model-select').value === 'gemma:2b'", timeout=15000)

    def test_model_sheet_shows_what_bench_and_chat_last_sent_to_ollama(self):
        page = self.new_page()
        FakeOllama(page)
        page.add_init_script("if (!localStorage.getItem('heinz_settings')) localStorage.setItem('heinz_settings', JSON.stringify({threads: {'gemma2:2b': 2}}))")
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.wait_for_timeout(2500)   # the bench preloads on its own
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.fill("#q", "Hi")   # the chat has no preload of its own here (the bench just loaded the model): it sends a real message
        page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        page.click("#mod")
        page.wait_for_selector("#sh-model.open")
        txt = page.inner_text("#cfg-last")
        import re
        b = re.search(r"Dashboard gemma2:2b: threads 2, context (\d+)", txt)
        c = re.search(r"Chat gemma2:2b: threads 2, context (\d+)", txt)
        self.assertTrue(b and c, txt)
        self.assertEqual(c.group(1), "4096", "the chat sends the context of its configuration")
        self.assertEqual(b.group(1), "8192", "the dashboard sends its own working value")

    def test_slim_chat_skips_the_preload_when_the_model_is_loaded_with_the_same_options(self):
        page = self.new_page()
        fake = FakeOllama(page)
        page.add_init_script("if (!localStorage.getItem('heinz_settings')) { localStorage.setItem('heinz_settings', JSON.stringify({threads: {'gemma2:2b': 2}})); localStorage.setItem('heinz_lastreq', JSON.stringify({bench: {model: 'gemma2:2b', threads: 2, ctx: 4096, keep: '30m', preload: false, ts: Date.now()}})); }")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.wait_for_timeout(1500)
        self.assertEqual(fake.preloads, [], "loaded with the same options: the chat must not overwrite Ollama's cache with a preload")
        self.assertIn("s-blue", page.get_attribute("#ring", "class"))
        # another model is not loaded: preload as before
        self.chat_switch(page, "qwen2.5:3b")
        page.wait_for_timeout(1200)
        self.assertGreater(len(fake.preloads), 0, "a model that is not loaded is still preloaded")

    def test_leaving_the_page_cancels_the_running_request(self):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("typeof HeinzProviders !== 'undefined'")
        page.unroute("**/localhost:11434/**")
        page.route("**/localhost:11434/**", lambda route: None)   # never answers: the request stays open
        res = page.evaluate("""async () => {
            const t0 = Date.now();
            const p = HeinzProviders.chat('ollama', { model: 'gemma2:2b', messages: [{ role: 'user', content: 'Hi' }], stream: true, onDelta: () => {} });
            setTimeout(() => window.dispatchEvent(new Event('pagehide')), 300);
            try { await p; return 'finished'; } catch (e) { return e.name + ':' + (Date.now() - t0 < 3000); }
        }""")
        self.assertEqual(res, "AbortError:true", "pagehide aborts the open request at once")

    def test_bench_takes_over_a_chat_model_that_only_the_real_model_list_knows(self):
        # llama3.2:3b is not in the bench's fallback list; the first fill happens with that list and must not discard the chat's choice
        page = self.new_page()
        FakeOllama(page, tags=("gemma2:2b", "qwen2.5:3b", "llama3.2:3b"))
        page.add_init_script("if (!localStorage.getItem('heinz_active')) localStorage.setItem('heinz_active', JSON.stringify({provider: 'ollama', model: 'llama3.2:3b'}))")
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.getElementById('model-select').value === 'llama3.2:3b'", timeout=15000)
        page.wait_for_timeout(800)
        self.assertEqual(page.evaluate("HeinzProviders.activeModel().model"), "llama3.2:3b", "the shared choice is not overwritten")
        # the Chat does not take over what the dashboard chose: it runs with its own configuration
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0", timeout=15000)
        self.assertEqual(page.evaluate("HeinzProviders.activeModel().model"), "llama3.2:3b", "the chat does not write the shared choice either")

    def test_heinz_chat_first_start_runs_with_the_built_in_neutral_litert_default_and_has_no_choice(self):
        page = self.new_page(chat_model=None, tags=("heinz-fakt:latest", "heinz-wilson:latest", "gemma2:2b", "qwen2.5:3b"))
        lit = FakeOpenAI(page, "**/127.0.0.1:9379/**", models=("gemma4-e4b",))
        page.add_init_script("if (!localStorage.getItem('heinz_active')) localStorage.setItem('heinz_active', JSON.stringify({provider: 'ollama', model: 'gemma2:2b'}))")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        # nothing chosen yet: the built-in default configuration (neutral person, Gemma 4 E4B on LiteRT-LM); what the dashboard chose does not count
        c = page.evaluate("HeinzProviders.chatConfig()")
        self.assertEqual((c["provider"], c["model"], c["builtin"]), ("litert", "gemma4-e4b", True))
        self.assertEqual(page.evaluate("HeinzProviders.chatPerson()"), "neutral")
        self.assertEqual(page.evaluate("HeinzProviders.chatDefault().model"), "")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma4-e4b') >= 0")
        self.assertNotIn("Choose the model", page.inner_text("#log"))
        page.fill("#q", "Hi"); page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hi there') >= 0")
        body = lit.requests[-1][1]
        self.assertEqual(body["model"], "gemma4-e4b")
        self.assertEqual(body["messages"][0]["role"], "system")
        self.assertTrue(body["messages"][0]["content"].startswith("You are a helpful, knowledgeable assistant"))
        self.assertEqual(self.ollama.requests, [], "nothing went to Ollama")
        page.click("#mod"); page.wait_for_selector("#sh-model.open")
        self.assertFalse(page.is_visible("#sh-setup"))
        self.assertTrue(page.is_visible("#sh-view"))
        self.assertEqual(self.errors, [])

    def test_an_old_stored_qwen_choice_does_not_override_the_built_in_litert_default(self):
        page = self.new_page(chat_model=None, tags=("gemma2:2b",))
        FakeOpenAI(page, "**/127.0.0.1:9379/**", models=("gemma4-e4b",))
        page.add_init_script("localStorage.setItem('heinz_chat_default', JSON.stringify({provider: 'ollama', model: 'qwen2.5:3b'}))")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        c = page.evaluate("HeinzProviders.chatConfig()")
        self.assertEqual((c["provider"], c["model"], c["builtin"]), ("litert", "gemma4-e4b", True))
        # a deliberate other choice stays
        page.evaluate("HeinzProviders.setChatDefaultModel('ollama', 'gemma2:2b')")
        self.assertEqual(page.evaluate("HeinzProviders.chatConfig().model"), "gemma2:2b")
        page.evaluate("HeinzProviders.setChatDefaultModel('ollama', 'qwen2.5:3b')")
        self.assertEqual(page.evaluate("HeinzProviders.chatConfig().model"), "qwen2.5:3b", "chosen again on purpose after the one-time clean-up: it stays")
        self.assertEqual(self.errors, [])

    def test_heinz_chat_rereads_its_configuration_when_the_page_comes_back_to_the_foreground(self):
        page = self.new_page(chat_model=None, tags=("gemma2:2b",))
        FakeOpenAI(page, "**/127.0.0.1:9379/**", models=("gemma4-e4b", "gemma4-e2b"))
        page.add_init_script("if (!localStorage.getItem('heinz_configs')) localStorage.setItem('heinz_configs', JSON.stringify([{id: 'k1', name: 'Mine', provider: 'litert', model: 'gemma4-e2b', person: 'native', prompt: '', tone: null, stop: [], runtime: null}])); if (!localStorage.getItem('heinz_chat_config')) localStorage.setItem('heinz_chat_config', JSON.stringify('k1'));")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma4-e2b') >= 0")
        page.click("#mod"); page.wait_for_selector("#sh-model.open")
        self.assertIn("Mine", page.inner_text("#cfg-rows")); page.click("#sh-model .sh-x") if page.query_selector("#sh-model .sh-x") else page.keyboard.press("Escape")
        # on another page the assignment was removed: the chat falls back to the built-in default as soon as it is visible again
        page.evaluate("localStorage.removeItem('heinz_chat_config'); document.dispatchEvent(new Event('visibilitychange'))")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma4-e4b') >= 0")
        page.evaluate("Heinz.sheetOpen('sh-model')"); page.wait_for_selector("#sh-model.open")
        self.assertNotIn("Mine", page.inner_text("#cfg-rows"))
        self.assertEqual(self.errors, [])

    def test_heinz_chat_runs_only_with_its_configuration_and_asks_the_engine_of_that_configuration(self):
        page = self.new_page()
        lit = FakeOpenAI(page, "**/127.0.0.1:9379/**", models=("gemma4-e2b",))
        # the dashboard has an Ollama model loaded and chosen; the chat configuration is a LiteRT-LM one
        page.add_init_script("localStorage.setItem('heinz_active', JSON.stringify({provider: 'ollama', model: 'qwen2.5:3b'}))")
        page.add_init_script("localStorage.setItem('heinz_configs', JSON.stringify([{id: 'k1', name: 'Lite', provider: 'litert', model: 'gemma4-e2b', person: 'native', prompt: '', tone: null, stop: [], runtime: null}])); localStorage.setItem('heinz_chat_config', JSON.stringify('k1'));")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma4-e2b') >= 0")
        page.fill("#q", "Hi"); page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hi there') >= 0")
        self.assertEqual(len(lit.requests), 1)
        self.assertEqual(lit.requests[0][1]["model"], "gemma4-e2b")
        self.assertEqual([m["role"] for m in lit.requests[0][1]["messages"]], ["user"], "Native: no system message at all")
        self.assertEqual(self.ollama.requests, [], "nothing went to Ollama")

    def _cloud_chat(self):
        page = self.new_page()
        fake = FakeOpenAI(page, "**/api.groq.com/**", models=("m1",))
        page.add_init_script("localStorage.setItem('heinz_configs', JSON.stringify([{id: 'k1', name: 'Cloud', provider: 'groq', model: 'm1', person: 'native', prompt: '', tone: null, stop: [], runtime: null}])); localStorage.setItem('heinz_chat_config', JSON.stringify('k1'));")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.evaluate("HeinzProviders.setKey('groq', 'secret')")
        page.reload()
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        return page, fake

    def test_heinz_chat_with_an_online_configuration_asks_once_per_session_and_never_switches_the_global_setting(self):
        page, fake = self._cloud_chat()
        page.wait_for_selector("#online-ask:not([hidden])")
        self.assertIn("cloud service", page.inner_text("#online-ask"))
        self.assertTrue(page.is_hidden("#eng-note"), "the question replaces the plain hint")
        page.fill("#q", "Hi"); page.click("#send")
        glocke_wait(page, "chat-note")
        self.assertEqual(fake.requests, [], "nothing is sent while online is not allowed")
        page.click("#ask-yes")
        self.assertTrue(page.is_hidden("#online-ask"))
        page.wait_for_function("!document.getElementById('ring').classList.contains('s-red')", timeout=15000)
        page.fill("#q", "Hi"); page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hi there') >= 0")
        self.assertEqual(len(fake.requests), 1)
        self.assertNotEqual(page.evaluate("localStorage.getItem('heinz_online')"), "true", "the global switch stays off")
        # the answer holds for the session (reload does not ask again) but only on the Chat page
        page.reload(); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("!document.getElementById('ring').classList.contains('s-red')", timeout=15000)
        self.assertTrue(page.is_hidden("#online-ask"))
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("typeof HeinzProviders !== 'undefined'")
        self.assertFalse(page.evaluate("HeinzProviders.onlineAllowed()"), "the dashboard is not affected")

    def test_heinz_chat_online_question_answered_with_not_now_keeps_everything_blocked(self):
        page, fake = self._cloud_chat()
        page.wait_for_selector("#online-ask:not([hidden])")
        page.click("#ask-no")
        page.wait_for_selector("#eng-note:not([hidden])")
        self.assertTrue(page.is_hidden("#online-ask"))
        self.assertIn("online", page.inner_text("#eng-note").lower())
        page.fill("#q", "Hi"); page.click("#send")
        glocke_wait(page, "chat-note")
        self.assertEqual(fake.requests, [])

    def test_heinz_chat_never_asks_for_a_local_configuration(self):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('ring').title.indexOf('Preparing model') < 0", timeout=15000)
        self.assertTrue(page.is_hidden("#online-ask"))

    def test_heinz_chat_with_an_unreachable_engine_shows_red_and_a_hint_and_never_switches_engine(self):
        page = self.new_page()   # LiteRT-LM is not running (aborted) in tests
        page.add_init_script("localStorage.setItem('heinz_configs', JSON.stringify([{id: 'k1', name: 'Lite', provider: 'litert', model: 'gemma4-e2b', person: 'native', prompt: '', tone: null, stop: [], runtime: null}])); localStorage.setItem('heinz_chat_config', JSON.stringify('k1'));")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('ring').classList.contains('s-red')", timeout=15000)
        page.wait_for_selector("#eng-note:not([hidden])")
        self.assertIn("LiteRT", page.inner_text("#eng-note"))
        self.assertIn("gemma4-e2b", page.inner_text("#mod-t"), "model and engine stay as configured")
        page.fill("#q", "Hi"); page.click("#send")
        glocke_wait(page, "chat-note")
        self.assertEqual(self.ollama.requests, [], "no silent switch to Ollama")
        self.assertEqual(self.ollama.preloads, [])
        self.assertEqual(page.evaluate("HeinzProviders.chatConfig().provider"), "litert")

    def test_default_configuration_says_the_model_is_missing_and_never_switches(self):
        page = self.new_page(chat_model=None)   # fresh start: default configuration LiteRT-LM gemma4-e4b; LiteRT-LM is up but only knows gemma4-e2b
        FakeOpenAI(page, "**/127.0.0.1:9379/**", models=("gemma4-e2b",))
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_selector("#eng-note:not([hidden])", timeout=15000)
        note = page.inner_text("#eng-note")
        self.assertIn("gemma4-e4b", note); self.assertIn("litert-lm", note)
        self.assertEqual(page.evaluate("HeinzProviders.chatConfig().model"), "gemma4-e4b", "no silent switch to gemma4-e2b")
        self.assertEqual(self.ollama.requests, [])

    def test_default_configuration_shows_no_hint_when_the_model_is_installed(self):
        page = self.new_page(chat_model=None)
        FakeOpenAI(page, "**/127.0.0.1:9379/**", models=("gemma4-e4b", "gemma4-e2b"))
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('ring').classList.contains('s-blue')", timeout=15000)
        page.wait_for_timeout(500)
        self.assertTrue(page.is_hidden("#eng-note"))

    def test_slim_chat_sends_the_default_system_prompt_and_nothing_else_edits_it(self):
        page = self.new_page()
        fake = FakeOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        default = page.evaluate("HeinzProviders.DEFAULT_CHAT_SYSTEM")
        page.fill("#q", "Hi"); page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        self.assertEqual(fake.requests[-1]["messages"][0], {"role": "system", "content": default})
        self.assertEqual(fake.requests[-1]["messages"][-1], {"role": "user", "content": "Hi"})
        self.assertEqual(fake.requests[-1]["options"].get("temperature"), 0.6, "the default configuration carries a calm tone")
        # old per-model keys are no longer read (and not deleted)
        page.evaluate("localStorage.setItem('heinz_chat_system', JSON.stringify({'gemma2:2b': 'old text'})); localStorage.setItem('heinz_chat_options', JSON.stringify({'gemma2:2b': {temperature: 0.9}}))")
        self.assertEqual(page.evaluate("HeinzProviders.chatSystemFor('gemma2:2b')"), default)
        self.assertEqual(page.evaluate("HeinzProviders.chatSamplingFor('gemma2:2b')"), {"temperature": 0.6, "top_p": 0.9, "top_k": 40})
        self.assertIn("old text", page.evaluate("localStorage.getItem('heinz_chat_system')"))

    def test_heinz_chat_sends_prompt_and_tone_of_the_assigned_configuration(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#mode-bar [data-mode=heinz]")
        self._save_config(page, "Bench")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('cfgs')"); self.cfg_do(page, "Bench", "chat")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.fill("#q", "Hi"); page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        body = self.ollama.requests[-1]
        self.assertTrue(body["messages"][0]["content"].startswith("You are Heinz"))
        self.assertEqual((body["options"]["temperature"], body["options"]["top_p"], body["options"]["top_k"]), (0.6, 0.9, 40))
        self.assertEqual(body["options"]["stop"], ["Als KI", "As an AI"])
        self.assertIn("num_ctx", body["options"])

    def test_model_assignment_loads_the_configuration_with_the_model_and_is_separate_from_the_chat(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#mode-bar [data-mode=wilson]")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        page.click("[data-pw=prompts]")
        page.fill("#ps-text", "Assigned prompt")
        page.click("[data-pw=params]")
        page.evaluate("var e=document.getElementById('param-temp'); e.value=0.15; e.dispatchEvent(new Event('input', {bubbles: true})); var c=document.getElementById('param-ctx'); c.value=4096; c.dispatchEvent(new Event('input', {bubbles: true}));")
        page.fill("#cfg-name", "Wilson on gemma"); page.click("#cfg-save")
        self.assertIsNone(page.evaluate("HeinzProviders.modelConfigId('ollama', 'gemma2:2b')"))
        self.cfg_do(page, "Wilson on gemma", "model")
        cid = page.evaluate("HeinzProviders.configs()[0].id")
        self.assertEqual(page.evaluate("HeinzProviders.modelConfigId('ollama', 'gemma2:2b')"), cid)
        self.assertIn("on", page.get_attribute(".cfg-do-model", "class"))
        self.assertIsNone(page.evaluate("HeinzProviders.chatConfigId()"), "the model assignment is not the Chat assignment")
        # restart: the app starts on Heinz, the assigned configuration loads with the model (person, prompt, tone, runtime) and says so
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("HeinzDashboard.settings.mode === 'wilson'", timeout=15000)
        glocke_wait(page, "cfg-auto")
        self.assertIn("loaded with gemma2:2b", glocke_text(page, "cfg-auto"))
        self.assertIn("Context 4096", glocke_text(page, "cfg-auto"), "context and threads set in the dashboard are announced")
        self.assertEqual(page.input_value("#param-ctx"), "4096")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.params.temp"), 0.15)
        self.assertEqual(page.evaluate("HeinzDashboard.settings.ownPrompt"), "Assigned prompt")
        self.assertIsNone(page.evaluate("HeinzProviders.chatConfigId()"))
        # removing the assignment brings the model's standard: the app starts on Heinz again
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('cfgs')")
        self.cfg_do(page, "Wilson on gemma", "model")
        self.assertIsNone(page.evaluate("HeinzProviders.modelConfigId('ollama', 'gemma2:2b')"))
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.wait_for_timeout(500)
        self.assertEqual(page.evaluate("HeinzDashboard.settings.mode"), "heinz")
        self.assertTrue(glocke_leer(page, "cfg-auto"))

    def test_model_assignment_follows_the_model_and_the_runtime_goes_back_for_a_model_without_one(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click(".burger-btn"); page.evaluate("HeinzDashboard.showPage('person')")
        page.evaluate("var c=document.getElementById('param-ctx'); c.value=4096; c.dispatchEvent(new Event('input', {bubbles: true}));")
        page.fill("#cfg-name", "Small ctx"); page.click("#cfg-save"); self.cfg_do(page, "Small ctx", "model")
        page.evaluate("HeinzDashboard.closeAll()")
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.wait_for_function("document.getElementById('param-ctx').value === '4096'", timeout=15000)
        # another model without an assignment: its standard (the context of the other model's configuration does not stay)
        self.set_model(page, "qwen2.5:3b")
        page.wait_for_function("document.getElementById('param-ctx').value === '8192'", timeout=15000)
        # back: the configuration loads again with its model
        self.set_model(page, "gemma2:2b")
        page.wait_for_function("document.getElementById('param-ctx').value === '4096'", timeout=15000)
        # deleting a configuration drops its assignment
        page.evaluate("HeinzProviders.deleteConfig(HeinzProviders.configs()[0].id)")
        self.assertEqual(page.evaluate("HeinzProviders.modelConfigs()"), {})
        self.assertEqual(self.errors, [])

    def test_dashboard_has_no_apply_to_chat_button_any_more(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.assertEqual(page.locator("#to-chat").count(), 0)
        self.assertEqual(page.evaluate("typeof HeinzDashboard.applyToChat"), "undefined")

    def test_chat_adds_the_system_text_once_and_only_when_the_messages_have_none(self):
        page = self.new_page()
        fake = FakeOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("typeof HeinzProviders !== 'undefined'")
        page.evaluate("""async () => {
            await HeinzProviders.chat('ollama', { model: 'gemma2:2b', system: 'S1', messages: [{ role: 'user', content: 'a' }], stream: true, onDelta: () => {} });
            await HeinzProviders.chat('ollama', { model: 'gemma2:2b', system: 'S2', messages: [{ role: 'system', content: 'own' }, { role: 'user', content: 'b' }], stream: true, onDelta: () => {} });
        }""")
        self.assertEqual([m["role"] + ":" + m["content"] for m in fake.requests[-2]["messages"]], ["system:S1", "user:a"])
        self.assertEqual([m["role"] + ":" + m["content"] for m in fake.requests[-1]["messages"]], ["system:own", "user:b"])

    def test_slim_chat_does_not_preload_when_the_test_bench_switch_is_off(self):
        page = self.new_page()
        fake = FakeOllama(page)
        page.add_init_script("localStorage.setItem('heinz_settings', JSON.stringify({preload: false}))")
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        self.chat_switch(page, "qwen2.5:3b")
        page.wait_for_timeout(800)
        self.assertEqual(fake.preloads, [], "switch off: the ring stays as it is, nothing is loaded")

    def test_slim_chat_error_keeps_text_and_shows_notice(self):
        page = self.new_page()
        FakeOllama(page, status=500)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.fill("#q", "Hello?")
        page.click("#send")
        glocke_wait(page, "chat-note")
        self.assertTrue(page.locator("#mv-list .mv-row.fehler[data-id='chat-note']").count() == 1, "an error is red in the bell")
        self.assertTrue(page.locator("#bell.fehler").count() == 1)
        self.assertEqual(page.input_value("#q"), "Hello?")

    def test_setup_page_has_steps_and_copy_command(self):
        page = self.new_page()
        FakeOllama(page)
        page.goto(self.srv.base + "/tools/setup/index.html")
        self.assertGreaterEqual(page.locator(".step").count(), 6)
        self.assertGreaterEqual(page.locator(".cmd").count(), 2)
        self.assertEqual(self.errors, [])

    def test_mode_slider_mockup_changes_accent(self):
        page = self.new_page()
        page.goto(self.srv.base + "/tools/design/modus.html")
        before = page.evaluate("getComputedStyle(document.body).getPropertyValue('--macc').trim()")
        page.click("#collar")
        page.wait_for_selector("#vbar.open")
        page.click(".mo[data-i='4']")
        after = page.evaluate("getComputedStyle(document.body).getPropertyValue('--macc').trim()")
        self.assertNotEqual(before, after)
        self.assertEqual(after.lower(), "#b184ec")
        self.assertEqual(self.errors, [])

    # ---- Layout-Wünsche 12.11.2026 ----
    def test_status_dot_sits_on_the_left_edge_of_the_model_lcd_and_text_centres_on_the_equalizer(self):
        page = self.new_page()
        FakeOllama(page)
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.getElementById('chip-model') && document.getElementById('chip-model').textContent.length > 1")
        g = page.evaluate("""() => { const r = s => document.querySelector(s).getBoundingClientRect(); const c = r('#model-chip'), d = r('#st-dot'), t = r('#preload-status'), e = r('#eq-led');
            return { chipLeft: c.left, dotCx: d.left + d.width / 2, dotCy: d.top + d.height / 2, textCy: t.top + t.height / 2, eqCy: e.top + e.height / 2 } }""")
        self.assertAlmostEqual(g["dotCx"], g["chipLeft"] + 9.5, delta=1.0)   # dot centre on the first lit LED column of the pixel text
        self.assertAlmostEqual(g["textCy"], g["eqCy"], delta=1.0)
        self.assertAlmostEqual(g["dotCy"], g["eqCy"], delta=1.0)

    def test_dashboard_chat_list_multi_select_by_long_press_without_select_all(self):
        page = self.new_page()
        FakeOllama(page)
        chats = [{"id": i, "title": "Chat %d" % i, "ts": "x", "model": "gemma2:2b", "provider": "ollama", "mode": "wilson",
                  "messages": [{"role": "user", "content": "q%d" % i}, {"role": "assistant", "content": "a"}]} for i in (1, 2, 3)]
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("c => { localStorage.setItem('heinz_chats', JSON.stringify(c)); }", chats)
        page.reload()
        page.wait_for_function("window.HeinzStore && document.getElementById('chats-open')")
        page.click("#mode-bar [data-mode=wilson]")
        page.click("#chats-open")
        page.wait_for_selector("#saved-list .saved-item")
        self.assertEqual(page.locator("#sel-bar:not([hidden])").count(), 0)
        page.wait_for_function("document.querySelector('#drawer').getBoundingClientRect().left >= -1")
        box = page.locator("#saved-list .saved-item .load").nth(0).bounding_box()
        page.mouse.move(box["x"] + 30, box["y"] + 10)
        page.mouse.down(); page.wait_for_timeout(700); page.mouse.up()
        self.assertEqual(page.locator("#sel-bar:not([hidden])").count(), 1)
        self.assertEqual(page.locator("#saved-list .saved-item.sel").count(), 1)
        page.locator("#saved-list .saved-item .load").nth(1).click()
        self.assertEqual(page.locator("#saved-list .saved-item.sel").count(), 2)
        self.assertEqual(page.locator("#saved-list .more").count(), 0, "no tap area for the pills while selecting")
        self.assertEqual(page.locator("#sel-bar button").count(), 2, "only delete and cancel: no select-all")
        page.once("dialog", lambda d: d.accept())
        page.click("#sel-del")
        self.assertEqual(page.locator("#saved-list .saved-item").count(), 1)
        self.assertEqual(page.locator("#sel-bar:not([hidden])").count(), 0)
        self.assertEqual(self.errors, [])

    def test_heinz_chat_list_has_five_pills_behind_the_dots(self):
        page = self.new_page()
        FakeOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.fill("#q", "Hallo")
        page.click("#send")
        page.wait_for_function("document.querySelector('#log .msg.a') && document.querySelector('#log .msg.a').textContent.indexOf('Hello world') >= 0")
        page.click("#hist")
        page.wait_for_selector("#sh-hist.open")
        self.assertFalse(page.locator("#chats .acts2").first.is_visible())
        page.click("#chats [data-more]")
        self.assertEqual(page.locator("#chats .acts2 .pill").count(), 5)
        self.assertTrue(page.locator("#chats .acts2 .pill").first.is_visible())
        page.click("#chats [data-act=ren]")
        page.fill("#chats .inline-edit", "Mein Titel")
        page.keyboard.press("Enter")
        self.assertIn("Mein Titel", page.inner_text("#chats"))
        page.click("#chats [data-more]")
        page.click("#chats [data-act=pin]")
        self.assertEqual(page.locator("#chats .saved-item.pin").count(), 1)
        self.assertNotEqual(page.evaluate("getComputedStyle(document.querySelector('#chats .saved-item.pin'), '::before').backgroundImage"), "none", "pinned rows have a dotted bar")
        page.click("#chats [data-more]")
        page.click("#chats [data-act=del]")
        self.assertEqual(page.locator("#chats [data-open]").count(), 0)
        self.assertEqual(self.errors, [])

    def test_chat_lists_sort_alphabetically_with_project_prefix_and_pins_stay_on_top(self):
        page = self.new_page()
        FakeOllama(page)
        titles = ["Zebra Idee", "AIUI Chat 10", "AIUI Chat 2", "aiui Design", "Mein Rezept"]
        chats = [{"id": i + 1, "title": t, "ts": "x", "model": "gemma2:2b", "provider": "ollama", "mode": "wilson", "pinned": t == "Zebra Idee",
                  "messages": [{"role": "user", "content": "q"}]} for i, t in enumerate(titles)]
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("c => localStorage.setItem('heinz_chats', JSON.stringify(c))", chats)
        page.reload()
        page.wait_for_function("window.HeinzStore && document.getElementById('chats-open')")
        page.click("#chats-open")
        page.wait_for_function("document.querySelector('#drawer').getBoundingClientRect().left >= -1")
        if page.get_attribute("#chats-scope span.active", "data-s") != "all":
            page.click("#chats-scope")
        if page.get_attribute("#chats-sort span.active", "data-s") != "az":
            page.click("#chats-sort")
        got = page.eval_on_selector_all("#saved-list .saved-item .ttl-in", "els => els.map(e => e.textContent)")
        self.assertEqual(got, ["Zebra Idee", "AIUI Chat 2", "AIUI Chat 10", "aiui Design", "Mein Rezept"])
        self.assertEqual(self.errors, [])

    def test_heinz_chat_list_is_always_newest_first_without_a_sort_bar(self):
        # the sort and scope choices exist only in the dashboard (developer, 13.11.2026)
        page = self.new_page()
        FakeOllama(page)
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        for t in ["Beta", "alpha", "Gamma"]:
            page.fill("#q", t)
            page.click("#send")
            page.wait_for_function("document.querySelectorAll('#log .msg.a').length >= 1 && !document.querySelector('#log .cur')")
            page.click("#new")
        page.click("#hist")
        page.wait_for_selector("#sh-hist.open")
        self.assertEqual(page.locator("#sortseg").count(), 0)
        got = page.eval_on_selector_all("#chats .ttl-in", "els => els.map(e => e.textContent)")
        self.assertEqual(got, ["Gamma", "alpha", "Beta"])
        self.assertEqual(self.errors, [])

    def test_chat_top_edge_fades_under_the_chat_bar_without_blocking_taps(self):
        page = self.new_page()
        FakeOllama(page)
        page.goto(self.srv.base + "/dashboard.html")
        g = page.evaluate("""() => { const c = getComputedStyle(document.querySelector('.cwrap'), '::before'); return { h: c.height, pe: c.pointerEvents, pos: c.position, bf: c.backdropFilter || c.webkitBackdropFilter } }""")
        self.assertEqual(g["h"], "22px")
        self.assertEqual(g["pe"], "none", "the fade must not catch taps")
        self.assertIn("blur", g["bf"])

    def test_chat_list_filters_are_two_switches_in_one_row_the_list_is_at_most_three_fifths_wide_and_order_never_falls_back(self):
        page = self.new_page()
        FakeOllama(page)
        chats = [{"id": i, "title": t, "ts": "x", "model": "gemma2:2b", "provider": "ollama", "mode": "wilson", "messages": [{"role": "user", "content": "q"}]} for i, t in ((1, "Zeta"), (2, "Alpha"))]
        page.goto(self.srv.base + "/dashboard.html")
        page.evaluate("c => localStorage.setItem('heinz_chats', JSON.stringify(c))", chats)
        page.reload()
        page.wait_for_function("window.HeinzStore && document.getElementById('chats-open')")
        page.click("#chats-open")
        page.wait_for_function("document.querySelector('#drawer').getBoundingClientRect().left >= -1")
        g = page.evaluate("""() => { const a = document.getElementById('chats-scope').getBoundingClientRect(), b = document.getElementById('chats-sort').getBoundingClientRect(), d = document.getElementById('drawer').getBoundingClientRect(), s = document.querySelector('#drawer .srch').getBoundingClientRect(), tx = document.querySelector('#chats-sort span').getBoundingClientRect();
            return { aMid: a.top + a.height / 2, bMid: b.top + b.height / 2, aH: a.height, txH: tx.height, searchBottom: s.bottom, aTop: a.top, drawerW: d.width, vw: innerWidth, ph: document.getElementById('chat-search').placeholder, val: document.getElementById('chat-search').value } }""")
        self.assertAlmostEqual(g["aMid"], g["bMid"], delta=3, msg="both switches sit in one row")
        self.assertGreaterEqual(g["aTop"], g["searchBottom"] - 1, "switches sit below the search row")
        self.assertLessEqual(g["aH"], g["txH"] + 14, "switch row stays low")
        self.assertEqual(g["ph"], "", "search shows only the magnifier, no text")
        self.assertLessEqual(g["drawerW"], g["vw"] * 0.6 + 1)
        if page.get_attribute("#chats-sort span.active", "data-s") != "az":
            page.click("#chats-sort")
        page.click("#chat-search")
        page.fill("#chat-search", "a")
        page.fill("#chat-search", "")
        self.assertEqual(page.get_attribute("#chats-sort span.active", "data-s"), "az", "the chosen order stays shown, no fallback to latest")
        page.reload()
        page.wait_for_function("window.HeinzStore && document.getElementById('chats-open')")
        page.click("#chats-open")
        self.assertEqual(page.get_attribute("#chats-sort span.active", "data-s"), "az")

    def test_manifest_and_service_worker_installable(self):
        page = self.new_page()
        page.goto(self.srv.base + "/")
        href = page.get_attribute("link[rel=manifest]", "href")
        m = page.evaluate("h => fetch(h).then(r => r.json())", href)
        self.assertEqual(m["display"], "standalone")
        for icon in m["icons"]:
            r = page.request.get(self.srv.base + icon["src"])
            self.assertEqual(r.status, 200, icon["src"])
        self.assertEqual(page.request.get(self.srv.base + "/sw.js").status, 200)


    # ---------- Entwurf (Strang AIUIheinz-Fix-Zustand, 30.11.2026): Eingabe, Quelltext, Person überleben Neuladen (Android entlädt die Seite) ----------
    DRAFT_HIDE = "Object.defineProperty(document, 'visibilityState', {value: 'hidden', configurable: true}); document.dispatchEvent(new Event('visibilitychange'))"
    DRAFT_READ = "async (k) => { await HeinzStore.reload(k); return HeinzStore.get(k, null); }"

    def draft_flush(self, page, key="heinz_entwurf_dashboard"):
        """the page goes to the background (visibilitychange hidden); returns the stored draft once it is in IndexedDB"""
        page.evaluate(self.DRAFT_HIDE)
        d = page.evaluate(self.DRAFT_READ, key)
        page.evaluate("Object.defineProperty(document, 'visibilityState', {value: 'visible', configurable: true})")
        return d

    def draft_assign_config(self, page, model="gemma2:2b", person="creative", ctx=4096):
        """a configuration assigned to the model: a cold start loads it (person, prompt, tone, runtime) and shows the band 'loaded'"""
        return page.evaluate("""([m, p, c]) => { const cfg = HeinzProviders.saveConfig({name: 'Cold ' + p, provider: 'ollama', model: m, person: p, prompt: 'Config prompt', tone: {temperature: 0.2, top_p: 0.5, top_k: 10}, stop: [], runtime: {ctx: c, threads: 3}});
            HeinzProviders.setModelConfig('ollama', m, cfg.id); return cfg.id; }""", [model, person, ctx])

    def test_draft_brings_back_person_text_prompt_and_tone_after_a_reload_and_the_assigned_configuration_does_not_overwrite_them(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.draft_assign_config(page)
        # the user works: Audit, source text, prompt text, own tone; context window set by hand
        page.click("#mode-bar [data-mode=audit]")
        page.fill("#context", "SOURCE TEXT to audit")
        page.fill("#query", "Check the safety notes")
        page.evaluate("var e=document.getElementById('param-temp'); e.value=0.35; e.dispatchEvent(new Event('input', {bubbles: true})); var c=document.getElementById('param-ctx'); c.value=6144; c.dispatchEvent(new Event('input', {bubbles: true}))")
        threads = page.input_value("#param-threads")
        chats_before = page.evaluate("JSON.stringify([HeinzStore.get('heinz_chats', []), HeinzStore.get('heinz_current', null)])")
        d = self.draft_flush(page)
        self.assertEqual((d["person"], d["eingabe"], d["kontext"]), ("audit", "Check the safety notes", "SOURCE TEXT to audit"))
        self.assertNotIn("ctx", json.dumps(d), "the runtime (context window, threads) is never part of the draft")
        # the app is unloaded in the background and comes back: reload
        page.reload()
        self.assertEqual(page.evaluate("HeinzDashboard.settings.mode"), "audit", "the person is not reset to Heinz and not replaced by the assigned configuration")
        self.assertEqual(page.input_value("#query"), "Check the safety notes")
        self.assertEqual(page.input_value("#context"), "SOURCE TEXT to audit")
        page.wait_for_timeout(1500)   # the model list is there: the assigned configuration would have loaded by now
        self.assertEqual(page.evaluate("HeinzDashboard.settings.mode"), "audit")
        self.assertTrue(glocke_leer(page, "cfg-auto"), "no band 'loaded …': the draft is restored, not the configuration")
        self.assertTrue(not glocke_leer(page, "draft-note"))
        self.assertEqual(page.evaluate("HeinzDashboard.settings.params.temp"), 0.35, "the user's tone stays")
        self.assertEqual(page.input_value("#param-ctx"), "6144", "context window and threads are not touched by the draft")
        self.assertEqual(page.input_value("#param-threads"), threads)
        self.assertEqual(page.evaluate("JSON.stringify([HeinzStore.get('heinz_chats', []), HeinzStore.get('heinz_current', null)])"), chats_before, "the draft changes no conversation")
        self.assertEqual(self.errors, [])
        # a model change afterwards still loads the configuration of the new model
        cid = self.draft_assign_config(page, "qwen2.5:3b", "wilson", 2048)
        self.set_model(page, "qwen2.5:3b")
        page.wait_for_function("HeinzDashboard.settings.mode === 'wilson'")
        self.assertTrue(not glocke_leer(page, "cfg-auto"))
        self.assertIn("loaded with qwen2.5:3b", glocke_text(page, "cfg-auto"))

    def test_without_a_draft_the_assigned_configuration_loads_at_the_start_as_before(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        self.draft_assign_config(page)
        page.click("#mode-bar [data-mode=audit]")   # a person alone is no draft: nothing unsent
        self.assertIsNone(self.draft_flush(page))
        page.reload()
        page.wait_for_function("HeinzDashboard.settings.mode === 'creative'", timeout=15000)
        glocke_wait(page, "cfg-auto")
        self.assertIn("loaded with gemma2:2b", glocke_text(page, "cfg-auto"))
        self.assertTrue(glocke_leer(page, "draft-note"))

    def test_draft_older_than_twelve_hours_is_dropped_and_the_start_stays_on_heinz(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.evaluate("HeinzStore.set('heinz_entwurf_dashboard', {v: 1, ts: Date.now() - 13 * 3600 * 1000, person: 'audit', eingabe: 'old', kontext: 'old source', ton: null, ownOn: false, ownPrompt: ''})")
        page.reload()
        self.assertEqual(page.evaluate("HeinzDashboard.settings.mode"), "heinz")
        self.assertEqual(page.input_value("#query"), "")
        self.assertEqual(page.input_value("#context"), "")
        self.assertTrue(glocke_leer(page, "draft-note"))
        self.assertIsNone(page.evaluate(self.DRAFT_READ, "heinz_entwurf_dashboard"), "an expired draft is deleted")
        # a fresh one (11 hours) still counts
        page.evaluate("HeinzStore.set('heinz_entwurf_dashboard', {v: 1, ts: Date.now() - 11 * 3600 * 1000, person: 'audit', eingabe: 'fresh', kontext: 'src', ton: null, ownOn: false, ownPrompt: ''})")
        page.reload()
        self.assertEqual(page.input_value("#query"), "fresh")
        self.assertEqual(page.evaluate("HeinzDashboard.settings.mode"), "audit")

    def test_sending_empties_the_draft_and_discard_goes_back_to_a_cold_start(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.fill("#query", "Half a question")
        self.assertEqual(self.draft_flush(page)["eingabe"], "Half a question")
        page.click("#send-btn")
        page.wait_for_function("document.querySelectorAll('.msg-assistant').length > 0 && !document.querySelector('#send-btn').classList.contains('stopping')")
        self.assertIsNone(self.draft_flush(page), "sending deletes the draft (no source text left)")
        # discard: the draft is gone and the page starts cold
        self.draft_assign_config(page)
        page.click("#mode-bar [data-mode=audit]")
        page.fill("#context", "SOURCE"); page.fill("#query", "Q")
        self.assertIsNotNone(self.draft_flush(page))
        page.reload()
        self.assertTrue(not glocke_leer(page, "draft-note"))
        with page.expect_navigation():
            page.click("#bell")
            page.click(".mv-row[data-id='draft-note'] .pill")
        page.wait_for_function("window.HeinzDashboard && HeinzDashboard.ready === true", timeout=15000)
        page.wait_for_function("HeinzDashboard.settings.mode === 'creative'", timeout=15000)   # cold start: the assigned configuration loads
        self.assertEqual(page.input_value("#query"), "")
        self.assertIsNone(page.evaluate(self.DRAFT_READ, "heinz_entwurf_dashboard"))

    def test_an_open_conversation_of_the_draft_person_stays_open_with_its_scroll_position(self):
        page = self.new_page(chunks=("Line\n\n" * 60,))
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.click("#mode-bar [data-mode=audit]")
        page.fill("#context", "SOURCE TEXT")
        self.send(page, "First question")
        page.evaluate("document.getElementById('chat-container').scrollTop = 0")
        page.fill("#query", "Next question")
        d = self.draft_flush(page)
        self.assertEqual(d["scroll"]["unten"], False)
        page.reload()
        self.assertEqual(page.evaluate("HeinzDashboard.settings.mode"), "audit")
        self.assertEqual(page.evaluate("HeinzDashboard.chatHistory.length"), 2, "the conversation did not move to the list")
        self.assertEqual(page.input_value("#context"), "SOURCE TEXT")
        self.assertEqual(page.input_value("#query"), "Next question")
        self.assertEqual(page.evaluate("document.getElementById('chat-container').scrollTop"), 0)

    def test_drafts_stay_on_the_device_and_out_of_every_backup(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.fill("#query", "private text")
        self.assertIsNotNone(self.draft_flush(page))
        for with_keys in ("false", "true"):
            keys = page.evaluate("async () => Object.keys(await HeinzStore.exportAll(%s))" % with_keys)
            self.assertEqual([k for k in keys if k.startswith("heinz_entwurf")], [])
        page.evaluate("HeinzStore.importAll({heinz_entwurf_dashboard: JSON.stringify({v: 1, ts: Date.now(), eingabe: 'from a backup'})})")
        page.wait_for_timeout(200)
        page.reload()
        self.assertEqual(page.input_value("#query"), "private text", "a backup does not bring drafts in")

    def test_the_draft_is_written_after_a_pause_and_not_with_every_key(self):
        page = self.new_page()
        page.goto(self.srv.base + "/dashboard.html")
        page.wait_for_function("document.querySelectorAll('#model-select option').length == 3")
        page.evaluate("() => { window.__writes = 0; const o = HeinzStore.set; HeinzStore.set = function (k, v) { if (k === 'heinz_entwurf_dashboard') window.__writes++; return o.apply(this, arguments); }; }")
        page.click("#query")
        page.keyboard.type("typing fast", delay=20)
        self.assertEqual(page.evaluate("window.__writes"), 0, "nothing is written while typing")
        page.wait_for_timeout(900)
        self.assertEqual(page.evaluate("window.__writes"), 1, "one write after the pause")

    def test_heinz_chat_brings_back_the_unsent_message_and_sending_clears_it(self):
        page = self.new_page()
        page.goto(self.srv.base + "/chat.html")
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.wait_for_function("document.getElementById('mod-t').textContent.indexOf('gemma2:2b') >= 0")
        page.fill("#q", "Half written message")
        d = self.draft_flush(page, "heinz_entwurf_chat")
        self.assertEqual(d["eingabe"], "Half written message")
        page.reload()
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        self.assertEqual(page.input_value("#q"), "Half written message")
        glocke_wait(page, "draft-note")
        page.click("#send")
        page.wait_for_selector("#log .msg.a")
        self.assertIsNone(self.draft_flush(page, "heinz_entwurf_chat"), "sending deletes the draft")
        # discard
        page.fill("#q", "Another one")
        self.draft_flush(page, "heinz_entwurf_chat")
        page.reload()
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        glocke_wait(page, "draft-note")
        page.click("#bell")
        page.click(".mv-row[data-id='draft-note'] .pill")
        self.assertEqual(page.input_value("#q"), "")
        self.assertTrue(glocke_leer(page, "draft-note"))
        self.assertIsNone(page.evaluate(self.DRAFT_READ, "heinz_entwurf_chat"))
        # older than twelve hours: dropped
        page.evaluate("HeinzStore.set('heinz_entwurf_chat', {v: 1, ts: Date.now() - 13 * 3600 * 1000, eingabe: 'old', chatId: 0, scroll: {top: 0, unten: true}})")
        page.reload()
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        self.assertEqual(page.input_value("#q"), "")
        self.assertEqual(self.errors, [])


def load_tests(loader, tests, pattern):
    """HEINZ_SHARD=<i>/<n>: run only every n-th test (counted by name), so run_all.sh can run the page tests in parallel processes.
    Each process starts its own server on its own port; the tests do not share state."""
    shard = os.environ.get("HEINZ_SHARD")
    gruppe = os.environ.get("HEINZ_GRUPPE", "all")   # kern | <werkzeug-id> | all (Zuordnung: tests/gruppen.json)
    if not shard and gruppe == "all":
        return tests
    i, n = (int(x) for x in shard.split("/")) if shard else (0, 1)
    flat = []
    def walk(s):
        for t in s:
            walk(t) if isinstance(t, unittest.TestSuite) else flat.append(t)
    walk(tests)
    if gruppe != "all":
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import gruppen
        g = gruppen.laden()
        eigene = set(gruppen.alle_seitentests(g)) if gruppe == "kern" else set(gruppen.seitentests(gruppe, g))
        flat = [t for t in flat if ((t.id().rsplit(".", 1)[-1] in eigene) != (gruppe == "kern"))]
    suite = unittest.TestSuite()
    for k, t in enumerate(sorted(flat, key=lambda t: t.id())):
        if k % n == i:
            suite.addTest(t)
    return suite


if __name__ == "__main__":
    unittest.main(verbosity=2)
