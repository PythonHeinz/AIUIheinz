#!/usr/bin/env python3
"""Builds docs/meinwiki/heinz-meinwiki.json (format "wikiheinz-1", as written by WikiHeinz > My wiki > Export (JSON))
from the Markdown pages in docs/meinwiki/. Restore it in WikiHeinz > My wiki > Restore.
Run after editing a page: python3 tools/handbuch/make_meinwiki.py (tests/test_meinwiki.py fails when the file is out of date)."""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIR = os.path.join(ROOT, "docs", "meinwiki")
OUT = os.path.join(DIR, "heinz-meinwiki.json")
DATE = "2026-12-02"
LINK = re.compile(r"\[\[([^\[\]|]+?)(?:\|[^\[\]]*)?\]\]")
TAG = re.compile(r"(?:^|[\s(])#([^\W\d_][\w-]*)", re.U)


def parse(path):
    with open(path, encoding="utf-8") as fh:
        text = fh.read()
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    head = {}
    for line in m.group(1).split("\n"):
        k, _, v = line.partition(":")
        head[k.strip()] = v.strip()
    titel = json.loads(head["titel"]) if head["titel"].startswith('"') else head["titel"]
    body = text[m.end():]
    body = re.sub(r"^# [^\n]*\n+", "", body, count=1).strip()
    kz = []
    for part in [p for p in head.get("kennzahlen", "").split(";") if p.strip()]:
        key, _, val = part.partition("=")
        kz.append({"key": key.strip(), "val": val.strip(), "einheit": ""})
    links, tags = [], []
    for l in LINK.findall(body):
        l = l.strip()
        if l and l not in links:
            links.append(l)
    in_code = False
    for line in body.split("\n"):
        if line.startswith("```"):
            in_code = not in_code
        if in_code:
            continue
        for t in TAG.findall(line):
            t = t.lower()
            if t not in tags:
                tags.append(t)
    return {"titel": titel, "text": body, "tags": tags, "links": links, "herkunft": None, "erstellt": DATE, "geaendert": DATE,
            "typ": head.get("typ", "begriff"), "domaene": head.get("domaene", ""), "kennzahlen": kz, "medien": [], "roh": ""}


def build():
    pages = [parse(f) for f in sorted(glob.glob(os.path.join(DIR, "[0-9][0-9]-*.md")))]
    return json.dumps({"format": "wikiheinz-1", "quelle": {"id": "mein-wiki", "name": "Mein Wiki"}, "seiten": pages}, ensure_ascii=False, indent=1) + "\n"


if __name__ == "__main__":
    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(build())
    print("heinz-meinwiki.json written")
