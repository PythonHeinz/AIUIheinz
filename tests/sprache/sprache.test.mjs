// Node-Tests für lib/sprache.js (Spracherkennung, Sprachzeile, Laune-Zeile). Aufruf: node --test tests/sprache/sprache.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
const { HeinzSprache: S } = await import('../../lib/sprache.js');

const PERSON = { lines: { de: 'DE-Zeile', en: 'EN-Zeile', laune: 'LAUNE', launeChance: 0.04, launeAbstand: 10 } };

test('erkennt Deutsch und Englisch an der letzten Nachricht', () => {
    for (const t of ['Du nervst.', 'Nenn mir drei Gründe für Sport.', 'Wie viele Kalorien hat ein Apfel?', 'Und auf Spanisch?', 'Halt die Klappe, du Blechdose!', 'Mir geht\'s schlecht, aber was ist die Hauptstadt von Australien?']) assert.equal(S.erkenne(t, 'en'), 'de', t);
    for (const t of ['How long should I steep green tea?', 'I just got fired.', 'What is the capital of Peru?', 'Do you like me?', 'Good morning, Heinz.']) assert.equal(S.erkenne(t, 'de'), 'en', t);
});
test('ohne eindeutiges Ergebnis gilt die Sprache der Oberfläche', () => {
    assert.equal(S.erkenne('Hey', 'de'), 'de');
    assert.equal(S.erkenne('Hey', 'en'), 'en');
    assert.equal(S.erkenne('', 'de'), 'de');
    assert.equal(S.erkenne(null, 'xx'), 'en', 'unbekannte Rückfallsprache: Englisch');
});
test('Zeile der Person je Sprache; ohne lines bleibt alles leer', () => {
    assert.equal(S.zeile(PERSON, 'de'), 'DE-Zeile');
    assert.equal(S.zeile(PERSON, 'en'), 'EN-Zeile');
    assert.equal(S.zeile({}, 'de'), '');
    assert.equal(S.zeile(null, 'de'), '');
    assert.equal(S.anhang({}, 'Hallo', 'de'), '');
});
test('Laune: erst nach dem Mindestabstand, dann je nach Zufall, danach wieder Pause', () => {
    store.heinz_laune = JSON.stringify({ seit: 0 });
    S.zufall = () => 0;                       // Zufall würde immer treffen
    for (let i = 0; i < 10; i++) assert.equal(S.laune(PERSON), '', 'Nachricht ' + (i + 1) + ': Mindestabstand');
    assert.equal(S.laune(PERSON), 'LAUNE', 'die elfte Nachricht darf');
    assert.equal(S.laune(PERSON), '', 'danach nie zweimal hintereinander');
    S.zufall = () => 0.99;                    // Zufall trifft nie
    store.heinz_laune = JSON.stringify({ seit: 500 });
    assert.equal(S.laune(PERSON), '');
    assert.ok(JSON.parse(store.heinz_laune).seit > 500, 'der Zähler läuft weiter');
});
test('anhang: Sprachzeile plus ggf. Laune, durch Leerzeichen getrennt', () => {
    S.zufall = () => 0;
    store.heinz_laune = JSON.stringify({ seit: 20 });
    assert.equal(S.anhang(PERSON, 'Wie viele Kalorien hat ein Apfel?', 'en'), 'DE-Zeile LAUNE');
    assert.equal(S.anhang(PERSON, 'What is the capital of Peru?', 'de'), 'EN-Zeile');
});
test('kaputter Zähler im Speicher bricht nichts', () => {
    S.zufall = () => 0.99;
    store.heinz_laune = '{kaputt';
    assert.equal(S.laune(PERSON), '');
});
