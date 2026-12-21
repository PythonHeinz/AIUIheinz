/* lib/shared/teilen.js – Reine Logik für „Teilen › Heinz UI“ (Strang AIUIheinz-Teilen, docs/agent/AUFTRAG_Teilen.md). Importiert nichts, kennt weder Seite noch Speicher.
 * ES module (docs/MODULE.md). Der Code erkennt, nicht das Modell (Beschluss 2 und 3 des Auftrags):
 *   trenne({ titel, text, url })   -> { art: 'adresse' | 'text' | 'leer', adresse, titel, text, quelle }
 *       Android legt die Adresse oft in das Feld `text` (oder hängt sie an die Überschrift). Regeln: Das Feld `url` gilt, wenn es eine Adresse ist; sonst gilt eine Adresse am Ende
 *       von `text`. Bleibt dann weniger als KURZ Zeichen Text übrig, ist es eine Adresse (der Rest ist die Überschrift); sonst ist es geteilter Artikeltext, die Adresse nur noch Quelle.
 *   spracheVon(text)               -> 'de' | 'andere' | 'unklar'    (Wortliste, Anteil deutscher Funktionswörter in den ersten Wörtern; keine Erkennung durch das Modell)
 *   grenzeFuer(ctx)                -> Zeichen, die der Text höchstens haben darf, damit er mit Anweisung und Antwort ins Kontextfenster passt (ctx in Token; 0 = unbekannt/Cloud)
 *   kuerze(text, grenze)           -> { text, gekuerzt, ausgelassen, original }   Anfang und Ende bleiben, in der Mitte steht eine sichtbare Marke; das Modell fasst nie still nur einen Teil zusammen
 *   zeilenFuer({ sprache, gekuerzt }) -> Zeilen, die der Code pro Nachricht an den Systemprompt der Person „Leser“ hängt (Übersetzung nur bei Fremdsprache, Hinweis auf die Kürzung)
 *   nachricht({ titel, adresse, text }) -> der Text, der als Nachricht an die Person geht */

export const KURZ = 300;            // weniger übrigbleibender Text: die Teilung war eine Adresse (mit Überschrift)
export const MIN_ZEICHEN = 2000;    // so wenig bleibt auch bei kleinem Kontextfenster mindestens
export const MAX_ZEICHEN = 48000;   // und so viel höchstens (Cloud-Engines, sehr große Kontextfenster)
export const ZEICHEN_JE_TOKEN = 3;  // vorsichtig gerechnet; deutsche und fremdsprachige Texte brauchen mehr Token als englische
export const RESERVE_TOKEN = 1500;  // Anweisung der Person, Überschrift, Zeilen und die Antwort
const MARKE = '[…]';   // (unten ausgeführt: test_rules liest jede Zeile „export … 'text'“ als Import)

const ADRESSE = /https?:\/\/[^\s<>"']+/gi;
// Satzzeichen, die beim Teilen oft an der Adresse kleben, gehören nicht dazu
function putze(a) { return a.replace(/[)\].,;:!?»“”’]+$/, ''); }
function istAdresse(s) { return typeof s === 'string' && /^https?:\/\/[^\s<>"']+$/i.test(s.trim()); }
function ohne(s) { return String(s === undefined || s === null ? '' : s).replace(/\r\n?/g, '\n').trim(); }

export function trenne(teil) {
    const t = teil || {};
    let titel = ohne(t.titel), text = ohne(t.text), adresse = '';
    const u = ohne(t.url);
    if (istAdresse(u)) adresse = putze(u);
    // Adresse am Ende des Textes (Teilen legt sie ans Ende): ist der Rest kurz, war es eine Überschrift mit Adresse, sonst ein Artikel mit angehängter Quelle
    const ende = text.match(/(https?:\/\/[^\s<>"']+)\s*$/i);
    if (ende) {
        const rest = text.slice(0, ende.index).trim();
        if (!adresse) adresse = putze(ende[1]);
        text = rest;
    } else if (!adresse && text.length < KURZ) {
        const f = text.match(ADRESSE);   // kurzer Text mit einer Adresse mittendrin („schau mal https://…“)
        if (f) { adresse = putze(f[0]); text = text.replace(f[0], ' ').replace(/\s+/g, ' ').trim(); }
    }
    if (text.length >= KURZ) return { art: 'text', adresse: '', titel, text, quelle: adresse };
    if (adresse) { if (text && !titel) titel = text.replace(/\s+/g, ' '); return { art: 'adresse', adresse, titel, text: '', quelle: '' }; }
    if (text) return { art: 'text', adresse: '', titel, text, quelle: '' };   // kurzer Text ohne Adresse: trotzdem ein Text (vielleicht ein Absatz)
    return { art: 'leer', adresse: '', titel, text: '', quelle: '' };
}

// Häufige deutsche Funktionswörter; ohne Wörter, die in anderen großen Sprachen ebenso häufig sind (in, an, so, die, am, war, er)
const DE = new Set(('der das und ist nicht ein eine einen einem einer eines mit von dem den des auf für auch sich dass werden wird wurde wurden sind hat haben hatte aber oder wie nach bei aus über noch nur zum zur im um sie wir ich ihr ihre ihren seine seinen sein ' +
    'wenn dann doch schon sehr mehr kann können muss müssen soll sollen als zu bis durch gegen ohne unter vor seit während zwischen diese dieser dieses diesen dort hier immer jetzt heute wieder etwa rund weil damit dabei dafür davon dazu daher deshalb ' +
    'nicht kein keine keinen es man ihm ihn uns euch mir dir mich dich').split(/\s+/));
const WOERTER = /[A-Za-zÀ-ÖØ-öø-ÿ]+/g;
export function spracheVon(text) {
    const w = String(text || '').slice(0, 6000).match(WOERTER) || [];
    const n = Math.min(w.length, 400);
    if (n < 8) return 'unklar';
    let de = 0;
    for (let i = 0; i < n; i++) if (DE.has(w[i].toLowerCase())) de++;
    return de / n >= 0.17 ? 'de' : 'andere';
}

export function grenzeFuer(ctx) {
    const c = Number(ctx);
    if (!(c > 0)) return MAX_ZEICHEN;
    return Math.max(MIN_ZEICHEN, Math.min(MAX_ZEICHEN, Math.floor((c - RESERVE_TOKEN) * ZEICHEN_JE_TOKEN)));
}

// an einer Wortgrenze schneiden (nicht mitten im Wort), vorzugsweise am Absatz
function vorn(s, n) {
    if (s.length <= n) return s;
    let k = s.lastIndexOf('\n\n', n); if (k < n * 0.6) k = s.lastIndexOf(' ', n);
    return s.slice(0, k > 0 ? k : n).trimEnd();
}
function hinten(s, n) {
    if (s.length <= n) return s;
    const ab = s.length - n;
    let k = s.indexOf('\n\n', ab); if (k < 0 || k - ab > n * 0.4) k = s.indexOf(' ', ab);
    return s.slice(k >= 0 ? k : ab).trimStart();
}
export function kuerze(text, grenze) {
    const s = ohne(text), g = Math.max(200, Math.floor(grenze) || MAX_ZEICHEN);
    if (s.length <= g) return { text: s, gekuerzt: false, ausgelassen: 0, original: s.length };
    const frei = g - MARKE.length - 4, v = vorn(s, Math.floor(frei * 0.65)), h = hinten(s, frei - Math.floor(frei * 0.65));
    const ausgelassen = Math.max(0, s.length - v.length - h.length);
    return { text: v + '\n\n' + MARKE + '\n\n' + h, gekuerzt: true, ausgelassen, original: s.length };
}

export function zeilenFuer(o) {
    const z = [];
    if (o && o.sprache === 'andere') z.push('The text is not in German. Write the whole summary in German.');
    if (o && o.gekuerzt) z.push('The text was shortened: the marker "' + MARKE + '" shows where part of the middle is missing. Say in one short sentence at the end that only the beginning and the end were read.');
    return z.join('\n');
}

export function nachricht(o) {
    const k = o || {}, kopf = [];
    if (k.titel) kopf.push(k.titel);
    if (k.adresse) kopf.push(k.adresse);
    const text = ohne(k.text);
    return kopf.length ? kopf.join('\n') + (text ? '\n\n' + text : '') : text;
}
export { MARKE };
