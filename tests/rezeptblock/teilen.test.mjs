import test from 'node:test';
import assert from 'node:assert/strict';
import { baue, zeilen } from '../../tools/rezeptblock/mod/lesen.js';
import { gruppen, teile } from '../../tools/rezeptblock/mod/teilen.js';

const ROH = 'Reinigungsgel\nPlantapon + Betain 1:1 5%\n---\nShampoo\n80 ml Plantapon';
const antwort = (a, b) => ({ titel: 'Reinigungsgel', art: 'kosmetik', schlagworte: ['Haar'], module: [
    { name: 'Reinigungsgel', zutaten: [2], schritte: [], notiz: [1], ...a }, { name: 'Shampoo', zutaten: [5], schritte: [], notiz: [4], ...b }] });

test('Trennstrich ergibt zwei Rezepte, auch wenn das Modell 1 und 1 meldet', () => {
    const r = baue(antwort({ rezept: 1 }, { rezept: 1 }), zeilen(ROH), 'Rest');
    assert.equal(r.module.length, 2);   // der Strich landet nicht in „Nicht zugeordnet“
    const n = teile({ titel: r.titel, rohtext: ROH, module: r.module, mengen: {} }, gruppen(r.module));
    assert.deepEqual(n.map((x) => x.titel), ['Reinigungsgel', 'Shampoo']);
    assert.equal(n[1].rohtext, 'Shampoo\n80 ml Plantapon');
    assert.equal(n[0].module[0].rezept, undefined);
});

test('Modell meldet zwei Rezepte ohne Strich; Soße bleibt beim Gericht', () => {
    const l = zeilen(ROH.replace('---\n', ''));
    const zwei = { titel: 'x', art: 'koch', module: [{ name: 'a', zutaten: [2], rezept: 1 }, { name: 'b', zutaten: [4], rezept: 2 }] };
    assert.equal(gruppen(baue(zwei, l, 'Rest').module).length, 2);
    zwei.module[1].rezept = 1;
    assert.equal(gruppen(baue(zwei, l, 'Rest').module).length, 0);
});
