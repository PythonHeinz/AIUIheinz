#!/usr/bin/env python3
"""Baut aus dem Handbuch (docs/benutzer/*.md, feste Kapitelvorlage) ein WikiHeinz-Wiki mit fertigen Modulen:
docs/meinwiki/heinz-handbuch.json (Format "wikiheinz-1", eigene Quelle "heinz-handbuch"; WikiHeinz > Quellen > Datei importieren).
Aufgabenkapitel werden Anleitungen (Ziel, Voraussetzungen, je Schritt ein Modul, Erfolgskontrolle, je Symptom ein Hinweis), Konzept- und Referenzkapitel Begriffe mit Textmodulen.
Aufruf: python3 tools/wikiheinz/make_handbuch_wiki.py  (die Handbuchdateien werden nur gelesen)"""
import glob, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC, OUT = os.path.join(ROOT, "docs", "benutzer"), os.path.join(ROOT, "docs", "meinwiki", "heinz-handbuch.json")


def neuester_stand():
    """Neuestes Datum aus den Kopfzeilen `stand:` der Kapitel (so bleibt die Datei bei gleichem Inhalt gleich und der Test auf Aktualität stabil)."""
    daten = []
    for f in glob.glob(os.path.join(SRC, "*.md")):
        with open(f, encoding="utf-8") as fh:
            daten += re.findall(r"^stand:\s*(\d{4}-\d{2}-\d{2})", fh.read(2000), re.M)
    return max(daten) if daten else "2026-12-02"


DATE = neuester_stand()
SAMMLUNG = "Heinz Handbuch"
START = "Heinz Handbuch – Inhalt"
GRUPPEN = {"A": "Verstehen", "B": "Einrichten und betreiben", "C": "Benutzen und Werkzeuge"}
WARN = re.compile(r"^(Achtung|Warnung|Vorsicht)\s*:\s*", re.I)
n = [0]
PLATZ = re.compile(r"\((?:noch|Phase)[^)]*\)|noch nicht geschrieben|noch aus der Probe|\bTODO\b|\bTBD\b", re.I)     # Platzhalter gehören nicht in die Online-Hilfe
WARN_LISTE = []
BILD = re.compile(r"^!\[([^\]]*)\]\((bilder/[A-Za-z0-9][A-Za-z0-9._-]{0,80}\.(?:png|webp|jpe?g))\)\s*$", re.I)
BILD_ORDNER = os.path.join(SRC, "bilder")
MAX_BILD_KB = 400


def bild_modul(titel, alt, pfad):
    """Bildmodul (Beschreibung = Alt-Text, Pfad relativ zu docs/benutzer/); prüft Datei, Größe und Beschreibung."""
    f = os.path.join(SRC, pfad)
    if not os.path.isfile(f):
        WARN_LISTE.append("%s: Bild %s fehlt im Ordner bilder/" % (titel, pfad))
    elif os.path.getsize(f) > MAX_BILD_KB * 1024:
        WARN_LISTE.append("%s: Bild %s ist %d KB (höchstens %d KB)" % (titel, pfad, os.path.getsize(f) // 1024, MAX_BILD_KB))
    if len(alt.strip()) < 15:
        WARN_LISTE.append("%s: Bild %s hat keine aussagekräftige Beschreibung (Pflicht: was ist zu sehen?)" % (titel, pfad))
    return mod("bild", alt.strip(), pfad)



def ohne_platzhalter(titel, ms):
    """Module ohne Inhalt oder nur mit Platzhalter entfernen und melden (die Hilfe würde sie als Antwort zitieren)."""
    out = []
    for m in ms:
        rest = PLATZ.sub("", re.sub(r"(Ursache|Lösung)\s*:", "", m["text"] + " " + (m["titel"] if m["t"] == "hinweis" else ""))).strip()
        if len(rest) < 25 and (PLATZ.search(m["titel"] + " " + m["text"]) or not rest):
            WARN_LISTE.append("%s: Modul „%s“ übersprungen (leer oder Platzhalter)" % (titel, m["titel"] or m["t"]))
            continue
        out.append(m)
    return out


def clean(s):
    s = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", s)
    return re.sub(r"[*`]|^>\s*", "", s).strip()


def mod(t, titel, text, nr=None):
    n[0] += 1
    m = {"id": "h%d" % n[0], "t": t, "titel": titel, "text": text.strip()}
    if nr:
        m["nr"] = nr
    return m


def sections(body):
    out, cur = [], ["", []]
    for line in body.split("\n"):
        m = re.match(r"^##\s+(.*)$", line)
        if m:
            out.append(cur); cur = [m.group(1).strip(), []]
        else:
            cur[1].append(line)
    out.append(cur)
    return [(h, [l for l in ls]) for h, ls in out if h or any(l.strip() for l in ls)]


def tabelle(lines):
    rows = [[clean(c) for c in l.strip().strip("|").split("|")] for l in lines if l.strip().startswith("|")]
    return [r for r in rows[2:] if any(r)] if len(rows) > 2 else [], rows[0] if rows else []


def modules(head, secs):
    out, nachher = [], []
    for h, ls in secs:
        out.extend(nachher); nachher = []                 # Bilder eines Abschnitts stehen hinter dem Abschnitt
        if h.lower() != "schritte":
            nachher = [bild_modul(head["titel_de"], b.group(1), b.group(2)) for b in (BILD.match(l.strip()) for l in ls) if b]
            ls = [l for l in ls if not BILD.match(l.strip())]
        low = h.lower()
        if low.startswith("stand und status") or low == "siehe auch":
            continue
        txt = [l for l in ls if l.strip()]
        h = h or "Einleitung"; low = h.lower()
        if not txt:
            continue
        if low == "schritte":
            nr = 0
            for l in ls:
                b = BILD.match(l.strip())
                m = re.match(r"^\d+\.\s+(.*)$", l)
                if b:
                    out.append(bild_modul(head["titel_de"], b.group(1), b.group(2)))
                elif m:
                    nr += 1; out.append(mod("schritt", "", clean(m.group(1)), nr))
                elif out and out[-1]["t"] == "schritt" and l.strip():
                    out[-1]["text"] += "\n" + clean(re.sub(r"^\s*[-*]\s+", "", l))
        elif low.startswith("wenn etwas nicht klappt"):
            rows, kopf = tabelle(ls)
            for r in rows:
                if len(r) >= 3:
                    out.append(mod("hinweis", r[0], "Ursache: %s\nLösung: %s" % (r[1], r[2])))
                elif r:
                    out.append(mod("hinweis", r[0], " ".join(r[1:])))
            rest = [clean(l) for l in ls if l.strip() and not l.strip().startswith("|")]
            if rest:
                out.append(mod("notiz", "Wenn etwas nicht klappt", "\n".join(rest)))
        elif any(l.strip().startswith("|") for l in ls):
            rows, kopf = tabelle(ls)
            for r in rows:
                if len(r) >= 2:
                    out.append(mod("text", r[0], " – ".join(r[1:])))
        else:
            zeilen = [clean(re.sub(r"^\s*[-*]\s+", "", l)) for l in txt]
            if low == "voraussetzungen" or all(re.match(r"^\s*[-*]\s", l) for l in txt):
                out.append(mod("liste", h, "\n".join(zeilen)))
            else:
                out.append(mod("text", h, "\n".join(zeilen)))
    out.extend(nachher)
    for m in out:
        if m["t"] not in ("warnung", "bild") and WARN.match(m["text"]):
            m["t"] = "warnung"; m["titel"] = "Sicherheitshinweis"; m["text"] = WARN.sub("", m["text"])
    return out


def page(path):
    text = open(path, encoding="utf-8").read()
    mm = re.match(r"---\n(.*?)\n---\n", text, re.S)
    head = dict((k.strip(), v.strip()) for k, _, v in (l.partition(":") for l in mm.group(1).split("\n")))
    body = re.sub(r"^# [^\n]*\n*", "", text[mm.end():].strip(), count=1).strip()
    aufgabe = head.get("typ") == "aufgabe"
    tags = ["handbuch"] + [t.strip() for t in head.get("tags", "").strip("[]").split(",") if t.strip()]
    kz = [{"key": "Kapitel", "val": head.get("id", ""), "einheit": ""}]
    if head.get("pfad") and head["pfad"] != "außerhalb der App":
        kz.append({"key": "Pfad in der App", "val": head["pfad"], "einheit": ""})
    return {"titel": head["titel_de"], "text": body, "tags": tags, "links": [], "herkunft": {"sammlung": SAMMLUNG}, "erstellt": DATE, "geaendert": DATE,
            "typ": "anleitung" if aufgabe else "begriff", "domaene": "it_elektronik", "kennzahlen": kz, "medien": [],
            "module": ohne_platzhalter(head["titel_de"], modules(head, sections(body))), "roh": ""}


def natuerlich(f):
    m = re.match(r"([A-Z])(\d+)", os.path.basename(f))
    return (m.group(1), int(m.group(2))) if m else ("~", 0)


def kapitelNr(p):
    return next((k["val"] for k in p["kennzahlen"] if k["key"] == "Kapitel"), "")


def verknuepfe(seiten):
    """Weiter/Zurück am Ende jeder Seite (im Modul „Weiter lesen“ und im Text, damit Rückverweise entstehen) plus Startseite mit dem Inhaltsverzeichnis."""
    for i, p in enumerate(seiten):
        z = ["Inhalt: [[%s]]" % START]
        if i > 0:
            z.insert(0, "← Zurück: [[%s|%s – %s]]" % (seiten[i - 1]["titel"], kapitelNr(seiten[i - 1]), seiten[i - 1]["titel"]))
        if i + 1 < len(seiten):
            z.insert(1 if i > 0 else 0, "Weiter: [[%s|%s – %s]] →" % (seiten[i + 1]["titel"], kapitelNr(seiten[i + 1]), seiten[i + 1]["titel"]))
        n[0] += 1
        p["module"].append({"id": "h%d" % n[0], "t": "text", "titel": "Weiter lesen", "text": "\n".join(z)})
        p["text"] += "\n\n## Weiter lesen\n\n" + "\n\n".join(z)
    mods, md = [], []
    n[0] += 1
    intro = "Das Handbuch zu Heinz UI, Kapitel für Kapitel. Tippe ein Kapitel an. Unten in jedem Kapitel führt „Weiter“ zum nächsten."
    mods.append({"id": "h%d" % n[0], "t": "text", "titel": "Einleitung", "text": intro}); md.append(intro)
    for g, name in GRUPPEN.items():
        zeilen = ["[[%s|%s – %s]]" % (p["titel"], kapitelNr(p), p["titel"]) for p in seiten if kapitelNr(p).startswith(g)]
        if zeilen:
            n[0] += 1
            mods.append({"id": "h%d" % n[0], "t": "liste", "titel": name, "text": "\n".join(zeilen)})
            md.append("## %s\n\n%s" % (name, "\n".join("- " + z for z in zeilen)))
    start = {"titel": START, "text": "\n\n".join(md), "tags": ["handbuch"], "links": [], "herkunft": {"sammlung": SAMMLUNG}, "erstellt": DATE, "geaendert": DATE,
             "typ": "begriff", "domaene": "it_elektronik", "kennzahlen": [{"key": "Kapitel", "val": "0", "einheit": ""}], "medien": [], "module": mods, "roh": ""}
    return [start] + seiten


def build():
    files = [f for f in glob.glob(os.path.join(SRC, "*.md")) if not os.path.basename(f).startswith(("_", "README", "INDEX"))]
    alle = [page(f) for f in sorted(files, key=natuerlich)]
    for p in alle:
        if sum(len(m["text"]) for m in p["module"]) < 120:
            p["module"] = []
            WARN_LISTE.append("%s: Seite übersprungen (kein oder nur Platzhalter-Inhalt)" % p["titel"])
        if sum(len(m["text"]) for m in p["module"]) > 0 and not any(m["t"] in ("schritt", "hinweis") for m in p["module"]) and p["typ"] == "anleitung":
            WARN_LISTE.append("%s: Anleitung ohne Schritte und Hinweise" % p["titel"])
        for m in p["module"]:
            if len(m["text"]) > 900:
                WARN_LISTE.append("%s: Modul „%s“ hat %d Zeichen (Richtwert höchstens 900, besser teilen)" % (p["titel"], m["titel"] or m["t"], len(m["text"])))
    seiten = verknuepfe([p for p in alle if p["module"]])
    return json.dumps({"format": "wikiheinz-1", "quelle": {"id": "heinz-handbuch", "name": SAMMLUNG}, "stand": DATE, "seiten": seiten}, ensure_ascii=False, indent=1) + "\n"


if __name__ == "__main__":
    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(build())
    print("heinz-handbuch.json geschrieben (%d Hinweise)" % len(WARN_LISTE))
    for w in WARN_LISTE:
        print("  - " + w)
