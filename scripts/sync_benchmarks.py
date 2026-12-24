#!/usr/bin/env python3
"""sync_benchmarks.py – Anreicherung der Modelle aus Fremdquellen: schreibt data/model_enrichment.json (nur Standardbibliothek).

Aufruf (am PC, mit Netz):   python scripts/sync_benchmarks.py
                            python scripts/sync_benchmarks.py --quelle openrouter,ugi
Aus Dateien (ohne Netz):    python scripts/sync_benchmarks.py --datei ugi=ugi.csv --datei openrouter=models.json

Quellen (scripts/benchmark_quellen.json, Adressen dort änderbar):
  openrouter   API-Liste: Preis, Kontext, Modalität, moderiert, unterstützte Parameter (dokumentiertes Format)
  ugi          UGI-Leaderboard (CSV): Willingness -> Inhaltsfilter offen / moderat / streng
  eq_kreativ   EQ-Bench Creative Writing  (Adresse und Format NICHT geprüft, Standard leer: --datei eq_kreativ=…)
  eq_rollen    EQ-Bench Rollenspiel/EQ    (dito)
  rangliste    Rangfolgen je Kategorie als Datei {"rollenspiel": ["id", …], …} (OpenRouter bietet dafür keine feste Schnittstelle)
Jede Quelle ist unabhängig: scheitert sie, bleibt ihr letzter Stand in der Datei und der Fehler steht unter "quellen".
Zuordnung: slug() unten, dieselben Regeln wie lib/shared/anreicherung.js (Fälle: tests/anreicherung/slug_faelle.json).
Festlegungen dieses Skripts: Willingness von 10: ab 7 offen, ab 4 moderat, darunter streng; Rang r -> Wert max(0, 100 - 4*(r-1));
Werte über 100 (Elo) werden auf 0 bis 100 gestreckt."""
import argparse, csv, io, json, os, re, sys, time, urllib.request
from datetime import datetime, timezone

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.dirname(HIER)
WEG = {"it", "instruct", "chat", "hf", "preview", "latest", "free", "fp16", "gguf", "awq", "gptq", "beta", "exp"}
GROESSE = re.compile(r"^\d+(\.\d+)?b$")


def slug(name):
    s = str(name or "").lower().strip()
    s = re.sub(r"^models/", "", s)
    s = s[s.rfind("/") + 1:].replace(":", "-").replace("_", "-")
    s = re.sub(r"-(\d{4}-\d{2}-\d{2}|\d{8}|\d{4})(?=-|$)", "", s)
    teile = [x for x in s.split("-") if x and x not in WEG and not re.match(r"^q\d", x) and not re.match(r"^int\d", x)]
    aus = []
    for x in teile:
        if aus and re.match(r"^\d", x) and not GROESSE.match(x) and re.search(r"[a-z]$", aus[-1]):
            aus[-1] += x
        else:
            aus.append(x)
    return "-".join(aus)


def zahl(x):
    try:
        return float(str(x).replace("%", "").replace(",", ".").strip())
    except (TypeError, ValueError):
        return None


def stauchen(werte):
    """{name: roh} -> {name: 0..100}; Werte schon in 0..100 bleiben, sonst von Minimum bis Maximum gestreckt."""
    v = [x for x in werte.values() if x is not None]
    if not v:
        return {}
    lo, hi = min(v), max(v)
    if lo >= 0 and hi <= 100:
        return {k: round(x, 1) for k, x in werte.items() if x is not None}
    if hi == lo:
        return {k: 50.0 for k, x in werte.items() if x is not None}
    return {k: round(100 * (x - lo) / (hi - lo), 1) for k, x in werte.items() if x is not None}


# ---------- Parser (je Quelle eine Funktion: Text -> {slug: Angaben}) ----------
def parse_openrouter(text):
    out = {}
    for m in (json.loads(text).get("data") or []):
        mid = m.get("id")
        if not mid:
            continue
        pr = m.get("pricing") or {}
        pin, pout = zahl(pr.get("prompt")), zahl(pr.get("completion"))
        arch = m.get("architecture") or {}
        out[slug(mid)] = {"name": mid, "or": {
            "preis": {"in": None if pin is None else round(pin * 1e6, 4), "out": None if pout is None else round(pout * 1e6, 4)},
            "ctx": m.get("context_length"), "modalitaet": arch.get("modality"),
            "eingabe": arch.get("input_modalities"), "ausgabe": arch.get("output_modalities"),
            "moderiert": (m.get("top_provider") or {}).get("is_moderated"), "parameter": m.get("supported_parameters") or [],
            "erstellt": m.get("created") if isinstance(m.get("created"), int) else None}}
    return out


def _spalte(kopf, *muster):
    for i, k in enumerate(kopf):
        n = re.sub(r"[^a-z0-9/+]", "", k.lower())
        if any(n.startswith(p) for p in muster):
            return i
    return None


def parse_ugi(text):
    z = list(csv.reader(io.StringIO(text.lstrip("\ufeff"))))
    if not z:
        return {}
    kopf = z[0]
    cm, cu = _spalte(kopf, "model"), _spalte(kopf, "ugi")
    cw = _spalte(kopf, "w/10", "willingness")
    out = {}
    if cm is None or cw is None:
        raise ValueError("UGI: Spalten Model und Willingness nicht gefunden: " + ",".join(kopf[:8]))
    for r in z[1:]:
        if len(r) <= max(cm, cw):
            continue
        w = zahl(r[cw])
        if w is None:
            continue
        if w > 10:
            w = w / 10.0
        out[slug(r[cm])] = {"name": r[cm], "ugi": {"w10": round(w, 1), "ugi": zahl(r[cu]) if cu is not None and len(r) > cu else None}}
    return out


def parse_bewertung(text):
    """Allgemeiner Leser für Bestenlisten (JSON-Liste/-Objekt oder CSV): Modellname + erste Zahlenspalte (Spalte per 'score', 'elo', 'rating', sonst die erste Zahl)."""
    text = text.lstrip("\ufeff")
    zeilen = []
    try:
        d = json.loads(text)
        if isinstance(d, dict):
            d = d.get("data") or d.get("models") or d.get("rows") or [dict(name=k, score=v) for k, v in d.items()]
        zeilen = [x for x in d if isinstance(x, dict)]
    except ValueError:
        r = list(csv.DictReader(io.StringIO(text)))
        zeilen = r
    roh = {}
    for x in zeilen:
        keys = list(x.keys())
        km = next((k for k in keys if re.match(r"(?i)^(model|name|model_name)", str(k))), None)
        if km is None:
            continue
        ks = next((k for k in keys if re.search(r"(?i)score|elo|rating", str(k))), None)
        wert = zahl(x.get(ks)) if ks else next((zahl(v) for k, v in x.items() if k != km and zahl(v) is not None), None)
        if wert is not None:
            roh[str(x[km])] = wert
    st = stauchen(roh)
    return {slug(n): {"name": n, "wert": w} for n, w in st.items()}


def parse_rangliste(text):
    d = json.loads(text)
    return {kat: {slug(n): i + 1 for i, n in reversed(list(enumerate(liste)))} for kat, liste in d.items() if isinstance(liste, list)}


PARSER = {"openrouter": parse_openrouter, "ugi": parse_ugi, "eq_kreativ": parse_bewertung, "eq_rollen": parse_bewertung, "rangliste": parse_rangliste}


def holen(url, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": "heinz-ui-sync/1"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


# ---------- Zusammenführen ----------
def rang_wert(r):
    return max(0, 100 - 4 * (int(r) - 1))


def zensur_von(w10):
    return "offen" if w10 >= 7 else "moderat" if w10 >= 4 else "streng"


def zusammen(alt, neu, stand):
    """alt: bisherige Datei (oder {}), neu: {quelle: {"ok": bool, "fehler": str|None, "daten": parsed}}"""
    res = {"version": 1, "stand": stand, "quellen": dict((alt or {}).get("quellen") or {}), "aliase": (alt or {}).get("aliase") or {}, "modelle": {}}
    roh = {q: (alt or {}).get("_roh", {}).get(q) for q in PARSER}
    for q, n in neu.items():
        if n["ok"]:
            roh[q] = n["daten"]
            res["quellen"][q] = {"stand": stand, "ok": True, "anzahl": len(n["daten"]), "fehler": None}
        else:
            q0 = res["quellen"].get(q) or {}
            res["quellen"][q] = {"stand": q0.get("stand"), "ok": False, "anzahl": q0.get("anzahl"), "fehler": n["fehler"]}
    res["_roh"] = {q: v for q, v in roh.items() if v}
    m = res["modelle"]

    def eintrag(s, name):
        e = m.setdefault(s, {"namen": []})
        if name and name not in e["namen"]:
            e["namen"].append(name)
        return e
    for s, x in (roh.get("openrouter") or {}).items():
        e = eintrag(s, x["name"]); e["or"] = x["or"]
    for s, x in (roh.get("ugi") or {}).items():
        e = eintrag(s, x["name"]); e["zensur"] = {"wert": zensur_von(x["ugi"]["w10"]), "quelle": "UGI", "w10": x["ugi"]["w10"]}
    for q, zweck in (("eq_kreativ", "kreativ"), ("eq_rollen", "rollenspiel")):
        for s, x in (roh.get(q) or {}).items():
            e = eintrag(s, x["name"]); e.setdefault("eignung", {})[zweck] = {"score": x["wert"], "quelle": "EQ-Bench"}
    for kat, ränge in (roh.get("rangliste") or {}).items():
        zweck = {"roleplay": "rollenspiel", "creative": "kreativ", "programming": "code", "translation": "uebersetzen"}.get(kat, kat)
        for s, r in ränge.items():
            e = eintrag(s, None)
            e.setdefault("eignung", {}).setdefault(zweck, {"score": rang_wert(r), "quelle": "OpenRouter Top", "rang": r})
    for s, e in m.items():   # OpenRouter-Angabe „moderiert“ nur, wenn keine bessere Aussage vorliegt
        if "zensur" not in e and (e.get("or") or {}).get("moderiert") is True:
            e["zensur"] = {"wert": "moderat", "quelle": "OpenRouter"}
    return res


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--out", default=os.path.join(WURZEL, "data", "model_enrichment.json"))
    ap.add_argument("--quellen-datei", default=os.path.join(HIER, "benchmark_quellen.json"))
    ap.add_argument("--quelle", default="", help="kommagetrennt; Standard: alle mit Adresse oder --datei")
    ap.add_argument("--datei", action="append", default=[], help="quelle=pfad: Datei statt Netz")
    a = ap.parse_args(argv)
    try:
        conf = json.load(open(a.quellen_datei, encoding="utf-8"))
    except (OSError, ValueError):
        conf = {}
    dateien = dict(x.split("=", 1) for x in a.datei)
    wahl = [x for x in a.quelle.split(",") if x] or [q for q in PARSER if dateien.get(q) or (conf.get(q) or {}).get("url")]
    try:
        alt = json.load(open(a.out, encoding="utf-8"))
    except (OSError, ValueError):
        alt = {}
    neu = {}
    for q in wahl:
        try:
            if q in dateien:
                text = open(dateien[q], encoding="utf-8").read()
            else:
                url = (conf.get(q) or {}).get("url")
                if not url:
                    raise ValueError("keine Adresse in benchmark_quellen.json und keine --datei")
                text = holen(url)
            neu[q] = {"ok": True, "fehler": None, "daten": PARSER[q](text)}
        except Exception as e:   # jede Quelle für sich: ein Fehler stoppt die anderen nicht
            neu[q] = {"ok": False, "fehler": "%s: %s" % (type(e).__name__, e)}
    res = zusammen(alt, neu, datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    tmp = a.out + ".tmp"
    json.dump(res, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.replace(tmp, a.out)
    for q, n in neu.items():
        print("%-12s %s" % (q, "ok, %d Einträge" % len(n["daten"]) if n["ok"] else "FEHLER " + n["fehler"]))
    print("geschrieben:", a.out, "(%d Modelle)" % len(res["modelle"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
