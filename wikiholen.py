#!/usr/bin/env python3
"""wikiholen.py – ein MediaWiki (z. B. ein Fahrzeug-Wiki) als Textdatei für WikiHeinz holen (nur Standardbibliothek).

Aufruf (Termux, im Ordner AIUIheinz):
    python3 wikiholen.py https://www.t4-wiki.de/ --out data/wiki/t4-wiki.jsonl.gz
Danach in WikiHeinz › Quellen bei der Datei auf „Import“ tippen; der Server importiert sie im Hintergrund.

Das Skript nutzt die Schnittstelle api.php des Wikis (kein Spiegeln der Webseiten): es listet alle Seiten des Hauptnamensraums auf und holt je Seite den Text.
  --modus auto      Klartext-Auszug, wenn das Wiki ihn liefert (Erweiterung TextExtracts, eine Anfrage je Seite), sonst Wikitext in Stapeln, grob bereinigt
  --modus wikitext  immer Wikitext in Stapeln (schneller, Text weniger sauber)
Ausgabe: eine JSON-Zeile je Seite im Format der Wikipedia-Dateien ({"word": Titel, "senses": [{"glosses": [Text]}]}). Eine vorhandene Ausgabedatei wird fortgesetzt (schon
geholte Titel werden übersprungen); mit .gz am Ende wird sie gepackt. Zwischen den Anfragen wartet das Skript (--pause), um das Wiki zu schonen.
Hinweis: Inhalt und Lizenz gehören dem Wiki; die Datei ist für den eigenen Gebrauch offline gedacht.
"""
import argparse
import gzip
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

UA = "AIUIheinz-wikiholen/1 (Offline-Kopie fuer den eigenen Gebrauch)"
MAX_TEXT = 30000


def api(url, params, tries=4):
    q = dict(params, format="json", formatversion="2", maxlag="8")
    full = url + "?" + urllib.parse.urlencode(q)
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(full, headers={"User-Agent": UA}), timeout=60) as r:
                data = json.loads(r.read().decode("utf-8"))
            if isinstance(data, dict) and isinstance(data.get("error"), dict) and data["error"].get("code") == "maxlag":
                time.sleep(5)
                continue
            return data
        except (urllib.error.URLError, OSError, ValueError):
            if i == tries - 1:
                raise
            time.sleep(2 * (i + 1))
    return {}


def finde_api(basis):
    b = basis.rstrip("/")
    wurzel = re.match(r"^(https?://[^/]+)", b)
    kandidaten = []
    for c in (b + "/api.php", b + "/w/api.php", b + "/mediawiki/api.php", (wurzel.group(1) + "/api.php") if wurzel else "", (wurzel.group(1) + "/w/api.php") if wurzel else ""):
        if c and c not in kandidaten:
            kandidaten.append(c)
    for c in kandidaten:
        try:
            d = api(c, {"action": "query", "meta": "siteinfo"}, tries=1)
            if isinstance(d, dict) and isinstance(d.get("query"), dict):
                return c
        except (urllib.error.URLError, OSError, ValueError):
            continue
    return None


def titel_liste(url, ns, pause):
    weiter = None
    while True:
        p = {"action": "query", "list": "allpages", "aplimit": "500", "apnamespace": str(ns), "apfilterredir": "nonredirects"}
        if weiter:
            p["apcontinue"] = weiter
        d = api(url, p)
        for s in (d.get("query") or {}).get("allpages") or []:
            yield s["title"]
        weiter = (d.get("continue") or {}).get("apcontinue")
        if not weiter:
            return
        time.sleep(pause)


# ---------- Wikitext grob in Text umwandeln ----------
def wikitext_zu_text(t):
    t = re.sub(r"<!--.*?-->", "", t, flags=re.S)
    t = re.sub(r"<ref[^>/]*/>", "", t)
    t = re.sub(r"<ref[^>]*>.*?</ref>", "", t, flags=re.S)
    t = re.sub(r"<(script|style|gallery|math|syntaxhighlight|pre)[^>]*>.*?</\1>", "", t, flags=re.S | re.I)
    t = re.sub(r"\{\|.*?\|\}", "", t, flags=re.S)                      # Tabellen
    for _ in range(12):                                                 # Vorlagen, von innen nach außen
        n = re.sub(r"\{\{[^{}]*\}\}", "", t)
        if n == t:
            break
        t = n
    t = re.sub(r"\[\[(?:Datei|File|Bild|Image|Kategorie|Category):[^\[\]]*(?:\[\[[^\[\]]*\]\][^\[\]]*)*\]\]", "", t, flags=re.I)
    t = re.sub(r"\[\[([^\]|]*)\|([^\]]*)\]\]", r"\2", t)
    t = re.sub(r"\[\[([^\]]*)\]\]", r"\1", t)
    t = re.sub(r"\[(?:https?:)?//\S+\s+([^\]]*)\]", r"\1", t)
    t = re.sub(r"\[(?:https?:)?//\S+\]", "", t)
    t = re.sub(r"'{2,5}", "", t)
    t = re.sub(r"^=+\s*(.*?)\s*=+\s*$", r"\1", t, flags=re.M)
    t = re.sub(r"^[*#:;]+\s*", "", t, flags=re.M)
    t = re.sub(r"<br\s*/?>", "\n", t, flags=re.I)
    t = re.sub(r"</?[a-zA-Z][^>]*>", "", t)
    t = re.sub(r"__[A-Z]+__", "", t)
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r"\n{3,}", "\n\n", t)
    return t.strip()


def seite_extrakt(url, titel):
    d = api(url, {"action": "query", "prop": "extracts", "explaintext": "1", "exlimit": "1", "titles": titel})
    ps = (d.get("query") or {}).get("pages") or []
    return (ps[0].get("extract") or "").strip() if ps else ""


def stapel_wikitext(url, titel_liste_):
    d = api(url, {"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main", "titles": "|".join(titel_liste_)})
    out = {}
    for p in (d.get("query") or {}).get("pages") or []:
        try:
            out[p["title"]] = wikitext_zu_text(p["revisions"][0]["slots"]["main"]["content"])
        except (KeyError, IndexError, TypeError):
            out[p.get("title", "")] = ""
    return out


def zeile(titel, text):
    return json.dumps({"word": titel, "senses": [{"glosses": [text[:MAX_TEXT]]}]}, ensure_ascii=False) + "\n"


def vorhandene_titel(pfad):
    if not os.path.isfile(pfad):
        return set()
    opener = gzip.open if pfad.endswith(".gz") else open
    ts = set()
    try:
        with opener(pfad, "rt", encoding="utf-8", errors="replace") as f:
            for l in f:
                try:
                    ts.add(json.loads(l)["word"])
                except (ValueError, KeyError, TypeError):
                    pass
    except (EOFError, OSError):
        pass                                                           # abgeschnittene .gz: was lesbar ist, zählt
    return ts


def main(argv=None):
    ap = argparse.ArgumentParser(description="MediaWiki als jsonl-Datei für WikiHeinz holen")
    ap.add_argument("wiki", help="Adresse des Wikis, z. B. https://www.t4-wiki.de/")
    ap.add_argument("--out", default="data/wiki/wiki.jsonl.gz", help="Ausgabedatei (.jsonl oder .jsonl.gz)")
    ap.add_argument("--modus", choices=("auto", "wikitext"), default="auto")
    ap.add_argument("--namespace", type=int, default=0, help="Namensraum (0 = normale Seiten)")
    ap.add_argument("--pause", type=float, default=0.4, help="Sekunden zwischen Anfragen")
    ap.add_argument("--limit", type=int, default=0, help="nur die ersten N Seiten (zum Ausprobieren)")
    ap.add_argument("--min", type=int, default=40, help="Seiten mit weniger Zeichen Text auslassen")
    a = ap.parse_args(argv)

    url = finde_api(a.wiki)
    if not url:
        print("Keine MediaWiki-Schnittstelle (api.php) gefunden unter", a.wiki, file=sys.stderr)
        return 2
    print("Schnittstelle:", url)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    fertig = vorhandene_titel(a.out)
    if fertig:
        print("Fortsetzen: %d Seiten schon vorhanden" % len(fertig))
    opener = gzip.open if a.out.endswith(".gz") else open
    modus = a.modus
    n = neu = 0
    puffer = []
    with opener(a.out, "at", encoding="utf-8") as f:
        def sichere():
            nonlocal neu
            for t, x in puffer:
                if len(x) >= a.min:
                    f.write(zeile(t, x))
                    neu += 1
            puffer.clear()
            f.flush()
            print("  %d Seiten gesehen, %d neu geschrieben" % (n, neu), flush=True)
        stapel = []

        def stapel_abarbeiten():
            if modus == "wikitext" and stapel:
                texte = stapel_wikitext(url, stapel)
                for t in stapel:
                    puffer.append((t, texte.get(t, "")))
                stapel.clear()
                time.sleep(a.pause)

        for titel in titel_liste(url, a.namespace, a.pause):
            n += 1
            if a.limit and n > a.limit:
                break
            if titel in fertig:
                continue
            if modus == "auto":
                try:
                    x = seite_extrakt(url, titel)
                except (urllib.error.URLError, OSError, ValueError):
                    x = ""
                if not x and not puffer and neu == 0 and n <= 3:
                    modus = "wikitext"                                 # das Wiki liefert keine Klartext-Auszüge
                    print("Keine Klartext-Auszüge verfügbar, nehme Wikitext.")
                else:
                    puffer.append((titel, x))
                    time.sleep(a.pause)
                    if len(puffer) >= 50:
                        sichere()
                    continue
            stapel.append(titel)
            if len(stapel) >= 40:
                stapel_abarbeiten()
                sichere()
        stapel_abarbeiten()
        sichere()
    print("Fertig:", a.out, "(%d Seiten neu, %d gesamt)" % (neu, neu + len(fertig)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
