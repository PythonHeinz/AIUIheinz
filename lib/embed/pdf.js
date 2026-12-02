/* lib/embed/pdf.js – PDF lesen und als Einheiten für die Einbettung liefern (Strang Embedding). Kein Netz, kein Modell.
 *   liesPdf(daten, { id, onSeite, signal }) -> { titel, seiten, ohneText, einheiten }
 *     daten: ArrayBuffer | Uint8Array | Blob/File.  einheiten: [{ gruppe: id, abschnitt: 'Seite N', text, ref: { seite: N } }], eine je Seite mit Text.
 *     ohneText = Zahl der Seiten ohne Text (Scan): der Aufrufer sagt dem Nutzer, dass solche Seiten erst über das Foto-Lesen kommen.
 *   pdf.js liegt als Datei in vendor/pdfjs/ (Apache-2.0, Version in vendor/pdfjs/README.md), wird erst beim ersten Lesen geladen und läuft ohne Netz.
 *   Der Text wird nur bereinigt (Silbentrennung am Zeilenende, Leerraum), nicht umgebaut: Zählen und Gliedern macht der Code in teilen.js. */
const PDFJS = new URL('../../vendor/pdfjs/pdf.min.mjs', import.meta.url).href;
const WORKER = new URL('../../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
let geladen = null;
async function pdfjs() {
    if (!geladen) geladen = import(/* @vite-ignore */ PDFJS).then(m => { m.GlobalWorkerOptions.workerSrc = WORKER; return m; });
    return geladen;
}

/** Zeilenweise Textteile einer Seite zu Fließtext: Silbentrennung am Zeilenende auflösen, Zeilen zu Sätzen, Absätze an Leerzeilen. */
export function seitenText(items) {
    const zeilen = []; let z = '';
    for (const it of items) {
        if (typeof it.str !== 'string') continue;
        z += it.str;
        if (it.hasEOL) { zeilen.push(z); z = ''; }
    }
    if (z) zeilen.push(z);
    let t = '';
    for (const roh of zeilen) {
        const zeile = roh.replace(/\s+/g, ' ').trim();
        if (!zeile) { t += '\n\n'; continue; }
        if (/[A-Za-zÄÖÜäöüß]-$/.test(t) && /^[a-zäöüß]/.test(zeile)) t = t.slice(0, -1) + zeile;   // „Verbin-“ + „dung“ -> „Verbindung“
        else t += (t && !t.endsWith('\n') ? ' ' : '') + zeile;
    }
    return t.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

export async function liesPdf(daten, { id = 'pdf', onSeite, signal } = {}) {
    const lib = await pdfjs();
    const bytes = daten instanceof Uint8Array ? daten : new Uint8Array(daten instanceof ArrayBuffer ? daten : await daten.arrayBuffer());
    const task = lib.getDocument({ data: bytes, isEvalSupported: false, useSystemFonts: false, disableFontFace: true, verbosity: 0 });
    const doc = await task.promise;
    try {
        let titel = '';
        try { const m = await doc.getMetadata(); titel = String((m.info && m.info.Title) || '').trim(); } catch (e) { /* ohne Titel */ }
        const einheiten = []; let ohneText = 0;
        for (let n = 1; n <= doc.numPages; n++) {
            if (signal && signal.aborted) throw Object.assign(new Error('abgebrochen'), { name: 'AbortError' });
            const seite = await doc.getPage(n);
            const text = seitenText((await seite.getTextContent()).items);
            seite.cleanup();
            if (text.length < 20) ohneText++; else einheiten.push({ gruppe: id, abschnitt: 'Seite ' + n, text, ref: { seite: n } });
            if (onSeite) onSeite({ seite: n, seiten: doc.numPages });
        }
        return { titel, seiten: doc.numPages, ohneText, einheiten };
    } finally { await task.destroy(); }   // pdf.js 6: das Laden-Objekt räumt auf (doc.destroy gibt es nicht mehr)
}
