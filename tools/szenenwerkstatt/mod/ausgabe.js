/* tools/szenenwerkstatt/mod/ausgabe.js – das Manuskript zum Lesen als Drehbuch. Alle Formate nutzen dieselbe Aufbereitung (aufbereiten.js):
 * EPUB und PDF (Druckdialog) aus seiten.js, Word aus word.js, Markdown hier. */
import { aufbereiten, zeilen, verbinde } from './aufbereiten.js';
import { epub, druckseite } from './seiten.js';
import { word } from './word.js';
import { fileName } from './text.js';

/* Eingetippter Text bleibt Text und wird nicht als Markdown gelesen */
const roh = (s) => String(s).replace(/([\\`*_\[\]#>~|<])/g, '\\$1');
const stueck = (s) => (s.tat ? '*(' + roh(s.text) + ')*' : s.betont ? '*' + roh(s.text) + '*' : roh(s.text));

export function markdown(buch) {
    const W = buch.W;
    const block = (b) => {
        if (b.art === 'erzaehler') return b.absaetze.map((a) => '> ' + roh(a)).join('\n>\n');
        if (b.art === 'regie') return '> *' + (b.nur ? W.nur.replace('{n}', roh(b.nur)) : W.regie) + ': ' + roh(b.text) + '*';
        const z = zeilen(b);
        return ['**' + roh(b.name.toLocaleUpperCase(buch.sprache)) + '**', z.klammer && stueck(z.klammer), z.rede.length && verbinde(z.rede, stueck)].filter(Boolean).join('  \n');
    };
    return '# ' + roh(buch.titel) + '\n\n' + buch.kapitel.map((k) => ['## ' + roh(k.titel), ...k.meta.map((m) => '*' + roh(m) + '*'), ...k.bloecke.map(block)].join('\n\n')).join('\n\n---\n\n') + '\n';
}

/* `szenen` in Lesereihenfolge; o: { anfuehrung, regie, erzaehler, modelle, stil: 'modern'|'drehbuch' } */
export function manuskript(d, szenen, o) {
    const buch = aufbereiten(d, szenen, o);
    return { buch, titel: buch.titel, stil: o.stil === 'drehbuch' ? 'drehbuch' : 'modern', md: markdown(buch) };
}

/* art: 'epub' | 'docx' | 'md' | 'pdf' → { name, blob } oder für PDF { html } */
export async function datei(m, art) {
    const name = fileName(m.titel, art, 'manuskript');
    if (art === 'epub') return { name, blob: new Blob([await epub(m.buch, m.stil)], { type: 'application/epub+zip' }) };
    if (art === 'docx') return { name, blob: new Blob([await word(m.buch, m.stil)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }) };
    if (art === 'md') return { name, blob: new Blob([m.md], { type: 'text/markdown' }) };
    return { html: druckseite(m.buch, m.stil) };
}
