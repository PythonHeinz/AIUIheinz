/* lib/hilfe/index.js – HeinzHilfe: „Frag Heinz“, die Suche im Benutzerhandbuch (docs/benutzer/). Kein Modell, kein fremdes Netz: gelesen wird nur die eigene Adresse.
 * ES-Modul, eigener Index im Arbeitsspeicher je Seite (das Singleton HeinzWissen bleibt unberührt). Das Handbuch gehört dem Handbuch-Strang; hier wird es nur gelesen.
 *   laden({ basis = '/docs/benutzer/', holen })  -> { zustand: 'bereit' | 'fehler', kapitel: Anzahl, fehler? }   holen(url) -> { ok, text() / json() } (Standard: fetch)
 *   suche(frage, { max = 4, sprache = 'de', geprueft = [ids], bevorzuge = [tags] })
 *        -> { zustand: 'ok' | 'leer' | 'folgt' | 'nicht-geladen', treffer: [{ id, titel, status, pfad, abschnitt, auszug, hinweis, geprueft, link, punkte }], folgt: [{ id, titel }] }
 *           zustand 'leer': nichts passt, die Hilfe sagt „steht nicht im Handbuch“ statt zu raten. `folgt`: Gerüstkapitel, zu denen die Frage passt (noch nicht geschrieben); passt ein Gerüst deutlich besser als jedes fertige Kapitel, ist zustand 'folgt' und treffer leer.
 *   vorschlaege({ max = 6 }) -> [{ frage, id }]   Beispiele „Ich möchte …“ aus dem Aufgabenindex
 *   kapitel(id)              -> { id, titel, status, pfad, siehe } | null
 *   aufbereiten(roh)         für Tests: baut den Index aus { manifest, dateien: { name: text } }
 * `hinweis`: leer, wenn das Kapitel am Gerät geprüft markiert ist (Handbuch-Werkzeug); sonst Satz zum Stand (beta / in-arbeit). */
import { parseKapitel, parseIndex } from './parse.js';
import { bereite, berechneIdf, begriffe, wertung } from './rank.js';

const MIN_PUNKTE = 1.2, MIN_ANTEIL = 0.34;
let idx = null, ladeVersprechen = null;

const holenStandard = async (u) => { const r = await fetch(u, { cache: 'no-cache' }); return { ok: r.ok, status: r.status, text: () => r.text(), json: () => r.json() }; };

export function aufbereiten({ manifest, dateien }) {
    const kapitel = [], zeilen = new Map(); let vorschlaege = [];
    for (const c of manifest.chapters || []) {
        const md = dateien[c.file]; if (md == null) continue;
        if (c.id === 'INDEX') { vorschlaege = parseIndex(md); for (const z of vorschlaege) { if (!zeilen.has(z.id)) zeilen.set(z.id, []); zeilen.get(z.id).push(z.frage); } continue; }
        const k = parseKapitel(md); kapitel.push({ id: c.id, file: c.file, meta: c, k });
    }
    for (const c of kapitel) c.v = bereite(c.k, zeilen.get(c.id));
    const idf = berechneIdf(kapitel.map(c => c.v));
    return { kapitel, idf, vorschlaege: vorschlaege.filter(z => kapitel.some(c => c.id === z.id)) };
}

export async function laden({ basis = '/docs/benutzer/', holen = holenStandard, neu = false } = {}) {
    if (idx && !neu) return { zustand: 'bereit', kapitel: idx.kapitel.length };
    if (ladeVersprechen && !neu) return ladeVersprechen;
    ladeVersprechen = (async () => {
        try {
            const mr = await holen(basis + 'manifest.json'); if (!mr.ok) throw new Error('HTTP ' + mr.status);
            const manifest = await mr.json(), dateien = {};
            await Promise.all((manifest.chapters || []).map(async (c) => { const r = await holen(basis + c.file); if (r.ok) dateien[c.file] = await r.text(); }));
            idx = aufbereiten({ manifest, dateien });
            return { zustand: 'bereit', kapitel: idx.kapitel.length };
        } catch (e) { ladeVersprechen = null; return { zustand: 'fehler', kapitel: 0, fehler: String(e && e.message || e) }; }
    })();
    return ladeVersprechen;
}
export function zuruecksetzen() { idx = null; ladeVersprechen = null; }
export function setzeIndex(x) { idx = x; ladeVersprechen = null; }

const kuerze = (x, n) => { x = String(x || '').trim(); return x.length > n ? x.slice(0, n - 1).replace(/\s+\S*$/, '') + ' …' : x; };
const hinweisFuer = (st, ok) => ok ? '' : st === 'in-arbeit' ? 'Dieses Kapitel ist noch in Arbeit; der Weg ist nicht am Gerät bestätigt.' : st === 'stabil' ? '' : 'Dieser Weg ist noch nicht am Gerät bestätigt.';

export function suche(frage, { max = 4, sprache = 'de', geprueft = [], bevorzuge = [], index } = {}) {
    const ix = index || idx; if (!ix) return { zustand: 'nicht-geladen', treffer: [], folgt: [] };
    const q = begriffe(frage); if (!q.length) return { zustand: 'leer', treffer: [], folgt: [] };
    const pr = new Set(geprueft), bev = new Set(bevorzuge);
    const alle = ix.kapitel.map(c => { const w = wertung(c.v, q, ix.idf); let p = w.punkte; if (bev.size && (c.k.kopf.tags || '').split(/[\s,\[\]]+/).some(t => bev.has(t))) p *= 1.25; return { c, w, p }; });
    const gut = (x) => x.p >= MIN_PUNKTE && x.w.abgedeckt >= MIN_ANTEIL;
    const sortiert = alle.filter(gut).sort((a, b) => b.p - a.p);
    const echte = sortiert.filter(x => !x.c.k.platzhalter), geruest = sortiert.filter(x => x.c.k.platzhalter);
    const top = echte.length ? echte[0].p : 0;
    const folgt = geruest.filter(x => x.p >= top * 0.8).slice(0, 2).map(x => ({ id: x.c.id, titel: x.c.k.kopf['titel_' + sprache] || x.c.k.titel }));
    if (geruest.length && geruest[0].p > top * 1.2) return { zustand: 'folgt', treffer: [], folgt: geruest.slice(0, 2).map(x => ({ id: x.c.id, titel: x.c.k.kopf['titel_' + sprache] || x.c.k.titel })) };   // das Gerüstkapitel passt deutlich besser als jedes fertige: ehrlich „folgt“ sagen
    const treffer = echte.filter(x => x.p >= top * 0.35).slice(0, max).map(({ c, w, p }) => {
        const m = c.k.module[w.modul] || c.k.module[0] || { abschnitt: '', text: '' }, ok = pr.has(c.id);
        return { id: c.id, titel: c.k.kopf['titel_' + sprache] || c.k.titel, status: c.k.kopf.status || '', pfad: c.k.kopf.pfad || '', abschnitt: m.abschnitt, auszug: kuerze(m.text, 320), hinweis: hinweisFuer(c.k.kopf.status, ok), geprueft: ok, link: '/tools/handbuch/index.html?k=' + c.id, punkte: Math.round(p * 10) / 10 };
    });
    return { zustand: treffer.length ? 'ok' : 'leer', treffer, folgt };
}

export function vorschlaege({ max = 6, index } = {}) {
    const ix = index || idx; if (!ix) return [];
    const pick = ['C1', 'C4', 'C21', 'C9', 'C22', 'C19', 'C13', 'C10'], out = [];
    for (const id of pick) { const z = ix.vorschlaege.find(v => v.id === id); if (z) out.push({ frage: z.frage, id }); }
    return out.slice(0, max);
}
export function kapitel(id) { const c = idx && idx.kapitel.find(x => x.id === id); return c ? { id: c.id, titel: c.k.kopf.titel_de || c.k.titel, status: c.k.kopf.status || '', pfad: c.k.kopf.pfad || '', siehe: c.k.siehe } : null; }

export const HeinzHilfe = { laden, suche, vorschlaege, kapitel, aufbereiten, zuruecksetzen };
if (typeof window !== 'undefined') window.HeinzHilfe = HeinzHilfe;
