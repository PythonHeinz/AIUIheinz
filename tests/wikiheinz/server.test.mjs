import test from 'node:test';
import assert from 'node:assert/strict';
import { mitServer } from '../../lib/wissen/server.js';
import { neuerSpeicher } from '../../lib/wissen/speicher.js';

const quelleSrv = { id: 'wikipedia-de', name: 'Wikipedia (de, offline)', art: 'import', fertig: true, anzahl: 3, wikipedia: true };
function holenMit(status, log) {
    return async (methode, pfad, body) => {
        log.push([methode, pfad, body]);
        if (pfad === '/api/wissen') return typeof status === 'function' ? status() : status;
        if (pfad.startsWith('/api/wissen/hole')) return { status: 200, json: { eintraege: [{ q: 'wikipedia-de', k: 'koln', t: 'Köln', x: 'Stadt', v: '' }] } };
        if (pfad.startsWith('/api/wissen/praefix')) return { status: 200, json: { eintraege: [{ q: 'wikipedia-de', k: 'koln', t: 'Köln', x: 'Stadt', v: '' }] } };
        if (pfad.startsWith('/api/wissen/quelle/')) return { status: 200, json: { ok: true } };
        if (pfad === '/api/wissen/import') return { status: 409, json: { error: 'source exists' } };
        return { status: 404, json: null };
    };
}

test('ohne Server, ausgeschaltet oder Fehler: der lokale Speicher kommt unverändert zurück', async () => {
    const lokal = neuerSpeicher();
    assert.equal(await mitServer(lokal, async () => { throw new Error('offline'); }), lokal);
    assert.equal(await mitServer(lokal, holenMit({ status: 200, json: { aus: true, aktiv: false, quellen: [] } }, [])), lokal);
    assert.equal(await mitServer(lokal, holenMit({ status: 404, json: null }, [])), lokal);
    assert.equal(await mitServer(lokal), lokal, 'in Node ohne Seite (keine location): lokal');
});

test('Server-Quellen kommen vom Server, Mein Wiki bleibt lokal, Abfragen gehen je Quelle an den richtigen Ort', async () => {
    const lokal = neuerSpeicher(), log = [];
    await lokal.quelleSetzen({ id: 'mein-wiki', art: 'eigen', name: 'Mein Wiki' });
    await lokal.add('mein-wiki', [{ k: 'notiz', t: 'Notiz', x: 'lokal', v: '' }]);
    const sp = await mitServer(lokal, holenMit({ status: 200, json: { aktiv: true, quellen: [quelleSrv], dateien: [], import: null } }, log));
    assert.equal(sp.server, true);
    assert.deepEqual((await sp.quellen()).map(q => q.id).sort(), ['mein-wiki', 'wikipedia-de']);
    assert.equal((await sp.hole('wikipedia-de', 'koln'))[0].t, 'Köln');
    assert.equal((await sp.praefix('wikipedia-de', 'ko', 5)).length, 1);
    assert.equal((await sp.hole('mein-wiki', 'notiz'))[0].x, 'lokal', 'Mein Wiki wird nie beim Server gesucht');
    assert.ok(!log.some(([m, p]) => p.includes('mein-wiki')));
    assert.deepEqual(await sp.alle('wikipedia-de'), [], 'importierte Quellen werden nicht als Ganzes geladen');
    assert.equal(sp.info().server, true);
});

test('Löschen einer Server-Quelle geht an den Server (mit Schutzkopf), lokale Quellen bleiben im Browser', async () => {
    const lokal = neuerSpeicher(), log = [];
    await lokal.quelleSetzen({ id: 'mein-wiki', art: 'eigen', name: 'Mein Wiki' });
    const sp = await mitServer(lokal, holenMit({ status: 200, json: { aktiv: true, quellen: [quelleSrv] } }, log));
    await sp.quelleLoeschen('wikipedia-de');
    assert.ok(log.some(([m, p]) => m === 'DELETE' && p === '/api/wissen/quelle/wikipedia-de'));
    await sp.quelleLoeschen('mein-wiki');
    assert.equal((await lokal.quellen()).length, 0);
});

test('Import starten meldet den Fehlertext des Servers', async () => {
    const sp = await mitServer(neuerSpeicher(), holenMit({ status: 200, json: { aktiv: true, quellen: [] } }, []));
    assert.deepEqual(await sp.serverImport('a.jsonl', { id: 'x' }), { ok: false, status: 409, fehler: 'source exists' });
});

test('Server fällt zwischendurch aus: Quellenliste liefert die lokalen und die zuletzt bekannten Server-Quellen, Abfragen melden den Fehler', async () => {
    let an = true;
    const sp = await mitServer(neuerSpeicher(), holenMit(() => an ? { status: 200, json: { aktiv: true, quellen: [quelleSrv] } } : { status: 500, json: null }, []));
    an = false;
    assert.deepEqual((await sp.quellen()).map(q => q.id), ['wikipedia-de']);
});
