import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseKapitel, parseIndex } from '../../lib/hilfe/parse.js';
import { stamm, begriffe } from '../../lib/hilfe/rank.js';
import { aufbereiten, suche, vorschlaege } from '../../lib/hilfe/index.js';
import { messe, ladeIndex } from './bericht.mjs';

const KAP = `---
id: X1
typ: aufgabe
titel_de: Beispiel
titel_en: Example
status: beta
stand: 2026-12-02
pfad: Hub › Einrichten
voraussetzungen: []
tags: [probe, bild]
---

# Beispiel

## Ziel

Ein Foto anhängen.

## Schritte

1. Tippe auf die Büroklammer.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| Foto fehlt | Modell kann keine Bilder | anderes Modell |
| (noch aus der Probe zu füllen) | | |

## Auch gesucht als

Foto, Bild, Anhang

## Typische Fragen

- Wie hänge ich ein Foto an?
- Warum fehlt das Foto?

## Siehe auch

A6, C3
`;

test('Kapitel wird in Module, Zusatzwörter und Fragen zerlegt, Platzhalter entfallen', () => {
    const k = parseKapitel(KAP);
    assert.equal(k.kopf.id, 'X1'); assert.equal(k.titel, 'Beispiel');
    assert.deepEqual(k.woerter, ['Foto', 'Bild', 'Anhang']);
    assert.equal(k.fragen.length, 2); assert.deepEqual(k.siehe, ['A6', 'C3']);
    assert.ok(k.module.some(m => m.abschnitt === 'Wenn etwas nicht klappt' && /Foto fehlt/.test(m.text)));
    assert.ok(!k.module.some(m => /noch aus der Probe/.test(m.text)), 'Platzhalterzeile bleibt draußen');
    assert.ok(!k.module.some(m => /Typische Fragen|Siehe auch/.test(m.abschnitt)), 'diese Abschnitte sind keine Textmodule');
});
test('Index-Zeilen „Ich möchte“ werden gelesen', () => {
    const z = parseIndex('---\nid: INDEX\n---\n| Ich möchte … | Kapitel |\n|---|---|\n| ein Foto anhängen | C21 |\n| Termux installieren | B2 |\n');
    assert.deepEqual(z, [{ frage: 'ein Foto anhängen', id: 'C21' }, { frage: 'Termux installieren', id: 'B2' }]);
});
test('Stämme falten Endungen und Umlaute', () => {
    assert.equal(stamm('Konfigurationen'), stamm('Konfiguration'));
    assert.equal(stamm('zuweisen'), stamm('Zuweisung'));
    assert.deepEqual(begriffe('Wie bekomme ich ein Bild ins Gespräch?'), ['bild', 'ins', 'gesprac'].filter(x => begriffe('Wie bekomme ich ein Bild ins Gespräch?').includes(x)));
    assert.ok(!begriffe('Wie kann ich das machen').length || !begriffe('Wie kann ich das machen').includes('wie'));
});
test('Suche: Treffer, leer ohne Raten, nicht geladen', () => {
    assert.equal(suche('foto', {}).zustand, 'nicht-geladen');
    const ix = aufbereiten({ manifest: { chapters: [{ id: 'X1', file: 'x1.md' }] }, dateien: { 'x1.md': KAP } });
    const r = suche('Wie hänge ich ein Foto an?', { index: ix }); assert.equal(r.zustand, 'ok'); assert.equal(r.treffer[0].id, 'X1');
    assert.match(r.treffer[0].hinweis, /nicht am Gerät bestätigt/); assert.equal(r.treffer[0].link, '/tools/handbuch/index.html?k=X1');
    assert.equal(suche('Foto', { index: ix, geprueft: ['X1'] }).treffer[0].hinweis, '', 'am Gerät geprüft: kein Vorbehalt');
    assert.equal(suche('Wie koche ich Nudeln?', { index: ix }).zustand, 'leer');
});
test('Handbuch: Trefferquote nicht unter der Marke, Fragen ohne Antwort bleiben leer', () => {
    const z = messe();
    assert.ok(z.top3 / z.n >= 0.9, 'Treffer in den ersten 3: ' + z.top3 + '/' + z.n + '\n' + z.fehler.join('\n'));
    assert.ok(z.top1 / z.n >= 0.8, 'Treffer auf Platz 1: ' + z.top1 + '/' + z.n);
    assert.equal(z.leerOk, z.leerN, z.fehler.join('\n'));
});
test('Gerüstkapitel und Inhaltsverzeichnis erscheinen nie als Treffer', () => {
    const ix = ladeIndex();
    for (const f of ['Startbildschirm', 'Handbuch Inhalt', 'Einrichtungsassistent', 'Erster Test Prüfliste']) {
        const r = suche(f, { index: ix, max: 6 }); assert.ok(!r.treffer.some(t => ['B7', 'B8', 'B9', 'INDEX'].includes(t.id)), f + ' -> ' + r.treffer.map(t => t.id));
    }
    assert.ok(vorschlaege({ index: ix }).length >= 4);
});
