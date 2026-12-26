/* tools/hoerspiel/mod/mix.js – Takes mischen und als Mono-MP3 (24 kHz, 64 kbit/s) kodieren. Je Take wird dekodiert und sofort kodiert,
 * damit auch eine Stunde in den Speicher passt. Kodierer: vendor/lamejs.js (LGPL-3.0, unverändert), erst beim Export geladen. */
import { ERZAEHLER } from './takes.js';

export const RATE = 24000;
const ZIEL = 0.1;                                                   // Lautstärke: -20 dBFS Effektivwert der hörbaren Teile

export async function dekodiere(blob) {
    const ctx = new OfflineAudioContext(1, 1, RATE);
    const b = await ctx.decodeAudioData(await blob.arrayBuffer());
    const x = b.getChannelData(0).slice();
    for (let k = 1; k < b.numberOfChannels; k++) { const y = b.getChannelData(k); for (let i = 0; i < x.length; i++) x[i] += y[i]; }
    if (b.numberOfChannels > 1) for (let i = 0; i < x.length; i++) x[i] /= b.numberOfChannels;
    return x;
}
/* Angleichen und begrenzen (weiches Knie ab 0,8), Ergebnis als 16 Bit */
export function angleichen(x) {
    let summe = 0, n = 0;
    for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) > 0.01) { summe += x[i] * x[i]; n += 1; }
    const g = n ? Math.min(8, ZIEL / Math.sqrt(summe / n)) : 1;
    const aus = new Int16Array(x.length);
    for (let i = 0; i < x.length; i++) {
        let v = x[i] * g;
        const a = Math.abs(v);
        if (a > 0.8) v = Math.sign(v) * (0.8 + 0.18 * Math.tanh((a - 0.8) / 0.18));
        aus[i] = Math.round(v * 32767);
    }
    return aus;
}
/* liste: Takes und Pausen -> [{ take, stille }] mit der Stille davor in Sekunden. p = { wechsel, erzaehler } */
export function folge(liste, p) {
    const aus = [];
    let vorher = null, eigen = null;
    liste.forEach((x) => {
        if (x.typ === 'pause') { eigen = (eigen || 0) + x.sekunden; return; }
        let stille = 0;
        if (eigen !== null) stille = eigen;
        else if (vorher) stille = vorher.szene !== x.szene || vorher.rolle === ERZAEHLER || x.rolle === ERZAEHLER ? p.erzaehler : vorher.rolle !== x.rolle ? p.wechsel : 0.2;
        aus.push({ take: x, stille });
        vorher = x; eigen = null;
    });
    return aus;
}
/* ID3v2.3: Titel und Kommentar (UTF-16) */
export function id3(titel, kommentar) {
    const utf16 = (s) => { const b = [0xff, 0xfe]; for (let i = 0; i < s.length; i++) b.push(s.charCodeAt(i) & 255, s.charCodeAt(i) >> 8); return b; };
    const feld = (name, daten) => [...[...name].map((c) => c.charCodeAt(0)), (daten.length >>> 24) & 255, (daten.length >>> 16) & 255, (daten.length >>> 8) & 255, daten.length & 255, 0, 0, ...daten];
    const inhalt = [...feld('TIT2', [1, ...utf16(titel)]), ...feld('COMM', [1, 100, 101, 117, 0xff, 0xfe, 0, 0, ...utf16(kommentar)])];
    const n = inhalt.length;
    return new Uint8Array([73, 68, 51, 3, 0, 0, (n >>> 21) & 127, (n >>> 14) & 127, (n >>> 7) & 127, n & 127, ...inhalt]);
}
/* schritte: aus folge(); hole(take) -> Blob; schritt(nr, von) -> Fortschritt. -> Blob (audio/mpeg) */
export async function alsMp3(schritte, { hole, titel, kommentar, signal, schritt }) {
    const { Mp3Encoder } = await import('../vendor/lamejs.js');
    const enc = new Mp3Encoder(1, RATE, 64);
    const teile = [id3(titel, kommentar)];
    const gib = (pcm) => {
        for (let i = 0; i < pcm.length; i += 11520) { const b = enc.encodeBuffer(pcm.subarray(i, i + 11520)); if (b.length) teile.push(new Uint8Array(b)); }
    };
    for (let i = 0; i < schritte.length; i++) {
        if (signal.aborted) throw new DOMException('cancelled', 'AbortError');
        schritt(i + 1, schritte.length);
        await new Promise((ok) => setTimeout(ok, 0));                // Anzeige und „Abbrechen“ bleiben bedienbar
        const blob = await hole(schritte[i].take);
        if (!blob) throw Object.assign(new Error('take missing'), { code: 'MISSING' });
        if (schritte[i].stille) gib(new Int16Array(Math.round(schritte[i].stille * RATE)));
        gib(angleichen(await dekodiere(blob)));
    }
    const rest = enc.flush();
    if (rest.length) teile.push(new Uint8Array(rest));
    return new Blob(teile, { type: 'audio/mpeg' });
}
export const dateiname = (name, teil) => (String(name).replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim() || 'Hoerspiel') + (teil ? ' ' + teil : '') + '.mp3';
