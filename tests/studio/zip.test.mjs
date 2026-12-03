import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32, schreibeZip } from '../../tools/studio/mod/zip.js';

test('CRC-32 bekannter Wert', () => { assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926); });
test('ZIP: Kopf, Zentralverzeichnis und Ende stimmen; doppelte Namen werden abgelehnt', async () => {
    const z = schreibeZip([{ name: 'a.txt', daten: new TextEncoder().encode('hallo') }, { name: 'ü.bin', daten: new Uint8Array([1, 2, 3]) }], new Date(2026, 11, 3, 12, 0, 0));
    const b = new Uint8Array(await z.arrayBuffer()), dv = new DataView(b.buffer);
    assert.equal(dv.getUint32(0, true), 0x04034b50);
    assert.equal(dv.getUint32(b.length - 22, true), 0x06054b50);
    assert.equal(dv.getUint16(b.length - 12, true), 2);   // Einträge
    assert.throws(() => schreibeZip([{ name: 'x', daten: new Uint8Array(0) }, { name: 'x', daten: new Uint8Array(0) }]), /duplicate/);
});
