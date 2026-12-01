#!/usr/bin/env python3
"""tools/portierung/paket.py - erzeugt aus einem Werkzeug der Plattform eine eigenstaendige statische App (nur Standardbibliothek).

    python3 tools/portierung/paket.py <werkzeug-id> [--out paket]      schreibt <out>/<werkzeug-id>/

Liest tools/<id>/paket.json, sammelt die benoetigten Dateien ueber die Importe und Verweise ab dem Einstieg (keine Kopie von Hand) und
vergleicht das Ergebnis mit der Liste "lib" und "icons" in paket.json: Abweichung in beide Richtungen ist ein Fehler.
Das Paket behaelt die Ordnerform der Plattform (tools/<id>/..., lib/...); Importpfade werden NICHT umgeschrieben.
Erlaubte Abweichungen zur Plattform (alles andere ist byte-gleich):
  (a) eine Wurzel-index.html, die auf den Einstieg weiterleitet;
  (b) im Einstieg wird die Zeile mit dem Manifest-Verweis ersetzt: Verweis auf das eigene Manifest des Pakets plus paket-start.js
      (setzt den Datenbanknamen aus paket.json vor dem ersten HeinzStore.open()).
Form "flach" (paket.json: "form": "flach", fuer Werkzeuge, die schon eine eigenstaendige App sind und nichts aus lib/ der Plattform brauchen, zum
Beispiel INCIheinz): das Paket ist der Inhalt von tools/<id>/ ohne tool.json und paket.json, Datei fuer Datei byte-gleich, in der Wurzel. Es wird nichts
erzeugt oder umgeschrieben; Manifest, Service Worker und Einstieg der App bleiben, Adresse und Umfang der installierten App aendern sich nicht. Geprueft
wird nur: kein Verweis aus html, css und js verlaesst den Ordner, keine absoluten Pfade (ausser auf die in paket.json unter "extern" genannten Hosts).
Erzeugt werden ausserdem manifest.webmanifest, sw.js (Netz zuerst, Dateiliste vorab geladen) und paket-start.js. Kein Zeitstempel: ein zweiter Lauf ist byte-gleich.
Ausgabe nur im Branch (paket/ steht in .gitignore, im Branch trockenlauf/<id> mit git add -f), nie in main.
"""
import argparse, hashlib, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MANIFEST_LINE = '<link rel="manifest" href="/manifest.webmanifest">'
IMPORT_RE = re.compile(r"""(?:\bimport\s*(?:[^'"()]*?\bfrom\s*)?|\bexport\s*[^'"()]*?\bfrom\s*|\bimport\s*\(\s*)(['"])([^'"]+)\1""")
CSS_RE = re.compile(r"""@import\s+(?:url\()?\s*['"]?([^'")\s;]+)|url\(\s*['"]?([^'")\s]+)""")
HTML_RE = re.compile(r"""\b(?:src|href)\s*=\s*(['"])([^'"]*)\1""")


class PaketError(Exception):
    pass


def external(ref):
    return re.match(r"^(?:[a-z][a-z0-9+.-]*:|//|#|data:)", ref, re.I) is not None


def refs_of(path, text):
    """Verweise einer Datei auf andere Dateien (nur Dateien, keine Fragmente)."""
    ext = os.path.splitext(path)[1].lower()
    out = []
    if ext in (".js", ".mjs"):
        out = [m.group(2) for m in IMPORT_RE.finditer(text)]
    elif ext == ".css":
        out = [m.group(1) or m.group(2) for m in CSS_RE.finditer(text)]
    elif ext in (".html", ".htm"):
        out = [m.group(2) for m in HTML_RE.finditer(text)]
        if MANIFEST_LINE in text:
            out = [r for r in out if r != "/manifest.webmanifest"]
    return [r.split("#")[0].split("?")[0] for r in out if r and not external(r)]


def resolve(src, ref, root):
    if ref.startswith("/"):
        raise PaketError("%s: absoluter Pfad %s (das Paket kann unter einem Unterpfad liegen)" % (src, ref))
    full = os.path.normpath(os.path.join(os.path.dirname(os.path.join(root, src)), ref))
    rel = os.path.relpath(full, root).replace(os.sep, "/")
    if rel.startswith(".."):
        raise PaketError("%s: Verweis %s liegt ausserhalb des Pakets" % (src, ref))
    return rel


def collect(entry, root):
    """Transitive Huelle ab dem Einstieg. Gibt {relativer Pfad} zurueck."""
    seen, todo = set(), [entry]
    while todo:
        rel = todo.pop()
        if rel in seen:
            continue
        full = os.path.join(root, rel)
        if not os.path.isfile(full):
            raise PaketError("Datei fehlt: " + rel)
        seen.add(rel)
        with open(full, encoding="utf-8", errors="ignore") as fh:
            text = fh.read()
        for ref in refs_of(rel, text):
            todo.append(resolve(rel, ref, root))
    return seen


def read(root, rel):
    with open(os.path.join(root, rel), "rb") as fh:
        return fh.read()


def build(tool_id, out_base, root=ROOT):
    cfgp = os.path.join(root, "tools", tool_id, "paket.json")
    if not os.path.isfile(cfgp):
        raise PaketError("keine tools/%s/paket.json" % tool_id)
    with open(cfgp, encoding="utf-8") as fh:
        cfg = json.load(fh)
    if cfg.get("form") == "flach":
        return build_flach(tool_id, cfg, out_base, root)
    for k in ("id", "entry", "name", "short_name", "theme_color", "background_color", "db", "icons", "lib"):
        if k not in cfg:
            raise PaketError("paket.json: Feld fehlt: " + k)
    if cfg["id"] != tool_id or not cfg["entry"].startswith("tools/%s/" % tool_id):
        raise PaketError("paket.json: id oder entry passt nicht zum Werkzeug")
    if not re.match(r"^[A-Za-z0-9_.-]{1,64}$", cfg["db"]) or cfg["db"] == "heinz":
        raise PaketError("paket.json: db muss ein eigener Name sein (nicht heinz)")
    entry_text = read(root, cfg["entry"]).decode("utf-8")
    if entry_text.count(MANIFEST_LINE) != 1:
        raise PaketError("Einstieg hat nicht genau eine Zeile " + MANIFEST_LINE)

    files = collect(cfg["entry"], root)
    # Das Paket braucht den Speicher auch dann, wenn nur paket-start.js ihn einbindet.
    files |= collect("lib/store.js", root)
    for rel in files:
        if not (rel.startswith("tools/%s/" % tool_id) or rel.startswith("lib/")):
            raise PaketError("Datei ausserhalb von tools/%s/ und lib/: %s" % (tool_id, rel))
    used_lib = sorted(f for f in files if f.startswith("lib/"))
    if used_lib != sorted(cfg["lib"]):
        raise PaketError("paket.json: lib stimmt nicht mit den Importen ueberein.\n  fehlt in paket.json: %s\n  unnoetig in paket.json: %s" % (
            sorted(set(used_lib) - set(cfg["lib"])), sorted(set(cfg["lib"]) - set(used_lib))))
    for ic in cfg["icons"]:
        if not os.path.isfile(os.path.join(root, ic)):
            raise PaketError("Symbol fehlt: " + ic)
    # Dateien des Werkzeugs, die das Paket nicht braucht, bleiben draussen (tool.json, paket.json, Tests, Notizen).
    out = {}
    for rel in sorted(files):
        out[rel] = read(root, rel)
    for ic in cfg["icons"]:
        out[ic] = read(root, ic)
    new_line = '<link rel="manifest" href="../../manifest.webmanifest"><script type="module" src="../../paket-start.js"></script>'
    out[cfg["entry"]] = entry_text.replace(MANIFEST_LINE, new_line).encode("utf-8")

    out["index.html"] = ('<!DOCTYPE html>\n<html lang="en"><head><meta charset="UTF-8"><title>%s</title>\n'
                         '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n'
                         '<meta http-equiv="refresh" content="0; url=%s"><script>location.replace(%s);</script></head>\n'
                         '<body><a href="%s">%s</a></body></html>\n') % (
        cfg["name"], cfg["entry"], json.dumps(cfg["entry"]), cfg["entry"], cfg["name"])
    out["index.html"] = out["index.html"].encode("utf-8")
    out["paket-start.js"] = ("/* erzeugt von tools/portierung/paket.py, nicht von Hand aendern */\n"
                             "import { HeinzStore } from './lib/store.js';\n"
                             "HeinzStore.configure({ db: %s });\n") % json.dumps(cfg["db"])
    out["paket-start.js"] = out["paket-start.js"].encode("utf-8")
    icons = []
    for ic in cfg["icons"]:
        m = re.search(r"(\d+)", os.path.basename(ic))
        icons.append({"src": ic, "sizes": "%s" % ("%sx%s" % (m.group(1), m.group(1)) if m else "any"), "type": "image/png",
                      **({"purpose": "maskable"} if "maskable" in ic else {})})
    manifest = {"name": cfg["name"], "short_name": cfg["short_name"], "description": cfg.get("description", ""),
                "start_url": cfg["entry"], "scope": "./", "display": "standalone",
                "background_color": cfg["background_color"], "theme_color": cfg["theme_color"], "icons": icons}
    out["manifest.webmanifest"] = (json.dumps(manifest, indent=2, ensure_ascii=False) + "\n").encode("utf-8")

    names = sorted(out)
    digest = hashlib.sha256(b"".join(n.encode() + b"\0" + hashlib.sha256(out[n]).digest() for n in names)).hexdigest()[:10]
    precache = ["./"] + names
    out["sw.js"] = ("/* erzeugt von tools/portierung/paket.py. Netz zuerst, Cache als Rueckfall; die Dateiliste wird beim Installieren geladen (App laeuft danach offline). */\n"
                    "var CACHE = %s;\nvar FILES = %s;\n"
                    "self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); })); });\n"
                    "self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });\n"
                    "self.addEventListener('fetch', function (e) {\n"
                    "    var u = new URL(e.request.url);\n"
                    "    if (e.request.method !== 'GET' || u.origin !== location.origin) return;\n"
                    "    e.respondWith(fetch(e.request).then(function (r) {\n"
                    "        if (r.ok) { var c = r.clone(); caches.open(CACHE).then(function (ch) { ch.put(e.request, c); }); }\n"
                    "        return r;\n"
                    "    }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));\n"
                    "});\n") % (json.dumps("paket-%s-%s" % (tool_id, digest)), json.dumps(precache))
    out["sw.js"] = out["sw.js"].encode("utf-8")

    target = os.path.join(out_base, tool_id)
    if os.path.isdir(target):
        shutil.rmtree(target)
    for rel, data in out.items():
        p = os.path.join(target, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "wb") as fh:
            fh.write(data)
    return {"target": target, "files": sorted(out), "generated": ["index.html", "manifest.webmanifest", "paket-start.js", "sw.js"],
            "changed": [cfg["entry"]], "copied": sorted(set(out) - {"index.html", "manifest.webmanifest", "paket-start.js", "sw.js", cfg["entry"]})}

SKIP_FLACH = {"tool.json", "paket.json"}


def build_flach(tool_id, cfg, out_base, root):
    """Flache Form: Inhalt von tools/<id>/ ohne tool.json, paket.json und die unter "ausschluss" genannten Ordner/Dateien
    (Quelle, Werkzeuge, Doku), byte-gleich, in der Wurzel des Pakets."""
    for k in ("id", "entry", "name", "db"):
        if k not in cfg:
            raise PaketError("paket.json: Feld fehlt: " + k)
    if cfg["id"] != tool_id:
        raise PaketError("paket.json: id passt nicht zum Werkzeug")
    base = os.path.join(root, "tools", tool_id)
    weg = cfg.get("ausschluss", [])
    if not isinstance(weg, list) or not all(isinstance(x, str) and x and not x.startswith("/") and ".." not in x for x in weg):
        raise PaketError("paket.json: ausschluss muss eine Liste relativer Pfade sein")
    files = []
    for r, _, fs in os.walk(base):
        for f in fs:
            rel = os.path.relpath(os.path.join(r, f), base).replace(os.sep, "/")
            if rel in SKIP_FLACH or any(rel == x.rstrip("/") or rel.startswith(x.rstrip("/") + "/") for x in weg):
                continue
            files.append(rel)
    files.sort()
    if cfg["entry"] not in files:
        raise PaketError("Einstieg fehlt: " + cfg["entry"])
    hosts = set(cfg.get("extern", []))
    for rel in files:
        if not rel.endswith((".html", ".css", ".js")):
            continue
        with open(os.path.join(base, rel), encoding="utf-8", errors="ignore") as fh:
            text = fh.read()
        for ref in all_refs(rel, text):
            m = re.match(r"^(?:https?:)?//([^/]+)", ref)
            if m:
                if m.group(1) not in hosts:
                    raise PaketError("%s: Verweis auf fremden Host %s (nicht in paket.json unter extern)" % (rel, m.group(1)))
                continue
            if external(ref):
                continue
            if ref.startswith("/"):
                raise PaketError("%s: absoluter Pfad %s (das Paket kann unter einem Unterpfad liegen)" % (rel, ref))
            full = os.path.normpath(os.path.join(os.path.dirname(os.path.join(base, rel)), ref))
            if os.path.relpath(full, base).startswith(".."):
                raise PaketError("%s: Verweis %s liegt ausserhalb des Pakets" % (rel, ref))
    target = os.path.join(out_base, tool_id)
    if os.path.isdir(target):
        shutil.rmtree(target)
    for rel in files:
        p = os.path.join(target, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        shutil.copyfile(os.path.join(base, rel), p)
    return {"target": target, "files": files, "generated": [], "changed": [], "copied": files, "form": "flach"}


def all_refs(path, text):
    """Wie refs_of, auch absolute Adressen (fuer die flache Form); js: nur import-Anweisungen am Zeilenanfang und import()."""
    ext = os.path.splitext(path)[1].lower()
    if ext == ".js":
        out = re.findall(r"""(?:^|[;{}\n])\s*(?:import|export)\s*(?:[^'"()\n]*?\bfrom\s*)?(['"])([^'"]+)\1""", text)
        out += re.findall(r"""\bimport\s*\(\s*(['"])([^'"]+)\1""", text)
        return [m[1].split("#")[0].split("?")[0] for m in out if m[1]]
    if ext == ".css":
        return [(m.group(1) or m.group(2)).split("#")[0].split("?")[0] for m in CSS_RE.finditer(text) if (m.group(1) or m.group(2))]
    return [m.group(2).split("#")[0].split("?")[0] for m in HTML_RE.finditer(text) if m.group(2)]


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("tool_id")
    ap.add_argument("--out", default=os.path.join(ROOT, "paket"))
    a = ap.parse_args(argv)
    try:
        r = build(a.tool_id, a.out)
    except PaketError as e:
        print("FEHLER:", e, file=sys.stderr)
        return 1
    if r.get("form") == "flach":
        print("Paket (flach):", r["target"], "(%d Dateien, alle byte-gleich zu tools/%s/)" % (len(r["files"]), a.tool_id))
        return 0
    print("Paket:", os.path.relpath(r["target"], ROOT) if r["target"].startswith(ROOT) else r["target"], "(%d Dateien)" % len(r["files"]))
    print("Erzeugt (Abweichung a/b und neu):", ", ".join(r["generated"]))
    print("Im Einstieg geaendert (Abweichung b, eine Zeile):", ", ".join(r["changed"]))
    print("Byte-gleich zur Plattform:", len(r["copied"]), "Dateien")
    return 0


if __name__ == "__main__":
    sys.exit(main())
