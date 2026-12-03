import test from 'node:test';
import assert from 'node:assert/strict';
import { HeinzWissen } from '../../lib/wissen/index.js';
import { neuerSpeicher } from '../../lib/wissen/speicher.js';
import { neueQuelle, ART } from '../../lib/wissen/quelle.js';
import { keyOf, woerter } from '../../lib/wissen/schluessel.js';

const e = (t, x, v = '') => ({ k: keyOf(t), t, x, v });
const ARTIKEL = { titel: 'Grünten', intro: 'Der Grünten ist ein Berg im Allgäu.', infobox: [['Höhe', '1738 m'], ['Gebirge', 'Allgäuer Voralpen']], abschnitte: [{ h: 'Geschichte', text: 'Auf dem Grünten wurde Erz abgebaut.' }], zeichen: 120 };
function holenMit(zimDa, log) {
    return async (u) => {
        if (log) log.push(u);
        if (u === '/api/wiki/status') return { status: 200, json: zimDa ? { available: true, datei: 'test.zim', eintraege: 2 } : { available: false } };
        const m = /titel=([^&]+)/.exec(u), t = m ? decodeURIComponent(m[1]) : '';
        return zimDa && t === 'Grünten' ? { status: 200, json: ARTIKEL } : { status: 404, json: null };
    };
}
async function aufbau(zimDa = false, log = null, mitDaten = true) {
    const sp = neuerSpeicher();
    if (mitDaten) {
        await sp.quelleSetzen(neueQuelle({ id: 'wikipedia-de', name: 'Wikipedia (de, offline)', wikipedia: true, lizenz: 'CC BY-SA 4.0', stand: '2026-10', anzahl: 3 }));
        await sp.add('wikipedia-de', [e('Grünten', 'Der Grünten ist ein Berg.'), e('Sokrates', 'Sokrates war ein antiker Philosoph aus Athen.'), e('Köln', 'Köln ist eine Stadt am Rhein.')]);
    }
    HeinzWissen.konfiguriere({ speicher: sp, holen: holenMit(zimDa, log), postfach: null });
    return sp;
}

test('ohne Quelle: Zustand statt Fehler, kein Modellaufruf, kein Netz', async () => {
    const log = []; await aufbau(false, log, false);
    let gesendet = 0; const senden = async () => { gesendet++; return ''; };
    assert.equal((await HeinzWissen.zustand()).weg, 'keine');
    for (const r of [await HeinzWissen.suche('Sokrates'), await HeinzWissen.kontext('Wer war Sokrates?', { senden }), await HeinzWissen.beantworte('Wer war Sokrates?', { senden })]) { assert.equal(r.zustand, 'keine-quelle'); assert.equal(r.weg, 'keine'); }
    assert.equal(gesendet, 0);
    assert.deepEqual(log, ['/api/wiki/status']);                                   // nur der Zustand der eigenen ZIM, nie die Artikel
});

test('quellen und zustand: bereit nur mit Einträgen, Weg Auszug ohne ZIM, voll mit ZIM', async () => {
    const sp = await aufbau(false);
    await sp.quelleSetzen(neueQuelle({ id: 'mein-wiki', name: 'Mein Wiki', art: ART.EIGEN }));
    const q = await HeinzWissen.quellen(); assert.equal(q.find(x => x.id === 'wikipedia-de').bereit, true); assert.equal(q.find(x => x.id === 'mein-wiki').bereit, false);
    assert.deepEqual(await HeinzWissen.zustand().then(z => [z.weg, z.zim]), ['auszug', false]);
    await aufbau(true); assert.deepEqual(await HeinzWissen.zustand().then(z => [z.weg, z.zim]), ['voll', true]);
});

test('suche: Treffer mit Quelle, Angabe, Link, Lizenz; Auszug ohne ZIM, voll mit ZIM', async () => {
    await aufbau(false);
    let r = await HeinzWissen.suche('Grünten'); assert.equal(r.zustand, 'ok'); assert.equal(r.weg, 'auszug');
    assert.equal(r.treffer[0].titel, 'Grünten'); assert.equal(r.treffer[0].voll, false); assert.equal(r.treffer[0].lizenz, 'CC BY-SA 4.0');
    assert.match(r.treffer[0].angabe, /Wikipedia \(de, offline\), „Grünten“, CC BY-SA 4.0, Stand 2026-10/); assert.match(r.treffer[0].link, /^https:\/\/de\.wikipedia\.org\/wiki\/Gr%C3%BCnten$/);
    await aufbau(true); r = await HeinzWissen.suche(['Grünten']); assert.equal(r.weg, 'voll'); assert.equal(r.treffer[0].voll, true); assert.match(r.treffer[0].auszug, /Allgäu/);
    assert.equal((await HeinzWissen.suche('Nirgendwo')).zustand, 'leer');
    assert.equal((await HeinzWissen.suche('Grünten', { voll: false })).weg, 'auszug');
});

test('kontext: Begriffe von der App, kein Modellaufruf bei Treffer; Rückfall auf das Modell nur ohne Treffer', async () => {
    await aufbau(false);
    let n = 0; const senden = async (a) => { n++; return a.art === 'begriffe' ? '{"begriffe":["Köln"]}' : 'x'; };
    let r = await HeinzWissen.kontext('Wie hoch ist der Grünten?', { senden });
    assert.equal(r.zustand, 'ok'); assert.equal(r.von, 'code'); assert.equal(r.rueckfall, false); assert.equal(n, 0); assert.match(r.text, /^\[1\] Grünten/); assert.equal(r.verwendet[0].lizenz, 'CC BY-SA 4.0');
    r = await HeinzWissen.kontext('What is Cologne like?', { senden });             // App findet nichts, das Modell übersetzt in den Titel
    assert.equal(r.zustand, 'ok'); assert.equal(r.von, 'modell'); assert.equal(r.rueckfall, true); assert.equal(n, 1); assert.equal(r.verwendet[0].titel, 'Köln');
    n = 0; r = await HeinzWissen.kontext('Quantenschaum Zeitkristall', { senden: async () => { n++; return '{"begriffe":["Zeitkristall"]}'; } });
    assert.equal(r.zustand, 'leer'); assert.equal(n, 1); assert.equal(r.text, '');
    r = await HeinzWissen.kontext('What is Cologne like?');                          // ohne senden kein Rückfall
    assert.equal(r.zustand, 'leer');
});

test('kontext: begriffeVom modell fragt das Modell zuerst; Auszüge aus der ZIM ergeben Weg voll', async () => {
    await aufbau(true);
    const arten = []; const senden = async (a) => { arten.push(a.art); return '{"begriffe":["Grünten"]}'; };
    const r = await HeinzWissen.kontext('Höhe vom Gruenten', { senden, begriffeVom: 'modell' });
    assert.deepEqual(arten, ['begriffe']); assert.equal(r.von, 'modell'); assert.equal(r.weg, 'voll'); assert.equal(r.verwendet[0].voll, true); assert.match(r.text, /Allgäu/);
});

test('beantworte: Antwort nur aus Auszügen mit Quellenangabe; „nicht gefunden“ bleibt Zustand leer', async () => {
    await aufbau(false);
    const r = await HeinzWissen.beantworte('Wer war Sokrates?', { senden: async (a) => a.art === 'begriffe' ? '{"begriffe":["Sokrates"]}' : 'Ein Philosoph aus Athen [1].', sprache: 'de' });
    assert.equal(r.zustand, 'ok'); assert.equal(r.antwort, 'Ein Philosoph aus Athen [1].'); assert.equal(r.quellen[0].zitiert, true); assert.equal(r.quellen[0].lizenz, 'CC BY-SA 4.0'); assert.match(r.quellen[0].angabe, /Stand 2026-10/);
    const n = await HeinzWissen.beantworte('Wer war Sokrates?', { senden: async (a) => a.art === 'begriffe' ? '{"begriffe":["Sokrates"]}' : 'NOT_FOUND' });
    assert.equal(n.zustand, 'leer'); assert.equal(n.status, 'nichtGefunden'); assert.deepEqual(n.quellen, []);
});

test('wert: Infobox-Feld ohne Modell; Zustände keine-zim, leer, kein-feld; Namensvettern melden genau=false', async () => {
    await aufbau(false); assert.equal((await HeinzWissen.wert('Grünten', 'Höhe')).zustand, 'keine-zim');
    await aufbau(true);
    let r = await HeinzWissen.wert('Grünten', 'Höhe'); assert.equal(r.zustand, 'ok'); assert.equal(r.wert, '1738 m'); assert.equal(r.genau, true); assert.match(r.angabe || r.quelle, /Grünten/); assert.match(r.link, /wikipedia\.org/);
    assert.equal((await HeinzWissen.wert('Grünten', 'hohe')).wert, '1738 m');       // gefaltet: Höhe = hohe
    assert.equal((await HeinzWissen.wert('Grünten', 'Einwohner')).zustand, 'kein-feld');
    assert.equal((await HeinzWissen.wert('Nirgendwo', 'Höhe')).zustand, 'leer');
});

test('merke: ohne Postfach Zustand kein-postfach, mit Postfach wird abgelegt (nie direkt ins Wiki)', async () => {
    const sp = await aufbau(false);
    assert.equal((await HeinzWissen.merke({ titel: 'T', text: 'x' })).zustand, 'kein-postfach');
    const gelegt = []; HeinzWissen.konfiguriere({ postfach: { legen: async (an, art, daten) => { gelegt.push([an, art, daten]); } } });
    assert.equal((await HeinzWissen.merke({ titel: 'T', text: 'x', tags: ['a'] })).zustand, 'abgelegt');
    assert.deepEqual(gelegt[0].slice(0, 2), ['wikiheinz', 'merke']); assert.equal(gelegt[0][2].titel, 'T');
    assert.equal((await sp.quellen()).some(q => q.art === 'eigen'), false);
});

test('suche: Titel mit reinem Zahlenzusatz (Postleitzahl, Nummer) kommen hinter Titel mit Wortzusatz, der genaue Treffer bleibt vorn', async () => {
    const sp = await aufbau(false, null, false);
    await sp.quelleSetzen(neueQuelle({ id: 'wikipedia-de', name: 'Wikipedia (de, offline)', wikipedia: true, lizenz: 'CC BY-SA 4.0', stand: '2026-10', anzahl: 5 }));
    await sp.add('wikipedia-de', [e('Köln', 'Stadt.'), e('Köln 75', 'Album.'), e('Köln 50667', 'Postleitzahl.'), e('Köln-Deutz', 'Stadtteil.'), e('Kölner Dom', 'Kirche.')]);
    const r = await HeinzWissen.suche('Köln', { max: 5 });
    assert.deepEqual(r.treffer.map(t => t.titel), ['Köln', 'Köln-Deutz', 'Kölner Dom', 'Köln 75', 'Köln 50667']);
});

test('woerter: Stoppwörter mit Umlaut und ß greifen (über, weißt), Nachfrage-Floskeln („Das ist falsch“) ergeben keine Suchwörter', () => {
    assert.deepEqual(woerter('Was weißt du über Kempten?'), ['kempten']);
    assert.deepEqual(woerter('Das ist falsch'), []);
});

test('suchbegriffe: genaue Titeltreffer vor Vorsilbentreffern anderer Begriffe; Vorsilbentreffer nur von Begriffen mit genauem Treffer', async () => {
    const sp = await aufbau(false, null, false);
    await sp.quelleSetzen(neueQuelle({ id: 'wikipedia-de', name: 'Wikipedia (de, offline)', wikipedia: true, lizenz: 'CC BY-SA 4.0', stand: '2026-10', anzahl: 5 }));
    await sp.add('wikipedia-de', [e('Weißtafel', 'Tafel.'), e('Weißtanne', 'Baum.'), e('Kempten', 'Stadt im Allgäu.'), e('Kempten-Ost', 'Stadtteil.')]);
    let r = await HeinzWissen.kontext('weißta kempten', { begriffeVom: 'app' });
    assert.deepEqual(r.verwendet.map(v => v.titel), ['Kempten', 'Kempten-Ost'], 'Weißtafel und Weißtanne gehören zu einem Begriff ohne genauen Treffer');
    r = await HeinzWissen.kontext('weißta', { begriffeVom: 'app' });
    assert.ok(r.verwendet.length >= 1 && r.verwendet.every(v => v.titel.startsWith('Weiß')), 'ohne genauen Treffer bleibt es bei der Vorsilbensuche');
});

test('kleine Quelle (T4-Wiki): Volltext findet „Vorwahluhr“ im Titel-Inneren und bekommt in Fragen einen Platz neben genauen Wikipedia-Treffern', async () => {
    const sp = await aufbau(false);
    await sp.add('wikipedia-de', [e('VW T4', 'Der VW T4 ist ein Transporter.'), e('Standheizung', 'Eine Standheizung wärmt ein Fahrzeug.'), e('Programmierung', 'Programmierung ist das Erstellen von Programmen.')]);
    await sp.quelleSetzen(neueQuelle({ id: 't4-wiki', name: 'T4-Wiki', anzahl: 2 }));
    await sp.add('t4-wiki', [e('Schalter E111 (Vorwahluhr)', 'Funktion\nAls Vorwahluhr wird die programmierbare Heizungsschaltuhr der Standheizung im T4 bezeichnet.\nTaste drücken, Zeit einstellen und Heizdauer programmieren.\n' + 'Anderes. '.repeat(200)), e('Kabelbaum', 'Nichts davon.')]);
    const { suche: s0, volltextKlein } = await import('../../lib/wissen/suche.js');
    assert.equal((await s0(sp, 'Vorwahluhr', { quellen: ['t4-wiki'] })).length, 0, 'Titelsuche allein findet es nicht');
    assert.equal((await volltextKlein(sp, 'Vorwahluhr'))[0].titel, 'Schalter E111 (Vorwahluhr)');
    const frage = 'Wie kann ich in meinem VW T4 die Standheizung programmieren?';
    for (const mode of ['app', 'modell']) {
        const k = await HeinzWissen.kontext(frage, { senden: async () => '{"begriffe":["VW T4","Standheizung","Programmierung"]}', begriffeVom: mode });
        assert.ok(k.verwendet.some(q => q.q === 't4-wiki'), 'T4-Wiki vertreten (' + mode + ')');
        assert.ok(/programmieren/.test(k.verwendet.find(q => q.q === 't4-wiki').auszug), 'passender Absatz statt Seitenanfang');
    }
});

test('Volltext gewichtet seltene Wörter: „T4“ auf jeder Seite zählt kaum, der Jargon-Titel gewinnt', async () => {
    const sp = await aufbau(false);
    await sp.quelleSetzen(neueQuelle({ id: 't4-wiki', name: 'T4-Wiki', anzahl: 6 }));
    const fuell = (t) => e(t, 'Im T4 ist das VW T4 Thema. ' + t + ' beim T4.');
    await sp.add('t4-wiki', [fuell('Scheibenwischer'), fuell('Kühlmittel'), fuell('Bremsen'), fuell('Kabelbaum'), e('Vorwahluhr', 'VW T4: die Standheizung wird über die programmierbare Uhr gesteuert.'), e('Radio', 'VW T4 Radio mit Standheizung-Hinweis.')]);
    const { volltextFrage } = await import('../../lib/wissen/suche.js');
    const r = await volltextFrage(sp, woerter('Wie kann ich in meinem VW T4 die Standheizung programmieren?'), { quellen: ['t4-wiki'] });
    assert.equal(r[0].titel, 'Vorwahluhr');
});

test('Suche nach Bedeutung: embedQuelle liefert Einheiten, zusatzFuer bildet Treffer auf Seiten ab, sammle mischt sie ein (jede Quelle behält einen Platz)', async () => {
    const sp = await aufbau(false);
    await sp.quelleSetzen(neueQuelle({ id: 'lehrbuch', name: 'Lehrbuch', art: ART.BUCH, anzahl: 3, gelesen: 3 }));
    await sp.add('lehrbuch', [{ q: 'lehrbuch', k: 's0001', t: 'Seite 1', x: 'Einleitung.', v: '', seite: 1 }, { q: 'lehrbuch', k: 's0002', t: 'Seite 2', x: 'Ein Körper bleibt in Ruhe oder gleichförmiger Bewegung, solange keine Kraft wirkt.', v: '', seite: 2 }, { q: 'lehrbuch', k: 's0003', t: 'Seite 3', x: '', v: '', seite: 3 }]);
    const { embedQuelle, zusatzFuer, bedeutungMoeglich } = await import('../../lib/wissen/bedeutung.js');
    assert.equal(bedeutungMoeglich(await sp.quelle('wikipedia-de')), true, 'Testquelle ist klein');
    assert.equal(bedeutungMoeglich({ fertig: true, anzahl: 4638122 }), false, 'die echte Wikipedia nicht');
    const q = await embedQuelle(sp, 'lehrbuch');
    assert.deepEqual(q.einheiten.map(u => [u.abschnitt, u.ref && u.ref.seite]), [['Seite 1', 1], ['Seite 2', 2]], 'leere Seiten tragen nichts bei');
    assert.match(q.stand, /^3:/);
    const gefragt = [];
    const embed = { an: () => true, suche: async (qid, frage, o) => { gefragt.push([qid, o.stand]); return qid === 'lehrbuch' ? { zustand: 'bereit', treffer: [{ id: 's0002|Seite 2', abschnitt: 'Seite 2', ref: { seite: 2 }, punkte: 0.83 }, { id: 'gibtsnicht|X', punkte: 0.5 }] } : { zustand: 'kein-index', treffer: [] }; } };
    const z = await zusatzFuer(embed, sp)('Warum bewegt sich etwas ohne Antrieb weiter?');
    assert.equal(z.length, 1); assert.equal(z[0].q, 'lehrbuch'); assert.equal(z[0].seite, 2); assert.equal(z[0].titel, 'Seite 2'); assert.ok(gefragt.every(g => g[1]));
    assert.deepEqual(await zusatzFuer({ an: () => false, suche: async () => { throw new Error('nie'); } }, sp)('x'), [], 'ausgeschaltet: leer');
    HeinzWissen.konfiguriere({ speicher: sp, zusatz: zusatzFuer(embed, sp) });
    const k = await HeinzWissen.kontext('Wer war Sokrates?', { senden: async () => '{"begriffe":["Sokrates"]}', begriffeVom: 'modell' });
    assert.ok(k.verwendet.some(v => v.q === 'wikipedia-de' && v.titel === 'Sokrates'), 'Wortsuche bleibt');
    assert.ok(k.verwendet.some(v => v.q === 'lehrbuch'), 'Bedeutungstreffer kommt dazu');
    HeinzWissen.konfiguriere({ zusatz: null });
});
