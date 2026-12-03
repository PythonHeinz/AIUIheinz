import test from 'node:test';
import assert from 'node:assert/strict';
import { erkenneFormat, zielGroesse, exportName, mb, speicherMB } from '../../tools/studio/mod/formate.js';

const bytes = (...a) => Uint8Array.from(a);
const text = (s) => Uint8Array.from(Buffer.from(s, 'latin1'));

test('erkenneFormat: Magic Bytes, nicht die Endung', () => {
    assert.equal(erkenneFormat(bytes(0xFF, 0xD8, 0xFF, 0xE0)).id, 'jpeg');
    assert.equal(erkenneFormat(bytes(0x89, 0x50, 0x4E, 0x47, 13, 10, 26, 10)).id, 'png');
    assert.equal(erkenneFormat(text('GIF89a....')).id, 'gif');
    assert.equal(erkenneFormat(text('RIFF\0\0\0\0WEBPVP8 ')).id, 'webp');
    assert.equal(erkenneFormat(text('BM' + 'x'.repeat(20))).id, 'bmp');
    assert.equal(erkenneFormat(text('\0\0\0\x18ftypavif\0\0\0\0')).id, 'avif');
    assert.equal(erkenneFormat(text('\0\0\0\x18ftypheic\0\0\0\0')).id, 'heic');
    assert.equal(erkenneFormat(bytes(0x49, 0x49, 0x2A, 0, 8, 0, 0, 0)).id, 'tiff');
    assert.equal(erkenneFormat(text('<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg"></svg>')).id, 'svg');
    assert.equal(erkenneFormat(text('just a text file')).id, 'unbekannt');
    assert.equal(erkenneFormat(new Uint8Array(0)).id, 'unbekannt');
    assert.equal(erkenneFormat(bytes(0xFF, 0xD8, 0xFF)).mime, 'image/jpeg');
});

test('zielGroesse: Original, lange Seite, Prozent, Megapixelgrenze', () => {
    assert.deepEqual(zielGroesse(4000, 3000, { modus: 'original' }, 24), { w: 4000, h: 3000, begrenzt: false });
    assert.deepEqual(zielGroesse(4000, 3000, { modus: 'langkante', wert: 1000 }, 24), { w: 1000, h: 750, begrenzt: false });
    assert.deepEqual(zielGroesse(3000, 4000, { modus: 'langkante', wert: 1000 }, 24), { w: 750, h: 1000, begrenzt: false });
    assert.deepEqual(zielGroesse(4000, 3000, { modus: 'prozent', wert: 50 }, 24), { w: 2000, h: 1500, begrenzt: false });
    const g = zielGroesse(8000, 6000, { modus: 'original' }, 24);   // 48 MP, Grenze 24 MP
    assert.equal(g.begrenzt, true);
    assert.ok(g.w * g.h <= 24e6 && g.w * g.h > 23e6, 'Seitenverhältnis bleibt, Fläche unter der Grenze');
    assert.ok(Math.abs(g.w / g.h - 8000 / 6000) < 0.01);
    assert.deepEqual(zielGroesse(100, 50, { modus: 'langkante', wert: 0 }, 24), { w: 100, h: 50, begrenzt: false }, 'ungültiger Wert: Originalgröße');
    assert.equal(zielGroesse(1, 1, { modus: 'prozent', wert: 1 }, 24).w, 1, 'nie unter 1 Pixel');
});

test('exportName: Endung des Zielformats, keine Pfadzeichen', () => {
    assert.equal(exportName('IMG_001.HEIC', 'jpeg', 800, 600), 'IMG_001_800x600.jpg');
    assert.equal(exportName('a/b\\c:d.png', 'webp', 10, 5), 'a_b_c_d_10x5.webp');
    assert.equal(exportName('', 'png'), 'image.png');
    assert.equal(exportName('x.tar.gz', 'png', 0, 0), 'x.tar.png');
});

test('mb und speicherMB', () => {
    assert.equal(mb(1048576), '1.0');
    assert.equal(mb(0), '0.00');
    assert.equal(speicherMB(4000, 3000), 46);
});
