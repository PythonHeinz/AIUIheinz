/* lib/wissen/erfassen.js – Rohtext einer Anleitung, eines Rezepts, einer Störungsbeschreibung usw. in eine Wissenskarte sortieren (rein, ohne Modell; die KI-Zuordnung setzt später auf denselben Feldern auf).
 *   MODULE[typ] -> feste Abschnittsüberschriften je Seitentyp      bereinige(text) -> Zeilen ohne Werbung, Shop, Bedienleisten, doppelte Zeilen
 *   erkenne(text) -> Typ (anleitung | rezept | stoerung | kommentar | notiz)      erfasse(text, { typ, quelle }) -> { typ, titel, kennzahlen, inhalt, stand, lizenz, hinweise }
 *   Der Inhalt ist Markdown mit festen Überschriften (## Werkzeug & Material, ## Schritte mit ### Schritt N, …). Nichts wird erfunden: jede Zeile stammt aus dem Rohtext. */
export const MODULE = {
    begriff: [], komponente: [], notiz: [],
    anleitung: ['Werkzeug & Material', 'Schritte', 'Abschluss'],
    stoerung: ['Symptom', 'Ursache', 'Lösung'],
    rezept: ['Zutaten', 'Zubereitung'],
    kommentar: ['Werk', 'Kommentar']
};
const RAUSCH = [/^Zum Hauptinhalt/i, /^Skip to (main )?content/i, /In den Warenkorb/i, /Add to cart/i, /^Frag FixBot$/i, /Kommentar hinzufügen/i, /^Add a comment/i, /^\d+ Kommentare?$/i, /^\d+ comments?$/i,
    /Bild \d+ von \d+/i, /Image \d+ of \d+/i, /^Mehr anzeigen/i, /^Anzeigen$/, /^Zu Schritt \d+/i, /Geschenksuche/i, /Bis zu \d+ ?%/i, /Zu den Angeboten/i, /repair tool lineup/i,
    /^Cookie/i, /^Newsletter/i, /^Teilen$/i, /^Antwort Teilen$/i, /Versand ab/i, /^Werkzeug-Sale/i];
const KENNZAHL = /^(Zeitaufwand|Schwierigkeitsgrad|Schwierigkeit|Dauer|Aufwand|Kosten|Portionen|Zubereitungszeit|Backzeit|Kochzeit|Gesamtzeit|Time required|Difficulty|Duration|Servings)\s*:\s*(.*)$/i;
const WERKZEUG_KOPF = /^(Werkzeuge|Material|Teile|Zutaten|Was du brauchst|Tools|Parts|What you need)$/i;
const PREIS = /(€|\$|£)|^\d+([.,]\d+)?\s*(€|eur)/i, WERTUNG = /^\d[.,]\d$/;

export function bereinige(text) {
    const out = []; let leer = true, vor = '';
    for (const roh of String(text || '').replace(/\r/g, '').split('\n')) {
        const z = roh.replace(/ /g, ' ').trim();
        if (!z) { if (!leer) { out.push(''); leer = true; } continue; }
        if (RAUSCH.some(r => r.test(z))) continue;
        if (z === vor) continue;                                          // doppelte Zeile direkt hintereinander (z. B. Bildname und Beschriftung)
        out.push(z); leer = false; vor = z;
    }
    while (out.length && !out[out.length - 1]) out.pop();
    return out;
}
export function erkenne(text) {
    const l = bereinige(text), n = (re) => l.filter(z => re.test(z)).length;
    if (n(/^Schritt\s*\d+/i) >= 2 || n(/^Step\s*\d+/i) >= 2) return 'anleitung';
    if (n(/^Zutaten\b/i) && n(/^(Zubereitung|Anleitung)\b/i)) return 'rezept';
    if (n(/^(Symptom|Ursache|Lösung|Loesung)\b/i) >= 2) return 'stoerung';
    if (n(/^(Mein )?Kommentar\b/i)) return 'kommentar';
    return 'notiz';
}
function kennzahlen(l) {
    const out = [];
    for (let i = 0; i < Math.min(l.length, 60); i++) {
        const m = KENNZAHL.exec(l[i]); if (!m) continue;
        const val = m[2].trim() || (l[i + 1] && !KENNZAHL.test(l[i + 1]) ? l[i + 1] : '');
        if (val && !out.some(k => k.key.toLowerCase() === m[1].toLowerCase())) out.push({ key: m[1], val, einheit: '' });
    }
    return out;
}
const liste = (z) => z.map(x => '- ' + x).join('\n');
function suche(l, re) { return l.findIndex(z => re.test(z)); }
function titelVon(l) {
    const i = suche(l, /^(Startseite|Home)$/i);
    if (i >= 0 && l[i + 1]) return l[i + 1];
    const z = l.find(x => x && x.length <= 90 && !KENNZAHL.test(x)); return z || '';
}
function anleitung(l) {
    const iS = suche(l, /^(Schritt|Step)\s*\d+/i), kopf = l.slice(0, iS), titel = titelVon(kopf), z = [];
    let iW = kopf.findIndex(x => WERKZEUG_KOPF.test(x)), iE = kopf.findIndex(x => /^(Einleitung|Introduction)$/i.test(x));
    const mat = [];
    if (iW >= 0) for (const x of kopf.slice(iW, iE > iW ? iE : kopf.length)) { if (!x || WERKZEUG_KOPF.test(x) || PREIS.test(x) || WERTUNG.test(x)) continue; if (!mat.includes(x)) mat.push(x); }
    const einl = iE >= 0 ? kopf.slice(iE + 1).filter(Boolean).join('\n') : '';
    if (einl) z.push(einl);
    if (mat.length) z.push('## Werkzeug & Material\n' + liste(mat.slice(0, 40)));
    const schritte = []; let cur = null, abschluss = [], ende = false;
    for (const x of l.slice(iS)) {
        if (/^(Abschluss|Conclusion)$/i.test(x)) { ende = 'a'; if (cur) schritte.push(cur); cur = null; continue; }
        if (/^(Probleme mit der Anleitung|Geschafft|Besonderer Dank|Done)/i.test(x)) { if (cur) schritte.push(cur); cur = null; ende = ende === 'a' ? 'fertig' : 'stop'; continue; }
        if (ende === 'stop' || ende === 'fertig') continue;
        if (ende === 'a') { if (!x) { if (abschluss.length) ende = 'fertig'; } else abschluss.push(x); continue; }
        const m = /^(?:Schritt|Step)\s*(\d+)\s*(.*)$/i.exec(x);
        if (m) { if (cur) schritte.push(cur); cur = { n: m[1], name: m[2].trim(), z: [] }; continue; }
        if (cur && x) cur.z.push(x);
    }
    if (cur) schritte.push(cur);
    z.push('## Schritte\n' + schritte.map(s => '### Schritt ' + s.n + (s.name ? ' – ' + s.name : '') + '\n' + liste(s.z)).join('\n\n'));
    if (abschluss.length) z.push('## Abschluss\n' + abschluss.join('\n'));
    return { titel, text: z.join('\n\n'), schritte: schritte.length };
}
function abschnitte(l, typ) {
    const felder = MODULE[typ] || [], kopf = (x) => { const s = x.replace(/^#+\s*/, '').replace(/:\s*$/, ''); return felder.find(f => f.toLowerCase() === s.toLowerCase()) || (/^Loesung$/i.test(s) && typ === 'stoerung' ? 'Lösung' : null); };
    let titel = '', start = 0;
    if (l[0] && !kopf(l[0]) && l[0].length <= 90) { titel = l[0]; start = 1; }
    const teile = [{ f: '', z: [] }];
    for (const x of l.slice(start)) { const f = kopf(x); if (f) teile.push({ f, z: [] }); else teile[teile.length - 1].z.push(x); }
    const z = teile.map(t => { const body = t.z.join('\n').trim(); return t.f ? (body ? '## ' + t.f + '\n' + body : '') : body; }).filter(Boolean);
    return { titel, text: z.join('\n\n') };
}
export function erfasse(text, opt) {
    opt = opt || {}; const l = bereinige(text), typ = opt.typ && MODULE[opt.typ] ? opt.typ : erkenne(text), hinweise = [];
    const stand = ((l.find(x => /^Zuletzt aktualisiert am /i.test(x)) || '').replace(/^Zuletzt aktualisiert am /i, '')), lizenz = ((l.find(x => /^Lizenziert unter /i.test(x)) || '').replace(/^Lizenziert unter /i, ''));
    let r;
    if (typ === 'anleitung' && suche(l, /^(Schritt|Step)\s*\d+/i) >= 0) { r = anleitung(l); if (!r.schritte) hinweise.push('noSteps'); }
    else { r = abschnitte(l, typ); if (typ === 'anleitung') hinweise.push('noSteps'); }
    const k = kennzahlen(l), q = [];
    if (opt.quelle) q.push(String(opt.quelle).trim()); if (stand) q.push('Stand ' + stand); if (lizenz) q.push(lizenz);
    const inhalt = r.text + (q.length && typ !== 'notiz' ? '\n\n*Quelle: ' + q.join(', ') + '*' : '');
    if (!r.titel) hinweise.push('noTitle');
    return { typ, titel: r.titel, kennzahlen: k, inhalt, stand, lizenz, hinweise };
}
