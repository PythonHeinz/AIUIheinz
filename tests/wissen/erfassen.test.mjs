import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bereinige, erkenne, erfasse, MODULE } from '../../lib/wissen/erfassen.js';
import { TYPEN } from '../../lib/wissen/karte.js';

const ifixit = readFileSync(new URL('./ifixit-beispiel.txt', import.meta.url), 'utf8');

test('jeder Typ mit festen Feldern ist ein gültiger Seitentyp', () => { for (const t of Object.keys(MODULE)) assert.ok(TYPEN.includes(t), t); });
test('bereinige: Shop, Bedienleisten und doppelte Zeilen verschwinden, der Rest bleibt', () => {
    const l = bereinige('In den Warenkorb legen\nFrag FixBot\nSpudger\nSpudger\n\n\n\nText\n1 Kommentar\n');
    assert.deepEqual(l, ['Spudger', '', 'Text']);
});
test('erkenne: Anleitung, Rezept, Störung, Kommentar, sonst Notiz', () => {
    assert.equal(erkenne(ifixit), 'anleitung');
    assert.equal(erkenne('Kuchen\nZutaten\n3 Eier\nZubereitung\nBacken'), 'rezept');
    assert.equal(erkenne('Symptom\nRuckelt\nUrsache\nZündkerze'), 'stoerung');
    assert.equal(erkenne('Mein Kommentar\nSchön geschrieben'), 'kommentar');
    assert.equal(erkenne('Einkaufen nicht vergessen'), 'notiz');
});
test('Anleitung aus dem iFixit-Rohtext: Titel, Kennzahlen, Werkzeug, Schritte, Abschluss, Quelle', () => {
    const r = erfasse(ifixit, { quelle: 'iFixit' });
    assert.equal(r.typ, 'anleitung'); assert.equal(r.titel, 'Nintendo DS Rückabdeckung Austausch'); assert.deepEqual(r.hinweise, []);
    assert.deepEqual(r.kennzahlen.map(k => k.key + '=' + k.val), ['Zeitaufwand=5 Minuten', 'Schwierigkeitsgrad=Leicht']);
    const t = r.inhalt;
    assert.match(t, /## Werkzeug & Material\n- iFixit Öffnungswerkzeug\n- Spudger\n- Tri-Point Y00 Schraubendreher\n/);
    assert.equal((t.match(/^### Schritt \d/gm) || []).length, 3); assert.match(t, /### Schritt 1 – Akku\n- Entferne die Cartridge/);
    assert.match(t, /## Abschluss\nUm dein Gerät wieder/); assert.match(t, /\*Quelle: iFixit, Stand 13\. Mai 2024, Creative Commons\*/);
    for (const rausch of ['€', 'Warenkorb', 'FixBot', 'Kommentar hinzufügen', 'Geschenksuche', 'Bild 1 von']) assert.ok(!t.includes(rausch), rausch);
    for (const z of t.split('\n').filter(x => x.startsWith('- '))) assert.ok(ifixit.includes(z.slice(2)), 'nichts erfunden: ' + z);
});
test('Rezept und Störung: feste Abschnitte, Titel aus der ersten Zeile, Kennzahl', () => {
    const r = erfasse('Apfelkuchen\nPortionen: 8\nZutaten\n3 Eier\n500 g Äpfel\nZubereitung:\nAlles mischen und backen.');
    assert.equal(r.typ, 'rezept'); assert.equal(r.titel, 'Apfelkuchen'); assert.deepEqual(r.kennzahlen, [{ key: 'Portionen', val: '8', einheit: '' }]);
    assert.match(r.inhalt, /## Zutaten\n3 Eier\n500 g Äpfel\n\n## Zubereitung\nAlles mischen/);
    const s = erfasse('Motor ruckelt\nSymptom\nRuckeln im Leerlauf\nUrsache\nZündkerze\nLösung\nTauschen');
    assert.equal(s.typ, 'stoerung'); assert.match(s.inhalt, /## Symptom\nRuckeln.*\n\n## Ursache\nZündkerze\n\n## Lösung\nTauschen/);
});
test('Anleitung ohne Schritte und leere Eingabe: Hinweis statt Absturz, Typ lässt sich vorgeben', () => {
    const r = erfasse('Etwas Text', { typ: 'anleitung' }); assert.ok(r.hinweise.includes('noSteps')); assert.equal(r.typ, 'anleitung');
    assert.equal(erfasse('').typ, 'notiz'); assert.equal(erfasse('Text', { typ: 'unsinn' }).typ, 'notiz');
});
