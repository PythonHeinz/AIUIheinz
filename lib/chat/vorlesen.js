/* lib/chat/vorlesen.js – Vorlese-Knopf unter der letzten Antwort.
 * ES module (docs/MODULE.md): imports what it uses, exports what other files use. */

import { $, Heinz, halt, kiStimmeText, vorlesen } from './base.js';
import { state } from './state.js';

var liest = null, ki = false;   // liest: die Nachricht, die gerade gesprochen wird

function zeichne() {
    var b = $('log').querySelector('[data-vl]');
    document.querySelectorAll('#log .vl-ai').forEach(function (e) { e.remove(); });
    if (!b) return;
    b.querySelector('use').setAttribute('href', '/lib/icons.svg#i-' + (liest ? 'stop' : 'volume'));
    b.setAttribute('aria-pressed', liest ? 'true' : 'false');
    if (liest && ki) b.after(Object.assign(document.createElement('small'), { className: 'vl-ai', textContent: kiStimmeText(Heinz.lang) }));
}
// Nach jedem Neuaufbau der Liste: ist die gesprochene Antwort nicht mehr die letzte (neue Nachricht, andere Unterhaltung), wird angehalten
export function vorlesenPruefen() {
    if (liest && state.msgs[state.msgs.length - 1] !== liest) halt();
    else zeichne();
}
export function vorlesenTippen() {
    if (liest) { halt(); return; }
    var m = state.msgs[state.msgs.length - 1];
    if (!m) return;
    vorlesen(m.content, {
        lang: Heinz.lang,
        an: function () { liest = m; zeichne(); },
        ki: function () { ki = true; zeichne(); },
        aus: function () { liest = null; ki = false; zeichne(); },
    });
}
window.addEventListener('pagehide', function () { if (liest) halt(); });
