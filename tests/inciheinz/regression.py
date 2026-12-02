#!/usr/bin/env python3
"""Regression der App: führt src/tests/t<von>.js bis t<bis>.js aus und fasst die Ergebnisse zusammen.

Aufruf (aus dem Repo-Stamm; Plattform AIUIheinz, seit 01.12.2026):
  python3 -I tests/inciheinz/regression.py --http [--von 83] [--bis 999] [--parallel 4] [--aus ordner] [--json datei]

Die Tests melden uneinheitlich (manche 'ok N bad M [fehler]', manche nur JSON-Ausgaben). Ein Test gilt als
auffällig, wenn mindestens eines zutrifft: Exit-Code != 0, Zeitüberschreitung, 'bad N' mit N > 0, eine Zeile
'FEHLER', ein nicht leeres Fehlerfeld am Ende ('[ ... ]' mit Meldung) oder 'pageerror'/'Error' in der Ausgabe.
Das ist eine Heuristik: sie ersetzt nicht das Lesen der Ausgabe, macht aber Vorher-Nachher-Vergleiche möglich.
Tests laufen gegen die App in tools/inciheinz/ (Pfad/Adresse über tests/inciheinz/app.js). Mit --http über einen statischen Server statt file://.
Herkunft: INCIheinz-app, Branch fundament/module (src/tests, src/proto/werkzeuge/regression.py); t137 und t138 lesen lib/ aus der App.

Goldener Vergleich: Die meisten Tests geben nur Werte aus (kein 'bad'). Deshalb liegen die Ausgaben des
Ausgangsstands in werkzeuge/golden_2026-11-30/. Mit  --vergleich werkzeuge/golden_2026-11-30  meldet der Lauf jeden
Test, dessen Ausgabe vom Ausgangsstand abweicht. Zufalls-Ids (t89, t90) werden vor dem Vergleich maskiert.
Eine Abweichung ist kein Fehler an sich (neue Funktion, geänderter Wert), muss aber erklärt werden.
"""
import argparse, concurrent.futures, json, os, re, subprocess, sys, time

ZUFALL = {89, 90}
GOLD = ''
TESTS = os.path.dirname(os.path.abspath(__file__))
APPDIR = os.environ.get('INCI_APP') or os.path.abspath(os.path.join(TESTS, '..', '..', 'tools', 'inciheinz'))
GOLDEN = os.path.join(TESTS, 'golden')


def nummern(von, bis):
    n = []
    for f in os.listdir(TESTS):
        m = re.fullmatch(r't(\d+)\.js', f)
        if m and von <= int(m.group(1)) <= bis:
            n.append(int(m.group(1)))
    return sorted(n)


KURZGEKUERZT = {122}
DATUMTESTS = {110, 113, 122, 136, 141}   # Ausgaben enthalten Tages-/Build-Datum

def maske(text):
    text = re.sub(r'\b(?=[a-z0-9]*\d)(?=[a-z0-9]*[a-z])[a-z0-9]{7}\b', 'ID', text)
    return re.sub(r'"[a-z0-9]{7}"', '"ID"', text)   # auch reine Buchstaben-/Zifferngruppen in Anführungszeichen

def datum(text):
    t = re.sub(r'\b\d{8}-\d{4,6}\b', 'BUILD', text)
    return re.sub(r'\b\d{1,2}[./]\d{1,2}[./]20\d\d( \d\d:\d\d)?', 'DATUM', t)


def lauf(nr, aus, limit):
    t0 = time.time()
    try:
        p = subprocess.run(['node', 't%d.js' % nr], cwd=TESTS, capture_output=True, text=True, timeout=limit)
        out, code, zeit = p.stdout + p.stderr, p.returncode, False
    except subprocess.TimeoutExpired as e:
        out = (e.stdout or b'').decode('utf-8', 'replace') if isinstance(e.stdout, bytes) else (e.stdout or '')
        code, zeit = -1, True
    if aus:
        with open(os.path.join(aus, 't%d.txt' % nr), 'w', encoding='utf-8') as f:
            f.write(out)
    bad = None
    m = re.findall(r'\bbad\s+(\d+)', out)
    if m:
        bad = int(m[-1])
    fehler = len(re.findall(r'FEHLER', out))
    seiten = len(re.findall(r'pageerror|Uncaught|TypeError|ReferenceError', out))
    abw = None
    if GOLD:
        gf = os.path.join(GOLD, 't%d.txt' % nr)
        if os.path.exists(gf):
            g = open(gf, encoding='utf-8').read()
            a, b = (maske(g), maske(out)) if nr in ZUFALL else (g, out)
            if nr in DATUMTESTS: a, b = datum(a), datum(b)
            if nr in KURZGEKUERZT:   # Ausgabe wird auf feste Länge gekürzt; ein anderes Datum verschiebt den Schnitt
                a, b = a[:500] + a[-40:], b[:500] + b[-40:]
            abw = a != b
        else:
            abw = True
    auffaellig = abw is True or code != 0 or zeit or (bad or 0) > 0 or fehler > 0 or seiten > 0
    return {'test': 't%d' % nr, 'exit': code, 'zeit': zeit, 'bad': bad, 'fehler': fehler, 'seitenfehler': seiten,
            'abweichung': abw, 'auffaellig': auffaellig, 'sekunden': round(time.time() - t0, 1)}


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('--von', type=int, default=83)
    a.add_argument('--bis', type=int, default=999)
    a.add_argument('--parallel', type=int, default=4)
    a.add_argument('--limit', type=int, default=150)
    a.add_argument('--aus', default='')
    a.add_argument('--json', default='')
    a.add_argument('--vergleich', default='')
    a.add_argument('--http', action='store_true', help='App über einen statischen HTTP-Server (Port 8799) ausliefern statt über file://')
    x = a.parse_args()
    if x.aus:
        os.makedirs(x.aus, exist_ok=True)
    GOLD = os.path.abspath(x.vergleich) if x.vergleich else ''
    srv = None
    if x.http:
        wurzel = APPDIR
        srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8799', '--bind', '127.0.0.1', '-d', wurzel], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        os.environ['INCI_BASIS_URL'] = 'http://127.0.0.1:8799'; time.sleep(1.5)
    nr = nummern(x.von, x.bis)
    erg = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=x.parallel) as ex:
        for r in ex.map(lambda n: lauf(n, x.aus, x.limit), nr):
            erg.append(r)
            print('%-6s exit=%-3s bad=%-4s FEHLER=%-3s seitenfehler=%-3s %5.1fs %s' % (
                r['test'], r['exit'], r['bad'], r['fehler'], r['seitenfehler'], r['sekunden'], ('AUFFAELLIG' if r['auffaellig'] else '') + (' ABWEICHUNG' if r['abweichung'] else '')), flush=True)
    af = [r['test'] for r in erg if r['auffaellig']]
    print('\n%d Tests, %d auffällig%s' % (len(erg), len(af), (': ' + ', '.join(af)) if af else ''))
    if x.json:
        with open(x.json, 'w', encoding='utf-8') as f:
            json.dump({'tests': erg, 'auffaellig': af}, f, ensure_ascii=False, indent=1)
    if srv: srv.terminate()
    sys.exit(1 if af else 0)
