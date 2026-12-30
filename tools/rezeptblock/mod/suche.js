/* tools/rezeptblock/mod/suche.js – Suche, Filter, Ordner und Markdown-Export (rein, Node-Test). Der Code sucht, nie ein Modell. */
import { rechne } from './menge.js';
import { stamm } from '../../../lib/hilfe/rank.js';
import { keyOf } from '../../../lib/wissen/schluessel.js';

const menge = (m, e) => [m, e].filter(Boolean).join(' ');
const zutatText = (z) => [z.menge2 ? (menge(z.menge, z.einheit) || '-') + ' | ' + menge(z.menge2, z.einheit2) : menge(z.menge, z.einheit), z.name].filter(Boolean).join(' ');
const falte = (s) => keyOf(String(s || ''));

/** Treffer einer Notiz: jedes Suchwort muss vorkommen (auch als Wortteil: „wachs“ findet „Bienenwachs“). 0 = kein Treffer. */
export function punkte(n, frage) {
    const woerter = String(frage || '').split(/\s+/).map(falte).filter(Boolean);
    if (!woerter.length) return 1;
    const felder = [[5, n.titel], [3, (n.schlagworte || []).join(' ')], [2, n.ordner],
        [1, (n.module || []).map((m) => [m.name, ...m.zutaten.map(zutatText), ...m.schritte, m.notiz].join('\n')).join('\n') + '\n' + (n.rohtext || '')]]
        .map(([g, t]) => [g, falte(t)]);
    let summe = 0;
    for (const w of woerter) {
        const s = stamm(w);
        const g = felder.reduce((a, [gew, text]) => a + (text.includes(w) || (s.length >= 4 && text.includes(s)) ? gew : 0), 0);
        if (!g) return 0;
        summe += g;
    }
    return summe;
}
export function finde(notizen, frage, art, wort) {
    return notizen.map((n) => [punkte(n, frage), n])
        .filter(([p, n]) => p && (!art || n.art === art) && (!wort || (n.schlagworte || []).some((s) => falte(s) === falte(wort))))
        .sort((a, b) => b[0] - a[0] || b[1].ts - a[1].ts).map(([, n]) => n);
}
/** Alle Schlagwörter, jedes einmal (Groß/klein egal). */
export function schlagworte(notizen) {
    const m = new Map();
    for (const n of notizen) for (const s of n.schlagworte || []) if (!m.has(falte(s))) m.set(falte(s), s);
    return [...m.values()].sort((a, b) => a.localeCompare(b));
}
/** Alle Ordner samt Oberordnern. */
export function ordnerBaum(notizen) {
    const s = new Set();
    for (const n of notizen) {
        const teile = (n.ordner || '').split('/').filter(Boolean);
        teile.forEach((_, i) => s.add(teile.slice(0, i + 1).join('/')));
    }
    return [...s].sort((a, b) => a.localeCompare(b));
}
/** Neuer Ordner einer Notiz, wenn `alt` in `neu` umbenannt wird; Unterordner ziehen mit. Leeres `neu` löst den Ordner auf. */
export function umbenannt(ordner, alt, neu) {
    if (ordner !== alt && !ordner.startsWith(alt + '/')) return ordner;
    return [neu, ordner.slice(alt.length + 1)].filter(Boolean).join('/');
}

/** Eine Notiz als Markdown (ohne Fotos). `w` = Beschriftungen { ohneTitel, ordner, art, worte, roh }. */
export function markdown(n, w) {
    const eine = (s) => String(s || '').replace(/\s*\n\s*/g, ' ').trim();
    const out = ['# ' + (eine(n.titel) || w.ohneTitel), ''];
    const kopf = [[w.art, w.artName], [w.ordner, n.ordner], [w.worte, (n.schlagworte || []).join(', ')]].filter(([, v]) => v);
    if (kopf.length) out.push(...kopf.map(([k, v]) => '- ' + k + ': ' + eine(v)), '');
    for (const m of n.module || []) {
        if (m.name) out.push('## ' + eine(m.name), '');
        if (m.zutaten.length) out.push(...m.zutaten.map((z) => '- ' + eine(zutatText(z) + (rechne(z, n.mengen) ? ' → ' + rechne(z, n.mengen) : ''))), '');
        if (m.schritte.length) out.push(...m.schritte.map((s, i) => (i + 1) + '. ' + eine(s)), '');
        if (m.notiz) out.push(m.notiz.trim(), '');
    }
    if (n.rohtext) {
        const zaun = '`'.repeat(Math.max(3, 1 + Math.max(0, ...(n.rohtext.match(/`+/g) || []).map((x) => x.length))));
        out.push('## ' + w.roh, '', zaun, n.rohtext.trim(), zaun, '');
    }
    return out.join('\n');
}
export const dateiName = (titel) => (String(titel || '').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().replace(/^[. ]+/, '').slice(0, 60).trim() || 'note') + '.md';
export { zutatText };
