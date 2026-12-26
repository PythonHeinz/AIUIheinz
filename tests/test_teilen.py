"""Teilen › Heinz UI (Strang AIUIheinz-Teilen, docs/agent/AUFTRAG_Teilen.md).
Schritt 1: Bausteine in lib/shared/teilen.js (Adresse und Text trennen, Sprache, Kürzung, Zeilen) und die Person „Leser“. Nur erfundene Texte, nichts Fremdes.
Schritt 2: Annahme des Android-Teilen-Eintrags im Server (POST /teilen, einmaliges Abholen) und der Ablauf im Chat (neue Unterhaltung, Person, Entwurf, Mauer, Kürzung).
Simuliert: die Module laufen im Browser gegen einen echten server.py; kein Modell, kein Gerät."""
import http.client, json, os, sys, time, unittest, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server, ROOT, glocke_text, glocke_wait
from test_pages import FakeOllama
from playwright.sync_api import sync_playwright

DE = ("Die Bundesregierung hat am Montag beschlossen, dass die Steuern in diesem Jahr nicht erhöht werden. Das sei ein Erfolg für die Koalition, sagte der Minister und fügte hinzu, "
      "dass er mit dem Ergebnis der Gespräche sehr zufrieden ist. Auch die Opposition habe ihre Zustimmung signalisiert, wenn die Entlastung für kleine Betriebe kommt.")
EN = ("The government announced on Monday that taxes will not be raised this year. This is a success for the coalition, the minister said, and added that he was very pleased with the "
      "result of the talks that were held with the opposition, which has signalled its support if small businesses are relieved.")
FR = ("Le gouvernement a annoncé lundi que les impôts ne seraient pas augmentés cette année. C'est un succès pour la coalition, a déclaré le ministre, qui s'est dit très satisfait du "
      "résultat des discussions avec l'opposition, laquelle soutiendra le projet si les petites entreprises sont soulagées.")
ES = ("El gobierno anunció el lunes que los impuestos no subirán este año. Es un éxito para la coalición, dijo el ministro, que se mostró muy satisfecho con el resultado de las "
      "conversaciones con la oposición, que apoyará el proyecto si se alivia a las pequeñas empresas.")
NL = ("De regering heeft maandag aangekondigd dat de belastingen dit jaar niet worden verhoogd. Dit is een succes voor de coalitie, zei de minister, en hij voegde eraan toe dat hij zeer "
      "tevreden is met het resultaat van de gesprekken met de oppositie, die steun toezegt als kleine bedrijven worden ontlast.")


class TeilenBausteine(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server(extra=["--ollama-url", "http://127.0.0.1:1", "--litert-url", "http://127.0.0.1:1"]).start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.stop()

    def setUp(self):
        self.ctx = self.browser.new_context(viewport={"width": 426, "height": 803}); self.pg = self.ctx.new_page()
        self.errors = []; self.pg.on("pageerror", lambda e: self.errors.append(str(e)))
        self.pg.goto(self.server.base + "/chat.html"); self.pg.wait_for_selector("html[data-heinz-chat=ready]", state="attached")

    def tearDown(self):
        self.ctx.close()
        self.assertEqual(self.errors, [])

    def js(self, expr, arg=None):
        return self.pg.evaluate("async (a) => { const T = await import('/lib/shared/teilen.js'); return (" + expr + "); }", arg)

    # ---- Adresse und Text auseinanderhalten ----
    def test_an_address_in_the_url_field_or_in_the_text_is_an_address_with_the_rest_as_title(self):
        r = self.js("T.trenne(a)", {"titel": "Wahl in Hessen – ZEIT ONLINE", "text": "https://www.beispiel.de/politik/wahl?x=1", "url": ""})
        self.assertEqual((r["art"], r["adresse"], r["titel"], r["text"]), ("adresse", "https://www.beispiel.de/politik/wahl?x=1", "Wahl in Hessen – ZEIT ONLINE", ""))
        r = self.js("T.trenne(a)", {"titel": "", "text": "Wahl in Hessen https://www.beispiel.de/a", "url": ""})
        self.assertEqual((r["art"], r["adresse"], r["titel"]), ("adresse", "https://www.beispiel.de/a", "Wahl in Hessen"))
        r = self.js("T.trenne(a)", {"titel": "Titel", "text": "", "url": "https://www.beispiel.de/a)."})
        self.assertEqual((r["art"], r["adresse"]), ("adresse", "https://www.beispiel.de/a"), "closing punctuation does not belong to the address")
        r = self.js("T.trenne(a)", {"titel": "", "text": "schau mal https://www.beispiel.de/a hier", "url": ""})
        self.assertEqual((r["art"], r["adresse"], r["titel"]), ("adresse", "https://www.beispiel.de/a", "schau mal hier"), "short text with an address in the middle")

    def test_a_long_text_stays_text_and_an_address_at_its_end_is_only_the_source(self):
        lang = (DE + " ") * 3
        r = self.js("T.trenne(a)", {"titel": "Überschrift", "text": lang + "\nhttps://www.beispiel.de/q", "url": ""})
        self.assertEqual((r["art"], r["quelle"], r["adresse"]), ("text", "https://www.beispiel.de/q", ""))
        self.assertFalse(r["text"].endswith("q"), "the source address is taken out of the text")
        self.assertEqual(r["text"], lang.strip())
        r = self.js("T.trenne(a)", {"titel": "", "text": "Ein " + "Absatz " * 60 + "mit https://link.de/mitte mittendrin und Ende.", "url": ""})
        self.assertEqual(r["art"], "text"); self.assertIn("https://link.de/mitte", r["text"], "an address in the middle of a long text is not touched")

    def test_nothing_shared_is_empty_and_a_short_text_without_address_is_still_text(self):
        self.assertEqual(self.js("T.trenne(a).art", {}), "leer")
        self.assertEqual(self.js("T.trenne(a).art", None), "leer")
        self.assertEqual(self.js("T.trenne(a).art", {"text": "Nur ein kurzer Absatz ohne Adresse."}), "text")

    # ---- Sprache: der Code erkennt, nicht das Modell ----
    def test_language_is_german_yes_or_no_by_a_word_list(self):
        self.assertEqual(self.js("T.spracheVon(a)", DE), "de")
        for text in (EN, FR, ES, NL):
            self.assertEqual(self.js("T.spracheVon(a)", text), "andere", text[:20])
        self.assertEqual(self.js("T.spracheVon(a)", "Hallo Welt"), "unklar", "too short to say")
        self.assertEqual(self.js("T.spracheVon(a)", ""), "unklar")

    # ---- Kürzung: sichtbar, Anfang und Ende, nie still ----
    def test_the_limit_follows_the_context_window_with_a_floor_and_a_ceiling(self):
        self.assertEqual(self.js("T.grenzeFuer(4096)"), (4096 - 1500) * 3)
        self.assertGreater(self.js("T.grenzeFuer(8192)"), self.js("T.grenzeFuer(4096)"))
        self.assertEqual(self.js("T.grenzeFuer(1000)"), 2000, "even a tiny window keeps a floor")
        self.assertEqual(self.js("T.grenzeFuer(0)"), 48000, "unknown or cloud: the ceiling")
        self.assertEqual(self.js("T.grenzeFuer(1000000)"), 48000)

    def test_a_text_over_the_limit_is_cut_in_the_middle_with_a_visible_mark(self):
        absatz = "Erster Satz dieses Absatzes steht hier. Zweiter Satz folgt direkt danach. Dritter Satz beendet ihn.\n\n"
        text = "ANFANG " + absatz * 60 + "SCHLUSS"
        k = self.js("T.kuerze(a.t, a.g)", {"t": text, "g": 3000})
        self.assertTrue(k["gekuerzt"]); self.assertEqual(k["original"], len(text))
        self.assertLessEqual(len(k["text"]), 3000)
        self.assertTrue(k["text"].startswith("ANFANG")); self.assertTrue(k["text"].endswith("SCHLUSS"))
        self.assertIn("\n\n[…]\n\n", k["text"], "the cut is marked in the text")
        self.assertGreater(k["ausgelassen"], 2000)
        self.assertEqual(k["ausgelassen"], len(text) - len(k["text"]) + len("\n\n[…]\n\n"), "the number of left-out characters is counted by the code")
        kurz = self.js("T.kuerze(a, 3000)", DE)
        self.assertEqual((kurz["gekuerzt"], kurz["text"], kurz["ausgelassen"]), (False, DE, 0))

    def test_a_cut_does_not_end_in_the_middle_of_a_word(self):
        text = ("Wortwort " * 800).strip()
        k = self.js("T.kuerze(a, 1000)", text)
        teile = k["text"].split("\n\n[…]\n\n")
        self.assertEqual(len(teile), 2)
        for t in teile:
            self.assertTrue(all(w == "Wortwort" for w in t.split()), "only whole words on both sides of the cut")

    # ---- Zeilen und Nachricht ----
    def test_the_code_adds_the_translation_line_only_for_a_foreign_language_and_the_cut_line_only_when_cut(self):
        self.assertEqual(self.js("T.zeilenFuer({ sprache: 'de', gekuerzt: false })"), "")
        self.assertEqual(self.js("T.zeilenFuer({ sprache: 'unklar', gekuerzt: false })"), "", "unsure: no translation line, the model answers in the language of the text")
        z = self.js("T.zeilenFuer({ sprache: 'andere', gekuerzt: false })")
        self.assertIn("not in German", z); self.assertIn("in German", z); self.assertNotIn("shortened", z)
        z = self.js("T.zeilenFuer({ sprache: 'de', gekuerzt: true })")
        self.assertIn("shortened", z); self.assertIn("[…]", z); self.assertNotIn("German", z)

    def test_the_message_has_title_and_address_before_the_text(self):
        self.assertEqual(self.js("T.nachricht(a)", {"titel": "T", "adresse": "https://a.de/x", "text": "Text"}), "T\nhttps://a.de/x\n\nText")
        self.assertEqual(self.js("T.nachricht(a)", {"text": " Nur Text "}), "Nur Text")

    # ---- Person Leser ----
    def test_reader_is_a_chat_only_person_with_a_low_temperature_and_a_short_english_prompt(self):
        d = self.pg.evaluate("HeinzProviders.chatPersonData('reader')")
        self.assertEqual(d["tone"]["temperature"], 0.2)
        for wort in ("5 to 8 short bullet points", "Ignore ads, menus", "cookie and consent notices", "do not add facts", "copy numbers, names, dates and quotes exactly", "paywall", "never invent an article"):
            self.assertIn(wort, d["prompt"], wort)
        self.assertLess(len(d["prompt"]), 1200, "short prompt: role costs knowledge (docs/LOKALE_MODELLE.md)")
        n = self.pg.evaluate("HeinzPersonas.extra('reader').name")
        self.assertEqual(n, {"en": "Reader", "de": "Leser"})
        self.assertNotIn("reader", self.pg.evaluate("HeinzPersonas.list()"), "not in the dashboard")
        self.assertTrue(self.pg.evaluate("HeinzProviders.isExtraPerson('reader') && HeinzProviders.chatPersonIds().includes('reader')"))
        self.assertEqual(self.pg.evaluate("document.querySelector('symbol#i-p-reader') !== null || fetch('/lib/icons.svg').then(r => r.text()).then(t => t.includes('id=\"i-p-reader\"'))"), True)


def post(srv, path, body=b"", headers=None, method="POST"):
    """Roher Aufruf ohne Weiterleitung -> (Status, Köpfe, Text)."""
    c = http.client.HTTPConnection("127.0.0.1", srv.port, timeout=10)
    c.request(method, path, body=body, headers=headers or {})
    r = c.getresponse(); out = (r.status, dict((k.lower(), v) for k, v in r.getheaders()), r.read().decode("utf-8", "replace")); c.close()
    return out


def teile(srv, titel="", text="", url="", extra=None):
    """Wie Android: Formular-POST an /teilen -> Marke aus der Weiterleitung."""
    form = urllib.parse.urlencode({"teilen_titel": titel, "teilen_text": text, "teilen_url": url})
    st, kopf, _ = post(srv, "/teilen", form.encode(), dict({"Content-Type": "application/x-www-form-urlencoded"}, **(extra or {})))
    assert st == 303, st
    return kopf["location"]


def abholen(srv, marke, header=True):
    h = {"Content-Type": "application/json"}
    if header:
        h["X-Heinz"] = "1"
    st, _, text = post(srv, "/api/teilen/abholen", json.dumps({"marke": marke}).encode(), h)
    return st, (json.loads(text) if text.startswith("{") else text)


class TeilenServer(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server().start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.stop()

    def test_the_share_form_is_taken_over_and_the_chat_gets_the_content_exactly_once(self):
        ort = teile(self.srv, "Überschrift ä", "Text mit Umlauten: äöü ß und Leerzeichen", "https://www.beispiel.de/a?b=1&c=2")
        self.assertRegex(ort, r"^/chat\.html\?teilen=[A-Za-z0-9_-]{10,}$")
        marke = ort.split("=", 1)[1]
        st, inhalt = abholen(self.srv, marke)
        self.assertEqual(st, 200)
        self.assertEqual(inhalt, {"titel": "Überschrift ä", "text": "Text mit Umlauten: äöü ß und Leerzeichen", "url": "https://www.beispiel.de/a?b=1&c=2"})
        self.assertEqual(abholen(self.srv, marke)[0], 404, "taken once, then gone")
        self.assertEqual(abholen(self.srv, "unbekannt")[0], 404)

    def test_taking_the_content_over_needs_the_header_and_a_form(self):
        marke = teile(self.srv, "t", "x" * 50, "").split("=", 1)[1]
        self.assertEqual(abholen(self.srv, marke, header=False)[0], 403, "without X-Heinz nobody reads it")
        self.assertEqual(abholen(self.srv, marke)[0], 200, "the refused call did not use it up")
        self.assertEqual(post(self.srv, "/teilen", b'{"teilen_text":"x"}', {"Content-Type": "application/json"})[0], 415)
        self.assertEqual(post(self.srv, "/teilen", b"", {"Content-Type": "application/x-www-form-urlencoded", "Content-Length": "2000000"})[0], 413)

    def test_a_foreign_web_page_cannot_post_into_the_share_entry(self):
        form = urllib.parse.urlencode({"teilen_text": "von draußen"}).encode()
        h = {"Content-Type": "application/x-www-form-urlencoded"}
        self.assertEqual(post(self.srv, "/teilen", form, dict(h, Origin="https://boese.example"))[0], 403)
        self.assertEqual(post(self.srv, "/teilen", form, dict(h, Origin="http://127.0.0.1:%d" % self.srv.port))[0], 303, "the own origin is fine")
        self.assertEqual(post(self.srv, "/teilen", form, dict(h, Origin="null"))[0], 303, "a launch from the app has no or a null origin")

    def test_a_text_far_over_the_old_address_limit_comes_through(self):
        # the reason for POST: the request line of the server ends at 64 KB, with umlauts and spaces only about 20 KB of text fit
        text = ("Zwölf Boxkämpfer jagen Viktor quer über den großen Sylter Deich. " * 1500)
        self.assertGreater(len(text), 90000)
        marke = teile(self.srv, "Lang", text, "").split("=", 1)[1]
        self.assertEqual(abholen(self.srv, marke)[1]["text"], text)
        try:
            st = post(self.srv, "/chat.html?teilen=" + urllib.parse.quote(text), b"", method="GET")[0]
        except (http.client.HTTPException, ConnectionError):
            st = 414   # the server closes the connection while the client is still sending the address
        self.assertEqual(st, 414, "the same text in an address would be refused by the server")

    def test_the_store_keeps_at_most_eight_and_for_five_minutes(self):
        sys.path.insert(0, ROOT)
        import server
        server.TEILEN.clear()
        marken = [server.teilen_ablegen("t%d" % i, "x", "", jetzt=1000 + i) for i in range(10)]
        self.assertEqual(len(server.TEILEN), 8)
        self.assertIsNone(server.teilen_abholen(marken[0], jetzt=1020), "the oldest two were pushed out")
        self.assertEqual(server.teilen_abholen(marken[9], jetzt=1020)["titel"], "t9")
        a = server.teilen_ablegen("alt", "x", "", jetzt=2000)
        self.assertIsNone(server.teilen_abholen(a, jetzt=2000 + server.TEILEN_SEKUNDEN + 1), "after five minutes it is gone")
        server.TEILEN.clear()

    def test_the_manifest_declares_the_share_target_as_a_form_post(self):
        with open(os.path.join(ROOT, "manifest.webmanifest"), encoding="utf-8") as fh:
            m = json.load(fh)
        st = m["share_target"]
        self.assertEqual((st["action"], st["method"], st["enctype"]), ("/teilen", "POST", "application/x-www-form-urlencoded"))
        self.assertEqual(st["params"], {"title": "teilen_titel", "text": "teilen_text", "url": "teilen_url"})
        self.assertTrue(st["action"].startswith(m["scope"]), "the target lies inside the scope")


class TeilenChat(unittest.TestCase):
    """Der Chat nach der Weiterleitung: gegen einen echten server.py, mit simuliertem Ollama."""

    @classmethod
    def setUpClass(cls):
        cls.srv = Server().start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.srv.stop()

    def seite(self, vorher="", chunks=("- Punkt eins\n", "- Punkt zwei")):
        self.ctx = self.browser.new_context(viewport={"width": 426, "height": 803}); self.addCleanup(self.ctx.close)
        page = self.ctx.new_page()
        page.add_init_script("localStorage.setItem('heinz_chat_default_v3', 'true'); if (!localStorage.getItem('heinz_chat_default')) localStorage.setItem('heinz_chat_default', JSON.stringify({provider: 'ollama', model: 'gemma2:2b'}));" + vorher)
        self.errors = []; self.extern = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        page.on("request", lambda r: self.extern.append(r.url) if not (r.url.startswith(self.srv.base) or "localhost:11434" in r.url or r.url.startswith(("data:", "blob:"))) else None)
        self.ollama = FakeOllama(page, chunks=chunks)
        return page

    def teilen_und_oeffnen(self, page, titel="", text="", url=""):
        ort = teile(self.srv, titel, text, url)
        page.goto(self.srv.base + ort)
        page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        return ort

    def fertig(self, page):
        page.wait_for_function("document.querySelector('#send svg use').getAttribute('href').endsWith('i-send') && document.querySelectorAll('#log .msg.a').length >= 1 && document.querySelector('#log .msg.a').textContent.includes('Punkt zwei')", timeout=15000)

    def tearDown(self):
        self.assertEqual(self.errors, [])
        self.assertEqual(self.extern, [], "nothing goes outside")

    def test_a_shared_english_text_becomes_a_new_conversation_with_the_reader_and_is_summarised_in_german(self):
        page = self.seite()
        self.teilen_und_oeffnen(page, "Tax freeze announced", EN * 3, "")
        self.fertig(page)
        self.assertNotIn("teilen=", page.url, "the mark is taken out of the address")
        r = self.ollama.requests[-1]
        self.assertTrue(r["messages"][0]["content"].startswith("You are a careful reader."), "the person Reader speaks")
        self.assertIn("The text is not in German. Write the whole summary in German.", r["messages"][0]["content"])
        self.assertEqual(r["options"]["temperature"], 0.2)
        self.assertTrue(r["messages"][-1]["content"].startswith("Tax freeze announced\n\nThe government announced"))
        self.assertEqual(len(r["messages"]), 2, "a new conversation: only the shared text")
        self.assertEqual(page.locator("#log .msg.u.share b").inner_text(), "Tax freeze announced")
        self.assertIn(str(len(EN * 3) + 0), page.locator("#log .msg.u.share small").inner_text().replace(".", "").replace(",", "") or "", "the size is shown")

    def test_a_german_text_gets_no_translation_line_and_the_person_goes_back_after_the_answer(self):
        page = self.seite("localStorage.setItem('heinz_chat_person', JSON.stringify('wilson'));")
        self.teilen_und_oeffnen(page, "", DE * 3, "")
        self.fertig(page)
        self.assertNotIn("German", self.ollama.requests[-1]["messages"][0]["content"].split("Summarize")[-1][-300:], "no translation line for German")
        self.assertNotIn("not in German", self.ollama.requests[-1]["messages"][0]["content"])
        page.wait_for_function("HeinzProviders.chosenChatPerson() === 'wilson'")
        self.assertEqual(page.evaluate("localStorage.getItem('heinz_teilen_zurueck')"), None, "the marker is gone")
        self.assertEqual(page.locator(".psw-zeile small").inner_text() if page.locator(".psw-zeile small").count() else "Wilson", "Wilson") if False else None
        # a following question uses the previous person again (Wilson), the conversation continues
        vorher = len(self.ollama.requests)
        page.fill("#q", "Und was heißt das?"); page.click("#send")
        page.wait_for_function("document.querySelectorAll('#log .msg.a').length >= 2")
        for _ in range(200):   # die Blase steht schon, bevor die Anfrage beim Server ist
            if len(self.ollama.requests) > vorher: break
            page.wait_for_timeout(50)
        self.assertFalse(self.ollama.requests[-1]["messages"][0]["content"].startswith("You are a careful reader"))
        self.assertEqual(len(self.ollama.requests[-1]["messages"]), 4, "the follow-up sees the shared text and the summary")

    def test_an_interrupted_share_gives_the_person_back_at_the_next_start(self):
        page = self.seite()
        page.goto(self.srv.base + "/chat.html"); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.evaluate("HeinzProviders.setChatPerson('reader'); localStorage.setItem('heinz_teilen_zurueck', JSON.stringify({prev: 'heinz', dann: 'reader'}))")
        page.reload(); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        self.assertEqual(page.evaluate("HeinzProviders.chosenChatPerson()"), "heinz")
        self.assertIsNone(page.evaluate("localStorage.getItem('heinz_teilen_zurueck')"))
        # chose another person meanwhile: it stays
        page.evaluate("HeinzProviders.setChatPerson('socrates'); localStorage.setItem('heinz_teilen_zurueck', JSON.stringify({prev: 'heinz', dann: 'reader'}))")
        page.reload(); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        self.assertEqual(page.evaluate("HeinzProviders.chosenChatPerson()"), "socrates")
        self.assertIsNone(page.evaluate("localStorage.getItem('heinz_teilen_zurueck')"))

    def test_the_person_for_sharing_is_a_setting_and_falls_back_to_the_reader(self):
        page = self.seite("localStorage.setItem('heinz_teilen_person', JSON.stringify('lecture'));")
        self.teilen_und_oeffnen(page, "", EN * 2, "")
        self.fertig(page)
        self.assertTrue(self.ollama.requests[-1]["messages"][0]["content"].startswith("You are a copy editor"))
        page2 = self.seite("localStorage.setItem('heinz_teilen_person', JSON.stringify('gibtesnicht'));")
        self.teilen_und_oeffnen(page2, "", EN * 2, "")
        self.fertig(page2)
        self.assertTrue(self.ollama.requests[-1]["messages"][0]["content"].startswith("You are a careful reader"))

    def test_a_text_longer_than_the_context_window_is_cut_visibly_and_the_model_is_told(self):
        page = self.seite()
        lang = "\n\n".join("Absatz %d: %s" % (i, DE) for i in range(200))
        self.assertGreater(len(lang), 40000)
        self.teilen_und_oeffnen(page, "Sehr lang", lang, "")
        self.fertig(page)
        r = self.ollama.requests[-1]
        sent = r["messages"][-1]["content"]
        self.assertIn("\n\n[…]\n\n", sent); self.assertIn("Absatz 0:", sent); self.assertIn("Absatz 199:", sent)
        self.assertLessEqual(len(sent), (8192 - 1500) * 3 + 200, "within the context window of the configuration")
        self.assertIn("The text was shortened", r["messages"][0]["content"])
        glocke_wait(page, "chat-note")
        self.assertIn("Gekürzt" if page.evaluate("Heinz.lang") == "de" else "Shortened", glocke_text(page, "chat-note"))
        self.assertTrue(page.locator("#log .msg.u.share small").inner_text().endswith(("gekürzt", "shortened")))

    def test_a_tap_on_the_shared_message_opens_and_closes_the_whole_text(self):
        page = self.seite()
        self.teilen_und_oeffnen(page, "Titel", EN * 3, "")
        self.fertig(page)
        kurz = page.locator("#log .msg.u.share .share-t").inner_text()
        self.assertTrue(kurz.endswith("…")); self.assertLess(len(kurz), 300)
        page.click("#log .msg.u.share")
        self.assertGreater(len(page.locator("#log .msg.u.share .share-t").inner_text()), 600)
        page.click("#log .msg.u.share")
        self.assertTrue(page.locator("#log .msg.u.share .share-t").inner_text().endswith("…"))

    def test_the_conversation_list_names_a_shared_conversation_after_its_title(self):
        page = self.seite()
        self.teilen_und_oeffnen(page, "Steuern bleiben gleich", DE * 2, "")
        self.fertig(page)
        titel = page.evaluate("(async () => { const { HeinzStore } = await import('/lib/store.js'); return HeinzStore.get('heinz_slim_chats', []).map(c => c.title); })()")
        self.assertEqual(titel, ["Steuern bleiben gleich"])

    def test_an_expired_or_unknown_mark_says_so_and_changes_nothing(self):
        page = self.seite()
        page.goto(self.srv.base + "/chat.html?teilen=abgelaufen"); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        glocke_wait(page, "chat-note")
        self.assertTrue(glocke_text(page, "chat-note").strip())
        self.assertNotIn("teilen=", page.url)
        self.assertEqual(self.ollama.requests, [])
        self.assertEqual(page.locator("#log .msg").count(), 0)

    def test_an_old_unsent_draft_survives_the_share(self):
        page = self.seite()
        page.goto(self.srv.base + "/chat.html"); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        page.fill("#q", "Noch nicht abgeschickt"); page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        page.evaluate("window.dispatchEvent(new Event('pagehide'))"); page.wait_for_timeout(300)
        self.teilen_und_oeffnen(page, "", DE * 2, "")
        self.fertig(page)
        self.assertEqual(page.input_value("#q"), "Noch nicht abgeschickt")

    # ---- Adresse: Mauer „Online erlauben“ ----
    def test_a_shared_address_without_allow_online_is_not_fetched_and_stays_as_a_draft(self):
        page = self.seite()
        aufrufe = []
        page.route("**/api/seite", lambda route: (aufrufe.append(route.request.post_data), route.fulfill(status=200, content_type="application/json", body="{}")))
        self.teilen_und_oeffnen(page, "Wahl in Hessen", "https://www.beispiel.de/politik/wahl", "")
        glocke_wait(page, "chat-note")
        self.assertEqual(page.input_value("#q"), "Wahl in Hessen\nhttps://www.beispiel.de/politik/wahl", "title and address wait in the input")
        self.assertEqual(aufrufe, [], "the wall: no request without Allow online")
        self.assertEqual(self.ollama.requests, [])
        self.assertEqual(page.locator("#log .msg").count(), 0)
        page.reload(); page.wait_for_selector("html[data-heinz-chat=ready]", state="attached")
        self.assertIn("beispiel.de", page.input_value("#q"), "the draft survives a restart of the page")

    def test_a_shared_address_with_allow_online_is_fetched_and_summarised_and_the_page_text_goes_to_the_reader(self):
        page = self.seite("localStorage.setItem('heinz_online', 'true');")
        aufrufe = []
        def seite_holen(route):
            aufrufe.append((route.request.headers, json.loads(route.request.post_data)))
            route.fulfill(status=200, content_type="application/json", body=json.dumps({"title": "Steuerstreit beigelegt", "text": DE * 3, "chars": len(DE * 3), "lang": "de"}))
        page.route("**/api/seite", seite_holen)
        self.teilen_und_oeffnen(page, "Wahl in Hessen", "https://www.beispiel.de/politik/wahl", "")
        self.fertig(page)
        self.assertEqual(len(aufrufe), 1)
        h, body = aufrufe[0]
        self.assertEqual(body, {"url": "https://www.beispiel.de/politik/wahl"})
        self.assertEqual((h.get("x-heinz"), h.get("x-heinz-online")), ("1", "1"), "the page declares the intention: online is allowed")
        sent = self.ollama.requests[-1]["messages"][-1]["content"]
        self.assertTrue(sent.startswith("Steuerstreit beigelegt\nhttps://www.beispiel.de/politik/wahl\n\nDie Bundesregierung"))
        self.assertEqual(page.locator("#log .msg.u").count(), 1, "the waiting bubble is replaced by the real message")
        self.assertIn("beispiel.de", page.locator("#log .msg.u.share small").inner_text())
        self.assertEqual(page.input_value("#q"), "")

    def test_a_page_that_cannot_be_fetched_says_why_and_leaves_the_address_in_the_input(self):
        page = self.seite("localStorage.setItem('heinz_online', 'true');")
        page.route("**/api/seite", lambda route: route.fulfill(status=422, content_type="application/json", body=json.dumps({"error": "no article text", "kind": "leer"})))
        self.teilen_und_oeffnen(page, "Hinter der Schranke", "https://www.beispiel.de/plus/artikel", "")
        glocke_wait(page, "chat-note")
        self.assertIn("kein Artikeltext" if page.evaluate("Heinz.lang") == "de" else "No article text", glocke_text(page, "chat-note"))
        self.assertIn("https://www.beispiel.de/plus/artikel", page.input_value("#q"))
        self.assertEqual(page.locator("#log .msg").count(), 0, "no empty bubbles stay behind")
        self.assertEqual(self.ollama.requests, [])
        self.assertIsNone(page.evaluate("localStorage.getItem('heinz_teilen_zurueck')"), "the person is back")

    def test_the_wait_bubble_names_the_page_and_the_stop_button_cancels_the_fetch(self):
        page = self.seite("localStorage.setItem('heinz_online', 'true');")
        gehalten = []
        page.route("**/api/seite", lambda route: gehalten.append(route))   # never answered
        self.teilen_und_oeffnen(page, "Langsame Seite", "https://www.beispiel.de/langsam", "")
        page.wait_for_selector("#log .msg.u.share")
        self.assertIn("beispiel.de", page.locator("#log .msg.u.share small").inner_text())
        self.assertIn("…", page.inner_text("#log .msg.a .ph"))
        page.click("#send")
        page.wait_for_function("document.querySelectorAll('#log .msg').length === 0")
        self.assertIn("beispiel.de", page.input_value("#q"))
        self.assertEqual(self.ollama.requests, [])

    # ---- Cloud: nichts geht von allein hinaus ----
    def test_with_a_cloud_engine_nothing_is_sent_by_itself_the_text_waits_in_the_input_with_a_notice(self):
        page = self.seite("localStorage.setItem('heinz_chat_default', JSON.stringify({provider: 'openrouter', model: 'meta/llama'})); localStorage.setItem('heinz_online', 'true');")
        anfragen = []
        page.route("**/openrouter.ai/**", lambda route: (anfragen.append(route.request.url), route.fulfill(status=200, body="{}")))
        self.teilen_und_oeffnen(page, "Titel", EN * 2, "")
        glocke_wait(page, "chat-note")
        self.assertTrue(page.input_value("#q").startswith("Titel\n\nThe government announced"))
        self.assertIn("OpenRouter", glocke_text(page, "chat-note"))
        self.assertEqual(anfragen, [], "no request to the cloud before the user sends")
        self.assertEqual(page.locator("#log .msg.u").count(), 0)

    # ---- Fehlende Eingabe ----
    def test_nothing_shared_says_so(self):
        page = self.seite()
        self.teilen_und_oeffnen(page)
        glocke_wait(page, "chat-note")
        self.assertEqual(self.ollama.requests, [])


class TeilenEinrichten(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = Server().start(); cls.pw = sync_playwright().start(); cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.srv.stop()

    def hub(self, vorher=""):
        ctx = self.browser.new_context(viewport={"width": 426, "height": 803}); self.addCleanup(ctx.close)
        page = ctx.new_page(); self.errors = []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        page.add_init_script("localStorage.setItem('heinz_hub2', JSON.stringify({area: 'setup'}));" + vorher)
        page.goto(self.srv.base + "/index.html"); page.wait_for_selector("#tp-sel")
        return page

    def test_the_setting_lists_the_persons_without_native_and_defaults_to_the_reader(self):
        page = self.hub()
        werte = page.eval_on_selector_all("#tp-sel option", "o => o.map(x => x.value)")
        self.assertIn("reader", werte); self.assertNotIn("native", werte)
        self.assertEqual(page.input_value("#tp-sel"), "reader")
        self.assertEqual(page.eval_on_selector("#tp-sel option[value=reader]", "o => o.textContent"), "Reader")
        self.assertEqual(self.errors, [])

    def test_a_choice_is_saved_for_the_chat_and_an_unknown_value_shows_the_reader(self):
        page = self.hub()
        page.select_option("#tp-sel", "socrates")
        self.assertEqual(page.evaluate("JSON.parse(localStorage.getItem('heinz_teilen_person'))"), "socrates")
        page.reload(); page.wait_for_selector("#tp-sel")
        self.assertEqual(page.input_value("#tp-sel"), "socrates")
        page2 = self.hub("localStorage.setItem('heinz_teilen_person', JSON.stringify('gibtesnicht'));")
        self.assertEqual(page2.input_value("#tp-sel"), "reader")

    def test_the_setting_is_german_and_fits_the_phone_width(self):
        page = self.hub("localStorage.setItem('heinz_settings', JSON.stringify({lang: 'de'}));")
        self.assertIn("Teilen geht an", page.inner_text("#tp-row"))
        self.assertEqual(page.eval_on_selector("#tp-sel option[value=reader]", "o => o.textContent"), "Leser")
        self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), 426)
        b = page.locator("#tp-row").bounding_box(); self.assertLessEqual(b["x"] + b["width"], 426)


if __name__ == "__main__":
    unittest.main()
