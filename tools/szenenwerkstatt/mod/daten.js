/* tools/szenenwerkstatt/mod/daten.js – Datenmodell der Szenenwerkstatt (ohne DOM). Alles liegt nur auf dem Gerät: HeinzStore-Schlüssel
 * heinz_szenenwerkstatt (IndexedDB, mit server.py gespiegelt, Teil der Sicherung). Vorlage war tools/companion/mod/daten.js (kopiert und gekürzt,
 * Beschluss 17.12.2026). Vor jeder Änderung wird neu gelesen. */
import { HeinzStore } from '../../../lib/store.js';

export const KEY = 'heinz_szenenwerkstatt';
export const FARBEN = ['#e91e63', '#00acc1', '#d2b56a', '#b184ec', '#b4d630'];
export const FELDER = ['kern', 'vorgeschichte', 'wesen', 'sprechweise', 'beispiele', 'grenzen', 'regeln', 'tabus', 'ziel', 'geheimnis'];
export const REGLER = ['zurueck', 'frech', 'albern', 'eigen', 'schmollen', 'laenge', 'dialekt'];

const neueId = (art = 'f') => art + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const regler = (key) => ({ key, stufe: 3, saetze: ['', '', '', '', ''] });

/* Ein Stück ist die Heimat von Figuren (z. B. ein Roman). Figuren ohne Stück haben stueck ''. */
export const neuesStueck = (name) => ({ id: neueId('s'), name });

export function neueFigur(name, stueck = '') {
    return { id: neueId(), name, stueck, felder: {}, wissen: [], personen: [], regler: REGLER.map(regler), modell: '' };
}

export function neueSzene(a, b) {
    return { id: neueId('z'), titel: '', ort: '', zeit: '', lage: '', a, b, heute: { a: '', b: '' }, namen: {}, sprache: '', beitraege: [] };
}

/* Fehlendes ergänzen (leerer Speicher, ältere oder eingespielte Stände). */
export function angleichen(d) {
    const x = d && typeof d === 'object' ? d : {};
    x.figuren = Array.isArray(x.figuren) ? x.figuren : [];
    x.stuecke = Array.isArray(x.stuecke) ? x.stuecke : [];
    x.einstellungen = Object.assign({ modell: '', erzaehler: '', zdr: true, stueck: '', runden: 2, anfuehrung: false, mitRegie: false }, x.einstellungen || {});
    const da = (id) => (x.stuecke.some((s) => s.id === id) ? id : '');
    x.einstellungen.stueck = da(x.einstellungen.stueck);
    x.einstellungen.runden = Math.min(5, Math.max(1, Math.round(Number(x.einstellungen.runden)) || 2));
    x.szenen = Array.isArray(x.szenen) ? x.szenen : [];
    x.szenen.forEach((s) => { s.beitraege = Array.isArray(s.beitraege) ? s.beitraege : []; s.heute = s.heute || { a: '', b: '' }; s.namen = s.namen || {}; });      // gewählter Filter; '' zeigt alle
    x.figuren.forEach((f) => {
        f.felder = f.felder || {};
        f.wissen = Array.isArray(f.wissen) ? f.wissen : [];
        f.personen = Array.isArray(f.personen) ? f.personen : [];
        const alt = Array.isArray(f.regler) ? f.regler : [];
        f.regler = REGLER.map((k) => alt.find((r) => r.key === k) || regler(k));
        f.modell = f.modell || '';
        f.stueck = da(f.stueck);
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

/* Vermittler steckt im Modellnamen: „google:…“ geht direkt an Google, alles andere an OpenRouter. */
export const VERMITTLER = { openrouter: 'OpenRouter', google: 'Google' };
export const teileModell = (m) => (String(m || '').startsWith('google:') ? { vermittler: 'google', model: m.slice(7) } : { vermittler: 'openrouter', model: String(m || '') });

/* Temperatur: '' = nichts mitsenden (Vorgabe des Modells). Eine Figur ohne eigenen Wert nimmt den Standardwert. */
export const TEMPERATUREN = Array.from({ length: 21 }, (x, i) => (i / 10).toFixed(1));
export function temperaturVon(d, wer) {
    const eigen = wer === 'erzaehler' ? d.einstellungen.temperaturErzaehler : (finde(d, wer) || {}).temperatur;
    const t = eigen || d.einstellungen.temperatur;
    return t ? Number(t) : undefined;
}

/* Welches Modell spricht: eigenes der Figur bzw. des Erzählers, sonst das Standardmodell. */
export function modellVon(d, wer) {
    const eigen = wer === 'erzaehler' ? d.einstellungen.erzaehler : (finde(d, wer) || {}).modell;
    return eigen || d.einstellungen.modell;
}
