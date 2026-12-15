/* Nachholnachrichten: war das Gegenüber länger weg, hat die Figur „in der Zwischenzeit“ ein paar Nachrichten geschickt. Ohne DOM.
 * Zählen, Rechnen und Zeitpunkte macht der Code; das Modell schreibt nur die Texte (eine Anfrage). Nachts (23 bis 7 Uhr) kommt nichts.
 * Zurückhaltung: nach drei unbeantworteten Nachrichten in Folge schweigt die Figur, bis das Gegenüber wieder schreibt. */
import { tagIso, wochentag } from './zeit.js';

export const MIN_PAUSE = 6 * 3600e3;      // darunter nichts
export const ANLAUF = 30 * 60e3;          // erste Nachricht frühestens so lange nach der letzten
export const PUFFER = 10 * 60e3;          // letzte Nachricht spätestens so lange vor „jetzt“
export const ABSTAND = 20 * 60e3;         // zwei Nachrichten mindestens so weit auseinander
export const STILL = 3;                   // so viele unbeantwortete Nachrichten in Folge, dann Schweigen
export const nacht = (zeit) => { const h = new Date(zeit).getHours(); return h >= 23 || h < 7; };

/* Anzahl nach Länge der Pause; die Stufe des Reglers „von selbst“ (1 bis 5) deckelt sie. rnd liefert 0 bis unter 1. */
export function anzahl(pause, stufe, rnd = Math.random) {
    const h = pause / 3600e3;
    if (h < 6) return 0;
    let lo, hi;
    if (h < 24) { lo = 1; hi = 1; } else if (h < 72) { lo = 1; hi = 3; } else { lo = 2; hi = 5; }
    hi = Math.min(hi, Math.max(1, Math.min(5, Math.round(Number(stufe)) || 3))); lo = Math.min(lo, hi);
    return lo + Math.floor(rnd() * (hi - lo + 1));
}

/* Bis zu n Zeitpunkte zwischen von und bis, aufsteigend, nicht nachts, mit Mindestabstand. Weniger, wenn nicht genug Platz ist. */
export function zeiten(von, bis, n, rnd = Math.random) {
    const a = von + ANLAUF, b = bis - PUFFER, aus = [];
    if (n < 1 || b <= a) return aus;
    for (let versuch = 0; versuch < 300 && aus.length < n; versuch++) {
        const z = Math.round(a + rnd() * (b - a));
        if (!nacht(z) && aus.every((x) => Math.abs(x - z) >= ABSTAND)) aus.push(z);
    }
    return aus.sort((x, y) => x - y);
}

/* Unbeantwortete Nachrichten der Figur am Ende des Verlaufs */
export const unbeantwortet = (verlauf) => { let n = 0; for (let i = verlauf.length - 1; i >= 0 && verlauf[i].rolle === 'assistant'; i--) n++; return n; };

/* Plan für jetzt: { zeiten } oder null, wenn nichts nachzuholen ist. */
export function plan(c, verlauf, jetzt, rnd = Math.random) {
    if (!c || c.typ === 'selbst' || !c.schalter || !c.schalter.meldet || !c.modell || !verlauf.length) return null;
    const letzte = verlauf[verlauf.length - 1], still = unbeantwortet(verlauf);
    const start = Math.max(letzte.zeit || 0, c.nachholBis || 0);      // schon Nachgeholtes zählt als Anfang der Pause
    if (still >= STILL || !(start > 0) || jetzt <= start) return null;
    const regler = (c.regler || []).find((r) => r.key === 'haeufig'), stufe = regler ? regler.stufe : 3;
    const n = Math.min(anzahl(jetzt - start, stufe, rnd), STILL + 2 - still), z = zeiten(start, jetzt, n, rnd);
    return z.length ? { zeiten: z } : null;
}

const AUFTRAG = {
    de: 'Das Gegenüber war eine Weile nicht da. Schreibe genau {n} kurze Nachrichten, die {name} ihm in der Zwischenzeit von selbst geschickt hat, zu diesen Zeitpunkten:\n{liste}\nPasse jede Nachricht zur Tageszeit und zu deinem Alltag, in deinem Ton und kürzer als sonst. Beziehe dich nur auf Bekanntes; erfinde nichts über das Gegenüber, schlage keine Treffen vor und sage keine zu. Keine Vorwürfe wegen der Pause, außer deine Eigenschaften erlauben es. Antworte nur mit JSON: {"nachrichten": ["…"]}.',
    en: 'The other person has been away for a while. Write exactly {n} short messages that {name} sent them on their own in the meantime, at these times:\n{liste}\nFit each message to the time of day and your daily life, in your tone and shorter than usual. Refer only to what is known; invent nothing about the other person, propose no meetings and agree to none. No reproaches about the pause unless your traits allow it. Answer with JSON only: {"nachrichten": ["…"]}.'
};
export function auftrag(c, z, de) {
    const liste = z.map((t, i) => (i + 1) + '. ' + wochentag(t, de) + ' ' + tagIso(t) + ', ' + new Date(t).toTimeString().slice(0, 5)).join('\n');
    return AUFTRAG[de ? 'de' : 'en'].replace('{n}', z.length).replace('{name}', c.name).replace('{liste}', liste);
}

/* Texte aus der Antwort: höchstens max, keine leeren, gekürzt. */
export function auslesen(text, max) {
    const s = String(text || ''), a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b < a) return [];
    try {
        const j = JSON.parse(s.slice(a, b + 1));
        return (Array.isArray(j.nachrichten) ? j.nachrichten : []).map((x) => String(x || '').trim().slice(0, 500)).filter(Boolean).slice(0, max);
    } catch (e) { return []; }
}

/* Texte und Zeitpunkte zu Nachrichten; gibt es weniger Texte, werden nur die ersten Zeitpunkte gebraucht. */
export const nachrichten = (texte, z, extra) => texte.slice(0, z.length).map((text, i) => Object.assign({ rolle: 'assistant', text, zeit: z[i], nachhol: true }, extra || {}));
