import test from 'node:test';
import assert from 'node:assert/strict';
import { baueExif, setzeExif, felderAusMeta } from '../../tools/studio/mod/exifschreiben.js';
import { liesMeta } from '../../tools/studio/mod/meta.js';

const jpeg = (mit) => { const a = [0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xda, 0, 2, 9, 9, 0xff, 0xd9]; return new Uint8Array(a); };
const feld = (m) => Object.fromEntries(m.felder.map((x) => [x.id, x.wert]));

test('Schreiben und wieder Lesen: Texte, Zeit, Belichtung, Ort', () => {
    const f = { beschreibung: 'Ein Test', kuenstler: 'Heinz', copyright: '© 2026', make: 'Pixel', model: 'Pixel 9 Pro', software: 'Heinz UI', datum: '2026:12:03 10:15:00', lens: 'Main', belichtung: 1 / 250, blende: 1.8, iso: 400, brennweite: 6.9, lat: 47.725, lon: -10.3 };
    const out = setzeExif(jpeg(), baueExif(f)), m = liesMeta(out), g = feld(m);
    assert.equal(g.make, 'Pixel'); assert.equal(g.model, 'Pixel 9 Pro'); assert.equal(g.software, 'Heinz UI'); assert.equal(g.datum, '2026:12:03 10:15:00');
    assert.equal(g.belichtung, '1/250 s'); assert.equal(g.blende, 'f/1.8'); assert.equal(g.iso, 400); assert.equal(g.brennweite, '6.9 mm'); assert.equal(g.lens, 'Main');
    assert.ok(Math.abs(m.ort.lat - 47.725) < 1e-5 && Math.abs(m.ort.lon + 10.3) < 1e-5, JSON.stringify(m.ort));
    assert.equal(out[0], 0xff); assert.equal(out[1], 0xd8); assert.equal(out[out.length - 2], 0xff); assert.equal(out[out.length - 1], 0xd9);
});
test('Ohne Felder kein Block; ohne Ort keine GPS-Daten; Ausrichtung wird nie geschrieben', () => {
    assert.equal(baueExif({}), null);
    const m = liesMeta(setzeExif(jpeg(), baueExif({ make: 'X' })));
    assert.equal(m.ort, null); assert.equal(m.orientierung, null);
});
test('Ein vorhandener Exif-Block wird ersetzt, nicht verdoppelt', () => {
    const a = setzeExif(jpeg(), baueExif({ make: 'Alt' })), b = setzeExif(a, baueExif({ make: 'Neu' }));
    assert.equal(feld(liesMeta(b)).make, 'Neu');
    let n = 0; for (let i = 0; i + 5 < b.length; i++) if (b[i] === 0xff && b[i + 1] === 0xe1 && b[i + 4] === 0x45) n++;
    assert.equal(n, 1);
});
test('felderAusMeta: Ort nur auf Wunsch', () => {
    const m = { felder: [{ id: 'make', wert: 'P' }, { id: 'iso', wert: 100 }, { id: 'datum', wert: 'd' }], ort: { lat: 1, lon: 2 }, roh: { belichtung: 0.01 } };
    assert.deepEqual(felderAusMeta(m, false), { make: 'P', datum: 'd', belichtung: 0.01, iso: 100 });
    assert.equal(felderAusMeta(m, true).lat, 1);
});
