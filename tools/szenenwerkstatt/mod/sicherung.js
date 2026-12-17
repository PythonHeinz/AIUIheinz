/* tools/szenenwerkstatt/mod/sicherung.js – eigene Sicherung der Werkstatt als JSON (ohne DOM): alles oder gewählte Stücke mit ihren Szenen und
 * Figuren. Einstellungen und API-Schlüssel sind nie dabei. Einspielen löscht nichts: Neues kommt dazu, Vorhandenes bleibt oder wird auf Wunsch ersetzt. */
import { angleichen } from './daten.js';

export const ART = 'heinz-szenenwerkstatt';
const LISTEN = ['stuecke', 'szenen', 'figuren'];
const kopie = (x) => JSON.parse(JSON.stringify(x));

/* ids: null = alles (auch Figuren ohne Stück), sonst die Kennungen der gewählten Stücke */
export function packen(d, ids, jetzt = new Date()) {
    const stuecke = d.stuecke.filter((s) => !ids || ids.includes(s.id));
    const szenen = d.szenen.filter((s) => !ids || ids.includes(s.stueck));
    const braucht = new Set(stuecke.flatMap((s) => s.besetzung).concat(szenen.flatMap((s) => [s.a, s.b])));
    return kopie({ art: ART, version: 1, datum: jetzt.toISOString(), stuecke, szenen, figuren: d.figuren.filter((f) => !ids || braucht.has(f.id)), gruppen: d.einstellungen.gruppen || {} });
}

/* Datei lesen und prüfen; sie kann von jemand anderem stammen, deshalb nur schlichte Kennungen. Wirft Error('format'). */
export function lese(text) {
    let x;
    try { x = JSON.parse(String(text).replace(/^\uFEFF/, '')); } catch (e) { x = null; }
    const gut = (e) => e && typeof e === 'object' && typeof e.id === 'string' && /^[\w-]+$/.test(e.id);
    if (!x || x.art !== ART || !LISTEN.every((k) => Array.isArray(x[k]) && x[k].every(gut))) throw new Error('format');
    x.figuren.forEach((f) => { f.name = String(f.name || ''); if (Array.isArray(f.regler)) f.regler.forEach((r) => { r.stufe = Math.min(5, Math.max(1, Math.round(Number(r.stufe)) || 3)); }); });
    const d = angleichen({ stuecke: x.stuecke, szenen: x.szenen, figuren: x.figuren });
    return { datum: String(x.datum || ''), stuecke: d.stuecke, szenen: d.szenen, figuren: d.figuren, gruppen: x.gruppen && typeof x.gruppen === 'object' ? x.gruppen : {} };
}

export function vergleiche(d, datei) {
    const aus = { neu: {}, da: {} };
    LISTEN.forEach((k) => {
        const hat = new Set(d[k].map((e) => e.id));
        aus.da[k] = datei[k].filter((e) => hat.has(e.id)).length;
        aus.neu[k] = datei[k].length - aus.da[k];
    });
    return aus;
}

export function einspielen(d, datei, ersetzen) {
    LISTEN.forEach((k) => datei[k].forEach((e) => {
        const i = d[k].findIndex((y) => y.id === e.id);
        if (i < 0) d[k].push(kopie(e));
        else if (ersetzen) d[k][i] = kopie(e);
        else if (k === 'stuecke') d[k][i].besetzung = [...new Set(d[k][i].besetzung.concat(e.besetzung))];      // sonst fehlten neuen Szenen ihre Figuren
    }));
    const namen = d.einstellungen.gruppen || {};
    d.einstellungen.gruppen = ersetzen ? Object.assign({}, namen, datei.gruppen) : Object.assign({}, datei.gruppen, namen);
}
