/* tools/picco/mod/notizen.js – mehrere Notizen für den Picco (reine Funktionen, keine Oberfläche). Eine Notiz ist { id, titel, text, geaendert }.
 * Am Picco gibt es je Titel eine Seite (höchstens 20, eine davon ist die Einkaufsliste), darum höchstens 19 Notizen und keine doppelten Titel.
 * Gespeichert wird von der Seite (HeinzStore, Schlüssel heinz_picco_notizen). */
export const MAX_NOTIZEN = 19, MAX_TITEL = 60, MAX_TEXT = 16000;

let zaehler = 0;
const neueId = () => 'n' + Date.now().toString(36) + '-' + (zaehler++).toString(36);
const titelSauber = (s) => String(s || '').replace(/[\r\n]+/g, ' ').slice(0, MAX_TITEL);

export function pruefe(notizen) {
    return (Array.isArray(notizen) ? notizen : []).filter((n) => n && (typeof n.titel === 'string' || typeof n.text === 'string'))
        .slice(0, MAX_NOTIZEN).map((n) => ({ id: String(n.id || neueId()), titel: titelSauber(n.titel), text: String(n.text || '').slice(0, MAX_TEXT), geaendert: Number(n.geaendert) || 0 }));
}
/* Neue Notiz mit freiem Namen („Notiz 1“, „Notiz 2“ …). Liefert { notizen, id } oder null, wenn schon 19 da sind. */
export function neu(notizen, grundname, jetzt = Date.now()) {
    if (notizen.length >= MAX_NOTIZEN) return null;
    const belegt = new Set(notizen.map((n) => n.titel.trim().toLowerCase()));
    let i = notizen.length + 1;
    while (belegt.has((grundname + ' ' + i).toLowerCase())) i++;
    const n = { id: neueId(), titel: grundname + ' ' + i, text: '', geaendert: jetzt };
    return { notizen: notizen.concat(n), id: n.id };
}
export const aendere = (notizen, id, teil, jetzt = Date.now()) =>
    notizen.map((n) => n.id === id ? { ...n, ...('titel' in teil ? { titel: titelSauber(teil.titel) } : {}), ...('text' in teil ? { text: String(teil.text).slice(0, MAX_TEXT) } : {}), geaendert: jetzt } : n);
export const entferne = (notizen, id) => notizen.filter((n) => n.id !== id);
/* Titelprüfung für den Picco: '' = in Ordnung, sonst 'leer' | 'reserviert' (Name der Einkaufsseite) | 'doppelt'. */
export function titelFehler(notizen, id, reserviert = []) {
    const n = notizen.find((x) => x.id === id);
    const t = n ? n.titel.trim().toLowerCase() : '';
    if (!t) return 'leer';
    if (reserviert.some((r) => r.toLowerCase() === t)) return 'reserviert';
    if (notizen.some((x) => x.id !== id && x.titel.trim().toLowerCase() === t)) return 'doppelt';
    return '';
}
/* Die Notiz „_kacheln“ legt die Kacheln der Picco-Startseite fest (Firmware ab v0.9): eine Zeile je Kachel,
 * „aktion | Beschriftung | Symbol“. Seiten mit „_“ am Anfang zeigt der Picco nicht in seiner Liste. */
export const KACHELN = '_kacheln';
export const KACHELN_TEXT = [
    '// Eine Zeile je Kachel: aktion | Beschriftung | Symbol (höchstens 15)',
    '// Aktionen: dashboard, seite:<Titel>, bibliothek, dateien, uebertragung, einstellungen, apps, menue',
    '// Symbole: raster, haken, notiz, kalender, uhr, buch, bibliothek, ordner, wlan, zahnrad, apps, bluetooth, herunterladen, handy, sonne, mond',
    'dashboard | Dashboard | raster',
    'seite:Einkauf | Einkauf | haken',
    'seite:Kalender | Kalender | kalender',
    'bibliothek | Bibliothek | bibliothek',
    'dateien | Dateien | ordner',
    'uebertragung | Übertragung | wlan',
    'einstellungen | Einstellungen | zahnrad',
    'apps | Apps | apps'
].join('\n');
/* Legt die Kachel-Notiz an, wenn es sie noch nicht gibt. Liefert { notizen, id } (id der vorhandenen oder neuen) oder null, wenn kein Platz ist. */
export function kacheln(notizen, jetzt = Date.now()) {
    const da = notizen.find((n) => n.titel.trim().toLowerCase() === KACHELN);
    if (da) return { notizen, id: da.id };
    if (notizen.length >= MAX_NOTIZEN) return null;
    const n = { id: neueId(), titel: KACHELN, text: KACHELN_TEXT, geaendert: jetzt };
    return { notizen: notizen.concat(n), id: n.id };
}
/* Erste Textzeile als Vorschau in der Übersicht. */
export const vorschau = (n, max = 60) => { const z = String(n.text || '').split('\n').map((s) => s.trim()).find(Boolean) || ''; return z.length > max ? z.slice(0, max - 1) + '…' : z; };
