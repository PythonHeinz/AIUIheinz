/* lib/dashboard/pad.js – XY-Pad im Fenster Ton: Top-P (waagerecht) und Temperatur (senkrecht) mit einem Daumen (Strang AIUIheinz-Design, 29.12.2026).
 * ES module (docs/MODULE.md): ein Blatt unter den Reglerdateien, damit sliders.js, params.js und caps.js es rufen können, ohne dass ein Kreis entsteht.
 * Die Regler (#param-topp, #param-temp) bleiben die Wahrheit: das Pad schreibt hinein und liest von dort zurück (syncPad).
 * Speichern, „Nativ*“, LEDs und Vorladen macht der Rückruf von initPad (onSlider in params.js), erst beim Loslassen. */

import { $, baueXYPad } from './base.js';
import { t } from './i18n.js';

let pad = null, host = null, nachAenderung = function () { }, sperre = { x: false, y: false };

function bereich(inp, standardMax) {
    const mx = parseFloat(inp.max), mn = parseFloat(inp.min), st = parseFloat(inp.step);
    return { min: isFinite(mn) ? mn : 0, max: mx > 0 ? mx : standardMax, step: st > 0 ? st : 0.01 };
}
function runde(v, b) {
    const k = Math.round((v - b.min) / b.step);
    return Math.min(b.max, Math.max(b.min, parseFloat((b.min + k * b.step).toFixed(4))));
}
// Pad (0..1) -> Regler; nur die Anzeige und die Werte der Regler, gespeichert wird beim Loslassen
function ausPad(p) {
    const tp = $('param-topp'), tt = $('param-temp'), bp = bereich(tp, 1), bt = bereich(tt, 1);
    if (!sperre.x) { tp.value = String(runde(bp.min + p.x * (bp.max - bp.min), bp)); $('val-topp').innerText = parseFloat(tp.value); }
    if (!sperre.y) { tt.value = String(runde(bt.min + p.y * (bt.max - bt.min), bt)); $('val-temp').innerText = parseFloat(tt.value); }
}
function bauen() {
    if (pad) pad.destroy();
    pad = baueXYPad({
        x: 0.5, y: 0.5, snap: 0, ariaLabel: t('padAria'),
        labels: { left: t('padL'), right: t('padR'), top: t('padT'), bottom: t('padB') },
        onInput: ausPad,
        onChange: function (p) { ausPad(p); nachAenderung(); }
    });
    pad.setLocked(sperre);
    host.appendChild(pad.el);
    syncPad();
}
export function initPad(onChange) {
    host = $('xy-host'); if (!host) return;
    nachAenderung = onChange || nachAenderung;
    bauen();
}
// Sprache gewechselt: Beschriftung neu
export function repaintPad() { if (host) bauen(); }
// Die Regler wurden von außen gesetzt (Person, Konfiguration, Obergrenze): der Puck folgt
export function syncPad() {
    if (!pad) return;
    const bp = bereich($('param-topp'), 1), bt = bereich($('param-temp'), 1);
    const x = parseFloat($('param-topp').value), y = parseFloat($('param-temp').value);
    pad.set((x - bp.min) / (bp.max - bp.min), (y - bt.min) / (bt.max - bt.min));
}
// gesperrte Achse (Engine sendet den Parameter nicht): am Pad eingefroren
export function padLock(x, y) {
    sperre = { x: !!x, y: !!y };
    if (pad) pad.setLocked(sperre);
}
