import { test } from 'node:test';
import assert from 'node:assert/strict';
import { teile, hash } from '../../lib/embed/teilen.js';
import { normiere, kuerze, packe, Matrix } from '../../lib/embed/vektor.js';
import { schemaFuer } from '../../lib/embed/schema.js';
import { neuerSpeicher } from '../../lib/embed/speicher.js';
import { neuerEmbed } from '../../lib/embed/kern.js';
import { scheinAnbieter, handbuchQuelle } from './hilfsmittel.mjs';

const quelle = (extra = {}) => ({ id: 'q', stand: 's1', einheiten: [
    { gruppe: 'A1', abschnitt: 'Fotos', text: 'Ein Foto an den Chat anhängen mit der Büroklammer.' },
    { gruppe: 'A1', abschnitt: 'Sichern', text: 'Alle Daten sichern und auf ein neues Handy umziehen.' },
    { gruppe: 'B2', abschnitt: 'Wikipedia', text: 'Die Wikipedia offline auf das Handy laden und durchsuchen.' }
], teilen: { max: 60, min: 20 }, ...extra });

test('teile: gleiche Gruppe zusammenfassen bis max, andere Gruppe trennt, lange Texte teilen', () => {
    const s = teile([
        { gruppe: 'A', abschnitt: 'a', text: 'kurz eins' }, { gruppe: 'A', abschnitt: 'b', text: 'kurz zwei' }, { gruppe: 'B', abschnitt: 'c', text: 'anders' }
    ], { max: 200, min: 300 });
    assert.equal(s.length, 2);
    assert.equal(s[0].id, 'A'); assert.match(s[0].text, /kurz eins[\s\S]*b\nkurz zwei/); assert.equal(s[1].id, 'B');
    const lang = teile([{ gruppe: 'L', abschnitt: 'x', text: ('Satz eins ist hier. ').repeat(40) }], { max: 100, min: 50 });
    assert.ok(lang.length > 5); assert.ok(lang.every(x => x.text.length <= 100));
    assert.equal(teile([{ gruppe: 'L', abschnitt: 'x', text: '   ' }]).length, 0);
});
test('teile: Hash ist stabil und ändert sich mit dem Text; ref/refBis laufen mit', () => {
    const a = teile([{ gruppe: 'A', abschnitt: 's', text: 'Hallo Welt', ref: { seite: 1 } }, { gruppe: 'A', abschnitt: 's2', text: 'Zweiter', ref: { seite: 2 } }], { max: 500, min: 500 });
    const b = teile([{ gruppe: 'A', abschnitt: 's', text: 'Hallo Welt', ref: { seite: 1 } }], { max: 500, min: 500 });
    assert.equal(hash('x'), hash('x')); assert.notEqual(a[0].hash, b[0].hash);
    assert.deepEqual(a[0].ref, { seite: 1 }); assert.deepEqual(a[0].refBis, { seite: 2 });
});
test('vektor: normieren, kürzen, int8 und f32 ordnen gleich', () => {
    const v = normiere([3, 4]); assert.ok(Math.abs(v[0] - 0.6) < 1e-6);
    const k = kuerze([3, 4, 12], 2); assert.ok(Math.abs(Math.hypot(k[0], k[1]) - 1) < 1e-6);
    const roh = [[1, 0, 0.2], [0.9, 0.1, 0], [0, 1, 0], [0.1, 0.2, 1]].map(a => normiere(a)), f = normiere([1, 0.05, 0.1]);
    for (const form of ['f32', 'int8']) {
        const m = new Matrix(3, form, 4); roh.forEach(r => m.add(packe(r, form)));
        assert.deepEqual(m.suche(f, 4).map(x => x.i), [0, 1, 3, 2], form);
        assert.ok(Math.abs(m.suche(f, 1)[0].punkte - roh[0].reduce((s, x, i) => s + x * f[i], 0)) < 0.02);
    }
    assert.throws(() => new Matrix(3, 'f32', 1).add(new Float32Array(4).buffer), /Vektorlänge/);
});
test('schema: Vorsätze je Modell', () => {
    assert.equal(schemaFuer('embeddinggemma:latest').frage('x'), 'task: search result | query: x');
    assert.equal(schemaFuer('embeddinggemma:latest').dok('t', 'Titel'), 'title: Titel | text: t');
    assert.equal(schemaFuer('embeddinggemma-2:270m').dok(' t ', 'Titel'), 'task: search result | text: t');
    assert.equal(schemaFuer('embedding-gemma-v2.litertlm,gpu').frage('x'), 'task: search query | text: x');
    assert.notEqual(schemaFuer('embeddinggemma-2:270m').id, schemaFuer('embeddinggemma').id);
    assert.equal(schemaFuer('nomic-embed-text').frage('x'), 'search_query: x');
    assert.equal(schemaFuer('unbekannt').frage('x'), 'x');
});

test('kern: bauen, suchen, Fortschritt, Speicher freigeben', async () => {
    const an = scheinAnbieter(), E = neuerEmbed({ anbieter: an, speicher: neuerSpeicher(), stapel: 2 }), fort = [];
    assert.equal((await E.suche('q', 'Foto')).zustand, 'kein-index');
    const r = await E.baue(quelle(), { onFortschritt: (p) => fort.push(p.fertig) });
    assert.equal(r.zustand, 'bereit'); assert.deepEqual(fort, [2, 3]); assert.equal(an.frei, 1);
    const s = await E.suche('q', 'Foto an den Chat anhängen', { max: 2 });
    assert.equal(s.zustand, 'bereit'); assert.equal(s.treffer[0].id, 'A1'); assert.equal(s.treffer[0].abschnitt, 'Fotos'); assert.ok(s.treffer[0].punkte > 0.3);
    const st = await E.status('q'); assert.equal(st.zustand, 'bereit'); assert.equal(st.gesamt, 3); assert.equal(st.bytes, 3 * 64 * 4);
    // Dokument- und Fragetexte tragen den Vorsatz des Modells nicht (Schein-Modell = „ohne“), die Frage wird einzeln eingebettet
    assert.equal(an.aufrufe.at(-1).length, 1);
});
test('kern: Wiederaufnahme nach Abbruch und Änderung einzelner Stücke', async () => {
    const an = scheinAnbieter(), E = neuerEmbed({ anbieter: an, speicher: neuerSpeicher(), stapel: 1 }), ac = new AbortController();
    const r1 = await E.baue(quelle(), { onFortschritt: (p) => { if (p.fertig === 1) ac.abort(); }, abbruch: ac.signal });
    assert.equal(r1.zustand, 'abgebrochen'); assert.equal(r1.neu, 1);
    assert.equal((await E.suche('q', 'Foto')).zustand, 'aufbau');
    assert.equal((await E.status('q')).fertig, 1);
    an.aufrufe.length = 0;
    const r2 = await E.baue(quelle()); assert.equal(r2.neu, 2); assert.equal(an.aufrufe.flat().length, 2);   // nur die fehlenden
    an.aufrufe.length = 0;
    const q3 = quelle(); q3.einheiten[1].text = 'Datensicherung neu geschrieben, anderes Wort.'; q3.stand = 's2';
    const r3 = await E.baue(q3); assert.equal(r3.neu, 1); assert.equal(an.aufrufe.flat().length, 1);          // nur das geänderte Stück
    assert.equal((await E.suche('q', 'Wikipedia laden', { stand: 's2' })).treffer[0].id, 'B2');
    assert.equal((await E.suche('q', 'x', { stand: 's1' })).zustand, 'veraltet');
});
test('kern: Modellwechsel macht den Index ungültig und baut neu; Dimension kürzen; int8', async () => {
    const an = scheinAnbieter(), E = neuerEmbed({ anbieter: an, speicher: neuerSpeicher() });
    await E.baue(quelle());
    an.modellName = 'anderes-modell';
    assert.equal((await E.suche('q', 'Foto')).zustand, 'veraltet');
    const r = await E.baue(quelle(), { form: 'int8', dim: 32 }); assert.equal(r.neu, 3);
    const st = await E.status('q'); assert.equal(st.dim, 32); assert.equal(st.form, 'int8'); assert.equal(st.bytes, 3 * 32);
    assert.equal((await E.suche('q', 'Wikipedia offline laden')).treffer[0].id, 'B2');
});
test('kern: kein Modell, aus, Fehler der Engine – die Suche wirft nie', async () => {
    const an = scheinAnbieter(), E = neuerEmbed({ anbieter: an, speicher: neuerSpeicher(), an: () => !E.aus });
    await E.baue(quelle());
    an.modellName = '';
    const a = await E.suche('q', 'Foto'); assert.equal(a.zustand, 'kein-modell'); assert.equal(a.fehler.kind, 'modell');
    an.modellName = 'schein-embed'; an.embed = async () => { throw Object.assign(new Error('Netz'), { kind: 'netz' }); };
    const b = await E.suche('q', 'Foto'); assert.equal(b.zustand, 'fehler'); assert.equal(b.fehler.kind, 'netz');
    E.aus = true; assert.equal((await E.suche('q', 'Foto')).zustand, 'aus'); assert.equal((await E.status('q')).zustand, 'aus');
    await E.verwirf('q'); E.aus = false; assert.equal((await E.status('q')).zustand, 'kein-index');
});
test('kern: fuerQuelle ist der Anbieter für die Hilfe (zustand synchron, suche im Trefferformat)', async () => {
    const E = neuerEmbed({ anbieter: scheinAnbieter(), speicher: neuerSpeicher() }), a = E.fuerQuelle('q', { stand: 's1' });
    assert.equal(a.zustand(), 'unbekannt'); assert.equal(await a.pruefe(), 'kein-index');
    await E.baue(quelle());
    assert.equal(await a.pruefe(), 'bereit'); assert.equal(a.zustand(), 'bereit');
    const r = await a.suche('Wikipedia offline', { max: 1 });
    for (const k of ['id', 'abschnitt', 'punkte']) assert.ok(k in r.treffer[0], k);
    assert.equal(r.treffer[0].id, 'B2');
});
test('kern: Fehler beim Aufbau lässt den Index unvollständig und setzt fort', async () => {
    const an = scheinAnbieter(), E = neuerEmbed({ anbieter: an, speicher: neuerSpeicher(), stapel: 1 }), echt = an.embed; let n = 0;
    an.embed = async (t, o) => { if (++n === 2) throw Object.assign(new Error('Dienst'), { kind: 'dienst' }); return echt(t, o); };
    await assert.rejects(() => E.baue(quelle()), /Dienst/);
    assert.equal((await E.status('q')).zustand, 'aufbau'); assert.equal((await E.status('q')).fertig, 1);
    an.embed = echt; assert.equal((await E.baue(quelle())).neu, 2); assert.equal((await E.suche('q', 'Foto')).zustand, 'bereit');
});
test('Handbuch: Einheiten ergeben 150 bis 400 Stücke und lassen sich durchsuchen (Schein-Embedder, nur Mechanik)', async () => {
    const hb = handbuchQuelle(), an = scheinAnbieter({ dim: 256 }), E = neuerEmbed({ anbieter: an, speicher: neuerSpeicher(), stapel: 32 });
    const r = await E.baue(hb);
    assert.ok(r.neu >= 150 && r.neu <= 400, 'Stücke: ' + r.neu);
    const s = await E.suche('handbuch', 'Wikipedia aufs Handy laden', { max: 3 });
    assert.equal(s.zustand, 'bereit'); assert.equal(s.treffer.length, 3);
    assert.ok(s.treffer.every((t, i) => /^[A-C]\d+$/.test(t.id) && t.abschnitt && (i === 0 || s.treffer[i - 1].punkte >= t.punkte)));
});
