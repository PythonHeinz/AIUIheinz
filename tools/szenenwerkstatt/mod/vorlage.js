/* tools/szenenwerkstatt/mod/vorlage.js – Figur als Text (ohne DOM): Anweisung für ein fremdes Modell, Lesen seiner JSON-Antwort, Ausgabe im selben Format.
 * Kopiert und gekürzt aus tools/companion/mod/vorlage.js und schutz.js (Beschluss 17.12.2026). Übernommen wird nur, was gefüllt ist; Modell und Kennung bleiben. */
import { FELDER } from './daten.js';
import { findeGruppe, findeGeschlecht } from './gruppen.js';

export const ANWEISUNG = { de: `Du hilfst mir, eine Romanfigur für eine Schreib-App anzulegen. Ich erzähle dir frei und ungeordnet von ihr, vielleicht in mehreren Nachrichten. Du sortierst jede Information selbst in das passende Feld.

So arbeitest du:
- Höre zuerst zu und antworte nur kurz. Stelle höchstens zwei Rückfragen auf einmal.
- Wenn ich „fertig“ sage, gibst du genau einen Codeblock mit JSON aus, ohne Text davor oder danach.
- Halte Namen und Reihenfolge der Schlüssel genau ein. Alle Texte auf Deutsch.
- Gib das JSON kompakt aus, ohne Einrückungen: Zu langer Text wird beim Kopieren am Handy abgeschnitten.
- Schreibe alle Texte in der Du-Form an die Figur („du“ ist die Figur).
- Was ich nicht gesagt habe, darfst du stimmig ergänzen. Sage ich „nichts ergänzen“, bleibt das Feld leer.
- Alle Figuren sind erfunden und erwachsen.

Die Felder:
- name: Rufname.
- unterzeile: nur zur Orientierung für mich, wenige Wörter in der Ich-losen Kurzform: Werk oder Herkunft und Typ, z. B. „Schuld und Sühne · Mörder mit Gewissen“.
- felder.kern: wer die Figur ist, in wenigen Sätzen. felder.vorgeschichte: das Leben bisher. felder.wesen: Gemüt, Stärken, Eigenheiten. felder.sprechweise: Wörter, Satzlänge, Dialekt. felder.beispiele: ein paar typische Sätze, einer je Zeile (Tonfall, nicht zum Wiederholen). felder.grenzen: was die Figur weiß und was nicht. felder.regeln: was immer gilt. felder.tabus: was nie vorkommen darf. felder.ziel: was die Figur über den ganzen Roman hinweg will. felder.geheimnis: was die anderen nicht wissen sollen.
- gruppe: genau eine Kennung: taeter (Psychopathen, Mörder), narzisst (Narzissten, Verführer), denker (Denker, Grübler), rebell (Rebellen, Freigeister), held (Helden, Gute), schurke (Intriganten, Schurken), komisch (Komische, Schräge).
- geschlecht: w (weiblich), m (männlich) oder x (anderes).
- wissen: Themen, die die Figur kennt; titel (Stichwörter mit Komma getrennt), text, immer (true: geht immer mit).
- personen: Menschen, die die Figur kennt; name, rolle, notiz (wie sie zu ihnen steht).
- regler: je Regler eine stufe von 1 bis 5 und genau fünf saetze, einen je Stufe. Jeder Satz ist eine klare Verhaltensanweisung in der Du-Form. Regler: zurueck (1 zurückhaltend, 5 anhimmelnd), frech (1 sanft, 5 frech), albern (1 ernst, 5 albern), eigen (1 nachgiebig, 5 eigensinnig), schmollen (1 gelassen, 5 schmollend), laenge (1 kurze, 5 lange Antworten), dialekt (1 Hochdeutsch, 5 starker Dialekt).

Das Format:
\`\`\`json
{
  "name": "",
  "unterzeile": "",
  "gruppe": "",
  "geschlecht": "",
  "felder": { "kern": "", "vorgeschichte": "", "wesen": "", "sprechweise": "", "beispiele": "", "grenzen": "", "regeln": "", "tabus": "", "ziel": "", "geheimnis": "" },
  "wissen": [ { "titel": "", "text": "", "immer": true } ],
  "personen": [ { "name": "", "rolle": "", "notiz": "" } ],
  "regler": {
    "zurueck": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "frech": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "albern": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "eigen": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "schmollen": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "laenge": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "dialekt": { "stufe": 3, "saetze": ["", "", "", "", ""] }
  }
}
\`\`\`

Begrüße mich kurz und frage, von welcher Figur ich dir erzählen möchte.`, en: `You help me set up a character for a novel in a writing app. I tell you about the character freely and in no order, maybe over several messages. You sort every piece of information into the right field.

How you work:
- Listen first and answer briefly. Ask at most two questions at a time.
- When I say "done", output exactly one code block with JSON, with no text before or after.
- Keep the key names and their order exactly (the keys stay German). All texts in English.
- Output the JSON compactly, without indentation: long text gets cut off when copied on a phone.
- Address the character as "you" in all texts.
- What I did not say you may add consistently. If I say "add nothing", the field stays empty.
- All characters are invented and adults.

The fields:
- name: what the character is called.
- unterzeile: only for my orientation, a few words: work or origin and type, e.g. "Crime and Punishment · murderer with a conscience".
- felder.kern: who the character is, in a few sentences. felder.vorgeschichte: life so far. felder.wesen: temper, strengths, quirks. felder.sprechweise: words, sentence length, dialect. felder.beispiele: a few typical sentences, one per line (tone, not to be repeated). felder.grenzen: what the character knows and what not. felder.regeln: what always applies. felder.tabus: what must never come up. felder.ziel: what the character wants across the whole novel. felder.geheimnis: what others should not know.
- gruppe: exactly one id: taeter (psychopaths, killers), narzisst (narcissists, seducers), denker (thinkers, brooders), rebell (rebels, free spirits), held (heroes, good souls), schurke (schemers, villains), komisch (comic, odd ones).
- geschlecht: gender, w (female), m (male) or x (other).
- wissen: topics the character knows; titel (keywords separated by commas), text, immer (true: always sent).
- personen: people the character knows; name, rolle, notiz (how they stand to them).
- regler: for each slider a stufe from 1 to 5 and exactly five saetze, one per step. Each sentence is a clear instruction about behaviour, addressed as "you". Sliders: zurueck (1 reserved, 5 adoring), frech (1 gentle, 5 cheeky), albern (1 serious, 5 silly), eigen (1 yielding, 5 stubborn), schmollen (1 calm, 5 sulky), laenge (1 short, 5 long answers), dialekt (1 standard, 5 strong dialect).

The format:
\`\`\`json
{
  "name": "",
  "unterzeile": "",
  "gruppe": "",
  "geschlecht": "",
  "felder": { "kern": "", "vorgeschichte": "", "wesen": "", "sprechweise": "", "beispiele": "", "grenzen": "", "regeln": "", "tabus": "", "ziel": "", "geheimnis": "" },
  "wissen": [ { "titel": "", "text": "", "immer": true } ],
  "personen": [ { "name": "", "rolle": "", "notiz": "" } ],
  "regler": {
    "zurueck": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "frech": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "albern": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "eigen": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "schmollen": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "laenge": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "dialekt": { "stufe": 3, "saetze": ["", "", "", "", ""] }
  }
}
\`\`\`

Greet me briefly and ask which character I want to tell you about.` };

const WEG = '[entfernt]';
function streichen(text) {
    return String(text)
        .replace(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,3})?\b/g, WEG)
        .replace(/\b(?:\d[ -]?){13,19}\b/g, WEG + ' ')
        .replace(/\b((?:passwort|kennwort|password|passcode|pin|türcode|tuercode|door code|zugangscode|kontonummer)\b(?:\s+(?:ist|is|lautet))?\s*[:=]?\s+)(?!\[)("[^"]*"|\S+)/gi, '$1' + WEG);
}

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const txt = (v) => (typeof v === 'string' || typeof v === 'number' ? streichen(String(v).trim()) : '');
const stufe = (v) => Math.min(5, Math.max(1, Math.round(Number(v)) || 3));
const liste = (v, felder, voll) => (Array.isArray(v) ? v : []).map(obj).map((e) => Object.fromEntries(felder.map((k) => [k, k === 'immer' ? e[k] === true : txt(e[k])]))).filter((e) => txt(e[voll]));

/* JSON aus der Antwort lesen; Codezaun, Text drumherum und überzählige Kommas stören nicht. Ist der Text abgeschnitten, gilt alles bis zur letzten
 * vollständigen Angabe, die offenen Klammern ergänzt der Code; das Ergebnis trägt dann `unvollstaendig`. */
function versuche(s) {
    for (const x of [s, s.replace(/,(\s*[}\]])/g, '$1')]) { try { return JSON.parse(x); } catch (e) { /* nächster Versuch */ } }
    return null;
}
function repariere(s) {
    const offen = [], schnitte = [];
    let inText = false;
    for (let i = 0; i < s.length; i++) {
        const z = s[i];
        if (inText) { if (z === '\\') i++; else if (z === '"') inText = false; continue; }
        if (z === '"') inText = true;
        else if (z === '{' || z === '[') offen.push(z === '{' ? '}' : ']');
        else if (z === '}' || z === ']') { offen.pop(); schnitte.push([i + 1, offen.slice()]); }
        else if (z === ',') schnitte.push([i, offen.slice()]);
    }
    if (!offen.length) return null;      // nicht abgeschnitten, sondern anders kaputt
    for (let i = schnitte.length - 1; i >= 0; i--) {
        const [ende, rest] = schnitte[i], j = versuche(s.slice(0, ende) + rest.reverse().join(''));
        if (j) return j;
    }
    return null;
}
/* JSON-Objekt aus einer Modellantwort, auch mit überzähligem Komma oder abgeschnitten. */
export function json(text) {
    const s = String(text || ''), a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0) return null;
    let j = b > a ? versuche(s.slice(a, b + 1)) : null, unvollstaendig = false;
    if (!j) { j = repariere(s.slice(a).replace(/```\s*$/, '')); unvollstaendig = !!j; }
    return j && typeof j === 'object' ? Object.assign(j, { unvollstaendig }) : null;
}
export function lese(text) {
    const j = json(text);
    return j && (j.felder || j.name || j.regler) ? j : null;
}

/* Immer alle Schlüssel, auch leere: Das andere Modell liest aus der Kopie, wie die Felder heißen. */
export function ausgeben(f) {
    return JSON.stringify({
        name: f.name, unterzeile: f.unterzeile || '', gruppe: f.gruppe || '', geschlecht: f.geschlecht || '', felder: Object.fromEntries(FELDER.map((k) => [k, f.felder[k] || ''])),
        wissen: f.wissen.length ? f.wissen : [{ titel: '', text: '', immer: true }],
        personen: f.personen.length ? f.personen : [{ name: '', rolle: '', notiz: '' }],
        regler: Object.fromEntries(f.regler.map((r) => [r.key, { stufe: r.stufe, saetze: r.saetze }]))
    }, null, 1);
}

export function uebernehmen(f, j) {
    if (txt(j.name)) f.name = txt(j.name);
    if (txt(j.unterzeile)) f.unterzeile = txt(j.unterzeile);
    if (findeGruppe(null, j.gruppe)) f.gruppe = findeGruppe(null, j.gruppe);
    if (findeGeschlecht(j.geschlecht)) f.geschlecht = findeGeschlecht(j.geschlecht);
    FELDER.forEach((k) => { if (txt(obj(j.felder)[k])) f.felder[k] = txt(obj(j.felder)[k]); });
    [['wissen', ['titel', 'text', 'immer'], 'text'], ['personen', ['name', 'rolle', 'notiz'], 'name']].forEach(([k, felder, voll]) => { const l = liste(j[k], felder, voll); if (l.length) f[k] = l; });
    f.regler.forEach((r) => {
        const q = obj(obj(j.regler)[r.key]);
        if (q.stufe !== undefined) r.stufe = stufe(q.stufe);
        (Array.isArray(q.saetze) ? q.saetze : []).slice(0, 5).forEach((s, i) => { if (txt(s)) r.saetze[i] = txt(s); });
    });
}
