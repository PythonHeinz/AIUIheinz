#!/usr/bin/env python3
"""AVprompt Phase 1: Katalog, Quellen und Profile (tools/avprompt/data/) und das Prüfskript."""
import copy
import importlib.util
import json
import os
import re
import sys
import unittest

sys.dont_write_bytecode = True  # kein __pycache__ im Werkzeugordner (test_rules prüft das)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PFAD = os.path.join(ROOT, "tools", "avprompt")
spec = importlib.util.spec_from_file_location("avprompt_pruefen", os.path.join(PFAD, "pruefen.py"))
pruefen = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pruefen)


def lade(name):
    with open(os.path.join(PFAD, "data", name), encoding="utf-8") as fh:
        return json.load(fh)


class Daten(unittest.TestCase):
    def test_pruefskript_ok(self):
        fehler, ne, npf, nq = pruefen.pruefen()
        self.assertEqual(fehler, [], "\n".join(fehler))
        self.assertGreater(ne, 150)
        self.assertGreaterEqual(npf, 7)

    def test_google_profile_zuerst(self):
        ids = [p["id"] for p in lade("profile.json")["profile"]]
        self.assertEqual(ids[:3], ["gemini-bild", "veo", "omni"])

    def test_keine_wirkung_ohne_test(self):
        for e in lade("katalog.json")["eintraege"]:
            self.assertEqual(e["modelle"], {}, e["id"])

    def test_keine_personen_und_titel(self):
        roh = open(os.path.join(PFAD, "data", "katalog.json"), encoding="utf-8").read()
        for name in ("Van Gogh", "Caravaggio", "Monet", "Picasso", "Dior", "Blade Runner", "Wes Anderson"):
            self.assertNotIn(name, roh, name)  # 'Rembrandt-Licht' ist ein Fachbegriff und bleibt erlaubt

    def test_fachbegriffe_vorhanden(self):
        ids = {e["id"] for e in lade("katalog.json")["eintraege"]}
        for i in ("kunst.barock", "kunst.impressionismus", "licht.chiaroscuro", "persp.dutch", "licht.rembrandt"):
            self.assertIn(i, ids)

    def test_umgangsname_verweist_auf_fachbegriff(self):
        k = {e["id"]: e for e in lade("katalog.json")["eintraege"]}
        self.assertEqual(k["farbe.filmnoir_umgang"]["siehe"], "farbe.noir")

    def test_video_gruppen_nicht_im_bildprofil(self):
        gr = {g["id"]: g for g in lade("katalog.json")["gruppen"]}
        for p in lade("profile.json")["profile"]:
            if p["art"] == "bild":
                for gid in p["reihenfolge"]:
                    self.assertIn("bild", gr[gid]["gilt"], f"{p['id']}:{gid}")

    def test_ton_und_dialog(self):
        k = {e["id"]: e for e in lade("katalog.json")["eintraege"]}
        self.assertTrue(k["ton.dialog"]["platzhalter"])
        self.assertEqual(k["ton.dialog"]["gilt"], ["video"])


class Pruefskript(unittest.TestCase):
    """Das Prüfskript muss kaputte Daten erkennen, sonst schützt es nichts."""

    def _fehler(self, aendere):
        k, q, p = lade("katalog.json"), lade("quellen.json"), lade("profile.json")
        daten = {"katalog.json": k, "quellen.json": q, "profile.json": p}
        aendere(k, q, p)
        original = pruefen.laden
        pruefen.laden = lambda n: copy.deepcopy(daten[n])
        orig_open = open
        try:
            # Rohtext-Prüfung (Modell-IDs) liest die Datei direkt; für Tests mit Änderungen reicht die Struktur.
            fehler, *_ = pruefen.pruefen()
        finally:
            pruefen.laden = original
        return fehler

    def test_fehlende_sprache(self):
        f = self._fehler(lambda k, q, p: k["eintraege"][0]["erklaerung"].__setitem__("de", ""))
        self.assertTrue(any("Sprache 'de'" in x for x in f), f)

    def test_unbekannte_quelle(self):
        f = self._fehler(lambda k, q, p: k["eintraege"][0].__setitem__("quellen", ["Q99"]))
        self.assertTrue(any("Q99" in x for x in f), f)

    def test_belegt_ohne_quelle(self):
        def a(k, q, p):
            e = next(x for x in k["eintraege"] if x["verlaesslichkeit"] == "belegt")
            e["quellen"] = []
        f = self._fehler(a)
        self.assertTrue(any("braucht mindestens eine Quelle" in x for x in f), f)

    def test_dublette(self):
        def a(k, q, p):
            e = copy.deepcopy(k["eintraege"][0])
            e["id"] = "neu.dublette"
            k["eintraege"].append(e)
        f = self._fehler(a)
        self.assertTrue(any("Dublette" in x for x in f), f)

    def test_doppelte_id(self):
        f = self._fehler(lambda k, q, p: k["eintraege"].append(copy.deepcopy(k["eintraege"][0])))
        self.assertTrue(any("doppelte ID" in x for x in f), f)

    def test_unbekannte_gruppe(self):
        f = self._fehler(lambda k, q, p: k["eintraege"][0].__setitem__("gruppe", "nix"))
        self.assertTrue(any("unbekannte Gruppe" in x for x in f), f)

    def test_kamera_ohne_untergruppe(self):
        def a(k, q, p):
            e = next(x for x in k["eintraege"] if x["gruppe"] == "kamera")
            del e["untergruppe"]
        f = self._fehler(a)
        self.assertTrue(any("Untergruppe" in x for x in f), f)

    def test_profil_unbekannte_gruppe(self):
        f = self._fehler(lambda k, q, p: p["profile"][0]["reihenfolge"].append("nix"))
        self.assertTrue(any("unbekannte Gruppe nix" in x for x in f), f)

    def test_profil_pflichtgruppe(self):
        def a(k, q, p):
            p["profile"][0]["reihenfolge"].remove("subjekt")
        f = self._fehler(a)
        self.assertTrue(any("Pflichtgruppe subjekt" in x for x in f), f)

    def test_videogruppe_im_bildprofil(self):
        f = self._fehler(lambda k, q, p: p["profile"][0]["reihenfolge"].append("ton"))
        self.assertTrue(any("gilt nicht für bild" in x for x in f), f)

    def test_wirkung_ohne_profil(self):
        f = self._fehler(lambda k, q, p: k["eintraege"][0]["modelle"].__setitem__("gibtsnicht", "wirkt"))
        self.assertTrue(any("unbekanntes Profil" in x for x in f), f)

    def test_vorbelegung_unbekannt(self):
        def a(k, q, p):
            e = next(x for x in k["eintraege"] if x["gruppe"] == "szene")
            e["vorbelegung"] = {"licht": "licht.gibtsnicht"}
        f = self._fehler(a)
        self.assertTrue(any("Vorbelegung verweist" in x for x in f), f)


class Quellenregeln(unittest.TestCase):
    def test_adresse_offen_nur_gekennzeichnet(self):
        for q in lade("quellen.json")["quellen"]:
            if not q.get("url"):
                self.assertTrue(q.get("adresse_offen"), q["id"])

    def test_google_profile_haben_offizielle_quelle(self):
        q = {x["id"]: x for x in lade("quellen.json")["quellen"]}
        for p in lade("profile.json")["profile"][:3]:
            self.assertTrue(any(q[i]["art"] == "offiziell" for i in p["quellen"]), p["id"])


if __name__ == "__main__":
    unittest.main()
