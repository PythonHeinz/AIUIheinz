#!/usr/bin/env python3
"""Writes docs/benutzer/manifest.json from the head data of the chapters (the app reads it to list the manual).
Run after adding, renaming or retitling a chapter: python3 tools/handbuch/make_manifest.py
tests/test_handbuch.py fails when the file is out of date."""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIR = os.path.join(ROOT, "docs", "benutzer")

# Werkzeuge in der Reihenfolge der zweiten Ordnung („Nach Werkzeugen“); die Kennung steht als Tag werkzeug:<id> im Kapitelkopf.
TOOLS = [("chat", "Chat", "Chat"), ("dashboard", "Dashboard", "Dashboard"), ("companion", "Companions", "Companions"), ("szenenwerkstatt", "Szenenwerkstatt", "Scene workshop"),
         ("docheinz", "docHeinz", "docHeinz"), ("wikiheinz", "WikiHeinz", "WikiHeinz"), ("sheet", "Sheet", "Sheet"), ("convert2", "Convert2", "Convert2"),
         ("studio", "Bildstudio", "Image studio"), ("avprompt", "AVprompt", "AVprompt"), ("modellkompass", "Modellkompass", "Model compass"), ("sicherung", "Sichern und Umziehen", "Backup and moving"), ("hilfe", "Hilfe in der App", "Help in the app"),
         ("stimmen", "Stimmen", "Voices"), ("hoerspiel", "Hörspiel", "Radio play"), ("rezeptblock", "Rezeptblock", "Recipe pad"), ("mischpult", "Mischpult", "Mixing desk"), ("tonband", "Tonband", "Tape"), ("satzkasten", "Satzkasten", "Type case"), ("logbuch", "Feld-Logbuch", "Field log")]


def build():
    items = []
    for f in sorted(glob.glob(os.path.join(DIR, "*.md"))):
        name = os.path.basename(f)
        if name == "README.md" or name.startswith("_"):
            continue
        with open(f, encoding="utf-8") as fh:
            text = fh.read()
        m = re.match(r"---\n(.*?)\n---\n", text, re.S)
        head = {}
        for line in m.group(1).split("\n"):
            k, _, v = line.partition(":")
            head[k.strip()] = v.strip()
        tool = ""
        for tg in re.findall(r"[^\[\],\s]+", head.get("tags", "")):
            if tg.startswith("werkzeug:"):
                tool = tg.split(":", 1)[1]
                assert tool in [x[0] for x in TOOLS], name + ": unknown tool " + tool
        items.append({"id": head["id"], "werkzeug": tool, "file": name, "typ": head["typ"], "titel_de": head["titel_de"], "titel_en": head["titel_en"],
                      "status": head["status"], "stand": head["stand"], "pfad": head["pfad"]})

    def key(i):
        m = re.match(r"([A-Z]+)(\d*)", i["id"])
        return (m.group(1) != "INDEX" and 1 or 0, m.group(1), int(m.group(2) or 0))
    items.sort(key=key)
    return {"format": 1, "werkzeuge": [{"id": a, "de": b, "en": c} for a, b, c in TOOLS], "chapters": items}


if __name__ == "__main__":
    with open(os.path.join(DIR, "manifest.json"), "w", encoding="utf-8") as fh:
        json.dump(build(), fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    print("manifest.json written")
