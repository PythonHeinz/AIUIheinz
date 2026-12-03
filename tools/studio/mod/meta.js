/* tools/studio/mod/meta.js – Metadaten lesen (nur lesen, nichts wird geschrieben): EXIF (Kamera, Zeit, Belichtung, Ort) und Farbprofil aus JPEG, Farbprofil aus PNG und WebP (nur Kennung).
 * Der Export des Studios entfernt alle Metadaten; hier sieht man vorher, was in der Datei steckt, und kann es als JSON oder CSV mitnehmen. Keine Netzzugriffe, Ortsdaten bleiben auf dem Gerät.
 *   liesMeta(bytes: Uint8Array) -> { felder: [{ id, wert }], ort: { lat, lon } | null, profil: string | null, orientierung: 1..8 | null }
 *   id: make, model, lens, software, datum, belichtung, blende, iso, brennweite, orientierung, ortlat, ortlon, hoehe
 *   metaJson(meta, name) / metaCsv(meta, name) */
const TYPEN = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };

function tiff(b, off) {   // b: Bytes, off: Beginn des TIFF-Kopfes
    const le = b[off] === 0x49; if (!le && b[off] !== 0x4d) return null;
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const u16 = (o) => dv.getUint16(o, le), u32 = (o) => dv.getUint32(o, le);
    const wert = (e) => {   // e: Eintrag { typ, n, pos } -> Zahl, Liste oder Text
        const sz = (TYPEN[e.typ] || 1) * e.n, p = sz <= 4 ? e.pos : off + u32(e.pos);
        if (p + sz > b.length || p < 0) return null;
        if (e.typ === 2) { let s = ''; for (let i = 0; i < e.n; i++) { const c = b[p + i]; if (!c) break; s += String.fromCharCode(c); } return s.trim(); }
        const out = [];
        for (let i = 0; i < Math.min(e.n, 8); i++) {
            if (e.typ === 3) out.push(u16(p + i * 2)); else if (e.typ === 4 || e.typ === 9) out.push(u32(p + i * 4));
            else if (e.typ === 5 || e.typ === 10) { const d = u32(p + i * 8 + 4); out.push(d ? u32(p + i * 8) / d : 0); } else out.push(b[p + i]);
        }
        return out;
    };
    const ifd = (o) => {
        const m = new Map(); if (o + 2 > b.length) return m;
        const n = u16(o);
        for (let i = 0; i < n && o + 2 + i * 12 + 12 <= b.length; i++) { const q = o + 2 + i * 12; m.set(u16(q), { typ: u16(q + 2), n: u32(q + 4), pos: q + 8 }); }
        return m;
    };
    return { ifd, wert, off, u32 };
}

const rund = (x, k) => Math.round(x * k) / k;
function grad(r) { return Array.isArray(r) && r.length >= 3 ? r[0] + r[1] / 60 + r[2] / 3600 : null; }

export function exifLesen(b, off) {
    const out = { felder: [], ort: null, orientierung: null, roh: {} }, T = tiff(b, off); if (!T) return out;
    const add = (id, wert) => { if (wert !== null && wert !== undefined && wert !== '' && !(Array.isArray(wert) && !wert.length)) out.felder.push({ id: id, wert: wert }); };
    const i0 = T.ifd(off + T.u32(off + 4)), s = (m, t) => (m.get(t) ? T.wert(m.get(t)) : null), z = (m, t) => { const v = s(m, t); return Array.isArray(v) ? v[0] : v; };
    add('make', s(i0, 0x010f)); add('model', s(i0, 0x0110)); add('software', s(i0, 0x0131));
    const ori = z(i0, 0x0112); if (ori >= 1 && ori <= 8) { out.orientierung = ori; add('orientierung', ori); }
    let datum = s(i0, 0x0132);
    if (i0.get(0x8769)) {
        const ex = T.ifd(off + z(i0, 0x8769));
        datum = s(ex, 0x9003) || datum;
        const t = z(ex, 0x829a); if (t) out.roh.belichtung = t; if (t) add('belichtung', t < 1 ? '1/' + Math.round(1 / t) + ' s' : rund(t, 10) + ' s');
        const f = z(ex, 0x829d); if (f) out.roh.blende = f; if (f) add('blende', 'f/' + rund(f, 10));
        add('iso', z(ex, 0x8827)); const fl = z(ex, 0x920a); if (fl) out.roh.brennweite = fl; if (fl) add('brennweite', rund(fl, 10) + ' mm'); add('lens', s(ex, 0xa434));
    }
    add('datum', datum);
    if (i0.get(0x8825)) {
        const g = T.ifd(off + z(i0, 0x8825)), la = grad(s(g, 2)), lo = grad(s(g, 4));
        if (la !== null && lo !== null) {
            const lat = (s(g, 1) === 'S' ? -1 : 1) * la, lon = (s(g, 3) === 'W' ? -1 : 1) * lo;
            out.ort = { lat: rund(lat, 1e6), lon: rund(lon, 1e6) }; add('ortlat', out.ort.lat); add('ortlon', out.ort.lon);
            const h = z(g, 6); if (h !== null && h !== undefined) add('hoehe', rund(h * (z(g, 5) === 1 ? -1 : 1), 10) + ' m');
        }
    }
    return out;
}

function iccName(b, o, len) {   // Profilbeschreibung (Tag 'desc'; v2 ASCII, v4 mluc UTF-16BE)
    if (len < 132) return null;
    const dv = new DataView(b.buffer, b.byteOffset + o, len), n = dv.getUint32(128);
    for (let i = 0; i < n && 132 + i * 12 + 12 <= len; i++) {
        const q = 132 + i * 12, sig = String.fromCharCode(...b.slice(o + q, o + q + 4));
        if (sig !== 'desc') continue;
        const to = dv.getUint32(q + 4), ts = String.fromCharCode(...b.slice(o + to, o + to + 4));
        if (ts === 'desc') { const c = dv.getUint32(to + 8); return String.fromCharCode(...b.slice(o + to + 12, o + to + 12 + Math.max(0, c - 1))); }
        if (ts === 'mluc') { const sl = dv.getUint32(to + 20), so = dv.getUint32(to + 24); let s = ''; for (let k = 0; k < sl; k += 2) s += String.fromCharCode(dv.getUint16(to + so + k)); return s; }
    }
    return null;
}

export function liesMeta(b) {
    const r = { felder: [], ort: null, profil: null, orientierung: null, roh: {} };
    if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {   // JPEG
        const teile = []; let p = 2;
        while (p + 4 < b.length && b[p] === 0xff) {
            const m = b[p + 1]; if (m === 0xda || m === 0xd9) break;
            const len = (b[p + 2] << 8) | b[p + 3];
            if (m === 0xe1 && b[p + 4] === 0x45 && b[p + 5] === 0x78 && b[p + 6] === 0x69 && b[p + 7] === 0x66) { const e = exifLesen(b, p + 10); r.felder = e.felder; r.ort = e.ort; r.orientierung = e.orientierung; r.roh = e.roh; }
            if (m === 0xe2 && String.fromCharCode(...b.slice(p + 4, p + 15)) === 'ICC_PROFILE') teile.push({ s: b[p + 16], o: p + 18, l: len - 16 });
            p += 2 + len;
        }
        if (teile.length === 1) r.profil = iccName(b, teile[0].o, teile[0].l);
        else if (teile.length) { const all = new Uint8Array(teile.reduce((n, t) => n + t.l, 0)); let q = 0; teile.sort((x, y) => x.s - y.s).forEach((t) => { all.set(b.slice(t.o, t.o + t.l), q); q += t.l; }); r.profil = iccName(all, 0, all.length); }
    } else if (b.length > 33 && b[0] === 0x89 && b[1] === 0x50) {   // PNG: iCCP (Name des Profils) oder sRGB
        let p = 8;
        while (p + 12 <= b.length) {
            const len = ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0, tp = String.fromCharCode(...b.slice(p + 4, p + 8));
            if (tp === 'iCCP') { let s = ''; for (let i = p + 8; i < p + 8 + Math.min(len, 80) && b[i]; i++) s += String.fromCharCode(b[i]); r.profil = s; }
            else if (tp === 'sRGB' && !r.profil) r.profil = 'sRGB';
            else if (tp === 'IDAT') break;
            p += 12 + len;
        }
    } else if (b.length > 30 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') {   // WebP: nur die Kennung der Blöcke
        let p = 12;
        while (p + 8 <= b.length) { const tp = String.fromCharCode(...b.slice(p, p + 4)), len = b[p + 4] | (b[p + 5] << 8) | (b[p + 6] << 16) | (b[p + 7] << 24); if (tp === 'ICCP') { r.profil = iccName(b, p + 8, len); break; } p += 8 + len + (len & 1); }
    }
    return r;
}

export const metaJson = (m, name) => JSON.stringify({ datei: name || '', profil: m.profil, ort: m.ort, felder: Object.fromEntries(m.felder.map((f) => [f.id, f.wert])) }, null, 2);
const z = (s) => { s = String(s === null || s === undefined ? '' : s); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export const metaCsv = (m, name) => 'file,field,value\r\n' + [{ id: 'profile', wert: m.profil }].concat(m.felder).filter((f) => f.wert !== null && f.wert !== undefined && f.wert !== '').map((f) => [name || '', f.id, f.wert].map(z).join(',')).join('\r\n') + '\r\n';
