/* tools/szenenwerkstatt/mod/aufbereiten.js – die gemeinsame Datenbasis für alle Exportformate (ohne DOM): Leerzeichen, Anführungszeichen,
 * leere Klammern und die Einteilung in Erzähler, Regie und Dialog. Die Wörter selbst bleiben, wie sie sind. */
import { nummern, szeneVon } from './folgen.js';
import { nameVon, teile } from './prompt.js';

export const WOERTER = {
    de: { kapitel: 'Kapitel', ort: 'Ort', zeit: 'Zeit', besetzung: 'Besetzung', und: ' und ', regie: 'Regie', nurFuer: 'Nur für', nur: 'Regie (nur {n})', auf: '„', zu: '“', innenAuf: '‚', innenZu: '‘', modelle: 'Modelle', seite: 'Seite', von: 'von', inhalt: 'Inhalt' },
    en: { kapitel: 'Chapter', ort: 'Place', zeit: 'Time', besetzung: 'Cast', und: ' and ', regie: 'Direction', nurFuer: 'Only for', nur: 'Direction (only {n})', auf: '“', zu: '”', innenAuf: '‘', innenZu: '’', modelle: 'Models', seite: 'Page', von: 'of', inhalt: 'Contents' }
};

export const glatt = (s) => String(s == null ? '' : s).replace(/\(\s*\)|\[\s*\]|\*\s*\*/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.;:!?])/g, '$1').trim();
const absaetze = (s) => String(s == null ? '' : s).split(/\n+/).map(glatt).filter(Boolean);

/* Sternchen mitten im Satz sind Betonung, sonst eine Handlung */
function stuecke(text) {
    const t = teile(String(text).replace(/\*{2,}/g, '*'));
    t.forEach((x, i) => {
        const davor = t[i - 1], danach = t[i + 1];
        if (x.tat && davor && danach && !davor.tat && !danach.tat && /[\p{L},]$/u.test(davor.text) && (/^[\p{Ll},]/u.test(danach.text) || /^[.;:!?…]/.test(danach.text) && !/\s/.test(x.text))) x.betont = true;
    });
    const aus = [];
    t.forEach((x) => {
        const art = x.tat && !x.betont ? 'tat' : 'rede', inhalt = glatt(art === 'tat' ? x.text.replace(/^\((.*)\)$/, '$1') : x.text);
        if (!inhalt) return;
        const s = { tat: art === 'tat', betont: !!x.betont, klebt: /^[,.;:!?…]/.test(inhalt), text: inhalt };      // klebt: ohne Leerzeichen anschließen
        aus.push(s);
    });
    return aus;
}

/* Anführungszeichen vereinheitlichen. Die Rede eines Beitrags zählt als Ganzes: was vor einer Handlung aufgeht, darf danach zugehen.
 * Fehlt ein Gegenstück, wird es ergänzt. Mit `klammern` bekommt jedes Redestück zusätzlich eigene Zeichen, innere werden einfach. */
export function zeichen(liste, W, klammern) {
    let offen = false, erste = null, letzte = null;
    liste.filter((x) => !x.tat).forEach((x) => {
        erste = erste || x; letzte = x;
        x.text = x.text.replace(/["„“”«»]/g, (z, i, s) => {
            const auf = z === '„' || !offen && (i === 0 || /[\s([{–—-]/.test(s[i - 1]));
            if (auf) { if (offen) return W.zu; offen = true; return W.auf; }
            if (!offen) erste.fehltAuf = true;
            offen = false; return W.zu;
        });
    });
    if (erste && erste.fehltAuf) erste.text = W.auf + erste.text;
    if (offen) letzte.text += W.zu;
    let tief = 0;      // ein inneres Zitat, das über eine Handlung reicht, wird je Stück geschlossen und neu geöffnet
    if (klammern) liste.filter((x) => !x.tat && !x.klebt).forEach((x) => {
        let t = x.text;
        if (t.startsWith(W.auf) && t.endsWith(W.zu) && t.indexOf(W.zu) === t.length - 1) t = t.slice(1, -1);
        const vorher = tief;
        tief = Math.max(0, tief + t.split(W.auf).length - t.split(W.zu).length);
        x.text = W.auf + (vorher ? W.innenAuf : '') + t.split(W.auf).join(W.innenAuf).split(W.zu).join(W.innenZu) + (tief ? W.innenZu : '') + W.zu;
    });
    liste.forEach((x) => { delete x.fehltAuf; });
    return liste;
}

/* `szenen` in Lesereihenfolge; o: { anfuehrung, regie, erzaehler, modelle }
 * → { titel, sprache, W, kapitel: [{ titel, meta: [], bloecke: [{art:'erzaehler', absaetze} | {art:'regie', nur, text} | {art:'dialog', name, teile}] }] } */
export function aufbereiten(d, szenen, o) {
    const letzte = szenen[szenen.length - 1], sprache = letzte.sprache === 'en' ? 'en' : 'de', W = WOERTER[sprache];
    const st = d.stuecke.find((x) => x.id === letzte.stueck), nr = nummern(d, letzte.stueck);
    const kapitel = szenen.map((s) => {
        const namen = [nameVon(d, s, 'a'), nameVon(d, s, 'b')].map(glatt), bloecke = [];
        const meta = [[s.ort && W.ort + ': ' + glatt(s.ort), s.zeit && W.zeit + ': ' + glatt(s.zeit), W.besetzung + ': ' + namen.join(W.und)].filter(Boolean).join(' · ')];
        if (o.modelle) {
            const m = ['a', 'b'].map((x, i) => [namen[i], [...new Set(s.beitraege.filter((b) => b.wer === x && b.modell).map((b) => b.modell))].join(', ')]).filter((x) => x[1]);
            if (m.length) meta.push(W.modelle + ': ' + m.map((x) => x[0] + ' – ' + x[1]).join('; '));
        }
        const erz = (text) => { const a = absaetze(String(text).replace(/\*/g, '')); if (a.length) bloecke.push({ art: 'erzaehler', absaetze: a }); };
        const vor = szeneVon(d, s.eltern), weg = o.erzaehler && vor && vor.folgen && vor.folgen.vorschlaege[s.zweig];
        if (weg && weg.text) erz(weg.text);
        if (s.lage) erz(s.lage);
        s.beitraege.forEach((b) => {
            if (b.von === 'erzaehler') { if (o.erzaehler) erz(b.text); return; }
            if (b.wer === 'regie') { if (o.regie && glatt(b.text)) bloecke.push({ art: 'regie', nur: b.an ? glatt(nameVon(d, s, b.an)) : '', text: glatt(b.text) }); return; }
            const t = zeichen(stuecke(b.text), W, o.anfuehrung);
            if (t.length) bloecke.push({ art: 'dialog', name: glatt(nameVon(d, s, b.wer)), teile: t });
        });
        return { titel: W.kapitel + ' ' + nr.get(s.id).nr + ': ' + glatt(s.titel || namen.join(W.und)), meta, bloecke };
    });
    return { titel: glatt(st ? st.name : letzte.titel), sprache, W, kapitel };
}

/* Ein Beitrag in Absätze: eine Handlung am Anfang steht allein unter dem Namen, der Rest läuft als ein Absatz. */
export function zeilen(block) {
    const t = block.teile.slice(), kopf = t.length > 1 && t[0].tat ? t.shift() : null;
    return { klammer: kopf ? kopf : t.every((x) => x.tat) ? t.shift() : null, rede: t };
}
/* Redestücke verbinden: Satzzeichen ohne Leerzeichen davor */
export const verbinde = (liste, form, luecke = ' ') => liste.map((s, i) => (i && !s.klebt ? luecke : '') + form(s)).join('');
export const kurz = (block) => (block.teile ? block.teile.map((x) => x.text).join(' ') : (block.absaetze || [block.text]).join(' ')).length < 650;
