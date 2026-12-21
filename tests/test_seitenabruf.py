"""Seite holen (Schritt 3, Strang AIUIheinz-Teilen): seitenabruf.py und POST /api/seite. Gegen einen simulierten Fremdserver auf 127.0.0.1; nur erfundene Seiten.
HEINZ_SEITE_TESTHOST lässt genau diese eine Loopback-Adresse zu, alles andere Lokale bleibt gesperrt (das prüfen die Tests ebenfalls)."""
import http.client, json, os, sys, threading, time, unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers import Server, ROOT, free_port

sys.path.insert(0, ROOT)
import seitenabruf as S

ABSATZ = ("Die Stadt hat am Montag beschlossen, den Busverkehr im Winter zu verdichten und dafür zwei zusätzliche Linien einzurichten. "
          "Nach Angaben der Verwaltung sollen die Kosten von 1,2 Millionen Euro je zur Hälfte Stadt und Land tragen.")
ARTIKEL = """<!doctype html><html lang="de"><head><title>Busverkehr wird dichter | Beispielzeitung</title><meta property="og:title" content="Busverkehr wird dichter">
<script>var x = "Skriptinhalt darf nie im Text stehen, auch nicht in einem langen Satz mit vielen Wörtern.";</script><style>.a{color:red}</style></head>
<body><header><nav><a href="/">Startseite</a><a href="/politik">Politik und Wirtschaft im Überblick</a></nav></header>
<div class="cookie-banner">Wir verwenden Cookies, um Ihr Erlebnis zu verbessern. Bitte stimmen Sie allen Cookies zu, um fortzufahren.</div>
<main><article><h1>Busverkehr wird dichter</h1><p>%s</p><p>Weiterlesen</p><p>%s</p>
<div class="related-articles"><p>Lesen Sie auch: Ein ganz anderer Artikel mit einer langen Überschrift über die Wirtschaft.</p></div>
<aside><p>Anzeige: Jetzt das große Gewinnspiel gewinnen und tolle Preise abräumen, nur heute!</p></aside></article></main>
<footer><p>Impressum und Datenschutz, alle Rechte vorbehalten für den Verlag der Beispielzeitung.</p></footer></body></html>""" % (ABSATZ, ABSATZ + " Weitere Linien folgen im Sommer.")
MENUE = "<html><body><nav><a href='/'>Start</a><a href='/a'>Politik</a><a href='/b'>Sport</a></nav><p>Anmelden</p><div class='paywall'>Lesen Sie weiter mit einem Abo für nur einen Euro im ersten Monat und alle Artikel.</div></body></html>"


class Fremd(BaseHTTPRequestHandler):
    seiten = {}
    log = []

    def log_message(self, *a):
        pass

    def do_GET(self):
        Fremd.log.append((self.path, dict(self.headers)))
        if self.path == "/langsam":
            time.sleep(3)
        eintrag = Fremd.seiten.get(self.path)
        if eintrag is None:
            self.send_response(404); self.end_headers(); return
        status, ctype, body, extra = eintrag
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        for k, v in extra.items():
            self.send_header(k, v)
        if body is not None:
            self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if body is not None:
            self.wfile.write(body)


def seite(status=200, ctype="text/html; charset=utf-8", body="", extra=None):
    return (status, ctype, body.encode("utf-8") if isinstance(body, str) else body, extra or {})


class Basis(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.port = free_port()
        cls.httpd = ThreadingHTTPServer(("127.0.0.1", cls.port), Fremd)
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()
        cls.host = "127.0.0.1:%d" % cls.port
        os.environ["HEINZ_SEITE_TESTHOST"] = cls.host
        cls.url = "http://" + cls.host

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown(); cls.httpd.server_close()
        os.environ.pop("HEINZ_SEITE_TESTHOST", None)

    def setUp(self):
        Fremd.log.clear()
        Fremd.seiten = {"/artikel": seite(body=ARTIKEL), "/menue": seite(body=MENUE), "/text": seite(ctype="text/plain; charset=utf-8", body=ABSATZ * 3)}


class Auszug(Basis):
    def test_the_article_text_comes_without_menu_cookie_banner_ads_scripts_and_footer(self):
        code, a = S.hole(self.url + "/artikel")
        self.assertEqual(code, 200, a)
        self.assertEqual(a["title"], "Busverkehr wird dichter")
        self.assertEqual(a["lang"], "de")
        self.assertIn("Busverkehr wird dichter", a["text"])
        self.assertIn("1,2 Millionen Euro", a["text"]); self.assertIn("Weitere Linien folgen im Sommer", a["text"])
        for raus in ("Skriptinhalt", "Startseite", "Cookies", "Gewinnspiel", "Lesen Sie auch", "Impressum", "color:red", "Weiterlesen"):
            self.assertNotIn(raus, a["text"], raus)
        self.assertEqual(a["chars"], len(a["text"]))
        self.assertEqual(a["text"].count(ABSATZ), 2)

    def test_a_page_without_an_article_tag_still_gives_its_paragraphs(self):
        Fremd.seiten["/schlicht"] = seite(body="<html><body><h2>Überschrift</h2><p>%s</p><p>%s</p></body></html>" % (ABSATZ, ABSATZ + " Mehr dazu später."))
        code, a = S.hole(self.url + "/schlicht")
        self.assertEqual(code, 200); self.assertTrue(a["text"].startswith("Überschrift\n\n")); self.assertIn("Mehr dazu später", a["text"])
        self.assertEqual(a["title"], "")

    def test_a_page_with_only_menus_and_a_paywall_says_there_is_no_article(self):
        code, a = S.hole(self.url + "/menue")
        self.assertEqual((code, a["kind"]), (422, "leer"))

    def test_plain_text_and_other_character_sets_work_and_other_content_types_are_refused(self):
        code, a = S.hole(self.url + "/text")
        self.assertEqual(code, 200); self.assertIn("Busverkehr", a["text"])
        Fremd.seiten["/latin"] = seite(ctype="text/html; charset=iso-8859-1", body=("<html><body><p>%s</p><p>%s</p></body></html>" % (ABSATZ, ABSATZ)).encode("latin-1"))
        code, a = S.hole(self.url + "/latin")
        self.assertEqual(code, 200); self.assertIn("Millionen Euro je zur Hälfte", a["text"]); self.assertNotIn("\ufffd", a["text"])
        Fremd.seiten["/pdf"] = seite(ctype="application/pdf", body=b"%PDF-1.4 xxxx")
        code, a = S.hole(self.url + "/pdf")
        self.assertEqual((code, a["kind"]), (415, "kein_text"))

    def test_the_page_is_asked_like_a_browser_without_cookies_or_credentials(self):
        S.hole(self.url + "/artikel")
        kopf = Fremd.log[0][1]
        self.assertTrue(kopf["User-Agent"].startswith("Mozilla/5.0"))
        self.assertEqual(kopf["Host"], self.host)
        for k in ("Cookie", "Authorization", "Referer"):
            self.assertNotIn(k, kopf)


class Abruf(Basis):
    def test_redirects_are_followed_up_to_three_times(self):
        Fremd.seiten["/r1"] = seite(302, body=b"", extra={"Location": "/r2"})
        Fremd.seiten["/r2"] = seite(301, body=b"", extra={"Location": "/r3"})
        Fremd.seiten["/r3"] = seite(307, body=b"", extra={"Location": "/artikel"})
        self.assertEqual(S.hole(self.url + "/r1")[0], 200)
        Fremd.seiten["/r4"] = seite(302, body=b"", extra={"Location": "/r1"})
        code, a = S.hole(self.url + "/r4")
        self.assertEqual((code, a["kind"]), (502, "abruf"))

    def test_a_redirect_to_a_private_or_local_address_is_refused_like_a_direct_call(self):
        for ziel in ("http://127.0.0.2:%d/artikel" % self.port, "http://169.254.169.254/latest/meta-data/", "http://10.0.0.5/", "http://[::1]/", "http://localhost/x"):
            Fremd.seiten["/weg"] = seite(302, body=b"", extra={"Location": ziel})
            code, a = S.hole(self.url + "/weg")
            self.assertEqual((code, a["kind"]), (403, "privat"), ziel)

    def test_without_the_test_host_loopback_and_private_networks_are_closed(self):
        alt = os.environ.pop("HEINZ_SEITE_TESTHOST")
        try:
            for u in (self.url + "/artikel", "http://127.0.0.1/", "http://localhost:8080/", "http://[::1]/", "http://10.1.2.3/", "http://192.168.1.1/", "http://172.16.0.9/",
                      "http://169.254.169.254/", "http://0.0.0.0/", "http://[::ffff:127.0.0.1]/", "http://[::ffff:10.0.0.1]/", "http://100.64.0.1/", "http://[fe80::1]/", "http://[fd00::1]/"):
                code, a = S.hole(u)
                self.assertEqual((code, a.get("kind")), (403, "privat"), u)
            self.assertEqual(Fremd.log, [], "nothing reached the origin")
        finally:
            os.environ["HEINZ_SEITE_TESTHOST"] = alt

    def test_ip_erlaubt_knows_the_global_addresses_only(self):
        for ok in ("93.184.216.34", "8.8.8.8", "2606:2800:220:1:248:1893:25c8:1946"):
            self.assertTrue(S.ip_erlaubt(ok), ok)
        for nein in ("127.0.0.1", "10.0.0.1", "172.31.255.255", "192.168.0.1", "169.254.169.254", "100.64.0.1", "224.0.0.1", "0.0.0.0", "::1", "fe80::1", "fc00::1", "::ffff:127.0.0.1", "::ffff:192.168.1.1", "2002:7f00:1::1", "kein-ip", ""):
            self.assertFalse(S.ip_erlaubt(nein), nein)

    def test_only_http_and_https_addresses_without_credentials_are_taken(self):
        for u in ("", None, "ftp://example.org/a", "file:///etc/passwd", "javascript:alert(1)", "https://user:pw@example.org/", "http://exa mple.org/", "https:///nur-pfad", "//example.org/a", "x" * 2100, "http://example.org:99999/"):
            code, a = S.hole(u)
            self.assertEqual((code, a["kind"]), (400, "adresse"), repr(u)[:40])

    def test_errors_of_the_origin_are_reported_with_a_reason(self):
        Fremd.seiten["/403"] = seite(403, body=b"no")
        self.assertEqual(S.hole(self.url + "/403")[1]["kind"], "abruf")
        self.assertEqual(S.hole(self.url + "/gibtsnicht")[1]["kind"], "abruf")
        os.environ["HEINZ_SEITE_TESTHOST"] = "kein-host:1"            # ein Name, der sich nicht auflösen lässt
        try:
            self.assertEqual(S.hole("http://gibt-es-nicht.invalid/")[1]["kind"], "abruf")
        finally:
            os.environ["HEINZ_SEITE_TESTHOST"] = self.host

    def test_a_page_over_two_megabytes_is_refused_and_a_slow_page_times_out(self):
        Fremd.seiten["/gross"] = seite(body="<html><body><p>" + "Wort " * 500000 + "</p></body></html>")
        code, a = S.hole(self.url + "/gross")
        self.assertEqual((code, a["kind"]), (413, "zu_gross"))
        S.GESAMT_SEKUNDEN, alt = 1, S.GESAMT_SEKUNDEN
        try:
            Fremd.seiten["/langsam"] = seite(body=ARTIKEL)
            t0 = time.time(); code, a = S.hole(self.url + "/langsam")
            self.assertEqual((code, a["kind"]), (504, "zeit")); self.assertLess(time.time() - t0, 3)
        finally:
            S.GESAMT_SEKUNDEN = alt

    def test_a_page_that_is_small_packed_but_huge_unpacked_is_refused(self):
        import gzip
        roh = gzip.compress(("<html><body><p>" + "Wort " * 800000 + "</p></body></html>").encode())
        self.assertLess(len(roh), S.MAX_BYTES)
        Fremd.seiten["/bombe"] = seite(body=roh, extra={"Content-Encoding": "gzip"})
        code, a = S.hole(self.url + "/bombe")
        self.assertEqual((code, a["kind"]), (413, "zu_gross"))


class Endpunkt(Basis):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.srv = Server().start()          # erbt HEINZ_SEITE_TESTHOST aus der Umgebung

    @classmethod
    def tearDownClass(cls):
        cls.srv.stop(); super().tearDownClass()

    def post(self, url, header=True, online=True, origin=None, roh=None):
        h = {"Content-Type": "application/json"}
        if header: h["X-Heinz"] = "1"
        if online: h["X-Heinz-Online"] = "1"
        if origin: h["Origin"] = origin
        c = http.client.HTTPConnection("127.0.0.1", self.srv.port, timeout=15)
        c.request("POST", "/api/seite", body=roh if roh is not None else json.dumps({"url": url}), headers=h)
        r = c.getresponse(); t = r.read().decode("utf-8"); c.close()
        return r.status, (json.loads(t) if t.startswith("{") else t)

    def test_the_endpoint_returns_title_text_and_language(self):
        code, a = self.post(self.url + "/artikel")
        self.assertEqual(code, 200, a)
        self.assertEqual((a["title"], a["lang"]), ("Busverkehr wird dichter", "de"))
        self.assertIn("1,2 Millionen Euro", a["text"]); self.assertEqual(a["chars"], len(a["text"]))

    def test_without_the_online_declaration_nothing_is_fetched(self):
        code, a = self.post(self.url + "/artikel", online=False)
        self.assertEqual((code, a["kind"]), (403, "online"))
        self.assertEqual(Fremd.log, [], "the wall: the origin was not touched")

    def test_a_foreign_origin_or_a_missing_header_is_refused_and_a_get_does_not_exist(self):
        self.assertEqual(self.post(self.url + "/artikel", header=False)[0], 403)
        self.assertEqual(self.post(self.url + "/artikel", origin="https://boese.example")[0], 403)
        c = http.client.HTTPConnection("127.0.0.1", self.srv.port, timeout=5); c.request("GET", "/api/seite?url=" + self.url); r = c.getresponse(); r.read(); c.close()
        self.assertEqual(r.status, 404)
        self.assertEqual(Fremd.log, [])

    def test_errors_keep_their_kind_and_a_private_address_is_refused_by_the_server_too(self):
        self.assertEqual(self.post(self.url + "/menue")[1]["kind"], "leer")
        self.assertEqual(self.post("ftp://x.example/")[1]["kind"], "adresse")
        self.assertEqual(self.post("not json", roh="kaputt")[0], 400)

    def test_the_module_is_not_served_as_a_file(self):
        c = http.client.HTTPConnection("127.0.0.1", self.srv.port, timeout=5); c.request("GET", "/seitenabruf.py"); r = c.getresponse(); r.read(); c.close()
        self.assertIn(r.status, (403, 404))


class OhneTesthost(unittest.TestCase):
    def test_the_real_server_closes_loopback_even_for_the_allowed_endpoint(self):
        os.environ.pop("HEINZ_SEITE_TESTHOST", None)
        srv = Server().start()
        try:
            c = http.client.HTTPConnection("127.0.0.1", srv.port, timeout=10)
            c.request("POST", "/api/seite", body=json.dumps({"url": "http://127.0.0.1:%d/api/ping" % srv.port}), headers={"Content-Type": "application/json", "X-Heinz": "1", "X-Heinz-Online": "1"})
            r = c.getresponse(); a = json.loads(r.read()); c.close()
            self.assertEqual((r.status, a["kind"]), (403, "privat"), "the server cannot be used to reach itself or the home network")
        finally:
            srv.stop()


if __name__ == "__main__":
    unittest.main()
