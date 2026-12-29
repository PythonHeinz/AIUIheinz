/* tools/szenenwerkstatt/mod/folgen.js – der Erzähler nach „Szene beenden“ und die Linie der Szenen (ohne DOM). Der Erzähler kennt beide Bögen samt
 * Geheimnissen. Er schreibt, was sich geändert hat, je Figur eine Erinnerung (nur was sie selbst erlebt hat) und zwei Vorschläge, wie es weitergeht.
 * Eine Figur kennt in späteren Szenen nur ihre Erinnerungen aus der eigenen Linie (Vorgänger der Szene, nicht die Nachbarzweige). */
import { finde } from './daten.js';
import { nameVon } from './prompt.js';
import { json } from './vorlage.js';

const S = {
    de: {
        system: 'Du bist der Erzähler eines Romans. Du kennst beide Figuren samt ihren Geheimnissen. Lies die Szene und antworte mit genau einem JSON-Codeblock, ohne Text davor oder danach, in diesem Format:\n{"aenderung":"","erinnerung":{"a":"","b":""},"vorschlaege":[{"titel":"","text":"","ort":"","zeit":"","lage":""},{"titel":"","text":"","ort":"","zeit":"","lage":""}]}\naenderung: was sich durch die Szene für die Geschichte geändert hat, zwei bis vier Sätze.\nerinnerung.a und erinnerung.b: was diese Figur aus der Szene mitnimmt, in der Du-Form an sie, höchstens drei Sätze. Nur was sie selbst gesehen, gehört, gesagt, getan oder gefühlt haben kann; niemals das Geheimnis, die Absicht oder eine nur an die andere gerichtete Regie.\nvorschlaege: zwei deutlich verschiedene Wege, wie es weitergeht. titel: wenige Wörter. text: kurzer Erzähltext, vier bis sechs Sätze. ort und zeit: wo und wann die nächste Szene spielt, je wenige Wörter, passend zur lage. lage: Ausgangslage der nächsten Szene in ein bis zwei Sätzen, nur was beide sehen oder wissen.',
        figur: 'Figur', ziel: 'Ziel', geheimnis: 'Geheimnis', heute: 'Wollte in dieser Szene', ort: 'Ort', zeit: 'Zeit', lage: 'Ausgangslage', bisher: 'Bisher erlebt', szene: 'Die Szene', regie: 'Regie', nur: 'Regie, nur für '
    },
    en: {
        system: 'You are the narrator of a novel. You know both characters including their secrets. Read the scene and answer with exactly one JSON code block, no text before or after, in this format (keys stay German):\n{"aenderung":"","erinnerung":{"a":"","b":""},"vorschlaege":[{"titel":"","text":"","ort":"","zeit":"","lage":""},{"titel":"","text":"","ort":"","zeit":"","lage":""}]}\naenderung: what the scene changed for the story, two to four sentences.\nerinnerung.a and erinnerung.b: what this character takes from the scene, addressed as "you", three sentences at most. Only what it can have seen, heard, said, done or felt itself; never the other one\'s secret, intention or a direction meant only for the other.\nvorschlaege: two clearly different ways the story goes on. titel: a few words. text: short narrative, four to six sentences. ort and zeit: where and when the next scene takes place, a few words each, matching lage. lage: starting situation of the next scene in one or two sentences, only what both see or know.',
        figur: 'Character', ziel: 'Goal', geheimnis: 'Secret', heute: 'Wanted in this scene', ort: 'Place', zeit: 'Time', lage: 'Situation', bisher: 'Experienced so far', szene: 'The scene', regie: 'Direction', nur: 'Direction, only for '
    }
};

export const szeneVon = (d, id) => d.szenen.find((s) => s.id === id);
/* Vorgänger, der älteste zuerst */
export function linie(d, szene) {
    const kette = [], gesehen = new Set([szene.id]);
    let s = szeneVon(d, szene.eltern);
    while (s && !gesehen.has(s.id)) { gesehen.add(s.id); kette.unshift(s); s = szeneVon(d, s.eltern); }
    return kette;
}
/* Nummern eines Stücks: Kapitel = Tiefe, Buchstabe = Wahl an dieser Stelle (A/B vom Erzähler, sonst fortlaufend, wenn es mehrere Fortsetzungen
 * gibt). Die Buchstaben häufen sich nicht an, damit die Nummer auch bei 20 Kapiteln kurz bleibt. */
export const imStueck = (d, stueckId) => d.szenen.filter((s) => s.stueck === stueckId);
/* Fortsetzungen einer Szene ('' = Anfänge) mit ihrem Buchstaben, nach Buchstaben geordnet; `neueste` ist die zuletzt angelegte */
export function fortsetzungen(hier, id) {
    const kinder = hier.filter((k) => (id ? k.eltern === id : !hier.some((v) => v.id === k.eltern)));
    const belegt = new Set(id ? kinder.map((k) => 'AB'[k.zweig]).filter(Boolean) : []);
    const liste = kinder.map((k, i) => {
        if (!id) return { s: k, b: kinder.length > 1 ? ['I', 'II', 'III', 'IV', 'V', 'VI'][i] || String(i + 1) : '' };
        let b = 'AB'[k.zweig] || '';
        if (!b && kinder.length > 1) { b = [...'ABCDEFGHIJ'].find((x) => !belegt.has(x)) || '+'; belegt.add(b); }
        return { s: k, b };
    });
    if (id) liste.sort((x, y) => x.b.localeCompare(y.b));
    return { liste, neueste: kinder[kinder.length - 1] };
}
/* Kurznummer jeder Szene, z. B. '3' oder '2B' */
export function nummern(d, stueckId) {
    const hier = imStueck(d, stueckId), aus = new Map();
    const gehe = (id, kap) => fortsetzungen(hier, id).liste.forEach(({ s, b }) => {
        if (aus.has(s.id)) return;
        aus.set(s.id, { kap, nr: (id ? kap + b : (b && b !== 'I' ? b + '·' : '') + kap) });
        gehe(s.id, kap + 1);
    });
    gehe('', 1);
    return aus;
}
/* Die gezeigte Fassung: ein Weg vom Anfang bis zum Ende. `wahl` (am Stück) merkt je Gabelung die zuletzt gewählte Fortsetzung, sonst gilt die neueste.
 * Je Kapitel: die Szene und die möglichen Wege an dieser Stelle; ein Weg ohne Szene ist ein noch nicht gespielter Vorschlag der Vorgängerszene. */
export function fassung(d, st) {
    const hier = imStueck(d, st.id), wahl = st.wahl || {}, aus = [], gesehen = new Set();
    let vor = '';
    for (;;) {
        const { liste, neueste } = fortsetzungen(hier, vor);
        const x = liste.find((y) => y.s.id === wahl[vor]) || liste.find((y) => y.s === neueste);
        if (!x || gesehen.has(x.s.id)) return aus;
        gesehen.add(x.s.id);
        const wege = liste.map((y) => ({ b: y.b, id: y.s.id, an: y === x }));
        const folgen = vor && (szeneVon(d, vor) || {}).folgen;
        if (folgen) folgen.vorschlaege.forEach((v, i) => { if (!liste.some((y) => y.s.zweig === i)) wege.push({ b: 'AB'[i], id: '', an: false }); });
        aus.push({ s: x.s, vor, kap: aus.length + 1, wege: wege.sort((p, q) => p.b.localeCompare(q.b)) });
        vor = x.s.id;
    }
}
/* Beim Öffnen einer Szene wird ihr Weg zur gezeigten Fassung */
export function merkeWeg(d, id) {
    const s = szeneVon(d, id), st = s && d.stuecke.find((x) => x.id === s.stueck);
    if (!st) return;
    st.wahl = st.wahl || {};
    linie(d, s).concat(s).forEach((v) => { st.wahl[szeneVon(d, v.eltern) ? v.eltern : ''] = v.id; });
}
export const erinnerungen = (d, szene, figId) => linie(d, szene).map((s) => ((s.folgen || {}).erinnerung || {})[figId]).filter(Boolean);

export function nachrichten(d, szene, lang) {
    const L = S[lang];
    const bogen = ['a', 'b'].map((seite) => {
        const f = finde(d, szene[seite]), x = f.felder;
        return [L.figur + ' ' + seite + ': ' + f.name, x.kern, x.wesen, x.ziel && L.ziel + ': ' + x.ziel, x.geheimnis && L.geheimnis + ': ' + x.geheimnis,
            (szene.heute || {})[seite] && L.heute + ': ' + szene.heute[seite], erinnerungen(d, szene, f.id).length && L.bisher + ': ' + erinnerungen(d, szene, f.id).join(' ')].filter(Boolean).join('\n');
    });
    const bild = [['ort', szene.ort], ['zeit', szene.zeit], ['lage', szene.lage]].filter((x) => x[1]).map((x) => L[x[0]] + ': ' + x[1]);
    const verlauf = szene.beitraege.map((b) => (b.wer === 'regie' ? '[' + (b.an ? L.nur + nameVon(d, szene, b.an) : L.regie) + ': ' + b.text + ']' : nameVon(d, szene, b.wer) + ': ' + b.text));
    return [{ role: 'system', content: L.system }, { role: 'user', content: bogen.join('\n\n') + '\n\n' + bild.concat('', L.szene + ':', verlauf).join('\n') }];
}

const EINSCHUB = {
    de: 'Du bist der Erzähler einer Romanszene. Schreib den nächsten kurzen Einschub: was jetzt geschieht oder was eine dritte Person sagt und tut. Ein bis drei Sätze, in der dritten Person, wörtliche Rede der dritten Person in Anführungszeichen. Die beiden Hauptfiguren sprechen und handeln bei dir nicht, ihre Antwort kommt von ihnen selbst. Keine Überschrift, keine Erklärung, keine Sternchen.',
    en: 'You are the narrator of a scene in a novel. Write the next short insert: what happens now or what a third person says and does. One to three sentences, in the third person, the third person’s words in quotation marks. The two main characters neither speak nor act in your text, they answer themselves. No heading, no explanation, no asterisks.'
};
/* Einschub mitten in der Szene; bewusst ohne Bögen und Geheimnisse, denn beide Figuren hören ihn */
export function einschub(d, szene, bis, hinweis, lang) {
    const L = S[lang];
    const bild = [['ort', szene.ort], ['zeit', szene.zeit], ['lage', szene.lage]].filter((x) => x[1]).map((x) => L[x[0]] + ': ' + x[1]);
    const verlauf = szene.beitraege.slice(0, bis).filter((b) => !b.an).map((b) => (b.wer === 'regie' ? '[' + b.text + ']' : nameVon(d, szene, b.wer) + ': ' + b.text));
    const kopf = ['a', 'b'].map((x) => L.figur + ' ' + x + ': ' + nameVon(d, szene, x));
    const rest = hinweis ? '\n\n' + (lang === 'de' ? 'Das soll der Einschub aufnehmen: ' : 'The insert should take this up: ') + hinweis : '';
    return [{ role: 'system', content: EINSCHUB[lang] }, { role: 'user', content: kopf.concat(bild, '', L.szene + ':', verlauf).join('\n') + rest }];
}

/* Antwort des Erzählers lesen; ohne Änderung und zwei brauchbare Vorschläge null. Die Erinnerungen hängen an der Figur, nicht an der Seite. */
export function lese(text, szene) {
    const j = json(text);
    const txt = (v) => (typeof v === 'string' ? v.trim() : '');
    if (!j || !Array.isArray(j.vorschlaege)) return null;
    const vorschlaege = j.vorschlaege.slice(0, 2).map((v) => ({ titel: txt(v && v.titel), text: txt(v && v.text), ort: txt(v && v.ort), zeit: txt(v && v.zeit), lage: txt(v && v.lage) })).filter((v) => v.text);
    if (vorschlaege.length < 2) return null;
    const e = j.erinnerung || {};
    return { aenderung: txt(j.aenderung), erinnerung: { [szene.a]: txt(e.a), [szene.b]: txt(e.b) }, vorschlaege, stand: szene.beitraege.length };
}
