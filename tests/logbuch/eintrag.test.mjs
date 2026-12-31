import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../../tools/logbuch/mod/eintrag.js';

const ts = Date.UTC(2026, 11, 31, 11, 0);
const eintrag = (mehr) => E.normalisiere({ ts, titel: ' Alte  Halle ', ort: 'Werkstor', tags: '#Rost, Halle, rost', text: 'Tor <klemmt> & quietscht.\n\nZweiter Absatz.', ...mehr });

test('Normalisierung räumt Titel, Tags und Steuerzeichen auf', () => {
    const e = eintrag({ text: 'a\r\nb\u0000' });
    assert.equal(e.titel, 'Alte Halle');
    assert.deepEqual(e.tags, ['Rost', 'Halle']);
    assert.equal(e.text, 'a\nb');
    assert.ok(E.leer(E.normalisiere({})));
});
test('Filter nach Wort und Tag, neueste zuerst', () => {
    const l = [eintrag({ id: 'a' }), eintrag({ id: 'b', ts: ts + 1000, tags: 'x', text: 'Fluss' })];
    assert.deepEqual(E.filtere(l).map((e) => e.id), ['b', 'a']);
    assert.deepEqual(E.filtere(l, { q: 'klemmt' }).map((e) => e.id), ['a']);
    assert.deepEqual(E.filtere(l, { tag: 'x' }).map((e) => e.id), ['b']);
});
test('Markdown enthält Kopfdaten und kennzeichnet die Analyse', () => {
    const md = E.baueMarkdown([eintrag({ analyse: 'Rost am Tor.' })], { lang: 'de' });
    assert.match(md, /^# Alte Halle\n/);
    assert.match(md, /#Rost #Halle/);
    assert.match(md, /## KI-Analyse \(ungeprüft\)\n\nRost am Tor\./);
});
test('EPUB: mimetype zuerst und unkomprimiert, Aufbau, Maskierung, deterministisch', () => {
    const e = eintrag({ bilder: [{ name: 'tor.jpg', daten: new Uint8Array([255, 216, 255, 217]) }] });
    const a = E.baueEpub([e], { lang: 'de', zeit: ts }), b = E.baueEpub([e], { lang: 'de', zeit: ts });
    assert.deepEqual(a, b);
    const s = Buffer.from(a).toString('utf8');
    assert.equal(s.slice(30, 38), 'mimetype');
    assert.equal(s.slice(38, 58), 'application/epub+zip');
    for (const n of ['META-INF/container.xml', 'OEBPS/content.opf', 'OEBPS/nav.xhtml', 'OEBPS/k1.xhtml', 'OEBPS/img/e1-1.jpg']) assert.ok(s.includes(n), n);
    assert.ok(s.includes('Tor &lt;klemmt&gt; &amp; quietscht.'));
});
test('Postfach: nur Text, markierte Stelle als Zitat, leer gibt nichts', () => {
    const e = eintrag({ bilder: [{ name: 'tor.jpg', blob: 'BLOB' }], audio: { name: 'ton.m4a' } });
    const n = E.postfachNutzlast(e, { lang: 'de' });
    assert.deepEqual([n.an, n.art], ['wikiheinz', 'merke']);
    assert.deepEqual(Object.keys(n.daten).sort(), ['herkunft', 'tags', 'text', 'titel']);
    assert.ok(!JSON.stringify(n).includes('BLOB') && !JSON.stringify(n).includes('.jpg'));
    const z = E.postfachNutzlast(e, { auswahl: 'klemmt' });
    assert.deepEqual([z.art, z.daten.zitat, z.daten.text], ['zitat', 'klemmt', undefined]);
    assert.equal(E.postfachNutzlast({ titel: 'nur Titel' }), null);
});
test('Modellauftrag', () => {
    assert.match(E.bauePrompt({ text: 'x', bilder: 2, lang: 'de' })[1].content, /Beschreibe die Bilder[\s\S]*<<<\nx\n>>>/);
    assert.match(E.bauePrompt({ text: 'x' })[1].content, /Summarise/);
});
