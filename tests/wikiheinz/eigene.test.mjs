import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../../lib/wissen/eigene.js';
import { neuerSpeicher } from '../../lib/wissen/speicher.js';

const Q = 'mein-wiki';
test('verweise und tags: Alias, Doppelte, Überschrift ist kein Schlagwort', () => {
    assert.deepEqual(W.verweise('Siehe [[Platon]] und [[Platon|er]] sowie [[Aristoteles]].'), ['Platon', 'Aristoteles']);
    assert.deepEqual(W.tags('# Titel\n## Unter\nText #Antike und (#Dialog) #antike'), ['antike', 'dialog']);
});
test('speichere, haengeAn, Umbenennen, Rückverweise, Löschen', async () => {
    const sp = neuerSpeicher();
    await W.speichere(sp, Q, { titel: 'Platon', text: 'Schüler von [[Sokrates]] #antike' }, '2026-11-25');
    await W.speichere(sp, Q, { titel: 'Sokrates', text: 'Lehrer.' }, '2026-11-25');
    assert.deepEqual((await W.rueckverweise(sp, Q, 'sokrates')).map(e => e.t), ['Platon']);
    const a = await W.haengeAn(sp, Q, 'Sokrates', 'Mehr dazu.', { buch: 'B' }, '2026-11-26');
    assert.equal(a.x, 'Lehrer.\n\nMehr dazu.'); assert.equal(a.e, '2026-11-25'); assert.equal(a.g, '2026-11-26'); assert.equal(a.h.buch, 'B');
    const neu = await W.haengeAn(sp, Q, 'Neu', 'Erster Text', null, '2026-11-26'); assert.equal(neu.x, 'Erster Text');
    await W.speichere(sp, Q, { titel: 'sokrates', text: 'Klein.' }, 'x'); assert.equal((await W.seiten(sp, Q)).filter(e => e.k === 'sokrates').length, 1);
    assert.equal(await W.loescheSeite(sp, Q, 'Platon'), true); assert.equal(await W.loescheSeite(sp, Q, 'Platon'), false);
    await assert.rejects(() => W.speichere(sp, Q, { titel: ' ', text: 'x' }), /Titel/);
});
test('zitatBlock: Zitat, Autor, Buch, Kapitel', () => {
    assert.equal(W.zitatBlock({ zitat: 'Ich weiß, dass ich nichts weiß.\nZweite Zeile', autor: 'Platon', buch: 'Apologie', kapitel: '21d', am: '2026-11-25' }),
        '> Ich weiß, dass ich nichts weiß.\n> Zweite Zeile\n\n— Platon, *Apologie*, 21d (2026-11-25)');
    assert.equal(W.zitatBlock({}), '');
});
test('Export und Wiederherstellen: JSON verlustfrei, Dateien mit Kopf und eindeutigen Namen', async () => {
    const sp = neuerSpeicher(); await sp.quelleSetzen({ id: Q, name: 'Mein Wiki', art: 'eigen' });
    await W.speichere(sp, Q, { titel: 'A/B: Test', text: 'x [[C]] #t', herkunft: { buch: 'Buch' } }, '2026-11-25');
    await W.speichere(sp, Q, { titel: 'A_B: test', text: 'y' }, '2026-11-25');
    const json = await W.exportJSON(sp, Q), sp2 = neuerSpeicher(); assert.equal(await W.wiederherstellen(sp2, Q, json), 2);
    assert.equal((await sp2.hole(Q, 'a/b: test'))[0].h.buch, 'Buch'); assert.deepEqual((await sp2.hole(Q, 'a/b: test'))[0].links, ['C']);
    const d = await W.exportDateien(sp, Q); assert.equal(new Set(d.map(f => f.name.toLowerCase())).size, 2); assert.ok(d.every(f => !/[\/:]/.test(f.name)));
    assert.match(d[0].text, /^---\ntitel: /); await assert.rejects(() => W.wiederherstellen(sp2, Q, '{"a":1}'), /WikiHeinz/);
});

test('Typ, Gebiet, Kennzahlen und Medien: speichern, beim Überschreiben behalten, Export und Wiederherstellen', async () => {
    const sp = neuerSpeicher();
    await W.speichere(sp, Q, { titel: 'Zuheizer Umbau', text: 'Text', typ: 'anleitung', domaene: 'technik_kfz', kennzahlen: 'Spannung: 12 V\nohne', medien: [{ datei: 'ab-x.jpg', caption: 'Bild' }, { datei: '../boese.exe' }] }, 'd1');
    let e = (await W.seiten(sp, Q))[0];
    assert.equal(e.typ, 'anleitung'); assert.equal(e.domaene, 'technik_kfz'); assert.deepEqual(e.kennzahlen, [{ key: 'Spannung', val: '12 V', einheit: '' }]); assert.deepEqual(e.medien, [{ datei: 'ab-x.jpg', caption: 'Bild' }]);
    await W.haengeAn(sp, Q, 'Zuheizer Umbau', 'Mehr', null, 'd2');                       // Anhängen verliert nichts
    e = (await W.seiten(sp, Q))[0]; assert.equal(e.typ, 'anleitung'); assert.equal(e.kennzahlen.length, 1); assert.equal(e.medien.length, 1);
    await W.speichere(sp, Q, { titel: 'Nur Text', text: 'x', typ: 'quatsch', domaene: 'quatsch' }, 'd3');
    const n = (await W.seiten(sp, Q)).find(x => x.t === 'Nur Text'); assert.equal(n.typ, 'begriff'); assert.equal(n.domaene, '');
    const json = await W.exportJSON(sp, Q), sp2 = neuerSpeicher();
    assert.equal(await W.wiederherstellen(sp2, Q, json), 2);
    const r = (await W.seiten(sp2, Q)).find(x => x.t === 'Zuheizer Umbau'); assert.equal(r.typ, 'anleitung'); assert.equal(r.domaene, 'technik_kfz'); assert.equal(r.kennzahlen[0].key, 'Spannung'); assert.equal(r.medien[0].datei, 'ab-x.jpg');
    assert.match((await W.exportDateien(sp, Q)).find(d => d.name.startsWith('Zuheizer')).text, /typ: anleitung\ndomaene: technik_kfz/);
});

test('Rohtext bleibt an der Seite: speichern, anhängen, Export und Wiederherstellen', async () => {
    const sp = neuerSpeicher();
    await W.speichere(sp, Q, { titel: 'Aus Rohtext', text: 'x', roh: 'Originaltext der Webseite' }, 'd1');
    await W.haengeAn(sp, Q, 'Aus Rohtext', 'mehr', null, 'd2');
    assert.equal((await W.seiten(sp, Q))[0].roh, 'Originaltext der Webseite');
    const sp2 = neuerSpeicher(); await W.wiederherstellen(sp2, Q, await W.exportJSON(sp, Q));
    assert.equal((await W.seiten(sp2, Q))[0].roh, 'Originaltext der Webseite');
});

test('Module: Text entsteht aus den Modulen, Export/Wiederherstellen, Textbearbeitung leert sie', async () => {
    const sp = neuerSpeicher(), mod = [{ id: 'a', t: 'warnung', titel: 'Sicherheitshinweis', text: 'Heiß' }, { id: 'b', t: 'schritt', titel: 'Start', text: 'Drücken' }, { id: 'c', t: 'kaputt', text: 'x' }];
    const e = await W.speichere(sp, Q, { titel: 'Mit Modulen', module: mod }, 'd1');
    assert.equal(e.module.length, 2); assert.match(e.x, /\*\*Sicherheitshinweis:\*\* Heiß/); assert.match(e.x, /### Schritt 1 – Start/);
    const sp2 = neuerSpeicher(); await W.wiederherstellen(sp2, Q, await W.exportJSON(sp, Q));
    assert.equal((await W.seiten(sp2, Q))[0].module.length, 2);
    const e2 = await W.speichere(sp, Q, { titel: 'Mit Modulen', text: 'frei' }, 'd2'); assert.deepEqual(e2.module, []);
});

test('Handbuch-Wiki (docs/meinwiki/heinz-handbuch.json) lässt sich wiederherstellen, Seiten tragen gültige Module', async () => {
    const { readFileSync } = await import('node:fs'), json = readFileSync(new URL('../../docs/meinwiki/heinz-handbuch.json', import.meta.url), 'utf8');
    const sp = neuerSpeicher(), n = await W.wiederherstellen(sp, Q, json), s = await W.seiten(sp, Q);
    assert.ok(n >= 40); assert.equal(s.length, n);
    const a = s.filter(x => x.typ === 'anleitung'); assert.ok(a.length > 20);
    for (const x of s) { assert.ok(x.module.length >= 2, x.t); assert.ok(x.x.length > 100, x.t); }
    assert.ok(a.every(x => x.module.some(m => m.t === 'schritt')), 'jede Anleitung hat Schrittmodule');
    assert.ok(s.every(x => x.h && x.h.sammlung === 'Heinz Handbuch'), 'alle Seiten gehören zur Sammlung');
    const start = s.find(x => x.t === 'Heinz Handbuch – Inhalt'); assert.ok(start && start.links.length === n - 1, 'Startseite verlinkt jedes Kapitel');
    assert.ok(s.filter(x => x !== start).every(x => x.links.includes('Heinz Handbuch – Inhalt')), 'jedes Kapitel führt zurück zum Inhalt');
});

test('Handbuch als eigene Quelle: schreibgeschützt, gegliedert, ersetzbar, Mein Wiki bleibt unberührt', async () => {
    const { readFileSync } = await import('node:fs'), json = readFileSync(new URL('../../docs/meinwiki/heinz-handbuch.json', import.meta.url), 'utf8');
    const sp = neuerSpeicher(); await W.speichere(sp, Q, { titel: 'Meine Notiz', text: 'x' }, '2026-12-02');
    const r = await W.importiereBuch(sp, json);
    assert.equal(r.quelle.id, 'heinz-handbuch'); assert.equal(r.quelle.art, 'buch'); assert.ok(r.n >= 40); assert.equal(r.ersetzt, false);
    assert.equal((await sp.alle('heinz-handbuch')).length, r.n);
    assert.equal((await W.seiten(sp, Q)).length, 1, 'Mein Wiki bekommt nichts');
    const r2 = await W.importiereBuch(sp, json); assert.equal(r2.ersetzt, true); assert.equal((await sp.alle('heinz-handbuch')).length, r.n, 'zweiter Import ersetzt statt zu verdoppeln');
    await sp.quelleLoeschen('heinz-handbuch'); assert.equal((await sp.alle('heinz-handbuch')).length, 0); assert.equal((await W.seiten(sp, Q)).length, 1);
    const ex = await W.importiereBuch(sp, '{"format":"wikiheinz-1","quelle":{"id":"mein-wiki","name":"Mein Wiki"},"seiten":[{"titel":"A","text":"x"}]}', 'heinz-handbuch.json');
    assert.equal(ex.quelle.id, 'heinz-handbuch'); assert.equal(ex.quelle.name, 'Heinz Handbuch'); assert.equal((await W.seiten(sp, Q)).length, 1, 'ein Mein-Wiki-Export landet als eigene Quelle, nicht in Mein Wiki');
    await assert.rejects(() => W.importiereBuch(sp, 'kein json'), /nicht lesbar/);
});

test('Buch mit Seiten: seite, kapitel und fester Schlüssel bleiben erhalten, leere Seiten auch, praefix liest in Reihenfolge', async () => {
    const sp = neuerSpeicher();
    const json = JSON.stringify({ format: 'wikiheinz-1', quelle: { id: 'lehrbuch', name: 'Lehrbuch' }, seiten: [
        { titel: '3 Mechanik', k: 'S0042', seite: 42, kapitel: '3 Mechanik', text: 'Kraft ist Masse mal Beschleunigung.' },
        { k: 'S0043', seite: 43, text: '' },
        { titel: '3 Mechanik', k: 'S0044', seite: 44, kapitel: '3 Mechanik', text: 'Impuls.' },
        { titel: 'Normale Seite', text: 'ohne Seitenzahl' }] });
    const r = await W.importiereBuch(sp, json, 'lehrbuch.json');
    assert.equal(r.n, 4);
    const l = await sp.praefix('lehrbuch', 's00', 10);
    assert.deepEqual(l.map(e => [e.k, e.seite]), [['s0042', 42], ['s0043', 43], ['s0044', 44]]);
    assert.equal(l[0].kapitel, '3 Mechanik'); assert.equal(l[1].t, 'Seite 43'); assert.equal(l[1].x, ''); assert.equal(l[2].t, '3 Mechanik');
    assert.equal((await sp.hole('lehrbuch', 'normale seite'))[0].seite, undefined);
});

test('PDF-Buch: eine Seite je Eintrag, feste Schlüssel, Scan-Seiten leer, erneutes Hinzufügen ersetzt', async () => {
    const sp = neuerSpeicher();
    const pdf = { titel: 'Physik Kompakt', seiten: 3, ohneText: 1, einheiten: [{ gruppe: 'x', abschnitt: 'Seite 1', text: 'Kraft ist Masse mal Beschleunigung.', ref: { seite: 1 } }, { gruppe: 'x', abschnitt: 'Seite 3', text: 'Impuls bleibt erhalten.', ref: { seite: 3 } }] };
    const r = await W.speicherePdfBuch(sp, pdf, 'physik_kompakt.pdf');
    assert.equal(r.n, 3); assert.equal(r.ohneText, 1); assert.equal(r.ersetzt, false); assert.equal(r.quelle.art, 'buch'); assert.equal(r.quelle.name, 'Physik Kompakt');
    const l = await sp.praefix(r.quelle.id, 's00', 10);
    assert.deepEqual(l.map(e => [e.k, e.seite, e.t, e.x === '']), [['s0001', 1, 'Seite 1', false], ['s0002', 2, 'Seite 2', true], ['s0003', 3, 'Seite 3', false]]);
    assert.equal((await W.speicherePdfBuch(sp, pdf, 'physik_kompakt.pdf')).ersetzt, true);
    assert.equal((await sp.alle(r.quelle.id)).length, 3);
    await assert.rejects(() => W.speicherePdfBuch(sp, { seiten: 0 }, 'x.pdf'));
});
