#!/usr/bin/env python3
"""wikiholen.py – ein MediaWiki (z. B. ein Fahrzeug-Wiki) als Textdatei für WikiHeinz holen (nur Standardbibliothek).

Aufruf (Termux, im Ordner AIUIheinz):
    python3 wikiholen.py https://www.t4-wiki.de/ --out data/wiki/t4-wiki.jsonl.gz
Danach in WikiHeinz › Quellen bei der Datei auf „Import“ tippen; der Server importiert sie im Hintergrund.

Das Skript nutzt die Schnittstelle api.php des Wikis (kein Spiegeln der Webseiten): es listet alle Seiten des Hauptnamensraums auf und holt je Seite den Text.
  --modus auto      Klartext-Auszug, wenn das Wiki ihn liefert (Erweiterung TextExtracts, eine Anfrage je Seite), sonst Wikitext in Stapeln, grob bereinigt
  --modus wikitext  immer Wikitext in Stapeln (schneller, Text weniger sauber)
  --domaene, --name, --praefix   Beschreibung der Quelle für WikiHeinz (Hauptgebiet, Anzeigename, Kürzel der Seiten-IDs); stehen in <Ausgabe>.meta und werden beim Import vorbelegt
  --neu             Text von vorn holen (alte Datei wird zu <Datei>.alt; nötig, wenn sich das Textformat geändert hat, z. B. Überschriftsmarken)
  --bilder          auch die Bilder holen: Sie stehen als Zeile [[img:Dateiname|Beschriftung]] im Text (dafür wird Wikitext genommen) und liegen verkleinert (--bildbreite,
                    Standard 900 Pixel) in <Ordner der Ausgabe>/bilder/<Name der Quelle>/. Der Server liefert sie aus, WikiHeinz zeigt sie im Artikel an.
                    Läuft auch auf einer vorhandenen Datei: dann werden nur fehlende Bilder nachgeladen (--nur-bilder).
Ausgabe: eine JSON-Zeile je Seite im Format der Wikipedia-Dateien ({"word": Titel, "senses": [{"glosses": [Text]}]}). Eine vorhandene Ausgabedatei wird fortgesetzt (schon
geholte Titel werden übersprungen); mit .gz am Ende wird sie gepackt. Zwischen den Anfragen wartet das Skript (--pause), um das Wiki zu schonen.
Hinweis: Inhalt und Lizenz gehören dem Wiki; die Datei ist für den eigenen Gebrauch offline gedacht.
"""
import argparse
import gzip
import hashlib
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


# ---------- Bilder ----------
BILD_ENDUNGEN = {"jpg": "jpg", "jpeg": "jpg", "png": "png", "gif": "gif", "webp": "webp", "svg": "png"}      # svg kommt als png-Vorschau
OPTIONEN = re.compile(r"^(thumb|thumbnail|mini|miniatur|frame|framed|frameless|rahmen|rahmenlos|border|rand|left|right|center|centre|none|links|rechts|zentriert|ohne|upright(?:=.*)?|hochkant(?:=.*)?|\d+x?\d*px|x\d+px|link=.*|alt=.*|class=.*|page=.*|lang=.*|baseline|middle|sub|super|top|text-top|bottom|text-bottom)$", re.I)
BILD_PRAEFIX = r"(?:Datei|File|Bild|Image)"


BILD_TITEL = {}          # sicherer Name -> Dateititel (für das Nachladen der Bilder)


def bild_name(titel):
    """Dateiname im Titel -> sicherer Name auf der Platte (stabil, nur a-z 0-9 -) oder '' (Format nicht unterstützt)."""
    t = re.sub(r"^" + BILD_PRAEFIX + r":", "", titel.strip(), flags=re.I).replace("_", " ").strip()
    stamm, _, end = t.rpartition(".")
    if not stamm or end.lower() not in BILD_ENDUNGEN:
        return ""
    slug = re.sub(r"[^a-z0-9]+", "-", stamm.lower().replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss")).strip("-")[:40] or "bild"
    n = hashlib.sha1(t.encode("utf-8")).hexdigest()[:8] + "-" + slug + "." + BILD_ENDUNGEN[end.lower()]
    BILD_TITEL[n] = t
    return n


def _beschriftung(teile):
    cap = [x for x in teile if x.strip() and not OPTIONEN.match(x.strip())]
    c = cap[-1].strip() if cap else ""
    c = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", c)
    return re.sub(r"[\[\]|\n]+", " ", c).strip()


def _bild_marke(inhalt):
    teile = inhalt.split("|")
    n = bild_name(teile[0])
    return "\n\x01" + n + "|" + _beschriftung(teile[1:]) + "\x02\n" if n else ""


# ---------- Wikitext grob in Text umwandeln ----------
def kopf_marken(t):
    """Überschriftszeilen „== Text ==“ werden zur Marke „[[h:Text]]“ (ab Ebene 3 „[[h3:Text]]“); so bleibt die Gliederung erhalten."""
    def marke(m):
        text = m.group(2).strip()
        return ("[[h" + ("3" if len(m.group(1)) >= 3 else "") + ":" + text + "]]") if text else ""
    return re.sub(r"^(=+)\s*(.*?)\s*=+[ \t]*$", marke, t, flags=re.M)


def wikitext_zu_text(t, bilder=False):
    t = re.sub(r"<!--.*?-->", "", t, flags=re.S)
    if bilder:
        t = re.sub(r"<gallery[^>]*>(.*?)</gallery>", lambda m: "\n".join(_bild_marke(l) for l in m.group(1).split("\n") if l.strip()), t, flags=re.S | re.I)
        t = re.sub(r"\[\[" + BILD_PRAEFIX + r":((?:[^\[\]]|\[\[[^\[\]]*\]\])*)\]\]", lambda m: _bild_marke(m.group(1)), t, flags=re.I)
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
    t = kopf_marken(t)
    t = re.sub(r"^[*#:;]+\s*", "", t, flags=re.M)
    t = re.sub(r"<br\s*/?>", "\n", t, flags=re.I)
    t = re.sub(r"</?[a-zA-Z][^>]*>", "", t)
    t = re.sub(r"__[A-Z]+__", "", t)
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r"\n{3,}", "\n\n", t)
    t = re.sub(r"\x01([^|\x02]*)\|([^\x02]*)\x02", lambda m: "[[img:" + m.group(1) + ("|" + m.group(2) if m.group(2) else "") + "]]", t)
    return t.strip()


def schreibe_meta(a, url):
    """<Ausgabe>.meta: Beschreibung der Quelle für den Import in WikiHeinz (Name, Adresse, Stand, Hauptgebiet, Präfix); eine bestehende Datei wird überschrieben."""
    host = urllib.parse.urlparse(a.wiki if "//" in a.wiki else "https://" + a.wiki).netloc.replace("www.", "")
    d = {"name": a.name or host, "url": a.wiki if "//" in a.wiki else "https://" + a.wiki, "stand": time.strftime("%Y-%m-%d"), "domaene": a.domaene}
    if re.match(r"^[a-z0-9]{1,20}$", a.praefix or ""):
        d["praefix"] = a.praefix
    with open(a.out + ".meta", "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)


def seite_extrakt(url, titel):
    d = api(url, {"action": "query", "prop": "extracts", "explaintext": "1", "exlimit": "1", "titles": titel})
    ps = (d.get("query") or {}).get("pages") or []
    return kopf_marken((ps[0].get("extract") or "").strip()) if ps else ""


def stapel_wikitext(url, titel_liste_, bilder=False):
    d = api(url, {"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main", "titles": "|".join(titel_liste_)})
    out = {}
    for p in (d.get("query") or {}).get("pages") or []:
        try:
            out[p["title"]] = wikitext_zu_text(p["revisions"][0]["slots"]["main"]["content"], bilder)
        except (KeyError, IndexError, TypeError):
            out[p.get("title", "")] = ""
    return out


IMG_MARKE = re.compile(r"^\[\[img:([a-z0-9][a-z0-9-]*\.(?:jpg|png|gif|webp))(?:\|.*)?\]\]$", re.M)


def bilder_in_datei(pfad):
    """Dateinamen aller Bildzeilen einer jsonl-Datei (die Originaltitel lassen sich daraus nicht zurückrechnen, darum steht der Titel in der Zeile 'bilder')."""
    opener = gzip.open if pfad.endswith(".gz") else open
    out = {}
    try:
        with opener(pfad, "rt", encoding="utf-8", errors="replace") as f:
            for l in f:
                try:
                    o = json.loads(l)
                except ValueError:
                    continue
                for titel, n in (o.get("bilder") or {}).items():
                    out[n] = titel
    except (EOFError, OSError):
        pass
    return out


def bilder_herunterladen(url, ordner, namen, breite, max_byte, pause):
    """namen: {sicherer Name: Dateititel}. Holt fehlende Bilder verkleinert; gibt (geladen, fehlend) zurück."""
    os.makedirs(ordner, exist_ok=True)
    offen = [(n, t) for n, t in namen.items() if not os.path.isfile(os.path.join(ordner, n))]
    geladen = fehlend = 0
    for i in range(0, len(offen), 40):
        gruppe = offen[i:i + 40]
        titel = {("Datei:" + t if not re.match(r"^" + BILD_PRAEFIX + ":", t, re.I) else t): n for n, t in gruppe}
        d = api(url, {"action": "query", "prop": "imageinfo", "iiprop": "url|size", "iiurlwidth": str(breite), "titles": "|".join(titel)})
        norm = {x["to"]: x["from"] for x in (d.get("query") or {}).get("normalized") or []}
        for p in (d.get("query") or {}).get("pages") or []:
            orig = norm.get(p.get("title"), p.get("title"))
            n = titel.get(orig) or titel.get(p.get("title"))
            ii = (p.get("imageinfo") or [None])[0]
            if not n or not ii:
                fehlend += 1
                continue
            quelle = ii.get("thumburl") or ii.get("url")
            try:
                with urllib.request.urlopen(urllib.request.Request(quelle, headers={"User-Agent": UA}), timeout=60) as r:
                    daten = r.read(max_byte + 1)
                if len(daten) > max_byte:
                    fehlend += 1
                    continue
                tmp = os.path.join(ordner, n + ".tmp")
                with open(tmp, "wb") as f:
                    f.write(daten)
                os.replace(tmp, os.path.join(ordner, n))
                geladen += 1
            except (urllib.error.URLError, OSError):
                fehlend += 1
            time.sleep(pause)
        print("  Bilder: %d geladen, %d nicht verfügbar" % (geladen, fehlend), flush=True)
        time.sleep(pause)
    return geladen, fehlend


def quelle_id(pfad):
    n = re.sub(r"\.(jsonl|json|txt)(\.gz)?$", "", os.path.basename(pfad), flags=re.I)
    return re.sub(r"^-+|-+$", "", re.sub(r"[^a-z0-9-]+", "-", n.lower())) or "quelle"


def zeile(titel, text, bilder=None):
    if bilder:
        return json.dumps({"word": titel, "senses": [{"glosses": [text[:MAX_TEXT]]}], "bilder": bilder}, ensure_ascii=False) + "\n"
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


def bilder_nachladen(url, a, ordner):
    namen = bilder_in_datei(a.out)
    print("Bilder: %d verwendet, Ordner %s" % (len(namen), ordner))
    g, f = bilder_herunterladen(url, ordner, namen, a.bildbreite, a.maxbild, a.pause)
    print("Bilder fertig: %d neu geladen, %d nicht verfügbar. Der Server liefert sie unter dem Namen der Quelle aus." % (g, f))
    return 0


def main(argv=None):
    ap = argparse.ArgumentParser(description="MediaWiki als jsonl-Datei für WikiHeinz holen")
    ap.add_argument("wiki", help="Adresse des Wikis, z. B. https://www.t4-wiki.de/")
    ap.add_argument("--out", default="data/wiki/wiki.jsonl.gz", help="Ausgabedatei (.jsonl oder .jsonl.gz)")
    ap.add_argument("--modus", choices=("auto", "wikitext"), default="auto")
    ap.add_argument("--namespace", type=int, default=0, help="Namensraum (0 = normale Seiten)")
    ap.add_argument("--pause", type=float, default=0.4, help="Sekunden zwischen Anfragen")
    ap.add_argument("--limit", type=int, default=0, help="nur die ersten N Seiten (zum Ausprobieren)")
    ap.add_argument("--min", type=int, default=40, help="Seiten mit weniger Zeichen Text auslassen")
    ap.add_argument("--bilder", action="store_true", help="auch die Bilder holen (Text als Wikitext, Bilder verkleinert)")
    ap.add_argument("--domaene", default="allgemein_lexikon", choices=("technik_kfz", "chemie_kosmetik", "it_elektronik", "outdoor_werkstatt", "allgemein_lexikon"),
                    help="Hauptgebiet der Quelle in WikiHeinz (Standard allgemein_lexikon; z. B. technik_kfz für ein Fahrzeug-Wiki)")
    ap.add_argument("--name", default="", help="Anzeigename der Quelle in WikiHeinz (Standard: Adresse des Wikis)")
    ap.add_argument("--praefix", default="", help="Kürzel für die Seiten-IDs (a bis z und Ziffern, Standard: aus dem Dateinamen, z. B. t4wiki)")
    ap.add_argument("--neu", action="store_true", help="Text von vorn holen (die vorhandene Ausgabedatei wird zu <Datei>.alt, schon geladene Bilder bleiben)")
    ap.add_argument("--nur-bilder", action="store_true", help="nur fehlende Bilder zu einer vorhandenen Ausgabedatei nachladen")
    ap.add_argument("--bildbreite", type=int, default=900, help="Breite der geholten Bilder in Pixeln")
    ap.add_argument("--maxbild", type=int, default=3000000, help="größere Bilder (Bytes) auslassen")
    a = ap.parse_args(argv)

    url = finde_api(a.wiki)
    if not url:
        print("Keine MediaWiki-Schnittstelle (api.php) gefunden unter", a.wiki, file=sys.stderr)
        return 2
    print("Schnittstelle:", url)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    schreibe_meta(a, url)
    if a.neu and os.path.isfile(a.out) and not a.nur_bilder:
        os.replace(a.out, a.out + ".alt")
        print("Alte Datei gesichert als", a.out + ".alt")
    fertig = vorhandene_titel(a.out)
    if fertig:
        print("Fortsetzen: %d Seiten schon vorhanden" % len(fertig))
    opener = gzip.open if a.out.endswith(".gz") else open
    modus = "wikitext" if (a.bilder or a.nur_bilder) else a.modus
    bilderdir = os.path.join(os.path.dirname(os.path.abspath(a.out)), "bilder", quelle_id(a.out))
    if a.nur_bilder:
        return bilder_nachladen(url, a, bilderdir)
    n = neu = 0
    puffer = []
    with opener(a.out, "at", encoding="utf-8") as f:
        def sichere():
            nonlocal neu
            for t, x in puffer:
                if len(x) >= a.min:
                    f.write(zeile(t, x, {BILD_TITEL[b]: b for b in IMG_MARKE.findall(x) if b in BILD_TITEL} if a.bilder else None))
                    neu += 1
            puffer.clear()
            f.flush()
            print("  %d Seiten gesehen, %d neu geschrieben" % (n, neu), flush=True)
        stapel = []

        def stapel_abarbeiten():
            if modus == "wikitext" and stapel:
                texte = stapel_wikitext(url, stapel, a.bilder)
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
    if a.bilder:
        return bilder_nachladen(url, a, bilderdir)
    return 0


if __name__ == "__main__":
    sys.exit(main())
