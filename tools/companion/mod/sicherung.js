/* tools/companion/mod/sicherung.js – Sicherung je Figur (ohne DOM): eine JSON-Datei mit der ganzen Figur (Persönlichkeit, Regler, Gedächtnis mit Chronik)
 * und ihrem Verlauf. Bilder sind nicht dabei. Die Datei entsteht nur auf dem Gerät und enthält Gespräche im Klartext: nie ins Repo, nie in die Cloud. */
import * as M from './daten.js';

export const FORMAT = 'heinz-companion-sicherung';
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

/* Text der Sicherung. Bilder fehlen; ihre Zahl steht in `ohneBilder`, damit die Seite sie nennen kann. */
export function sichern(c, verlauf, jetzt) {
    let ohneBilder = 0;
    const v = (Array.isArray(verlauf) ? verlauf : []).map((m) => {
        const k = Object.assign({}, m);
        if (Array.isArray(k.bilder) && k.bilder.length) ohneBilder += k.bilder.length;
        delete k.bilder;
        return k;
    });
    const figur = JSON.parse(JSON.stringify(c));
    delete figur.archiv;
    return { text: JSON.stringify({ format: FORMAT, v: 1, am: new Date(jetzt || Date.now()).toISOString(), figur, verlauf: v }), ohneBilder, nachrichten: v.length };
}

/* Datei lesen und prüfen. Gibt { figur, verlauf } oder null zurück; fehlende Felder ergänzt die Vorlage einer neuen Figur. */
export function lese(text) {
    let j;
    try { j = JSON.parse(String(text || '')); } catch (e) { return null; }
    const f = obj(j && j.figur);
    if (!j || j.format !== FORMAT || !f || typeof f.id !== 'string' || !f.id || typeof f.name !== 'string') return null;
    const basis = M.neu(f.typ === 'selbst' ? 'selbst' : 'figur', f.name);
    const figur = Object.assign(basis, f);
    ['felder', 'woche', 'gedaechtnis', 'schalter'].forEach((k) => { figur[k] = Object.assign({}, basis[k], obj(f[k]) || {}); });
    ['boegen', 'wissen', 'personen', 'regler'].forEach((k) => { if (!Array.isArray(f[k])) figur[k] = basis[k]; });
    if (!Array.isArray(figur.gedaechtnis.eintraege)) figur.gedaechtnis.eintraege = [];
    if (!Array.isArray(figur.termine)) figur.termine = [];
    const verlauf = (Array.isArray(j.verlauf) ? j.verlauf : []).filter((m) => obj(m) && typeof m.text === 'string').map((m) => { const k = Object.assign({}, m); delete k.bilder; return k; });
    return { figur, verlauf, am: typeof j.am === 'string' ? j.am : '' };
}

/* Gibt es die Figur schon, wird sie ersetzt (Platz im Chat und Archiv bleiben); sonst kommt sie neu hinzu, zunächst nicht im Chat. */
export function istDa(d, s) { return d.liste.some((c) => c.id === s.figur.id); }
export function einsetzen(d, s) {
    const alt = d.liste.find((c) => c.id === s.figur.id), f = s.figur;
    if (alt) { f.imChat = alt.imChat; f.archiv = alt.archiv; d.liste[d.liste.indexOf(alt)] = f; }
    else { f.imChat = false; d.liste.push(f); }
    if (f.id === M.ICH) f.typ = 'selbst';
    M.angleichen(d);
}

/* Dateiname aus dem Namen: nur Buchstaben, Ziffern und - . _ */
export function dateiname(name, jetzt) {
    const n = String(name || 'figur').normalize('NFKD').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'figur';
    return 'companion-' + n + '-' + new Date(jetzt || Date.now()).toISOString().slice(0, 10) + '.json';
}
