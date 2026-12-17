/* tools/szenenwerkstatt/mod/seiten.js – dieselbe Seite für EPUB und den Druck als PDF. Das EPUB nennt nur relative Maße und lässt im Stil „modern“
 * die Schrift des Readers gelten; „drehbuch“ setzt Schreibmaschinenschrift (Courier Prime, sonst was das Gerät hat). */
import { writeZip } from './zip.js';
import { escHtml } from './text.js';
import { zeilen, kurz, verbinde } from './aufbereiten.js';

const MONO = "'Courier Prime','IBM Plex Mono','Courier New',Courier,monospace";
const e = escHtml;
const klasse = (b, name) => name + (kurz(b) ? ' kurz' : '');
const tat = (x) => '<i class="tat">(' + e(x.text) + ')</i>';
const rede = (x) => (x.tat ? tat(x) : x.betont ? '<em>' + e(x.text) + '</em>' : e(x.text));

function block(b, W) {
    if (b.art === 'erzaehler') return '<div class="' + klasse(b, 'erz') + '">' + b.absaetze.map((a) => '<p>' + e(a) + '</p>').join('') + '</div>';
    if (b.art === 'regie') return '<div class="' + klasse(b, 'regie') + '"><p><span class="marke">' + e(b.nur ? '[' + W.nurFuer + ': ' + b.nur + ']' : W.regie + ':') + '</span> <i>' + e(b.text) + '</i></p></div>';
    const z = zeilen(b);
    return '<div class="' + klasse(b, 'zug') + '"><p class="name">' + e(b.name) + '</p>' + (z.klammer ? '<p class="klammer">' + tat(z.klammer) + '</p>' : '') +
        (z.rede.length ? '<p class="rede">' + verbinde(z.rede, rede) + '</p>' : '') + '</div>';
}
export const kapitelHtml = (k, W) => '<h2>' + e(k.titel) + '</h2>' + k.meta.map((m) => '<p class="meta">' + e(m) + '</p>').join('') + k.bloecke.map((b) => block(b, W)).join('\n');

const stil = (art, grau) => [
    'body{line-height:1.45;color:#111;margin:0;text-align:left' + (art === 'drehbuch' ? ';font-family:' + MONO : '') + '}',
    'h1{text-align:center;font-size:1.8em;margin:3em 0;page-break-after:always;break-after:page}',
    'h2{font-size:1.35em;line-height:1.25;margin:0 0 .3em;page-break-after:avoid;break-after:avoid}',
    'p{margin:0 0 .5em;text-align:left}',
    '.meta{font-size:.85em;color:#555;margin:0 0 .6em;page-break-after:avoid;break-after:avoid}',
    '.erz{background:' + grau + ';border-left:.2em solid #777;padding:.7em .9em;margin:1em 0;font-size:.95em;-webkit-print-color-adjust:exact;print-color-adjust:exact}',
    '.erz p:last-child,.regie p:last-child{margin:0}',
    '.regie{border:.08em dashed #999;padding:.5em .8em;margin:1em 0 1em 1em}',
    '.marke{font-weight:bold;font-variant:small-caps}',
    '.zug{margin:1em 0 0}',
    '.name{font-weight:bold;text-transform:uppercase;margin:0 0 .15em;page-break-after:avoid;break-after:avoid}',
    '.klammer{margin:0 0 .15em 1em;page-break-after:avoid;break-after:avoid}',
    '.tat{font-style:italic;color:#444}',
    '.rede{margin:0}',
    '.kurz{page-break-inside:avoid;break-inside:avoid}'
].join('\n');

export function druckseite(buch, art) {
    const W = buch.W, css = (s) => '"' + String(s).replace(/[\\"<\n]/g, (z) => '\\' + z.charCodeAt(0).toString(16) + ' ') + '"';
    const seite = '@page{size:A4;margin:2cm 2.2cm;@bottom-center{content:' + css(buch.titel + ' | ' + W.seite + ' ') + ' counter(page) ' + css(' ' + W.von + ' ') + ' counter(pages);font-family:' + (art === 'drehbuch' ? MONO : 'system-ui,Roboto,Arial,sans-serif') + ';font-size:9pt;color:#555}}' +
        'body{font-size:11.5pt' + (art === 'drehbuch' ? '' : ';font-family:system-ui,-apple-system,Roboto,Helvetica,Arial,sans-serif') + '}' +
        'h1{margin:0;padding-top:35vh}section+section{page-break-before:always;break-before:page}';
    return '<!DOCTYPE html><html lang="' + buch.sprache + '"><head><meta charset="utf-8"><title>' + e(buch.titel) + '</title><style>' + stil(art, '#F2F2F2') + '\n' + seite + '</style></head><body><h1>' +
        e(buch.titel) + '</h1>' + buch.kapitel.map((k) => '<section>' + kapitelHtml(k, W) + '</section>').join('\n') + '</body></html>';
}

const XML = '<?xml version="1.0" encoding="UTF-8"?>\n';
export async function epub(buch, art, date = new Date()) {
    const W = buch.W, sp = buch.sprache, id = 'urn:uuid:' + crypto.randomUUID();
    const seite = (titel, inhalt) => XML + '<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="' + sp + '" xml:lang="' + sp + '">\n<head><meta charset="utf-8" /><title>' + e(titel) + '</title><link rel="stylesheet" type="text/css" href="style.css" /></head>\n<body>\n' + inhalt + '\n</body>\n</html>\n';
    const teile = [{ datei: 'title.xhtml', titel: buch.titel, inhalt: '<h1>' + e(buch.titel) + '</h1>' }]
        .concat(buch.kapitel.map((k, i) => ({ datei: 'chapter_' + String(i + 1).padStart(2, '0') + '.xhtml', titel: k.titel, inhalt: kapitelHtml(k, W) })));
    const liste = teile.slice(1);
    const nav = seite(W.inhalt, '<nav epub:type="toc" id="toc"><h2>' + W.inhalt + '</h2><ol>' + liste.map((t) => '<li><a href="' + t.datei + '">' + e(t.titel) + '</a></li>').join('') + '</ol></nav>');
    const ncx = XML + '<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="' + id + '"/></head><docTitle><text>' + e(buch.titel) + '</text></docTitle><navMap>' +
        liste.map((t, i) => '<navPoint id="np' + (i + 1) + '" playOrder="' + (i + 1) + '"><navLabel><text>' + e(t.titel) + '</text></navLabel><content src="' + t.datei + '"/></navPoint>').join('') + '</navMap></ncx>';
    const opf = XML + '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="pub-id" xml:lang="' + sp + '">\n<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="pub-id">' + id + '</dc:identifier><dc:title>' + e(buch.titel) + '</dc:title><dc:language>' + sp + '</dc:language><meta property="dcterms:modified">' + date.toISOString().replace(/\.\d+Z$/, 'Z') + '</meta></metadata>\n<manifest>\n' +
        '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/><item id="css" href="style.css" media-type="text/css"/>\n' +
        teile.map((t, i) => '<item id="t' + i + '" href="' + t.datei + '" media-type="application/xhtml+xml"/>').join('\n') + '\n</manifest>\n<spine toc="ncx">' + teile.map((t, i) => '<itemref idref="t' + i + '"/>').join('') + '</spine>\n</package>\n';
    return writeZip([
        { name: 'mimetype', data: 'application/epub+zip', store: true },
        { name: 'META-INF/container.xml', data: XML + '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>\n' },
        { name: 'OEBPS/content.opf', data: opf }, { name: 'OEBPS/nav.xhtml', data: nav }, { name: 'OEBPS/toc.ncx', data: ncx },
        { name: 'OEBPS/style.css', data: stil(art, '#EFEFEF') + '\n' },
        ...teile.map((t) => ({ name: 'OEBPS/' + t.datei, data: seite(t.titel, t.inhalt) }))
    ], { date });
}
