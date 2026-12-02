import test from 'node:test';
import assert from 'node:assert/strict';
import { karte, slug, praefixVon, idVon, normKennzahlen, kennzahlenText, TYPEN } from '../../lib/wissen/karte.js';
import { neueQuelle, ART } from '../../lib/wissen/quelle.js';

test('slug und Präfix: Umlaute gefaltet, Dateinamen-IDs zu Kürzeln', () => {
    assert.equal(slug('Zuheizer (Ausbau)'), 'zuheizer_ausbau'); assert.equal(slug('Köln'), 'koln'); assert.equal(slug('???'), 'seite');
    assert.equal(praefixVon(neueQuelle({ id: 'wikipedia-de', wikipedia: true })), 'wikipedia');
    assert.equal(praefixVon(neueQuelle({ id: 't4-wiki-jsonl-gz', name: 't4-wiki.jsonl.gz' })), 't4wiki');
    assert.equal(praefixVon(neueQuelle({ id: 'mein-wiki', art: ART.EIGEN })), 'meinwiki');
    assert.equal(praefixVon(neueQuelle({ id: 'x', praefix: 'abc' })), 'abc');
    assert.equal(idVon(neueQuelle({ id: 't4-wiki-jsonl-gz' }), 'Zuheizer'), 't4wiki:zuheizer');
});
test('neueQuelle: Domäne nur aus der festen Liste, Standard allgemein_lexikon, Mein Wiki ohne Vorgabe', () => {
    assert.equal(neueQuelle({ id: 'a', domaene: 'technik_kfz' }).domaene, 'technik_kfz');
    assert.equal(neueQuelle({ id: 'a', domaene: 'unsinn' }).domaene, 'allgemein_lexikon');
    assert.equal(neueQuelle({ id: 'mein-wiki', art: ART.EIGEN }).domaene, '');
    assert.equal(neueQuelle({ id: 'a', praefix: 'Bad Prefix' }).praefix, '');
});
test('karte: importierter Eintrag bekommt ID, Typ begriff und die Domäne der Quelle', () => {
    const q = neueQuelle({ id: 't4-wiki-jsonl-gz', name: 'T4-Wiki', stand: '2026-12-02', domaene: 'technik_kfz', url: 'https://www.t4-wiki.de/' });
    const k = karte({ t: 'Zuheizer', x: 'Text\n[[img:ab-x.jpg|Einbauort]]\nMehr' }, q);
    assert.equal(k.id, 't4wiki:zuheizer'); assert.equal(k.typ, 'begriff'); assert.equal(k.domaene, 'technik_kfz');
    assert.deepEqual(k.quelle, { name: 'T4-Wiki', url: 'https://www.t4-wiki.de/', stand: '2026-12-02' });
    assert.deepEqual(k.medien, [{ datei: 'ab-x.jpg', caption: 'Einbauort' }]); assert.deepEqual(k.kennzahlen, []);
    const w = karte({ t: 'Köln', x: 'Stadt' }, neueQuelle({ id: 'wikipedia-de', name: 'Wikipedia (de, offline)', sprache: 'de', wikipedia: true }));
    assert.equal(w.id, 'wikipedia:koln'); assert.equal(w.domaene, 'allgemein_lexikon'); assert.match(w.quelle.url, /de\.wikipedia\.org\/wiki\/K%C3%B6ln/);
});
test('karte: eigene Seite mit Typ, Domäne, Kennzahlen und Verweisen', () => {
    const q = neueQuelle({ id: 'mein-wiki', art: ART.EIGEN });
    const k = karte({ t: 'Zuheizer Umbau', x: 'Text', typ: 'anleitung', domaene: 'technik_kfz', kennzahlen: [{ key: 'Spannung', val: '12', einheit: 'V' }], links: ['Zuheizer'], tags: ['d4ws'] }, q);
    assert.equal(k.id, 'meinwiki:zuheizer_umbau'); assert.equal(k.typ, 'anleitung'); assert.equal(k.domaene, 'technik_kfz');
    assert.deepEqual(k.verweise, ['meinwiki:zuheizer']); assert.deepEqual(k.kennzahlen, [{ key: 'Spannung', val: '12', einheit: 'V' }]); assert.deepEqual(k.tags, ['d4ws']);
    assert.equal(karte({ t: 'X', typ: 'quatsch', domaene: 'quatsch' }, q).typ, 'begriff'); assert.ok(TYPEN.includes(karte({ t: 'X' }, q).typ));
});
test('Kennzahlen: aus Text und Liste geprüft, zurück als Text', () => {
    assert.deepEqual(normKennzahlen('Spannung: 12 V\nohne Doppelpunkt\nLeistung: 3,3 kW\n: leer\nLeer:  '), [{ key: 'Spannung', val: '12 V', einheit: '' }, { key: 'Leistung', val: '3,3 kW', einheit: '' }]);
    assert.equal(kennzahlenText([{ key: 'Leistung', val: '3,3', einheit: 'kW' }, { key: 'Spannung', val: '12 V', einheit: 'V' }]), 'Leistung: 3,3 kW\nSpannung: 12 V');
    assert.deepEqual(normKennzahlen(null), []);
});
