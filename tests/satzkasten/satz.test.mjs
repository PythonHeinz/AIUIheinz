import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, MODI, berechneLayout, ditherePixels } from '../../tools/satzkasten/mod/satz.js';
import { svgAusLayout, pdfAusBild } from '../../tools/satzkasten/mod/export.js';

const voll = { titel: 'Der lange Weg', untertitel: 'Ein Versuch', text: 'Wort für Wort und Zeile für Zeile. '.repeat(30) };

test('Preset-Maße', () => {
    assert.deepEqual(Object.keys(PRESETS), ['boox', 'cover', 'picco']);
    for (const [id, [b, h]] of Object.entries({ boox: [1404, 1872], cover: [1600, 2560], picco: [480, 800] })) {
        const l = berechneLayout({ preset: id, ...voll });
        assert.deepEqual([l.b, l.h], [b, h]);
    }
    assert.equal(berechneLayout({ preset: 'gibtsnicht' }).preset, 'boox');
});

test('xy wirkt und ist deterministisch', () => {
    const l = (x, y) => berechneLayout({ preset: 'boox', xy: { x, y }, ...voll });
    assert.deepEqual(l(0.5, 0.5), l(0.5, 0.5));
    assert.ok(l(1, 0).schrift.titel > l(0, 0).schrift.titel);
    assert.ok(l(1, 0).rand < l(0, 0).rand);
    assert.ok(l(1, 0).zeilenabstand < l(0, 0).zeilenabstand);
    assert.equal(l(0, 0).familie, 'serif');
    assert.equal(l(0, 1).familie, 'sans');
    assert.equal(l(1, 0).kontrast.band, true);
    assert.equal(l(0, 0).kontrast.band, false);
    assert.equal(l(0, 1).spalten, 2);
});

test('nichts läuft über den Rand, Überhang wird gezählt, kaputte Eingaben ergeben keine NaN', () => {
    for (const preset of Object.keys(PRESETS)) for (const x of [0, 1]) for (const y of [0, 1]) for (const spalten of [0, 3]) {
        const l = berechneLayout({ preset, xy: { x, y }, spalten, titel: 'Donaudampfschifffahrtsgesellschaftskapitän', text: 'lang '.repeat(3000), motiv: { b: 800, h: 100 } });
        assert.ok(l.zuviel > 0);
        for (const e of l.elemente) {
            assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y));
            assert.ok(e.x >= 0 && e.x < l.b && e.y >= 0 && e.y <= l.h, JSON.stringify(e));
        }
    }
    const l = berechneLayout({ xy: { x: NaN, y: 'a' }, spalten: -4 });
    assert.ok(Number.isFinite(l.schrift.titel) && l.spalten === 1 && l.elemente.length === 0);
});

test('ditherePixels: Werte, keine Änderung der Eingabe', () => {
    const w = 16, h = 16, data = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) data.set([i, i, i, i % 7 ? 255 : 0], i * 4);
    const vorher = Array.from(data);
    for (const modus of MODI) {
        const d = ditherePixels({ width: w, height: h, data }, { modus });
        assert.equal(d.data.length, data.length);
        const werte = new Set();
        for (let i = 0; i < d.data.length; i += 4) werte.add(d.data[i]);
        if (modus === 'gray4') assert.ok([...werte].every((v) => [0, 85, 170, 255].includes(v)));
        if (modus === 'bayer4' || modus === 'floyd') assert.ok([...werte].every((v) => v === 0 || v === 255));
        assert.deepEqual(Array.from(data), vorher);
    }
    const mitte = new Uint8ClampedArray(64 * 64 * 4).fill(128);
    for (let i = 3; i < mitte.length; i += 4) mitte[i] = 255;
    for (const modus of ['bayer4', 'floyd']) {
        const d = ditherePixels({ width: 64, height: 64, data: mitte }, { modus }).data;
        let weiss = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i]) weiss++;
        assert.ok(Math.abs(weiss / 4096 - 0.5) < 0.05, modus + ' ' + weiss);
    }
});

test('SVG maskiert Sonderzeichen, PDF hat stimmende Sprungtabelle', () => {
    const s = svgAusLayout(berechneLayout({ titel: '<b> & "x"' }));
    assert.ok(s.includes('&lt;b&gt;') && !s.includes('<b>'));
    const pdf = Buffer.from(pdfAusBild({ breite: 2, hoehe: 1, daten: new Uint8Array([1, 2, 3]), grau: true, mmB: 100, mmH: 50 })).toString('latin1');
    assert.ok(pdf.startsWith('%PDF-1.4') && pdf.endsWith('%%EOF\n'));
    const start = Number(pdf.match(/startxref\n(\d+)/)[1]);
    assert.ok(pdf.slice(start).startsWith('xref'));
    [...pdf.slice(start).matchAll(/(\d{10}) 00000 n/g)].forEach((m, i) => assert.ok(pdf.slice(Number(m[1])).startsWith((i + 1) + ' 0 obj')));
});
