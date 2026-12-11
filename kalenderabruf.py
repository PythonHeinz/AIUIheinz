"""Abruf der geheimen iCal-Adresse eines Google-Kalenders (Werkzeug Picco, Seite "Kalender"). Nur Standardbibliothek.

Warum auf dem Server: Google erlaubt den Abruf der iCal-Adresse nicht direkt aus dem Browser (kein CORS). Der Server holt den Text
und gibt ihn unverändert an die Seite zurück; die Seite wertet ihn aus (tools/picco/mod/kalender.js).

Regeln:
- Es wird nur eine Adresse von Google zugelassen (https, calendar.google.com oder www.google.com/calendar/, Pfad .../ical/....ics),
  auch bei Weiterleitungen. Der Server ist damit kein offener Abrufer für beliebige Adressen.
- Die Adresse ist ein Geheimnis: sie steht nur im Anfragekörper (POST), wird nie in Protokoll oder Fehlermeldung wiederholt und nie gespeichert.
- Höchstens 4 MB, 15 Sekunden. Nur Lesen.
- Nur für Tests: HEINZ_KALENDER_TESTHOST="127.0.0.1:<Port>" lässt zusätzlich diese eine Adresse über http zu.
"""
import os
import re
import urllib.error
import urllib.parse
import urllib.request

MAX_BYTES = 4 * 1024 * 1024
TIMEOUT = 15
PFAD_RE = re.compile(r"^/calendar/(ical/[^?#]+\.ics)$")


def _testhost():
    return os.environ.get("HEINZ_KALENDER_TESTHOST", "").strip()


def pruefe_adresse(url):
    """-> (adresse, None) mit bereinigter https-Adresse, oder (None, grund). grund: 'leer' | 'form' | 'host'."""
    u = str(url or "").strip()
    if not u:
        return None, "leer"
    if u[:9].lower() == "webcal://":
        u = "https://" + u[9:]
    if len(u) > 600 or re.search(r"[\s\x00-\x1f]", u):
        return None, "form"
    try:
        p = urllib.parse.urlparse(u)
    except ValueError:
        return None, "form"
    test = _testhost()
    if test and p.scheme == "http" and p.netloc == test and p.path.endswith(".ics"):
        return u, None
    if p.scheme != "https" or p.username or p.password:
        return None, "host"
    host = (p.hostname or "").lower()
    if p.port not in (None, 443):
        return None, "host"
    pfad = p.path
    if host == "calendar.google.com":
        ok = bool(PFAD_RE.match(pfad))
    elif host == "www.google.com":
        ok = bool(PFAD_RE.match(pfad))
    else:
        return None, "host"
    if not ok:
        return None, "form"
    return u, None


class _Weiterleitung(urllib.request.HTTPRedirectHandler):
    """Folgt Weiterleitungen nur zu erlaubten Adressen."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        neu, grund = pruefe_adresse(newurl)
        if neu is None:
            raise urllib.error.URLError("redirect-nicht-erlaubt")
        return super().redirect_request(req, fp, code, msg, headers, neu)


def hole(url):
    """Holt den iCal-Text. -> (http_code, antwort). Antwort: {"ics": text} oder {"error": text, "kind": art}.
    art: 'adresse' (nicht erlaubt oder leer) | 'abruf' (Google nicht erreichbar oder lehnt ab) | 'zu-gross' | 'kein-kalender'."""
    adresse, grund = pruefe_adresse(url)
    if adresse is None:
        return 400, {"error": "address not allowed (%s)" % grund, "kind": "adresse"}
    req = urllib.request.Request(adresse, headers={"User-Agent": "AIUIheinz-Picco/1", "Accept": "text/calendar, text/plain"})
    try:
        with urllib.request.build_opener(_Weiterleitung).open(req, timeout=TIMEOUT) as r:
            roh = r.read(MAX_BYTES + 1)
    except urllib.error.HTTPError as e:
        return 502, {"error": "calendar server answered %d" % e.code, "kind": "abruf", "status": e.code}
    except (urllib.error.URLError, OSError, ValueError):
        return 502, {"error": "calendar server not reachable", "kind": "abruf"}
    if len(roh) > MAX_BYTES:
        return 502, {"error": "calendar is larger than 4 MB", "kind": "zu-gross"}
    text = roh.decode("utf-8", "replace")
    if "BEGIN:VCALENDAR" not in text[:2048]:
        return 502, {"error": "the address did not return a calendar", "kind": "kein-kalender"}
    return 200, {"ics": text}
