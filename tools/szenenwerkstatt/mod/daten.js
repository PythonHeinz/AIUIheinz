/* tools/szenenwerkstatt/mod/daten.js – Datenmodell der Szenenwerkstatt (ohne DOM). Alles liegt nur auf dem Gerät: HeinzStore-Schlüssel
 * heinz_szenenwerkstatt (IndexedDB, mit server.py gespiegelt, Teil der Sicherung). Vorlage war tools/companion/mod/daten.js (kopiert und gekürzt,
 * Beschluss 17.12.2026). Vor jeder Änderung wird neu gelesen. */
import { HeinzStore } from '../../../lib/store.js';

export const KEY = 'heinz_szenenwerkstatt';
export const FARBEN = ['#e91e63', '#00acc1', '#d2b56a', '#b184ec', '#b4d630'];
export const FELDER = ['kern', 'vorgeschichte', 'wesen', 'sprechweise', 'beispiele', 'grenzen', 'regeln', 'tabus', 'ziel', 'geheimnis'];
export const REGLER = ['zurueck', 'frech', 'albern', 'eigen', 'schmollen', 'laenge', 'dialekt'];

const neueId = () => 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const regler = (key) => ({ key, stufe: 3, saetze: ['', '', '', '', ''] });

export function neueFigur(name) {
    return { id: neueId(), name, felder: {}, wissen: [], personen: [], regler: REGLER.map(regler), modell: '' };
}

/* Fehlendes ergänzen (leerer Speicher, ältere oder eingespielte Stände). */
export function angleichen(d) {
    const x = d && typeof d === 'object' ? d : {};
    x.figuren = Array.isArray(x.figuren) ? x.figuren : [];
    x.einstellungen = Object.assign({ modell: '', erzaehler: '', zdr: true }, x.einstellungen || {});
    x.figuren.forEach((f) => {
        f.felder = f.felder || {};
        f.wissen = Array.isArray(f.wissen) ? f.wissen : [];
        f.personen = Array.isArray(f.personen) ? f.personen : [];
        const alt = Array.isArray(f.regler) ? f.regler : [];
        f.regler = REGLER.map((k) => alt.find((r) => r.key === k) || regler(k));
        f.modell = f.modell || '';
    });
    return x;
}

export const lesen = () => angleichen(HeinzStore.get(KEY, null));
export async function aendern(tu) {
    const d = lesen();
    tu(d);
    await HeinzStore.set(KEY, d);
    return d;
}
export const finde = (d, id) => d.figuren.find((f) => f.id === id);
export const farbe = (d, id) => FARBEN[Math.max(0, d.figuren.findIndex((f) => f.id === id)) % FARBEN.length];

/* Welches Modell spricht: eigenes der Figur bzw. des Erzählers, sonst das Standardmodell. */
export function modellVon(d, wer) {
    const eigen = wer === 'erzaehler' ? d.einstellungen.erzaehler : (finde(d, wer) || {}).modell;
    return eigen || d.einstellungen.modell;
}
