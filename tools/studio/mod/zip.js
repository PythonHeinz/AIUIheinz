/* tools/studio/mod/zip.js – ZIP schreiben ohne Bibliothek (eigene Kopie für das Studio, nur Speichern ohne Kompression: Fotos sind schon komprimiert). Kein DOM.
 *   crc32(bytes) -> Zahl (unsigned)
 *   schreibeZip(eintraege: [{ name, daten: Uint8Array }], datum?) -> Blob      Namen UTF-8, kein ZIP64 (bis 65535 Einträge, je Datei unter 4 GB) */
let TAB = null;
export function crc32(b) {
    if (!TAB) { TAB = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; TAB[n] = c >>> 0; } }
    let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}
export function schreibeZip(eintraege, datum) {
    const d = datum || new Date(), zeit = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff, tag = ((Math.max(d.getFullYear() - 1980, 0) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;
    const enc = new TextEncoder(), teile = [], zentral = []; let pos = 0; const namen = new Set();
    if (eintraege.length > 65535) throw new Error('zip: too many entries');
    for (const e of eintraege) {
        if (namen.has(e.name)) throw new Error('zip: duplicate name ' + e.name); namen.add(e.name);
        const n = enc.encode(e.name), crc = crc32(e.daten), len = e.daten.length;
        const lh = new DataView(new ArrayBuffer(30));
        lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, zeit, true); lh.setUint16(12, tag, true);
        lh.setUint32(14, crc, true); lh.setUint32(18, len, true); lh.setUint32(22, len, true); lh.setUint16(26, n.length, true); lh.setUint16(28, 0, true);
        const ch = new DataView(new ArrayBuffer(46));
        ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, zeit, true); ch.setUint16(14, tag, true);
        ch.setUint32(16, crc, true); ch.setUint32(20, len, true); ch.setUint32(24, len, true); ch.setUint16(28, n.length, true); ch.setUint32(42, pos, true);
        teile.push(lh.buffer, n, e.daten); zentral.push(ch.buffer, n); pos += 30 + n.length + len;
    }
    const zl = zentral.reduce((s, x) => s + (x.byteLength !== undefined ? x.byteLength : x.length), 0), ende = new DataView(new ArrayBuffer(22));
    ende.setUint32(0, 0x06054b50, true); ende.setUint16(8, eintraege.length, true); ende.setUint16(10, eintraege.length, true); ende.setUint32(12, zl, true); ende.setUint32(16, pos, true);
    return new Blob(teile.concat(zentral, [ende.buffer]), { type: 'application/zip' });
}
