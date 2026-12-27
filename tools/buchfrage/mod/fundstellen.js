/* tools/buchfrage/mod/fundstellen.js – Weg B: Bücher in Stücke zerlegen und nach Wörtern durchsuchen (BM25; reine Funktionen, kein DOM, kein Netz, kein Modell). */
export const STUECK = 1200, ANZAHL = 8;

const STOPP = new Set(('aber alle allem allen aller alles als also am an auch auf aus bei bin bis bist da damit dann das dass dem den der des dessen die dies diese diesem diesen dieser dieses doch dort du durch ein eine einem einen einer eines er es etwas für gegen geht hat hatte hier hin ich ihm ihn ihr ihre im in ins ist ja jede jedem jeden jeder jedes jetzt kann kein keine man mein mich mir mit nach nicht nichts noch nun nur ob oder ohne sehr sein seine sich sie sind so über um und uns unter vom von vor war was weil welche welchem welchen welcher welches wenn wer werde werden wie wieder will wir wird wo zu zum zur ' +
    'buch bücher autor schreibt sagt steht the a an and or of to in on is are was were be been it its this that these those with for from by as at not no what which who how why when where does do did about book author say says').split(' '));

/** Wörter klein, Umlaute vereinheitlicht, grob auf den Stamm gekürzt (6 Zeichen), damit Beugungen zusammenfallen. */
export function woerter(s) {
    return (String(s).toLowerCase().replace(/\u00ad/g, '').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').match(/[\p{L}\p{N}]{2,}/gu) || []).map(w => w.slice(0, 6));
}
const STOPPSTAMM = new Set(woerter([...STOPP].join(' ')));

/** Ein Abschnitt in Stücke von etwa `laenge` Zeichen, an Absatz-, Satz- oder Wortgrenzen; ein Stück Überlappung von rund 150 Zeichen. */
export function zerlege(text, laenge = STUECK) {
    const aus = [];
    let ab = 0;
    while (ab < text.length) {
        let bis = Math.min(text.length, ab + laenge);
        if (bis < text.length) {
            const teil = text.slice(ab, bis);
            const grenze = [teil.lastIndexOf('\n'), teil.lastIndexOf('. '), teil.lastIndexOf(' ')].find(i => i > laenge * 0.6);
            if (grenze !== undefined) bis = ab + grenze + 1;
        }
        const stueck = text.slice(ab, bis).trim();
        if (stueck) aus.push(stueck);
        if (bis >= text.length) break;
        const zurueck = text.indexOf(' ', Math.max(ab + 1, bis - 150));
        ab = zurueck >= 0 && zurueck < bis ? zurueck + 1 : bis;
    }
    return aus;
}

/** buecher: [{ titel, abschnitte: [{ titel, text }] }] */
export function index(buecher, laenge = STUECK) {
    const stuecke = [], df = new Map();
    let summe = 0;
    for (const b of buecher) for (const a of b.abschnitte) for (const text of zerlege(a.text, laenge)) {
        const zahl = new Map(), w = woerter(text);
        for (const x of w) zahl.set(x, (zahl.get(x) || 0) + 1);
        for (const x of zahl.keys()) df.set(x, (df.get(x) || 0) + 1);
        summe += w.length;
        stuecke.push({ buch: b.titel, abschnitt: a.titel, text, zahl, n: w.length });
    }
    return { stuecke, df, mittel: summe / (stuecke.length || 1) };
}

/** Die besten Stücke zur Frage, als Abschnitte mit den Nummern [S1…] wie bei Weg A. Ohne gemeinsames Wort: leer. */
export function suche(ix, frage, anzahl = ANZAHL) {
    const q = [...new Set(woerter(frage))].filter(w => !STOPPSTAMM.has(w) && ix.df.has(w));
    const N = ix.stuecke.length, treffer = [];
    for (const s of ix.stuecke) {
        let punkte = 0;
        for (const w of q) {
            const f = s.zahl.get(w);
            if (f) punkte += Math.log(1 + (N - ix.df.get(w) + 0.5) / (ix.df.get(w) + 0.5)) * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * s.n / ix.mittel));
        }
        if (punkte > 0) treffer.push({ s, punkte });
    }
    return treffer.sort((a, b) => b.punkte - a.punkte).slice(0, anzahl)
        .map(({ s }, i) => ({ nr: i + 1, titel: s.buch + ' · ' + s.abschnitt, text: s.text }));
}
