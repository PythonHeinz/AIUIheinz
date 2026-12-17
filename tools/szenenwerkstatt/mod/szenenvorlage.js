/* tools/szenenwerkstatt/mod/szenenvorlage.js – eine Szene mit einem anderen Modell ausfüllen (ohne DOM): Anweisung samt Figuren und bisherigem Stand
 * zum Kopieren, Antwort (JSON) einlesen. Besetzt wird hier nichts, die beiden Figuren wählt der Nutzer. */
import { json } from './vorlage.js';
import * as F from './folgen.js';

const LAENGEN = ['', 'kurz', 'mittel', 'lang'];
const TEXTE = {
    de: { auftrag: `Du hilfst mir, eine Szene für eine Schreib-App vorzubereiten: Zwei Romanfiguren sprechen miteinander. Ich erzähle dir frei, was ich vorhabe, vielleicht in mehreren Nachrichten. Frag nach, wenn etwas Wichtiges fehlt. Wenn ich „fertig“ sage, antwortest du mit genau einem JSON-Codeblock in der Form unten, alle Schlüssel behalten.
- titel: kurzer Name der Szene
- ort, zeit: wo und wann
- lage: was beide zu Beginn sehen oder wissen
- will_a, will_b: was nur diese eine Figur heute erreichen will; die andere erfährt es nicht
- laenge: Beitragslänge, "kurz", "mittel", "lang" oder leer (dann gilt die der Figur)`, figur: 'Figur', vorher: 'Was vorher geschah', stand: 'Bisheriger Stand der Szene:' },
    en: { auftrag: `You help me prepare a scene for a writing app: two characters of novels talk to each other. I tell you freely what I have in mind, maybe in several messages. Ask if something important is missing. When I say "done", answer with exactly one JSON code block in the form below, keeping all keys.
- titel: short name of the scene
- ort, zeit: where and when
- lage: what both see or know at the start
- will_a, will_b: what only this one character wants today; the other does not learn it
- laenge: length of each turn, "kurz" (short), "mittel" (medium), "lang" (long) or empty (the character's own setting)`, figur: 'Character', vorher: 'What happened before', stand: 'Current state of the scene:' }
};
const eins = (s) => String(s || '').replace(/\s+/g, ' ').trim();

export function anweisung(d, s, lang) {
    const L = TEXTE[lang === 'de' ? 'de' : 'en'];
    const figur = (seite) => {
        const f = d.figuren.find((x) => x.id === s[seite]);
        return f ? L.figur + ' ' + seite.toUpperCase() + ': ' + f.name + (f.unterzeile ? ' (' + f.unterzeile + ')' : '') + (f.felder.kern ? ' – ' + eins(f.felder.kern).slice(0, 600) : '') : '';
    };
    const vorher = F.linie(d, s).slice(0, -1).map((v) => '- ' + [v.titel, eins(v.lage).slice(0, 300), eins((v.folgen || {}).aenderung).slice(0, 300)].filter(Boolean).join(': '));
    const stand = { titel: s.titel || '', ort: s.ort || '', zeit: s.zeit || '', lage: s.lage || '', will_a: s.heute.a || '', will_b: s.heute.b || '', laenge: s.laenge || '' };
    return [L.auftrag, [figur('a'), figur('b')].filter(Boolean).join('\n'), vorher.length ? L.vorher + ':\n' + vorher.join('\n') : '', L.stand + '\n```json\n' + JSON.stringify(stand, null, 1) + '\n```'].filter(Boolean).join('\n\n');
}

const txt = (v) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '');
export function lese(text) {
    const j = json(text);
    return j && ['titel', 'ort', 'zeit', 'lage', 'will_a', 'will_b'].some((k) => txt(j[k])) ? j : null;
}
/* leere Angaben lassen den Stand, wie er ist */
export function uebernehmen(s, j) {
    ['titel', 'ort', 'zeit', 'lage'].forEach((k) => { if (txt(j[k])) s[k] = txt(j[k]); });
    ['a', 'b'].forEach((x) => { if (txt(j['will_' + x])) s.heute[x] = txt(j['will_' + x]); });
    if (txt(j.laenge) && LAENGEN.includes(txt(j.laenge))) s.laenge = txt(j.laenge);
}
