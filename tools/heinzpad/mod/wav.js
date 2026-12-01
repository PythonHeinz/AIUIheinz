/* tools/heinzpad/mod/wav.js – kodiert Float32-Audio als WAV (16 Bit, PCM). Ebene 0, reine Funktion, ohne DOM. */
/** `kanaele`: Array von Float32Array (gleich lang), `rate` in Hz; liefert ein Uint8Array mit WAV-Kopf (Mono oder Stereo). */
export function wavKodieren(kanaele, rate) {
    const nk = kanaele.length, n = nk ? kanaele[0].length : 0, bytes = n * nk * 2, b = new ArrayBuffer(44 + bytes), v = new DataView(b);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nk, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * nk * 2, true); v.setUint16(32, nk * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, bytes, true);
    let p = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < nk; c++) { const x = Math.max(-1, Math.min(1, kanaele[c][i])); v.setInt16(p, x < 0 ? x * 0x8000 : x * 0x7fff, true); p += 2; }
    return new Uint8Array(b);
}

/** WAV (16 Bit, Mono) direkt aus einem Int16Array, ohne Zwischenschritt über Float (spart Arbeitsspeicher bei langen Aufnahmen). */
export function wavVonInt16(daten, rate) {
    const bytes = daten.length * 2, b = new ArrayBuffer(44 + bytes), v = new DataView(b);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, bytes, true);
    new Int16Array(b, 44, daten.length).set(daten);   // little-endian Plattformen (Android, x86, ARM)
    return new Uint8Array(b);
}
