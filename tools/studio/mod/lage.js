/* tools/studio/mod/lage.js – Drehen und Spiegeln des Fotos im Dokument (nicht zerstörend). `dok.lage` ist die Matrix [a,b,c,d,e,f] vom ungedrehten Original in den Dokumentraum
 * (Canvas-Form: x' = a·x + c·y + e, y' = b·x + d·y + f); fehlt sie, gilt die Einheitsmatrix. Dokumentbreite und -höhe sind die des gedrehten Bildes; Zuschnitt und Objekte liegen im Dokumentraum
 * und werden bei jeder Drehung oder Spiegelung mit umgerechnet (Text bleibt aufrecht, nur seine Mitte wandert).
 *   lageVon(dok), quellGroesse(dok) -> { w, h } des Originals, zeichneFoto(ctx, quelle, dok)
 *   dreheDok(dok, rechts = true), spiegleDok(dok, waagerecht = true)   verändern das Dokument; danach committen */
export const IDENT = [1, 0, 0, 1, 0, 0];
export const lageVon = (dok) => (Array.isArray(dok.lage) && dok.lage.length === 6 ? dok.lage : IDENT);
export const mult = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
export const punkt = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
export function quellGroesse(dok) { const m = lageVon(dok); return m[0] !== 0 || m[3] !== 0 ? { w: dok.w, h: dok.h } : { w: dok.h, h: dok.w }; }
export function zeichneFoto(ctx, quelle, dok) {
    const m = lageVon(dok), q = quellGroesse(dok);
    ctx.save(); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]); ctx.drawImage(quelle, 0, 0, q.w, q.h); ctx.restore();
}
function box(m, x, y, w, h) {
    const p = [punkt(m, x, y), punkt(m, x + w, y), punkt(m, x, y + h), punkt(m, x + w, y + h)], xs = p.map((a) => a[0]), ys = p.map((a) => a[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys);
    return { x: x0, y: y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 };
}
function wende(dok, M) {
    const dreht = M[0] === 0;
    dok.lage = mult(M, lageVon(dok));
    const c = box(M, dok.crop.x, dok.crop.y, dok.crop.w, dok.crop.h); dok.crop = c;
    dok.objekte.forEach((o) => {
        if (o.typ === 'rect' || o.typ === 'ellipse') { const b = box(M, o.x, o.y, o.w, o.h); o.x = b.x; o.y = b.y; o.w = b.w; o.h = b.h; }
        else if (o.typ === 'line' || o.typ === 'arrow') { const a = punkt(M, o.x1, o.y1), b = punkt(M, o.x2, o.y2); o.x1 = a[0]; o.y1 = a[1]; o.x2 = b[0]; o.y2 = b[1]; }
        else if (o.typ === 'path') o.pts = o.pts.map((q) => punkt(M, q[0], q[1]));
        else if (o.typ === 'text') { const w = o.w || 0, h = o.h || 0, m = punkt(M, o.x + w / 2, o.y + h / 2); o.x = m[0] - w / 2; o.y = m[1] - h / 2; }
    });
    if (dreht) { const w = dok.w; dok.w = dok.h; dok.h = w; }
    return dok;
}
export const dreheDok = (dok, rechts) => wende(dok, rechts === false ? [0, -1, 1, 0, 0, dok.w] : [0, 1, -1, 0, dok.h, 0]);
export const spiegleDok = (dok, waagerecht) => wende(dok, waagerecht === false ? [1, 0, 0, -1, 0, dok.h] : [-1, 0, 0, 1, dok.w, 0]);
