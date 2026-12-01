/* tools/heinzpad/mod/dehnen.js – Zeitdehnung ohne Tonhöhenänderung (WSOLA), reine Funktion ohne Browserbezug (Ebene 0).
 * Wozu: Tonhöhe ändern, ohne dass der Klang länger oder kürzer wird. Die Taste dehnt den Klang um den Faktor der Tonhöhenänderung
 * und spielt ihn dann mit eben dieser Abspielrate: Tonhöhe ändert sich, die Dauer bleibt.
 *   dehnen(kanaele: Float32Array[], rate, faktor) -> Float32Array[]   (Länge ≈ Eingang × faktor; faktor 0,25 .. 4) */
export function dehnen(kanaele, rate, faktor) {
    const n = kanaele[0].length;
    faktor = Math.min(4, Math.max(0.25, faktor));
    const aus = Math.max(1, Math.round(n * faktor));
    if (Math.abs(faktor - 1) < 1e-6 || n < 64) return kanaele.map((k) => { const o = new Float32Array(aus); o.set(k.subarray(0, Math.min(aus, n))); return o; });
    const N = Math.max(256, 2 * Math.round(rate * 0.04 / 2)), hs = N / 2, ha = hs / faktor, tol = Math.round(N / 4);   // Fenster ≈ 40 ms, halbe Überlappung
    const D = 4, nd = Math.floor(n / D), mono = new Float32Array(nd);                                                 // Suche auf 1/4 der Abtastrate
    for (let i = 0; i < nd; i++) { let s = 0; for (let c = 0; c < kanaele.length; c++) s += kanaele[c][i * D]; mono[i] = s / kanaele.length; }
    const fenster = new Float32Array(N); for (let i = 0; i < N; i++) fenster[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / N);
    const ausK = kanaele.map(() => new Float32Array(aus + N)), gew = new Float32Array(aus + N);
    let letzte = 0;                                                                                                      // Eingangsposition des vorigen Blocks
    for (let k = 0, o = 0; o < aus; k++, o += hs) {
        let pos = Math.round(k * ha);
        if (k > 0) {
            const ziel = letzte + hs, lo = Math.max(0, pos - tol), hi = Math.min(n - N, pos + tol);   // natürliche Fortsetzung des vorigen Blocks
            if (hi > lo && ziel + N <= n) {
                let best = -Infinity, bp = pos; const L = Math.floor(N / D), z0 = Math.floor(ziel / D);
                for (let p = lo; p <= hi; p += D) {
                    const p0 = Math.floor(p / D); let c = 0;
                    for (let i = 0; i < L; i += 2) c += mono[p0 + i] * mono[z0 + i];
                    if (c > best) { best = c; bp = p; }
                }
                pos = bp;
            } else pos = Math.min(Math.max(0, pos), Math.max(0, n - N));
        }
        letzte = pos;
        for (let c = 0; c < kanaele.length; c++) { const e = kanaele[c], a = ausK[c]; for (let i = 0; i < N; i++) { const q = pos + i; if (q < n) a[o + i] += e[q] * fenster[i]; } }
        for (let i = 0; i < N; i++) gew[o + i] += fenster[i];
    }
    return ausK.map((a) => { const r = new Float32Array(aus); for (let i = 0; i < aus; i++) r[i] = gew[i] > 1e-3 ? a[i] / gew[i] : 0; return r; });
}
