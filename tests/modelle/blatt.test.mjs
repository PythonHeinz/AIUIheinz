import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { blatt, katalog, marken, preisText, engineFuer, modellRegel } from '../../tools/models/blatt.js';

const daten = JSON.parse(readFileSync(new URL('../../lib/capabilities.json', import.meta.url), 'utf8'));
const GOOGLE = { provider: 'google', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', format: 'gemini' };
const COMPAT = { provider: 'custom', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', format: 'openai' };

test('Engine wird wie in HeinzCaps aufgelöst', () => {
    assert.equal(engineFuer(daten, 'google', GOOGLE.baseUrl), 'google');
    assert.equal(engineFuer(daten, 'custom', COMPAT.baseUrl), 'gemini-compat');
    assert.equal(engineFuer(daten, 'custom', 'https://api.groq.com/openai/v1'), 'openai');
    assert.equal(engineFuer(daten, 'ollama', 'http://localhost:11434'), 'ollama');
    assert.equal(engineFuer(daten, 'custom', 'https://ollama.com/api'), 'ollama-cloud');
});

test('Google-Modell: Preis, Umleitung und Medien kommen aus den Daten', () => {
    const b = blatt(daten, { ...GOOGLE, model: 'models/gemini-2.5-flash' });
    assert.equal(b.model, 'gemini-2.5-flash');
    assert.equal(b.preis.id, 'gemini-2.5-flash');
    assert.equal(b.umleitung.to, 'gemini-3.5-flash-lite');
    assert.ok(b.medien.out.includes('text'));
    assert.ok(marken(b).includes('reroute'));
});

test('der längste Anfang gewinnt: Bildmodell erbt nicht den Preis des Textmodells', () => {
    const b = blatt(daten, { ...GOOGLE, model: 'gemini-3.1-flash-lite-image' });
    assert.equal(b.preis.id, 'gemini-3.1-flash-lite-image');
    assert.equal(b.preis.kind, 'image_out');
    assert.ok(marken(b).includes('imgOut'));
});

test('Preis nach der Aktion steht oben, der Aktionspreis in promo', () => {
    const b = blatt(daten, { ...GOOGLE, model: 'gemini-3.8-flash' });
    assert.equal(b.preis.usd.in, 1.5);
    assert.equal(b.preis.promo.usd.in, 0.75);
    assert.equal(preisText(b.preis, 'de'), '1,5 / 7,5 USD je Mio. Token');
    assert.equal(preisText(b.preis, 'en'), '1.5 / 7.5 USD per M tokens');
});

test('Preis gibt es nur für Google, sonst bleibt er leer (nie raten)', () => {
    const b = blatt(daten, { provider: 'groq', baseUrl: 'https://api.groq.com/openai/v1', format: 'openai', model: 'openai/gpt-oss-20b' });
    assert.equal(b.preis, null);
    assert.equal(preisText(null, 'de'), null);
});

test('Regler: alle Parameter der Daten, Zelle der Engine vom Modell überschrieben', () => {
    const b = blatt(daten, { ...COMPAT, model: 'gemini-3.8-flash' });
    assert.equal(b.params.length, Object.keys(daten.parameters).length);
    const topk = b.params.find((p) => p.key === 'top_k');
    assert.equal(topk.state, 'off');             // gemessen am Gerät (Modellregel gemini-3-flash)
    const fp = b.params.find((p) => p.key === 'frequency_penalty');
    assert.equal(fp.state, 'error');
});

test('Denkregel: fertige Regel oder Entwurf, nie beides verwechselt', () => {
    const alt = blatt(daten, { ...COMPAT, model: 'gemini-2.5-flash' });
    assert.equal(alt.denken.kind, 'budget'); assert.equal(alt.denkenEntwurf, false);
    const groq = blatt(daten, { provider: 'groq', baseUrl: 'https://api.groq.com/openai/v1', format: 'openai', model: 'openai/gpt-oss-120b' });
    assert.equal(groq.denken.kind, 'level'); assert.equal(groq.denkenEntwurf, true);
    const keine = blatt(daten, { provider: 'ollama', baseUrl: 'http://localhost:11434', format: 'ollama', model: 'llama3.2:3b' });
    assert.equal(keine.denken, null);
});

test('Ollama: gpt-oss ist nicht abschaltbar', () => {
    const b = blatt(daten, { provider: 'ollama', baseUrl: 'http://localhost:11434', format: 'ollama', model: 'gpt-oss:20b' });
    assert.equal(b.denken.canDisable, false);
    assert.ok(marken(b).includes('think'));
});

test('Katalog: alle Modelle mit Preis, ohne doppelte Kennung', () => {
    const k = katalog(daten);
    assert.equal(k.length, daten.mediaPrices.items.length);
    assert.equal(new Set(k.map((x) => x.id)).size, k.length);
    assert.ok(k.some((x) => x.id === 'lyria-3.5' && x.art === 'music'));
});

test('jedes Modell des Katalogs ergibt ein Blatt ohne Fehler', () => {
    for (const k of katalog(daten)) {
        const b = blatt(daten, { ...GOOGLE, model: k.id });
        assert.ok(b.preis, k.id);
        assert.ok(preisText(b.preis, 'de') !== undefined, k.id);
    }
});

test('unbekanntes Modell: leeres Blatt, keine Ausnahme', () => {
    const b = blatt(daten, { provider: 'ollama', baseUrl: 'http://localhost:11434', format: 'ollama', model: 'unbekannt:1b' });
    assert.equal(b.regel, null); assert.equal(b.preis, null);
    assert.ok(Array.isArray(b.params));
});

test('Modellregel mit Kennung models/ davor trifft dieselbe Regel', () => {
    assert.equal(modellRegel(daten, 'gemini-compat', 'models/gemini-2.5-pro').id, modellRegel(daten, 'gemini-compat', 'gemini-2.5-pro').id);
});

test('JSON-Modus je Engine', () => {
    const d = daten;
    const g = blatt(d, { provider: 'google', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', format: 'gemini', model: 'gemini-3.5-flash-lite' });
    assert.equal(g.json.mode, 'schema');
    assert.equal(g.json.status, 'gemessen');
    assert.equal(blatt(d, { provider: 'groq', baseUrl: 'https://api.groq.com/openai/v1', format: 'openai', model: 'x' }).json.status, 'vermutet');
});
