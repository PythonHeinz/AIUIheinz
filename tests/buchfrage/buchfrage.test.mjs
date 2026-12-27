// Rechnen und Belegprüfung von Buchfrage, mit erfundenem Text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { auswahl, buchText, nachrichten, tokens, grenzen, passt } from '../../tools/buchfrage/mod/rechnen.js';
import { index, suche, zerlege } from '../../tools/buchfrage/mod/fundstellen.js';
import { pruefe, finde } from '../../tools/buchfrage/mod/beleg.js';

const BUCH = [
    { titel: 'Seite 1', text: 'Der Glimmerfuchs baut seinen Bau aus blauem Moos und schläft am Tag.' },
    { titel: 'Seite 2', text: 'Im Winter sammelt er „Silbernüsse“ unter der alten Brücke von Quellheim. Danach ruht' },
    { titel: 'Seite 3', text: 'er bis zum ersten Tauwetter in seiner Höhle.' },
];
const T = auswahl(BUCH, 1, 3);

test('Auswahl behält die Nummern des Buchs', () => {
    assert.deepEqual(auswahl(BUCH, 2, 99).map(a => a.nr), [2, 3]);
    assert.deepEqual(auswahl(BUCH, 3, 1).map(a => a.nr), [3]);
    assert.match(buchText(auswahl(BUCH, 2, 2)), /^\[S2\] Seite 2\n/);
});
test('Buch zuerst, Frage zuletzt', () => {
    const m = nachrichten('Fuchs', T, [{ frage: 'a', antwort: 'b' }], 'Wo?', 'de');
    assert.deepEqual(m.map(x => x.role), ['system', 'user', 'assistant', 'user']);
    assert.match(m[0].content, /German[\s\S]*Glimmerfuchs/);
    assert.equal(m.at(-1).content, 'Wo?');
});
test('Kontextfenster', () => {
    assert.equal(tokens(10, 3), 4);
    const or = grenzen({ context_length: 1000, top_provider: { context_length: 800 } }, null);
    assert.equal(passt(or, 500, 200).status, 'passt');
    assert.equal(passt(or, 700, 200).status, 'zuGross');
    assert.equal(passt(grenzen(null, { inputTokenLimit: 700 }), 700, 9999).status, 'passt');
    assert.equal(passt(grenzen(null, null), 1, 1).status, 'unbekannt');
});
test('richtiges Zitat, falsche Nummer wird berichtigt', () => {
    const p = pruefe('Er nutzt Moos [S2].\nBELEG [S2]: "baut seinen Bau aus blauem Moos"', T);
    assert.equal(p.status, 'belegt');
    assert.equal(p.belege[0].nr, 1);
    assert.equal(p.text, 'Er nutzt Moos [S2].');
});
test('Anführungszeichen, Auslassung und Seitenumbruch', () => {
    assert.equal(finde('sammelt er "Silbernüsse" unter … Brücke von Quellheim', T, 2).nr, 2);
    assert.equal(finde('Danach ruht er bis zum ersten Tauwetter', T, 3).nr, 2);
    assert.equal(finde('Moos', T, 1), null);
});
test('nicht belegt: kein Zitat, falsches Zitat, erfundenes Zitat im Text', () => {
    assert.equal(pruefe('Er nutzt Moos.', T).status, 'nichtBelegt');
    assert.equal(pruefe('x\n- **BELEG** [S1]: „baut seinen Bau aus rotem Laub“', T).status, 'nichtBelegt');
    const p = pruefe('Im Buch steht „er fliegt nachts über das Meer“.\nBELEG [S1]: "baut seinen Bau aus blauem Moos"', T);
    assert.equal(p.status, 'teilweise');
    assert.equal(p.fremd.length, 1);
});
test('Buchtitel und andere Satzzeichen sind kein Fehlalarm', () => {
    const p = pruefe('„Der Fuchs. Wie man lebt“ und „baut seinen Bau, aus blauem Moos“.\nBELEG [S1]: "baut seinen Bau aus blauem Moos"', T, ['Der Fuchs – Wie man lebt']);
    assert.equal(p.status, 'belegt');
});
test('nicht gefunden', () => assert.equal(pruefe(' NOT_FOUND. ', T).status, 'nichtGefunden'));

test('Stücke und Wortsuche über mehrere Bücher', () => {
    const lang = 'Ein Satz über Wolken und Wind. '.repeat(100);
    const s = zerlege(lang, 500);
    assert.ok(s.length > 5 && s.every(x => x.length <= 500));
    const ix = index([{ titel: 'Fuchs', abschnitte: BUCH }, { titel: 'Wetter', abschnitte: [{ titel: 'W', text: lang }] }]);
    const t1 = suche(ix, 'Wo sammelt der Fuchs seine Silbernüsse?', 3);
    assert.equal(t1[0].titel, 'Fuchs · Seite 2');
    assert.equal(t1[0].nr, 1);
    assert.equal(suche(ix, 'und der die das', 3).length, 0);
    assert.match(nachrichten('', t1, [{ frage: 'a', antwort: 'x [S3].\nBELEG [S3]: "y"' }], 'b', 'de', true)[2].content, /^x\.$/);
});
