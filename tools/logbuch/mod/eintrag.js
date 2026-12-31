/* tools/logbuch/mod/eintrag.js – Feld-Einträge normalisieren, Markdown, EPUB 3, Postfach-Nutzlast und Modellauftrag. Rein, kein DOM (Node-Tests). */
import { packe } from './zip.js';

const W = {
    en: { ohne: 'Untitled', log: 'Field log', ort: 'Place or context', tags: 'Tags', ki: 'AI analysis (unchecked)', fotos: 'Photos', ton: 'Sound recording (stays in the field log)', inhalt: 'Contents' },
    de: { ohne: 'Ohne Titel', log: 'Feld-Logbuch', ort: 'Ort oder Kontext', tags: 'Tags', ki: 'KI-Analyse (ungeprüft)', fotos: 'Fotos', ton: 'Tonaufnahme (bleibt im Logbuch)', inhalt: 'Inhalt' },
};
const w = (lang) => W[lang === 'de' ? 'de' : 'en'];
const str = (v) => String(v === undefined || v === null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '');
const zeile = (v) => str(v).replace(/\s+/g, ' ').trim();

export function tagsAus(v) {
    const roh = Array.isArray(v) ? v : str(v).split(/[,;\n]/), out = [];
    for (const x of roh) { const s = zeile(x).replace(/^#+/, '').trim(); if (s && !out.some((o) => o.toLowerCase() === s.toLowerCase())) out.push(s); }
    return out;
}
export function normalisiere(e, jetzt = Date.now()) {
    e = e || {};
    const ts = Number.isFinite(e.ts) ? e.ts : jetzt;
    return {
        id: e.id || 'l' + ts.toString(36) + Math.random().toString(36).slice(2, 6), ts,
        titel: zeile(e.titel), ort: zeile(e.ort), tags: tagsAus(e.tags), text: str(e.text).trim(), analyse: str(e.analyse).trim(),
        bilder: (e.bilder || []).map((b, i) => ({ name: zeile(b.name) || 'foto-' + (i + 1), w: b.w | 0, h: b.h | 0, blob: b.blob, daten: b.daten })),
        audio: e.audio ? { name: zeile(e.audio.name) || 'audio', typ: zeile(e.audio.typ) } : null,
    };
}
export const leer = (e) => !(e.titel || e.ort || e.tags.length || e.text || e.analyse || e.bilder.length || e.audio);
export function zeitText(ts) {
    const d = new Date(ts), z = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' ' + z(d.getHours()) + ':' + z(d.getMinutes());
}
export const titelVon = (e, lang) => e.titel || zeile(e.text.split('\n')[0]).replace(/^#+\s*/, '').slice(0, 60) || w(lang).ohne;

export function filtere(liste, { q = '', tag = '' } = {}) {
    const n = q.trim().toLowerCase();
    return liste.filter((e) => (!tag || e.tags.includes(tag)) && (!n || [e.titel, e.ort, e.text, e.analyse, e.tags.join(' ')].join('\n').toLowerCase().includes(n))).sort((a, b) => b.ts - a.ts);
}

export function baueMarkdown(liste, { lang = 'en' } = {}) {
    const x = w(lang);
    return liste.map((e) => {
        const t = ['# ' + titelVon(e, lang), '', '- ' + zeitText(e.ts)];
        if (e.ort) t.push('- ' + x.ort + ': ' + e.ort);
        if (e.tags.length) t.push('- ' + x.tags + ': ' + e.tags.map((g) => '#' + g).join(' '));
        if (e.bilder.length) t.push('- ' + x.fotos + ': ' + e.bilder.map((b) => b.name).join(', '));
        if (e.audio) t.push('- ' + x.ton + ': ' + e.audio.name);
        if (e.text) t.push('', e.text);
        if (e.analyse) t.push('', '## ' + x.ki, '', e.analyse);
        return t.join('\n');
    }).join('\n\n---\n\n') + '\n';
}

const xml = (s) => str(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const absaetze = (s) => str(s).split(/\n{2,}/).filter((p) => p.trim()).map((p) => '<p>' + p.split('\n').map(xml).join('<br/>') + '</p>').join('\n');
const seite = (lang, titel, koerper, extra = '') => '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml"' + extra + ' xml:lang="' + lang + '" lang="' + lang + '">\n<head><meta charset="UTF-8"/><title>' + xml(titel) + '</title></head>\n<body>\n' + koerper + '\n</body>\n</html>\n';

/** Einträge (Bilder mit `daten`: Uint8Array, JPEG) -> EPUB 3 als Uint8Array. Älteste zuerst, wie ein Tagebuch. */
export function baueEpub(liste, { lang = 'en', zeit = Date.now() } = {}) {
    const x = w(lang), spr = lang === 'de' ? 'de' : 'en', bilder = [], kapitel = [];
    [...liste].sort((a, b) => a.ts - b.ts).forEach((e, i) => {
        const titel = titelVon(e, lang), meta = [zeitText(e.ts), e.ort, e.tags.map((g) => '#' + g).join(' ')].filter(Boolean).join(' · ');
        let k = '<h1>' + xml(titel) + '</h1>\n<p><small>' + xml(meta) + '</small></p>\n' + absaetze(e.text);
        e.bilder.filter((b) => b.daten).forEach((b, j) => {
            const href = 'img/e' + (i + 1) + '-' + (j + 1) + '.jpg';
            bilder.push({ href, id: 'img' + (i + 1) + '-' + (j + 1), daten: b.daten });
            k += '\n<p><img src="' + href + '" alt="' + xml(b.name) + '" style="max-width:100%"/></p>';
        });
        if (e.audio) k += '\n<p><em>' + xml(x.ton + ': ' + e.audio.name) + '</em></p>';
        if (e.analyse) k += '\n<h2>' + xml(x.ki) + '</h2>\n' + absaetze(e.analyse);
        kapitel.push({ id: 'k' + (i + 1), href: 'k' + (i + 1) + '.xhtml', titel, xhtml: seite(spr, titel, k) });
    });
    const nav = seite(spr, x.inhalt, '<nav epub:type="toc"><h1>' + x.inhalt + '</h1><ol>\n' + kapitel.map((k) => '<li><a href="' + k.href + '">' + xml(k.titel) + '</a></li>').join('\n') + '\n</ol></nav>', ' xmlns:epub="http://www.idpf.org/2007/ops"');
    const opf = '<?xml version="1.0" encoding="UTF-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="' + spr + '">\n'
        + '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">\n<dc:identifier id="uid">urn:heinz-logbuch:' + zeit + '</dc:identifier>\n<dc:title>' + xml(x.log + ' ' + zeitText(zeit).slice(0, 10)) + '</dc:title>\n<dc:language>' + spr + '</dc:language>\n'
        + '<meta property="dcterms:modified">' + new Date(zeit).toISOString().replace(/\.\d+Z$/, 'Z') + '</meta>\n</metadata>\n<manifest>\n<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>\n'
        + kapitel.map((k) => '<item id="' + k.id + '" href="' + k.href + '" media-type="application/xhtml+xml"/>\n').join('')
        + bilder.map((b) => '<item id="' + b.id + '" href="' + b.href + '" media-type="image/jpeg"/>\n').join('')
        + '</manifest>\n<spine>\n' + kapitel.map((k) => '<itemref idref="' + k.id + '"/>\n').join('') + '</spine>\n</package>\n';
    return packe([
        { name: 'mimetype', daten: 'application/epub+zip' },
        { name: 'META-INF/container.xml', daten: '<?xml version="1.0" encoding="UTF-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>\n' },
        { name: 'OEBPS/content.opf', daten: opf }, { name: 'OEBPS/nav.xhtml', daten: nav },
        ...kapitel.map((k) => ({ name: 'OEBPS/' + k.href, daten: k.xhtml })),
        ...bilder.map((b) => ({ name: 'OEBPS/' + b.href, daten: b.daten })),
    ]);
}

/** Zettel fürs Postfach: nur Text (Titel, Text, Tags, Herkunft), nie Fotos oder Ton. Markierte Stelle -> `zitat`. null, wenn es keinen Text gibt. */
export function postfachNutzlast(eintrag, { lang = 'en', auswahl = '' } = {}) {
    const x = w(lang), e = normalisiere(eintrag), stelle = str(auswahl).trim();
    const text = [e.text, e.analyse ? x.ki + ':\n' + e.analyse : ''].filter(Boolean).join('\n\n');
    if (!stelle && !text) return null;
    const daten = { titel: titelVon(e, lang), tags: e.tags, herkunft: { buch: x.log, kapitel: [e.ort, zeitText(e.ts).slice(0, 10)].filter(Boolean).join(', ') } };
    if (stelle) daten.zitat = stelle; else daten.text = text;
    return { an: 'wikiheinz', art: stelle ? 'zitat' : 'merke', daten };
}

export function bauePrompt({ text = '', bilder = 0, lang = 'en' }) {
    const de = lang === 'de';
    const system = de
        ? 'Du wertest Feldnotizen aus. Nenne nur, was auf den Bildern zu sehen oder im Text zu lesen ist. Erfinde nichts; Unsicheres kennzeichnest du. Keine Personen erkennen. Antworte kurz auf Deutsch.'
        : 'You analyse field notes. State only what is visible in the images or written in the text. Invent nothing; mark what is uncertain. Do not identify people. Answer briefly in English.';
    const auftrag = bilder
        ? (de ? 'Beschreibe die Bilder: Gegenstände, sichtbare Texte wörtlich, Zustand, Auffälligkeiten.' : 'Describe the images: objects, visible text verbatim, condition, anything notable.')
        : (de ? 'Fasse die Notiz in Stichpunkten zusammen und nenne offene Punkte.' : 'Summarise the note in bullet points and list open questions.');
    const t = str(text).trim().slice(0, 8000);
    return [{ role: 'system', content: system }, { role: 'user', content: auftrag + (t ? (de ? '\n\nNotiz:\n<<<\n' : '\n\nNote:\n<<<\n') + t + '\n>>>' : '') }];
}
