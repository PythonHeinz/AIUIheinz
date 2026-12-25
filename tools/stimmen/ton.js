/* tools/stimmen/ton.js – Ton der Aufnahme ohne Oberfläche: Umwandeln in 24 kHz mono, WAV (16 Bit) schreiben, Güte schätzen. Importiert nichts. */
export const RATE = 24000, MIN_S = 10, MAX_S = 30;

/** Beliebige Aufnahme (Blob aus dem MediaRecorder) -> Float32Array, 24 kHz, mono. */
export async function dekodiere(blob) {
    const ac = new AudioContext();
    let buf;
    try { buf = await ac.decodeAudioData(await blob.arrayBuffer()); } finally { ac.close(); }
    const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * RATE)), RATE);
    const q = off.createBufferSource(); q.buffer = buf; q.connect(off.destination); q.start();
    return (await off.startRendering()).getChannelData(0);
}

export function wav(x) {
    const v = new DataView(new ArrayBuffer(44 + x.length * 2));
    const text = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    text(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, x.length * 2, true);
    for (let i = 0; i < x.length; i++) { const s = Math.max(-1, Math.min(1, x[i])); v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true); }
    return new Blob([v.buffer], { type: 'audio/wav' });
}

const db = (a) => 20 * Math.log10(Math.max(a, 1e-6));
/** { sekunden, sprache (dBFS), ruhe (dBFS), warnungen: ['kurz'|'leise'|'laut'|'rauschen'] }. Grob geschätzt aus 50-ms-Stücken; die Schwellen sind nicht am Gerät abgestimmt. */
export function pruefe(x) {
    const n = RATE / 20, r = [];
    let clip = 0;
    for (let i = 0; i + n <= x.length; i += n) { let q = 0; for (let j = i; j < i + n; j++) { q += x[j] * x[j]; if (Math.abs(x[j]) > 0.99) clip++; } r.push(Math.sqrt(q / n)); }
    r.sort((a, b) => a - b);
    const teil = (p) => db(r.length ? r[Math.floor((r.length - 1) * p)] : 0);
    const sekunden = x.length / RATE, sprache = teil(0.9), ruhe = teil(0.02), w = [];   // Ruhe = die stillsten 2 %: die Sekunde vor dem Vorlesen reicht
    if (sekunden < MIN_S) w.push('kurz');
    if (sprache < -35) w.push('leise');
    if (clip > x.length * 0.001) w.push('laut');
    if (ruhe > -45 || sprache - ruhe < 20) w.push('rauschen');
    return { sekunden, sprache, ruhe, warnungen: w };
}
