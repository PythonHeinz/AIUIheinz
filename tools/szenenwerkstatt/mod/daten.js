/* tools/szenenwerkstatt/mod/daten.js – Datenmodell der Szenenwerkstatt (ohne DOM). Alles liegt nur auf dem Gerät: HeinzStore-Schlüssel
 * heinz_szenenwerkstatt (IndexedDB, mit server.py gespiegelt, Teil der Sicherung). Vorlage war tools/companion/mod/daten.js (kopiert und gekürzt,
 * Beschluss 17.12.2026). Vor jeder Änderung wird neu gelesen. */
import { HeinzStore } from '../../../lib/store.js';

export const KEY = 'heinz_szenenwerkstatt';
import { gruppeVon, GRAU } from './gruppen.js';
export const FELDER = ['kern', 'vorgeschichte', 'wesen', 'sprechweise', 'beispiele', 'grenzen', 'regeln', 'tabus', 'ziel', 'geheimnis'];
export const REGLER = ['zurueck', 'frech', 'albern', 'eigen', 'schmollen', 'laenge', 'dialekt'];

const neueId = (art = 'f') => art + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const regler = (key) => ({ key, stufe: 3, saetze: ['', '', '', '', ''] });

/* Ein Stück hat eine Besetzung aus dem Figurenpool (eine Figur kann in mehreren mitspielen) und seine Szenen (Szene.stueck). Die Reihenfolge
 * der Szenen ergibt sich aus `eltern`; die Figuren kennen nur, was in ihrer Linie passiert ist. */
export const neuesStueck = (name) => ({ id: neueId('s'), name, besetzung: [] });
export function besetze(d, stueckId, figId) {
    const st = d.stuecke.find((s) => s.id === stueckId);
    if (st && finde(d, figId) && !st.besetzung.includes(figId)) st.besetzung.push(figId);
}

/* Sicherheitskopie zum Ausprobieren: eigene Kennungen für Stück und Szenen, die Figuren bleiben dieselben */
export function doppleStueck(d, id, name) {
    const alt = d.stuecke.find((s) => s.id === id), st = Object.assign(JSON.parse(JSON.stringify(alt)), { id: neueId('s'), name });
    const szenen = d.szenen.filter((s) => s.stueck === id), neu = new Map(szenen.map((s) => [s.id, neueId('z')]));
    szenen.forEach((s) => d.szenen.push(Object.assign(JSON.parse(JSON.stringify(s)), { id: neu.get(s.id), stueck: st.id }, neu.has(s.eltern) ? { eltern: neu.get(s.eltern) } : {})));
    if (st.wahl) st.wahl = Object.fromEntries(Object.entries(st.wahl).map(([k, v]) => [neu.get(k) || k, neu.get(v) || v]));
    d.stuecke.push(st);
    return st.id;
}
/* Das Stück samt Szenen; die Figuren bleiben im Pool */
export function loescheStueck(d, id) {
    d.stuecke = d.stuecke.filter((s) => s.id !== id);
    d.szenen = d.szenen.filter((s) => s.stueck !== id);
    if (d.einstellungen.stueck === id) d.einstellungen.stueck = '';
}

export function neueFigur(name) {
    return { id: neueId(), name, felder: {}, wissen: [], personen: [], regler: REGLER.map(regler), modell: '' };
}

export function neueSzene(a, b) {
    return { id: neueId('z'), titel: '', ort: '', zeit: '', lage: '', a, b, heute: { a: '', b: '' }, namen: {}, sprache: '', beitraege: [] };
}

/* Ältere Stände (bis 17.12.2026): Das Stück stand als `stueck` an der Figur, Szenen gehörten zu keinem. Die Zuordnung wandert in die Besetzung,
 * jede Szene in das Stück ihres Vorgängers, sonst ihrer Figuren. Ohne jedes Stück entsteht „Stück 1“ (feste Kennung, da bei jedem Lesen geprüft). */
function ordne(x) {
    const hat = (id) => x.stuecke.some((s) => s.id === id);
    x.figuren.forEach((f) => { if (f.stueck) besetze(x, f.stueck, f.id); delete f.stueck; });
    x.szenen.forEach((s) => {
        if (hat(s.stueck)) return;
        const vor = x.szenen.find((v) => v.id === s.eltern);
        let st = x.stuecke.find((y) => vor && y.id === vor.stueck) || x.stuecke.find((y) => y.besetzung.includes(s.a)) || x.stuecke.find((y) => y.besetzung.includes(s.b)) || x.stuecke[0];
        if (!st) { st = { id: 's1', name: 'Stück 1', besetzung: [] }; x.stuecke.push(st); }
        s.stueck = st.id;
        besetze(x, st.id, s.a); besetze(x, st.id, s.b);
    });
}

/* Fehlendes ergänzen (leerer Speicher, ältere oder eingespielte Stände). */
export const OHNE_STUECK = '@ohne';      // Filterwert der Figurenliste
export function angleichen(d) {
    const x = d && typeof d === 'object' ? d : {};
    x.figuren = Array.isArray(x.figuren) ? x.figuren : [];
    x.stuecke = Array.isArray(x.stuecke) ? x.stuecke : [];
    x.einstellungen = Object.assign({ modell: '', erzaehler: '', zdr: true, stueck: '', runden: 2, anfuehrung: false, mitRegie: false }, x.einstellungen || {});
    x.stuecke.forEach((st) => { st.besetzung = (Array.isArray(st.besetzung) ? st.besetzung : []).filter((id) => x.figuren.some((f) => f.id === id)); });
    x.szenen = Array.isArray(x.szenen) ? x.szenen : [];
    ordne(x);
    const da = (id) => (x.stuecke.some((s) => s.id === id) ? id : '');
    x.einstellungen.stueck = x.einstellungen.stueck === OHNE_STUECK ? OHNE_STUECK : da(x.einstellungen.stueck);      // Filter der Figurenliste; '' zeigt alle
    { const n = Math.round(Number(x.einstellungen.runden)); x.einstellungen.runden = n >= 0 && n <= 5 ? n : Math.min(5, n) || 2; }      // 0 = nur eine Antwort
    x.szenen.forEach((s) => { s.beitraege = Array.isArray(s.beitraege) ? s.beitraege : []; s.heute = s.heute || { a: '', b: '' }; s.namen = s.namen || {}; });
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
export const farbe = (d, id) => (gruppeVon(finde(d, id)) || { farbe: GRAU }).farbe;      // die Gruppe bestimmt die Farbe

/* Vermittler steckt im Modellnamen: „google:…“ geht direkt an Google, alles andere an OpenRouter. */
export const VERMITTLER = { openrouter: 'OpenRouter', google: 'Google', config: 'Config' };      // config: eine Konfiguration aus dem Dashboard (Engine, Modell, Request-JSON, Prompt-Zusatz), Wert „config:<id>“
export const teileModell = (m) => (String(m || '').startsWith('config:') ? { vermittler: 'config', model: String(m) } : String(m || '').startsWith('google:') ? { vermittler: 'google', model: m.slice(7) } : { vermittler: 'openrouter', model: String(m || '') });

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
