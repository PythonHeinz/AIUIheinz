/* lib/chat/meldungen.js – Meldungen des Heinz Chat: Glocke und Verlaufsblatt statt Hinweisbänder (Strang AIUIheinz-Meldungen, Schritt 3).
 * ES module (docs/MODULE.md). Wie lib/dashboard/meldungen.js: Zentrale `lib/shared/meldungen.js`, Zuordnung `lib/data/meldungen.json`, Darstellung `lib/shared/glocke.js`.
 * Seite ruft `melde(id, { key | text, art, instanz })` und `erledige(id, instanz?)`; Meldungen vor dem Start (die Tabelle wird geladen) warten.
 * Bleiben als Band (nicht hier): `online-ask`, `bild-ask` und `eng-note` (Engine nicht erreichbar). */

import { $, Heinz, baueGlocke, neueMeldungen } from './base.js';
import { t, tx } from './i18n.js';

let zentrale = null, glocke = null;
const wartend = [];

export function melde(id, o) {
    const m = o || {};
    const lauf = function () {
        const text = m.text !== undefined ? (typeof m.text === 'string' ? { en: m.text, de: m.text } : m.text) : tx(m.key, m.vars);
        const e = { id, text };
        if (m.art) e.art = m.art; if (m.instanz) e.instanz = m.instanz;
        return zentrale.melde(e);
    };
    if (!zentrale) { wartend.push(lauf); return null; }
    return lauf();
}
export function erledige(id, instanz) {
    if (!zentrale) { wartend.push(function () { zentrale.erledige(id, instanz); }); return false; }
    return zentrale.erledige(id, instanz);
}
export function zeichneGlocke() { if (glocke) glocke.zeichne(); }
export function meldungenStand() { return zentrale ? zentrale.zustand() : null; }
export function startMeldungen(tabelle, knoepfe) {
    zentrale = neueMeldungen({ tabelle });
    glocke = baueGlocke({
        zentrale, knopf: $('bell'), blatt: $('sh-meldungen'), liste: $('mv-list'), mehr: $('mv-more'),
        sprache: function () { return Heinz.lang; }, t: function (k) { return t(k); },
        oeffneBlatt: function () { Heinz.sheetOpen('sh-meldungen'); }, schliesseBlatt: function () { Heinz.sheetClose(); },
        knoepfe: knoepfe || {},
    });
    wartend.splice(0).forEach(function (f) { f(); });
}
