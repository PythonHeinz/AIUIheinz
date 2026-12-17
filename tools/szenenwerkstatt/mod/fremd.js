/* tools/szenenwerkstatt/mod/fremd.js – „Die beiden kennen sich noch nicht“ (ohne DOM): Bis das Gegenüber seinen Namen selbst ausspricht, nimmt der Code
 * ihn aus der Anfrage. Eine Bitte im Prompt allein genügt nicht, solange das Modell den Namen liest. */
import { finde } from './daten.js';
import { linie } from './folgen.js';

const KEIN_NAME = new Set(['der', 'die', 'das', 'the', 'von', 'van', 'und', 'and', 'herr', 'frau', 'meister', 'doktor', 'doctor', 'mister']);
const WORTE = {
    de: { w: ['die Frau', 'ihr'], m: ['der Mann', 'sein'], '': ['die andere Person', 'deren'], satz: 'Du kennst den Namen deines Gegenübers noch nicht. Sprich die Person neutral an und erfinde keinen Namen.' },
    en: { w: ['the woman', 'her'], m: ['the man', 'his'], '': ['the other person', 'their'], satz: 'You do not know the other one’s name yet. Address them neutrally and do not invent a name.' }
};
export const teileVon = (name) => String(name || '').split(/\s+/).map((x) => x.replace(/[^\p{L}-]/gu, '')).filter((x) => x.length > 2 && !KEIN_NAME.has(x.toLowerCase()));
export const muster = (worte) => new RegExp('(?<!\\p{L})(?:' + worte.join('|') + ')(s?)(?![\\p{L}])', 'gu');

/* hat `figId` einen dieser Namensteile gesagt? Handlungen (*…*) zählen nicht. */
const gesagt = (d, szene, figId, teile) => linie(d, szene).filter((s) => s.id !== szene.id).concat(szene)
    .some((s) => s.beitraege.some((b) => b.wer !== 'regie' && s[b.wer] === figId && b.text.replace(/\*[^*]*\*/g, ' ').search(muster(teile)) >= 0));

/* `messages` unverändert, außer die beiden sind sich fremd */
export function verbergen(d, szene, seite, messages, lang) {
    if (!szene.fremd) return messages;
    const ich = finde(d, szene[seite]), du = finde(d, szene[seite === 'a' ? 'b' : 'a']);
    if (!ich || !du) return messages;
    const eigene = new Set(teileVon(ich.name)), teile = teileVon(du.name).filter((x) => !eigene.has(x));
    if (!teile.length || gesagt(d, szene, du.id, teile)) return messages;
    const L = WORTE[lang === 'de' ? 'de' : 'en'], [person, besitz] = L[du.geschlecht] || L[''];
    const voll = [du.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')].concat(teile);
    const tausche = (text) => String(text).replace(muster(voll), (x, s, i, alles) => {
        const wort = s ? besitz : person;
        return /(^|[.!?]\s+|\n)$/.test(alles.slice(0, i)) ? wort[0].toUpperCase() + wort.slice(1) : wort;
    });
    return messages.map((m) => ({ role: m.role, content: tausche(m.content) + (m.role === 'system' ? '\n\n' + L.satz : '') }));
}
