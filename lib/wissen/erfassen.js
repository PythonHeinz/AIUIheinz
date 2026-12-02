import { modulAusInhalt } from './module.js';
/* lib/wissen/erfassen.js – (KI-Teil unten: Das Modell ordnet nur Zeilennummern Feldern zu, der Text kommt immer aus dem Rohtext.)
 *   baueTypAnfrage(zeilen) / pruefeTyp(antwort)       baueZeilenAnfrage(chunk, typ) / pruefeZeilen(antwort, chunk, typ)       ordneZu(zeilen, codes, typ, opt) -> wie erfasse()
 *   sortiereMitKi({ text, typ, quelle, senden, signal, onStatus }) -> wie erfasse() plus { ki: true }; `senden({ system, user, maxTok })` liefert den Text des Modells
 * Rohtext einer Anleitung, eines Rezepts, einer Störungsbeschreibung usw. in eine Wissenskarte sortieren (rein, ohne Modell; die KI-Zuordnung setzt später auf denselben Feldern auf).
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
const RAUSCH = [/^Zum Hauptinhalt/i, /^Skip to (main )?content/i, /In den Warenkorb/i, /Add to cart/i, /^Frag FixBot\b/i, /^Probleme mit der Anleitung/i, /^Wobei brauchst du Hilfe/i, /^\d{1,2}:\d{2}(\s+(\S{1,4}|\d{2,4}\+?))*$/, /^(C24|1004|100|✦)$/, /Kommentar hinzufügen/i, /^Add a comment/i, /^\d+ Kommentare?$/i, /^\d+ comments?$/i,
    /Bild \d+ von \d+/i, /Image \d+ of \d+/i, /^Mehr anzeigen/i, /^Anzeigen$/, /^Zu Schritt \d+/i, /Geschenksuche/i, /Bis zu \d+ ?%/i, /Zu den Angeboten/i, /repair tool lineup/i,
    /^Cookie/i, /^Newsletter/i, /^Teilen$/i, /^Antwort Teilen$/i, /Versand ab/i, /^Werkzeug-Sale/i];
const KENNZAHL = /^(Zeitaufwand|Schwierigkeitsgrad|Schwierigkeit|Dauer|Aufwand|Kosten|Portionen|Zubereitungszeit|Backzeit|Kochzeit|Gesamtzeit|Time required|Difficulty|Duration|Servings)\s*:\s*(.*)$/i;
const WERKZEUG_KOPF = /^(Werkzeuge|Material|Teile|Zutaten|Was du brauchst|Tools|Parts|What you need)$/i;
const PREIS = /(€|\$|£)|^\d+([.,]\d+)?\s*(€|eur)/i, WERTUNG = /^\d[.,]\d$/;

export function bereinige(text) {
    const out = []; let leer = true, vor = '';
    for (const roh of String(text || '').replace(/\r/g, '').split('\n')) {
        const z = roh.replace(/\u00a0/g, ' ').replace(/^[•·●▪◦]\s*/, '').trim();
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
/* Zeilenumbrüche aus Fotos und Screenshots zusammenführen: eine Zeile ohne Satzende, auf die eine Kleinschreibung oder ein Wort wie „einer/und/mit“ am Zeilenende folgt, gehört zur nächsten. */
const BRUCH_ENDE = /\b(einer|einem|einen|eine|ein|der|die|das|den|dem|des|und|oder|mit|zu|zum|zur|vom|von|im|in|auf|an|am|um|nach|bei|für|aus|durch|über|unter|vor|bis|and|or|the|a|an|of|to|with|from|in|on)$/i;
export function fuegeUmbrueche(z) {
    const out = [];
    for (const x of z) { const v = out[out.length - 1]; if (v && !/[.!?:;)]$/.test(v) && (/^(\p{Ll}|#\d)/u.test(x) || BRUCH_ENDE.test(v))) out[out.length - 1] = v + ' ' + x; else out.push(x); }
    return out;
}
/* Schritte aus mehreren Screenshots oder Fotos: gleiche Nummer zusammenführen (längster Name), abgeschnittene Zeilen (Anfang einer längeren Zeile) und doppelte Zeilen streichen, nach Nummer sortieren. */
export function ordneSchritte(schritte) {
    const m = new Map(), ohne = [];
    for (const s of schritte) {
        if (!s.n) { ohne.push(s); continue; }
        const v = m.get(+s.n) || { n: +s.n, name: '', z: [] }; if (s.name.length > v.name.length) v.name = s.name; v.z.push(...s.z); m.set(+s.n, v);
    }
    const alle = [...m.values()].sort((a, b) => a.n - b.n).concat(ohne);
    for (const s of alle) s.z = fuegeUmbrueche(s.z.filter((z, i, l) => l.indexOf(z) === i && !l.some(y => y !== z && y.length > z.length && y.startsWith(z))));
    return alle;
}
const schrittMd = (s, i) => '### Schritt ' + (s.n || i + 1) + (s.name ? ' – ' + s.name : '') + '\n' + liste(s.z);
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
        if (/^(Geschafft|Besonderer Dank|Done)/i.test(x)) { if (cur) schritte.push(cur); cur = null; ende = ende === 'a' ? 'fertig' : 'stop'; continue; }
        const m = /^(?:Schritt|Step)\s*(\d+)\s*(.*)$/i.exec(x);
        if (m && ende !== 'a') { if (cur) schritte.push(cur); cur = { n: m[1], name: m[2].trim(), z: [] }; ende = false; continue; }     // ein neuer Schritt beendet auch „stop“ (mehrere Screenshots hintereinander)
        if (ende === 'stop' || ende === 'fertig') continue;
        if (ende === 'a') { if (!x) { if (abschluss.length) ende = 'fertig'; } else abschluss.push(x); continue; }
        if (cur && x) cur.z.push(/^(Achtung|Warnung|Vorsicht|Caution|Warning)\b(?!\s*:)/i.test(x) ? x.replace(/^(\S+)\s*[-–]?\s*/, 'Achtung: ') : x);
    }
    if (cur) schritte.push(cur);
    const ges = ordneSchritte(schritte);
    z.push('## Schritte\n' + ges.map(schrittMd).join('\n\n'));
    if (abschluss.length) z.push('## Abschluss\n' + abschluss.join('\n'));
    return { titel, text: z.join('\n\n'), schritte: ges.length };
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
    return { typ, titel: r.titel, kennzahlen: k, inhalt, module: modulAusInhalt(inhalt, typ), stand, lizenz, hinweise };
}

/* ---------- KI-Zuordnung: das Modell vergibt je Zeile einen Buchstaben, der Code baut daraus die Seite ---------- */
export const CODES = {
    anleitung: { T: 'title of the guide', K: 'key figure (time, difficulty, cost) as name or value', W: 'tool or material needed', E: 'introduction', H: 'step heading (e.g. "Step 3 Battery")', S: 'instruction text of a step', N: 'note or tip inside a step', B: 'warning, danger or safety notice (e.g. "Caution", "Warning", hot, sharp, electric)', A: 'closing sentence of the guide', X: 'junk: shop, ads, menus, comments, statistics, footer, author, buttons' },
    rezept: { T: 'title of the recipe', K: 'key figure (servings, time)', W: 'ingredient', Z: 'preparation step', N: 'note or tip', B: 'warning or safety notice (e.g. lye, hot, allergy)', E: 'introduction', X: 'junk: shop, ads, menus, comments, footer, buttons' },
    stoerung: { T: 'title of the fault', K: 'key figure', Y: 'symptom', U: 'cause', L: 'solution or repair step', N: 'note or tip', B: 'warning, danger or safety notice', E: 'introduction', X: 'junk: shop, ads, menus, comments, footer, buttons' },
    kommentar: { T: 'title of the comment', W: 'work commented on: author, book or article', Z: 'quote from the work', C: 'comment or opinion text', X: 'junk: menus, ads, footer, buttons' },
    notiz: { T: 'title', E: 'text', X: 'junk: menus, ads, footer, buttons' },
    begriff: { T: 'title', E: 'text', X: 'junk: menus, ads, footer, buttons' }, komponente: { T: 'title', E: 'text', X: 'junk: menus, ads, footer, buttons' }
};
const BEISPIEL = { anleitung: '1X 2T 3K 4K 5W 6W 7E 8H 9S 10S 11N 12H 13S 14A 15X 16X', rezept: '1T 2K 3W 4W 5Z 6Z 7X', stoerung: '1T 2Y 3U 4L 5L 6X' };
const FELD = { W: 'Werkzeug & Material', Y: 'Symptom', U: 'Ursache', L: 'Lösung', Z: 'Zubereitung', C: 'Kommentar' };
const kurz = (z) => (z.length > 120 ? z.slice(0, 117) + '…' : z);
const ENDE = [/^Probleme mit der Anleitung/i, /^Geschafft/i, /^Besonderer Dank/i, /^Noch auf Geschenksuche/i, /^Rüste dich für/i, /^Seitenaufrufe/i, /^Where do I|^Kommentar hinzufügen/i];
export function zeilenVon(text) {                                                // alles ab Danksagung, Autorenprofil, Kommentaren und Statistik fällt weg (Abschlusssatz davor bleibt)
    const l = bereinige(text).filter(Boolean); let letzte = -1; l.forEach((z, k) => { if (/^(Schritt|Step)\s*\d+/i.test(z)) letzte = k; });
    const i = l.findIndex((z, k) => k > letzte && ENDE.some(r => r.test(z)));                 // nur nach dem letzten Schritt (mehrere Screenshots können „Probleme mit der Anleitung?“ zwischendurch enthalten)
    return (i > 3 ? l.slice(0, i) : l).slice(0, 400);
}
export function baueTypAnfrage(zeilen, domaenen) {
    return { system: 'You sort text. Answer with exactly two words and nothing else.',
        user: 'Text lines:\n' + zeilen.slice(0, 30).map(kurz).join('\n') + '\n\nWord 1: the kind of text: anleitung (repair or how-to guide with steps), rezept (recipe), stoerung (fault with symptom and cause), kommentar (comment on a book or article) or notiz (other).\nWord 2: the field: ' + domaenen.join(', ') + '.\nAnswer like: anleitung it_elektronik', maxTok: 12 };
}
/* Fehlt der Titel (z. B. bei Screenshots oder Fotos nur der Schritte): das Modell schlägt einen kurzen Titel vor; die Seite kennzeichnet ihn als Vorschlag. */
export function baueTitelAnfrage(zeilen, typ) {
    return { system: 'You write titles. Answer with the title only, nothing else.',
        user: 'Text lines:\n' + zeilen.slice(0, 40).map(kurz).join('\n') + '\n\nWrite a short title (at most 8 words) for this ' + (typ === 'rezept' ? 'recipe' : typ === 'stoerung' ? 'fault description' : typ === 'kommentar' ? 'comment' : 'guide') + ', in the language of the text. Use only words and names that occur in the text.' };
}
export function pruefeTitel(antwort) {
    const z = String(antwort || '').split('\n').map(x => x.trim()).find(Boolean) || '';
    return z.replace(/^(title|titel)\s*[:\-]\s*/i, '').replace(/^["'„“*#\s]+|["'“”*.\s]+$/g, '').slice(0, 80);
}
export function pruefeTyp(antwort, domaenen) {
    const w = String(antwort || '').toLowerCase().match(/[a-z_]+/g) || [], typ = w.find(x => ['anleitung', 'rezept', 'stoerung', 'kommentar', 'notiz'].includes(x)) || '';
    return { typ, domaene: w.find(x => domaenen.includes(x)) || '' };
}
export function baueZeilenAnfrage(chunk, typ) {
    const c = CODES[typ] || CODES.notiz;
    return { system: 'You label the lines of a copied web page. Answer only with line labels, nothing else.',
        user: 'Labels:\n' + Object.keys(c).map(k => k + ' = ' + c[k]).join('\n') + '\n\nRules: The title is usually the line after the breadcrumb (e.g. after "Startseite"). Everything that is not part of the content itself is X: menus, shop, prices, author, statistics, thanks, translators, profiles, comments, footer. Warnings, danger and safety notices are B, tips and remarks are N. Text printed on objects inside photos (labels, serial numbers, model plates) and the phone status bar (time, battery, signal) are X. A guide ends with its closing sentence; everything after it is X.' + (BEISPIEL[typ] ? '\nExample answer for a page: ' + BEISPIEL[typ] : '') + '\n\nLines:\n' + chunk.map(x => x.nr + ' | ' + kurz(x.z)).join('\n') + '\n\nGive every line exactly one label. Answer as pairs like 12S 13X, separated by spaces.', maxTok: chunk.length * 5 + 20 };
}
export function pruefeZeilen(antwort, chunk, typ) {
    const ok = new Set(chunk.map(x => x.nr)), erlaubt = CODES[typ] || CODES.notiz, out = new Map(); let m; const re = /(\d+)\s*[:=.)-]?\s*([A-Za-z])\b/g;
    while ((m = re.exec(String(antwort || '')))) { const nr = +m[1], c = m[2].toUpperCase(); if (ok.has(nr) && erlaubt[c] && !out.has(nr)) out.set(nr, c); }
    return out;
}
export function ordneZu(zeilen, codes, typ, opt) {
    opt = opt || {}; const hinweise = [], liste = [];
    zeilen.forEach((z, i) => { let c = codes.get(i + 1); if (!c) { c = 'X'; hinweise.push('unlabeled'); } liste.push({ z, c }); });
    const hat = (c) => liste.some(x => x.c === c), val = (c) => liste.filter(x => x.c === c).map(x => x.z);
    let titel = (val('T')[0] || '').replace(/^#+\s*/, '') || (suche(zeilen, /^(Startseite|Home)$/i) >= 0 ? titelVon(zeilen) : '');   // Rückfall: Brotkrumen-Regel
    const kz = []; let offen = null;
    for (const z of val('K')) {
        const m = /^([^:]{2,40}):\s*(.*)$/.exec(z);
        if (m) { if (m[2]) { kz.push({ key: m[1].trim(), val: m[2].trim(), einheit: '' }); offen = null; } else offen = m[1].trim(); }
        else if (offen) { kz.push({ key: offen, val: z, einheit: '' }); offen = null; }
    }
    if (!kz.length) kz.push(...kennzahlen(zeilen));                                                                 // Rückfall: bekannte Kennzahl-Namen per Regel
    const hinweisZeilen = () => liste.filter(x => x.c === 'N' || x.c === 'B').map(x => (x.c === 'B' ? 'Achtung: ' : 'Hinweis: ') + x.z).join('\n');
    const teile = [], einl = val('E').join('\n'); if (einl) teile.push(einl);
    const felder = (codeListe) => { for (const c of codeListe) if (hat(c)) { const l = [...new Set(val(c).filter(x => !PREIS.test(x) && !WERTUNG.test(x)))]; if (l.length) teile.push('## ' + (c === 'W' && typ === 'rezept' ? 'Zutaten' : FELD[c]) + '\n' + (c === 'W' && typ !== 'kommentar' ? liste_md(l) : l.join('\n'))); } };
    if (typ === 'anleitung') {
        felder(['W']);
        const schritte = []; let cur = null;
        for (const { z, c } of liste) {
            if (c === 'H') { const m = /^(?:Schritt|Step)\s*(\d+)\s*[–:.-]?\s*(.*)$/i.exec(z); cur = { n: m ? m[1] : '', name: m ? m[2].trim() : z, z: [] }; schritte.push(cur); }
            else if (c === 'S' || c === 'N' || c === 'B') { if (!cur) { cur = { n: '', name: '', z: [] }; schritte.push(cur); } cur.z.push(c === 'N' ? 'Hinweis: ' + z : c === 'B' ? 'Achtung: ' + z : z); }
        }
        const ges = ordneSchritte(schritte); if (ges.length) teile.push('## Schritte\n' + ges.map(schrittMd).join('\n\n')); else hinweise.push('noSteps');
        const ab = val('A').join('\n'); if (ab) teile.push('## Abschluss\n' + ab);
    } else if (typ === 'rezept') { felder(['W', 'Z']); const n = hinweisZeilen(); if (n) teile.push(n); }
    else if (typ === 'stoerung') { felder(['Y', 'U', 'L']); const n = hinweisZeilen(); if (n) teile.push(n); }
    else if (typ === 'kommentar') { felder(['W']); const z = val('Z').map(x => '> ' + x).join('\n'); if (z) teile.push(z); const c = val('C').join('\n'); if (c) teile.push(c); }
    const l = bereinige(opt.text || ''), stand = (l.find(x => /^Zuletzt aktualisiert am /i.test(x)) || '').replace(/^Zuletzt aktualisiert am /i, ''), lizenz = (l.find(x => /^Lizenziert unter /i.test(x)) || '').replace(/^Lizenziert unter /i, '');
    const q = []; if (opt.quelle) q.push(String(opt.quelle).trim()); if (stand) q.push('Stand ' + stand); if (lizenz) q.push(lizenz);
    if (!titel) hinweise.push('noTitle');
    const inhalt = teile.join('\n\n') + (q.length && typ !== 'notiz' ? '\n\n*Quelle: ' + q.join(', ') + '*' : '');
    return { typ, titel, kennzahlen: kz, inhalt, module: modulAusInhalt(inhalt, typ), stand, lizenz, hinweise: [...new Set(hinweise)] };
}
function liste_md(z) { return z.map(x => '- ' + x).join('\n'); }
export async function sortiereMitKi({ text, typ, quelle, senden, signal, onStatus, domaenen, chunkGroesse }) {
    const zeilen = zeilenVon(text); if (!zeilen.length) return { ...erfasse(text, { typ, quelle }), ki: true };
    const dom = domaenen || []; let gebiet = '';
    if (!typ || !MODULE[typ]) {
        onStatus && onStatus({ phase: 'typ' });
        const r = pruefeTyp(await senden(baueTypAnfrage(zeilen, dom)), dom); typ = r.typ || erkenne(text); gebiet = r.domaene;
    }
    const codes = new Map(), n = chunkGroesse || 40, antworten = [];
    const frage = async (anfrage) => { const a = await senden(anfrage); antworten.push(String(a || '').slice(0, 600)); return a; };
    for (let a = 0; a < zeilen.length; a += n) {
        if (signal && signal.aborted) throw new Error('aborted');
        const chunk = zeilen.slice(a, a + n).map((z, i) => ({ nr: a + i + 1, z }));
        onStatus && onStatus({ phase: 'zeilen', von: a + 1, bis: a + chunk.length, von_gesamt: zeilen.length });
        for (const [k, v] of pruefeZeilen(await frage(baueZeilenAnfrage(chunk, typ)), chunk, typ)) codes.set(k, v);
    }
    if (typ === 'anleitung') zeilen.forEach((z, i) => { if (/^(Schritt|Step)\s*\d+/i.test(z)) codes.set(i + 1, 'H'); });      // Schrittüberschriften sind eindeutig, das Modell muss sie nicht raten
    const fehlt = zeilen.map((z, i) => ({ nr: i + 1, z })).filter(x => !codes.has(x.nr));                 // einmal nachfragen, nur nach den fehlenden Zeilen
    for (let a = 0; a < fehlt.length && fehlt.length <= 200; a += n) {
        if (signal && signal.aborted) throw new Error('aborted');
        const chunk = fehlt.slice(a, a + n); onStatus && onStatus({ phase: 'nach', anzahl: fehlt.length });
        for (const [k, v] of pruefeZeilen(await frage(baueZeilenAnfrage(chunk, typ)), chunk, typ)) codes.set(k, v);
    }
    const r = ordneZu(zeilen, codes, typ, { text, quelle });
    if (!r.titel && typeof senden === 'function') {
        if (signal && signal.aborted) throw new Error('aborted'); onStatus && onStatus({ phase: 'titel' });
        const t = pruefeTitel(await frage(baueTitelAnfrage(zeilen, typ)));
        if (t) { r.titel = t; r.hinweise = r.hinweise.filter(h => h !== 'noTitle').concat('titleSuggested'); }
    }
    const regel = erfasse(text, { typ, quelle });                                        // Gegenprobe: lieferte die Zuordnung deutlich weniger als die festen Regeln, gilt das Regelergebnis
    const schritte = (x) => x.module.filter(m => m.t === 'schritt').length, laenge = (x) => x.inhalt.length;
    if (laenge(r) < 0.6 * laenge(regel) || schritte(r) < schritte(regel)) {
        const e = { ...regel, titel: regel.titel || r.titel, hinweise: [...new Set(regel.hinweise.filter(h => h !== 'noTitle' || !(regel.titel || r.titel)).concat('kiWeak'))] };
        return { ...e, domaene: gebiet, ki: true, antworten };
    }
    return { ...r, domaene: gebiet, ki: true, antworten };
}
