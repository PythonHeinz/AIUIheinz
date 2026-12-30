/* tools/satzkasten/mod/satz.js – Layout und Dithering, rein (kein DOM), mit Node testbar.
 * Gleiche Eingabe, gleiches Ergebnis. `messen(text, {size, weight, familie})` kommt von der Seite (Canvas); ohne Angabe wird die Breite geschätzt. */

export const PRESETS = {
    boox: { b: 1404, h: 1872, mmB: 157, mmH: 209.3, grund: 0.026, titel: [1.8, 1.8], motiv: 0.36 },
    cover: { b: 1600, h: 2560, mmB: 135, mmH: 216, grund: 0.028, titel: [2.6, 2.6], motiv: 0.46 },
    picco: { b: 480, h: 800, mmB: 57, mmH: 95, grund: 0.042, titel: [1.6, 1.2], motiv: 0.3 },
};
export const MODI = ['none', 'gray4', 'bayer4', 'floyd'];

const klemme = (v, d) => (Number.isFinite(Number(v)) ? Math.min(1, Math.max(0, Number(v))) : d);

export function schaetzen(text, f) {
    let w = 0;
    for (const c of String(text)) w += c === ' ' ? 0.27 : 'ijlI.,:;!\'|'.includes(c) ? 0.28 : 'mwMW'.includes(c) ? 0.86 : c !== c.toLowerCase() ? 0.67 : 0.52;
    return w * f.size * (f.weight >= 600 ? 1.07 : 1);
}

/* Gieriger Umbruch; ein Wort, das allein nicht passt, wird zeichenweise geteilt. */
function umbrechen(text, breite, font, messen, einzug) {
    const zeilen = [];
    let z = '';
    const platz = () => breite - (zeilen.length ? 0 : einzug);
    for (let wort of String(text).split(/\s+/).filter(Boolean)) {
        const probe = z ? z + ' ' + wort : wort;
        if (messen(probe, font) <= platz()) { z = probe; continue; }
        if (z) { zeilen.push(z); z = ''; }
        while (wort.length > 1 && messen(wort, font) > platz()) {
            let n = wort.length - 1;
            while (n > 1 && messen(wort.slice(0, n), font) > platz()) n--;
            zeilen.push(wort.slice(0, n)); wort = wort.slice(n);
        }
        z = wort;
    }
    if (z) zeilen.push(z);
    return zeilen;
}

const grauwert = (n) => '#' + Math.round(n).toString(16).padStart(2, '0').repeat(3);

export function berechneLayout({ preset = 'boox', xy, titel = '', untertitel = '', text = '', spalten = 0, motiv = null, messen = schaetzen } = {}) {
    const id = PRESETS[preset] ? preset : 'boox', p = PRESETS[id], b = p.b, h = p.h;
    const x = klemme(xy && xy.x, 0.5), y = klemme(xy && xy.y, 0.5);
    const modern = y >= 0.5, familie = modern ? 'sans' : 'serif';
    const grund = Math.round(b * p.grund);
    const rand = Math.round(b * (0.11 - 0.055 * x));
    const innen = b - 2 * rand;
    const zab = 1.56 - 0.26 * x;                                   // Zeilenabstand (Faktor)
    const tinte = '#000000', papier = '#ffffff', grau = grauwert(112 * (1 - x));
    const band = x >= 0.75 && !!String(titel).trim();              // dramatisch: Titel weiß auf schwarzem Band
    const elemente = [];
    const anker = modern ? 'start' : 'middle';
    const ax = modern ? rand : Math.round(b / 2);
    const schrift = (size, weight) => ({ size, weight, familie });
    const schreibe = (t, tx, ty, f, farbe, wie) => elemente.push({ typ: 'text', text: t, x: tx, y: Math.round(ty), size: f.size, weight: f.weight, familie, anker: wie, farbe });
    let oben = rand + (id === 'cover' ? Math.round(h * 0.05 * (1 - x)) : 0);

    // Titel: verkleinern, bis das längste Wort passt und der Block höchstens 40 % der Höhe braucht
    const gross = y >= 0.75;
    const wortlaut = gross ? String(titel).toLocaleUpperCase('de-DE') : String(titel);
    const tf = schrift(Math.round(grund * (p.titel[0] + p.titel[1] * x)), modern ? Math.round(5 + 4 * x) * 100 : Math.round(4 + 3 * x) * 100);
    const woerter = wortlaut.split(/\s+/).filter(Boolean);
    let tz = umbrechen(wortlaut, innen, tf, messen, 0);
    while (tf.size > grund && (woerter.some((w) => messen(w, tf) > innen) || tz.length * tf.size * 1.12 > h * 0.4)) {
        tf.size -= Math.max(1, Math.round(tf.size * 0.05));
        tz = umbrechen(wortlaut, innen, tf, messen, 0);
    }
    if (tz.length) {
        const th = tz.length * tf.size * 1.12;
        if (band) {
            elemente.push({ typ: 'rect', x: 0, y: 0, b, h: Math.round(oben + th + grund), farbe: tinte });
        } else if (modern) {
            const dick = Math.max(2, Math.round(grund * (0.2 + 0.6 * x)));
            elemente.push({ typ: 'rect', x: rand, y: oben, b: Math.round(innen * (0.18 + 0.5 * x)), h: dick, farbe: tinte });
            oben += dick + Math.round(grund * 0.6);
        }
        tz.forEach((z, i) => schreibe(z, ax, oben + tf.size * (0.88 + 1.12 * i), tf, band ? papier : tinte, anker));
        oben += th + grund * (band ? 2 : 0.7);
        if (!modern && !band) {
            const breit = Math.round(innen * 0.3);
            elemente.push({ typ: 'rect', x: Math.round((b - breit) / 2), y: Math.round(oben), b: breit, h: Math.max(1, Math.round(grund * 0.08)), farbe: tinte });
            oben += grund * 0.8;
        }
    }

    const uf = schrift(Math.round(grund * (1.22 + 0.28 * x)), 400);
    const uz = umbrechen(untertitel, innen, uf, messen, 0);
    uz.forEach((z, i) => schreibe(z, ax, oben + uf.size * (0.9 + 1.25 * i), uf, grau, anker));
    if (uz.length) oben += uz.length * uf.size * 1.25 + grund;

    if (motiv && motiv.b > 0 && motiv.h > 0) {
        const mh = Math.max(0, Math.min(h * p.motiv, h - rand - oben, innen * motiv.h / motiv.b));
        const mb = mh * motiv.b / motiv.h;
        if (mh >= 1) {
            elemente.push({ typ: 'motiv', x: Math.round((b - mb) / 2), y: Math.round(oben), b: Math.round(mb), h: Math.round(mh) });
            oben += mh + grund * 1.2;
        }
    }

    // Fließtext in Spalten; was nicht passt, wird gezählt
    let n = Math.floor(Number(spalten)) || (id === 'boox' && modern ? 2 : 1);
    n = Math.min(3, Math.max(1, n));
    const sab = Math.round(grund * (1.8 - 0.6 * x));
    while (n > 1 && (innen - sab * (n - 1)) / n < grund * 8) n--;
    const sb = (innen - sab * (n - 1)) / n;
    const ff = schrift(grund, 400), zh = grund * zab;
    const proSpalte = Math.max(0, Math.floor((h - rand - oben) / zh));
    let spalte = 0, zeile = 0, zuviel = 0;
    String(text).split(/\n+/).map((a) => a.trim()).filter(Boolean).forEach((absatz, nr) => {
        const einzug = !modern && nr ? Math.round(grund * 1.4) : 0;
        if (modern && nr && zeile > 0 && zeile < proSpalte) zeile += 0.5;
        umbrechen(absatz, sb, ff, messen, einzug).forEach((z, i) => {
            if (zeile + 1 > proSpalte) { spalte++; zeile = 0; }
            if (spalte >= n || !proSpalte) { zuviel++; return; }
            schreibe(z, Math.round(rand + spalte * (sb + sab) + (i ? 0 : einzug)), oben + zeile * zh + grund * 0.9, ff, tinte, 'start');
            zeile++;
        });
    });

    return {
        preset: id, b, h, mmB: p.mmB, mmH: p.mmH, rand, spalten: n, spaltenabstand: sab, familie, ausrichtung: anker, zuviel,
        schrift: { titel: tf.size, untertitel: uf.size, text: grund }, zeilenabstand: Math.round(zab * 100) / 100,
        kontrast: { tinte, papier, grau, band }, elemente,
    };
}

/* Gibt neue Pixel zurück ({width, height, data}), die Eingabe bleibt unverändert. Durchsichtiges zählt als Papier (weiß). */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function ditherePixels(imageData, { modus = 'none' } = {}) {
    const { width: w, height: h, data } = imageData, out = new Uint8ClampedArray(data);
    const bild = { width: w, height: h, data: out };
    if (!MODI.includes(modus) || modus === 'none') return bild;
    const grau = new Float32Array(w * h);
    for (let i = 0; i < grau.length; i++) {
        const j = i * 4, a = data[j + 3] / 255;
        grau[i] = (0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2]) * a + 255 * (1 - a);
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, v = grau[i];
        let q;
        if (modus === 'gray4') q = Math.round(v / 85) * 85;
        else if (modus === 'bayer4') q = v > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) * 255 / 16 ? 255 : 0;
        else {
            q = v >= 128 ? 255 : 0;
            const f = v - q;
            if (x + 1 < w) grau[i + 1] += f * 7 / 16;
            if (y + 1 < h) {
                if (x) grau[i + w - 1] += f * 3 / 16;
                grau[i + w] += f * 5 / 16;
                if (x + 1 < w) grau[i + w + 1] += f / 16;
            }
        }
        const j = i * 4;
        out[j] = out[j + 1] = out[j + 2] = q; out[j + 3] = 255;
    }
    return bild;
}
