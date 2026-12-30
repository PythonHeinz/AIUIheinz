import test from 'node:test';
import assert from 'node:assert/strict';
import { zeilen, zutat, baue, rueckfall, ordnerPfad } from '../../tools/rezeptblock/mod/lesen.js';

test('Zutatenzeilen: nur schneiden, nie ändern', () => {
    const f = (z) => Object.values(zutat(z));
    assert.deepEqual(f('12,5 g Sheabutter'), ['12,5', 'g', 'Sheabutter']);
    assert.deepEqual(f('- 1/2 TL Salz'), ['1/2', 'TL', 'Salz']);
    assert.deepEqual(f('2 Limetten'), ['2', '', 'Limetten']);
    assert.deepEqual(f('? g Bienenwachs'), ['?', 'g', 'Bienenwachs']);
    assert.deepEqual(f('Jojobaöl 30ml'), ['30', 'ml', 'Jojobaöl']);
    assert.deepEqual(f('Vitamin E 5 Tropfen'), ['5', 'Tropfen', 'Vitamin E']);
    assert.deepEqual(f('etwas Zimt'), ['', '', 'etwas Zimt']);
    assert.deepEqual(f('LV 41'), ['', '', 'LV 41']);
    assert.deepEqual(f('2-3 Eier'), ['2-3', '', 'Eier']);
});

test('Gliederung nur über Zeilennummern, nichts geht verloren', () => {
    const l = zeilen('Balsam\nFettphase\n10 g Wachs\nalles schmelzen,\ndann rühren\nhält 6 Monate\n');
    const r = baue({ titel: 'Balsam', art: 'quatsch', schlagworte: ['a', 'a', 'b'], module: [{ name: 'Fettphase', zutaten: [3, 3, 99], schritte: [[4, 5]], notiz: [] }] }, l, 'Rest');
    assert.equal(r.art, 'sonst');
    assert.deepEqual(r.schlagworte, ['a', 'b']);
    assert.deepEqual(r.module[0].zutaten, [{ menge: '10', einheit: 'g', name: 'Wachs' }]);
    assert.deepEqual(r.module[0].schritte, ['alles schmelzen, dann rühren']);
    assert.deepEqual(r.module[1], { name: 'Rest', rest: true, zutaten: [], schritte: [], notiz: 'hält 6 Monate' });
});

test('Unbrauchbare Antworten, Rückfall, Ordnerpfad', () => {
    for (const o of [null, {}, { module: 'x' }, { module: [] }, { module: [{ name: 'x', zutaten: [9] }] }]) assert.equal(baue(o, ['a'], 'Rest'), null);
    assert.equal(rueckfall(['a', 'b'], 'Notiz').module[0].notiz, 'a\nb');
    assert.equal(ordnerPfad(' Sonja  Rezepte / Seifen/ '), 'Sonja Rezepte/Seifen');
});

test('Überschrift mit „FOR THE“ ist nicht „vergessen“, Absätze der Anleitung werden Schritte', () => {
    const l = zeilen('Rolls\n200g noodles\nSoak the noodles.\nRoll them up.\nFOR THE FISH SAUCE DIPPING SAUCE\n50ml fish sauce');
    const r = baue({ titel: 'Rolls', art: 'koch', schlagworte: [], module: [{ name: 'Ingredients', zutaten: [2], schritte: [[3], [4]], notiz: [] }, { name: 'Fish Sauce Dipping Sauce', zutaten: [6], schritte: [], notiz: [] }] }, l, 'Rest');
    assert.equal(r.module.length, 2);
    assert.deepEqual(r.module[0].schritte, ['Soak the noodles.', 'Roll them up.']);
});

test('gemischte Brüche und doppelte Überschrift', () => {
    assert.deepEqual(zutat('1 1/4 ml Weizenquat (1,25 ml)'), { menge: '1 1/4', einheit: 'ml', name: 'Weizenquat (1,25 ml)' });
    const r = baue({ titel: 'Gel', art: 'kosmetik', schlagworte: [], module: [{ name: 'Gel', zutaten: [2], schritte: [], notiz: [1] }] }, ['Gel', '5 g Xanthan'], 'Rest');
    assert.equal(r.module[0].notiz, '');
    assert.equal(r.module.length, 1);
});
