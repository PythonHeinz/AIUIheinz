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

test('Gesamtmenge aus der Notiz', () => {
    const z = [{ zutaten: [{ menge: '2', einheit: 'EL' }] }];
    assert.equal(vorschlag(z, 1, 'Salbe\nMenge 100g\n2 EL Öl'), '100');
    assert.equal(vorschlag(z, 2, 'Menge 100 g | Menge 250 g\n10 g | 25 g Wachs'), '250');
    assert.equal(vorschlag(z, 1, 'Zutat | 50ml | 200ml'), '50');
    assert.equal(vorschlag(z, 1, 'Gesamtmenge: ca. 30 ml'), '30');
    assert.equal(vorschlag(z, 1, 'Curry für 4 Personen'), '4');
    assert.equal(vorschlag(z, 1, 'Serves 6\nfor 20 minutes'), '6');
    assert.equal(vorschlag(z, 1, '10 g | 25 g Wachs\n5 g für die Form'), '');
});

test('Plus und Minus', async () => {
    const { stufe } = await import('../../tools/rezeptblock/mod/menge.js');
    assert.equal(stufe('10', 1, 'g'), '11');
    assert.equal(stufe('10', -1, 'g'), '9,5');
    assert.equal(stufe('1 1/4', 1, 'ml'), '1,75');
    assert.equal(stufe('3', 1, 'Tropfen'), '4');
    assert.equal(stufe('', 1, ''), '1');
    assert.equal(stufe('0', -1, 'g'), '0');
    assert.equal(stufe('250', 1, '', 'ziel'), '260');
    assert.equal(stufe('2-3', 1, 'g'), null);
    assert.equal(stufe('etwas', 1, ''), null);
});
