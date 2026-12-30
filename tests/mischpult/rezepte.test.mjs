import test from 'node:test';
import assert from 'node:assert/strict';
import { FADER, ZIELE, bauePrompt, werteDiff, sampling, faderNormal } from '../../tools/mischpult/mod/rezepte.js';

const alle = Object.fromEntries(FADER.map((k) => [k, 2]));

test('Fader: feste Reihenfolge, 0 bleibt weg, Werte 0 bis 4', () => {
    assert.deepEqual(FADER, ['skeptiker', 'kuerzer', 'stilist', 'fakten', 'praezise']);
    const u = bauePrompt({ text: 'T', fader: { praezise: 1, skeptiker: 3 }, lang: 'de' }).user;
    assert.ok(u.indexOf('Skeptiker') < u.indexOf('Präzision'));
    assert.ok(!u.includes('Stil ('));
    const v = bauePrompt({ text: 'T', fader: alle, lang: 'de' }).user;
    const pos = ['Skeptiker', 'Kürzen', 'Stil (', 'Fakten (', 'Präzision'].map((w) => v.indexOf(w));
    assert.deepEqual([...pos].sort((a, b) => a - b), pos);
    assert.deepEqual(faderNormal({ kuerzer: 9, fakten: -1 }), { skeptiker: 0, kuerzer: 4, stilist: 0, fakten: 0, praezise: 0 });
});

test('gleiche Eingabe, gleiche Nachrichten; System je Sprache fest', () => {
    const a = { text: 'Hallo', ziel: 'laien', fader: alle, xy: { x: 1, y: 0 }, lang: 'de' };
    assert.deepEqual(bauePrompt(a), bauePrompt(a));
    assert.equal(bauePrompt(a).system, bauePrompt({ text: 'x', lang: 'de' }).system);
    assert.equal(new Set(ZIELE.map((ziel) => bauePrompt({ text: 'T', ziel }).user)).size, 4);
});

test('xy wirkt auf Prompt und Sampling', () => {
    const a = bauePrompt({ text: 'T', xy: { x: 0, y: 0 }, lang: 'de' }).user, b = bauePrompt({ text: 'T', xy: { x: 1, y: 1 }, lang: 'de' }).user;
    assert.match(a, /eng am Gedankengang/);
    assert.match(a, /streng sachlich/);
    assert.match(b, /neue Blickwinkel/);
    assert.match(b, /deutlich pointiert/);
    assert.doesNotMatch(bauePrompt({ text: 'T', lang: 'de' }).user, /Ton:/);
    assert.deepEqual(sampling({ x: 0, y: 1 }), { temperature: 0.9, top_p: 0.7 });
});

test('werteDiff: zählt Änderungen, null bei Überlänge', () => {
    assert.equal(werteDiff('das alte Haus', 'das neue Haus').anzahl, 1);
    assert.equal(werteDiff('gleich', 'gleich').anzahl, 0);
    assert.equal(werteDiff('a '.repeat(1600), 'b'), null);
});
