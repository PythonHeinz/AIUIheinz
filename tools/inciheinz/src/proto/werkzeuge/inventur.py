#!/usr/bin/env python3
"""Messwerkzeug des Strangs INCIheinz-Fundament (Phase 3a). Liest nur, ändert nichts.

Aufruf (aus dem Repo-Stamm):  python3 src/proto/werkzeuge/inventur.py [--json datei] [--vergleich basis.json]

Misst, was der Umbau verändern soll:
  ketten    Funktionen, die mehrfach deklariert oder durch spätere Dateien neu belegt (umhüllt) werden
  zustand   Globale let/var auf oberster Ebene und die Dateien, die sie beschreiben
  handler   Funktionsnamen in Inline-Handlern (onclick= usw.) im Quelltext und deren Definition
  tests     Namen, die Tests über page.evaluate aufrufen (Bindung an den globalen Namensraum)

Heuristik (Textsuche, keine Syntaxanalyse): Zahlen sind Vergleichswerte vor und nach jedem Schritt,
keine exakte Wahrheit. Ladereihenfolge = Reihenfolge der open()-Aufrufe in patch7.py.
"""
import json, re, sys, collections, os

BASIS = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))   # src/proto
TESTS = os.path.abspath(os.path.join(BASIS, '..', 'tests'))
VORLAGE = 'tpl7_quelle.html'   # bis 3c-1 tpl5_pre6.html


def lies(pfad):
    with open(pfad, encoding='utf-8') as f:
        return f.read()


def dateien():
    """JS-Dateien in Ladereihenfolge (js_reihenfolge.txt; bis 3c-1 aus patch7.py gelesen)."""
    return [l for l in lies(os.path.join(BASIS, 'js_reihenfolge.txt')).split('\n') if l]


def quellen():
    return {n: lies(os.path.join(BASIS, n)) for n in dateien()}


def ketten(src):
    decl = collections.defaultdict(list)
    for f, s in src.items():
        for m in re.finditer(r'(?m)^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(', s):
            decl[m.group(1)].append(f)
    # Namen, die schon in der Vorlage deklariert sind, zählen als Ursprung
    vorlage = lies(os.path.join(BASIS, VORLAGE))
    in_vorlage = set(m.group(1) for m in re.finditer(r'(?m)^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(', vorlage))
    namen = set(decl) | in_vorlage
    wrap = collections.defaultdict(list)
    for f, s in src.items():
        for n in namen:
            for m in re.finditer(r'(?<![\w$.])' + re.escape(n) + r'\s*=\s*(?:async\s+)?(?:function\b|\([^)]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)', s):
                pre = s[max(0, m.start() - 12):m.start()]
                if re.search(r'(const|let|var|function)\s*$', pre):
                    continue
                wrap[n].append(f)
    zeilen = []
    for n in sorted(namen):
        d = list(decl.get(n, []))
        w = wrap.get(n, [])
        if len(d) + (1 if n in in_vorlage else 0) > 1 or w:
            zeilen.append({'name': n, 'vorlage': n in in_vorlage, 'deklariert': d, 'umhuellt': w})
    mehrfach = [z for z in zeilen if len(z['deklariert']) + (1 if z['vorlage'] else 0) > 1]
    laenge = {z['name']: len(z['umhuellt']) + len(z['deklariert']) + (1 if z['vorlage'] else 0) - 1 for z in zeilen}
    return {
        'anzahl_namen': len(zeilen),
        'mehrfach_deklariert': len(mehrfach),
        'umhuellt': len([z for z in zeilen if z['umhuellt']]),
        'summe_umhuellungen': sum(len(z['umhuellt']) for z in zeilen),
        'laengste': sorted(laenge.items(), key=lambda kv: -kv[1])[:15],
        'eintraege': zeilen,
    }


def zustand(src):
    vorlage = lies(os.path.join(BASIS, VORLAGE))
    alle = dict(src)
    alle[VORLAGE] = vorlage
    top = collections.defaultdict(set)
    for f, s in alle.items():
        for m in re.finditer(r'(?m)^(let|var)\s+([^;\n]+)', s):
            for teil in re.split(r',(?![^\[{(]*[\]})])', m.group(2)):
                nm = re.match(r'\s*([A-Za-z_$][\w$]*)', teil)
                if nm:
                    top[nm.group(1)].add(f)
    zeilen = []
    for n, dd in sorted(top.items()):
        schreiber = set()
        for f, s in alle.items():
            if re.search(r'(?<![\w$.])' + re.escape(n) + r'\s*(?:=(?!=)|\+=|-=|\|\|=|\+\+|--)', s) or re.search(r'(?:\+\+|--)' + re.escape(n) + r'(?![\w$])', s):
                schreiber.add(f)
        zeilen.append({'name': n, 'deklariert_in': sorted(dd), 'beschrieben_in': sorted(schreiber), 'dateien_schreibend': len(schreiber)})
    mehr = [z for z in zeilen if z['dateien_schreibend'] > 1]
    return {
        'anzahl_globale': len(zeilen),
        'von_mehreren_dateien_beschrieben': len(mehr),
        'beispiele': [z['name'] for z in sorted(mehr, key=lambda z: -z['dateien_schreibend'])[:20]],
        'eintraege': zeilen,
    }


def handler(src):
    vorlage = lies(os.path.join(BASIS, VORLAGE))
    alle = dict(src)
    alle[VORLAGE] = vorlage
    namen = collections.defaultdict(set)
    for f, s in alle.items():
        for m in re.finditer(r'\bon(?:click|change|input|submit|keydown|keyup|focus|blur|touchstart|touchend)=["\']\s*(?:[\w$.]+\s*[,;&|]+\s*)*?([A-Za-z_$][\w$]*)\s*\(', s):
            namen[m.group(1)].add(f)
    # definierte Namen (Funktionen, Pfeil-const, Zuweisungen)
    definiert = set()
    for f, s in alle.items():
        definiert.update(re.findall(r'(?m)^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)', s))
        definiert.update(re.findall(r'(?m)^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[\w$]+)\s*=>', s))
    ohne_def = sorted(n for n in namen if n not in definiert and n not in ('this', 'event', 'if', 'return'))
    return {
        'anzahl_namen': len(namen),
        'ohne_definition_im_quelltext': ohne_def,
        'namen': sorted(namen),
    }


def tests():
    gefunden = collections.Counter()
    dateien_mit = 0
    for n in sorted(os.listdir(TESTS)):
        if not n.endswith('.js'):
            continue
        s = lies(os.path.join(TESTS, n))
        if 'evaluate' not in s:
            continue
        dateien_mit += 1
        for m in re.finditer(r'evaluate\(\s*(?:async\s*)?\(?[^)]*\)?\s*=>\s*\{?\s*(?:return\s+)?(?:await\s+)?([A-Za-z_$][\w$]*)\s*\(', s):
            gefunden[m.group(1)] += 1
        for m in re.finditer(r'evaluate\(\s*"?\'?`?\s*([A-Za-z_$][\w$]*)\s*\(', s):
            gefunden[m.group(1)] += 1
    ignor = {'async', 'await', 'function', 'if', 'for', 'while', 'new', 'fetch', 'setTimeout', 'JSON', 'Math', 'Object', 'Array', 'document', 'window', 'Number', 'String'}
    for k in list(gefunden):
        if k in ignor:
            del gefunden[k]
    return {'testdateien_mit_evaluate': dateien_mit, 'namen_anzahl': len(gefunden), 'namen': dict(sorted(gefunden.items(), key=lambda kv: (-kv[1], kv[0])))}


def messen():
    src = quellen()
    return {
        'dateien': list(src),
        'ketten': ketten(src),
        'zustand': zustand(src),
        'handler': handler(src),
        'tests': tests(),
    }


def kurz(m):
    k, z, h, t = m['ketten'], m['zustand'], m['handler'], m['tests']
    return [
        'JS-Dateien in Ladereihenfolge: %d' % len(m['dateien']),
        'Ketten: %d Namen betroffen, %d mehrfach deklariert, %d umhüllt (%d Umhüllungen)' % (k['anzahl_namen'], k['mehrfach_deklariert'], k['umhuellt'], k['summe_umhuellungen']),
        'Längste Ketten: ' + ', '.join('%s(%d)' % kv for kv in k['laengste'][:8]),
        'Globale let/var: %d, von mehreren Dateien beschrieben: %d' % (z['anzahl_globale'], z['von_mehreren_dateien_beschrieben']),
        'Handlernamen im Quelltext: %d (ohne erkennbare Definition: %d)' % (h['anzahl_namen'], len(h['ohne_definition_im_quelltext'])),
        'Tests mit evaluate: %d Dateien, %d verschiedene Funktionsnamen' % (t['testdateien_mit_evaluate'], t['namen_anzahl']),
    ]


def vergleich(neu, alt):
    zeilen = []
    for pfad, titel in [(('ketten', 'mehrfach_deklariert'), 'mehrfach deklariert'), (('ketten', 'umhuellt'), 'umhüllte Namen'),
                        (('ketten', 'summe_umhuellungen'), 'Umhüllungen gesamt'), (('zustand', 'anzahl_globale'), 'Globale'),
                        (('zustand', 'von_mehreren_dateien_beschrieben'), 'Globale mit mehreren Schreibern'),
                        (('handler', 'anzahl_namen'), 'Handlernamen'), (('tests', 'namen_anzahl'), 'Testnamen')]:
        a, b = alt, neu
        for p in pfad:
            a, b = a[p], b[p]
        zeilen.append('%-34s %5s -> %5s  (%+d)' % (titel, a, b, b - a))
    return zeilen


if __name__ == '__main__':
    args = sys.argv[1:]
    m = messen()
    print('\n'.join(kurz(m)))
    if '--json' in args:
        ziel = args[args.index('--json') + 1]
        with open(ziel, 'w', encoding='utf-8') as f:
            json.dump(m, f, ensure_ascii=False, indent=1, sort_keys=True)
        print('geschrieben:', ziel)
    if '--vergleich' in args:
        basis = json.load(open(args[args.index('--vergleich') + 1], encoding='utf-8'))
        print('\nVergleich mit Basis:')
        print('\n'.join(vergleich(m, basis)))
