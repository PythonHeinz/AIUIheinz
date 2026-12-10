#!/usr/bin/env python3
"""Testgruppen aus tests/gruppen.json (einzige Zuordnung). Aufruf durch run_all.sh:
  python3 tests/gruppen.py dateien kern|<werkzeug-id>|all   -> Namen der Testdateien, eine je Zeile
  python3 tests/gruppen.py seiten kern|<werkzeug-id>|all    -> 1, wenn test_pages.py in dieser Gruppe Seitentests hat, sonst 0
  python3 tests/gruppen.py ids                              -> Werkzeug-ids"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def laden():
    with open(os.path.join(HERE, "gruppen.json"), encoding="utf-8") as f:
        return json.load(f)


def dateien(gruppe, g=None):
    g = g or laden()
    if gruppe == "kern":
        return list(g["kern"]["dateien"])
    if gruppe == "all":
        out = list(g["kern"]["dateien"])
        for w in g["werkzeuge"].values():
            out += w["dateien"]
        return out
    return list(g["werkzeuge"][gruppe]["dateien"])


def seitentests(gruppe, g=None):
    """Methodennamen aus test_pages.py, die zur Gruppe gehoeren; None bei kern/all (Filter dort anders)."""
    g = g or laden()
    return list(g["werkzeuge"][gruppe].get("seitentests", []))


def alle_seitentests(g=None):
    g = g or laden()
    out = []
    for w in g["werkzeuge"].values():
        out += w.get("seitentests", [])
    return out


if __name__ == "__main__":
    g = laden()
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "ids":
        print("\n".join(g["werkzeuge"]))
    elif cmd == "dateien" and len(sys.argv) > 2:
        try:
            print("\n".join(dateien(sys.argv[2], g)))
        except KeyError:
            sys.exit(2)
    elif cmd == "seiten" and len(sys.argv) > 2:
        gr = sys.argv[2]
        if gr in ("kern", "all"):
            print(1)
        else:
            try:
                print(1 if seitentests(gr, g) else 0)
            except KeyError:
                sys.exit(2)
    else:
        sys.exit(__doc__)
