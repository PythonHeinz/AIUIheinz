/* lib/dashboard/bild.js – Bildanhang des Dashboards (Auftrag Bild Schritt 2): baut die Steuerung aus lib/shared/bild.js und hängt sie an `state.anhang`.
 * ES module (docs/MODULE.md). Importiert nur base.js und state.js; `send.js` und `messages.js` benutzen `state.anhang`. */

import { $, PV, Heinz, HeinzCaps, baueAnhang, baueErzeugen } from './base.js';
import { renderModelSheet } from './caps.js';
import { settings, state } from './state.js';

export function initBild() {
    state.erzeugen = baueErzeugen({ PV: PV, sprache: function () { return Heinz.lang; }, daten: function () { return HeinzCaps.data(); }, aktuell: function () { return settings.provider; }, wo: $('thumbs'), eingabe: $('query'), senden: $('send-btn') });
    state.anhang = baueAnhang({ PV: PV, erzeugen: function () { state.erzeugen.umschalten(); }, sprache: function () { return Heinz.lang; }, daten: function () { return HeinzCaps.data(); }, knopf: $('attach'), leiste: $('thumbs'), kosten: $('costline'), hinweis: $('bild-ask'),
        onChange: function () { renderModelSheet(); },
        wohin: function () { return { provider: settings.provider, model: $('model-select').value, zeichen: $('query').value.length }; } });
}
