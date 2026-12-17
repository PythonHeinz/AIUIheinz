/* tools/szenenwerkstatt/mod/word.js – Word-Datei mit eigenen Formatvorlagen (Rollenname, Dialog, Erzähler, Regie …) zum Weiterbearbeiten.
 * Graue Kästen sind Absatzschattierung mit Rahmen, keine Textfelder. */
import { writeZip } from './zip.js';
import { escXml } from './text.js';
import { zeilen, kurz, verbinde } from './aufbereiten.js';

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
const x = escXml;

const lauf = (text, f = '') => '<w:r>' + (f ? '<w:rPr>' + f + '</w:rPr>' : '') + '<w:t xml:space="preserve">' + x(text) + '</w:t></w:r>';
const absatz = (stil, inhalt, extra = '') => '<w:p><w:pPr><w:pStyle w:val="' + stil + '"/>' + extra + '</w:pPr>' + inhalt + '</w:p>';
const TAT = '<w:i/><w:color w:val="444444"/>';
const stueck = (s) => (s.tat ? lauf('(' + s.text + ')', TAT) : lauf(s.text, s.betont ? '<w:i/>' : ''));

function block(b, W) {
    const zusammen = kurz(b) ? '<w:keepLines/>' : '';
    if (b.art === 'erzaehler') return b.absaetze.map((a, i) => absatz('Erzaehler', lauf(a), zusammen + (i < b.absaetze.length - 1 && zusammen ? '<w:keepNext/>' : ''))).join('');
    if (b.art === 'regie') return absatz('Regie', lauf((b.nur ? '[' + W.nurFuer + ': ' + b.nur + ']' : W.regie + ':') + ' ', '<w:b/><w:i w:val="0"/><w:smallCaps/>') + lauf(b.text), zusammen);
    const z = zeilen(b);
    return absatz('Rollenname', lauf(b.name)) + (z.klammer ? absatz('Klammer', stueck(z.klammer), z.rede.length ? '<w:keepNext/>' : '') : '') +
        (z.rede.length ? absatz('Dialog', verbinde(z.rede, stueck, lauf(' ')), zusammen) : '');
}

function stile(sprache, schrift) {
    const s = (id, name, ppr, rpr, weiter = 'Normal') => '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + name + '"/><w:basedOn w:val="Normal"/><w:next w:val="' + weiter + '"/><w:qFormat/><w:pPr>' + ppr + '</w:pPr><w:rPr>' + rpr + '</w:rPr></w:style>';
    const rand = (seite, art, sz) => '<w:' + seite + ' w:val="' + art + '" w:sz="' + sz + '" w:space="6" w:color="' + (art === 'dashed' ? '999999' : '777777') + '"/>';
    return XML + '<w:styles ' + W_NS + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + schrift + '" w:hAnsi="' + schrift + '" w:eastAsia="' + schrift + '" w:cs="' + schrift + '"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="' + sprache + '"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="348" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
        '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
        s('Title', 'Title', '<w:spacing w:before="2400" w:after="600"/><w:jc w:val="center"/>', '<w:b/><w:sz w:val="48"/>') +
        s('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="0" w:after="120"/><w:outlineLvl w:val="0"/>', '<w:b/><w:sz w:val="32"/>', 'Meta') +
        s('Meta', 'Szenenangaben', '<w:keepNext/><w:spacing w:after="160"/>', '<w:color w:val="555555"/><w:sz w:val="18"/>') +
        s('Rollenname', 'Rollenname', '<w:keepNext/><w:spacing w:before="240" w:after="20"/>', '<w:b/><w:caps/>', 'Dialog') +
        s('Klammer', 'Regieanweisung im Dialog', '<w:spacing w:after="20"/><w:ind w:left="284"/>', TAT, 'Dialog') +
        s('Dialog', 'Dialog', '<w:spacing w:after="0"/>', '') +
        s('Erzaehler', 'Erzähler', '<w:pBdr>' + rand('left', 'single', 18) + '</w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/><w:spacing w:before="240" w:after="80"/><w:ind w:left="170" w:right="113"/>', '<w:sz w:val="21"/>') +
        s('Regie', 'Regie', '<w:pBdr>' + ['top', 'left', 'bottom', 'right'].map((a) => rand(a, 'dashed', 6)).join('') + '</w:pBdr><w:spacing w:before="240" w:after="80"/><w:ind w:left="454" w:right="113"/>', '<w:i/>') +
        s('Footer', 'footer', '<w:spacing w:after="0"/><w:jc w:val="center"/>', '<w:color w:val="555555"/><w:sz w:val="18"/>') +
        '</w:styles>';
}

export async function word(buch, art, date = new Date()) {
    const W = buch.W;
    const body = absatz('Title', lauf(buch.titel)) + buch.kapitel.map((k) => absatz('Heading1', lauf(k.titel), '<w:pageBreakBefore/>') + k.meta.map((m) => absatz('Meta', lauf(m))).join('') + k.bloecke.map((b) => block(b, W)).join('')).join('');
    const dokument = XML + '<w:document ' + W_NS + '><w:body>' + body + '<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1247" w:bottom="1134" w:left="1247" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
    const feld = (f) => '<w:fldSimple w:instr=" ' + f + ' ">' + lauf('1') + '</w:fldSimple>';
    const fuss = XML + '<w:ftr ' + W_NS + '>' + absatz('Footer', lauf(buch.titel + ' | ' + W.seite + ' ') + feld('PAGE') + lauf(' ' + W.von + ' ') + feld('NUMPAGES')) + '</w:ftr>';
    const rel = (liste) => XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + liste.map((r, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + r[0] + '" Target="' + r[1] + '"/>').join('') + '</Relationships>';
    const teil = (name, art2) => '<Override PartName="/' + name + '" ContentType="application/vnd.openxmlformats-' + art2 + '+xml"/>';
    const typen = XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        teil('word/document.xml', 'officedocument.wordprocessingml.document.main') + teil('word/styles.xml', 'officedocument.wordprocessingml.styles') + teil('word/footer1.xml', 'officedocument.wordprocessingml.footer') + teil('docProps/core.xml', 'package.core-properties') + '</Types>';
    const kern = XML + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + x(buch.titel) + '</dc:title><dc:language>' + buch.sprache + '</dc:language><dcterms:created xsi:type="dcterms:W3CDTF">' + date.toISOString().replace(/\.\d+Z$/, 'Z') + '</dcterms:created></cp:coreProperties>';
    return writeZip([
        { name: '[Content_Types].xml', data: typen },
        { name: '_rels/.rels', data: rel([[R + 'officeDocument', 'word/document.xml'], ['http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml']]) },
        { name: 'docProps/core.xml', data: kern }, { name: 'word/document.xml', data: dokument },
        { name: 'word/styles.xml', data: stile(buch.sprache, art === 'drehbuch' ? 'Courier New' : 'Calibri') }, { name: 'word/footer1.xml', data: fuss },
        { name: 'word/_rels/document.xml.rels', data: rel([[R + 'styles', 'styles.xml'], [R + 'footer', 'footer1.xml']]) }
    ], { date });
}
