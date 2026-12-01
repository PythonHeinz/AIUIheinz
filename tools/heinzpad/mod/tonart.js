/* tools/heinzpad/mod/tonart.js – Tonart einer Aufnahme schätzen (Ebene 0, reine Funktion). Goertzel auf C3 bis B6, Chroma, Vergleich mit den Krumhansl-Profilen.
 * Liefert z. B. { name: 'E minor', konfidenz: 0.8 } (Schreibweise wie die Tonartliste in vorlagen.js) oder null bei Stille. Eine Schätzung: bei Akkordfolgen
 * verwechselt sie gern Dur mit der parallelen Moll-Tonart; der Nutzer kann die Tonart ändern. */
const NAMEN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const DUR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MOLL = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

function goertzel(x, von, n, f, rate) {
    const k = 2 * Math.cos(2 * Math.PI * f / rate); let s1 = 0, s2 = 0;
    for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)), s = x[von + i] * w + k * s1 - s2; s2 = s1; s1 = s; }
    return Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - k * s1 * s2));
}
function korrelation(a, b) {
    const n = a.length; let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
    let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; }
    return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
export function tonartErkennen(daten, rate, maxSekunden) {
    const fenster = 8192, grenze = Math.min(daten.length, Math.round((maxSekunden || 12) * rate)), chroma = new Array(12).fill(0);
    let laut = 0;
    for (let von = 0; von + fenster <= grenze; von += fenster * 2) {
        let e = 0; for (let i = 0; i < fenster; i += 8) e += daten[von + i] * daten[von + i];
        if (e / (fenster / 8) < 1e-5) continue;   // Stille überspringen
        laut++;
        for (let m = 48; m < 96; m++) { const f = 440 * Math.pow(2, (m - 69) / 12); chroma[m % 12] += goertzel(daten, von, fenster, f, rate); }
    }
    if (!laut) return null;
    let beste = null;
    for (let t = 0; t < 12; t++) {
        const dp = [], mp = []; for (let i = 0; i < 12; i++) { dp.push(DUR[(i - t + 12) % 12]); mp.push(MOLL[(i - t + 12) % 12]); }
        const d = korrelation(chroma, dp), m = korrelation(chroma, mp);
        if (!beste || d > beste.k) beste = { name: NAMEN[t] + ' major', k: d };
        if (m > beste.k) beste = { name: NAMEN[t] + ' minor', k: m };
    }
    return { name: beste.name, konfidenz: Math.round(Math.max(0, beste.k) * 100) / 100 };
}
