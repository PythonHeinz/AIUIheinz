/* tools/companion/mod/merken.js – Gedächtnis-Lauf: alle ALLE neuen Nachrichten fasst das Modell des Companions zusammen und schlägt Erinnerungen vor.
 * Ohne DOM. Zählen, Auswählen, Prüfen und Doppelte aussortieren macht der Code, das Modell formuliert nur.
 * Wer nichts erfinden darf (auch „Ich“), bekommt Vorschläge ohne Freigabe und behält seine Zusammenfassung. */
import * as M from './daten.js';
import { tarnung } from './schutz.js';
import { senden } from './senden.js';

export const ALLE = 20;            // neue Nachrichten bis zum nächsten Lauf
export const HOECHSTENS = 100;     // so viele nimmt ein Lauf höchstens mit
const laeuft = new Set();

export const neue = (c, verlauf) => verlauf.filter((m) => (m.zeit || 0) > (c.gedaechtnis.bis || 0));
export const faellig = (c, verlauf) => c.schalter.merkt !== false && neue(c, verlauf).length >= ALLE;

const AUFTRAG = {
    de: 'Du führst das Gedächtnis von {n} für eine fortlaufende Unterhaltung. Schreibe nur, was in den Nachrichten steht; erfinde und deute nichts. „Gegenüber“ ist die Person, mit der du schreibst, „{n}“ bist du selbst. Nenne die Person beim Vornamen, wenn er im Gespräch gefallen ist, sonst „mein Gegenüber“, nie mit einem Kürzel. Steht in der bisherigen Zusammenfassung „G“, ist diese Person gemeint; ersetze es. Merke dir, was auch in Tagen noch zählt: was die Person über sich erzählt, Verabredungen, Vorlieben, offene Fragen und was du über dich selbst gesagt hast. Platzhalter in eckigen Klammern wie [P1] bleiben unverändert. Antworte nur mit JSON: {"zusammenfassung":"fortgeschriebene Zusammenfassung, höchstens 150 Wörter","eintraege":[{"text":"ein Satz","stich":"Stichwörter, mit Komma","gewicht":3}]}. Höchstens 8 neue Einträge, keine, die schon bekannt sind; gewicht 1 (nebensächlich) bis 5 (sehr wichtig).',
    en: 'You keep the memory of {n} for an ongoing conversation. Write only what is in the messages; invent and interpret nothing. "Other" is the person you are writing with, "{n}" is you. Call them by their first name if it came up, otherwise "the other person", never by a letter or abbreviation. "G" in the summary so far means this person; replace it. Keep what still matters days later: what they tell about themselves, plans, likes, open questions and what you said about yourself. Keep placeholders in square brackets such as [P1] unchanged. Answer with JSON only: {"zusammenfassung":"the updated summary, at most 150 words","eintraege":[{"text":"one sentence","stich":"keywords, comma separated","gewicht":3}]}. At most 8 new entries, none that are already known; gewicht 1 (minor) to 5 (very important).'
};
const tag = (zeit) => new Date(zeit).toISOString().slice(0, 10);

export function auftrag(c, liste, uiSprache) {
    const de = c.sprache === 'de' || (c.sprache !== 'en' && uiSprache === 'de');
    const bekannt = c.gedaechtnis.eintraege.slice(-40).map((e) => '- ' + e.text).join('\n');
    const gespraech = liste.map((m) => tag(m.zeit) + ' ' + (m.rolle === 'user' ? (de ? 'Gegenüber' : 'Other') : c.name) + ': ' + ((m.bilder || []).length ? '[' + (de ? 'Bild' : 'picture') + '] ' : '') + m.text).join('\n');
    return [
        { role: 'system', content: AUFTRAG[de ? 'de' : 'en'].replace(/\{n\}/g, c.name) },
        { role: 'user', content: (de ? 'Bisherige Zusammenfassung:\n' : 'Summary so far:\n') + (c.gedaechtnis.zusammenfassung || '-') + (de ? '\n\nSchon bekannt:\n' : '\n\nAlready known:\n') + (bekannt || '-') + (de ? '\n\nNeue Nachrichten:\n' : '\n\nNew messages:\n') + gespraech }
    ];
}

/* Das JSON aus der Antwort, auch mit Text oder Codeblock drumherum; sonst null. */
export function auslesen(text) {
    try {
        const j = JSON.parse(String(text).slice(String(text).indexOf('{'), String(text).lastIndexOf('}') + 1));
        return j && (typeof j.zusammenfassung === 'string' || Array.isArray(j.eintraege)) ? j : null;
    } catch (e) { return null; }
}

/* Ergebnis in den Companion schreiben; gibt die Zahl der neuen Einträge zurück. */
export function einpflegen(c, j, bis, zeigen) {
    const frei = c.typ !== 'selbst' && !!c.schalter.erfinden;
    const g = c.gedaechtnis, da = new Set(g.eintraege.map((e) => e.text.trim().toLowerCase()));
    let n = 0;
    (Array.isArray(j.eintraege) ? j.eintraege : []).slice(0, 8).forEach((e) => {
        const text = zeigen(String((e && e.text) || '').trim());
        if (!text || da.has(text.toLowerCase())) return;
        da.add(text.toLowerCase());
        const gewicht = Math.min(5, Math.max(1, Math.round(Number(e.gewicht)) || 3));
        g.eintraege.push({ art: 'fakt', datum: tag(bis), text, stich: zeigen(String(e.stich || '')), gewicht: String(gewicht), frei });
        n++;
    });
    const zus = zeigen(String(j.zusammenfassung || '').trim());
    if (frei && zus) g.zusammenfassung = zus.slice(0, 2000);
    g.bis = bis;
    return n;
}

/* Ein Lauf. null = nichts zu tun oder inzwischen „neu begonnen“/„vergessen“. Fehler von senden() gehen an den Aufrufer. */
export async function lauf(P, id, uiSprache) {
    const d = M.lesen(), c = M.finde(d, id);
    if (!c || laeuft.has(id)) return null;
    const liste = neue(c, M.verlauf(id)).slice(-HOECHSTENS);
    if (!liste.length) return null;
    laeuft.add(id);
    try {
        const tarn = tarnung(d.liste.flatMap((x) => x.personen.map((p) => p.name)));
        const messages = auftrag(c, liste, uiSprache).map((m) => ({ role: m.role, content: tarn.verbergen(m.content) }));
        const teil = M.anfrage(c);       // Modell und ZDR wie beim Schreiben; kein Ausweichen
        delete teil.temperature;
        teil.reasoning = { effort: 'none' };
        let r;
        try { r = await senden(P, teil, messages, () => {}); }
        catch (e) {
            if (!/reasoning/i.test(e.message)) throw e;
            delete teil.reasoning;       // Modell denkt immer nach: ohne den Zusatz, sonst gleich
            r = await senden(P, teil, messages, () => {});
        }
        const j = auslesen(r.text);
        if (!j) throw Object.assign(new Error('JSON'), { art: 'format' });
        const bis = liste[liste.length - 1].zeit;
        if (!M.verlauf(id).some((m) => m.zeit === bis)) return null;
        let n = 0, frei = false;
        await M.aendern((dd) => { const x = M.finde(dd, id); if (x) { n = einpflegen(x, j, bis, tarn.zeigen); frei = x.typ !== 'selbst' && !!x.schalter.erfinden; } });
        return { n, frei };
    } finally { laeuft.delete(id); }
}
