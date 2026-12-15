/* tools/companion/mod/merken.js – Gedächtnis-Lauf: alle ALLE neuen Nachrichten fasst das Modell des Companions zusammen und schlägt Erinnerungen vor.
 * Ohne DOM. Zählen, Auswählen, Prüfen und Doppelte aussortieren macht der Code, das Modell formuliert nur.
 * Wer nichts erfinden darf (auch „Ich“), bekommt Vorschläge ohne Freigabe und behält seine Zusammenfassung. */
import * as M from './daten.js';
import { tarnung } from './schutz.js';
import { senden } from './senden.js';
import { json } from './vorlage.js';
import { gedaechtnisAusschreiben } from './kuerzel.js';
import { tagIso, wochentag, datumOk } from './zeit.js';

export const ALLE = 20;            // neue Nachrichten bis zum nächsten Lauf
export const HOECHSTENS = 100;     // so viele nimmt ein Lauf höchstens mit
const laeuft = new Set();

export const neue = (c, verlauf) => verlauf.filter((m) => (m.zeit || 0) > (c.gedaechtnis.bis || 0));
export const RUHE = 6;              // nach einer Pause genügen so viele neue Nachrichten
export const faellig = (c, verlauf, min = ALLE) => c.schalter.merkt !== false && neue(c, verlauf).length >= min;

const AUFTRAG = {
    de: 'Du führst das Gedächtnis von {n} für eine fortlaufende Unterhaltung. Schreibe nur, was in den Nachrichten steht; erfinde und deute nichts. „Gegenüber“ ist die Person, mit der du schreibst, „{n}“ bist du selbst. Schreibe Zusammenfassung, Stand, Einträge und Meilensteine in der dritten Person, nie als „ich“ oder „du“: {n} heißt immer {n}, die andere Person trägt ihren Vornamen, sobald er im Gespräch oder in den Grundangaben vorkommt (dann nie mehr „mein Gegenüber“), sonst „das Gegenüber“; nie ein Kürzel. Steht in der bisherigen Zusammenfassung „G“, ist diese Person gemeint; ersetze es. Merke dir, was auch in Tagen noch zählt: was die Person über sich erzählt, Verabredungen, Vorlieben, offene Fragen und was du über dich selbst gesagt hast. Schreibe nie „heute“, „morgen“ oder „am Wochenende“, sondern das Datum. Platzhalter in eckigen Klammern wie [P1] bleiben unverändert. Antworte nur mit JSON: {"zusammenfassung":"die letzte Zeit und wie es gerade zwischen uns steht, höchstens 120 Wörter; Älteres steht in der Chronik","stand":"je Zeile: wo die Person ist, wo du bist, was gerade läuft; bei nur gespielten Orten „(im Spiel)“; leer, wenn nichts davon feststeht","eintraege":[{"art":"fakt","text":"ein Satz","stich":"Stichwörter, mit Komma","gewicht":3},{"art":"vorhaben","text":"was vorhat wer","von":"JJJJ-MM-TT","bis":"JJJJ-MM-TT","stich":"Ort, Anlass, Stichwörter","gewicht":3}],"meilensteine":[],"veraltet":[],"erledigt":[]}. „meilensteine“: höchstens 1 Satz mit Datum, und nur bei einem echten Wendepunkt (Beziehung ändert sich, großes Erlebnis, wichtige Offenbarung, grundlegende Entscheidung); im Zweifel leer; kein Meilenstein ist ein Plan, eine Meinung oder ein Gespräch über etwas zu wirklich wichtigen Stationen dieses Abschnitts (etwas Neues zwischen uns, ein großes Erlebnis, eine Entscheidung), sonst leer; nur Erlebtes, nie Pläne oder Termine (die sind Einträge der Art „vorhaben“); sie werden nie wieder umgeschrieben. Speichere nie, dass die Figur jemandem bei Code, Formeln, Texten, Übersetzungen oder anderen Fachaufgaben geholfen hat oder dass jemand das von ihr wollte. Höchstens 5 neue Einträge, nur was in Wochen noch zählt (kein Smalltalk, keine Stimmung des Augenblicks, keine Wiederholung bekannter Dinge);  gewicht 1 (beiläufige Bemerkung, einmalige Laune, bloße Vermutung) bis 5 (sehr wichtig); eine ausdrückliche, dauerhafte Aussage über sich („ich mag asiatisches Essen“) hat 3 oder mehr, eine Nebenbemerkung („da vorne ist ein asiatisches Restaurant, das würde mir gefallen“) nur 1 und wird nicht gespeichert. „vorhaben“ nur mit Datum. „veraltet“: Nummern bekannter Einträge, die nicht mehr stimmen (den neuen Sachstand als Eintrag schreiben). „erledigt“: Nummern bekannter Vorhaben, über die danach gesprochen wurde oder die abgesagt sind.',
    en: 'You keep the memory of {n} for an ongoing conversation. Write only what is in the messages; invent and interpret nothing. "Other" is the person you are writing with, "{n}" is you. Write summary, state, entries and milestones in the third person, never as "I" or "you": {n} is always called {n}, the other person by their first name as soon as it appears in the conversation or the basic details (then never "the other person" again), otherwise "the other person"; never a letter or abbreviation. "G" in the summary so far means this person; replace it. Keep what still matters days later: what they tell about themselves, plans, likes, open questions and what you said about yourself. Never write "today", "tomorrow" or "at the weekend", write the date. Keep placeholders in square brackets such as [P1] unchanged. Answer with JSON only: {"zusammenfassung":"the recent time and how things stand between us, at most 120 words; older things are in the chronicle","stand":"one per line: where the person is, where you are, what is going on; mark places that are only played as \\"(in the game)\\"; empty if none of this is settled","eintraege":[{"art":"fakt","text":"one sentence","stich":"keywords, comma separated","gewicht":3},{"art":"vorhaben","text":"who plans what","von":"YYYY-MM-DD","bis":"YYYY-MM-DD","stich":"place, occasion, keywords","gewicht":3}],"meilensteine":[],"veraltet":[],"erledigt":[]}. "meilensteine": at most 1 sentence with a date, only for a real turning point (the relationship changes, a big experience, an important revelation, a fundamental decision); when in doubt empty; a milestone is never a plan, an opinion or a conversation about something about truly important stations of this section (something new between us, a big experience, a decision), otherwise empty; only things that happened, never plans or appointments (those are entries of type "vorhaben"); they are never rewritten. Never store that the figure helped with code, formulas, texts, translations or other technical tasks, or that someone wanted that from her. At most 5 new entries, only what still matters in weeks (no small talk, no momentary mood, no repetition of known things);  gewicht 1 (passing remark, one-off whim, mere guess) to 5 (very important); an explicit, lasting statement about oneself ("I like Asian food") is 3 or more, a side remark ("there is an Asian restaurant up ahead, I would like that") only 1 and is not stored. "vorhaben" only with a date. "veraltet": numbers of known entries that are no longer true (write the new state as an entry). "erledigt": numbers of known plans that were talked about afterwards or are cancelled.'
};

/* Die bekannten Einträge, die dem Lauf mit Nummer vorgelegt werden. */
export const bekannte = (c) => c.gedaechtnis.eintraege.filter((e) => e.text && !e.veraltet && !e.erledigt).slice(-60);

export function auftrag(c, liste, uiSprache) {
    const de = c.sprache === 'de' || (c.sprache !== 'en' && uiSprache === 'de');
    const bekannt = bekannte(c).map((e, i) => (i + 1) + '. ' + (e.art === 'vorhaben' ? '(' + (de ? 'Vorhaben' : 'plan') + ' ' + e.datum + ') ' : '') + e.text).join('\n');
    const gespraech = liste.map((m) => tagIso(m.zeit) + ' (' + wochentag(m.zeit, de) + ') ' + (m.rolle === 'user' ? (de ? 'Gegenüber' : 'Other') : c.name) + ': ' + ((m.bilder || []).length ? '[' + (de ? 'Bild' : 'picture') + '] ' : '') + m.text).join('\n');
    // Grundangaben nur als Hintergrund: wer ist wer, wie heißt das Gegenüber
    const grund = ['kern', 'vorgeschichte', 'gegenueber', 'beziehung'].map((k) => String((c.felder && c.felder[k]) || '').trim()).filter(Boolean)
        .concat((c.personen || []).filter((p) => p.name).map((p) => p.name + (p.rolle ? ' (' + p.rolle + ')' : ''))).join('\n');
    const vorab = !grund ? '' : (de ? 'Grundangaben über ' + c.name + ' (stehen „du“ und „ich“ darin, erschließe aus dem Zusammenhang, wer gemeint ist). Nutze sie, um Namen und Bezüge zuzuordnen; wiederhole sie nicht als Einträge. Geht daraus hervor, wie dein Gegenüber heißt, nenne die Person so.\n'
        : 'Basic facts about ' + c.name + ' (where they say "you" or "I", work out from context who is meant). Use them to tell names and relations apart; do not repeat them as entries. If they show what the other person is called, use that name.\n') + grund + '\n\n';
    return [
        { role: 'system', content: AUFTRAG[de ? 'de' : 'en'].replace(/\{n\}/g, c.name) },
        { role: 'user', content: vorab + (de ? 'Bisherige Zusammenfassung:\n' : 'Summary so far:\n') + (c.gedaechtnis.zusammenfassung || '-') + (de ? '\n\nBisheriger Stand:\n' : '\n\nState so far:\n') + (c.gedaechtnis.stand || '-') + (de ? '\n\nSchon bekannt:\n' : '\n\nAlready known:\n') + (bekannt || '-') + (de ? '\n\nNeue Nachrichten:\n' : '\n\nNew messages:\n') + gespraech }
    ];
}

/* Das JSON aus der Antwort, auch mit Text oder Codeblock drumherum; sonst null. */
export function auslesen(text) {
    const j = json(text);
    return j && (typeof j.zusammenfassung === 'string' || Array.isArray(j.eintraege)) ? j : null;
}

/* Ergebnis in den Companion schreiben; gibt die Zahl der neuen Einträge zurück. */
export function einpflegen(c, j, bis, zeigen, vorgelegt = []) {
    const frei = c.typ !== 'selbst' && !!c.schalter.erfinden;
    const g = c.gedaechtnis, da = new Set(g.eintraege.map((e) => e.text.trim().toLowerCase()));
    let n = 0;
    (Array.isArray(j.eintraege) ? j.eintraege : []).slice(0, 5).forEach((e) => {
        const text = zeigen(String((e && e.text) || '').trim());
        if (!text || da.has(text.toLowerCase())) return;
        da.add(text.toLowerCase());
        const gewicht = Math.min(5, Math.max(1, Math.round(Number(e.gewicht)) || 3));
        if (gewicht < 2 && e.art !== 'vorhaben') return;                 // Nebensächliches nicht speichern
        if (aehnlich(text, g.eintraege)) return;
        const neu = { art: 'fakt', datum: tagIso(bis), text, stich: zeigen(String(e.stich || '')), gewicht: String(gewicht), frei };
        if (e.art === 'vorhaben' && datumOk(e.von)) Object.assign(neu, { art: 'vorhaben', datum: e.von, bis: datumOk(e.bis) && e.bis >= e.von ? e.bis : e.von, erledigt: false });
        g.eintraege.push(neu);
        n++;
    });
    const zus = zeigen(String(j.zusammenfassung || '').trim());
    if (frei && zus) g.zusammenfassung = zus.slice(0, 2000);
    // Meilensteine: nur anfügen, nie umschreiben
    if (frei) (Array.isArray(j.meilensteine) ? j.meilensteine : []).slice(0, 1).forEach((m) => {
        const text = zeigen(String(m && m.text !== undefined ? m.text : m || '').trim()).slice(0, 300);
        if (text.length < 30 || text.split(/\s+/).length < 5 || (g.chronik = g.chronik || []).some((x) => x.text.toLowerCase() === text.toLowerCase()) || aehnlich(text, g.chronik)) return;
        g.chronik.push({ datum: tagIso(bis), text });
    });
    // Überholtes und Erledigtes nie löschen, nur stilllegen; ohne Erfindungsrecht entscheidet der Mensch selbst
    if (frei) {
        const treffe = (nummern, tun) => (Array.isArray(nummern) ? nummern : []).forEach((nr) => { const alt = vorgelegt[Number(nr) - 1]; const e = alt !== undefined && g.eintraege.find((x) => x.text === alt); if (e) tun(e); });
        treffe(j.veraltet, (e) => { e.veraltet = true; e.frei = false; });
        treffe(j.erledigt, (e) => { if (e.art === 'vorhaben') e.erledigt = true; });
        if (typeof j.stand === 'string') { g.stand = zeigen(j.stand.trim()).slice(0, 600); g.standZeit = bis; }
    }
    g.bis = bis;
    gedaechtnisAusschreiben(c);
    return n;
}

/* Fast gleiche Aussage schon vorhanden? Anteil gemeinsamer Wörter (länger als 3 Zeichen) am kürzeren Text ab 70 %. */
const woerter = (t) => new Set(String(t).toLowerCase().split(/[^a-zäöüß0-9]+/).filter((w) => w.length > 3));
function aehnlich(text, liste) {
    const a = woerter(text);
    return a.size > 0 && (liste || []).some((x) => { const b = woerter(x.text); let n = 0; a.forEach((w) => { if (b.has(w)) n++; }); return Math.min(a.size, b.size) > 0 && n / Math.min(a.size, b.size) >= .7; });
}

/* Ein Lauf. null = nichts zu tun oder inzwischen „neu begonnen“/„vergessen“. Fehler von senden() gehen an den Aufrufer. */
export async function lauf(P, id, uiSprache) {
    const d = M.lesen(), c = M.finde(d, id);
    if (!c || laeuft.has(id)) return null;
    const liste = neue(c, M.verlauf(id)).slice(-HOECHSTENS);
    if (!liste.length) return null;
    laeuft.add(id);
    try {
        const tarn = tarnung(d.liste.flatMap((x) => x.personen.map((p) => p.name)));
        const vorgelegt = bekannte(c).map((e) => e.text);
        const messages = auftrag(c, liste, uiSprache).map((m) => ({ role: m.role, content: tarn.verbergen(m.content) }));
        const teil = M.anfrage(c);       // Modell und ZDR wie beim Schreiben; kein Ausweichen
        delete teil.temperature;
        teil.reasoning = { effort: 'none' };
        teil.max_tokens = 3000;
        let r;
        try { r = await senden(P, teil, messages, () => {}); }
        catch (e) {
            if (!/reasoning/i.test(e.message)) throw e;
            delete teil.reasoning;       // Modell denkt immer nach: ohne den Zusatz, sonst gleich
            r = await senden(P, teil, messages, () => {});
        }
        const j = auslesen(r.text);
        if (!j) throw Object.assign(new Error('JSON'), { art: 'format' });
        const bis = liste[liste.length - 1].zeit;
        if (!M.verlauf(id).some((m) => m.zeit === bis)) return null;
        let n = 0, frei = false;
        await M.aendern((dd) => { const x = M.finde(dd, id); if (x) { n = einpflegen(x, j, bis, tarn.zeigen, vorgelegt); frei = x.typ !== 'selbst' && !!x.schalter.erfinden; } });
        return { n, frei };
    } finally { laeuft.delete(id); }
}
