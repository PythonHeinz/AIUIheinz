#!/usr/bin/env python3
"""heinzPAD: Klangplatz music.make (HeinzProviders.sound), Preisfunktion für Klänge und Fähigkeitsdaten. Playwright mit simuliertem Google (Interactions-API).
Es geht nichts nach außen. Echte Lyria-Antworten, Kosten und Hörbarkeit gibt es nur mit Schlüssel am Gerät (Handytest HP1)."""
import base64, json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from helpers import Server
from playwright.sync_api import sync_playwright

MP3 = base64.b64encode(b"ID3\x03\x00\x00\x00\x00\x00\x00fake").decode()
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}


class Klang(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def seite(self, antwort=None, status=200):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803})
        page = ctx.new_page()
        self.gesendet = []

        def google(route):
            if route.request.method == "OPTIONS":
                return route.fulfill(status=204, headers=CORS)
            if not route.request.url.endswith('/v1beta/interactions'):   # die Seite holt nebenher die Modellliste
                return route.fulfill(status=200, content_type='application/json', headers=CORS, body='{"models": []}')
            self.gesendet.append((route.request.url, route.request.headers.get("x-goog-api-key"), json.loads(route.request.post_data or "{}")))
            body = antwort if antwort is not None else {"steps": [{"type": "model_output", "content": [{"type": "text", "text": "[Intro]"}, {"type": "audio", "data": MP3}]}]}
            return route.fulfill(status=status, content_type="application/json", headers=CORS, body=json.dumps(body))
        page.route("https://generativelanguage.googleapis.com/**", google)
        page.goto(self.server.base + "/dashboard.html")
        page.wait_for_function("!!window.HeinzProviders", timeout=8000)
        return ctx, page

    def test_sound_schickt_interactions_und_liest_audio(self):
        ctx, page = self.seite()
        try:
            page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('google', 'AIza-x')")
            r = page.evaluate("HeinzProviders.sound('google', { model: 'lyria-3-clip-preview', prompt: 'A single kick drum hit, dry.' })")
            self.assertEqual(r["audio"]["data"], MP3)
            self.assertEqual(r["audio"]["mime"], "audio/mpeg", "ohne MIME-Feld gilt MP3 (Standard laut Doku)")
            self.assertEqual(r["text"], "[Intro]")
            url, key, body = self.gesendet[-1]
            self.assertTrue(url.endswith("/v1beta/interactions"), url)
            self.assertEqual(key, "AIza-x")
            self.assertEqual(body, {"model": "lyria-3-clip-preview", "input": "A single kick drum hit, dry."})
            page.evaluate("HeinzProviders.sound('google', { model: 'models/lyria-3.5', prompt: 'x', wav: true })")
            self.assertEqual(self.gesendet[-1][2]["model"], "lyria-3.5")
            self.assertEqual(self.gesendet[-1][2]["response_format"]["type"], "audio")
            page.evaluate("HeinzProviders.sound('google', { model: 'lyria-3-clip-preview', prompt: 'mood', images: [{ mime: 'image/jpeg', data: 'AAAA' }] })")
            self.assertEqual(self.gesendet[-1][2]["input"], [{"type": "image", "mime_type": "image/jpeg", "data": "AAAA"}, {"type": "text", "text": "mood"}])
        finally:
            ctx.close()

    def test_sound_ohne_haken_ohne_schluessel_und_fremde_engine(self):
        ctx, page = self.seite()
        try:
            n0 = len(self.gesendet)
            e = page.evaluate("HeinzProviders.sound('google', { model: 'lyria-3-clip-preview', prompt: 'x' }).then(() => 'ok', e => e.code)")
            self.assertEqual(e, "ONLINE_BLOCKED")
            page.evaluate("HeinzProviders.setOnlineAllowed(true)")
            e = page.evaluate("HeinzProviders.sound('google', { model: 'lyria-3-clip-preview', prompt: 'x' }).then(() => 'ok', e => e.code)")
            self.assertEqual(e, "NO_KEY")
            page.evaluate("HeinzProviders.setKey('openrouter', 'k')")
            e = page.evaluate("HeinzProviders.sound('openrouter', { model: 'm', prompt: 'x' }).then(() => 'ok', e => e.code)")
            self.assertEqual(e, "SOUND_UNSUPPORTED")
            page.evaluate("HeinzProviders.setKey('google', 'AIza-x')")
            e = page.evaluate("HeinzProviders.sound('google', { model: '', prompt: '' }).then(() => 'ok', e => e.code)")
            self.assertEqual(e, "BAD_REQUEST")
            self.assertEqual(len(self.gesendet), n0, "in diesen Fällen darf nichts gesendet werden")
        finally:
            ctx.close()

    def test_antwort_ohne_audio_und_http_fehler(self):
        ctx, page = self.seite(antwort={"steps": [{"type": "model_output", "content": [{"type": "text", "text": "no"}]}]})
        try:
            page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('google', 'AIza-x')")
            e = page.evaluate("HeinzProviders.sound('google', { model: 'lyria-3-clip-preview', prompt: 'x' }).then(() => 'ok', e => e.code)")
            self.assertEqual(e, "NO_AUDIO")
        finally:
            ctx.close()
        ctx, page = self.seite(antwort={"error": {"message": "bad", "code": 400}}, status=400)
        try:
            page.evaluate("HeinzProviders.setOnlineAllowed(true); HeinzProviders.setKey('google', 'AIza-x')")
            e = page.evaluate("HeinzProviders.sound('google', { model: 'lyria-3-clip-preview', prompt: 'x' }).then(() => 'ok', e => e.code || 'fehler')")
            self.assertNotEqual(e, "ok")
        finally:
            ctx.close()

    def test_preis_und_faehigkeiten(self):
        ctx, page = self.seite()
        try:
            r = page.evaluate("""async () => {
                const k = await import('/lib/shared/kosten.js'); await HeinzCaps.load(); const d = HeinzCaps.data();
                const clip = k.preisFuer(d, 'google', 'lyria-3-clip-preview', null), song = k.preisFuer(d, 'google', 'models/lyria-3.5', null), unb = k.preisFuer(d, 'google', 'lyria-9', null);
                return { clip: k.schaetzeKlang(clip, { anzahl: 3 }), song: k.schaetzeKlang(song, {}), unb: k.schaetzeKlang(unb, {}), leer: k.schaetzeKlang(null, null),
                         text: k.formatUsd(k.schaetzeKlang(clip, {}).usd, 'de') };
            }""")
            self.assertAlmostEqual(r["clip"]["usd"], 0.12, places=6)
            self.assertAlmostEqual(r["song"]["usd"], 0.08, places=6)
            self.assertIsNone(r["unb"]["usd"]); self.assertIsNone(r["leer"]["usd"])
            self.assertFalse(r["clip"]["schaetzung"])
            self.assertEqual(r["text"], "0,0400 $")
        finally:
            ctx.close()
        with open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "lib", "capabilities.json"), encoding="utf-8") as fh:
            cap = json.load(fh)["media"]
        f = cap["functions"]["music.make"]
        self.assertEqual(f["needs"]["calls"], ["google_interactions_audio"])
        self.assertIn("google_interactions_audio", cap["calls"])
        rule = [x for x in cap["rules"] if x["id"] == "google-lyria"][0]
        self.assertEqual(rule["call"], "google_interactions_audio")
        import re
        self.assertTrue(re.search(rule["match"], "lyria-3.5") and re.search(rule["match"], "lyria-3-clip-preview"))
        self.assertFalse(re.search(rule["match"], "lyria-realtime-exp"))


if __name__ == "__main__":
    unittest.main()
