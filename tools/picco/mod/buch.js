/* tools/picco/mod/buch.js – Bücher per WLAN an den Picco (ab Firmware v0.14). Reine Funktionen, kein DOM, kein Netz.
 * Ablauf: Befehl „wlan=an“ über Bluetooth; der Picco tritt einem gespeicherten WLAN bei (zu Hause oder Handy-Hotspot) und meldet
 * im Status „wlan=<IP>“ oder „wlan-fehler“; dann lädt die App das EPUB mit POST http://<IP>/upload?path=/ hoch; danach „wlan=aus“.
 *   WLAN_AN, WLAN_AUS               Befehle (Uint8Array) für funk.steuere
 *   wlanStand(statusWort)           -> { stand: 'verbinde'|'bereit'|'fehler'|'aus'|'', ip }
 *   uploadAdresse(ip, ordner='/')   -> 'http://<ip>/upload?path=%2F' (nur private IPv4, sonst '')
 *   buchFehler(datei)               -> '' | 'kein-epub' | 'zu-gross' | 'leer'
 *   MAX_BUCH                        Obergrenze je Buch in Bytes */
export const WLAN_AN = new TextEncoder().encode('wlan=an');
export const WLAN_AUS = new TextEncoder().encode('wlan=aus');
/* Bildschirm am Picco (Firmware ab v0.15): „buch=<Titel>“ zeigt „Buch kommt“, danach „buch=fertig“ oder „buch=fehler“. Ältere Firmware übergeht die Befehle. */
export const BUCH_FERTIG = new TextEncoder().encode('buch=fertig');
export const BUCH_FEHLER = new TextEncoder().encode('buch=fehler');
export const MAX_TITEL_BYTES = 60;
/* Lesbarer Titel aus dem Dateinamen: ohne „.epub“, Unterstriche als Leerzeichen. */
export function buchTitel(name) {
    const t = String(name || '').replace(/\.epub$/i, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
    return t || 'Buch';
}
/* Befehl „buch=<Titel>“, höchstens MAX_TITEL_BYTES Byte Titel, nie mitten in einem Zeichen gekürzt. */
export function buchBefehl(name) {
    const enc = new TextEncoder(); let t = buchTitel(name);
    while (enc.encode(t).length > MAX_TITEL_BYTES) t = Array.from(t).slice(0, -1).join('');
    return enc.encode('buch=' + t);
}
export const MAX_BUCH = 64 * 1024 * 1024;

/* Private IPv4 (10/8, 172.16/12, 192.168/16): nur dorthin lädt die App hoch. */
export function privateIp(ip) {
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(ip || ''));
    if (!m) return false;
    const b = m.slice(1).map(Number);
    if (b.some((x) => x > 255)) return false;
    return b[0] === 10 || (b[0] === 172 && b[1] >= 16 && b[1] <= 31) || (b[0] === 192 && b[1] === 168);
}

export function wlanStand(wort) {
    const w = String(wort || '').trim();
    if (w === 'wlan-verbinde') return { stand: 'verbinde', ip: '' };
    if (w === 'wlan-fehler') return { stand: 'fehler', ip: '' };
    if (w === 'wlan-aus') return { stand: 'aus', ip: '' };
    const m = /^wlan=(.+)$/.exec(w);
    if (m && privateIp(m[1])) return { stand: 'bereit', ip: m[1] };
    return { stand: '', ip: '' };
}

export function uploadAdresse(ip, ordner = '/') {
    return privateIp(ip) ? 'http://' + ip + '/upload?path=' + encodeURIComponent(ordner || '/') + '&overwrite=1' : '';   // gleiches Buch noch einmal: ersetzen
}

export function buchFehler(datei) {
    if (!datei) return 'leer';
    if (!/\.epub$/i.test(datei.name || '')) return 'kein-epub';
    if (!datei.size) return 'leer';
    if (datei.size > MAX_BUCH) return 'zu-gross';
    return '';
}
