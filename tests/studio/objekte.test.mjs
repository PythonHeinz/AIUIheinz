import test from 'node:test';
import assert from 'node:assert/strict';
import { neuesDokument, neuesObjekt, bbox, trifft, verschiebe, setzeBox, kopie, mitCrop, cropAendern } from '../../tools/studio/mod/objekte.js';
import { neuerVerlauf } from '../../tools/studio/mod/verlauf.js';

const nahe = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' ≈ ' + b);

test('Dokument: neue Objekte bekommen fortlaufende ids und liegen oben', () => {
    const d = neuesDokument('b1', 400, 300);
    const a = neuesObjekt(d, 'rect', { x: 10, y: 10, w: 50, h: 40 }), b = neuesObjekt(d, 'text', { x: 5, y: 5, w: 80, h: 30 });
    assert.deepEqual([a.id, b.id], [1, 2]);
    assert.equal(d.objekte[1], b);
    assert.deepEqual(d.crop, { x: 0, y: 0, w: 400, h: 300 });
});

test('bbox und Treffer: Rechteck leer trifft nur den Rand, gefüllt auch innen', () => {
    const d = neuesDokument('b', 400, 300), r = neuesObjekt(d, 'rect', { x: 100, y: 100, w: 100, h: 60, sw: 6 });
    assert.deepEqual(bbox(r), { x: 100, y: 100, w: 100, h: 60 });
    assert.equal(trifft(r, 150, 130, 0), false, 'innen leer');
    assert.equal(trifft(r, 100, 130, 0), true, 'Rand');
    assert.equal(trifft(r, 250, 130, 0), false, 'außerhalb');
    assert.equal(trifft(r, 250, 130, 60), true, 'mit Toleranz');
    r.fill = '#fff'; assert.equal(trifft(r, 150, 130, 0), true, 'gefüllt');
});

test('Treffer: Ellipse, Linie, Pfad, Text; negative Breite wird normalisiert', () => {
    const d = neuesDokument('b', 400, 300);
    const e = neuesObjekt(d, 'ellipse', { x: 200, y: 100, w: -100, h: -60, sw: 4, fill: '#000' });   // von unten rechts aufgezogen
    assert.deepEqual(bbox(e), { x: 100, y: 40, w: 100, h: 60 });
    assert.equal(trifft(e, 150, 70, 0), true); assert.equal(trifft(e, 102, 42, 0), false, 'Ecke der Box liegt außerhalb der Ellipse');
    const l = neuesObjekt(d, 'line', { x1: 0, y1: 0, x2: 100, y2: 0, sw: 10 });
    assert.equal(trifft(l, 50, 4, 0), true); assert.equal(trifft(l, 50, 20, 0), false);
    const p = neuesObjekt(d, 'path', { pts: [[0, 0], [10, 10], [20, 0]], sw: 8 });
    assert.equal(trifft(p, 10, 12, 0), true); assert.equal(trifft(p, 10, 40, 0), false);
    const t = neuesObjekt(d, 'text', { x: 10, y: 10, w: 100, h: 40 });
    assert.equal(trifft(t, 50, 30, 0), true); assert.equal(trifft(t, 150, 30, 0), false);
});

test('verschiebe und setzeBox für alle Typen', () => {
    const d = neuesDokument('b', 1000, 1000);
    const r = neuesObjekt(d, 'rect', { x: 0, y: 0, w: 10, h: 10 }); verschiebe(r, 5, 7); assert.deepEqual([r.x, r.y], [5, 7]);
    const l = neuesObjekt(d, 'arrow', { x1: 0, y1: 0, x2: 100, y2: 50 }); setzeBox(l, { x: 10, y: 10, w: 200, h: 100 });
    assert.deepEqual([l.x1, l.y1, l.x2, l.y2], [10, 10, 210, 110]);
    const p = neuesObjekt(d, 'path', { pts: [[0, 0], [10, 10]] }); setzeBox(p, { x: 100, y: 100, w: 40, h: 20 });
    assert.deepEqual(p.pts, [[100, 100], [140, 120]]);
    const t = neuesObjekt(d, 'text', { x: 0, y: 0, w: 100, h: 50, size: 40 }); setzeBox(t, { x: 20, y: 30, w: 200, h: 100 });
    assert.equal(t.size, 80); assert.deepEqual([t.x, t.y, t.w, t.h], [20, 30, 200, 100]);
    const k = kopie(d, r); assert.notEqual(k.id, r.id); assert.deepEqual([k.x, k.y], [r.x + 24, r.y + 24]);
});

test('mitCrop: größter zentrierter Rahmen des Seitenverhältnisses', () => {
    const c = mitCrop({ x: 0, y: 0, w: 400, h: 300 }, 400, 300, 1);
    assert.deepEqual(c, { x: 50, y: 0, w: 300, h: 300 });
    const w = mitCrop({ x: 0, y: 0, w: 400, h: 300 }, 400, 300, 16 / 9); nahe(w.w, 400); nahe(w.h, 225); nahe(w.y, 37.5);
    assert.deepEqual(mitCrop({ x: 10, y: 20, w: 100, h: 50 }, 400, 300, null), { x: 10, y: 20, w: 100, h: 50 });
});

test('cropAendern: frei, Verschieben bleibt im Bild, Mindestgröße', () => {
    const c0 = { x: 100, y: 100, w: 200, h: 100 };
    assert.deepEqual(cropAendern(c0, 'br', 50, 20, 800, 600, null), { x: 100, y: 100, w: 250, h: 120 });
    assert.deepEqual(cropAendern(c0, 'tl', -500, -500, 800, 600, null), { x: 0, y: 0, w: 300, h: 200 }, 'nicht über den Bildrand');
    assert.deepEqual(cropAendern(c0, 'move', 9999, 9999, 800, 600, null), { x: 600, y: 500, w: 200, h: 100 });
    const k = cropAendern(c0, 'r', -9999, 0, 800, 600, null); assert.equal(k.w, 16, 'Mindestbreite');
});

test('cropAendern: festes Seitenverhältnis bleibt erhalten und im Bild', () => {
    const c0 = { x: 100, y: 100, w: 200, h: 200 };
    for (const g of ['tl', 'tr', 'br', 'bl', 't', 'b', 'l', 'r']) {
        for (const [dx, dy] of [[40, 10], [-60, -30], [500, 500], [-500, -500]]) {
            const c = cropAendern(c0, g, dx, dy, 800, 600, 1);
            nahe(c.w / c.h, 1, 1e-6); assert.ok(c.x >= -1e-6 && c.y >= -1e-6 && c.x + c.w <= 800 + 1e-6 && c.y + c.h <= 600 + 1e-6, g + ' ' + dx + ',' + dy + ' ' + JSON.stringify(c));
        }
    }
    const c = cropAendern({ x: 100, y: 100, w: 160, h: 90 }, 'br', 80, 0, 800, 600, 16 / 9); nahe(c.w, 240); nahe(c.h, 135); nahe(c.x, 100); nahe(c.y, 100);
});

test('Verlauf: rückgängig, wiederholen, Zweig abschneiden, Grenze', () => {
    const d = neuesDokument('b', 100, 100), v = neuerVerlauf(d, 3);
    assert.equal(v.kannUndo(), false);
    neuesObjekt(d, 'rect', { x: 1, y: 1, w: 5, h: 5 }); v.push(d);
    neuesObjekt(d, 'rect', { x: 2, y: 2, w: 5, h: 5 }); v.push(d);
    assert.equal(v.stand().objekte.length, 2);
    const z = v.undo(); assert.equal(z.objekte.length, 1); assert.equal(v.kannRedo(), true);
    assert.equal(v.redo().objekte.length, 2);
    v.undo(); const e = v.stand(); e.objekte.push({ id: 99 }); v.push(e);
    assert.equal(v.kannRedo(), false, 'neue Aktion verwirft den Wiederholen-Zweig');
    for (let i = 0; i < 5; i++) { e.objekte.push({ id: 100 + i }); v.push(e); }
    let n = 0; while (v.undo()) n++; assert.equal(n, 2, 'höchstens max Stände');
    const s = v.stand(); s.objekte.length = 0; assert.notEqual(v.stand().objekte.length, 0, 'stand() gibt eine Kopie');
});
