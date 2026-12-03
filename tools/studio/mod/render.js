/* tools/studio/mod/render.js – Dokument auf eine Canvas zeichnen (Vorschau und Export benutzen dieselbe Funktion).
 * Der Aufrufer setzt vorher die Transformation so, dass 1 Einheit = 1 Pixel des Originals ist.
 *   zeichneObjekte(ctx, objekte, opt)                  opt.messen = true: Textmaße in die Objekte schreiben
 *   zeichneDokument(ctx, dok, quelle, opt)             quelle: Bild/Canvas in beliebiger Auflösung, wird auf dok.w × dok.h gestreckt
 *   messeText(ctx, o)                                  setzt o.w, o.h nach Text, Größe, Schrift */
import { zeichneFoto } from './lage.js';
const schrift = (o) => (o.bold ? '700 ' : '400 ') + Math.round(o.size) + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export function messeText(ctx, o) {
    ctx.save(); ctx.font = schrift(o);
    const z = String(o.text || '').split('\n'); let w = 0;
    z.forEach((s) => { w = Math.max(w, ctx.measureText(s || ' ').width); });
    ctx.restore();
    o.w = Math.ceil(w); o.h = Math.ceil(z.length * o.size * 1.2);
}

function pfeilkopf(ctx, o) {
    const a = Math.atan2(o.y2 - o.y1, o.x2 - o.x1), l = Math.max(o.sw * 3.2, 16), w = Math.PI / 7;
    ctx.beginPath(); ctx.moveTo(o.x2, o.y2);
    ctx.lineTo(o.x2 - l * Math.cos(a - w), o.y2 - l * Math.sin(a - w)); ctx.lineTo(o.x2 - l * Math.cos(a + w), o.y2 - l * Math.sin(a + w)); ctx.closePath(); ctx.fill();
}

export function zeichneObjekte(ctx, objekte, opt) {
    objekte.forEach((o) => {
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = o.stroke; ctx.fillStyle = o.fill || o.stroke; ctx.lineWidth = o.sw;
        if (o.typ === 'rect') { if (o.fill) ctx.fillRect(o.x, o.y, o.w, o.h); if (o.sw > 0) ctx.strokeRect(o.x, o.y, o.w, o.h); }
        else if (o.typ === 'ellipse') {
            ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, Math.abs(o.w / 2), Math.abs(o.h / 2), 0, 0, Math.PI * 2);
            if (o.fill) ctx.fill(); if (o.sw > 0) ctx.stroke();
        } else if (o.typ === 'line' || o.typ === 'arrow') {
            ctx.beginPath(); ctx.moveTo(o.x1, o.y1);
            if (o.typ === 'arrow') { const a = Math.atan2(o.y2 - o.y1, o.x2 - o.x1), k = Math.max(o.sw * 3.2, 16) * 0.8; ctx.lineTo(o.x2 - k * Math.cos(a), o.y2 - k * Math.sin(a)); } else ctx.lineTo(o.x2, o.y2);
            ctx.stroke(); if (o.typ === 'arrow') { ctx.fillStyle = o.stroke; pfeilkopf(ctx, o); }
        } else if (o.typ === 'path') {
            ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
            const p = o.pts;
            if (p.length === 1) { ctx.beginPath(); ctx.arc(p[0][0], p[0][1], o.sw / 2, 0, Math.PI * 2); ctx.fillStyle = o.stroke; ctx.fill(); }
            else if (p.length > 1) {
                ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
                for (let i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
                ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]); ctx.stroke();
            }
        } else if (o.typ === 'text') {
            if (opt && opt.messen) messeText(ctx, o);
            ctx.font = schrift(o); ctx.fillStyle = o.color; ctx.textBaseline = 'top';
            String(o.text || '').split('\n').forEach((s, i) => ctx.fillText(s, o.x, o.y + i * o.size * 1.2 + o.size * 0.1));
        }
        ctx.restore();
    });
}

export function zeichneDokument(ctx, dok, quelle, opt) {
    zeichneFoto(ctx, quelle, dok);
    zeichneObjekte(ctx, dok.objekte, opt);
}
