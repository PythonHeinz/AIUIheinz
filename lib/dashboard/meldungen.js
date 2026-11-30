/* lib/dashboard/meldungen.js – Meldungen des Dashboards: Glocke und Verlaufsblatt statt Hinweisbänder (Strang AIUIheinz-Meldungen, Schritt 2).
 * ES module (docs/MODULE.md). Die Zentrale ist `lib/shared/meldungen.js`, die Zuordnung (welche Meldung wohin) steht in `lib/data/meldungen.json`; die Texte bleiben in
 * `lib/data/dashboard.i18n.json`. Die Seite ruft nur `melde(id, textSchluessel, …)` und `erledige(id)`. Meldungen, die vor dem Start der Zentrale eintreffen (zum Beispiel ein
 * Speicherproblem beim Öffnen), warten und laufen nach `startMeldungen` ein. Bleiben als Band: Fragen mit Knopf und der Fehler „Engine nicht erreichbar“ (nicht hier). */

import { $, Heinz, baueGlocke, neueMeldungen } from './base.js';
import { t } from './i18n.js';
import { settings, state } from './state.js';

let zentrale = null, glocke = null;
const wartend = [];

// Text eines i18n-Schlüssels in beiden Sprachen (die Glocke zeigt ihn in der aktuellen Sprache, auch nach einem Wechsel)
export function tx(key, vars) {
    const f = function (l) {
        let s = (state.I18N[l] && state.I18N[l][key]) || state.I18N.en[key] || key;
        if (vars) Object.keys(vars).forEach(function (k) { s = s.replace('{' + k + '}', vars[k]); });
        return s;
    };
    return { en: f('en'), de: f('de') };
}
// melde('cfg-auto', { text: 'fertiger Text' }) oder melde('draft-note', { key: 'draftRestored' }); weitere Felder: art, instanz, vars
export function melde(id, o) {
    const m = o || {};
    const lauf = function () {
        const text = m.text !== undefined ? { en: String(m.text), de: String(m.text) } : tx(m.key, m.vars);
        const e = { id, text };
        if (m.art) e.art = m.art; if (m.instanz) e.instanz = m.instanz;
        return zentrale.melde(e);
    };
    if (!zentrale) { wartend.push(lauf); return null; }
    return lauf();
}
export function erledige(id, instanz) {
    if (!zentrale) { const i = wartend.length; wartend.push(function () { zentrale.erledige(id, instanz); }); return i >= 0; }
    return zentrale.erledige(id, instanz);
}
export function zeichneGlocke() { if (glocke) glocke.zeichne(); }
export function meldungenStand() { return zentrale ? zentrale.zustand() : null; }
export function startMeldungen(tabelle, knoepfe) {
    zentrale = neueMeldungen({ tabelle });
    glocke = baueGlocke({
        zentrale, knopf: $('bell'), blatt: $('sh-meldungen'), liste: $('mv-list'), mehr: $('mv-more'),
        sprache: function () { return settings.lang; }, t: function (k) { return t(k); },
        oeffneBlatt: function () { Heinz.sheetOpen('sh-meldungen'); }, schliesseBlatt: function () { Heinz.sheetClose(); },
        knoepfe: knoepfe || {},
    });
    $('mv-close').onclick = function () { Heinz.sheetClose(); };
    wartend.splice(0).forEach(function (f) { f(); });
}
