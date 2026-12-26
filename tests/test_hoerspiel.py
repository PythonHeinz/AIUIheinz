"""Werkzeug Hörspiel: Stück lesen, Besetzung, Takes, Schätzung (ohne Netz); Erzeugen mit simuliertem OpenRouter. Die Szenenwerkstatt wird nicht verändert."""
import json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server, own_voice
from playwright.sync_api import sync_playwright

URL = "/tools/hoerspiel/index.html"
STORY = {"figuren": [{"id": "f1", "name": "Anna"}, {"id": "f2", "name": "Ben"}], "stuecke": [{"id": "s1", "name": "Hafen", "besetzung": ["f1", "f2"]}],
         "szenen": [{"id": "z1", "stueck": "s1", "titel": "Kai", "a": "f1", "b": "f2", "sprache": "de", "lage": "Es regnet.", "beitraege": [
             {"wer": "a", "text": "*sieht auf* Du bist (leise) spät. [pause:1.5] Warum?"},
             {"wer": "regie", "text": "Ein Schiff tutet."},
             {"wer": "b", "text": "Der Bus."}]},
             {"id": "z2", "stueck": "s1", "eltern": "z1", "titel": "Heim", "a": "f1", "b": "f2", "sprache": "de", "beitraege": [{"wer": "a", "text": "Komm."}]}]}


class HoerspielTests(unittest.TestCase):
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
        self.ctx.add_init_script("localStorage.getItem('heinz_settings') || localStorage.setItem('heinz_settings', JSON.stringify({lang: 'de'}))")
        self.page = self.ctx.new_page()
        self.errors, self.outside, self.outside_ok = [], [], False
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.on("request", lambda r: None if r.url.startswith(self.server.base) else self.outside.append(r.url))
        self.page.goto(self.server.base + URL)

    def tearDown(self):
        self.ctx.close()
        self.assertEqual(self.errors, [])
        self.assertEqual([u for u in self.outside if not (self.outside_ok and u.startswith('https://openrouter.ai/'))], [])

    def load(self, voice=True):
        self.page.evaluate("""async ([story, voice]) => {
          const S = (await import('/lib/store.js')).HeinzStore; await S.open(); await S.set('heinz_szenenwerkstatt', story);
          if (voice) await (await import('/lib/shared/stimmen.js')).HeinzStimmen.legen({ id: 'v1', name: 'Heinz', dienst: 'openrouter',
            clips: [{ blob: new Blob([new Uint8Array(48000 * 30)]) }], zustimmung: { bestaetigt: true } });
        }""", [STORY, voice])
        self.page.reload()
        self.page.wait_for_selector("#rollen .hs-rolle")

    def takes(self):
        self.page.evaluate("document.getElementById('takes-auf').open = true")
        self.page.wait_for_selector("#takes li")
        return self.page.locator("#takes li").all_inner_texts()

    def wert(self, name):
        return self.page.inner_text("[data-wert=%s]" % name)

    def test_empty(self):
        self.page.wait_for_selector("#leer:not([hidden])")
        self.assertIn("Szenenwerkstatt", self.page.inner_text("#leer"))

    def test_roles_and_takes(self):
        self.load()
        self.assertEqual(self.page.locator("#rollen .hs-kopf span:not(.hs-led)").all_inner_texts(), ["Erzähler", "Anna", "Ben"])
        text = " | ".join(x.replace("\n", ": ") for x in self.takes())
        self.assertEqual(text, "Erzähler: Es regnet. | Anna: Du bist spät. | Pause 1.5 s | Anna: Warum? | Ben: Der Bus. | Anna: Komm.")

    def test_directions_and_brackets(self):
        self.load()
        self.page.select_option("#regie", "erz")
        self.page.check("#klammern")
        text = " ".join(self.takes())
        for teil in ("sieht auf", "(leise)", "Ein Schiff tutet."):
            self.assertIn(teil, text)
        self.page.select_option("#regie", "eigen")
        self.assertEqual(self.page.locator("#rollen .hs-rolle").count(), 4)

    def test_cast_scope_and_estimate_are_kept(self):
        self.load()
        self.assertEqual(self.wert("bereit"), "0 von 3")
        self.assertEqual(self.wert("daten"), "–")
        for r in ("erz", "f1", "f2"):
            self.page.select_option("select[data-rolle=%s][data-feld=stimme]" % r, "v1")
        self.assertEqual(self.wert("bereit"), "3 von 3")
        self.assertEqual(self.wert("daten"), "7 MB")            # 5 Takes × 20 s × 48 kB × 4/3
        self.page.select_option("#referenz", "alles")
        self.assertEqual(self.wert("daten"), "10 MB")
        self.page.uncheck("input[data-szene=z2]")
        self.page.reload()
        self.page.wait_for_selector("#rollen .hs-rolle")
        self.assertFalse(self.page.is_checked("input[data-szene=z2]"))
        self.assertEqual(self.page.input_value("select[data-rolle=f1][data-feld=stimme]"), "v1")
        self.assertNotIn("Komm.", " ".join(self.takes()))

    def test_long_text_is_cut_at_sentences(self):
        r = self.page.evaluate("""async () => { const m = await import('/tools/hoerspiel/mod/takes.js');
          return [m.teileLang('Ein Satz hat hier Worte. '.repeat(60)), m.teileLang('x'.repeat(1300))]; }""")
        self.assertTrue(all(len(x) <= 600 and x.endswith(".") for x in r[0]))
        self.assertEqual([len(x) for x in r[1]], [600, 600, 100])

    def test_scene_workshop_data_is_not_changed(self):
        self.load()
        lies = "async () => { const S = (await import('/lib/store.js')).HeinzStore; await S.open(); return JSON.stringify(S.get('heinz_szenenwerkstatt')); }"
        vorher = self.page.evaluate(lies)
        self.page.select_option("select[data-rolle=f1][data-feld=stimme]", "v1")
        self.page.select_option("#regie", "erz")
        self.assertEqual(self.page.evaluate(lies), vorher)

    # ---- Schritt 2: Erzeugen mit simuliertem Dienst ----
    def cast(self, fail_on=None, limit=None):
        self.page.evaluate("async (story) => { const S = (await import('/lib/store.js')).HeinzStore; await S.open(); await S.set('heinz_szenenwerkstatt', story); }", STORY)
        sent = own_voice(self.page)
        if fail_on:
            def kaputt(r):
                if r.request.method == "POST" and fail_on["text"] and r.request.post_data_json["input"] == fail_on["text"]:
                    return r.fulfill(status=500, body="boom", headers={"Access-Control-Allow-Origin": "*"})
                r.fallback()
            self.page.context.route("https://openrouter.ai/api/v1/audio/speech", kaputt)
        if limit is not None:
            self.page.evaluate("n => localStorage.setItem('heinz_tts_grenze', String(n))", limit)
        self.page.reload()
        self.page.wait_for_selector("#rollen .hs-rolle")
        vid = self.page.eval_on_selector("select[data-rolle=erz][data-feld=stimme]", "s => s.options[1].value")
        for r in ("erz", "f1", "f2"):
            self.page.select_option("select[data-rolle=%s][data-feld=stimme]" % r, vid)
        self.outside_ok = True
        return sent

    def meldung(self, teil):
        self.page.wait_for_function("t => document.getElementById('meldung').textContent.includes(t)", arg=teil)

    def test_play_one_take_generates_once(self):
        sent = self.cast()
        self.takes()
        self.page.click("#takes [data-tat=spielen] >> nth=0")
        self.page.click("#frage-ja")
        self.page.wait_for_selector("#takes .hs-led.an")
        self.assertEqual(sent, ["Es regnet."])
        self.page.wait_for_function("() => document.querySelector('[data-wert=fertig]').textContent.startsWith('1 ')")
        self.page.click("#takes [data-tat=spielen] >> nth=0")
        self.page.wait_for_timeout(300)
        self.assertEqual(len(sent), 1)
        self.page.click("#takes [data-tat=neu] >> nth=0")
        self.page.wait_for_timeout(600)
        self.assertEqual(len(sent), 2)

    def test_no_voice_no_request_without_confirmation(self):
        sent = self.cast()
        self.page.click("#alle-erzeugen")
        self.page.click("#frage-nein")
        self.page.wait_for_selector("#alle-erzeugen:not([hidden])")
        self.assertEqual(sent, [])

    def test_online_off(self):
        sent = self.cast()
        self.page.evaluate("localStorage.setItem('heinz_online', 'false')")
        self.page.click("#alle-erzeugen")
        self.meldung("Online erlauben")
        self.assertEqual(sent, [])

    def test_generate_all_with_one_error_then_resume(self):
        kaputt = {"text": "Warum?"}
        sent = self.cast(fail_on=kaputt)
        self.page.click("#alle-erzeugen")
        self.page.click("#frage-ja")
        self.meldung("Gescheiterte Takes: 1")
        self.assertEqual(len(sent), 4)
        self.assertEqual(self.wert("fertig"), "4 von 5")
        kaputt["text"] = ""
        self.page.reload()                                       # wie ein Neustart: Fertiges bleibt
        self.page.wait_for_function("() => document.getElementById('alle-erzeugen').textContent === 'Rest erzeugen (1)'")
        self.page.click("#alle-erzeugen")
        self.meldung("Fertig.")
        self.assertEqual(sent[4:], ["Warum?"])
        self.assertEqual(self.wert("kosten"), "rund 0,00 US$")

    def test_cancel(self):
        sent = self.cast()
        self.page.context.route("https://openrouter.ai/api/v1/audio/speech",
                                lambda r: None if r.request.method == "POST" and r.request.post_data_json["input"] == "Warum?" else r.fallback())
        self.page.click("#alle-erzeugen")
        self.page.click("#frage-ja")
        self.page.wait_for_function("() => document.getElementById('fortschritt').textContent === 'Take 3 von 5'")
        self.page.click("#abbruch")
        self.meldung("Abgebrochen")
        self.assertEqual(self.wert("fertig"), "2 von 5")
        self.assertFalse(self.page.evaluate("document.getElementById('k-wahl').inert"))

    def test_daily_limit_asks_once(self):
        sent = self.cast(limit=12)
        self.page.click("#alle-erzeugen")
        self.page.click("#frage-ja")                             # Kostenhinweis
        self.page.wait_for_function("() => document.getElementById('frage-ja').textContent === 'Für dieses Stück fortfahren' && !document.getElementById('frage').hidden")
        self.assertEqual(len(sent), 1)
        self.page.click("#frage-ja")
        self.meldung("Fertig.")
        self.assertEqual(len(sent), 5)


if __name__ == "__main__":
    unittest.main()
