/* tools/studio/ui/buehne.js – die Bühne: zeigt das Dokument (Foto + Zuschnitt + Objekte), nimmt Zeigereingaben für Zuschnitt, Stift, Markierstift, Formen, Text und Auswahl an.
 * Das Foto bleibt unverändert; geändert wird nur das Dokument (../mod/objekte.js). Rechnen und Zeichnen machen ../mod/. Verlauf (Rückgängig) in ../mod/verlauf.js.
 *   E            Editorzustand (bild, dok, tool, sel, ratio, opt)
 *   oeffne(id), schliesse(), setTool(name), undo(), redo(), commit(), zeichne()
 *   waehle(id), dupliziere(), loescheAuswahl(), reihenfolge(±1), setRatio(r), cropZuruecksetzen(), neuesObjektAuswahl() */
import { $ } from './base.js';
import { S, t, on, emit, msg } from './state.js';
import { holeBild, kvGet, kvPut, kvDel } from '../mod/db.js';
import { dekodiere } from '../mod/bildio.js';
import { dreheDok, spiegleDok, quellGroesse } from '../mod/lage.js';
import { neuesDokument, neuesObjekt, bbox, trifft, verschiebe, setzeBox, kopie, mitCrop, cropAendern } from '../mod/objekte.js';
import { neuerVerlauf } from '../mod/verlauf.js';
import { zeichneDokument, zeichneObjekte, messeText } from '../mod/render.js';
import { farbeMit, istNeutral, wendeAn } from '../mod/farbe.js';

export const E = {
    bild: null, dok: null, bmp: null, v: null, tool: 'select', sel: null, ratio: 0,
    opt: { farbe: { pen: '#ea4335', marker: '#fbbc04', shape: '#ea4335', text: '#ffffff' }, sw: 3, fill: false, shape: 'rect', ts: 8, bold: true, text: '' },
};
const PREVIEW_KANTE = 2048;
let cv, ctx, cw = 1, ch = 1, dpr = 1, k = 1, ox = 0, oy = 0, drag = null, tmp = null, raf = 0, saveT = 0;

const maxKante = () => (E.dok ? Math.max(E.dok.w, E.dok.h) : 1000);
export const swPx = (u) => Math.max(1, Math.round(u * maxKante() / 500));
export const tsPx = (u) => Math.max(8, Math.round(u * maxKante() / 200));
export const swUnit = (px) => Math.round(px * 500 / maxKante());
export const tsUnit = (px) => Math.round(px * 200 / maxKante());
export const auswahl = () => (E.dok && E.sel != null ? E.dok.objekte.find((o) => o.id === E.sel) || null : null);
export const farbKey = () => (E.tool === 'pen' || E.tool === 'marker' || E.tool === 'shape' || E.tool === 'text' ? E.tool : null);
export const ratioWert = () => (E.ratio === -1 && E.dok ? E.dok.w / E.dok.h : E.ratio);

// ---------- Ansicht ----------
const ansicht = () => (E.tool === 'crop' ? { x: 0, y: 0, w: E.dok.w, h: E.dok.h } : E.dok.crop);
function layout() {
    const r = cv.getBoundingClientRect(); cw = Math.max(1, r.width); ch = Math.max(1, r.height); dpr = window.devicePixelRatio || 1;
    const bw = Math.round(cw * dpr), bh = Math.round(ch * dpr);
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    if (!E.dok) return;
    const v = ansicht(), m = E.tool === 'crop' ? 18 : 12;
    if (Z.bild !== E.bild) { Z.bild = E.bild; Z.z = 1; }
    const k0 = Math.max(1e-6, Math.min((cw - 2 * m) / v.w, (ch - 2 * m) / v.h));
    k = k0 * Z.z;
    if (Z.z <= 1) { Z.cx = v.x + v.w / 2; Z.cy = v.y + v.h / 2; }
    Z.cx = Math.max(v.x, Math.min(v.x + v.w, Z.cx)); Z.cy = Math.max(v.y, Math.min(v.y + v.h, Z.cy));
    ox = cw / 2 - Z.cx * k; oy = ch / 2 - Z.cy * k;
}
const Z = { bild: null, z: 1, cx: 0, cy: 0 };   // Zwei-Finger-Zoom der Ansicht (nur Vorschau, ändert das Dokument nicht); Z.z = 1 ist „einpassen“
export const zoomWert = () => Z.z;
const zeiger = new Map(); let pinch = null;
function pinchStart() {
    const l = Array.from(zeiger.values()), mx = (l[0].x + l[1].x) / 2, my = (l[0].y + l[1].y) / 2;
    pinch = { d0: Math.max(10, Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y)), z0: Z.z, bx: (mx - ox) / k, by: (my - oy) / k };
    drag = null; tmp = null; zeichne();
}
function pinchMove() {
    const l = Array.from(zeiger.values()), mx = (l[0].x + l[1].x) / 2, my = (l[0].y + l[1].y) / 2, d = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y);
    Z.z = Math.max(1, Math.min(10, pinch.z0 * d / pinch.d0));
    const v = ansicht(), m = E.tool === 'crop' ? 18 : 12, k0 = Math.max(1e-6, Math.min((cw - 2 * m) / v.w, (ch - 2 * m) / v.h)), kk = k0 * Z.z;
    Z.cx = (cw / 2 - (mx - pinch.bx * kk)) / kk; Z.cy = (ch / 2 - (my - pinch.by * kk)) / kk;
    layout(); zeichne();
}
const zuBild = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - ox) / k, y: (e.clientY - r.top - oy) / k, sx: e.clientX - r.left, sy: e.clientY - r.top }; };
const zuBuehne = (x, y) => ({ x: ox + x * k, y: oy + y * k });

export function zeichne() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; male(); }); }

// Vorschau mit Farbanpassung: einmal je Werte berechnen und merken (2048-px-Bild, nur das Foto, nicht die Objekte)
let adj = null;
function angepasst() {
    const f = E.dok.farbe; if (istNeutral(f)) return E.bmp;
    const key = JSON.stringify(farbeMit(f));
    if (adj && adj.key === key && adj.von === E.bmp) return adj.c;
    const c = document.createElement('canvas'); c.width = E.bmp.width; c.height = E.bmp.height;
    const g = c.getContext('2d'); g.drawImage(E.bmp, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height); wendeAn(im.data, f); g.putImageData(im, 0, 0);
    adj = { key: key, von: E.bmp, c: c }; return c;
}

function griffPunkte(b) {
    const x2 = b.x + b.w, y2 = b.y + b.h, mx = b.x + b.w / 2, my = b.y + b.h / 2;
    return { tl: [b.x, b.y], t: [mx, b.y], tr: [x2, b.y], r: [x2, my], br: [x2, y2], b: [mx, y2], bl: [b.x, y2], l: [b.x, my] };
}
function male() {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cw, ch);
    const d = E.dok; if (!d || !E.bmp) return;
    ctx.save(); ctx.translate(ox, oy); ctx.scale(k, k); ctx.imageSmoothingQuality = 'high';
    if (E.tool !== 'crop') { ctx.beginPath(); ctx.rect(d.crop.x, d.crop.y, d.crop.w, d.crop.h); ctx.clip(); }
    zeichneDokument(ctx, d, angepasst(), { messen: true });
    if (tmp) zeichneObjekte(ctx, [tmp], { messen: true });
    ctx.restore();
    if (E.tool === 'crop') maleZuschnitt(); else maleAuswahl();
}
function maleZuschnitt() {
    const c = E.dok.crop, a = zuBuehne(c.x, c.y), w = c.w * k, h = c.h * k, iw = E.dok.w * k, ih = E.dok.h * k, i0 = zuBuehne(0, 0);
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.62)'; ctx.beginPath(); ctx.rect(i0.x, i0.y, iw, ih); ctx.rect(a.x, a.y, w, h); ctx.fill('evenodd');
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(a.x, a.y, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 1; i < 3; i++) { ctx.moveTo(a.x + w * i / 3, a.y); ctx.lineTo(a.x + w * i / 3, a.y + h); ctx.moveTo(a.x, a.y + h * i / 3); ctx.lineTo(a.x + w, a.y + h * i / 3); }
    ctx.stroke(); ctx.fillStyle = '#fff';
    const g = griffPunkte({ x: a.x, y: a.y, w: w, h: h });
    Object.keys(g).forEach((n) => { ctx.beginPath(); ctx.arc(g[n][0], g[n][1], n.length === 2 ? 8 : 6, 0, 7); ctx.fill(); });
    ctx.restore();
}
function griffe(o) {
    if (o.typ === 'line' || o.typ === 'arrow') { const p1 = zuBuehne(o.x1, o.y1), p2 = zuBuehne(o.x2, o.y2); return { ep1: [p1.x, p1.y], ep2: [p2.x, p2.y] }; }
    const b = bbox(o), a = zuBuehne(b.x, b.y), g = griffPunkte({ x: a.x, y: a.y, w: b.w * k, h: b.h * k });
    return { tl: g.tl, tr: g.tr, br: g.br, bl: g.bl };
}
function maleAuswahl() {
    const o = auswahl(); if (!o || E.tool !== 'select') return;
    ctx.save(); ctx.strokeStyle = '#4285f4'; ctx.fillStyle = '#fff'; ctx.lineWidth = 1.5;
    if (o.typ !== 'line' && o.typ !== 'arrow') { const b = bbox(o), a = zuBuehne(b.x, b.y); ctx.setLineDash([5, 4]); ctx.strokeRect(a.x - 3, a.y - 3, b.w * k + 6, b.h * k + 6); ctx.setLineDash([]); }
    const g = griffe(o); Object.keys(g).forEach((n) => { ctx.beginPath(); ctx.arc(g[n][0], g[n][1], 8, 0, 7); ctx.fill(); ctx.stroke(); });
    ctx.restore();
}

// ---------- Zeiger ----------
const HIT = 26;
function griffAn(p) {
    const o = auswahl();
    if (E.tool === 'crop') {
        const c = E.dok.crop, a = zuBuehne(c.x, c.y), g = griffPunkte({ x: a.x, y: a.y, w: c.w * k, h: c.h * k });
        let best = null, bd = HIT;
        Object.keys(g).forEach((n) => { const d = Math.hypot(g[n][0] - p.sx, g[n][1] - p.sy); if (d < bd) { bd = d; best = n; } });
        if (best) return best;
        return p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h ? 'move' : null;
    }
    if (o && E.tool === 'select') {
        const g = griffe(o); let best = null, bd = HIT;
        Object.keys(g).forEach((n) => { const d = Math.hypot(g[n][0] - p.sx, g[n][1] - p.sy); if (d < bd) { bd = d; best = n; } });
        return best;
    }
    return null;
}
function treffer(p) {
    const tol = 14 / k;
    for (let i = E.dok.objekte.length - 1; i >= 0; i--) if (trifft(E.dok.objekte[i], p.x, p.y, tol)) return E.dok.objekte[i];
    return null;
}
const klon = (o) => JSON.parse(JSON.stringify(o));
function ersetze(o, c) { Object.keys(o).forEach((n) => { if (!(n in c)) delete o[n]; }); Object.assign(o, c); }

function ctxMess() { return ctx; }
function down(e) {
    if (!E.dok) return;
    const r0 = cv.getBoundingClientRect(); zeiger.set(e.pointerId, { x: e.clientX - r0.left, y: e.clientY - r0.top });
    if (zeiger.size === 2) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* weiter */ } pinchStart(); return; }
    if (zeiger.size > 2 || drag) return;
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    const p = zuBild(e), d = E.dok;
    if (E.tool === 'crop') { const g = griffAn(p); if (g) drag = { art: 'crop', g: g, c0: Object.assign({}, d.crop), p0: p }; return; }
    if (E.tool === 'select') {
        const g = griffAn(p), o = auswahl();
        if (g && o) { drag = g.indexOf('ep') === 0 ? { art: 'ende', n: g, o: o, changed: false } : { art: 'groesse', g: g, o: o, o0: klon(o), b0: bbox(o), changed: false }; return; }
        const h = treffer(p); E.sel = h ? h.id : null; emit('opts'); zeichne();
        if (h) drag = { art: 'schieb', o: h, last: p, changed: false };
        return;
    }
    if (E.tool === 'pen' || E.tool === 'marker') {
        const m = E.tool === 'marker';
        tmp = { id: 0, typ: 'path', pts: [[p.x, p.y]], stroke: E.opt.farbe[E.tool], sw: swPx(E.opt.sw) * (m ? 3 : 1), alpha: m ? 0.4 : 1, marker: m };
        drag = { art: 'zeichne' }; zeichne(); return;
    }
    if (E.tool === 'shape') {
        const s = E.opt.shape, fill = (s === 'rect' || s === 'ellipse') && E.opt.fill;
        tmp = Object.assign({ id: 0, typ: s, stroke: E.opt.farbe.shape, sw: swPx(E.opt.sw) }, s === 'line' || s === 'arrow' ? { x1: p.x, y1: p.y, x2: p.x, y2: p.y } : { x: p.x, y: p.y, w: 0, h: 0, fill: fill ? E.opt.farbe.shape : null });
        drag = { art: 'form', p0: p }; zeichne(); return;
    }
    if (E.tool === 'text') {
        const h = treffer(p);
        if (h && h.typ === 'text') { E.sel = h.id; setTool('select'); return; }
        const o = neuesObjekt(d, 'text', { x: p.x, y: p.y, text: E.opt.text || t('newText'), size: tsPx(E.opt.ts), bold: E.opt.bold, color: E.opt.farbe.text });
        messeText(ctxMess(), o); o.x = p.x - o.w / 2; o.y = p.y - o.h / 2;
        E.sel = o.id; commit(); setTool('select'); emit('textfokus');
    }
}
function move(e) {
    if (zeiger.has(e.pointerId)) { const r0 = cv.getBoundingClientRect(); zeiger.set(e.pointerId, { x: e.clientX - r0.left, y: e.clientY - r0.top }); }
    if (pinch) { if (zeiger.size >= 2) pinchMove(); return; }
    if (!drag) return;
    const p = zuBild(e), d = E.dok, a = drag.art;
    if (a === 'crop') { d.crop = cropAendern(drag.c0, drag.g, p.x - drag.p0.x, p.y - drag.p0.y, d.w, d.h, ratioWert()); emit('crop'); }
    else if (a === 'schieb') { verschiebe(drag.o, p.x - drag.last.x, p.y - drag.last.y); drag.last = p; drag.changed = true; }
    else if (a === 'ende') { const o = drag.o; if (drag.n === 'ep1') { o.x1 = p.x; o.y1 = p.y; } else { o.x2 = p.x; o.y2 = p.y; } drag.changed = true; }
    else if (a === 'groesse') {
        const b = drag.b0, g = drag.g, o = drag.o, c = klon(drag.o0);
        const ax = g.indexOf('l') >= 0 ? b.x + b.w : b.x, ay = g.indexOf('t') >= 0 ? b.y + b.h : b.y;
        let nb;
        if (c.typ === 'text') { const h = Math.max(8, Math.abs(p.y - ay)), w = b.h > 0 ? b.w * h / b.h : b.w; nb = { x: g.indexOf('l') >= 0 ? ax - w : ax, y: g.indexOf('t') >= 0 ? ay - h : ay, w: w, h: h }; }
        else nb = { x: Math.min(ax, p.x), y: Math.min(ay, p.y), w: Math.max(4, Math.abs(p.x - ax)), h: Math.max(4, Math.abs(p.y - ay)) };
        setzeBox(c, nb); ersetze(o, c); drag.changed = true;
    }
    else if (a === 'zeichne') { const l = tmp.pts[tmp.pts.length - 1]; if (Math.hypot(p.x - l[0], p.y - l[1]) * k >= 2) tmp.pts.push([p.x, p.y]); }
    else if (a === 'form') { if (tmp.typ === 'line' || tmp.typ === 'arrow') { tmp.x2 = p.x; tmp.y2 = p.y; } else { tmp.x = Math.min(drag.p0.x, p.x); tmp.y = Math.min(drag.p0.y, p.y); tmp.w = Math.abs(p.x - drag.p0.x); tmp.h = Math.abs(p.y - drag.p0.y); } }
    zeichne();
}
function up(e) {
    if (e && e.pointerId !== undefined) zeiger.delete(e.pointerId);
    if (pinch) { if (zeiger.size < 2) pinch = null; return; }
    if (!drag) return;
    const a = drag.art, d = E.dok;
    if (a === 'crop') { const c = drag.c0, n = d.crop; if (n.x !== c.x || n.y !== c.y || n.w !== c.w || n.h !== c.h) commit(); }
    else if (a === 'schieb' || a === 'ende' || a === 'groesse') { if (drag.changed) commit(); }
    else if (a === 'zeichne') { if (tmp.pts.length === 1) tmp.pts.push([tmp.pts[0][0] + 0.01, tmp.pts[0][1]]); const o = neuesObjekt(d, 'path', { stroke: tmp.stroke, sw: tmp.sw, alpha: tmp.alpha, marker: tmp.marker, pts: tmp.pts }); E.sel = null; commit(); void o; }
    else if (a === 'form') {
        const gross = tmp.typ === 'line' || tmp.typ === 'arrow' ? Math.hypot(tmp.x2 - tmp.x1, tmp.y2 - tmp.y1) : Math.max(tmp.w, tmp.h);
        if (gross * k >= 10) { const o = neuesObjekt(d, tmp.typ, tmp); o.id = d.naechsteId - 1; E.sel = o.id; commit(); tmp = null; drag = null; setTool('select'); return; }
    }
    tmp = null; drag = null; zeichne();
}

// ---------- Dokument ----------
export function lageAendern(art) {   // 'links', 'rechts', 'h', 'v'
    if (!E.dok) return;
    if (art === 'links' || art === 'rechts') dreheDok(E.dok, art === 'rechts'); else spiegleDok(E.dok, art === 'h');
    E.sel = null; Z.z = 1; layout(); commit();
}
export function commit() {
    E.v.push(E.dok); speichere(); emit('opts'); emit('verlauf'); zeichne();
}
function speichere() {
    if (!E.bild) return; clearTimeout(saveT);
    const id = E.bild.meta.id, d = JSON.parse(JSON.stringify(E.dok));
    saveT = setTimeout(() => { kvPut('doc:' + id, d).catch(() => {}); }, 300);
}
function zurueck(d) {
    if (!d) return;
    E.dok = d; if (E.sel != null && !auswahl()) E.sel = null;
    layout(); speichere(); emit('opts'); emit('verlauf'); zeichne();
}
export const undo = () => { if (E.v && E.v.kannUndo()) zurueck(E.v.undo()); };
export const redo = () => { if (E.v && E.v.kannRedo()) zurueck(E.v.redo()); };

export function setTool(n) {
    if (!E.dok) return;
    E.tool = n; tmp = null; drag = null; Z.z = 1;
    if (n !== 'select' && n !== 'text') { /* Auswahl bleibt für die Optionen erhalten, wird aber nur im Auswählen-Werkzeug gezeichnet */ }
    if (n === 'pen' || n === 'marker' || n === 'shape' || n === 'crop' || n === 'farbe') E.sel = null;
    layout(); emit('opts'); emit('verlauf'); zeichne();
}
export function waehle(id) { E.sel = id; setTool('select'); }
export function dupliziere() { const o = auswahl(); if (!o) return; const c = kopie(E.dok, o); E.sel = c.id; commit(); }
export function loescheAuswahl() { const o = auswahl(); if (!o) return; E.dok.objekte = E.dok.objekte.filter((x) => x !== o); E.sel = null; commit(); }
export function loescheObjekt(id) { E.dok.objekte = E.dok.objekte.filter((x) => x.id !== id); if (E.sel === id) E.sel = null; commit(); }
export function reihenfolge(id, r) {
    const l = E.dok.objekte, i = l.findIndex((o) => o.id === id), j = i + r; if (i < 0 || j < 0 || j >= l.length) return;
    const x = l[i]; l[i] = l[j]; l[j] = x; commit();
}
export function setRatio(r) {
    E.ratio = r; const rv = ratioWert();
    if (rv > 0) { const c = mitCrop(E.dok.crop, E.dok.w, E.dok.h, rv), o = E.dok.crop; E.dok.crop = c; if (c.x !== o.x || c.y !== o.y || c.w !== o.w || c.h !== o.h) { commit(); return; } }
    emit('opts'); zeichne();
}
export function farbeAendern(n, v) { if (!E.dok) return; E.dok.farbe = farbeMit(Object.assign({}, E.dok.farbe, { [n]: v })); zeichne(); }
export function farbeFest() { if (E.dok) commit(); }
export function farbeZuruecksetzen() { if (E.dok && !istNeutral(E.dok.farbe)) { E.dok.farbe = farbeMit(null); commit(); } }
export function cropZuruecksetzen() { const d = E.dok, c = d.crop; if (c.x === 0 && c.y === 0 && c.w === d.w && c.h === d.h) return; d.crop = { x: 0, y: 0, w: d.w, h: d.h }; E.ratio = 0; commit(); }
// Eigenschaft ändern: an der Auswahl (falls vorhanden) und als Vorgabe für neue Objekte; fest=true: als eigener Schritt festhalten.
export function aendere(fn, fest) { const o = auswahl(); if (o) { fn(o); if (o.typ === 'text') messeText(ctx, o); } if (fest && o) commit(); else zeichne(); }

export async function oeffne(id) {
    const r = await holeBild(id); if (!r) return false;
    const d0 = await dekodiere(r.blob);
    try {
        const f = Math.min(1, PREVIEW_KANTE / Math.max(d0.w, d0.h)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(d0.w * f)); c.height = Math.max(1, Math.round(d0.h * f));
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(d0.quelle, 0, 0, c.width, c.height);
        let dok = null;
        try { const s = await kvGet('doc:' + id); if (s && s.v === 1 && Array.isArray(s.objekte) && quellGroesse(s).w === d0.w && quellGroesse(s).h === d0.h) dok = s; } catch (e) { dok = null; }
        E.bild = r; E.bmp = c; E.dok = dok || neuesDokument(id, d0.w, d0.h); E.dok.farbe = farbeMit(E.dok.farbe); E.v = neuerVerlauf(E.dok);
        E.sel = null; E.ratio = 0; E.tool = 'select'; tmp = null; drag = null;
    } finally { d0.schliessen(); }
    layout(); emit('geoeffnet'); emit('opts'); emit('verlauf'); zeichne();
    return true;
}
export function schliesse() {
    E.bild = null; E.dok = null; E.bmp = null; E.v = null; E.sel = null; tmp = null; drag = null;
    emit('geschlossen'); emit('opts'); emit('verlauf'); zeichne();
}
export const vergiss = (id) => kvDel('doc:' + id).catch(() => {});

export function initBuehne() {
    cv = $('cv'); ctx = cv.getContext('2d');
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    new ResizeObserver(() => { layout(); zeichne(); }).observe($('stage'));
    layout(); zeichne();
}
