import test from 'node:test';
import assert from 'node:assert/strict';
import { dreheDok, spiegleDok, quellGroesse, lageVon, punkt } from '../../tools/studio/mod/lage.js';
import { neuesDokument } from '../../tools/studio/mod/objekte.js';

const dok = () => { const d = neuesDokument('x', 400, 200); d.crop = { x: 10, y: 20, w: 100, h: 50 }; d.objekte = [{ id: 1, typ: 'rect', x: 0, y: 0, w: 40, h: 20 }, { id: 2, typ: 'line', x1: 0, y1: 0, x2: 100, y2: 50 }, { id: 3, typ: 'path', pts: [[5, 5], [10, 20]] }, { id: 4, typ: 'text', x: 100, y: 100, w: 60, h: 20, text: 'a' }]; return d; };
const nah = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ≠ ' + b);

test('90° rechts: Maße tauschen, Zuschnitt und Objekte wandern mit', () => {
    const d = dreheDok(dok(), true);
    assert.deepEqual([d.w, d.h], [200, 400]);
    assert.deepEqual(d.crop, { x: 130, y: 10, w: 50, h: 100 });   // (x,y)->(h-y, x), h=200
    assert.deepEqual([d.objekte[0].x, d.objekte[0].y, d.objekte[0].w, d.objekte[0].h], [180, 0, 20, 40]);
    assert.deepEqual([d.objekte[1].x1, d.objekte[1].y1, d.objekte[1].x2, d.objekte[1].y2], [200, 0, 150, 100]);
    assert.deepEqual(d.objekte[2].pts, [[195, 5], [180, 10]]);
    const t = d.objekte[3]; assert.deepEqual([t.w, t.h], [60, 20]);   // Text bleibt aufrecht, die Mitte wandert: (130,110) -> (90,130)
    nah(t.x + 30, 90); nah(t.y + 10, 130);
    assert.deepEqual(quellGroesse(d), { w: 400, h: 200 });
});
test('Vier Drehungen ergeben wieder das Ausgangsdokument', () => {
    const a = dok(), d = dok(); for (let i = 0; i < 4; i++) dreheDok(d, true);
    assert.deepEqual(d.crop, a.crop); assert.deepEqual(d.objekte[0], a.objekte[0]); assert.deepEqual(d.objekte[2].pts, a.objekte[2].pts);
    assert.deepEqual(lageVon(d).map(Math.abs), [1, 0, 0, 1, 0, 0].map(Math.abs));
    const l = dok(); dreheDok(l, false); dreheDok(l, true); assert.deepEqual(l.crop, a.crop);
});
test('Spiegeln: zweimal ist die Identität; Maße bleiben', () => {
    const a = dok(), d = dok(); spiegleDok(d, true);
    assert.deepEqual([d.w, d.h], [400, 200]); assert.deepEqual(d.crop, { x: 290, y: 20, w: 100, h: 50 });
    spiegleDok(d, true); assert.deepEqual(d.crop, a.crop);
    spiegleDok(d, false); spiegleDok(d, false); assert.deepEqual(d.crop, a.crop);
});
test('Lage bildet Quellpunkte in den Dokumentraum ab', () => {
    const d = dreheDok(dok(), true);   // Quellpunkt oben links (0,0) liegt jetzt oben rechts: (200, 0)
    assert.deepEqual(punkt(lageVon(d), 0, 0), [200, 0]);
    assert.deepEqual(punkt(lageVon(d), 400, 200), [0, 400]);
});
