/* tools/studio/mod/ki.js – reine Logik der KI im Bildstudio (Ablauf B: Bild erzeugen oder das offene Bild per Anweisung ändern). Kein DOM, kein Netz.
 *   pruefeKosten(usd, grenze)        -> { ok, grund: null|'limit'|'unknown'|'zero' }   blockiert, wenn die Schätzung über der Grenze liegt; Grenze 0 sperrt jeden bezahlten Aufruf;
 *                                       unbekannter Preis: 'unknown' (die Oberfläche verlangt eine zweite Bestätigung, bei Grenze 0 bleibt es gesperrt)
 *   schaetzung(daten, engine, modell, meta, { groesse, anzahl })  -> { usd|null }   Preis nur aus Anbieterangaben, nie geraten
 *   aufrufDaten(o)                   -> { n, aspect, size }   prüft und begrenzt die Eingaben (Anzahl 1 bis 4, nur bekannte Seitenverhältnisse und Größen)
 *   bearbeitenMoeglich(engine)       -> { ok, grund: null|'engine' }   Bild plus Anweisung geht über Google AI Studio, OpenRouter und WaveSpeed-Edit-Modelle (Fundament: EDIT_UNSUPPORTED sonst)
 *   inBlob(b64, mime) / endung(mime) / dateiname(prompt, i, mime)   Antwort des Anbieters unverändert in eine Datei (Metadaten und Wasserzeichen bleiben)
 *   herkunft(o)                      -> Metadaten „KI-erzeugt · Modell“ für die Bibliothek (ki: true) */
import { preisFuer, schaetzeErzeugen } from '../../../lib/shared/kosten.js';
export { vorlageFehler } from '../../../lib/shared/vorlage.js';

export const SEITEN = ['', '1:1', '3:4', '4:3', '9:16', '16:9'];
export const GROESSEN = ['', '512', '1K', '2K', '4K'];
export const MAX_ANZAHL = 4;

export function pruefeKosten(usd, grenze) {
    const g = typeof grenze === 'number' && isFinite(grenze) && grenze >= 0 ? grenze : 5;
    if (usd === null || usd === undefined || !isFinite(usd)) return { ok: g > 0, grund: g > 0 ? 'unknown' : 'zero' };
    if (usd === 0) return { ok: true, grund: null };
    if (g === 0) return { ok: false, grund: 'zero' };
    return usd > g ? { ok: false, grund: 'limit' } : { ok: true, grund: null };
}

export function schaetzung(daten, engine, modell, meta, o) {
    o = o || {};
    const p = preisFuer(daten, engine, modell, meta || null);
    if (!p) return { usd: null };
    return { usd: schaetzeErzeugen(p, { anzahl: o.anzahl || 1, groesse: o.groesse || '1K' }).usd };
}

export function aufrufDaten(o) {
    o = o || {};
    const n = Math.max(1, Math.min(MAX_ANZAHL, parseInt(o.anzahl, 10) || 1));
    return { n: n, aspect: SEITEN.indexOf(o.aspect) > 0 ? o.aspect : '', size: GROESSEN.indexOf(o.size) > 0 ? o.size : '' };
}

export const bearbeitenMoeglich = (p) => {
    const ok = !!p && (p.format === 'gemini' || p.format === 'wavespeed' || String(p.baseUrl || '').indexOf('generativelanguage.googleapis.com') >= 0 || String(p.baseUrl || '').indexOf('openrouter.ai') >= 0);   // Google, OpenRouter (input_references), WaveSpeed edit models
    return { ok: ok, grund: ok ? null : 'engine' };
};

export function inBlob(b64, mime) {
    const bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: mime || 'image/png' });
}
export const endung = (mime) => (/jpe?g/.test(mime) ? 'jpg' : /webp/.test(mime) ? 'webp' : 'png');
export function dateiname(prompt, i, mime) {
    const s = String(prompt || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28) || 'ai';
    return 'ai-' + s + '-' + (i + 1) + '.' + endung(mime);
}
export const herkunft = (o) => ({ art: 'ki', ki: true, engine: o.engine, modell: o.modell, modus: o.modus === 'bearbeiten' ? 'bearbeiten' : 'erzeugen', prompt: String(o.prompt || '').slice(0, 2000), von: o.von || null, usd: typeof o.usd === 'number' ? o.usd : null });
