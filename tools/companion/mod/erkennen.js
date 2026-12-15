/* Schritt 8: Terminzusagen erkennen. Ohne DOM.
 * Ablauf: Der Code prüft die Antwort der Figur auf Datums- oder Uhrzeitwörter (Vorfilter). Nur dann geht eine kleine
 * zusätzliche Anfrage mit den letzten Nachrichten hinaus. Das Modell sagt nur, ob beide zugesagt haben und wie die
 * Angabe im Gespräch lautet; das Datum rechnet der Code. Ergebnis ist immer nur ein Vorschlag (Karte), den der Benutzer bestätigt. */
import * as TE from './termine.js';
import { tagIso, wochentag } from './zeit.js';

export const FENSTER = 4;      // so viele letzte Nachrichten sieht die Anfrage

/* Vorfilter: kommt in der Nachricht etwas Datum- oder Uhrzeitartiges vor? */
export const verdaechtig = (text, zeit) => !!(TE.datumAus(text, zeit) || TE.uhrAus(text));

const AUFTRAG = {
    de: 'Du prüfst ein Gespräch zwischen {n} und dem Gegenüber. Entscheide nur, ob sich beide gerade auf ein konkretes Treffen zu einem bestimmten Zeitpunkt geeinigt haben (Zusage, nicht bloß Vorschlag, Wunsch oder Frage). Antworte nur mit JSON: {"termin": true oder false, "was": "kurz, 1 bis 5 Wörter, neutral", "ort": "Ort oder leer", "wann": "die Zeitangabe so wörtlich wie im Gespräch, zum Beispiel Sonntag 14 Uhr"}. Erfinde nichts; was nicht genannt wurde, bleibt leer. Bei Zweifel: {"termin": false}.',
    en: 'You check a conversation between {n} and the other person. Decide only whether both have just agreed on a concrete meeting at a specific time (an agreement, not merely a proposal, wish or question). Answer with JSON only: {"termin": true or false, "was": "short, 1 to 5 words, neutral", "ort": "place or empty", "wann": "the time as literally worded in the conversation, for example Sunday 2 pm"}. Invent nothing; anything not mentioned stays empty. If in doubt: {"termin": false}.'
};

export function auftrag(c, fenster, de) {
    const gespraech = fenster.map((m) => tagIso(m.zeit) + ' (' + wochentag(m.zeit, de) + ') ' + (m.rolle === 'user' ? (de ? 'Gegenüber' : 'Other') : c.name) + ': ' + m.text).join('\n');
    return [{ role: 'system', content: AUFTRAG[de ? 'de' : 'en'].replace(/\{n\}/g, c.name) }, { role: 'user', content: gespraech }];
}

export function auslesen(text) {
    const s = String(text || ''), a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b < a) return null;
    try { const j = JSON.parse(s.slice(a, b + 1)); return j && typeof j === 'object' ? j : null; } catch (e) { return null; }
}

/* Aus der Antwort ein Termin-Vorschlag oder null. Das Datum kommt aus der Angabe des Modells, gerechnet ab der Antwort der Figur;
 * steht dort nichts Verwertbares, wird nichts vorgeschlagen (kein Raten). */
export function vorschlag(c, j, anker, jetzt) {
    if (!j || j.termin !== true || !anker) return null;
    const wann = String(j.wann || '').slice(0, 80), von = TE.datumAus(wann, anker.zeit);
    if (!von || von.slice(0, 10) < tagIso(jetzt)) return null;
    const dopp = (c.termine || []).some((x) => x.nachricht === anker.zeit || (['vorgeschlagen', 'bestaetigt'].includes(x.status) && x.von === von));
    if (dopp) return null;
    return TE.neu({ text: String(j.was || '').trim().slice(0, 60), ort: String(j.ort || '').trim().slice(0, 60), von, quelle: 'auto', nachricht: anker.zeit }, jetzt);
}
