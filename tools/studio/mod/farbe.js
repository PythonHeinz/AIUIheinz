/* tools/studio/mod/farbe.js – Farbanpassung, rein (Node und Browser). Das Foto bleibt unverändert; die Werte stehen im Dokument (dok.farbe) und wirken in Vorschau und Export gleich.
 *   FARBE_STANDARD              { h: Helligkeit, k: Kontrast, s: Sättigung, w: Wärme } je -100 bis 100, 0 = unverändert
 *   farbeMit(f)                 vollständige Kopie mit Standardwerten für fehlende Felder, Werte geklemmt
 *   istNeutral(f)               alles 0?
 *   wendeAn(daten, f)           RGBA-Bytes (Uint8ClampedArray oder Array) an Ort und Stelle ändern; Reihenfolge: Wärme, Helligkeit, Kontrast, Sättigung */
export const FARBE_STANDARD = { h: 0, k: 0, s: 0, w: 0 };
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));

export function farbeMit(f) {
    const o = {}, q = f || {};
    Object.keys(FARBE_STANDARD).forEach((n) => { const v = +q[n]; o[n] = isFinite(v) ? Math.round(klemme(v, -100, 100)) : 0; });
    return o;
}
export const istNeutral = (f) => !f || Object.keys(FARBE_STANDARD).every((n) => !f[n]);

export function wendeAn(d, f0) {
    const f = farbeMit(f0); if (istNeutral(f)) return d;
    const add = f.h * 1.275, c = f.k * 2.55, kf = (259 * (c + 255)) / (255 * (259 - c)), sat = 1 + f.s / 100, wm = f.w * 0.3;
    const lim = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
    for (let i = 0; i + 3 < d.length; i += 4) {
        let r = d[i] + wm + add, g = d[i + 1] + add, b = d[i + 2] - wm + add;
        r = kf * (lim(r) - 128) + 128; g = kf * (lim(g) - 128) + 128; b = kf * (lim(b) - 128) + 128;
        const y = 0.299 * r + 0.587 * g + 0.114 * b;
        d[i] = Math.round(lim(y + (r - y) * sat)); d[i + 1] = Math.round(lim(y + (g - y) * sat)); d[i + 2] = Math.round(lim(y + (b - y) * sat));
    }
    return d;
}
