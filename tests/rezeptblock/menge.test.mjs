import test from 'node:test';
import assert from 'node:assert/strict';
import { lies, rechne, vorschlag } from '../../tools/rezeptblock/mod/menge.js';
import { zutat } from '../../tools/rezeptblock/mod/lesen.js';

test('Zahlen lesen und umrechnen', () => {
    assert.deepEqual(lies('1 1/2').werte, [1.5]);
    assert.deepEqual(lies('2-3').werte, [2, 3]);
    assert.equal(lies('?'), null);
    const m = { von: '100', auf: '250' };
    assert.equal(rechne({ menge: '7,5', einheit: 'g' }, m), '18,8 g');
    assert.equal(rechne({ menge: '3', einheit: 'Tropfen' }, m), '8 Tropfen');
    assert.equal(rechne({ menge: '4', einheit: '%' }, { auf: '50' }), '2 g');
    assert.equal(rechne({ menge: '?', einheit: 'g' }, m), '');
    assert.equal(rechne({ menge: '1', einheit: 'g', menge2: '2', einheit2: 'g' }, { ...m, spalte: 2 }), '5 g');
    assert.equal(vorschlag([{ zutaten: [{ menge: '60', einheit: 'g' }, { menge: '40', einheit: 'g' }] }]), '100');
    assert.equal(vorschlag([{ zutaten: [{ menge: '2', einheit: 'EL' }] }]), '');
});

test('zwei Mengenspalten', () => {
    assert.deepEqual(zutat('10 g | 25 g Bienenwachs'), { menge: '10', einheit: 'g', name: 'Bienenwachs', menge2: '25', einheit2: 'g' });
    assert.deepEqual(zutat('10 | - Öl'), { menge: '10', einheit: '', name: 'Öl', menge2: '', einheit2: '' });
    assert.deepEqual(zutat('Sheabutter 5 g | 12,5 g'), { menge: '5', einheit: 'g', name: 'Sheabutter', menge2: '12,5', einheit2: 'g' });
});
