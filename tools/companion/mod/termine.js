/* tools/companion/mod/termine.js – Termine (ohne DOM): Datenmodell, Zeitrechnung und Übergänge. Der Code rechnet, das Modell bekommt nur das Ergebnis.
 * Ein Termin gehört zu einer Figur (c.termine), entsteht erst als Vorschlag und gilt, wenn der Benutzer ihn bestätigt hat.
 * Zeiten stehen ohne Zeitzone als Ortszeit: „JJJJ-MM-TT“ (ganztägig) oder „JJJJ-MM-TTTHH:MM“. Daher macht die Sommerzeit keinen Ärger.
 * Termine sind Laufzeitdaten: sie gehören nicht in „Person kopieren“ und nicht in die Anweisung, nur in die Sicherung der Figur. */
import { tagIso, wochentag } from './zeit.js';

export const DAUER = 3 * 3600e3;           // ohne Ende gilt ein Termin mit Uhrzeit so lange
export const MORGEN = 6;                    // ganztägig: vorbei am nächsten Morgen um diese Uhrzeit
export const VERFALL = 14 * 86400e3;        // unbestätigter Vorschlag verfällt nach so langer Zeit
export const STATUS = ['vorgeschlagen', 'bestaetigt', 'stattgefunden', 'verschoben', 'abgesagt'];

const zwei = (n) => String(n).padStart(2, '0');
const ISO = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/;
export function gueltig(s) {
    const m = ISO.exec(String(s || ''));
    if (!m) return false;
    const d = new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
    return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] && +(m[4] || 0) < 24 && +(m[5] || 0) < 60;
}
export const hatUhr = (s) => String(s).includes('T');
const ms = (s) => { const m = ISO.exec(s); return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)).getTime(); };
const naechsterMorgen = (s) => { const m = ISO.exec(s); return new Date(+m[1], +m[2] - 1, +m[3] + 1, MORGEN, 0).getTime(); };

export const beginn = (t) => ms(t.von);
export function ende(t) {
    const bis = gueltig(t.bis) && ms(t.bis) >= ms(t.von) ? t.bis : '';
    if (bis) return hatUhr(bis) ? ms(bis) : naechsterMorgen(bis);
    return hatUhr(t.von) ? ms(t.von) + DAUER : naechsterMorgen(t.von);
}
/* 'kommt', 'laeuft' oder 'vorbei' */
export const lage = (t, jetzt) => (jetzt < beginn(t) ? 'kommt' : jetzt < ende(t) ? 'laeuft' : 'vorbei');

/* Der Zustand, wie er jetzt gilt, ohne etwas zu ändern: ein bestätigter Termin gilt nach seinem Ende als gehalten, ein alter Vorschlag als verfallen. */
export function wirksam(t, jetzt) {
    if (t.status === 'bestaetigt' && lage(t, jetzt) === 'vorbei') return 'stattgefunden';
    if (t.status === 'vorgeschlagen' && (lage(t, jetzt) === 'vorbei' || jetzt - (t.erstellt || 0) > VERFALL)) return 'verfallen';
    return t.status;
}

const liste = (c) => (c && c.typ !== 'selbst' && Array.isArray(c.termine) ? c.termine.filter((t) => t && gueltig(t.von)) : []);
const nachBeginn = (a, b) => beginn(a) - beginn(b);
export const kommende = (c, jetzt) => liste(c).filter((t) => wirksam(t, jetzt) === 'bestaetigt').sort(nachBeginn);
export const offene = (c, jetzt) => liste(c).filter((t) => wirksam(t, jetzt) === 'vorgeschlagen').sort(nachBeginn);
export const gehaltene = (c, jetzt) => liste(c).filter((t) => wirksam(t, jetzt) === 'stattgefunden').sort(nachBeginn);

let zaehler = 0;
/* Neuer Vorschlag; null, wenn das Datum nicht stimmt. f: text, ort, von, bis, quelle, ersetzt. */
export function neu(f, jetzt) {
    if (!gueltig(f.von)) return null;
    const t = { id: 't' + jetzt.toString(36) + (zaehler++).toString(36), text: String(f.text || '').trim(), ort: String(f.ort || '').trim(), von: f.von, bis: gueltig(f.bis) ? f.bis : '', status: 'vorgeschlagen', erstellt: jetzt, rueckblick: '' };
    if (f.quelle) t.quelle = f.quelle;
    if (f.ersetzt) t.ersetzt = f.ersetzt;
    if (f.nachricht) t.nachricht = f.nachricht;      // Zeit der Nachricht, an der die Karte im Chat hängt
    return t;
}
const finde = (c, id) => (c.termine || []).find((t) => t.id === id);

/* Der Benutzer bestätigt, wenn nötig mit Korrektur von Datum, Uhrzeit, Ort oder Text. Ersetzt der Termin einen älteren, gilt der ältere als verschoben. */
export function bestaetigen(c, id, korrektur, jetzt) {
    const t = finde(c, id), k = korrektur || {};
    if (!t || t.status !== 'vorgeschlagen') return false;
    if (k.von !== undefined && !gueltig(k.von)) return false;
    ['von', 'bis', 'ort', 'text'].forEach((n) => { if (k[n] !== undefined) t[n] = n === 'von' || n === 'bis' ? (n === 'bis' && !gueltig(k[n]) ? '' : k[n]) : String(k[n]).trim(); });
    t.status = 'bestaetigt'; t.bestaetigt = jetzt;
    const alt = t.ersetzt && finde(c, t.ersetzt);
    if (alt && alt.status === 'bestaetigt') { alt.status = 'verschoben'; alt.geaendertAm = jetzt; }
    return true;
}
/* Absagen (nur über den Chat): ein bestätigter oder offener Termin gilt nicht mehr. */
export function absagen(c, id, jetzt) {
    const t = finde(c, id);
    if (!t || !['vorgeschlagen', 'bestaetigt'].includes(t.status)) return false;
    t.status = 'abgesagt'; t.geaendertAm = jetzt || 0;
    return true;
}
/* Verschieben: ein neuer Vorschlag mit Verweis; der alte bleibt, bis der neue bestätigt ist. */
export function verschieben(c, id, f, jetzt) {
    const alt = finde(c, id);
    if (!alt || alt.status !== 'bestaetigt') return null;
    const da = (c.termine || []).find((x) => x.ersetzt === id && x.status === 'vorgeschlagen');
    if (da) return da;
    const t = neu({ text: alt.text, ort: alt.ort, von: f.von, bis: f.bis, ersetzt: id }, jetzt);
    if (t) (c.termine = c.termine || []).push(t);
    return t;
}

/* Korrigieren (Kalender): nur ein bestätigter, noch nicht vergangener Termin; das Ergebnis darf nicht in der Vergangenheit liegen. f: text, ort, von, bis. */
export function korrigieren(c, id, f, jetzt) {
    const t = finde(c, id);
    if (!t || wirksam(t, jetzt) !== 'bestaetigt') return false;
    const von = f.von !== undefined ? f.von : t.von, bis = gueltig(f.bis !== undefined ? f.bis : t.bis) ? (f.bis !== undefined ? f.bis : t.bis) : '';
    if (!gueltig(von) || lage({ von, bis }, jetzt) === 'vorbei') return false;
    t.von = von; t.bis = bis;
    if (f.ort !== undefined) t.ort = String(f.ort).trim();
    if (f.text !== undefined) t.text = String(f.text).trim();
    return true;
}
/* Rückgängig (Kalender): die Bestätigung nehmen, der Termin wird wieder ein Vorschlag (die Karte steht dann wieder im Chat). */
export function rueckgaengig(c, id, jetzt) {
    const t = finde(c, id);
    if (!t || wirksam(t, jetzt) !== 'bestaetigt') return false;
    t.status = 'vorgeschlagen'; t.erstellt = jetzt; delete t.bestaetigt;
    const alt = t.ersetzt && finde(c, t.ersetzt);
    if (alt && alt.status === 'verschoben') alt.status = 'bestaetigt';
    return true;
}

/* Endgültig löschen (Kalender): nur, was nicht mehr gilt (gehalten, abgesagt, verschoben, verfallen). Verweise anderer Termine auf ihn fallen mit weg. */
export function loeschen(c, id, jetzt) {
    const t = finde(c, id);
    if (!t || ['bestaetigt', 'vorgeschlagen'].includes(wirksam(t, jetzt))) return false;
    c.termine = c.termine.filter((x) => x.id !== id);
    c.termine.forEach((x) => { if (x.ersetzt === id) delete x.ersetzt; });
    return true;
}

/* Kürzlich abgesagt oder verschoben (7 Tage), solange der Termin noch nicht vorbei war: die Figur soll darauf reagieren können. */
export const GEAENDERT = 7 * 86400e3;
export const kuerzlich = (c, jetzt) => liste(c).filter((t) => ['abgesagt', 'verschoben'].includes(t.status) && t.geaendertAm && jetzt - t.geaendertAm <= GEAENDERT && lage(t, jetzt) !== 'vorbei').sort(nachBeginn);
export function zeileGeaendert(c, t, de) {
    const neuer = t.status === 'verschoben' ? (c.termine || []).find((x) => x.ersetzt === t.id && x.status === 'bestaetigt') : null;
    const was = t.text || (de ? 'Treffen' : 'Meeting');
    if (neuer) return '- ' + was + ' (' + datumText(t, de) + '): ' + (de ? 'verschoben auf ' : 'moved to ') + datumText(neuer, de);
    return '- ' + was + ' (' + datumText(t, de) + '): ' + (de ? 'abgesagt' : 'cancelled');
}

/* ---- Abfrage nach dem Termin („Wie war's?“) ---- */
/* Gehaltene Termine, nach denen der Benutzer noch nicht gefragt wurde: [{ c, t }] nach Beginn */
export function abzufragen(figuren, jetzt) {
    return (figuren || []).filter((c) => c.typ !== 'selbst').flatMap((c) => liste(c).filter((t) => wirksam(t, jetzt) === 'stattgefunden' && !t.abgefragt).map((t) => ({ c, t }))).sort((a, b) => beginn(a.t) - beginn(b.t));
}
/* Antwort des Benutzers (auch leer = übersprungen): der Termin gilt als abgefragt; eine Antwort wird zusätzlich zur Erinnerung der Figur. */
export function rueckblick(c, id, text, jetzt, de) {
    const t = finde(c, id), r = String(text || '').trim().slice(0, 1000);
    if (!t || wirksam(t, jetzt) !== 'stattgefunden') return false;
    t.status = 'stattgefunden'; t.abgefragt = true; t.rueckblick = r;
    if (r && c.gedaechtnis && Array.isArray(c.gedaechtnis.eintraege)) {
        const was = t.text ? ' (' + t.text + ')' : '';
        c.gedaechtnis.eintraege.push({ art: 'fakt', datum: t.von.slice(0, 10), text: (de ? 'Beim Treffen am ' : 'At the meeting on ') + t.von.slice(0, 10) + was + (de ? ' erzählte das Gegenüber: ' : ' the other person said: ') + r, stich: [t.text, t.ort].filter(Boolean).join(', '), gewicht: '4', frei: true });
    }
    return true;
}

/* Abgelaufenes aufräumen: Vorschläge, die verfallen sind, fallen weg; gehaltene Termine werden als solche festgeschrieben. */
export function aktualisieren(c, jetzt) {
    if (!Array.isArray(c.termine)) return false;
    const vorher = JSON.stringify(c.termine);
    c.termine = c.termine.filter((t) => t && wirksam(t, jetzt) !== 'verfallen');
    c.termine.forEach((t) => { if (wirksam(t, jetzt) === 'stattgefunden') t.status = 'stattgefunden'; });
    return JSON.stringify(c.termine) !== vorher;
}

/* ---- Datum aus Worten (für den Vorschlag auf der Karte; der Benutzer korrigiert, wenn es nicht stimmt) ---- */
const TAGE = { sonntag: 0, so: 0, sunday: 0, sun: 0, montag: 1, mo: 1, monday: 1, mon: 1, dienstag: 2, di: 2, tuesday: 2, tue: 2, mittwoch: 3, mi: 3, wednesday: 3, wed: 3, donnerstag: 4, do: 4, thursday: 4, thu: 4, freitag: 5, fr: 5, friday: 5, fri: 5, samstag: 6, sa: 6, sonnabend: 6, saturday: 6, sat: 6 };
const MONATE = { januar: 1, jan: 1, january: 1, februar: 2, feb: 2, february: 2, märz: 3, maerz: 3, mär: 3, march: 3, mar: 3, april: 4, apr: 4, mai: 5, may: 5, juni: 6, jun: 6, june: 6, juli: 7, jul: 7, july: 7, august: 8, aug: 8, september: 9, sept: 9, sep: 9, oktober: 10, okt: 10, october: 10, oct: 10, november: 11, nov: 11, dezember: 12, dez: 12, december: 12, dec: 12 };
const MONAT = Object.keys(MONATE).sort((a, b) => b.length - a.length).join('|');
const tagPlus = (zeit, n) => { const d = new Date(zeit); return tagIso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime()); };
const bauen = (j, m, t, zeit) => {      // Jahr fehlt: nächstes Vorkommen am oder nach dem Tag der Nachricht
    const heute = tagIso(zeit);
    let s = j + '-' + zwei(m) + '-' + zwei(t);
    if (!j) { const y = new Date(zeit).getFullYear(); s = y + '-' + zwei(m) + '-' + zwei(t); if (s < heute) s = (y + 1) + '-' + zwei(m) + '-' + zwei(t); }
    return gueltig(s) ? s : '';
};

/* Uhrzeit aus „14 Uhr“, „14:30“, „um 3 pm“; leer, wenn keine genannt ist. */
export function uhrAus(text) {
    const s = String(text || '').toLowerCase();
    let m = /\b(\d{1,2}):(\d{2})\s*(am|pm)?\b/.exec(s) || /\b(\d{1,2})(?:[.:](\d{2}))?\s*uhr\b/.exec(s), h, mi;
    if (m) { h = +m[1]; mi = +(m[2] || 0); if (m[3] === 'pm' && h < 12) h += 12; if (m[3] === 'am' && h === 12) h = 0; }
    else if ((m = /\b(\d{1,2})\s*(am|pm)\b/.exec(s))) { h = +m[1]; mi = 0; if (m[2] === 'pm' && h < 12) h += 12; if (m[2] === 'am' && h === 12) h = 0; }
    else if (TAGESZEIT.test(s) && (m = /\bum\s+(\d{1,2})(?:[.:](\d{2}))?(?![\d.,:])/.exec(s))) { h = +m[1]; mi = +(m[2] || 0); }
    else return '';
    /* „nachmittags“, „abends“ ohne am/pm: 1 bis 11 Uhr wird zur Abendhälfte */
    if (h >= 1 && h <= 11 && !m[3] && /\b(nachmittag\w*|abend\w*|evening|afternoon|tonight|mittags|pm)\b/.test(s)) h += 12;
    return h < 24 && mi < 60 ? zwei(h) + ':' + zwei(mi) : '';
}
const TAGESZEIT = /\b(vormittag\w*|nachmittag\w*|abend\w*|morgens|mittags|nachts|afternoon|evening|morning)\b/;

/* Datum (und Uhrzeit) aus einer Nachricht, gerechnet ab dem Zeitpunkt der Nachricht; '' wenn keines zu erkennen ist.
 * „Sonntag“ ist der nächste Sonntag nach dem Tag der Nachricht, auch wenn dieser ein Sonntag war; „heute“ steht nur, wo es genannt wird. */
export function datumAus(text, zeit) {
    const s = String(text || '').toLowerCase();
    let tag = '', m;
    if ((m = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(s))) tag = gueltig(m[0]) ? m[0] : '';
    else if ((m = /\b(\d{1,2})\.\s?(\d{1,2})\.(?:\s?(\d{4}|\d{2})\b)?/.exec(s))) tag = bauen(m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : '', +m[2], +m[1], zeit);
    else if ((m = new RegExp('\\b(\\d{1,2})\\.?\\s*(' + MONAT + ')\\b\\.?(?:\\s*(\\d{4}))?').exec(s))) tag = bauen(m[3] || '', MONATE[m[2]], +m[1], zeit);
    else if ((m = new RegExp('\\b(' + MONAT + ')\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b').exec(s))) tag = bauen('', MONATE[m[1]], +m[2], zeit);
    else if (/(übermorgen|uebermorgen|\bday after tomorrow\b)/.test(s)) tag = tagPlus(zeit, 2);
    else if (/\bheute (morgen|früh|frueh)\b/.test(s) || /\b(heute|today|tonight)\b/.test(s)) tag = tagPlus(zeit, 0);
    else if (/\b(morgen|tomorrow)\b/.test(s)) tag = tagPlus(zeit, 1);
    else if ((m = new RegExp('\\b(' + Object.keys(TAGE).filter((k) => k.length > 2).join('|') + ')\\b').exec(s))) {
        const heute = new Date(zeit).getDay();
        tag = tagPlus(zeit, (TAGE[m[1]] - heute + 7) % 7 || 7);
    }
    if (!tag) return '';
    const uhr = uhrAus(s);
    return uhr ? tag + 'T' + uhr : tag;
}

/* ---- Zeilen für den Prompt ---- */
const stunde = (s) => s.slice(11, 16);
export function datumText(t, de) {
    let s = wochentag(beginn(t), de) + ' ' + t.von.slice(0, 10) + (hatUhr(t.von) ? ', ' + stunde(t.von) + (de ? ' Uhr' : '') : '');
    if (gueltig(t.bis) && t.bis !== t.von && ms(t.bis) > ms(t.von)) s += (de ? ' bis ' : ' to ') + (t.bis.slice(0, 10) !== t.von.slice(0, 10) ? t.bis.slice(0, 10) + (hatUhr(t.bis) ? ', ' + stunde(t.bis) : '') : stunde(t.bis));
    return s;
}
const tage = (n, de) => (n === 0 ? (de ? 'heute' : 'today') : n === 1 ? (de ? 'morgen' : 'tomorrow') : (de ? 'in ' + n + ' Tagen' : 'in ' + n + ' days'));
const abstandTage = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86400e3);

/* Bestätigter kommender Termin: eine Zeile mit Lage. */
export function zeile(t, jetzt, de) {
    const l = lage(t, jetzt), ort = t.ort ? (de ? ', Ort: ' : ', place: ') + t.ort : '';
    const wann = l === 'laeuft' ? (de ? 'läuft gerade' : 'happening now') : (de ? 'steht bevor, ' : 'coming up, ') + tage(abstandTage(t.von.slice(0, 10), tagIso(jetzt)), de);
    return '- ' + (t.text || (de ? 'Treffen' : 'Meeting')) + ' (' + datumText(t, de) + ort + ': ' + wann + ')';
}
/* Vorgeschlagen, aber vom Benutzer noch nicht bestätigt. */
export function zeileOffen(t, jetzt, de) {
    return '- ' + (t.text || (de ? 'Treffen' : 'Meeting')) + ' (' + datumText(t, de) + (t.ort ? (de ? ', Ort: ' : ', place: ') + t.ort : '') + (de ? ': noch nicht bestätigt' : ': not confirmed yet') + ')';
}
/* Gehaltener Termin: war wirklich; ohne Rückblick des Benutzers sind die Einzelheiten unbekannt. */
export function zeileGehalten(t, de) {
    return '- ' + (t.text || (de ? 'Treffen' : 'Meeting')) + ' (' + t.von.slice(0, 10) + (t.ort ? ', ' + t.ort : '') + '): ' + (String(t.rueckblick || '').trim() || (de ? 'Einzelheiten unbekannt' : 'details unknown'));
}

/* Einmalige Übernahme: datierte Vorhaben aus dem Gedächtnis werden zu Terminvorschlägen (der Benutzer bestätigt sie selbst), Vergangenes bleibt als gewöhnliche
 * Erinnerung. Das Vorhaben selbst wird nie gelöscht, nur stillgelegt. Gibt die Zahl der neuen Vorschläge zurück. */
export function uebernehmen(c, jetzt) {
    if (!c || !c.gedaechtnis || !Array.isArray(c.gedaechtnis.eintraege)) return 0;
    let n = 0;
    c.gedaechtnis.eintraege.forEach((e) => {
        if (e.art !== 'vorhaben') return;
        const von = String(e.datum || ''), bis = String(e.bis || '');
        if (!e.erledigt && !e.veraltet && gueltig(von) && c.typ !== 'selbst') {
            const t = neu({ text: e.text, von, bis, quelle: 'migriert' }, jetzt);
            if (t && wirksam(t, jetzt) !== 'verfallen') {
                // mehrere Vorhaben am selben Tag sind meist dasselbe Treffen: nur das erste wird ein Vorschlag, die anderen werden stillgelegt
                const schon = (c.termine || []).some((x) => x.quelle === 'migriert' && x.von === t.von);
                if (!schon) { (c.termine = c.termine || []).push(t); n++; }
                e.veraltet = true; e.frei = false; return;
            }
        }
        e.art = 'fakt';
    });
    return n;
}
