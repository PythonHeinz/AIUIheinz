#!/usr/bin/env python3
"""Prüfskript für den AVprompt-Katalog (Phase 1). Nur Standardbibliothek.
Aufruf: python3 tools/avprompt/pruefen.py   (Exit-Code 0 = in Ordnung)
Prüft katalog.json, quellen.json und profile.json aus tools/avprompt/data/."""
import json
import os
import re
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HIER, "data")
SPRACHEN = ("en", "de")
GILT = {"bild", "video"}
VERL = {"belegt", "ueblich", "ungeprueft"}
WIRKUNG = {"wirkt", "kaum", "ungeprueft"}
TYPEN = {"auswahl", "freitext"}
ART_QUELLE = {"offiziell", "fach", "dritt"}


def laden(name):
    with open(os.path.join(DATA, name), encoding="utf-8") as fh:
        return json.load(fh)


def zweisprachig(obj, wo, fehler, leer_ok=False):
    if not isinstance(obj, dict):
        fehler.append(f"{wo}: erwartet {{en, de}}")
        return
    for s in SPRACHEN:
        wert = obj.get(s)
        if not isinstance(wert, str) or (not wert.strip() and not leer_ok):
            fehler.append(f"{wo}: Sprache '{s}' fehlt oder ist leer")


def pruefen():
    fehler = []
    katalog = laden("katalog.json")
    quellen = laden("quellen.json")
    profile = laden("profile.json")

    # Quellen
    q_ids = set()
    for q in quellen["quellen"]:
        qid = q.get("id", "?")
        if qid in q_ids:
            fehler.append(f"quellen: doppelte ID {qid}")
        q_ids.add(qid)
        for feld in ("titel", "art", "gelesen", "abgerufen"):
            if not q.get(feld):
                fehler.append(f"quellen {qid}: Feld '{feld}' fehlt")
        if q.get("art") not in ART_QUELLE:
            fehler.append(f"quellen {qid}: unbekannte Art {q.get('art')!r}")
        if q.get("url"):
            if not q["url"].startswith("https://"):
                fehler.append(f"quellen {qid}: Adresse muss mit https:// beginnen")
        elif not q.get("adresse_offen"):
            fehler.append(f"quellen {qid}: Adresse fehlt ohne Kennzeichnung 'adresse_offen'")
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", q.get("abgerufen", "")):
            fehler.append(f"quellen {qid}: Abrufdatum nicht JJJJ-MM-TT")

    # Gruppen
    gruppen = {}
    reihen = set()
    for g in katalog["gruppen"]:
        gid = g.get("id", "?")
        if gid in gruppen:
            fehler.append(f"gruppen: doppelte ID {gid}")
        gruppen[gid] = g
        zweisprachig(g.get("name"), f"gruppe {gid}.name", fehler)
        if g.get("typ") not in TYPEN:
            fehler.append(f"gruppe {gid}: unbekannter Typ")
        if not set(g.get("gilt", [])) or not set(g["gilt"]) <= GILT:
            fehler.append(f"gruppe {gid}: 'gilt' ungültig")
        if g.get("reihenfolge") in reihen:
            fehler.append(f"gruppe {gid}: doppelte Reihenfolge")
        reihen.add(g.get("reihenfolge"))
        if g.get("typ") == "freitext":
            zweisprachig(g.get("frage"), f"gruppe {gid}.frage", fehler)
        for u in g.get("untergruppen", []):
            zweisprachig(u.get("name"), f"gruppe {gid}.untergruppe {u.get('id')}.name", fehler)

    # Einträge
    ids = {e.get("id") for e in katalog["eintraege"]}
    gesehen = set()
    namen = {}
    fragmente = {}
    for e in katalog["eintraege"]:
        eid = e.get("id", "?")
        if eid in gesehen:
            fehler.append(f"eintrag {eid}: doppelte ID")
        gesehen.add(eid)
        gid = e.get("gruppe")
        g = gruppen.get(gid)
        if not g:
            fehler.append(f"eintrag {eid}: unbekannte Gruppe {gid!r}")
            continue
        if g["typ"] == "freitext":
            fehler.append(f"eintrag {eid}: Gruppe {gid} ist Freitext und hat keine Einträge")
        uids = {u["id"] for u in g.get("untergruppen", [])}
        if uids and e.get("untergruppe") not in uids:
            fehler.append(f"eintrag {eid}: Untergruppe fehlt oder ungültig")
        if not uids and e.get("untergruppe"):
            fehler.append(f"eintrag {eid}: Gruppe {gid} hat keine Untergruppen")
        zweisprachig(e.get("name"), f"eintrag {eid}.name", fehler)
        zweisprachig(e.get("erklaerung"), f"eintrag {eid}.erklaerung", fehler)
        if gid == "szene" or e.get("nurparameter"):
            zweisprachig(e.get("fragment"), f"eintrag {eid}.fragment", fehler, leer_ok=True)
        else:
            zweisprachig(e.get("fragment"), f"eintrag {eid}.fragment", fehler)
        if "hinweis" in e:
            zweisprachig(e["hinweis"], f"eintrag {eid}.hinweis", fehler)
        gilt = set(e.get("gilt", []))
        if not gilt or not gilt <= GILT:
            fehler.append(f"eintrag {eid}: 'gilt' ungültig")
        elif not gilt <= set(g["gilt"]):
            fehler.append(f"eintrag {eid}: 'gilt' breiter als die Gruppe {gid}")
        v = e.get("verlaesslichkeit")
        if v not in VERL:
            fehler.append(f"eintrag {eid}: unbekannte Verlässlichkeit {v!r}")
        q = e.get("quellen")
        if not isinstance(q, list):
            fehler.append(f"eintrag {eid}: 'quellen' fehlt")
            q = []
        for x in q:
            if x not in q_ids:
                fehler.append(f"eintrag {eid}: Quelle {x} nicht in quellen.json")
        if v == "belegt" and not q:
            fehler.append(f"eintrag {eid}: 'belegt' braucht mindestens eine Quelle")
        if len(q) != len(set(q)):
            fehler.append(f"eintrag {eid}: doppelte Quellenverweise")
        if not isinstance(e.get("modelle"), dict):
            fehler.append(f"eintrag {eid}: 'modelle' fehlt")
        else:
            for pid, w in e["modelle"].items():
                if pid not in {p["id"] for p in profile["profile"]}:
                    fehler.append(f"eintrag {eid}: modelle verweist auf unbekanntes Profil {pid}")
                if w not in WIRKUNG:
                    fehler.append(f"eintrag {eid}: Wirkung {w!r} ungültig")
        if not isinstance(e.get("eigen"), bool):
            fehler.append(f"eintrag {eid}: 'eigen' muss ein Wahrheitswert sein")
        if e.get("siehe") and e["siehe"] not in ids:
            fehler.append(f"eintrag {eid}: 'siehe' verweist auf unbekannten Eintrag")
        for k, ziel in (e.get("vorbelegung") or {}).items():
            gk = k.split(".")[0]
            if gk not in gruppen:
                fehler.append(f"eintrag {eid}: Vorbelegung für unbekannte Gruppe {k}")
            if ziel not in ids:
                fehler.append(f"eintrag {eid}: Vorbelegung verweist auf unbekannten Eintrag {ziel}")
        # Dubletten innerhalb einer Gruppe
        n = (gid, e["name"]["en"].strip().lower())
        if n in namen:
            fehler.append(f"eintrag {eid}: Name wie {namen[n]} (Dublette)")
        namen[n] = eid
        fr = e["fragment"]["en"].strip().lower()
        if fr and not e.get("siehe"):
            if (gid, fr) in fragmente:
                fehler.append(f"eintrag {eid}: Baustein wie {fragmente[(gid, fr)]} (Dublette)")
            fragmente[(gid, fr)] = eid

    # Profile
    pids = set()
    for p in profile["profile"]:
        pid = p.get("id", "?")
        if pid in pids:
            fehler.append(f"profile: doppelte ID {pid}")
        pids.add(pid)
        if p.get("art") not in GILT:
            fehler.append(f"profil {pid}: Art ungültig")
        for feld in profile["werte"]:
            if p.get(feld) not in profile["werte"][feld]:
                fehler.append(f"profil {pid}: {feld} ungültig ({p.get(feld)!r})")
        for gid in p.get("reihenfolge", []):
            if gid not in gruppen:
                fehler.append(f"profil {pid}: Reihenfolge nennt unbekannte Gruppe {gid}")
        if len(p.get("reihenfolge", [])) != len(set(p.get("reihenfolge", []))):
            fehler.append(f"profil {pid}: Gruppe doppelt in der Reihenfolge")
        zweisprachig(p.get("hinweise"), f"profil {pid}.hinweise", fehler)
        if not p.get("quellen"):
            fehler.append(f"profil {pid}: Quellen fehlen")
        for x in p.get("quellen", []):
            if x not in q_ids:
                fehler.append(f"profil {pid}: Quelle {x} nicht in quellen.json")
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", p.get("geprueft", "")):
            fehler.append(f"profil {pid}: 'geprueft' nicht JJJJ-MM-TT")
        if "unsicher" in p:
            zweisprachig(p["unsicher"], f"profil {pid}.unsicher", fehler)
        # Pflichtgruppen müssen in der Reihenfolge stehen, soweit sie zur Art passen
        for gid, g in gruppen.items():
            if g.get("pflicht") and p.get("art") in g["gilt"] and gid not in p.get("reihenfolge", []):
                fehler.append(f"profil {pid}: Pflichtgruppe {gid} fehlt in der Reihenfolge")
        # Gruppen, die nur für die andere Art gelten, haben im Profil nichts zu suchen
        for gid in p.get("reihenfolge", []):
            if gid in gruppen and p.get("art") not in gruppen[gid]["gilt"]:
                fehler.append(f"profil {pid}: Gruppe {gid} gilt nicht für {p.get('art')}")

    # Keine Modell-IDs und keine Personennamen im Katalog festschreiben
    roh = open(os.path.join(DATA, "katalog.json"), encoding="utf-8").read().lower()
    for muster in (r"gemini-[0-9a-z.-]+-(image|flash|pro)", r"gpt-image-", r"veo-3", r"flux\.[0-9]"):
        if re.search(muster, roh):
            fehler.append(f"katalog.json enthält eine Modell-ID (Muster {muster})")
    return fehler, len(katalog["eintraege"]), len(profile["profile"]), len(quellen["quellen"])


def main():
    fehler, ne, npf, nq = pruefen()
    if fehler:
        print(f"{len(fehler)} Fehler:")
        for f in fehler:
            print(" -", f)
        return 1
    print(f"OK: {ne} Einträge, {npf} Profile, {nq} Quellen")
    return 0


if __name__ == "__main__":
    sys.exit(main())
