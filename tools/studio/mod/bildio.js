/* tools/studio/mod/bildio.js – Bilder dekodieren, Vorschau, Export (Canvas). Ein Bild zur Zeit, danach sofort freigeben (Arbeitsspeicher am Handy, STUDIO_INVENTUR 4).
 * ES module, Ebene 1 (importiert ./formate.js). Originale bleiben unverändert; Neuzeichnen löscht alle Metadaten (Export, Vorschau).
 *   dekodiere(blob)                          -> Promise<{ quelle, w, h, schliessen() }>   Drehung laut EXIF wird angewendet; wirft, wenn der Browser das Format nicht lesen kann
 *   vorschau(blob, kante)                    -> Promise<{ thumb: Blob, w, h }>            JPEG, längste Seite `kante` (Vorgabe 256); w, h = Maße des Originals
 *   exportiere(blob, { format, qualitaet, ziel, maxMP }) -> Promise<{ blob, w, h, begrenzt }>   format: jpeg | png | webp; wirft 'FORMAT', wenn der Browser still ein anderes Format lieferte
 *   exportiereDokument(blob, dok, { format, qualitaet, ziel, maxMP }) -> wie exportiere, aber mit Zuschnitt, Farbe und Objekten des Dokuments (volle Auflösung des Originals)
 *   exportProbe()                            -> Promise<{ jpeg, png, webp, avif: boolean }>   was canvas.toBlob in diesem Browser wirklich schreibt */
import { EXPORT_FORMATE, zielGroesse } from './formate.js';
import { zeichneDokument, zeichneObjekte } from './render.js';
import { istNeutral, wendeAn } from './farbe.js';
import { zeichneFoto } from './lage.js';

function bildLaden(blob) {
    return new Promise((ok, nein) => {
        const u = URL.createObjectURL(blob), im = new Image();
        im.onload = () => { URL.revokeObjectURL(u); ok(im); };
        im.onerror = () => { URL.revokeObjectURL(u); nein(new Error('image not readable')); };
        im.src = u;
    });
}
export async function dekodiere(blob) {
    let q;
    try { q = await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch (e) { q = await bildLaden(blob); }
    return { quelle: q, w: q.width || q.naturalWidth, h: q.height || q.naturalHeight, schliessen() { if (q.close) q.close(); } };
}
const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const alsBlob = (c, mime, q) => new Promise((ok) => c.toBlob(ok, mime, q));

export async function vorschau(blob, kante) {
    const d = await dekodiere(blob);
    try {
        const k = kante || 256, f = Math.min(1, k / Math.max(d.w, d.h)), w = Math.max(1, Math.round(d.w * f)), h = Math.max(1, Math.round(d.h * f));
        const c = leinwand(w, h), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(d.quelle, 0, 0, w, h);
        const thumb = await alsBlob(c, 'image/jpeg', 0.8);
        if (!thumb) throw new Error('thumb failed');
        return { thumb: thumb, w: d.w, h: d.h };
    } finally { d.schliessen(); }
}

export async function exportiere(blob, o) {
    const f = EXPORT_FORMATE[o.format] || EXPORT_FORMATE.jpeg, d = await dekodiere(blob);
    try {
        const z = zielGroesse(d.w, d.h, o.ziel, o.maxMP), c = leinwand(z.w, z.h), g = c.getContext('2d');
        if (o.format === 'jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, z.w, z.h); }   // JPEG kennt keine Transparenz: weißer Grund
        g.imageSmoothingQuality = 'high'; g.drawImage(d.quelle, 0, 0, z.w, z.h);
        const out = await alsBlob(c, f.mime, f.qualitaet ? Math.min(1, Math.max(0.05, o.qualitaet || 0.9)) : undefined);
        if (!out || out.type !== f.mime) { const e = new Error('format not written'); e.code = 'FORMAT'; throw e; }   // Canvas zu groß oder Format unbekannt: der Browser liefert nichts oder PNG
        return { blob: out, w: z.w, h: z.h, begrenzt: z.begrenzt };
    } finally { d.schliessen(); }
}

export async function exportiereDokument(blob, dok, o) {
    const f = EXPORT_FORMATE[o.format] || EXPORT_FORMATE.jpeg, d = await dekodiere(blob);
    try {
        const c0 = dok.crop, z = zielGroesse(c0.w, c0.h, o.ziel, o.maxMP), k = z.w / c0.w, c = leinwand(z.w, z.h), g = c.getContext('2d');
        if (o.format === 'jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, z.w, z.h); }
        g.imageSmoothingQuality = 'high';
        g.setTransform(k, 0, 0, z.h / c0.h, -c0.x * k, -c0.y * (z.h / c0.h));   // 1 Einheit = 1 Pixel des Originals
        if (istNeutral(dok.farbe)) zeichneDokument(g, dok, d.quelle);
        else {   // Farbe wirkt nur auf das Foto: zuerst den Zuschnitt in Zielgröße zeichnen und anpassen, danach die Objekte darüber
            const t = leinwand(z.w, z.h), tg = t.getContext('2d'); tg.imageSmoothingQuality = 'high';
            tg.setTransform(k, 0, 0, z.h / c0.h, -c0.x * k, -c0.y * (z.h / c0.h)); zeichneFoto(tg, d.quelle, dok); tg.setTransform(1, 0, 0, 1, 0, 0);
            const im = tg.getImageData(0, 0, z.w, z.h); wendeAn(im.data, dok.farbe); tg.putImageData(im, 0, 0);
            const m = g.getTransform(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(t, 0, 0); g.setTransform(m);
            zeichneObjekte(g, dok.objekte);
        }
        const out = await alsBlob(c, f.mime, f.qualitaet ? Math.min(1, Math.max(0.05, o.qualitaet || 0.9)) : undefined);
        if (!out || out.type !== f.mime) { const e = new Error('format not written'); e.code = 'FORMAT'; throw e; }
        return { blob: out, w: z.w, h: z.h, begrenzt: z.begrenzt };
    } finally { d.schliessen(); }
}

export async function exportProbe() {
    const c = leinwand(8, 8), g = c.getContext('2d'); g.fillStyle = '#c00'; g.fillRect(0, 0, 8, 8);
    const r = {};
    for (const [id, mime] of [['jpeg', 'image/jpeg'], ['png', 'image/png'], ['webp', 'image/webp'], ['avif', 'image/avif']]) {
        try { const b = await alsBlob(c, mime, 0.8); r[id] = !!b && b.type === mime; } catch (e) { r[id] = false; }
    }
    return r;
}
