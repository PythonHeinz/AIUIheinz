/* tools/studio/mod/objekte.js – Dokumentmodell des Bildstudios, rein (kein DOM, mit Node testbar).
 * Das Foto bleibt unverändert; das Dokument ist eine Liste von Schritten über dem Foto: Zuschnitt und Objekte. Alle Koordinaten in Pixeln des (nach EXIF gedrehten) Originals.
 *   dokument: { v: 1, bild: id, w, h, crop: { x, y, w, h }, objekte: [obj], naechsteId }
 *   obj: { id, typ: 'rect' | 'ellipse' | 'line' | 'arrow' | 'path' | 'text', ... } (Eigenschaften je Typ siehe neuesObjekt)
 *   neuesDokument(bildId, w, h)
 *   neuesObjekt(dok, typ, eig)           legt das Objekt mit neuer id am Ende der Liste (oben) an und gibt es zurück
 *   bbox(o) / trifft(o, x, y, tol) / verschiebe(o, dx, dy) / setzeBox(o, box) / kopie(dok, o) / etikett(o)
 *   mitCrop(crop, W, H, ratio)           größter zentrierter Rahmen dieses Seitenverhältnisses innerhalb von crop
 *   cropAendern(crop0, griff, dx, dy, W, H, ratio)   Griff 'tl','t','tr','r','br','b','bl','l','move' */

export const FARBEN = ['#ffffff', '#000000', '#ea4335', '#fbbc04', '#34a853', '#4285f4', '#a142f4', '#ff6d01'];
export const TYPEN = ['rect', 'ellipse', 'line', 'arrow', 'path', 'text'];

export function neuesDokument(bildId, w, h) {
    return { v: 1, bild: bildId, w: w, h: h, crop: { x: 0, y: 0, w: w, h: h }, objekte: [], naechsteId: 1 };
}

export function neuesObjekt(dok, typ, eig) {
    const grund = { id: dok.naechsteId++, typ: typ, stroke: '#ea4335', sw: 6 };
    if (typ === 'rect' || typ === 'ellipse') Object.assign(grund, { x: 0, y: 0, w: 0, h: 0, fill: null });
    else if (typ === 'line' || typ === 'arrow') Object.assign(grund, { x1: 0, y1: 0, x2: 0, y2: 0 });
    else if (typ === 'path') Object.assign(grund, { pts: [], alpha: 1, marker: false });
    else if (typ === 'text') Object.assign(grund, { x: 0, y: 0, w: 0, h: 0, text: 'Text', size: 64, bold: true, color: '#ffffff', stroke: undefined, sw: undefined });
    const o = Object.assign(grund, eig || {});
    dok.objekte.push(o);
    return o;
}

export function bbox(o) {
    if (o.typ === 'rect' || o.typ === 'ellipse' || o.typ === 'text') return { x: Math.min(o.x, o.x + o.w), y: Math.min(o.y, o.y + o.h), w: Math.abs(o.w), h: Math.abs(o.h) };
    if (o.typ === 'line' || o.typ === 'arrow') return { x: Math.min(o.x1, o.x2), y: Math.min(o.y1, o.y2), w: Math.abs(o.x2 - o.x1), h: Math.abs(o.y2 - o.y1) };
    if (o.typ === 'path') {
        if (!o.pts.length) return { x: 0, y: 0, w: 0, h: 0 };
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        o.pts.forEach((p) => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
        return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
    return { x: 0, y: 0, w: 0, h: 0 };
}

function abstandStrecke(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function trifft(o, x, y, tol) {
    tol = tol || 0;
    const b = bbox(o), halb = (o.sw || 0) / 2 + tol;
    if (o.typ === 'text') return x >= b.x - tol && x <= b.x + b.w + tol && y >= b.y - tol && y <= b.y + b.h + tol;
    if (o.typ === 'line' || o.typ === 'arrow') return abstandStrecke(x, y, o.x1, o.y1, o.x2, o.y2) <= halb;
    if (o.typ === 'path') {
        const p = o.pts, r = (o.marker ? o.sw / 2 : halb);
        if (p.length === 1) return Math.hypot(x - p[0][0], y - p[0][1]) <= r + tol;
        for (let i = 1; i < p.length; i++) if (abstandStrecke(x, y, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]) <= r + tol) return true;
        return false;
    }
    if (o.typ === 'rect') {
        const aussen = x >= b.x - halb && x <= b.x + b.w + halb && y >= b.y - halb && y <= b.y + b.h + halb;
        if (!aussen) return false;
        if (o.fill) return true;
        return !(x > b.x + halb && x < b.x + b.w - halb && y > b.y + halb && y < b.y + b.h - halb);
    }
    if (o.typ === 'ellipse') {
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2, rx = b.w / 2 + halb, ry = b.h / 2 + halb;
        if (rx <= 0 || ry <= 0) return false;
        const a = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (a > 1) return false;
        if (o.fill) return true;
        const ri = b.w / 2 - halb, rj = b.h / 2 - halb;
        return ri <= 0 || rj <= 0 ? true : ((x - cx) / ri) ** 2 + ((y - cy) / rj) ** 2 >= 1;
    }
    return false;
}

export function verschiebe(o, dx, dy) {
    if (o.typ === 'line' || o.typ === 'arrow') { o.x1 += dx; o.y1 += dy; o.x2 += dx; o.y2 += dy; }
    else if (o.typ === 'path') o.pts = o.pts.map((p) => [p[0] + dx, p[1] + dy]);
    else { o.x += dx; o.y += dy; }
}

// Auf neue Hüllbox abbilden (Größe ändern). Text: gleichmäßig nach der Höhe; Breite und Höhe misst die Oberfläche danach neu.
export function setzeBox(o, n) {
    const b = bbox(o);
    const fx = b.w > 0 ? n.w / b.w : 1, fy = b.h > 0 ? n.h / b.h : 1;
    if (o.typ === 'rect' || o.typ === 'ellipse') { o.x = n.x; o.y = n.y; o.w = n.w; o.h = n.h; }
    else if (o.typ === 'text') { const f = b.h > 0 ? n.h / b.h : 1; o.size = Math.max(8, o.size * f); o.w = b.w * f; o.h = b.h * f; o.x = n.x; o.y = n.y; }
    else if (o.typ === 'line' || o.typ === 'arrow') {
        const m = (v, a0, f, a1) => a1 + (v - a0) * f;
        o.x1 = b.w > 0 ? m(o.x1, b.x, fx, n.x) : n.x; o.x2 = b.w > 0 ? m(o.x2, b.x, fx, n.x) : n.x + n.w;
        o.y1 = b.h > 0 ? m(o.y1, b.y, fy, n.y) : n.y; o.y2 = b.h > 0 ? m(o.y2, b.y, fy, n.y) : n.y + n.h;
    } else if (o.typ === 'path') o.pts = o.pts.map((p) => [n.x + (b.w > 0 ? (p[0] - b.x) * fx : 0), n.y + (b.h > 0 ? (p[1] - b.y) * fy : 0)]);
}

export function kopie(dok, o) {
    const c = JSON.parse(JSON.stringify(o)); c.id = dok.naechsteId++;
    verschiebe(c, 24, 24); dok.objekte.push(c); return c;
}

export function etikett(o) {
    if (o.typ === 'text') return String(o.text || '').split('\n')[0].slice(0, 24) || 'Text';
    return ({ rect: 'rect', ellipse: 'ellipse', line: 'line', arrow: 'arrow', path: o.marker ? 'marker' : 'pen' })[o.typ] || o.typ;
}

// ---------- Zuschnitt ----------
const MIN = 16;
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));

export function mitCrop(crop, W, H, ratio) {
    if (!(ratio > 0)) return { x: crop.x, y: crop.y, w: crop.w, h: crop.h };
    let w = crop.w, h = w / ratio;
    if (h > crop.h) { h = crop.h; w = h * ratio; }
    const cx = crop.x + crop.w / 2, cy = crop.y + crop.h / 2;
    return { x: klemme(cx - w / 2, 0, W - w), y: klemme(cy - h / 2, 0, H - h), w: w, h: h };
}

export function cropAendern(c0, griff, dx, dy, W, H, ratio) {
    if (griff === 'move') return { x: klemme(c0.x + dx, 0, W - c0.w), y: klemme(c0.y + dy, 0, H - c0.h), w: c0.w, h: c0.h };
    let l = c0.x, t = c0.y, r = c0.x + c0.w, b = c0.y + c0.h;
    const hor = griff.indexOf('l') >= 0 || griff.indexOf('r') >= 0, ver = griff.indexOf('t') >= 0 || griff.indexOf('b') >= 0;
    if (griff.indexOf('l') >= 0) l = klemme(l + dx, 0, r - MIN);
    if (griff.indexOf('r') >= 0) r = klemme(r + dx, l + MIN, W);
    if (griff.indexOf('t') >= 0) t = klemme(t + dy, 0, b - MIN);
    if (griff.indexOf('b') >= 0) b = klemme(b + dy, t + MIN, H);
    if (ratio > 0) {
        let w = r - l, h = b - t;
        if (hor) h = w / ratio; else w = h * ratio;            // Seitenkante oben/unten: Breite folgt der Höhe
        // Anker: gegenüberliegende Seite; reine Kantengriffe halten die Mitte der anderen Achse
        const ax = griff.indexOf('l') >= 0 ? r : griff.indexOf('r') >= 0 ? l : (l + r) / 2;
        const ay = griff.indexOf('t') >= 0 ? b : griff.indexOf('b') >= 0 ? t : (t + b) / 2;
        // größte erlaubte Breite bei diesem Anker
        const links = griff.indexOf('l') >= 0, rechts = griff.indexOf('r') >= 0, oben = griff.indexOf('t') >= 0, unten = griff.indexOf('b') >= 0;
        const maxW = links ? ax : rechts ? W - ax : 2 * Math.min(ax, W - ax);
        const maxH = oben ? ay : unten ? H - ay : 2 * Math.min(ay, H - ay);
        const f = Math.min(1, maxW / w, maxH / h); w *= f; h *= f;
        if (w < MIN) { w = MIN; h = w / ratio; }
        l = links ? ax - w : rechts ? ax : ax - w / 2; r = l + w;
        t = oben ? ay - h : unten ? ay : ay - h / 2; b = t + h;
        if (!hor && !ver) return c0;
    }
    return { x: l, y: t, w: r - l, h: b - t };
}
