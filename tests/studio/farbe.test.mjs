import test from 'node:test';
import assert from 'node:assert/strict';
import { FARBE_STANDARD, farbeMit, istNeutral, wendeAn } from '../../tools/studio/mod/farbe.js';

test('neutral ändert nichts', () => {
    const d = [10, 20, 30, 255, 200, 100, 50, 255]; const k = d.slice();
    assert.equal(istNeutral(FARBE_STANDARD), true); assert.deepEqual(wendeAn(d, FARBE_STANDARD), k);
    assert.deepEqual(wendeAn(d, undefined), k);
});
test('farbeMit füllt auf und klemmt', () => {
    assert.deepEqual(farbeMit({ h: 500, s: -500, x: 1 }), { h: 100, k: 0, s: -100, w: 0 });
    assert.deepEqual(farbeMit({ h: 'abc' }), FARBE_STANDARD);
});
test('Helligkeit hellt auf und dunkelt ab', () => {
    assert.ok(wendeAn([100, 100, 100, 255], { h: 50 })[0] > 100);
    assert.ok(wendeAn([100, 100, 100, 255], { h: -50 })[0] < 100);
});
test('Kontrast spreizt um die Mitte', () => {
    const hell = wendeAn([180, 180, 180, 255], { k: 50 })[0], dunkel = wendeAn([70, 70, 70, 255], { k: 50 })[0];
    assert.ok(hell > 180 && dunkel < 70);
});
test('Sättigung -100 ergibt Grau, +100 verstärkt', () => {
    const g = wendeAn([200, 100, 50, 255], { s: -100 }); assert.ok(Math.abs(g[0] - g[1]) <= 1 && Math.abs(g[1] - g[2]) <= 1);
    const v = wendeAn([200, 100, 50, 255], { s: 100 }); assert.ok(v[0] - v[2] > 150);
});
test('Wärme: warm mehr Rot und weniger Blau, kalt umgekehrt; Alpha bleibt', () => {
    const w = wendeAn([100, 100, 100, 77], { w: 100 }); assert.ok(w[0] > 100 && w[2] < 100 && w[3] === 77);
    const k = wendeAn([100, 100, 100, 255], { w: -100 }); assert.ok(k[0] < 100 && k[2] > 100);
});
test('Werte bleiben im Bereich 0 bis 255', () => {
    const d = wendeAn([250, 5, 128, 255], { h: 100, k: 100, s: 100, w: 100 }); d.slice(0, 3).forEach((v) => assert.ok(v >= 0 && v <= 255));
});
