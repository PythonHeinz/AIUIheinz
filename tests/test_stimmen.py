"""Seite „Stimmen“ und HeinzProviders.speak (Browser-Adapter) mit nachgebauter speechSynthesis. Echte Stimmen gibt es nur am Gerät."""
import json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server, own_voice
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "/tools/stimmen/index.html"
FAKE = """
window.__said = []; window.__voices = [
  {voiceURI: 'de-lokal', name: 'Anna', lang: 'de_DE', localService: true},
  {voiceURI: 'de-netz', name: 'Berta Netz', lang: 'de-DE', localService: false},
  {voiceURI: 'en-lokal', name: 'Carol', lang: 'en-US', localService: true}];
const fake = { getVoices: () => window.__voices, addEventListener() {}, removeEventListener() {}, cancel() {},
  speak(u) { window.__said.push({ text: u.text, voice: u.voice && u.voice.voiceURI, rate: u.rate }); setTimeout(() => u.onend && u.onend(), 5); } };
Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
window.SpeechSynthesisUtterance = function (t) { this.text = t; };
"""
SPEAK = """async ([voice, text, opts]) => { const m = await import('/lib/providers.js');
  try { return await m.HeinzProviders.speak(voice, text, opts); } catch (e) { return { code: e.code }; } }"""


class StimmenTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server(); cls.server.start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def setUp(self):
        self.ctx = self.browser.new_context(viewport={"width": 426, "height": 803})
        self.ctx.add_init_script(FAKE)
        self.ctx.add_init_script("localStorage.getItem('heinz_settings') || localStorage.setItem('heinz_settings', JSON.stringify({lang: 'de'}))")
        self.page = self.ctx.new_page()
        self.errors, self.outside = [], []
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.on("request", lambda r: None if r.url.startswith(self.server.base) else self.outside.append(r.url))
        self.page.goto(self.server.base + URL)
        self.page.wait_for_selector("#voices .st-voice")

    def tearDown(self):
        self.ctx.close()
        self.assertEqual(self.errors, [])
        self.assertEqual(self.outside, [])

    def said(self):
        return self.page.evaluate("window.__said")

    def test_tool_json_and_hub_entry(self):
        with open(os.path.join(ROOT, "tools", "stimmen", "tool.json"), encoding="utf-8") as fh:
            tool = json.load(fh)
        self.assertEqual(tool["id"], "stimmen")
        with open(os.path.join(ROOT, "index.html"), encoding="utf-8") as fh:
            self.assertIn("'stimmen'", fh.read())

    def test_automatic_takes_the_offline_voice_and_the_rate(self):
        self.page.fill("#rate", "1.5")
        self.page.fill("#text", "Hallo. Noch ein Satz.")
        self.page.click("#say")
        self.page.wait_for_function("window.__said.length > 0")
        self.assertEqual(self.said()[0], {"text": "Hallo. Noch ein Satz.", "voice": "de-lokal", "rate": 1.5})

    def test_network_voice_is_blocked_without_allow_online(self):
        r = self.page.evaluate(SPEAK, ["browser:de-netz", "Hallo", {}])
        self.assertEqual(r, {"code": "ONLINE_BLOCKED"})
        self.assertEqual(self.said(), [])
        self.page.evaluate("localStorage.setItem('heinz_online', 'true')")
        self.page.evaluate(SPEAK, ["browser:de-netz", "Hallo", {}])
        self.assertEqual(self.said()[0]["voice"], "de-netz")

    def test_no_offline_voice_for_the_language(self):
        r = self.page.evaluate(SPEAK, [None, "Bonjour", {"lang": "fr"}])
        self.assertEqual(r, {"code": "NO_LOCAL_VOICE"})
        self.assertEqual(self.said(), [])

    def test_default_voice_is_kept(self):
        self.page.check("#all")
        self.page.click("#voices details[data-sprache='en'] summary")     # weitere Sprachen stehen zugeklappt
        self.page.check("input[value='browser:en-lokal']")
        self.page.reload()
        self.page.wait_for_selector("#voices .st-voice")
        self.assertTrue(self.page.is_checked("input[value='browser:en-lokal']"))
        self.page.click("#say")
        self.page.wait_for_function("window.__said.length > 0")
        self.assertEqual(self.said()[0]["voice"], "en-lokal")

    def test_long_text_is_split(self):
        self.page.evaluate(SPEAK, [None, "Das ist ein Satz mit etwas Text. " * 20, {"lang": "de"}])
        said = self.said()
        self.assertGreater(len(said), 1)
        self.assertTrue(all(len(x["text"]) <= 200 for x in said))

    def test_a_saved_voice_gets_more_recordings(self):
        p = self.page
        p.evaluate("""async () => { const T = await import('/tools/stimmen/ton.js'), S = (await import('/lib/shared/stimmen.js')).HeinzStimmen;
          await S.legen({ id: 'vx', ts: 5, name: 'Me', sprache: 'de-DE', dienst: 'openrouter', clips: [{ blob: T.wav(new Float32Array(T.RATE * 11)), vorlage: 'alt', sekunden: 11 }],
            zustimmung: { eigene: true, bestaetigt: true, datum: '2026-12-25' } }); }""")
        p.reload()
        p.click("#tab-own")
        self.assertIn("1/3 Aufnahmen", p.inner_text("#own"))
        p.click("#own .st-mehr")
        p.wait_for_selector("#wizard")
        self.assertEqual((p.input_value("#a-name"), p.inner_text("#a-save")), ("Me", "Änderungen speichern"))
        self.assertIn("2 von 3", p.inner_text("#a-lies"))
        self.assertIn("Zwischen den Sträuchern", p.input_value("#a-text"))
        self.assertTrue(p.is_disabled("#a-save"))                  # neue Zustimmung nötig
        p.click("#a-clips .a-del")                                 # Platz 1 wird frei: wieder der erste Text
        self.assertIn("Nebel", p.input_value("#a-text"))
        p.locator("#a-steps button").nth(2).click()                # Felder antippen: Reihenfolge frei
        self.assertIn("Peter packt", p.input_value("#a-text"))
        self.assertIn("3 von 3", p.inner_text("#a-lies"))
        p.fill("#a-text", "Mein eigener Satz.")
        p.locator("#a-steps button").nth(1).click()
        self.assertIn("Zwischen", p.input_value("#a-text"))
        p.locator("#a-steps button").nth(2).click()
        self.assertEqual(p.input_value("#a-text"), "Mein eigener Satz.")
        p.click("#a-open")                                         # Abbrechen lässt die Stimme, wie sie war
        self.assertIn("1/3 Aufnahmen", p.inner_text("#own"))
        p.click("#own .st-mehr")
        p.wait_for_selector("#wizard")
        p.fill("#a-name", "Me neu")
        p.check("#a-ok")
        p.click("#a-save")
        p.wait_for_function("document.querySelector('#own').textContent.includes('Me neu')")
        r = p.evaluate("async () => { const S = (await import('/lib/shared/stimmen.js')).HeinzStimmen; return (await S.liste()).map((v) => [v.id, v.ts, v.clips]); }")
        self.assertEqual(r, [["vx", 5, 1]])                        # dieselbe Stimme, keine zweite

    def test_three_tabs_show_one_area_at_a_time(self):
        p = self.page
        sichtbar = lambda: [n for n in ("read", "own", "ai", "probe") if p.is_visible(f"#t-{n}")]
        self.assertEqual(sichtbar(), ["read"])
        p.click("#tab-own")
        self.assertEqual(sichtbar(), ["own"])
        self.assertIn("0/20", p.inner_text("#tab-own"))
        p.click("#a-open")                                        # Unteransicht: Liste weg, Formular da
        self.assertEqual((p.is_visible("#wizard"), p.is_visible("#own-view"), p.inner_text("#a-open")), (True, False, "Abbrechen"))
        self.assertTrue(p.is_disabled("#a-save"))
        p.click("#a-open")
        self.assertEqual((p.is_visible("#wizard"), p.is_visible("#own-view")), (False, True))
        p.click("#tab-ai")
        self.assertEqual(sichtbar(), ["ai"])
        p.click("#tab-probe")
        self.assertEqual(sichtbar(), ["probe"])

    def test_own_voices_limit_consent_and_delete(self):
        r = self.page.evaluate("""async () => {
          const m = await import('/lib/shared/stimmen.js'), S = m.HeinzStimmen, out = [];
          const v = (n) => ({ name: 'Stimme ' + n, sprache: 'de-DE', dienst: 'openrouter', clips: [{ blob: new Blob([new Uint8Array(1000)], { type: 'audio/wav' }), vorlage: 'x', sekunden: 10 }],
                              zustimmung: { eigene: true, bestaetigt: true, datum: '2026-12-25' } });
          const nein = v(0); delete nein.zustimmung;
          try { await S.legen(nein); } catch (e) { out.push(e.code); }
          const alle = await Promise.allSettled(Array.from({ length: 21 }, (x, i) => i + 1).map((n) => S.legen(v(n))));
          out.push(alle.filter((x) => x.status === 'fulfilled').length, alle.filter((x) => x.status === 'rejected')[0].reason.code);
          const sich = await import('/lib/shared/sicherung.js');
          out.push((await sich.HeinzSicherung.uebersicht()).dbs.some((d) => d.name === 'heinz_stimmen'));
          return out; }""")
        self.assertEqual(r, ["NO_CONSENT", 20, "VOICES_FULL", False])
        self.page.reload()
        self.page.click("#tab-own")
        self.page.wait_for_selector("#own .st-voice")
        self.assertIn("20/20", self.page.inner_text("#own-h"))
        self.assertTrue(self.page.is_disabled("#a-open"))
        self.page.locator("#own .st-del").first.click(); self.page.locator("#own .st-del").first.click()
        self.page.wait_for_function("document.querySelectorAll('#own .st-voice').length === 19")

    def test_wav_and_quality_check(self):
        r = self.page.evaluate("""async () => { const T = await import('/tools/stimmen/ton.js');
          const x = new Float32Array(T.RATE * 12); for (let i = T.RATE; i < x.length; i++) x[i] = 0.3 * Math.sin(i / 8);
          const b = T.wav(x), v = new DataView(await b.arrayBuffer()), y = await T.dekodiere(b);
          return [v.getUint32(24, true), v.getUint16(22, true), v.getUint16(34, true), b.size, y.length,
                  T.pruefe(x).warnungen, T.pruefe(new Float32Array(T.RATE * 3)).warnungen, T.pruefe(x.map(() => 0.02)).warnungen.includes('rauschen')]; }""")
        self.assertEqual(r, [24000, 1, 16, 44 + 576000, 288000, [], ["kurz", "leise", "rauschen"], True])

    def test_own_voice_through_openrouter_is_simulated(self):
        """Simulierter OpenRouter: Mauer, Kostenhinweis, Referenz in der Anfrage, Zwischenspeicher, Tagesgrenze, Hörprobe."""
        sent = []
        wav = self.page.evaluate("""async () => { const T = await import('/tools/stimmen/ton.js');
          const S = (await import('/lib/shared/stimmen.js')).HeinzStimmen;
          const x = new Float32Array(T.RATE * 12).map((v, i) => 0.3 * Math.sin(i / 8));
          await S.legen({ name: 'me', sprache: 'de-DE', dienst: 'openrouter', clips: [{ blob: T.wav(x), vorlage: 'Vorlage eins', sekunden: 12 }, { blob: T.wav(x), vorlage: 'Vorlage zwei', sekunden: 12 }],
            zustimmung: { eigene: true, bestaetigt: true, datum: '2026-12-26' } });
          return Array.from(new Uint8Array(await T.wav(x.slice(0, 2400)).arrayBuffer())); }""")

        def route(r):
            if r.request.url.endswith("/endpoints"):
                can = "no-clone" not in r.request.url and "s2.1-pro-free" not in r.request.url
                return r.fulfill(json={"data": {"endpoints": [{"supports_voice_cloning": can}]}}, headers={"Access-Control-Allow-Origin": "*"})
            if r.request.method == "OPTIONS":
                return r.fulfill(status=204, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"})
            body = r.request.post_data_json
            sent.append(body)
            data = bytes(2400) if body["response_format"] == "pcm" else bytes(wav)
            r.fulfill(body=data, content_type="audio/pcm" if body["response_format"] == "pcm" else "audio/wav", headers={"Access-Control-Allow-Origin": "*"})

        self.page.route("https://openrouter.ai/**", route)
        self.page.reload()
        self.page.check("#voices input[value^='own:']")
        self.page.click("#say")                                   # „Online erlauben“ aus: Browser-Stimme als Rückfall, nichts geht hinaus
        self.page.wait_for_function("document.getElementById('msg').textContent.includes('Browser-Stimme benutzt')")
        self.assertEqual(sent, [])
        self.page.evaluate("() => { localStorage.setItem('heinz_online', 'true'); localStorage.setItem('heinz_keys', JSON.stringify({openrouter: 'test-key'})); }")
        self.page.click("#say")
        self.page.wait_for_selector("#k-cost", state="visible")
        self.assertEqual(sent, [])
        self.page.click("#k-send")
        self.page.wait_for_function("document.getElementById('msg').textContent === 'KI-Stimme'")
        self.assertEqual(len(sent), 1)
        ref = sent[0]["input_references"]
        self.assertEqual([p["type"] for p in ref], ["input_audio", "text"])
        self.assertTrue(ref[0]["input_audio"]["data"].startswith("data:audio/wav;base64,UklGR"))
        self.assertEqual((sent[0]["model"], sent[0]["response_format"], ref[1]["text"], "voice" in sent[0], "provider" in sent[0]),
                         ("fish-audio/s2.1-pro", "mp3", "Vorlage eins Vorlage zwei", False, False))
        self.page.wait_for_timeout(400)
        self.page.click("#say")                                   # zweites Mal aus dem Speicher
        self.page.wait_for_timeout(600)
        self.assertEqual(len(sent), 1)
        n = len(self.page.input_value("#text"))
        self.assertIn(str(n), self.page.inner_text("#k-used"))
        # Hörprobe: drei Modelle, eines davon schon gespeichert, eines ohne Klonfähigkeit
        self.page.click("#tab-ai")
        self.assertEqual(self.page.input_value("#k-satz"), self.page.input_value("#text"))
        for box in self.page.locator("#k-models input").all():
            box.uncheck()
        for m in ("fish-audio/s2.1-pro", "fish-audio/s2.1-pro-free:free", "heygen/heygen-voice-1"):
            self.page.check(f"#k-models input[value='{m}']")
        self.page.click("#k-run")
        self.page.wait_for_function("document.querySelectorAll('#k-rows .st-voice').length === 3 && document.getElementById('k-rows').textContent.split('fertig').length === 3", timeout=20000)
        rows = self.page.inner_text("#k-rows")
        self.assertIn("aus dem Speicher", rows)
        self.assertIn("keine Stimme nachbilden", rows)
        self.assertEqual([b["model"] for b in sent], ["fish-audio/s2.1-pro", "heygen/heygen-voice-1"])
        self.assertEqual(sent[1]["response_format"], "pcm")
        self.page.locator("#k-rows .k-use:not([disabled])").first.click()
        self.assertEqual(self.page.input_value("#k-model"), "heygen/heygen-voice-1")
        # nur die erste 20 Sekunden als ein Clip, ohne Text
        for m in ("fish-audio/s2.1-pro-free:free", "heygen/heygen-voice-1"):
            self.page.uncheck(f"#k-models input[value='{m}']")
        self.page.select_option("#k-len", "20")
        self.page.click("#k-run")
        self.page.wait_for_function("document.getElementById('k-rows').textContent.includes('fertig')", timeout=20000)
        self.assertEqual([p["type"] for p in sent[-1]["input_references"]], ["input_audio"])
        self.assertGreater(len(sent[-1]["input_references"][0]["input_audio"]["data"]), 1_200_000)
        self.assertGreater(len(ref[0]["input_audio"]["data"]), 1_400_000)      # normal: beide Aufnahmen aneinander
        # Tagesgrenze
        self.page.fill("#k-limit", "10")
        self.page.locator("#k-limit").dispatch_event("change")
        self.page.fill("#k-satz", "Ein ganz neuer Satz.")
        self.assertEqual(self.page.input_value("#text"), "Ein ganz neuer Satz.")
        count = len(sent)
        self.page.click("#k-run")
        self.page.wait_for_function("document.getElementById('k-rows').textContent.includes('Tagesgrenze')")
        self.assertEqual(len(sent), count)
        self.page.click("#tab-own")
        self.page.locator("#own .st-del").first.click(); self.page.locator("#own .st-del").first.click()
        self.page.wait_for_function("!document.querySelector('#own .st-voice')")
        self.assertEqual(self.page.evaluate("""() => new Promise((ok) => { const r = indexedDB.open('heinz_tts'); r.onsuccess = () => {
          const q = r.result.transaction('audio').objectStore('audio').count(); q.onsuccess = () => ok(q.result); }; })"""), 0)
        rest = [u for u in self.outside if not u.startswith(("https://openrouter.ai/", "blob:"))]
        self.assertEqual(rest, [])
        self.outside.clear()                                      # hier ist „Online erlauben“ an; nur OpenRouter wurde angesprochen

    def test_the_test_sheet_creates_single_hints_and_keeps_the_rating(self):
        sent = own_voice(self.page)
        self.page.reload()
        p = self.page
        p.click("#tab-probe")
        self.assertIn("0 von", p.inner_text("#p-count"))
        lachen = p.locator('.st-var[data-hinweis="[laughing]"]')
        lachen.locator(".st-play").click()
        p.wait_for_selector("#k-cost", state="visible")
        self.assertEqual(sent, [])
        p.click("#k-send")
        p.wait_for_function("!document.querySelector('.st-var small')")
        self.assertEqual(sent, ["Also, pass auf. [laughing] Jetzt geht es weiter."])
        lachen.locator('[data-note="ja"]').click()
        self.assertEqual(p.inner_text("#p-res"), "[laughing]")
        p.reload(); p.click("#tab-probe")
        self.assertEqual(lachen.locator('[data-note="ja"]').get_attribute("aria-pressed"), "true")
        p.select_option("#p-model", "heygen/heygen-voice-1")       # je Modell eigene Wertungen
        self.assertEqual(lachen.locator('[data-note="ja"]').get_attribute("aria-pressed"), "false")
        p.select_option("#p-model", "fish-audio/s2.1-pro")
        lachen.locator('[data-note="ja"]').click()                 # zweites Tippen nimmt zurück
        self.assertIn("Noch nichts", p.inner_text("#p-res"))
        self.assertLessEqual(p.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth"), 0)
        self.outside.clear()                                       # „Online erlauben“ an: nur der simulierte OpenRouter

    def test_long_text_with_own_voice_goes_in_parts_and_can_be_stopped(self):
        sent = own_voice(self.page)
        self.page.reload()
        r = self.page.evaluate("""async () => { const P = window.HeinzProviders; P.confirmSpeechCost();
          const text = Array.from({ length: 90 }, (v, i) => 'Satz ' + i + ' mit einigen Wörtern darin und mehr. ').join('');
          const a = await P.speak(null, text, { lang: 'de' });
          const p = P.speak(null, text + 'Noch einer.', { lang: 'de', onAudio: () => P.stopSpeaking() });
          return [a.stopped, (await p).stopped]; }""")
        self.assertEqual(r, [False, True])
        self.assertEqual(len(sent[:3]), 3)                        # rund 3900 Zeichen: drei Abschnitte
        self.assertTrue(all(len(x) <= 1500 for x in sent))
        self.page.wait_for_timeout(300)
        self.outside.clear()

    def test_a_broken_connection_is_tried_once_more(self):
        sent = own_voice(self.page)
        kaputt = []

        def einmal(r):
            if r.request.method == "POST" and not kaputt:
                kaputt.append(1)
                return r.abort()
            r.fallback()

        self.page.context.route("https://openrouter.ai/**/audio/speech", einmal)
        self.page.reload()
        ok = self.page.evaluate("async () => { const P = window.HeinzProviders; P.confirmSpeechCost(); return (await P.speak(null, 'Ein kurzer Satz.', { lang: 'de' })).stopped; }")
        self.assertEqual((ok, len(kaputt), len(sent)), (False, 1, 1))
        self.page.wait_for_timeout(300)
        self.outside.clear()

    def test_listening_test_restarted_while_the_cost_notice_is_open(self):
        """Gemeldet am 26.12.: zweites „Hörprobe starten“ bei offenem Kostenhinweis ließ die erste Zeile verschwinden. Dazu Zeitlimit und erneutes Anhören."""
        wav = self.page.evaluate("""async () => { const T = await import('/tools/stimmen/ton.js');
          const S = (await import('/lib/shared/stimmen.js')).HeinzStimmen, x = new Float32Array(T.RATE * 11);
          await S.legen({ name: 'me', sprache: 'de-DE', dienst: 'openrouter', clips: [{ blob: T.wav(x), vorlage: 'v', sekunden: 11 }], zustimmung: { eigene: true, bestaetigt: true, datum: '2026-12-26' } });
          localStorage.setItem('heinz_online', 'true'); localStorage.setItem('heinz_keys', JSON.stringify({openrouter: 'test-key'}));
          return Array.from(new Uint8Array(await T.wav(x.slice(0, 2400)).arrayBuffer())); }""")
        sent, haengt = [], []

        def route(r):
            cors = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"}
            if r.request.url.endswith("/endpoints"):
                return r.fulfill(json={"data": {"endpoints": [{"supports_voice_cloning": True}]}}, headers=cors)
            if r.request.method == "OPTIONS":
                return r.fulfill(status=204, headers=cors)
            sent.append(r.request.post_data_json["model"])
            if haengt:
                return                                            # keine Antwort: das Zeitlimit muss greifen
            r.fulfill(body=bytes(wav), content_type="audio/wav", headers=cors)

        self.page.route("https://openrouter.ai/**", route)
        self.page.reload()
        self.page.wait_for_selector("#k-who option", state="attached")
        self.page.click("#tab-ai")
        self.page.click("#k-run")
        self.page.wait_for_selector("#k-cost", state="visible")
        self.assertIn("wartet auf Bestätigung", self.page.inner_text("#k-rows"))
        self.assertEqual(self.page.evaluate("document.getElementById('k-cost').nextElementSibling.id"), "k-rows")
        self.page.click("#k-run")                                 # zweites Mal, Hinweis noch offen
        self.page.wait_for_selector("#k-cost", state="visible")
        self.page.click("#k-send")
        self.page.wait_for_function("document.getElementById('k-rows').textContent.split('fertig').length === 4", timeout=20000)
        self.assertEqual(self.page.locator("#k-rows .st-voice").count(), 3)
        self.assertEqual(len(sent), 3)
        self.page.locator("#k-rows .k-again").first.click()       # nochmal hören: aus dem Speicher
        self.page.wait_for_timeout(500)
        self.assertEqual(len(sent), 3)
        haengt.append(True)
        code = self.page.evaluate("""async () => { const P = (await import('/lib/providers.js')).HeinzProviders, v = (await P.voices()).find((x) => x.own);
          try { await P.speak(v.id, 'Neuer Satz.', { timeoutMs: 400 }); return 'ok'; } catch (e) { return e.code; } }""")
        self.assertEqual(code, "TIMEOUT")
        rest = [u for u in self.outside if not u.startswith(("https://openrouter.ai/", "blob:"))]
        self.assertEqual(rest, [])
        self.outside.clear()



class AufnahmeTests(unittest.TestCase):
    """Echter MediaRecorder mit dem nachgebauten Mikrofon von Chromium; das Handy-Mikrofon prüft nur der Entwickler."""

    @classmethod
    def setUpClass(cls):
        cls.server = Server(); cls.server.start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def test_record_save_and_stays_on_the_device(self):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803}, permissions=["microphone"])
        ctx.add_init_script("localStorage.setItem('heinz_settings', JSON.stringify({lang: 'de'}))")
        page = ctx.new_page()
        errors, outside = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: None if r.url.startswith((self.server.base, "blob:")) else outside.append(r.url))
        page.goto(self.server.base + URL)
        page.click("#tab-own")
        page.click("#a-open")
        page.click("#a-rec"); page.wait_for_timeout(1500); page.click("#a-rec")          # zu kurz
        page.wait_for_function("document.getElementById('a-msg').textContent.includes('Zu kurz')")
        self.assertEqual(page.locator("#a-clips .st-voice").count(), 0)
        page.fill("#a-text", "I gang jetzt hoim und trink no a Tass Kaffee.")             # eigener Text statt des Vorschlags
        page.click("#a-rec"); page.wait_for_timeout(11000); page.click("#a-rec")
        page.wait_for_selector("#a-clips .st-voice")
        self.assertNotIn("hoim", page.input_value("#a-text"))                           # nächste Aufnahme: neuer Vorschlag
        self.assertIn("2 von 3", page.inner_text("#a-lies"))
        page.click("#a-clips .a-play")
        self.assertEqual(page.get_attribute("#a-clips .a-play", "aria-pressed"), "true")
        page.click("#a-clips .a-play")                                                  # zweites Tippen hält an
        self.assertEqual(page.get_attribute("#a-clips .a-play", "aria-pressed"), "false")
        page.check("#a-frei")                                                           # zweite Aufnahme frei gesprochen: ohne Vorlesetext
        self.assertTrue(page.is_hidden("#a-text"))
        page.click("#a-rec"); page.wait_for_timeout(11000); page.click("#a-rec")
        page.wait_for_function("document.querySelectorAll('#a-clips .st-voice').length === 2")
        self.assertIn("frei", page.inner_text("#a-clips .st-voice >> nth=1"))
        self.assertTrue(page.is_disabled("#a-save"))
        page.check("#a-ok")
        page.click("#a-save")
        self.assertIn("Namen", page.inner_text("#a-msg"))
        page.fill("#a-name", "Heinz")
        page.uncheck("#a-ok")
        self.assertTrue(page.is_disabled("#a-save"))                                    # ohne Zustimmung nicht speicherbar
        page.check("#a-ok")
        page.click("#a-save")
        page.wait_for_selector("#own .st-voice")
        v = page.evaluate("""async () => { const S = (await import('/lib/shared/stimmen.js')).HeinzStimmen;
          const r = await S.holen((await S.liste())[0].id), h = new DataView(await r.clips[0].blob.arrayBuffer());
          return [r.name, r.sprache, r.zustimmung.eigene, h.getUint32(24, true), r.clips[0].sekunden > 9.5, r.clips[0].vorlage, r.clips[1].vorlage]; }""")
        self.assertEqual(v, ["Heinz", "de-DE", True, 24000, True, "I gang jetzt hoim und trink no a Tass Kaffee.", ""])
        self.assertTrue(page.is_hidden("#wizard"))
        page.click("#own .st-play")
        page.wait_for_function("document.querySelector('#own .st-play').getAttribute('aria-pressed') === 'true'")
        page.click("#own .st-play")
        page.wait_for_function("document.querySelector('#own .st-play').getAttribute('aria-pressed') === 'false'")
        page.click("#own .st-play")                                                     # Ende der Aufnahme setzt den Knopf zurück
        page.wait_for_function("document.querySelector('#own .st-play').getAttribute('aria-pressed') === 'true'")
        page.wait_for_function("document.querySelector('#own .st-play').getAttribute('aria-pressed') === 'false'", timeout=20000)
        page.click("#a-open")
        page.screenshot(path="/tmp/stimmen-aufnahme.png", full_page=True)
        ctx.close()
        self.assertEqual(errors, [])
        self.assertEqual(outside, [])


if __name__ == "__main__":
    unittest.main()
