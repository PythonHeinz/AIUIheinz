import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { neueMeldungen, textVon } from '../../lib/shared/meldungen.js';

const tabelle = JSON.parse(readFileSync(new URL('../../lib/data/meldungen.json', import.meta.url), 'utf8'));
function bau() {
    const uhr = { t: 1_000_000 }, plan = [];
    const timer = { set: (f, ms) => { const h = { f, an: uhr.t + ms }; plan.push(h); return h; }, clear: (h) => { const i = plan.indexOf(h); if (i >= 0) plan.splice(i, 1); } };
    const z = neueMeldungen({ tabelle, jetzt: () => uhr.t, timer });
    const weiter = (ms) => { uhr.t += ms; for (const h of plan.filter((p) => p.an <= uhr.t)) { plan.splice(plan.indexOf(h), 1); h.f(); } };
    return { z, uhr, plan, weiter };
}
const T = (s) => ({ en: s, de: s + ' (de)' });

test('Info: Glocke statt Band, Zähler, blinkt kurz und beruhigt sich', () => {
    const { z, weiter } = bau();
    const r = z.melde({ id: 'cfg-auto', text: T('geladen') });
    assert.equal(r.ziel, 'glocke'); assert.equal(r.eintrag.art, 'info');
    assert.deepEqual(z.zustand(), { zaehler: 1, farbe: 'info', blinkt: true, mehr: false });
    weiter(5000);
    const s = z.zustand(); assert.equal(s.zaehler, 1); assert.equal(s.blinkt, false, 'Info beruhigt sich nach einigen Sekunden');
});

test('Info läuft nach einigen Minuten ab und fällt nach dem Lesen weg', () => {
    const a = bau(); a.z.melde({ id: 'cfg-auto', text: T('x') });
    a.weiter(299_000); assert.equal(a.z.zustand().zaehler, 1);
    a.weiter(2000); assert.equal(a.z.zustand().zaehler, 0); assert.equal(a.z.verlauf().length, 0);
    const b = bau(); b.z.melde({ id: 'cfg-auto', text: T('x') });
    b.z.oeffnen(); assert.equal(b.z.zustand().zaehler, 0); assert.equal(b.z.verlauf().length, 1, 'beim Lesen noch sichtbar');
    b.z.schliessen(); assert.equal(b.z.verlauf().length, 0, 'gelesene Info ist nach dem Schließen weg');
});

test('Warnung bleibt nach dem Lesen im Verlauf, bis sie erledigt oder abgelaufen ist; ohne Dauer fällt sie nach dem Lesen weg', () => {
    const { z } = bau();
    z.melde({ id: 'bild-note', text: T('kein Bild') });
    assert.equal(z.zustand().farbe, 'warn'); assert.equal(z.zustand().blinkt, true);
    z.oeffnen(); assert.equal(z.zustand().blinkt, false); z.schliessen();
    assert.equal(z.verlauf().length, 0, 'Warnung ohne „bleibt“: nach dem Lesen weg');
});

test('Speicher: orange blinkend, bis behoben oder ausdrücklich bestätigt; Lesen allein genügt nicht', () => {
    const { z } = bau();
    z.melde({ id: 'store-note', text: T('Speicher voll') });
    z.oeffnen(); z.schliessen();
    let s = z.zustand(); assert.equal(s.farbe, 'warn'); assert.equal(s.blinkt, true); assert.equal(s.zaehler, 1);
    assert.equal(z.verlauf().length, 1, 'bleibt im Verlauf');
    z.bestaetige('store-note');
    s = z.zustand(); assert.equal(s.blinkt, false); assert.equal(s.zaehler, 0);
    z.melde({ id: 'store-note', text: T('wieder') }); assert.equal(z.zustand().blinkt, true, 'erneut gemeldet: blinkt wieder');
    assert.equal(z.erledige('store-note'), true); assert.equal(z.zustand().zaehler, 0);
});

test('Fehler bleiben rot blinkend bis erledigt und lassen sich nicht bestätigen', () => {
    const { z } = bau();
    z.melde({ id: 'chat-note', art: 'fehler', text: T('kaputt') });
    z.oeffnen(); z.schliessen();
    assert.equal(z.zustand().farbe, 'fehler'); assert.equal(z.zustand().blinkt, true);
    assert.equal(z.bestaetige('chat-note'), false);
    z.erledige('chat-note'); assert.equal(z.zustand().farbe, null);
});

test('Farbe: höchste Schwere gewinnt; „variabel“ verlangt art', () => {
    const { z } = bau();
    z.melde({ id: 'cfg-auto', text: T('i') }); z.melde({ id: 'store-note', text: T('w') }); z.melde({ id: 'chat-note', art: 'fehler', text: T('f') });
    assert.equal(z.zustand().farbe, 'fehler'); assert.equal(z.zustand().zaehler, 3);
    assert.throws(() => z.melde({ id: 'chat-note', text: T('ohne art') }), /art/);
});

test('gleiche id ersetzt den Eintrag und gilt wieder als ungelesen; Verlauf: letzte drei, mehr bis zehn', () => {
    const { z, weiter } = bau();
    z.melde({ id: 'cfg-auto', text: T('a') }); z.oeffnen(); weiter(1000);
    z.melde({ id: 'cfg-auto', text: T('b') });
    assert.equal(z.verlauf({ alle: true }).length, 1); assert.equal(z.zustand().zaehler, 1);
    for (let i = 0; i < 12; i++) { weiter(1000); z.melde({ id: 'chat-note', instanz: 'n' + i, art: i % 2 ? 'warn' : 'info', text: T('n' + i) }); }
    assert.equal(z.verlauf().length, 3, 'Standard: die letzten drei');
    assert.equal(z.verlauf({ alle: true }).length, 10, 'höchstens zehn');
    assert.equal(z.zustand().mehr, true);
    assert.equal(z.verlauf()[0].zeit >= z.verlauf()[1].zeit, true, 'neueste zuerst, mit Uhrzeit');
});

test('Verlauf wirft zuerst ab, was nicht bleiben muss: die Speicherwarnung geht nie verloren', () => {
    const { z } = bau();
    z.melde({ id: 'store-note', text: T('Speicher') });
    for (let i = 0; i < 14; i++) z.melde({ id: 'chat-note', instanz: 'x' + i, art: 'info', text: T('x' + i) });
    const v = z.verlauf({ alle: true });
    assert.equal(v.length, 10); assert.ok(v.some((e) => e.id === 'store-note'));
    z.erledige('chat-note'); assert.equal(z.verlauf({ alle: true }).length, 1, 'ohne instanz: alle Einträge der id');
});

test('Dauerhaftes, Bänder und Menü: nichts im Verlauf; unbekannte id wirft', () => {
    const { z } = bau();
    for (const [id, ziel] of [['statusring', 'dauerhaft'], ['bild-ask', 'band'], ['eng-note', 'band'], ['menue-status', 'menue']]) {
        const r = z.melde({ id, text: T('x') }); assert.equal(r.ziel, ziel); assert.equal(r.eintrag, null);
    }
    assert.equal(z.verlauf({ alle: true }).length, 0); assert.equal(z.zustand().zaehler, 0);
    assert.throws(() => z.melde({ id: 'gibt-es-nicht', text: T('x') }), /meldungen\.json/);
});

test('Hörer: Änderungen und ablaufende Zeiten werden gemeldet, Abmelden räumt den Timer auf', () => {
    const { z, plan, weiter } = bau();
    let n = 0; const ab = z.beiAenderung(() => n++);
    z.melde({ id: 'cfg-auto', text: T('x') }); assert.equal(n, 1); assert.ok(plan.length >= 1);
    weiter(5000); assert.equal(n, 2, 'Blinken endet');
    weiter(300_000); assert.equal(n, 3, 'Ablauf'); assert.equal(z.zustand().zaehler, 0);
    ab(); assert.equal(plan.length, 0);
});

test('draft-note: Info mit Knopf bleibt bis erledigt, zählt aber nach dem Lesen nicht mehr', () => {
    const { z, weiter } = bau();
    const r = z.melde({ id: 'draft-note', text: T('Entwurf') }); assert.equal(r.eintrag.knopf, 'draftDiscard');
    weiter(600_000); assert.equal(z.verlauf().length, 1, 'läuft nicht ab');
    z.oeffnen(); assert.equal(z.zustand().zaehler, 0); z.schliessen(); assert.equal(z.verlauf().length, 1);
    z.erledige('draft-note'); assert.equal(z.verlauf().length, 0);
});

test('Tabelle: 22 Zeilen, jede mit Ziel; textVon wählt die Sprache', () => {
    const nr = Object.values(tabelle.meldungen).map((m) => m.nr).sort((a, b) => a - b);
    assert.deepEqual(nr, Array.from({ length: 22 }, (_, i) => i + 1));
    for (const [id, m] of Object.entries(tabelle.meldungen)) assert.ok(tabelle.ziele[m.ziel], id + ': Ziel unbekannt');
    assert.equal(textVon({ text: { en: 'a', de: 'b' } }, 'de'), 'b'); assert.equal(textVon({ text: { en: 'a' } }, 'de'), 'a');
});
