/* tools/companion/mod/lokal.js – „Mit Modell ausfüllen“ mit einem lokalen Modell (LiteRT-LM, ohne DOM). Wie in der Szenenwerkstatt:
 * ein kleines Modell schafft kein ganzes Personen-JSON auf einmal, darum vier kurze Schritte mit je wenigen Feldern, zusammengesetzt zum üblichen Format.
 * Regler-Sätze, Gedächtnis, Bild und Bögen bleiben leer (Vorgaben der App); vom Modell kommen nur die Stufen. */
import { json } from './vorlage.js';

const EIN = {
    de: 'Antworte nur mit einem JSON-Objekt, kompakt, ohne Text davor oder danach. Alle Texte auf Deutsch, in der Du-Form an die Person. Die Person ist erfunden und erwachsen. Nichts ergänzen, was nicht zum Wunsch passt; keine Passwörter, PINs, Kontonummern, Telefonnummern oder Anschriften. ',
    en: 'Answer with one compact JSON object only, no text before or after. All texts in English, addressing the person as "you". The person is invented and an adult. Add nothing that does not fit the request; no passwords, PINs, account numbers, phone numbers or addresses. '
};
const REGLER = ['zurueck', 'frech', 'albern', 'eigen', 'schmollen', 'laenge', 'haeufig', 'vergesslich', 'emojis', 'dialekt'];
const SCHRITTE = [
    { id: 'kern', de: 'Felder: name (Rufname), sprache ("de", "en" oder "native"), felder.kern (wer die Person ist, 2-3 Sätze), felder.vorgeschichte (das Leben bisher, 2-3 Sätze), felder.gegenueber (wer ihr schreibt und wie sie sich kennen; leer lassen, wenn nichts gesagt wurde).',
        en: 'Fields: name, sprache ("de", "en" or "native"), felder.kern (who the person is, 2-3 sentences), felder.vorgeschichte (life so far, 2-3 sentences), felder.gegenueber (who writes to them and how they know each other; leave empty if nothing was said).',
        form: { name: '', sprache: 'de', felder: { kern: '', vorgeschichte: '', gegenueber: '' } } },
    { id: 'wesen', de: 'Felder in "felder": wesen (Gemüt, Stärken, Eigenheiten), sprechweise (Wörter, Satzlänge, Dialekt), beispiele (3 typische Sätze, einer je Zeile mit \\n), grenzen (was die Person weiß und was nicht), beziehung (wie sie zu mir steht), tabus (was sie nie tut oder sagt), erste (wie sie das Gespräch beginnt).',
        en: 'Fields in "felder": wesen (temper, strengths, quirks), sprechweise (words, sentence length, dialect), beispiele (3 typical sentences, one per line with \\n), grenzen (what the person knows and does not), beziehung (how they relate to me), tabus (what they never do or say), erste (how they start the conversation).',
        form: { felder: { wesen: '', sprechweise: '', beispiele: '', grenzen: '', beziehung: '', tabus: '', erste: '' } } },
    { id: 'welt', de: 'woche: was die Person an jedem Wochentag tut (mo bis so, je ein kurzer Satz); wochenplan: was an allen Tagen gilt. Höchstens 3 Einträge je Liste. wissen: Themen, die sie kennt (titel = Stichwörter mit Komma, text, immer = false). personen: Menschen, die sie kennt (name, rolle, notiz).',
        en: 'woche: what the person does on each weekday (mo to so, one short sentence each); wochenplan: what applies every day. At most 3 entries per list. wissen: topics they know (titel = keywords separated by commas, text, immer = false). personen: people they know (name, rolle, notiz).',
        form: { woche: { mo: '', di: '', mi: '', do: '', fr: '', sa: '', so: '' }, wochenplan: '', wissen: [{ titel: '', text: '', immer: false }], personen: [{ name: '', rolle: '', notiz: '' }] } },
    { id: 'regler', de: 'Gib je Regler eine Zahl von 1 bis 5: zurueck (1 zurückhaltend, 5 anhimmelnd), frech (1 sanft, 5 frech), albern (1 ernst, 5 albern), eigen (1 nachgiebig, 5 eigensinnig), schmollen (1 gelassen, 5 schmollend), laenge (1 knapp, 5 ausführlich), haeufig (1 selten, 5 oft schreibend), vergesslich (1 merkt alles, 5 vergisst viel), emojis (1 keine, 5 viele), dialekt (1 Hochsprache, 5 starker Dialekt).',
        en: 'Give one number from 1 to 5 per slider: zurueck (1 reserved, 5 adoring), frech (1 gentle, 5 cheeky), albern (1 serious, 5 silly), eigen (1 yielding, 5 stubborn), schmollen (1 calm, 5 sulky), laenge (1 terse, 5 detailed), haeufig (1 rarely writes, 5 often), vergesslich (1 remembers all, 5 forgets a lot), emojis (1 none, 5 many), dialekt (1 standard speech, 5 strong dialect).',
        form: Object.fromEntries(REGLER.map((k) => [k, 3])) }
];
export const SCHRITT_ANZAHL = SCHRITTE.length;

/* Nachrichten für Schritt i; `bisher` = zusammengesetztes JSON der früheren Schritte (nur Name und Kern gehen als Hintergrund mit) */
export function schritt(i, wunsch, lang, bisher) {
    const L = lang === 'de' ? 'de' : 'en', s = SCHRITTE[i], b = bisher || {}, f = b.felder || {};
    const hintergrund = b.name ? (L === 'de' ? 'Bisher festgelegt: ' : 'Already set: ') + b.name + (f.kern ? ' – ' + f.kern : '') : '';
    const system = EIN[L] + s[L] + '\nFormat: ' + JSON.stringify(s.form) + (hintergrund ? '\n' + hintergrund : '');
    return [{ role: 'system', content: system }, { role: 'user', content: wunsch }];
}

/* Ergebnis eines Schritts in das Gesamt-JSON einfügen; false, wenn die Antwort nicht lesbar war */
export function einfuegen(i, text, gesamt) {
    const j = json(text);
    if (!j) return false;
    if (SCHRITTE[i].id === 'regler') {
        const r = {};
        REGLER.forEach((k) => {
            const n = Math.round(Number(j[k] && typeof j[k] === 'object' ? j[k].stufe : j[k]));
            if (n >= 1 && n <= 5) r[k] = { stufe: n };
        });
        if (!Object.keys(r).length) return false;
        gesamt.regler = r;
        return true;
    }
    const alt = gesamt.felder;
    Object.assign(gesamt, j, { felder: Object.assign({}, alt || {}, j.felder || {}) });
    delete gesamt.unvollstaendig;
    return true;
}

/* Zusatz für die Antwort in einer Nachricht (Cloud und große lokale Modelle) */
export const EINMAL = {
    de: '\n\nWICHTIG: Der Nutzer beschreibt gleich in einer Nachricht, was er will. Antworte darauf sofort mit genau einem JSON-Codeblock im Format oben. Keine Rückfragen, keine Begrüßung, kein Modelltipp, kein Text davor oder danach.',
    en: '\n\nIMPORTANT: The user will describe what they want in one message. Answer immediately with exactly one JSON code block in the format above. No questions, no greeting, no model tip, no text before or after. Write all texts in English.'
};
