/* tools/szenenwerkstatt/mod/prompt.js – was eine Figur vom Modell zu sehen bekommt, und wie ihr Beitrag gelesen und kopiert wird (ohne DOM).
 * Trennung des Wissens: nur der eigene Bogen, das eigene „Will heute“ und was in der Szene gesagt oder sichtbar getan wurde; Flüstern nur an die gemeinte Figur.
 * Gesprochenes und Handlung: Handlung steht zwischen *Sternchen*, alles andere ist wörtliche Rede. */
import { FELDER, finde } from './daten.js';
import { erinnerungen, linie } from './folgen.js';
import { verbergen, teileVon, muster } from './fremd.js';
import { ohneWiederholung } from './gesten.js';
import * as G from './gespraech.js';

const TITEL = {
    de: { kern: 'Wer du bist', vorgeschichte: 'Dein Leben bisher', wesen: 'Dein Wesen', sprechweise: 'So sprichst du', beispiele: 'Tonfall (Beispiele, nicht wiederholen)', grenzen: 'Was du weißt und was nicht', regeln: 'Gilt immer', tabus: 'Kommt nie vor', ziel: 'Was du im Leben willst', geheimnis: 'Dein Geheimnis (verrate es nicht von dir aus)' },
    en: { kern: 'Who you are', vorgeschichte: 'Your life so far', wesen: 'Your nature', sprechweise: 'How you speak', beispiele: 'Tone (examples, do not repeat)', grenzen: 'What you know and what not', regeln: 'Always applies', tabus: 'Never happens', ziel: 'What you want in life', geheimnis: 'Your secret (do not give it away on your own)' }
};
const SKALA = {
    de: { zurueck: 'Zurückhaltung (1 zurückhaltend, 5 anhimmelnd)', frech: 'Frechheit (1 sanft, 5 frech)', albern: 'Albernheit (1 ernst, 5 albern)', eigen: 'Eigensinn (1 nachgiebig, 5 eigensinnig)', schmollen: 'Schmollen (1 gelassen, 5 schmollend)', laenge: 'Länge deiner Antworten (1 kurz, 5 lang)', dialekt: 'Dialekt (1 Hochdeutsch, 5 stark)' },
    en: { zurueck: 'Reserve (1 reserved, 5 adoring)', frech: 'Cheek (1 gentle, 5 cheeky)', albern: 'Silliness (1 serious, 5 silly)', eigen: 'Stubbornness (1 yielding, 5 stubborn)', schmollen: 'Sulking (1 calm, 5 sulky)', laenge: 'Length of your answers (1 short, 5 long)', dialekt: 'Dialect (1 standard, 5 strong)' }
};
const S = {
    de: { du: (n) => 'Du bist ' + n + ', eine Figur in einer Romanszene. Du sprichst nur für dich selbst, nie für dein Gegenüber.', form: 'Antworte mit genau einem Beitrag. Schreib Handlungen und Gesten kurz zwischen *Sternchen*, alles außerhalb ist wörtlich gesprochen, ohne Anführungszeichen und ohne deinen Namen davor. Bring in jeder Antwort etwas Eigenes ein: einen Wunsch, eine Frage, eine Handlung oder Widerspruch. Regie-Hinweise in eckigen Klammern befolgst du, ohne sie zu erwähnen.', stil: (n) => 'Handlungen stehen immer in der dritten Person mit deinem Namen als Subjekt („' + n + ' tritt näher“), nie in der Ich-Form und nie in der Du-Form. Höchstens eine Handlung je Beitrag, und nur wenn sie etwas bewirkt. Sprich schlicht und passend zu Zeit und Ort der Geschichte, ohne blumige Vergleiche und ohne Pathos. Aussehen und Merkmale aus deiner Beschreibung sind Hintergrund: Erwähne sie nur, wenn der Augenblick es wirklich verlangt.', gesten: 'Diese Gesten hattest du schon. Wiederhole sie nicht, auch nicht abgewandelt', wissen: 'Dein Wissen', leute: 'Menschen, die du kennst', szene: 'Die Szene', ort: 'Ort', zeit: 'Zeit', lage: 'Ausgangslage', heute: 'Was du in dieser Begegnung willst (nur du weißt das)', gegenueber: 'Dir gegenüber', regie: 'Regie', fluester: 'Regie, nur für dich', erlebt: 'Was du bisher erlebt hast', geschieht: 'Es geschieht', anfang: '[Die Szene beginnt. Du fängst an.]', weiter: '[Sprich weiter.]', kurz: 'Länge: Halte deinen Beitrag kurz, höchstens zwei Sätze, höchstens eine kurze Handlung. Das gilt vor allen anderen Angaben zur Länge.', mittel: 'Länge: Dein Beitrag hat drei bis fünf Sätze. Das gilt vor allen anderen Angaben zur Länge.', lang: 'Länge: Du darfst ausführlich werden, sechs bis zehn Sätze. Das gilt vor allen anderen Angaben zur Länge.' },
    en: { du: (n) => 'You are ' + n + ', a character in a scene of a novel. You speak only for yourself, never for the other one.', form: 'Answer with exactly one contribution. Put actions and gestures briefly between *asterisks*, everything outside is spoken aloud, without quotation marks and without your name in front. Bring something of your own into every answer: a wish, a question, an action or disagreement. Follow stage directions in square brackets without mentioning them.', stil: (n) => 'Actions are always in the third person with your name as the subject ("' + n + ' steps closer"), never in the first or second person. At most one action per contribution, and only if it changes something. Speak plainly and in keeping with the time and place of the story, without flowery comparisons or pathos. Looks and features from your description are background: mention them only when the moment really calls for it.', gesten: 'You have already used these gestures. Do not repeat them, not even in a variation', wissen: 'What you know', leute: 'People you know', szene: 'The scene', ort: 'Place', zeit: 'Time', lage: 'Situation', heute: 'What you want from this encounter (only you know this)', gegenueber: 'Facing you', regie: 'Direction', fluester: 'Direction, only for you', erlebt: 'What you have experienced so far', geschieht: 'What happens', anfang: '[The scene begins. You start.]', weiter: '[Go on.]', kurz: 'Length: keep your contribution short, two sentences at most and at most one short action. This overrides any other length setting.', mittel: 'Length: your contribution has three to five sentences. This overrides any other length setting.', lang: 'Length: you may go into detail, six to ten sentences. This overrides any other length setting.' }
};
export const andere = (seite) => (seite === 'a' ? 'b' : 'a');
export const nameVon = (d, szene, seite) => (finde(d, szene[seite]) || {}).name || (szene.namen || {})[seite] || '?';

function system(d, szene, seite, verlauf, lang) {
    const L = S[lang], f = finde(d, szene[seite]);
    const gesagt = verlauf.map((b) => b.text).join(' ').toLowerCase();
    const teile = [L.du(f.name), L.form, L.stil(f.name)];
    FELDER.forEach((k) => { if (f.felder[k]) teile.push(TITEL[lang][k] + ':\n' + f.felder[k]); });
    const gespraech = G.block(G.gilt(d, szene), lang); if (gespraech) teile.push(gespraech);
    const stufen = f.regler.filter((r) => !(szene.laenge && r.key === 'laenge')).map((r) => r.saetze[r.stufe - 1] || (r.stufe === 3 ? '' : SKALA[lang][r.key] + ': ' + r.stufe + '/5')).filter(Boolean);
    if (stufen.length) teile.push(stufen.join('\n'));
    const wissen = f.wissen.filter((w) => w.text && (w.immer || String(w.titel).toLowerCase().split(',').some((x) => x.trim() && gesagt.includes(x.trim()))));
    if (wissen.length) teile.push(L.wissen + ':\n' + wissen.map((w) => '- ' + (w.titel ? w.titel + ': ' : '') + w.text).join('\n'));
    const leute = f.personen.filter((p) => p.name);
    if (leute.length) teile.push(L.leute + ':\n' + leute.map((p) => '- ' + [p.name, p.rolle, p.notiz].filter(Boolean).join(', ')).join('\n'));
    const erlebt = erinnerungen(d, szene, f.id);
    if (erlebt.length) teile.push(L.erlebt + ':\n' + erlebt.map((x) => '- ' + x).join('\n'));
    const bild = [['ort', szene.ort], ['zeit', szene.zeit], ['lage', szene.lage]].filter((x) => x[1]).map((x) => L[x[0]] + ': ' + x[1]);
    teile.push(L.szene + ':\n' + bild.concat(L.gegenueber + ': ' + nameVon(d, szene, andere(seite))).join('\n'));
    const heute = (szene.heute || {})[seite];
    if (heute) teile.push(L.heute + ':\n' + heute);
    const gesten = bisherigeGesten(d, szene, f.id, verlauf);
    if (gesten.length) teile.push(L.gesten + ':\n' + gesten.map((x) => '- ' + x).join('\n'));
    if (L[szene.laenge]) teile.push(L[szene.laenge]);
    return teile.join('\n\n');
}

/* alle Handlungen dieser Figur auf diesem Weg, die neuesten zuletzt */
function alleTaten(d, szene, figId, verlauf) {
    return linie(d, szene).map((s) => [s, s.beitraege]).concat([[szene, verlauf]])
        .flatMap(([s, liste]) => liste.filter((b) => b.wer !== 'regie' && s[b.wer] === figId).flatMap((b) => teile(b.text).filter((t) => t.tat).map((t) => t.text)));
}
/* neuer Beitrag von `seite` an Stelle `bis`, ohne schon gemachte Gesten */
export const entdoppeln = (d, szene, seite, bis, text) => ohneWiederholung(text, alleTaten(d, szene, szene[seite], szene.beitraege.slice(0, bis)));

/* die letzten acht Handlungen dieser Figur auf diesem Weg (frühere Szenen und `verlauf`), ohne Doppelte; gezählt vom Code, nicht vom Modell */
function bisherigeGesten(d, szene, figId, verlauf) {
    return [...new Set(alleTaten(d, szene, figId, verlauf).reverse())].slice(0, 8);
}

/* Nachrichten für den nächsten Beitrag von `seite`; `bis` = Anzahl der Beiträge davor (zum Neuerzeugen). Eigene Beiträge sind „assistant“. */
export function nachrichten(d, szene, seite, bis, lang) {
    const L = S[lang], verlauf = szene.beitraege.slice(0, bis).filter((b) => b.wer !== 'regie' || !b.an || b.an === seite);
    const liste = [];
    const dazu = (role, content) => { const l = liste[liste.length - 1]; if (l && l.role === role) l.content += '\n' + content; else liste.push({ role, content }); };
    verlauf.forEach((b) => {
        if (b.wer === 'regie') dazu('user', '[' + (b.von === 'erzaehler' ? L.geschieht : b.an ? L.fluester : L.regie) + ': ' + b.text + ']');
        else dazu(b.wer === seite ? 'assistant' : 'user', b.text);
    });
    if (!liste.length || liste[0].role === 'assistant') liste.unshift({ role: 'user', content: L.anfang });
    if (liste[liste.length - 1].role === 'assistant') liste.push({ role: 'user', content: L.weiter });
    return verbergen(d, szene, seite, [{ role: 'system', content: system(d, szene, seite, verlauf, lang) }].concat(liste), lang);
}

export const rufname = (name) => teileVon(name)[0] || name;      // für knappe Knöpfe: ohne „Das“, „Meister“ …

/* Wer ist als Nächstes dran: die andere Figur als die zuletzt sprechende, am Anfang A. Kam seitdem Regie oder ein Einschub, der an eine gerichtet ist
 * oder nur eine der beiden nennt, antwortet diese (neueste Angabe zuerst). */
export function naechster(szene, d) {
    if (!szene.beitraege.some((b) => b.wer !== 'regie')) return 'a';      // die Szene fängt immer A an
    let i = szene.beitraege.length - 1;
    for (; i >= 0 && szene.beitraege[i].wer === 'regie'; i--) {
        const b = szene.beitraege[i];
        if (b.an) return b.an;
        const genannt = d ? ['a', 'b'].filter((x) => {
            const eigene = teileVon(nameVon(d, szene, x)), fremde = teileVon(nameVon(d, szene, andere(x)));
            const nur = eigene.filter((w) => !fremde.includes(w));
            return nur.length && b.text.search(muster(nur)) >= 0;
        }) : [];
        if (genannt.length === 1) return genannt[0];
    }
    return andere(szene.beitraege[i].wer);
}

/* Modellantwort säubern: vorangestellten Namen und umschließende Anführungszeichen weg. */
export function saeubern(text, name) {
    let s = String(text).trim();
    const vorne = [name + ':', '**' + name + ':**', '**' + name + '**:'].find((v) => s.toLowerCase().startsWith(v.toLowerCase()));
    if (vorne) s = s.slice(vorne.length).trim();
    if (/^["„“].*["“”]$/s.test(s) && !/["„“”]/.test(s.slice(1, -1))) s = s.slice(1, -1).trim();
    return handlungMarkieren(s, name);
}

/* Fehlen die Sternchen ganz, aber der Beitrag beginnt mit einem Satz in der dritten Person mit dem eigenen Namen („Narziss führt den Blick …“),
   gilt dieser erste Satz als Handlung und bekommt sie nachträglich. Alles andere bleibt unverändert. */
export function handlungMarkieren(text, name) {
    const s = String(text), vorname = String(name || '').trim().split(/\s+/)[0];
    if (!vorname || s.includes('*')) return s;
    const m = s.match(new RegExp('^(' + vorname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\p{Ll}[^.!?]*\\.)(\\s+\\S[\\s\\S]*)?$', 'u'));
    return m ? '*' + m[1] + '*' + (m[2] || '') : s;
}

/* Beitrag in Stücke teilen: {tat: true|false, text} */
export function teile(text) {
    return String(text).split(/(\*[^*]+\*)/).map((x) => x.trim()).filter(Boolean)
        .map((x) => (/^\*[^*]+\*$/.test(x) ? { tat: true, text: x.slice(1, -1).trim() } : { tat: false, text: x }));
}

/* Kopf des Skripts: Titel, Ort, Zeit und je Figur die Modelle, die ihre Beiträge geschrieben haben (ältere Beiträge haben keines gespeichert). */
export function kopf(d, szene) {
    const L = szene.sprache === 'en' ? { ort: 'Place', zeit: 'Time', fehlt: 'not recorded' } : { ort: 'Ort', zeit: 'Zeit', fehlt: 'nicht erfasst' };
    const zeilen = [szene.titel || nameVon(d, szene, 'a') + ' & ' + nameVon(d, szene, 'b')];
    if (szene.ort) zeilen.push(L.ort + ': ' + szene.ort);
    if (szene.zeit) zeilen.push(L.zeit + ': ' + szene.zeit);
    ['a', 'b'].forEach((seite) => {
        const eigene = szene.beitraege.filter((b) => b.wer === seite);
        if (eigene.length) zeilen.push(nameVon(d, szene, seite) + ': ' + Array.from(new Set(eigene.map((b) => b.modell || L.fehlt))).join(', '));
    });
    return zeilen.join('\n');
}

/* Skript „Name: Text“, nur Code: Sätze wortgetreu, Handlungen in Klammern; Regie nur mit `regie`, an ihrer Stelle in eckigen Klammern. */
export function skript(d, szene, anfuehrung, nur, regie) {
    const [auf, zu] = szene.sprache === 'en' ? ['“', '”'] : ['„', '“'];
    const R = szene.sprache === 'en' ? { erz: 'Narrator', alle: 'Direction', nur: (n) => 'Direction, only ' + n } : { erz: 'Erzähler', alle: 'Regie', nur: (n) => 'Regie, nur ' + n };
    return (nur || szene.beitraege).filter((b) => regie || b.wer !== 'regie' || b.von === 'erzaehler')
        .map((b) => (b.wer === 'regie' ? '[' + (b.von === 'erzaehler' ? R.erz : b.an ? R.nur(nameVon(d, szene, b.an)) : R.alle) + ': ' + b.text + ']' : nameVon(d, szene, b.wer) + ': ' + teile(b.text).map((t) => (t.tat ? '(' + t.text + ')' : anfuehrung ? auf + t.text + zu : t.text)).join(' ')))
        .join('\n\n');
}
