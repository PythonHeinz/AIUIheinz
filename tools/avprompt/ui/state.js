/* tools/avprompt/ui/state.js – Zustand der Seite und Speichern. Kleine Daten über HeinzStore, Schlüssel mit Präfix heinz_avprompt_. */
import { Heinz, HeinzStore } from './base.js';
import { D } from './i18n.js';

export const KEY = { zustand: 'heinz_avprompt_zustand', looks: 'heinz_avprompt_looks', eigene: 'heinz_avprompt_eigene' };
export const t = (k, v) => Heinz.t(D, k, v);

export const S = {
    katalog: null, profile: null, quellen: null,
    z: { art: 'bild', profil: { bild: 'gemini-bild', video: 'veo' }, sprache: 'en', szene: '', auswahl: {}, frei: {}, texte: {}, eigene: [], prompt: null },
    looks: []
};

const hoerer = [];
export const beiAenderung = (fn) => hoerer.push(fn);
export const emit = (was) => hoerer.forEach(f => f(was));

let timer = null;
export function sichern() {
    clearTimeout(timer);
    timer = setTimeout(() => {
        const z = Object.assign({}, S.z);
        HeinzStore.set(KEY.zustand, z);
        HeinzStore.set(KEY.eigene, S.z.eigene);
    }, 300);
}
export function laden() {
    const z = HeinzStore.get(KEY.zustand, null);
    if (z && typeof z === 'object') {
        S.z = Object.assign(S.z, z, { profil: Object.assign({}, S.z.profil, z.profil || {}) });
        if (!Array.isArray(S.z.eigene)) S.z.eigene = [];
        ['auswahl', 'frei', 'texte'].forEach(k => { if (!S.z[k] || typeof S.z[k] !== 'object') S.z[k] = {}; });
    }
    const l = HeinzStore.get(KEY.looks, []);
    S.looks = Array.isArray(l) ? l : [];
}
export function looksSichern() { HeinzStore.set(KEY.looks, S.looks); }

export function profil() {
    const id = S.z.profil[S.z.art];
    const liste = S.profile.profile.filter(p => p.art === S.z.art);
    return liste.find(p => p.id === id) || liste[0];
}
// Auswahl bereinigen: nur Einträge behalten, die es gibt und die zur Art passen (nach Artwechsel oder Katalogänderung).
export function bereinigen() {
    const idx = new Map(S.katalog.eintraege.map(e => [e.id, e]));
    const eig = new Set(S.z.eigene.map(e => e.id));
    for (const k of Object.keys(S.z.auswahl)) {
        S.z.auswahl[k] = (S.z.auswahl[k] || []).filter(id => (idx.has(id) && idx.get(id).gilt.includes(S.z.art)) || eig.has(id));
        if (!S.z.auswahl[k].length) delete S.z.auswahl[k];
    }
}
