import test from 'node:test';
import assert from 'node:assert/strict';
import { baueAnfrage, liesAntwort, klassenListe, neuerLauf, naechste, fortschritt, auswertung, csv, markdown, jsonText, zeilen, schaetzeLauf, KEINE } from '../../tools/studio/mod/stapel.js';

test('Klassenliste: getrimmt, ohne Doppelte, ohne „none“', () => {
    assert.deepEqual(klassenListe('Cat, dog ; cat\nCar, none'), ['Cat', 'dog', 'Car']);
});
test('Anfrage nennt keine Personenerkennung und trägt ein Schema', () => {
    const a = baueAnfrage('classify', { klassen: ['car', 'bike'] }, 'en');
    assert.match(a.system, /Never identify/);
    assert.deepEqual(a.schema.properties.klasse.enum, ['car', 'bike', KEINE]);
    assert.match(baueAnfrage('count', { was: 'cars' }, 'de').prompt, /cars/);
});
test('Antworten werden gelesen und vom Code geprüft', () => {
    assert.equal(liesAntwort('classify', '{"klasse":"CAR"}', { klassen: ['car'] }).wert, 'car');
    assert.equal(liesAntwort('classify', '{"klasse":"truck"}', { klassen: ['car'] }).wert, KEINE);
    assert.deepEqual(liesAntwort('keywords', 'Hier: {"schlagwoerter":["Rot","rot","Auto"]}').wert, ['rot', 'auto']);
    assert.equal(liesAntwort('count', '{"objekte":["a","b","c"]}').wert, 3);
    assert.equal(liesAntwort('text', '{"text":" Hallo "}').wert, 'Hallo');
    assert.throws(() => liesAntwort('describe', 'kein json'), /parse/);
});
function lauf() {
    const l = neuerLauf({ id: 'l1', aufgabe: 'classify', params: { klassen: ['car'] }, engine: 'litert', modell: 'm', ids: ['a', 'b', 'c', 'd'], ts: 0 });
    l.ergebnisse.a = { wert: 'car' }; l.ergebnisse.b = { wert: 'car' }; l.ergebnisse.c = { wert: KEINE }; l.ergebnisse.d = { fehler: 'timeout' };
    return l;
}
test('Fortsetzen: nur Fotos ohne Ergebnis; Fortschritt zählt der Code', () => {
    const l = lauf(); delete l.ergebnisse.d;
    assert.deepEqual(naechste(l), ['d']);
    l.ergebnisse.d = { fehler: 'x' };
    assert.deepEqual(naechste(l), []);
    assert.deepEqual(fortschritt(l), { fertig: 3, fehler: 1, gesamt: 4 });
});
test('Auswertung zählt und sortiert der Code', () => {
    assert.deepEqual(auswertung(lauf()), [{ label: 'car', wert: 2 }, { label: KEINE, wert: 1 }]);
    const k = neuerLauf({ id: 'k', aufgabe: 'count', engine: 'e', modell: 'm', ids: ['a', 'b'] });
    k.ergebnisse.a = { wert: 3 }; k.ergebnisse.b = { wert: 0 };
    assert.deepEqual(auswertung(k), [{ label: 'sum', wert: 3 }, { label: 'photos', wert: 1 }]);
});
test('Exporte: CSV mit Anführungszeichen, Markdown mit Escape, JSON', () => {
    const l = neuerLauf({ id: 'x', aufgabe: 'describe', engine: 'e', modell: 'm', ids: ['a', 'b'], ts: 0 });
    l.ergebnisse.a = { wert: 'Ein "Hund", rennt' }; l.ergebnisse.b = { fehler: 'timeout' };
    const n = { a: 'a|1.jpg', b: 'b.jpg' };
    assert.equal(csv(l, n), 'file,result,error\r\na|1.jpg,"Ein ""Hund"", rennt",\r\nb.jpg,,timeout\r\n');
    assert.match(markdown(l, n), /a\\\|1\.jpg/);
    const j = JSON.parse(jsonText(l, n));
    assert.equal(j.ergebnisse[0].ergebnis, 'Ein "Hund", rennt'); assert.equal(j.ergebnisse[1].fehler, 'timeout');
    assert.equal(zeilen(l, n)[1].fehler, 'timeout');
});
test('Preisvorschau nur aus Preisdaten', () => {
    const d = { mediaPrices: { items: [{ id: 'gem-vis', kind: 'vision_read', usd: { in: 0.3, out: 2.5 } }] } };
    const e = schaetzeLauf(d, 'google', 'gem-vis', null, { anzahl: 10 });
    assert.ok(e.usd > 0 && Math.abs(e.usd - e.je * 10) < 1e-12);
    assert.equal(schaetzeLauf(d, 'google', 'unbekannt', null, { anzahl: 10 }).usd, null);
});
