/* lib/hilfe/index.js – HeinzHilfe: „Frag Heinz“, die Suche im Benutzerhandbuch (docs/benutzer/). Kein Modell, kein fremdes Netz: gelesen wird nur die eigene Adresse.
 * ES-Modul, eigener Index im Arbeitsspeicher je Seite (das Singleton HeinzWissen bleibt unberührt). Das Handbuch gehört dem Handbuch-Strang; hier wird es nur gelesen.
 *   laden({ basis = '/docs/benutzer/', holen })  -> { zustand: 'bereit' | 'fehler', kapitel: Anzahl, fehler? }   holen(url) -> { ok, text() / json() } (Standard: fetch)
 *   suche(frage, { max = 4, sprache = 'de', geprueft = [ids], bevorzuge = [tags] })
 *        -> { zustand: 'ok' | 'leer' | 'folgt' | 'nicht-geladen', treffer: [{ id, titel, status, pfad, abschnitt, auszug, hinweis, geprueft, link, punkte }], folgt: [{ id, titel }] }
 *           zustand 'leer': nichts passt, die Hilfe sagt „steht nicht im Handbuch“ statt zu raten. `folgt`: Gerüstkapitel, zu denen die Frage passt (noch nicht geschrieben); passt ein Gerüst deutlich besser als jedes fertige Kapitel, ist zustand 'folgt' und treffer leer.
 *   vorschlaege({ max = 6 }) -> [{ frage, id }]   Beispiele „Ich möchte …“ aus dem Aufgabenindex
 *   kapitel(id)              -> { id, titel, status, pfad, siehe } | null
 *   aufbereiten(roh)         für Tests: baut den Index aus { manifest, dateien: { name: text } }
 *   module()   -> [{ id, abschnitt, text }]   alle durchsuchbaren Module (ohne Gerüstkapitel); stand() -> Hash des Handbuchs; quelle() -> { id: 'handbuch', stand, einheiten } für HeinzEmbed.baue/plane
 *   setzeBedeutung(anbieter | null)   anbieter = { zustand(), suche(frage, { max }) } (HeinzEmbed.fuerQuelle('handbuch', { stand }))
 *   sucheHybrid(frage, opts) -> wie suche(), plus `bedeutung`: 'aus' | 'nicht-bereit' | 'fehler' | 'beides'.   Ablauf: Wortsuche zuerst; mit bereitem Anbieter werden beide Listen nach Rang gemischt (Reciprocal Rank Fusion, k = 60), doppelte Kapitel zusammengefasst, das beste Modul bleibt.
 *     Die Bedeutungssuche entscheidet nie, ob etwas „nicht im Handbuch steht“ (ein Kosinus-Grenzwert trägt nicht, Messung Embedding-Strang): bei 'leer' oder 'folgt' der Wortsuche bleibt es dabei; sie ordnet um und ergänzt nur, wenn die Wortsuche etwas fand.
 * `hinweis`: leer, wenn das Kapitel am Gerät geprüft markiert ist (Handbuch-Werkzeug); sonst Satz zum Stand (beta / in-arbeit). */
import { parseKapitel, parseIndex } from './parse.js';
import { bereite, berechneIdf, begriffe, wertung } from './rank.js';

const MIN_PUNKTE = 1.2, MIN_ANTEIL = 0.34;
let idx = null, ladeVersprechen = null;

const holenStandard = async (u) => { const r = await fetch(u, { cache: 'no-cache' }); return { ok: r.ok, status: r.status, text: () => r.text(), json: () => r.json() }; };

function hashe(t) { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0') + ':' + t.length; }   // FNV-1a, genügt als Änderungsmarke

export function aufbereiten({ manifest, dateien }) {
    const kapitel = [], zeilen = new Map(); let vorschlaege = [];
    for (const c of manifest.chapters || []) {
        const md = dateien[c.file]; if (md == null) continue;
        if (c.id === 'INDEX') { vorschlaege = parseIndex(md); for (const z of vorschlaege) { if (!zeilen.has(z.id)) zeilen.set(z.id, []); zeilen.get(z.id).push(z.frage); } continue; }
        const k = parseKapitel(md); kapitel.push({ id: c.id, file: c.file, meta: c, k });
    }
    for (const c of kapitel) c.v = bereite(c.k, zeilen.get(c.id));
    const idf = berechneIdf(kapitel.map(c => c.v));
    return { kapitel, idf, vorschlaege: vorschlaege.filter(z => kapitel.some(c => c.id === z.id)), stand: hashe(kapitel.map(c => c.id + '\u0001' + (dateien[c.file] || '')).join('\u0002')) };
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

function karte(c, modulIdx, punkte, ok, sprache) {
    const m = c.k.module[modulIdx] || c.k.module[0] || { abschnitt: '', text: '' };
    return { id: c.id, titel: c.k.kopf['titel_' + sprache] || c.k.titel, status: c.k.kopf.status || '', pfad: c.k.kopf.pfad || '', abschnitt: m.abschnitt, auszug: kuerze(m.text, 320), hinweis: hinweisFuer(c.k.kopf.status, ok), geprueft: ok, link: '/tools/handbuch/index.html?k=' + c.id, punkte: Math.round(punkte * 10) / 10 };
}

function sucheRoh(frage, { max = 4, sprache = 'de', geprueft = [], bevorzuge = [], index } = {}) {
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
    const treffer = echte.filter(x => x.p >= top * 0.35).slice(0, max).map(({ c, w, p }) => karte(c, w.modul, p, pr.has(c.id), sprache));
    return { zustand: treffer.length ? 'ok' : 'leer', treffer, folgt };
}
export function suche(frage, o = {}) { return sucheRoh(frage, o); }

// ---------- Suche nach Bedeutung (optional, Standard aus; Baustein lib/embed/) ----------
let bedeutung = null;
export function setzeBedeutung(anbieter) { bedeutung = anbieter || null; }
export function hatBedeutung() { return !!bedeutung; }
export function module({ index } = {}) { const ix = index || idx; return ix ? ix.kapitel.filter(c => !c.k.platzhalter).flatMap(c => c.k.module.map(m => ({ id: c.id, abschnitt: m.abschnitt, text: m.text }))) : []; }
export function stand({ index } = {}) { const ix = index || idx; return ix ? ix.stand : ''; }
export function quelle({ index } = {}) { const ix = index || idx; return ix ? { id: 'handbuch', stand: ix.stand, einheiten: module({ index: ix }).map(m => ({ gruppe: m.id, abschnitt: m.abschnitt, text: m.text })) } : null; }

const RRF_K = 60;
export async function sucheHybrid(frage, o = {}) {
    const max = o.max || 4, ix = o.index || idx, sprache = o.sprache || 'de', pr = new Set(o.geprueft || []);
    const wort = sucheRoh(frage, { ...o, max: Math.max(max * 2, 8) });
    const fertig = (r, b) => ({ ...r, treffer: r.treffer.slice(0, max), bedeutung: b });
    if (!bedeutung) return fertig(wort, 'aus');
    if (wort.zustand !== 'ok') return fertig(wort, 'nicht-beteiligt');   // leer / folgt entscheidet allein die Wortsuche
    let z; try { z = bedeutung.zustand(); } catch (e) { return fertig(wort, 'fehler'); }
    if (z !== 'bereit') return fertig(wort, z === 'aufbau' ? 'nicht-bereit' : 'aus');
    let b; try { b = await bedeutung.suche(frage, { max: 8 }); } catch (e) { return fertig(wort, 'fehler'); }
    if (!b || b.zustand !== 'bereit' || !b.treffer || !b.treffer.length) return fertig(wort, b && b.zustand === 'fehler' ? 'fehler' : 'nicht-bereit');
    const punkte = new Map(), besteModul = new Map(), ausWort = new Set(wort.treffer.map(t => t.id)), ausBed = new Set();
    wort.treffer.forEach((t, i) => punkte.set(t.id, (punkte.get(t.id) || 0) + 1 / (RRF_K + i + 1)));
    let rang = 0; const gesehen = new Set();
    for (const t of b.treffer) {
        const c = ix.kapitel.find(k => k.id === t.id); if (!c || c.k.platzhalter || gesehen.has(t.id)) continue;
        gesehen.add(t.id); ausBed.add(t.id); punkte.set(t.id, (punkte.get(t.id) || 0) + 1 / (RRF_K + (++rang)));
        const mi = c.k.module.findIndex(m => m.abschnitt === t.abschnitt); if (mi >= 0) besteModul.set(t.id, mi);
    }
    const reihe = [...punkte.entries()].sort((a, b2) => b2[1] - a[1] || (ausWort.has(b2[0]) ? 1 : 0) - (ausWort.has(a[0]) ? 1 : 0)).slice(0, max);
    const treffer = reihe.map(([id, p]) => {
        const c = ix.kapitel.find(k => k.id === id), alt = wort.treffer.find(t => t.id === id);
        const k = alt ? { ...alt } : karte(c, besteModul.has(id) ? besteModul.get(id) : 0, 0, pr.has(id), sprache);
        k.punkte = Math.round(p * 1000) / 10; k.quelle = ausWort.has(id) && ausBed.has(id) ? 'beides' : ausWort.has(id) ? 'wort' : 'bedeutung';
        if (!alt && besteModul.has(id)) { const m = c.k.module[besteModul.get(id)]; k.abschnitt = m.abschnitt; k.auszug = kuerze(m.text, 320); }
        return k;
    });
    return { zustand: 'ok', treffer, folgt: wort.folgt, bedeutung: 'beides' };
}

export function vorschlaege({ max = 6, index } = {}) {
    const ix = index || idx; if (!ix) return [];
    const pick = ['C1', 'C4', 'C21', 'C9', 'C22', 'C19', 'C13', 'C10'], out = [];
    for (const id of pick) { const z = ix.vorschlaege.find(v => v.id === id); if (z) out.push({ frage: z.frage, id }); }
    return out.slice(0, max);
}
export function kapitel(id) { const c = idx && idx.kapitel.find(x => x.id === id); return c ? { id: c.id, titel: c.k.kopf.titel_de || c.k.titel, status: c.k.kopf.status || '', pfad: c.k.kopf.pfad || '', siehe: c.k.siehe } : null; }

export const HeinzHilfe = { laden, suche, sucheHybrid, setzeBedeutung, hatBedeutung, module, stand, quelle, vorschlaege, kapitel, aufbereiten, zuruecksetzen };
if (typeof window !== 'undefined') window.HeinzHilfe = HeinzHilfe;
