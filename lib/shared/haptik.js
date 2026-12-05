/* lib/shared/haptik.js – kleine Rückmeldung am Antwortende (Strang AIUIheinz-Chat, 05.12.2026).
 * Ein kurzer Tipp (Web-Vibration), sobald eine Antwort fertig ist, und der Bildschirm bleibt während der Antwort an (sonst gibt der Browser
 * die Vibration nicht aus: nur eine sichtbare Seite vibriert). Gilt für Android-Chrome; wo die Funktion fehlt (iPhone, Desktop), passiert nichts.
 *   vibrationAn()          -> Zustand des Schalters (localStorage `heinz_vibration`, Standard an)
 *   setzeVibration(an)     speichert den Schalter
 *   tipp(ms)               ein kurzer Tipp (Standard 30 ms), wenn der Schalter an ist; true, wenn der Browser ihn ausgegeben hat
 *   haltWach()             -> frei(): hält den Bildschirm an, bis frei() aufgerufen wird (nur bei Schalter an); frei() ist mehrfach sicher
 * Kennt keine Seite (Regel für lib/shared/, test_rules.py). */
const KEY = 'heinz_vibration';

export function vibrationAn() {
    try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; }
}
export function setzeVibration(an) {
    try { localStorage.setItem(KEY, an ? '1' : '0'); } catch (e) { /* ohne Speicher bleibt der Standard */ }
}
export function tipp(ms) {
    if (!vibrationAn()) return false;
    try { return !!(navigator.vibrate && navigator.vibrate(ms || 30)); } catch (e) { return false; }
}
export function haltWach() {
    let sperre = null, vorbei = false;
    if (vibrationAn() && navigator.wakeLock && navigator.wakeLock.request) {
        try {
            navigator.wakeLock.request('screen').then(
                function (s) { if (vorbei) s.release().catch(function () { }); else sperre = s; },
                function () { /* Sperre abgelehnt (zum Beispiel Energiesparmodus): die Antwort läuft trotzdem */ });
        } catch (e) { /* ohne Wachhalten */ }
    }
    return function frei() {
        vorbei = true;
        if (sperre) { const s = sperre; sperre = null; s.release().catch(function () { }); }
    };
}
