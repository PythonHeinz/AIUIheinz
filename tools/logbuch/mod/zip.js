/* tools/logbuch/mod/zip.js – ZIP ohne Kompression (rein, kein DOM). Reicht für EPUB: `mimetype` steht als erste Datei unkomprimiert am Anfang. */
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export function crc32(b) {
    let c = 0xffffffff;
    for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}
const u16 = (n) => [n & 255, (n >>> 8) & 255];
const u32 = (n) => [...u16(n & 0xffff), ...u16(n >>> 16)];

/** dateien: [{ name, daten: Uint8Array | string }] -> Uint8Array. Festes Datum, damit gleiche Eingaben gleiche Dateien ergeben. */
export function packe(dateien) {
    const enc = new TextEncoder(), teile = [], zentral = [];
    let ab = 0;
    for (const d of dateien) {
        const name = enc.encode(d.name), daten = typeof d.daten === 'string' ? enc.encode(d.daten) : d.daten;
        const gemein = [...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc32(daten)), ...u32(daten.length), ...u32(daten.length), ...u16(name.length), ...u16(0)];
        const kopf = new Uint8Array([...u32(0x04034b50), ...gemein]);
        zentral.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...gemein, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(ab)]), name);
        teile.push(kopf, name, daten);
        ab += kopf.length + name.length + daten.length;
    }
    const groesse = zentral.reduce((n, t) => n + t.length, 0);
    const ende = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(dateien.length), ...u16(dateien.length), ...u32(groesse), ...u32(ab), ...u16(0)]);
    const alle = [...teile, ...zentral, ende], out = new Uint8Array(alle.reduce((n, t) => n + t.length, 0));
    let p = 0;
    for (const t of alle) { out.set(t, p); p += t.length; }
    return out;
}
