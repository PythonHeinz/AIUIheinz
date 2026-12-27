/* tools/buchfrage/mod/beleg.js – prüft die Antwort gegen das Buch (reine Funktionen, kein DOM, kein Netz).
 * Geprüft wird nur, ob der zitierte Wortlaut im Buch steht, nicht ob er die Aussage trägt. */
export const NICHT_GEFUNDEN = 'NOT_FOUND';
const MIN_ZEICHEN = 12;

export function norm(s) {
    return String(s == null ? '' : s).normalize('NFKC').replace(/\u00ad/g, '')
        .replace(/(\p{L})-\s+(?=\p{Ll})/gu, '$1')                 // Trennung am Zeilenende
        .replace(/["'„“”‚‘’«»‹›*_]/g, '').replace(/[‐-―]/g, '-')
        .replace(/\s+/g, ' ').trim().toLowerCase();
}

const teileVon = zitat => norm(zitat).split(/\s*(?:\[(?:…|\.{3})\]|…|\.{3})\s*/).map(t => t.replace(/^[.,;:!? ]+|[.,;:!? ]+$/g, '')).filter(Boolean);
/** Alle Teile (bei Auslassung „…“) müssen in dieser Reihenfolge vorkommen. */
function steckt(teile, text) {
    let ab = 0;
    for (const t of teile) { const i = text.indexOf(t, ab); if (i < 0) return false; ab = i + t.length; }
    return teile.length > 0;
}

/** Abschnitt mit dem Wortlaut: zuerst der genannte, dann alle; auch über die Grenze zum nächsten (Seitenumbruch). */
export function finde(zitat, teile, genannt) {
    const t = teileVon(zitat);
    if (t.join('').length < MIN_ZEICHEN) return null;
    const i0 = teile.findIndex(a => a.nr === genannt);
    const folge = i0 >= 0 ? [i0, ...teile.keys()] : [...teile.keys()];
    for (const i of folge) if (steckt(t, norm(teile[i].text))) return teile[i];
    for (const i of folge) if (teile[i + 1] && steckt(t, norm(teile[i].text + ' ' + teile[i + 1].text))) return teile[i];
    return null;
}

const ZEILE = /^[\s>*•\-\d.)]*\**(?:BELEG|QUOTE)\**\s*\[?\s*S?\s*(\d+)\s*\]?\**\s*[:\-–]?\s*(.+?)\s*$/i;
const aussen = s => s.replace(/^[\s*]*["„“«‚']+/, '').replace(/["“”»‘']+[\s*.]*(\([^)]*\))?\s*$/, '').trim();

/** -> { status: 'belegt' | 'teilweise' | 'nichtBelegt' | 'nichtGefunden', text, belege: [{ zitat, genannt, nr, titel, ok }], fremd: [Wortlaut im Antworttext, der nicht im Buch steht] } */
export function pruefe(roh, teile, titel = []) {
    const zeilen = String(roh || '').split('\n'), text = [], belege = [];
    for (const z of zeilen) {
        const m = ZEILE.exec(z);
        if (!m) { text.push(z); continue; }
        const genannt = Number(m[1]), zitat = aussen(m[2]), a = finde(zitat, teile, genannt);
        belege.push({ zitat, genannt, nr: a ? a.nr : null, titel: a ? a.titel : '', ok: !!a });
    }
    const body = text.join('\n').trim();
    if (!belege.length && body.replace(/[^A-Z_]/gi, '').toUpperCase() === NICHT_GEFUNDEN) return { status: 'nichtGefunden', text: '', belege: [], fremd: [] };
    // Zitate im Antworttext: Satzzeichen zählen nicht, Buch- und Abschnittstitel gelten.
    const lose = s => norm(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const alles = lose([...titel, ...teile.map(a => a.titel + ' ' + a.text)].join(' '));
    const fremd = [];
    for (const m of body.matchAll(/["„“«]([^"„“”«»\n]{12,})["“”»]/g)) {
        if (m[1].trim().split(/\s+/).length >= 4 && !finde(m[1], teile, null) && !alles.includes(lose(m[1]))) fremd.push(m[1]);
    }
    const ok = belege.length > 0 && belege.every(b => b.ok);
    return { status: !ok ? 'nichtBelegt' : fremd.length ? 'teilweise' : 'belegt', text: body, belege, fremd };
}
