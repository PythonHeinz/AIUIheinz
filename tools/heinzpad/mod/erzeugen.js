/* tools/heinzpad/mod/erzeugen.js – Klänge aus der Cloud (Lyria über HeinzProviders.sound, Funktionsplatz music.make; docs/SCHNITTSTELLEN.md 21).
 * ES module, Ebene 1 (importiert nur Fundament lesend). Regeln: nur mit „Online erlauben“ und Google-Schlüssel (die Mauer sitzt in lib/providers.js), Preis vorab,
 * Kennzeichnung „KI-erzeugt · Modell“, die Rohdatei bleibt unverändert (SynthID bleibt in der Datei). Dauer und Zuschnitt macht der Code am Pad, nicht das Modell.
 *   MODELLE                           [{ id, label: {en,de}, sekunden }]
 *   zustand()                         -> { online, schluessel }
 *   preis(modell)                     -> Promise<{ usd|null }>      Festpreis je Anfrage aus mediaPrices
 *   erzeugen({ modell, text, ohneGesang, signal }) -> Promise<{ blob, mime, text, usd|null, prompt }> */
import { HeinzProviders as PV, HeinzCaps } from '../../../lib/providers.js';
import { preisFuer, schaetzeKlang } from '../../../lib/shared/kosten.js';

export const MODELLE = [
    { id: 'lyria-3-clip-preview', label: { en: 'Lyria 3 Clip (30 s clip)', de: 'Lyria 3 Clip (30-s-Clip)' }, sekunden: 30 },
    { id: 'lyria-3.5', label: { en: 'Lyria 3.5 (song, a few minutes)', de: 'Lyria 3.5 (Lied, einige Minuten)' }, sekunden: 180 },
];
export const ENGINE = 'google';
export const ZUSATZ_OHNE_GESANG = 'Instrumental only, no vocals.';

export const zustand = () => ({ online: PV.onlineAllowed(), schluessel: !!PV.getKey(ENGINE) });

export async function preis(modell) {
    try { await HeinzCaps.load(); } catch (e) { /* ohne Daten: Preis unbekannt */ }
    const d = HeinzCaps.data && HeinzCaps.data();
    return { usd: schaetzeKlang(preisFuer(d, ENGINE, modell, null), { anzahl: 1 }).usd };
}

function inBlob(b64, mime) {
    const bin = atob(b64), n = bin.length, u = new Uint8Array(n);
    for (let i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: mime || 'audio/mpeg' });
}

export async function erzeugen({ modell, text, ohneGesang, signal }) {
    const prompt = String(text || '').trim() + (ohneGesang ? ' ' + ZUSATZ_OHNE_GESANG : '');
    const r = await PV.sound(ENGINE, { model: modell, prompt, signal });
    const p = await preis(modell);
    return { blob: inBlob(r.audio.data, r.audio.mime), mime: r.audio.mime, text: r.text || '', usd: p.usd, prompt };
}
