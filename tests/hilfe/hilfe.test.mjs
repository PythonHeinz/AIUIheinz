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

import { sucheHybrid, setzeBedeutung, module as modulListe, stand as standHash, quelle as quelleFuer, setzeIndex } from '../../lib/hilfe/index.js';
const anbieter = (zustand, treffer, wirft) => ({ zustand: () => zustand, suche: async () => { if (wirft) throw new Error('weg'); return { zustand: 'bereit', treffer }; } });

test('module(), stand() und quelle() liefern den Stoff für den Index (ohne Gerüstkapitel), der Hash ändert sich mit dem Text', () => {
    const ix = ladeIndex(), m = modulListe({ index: ix });
    assert.ok(m.length > 100 && m.every(x => x.id && x.text), 'Module mit Kapitel-ID und Text');
    assert.ok(!m.some(x => ['B7', 'B8', 'B9'].includes(x.id)), 'Gerüstkapitel fehlen');
    const q = quelleFuer({ index: ix }); assert.equal(q.id, 'handbuch'); assert.equal(q.einheiten.length, m.length); assert.equal(q.einheiten[0].gruppe, m[0].id);
    const manifest = { chapters: [{ id: 'X1', file: 'x1.md' }] }, a = aufbereiten({ manifest, dateien: { 'x1.md': KAP } }), b = aufbereiten({ manifest, dateien: { 'x1.md': KAP + '\nNeu.' } });
    assert.notEqual(standHash({ index: a }), standHash({ index: b })); assert.equal(standHash({ index: a }), standHash({ index: aufbereiten({ manifest, dateien: { 'x1.md': KAP } }) }));
});

test('Hybrid: ohne Anbieter oder ohne Bereitschaft bleibt es die Wortsuche', async () => {
    const ix = ladeIndex(); setzeIndex(ix);
    const frage = 'Wie hänge ich ein Foto an?', wort = suche(frage, { index: ix, max: 4 });
    setzeBedeutung(null); let r = await sucheHybrid(frage, { index: ix }); assert.equal(r.bedeutung, 'aus'); assert.deepEqual(r.treffer.map(t => t.id), wort.treffer.map(t => t.id));
    setzeBedeutung(anbieter('aufbau', [{ id: 'C26', abschnitt: '' }])); r = await sucheHybrid(frage, { index: ix }); assert.equal(r.bedeutung, 'nicht-bereit'); assert.deepEqual(r.treffer.map(t => t.id), wort.treffer.map(t => t.id));
    setzeBedeutung(anbieter('bereit', [], true)); r = await sucheHybrid(frage, { index: ix }); assert.equal(r.bedeutung, 'fehler'); assert.deepEqual(r.treffer.map(t => t.id), wort.treffer.map(t => t.id), 'ein Fehler des Anbieters kippt die Suche nicht');
    setzeBedeutung(null);
});

test('Hybrid: Rangmischung hebt Kapitel, die beide Listen nennen; Fremdes aus der Bedeutung kommt dazu; Gerüst und Doppelte nicht', async () => {
    const ix = ladeIndex(); setzeIndex(ix);
    const frage = 'Wie exportiere ich?', wort = suche(frage, { index: ix, max: 8 }).treffer.map(t => t.id);
    assert.ok(wort.length >= 2);
    const zweiter = wort[1];
    setzeBedeutung(anbieter('bereit', [{ id: zweiter, abschnitt: '' }, { id: zweiter, abschnitt: 'x' }, { id: 'B7', abschnitt: '' }, { id: 'C37', abschnitt: '' }]));
    const r = await sucheHybrid(frage, { index: ix, max: 4 });
    assert.equal(r.bedeutung, 'beides'); assert.equal(r.treffer[0].id, zweiter, 'beide Listen nennen es: nach vorn');
    assert.equal(r.treffer.filter(t => t.id === zweiter).length, 1, 'Doppelte zusammengefasst');
    assert.ok(!r.treffer.some(t => t.id === 'B7'), 'Gerüstkapitel nur über die Wortsuche („folgt“)');
    const neu = r.treffer.find(t => t.id === 'C37'); if (neu) { assert.equal(neu.quelle, 'bedeutung'); assert.ok(neu.titel && neu.link, 'Karte wird aus den Kapiteldaten ergänzt'); }
    assert.equal(r.treffer.find(t => t.id === zweiter).quelle, 'beides');
    setzeBedeutung(null);
});

test('Hybrid: leer und „folgt“ entscheidet allein die Wortsuche, die Bedeutung ergänzt dann nichts', async () => {
    const ix = ladeIndex(); setzeIndex(ix);
    setzeBedeutung(anbieter('bereit', [{ id: 'C21', abschnitt: '' }, { id: 'C22', abschnitt: '' }]));
    let r = await sucheHybrid('Wie koche ich Nudeln?', { index: ix }); assert.equal(r.zustand, 'leer'); assert.equal(r.treffer.length, 0);
    r = await sucheHybrid('Wie lege ich Heinz UI als App auf den Startbildschirm?', { index: ix }); assert.equal(r.zustand, 'folgt'); assert.equal(r.treffer.length, 0);
    setzeBedeutung(null);
});

// ---- Phase 2: Antwort formulieren (lib/hilfe/antwort.js), Modell simuliert ----
import { baueAufforderung, beantworte, verweiseIn } from '../../lib/hilfe/antwort.js';
const trf = [{ id: 'C27', titel: 'Wissen nutzen', abschnitt: 'Schalter', auszug: 'kurz', pfad: 'Heinz Chat › Wissen' }, { id: 'C33', titel: 'Fragen', abschnitt: 'x', auszug: 'Auszug C33' }];
const mod = [{ id: 'C27', abschnitt: 'Schalter', text: 'Der Schalter Wissen holt Auszüge vor dem Senden.' }, { id: 'C27', abschnitt: 'Anderes', text: 'nicht dieser' }];

test('Antwort: Aufforderung enthält nur Auszüge, Frage und kurzen Systemtext', () => {
    const a = baueAufforderung('Wie schalte ich Wissen ein?', trf, mod, { sprache: 'de' });
    assert.deepEqual(a.quellen.map(q => q.id), ['C27', 'C33']);
    const u = a.messages[0].content; assert.match(u, /\[C27\] Wissen nutzen/); assert.match(u, /holt Auszüge vor dem Senden/); assert.doesNotMatch(u, /nicht dieser/);
    assert.match(u, /Auszug C33/); assert.match(u, /Frage: Wie schalte/); assert.match(a.system, /ausschließlich/); assert.ok(a.system.length < 500);
    assert.match(baueAufforderung('q', trf, mod, { sprache: 'en' }).system, /only the manual excerpts/);
});

test('Antwort: Ablauf ok, erfundene Verweise fliegen raus, Streaming, Abbruch, Fehler, ohne Treffer kein Modell', async () => {
    let gefragt = 0, deltas = '';
    const modell = (antwort) => async (req) => { gefragt++; for (const w of antwort.split(' ')) req.onDelta(w + ' '); return {}; };
    const r = await beantworte('Frage', trf, mod, { chat: modell('Schalte Wissen ein [C27] und lies [C99].'), onDelta: (d) => { deltas += d; } });
    assert.equal(r.zustand, 'ok'); assert.deepEqual(r.verweise, ['C27']); assert.deepEqual(r.unbekannt, ['C99']); assert.doesNotMatch(r.text, /C99/); assert.match(deltas, /Schalte/);
    const kein = await beantworte('Frage', trf, mod, { chat: modell('Ohne Verweis.') });
    assert.deepEqual(kein.verweise, ['C27']);                                     // ohne Verweis: das erste gesendete Kapitel
    const fehl = await beantworte('Frage', trf, mod, { chat: async () => { throw Object.assign(new Error('weg'), { kind: 'verbindung', code: 'NET' }); } });
    assert.equal(fehl.zustand, 'fehler'); assert.equal(fehl.fehler.kind, 'verbindung');
    const ac = new AbortController(); ac.abort();
    const ab = await beantworte('Frage', trf, mod, { signal: ac.signal, chat: async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }); } });
    assert.equal(ab.zustand, 'abgebrochen');
    const n = gefragt; const leer = await beantworte('Frage', [], mod, { chat: modell('x') });
    assert.equal(leer.zustand, 'fehler'); assert.equal(gefragt, n);               // ohne Auszüge wird kein Modell gefragt
    assert.equal((await beantworte('Frage', trf, mod, { chat: async () => ({}) })).fehler.kind, 'format');   // leere Antwort
    assert.deepEqual(verweiseIn('[C1] [X] [C1] [D2]', ['C1']), { verweise: ['C1'], unbekannt: ['D2'] });
});

test('Antwort: ehrliche Absage ohne Verweis (Wort KEINE_ANTWORT oder kurze Absage)', async () => {
    const m = (t) => async (req) => { req.onDelta(t); return {}; };
    const a = await beantworte('Frage', trf, mod, { chat: m('KEINE_ANTWORT') }); assert.equal(a.keineAntwort, true); assert.deepEqual(a.verweise, []); assert.equal(a.zustand, 'ok');
    const b = await beantworte('Frage', trf, mod, { chat: m('Der bereitgestellte Handbuchausschnitt enthält keine Informationen darüber, wie man den Systemprompt ändert. [C27]') }); assert.equal(b.keineAntwort, true);
    const c = await beantworte('Frage', trf, mod, { chat: m('Der Schalter enthält eine Funktion, die keine Auszüge verschickt, siehe unten. Das geht so: Tippe auf Wissen und wähle eine Quelle aus der Liste, die du vorher angelegt hast. [C27]') }); assert.notEqual(c.keineAntwort, true);
});
