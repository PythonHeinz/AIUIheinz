/* tools/picco/mod/kalender.js – iCal (Google Kalender, „Geheime Adresse im iCal-Format“) lesen und als Picco-Seite „Kalender“ aufbereiten.
 * Reine Funktionen: kein Netz, keine Oberfläche, kein Browserspeicher. Der Abruf läuft über den Server (POST /api/kalender), die Seite ruft hier nur auf.
 *
 * Unterstützt: einzelne und ganztägige Termine, Zeitzonen (UTC „Z“, TZID, schwebend = Ortszeit des Handys), Wiederholungen
 * (RRULE: FREQ DAILY/WEEKLY/MONTHLY/YEARLY, INTERVAL, COUNT, UNTIL, BYDAY mit und ohne Zahl, BYMONTHDAY, BYMONTH), Ausnahmen (EXDATE),
 * verschobene oder geänderte Einzeltermine (RECURRENCE-ID), abgesagte Termine (STATUS:CANCELLED), DURATION statt DTEND.
 * Nicht unterstützt (bewusst): BYSETPOS, RDATE, BYWEEKNO/BYYEARDAY, „diesen und alle folgenden“ (RANGE=THISANDFUTURE); solche Regeln
 * werden wie ohne diese Teile gelesen. Teilnehmer, Beschreibung und Ort werden nie gelesen.
 *
 * Seitenformat wie alle Picco-Seiten (mod/rahmen.js, hier nur benutzt, nicht geändert):
 *   # Kalender / @ <Zeit des Abrufs> / Leerzeile / „Heute, Fr 11.12.“ / „09:00 Zahnarzt“ / „ganztägig Geburtstag Anna“ …
 * Heute und die nächsten 7 Tage, höchstens etwa 2 KB. Ein Termin in der nächsten Stunde kommt zusätzlich als Seite „Gleich“ mit „! prio=1“. */
import { baueText, zeitText, MAX_BYTES } from './rahmen.js';

export const SEITE = 'Kalender', SEITE_BALD = 'Gleich';
/* Monatsansicht am Picco (Firmware ab v0.14): versteckte Seite mit allen Terminen von VOR_TAGE zurück bis NACH_TAGE voraus,
 * eine Zeile je Termin und Tag: „JJJJMMTT HH:MM Titel“, ganztägig „JJJJMMTT - Titel“. */
export const SEITE_TERMINE = '_termine', VOR_TAGE = 31, NACH_TAGE = 92, MAX_TERMIN_TITEL = 40;
export const TAGE = 8, MAX_SEITE_BYTES = 2000, BALD_MINUTEN = 60, MAX_TITEL = 60;
const TAG = 864e5, MAX_SCHRITTE = 60000;
const zwei = (n) => String(n).padStart(2, '0');

/* ---------- iCal lesen ---------- */

/* Zeilen entfalten (Fortsetzung beginnt mit Leerzeichen oder Tab) und zerlegen: { name, params, wert }. */
export function zeilen(ics) {
    return String(ics || '').replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n').map(zerlegeZeile).filter(Boolean);
}
function teileAussen(s, trenner) {
    const out = []; let inQ = false, von = 0;
    for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '"') inQ = !inQ; else if (c === trenner && !inQ) { out.push(s.slice(von, i)); von = i + 1; } }
    out.push(s.slice(von)); return out;
}
function zerlegeZeile(z) {
    let inQ = false, ix = -1;
    for (let i = 0; i < z.length; i++) { const c = z[i]; if (c === '"') inQ = !inQ; else if (c === ':' && !inQ) { ix = i; break; } }
    if (ix < 1) return null;
    const teile = teileAussen(z.slice(0, ix), ';'), params = {};
    for (const p of teile.slice(1)) { const e = p.indexOf('='); if (e > 0) params[p.slice(0, e).toUpperCase()] = p.slice(e + 1).replace(/^"|"$/g, ''); }
    return { name: teile[0].trim().toUpperCase(), params, wert: z.slice(ix + 1) };
}
const textWert = (s) => String(s).replace(/\\([nN,;\\])/g, (m, c) => (c === 'n' || c === 'N' ? ' ' : c)).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();

/* Zeit lesen: { ganztags, y, m, d, h, mi, s, utc, tz } oder null. */
function leseZeit(wert, params = {}) {
    const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(String(wert).trim());
    if (!m) return null;
    const ganztags = String(params.VALUE || '').toUpperCase() === 'DATE' || m[4] === undefined;
    return { ganztags, y: +m[1], m: +m[2], d: +m[3], h: +(m[4] || 0), mi: +(m[5] || 0), s: +(m[6] || 0), utc: !!m[7], tz: params.TZID || '' };
}
const tagNr = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / TAG);   // Kalendertag als fortlaufende Zahl (1970-01-01 = 0)
const tagVon = (nr) => { const x = new Date(nr * TAG); return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate() }; };
const wochentag = (nr) => (new Date(nr * TAG).getUTCDay() + 6) % 7;   // 0 = Montag

const formate = new Map();
function versatz(ms, tz) {
    let f = formate.get(tz);
    if (!f) { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); formate.set(tz, f); }
    const p = {}; for (const x of f.formatToParts(new Date(ms))) p[x.type] = +x.value;
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}
/* Wanduhrzeit in einer Zeitzone -> echter Zeitpunkt (ms). Unbekannte Zone: null. */
function inZone(y, m, d, h, mi, s, tz) {
    try {
        const roh = Date.UTC(y, m - 1, d, h, mi, s);
        const o1 = versatz(roh, tz); let r = roh - o1;
        const o2 = versatz(r, tz); if (o2 !== o1) r = roh - o2;
        return r;
    } catch (e) { return null; }
}
/* Zeitpunkt (ms) eines Zeitwerts mit Uhrzeit; Datum und Uhrzeit können getrennt gegeben werden (für Wiederholungen). */
function zeitpunkt(t, nr = null) {
    const { y, m, d } = nr === null ? t : tagVon(nr);
    if (t.utc) return Date.UTC(y, m - 1, d, t.h, t.mi, t.s);
    if (t.tz) { const r = inZone(y, m, d, t.h, t.mi, t.s, t.tz); if (r !== null) return r; }
    return new Date(y, m - 1, d, t.h, t.mi, t.s).getTime();   // schwebend: Ortszeit des Handys
}
function dauerMs(wert) {
    const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(String(wert).trim());
    if (!m) return null;
    const ms = ((+m[2] || 0) * 7 + (+m[3] || 0)) * TAG + (+m[4] || 0) * 36e5 + (+m[5] || 0) * 6e4 + (+m[6] || 0) * 1e3;
    return m[1] === '-' ? -ms : ms;
}

const TAGE_KURZ = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 };
function leseRegel(wert) {
    const r = { freq: '', iv: 1, count: 0, until: null, byday: [], bymonthday: [], bymonth: [] };
    for (const t of String(wert).split(';')) {
        const e = t.indexOf('='); if (e < 1) continue;
        const k = t.slice(0, e).toUpperCase(), v = t.slice(e + 1);
        if (k === 'FREQ') r.freq = v.toUpperCase();
        else if (k === 'INTERVAL') r.iv = Math.max(1, parseInt(v, 10) || 1);
        else if (k === 'COUNT') r.count = Math.max(0, parseInt(v, 10) || 0);
        else if (k === 'UNTIL') r.until = leseZeit(v);
        else if (k === 'BYDAY') for (const x of v.split(',')) { const m = /^([+-]?\d{1,2})?(MO|TU|WE|TH|FR|SA|SU)$/i.exec(x.trim()); if (m) r.byday.push({ n: m[1] ? parseInt(m[1], 10) : 0, tag: TAGE_KURZ[m[2].toUpperCase()] }); }
        else if (k === 'BYMONTHDAY') r.bymonthday = v.split(',').map((x) => parseInt(x, 10)).filter((x) => x && Math.abs(x) <= 31);
        else if (k === 'BYMONTH') r.bymonth = v.split(',').map((x) => parseInt(x, 10)).filter((x) => x >= 1 && x <= 12);
    }
    return ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(r.freq) ? r : null;
}
const tageImMonat = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
/* Passt dieser Kalendertag zur Regel (Start = Tag des ersten Termins)? */
function passt(nr, start, r) {
    const a = tagVon(nr), s = tagVon(start), wt = wochentag(nr), dim = tageImMonat(a.y, a.m);
    if (r.bymonth.length && !r.bymonth.includes(a.m)) return false;
    const tagImMonat = () => {
        if (r.bymonthday.length) return r.bymonthday.some((x) => (x > 0 ? x === a.d : dim + x + 1 === a.d));
        if (r.byday.length) return r.byday.some((b) => b.tag === wt && (b.n === 0 || (b.n > 0 ? Math.ceil(a.d / 7) === b.n : Math.ceil((dim - a.d + 1) / 7) === -b.n)));
        return a.d === s.d;
    };
    if (r.freq === 'DAILY') {
        if ((nr - start) % r.iv) return false;
        if (r.bymonthday.length && !r.bymonthday.some((x) => (x > 0 ? x === a.d : dim + x + 1 === a.d))) return false;
        return !r.byday.length || r.byday.some((b) => b.tag === wt);
    }
    if (r.freq === 'WEEKLY') {
        const wochen = Math.round(((nr - wt) - (start - wochentag(start))) / 7);
        if (wochen % r.iv) return false;
        return (r.byday.length ? r.byday.map((b) => b.tag) : [wochentag(start)]).includes(wt);
    }
    if (r.freq === 'MONTHLY') return (((a.y - s.y) * 12 + (a.m - s.m)) % r.iv === 0) && tagImMonat();
    return ((a.y - s.y) % r.iv === 0) && (r.bymonth.length ? true : a.m === s.m) && tagImMonat();   // YEARLY
}

/* Alle Termine (Einzelfälle und Wiederholungen) im Fenster. Ein Eintrag: { ganztags, von, bis, titel }.
 * Ganztägig: von und bis sind Kalendertage (bis ausschließend), sonst Millisekunden. fenster = { vonTag, bisTag, vonMs, bisMs }. */
export function termine(ics, jetzt = new Date(), tage = TAGE) {
    const f = fensterVon(jetzt, tage), out = [], aenderungen = new Set(), meister = [];
    const ereignisse = []; let akt = null;
    for (const z of zeilen(ics)) {
        if (z.name === 'BEGIN' && z.wert.toUpperCase() === 'VEVENT') akt = { ausnahmen: [], uid: '', titel: '', start: null, ende: null, dauer: null, regel: null, abgesagt: false, kennung: null };
        else if (z.name === 'END' && z.wert.toUpperCase() === 'VEVENT') { if (akt) ereignisse.push(akt); akt = null; }
        else if (akt) {
            if (z.name === 'UID') akt.uid = z.wert.trim();
            else if (z.name === 'SUMMARY') akt.titel = textWert(z.wert);
            else if (z.name === 'DTSTART') akt.start = leseZeit(z.wert, z.params);
            else if (z.name === 'DTEND') akt.ende = leseZeit(z.wert, z.params);
            else if (z.name === 'DURATION') akt.dauer = dauerMs(z.wert);
            else if (z.name === 'RRULE') akt.regel = leseRegel(z.wert);
            else if (z.name === 'EXDATE') for (const v of z.wert.split(',')) { const t = leseZeit(v, z.params); if (t) akt.ausnahmen.push(schluessel(t)); }
            else if (z.name === 'RECURRENCE-ID') akt.kennung = leseZeit(z.wert, z.params);
            else if (z.name === 'STATUS') akt.abgesagt = z.wert.trim().toUpperCase() === 'CANCELLED';
        }
    }
    for (const e of ereignisse) { if (e.kennung && e.uid) aenderungen.add(e.uid + '|' + schluessel(e.kennung)); }
    for (const e of ereignisse) { if (e.start && !e.abgesagt) (e.regel && !e.kennung ? meister : out).push(e); }
    const ergebnis = [];
    const nimm = (e, start, nr = null) => {
        const g = e.start.ganztags;
        let von, bis;
        if (g) {
            von = nr === null ? tagNr(e.start.y, e.start.m, e.start.d) : nr;
            const bisBasis = e.ende && e.ende.ganztags ? tagNr(e.ende.y, e.ende.m, e.ende.d) - tagNr(e.start.y, e.start.m, e.start.d) : (e.dauer !== null ? Math.max(1, Math.round(e.dauer / TAG)) : 1);
            bis = von + Math.max(1, bisBasis);
            if (!(von < f.bisTag && bis > f.vonTag)) return;
        } else {
            von = nr === null ? zeitpunkt(e.start) : zeitpunkt(e.start, nr);
            const laenge = e.ende && !e.ende.ganztags ? zeitpunkt(e.ende) - zeitpunkt(e.start) : (e.dauer !== null ? e.dauer : 0);
            bis = von + Math.max(0, laenge);
            if (!(von < f.bisMs && (bis > f.vonMs || (bis === von && von >= f.vonMs)))) return;
        }
        ergebnis.push({ ganztags: g, von, bis, titel: e.titel });
    };
    for (const e of out) nimm(e);
    for (const e of meister) {
        const r = e.regel, start = tagNr(e.start.y, e.start.m, e.start.d);
        let gezaehlt = 0, bisEnde = Infinity;
        if (r.until) bisEnde = r.until.ganztags ? tagNr(r.until.y, r.until.m, r.until.d) : Math.floor(zeitpunkt(r.until) / TAG);
        const letzter = Math.min(f.bisTag - 1, start + MAX_SCHRITTE);
        // Ohne COUNT hängt „passt“ nur vom Tag und vom Start ab: die Schleife darf kurz vor dem Fenster beginnen (Platz für mehrtägige Termine).
        for (let nr = r.count ? start : Math.max(start, f.vonTag - 62); nr <= letzter; nr++) {
            if (nr !== start && !passt(nr, start, r)) continue;
            if (nr > bisEnde) break;
            if (r.count && ++gezaehlt > r.count) break;
            const t = e.start.ganztags ? nr : zeitpunkt(e.start, nr);
            const key = (e.start.ganztags ? 'D' : 'T') + t;
            if (e.ausnahmen.includes(key) || aenderungen.has(e.uid + '|' + key)) continue;
            nimm(e, t, nr);
        }
    }
    return ergebnis.sort((a, b) => (a.ganztags === b.ganztags ? a.von - b.von : a.ganztags ? -1 : 1) || a.titel.localeCompare(b.titel));
}
function schluessel(t) { return (t.ganztags ? 'D' + tagNr(t.y, t.m, t.d) : 'T' + zeitpunkt(t)); }

/* Fenster: heute 0:00 (Ortszeit des Handys) bis in `tage` Tagen. */
export function fensterVon(jetzt = new Date(), tage = TAGE) {
    const y = jetzt.getFullYear(), m = jetzt.getMonth(), d = jetzt.getDate();
    return { vonTag: tagNr(y, m + 1, d), bisTag: tagNr(y, m + 1, d) + tage, vonMs: new Date(y, m, d).getTime(), bisMs: new Date(y, m, d + tage).getTime() };
}

/* ---------- Seite aufbereiten ---------- */
const TEXTE = {
    de: { heute: 'Heute', morgen: 'Morgen', ganz: 'ganztägig', bis: 'bis', keine: 'Keine Termine in den nächsten 7 Tagen.', tage: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'] },
    en: { heute: 'Today', morgen: 'Tomorrow', ganz: 'all day', bis: 'until', keine: 'No events in the next 7 days.', tage: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] }
};
const uhrzeit = (ms) => { const d = new Date(ms); return zwei(d.getHours()) + ':' + zwei(d.getMinutes()); };
const kuerze = (s, max = MAX_TITEL) => { const t = String(s || '').trim() || '–'; return t.length > max ? t.slice(0, max - 1) + '…' : t; };

/* Termine nach Tagen: [{ nr, eintraege: [{ ganztags, zeit, titel }] }]. Schon beendete Termine von heute fehlen. */
export function nachTagen(liste, jetzt = new Date(), tage = TAGE) {
    const f = fensterVon(jetzt, tage), karte = new Map(), jetztMs = jetzt.getTime();
    const buche = (nr, e) => { if (nr < f.vonTag || nr >= f.bisTag) return; if (!karte.has(nr)) karte.set(nr, []); karte.get(nr).push(e); };
    for (const t of liste) {
        if (t.ganztags) { for (let nr = Math.max(t.von, f.vonTag); nr < Math.min(t.bis, f.bisTag); nr++) buche(nr, { ganztags: true, zeit: '', titel: t.titel }); continue; }
        if (t.bis < jetztMs && t.von < jetztMs) continue;            // schon vorbei
        const s = new Date(t.von), nr = tagNr(s.getFullYear(), s.getMonth() + 1, s.getDate());
        if (nr < f.vonTag) buche(f.vonTag, { ganztags: false, zeit: '', bisZeit: uhrzeit(t.bis), titel: t.titel, von: t.von });   // läuft seit gestern
        else buche(nr, { ganztags: false, zeit: uhrzeit(t.von), titel: t.titel, von: t.von });
    }
    return [...karte.keys()].sort((a, b) => a - b).map((nr) => ({ nr, eintraege: karte.get(nr).sort((a, b) => (a.ganztags === b.ganztags ? (a.von || 0) - (b.von || 0) : a.ganztags ? -1 : 1)) }));
}

/* Text der Seite (ohne Titel und Zeitzeile). Höchstens MAX_SEITE_BYTES; wird gekürzt, steht am Ende „…“. */
export function seitenText(tageListe, jetzt = new Date(), lang = 'de') {
    const T = TEXTE[lang === 'en' ? 'en' : 'de'];
    if (!tageListe.length) return T.keine;
    const heute = tagNr(jetzt.getFullYear(), jetzt.getMonth() + 1, jetzt.getDate()), enc = new TextEncoder();
    const bloecke = [];
    for (const t of tageListe) {
        const x = new Date(t.nr * TAG), kopf = T.tage[x.getUTCDay()] + ' ' + zwei(x.getUTCDate()) + '.' + zwei(x.getUTCMonth() + 1) + '.';
        const name = t.nr === heute ? T.heute + ', ' + kopf : t.nr === heute + 1 ? T.morgen + ', ' + kopf : kopf;
        bloecke.push({ kopf: name, zeilen: t.eintraege.map((e) => (e.ganztags ? T.ganz : e.bisZeit ? T.bis + ' ' + e.bisZeit : e.zeit) + ' ' + kuerze(e.titel)) });
    }
    let text = '', abgeschnitten = false;
    outer: for (const b of bloecke) {
        const teile = [b.kopf].concat(b.zeilen);
        for (let i = 0; i < teile.length; i++) {
            const neu = text + (text ? (i === 0 ? '\n\n' : '\n') : '') + teile[i];
            if (enc.encode(neu + '\n…').length > MAX_SEITE_BYTES) { abgeschnitten = true; break outer; }
            text = neu;
        }
    }
    return abgeschnitten ? text + '\n…' : text;
}

/* Termine in der nächsten Stunde (nur mit Uhrzeit, ab jetzt): Liste { zeit, titel }. */
export function bald(liste, jetzt = new Date(), minuten = BALD_MINUTEN) {
    const von = jetzt.getTime(), bis = von + minuten * 6e4;
    return liste.filter((t) => !t.ganztags && t.von >= von && t.von <= bis).sort((a, b) => a.von - b.von).map((t) => ({ zeit: uhrzeit(t.von), titel: t.titel }));
}

/* Zusätzliche Kopfzeile („! prio=1“) nach Titel und Zeitzeile einfügen. */
export function mitKopfzeile(nachricht, zeile) {
    const z = String(nachricht).split('\n'); let i = 0;
    while (i < z.length && ((i === 0 && z[0].startsWith('#')) || z[i].startsWith('@') || z[i].startsWith('!'))) i++;
    z.splice(i, 0, zeile); return z.join('\n');
}

/* Fertige Seiten aus einer Terminliste: { kalender: Nachricht, gleich: Nachricht | null, anzahl }. Gleich gibt es nur, wenn ein Termin in der nächsten Stunde liegt.
 * abruf = Zeitpunkt des Abrufs (für die Zeitzeile „@“), nicht die Zeit des Bauens. */
export function seiten(liste, jetzt = new Date(), lang = 'de', abruf = jetzt) {
    const zeit = zeitText(abruf), tageListe = nachTagen(liste, jetzt);
    const kalender = baueText({ titel: SEITE, zeit, text: seitenText(tageListe, jetzt, lang) });
    const nah = bald(liste, jetzt);
    const gleich = nah.length ? mitKopfzeile(baueText({ titel: SEITE_BALD, zeit, text: nah.map((n) => n.zeit + ' ' + kuerze(n.titel)).join('\n') }), '! prio=1') : null;
    const termine = baueText({ titel: SEITE_TERMINE, zeit, text: termineText(liste, jetzt) });
    return { kalender, gleich, termine, anzahl: tageListe.reduce((s, t) => s + t.eintraege.length, 0) };
}

/* Beginn und Länge des Abruffensters für die Monatsansicht (in Tagen). */
export function abrufFenster(jetzt = new Date()) {
    return { start: new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() - VOR_TAGE), tage: VOR_TAGE + NACH_TAGE + 1 };
}
/* Text der Seite „_termine“. Passt nicht alles in eine Sendung, fallen die Termine weg, die am weitesten von heute entfernt sind. */
export function termineText(liste, jetzt = new Date()) {
    const heute = tagNr(jetzt.getFullYear(), jetzt.getMonth() + 1, jetzt.getDate()), von = heute - VOR_TAGE, bis = heute + NACH_TAGE + 1;
    const ymd = (nr) => { const a = tagVon(nr); return String(a.y) + zwei(a.m) + zwei(a.d); };
    const out = [];
    for (const t of liste) {
        const titel = kuerze(t.titel, MAX_TERMIN_TITEL).replace(/[\r\n]+/g, ' ');
        if (t.ganztags) { for (let nr = Math.max(t.von, von); nr < Math.min(t.bis, bis); nr++) out.push({ nr, ms: 0, z: ymd(nr) + ' - ' + titel }); continue; }
        const s = new Date(t.von), nr = tagNr(s.getFullYear(), s.getMonth() + 1, s.getDate());
        if (nr >= von && nr < bis) out.push({ nr, ms: t.von, z: ymd(nr) + ' ' + uhrzeit(t.von) + ' ' + titel });
    }
    const enc = new TextEncoder(), platz = MAX_BYTES - 200;
    let bytes = 0; const behalten = [];
    for (const e of out.slice().sort((a, b) => Math.abs(a.nr - heute) - Math.abs(b.nr - heute) || a.ms - b.ms)) {
        const n = enc.encode(e.z).length + 1; if (bytes + n > platz) break; bytes += n; behalten.push(e);
    }
    return behalten.sort((a, b) => a.nr - b.nr || a.ms - b.ms).map((e) => e.z).join('\n');
}

/* Adresse grob prüfen (die eigentliche Prüfung macht der Server): '' = in Ordnung, sonst 'leer' | 'form'. */
export function adresseFehler(s) {
    const u = String(s || '').trim();
    if (!u) return 'leer';
    return /^(https:\/\/|webcal:\/\/)[^\s]+$/i.test(u) && /\.ics(\?.*)?$/i.test(u) ? '' : 'form';
}
