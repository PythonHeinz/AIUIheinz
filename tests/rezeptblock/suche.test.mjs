import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../tools/rezeptblock/mod/suche.js';

const n = (titel, o = {}) => ({ titel, ordner: '', art: 'kosmetik', schlagworte: [], module: [{ name: 'Fettphase', zutaten: [{ menge: '10', einheit: 'g', name: 'Bienenwachs' }], schritte: ['schmelzen'], notiz: '' }], rohtext: '', ts: 1, ...o });
const a = n('Ringelblumensalbe', { ordner: 'Sonja/Salben', schlagworte: ['Salbe'] });
const b = n('Wachstuch', { art: 'sonst', module: [], ts: 2 });

test('Suche: Wortteile, Umlaute, alle Wörter, Titel zuerst', () => {
    assert.deepEqual(S.finde([a, b], 'wachs').map((x) => x.titel), ['Wachstuch', 'Ringelblumensalbe']);
    assert.deepEqual(S.finde([a, b], 'ringel salben').map((x) => x.titel), ['Ringelblumensalbe']);
    assert.deepEqual(S.finde([a, b], 'ringel zucker'), []);
    assert.deepEqual(S.finde([a, b], '', 'sonst').map((x) => x.titel), ['Wachstuch']);
    assert.deepEqual(S.finde([a, b], '', '', 'salbe').map((x) => x.titel), ['Ringelblumensalbe']);
});
test('Ordner: Baum und Umbenennen mit Unterordnern', () => {
    assert.deepEqual(S.ordnerBaum([a, b]), ['Sonja', 'Sonja/Salben']);
    assert.equal(S.umbenannt('Sonja/Salben', 'Sonja', 'Rezepte'), 'Rezepte/Salben');
    assert.equal(S.umbenannt('Sonjas', 'Sonja', 'Rezepte'), 'Sonjas');
    assert.equal(S.umbenannt('Sonja/Salben', 'Sonja', ''), 'Salben');
});
test('Markdown: Zahlen unverändert, Rohtext im Zaun', () => {
    const md = S.markdown({ ...a, rohtext: '10 g ```x' }, { art: 'Art', artName: 'Naturkosmetik', ordner: 'Ordner', worte: 'Wörter', roh: 'Gelesen', ohneTitel: '?' });
    assert.match(md, /^# Ringelblumensalbe\n/);
    assert.match(md, /- 10 g Bienenwachs\n/);
    assert.match(md, /1\. schmelzen/);
    assert.match(md, /````\n10 g ```x\n````/);
    assert.equal(S.dateiName('../Seife: 1/2'), 'Seife 1 2.md');
});
