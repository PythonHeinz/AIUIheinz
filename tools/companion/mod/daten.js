/* tools/companion/mod/daten.js – Datenmodell der Companions (ohne DOM). Alles liegt nur auf dem Gerät: HeinzStore-Schlüssel heinz_companion
 * (mit server.py gespiegelt nach data/speicher/). Die Seiten lesen vor jeder Änderung neu, damit sich Chatseite und Admin-Board nicht überschreiben. */
import { HeinzStore } from '../../../lib/store.js';

export const KEY = 'heinz_companion';
export const FARBEN = ['#e91e63', '#00acc1', '#d2b56a', '#b184ec', '#b4d630'];
export const PERSOENLICHKEIT = ['kern', 'vorgeschichte', 'wesen', 'sprechweise', 'beziehung', 'regeln', 'wuensche', 'tabus', 'stopp'];
export const SCHALTER = ['erfinden', 'vergisst', 'meldet', 'schmollt'];
// Vorgegebene Regler (nur Namen und Endpunkte); die Sätze je Stufe schreibt der Benutzer im Admin-Board.
const REGLER = [
    ['wesen', 'zurueck'], ['wesen', 'frech'], ['wesen', 'albern'], ['wesen', 'eigen'], ['wesen', 'schmollen'],
    ['verhalten', 'laenge'], ['verhalten', 'haeufig'], ['verhalten', 'vergesslich'], ['verhalten', 'emojis'], ['verhalten', 'dialekt']
];

const neueId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function neu(typ, name) {
    const selbst = typ === 'selbst';
    return {
        id: neueId(), typ: selbst ? 'selbst' : 'figur', name: name,
        felder: {}, wochenplan: '', boegen: [], wissen: [{ titel: '', text: '', immer: true }], personen: [],
        gedaechtnis: { zusammenfassung: '', eintraege: [] },
        regler: REGLER.map(([gruppe, key]) => ({ gruppe, key, stufe: 3, saetze: ['', '', '', '', ''] })),
        schalter: { erfinden: !selbst, vergisst: !selbst, meldet: !selbst, schmollt: false },
        modell: '', zdr: true, stimme: ''
    };
}

/* Modellteil einer Anfrage an OpenRouter. ZDR wird je Anfrage gesetzt (provider.zdr). Es gibt genau ein Modell und keine Ersatzliste:
 * passt kein Anbieter, schlägt die Anfrage fehl; nie ohne ZDR oder mit anderem Modell erneut senden. */
export function anfrage(c) {
    const a = { model: c.modell };
    if (c.zdr !== false) a.provider = { zdr: true };
    return a;
}

export function lesen() {
    const d = HeinzStore.get(KEY, null);
    if (d && Array.isArray(d.liste) && d.liste.length) return d;
    return null;
}

/* Erster Start: eine Figur und das eigene Ich, beide leer. */
export async function start() {
    await HeinzStore.open();
    let d = lesen();
    if (!d) {
        const a = neu('figur', 'Companion'), b = neu('selbst', 'Me');
        a.id = 'figur1'; b.id = 'ich';
        d = { v: 1, aktiv: a.id, liste: [a, b] };
        await HeinzStore.set(KEY, d);
    }
    return d;
}

/* aendern(fn): neu lesen, fn ändert das Objekt, speichern. */
export function aendern(fn) {
    const d = lesen();
    if (!d) return Promise.resolve();
    fn(d);
    return HeinzStore.set(KEY, d);
}
export const finde = (d, id) => d.liste.find((c) => c.id === id) || d.liste[0];
export const farbe = (d, c) => FARBEN[Math.max(0, d.liste.indexOf(c)) % FARBEN.length];
