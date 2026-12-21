/* tools/szenenwerkstatt/mod/gespraech.js – Gesprächsführung (Regie, ohne DOM): Schalter, die bestimmen, wie die Figuren in einer Szene miteinander reden.
 * Gehört zur Szene, nicht zur Figur: dieselbe Figur kann in einem Stück beredt und in einem anderen verschlossen sein.
 * Eine Szene ohne eigene Wahl (`gespraech` fehlt) nimmt den Standard aus den Einstellungen; eine eigene Wahl ersetzt ihn ganz (auch die leere). */
export const REGELN = [
    { id: 'subtext', de: 'Ziel nicht aussprechen', en: 'Never state the goal', hDe: 'Umkreist, was sie will', hEn: 'Circles around what it wants',
        tDe: 'Sprich dein Ziel und deine Gefühle nie direkt aus. Verfolge sie über Umwege, Andeutungen und Nebensächliches.',
        tEn: 'Never state your goal or your feelings directly. Pursue them through detours, hints and side remarks.' },
    { id: 'ausweichen', de: 'Ausweichen', en: 'Evasion', hDe: 'Nicht jede Frage wird beantwortet', hEn: 'Not every question gets answered',
        tDe: 'Beantworte nicht jede Frage. Weiche aus, antworte auf etwas anderes, stell eine Gegenfrage oder schweig.',
        tEn: 'Do not answer every question. Dodge, answer something else, ask back or stay silent.' },
    { id: 'abbrueche', de: 'Kurz und gebrochen', en: 'Short and broken', hDe: 'Halbsätze, Abbrüche, Wiederholungen', hEn: 'Fragments, breaking off, repeating',
        tDe: 'Sprich wie im Alltag: kurze Sätze, Halbsätze, Abbrüche, Wiederholungen. Ein Beitrag darf auch nur ein Wort sein.',
        tEn: 'Speak as people do: short sentences, fragments, breaking off, repeating. A turn may be a single word.' },
    { id: 'aufgreifen', de: 'Wort aufgreifen', en: 'Pick up words', hDe: 'Nimmt ein Wort des Gegenübers auf', hEn: 'Takes up a word of the other',
        tDe: 'Greife ein Wort oder eine Wendung des Gegenübers auf, statt jedes Mal ein neues Thema zu bringen.',
        tEn: 'Pick up a word or phrase from the other person instead of bringing a new topic every time.' },
    { id: 'zeigen', de: 'Zeigen statt erklären', en: 'Show, do not explain', hDe: 'Redet nicht über sich selbst', hEn: 'Does not talk about itself',
        tDe: 'Rede nicht über dich selbst und erkläre dich nicht. Zeig, wer du bist, durch das, was du sagst, auslässt oder tust.',
        tEn: 'Do not talk about yourself or explain yourself. Show who you are through what you say, leave out or do.' },
    { id: 'schweigen', de: 'Pausen', en: 'Pauses', hDe: 'Nicht jeder Beitrag endet mit einer Frage', hEn: 'Not every turn ends with a question',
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

/* Stufen: feste Schalterkombinationen; jede andere Kombination heißt „eigene“ */
export const STUFEN = {
    aus: [], alltag: ['abbrueche', 'aufgreifen', 'schweigen'], subtext: ['subtext', 'ausweichen', 'zeigen']
};
export const STUFE_TEXT = {
    de: { aus: ['Aus', 'Die Figuren reden, wie das Modell es von sich aus tut: vollständig, höflich, offen.', '„Ich bin gekommen, weil ich dich vermisst habe und mit dir reden will.“'], alltag: ['Alltag', 'Wie im echten Gespräch: kurze Sätze, Abbrüche, Pausen. Ein Wort des anderen wird aufgegriffen.', '„Na ja … weiß nicht. Mal sehen. Und du?“'], subtext: ['Subtext', 'Keiner sagt, was er will. Die Figuren weichen aus und zeigen ihre Haltung durch das, was sie tun.', '„Schönes Lokal. Warst du schon mal hier?“'], eigene: ['Eigene', 'Schalte einzelne Regeln selbst ein. Zwei bis drei wirken meist am natürlichsten; alle zugleich machen den Ton oft steif.', ''] },
    en: { aus: ['Off', 'The characters talk the way the model does on its own: complete, polite, open.', '“I came because I missed you and want to talk to you.”'], alltag: ['Everyday', 'Like a real conversation: short sentences, breaking off, pauses. A word of the other is picked up.', '“Well … dunno. We’ll see. And you?”'], subtext: ['Subtext', 'Nobody says what they want. The characters dodge and show their stance through what they do.', '“Nice place. Have you been here before?”'], eigene: ['Custom', 'Switch single rules on yourself. Two or three usually sound most natural; all at once often makes the tone stiff.', ''] }
};
export const STUFE_IDS = ['aus', 'alltag', 'subtext', 'eigene'];
export function stufeVon(ids) {
    const l = IDS.filter((i) => ids.includes(i));
    return Object.keys(STUFEN).find((k) => STUFEN[k].length === l.length && STUFEN[k].every((i) => l.includes(i))) || 'eigene';
}
export const gleich = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
/* Regie-Notiz bei einem Wechsel mitten in der Szene; das Modell sieht den Bruch im Verlauf */
export function notiz(ids, lang) {
    const de = lang === 'de', n = REGELN.filter((r) => ids.includes(r.id)).map((r) => (de ? r.de : r.en));
    return n.length ? (de ? 'Ab hier gilt für das Gespräch: ' : 'From here on the conversation follows: ') + n.join(', ') + '.' : (de ? 'Ab hier reden die beiden wieder frei, ohne besondere Vorgabe.' : 'From here on the two talk freely again, without any special direction.');
}
