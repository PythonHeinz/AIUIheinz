/* tools/szenenwerkstatt/mod/ausgabe.js – das Manuskript zum Lesen: erst Markdown, daraus EPUB, Word, PDF (Druckdialog) oder die .md-Datei.
 * Formate:  # Titel des Stücks · ## Kapitel 2B: Szenentitel · kursive Kopfzeile (Ort, Zeit, mit wem) · Ausgangslage kursiv ·
 *           Erzähler als eingerückter Block (> …) · **Name:** wörtliche Rede aufrecht, *(Handlung)* kursiv in Klammern · Regie kursiv in [ ]. */
import { nummern, szeneVon } from './folgen.js';
import { nameVon, teile } from './prompt.js';
import { mdToHtml } from './markdown.js';
import { markdownToEpub } from './epub-schreiben.js';
import { markdownToDocx } from './docx-schreiben.js';
import { escHtml, fileName } from './text.js';

const L = {
    de: { kapitel: 'Kapitel', ort: 'Ort', zeit: 'Zeit', mit: 'Mit', und: ' und ', regie: 'Regie', nur: 'Regie, nur ', auf: '„', zu: '“', modelle: 'Modelle' },
    en: { kapitel: 'Chapter', ort: 'Place', zeit: 'Time', mit: 'With', und: ' and ', regie: 'Direction', nur: 'Direction, only ', auf: '“', zu: '”', modelle: 'Models' }
};
/* Eingetippter Text bleibt Text und wird nicht als Markdown gelesen */
const roh = (s) => String(s).replace(/\s*\n\s*/g, ' ').trim().replace(/([\\`*_\[\]#>~|<])/g, '\\$1');

/* `szenen` in Lesereihenfolge; o: { anfuehrung, regie, erzaehler, modelle } */
export function manuskript(d, szenen, o) {
    const letzte = szenen[szenen.length - 1], sprache = letzte.sprache === 'en' ? 'en' : 'de', W = L[sprache];
    const st = d.stuecke.find((x) => x.id === letzte.stueck), titel = st ? st.name : letzte.titel, nr = nummern(d, letzte.stueck);
    const aus = ['# ' + roh(titel)];
    szenen.forEach((s) => {
        const namen = [nameVon(d, s, 'a'), nameVon(d, s, 'b')];
        aus.push('## ' + W.kapitel + ' ' + nr.get(s.id).nr + ': ' + roh(s.titel || namen.join(W.und)));
        aus.push('*' + [s.ort && W.ort + ': ' + roh(s.ort), s.zeit && W.zeit + ': ' + roh(s.zeit), W.mit + ' ' + namen.map(roh).join(W.und)].filter(Boolean).join(' · ') + '*');
        if (o.modelle) {
            const m = ['a', 'b'].map((x, i) => [namen[i], [...new Set(s.beitraege.filter((b) => b.wer === x && b.modell).map((b) => b.modell))].join(', ')]).filter((x) => x[1]);
            if (m.length) aus.push('*' + W.modelle + ': ' + m.map((x) => roh(x[0] + ' – ' + x[1])).join('; ') + '*');
        }
        const vor = szeneVon(d, s.eltern), weg = o.erzaehler && vor && vor.folgen && vor.folgen.vorschlaege[s.zweig];
        if (weg && weg.text) aus.push(String(weg.text).split(/\n+/).filter((x) => x.trim()).map((x) => '> ' + roh(x)).join('\n>\n'));
        if (s.lage) aus.push('*' + roh(s.lage) + '*');
        s.beitraege.forEach((b) => {
            if (b.von === 'erzaehler') { if (o.erzaehler) aus.push('*' + roh(b.text) + '*'); return; }
            if (b.wer === 'regie') { if (o.regie) aus.push('*\\[' + (b.an ? W.nur + roh(nameVon(d, s, b.an)) : W.regie) + ': ' + roh(b.text) + '\\]*'); return; }
            aus.push('**' + roh(nameVon(d, s, b.wer)) + ':** ' + teile(b.text).map((t) => (t.tat ? '*(' + roh(t.text) + ')*' : o.anfuehrung ? W.auf + roh(t.text) + W.zu : roh(t.text))).join(' '));
        });
    });
    return { md: aus.join('\n\n') + '\n', titel, sprache };
}

const SEITE = 'body{font-family:Georgia,serif;line-height:1.55;color:#111;margin:0;padding:0 4mm}h1{text-align:center;margin:30vh 0 0;page-break-after:always}h2{page-break-before:always;margin:0 0 .6em}h2:first-of-type{page-break-before:avoid}blockquote{margin:1em 1.5em;padding:0 0 0 1em;border-left:3px solid #999;color:#333}p{margin:0 0 .8em}@page{margin:18mm}';

/* art: 'epub' | 'docx' | 'md' | 'pdf' → { name, blob } oder für PDF { html } */
export async function datei(m, art) {
    const name = fileName(m.titel, art, 'manuskript'), opts = { title: m.titel, language: m.sprache };
    if (art === 'epub') return { name, blob: new Blob([await markdownToEpub(m.md, Object.assign({ splitLevel: 2 }, opts))], { type: 'application/epub+zip' }) };
    if (art === 'docx') return { name, blob: new Blob([await markdownToDocx(m.md, opts)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }) };
    if (art === 'md') return { name, blob: new Blob([m.md], { type: 'text/markdown' }) };
    return { html: '<!DOCTYPE html><html lang="' + m.sprache + '"><head><meta charset="utf-8"><title>' + escHtml(m.titel) + '</title><style>' + SEITE + '</style></head><body>' + mdToHtml(m.md) + '</body></html>' };
}
