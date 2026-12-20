/* tools/szenenwerkstatt/mod/gespraech.js – Gesprächsführung (Regie, ohne DOM): Schalter, die bestimmen, wie die Figuren in einer Szene miteinander reden.
 * Gehört zur Szene, nicht zur Figur: dieselbe Figur kann in einem Stück beredt und in einem anderen verschlossen sein.
 * Eine Szene ohne eigene Wahl (`gespraech` fehlt) nimmt den Standard aus den Einstellungen; eine eigene Wahl ersetzt ihn ganz (auch die leere). */
export const REGELN = [
    { id: 'subtext', de: 'Subtext', en: 'Subtext',
        tDe: 'Sprich dein Ziel und deine Gefühle nie direkt aus. Verfolge sie über Umwege, Andeutungen und Nebensächliches.',
        tEn: 'Never state your goal or your feelings directly. Pursue them through detours, hints and side remarks.' },
    { id: 'ausweichen', de: 'Ausweichen', en: 'Evasion',
        tDe: 'Beantworte nicht jede Frage. Weiche aus, antworte auf etwas anderes, stell eine Gegenfrage oder schweig.',
        tEn: 'Do not answer every question. Dodge, answer something else, ask back or stay silent.' },
    { id: 'abbrueche', de: 'Kurz und gebrochen', en: 'Short and broken',
        tDe: 'Sprich wie im Alltag: kurze Sätze, Halbsätze, Abbrüche, Wiederholungen. Ein Beitrag darf auch nur ein Wort sein.',
        tEn: 'Speak as people do: short sentences, fragments, breaking off, repeating. A turn may be a single word.' },
    { id: 'aufgreifen', de: 'Wort aufgreifen', en: 'Pick up words',
        tDe: 'Greife ein Wort oder eine Wendung des Gegenübers auf, statt jedes Mal ein neues Thema zu bringen.',
        tEn: 'Pick up a word or phrase from the other person instead of bringing a new topic every time.' },
    { id: 'zeigen', de: 'Zeigen statt sagen', en: 'Show, do not tell',
        tDe: 'Rede nicht über dich selbst und erkläre dich nicht. Zeig, wer du bist, durch das, was du sagst, auslässt oder tust.',
        tEn: 'Do not talk about yourself or explain yourself. Show who you are through what you say, leave out or do.' },
    { id: 'schweigen', de: 'Pausen', en: 'Pauses',
        tDe: 'Lass Pausen zu. Nicht jeder Beitrag braucht eine Frage am Ende, und nicht jede Frage eine Antwort.',
        tEn: 'Allow pauses. Not every turn needs a question at the end, and not every question an answer.' }
];
const IDS = REGELN.map((r) => r.id);
const sauber = (l) => (Array.isArray(l) ? IDS.filter((i) => l.includes(i)) : null);

export const standard = (d) => sauber((d.einstellungen || {}).gespraech) || [];
/* gilt für die Szene: eigene Wahl oder Standard */
export const gilt = (d, s) => sauber(s.gespraech) || standard(d);
export const erbt = (s) => sauber(s.gespraech) === null;
export const umschalten = (liste, id) => (IDS.includes(id) ? (liste.includes(id) ? liste.filter((x) => x !== id) : IDS.filter((i) => liste.includes(i) || i === id)) : liste);
/* Textblock für den Systemprompt; leer, wenn nichts gewählt ist */
export function block(ids, lang) {
    const de = lang === 'de', r = REGELN.filter((x) => ids.includes(x.id));
    return r.length ? (de ? 'Wie ihr miteinander redet (Regie):\n' : 'How you talk to each other (direction):\n') + r.map((x) => '- ' + (de ? x.tDe : x.tEn)).join('\n') : '';
}
