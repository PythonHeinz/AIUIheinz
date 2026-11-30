import test from 'node:test';
import assert from 'node:assert/strict';
import { tagStats, suggestions, addToRegistry, renameTag, removeTag } from '../../tools/docheinz/mod/schlagwort.js';

const books = () => [
    { id: 'a', tags: ['Jugendstil', 'Kunst'], marks: [{ id: 1, tags: ['jugendstil', 'Mut'] }, { id: 2 }] },
    { id: 'b', tags: [], marks: [{ id: 3, tags: ['Mut'] }] },
    { id: 'c', tags: ['Kunst'], marks: [] },
];
test('Statistik: Bücher und Notizen gemeinsam, angelegte ohne Nutzung am Ende', () => {
    const s = tagStats(books(), ['Reise', 'kunst']);
    assert.deepEqual(s.map(x => [x.tag, x.books, x.marks, x.free]), [['Jugendstil', 1, 1, false], ['Kunst', 2, 0, false], ['Mut', 0, 2, false], ['Reise', 0, 0, true]]);
    assert.deepEqual(suggestions(books(), ['Reise']), ['Jugendstil', 'Kunst', 'Mut', 'Reise']);
});
test('Vorab anlegen: bereinigt, ohne Doppelte, 24 Zeichen', () => {
    const r = addToRegistry(['Reise'], 'reise, Krimi;  Alt   Rom ,' + 'x'.repeat(40));
    assert.deepEqual(r, ['Reise', 'Krimi', 'Alt Rom', 'x'.repeat(24)]);
});
test('Umbenennen ändert Bücher und Notizen, nur betroffene Bücher kommen zurück', () => {
    const r = renameTag(books(), ['Mut'], 'mut', 'Tapferkeit');
    assert.equal(r.merged, false);
    assert.deepEqual(r.patches.map(p => p.id), ['a', 'b']);
    assert.deepEqual(r.patches[0].marks[0].tags, ['jugendstil', 'Tapferkeit']);
    assert.deepEqual(r.registry, ['Tapferkeit']);
});
test('Zusammenlegen: kein Doppelter, Grenze 6 je Notiz', () => {
    const bs = [{ id: 'a', tags: ['x', 'y'], marks: [{ id: 1, tags: ['a', 'b', 'c', 'd', 'e', 'f'] }] }];
    const r = renameTag(bs, [], 'x', 'y'); assert.equal(r.merged, true); assert.deepEqual(r.patches[0].tags, ['y']);
    const r2 = renameTag([{ id: 'a', tags: [], marks: [{ id: 1, tags: ['q', 'a', 'b', 'c', 'd', 'e'] }] }], [], 'q', 'z'); assert.equal(r2.patches[0].marks[0].tags.length, 6);
});
test('Entfernen nimmt das Schlagwort überall heraus', () => {
    const r = removeTag(books(), ['Kunst', 'Reise'], 'KUNST');
    assert.deepEqual(r.patches.map(p => p.id), ['a', 'c']);
    assert.deepEqual(r.patches[1].tags, []);
    assert.deepEqual(r.registry, ['Reise']);
    assert.equal(removeTag(books(), [], 'gibtsnicht').patches.length, 0);
});
