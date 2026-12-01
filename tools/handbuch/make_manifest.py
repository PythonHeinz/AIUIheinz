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
        items.append({"id": head["id"], "file": name, "typ": head["typ"], "titel_de": head["titel_de"], "titel_en": head["titel_en"],
                      "status": head["status"], "stand": head["stand"], "pfad": head["pfad"]})

    def key(i):
        m = re.match(r"([A-Z]+)(\d*)", i["id"])
        return (m.group(1) != "INDEX" and 1 or 0, m.group(1), int(m.group(2) or 0))
    items.sort(key=key)
    return {"format": 1, "chapters": items}


if __name__ == "__main__":
    with open(os.path.join(DIR, "manifest.json"), "w", encoding="utf-8") as fh:
        json.dump(build(), fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    print("manifest.json written")
