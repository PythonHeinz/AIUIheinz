#!/usr/bin/env python3
"""Importgraph der Zwischenstufe (Entflechtung Schritt 1). Liest src/proto/*.js, aendert nichts.
Aufruf: python3 importgraph.py [--md datei] [--json datei]
Heuristik (Textsuche): 'definiert' = NS.<name>= (Zuweisung, auch Zustand); 'verwendet' = jedes NS.<name>.
Kante A->B: A verwendet einen Namen, den B definiert (Namen mit mehreren Definierern zaehlen fuer alle)."""
import re, os, sys, json, collections
B = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
order = [l for l in open(os.path.join(B, 'js_reihenfolge.txt'), encoding='utf-8').read().split('\n') if l]
extra = ['aktionen.js', 'kern-a.js', 'kern-b.js', 'kern-c.js', 'kern-d.js', 'kern-q.js', 'qr.js']
files = [f for f in extra + order if os.path.exists(os.path.join(B, f))]
DEF = re.compile(r'(?:^|[;{}\n,(])\s*NS\.(\w+)\s*=(?![=>])')
USE = re.compile(r'\bNS\.(\w+)')
defs = {}; uses = {}; text = {}
for f in files:
    t = open(os.path.join(B, f), encoding='utf-8').read(); text[f] = t
    d = set(DEF.findall(t)); u = set(USE.findall(t))
    defs[f] = d; uses[f] = u - d if False else u
owner = collections.defaultdict(set)
for f, d in defs.items():
    for n in d: owner[n].add(f)
def kind(n):
    return 'kette' if re.search(r'_L\d+$', n) else ('Funktion' if re.search(r'^[a-z]\w*$', n) and n[0].islower() else 'Wert')
edges = {f: set() for f in files}; ext = collections.Counter()
for f in files:
    for n in uses[f]:
        if n not in owner:
            ext[n] += 1; continue
        for o in owner[n]:
            if o != f: edges[f].add(o)
# Tarjan
idx = {}; low = {}; st = []; on = set(); sccs = []; c = [0]
sys.setrecursionlimit(10000)
def sc(v):
    idx[v] = low[v] = c[0]; c[0] += 1; st.append(v); on.add(v)
    for w in edges[v]:
        if w not in idx: sc(w); low[v] = min(low[v], low[w])
        elif w in on: low[v] = min(low[v], idx[w])
    if low[v] == idx[v]:
        g = []
        while True:
            w = st.pop(); on.discard(w); g.append(w)
            if w == v: break
        sccs.append(sorted(g))
for f in files:
    if f not in idx: sc(f)
sccs.sort(key=lambda g: -len(g))
fanin = collections.Counter(); fanout = {f: len(edges[f]) for f in files}
for f in files:
    for o in edges[f]: fanin[o] += 1
multi = {n: sorted(o) for n, o in owner.items() if len(o) > 1}
ketten = [n for n in owner if re.search(r'_L\d+$', n)]
res = dict(dateien=len(files), kanten=sum(len(e) for e in edges.values()), zyklengruppen=[g for g in sccs if len(g) > 1],
           einzeln=[g[0] for g in sccs if len(g) == 1], namen=len(owner), ketten=len(ketten),
           mehrfach=len(multi), ohne_besitzer=sorted(ext), fanin=fanin.most_common(12),
           fanout=sorted(fanout.items(), key=lambda x: -x[1])[:12])
if '--json' in sys.argv: json.dump(res, open(sys.argv[sys.argv.index('--json') + 1], 'w'), indent=1, ensure_ascii=False)
if '--md' in sys.argv:
    L = ['# Importgraph der Zwischenstufe (maschinell erzeugt, Textsuche)', '',
         'Erzeugt mit `src/proto/werkzeuge/importgraph.py`. Heuristik: Namen aus `NS.<name>=` (definiert) und `NS.<name>` (verwendet).', '',
         f'- Dateien: {res["dateien"]}, Kanten zwischen Dateien: {res["kanten"]}', f'- Namen im Namensraum: {res["namen"]} (davon Umhuellungsketten `_L<n>`: {res["ketten"]}; Namen mit mehreren definierenden Dateien: {res["mehrfach"]})',
         f'- Zyklengruppen: {len(res["zyklengruppen"])}; groesste: {len(sccs[0])} Dateien; Dateien ohne Zyklus: {len(res["einzeln"])}', f'- Namen ohne Besitzer (Browser, Test, Bibliothek): {len(res["ohne_besitzer"])}', '']
    L += ['## Zyklengruppen', '']
    for g in res['zyklengruppen']: L.append(f'- {len(g)} Dateien: ' + ', '.join(g))
    L += ['', '## Dateien ohne Zyklus', '', ', '.join(res['einzeln']), '', '## Am staerksten genutzt (Dateien, die davon abhaengen)', '']
    L += [f'- `{f}`: {n}' for f, n in res['fanin']]
    L += ['', '## Am staerksten abhaengig (Dateien, von denen sie abhaengen)', '']
    L += [f'- `{f}`: {n}' for f, n in res['fanout']]
    L += ['', '## Namen mit mehreren definierenden Dateien (erste 40)', '']
    L += [f'- `{n}`: ' + ', '.join(o) for n, o in sorted(multi.items())[:40]]
    open(sys.argv[sys.argv.index('--md') + 1], 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print(json.dumps({k: (v if not isinstance(v, list) or len(v) < 8 else len(v)) for k, v in res.items() if k != 'zyklengruppen'}, ensure_ascii=False))
print('Zyklengruppen:', [len(g) for g in res['zyklengruppen']])
