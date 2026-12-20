/* tools/szenenwerkstatt/mod/lokal.js – „Mit Modell ausfüllen“ mit einem lokalen Modell (LiteRT-LM, ohne DOM).
 * Ein kleines Modell schafft kein ganzes Figuren-JSON auf einmal. Darum eine Figur in vier kurzen Schritten mit je wenigen Feldern;
 * die Teile werden zu einem JSON im üblichen Format zusammengesetzt. Regler-Sätze bleiben die Vorgaben, nur die Stufen kommen vom Modell. */
import { json } from './vorlage.js';

const EIN = {
    de: 'Antworte nur mit einem JSON-Objekt, kompakt, ohne Text davor oder danach. Alle Texte auf Deutsch, in der Du-Form an die Figur. Die Figur ist erfunden und erwachsen. ',
    en: 'Answer with one compact JSON object only, no text before or after. All texts in English, addressing the character as "you". The character is invented and an adult. '
};
const GRUPPEN = 'taeter, narzisst, denker, rebell, held, schurke, komisch';
const SCHRITTE = [
    { id: 'kern', de: 'Felder: name (Rufname), unterzeile (wenige Wörter: Herkunft und Typ), gruppe (genau eine von: ' + GRUPPEN + '), geschlecht (w, m oder x), kern (wer die Figur ist, 2-3 Sätze), vorgeschichte (das Leben bisher, 2-3 Sätze).',
        en: 'Fields: name, unterzeile (few words: origin and type), gruppe (exactly one of: ' + GRUPPEN + '), geschlecht (w, m or x), kern (who the character is, 2-3 sentences), vorgeschichte (life so far, 2-3 sentences).',
        form: { name: '', unterzeile: '', gruppe: '', geschlecht: '', felder: { kern: '', vorgeschichte: '' } } },
    { id: 'wesen', de: 'Felder in "felder": wesen (Gemüt, Stärken, Eigenheiten), sprechweise (Wörter, Satzlänge, Dialekt), beispiele (3 typische Sätze, einer je Zeile mit \\n), grenzen (was die Figur weiß und was nicht), geheimnis (ein Geheimnis), ziel (was sie will).',
        en: 'Fields in "felder": wesen (temper, strengths, quirks), sprechweise (words, sentence length, dialect), beispiele (3 typical sentences, one per line with \\n), grenzen (what the character knows and does not), geheimnis (a secret), ziel (what they want).',
        form: { felder: { wesen: '', sprechweise: '', beispiele: '', grenzen: '', geheimnis: '', ziel: '' } } },
    { id: 'welt', de: 'Höchstens 3 Einträge je Liste. wissen: Themen, die die Figur kennt (titel = Stichwörter mit Komma, text, immer = false). personen: Menschen, die sie kennt (name, rolle, notiz).',
        en: 'At most 3 entries per list. wissen: topics the character knows (titel = keywords separated by commas, text, immer = false). personen: people they know (name, rolle, notiz).',
        form: { wissen: [{ titel: '', text: '', immer: false }], personen: [{ name: '', rolle: '', notiz: '' }] } },
    { id: 'regler', de: 'Gib je Regler eine Zahl von 1 bis 5: zurueck (1 zurückhaltend, 5 anhimmelnd), frech (1 sanft, 5 frech), albern (1 ernst, 5 albern), eigen (1 nachgiebig, 5 eigensinnig), schmollen (1 gelassen, 5 schmollend), laenge (1 knapp, 5 ausführlich), dialekt (1 Hochsprache, 5 starker Dialekt).',
        en: 'Give one number from 1 to 5 per slider: zurueck (1 reserved, 5 adoring), frech (1 gentle, 5 cheeky), albern (1 serious, 5 silly), eigen (1 yielding, 5 stubborn), schmollen (1 calm, 5 sulky), laenge (1 terse, 5 detailed), dialekt (1 standard speech, 5 strong dialect).',
        form: { zurueck: 3, frech: 3, albern: 3, eigen: 3, schmollen: 3, laenge: 3, dialekt: 3 } }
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
        ['zurueck', 'frech', 'albern', 'eigen', 'schmollen', 'laenge', 'dialekt'].forEach((k) => {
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
