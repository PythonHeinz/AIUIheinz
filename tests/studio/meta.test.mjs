import test from 'node:test';
import assert from 'node:assert/strict';
import { liesMeta, metaJson, metaCsv } from '../../tools/studio/mod/meta.js';

// kleiner EXIF-Block (little endian): IFD0 bei 8 { Make, Model, Orientation, ExifIFD, GPS }, ExifIFD bei 100 { DateTimeOriginal, ExposureTime, FNumber, ISO }, GPS bei 200 { N, 47°43'30", E, 10°18'0" }; Daten ab 300
function jpegMitExif() {
    const t = new Uint8Array(600), dv = new DataView(t.buffer); let frei = 300;
    t.set([0x49, 0x49, 0x2a, 0, 8, 0, 0, 0]);
    const asc = (s) => { const o = frei; for (let i = 0; i < s.length; i++) t[o + i] = s.charCodeAt(i); frei += s.length + 1; return [s.length + 1, o]; };
    const rat = (liste) => { const o = frei; liste.forEach(([n, d], i) => { dv.setUint32(o + i * 8, n, true); dv.setUint32(o + i * 8 + 4, d, true); }); frei += liste.length * 8; return o; };
    const ent = (o, tag, typ, n, val) => { dv.setUint16(o, tag, true); dv.setUint16(o + 2, typ, true); dv.setUint32(o + 4, n, true); dv.setUint32(o + 8, val, true); };
    const mk = asc('Pixel'), md = asc('Pixel 9 Pro'), dt = asc('2026:12:03 10:15:00');
    dv.setUint16(8, 5, true); ent(10, 0x010f, 2, mk[0], mk[1]); ent(22, 0x0110, 2, md[0], md[1]); ent(34, 0x0112, 3, 1, 6); ent(46, 0x8769, 4, 1, 100); ent(58, 0x8825, 4, 1, 200);
    dv.setUint16(100, 4, true); ent(102, 0x9003, 2, dt[0], dt[1]); ent(114, 0x829a, 5, 1, rat([[1, 250]])); ent(126, 0x829d, 5, 1, rat([[18, 10]])); ent(138, 0x8827, 3, 1, 400);
    dv.setUint16(200, 4, true); ent(202, 1, 2, 2, 0x4e); ent(214, 2, 5, 3, rat([[47, 1], [43, 1], [30, 1]])); ent(226, 3, 2, 2, 0x45); ent(238, 4, 5, 3, rat([[10, 1], [18, 1], [0, 1]]));
    const len = t.length + 8, b = new Uint8Array(4 + 2 + len + 2);
    b.set([0xff, 0xd8, 0xff, 0xe1, (len >> 8) & 255, len & 255, 0x45, 0x78, 0x69, 0x66, 0, 0]); b.set(t, 12); b.set([0xff, 0xd9], 12 + t.length);
    return b;
}
test('EXIF-Felder, Ort und Ausrichtung werden gelesen', () => {
    const m = liesMeta(jpegMitExif()), f = Object.fromEntries(m.felder.map((x) => [x.id, x.wert]));
    assert.equal(f.make, 'Pixel'); assert.equal(f.model, 'Pixel 9 Pro');
    assert.equal(m.orientierung, 6);
    assert.equal(f.datum, '2026:12:03 10:15:00'); assert.equal(f.belichtung, '1/250 s'); assert.equal(f.blende, 'f/1.8'); assert.equal(f.iso, 400);
    assert.ok(m.ort && Math.abs(m.ort.lat - 47.725) < 1e-6 && Math.abs(m.ort.lon - 10.3) < 1e-6, JSON.stringify(m.ort));
});
test('Datei ohne Metadaten: leer, kein Fehler', () => {
    const m = liesMeta(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]));
    assert.deepEqual(m, { felder: [], ort: null, profil: null, orientierung: null, roh: {} });
    assert.deepEqual(liesMeta(new Uint8Array(10)).felder, []);
});
test('PNG: Farbprofil aus sRGB- und iCCP-Block', () => {
    const chunk = (tp, d) => { const n = d.length, c = new Uint8Array(12 + n); c.set([(n >>> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255]); for (let i = 0; i < 4; i++) c[4 + i] = tp.charCodeAt(i); c.set(d, 8); return c; };
    const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], ihdr = chunk('IHDR', new Uint8Array(13)), srgb = chunk('sRGB', new Uint8Array([0]));
    const icc = chunk('iCCP', new Uint8Array([...'Display P3'].map((c) => c.charCodeAt(0)).concat([0, 0, 1, 2])));
    const mk = (...c) => { const a = [...sig]; c.forEach((x) => a.push(...x)); return new Uint8Array(a); };
    assert.equal(liesMeta(mk(ihdr, srgb)).profil, 'sRGB');
    assert.equal(liesMeta(mk(ihdr, icc)).profil, 'Display P3');
});
test('Ausgabe JSON und CSV', () => {
    const m = { felder: [{ id: 'make', wert: 'Pixel' }, { id: 'model', wert: 'a,b' }], ort: null, profil: 'sRGB', orientierung: null };
    assert.equal(JSON.parse(metaJson(m, 'x.jpg')).felder.make, 'Pixel');
    assert.equal(metaCsv(m, 'x.jpg'), 'file,field,value\r\nx.jpg,profile,sRGB\r\nx.jpg,make,Pixel\r\nx.jpg,model,"a,b"\r\n');
});
