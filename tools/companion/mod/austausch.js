/* tools/companion/mod/austausch.js – Anbindung der Companions an den Text-Austausch Handy/Tablet (lib/shared/austausch.js; Strang AIUIheinz-Austausch, ohne DOM).
 * Das Paket enthält jede Figur (ohne Archiv) mit ihrem Verlauf im Format der Sicherung je Figur (mod/sicherung.js): nur Text, ohne Bilder. Das Archiv bleibt
 * auf dem Gerät, ebenso die PIN. Holen und Einspielen (je Figur, Ersetzen mit zweitem Tipp) geschieht im Admin-Board (ui/admin.js), der Hub stellt nur bereit. */
import { HeinzStore } from '../../../lib/store.js';
import * as M from './daten.js';
import * as S from './sicherung.js';

export const ID = 'companion';
export const HOLEN = '/tools/companion/admin.html';      // dorthin führt der Hub zum Holen und Einspielen
export const PAKET = 'heinz-companion-austausch';

/* Inhalt des Pakets: alle Figuren ohne Archiv, je mit Verlauf */
export async function packen() {
    try { await HeinzStore.open(); await M.neuLesen(); } catch (e) { /* ohne frisches Lesen geht es mit dem Stand im Speicher weiter */ }
    const d = M.lesen();
    return { art: PAKET, figuren: d.liste.filter((c) => !c.archiv).map((c) => JSON.parse(S.sichern(c, M.verlauf(c.id)).text)) };
}

/* gelesene Figuren eines Pakets (geprüft wie eine Sicherungsdatei); Unbrauchbares fällt weg */
export function lesen(inhalt) {
    const l = inhalt && inhalt.art === PAKET && Array.isArray(inhalt.figuren) ? inhalt.figuren : [];
    return l.map((x) => S.lese(JSON.stringify(x))).filter(Boolean);
}
