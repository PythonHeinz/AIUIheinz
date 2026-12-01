/* tools/heinzpad/messung.js – reine Rechenhelfer des Web-Audio-Prüfstands (heinzPAD Phase 0, docs/HEINZPAD_PHASE0.md).
 * ES module, Blatt: importiert nichts, kein Zugriff auf DOM oder Audio (deshalb ohne Browser testbar).
 *   statistik(liste)            -> { n, min, median, p95, max } | null   Millisekunden oder beliebige Zahlen; Nicht-Zahlen werden ignoriert
 *   rund(x, stellen)            -> Zahl | null
 *   logHinzu(log, eintrag, max) -> neues Array, höchstens `max` jüngste Einträge
 *   bericht(daten)              -> Text zum Einfügen in den Chat (Deutsch, knapp, ohne Zeilen für nicht Gemessenes) */

export function rund(x, stellen = 1) {
    if (typeof x !== 'number' || !isFinite(x)) return null;
    const f = Math.pow(10, stellen);
    return Math.round(x * f) / f;
}

export function statistik(liste) {
    const v = (liste || []).filter((x) => typeof x === 'number' && isFinite(x)).sort((a, b) => a - b);
    if (!v.length) return null;
    const at = (q) => v[Math.min(v.length - 1, Math.max(0, Math.ceil(q * v.length) - 1))];
    const mitte = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
    return { n: v.length, min: rund(v[0], 2), median: rund(mitte, 2), p95: rund(at(0.95), 2), max: rund(v[v.length - 1], 2) };
}

export function logHinzu(log, eintrag, max = 60) {
    const neu = (Array.isArray(log) ? log : []).concat([eintrag]);
    return neu.length > max ? neu.slice(neu.length - max) : neu;
}

const zeile = (name, s, einheit) => s ? `${name}: Median ${s.median} ${einheit}, p95 ${s.p95}, max ${s.max} (n=${s.n})` : null;

export function bericht(d) {
    d = d || {};
    const z = ['heinzPAD – Web-Audio-Prüfstand'];
    if (d.geraet) z.push(`Gerät/Browser: ${d.geraet}`);
    if (d.kontext) z.push(`AudioContext: ${d.kontext.sampleRate} Hz, baseLatency ${d.kontext.baseLatency} s, outputLatency ${d.kontext.outputLatency} s, Zustand ${d.kontext.state}, renderCapacity ${d.kontext.renderCapacity ? 'ja' : 'nein'}, AudioWorklet ${d.kontext.worklet ? 'ja' : 'nein'}`);
    [zeile('Antippen bis Ereignis (ms)', d.tipp && d.tipp.ereignis, 'ms'),
     zeile('Antippen, geschätzte Ausgabe-Latenz (Ereignis + base + output)', d.tipp && d.tipp.gesamt, 'ms'),
     zeile('Rundlauf Lautsprecher-Mikrofon', d.rundlauf, 'ms')].forEach((t) => t && z.push(t));
    (d.stimmen || []).forEach((s) => z.push(`Stimmen ${s.anzahl}: ${s.renderCapacity ? `Last max ${s.spitzenlast}, Aussetzer-Anteil max ${s.aussetzer}` : 'ohne renderCapacity (Hören: ' + (s.gehoert || 'nicht eingetragen') + ')'}, Start ${s.startMs} ms`));
    (d.dekodiert || []).forEach((x) => z.push(`Dekodieren ${x.name}: ${x.ms} ms (${x.sekunden} s Audio, ${x.kanaele} Kanäle)`));
    if (d.hintergrund && d.hintergrund.length) {
        z.push('Verlauf (App-Wechsel, Zustand des AudioContext):');
        d.hintergrund.forEach((e) => z.push(`  ${e.zeit} ${e.art}${e.detail ? ' – ' + e.detail : ''}`));
    }
    if (d.mikrofon) z.push(`Mikrofon: ${d.mikrofon}`);
    return z.join('\n');
}
