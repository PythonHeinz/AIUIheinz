/* tools/szenenwerkstatt/mod/austausch.js – Anbindung der Szenenwerkstatt an den Text-Austausch Handy/Tablet (lib/shared/austausch.js; Strang AIUIheinz-Austausch).
 * Der Hub ruft diese Datei auf, um alle Werkzeuge mit einem Tipp bereitzustellen; die Karte in den Einstellungen nutzt dieselbe Sicherung (ui/einstellungen.js).
 * Das Paket ist die Sicherung `heinz-szenenwerkstatt` ohne Einstellungen, Schlüssel und Modelle. Holen und Einspielen (mit Vorschau) geschieht im Werkzeug selbst. */
import { HeinzStore } from '../../../lib/store.js';
import { KEY, lesen } from './daten.js';
import { packen as sichern } from './sicherung.js';

export const ID = 'szenenwerkstatt';
export const HOLEN = '/tools/szenenwerkstatt/index.html#einstellungen';      // dorthin führt der Hub zum Holen und Einspielen

/* liefert den Inhalt des Pakets (alle Stücke, Szenen und Figuren) */
export async function packen() {
    try { await HeinzStore.open(); await HeinzStore.reload(KEY); } catch (e) { /* ohne frisches Lesen geht es mit dem Stand im Speicher weiter */ }
    return sichern(lesen(), null);
}
