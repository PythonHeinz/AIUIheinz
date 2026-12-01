/* tools/heinzpad/mod/werk.js – Clip-Workbench: bearbeitet einen Clip offline (Beat-Zuschnitt, Hoch-/Tiefpass, Drive, Tempo-Delay, Hall, BPM-gebundene Modulation).
 * Reine Parameter- und Zuschneide-Funktionen sind ohne Audio testbar; `rendern` nutzt einen OfflineAudioContext und liefert exakt die gewählte Beat-Länge (schleifenfähig, kein Nachhall-Überhang). */
export const WERK = { beats: [0, 4, 8, 16, 32], modRaten: [0.25, 0.5, 1, 2, 4], modZiele: ['filter', 'tremolo'], hpMin: 20, lpMax: 20000 };
export const werkStandard = () => ({ beats: 0, hp: 0, lp: 1, drive: 0, delay: 0, delayTeil: 0.75, hall: 0, mod: 0, modRate: 1, modZiel: 'filter' });
const zahl = (v, a, b, d) => (Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : d);
/** Prüft Regler: hp/lp 0..1 (logarithmisch zwischen 20 Hz und 20 kHz), drive/delay/hall/mod 0..1, beats ∈ {0 (Original), 4, 8, 16, 32}, modRate in Beats je Zyklus. */
export function werkBereinigen(p) {
    const d = werkStandard(), q = p && typeof p === 'object' ? p : {};
    return { beats: WERK.beats.includes(+q.beats) ? +q.beats : 0, hp: zahl(q.hp, 0, 1, d.hp), lp: zahl(q.lp, 0, 1, d.lp), drive: zahl(q.drive, 0, 1, d.drive), delay: zahl(q.delay, 0, 1, d.delay),
        delayTeil: [0.25, 0.5, 0.75, 1].includes(+q.delayTeil) ? +q.delayTeil : d.delayTeil, hall: zahl(q.hall, 0, 1, d.hall), mod: zahl(q.mod, 0, 1, d.mod), modRate: WERK.modRaten.includes(+q.modRate) ? +q.modRate : 1, modZiel: WERK.modZiele.includes(q.modZiel) ? q.modZiel : 'filter' };
}
export const hpHz = (v) => Math.round(20 * Math.pow(1000, zahl(v, 0, 1, 0)));   // 0 → 20 Hz (offen), 1 → 20 kHz
export const lpHz = (v) => Math.round(20 * Math.pow(1000, zahl(v, 0, 1, 1)));   // 1 → 20 kHz (offen)
/** Schneidet auf `beats` Beats bei `bpm` (Anfang bleibt, zu kurz → Stille am Ende). beats 0 = unverändert. */
export function beatZuschnitt(daten, rate, bpm, beats) {
    if (!beats) return daten; const n = Math.round(beats * 60 / bpm * rate), aus = new Float32Array(n); aus.set(daten.subarray(0, Math.min(n, daten.length))); return aus;
}
/** Betragsspektrum (Hann, FFT) in `bins` logarithmischen Bändern, Werte 0..1 relativ zum Maximum. */
export function spektrum(daten, rate, bins = 48) {
    const N = 1024, re = new Float32Array(N), im = new Float32Array(N), v = Math.max(0, Math.floor((daten.length - N) / 2));
    for (let i = 0; i < N; i++) re[i] = (daten[v + i] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } }
    for (let len = 2; len <= N; len <<= 1) { const w = -2 * Math.PI / len; for (let i = 0; i < N; i += len) for (let k = 0; k < len / 2; k++) {
        const c = Math.cos(w * k), s = Math.sin(w * k), a = i + k, b = a + len / 2, xr = re[b] * c - im[b] * s, xi = re[b] * s + im[b] * c; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } }
    const aus = new Array(bins).fill(0), fmax = Math.min(rate / 2, 20000);
    for (let k = 1; k < N / 2; k++) { const f = k * rate / N; if (f < 20 || f > fmax) continue; const b = Math.min(bins - 1, Math.floor(Math.log(f / 20) / Math.log(fmax / 20) * bins)); aus[b] = Math.max(aus[b], Math.hypot(re[k], im[k])); }
    const m = Math.max(1e-9, ...aus); return aus.map((x) => Math.round(x / m * 1000) / 1000);
}
function kurve(drive) { const n = 1024, k = new Float32Array(n), a = 1 + drive * 24; for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; k[i] = Math.tanh(a * x) / Math.tanh(a); } return k; }
function hallImpuls(ctx, sek) { const n = Math.round(ctx.sampleRate * sek), b = ctx.createBuffer(2, n, ctx.sampleRate); let z = 12345; for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) { z = (z * 1664525 + 1013904223) >>> 0; d[i] = ((z / 4294967296) * 2 - 1) * Math.pow(1 - i / n, 3); } } return b; }
/** Rendert den Clip mit den Reglern; liefert Float32Array (Mono), Länge = Beat-Zuschnitt (oder Originallänge). */
export async function rendern(daten, rate, bpm, p) {
    const q = werkBereinigen(p), roh = beatZuschnitt(daten, rate, bpm, q.beats), n = roh.length, Off = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
    const sek = n / rate, ctx = new Off(2, n, rate), buf = ctx.createBuffer(1, n, rate); buf.copyToChannel(roh, 0);
    const quelle = ctx.createBufferSource(); quelle.buffer = buf; let k = quelle;
    const kette = (x) => { k.connect(x); k = x; return x; };
    if (q.hp > 0) { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hpHz(q.hp); kette(f); }
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = lpHz(q.lp); lp.Q.value = 0.9; if (q.lp < 1 || (q.mod > 0 && q.modZiel === 'filter')) kette(lp);
    const zyklus = q.modRate * 60 / bpm;   // Sekunden je Modulations-Zyklus (BPM-gebunden)
    if (q.mod > 0) {
        const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 1 / zyklus; const tiefe = ctx.createGain();
        if (q.modZiel === 'filter') { const basis = q.lp < 1 ? lpHz(q.lp) : 4000; lp.frequency.value = basis; tiefe.gain.value = basis * 0.9 * q.mod; lfo.connect(tiefe); tiefe.connect(lp.frequency); }
        else { const amp = ctx.createGain(); amp.gain.value = 1 - q.mod / 2; tiefe.gain.value = q.mod / 2; lfo.connect(tiefe); tiefe.connect(amp.gain); kette(amp); }
        lfo.start(0);
    }
    if (q.drive > 0) { const w = ctx.createWaveShaper(); w.curve = kurve(q.drive); w.oversample = '2x'; kette(w); }
    const summe = ctx.createGain(); k.connect(summe);   // trocken
    if (q.delay > 0) {
        const dl = ctx.createDelay(4), fb = ctx.createGain(), mix = ctx.createGain(); dl.delayTime.value = Math.min(3.9, q.delayTeil * 60 / bpm); fb.gain.value = 0.38; mix.gain.value = q.delay;
        k.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(mix); mix.connect(summe);
    }
    let aus = summe;
    if (q.hall > 0) { const cv = ctx.createConvolver(); cv.buffer = hallImpuls(ctx, Math.min(2.5, Math.max(0.4, sek))); const nass = ctx.createGain(); nass.gain.value = q.hall * 0.7; summe.connect(cv); cv.connect(nass); aus = ctx.createGain(); summe.connect(aus); nass.connect(aus); }
    aus.connect(ctx.destination); quelle.start(0);
    const r = await ctx.startRendering(), l = r.getChannelData(0), rr = r.getChannelData(1), mono = new Float32Array(n); let spitze = 0;
    for (let i = 0; i < n; i++) { mono[i] = (l[i] + rr[i]) / 2; spitze = Math.max(spitze, Math.abs(mono[i])); }
    if (spitze > 0.98) { const g = 0.98 / spitze; for (let i = 0; i < n; i++) mono[i] *= g; }   // nie übersteuern
    return mono;
}
