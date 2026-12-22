import test from 'node:test';
import assert from 'node:assert/strict';
import { pruefeKosten, aufrufDaten, bearbeitenMoeglich, dateiname, herkunft, schaetzung, inBlob } from '../../tools/studio/mod/ki.js';

test('Kostengrenze blockiert über der Grenze, bei 0 jeden bezahlten Aufruf', () => {
    assert.deepEqual(pruefeKosten(0.04, 5), { ok: true, grund: null });
    assert.equal(pruefeKosten(6, 5).grund, 'limit');
    assert.equal(pruefeKosten(5, 5).ok, true);
    assert.equal(pruefeKosten(0.01, 0).grund, 'zero');
    assert.equal(pruefeKosten(0, 0).ok, true);
});
test('unbekannter Preis ist eigener Fall und bei Grenze 0 gesperrt', () => {
    assert.equal(pruefeKosten(null, 5).grund, 'unknown');
    assert.equal(pruefeKosten(null, 5).ok, true);
    assert.equal(pruefeKosten(null, 0).ok, false);
});
test('Aufrufdaten werden begrenzt', () => {
    assert.deepEqual(aufrufDaten({ anzahl: 9, aspect: '7:5', size: '8K' }), { n: 4, aspect: '', size: '' });
    assert.deepEqual(aufrufDaten({ anzahl: 2, aspect: '4:3', size: '2K' }), { n: 2, aspect: '4:3', size: '2K' });
    assert.equal(aufrufDaten({}).n, 1);
});
test('Bearbeiten nur über Google', () => {
    assert.equal(bearbeitenMoeglich({ format: 'gemini' }).ok, true);
    assert.equal(bearbeitenMoeglich({ format: 'openai', baseUrl: 'https://openrouter.ai/api/v1' }).ok, true);
    assert.equal(bearbeitenMoeglich({ format: 'wavespeed', baseUrl: 'https://api.wavespeed.ai/api/v3' }).ok, true);
    assert.equal(bearbeitenMoeglich({ format: 'openai', baseUrl: 'https://api.mistral.ai/v1' }).grund, 'engine');
    assert.equal(bearbeitenMoeglich(null).ok, false);
});
test('Schätzung nur aus Preisdaten, sonst unbekannt', () => {
    const daten = { mediaPrices: { items: [{ id: 'gemini-x-image', kind: 'image_out', usd: { '1K': 0.04, '2K': 0.1 } }] } };
    assert.equal(schaetzung(daten, 'google', 'gemini-x-image', null, { groesse: '2K', anzahl: 2 }).usd, 0.2);
    assert.equal(schaetzung(daten, 'google', 'unbekannt', null, {}).usd, null);
});
test('Dateiname, Herkunft, Blob', async () => {
    assert.equal(dateiname('Ein roter Fuchs im Schnee!', 0, 'image/jpeg'), 'ai-ein-roter-fuchs-im-schnee-1.jpg');
    const h = herkunft({ engine: 'google', modell: 'm', modus: 'bearbeiten', prompt: 'x', von: 'a1', usd: 0.04 });
    assert.equal(h.ki, true); assert.equal(h.modus, 'bearbeiten'); assert.equal(h.von, 'a1');
    const b = inBlob(Buffer.from([1, 2, 3]).toString('base64'), 'image/png');
    assert.equal(b.size, 3); assert.equal(b.type, 'image/png');
});
