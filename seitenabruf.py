"""Seite holen und auf den Artikeltext verkleinern (Teilen › Heinz UI, Strang AIUIheinz-Teilen, docs/agent/TECHNIK.md "Teilen"). Nur Standardbibliothek.

Der Server holt die Seite, nicht der Browser: fremde Seiten erlauben den Abruf aus dem Browser nicht (kein CORS), und der Text soll ohne Menüs,
Werbung und Skripte beim Modell ankommen. Aufruf nur über POST /api/seite mit X-Heinz: 1 und X-Heinz-Online: 1 (Mauer "Online erlauben").

Schutz (der Server ist sonst ein offener Abrufer für jede Adresse):
- nur http und https, keine Zugangsdaten in der Adresse, Adresse höchstens 2000 Zeichen;
- nach der Namensauflösung wird die Zieladresse geprüft: Loopback, private Netze, Link-Local (auch die Cloud-Metadaten-Adresse), Multicast und alles, was nicht
  global ist, werden abgelehnt (IPv4-in-IPv6 wird ausgepackt); das gilt bei jeder der höchstens 3 Weiterleitungen neu;
- die Verbindung geht an genau die geprüfte Adresse (kein zweites Auflösen), der Name bleibt für Host-Kopf und Zertifikat;
- höchstens 2 MB, insgesamt 10 Sekunden, nur Text (html, xhtml, plain), keine Cookies, keine Zugangsdaten, nur Lesen (GET).
Keine Umgehung von Bezahlschranken oder Sperren: es gibt kein Anmelden, keine Cookies, keinen Archivdienst. Scheitert der Abruf, kommt eine klare Art zurück.
Nur für Tests: HEINZ_SEITE_TESTHOST="127.0.0.1:<Port>" lässt genau diese eine Adresse trotz Loopback zu (auch über http).
"""
import http.client
import ipaddress
import os
import re
import socket
import ssl
import time
import urllib.parse
import zlib
from html.parser import HTMLParser

MAX_BYTES = 2 * 1024 * 1024
GESAMT_SEKUNDEN = 10
MAX_WEITER = 3
MIN_ZEICHEN = 200
USER_AGENT = "Mozilla/5.0 (Linux; Android 14; Pixel 9 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36"


class Fehler(Exception):
    def __init__(self, art, code, text):
        Exception.__init__(self, text)
        self.art, self.code, self.text = art, code, text


def _testhost():
    return os.environ.get("HEINZ_SEITE_TESTHOST", "").strip()


def ip_erlaubt(ip):
    """True nur für globale Adressen. IPv4-in-IPv6 wird ausgepackt."""
    try:
        a = ipaddress.ip_address(ip)
    except ValueError:
        return False
    if isinstance(a, ipaddress.IPv6Address):
        if a.ipv4_mapped is not None:
            a = a.ipv4_mapped
        elif a.sixtofour is not None:
            a = a.sixtofour
    return a.is_global and not a.is_multicast


def pruefe_adresse(url):
    """-> (zerlegt, None) oder (None, art). art: 'adresse'."""
    u = str(url or "").strip()
    if not u or len(u) > 2000 or re.search(r"[\s\x00-\x1f]", u):
        return None, "adresse"
    try:
        p = urllib.parse.urlsplit(u)
        port = p.port
    except ValueError:
        return None, "adresse"
    if p.scheme not in ("http", "https") or not p.hostname or p.username or p.password:
        return None, "adresse"
    return (p, port), None


def _aufloesen(host, port):
    """-> geprüfte IP. Alle Antworten des Namens müssen erlaubt sein (sonst 'privat')."""
    test = _testhost()
    try:
        infos = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
    except socket.gaierror:
        raise Fehler("abruf", 502, "name not found")
    ips = []
    for i in infos:
        if i[4][0] not in ips:
            ips.append(i[4][0])
    if not ips:
        raise Fehler("abruf", 502, "name not found")
    if test and ("%s:%s" % (host, port)) == test:
        return ips[0]
    if not all(ip_erlaubt(i) for i in ips):
        raise Fehler("privat", 403, "address not allowed (private or local network)")
    return ips[0]


class _Verbindung(http.client.HTTPConnection):
    """Verbindet zu einer festen, schon geprüften IP; Host-Kopf und Zertifikat nutzen den Namen."""
    def __init__(self, ip, port, host, https, timeout):
        http.client.HTTPConnection.__init__(self, ip, port, timeout=timeout)
        self._name, self._https = host, https

    def connect(self):
        s = socket.create_connection((self.host, self.port), self.timeout)
        if self._https:
            s = ssl.create_default_context().wrap_socket(s, server_hostname=self._name)
        self.sock = s


def _lesen(r, ende):
    """Liest höchstens MAX_BYTES (nach dem Entpacken) und achtet auf die Gesamtzeit."""
    gz = (r.getheader("Content-Encoding") or "").lower() in ("gzip", "x-gzip")
    d = zlib.decompressobj(16 + zlib.MAX_WBITS) if gz else None
    out, n = [], 0
    while True:
        if time.monotonic() > ende:
            raise Fehler("zeit", 504, "timeout")
        b = r.read(65536)
        if not b:
            break
        if d:
            try:
                b = d.decompress(b, MAX_BYTES + 1 - n)
            except zlib.error:
                raise Fehler("abruf", 502, "bad encoding")
        n += len(b)
        if n > MAX_BYTES:
            raise Fehler("zu_gross", 413, "page too large")
        out.append(b)
    return b"".join(out)


def laden(url):
    """Holt die Seite -> (bytes, kopf_charset, endadresse). Wirft Fehler."""
    ende = time.monotonic() + GESAMT_SEKUNDEN
    aktuell = url
    for runde in range(MAX_WEITER + 1):
        z, art = pruefe_adresse(aktuell)
        if z is None:
            raise Fehler("adresse", 400, "not an address I can fetch (only http and https)")
        p, port = z
        https = p.scheme == "https"
        port = port or (443 if https else 80)
        ip = _aufloesen(p.hostname, port)
        pfad = (p.path or "/") + ("?" + p.query if p.query else "")
        c = _Verbindung(ip, port, p.hostname, https, max(1.0, ende - time.monotonic()))
        try:
            try:
                c.request("GET", pfad, headers={"Host": p.netloc.rsplit("@", 1)[-1], "User-Agent": USER_AGENT, "Accept": "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1",
                                                "Accept-Language": "de,en;q=0.8", "Accept-Encoding": "gzip", "Connection": "close"})
                r = c.getresponse()
            except socket.timeout:
                raise Fehler("zeit", 504, "timeout")
            except (OSError, http.client.HTTPException, ssl.SSLError):
                raise Fehler("abruf", 502, "the page did not answer")
            if r.status in (301, 302, 303, 307, 308):
                ziel = r.getheader("Location") or ""
                if runde >= MAX_WEITER or not ziel:
                    raise Fehler("abruf", 502, "too many redirects")
                aktuell = urllib.parse.urljoin(aktuell, ziel)
                continue
            if r.status >= 400:
                raise Fehler("abruf", 502, "the page refused (status %d)" % r.status)
            ctype = (r.getheader("Content-Type") or "text/html").split(";")[0].strip().lower()
            if ctype not in ("text/html", "application/xhtml+xml", "text/plain"):
                raise Fehler("kein_text", 415, "not a text page")
            lang = r.getheader("Content-Language") or ""
            cs = re.search(r"charset=([\w\-]+)", r.getheader("Content-Type") or "", re.I)
            try:
                roh = _lesen(r, ende)
            except socket.timeout:
                raise Fehler("zeit", 504, "timeout")
            except (OSError, http.client.HTTPException):
                raise Fehler("abruf", 502, "the page was cut off")
            return roh, (cs.group(1) if cs else ""), ctype, aktuell
        finally:
            c.close()
    raise Fehler("abruf", 502, "too many redirects")


# ---- Text herausziehen ----
SKIP = {"script", "style", "noscript", "nav", "header", "footer", "aside", "form", "svg", "button", "select", "iframe", "template", "dialog", "figure", "picture", "audio", "video", "canvas", "menu", "head"}
VOID = {"br", "hr", "img", "input", "meta", "link", "area", "base", "col", "embed", "source", "track", "wbr", "param"}
BLOCK = {"p", "div", "li", "ul", "ol", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "section", "article", "main", "tr", "td", "th", "table", "br", "pre", "dd", "dt", "details", "summary", "figcaption"}
HEAD = {"h1", "h2", "h3", "h4", "h5", "h6"}
HINT = re.compile(r"(^|[\s_-])(cookie|consent|gdpr|banner|advert|ads?|adslot|sponsor|newsletter|subscribe|paywall|share|social|comments?|related|recommend|teaser|sidebar|menu|navigation|navbar|breadcrumb|promo|popup|modal|overlay|toolbar|footer|header|login|signin)s?($|[\s_-])", re.I)


class _Auszug(HTMLParser):
    def __init__(self):
        HTMLParser.__init__(self, convert_charrefs=True)
        self.stapel = []        # (tag, überspringen, in_artikel)
        self.puffer = []
        self.zeilen = []        # (text, kopf, im_artikel)
        self.titel = ""
        self.og = ""
        self.lang = ""
        self.in_titel = False
        self.im_kopf = None
        self.skip_n = 0
        self.art_n = 0

    def _flush(self):
        t = re.sub(r"\s+", " ", "".join(self.puffer)).strip()
        self.puffer = []
        if t:
            self.zeilen.append((t, self.im_kopf, self.art_n > 0))

    def handle_starttag(self, tag, attrs):
        a = dict((k, v or "") for k, v in attrs)
        if tag == "html" and a.get("lang"):
            self.lang = a["lang"]
        if tag == "meta" and (a.get("property") == "og:title" or a.get("name") == "twitter:title") and a.get("content") and not self.og:
            self.og = a["content"].strip()
        if tag == "title":
            self.in_titel = True
        if tag in VOID:
            if tag == "br" and not self.skip_n:
                self._flush()
            return
        hint = bool(HINT.search((a.get("class", "") + " " + a.get("id", "") + " " + a.get("role", "")).strip())) or a.get("aria-hidden") == "true" or "hidden" in a
        skip = tag in SKIP or (hint and tag not in ("html", "body", "article", "main"))
        if not self.skip_n and tag in BLOCK:
            self._flush()
        art = tag in ("article", "main") and not skip
        self.stapel.append((tag, skip, art))
        if skip:
            self.skip_n += 1
        if art:
            self.art_n += 1
        if tag in HEAD and not self.skip_n:
            self.im_kopf = tag

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_titel = False
        if tag in VOID:
            return
        if not any(s[0] == tag for s in self.stapel):
            return
        while self.stapel:
            t, skip, art = self.stapel.pop()
            if not self.skip_n and t in BLOCK:
                self._flush()
            if skip:
                self.skip_n -= 1
            if art:
                self.art_n -= 1
            if t in HEAD and self.im_kopf == t:
                self.im_kopf = None
            if t == tag:
                break
        if not self.skip_n and tag in BLOCK:
            self._flush()

    def handle_data(self, d):
        if self.in_titel:
            self.titel += d
        elif not self.skip_n:
            self.puffer.append(d)

    def close(self):
        HTMLParser.close(self)
        self._flush()


def _zu_text(zeilen):
    out, letzte = [], None
    for t, kopf, _ in zeilen:
        if not kopf and len(t) < 40 and len(t.split()) < 5:
            continue                     # Menüreste, Zeitangaben, "Weiterlesen" und ähnliche Kurzzeilen
        if t == letzte:
            continue
        out.append(t)
        letzte = t
    return "\n\n".join(out)


def auszug(html):
    """-> {title, text, lang}. Bevorzugt den Text in article/main, sonst alles, was nicht ausgeblendet ist."""
    p = _Auszug()
    try:
        p.feed(html)
        p.close()
    except Exception:
        pass
    art = _zu_text([z for z in p.zeilen if z[2]])
    alles = _zu_text(p.zeilen)
    text = art if len(art) >= MIN_ZEICHEN else alles
    titel = re.sub(r"\s+", " ", p.og or p.titel).strip()
    return {"title": titel, "text": text, "lang": p.lang.strip()}


def _dekodieren(roh, charset, ctype):
    for cs in (charset, "utf-8"):
        if cs:
            try:
                return roh.decode(cs)
            except (LookupError, UnicodeDecodeError):
                pass
    m = re.search(rb"<meta[^>]+charset=[\"']?([\w\-]+)", roh[:4096], re.I)
    if m:
        try:
            return roh.decode(m.group(1).decode("ascii"))
        except (LookupError, UnicodeDecodeError):
            pass
    return roh.decode("utf-8", "replace")


def hole(url):
    """-> (http_code, antwort). Antwort: {title, text, chars, lang} oder {error, kind}.
    kind: adresse | privat | abruf | zeit | zu_gross | kein_text | leer."""
    try:
        roh, charset, ctype, _ = laden(url)
    except Fehler as e:
        return e.code, {"error": e.text, "kind": e.art}
    s = _dekodieren(roh, charset, ctype)
    if ctype == "text/plain":
        a = {"title": "", "text": s.strip(), "lang": ""}
    else:
        a = auszug(s)
    if len(a["text"]) < MIN_ZEICHEN:
        return 422, {"error": "no article text found (menus only, a login or a paywall)", "kind": "leer"}
    a["chars"] = len(a["text"])
    return 200, a
