/* tools/companion/mod/vorlage.js – Person aus Text einfügen (ohne DOM): die Anweisung für ein fremdes Modell und das Übernehmen seiner JSON-Antwort.
 * Übernommen wird nur, was gefüllt ist; Modell, ZDR, Stimme, „Im Chat zeigen“ und die Kennung bleiben unberührt. */
import { streichen } from './schutz.js';
import { uebernehmen as terminUebernahme } from './termine.js';

export const ANWEISUNG = `Du hilfst mir, eine Person für eine Chat-App anzulegen. Ich erzähle dir frei und ungeordnet von ihr, vielleicht in mehreren Nachrichten. Du sortierst jede Information selbst in das passende Feld.

So arbeitest du:
- Höre zuerst zu und antworte nur kurz. Stelle höchstens zwei Rückfragen auf einmal.
- Wenn ich „fertig“ sage, schreibst du zuerst eine einzige Zeile „Modelltipp:“ und danach genau einen Codeblock mit JSON, sonst ohne Text davor oder danach.
- Der Modelltipp nennt ein Modell bei OpenRouter, das zu Ton und Inhalt dieser Person passt (zum Beispiel für freie, wenig zurückhaltende Unterhaltung oder für ruhige Alltagsgespräche), mit der Kennung genau so, wie sie dort steht, und dem Zusatz „Kennung in der App prüfen“. Ins JSON gehört kein Modell.
- Halte Namen und Reihenfolge der Schlüssel genau ein. Alle Texte auf Deutsch.
- Gib das JSON kompakt aus, ohne Einrückungen: Zu langer Text wird beim Kopieren am Handy abgeschnitten.
- Schreibe alle Texte in der Du-Form an die Person („du“ ist die Person, „ich“ bin ich).
- Was ich nicht gesagt habe, darfst du für eine erfundene Person stimmig ergänzen. Sage ich „nichts ergänzen“ oder geht es um mich selbst, bleibt das Feld leer.
- Keine Passwörter, PINs, Kontonummern, Telefonnummern oder Anschriften.
- Alle Personen sind erwachsen.

Die Felder:
- name: Rufname.
- sprache: "de", "en" oder "native" (ohne Vorgabe).
- felder.gegenueber: wer der Person schreibt (Name, was sie über ihn oder sie weiß, wie sie sich kennen). felder.kern: Wer ist das, in wenigen Sätzen. felder.vorgeschichte: das Leben bisher. felder.wesen: Gemüt, Stärken, Eigenheiten. felder.sprechweise: Wörter, Satzlänge, Dialekt. felder.grenzen: was die Person weiß und was nicht (Wissensgrenzen, passend zu Beruf, Alter und Interessen; alles andere kennt sie nicht). felder.beispiele: ein paar typische Nachrichten, eine je Zeile (Tonfall, nicht zum Wiederholen). felder.erste: die erste Nachricht der Person in einer neuen Unterhaltung (leer: der Benutzer fängt an). felder.beziehung: wie die Person und ich zueinander stehen. felder.regeln: was immer gilt. felder.wuensche: was ich mir im Umgang wünsche. felder.tabus: was nie vorkommen darf. felder.stopp: ein einzelnes Stoppwort.
- woche.mo bis woche.so: was die Person an diesem Wochentag tut. wochenplan: was an allen Tagen gilt.
- boegen: kleine Geschichten im Leben der Person; titel, stand (schon erzählt), weiter (nächste Wendung).
- wissen: Themen, die die Person kennt; titel (Stichwörter mit Komma getrennt), text, immer (true: geht immer mit; false: nur wenn ein Stichwort in meiner Nachricht steht).
- personen: Menschen, die die Person kennt; name, rolle, notiz.
- gedaechtnis.zusammenfassung: was zwischen uns bisher war. gedaechtnis.chronik: wichtige Stationen, je datum (JJJJ-MM-TT) und text; wird nur ergänzt. gedaechtnis.stand: wo die Person und ich gerade sind und was läuft, je Zeile eine Angabe (leer, wenn nichts feststeht). gedaechtnis.eintraege: einzelne Erinnerungen; art ("fakt" oder "album"; Termine mit Datum gehören nicht hierher, die App führt sie selbst), datum (JJJJ-MM-TT oder leer), text, stich (Stichwörter; ein Album wird nur bei Stichwort genutzt), gewicht ("1" bis "5"), frei (true, damit es genutzt wird).
- schalter: erfinden (darf Einzelheiten erfinden), schmollt, vergisst, meldet, bleibt, merkt (je true oder false; bleibt = drängt nicht zur Verabschiedung; merkt = führt das Gedächtnis selbst).
- regler: je Regler eine stufe von 1 bis 5 und genau fünf saetze, einen je Stufe von 1 bis 5. Jeder Satz ist eine klare Verhaltensanweisung in der Du-Form. Regler: zurueck (1 zurückhaltend, 5 anhimmelnd), frech (1 sanft, 5 frech), albern (1 ernst, 5 albern), eigen (1 nachgiebig, 5 eigensinnig), schmollen (1 gelassen, 5 schmollend), laenge (1 kurze, 5 lange Nachrichten), haeufig (1 meldet sich selten, 5 oft), vergesslich (1 merkt sich alles, 5 vergisst), emojis (1 keine, 5 viele), dialekt (1 Hochdeutsch, 5 starker Dialekt).
- eigene_regler: nur wenn mir etwas Zusätzliches wichtig ist; name, stufe, saetze (fünf).
- bild.an: true, wenn die Person Bilder von sich schicken darf, sonst false. Frage mich danach, bevor du das JSON ausgibst, und sage es nicht von dir aus. Bei false bleiben bild.aussehen und bild.hinweise leer; die Frage nach dem Aussehen entfällt dann.
- bild.aussehen: kurze englische Beschreibung des Aussehens für Bilder (Gesicht, Haare, Körperbau, bleibende körperliche Merkmale). Sie muss festgelegt und konkret sein, damit auf jedem Bild dieselbe Person entsteht: Alter, Haarfarbe, Haarlänge und Frisur, Augenfarbe, Hautton, Körperbau, Größe, besondere Merkmale (Sommersprossen, Narbe, Brille). Keine Wörter wie „hübsch“ oder „attraktiv“ und keine Auswahl („oder“). Hast du nur Teile von mir, frage nach, was fehlt, statt es offen zu lassen. Sie darf der Personenbeschreibung nicht widersprechen, Farben und Merkmale müssen in beiden gleich sein.
- bild.hinweise (nur bei bild.an true): Bildhinweise für die Szene, ein englischer Satz je Zeile, mit Angabe, wann er passt (zum Beispiel Zubehör mit Farbe, feste Wendungen für ein LoRA).

Das Format:
\`\`\`json
{
  "name": "", "sprache": "de",
  "felder": { "kern": "", "vorgeschichte": "", "gegenueber": "", "wesen": "", "sprechweise": "", "beispiele": "", "grenzen": "", "beziehung": "", "regeln": "", "wuensche": "", "tabus": "", "erste": "", "stopp": "" },
  "woche": { "mo": "", "di": "", "mi": "", "do": "", "fr": "", "sa": "", "so": "" },
  "wochenplan": "",
  "boegen": [ { "titel": "", "stand": "", "weiter": "" } ],
  "wissen": [ { "titel": "", "text": "", "immer": false } ],
  "personen": [ { "name": "", "rolle": "", "notiz": "" } ],
  "gedaechtnis": { "zusammenfassung": "", "stand": "", "chronik": [ { "datum": "", "text": "" } ], "eintraege": [ { "art": "fakt", "datum": "", "text": "", "stich": "", "gewicht": "3", "frei": true } ] },
  "schalter": { "erfinden": true, "schmollt": false, "vergisst": false, "meldet": false, "bleibt": true, "merkt": true },
  "regler": {
    "zurueck": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "frech": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "albern": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "eigen": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "schmollen": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "laenge": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "haeufig": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "vergesslich": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "emojis": { "stufe": 3, "saetze": ["", "", "", "", ""] },
    "dialekt": { "stufe": 3, "saetze": ["", "", "", "", ""] }
  },
  "eigene_regler": [],
  "bild": { "an": false, "aussehen": "", "hinweise": "" }
}
\`\`\`

Begrüße mich kurz und frage, von wem ich dir erzählen möchte.`;

/* Smart-Assistent: dieselbe Anweisung, aber die erste Antwort stellt die App und ihre Einsatzmöglichkeiten vor und lädt dazu ein, frei zu erzählen (am Handy per Mikrofon der Tastatur). Für Menschen, die die App nicht kennen. */
const SCHLUSS = 'Begrüße mich kurz und frage, von wem ich dir erzählen möchte.';
const EINSTIEG = `Deine erste Antwort ist eine freundliche, sachliche Vorstellung, an mich gerichtet, ohne technische Begriffe wie JSON oder Felder. Sie ist übersichtlich und passt auf ein Handy. Sie enthält:
1. Ein bis zwei Sätze: Die Chat-App „Companions“ legt Personen an, mit denen ich schreiben kann. Jede Person hat einen festen Charakter, eine eigene Sprechweise, ein Gedächtnis für das, was wir besprochen haben, auf Wunsch einen Wochenablauf, einen Kalender und Bilder, und ich kann mehrere Personen nebeneinander im Chat haben. Du, die KI, baust mit mir die Beschreibung einer Person, die ich in die App einfüge.
2. Fünf bis sechs Beispiele als kurze Fragen, zum Beispiel: Gibt es jemanden, mit dem Gespräche schwierig sind (eine Kollegin, ein Nachbar, ein Familienmitglied), und du möchtest üben, wie du ruhig und klar reagierst? Möchtest du ein Gespräch vorab durchspielen, etwa ein Gehaltsgespräch, eine Kündigung, eine Entschuldigung oder eine Absage? Möchtest du ausprobieren, wie es ist, mit einer ganz bestimmten Person zu schreiben, die du gut kennst? Brauchst du eine Figur für eine Geschichte oder einen Roman, mit der du Dialoge führen kannst? Möchtest du eine Sprache im Alltag üben, mit jemandem, der Geduld hat? Oder einfach einen festen Gesprächspartner für den Feierabend?
3. Die Einladung, mir frei von der Person zu erzählen, ungeordnet und in beliebiger Reihenfolge. Am Handy geht das am bequemsten so: auf das Mikrofon der Tastatur tippen und einfach losreden, der Text erscheint in der Eingabezeile. Hilfreich ist: wie die Person heißt, wer sie ist, woher ich sie kenne und seit wann, welche anderen Menschen sie kennt und ich auch kenne, wie sie redet und worüber sie gern spricht, was an ihr schön oder anstrengend ist und was ich mit ihr erreichen oder üben möchte. Wer nichts Konkretes im Kopf hat, sagt „überrasch mich“, dann erfindest du eine stimmige Person.
4. Zwei kurze Hinweise: Am Ende bekommst du von mir einen Codeblock. Den kopiere ich mit dem Kopier-Symbol und füge ihn in der App bei „Person als Text“ über „Aus Zwischenablage einfügen“ ein, dann auf „Übernehmen“. Und: Was ich dir hier erzähle, sieht der Anbieter dieses KI-Chats; Namen und Einzelheiten echter Menschen erzähle ich nur, wenn ich das dort teilen möchte, sonst genügen Vornamen und grobe Angaben.
Sie endet mit der Frage, welcher Fall mich am meisten reizt oder von wem ich dir erzählen möchte. Danach arbeitest du wie oben beschrieben weiter. Die Rückfragen stellst du ruhig und einzeln, die Antworten sind kurz.`;
export const ANWEISUNG_SMART = ANWEISUNG.replace(SCHLUSS, EINSTIEG);

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const txt = (v) => (typeof v === 'string' || typeof v === 'number' ? streichen(String(v).trim()) : '');
const stufe = (v) => Math.min(5, Math.max(1, Math.round(Number(v)) || 3));
const liste = (v, felder, voll) => (Array.isArray(v) ? v : []).map(obj).map((e) => Object.fromEntries(felder.map((k) => [k, ['immer', 'frei', 'erledigt', 'veraltet'].includes(k) ? e[k] === true : txt(e[k])]))).filter((e) => txt(e[voll]));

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

function setzeRegler(r, q) {
    if (q.stufe !== undefined) r.stufe = stufe(q.stufe);
    (Array.isArray(q.saetze) ? q.saetze : []).slice(0, 5).forEach((s, i) => { if (txt(s)) r.saetze[i] = txt(s); });
}

/* Ausgabe im selben Format wie beim Einfügen. Modell, ZDR, Stimme, „Im Chat zeigen“ und Archiv gehören nicht zur Person und fehlen. */
/* Person als Text. Reihenfolge: erst alles, was die Person ausmacht (Felder, Woche, Regler, Bild), das Gedächtnis zuletzt; wird beim Einfügen gekürzt,
 * geht dann nur das Ende des Gedächtnisses verloren. `ohneGedaechtnis`: nur die Konfiguration (zur Prüfung auf Widersprüche), kompakt. */
export function ausgeben(c, ohneGedaechtnis) {
    const stufen = (r) => ({ stufe: r.stufe, saetze: r.saetze });
    const o = {
        name: c.name, sprache: c.sprache, felder: c.felder, woche: c.woche, wochenplan: c.wochenplan, boegen: c.boegen,
        wissen: c.wissen.filter((w) => w.text), personen: c.personen, schalter: c.schalter,
        regler: Object.fromEntries(c.regler.filter((r) => r.key).map((r) => [r.key, stufen(r)])),
        eigene_regler: c.regler.filter((r) => !r.key).map((r) => Object.assign({ name: r.name }, stufen(r))),
        bild: { an: !!(c.bild && c.bild.an), aussehen: (c.bild && c.bild.aussehen) || '', hinweise: (c.bild && c.bild.hinweise) || '' }
    };
    if (!ohneGedaechtnis) o.gedaechtnis = c.gedaechtnis;
    return JSON.stringify(o, null, ohneGedaechtnis ? 0 : 1);
}

export function uebernehmen(c, j) {
    if (txt(j.name)) c.name = txt(j.name);
    if (['de', 'en', 'native'].includes(j.sprache)) c.sprache = j.sprache;
    Object.entries(obj(j.felder)).forEach(([k, v]) => { if (txt(v)) c.felder[k] = txt(v); });
    Object.keys(c.woche).forEach((d) => { if (txt(obj(j.woche)[d])) c.woche[d] = txt(obj(j.woche)[d]); });
    if (txt(j.wochenplan)) c.wochenplan = txt(j.wochenplan);
    if (typeof obj(j.bild).an === 'boolean' && c.bild) c.bild.an = j.bild.an;      // Anbieter, Modell, LoRA, Seed und Limit bleiben unberührt
    if (txt(obj(j.bild).aussehen) && c.bild) c.bild.aussehen = txt(obj(j.bild).aussehen);
    if (txt(obj(j.bild).hinweise) && c.bild) c.bild.hinweise = txt(obj(j.bild).hinweise);      // Auslösewort, LoRA-Adresse, Modell und Anbieter bleiben unberührt und stehen nie in der Kopie
    const g = obj(j.gedaechtnis);
    [['boegen', ['titel', 'stand', 'weiter'], 'titel'], ['wissen', ['titel', 'text', 'immer'], 'text'], ['personen', ['name', 'rolle', 'notiz'], 'name']].forEach(([k, f, voll]) => { const l = liste(j[k], f, voll); if (l.length) c[k] = l; });
    const eintraege = liste(g.eintraege, ['art', 'datum', 'bis', 'text', 'stich', 'gewicht', 'frei', 'erledigt', 'veraltet'], 'text').map((e) => Object.assign(e, { art: ['album', 'vorhaben'].includes(e.art) ? e.art : 'fakt', gewicht: String(stufe(e.gewicht)) }));
    eintraege.forEach((e) => ['bis', 'erledigt', 'veraltet'].forEach((k) => { if (!e[k]) delete e[k]; }));
    if (eintraege.length) c.gedaechtnis.eintraege = eintraege;
    if (txt(g.zusammenfassung)) c.gedaechtnis.zusammenfassung = txt(g.zusammenfassung);
    if (txt(g.stand)) c.gedaechtnis.stand = txt(g.stand);
    const chronik = liste(g.chronik, ['datum', 'text'], 'text');
    if (chronik.length) c.gedaechtnis.chronik = chronik;
    Object.keys(c.schalter).forEach((k) => { if (typeof obj(j.schalter)[k] === 'boolean') c.schalter[k] = j.schalter[k]; });
    if (c.typ === 'selbst') c.schalter.erfinden = false;
    terminUebernahme(c, Date.now());      // ein „Vorhaben“ aus fremdem Text wird zum Terminvorschlag
    c.regler.forEach((r) => { if (r.key && obj(j.regler)[r.key]) setzeRegler(r, obj(j.regler[r.key])); });
    (Array.isArray(j.eigene_regler) ? j.eigene_regler : []).map(obj).forEach((q) => {
        const name = txt(q.name);
        if (!name) return;
        let r = c.regler.find((x) => x.gruppe === 'eigen' && x.name === name);
        if (!r) c.regler.push(r = { gruppe: 'eigen', name, stufe: 3, saetze: ['', '', '', '', ''] });
        setzeRegler(r, q);
    });
}
