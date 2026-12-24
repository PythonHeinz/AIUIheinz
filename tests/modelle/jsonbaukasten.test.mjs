import test from 'node:test';
import assert from 'node:assert/strict';
import { pruefe, mische, entmische, platzhalter, feldEinfuegen, formatiere, pruefeBaustein, felderAus } from '../../tools/models/jsonbaukasten.js';

test('Prüfung: leer, gültig, Syntaxfehler mit Zeile und Spalte, kein Objekt', () => {
    assert.equal(pruefe('  ').leer, true);
    assert.deepEqual(pruefe('{"a":1}').wert, { a: 1 });
    const f = pruefe('{\n  "a": 1\n  "b": 2\n}');
    assert.ok(f.fehler); assert.equal(f.zeile, 3); assert.ok(f.spalte >= 1);
    assert.equal(pruefe('[1,2]').art, 'kein-objekt');
    assert.equal(pruefe('"x"').art, 'kein-objekt');
});

test('Mischen: Objekte je Schlüssel, Listen und einfache Werte ersetzen', () => {
    const { ergebnis } = mische({ options: { seed: 1, top_k: 40 }, stop: ['a'], n: 1 }, { options: { seed: 7 }, stop: ['b', 'c'] });
    assert.deepEqual(ergebnis, { options: { seed: 7, top_k: 40 }, stop: ['b', 'c'], n: 1 });
});

test('Aus: rückstandslos – alte Werte kommen zurück, neue Schlüssel und leere Hüllen verschwinden', () => {
    const basis = { options: { seed: 1 }, stop: ['a'] };
    const snip = { options: { seed: 7, temperature: 0.2 }, stop: ['b'], extra: { tief: { x: 1 } } };
    const m = mische(basis, snip);
    assert.deepEqual(m.ergebnis.extra, { tief: { x: 1 } });
    assert.deepEqual(entmische(m.ergebnis, m.undo), basis);
});

test('Aus: was der Nutzer nach dem Einschalten selbst ergänzt hat, bleibt', () => {
    const m = mische({ a: 1 }, { opt: { x: 1 } });
    const mitNutzer = { ...m.ergebnis, b: 2, opt: { x: 1, y: 5 } };
    const weg = entmische(mitNutzer, m.undo);
    assert.equal(weg.b, 2); assert.equal(weg.a, 1);
});

test('Zwei Bausteine, einer wieder aus: der andere bleibt', () => {
    const a = mische({}, { options: { seed: 3 } }), b = mische(a.ergebnis, { options: { temperature: 0.5 } });
    assert.deepEqual(entmische(b.ergebnis, a.undo), { options: { temperature: 0.5 } });
});

test('Platzhalter je Typ', () => {
    assert.deepEqual([platzhalter('object'), platzhalter('array'), platzhalter('string'), platzhalter('integer'), platzhalter('number')], [{}, [], '', 0, 0]);
    assert.equal(platzhalter('boolean', true), true); assert.equal(platzhalter('boolean'), false); assert.equal(platzhalter('?'), '');
});

test('Feld einfügen: zerstört nichts, meldet vorhandene Schlüssel und ungültigen Text', () => {
    assert.deepEqual(JSON.parse(feldEinfuegen('', 'seed', 0).text), { seed: 0 });
    assert.deepEqual(JSON.parse(feldEinfuegen('{"a":1}', 'loras', []).text), { a: 1, loras: [] });
    assert.equal(feldEinfuegen('{"a":1}', 'a', 0).fehler, 'vorhanden');
    assert.equal(feldEinfuegen('{"a":', 'b', 0).fehler, 'ungueltig');
});

test('Formatieren; Bausteine prüfen; Felder aus Schema und Formatliste', () => {
    assert.equal(formatiere('{"a":[1]}'), '{\n  "a": [\n    1\n  ]\n}'); assert.equal(formatiere('{'), null);
    assert.equal(pruefeBaustein({ name: '', json: '{}' }).fehler, 'name');
    assert.equal(pruefeBaustein({ name: 'x', json: '[1]' }).fehler, 'json');
    assert.deepEqual(pruefeBaustein({ id: 'b1', name: ' Mein ', json: '{ "a" : 1 }', eng: 'ollama' }).ok, { id: 'b1', name: 'Mein', json: '{"a":1}', eng: 'ollama' });
    assert.deepEqual(felderAus([{ k: 'stream, stream_options' }, { k: 'seed', type: 'integer' }, { k: 'seed' }]).map((x) => x.k), ['stream', 'stream_options', 'seed']);
});
