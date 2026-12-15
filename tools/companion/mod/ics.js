/* tools/companion/mod/ics.js – Kalenderdatei (.ics) für Termine (ohne DOM, eigener Schreiber; liest nichts und gehört zu keinem anderen Modul).
 * Zeiten sind Ortszeit ohne Zeitzone („schwebend“): so stimmt die Uhrzeit auf jedem Gerät. Die Datei ist Klartext, und eine Kalender-App kann sie in eine Cloud
 * synchronisieren: darum steht standardmäßig nur ein neutraler Titel darin; Beschreibung, Ort und Name der Person nimmt nur mit, was der Benutzer ankreuzt. */
import { gueltig, hatUhr, beginn, ende } from './termine.js';

const zwei = (n) => String(n).padStart(2, '0');
const tag = (ms) => { const d = new Date(ms); return d.getFullYear() + zwei(d.getMonth() + 1) + zwei(d.getDate()); };
const zeit = (ms) => { const d = new Date(ms); return tag(ms) + 'T' + zwei(d.getHours()) + zwei(d.getMinutes()) + '00'; };
const naechsterTag = (s) => { const d = new Date(beginn({ von: s.slice(0, 10) })); return tag(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime()); };
const maske = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/* Zeilen länger als 75 Bytes werden umbrochen (Fortsetzung beginnt mit einem Leerzeichen) */
export function falten(zeile) {
    const enc = new TextEncoder();
    if (enc.encode(zeile).length <= 75) return zeile;
    const teile = []; let aktuell = '', n = 0, grenze = 75;
    for (const z of zeile) {
        const b = enc.encode(z).length;
        if (n + b > grenze) { teile.push(aktuell); aktuell = z; n = b; grenze = 74; } else { aktuell += z; n += b; }
    }
    teile.push(aktuell);
    return teile.join('\r\n ');
}

/* liste: [{ t: Termin, name: Name der Figur }]; opt: { was, ort, name } (je true: mitgeben), de: Sprache des neutralen Titels */
export function ics(liste, opt, jetzt, de) {
    const o = opt || {}, z = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AIUIheinz//Termine//' + (de ? 'DE' : 'EN'), 'CALSCALE:GREGORIAN'];
    liste.filter((e) => e && e.t && gueltig(e.t.von)).forEach(({ t, name }) => {
        let titel = o.was && t.text ? t.text : (de ? 'Treffen' : 'Meeting');
        if (o.name && name) titel += (de ? ' mit ' : ' with ') + name;
        z.push('BEGIN:VEVENT', 'UID:' + t.id + '@aiuiheinz.local', 'DTSTAMP:' + new Date(jetzt).toISOString().replace(/[-:]|\.\d{3}/g, ''));
        if (!hatUhr(t.von)) {
            const bis = gueltig(t.bis) && t.bis >= t.von ? t.bis : t.von;
            z.push('DTSTART;VALUE=DATE:' + t.von.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + naechsterTag(bis));
        } else {
            const ganztagEnde = gueltig(t.bis) && !hatUhr(t.bis) && t.bis >= t.von.slice(0, 10);
            z.push('DTSTART:' + zeit(beginn(t)), 'DTEND:' + (ganztagEnde ? t.bis.replace(/-/g, '') + 'T235900' : zeit(ende(t))));
        }
        z.push('SUMMARY:' + maske(titel));
        if (o.ort && t.ort) z.push('LOCATION:' + maske(t.ort));
        z.push('END:VEVENT');
    });
    z.push('END:VCALENDAR');
    return z.map(falten).join('\r\n') + '\r\n';
}
export const dateiname = (jetzt) => 'termine-' + new Date(jetzt).toISOString().slice(0, 10) + '.ics';
