/* tools/buchfrage/mod/quelle.js – Text eines Buchs holen: aus der docHeinz-Bibliothek (nur lesend) oder aus einer Datei. Braucht DOMParser.
 * -> { titel, abschnitte: [{ titel, text }], ohneText }   PDF: ein Abschnitt je Seite; sonst je Kapitel. */
import { openDb } from '../../docheinz/mod/db.js';
import { openSource, formatOf } from '../../docheinz/mod/buch.js';
import { liesPdf } from '../../../lib/embed/pdf.js';

const BLOCK = 'p,div,li,h1,h2,h3,h4,h5,h6,tr,blockquote,pre,section,br,dt,dd,figcaption';
export function textAus(html) {
    const d = new DOMParser().parseFromString(String(html), 'text/html');
    d.querySelectorAll('script, style').forEach(n => n.remove());
    d.querySelectorAll(BLOCK).forEach(n => n.after('\n'));
    d.querySelectorAll('td,th').forEach(n => n.after(' '));
    return (d.body.textContent || '').replace(/[ \t\r\f\v]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

export async function liesDatei(blob, name, { ocr, onSeite } = {}) {
    const format = formatOf(name, blob.type), stamm = String(name).replace(/\.[^.]*$/, '').replace(/[_]+/g, ' ').trim();
    if (format === 'pdf') {
        const pdf = await liesPdf(blob, { onSeite });
        const text = new Map(pdf.einheiten.map(e => [e.ref.seite, e.text]));
        const abschnitte = [];
        let ohneText = 0;
        for (let n = 1; n <= pdf.seiten; n++) {
            const t = text.get(n) || (ocr && ocr[n - 1] ? String(ocr[n - 1]) : '');
            if (!t) ohneText++;
            abschnitte.push({ titel: 'Seite ' + n, text: t });
        }
        if (ohneText === pdf.seiten) throw Object.assign(new Error('scanned'), { code: 'scanned' });
        return { titel: String(pdf.titel || '').trim() || stamm, abschnitte, ohneText };
    }
    const src = await openSource(new Uint8Array(await blob.arrayBuffer()), format, name, { ocr });
    const abschnitte = [];
    for (let i = 0; i < src.chapters.length; i++) {
        const text = textAus(await src.html(i));
        if (text) abschnitte.push({ titel: (src.chapters[i].title || '').trim() || 'Kapitel ' + (i + 1), text });
    }
    if (!abschnitte.length) throw Object.assign(new Error('empty'), { code: 'empty' });
    return { titel: src.metadata.title || stamm, abschnitte, ohneText: 0 };
}

export async function docheinzListe() {
    const db = await openDb();
    try { return (await db.list()).map(r => ({ id: r.id, titel: r.title, autor: r.author || '', stand: [r.name, r.size, (r.ocr || []).join('').length].join('|') })).sort((a, b) => a.titel.localeCompare(b.titel)); }
    finally { db.close(); }
}

export async function docheinzBuch(id, opts = {}) {
    const db = await openDb();
    try {
        const r = await db.get(id), blob = r && await db.file(id);
        if (!blob) throw Object.assign(new Error('gone'), { code: 'gone' });
        const b = await liesDatei(blob, r.name, { ocr: r.ocr, onSeite: opts.onSeite });
        return { ...b, titel: r.title || b.titel };
    } finally { db.close(); }
}
