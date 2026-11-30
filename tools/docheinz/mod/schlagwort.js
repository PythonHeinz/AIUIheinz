/* tools/docheinz/mod/schlagwort.js – gemeinsame Schlagwörter für Bücher und Notizen (ohne DOM).
 *   Quellen: Schlagwörter der Bücher (rec.tags), der Markierungen (rec.marks[].tags) und die vorab angelegte Liste (registry, Text-Array).
 *   tagStats(books, registry) -> [{ tag, books, marks, free }] absteigend nach Nutzung; free = nur angelegt, noch nirgends vergeben
 *   suggestions(books, registry) -> Schlagwörter für Vorschläge (Namen, meistgenutzte zuerst, angelegte danach)
 *   addToRegistry(registry, text) -> neue Liste (bereinigt, ohne Doppelte)
 *   renameTag(books, registry, from, to) -> { patches: [{ id, tags?, marks? }], registry, merged }  (zusammenlegen, wenn „to“ schon existiert)
 *   removeTag(books, registry, tag) -> { patches, registry }
 * Es werden nur die geänderten Bücher zurückgegeben; die Grenzen (8 je Buch, 6 je Markierung, 24 Zeichen) gelten weiter. */
import { parseTags, MAX_TAGS, MAX_TAG_LEN } from './bibliothek.js';

export const MAX_MARK_TAGS = 6;
const key = (s) => String(s || '').trim().toLowerCase();
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, MAX_TAG_LEN).trim();

export function tagStats(books, registry) {
    const m = new Map();
    const hit = (t, what) => { const k = key(t); if (!k) return; let e = m.get(k); if (!e) { e = { tag: t, books: 0, marks: 0, free: false }; m.set(k, e); } e[what]++; };
    for (const b of books || []) { (b.tags || []).forEach(t => hit(t, 'books')); for (const mk of b.marks || []) (mk.tags || []).forEach(t => hit(t, 'marks')); }
    for (const t of registry || []) { const k = key(t); if (k && !m.has(k)) m.set(k, { tag: t, books: 0, marks: 0, free: true }); }
    return [...m.values()].sort((a, b) => (b.books + b.marks) - (a.books + a.marks) || a.tag.localeCompare(b.tag, 'de'));
}
export const suggestions = (books, registry) => tagStats(books, registry).map(x => x.tag);

export function addToRegistry(registry, text) {
    const out = [...(registry || [])], seen = new Set(out.map(key));
    for (const raw of String(text || '').split(/[,;\n]+/)) { const t = clean(raw), k = key(t); if (t && !seen.has(k)) { seen.add(k); out.push(t); } }
    return out;
}

function mapTags(list, from, to, max) {                 // to === '' entfernt; sonst ersetzen; doppelte raus; Grenze halten
    const f = key(from), out = [], seen = new Set();
    let changed = false;
    for (const t of list || []) {
        const nt = key(t) === f ? to : t; if (nt !== t) changed = true;
        if (!nt) continue;
        const k = key(nt); if (seen.has(k)) { changed = true; continue; }
        seen.add(k); out.push(nt);
    }
    if (out.length > max) { out.length = max; changed = true; }
    return changed ? out : null;
}
function apply(books, registry, from, to) {
    const patches = [];
    for (const b of books || []) {
        const p = { id: b.id }, tg = mapTags(b.tags, from, to, MAX_TAGS);
        if (tg) p.tags = tg;
        let mchanged = false;
        const marks = (b.marks || []).map(mk => { const t = mapTags(mk.tags, from, to, MAX_MARK_TAGS); if (!t) return mk; mchanged = true; const n = Object.assign({}, mk); if (t.length) n.tags = t; else delete n.tags; return n; });
        if (mchanged) p.marks = marks;
        if (p.tags || p.marks) patches.push(p);
    }
    const reg = [], seen = new Set(); let had = false;
    for (const t of registry || []) { const k = key(t); if (k === key(from)) { had = true; if (to && !seen.has(key(to))) { seen.add(key(to)); reg.push(to); } continue; } if (!seen.has(k)) { seen.add(k); reg.push(t); } }
    return { patches, registry: reg, had };
}
export function renameTag(books, registry, from, to) {
    const t = clean(to); if (!t || !key(from)) return { patches: [], registry: registry || [], merged: false, tag: '' };
    const merged = key(t) !== key(from) && tagStats(books, registry).some(x => key(x.tag) === key(t));
    const r = apply(books, registry, from, t);
    return { patches: r.patches, registry: r.registry, merged, tag: t };
}
export function removeTag(books, registry, tag) { const r = apply(books, registry, tag, ''); return { patches: r.patches, registry: r.registry }; }
