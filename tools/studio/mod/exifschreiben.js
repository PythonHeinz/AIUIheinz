/* tools/studio/mod/exifschreiben.js – EXIF-Block für einen exportierten JPEG schreiben (der Export zeichnet neu und entfernt zunächst alles; hier kommt nur hinein, was der Nutzer will).
 * Nur JPEG. Die Ausrichtung wird nie geschrieben (die Pixel stehen schon aufrecht). Kein DOM, kein Netz.
 *   felderAusMeta(meta, mitOrt) -> f        aus dem Ergebnis von liesMeta (mod/meta.js): die schreibbaren Felder, Ort nur mit mitOrt
 *   baueExif(f) -> Uint8Array | null        kompletter APP1-Block (FF E1 …); null, wenn nichts zu schreiben ist
 *   setzeExif(jpeg: Uint8Array, app1) -> Uint8Array      fügt den Block hinter SOI ein (ein vorhandener Exif-Block wird ersetzt)
 *   f: { beschreibung, kuenstler, copyright, make, model, software, datum ('JJJJ:MM:TT hh:mm:ss'), lens, belichtung (s), blende, iso, brennweite (mm), lat, lon } */
const TEXT = { beschreibung: 0x010e, make: 0x010f, model: 0x0110, software: 0x0131, kuenstler: 0x013b, copyright: 0x8298 };

export function felderAusMeta(m, mitOrt) {
    const f = {}, g = (id) => { const x = m.felder.find((q) => q.id === id); return x ? x.wert : undefined; };
    ['make', 'model', 'software', 'datum', 'lens'].forEach((k) => { if (g(k)) f[k] = g(k); });
    if (m.roh) ['belichtung', 'blende', 'brennweite'].forEach((k) => { if (m.roh[k]) f[k] = m.roh[k]; });
    if (g('iso')) f.iso = g('iso');
    if (mitOrt && m.ort) { f.lat = m.ort.lat; f.lon = m.ort.lon; }
    return f;
}

const brueche = (x, n) => { const d = Math.pow(10, n || 1); return [Math.round(x * d), d]; };
function dms(x) { x = Math.abs(x); const g = Math.floor(x), m = Math.floor((x - g) * 60), s = (x - g - m / 60) * 3600; return [[g, 1], [m, 1], [Math.round(s * 10000), 10000]]; }

// Eintrag: { tag, typ (2 ASCII, 3 SHORT, 4 LONG, 5 RATIONAL), werte }  -> Größe der Daten und Schreiben
function bytesVon(e) {
    if (e.typ === 2) { const t = new TextEncoder().encode(String(e.werte)); const b = new Uint8Array(t.length + 1); b.set(t); return { n: b.length, b }; }
    const sz = e.typ === 3 ? 2 : e.typ === 4 ? 4 : 8, w = e.typ === 5 ? e.werte : e.werte.map((x) => [x]), b = new Uint8Array(sz * w.length), dv = new DataView(b.buffer);
    w.forEach((x, i) => { if (e.typ === 3) dv.setUint16(i * 2, x[0], true); else if (e.typ === 4) dv.setUint32(i * 4, x[0], true); else { dv.setUint32(i * 8, x[0], true); dv.setUint32(i * 8 + 4, x[1], true); } });
    return { n: e.typ === 5 ? w.length : w.length, b };
}

export function baueExif(f) {
    const i0 = [], ex = [], gps = [];
    Object.keys(TEXT).forEach((k) => { if (f[k]) i0.push({ tag: TEXT[k], typ: 2, werte: f[k] }); });
    if (f.belichtung > 0) ex.push({ tag: 0x829a, typ: 5, werte: [f.belichtung < 1 ? [1, Math.round(1 / f.belichtung)] : brueche(f.belichtung, 1)] });
    if (f.blende > 0) ex.push({ tag: 0x829d, typ: 5, werte: [brueche(f.blende, 1)] });
    if (f.iso > 0) ex.push({ tag: 0x8827, typ: 3, werte: [Math.min(65535, Math.round(f.iso))] });
    if (f.datum) ex.push({ tag: 0x9003, typ: 2, werte: f.datum });
    if (f.brennweite > 0) ex.push({ tag: 0x920a, typ: 5, werte: [brueche(f.brennweite, 1)] });
    if (f.lens) ex.push({ tag: 0xa434, typ: 2, werte: f.lens });
    if (isFinite(f.lat) && isFinite(f.lon) && f.lat !== null && f.lon !== null && f.lat !== undefined && f.lon !== undefined) {
        gps.push({ tag: 1, typ: 2, werte: f.lat < 0 ? 'S' : 'N' }, { tag: 2, typ: 5, werte: dms(f.lat) }, { tag: 3, typ: 2, werte: f.lon < 0 ? 'W' : 'E' }, { tag: 4, typ: 5, werte: dms(f.lon) });
    }
    if (!i0.length && !ex.length && !gps.length) return null;
    const exZeiger = ex.length ? { tag: 0x8769, typ: 4, werte: [0] } : null, gpsZeiger = gps.length ? { tag: 0x8825, typ: 4, werte: [0] } : null;
    if (exZeiger) i0.push(exZeiger); if (gpsZeiger) i0.push(gpsZeiger);
    i0.sort((a, b) => a.tag - b.tag);
    const ifds = [i0].concat(ex.length ? [ex] : [], gps.length ? [gps] : []);
    // Platz: Kopf 8, danach die IFDs (2 + 12 n + 4), danach die Daten (alles über 4 Byte)
    let pos = 8; const ifdPos = ifds.map((l) => { const p = pos; pos += 2 + l.length * 12 + 4; return p; });
    const daten = []; let dpos = pos;
    ifds.forEach((l) => l.forEach((e) => { e.b = bytesVon(e); if (e.b.b.length > 4) { e.off = dpos; dpos += e.b.b.length + (e.b.b.length & 1); daten.push(e); } }));
    if (exZeiger) exZeiger.werte = [ifdPos[1]]; if (gpsZeiger) gpsZeiger.werte = [ifdPos[ex.length ? 2 : 1]];
    if (exZeiger) exZeiger.b = bytesVon(exZeiger); if (gpsZeiger) gpsZeiger.b = bytesVon(gpsZeiger);
    const t = new Uint8Array(dpos), dv = new DataView(t.buffer); t.set([0x49, 0x49, 0x2a, 0, 8, 0, 0, 0]);
    ifds.forEach((l, k) => {
        let p = ifdPos[k]; dv.setUint16(p, l.length, true); p += 2;
        l.forEach((e) => {
            dv.setUint16(p, e.tag, true); dv.setUint16(p + 2, e.typ, true);
            const cnt = e.typ === 2 ? e.b.b.length : e.typ === 5 ? e.werte.length : e.werte.length; dv.setUint32(p + 4, cnt, true);
            if (e.b.b.length > 4) dv.setUint32(p + 8, e.off, true); else t.set(e.b.b, p + 8);
            p += 12;
        });
        dv.setUint32(p, 0, true);
    });
    daten.forEach((e) => t.set(e.b.b, e.off));
    const len = t.length + 8, app = new Uint8Array(2 + 2 + 6 + t.length);
    if (len > 0xffff) return null;
    app.set([0xff, 0xe1, (len >> 8) & 255, len & 255, 0x45, 0x78, 0x69, 0x66, 0, 0]); app.set(t, 10);
    return app;
}

export function setzeExif(jpeg, app1) {
    if (!app1 || jpeg.length < 4 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return jpeg;
    let p = 2; const teile = [];
    while (p + 4 < jpeg.length && jpeg[p] === 0xff && jpeg[p + 1] !== 0xda) {
        const len = (jpeg[p + 2] << 8) | jpeg[p + 3], exif = jpeg[p + 1] === 0xe1 && jpeg[p + 4] === 0x45 && jpeg[p + 5] === 0x78;
        if (!exif) teile.push(jpeg.slice(p, p + 2 + len)); p += 2 + len;
    }
    const rest = jpeg.slice(p), n = 2 + app1.length + teile.reduce((s, x) => s + x.length, 0) + rest.length, out = new Uint8Array(n);
    out.set([0xff, 0xd8]); let q = 2; out.set(app1, q); q += app1.length; teile.forEach((x) => { out.set(x, q); q += x.length; }); out.set(rest, q);
    return out;
}
