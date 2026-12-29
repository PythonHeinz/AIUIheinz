import test from 'node:test';
import assert from 'node:assert/strict';
import { packe, entpacke, uebernehmen } from '../../tools/rezeptblock/mod/austausch.js';

test('Import schneidet fremde Daten zurecht', () => {
    const n = { id: 'nabc123', ts: 5, geaendert: 7, titel: 'T', art: 'x', ordner: ' a / b ', module: [{ name: 'M', zutaten: [{ menge: '1', boese: 1 }], schritte: [2, 'x'] }, null], fotos: [{ data: 'PHN2Zz4=' }, { data: '/9j/AAAA', w: 1, h: 1 }] };
    const [r] = entpacke(packe([n, { id: '_entwurf' }, null]));
    assert.equal(r.art, 'sonst');
    assert.equal(r.ordner, 'a/b');
    assert.deepEqual(r.module[0].zutaten, [{ menge: '1', einheit: '', name: '' }]);
    assert.deepEqual(r.module[0].schritte, ['', 'x']);
    assert.equal(r.fotos.length, 1);
    assert.equal(entpacke({ notizen: [] }), null);
    assert.equal(uebernehmen({ geaendert: 7 }, { geaendert: 7 }), false);
    assert.equal(uebernehmen({ geaendert: 8 }, { geaendert: 7 }), true);
});
