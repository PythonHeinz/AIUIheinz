import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { anreichern, filtern, empfehlung, parameterHilfe, fachBekannt, FILTER_LEER } from '../../tools/modellkompass/logik.js';

const caps = JSON.parse(readFileSync(new URL('../../lib/capabilities.json', import.meta.url), 'utf8'));
const kd = JSON.parse(readFileSync(new URL('../../tools/modellkompass/daten.json', import.meta.url), 'utf8'));
const OLLAMA = { provider: 'ollama', baseUrl: 'http://localhost:11434', format: 'ollama' };
const LITERT = { provider: 'litert', baseUrl: 'http://127.0.0.1:9379/v1', format: 'openai' };
const OR = { provider: 'openrouter', baseUrl: 'https://openrouter.ai/api/v1', format: 'openai' };
const GOOGLE = { provider: 'google', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', format: 'gemini' };

function liste() {
    return [
        anreichern(caps, kd, { v: 'litert', id: 'gemma4-e4b' }, { ...LITERT, model: 'gemma4-e4b' }),
        anreichern(caps, kd, { v: 'litert', id: 'gemma4-e2b' }, { ...LITERT, model: 'gemma4-e2b' }),
        anreichern(caps, kd, { v: 'litert', id: 'embeddinggemma2' }, { ...LITERT, model: 'embeddinggemma2' }),
        anreichern(caps, kd, { v: 'ollama', id: 'qwen2.5:3b' }, { ...OLLAMA, model: 'qwen2.5:3b' }),
        anreichern(caps, kd, { v: 'openrouter', id: 'x/viel:free', ctx: 8000, preis: { in: 0, out: 0 }, gratis: true, in: ['text'], out: ['text'], denken: false }, { ...OR, model: 'x/viel:free' }),
        anreichern(caps, kd, { v: 'openrouter', id: 'y/bild', ctx: 128000, preis: { in: 1, out: 3 }, in: ['text', 'image'], out: ['text'], denken: true }, { ...OR, model: 'y/bild' }),
        anreichern(caps, kd, { v: 'google', id: 'models/gemini-2.5-flash', ctx: 1000000, denken: true }, { ...GOOGLE, model: 'models/gemini-2.5-flash' }),
        anreichern(caps, kd, { v: 'wavespeed', id: 'flux', art: 'bild', lora: true }, null),
    ];
}
const ids = (r) => r.treffer.map((t) => t.e.id);

test('Einbettungsmodell ist kein Chatmodell, Textmodell ist kein Einbettungsmodell', () => {
    const l = liste();
    const emb = l.find((e) => e.id === 'embeddinggemma2');
    assert.equal(emb.art, 'embed'); assert.equal(emb.kann.text, 'nein'); assert.equal(emb.kann.embed, 'ja');
    const f = { ...FILTER_LEER(), anwendungen: ['kreativ'] };
    assert.ok(!ids(filtern(l, f, kd)).includes('embeddinggemma2'));
    const g = { ...FILTER_LEER(), embed: true };
    assert.deepEqual(ids(filtern(l, g, kd)), ['embeddinggemma2']);
});

test('Ausschluss nur aus Daten: kleines Kontextfenster fällt heraus, unbekanntes bleibt (mit Hinweis) und lässt sich ausblenden', () => {
    const l = liste();
    const f = { ...FILTER_LEER(), anwendungen: ['lesen_lang'] };
    const r = filtern(l, f, kd);
    assert.ok(!ids(r).includes('x/viel:free'), '8000 Token sind zu klein');
    const t = r.treffer.find((x) => x.e.id === 'gemma4-e4b');
    assert.ok(t && t.offen.length > 0, 'Kontext unbekannt: bleibt, aber offen');
    assert.ok(ids(filtern(l, { ...f, unbekanntZeigen: false }, kd)).every((i) => i !== 'gemma4-e4b'));
    assert.ok(ids(filtern(l, { ...f, unbekanntZeigen: false }, kd)).includes('y/bild'));
});

test('Bild lesen: laut Anbieterliste ja, laut capabilities.json (LiteRT gemma) ja, Qwen-Textmodell unbekannt statt ja', () => {
    const l = liste();
    const r = filtern(l, { ...FILTER_LEER(), bildEin: true, unbekanntZeigen: false }, kd);
    assert.ok(ids(r).includes('y/bild')); assert.ok(ids(r).includes('gemma4-e4b'));
    assert.ok(!ids(r).includes('qwen2.5:3b'));
});

test('Herkunft, Datenschutz, Gratis und LoRA', () => {
    const l = liste();
    assert.deepEqual(ids(filtern(l, { ...FILTER_LEER(), herkunft: 'lokal' }, kd)).sort(), ['embeddinggemma2', 'gemma4-e2b', 'gemma4-e4b', 'qwen2.5:3b']);
    const s0 = filtern(l, { ...FILTER_LEER(), stufeMax: 0, unbekanntZeigen: false }, kd);
    assert.ok(ids(s0).every((i) => ['embeddinggemma2', 'gemma4-e2b', 'gemma4-e4b', 'qwen2.5:3b'].includes(i)));
    const g = filtern(l, { ...FILTER_LEER(), gratis: true, herkunft: 'cloud', unbekanntZeigen: false }, kd);
    assert.deepEqual(ids(g), ['x/viel:free']);
    const lo = filtern(l, { ...FILTER_LEER(), lora: true, unbekanntZeigen: false }, kd);
    assert.deepEqual(ids(lo), ['flux']);
    const wf = l.find((e) => e.id === 'flux');
    assert.equal(wf.zdr, 'nein'); assert.equal(wf.inhaltsfilter, 'ja');
});

test('Inhaltsfilter ist nur eine Angabe: unbekannt bleibt unbekannt', () => {
    const l = liste();
    assert.equal(l.find((e) => e.id === 'gemma4-e4b').inhaltsfilter, 'unbekannt');
    const r = filtern(l, { ...FILTER_LEER(), inhaltsfilter: 'nein', unbekanntZeigen: false }, kd);
    assert.deepEqual(ids(r), []);
});

test('Empfehlung: geprüfte Liste entscheidet, höchstens 5, mit „warum“ und Herkunft', () => {
    const l = liste();
    const f = { ...FILTER_LEER(), anwendungen: ['rollenspiel'], unbekanntZeigen: true };
    const r = empfehlung(filtern(l, f, kd).treffer, f, {}, kd);
    assert.equal(r.belastbar, true);
    assert.ok(r.items.length <= 5 && r.items.length >= 1);
    for (const it of r.items) { assert.ok(it.e.geprueft); assert.ok(it.warum.some((w) => w.k === 'geprueft' && w.quelle)); }
});

test('ohne belastbare Datenbasis: keine Rangfolge erfunden, nicht nach Preis, sondern nach Neuheit/Kontext/Fähigkeiten und so gekennzeichnet', () => {
    const l = liste();
    const f = { ...FILTER_LEER(), anwendungen: ['kreativ'] };
    const r = empfehlung(filtern(l, f, kd).treffer, f, {}, kd);
    assert.equal(r.belastbar, false); assert.equal(r.grund, 'keineDaten');
    assert.equal(r.sortierung, 'staerke'); assert.ok(r.items.every((i) => i.warum[0].k === 'staerke'));
    const f2 = FILTER_LEER();
    assert.equal(empfehlung(filtern(l, f2, kd).treffer, f2, {}, kd).grund, 'keineAufgabe');
});

test('Bildmodelle sind keine Textmodelle: kein Vorschlag für Lyrik', () => {
    const l = liste();
    const f = { ...FILTER_LEER(), anwendungen: ['kreativ'] };
    const r = empfehlung(filtern(l, f, kd).treffer, f, {}, kd);
    assert.ok(r.items.every((i) => !['flux', 'y/bild'].includes(i.e.id) || i.e.id === 'y/bild'));
    assert.ok(!r.items.some((i) => i.e.id === 'flux'));
    assert.equal(l.find((e) => e.id === 'flux').kann.text, 'nein');
});

test('Vorschläge nach Merkmalen: höchstens 2 je Vermittler, höchstens 5', () => {
    const l = liste();
    const f = { ...FILTER_LEER(), anwendungen: ['kreativ'] };
    const r = empfehlung(filtern(l, f, kd).treffer, f, {}, kd);
    assert.equal(r.belastbar, false);
    assert.ok(r.items.length <= 5);
    const je = {}; r.items.forEach((i) => { je[i.e.v] = (je[i.e.v] || 0) + 1; });
    for (const v of Object.keys(je)) assert.ok(je[v] <= 2, v);
});

// Anreicherung (Fremdquellen): Rangfolge eigene Bewertung > geprüfte Liste > Fremdquelle > Preis, jede Quelle benannt
const ENR = { version: 1, aliase: {}, modelle: {
    'vielschreiber': { eignung: { kreativ: { score: 82, quelle: 'EQ-Bench' }, rollenspiel: { score: 40, quelle: 'EQ-Bench' } }, zensur: { wert: 'offen', quelle: 'UGI', w10: 8 } },
    'sparfuchs': { eignung: { kreativ: { score: 60, quelle: 'OpenRouter Top' } }, zensur: { wert: 'streng', quelle: 'UGI', w10: 2 } },
    'teuer': { eignung: { kreativ: { score: 95, quelle: 'EQ-Bench' } } } } };
function mitEnr() {
    const mk = (id, preis) => anreichern(caps, kd, { v: 'openrouter', id, ctx: 32000, preis, in: ['text'], out: ['text'], denken: false }, { ...OR, model: id }, ENR);
    return [mk('a/vielschreiber', { in: 1, out: 3 }), mk('b/sparfuchs', { in: 0.1, out: 0.2 }), mk('c/teuer', { in: 9, out: 30 }), mk('d/unbekannt-modell', { in: 0.05, out: 0.1 })];
}
test('Empfehlung nach Eignung aus Fremdquellen statt nur nach Preis; die Quelle steht dabei', () => {
    const l = mitEnr(), f = { ...FILTER_LEER(), anwendungen: ['kreativ'], unbekanntZeigen: true };
    const r = empfehlung(filtern(l, f, kd).treffer, f, {}, kd);
    assert.equal(r.belastbar, true);
    assert.deepEqual(r.items.map((i) => i.e.id), ['c/teuer', 'a/vielschreiber', 'b/sparfuchs']);      // das billigste ohne Wert (d/…) kommt nicht vor
    assert.ok(r.items[0].warum.some((w) => w.k === 'eignung' && w.quelle === 'EQ-Bench' && w.score === 95));
    assert.ok(r.items[2].warum.some((w) => w.k === 'eignung' && w.quelle === 'OpenRouter Top'));
});
test('eigene Bewertung steht über Fremdquelle und geprüfter Liste', () => {
    const l = mitEnr(), f = { ...FILTER_LEER(), anwendungen: ['kreativ'], unbekanntZeigen: true };
    const r = empfehlung(filtern(l, f, kd).treffer, f, { 'openrouter|b/sparfuchs': { note: 5 } }, kd);
    assert.equal(r.items[0].e.id, 'b/sparfuchs'); assert.equal(r.items[0].warum[0].k, 'note');
});
test('ohne Wert aus Fremdquellen und ohne eigene Angabe fällt die Empfehlung auf den Preis zurück (nicht belastbar)', () => {
    const l = mitEnr(), f = { ...FILTER_LEER(), anwendungen: ['code'], unbekanntZeigen: true };
    const r = empfehlung(filtern(l, f, kd).treffer, f, {}, kd);
    assert.equal(r.belastbar, false); assert.equal(r.items[0].e.id, 'd/unbekannt-modell');
});
test('Alltag & günstig: Preis ist das Maß und wird als Quelle genannt', () => {
    const l = mitEnr(), f = { ...FILTER_LEER(), anwendungen: ['alltag'], unbekanntZeigen: true };
    const r = empfehlung(filtern(l, f, kd).treffer, f, {}, kd);
    assert.equal(r.belastbar, true); assert.equal(r.items[0].e.id, 'd/unbekannt-modell'); assert.ok(r.items[0].warum.some((w) => w.k === 'preis'));
});
test('Inhaltsfilter aus UGI vor Anbieterangabe; „Unzensiert / wenig Filter“ zeigt nur offene, unbekannte bleiben mit Hinweis', () => {
    const l = mitEnr();
    assert.deepEqual(l.map((e) => e.zensur.wert), ['offen', 'streng', 'unbekannt', 'unbekannt']);
    assert.equal(l[0].zensur.quelle, 'UGI 8/10');
    const f = { ...FILTER_LEER(), inhaltsfilter: 'offen', unbekanntZeigen: false };
    assert.deepEqual(ids(filtern(l, f, kd)), ['a/vielschreiber']);
    const g = { ...f, unbekanntZeigen: true };
    assert.deepEqual(ids(filtern(l, g, kd)), ['a/vielschreiber', 'c/teuer', 'd/unbekannt-modell']);
});
test('Anreicherung passt auch auf lokale Ollama-Tags (Slug-Regel), ohne Datei bleibt alles wie vorher', () => {
    const enr = { modelle: { 'gemma3-27b': { zensur: { wert: 'moderat', quelle: 'UGI', w10: 5 } } } };
    const e = anreichern(caps, kd, { v: 'ollama', id: 'gemma3:27b' }, { ...OLLAMA, model: 'gemma3:27b' }, enr);
    assert.equal(e.zensur.wert, 'moderat');
    const o = anreichern(caps, kd, { v: 'ollama', id: 'gemma3:27b' }, { ...OLLAMA, model: 'gemma3:27b' });
    assert.equal(o.zensur.wert, 'unbekannt'); assert.equal(o.enr, null);
});
test('Fähigkeiten sind Filter, keine Zwecke: JSON, Sprache, Einbettung, Bild lesen', () => {
    assert.deepEqual(kd.anwendungen.map((a) => a.id), ['rollenspiel', 'kreativ', 'alltag', 'code', 'denken', 'uebersetzen', 'lesen_lang', 'bild_erzeugen']);
    const l = liste(), f = { ...FILTER_LEER(), json: true, unbekanntZeigen: false };
    assert.ok(ids(filtern(l, f, kd)).includes('gemma4-e4b'));
});

test('Parameter-Hilfe: alle Parameter mit Zustand, Erklärung und Request-JSON-Feldern je Format', () => {
    const h = parameterHilfe(caps, kd, { ...OLLAMA, model: 'qwen2.5:3b' });
    assert.equal(h.format, 'ollama');
    const keys = h.zeilen.map((z) => z.key);
    for (const k of Object.keys(caps.parameters)) assert.ok(keys.includes(k), k);
    for (const z of h.zeilen) assert.ok(z.text && z.text.de && z.text.en, 'Erklärung für ' + z.key);
    assert.equal(h.zeilen.find((z) => z.key === 'num_thread').state, 'on');
    assert.ok(h.request.felder.some((f) => f.k === 'options' && f.wer === 'du'));
    assert.equal(parameterHilfe(caps, kd, { ...GOOGLE, model: 'models/gemini-2.5-flash' }).format, 'gemini');
    assert.equal(parameterHilfe(caps, kd, { ...OR, model: 'a/b' }).format, 'openai');
});

test('daten.json: alle Texte in EN und DE, jede Vermittlerzeile mit Quelle und Stand', () => {
    for (const [k, v] of Object.entries(kd.vermittler)) { assert.ok(v.quelle && v.stand, k); }
    for (const a of kd.anwendungen) { assert.ok(a.label.en && a.label.de, a.id); }
    for (const [k, v] of Object.entries(kd.requestJson.formate)) for (const f of v.felder) assert.ok(f.en && f.de && ['app', 'du'].includes(f.wer), k + ' ' + f.k);
    for (const g of kd.geprueft.eintraege) assert.ok(g.quelle && g.stand && g.art, g.match);
});

test('Fachgebiet: nur Modelle aus der Fachliste mit Quelle, Rest bekannt-aber-fehlend', () => {
    const l = liste();
    l.push(anreichern(caps, kd, { v: 'ollama', id: 'qwen2.5-coder:7b' }, { ...OLLAMA, model: 'qwen2.5-coder:7b' }));
    l.push(anreichern(caps, kd, { v: 'ollama', id: 'medgemma:4b' }, { ...OLLAMA, model: 'medgemma:4b' }));
    const f = { ...FILTER_LEER(), fach: 'code' };
    const r = filtern(l, f, kd);
    assert.deepEqual(r.treffer.map((t) => t.e.id), ['qwen2.5-coder:7b']);
    const emp = empfehlung(r.treffer, f, {}, kd);
    assert.equal(emp.fach, true);
    assert.ok(emp.items[0].warum[0].k === 'fach' && emp.items[0].warum[0].eintrag.quelle);
    const bek = fachBekannt(kd, 'code', l).map((g) => g.name);
    assert.ok(bek.some((n) => /Codestral/.test(n)) && !bek.some((n) => /Qwen2\.5-Coder/.test(n)));
    assert.deepEqual(filtern(l, { ...FILTER_LEER(), fach: 'recht' }, kd).treffer, []);
    assert.ok(fachBekannt(kd, 'recht', l).length >= 1);
});

test('Fachdaten: jedes Fachgebiet mit Hinweis EN/DE, jeder Eintrag mit Quelle, Stand und Beschreibung EN/DE', () => {
    const ids = kd.fachgebiete.map((g) => g.id);
    for (const g of kd.fachgebiete) { assert.ok(g.label.en && g.label.de && g.hinweis.en && g.hinweis.de && g.quelle && g.stand, g.id); }
    for (const e of kd.fachmodelle.eintraege) { assert.ok(ids.includes(e.fach), e.name); assert.ok(e.quelle && e.stand && e.art.en && e.art.de && e.bezug.en && e.bezug.de, e.name); }
    assert.ok(kd.fachgebiete.find((g) => g.id === 'medizin').hinweis.de.includes('Keine medizinische Beratung'));
});

test('Empfehlung nach Eignung: das teurere Modell mit Eignung schlägt das billige ohne; ohne Daten entscheidet nicht der Preis', () => {
    const l = mitEnr(), f = { ...FILTER_LEER(), anwendungen: ['rollenspiel'], unbekanntZeigen: true };
    const t = filtern(l, f, kd).treffer;
    const ohne = empfehlung(t, f, {}, kd);   // rollenspiel: nur a/vielschreiber hat einen Wert (40) -> belegt
    assert.equal(ohne.items[0].e.id, 'a/vielschreiber');
    const f2 = { ...FILTER_LEER(), anwendungen: ['code'], unbekanntZeigen: true };
    const r = empfehlung(filtern(l, f2, kd).treffer, f2, {}, kd);
    assert.equal(r.sortierung, 'staerke');   // c/teuer, a/…, b/…, d/… haben gleiche Kontextgröße und Fähigkeiten: erst dann entscheidet der Preis
    const mitKontext = l.map((e) => (e.id === 'c/teuer' ? { ...e, ctx: 1000000 } : e));
    assert.equal(empfehlung(filtern(mitKontext, f2, kd).treffer, f2, {}, kd).items[0].e.id, 'c/teuer');
});

test('Sortierung nach Preis: eigene Note zuerst, dann aufsteigend nach Preis; Standard bleibt Eignung', () => {
    const l = mitEnr(), f = { ...FILTER_LEER(), anwendungen: ['kreativ'], unbekanntZeigen: true }, t = filtern(l, f, kd).treffer;
    assert.equal(empfehlung(t, f, {}, kd).items[0].e.id, 'c/teuer');
    const p = empfehlung(t, f, {}, kd, { sortierung: 'preis' });
    assert.deepEqual(p.items.map((i) => i.e.id), ['d/unbekannt-modell', 'b/sparfuchs', 'a/vielschreiber', 'c/teuer']);
    assert.equal(p.sortierung, 'preis');
    const n = empfehlung(t, f, { 'openrouter|c/teuer': { note: 5 } }, kd, { sortierung: 'preis' });
    assert.equal(n.items[0].e.id, 'c/teuer');
});
