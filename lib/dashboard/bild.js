/* lib/dashboard/bild.js – Bildanhang des Dashboards (Auftrag Bild Schritt 2): baut die Steuerung aus lib/shared/bild.js und hängt sie an `state.anhang`.
 * ES module (docs/MODULE.md). Importiert nur base.js und state.js; `send.js` und `messages.js` benutzen `state.anhang`. */

import { $, PV, Heinz, HeinzCaps, baueAnhang, baueErzeugen } from './base.js';
import { t } from './i18n.js';
import { saveSettings } from './persist.js';
import { renderModelSheet } from './caps.js';
import { settings, state } from './state.js';
import { switchProvider } from './engine.js';
import { openMenu } from './menu.js';
import { melde } from './meldungen.js';

export function initBild() {
    state.erzeugen = baueErzeugen({ PV: PV, sprache: function () { return Heinz.lang; }, daten: function () { return HeinzCaps.data(); }, aktuell: function () { return settings.provider; }, wo: $('thumbs'), eingabe: $('query'), senden: $('send-btn'), wurzel: document.body,
        meldung: function (text) { melde('bild-note', { text: text, art: 'warn', instanz: 'ersatz' }); },
        zumSchluessel: function (id) { if (id !== settings.provider) switchProvider(id); openMenu('engine'); } });
    state.anhang = baueAnhang({ PV: PV, sprache: function () { return Heinz.lang; }, daten: function () { return HeinzCaps.data(); }, knopf: $('attach'), leiste: $('thumbs'), kosten: $('costline'), hinweis: $('bild-ask'),
        onChange: function () { renderModelSheet(); },
        wohin: function () { return { provider: settings.provider, model: $('model-select').value, zeichen: $('query').value.length }; } });
}

// ---- Plätze der Konfiguration (Konzept 20.1): „Bild lesen“ wählt das Modell, das angehängte Bilder liest, wenn das Chatmodell es nicht kann;
// „Bild erzeugen“ ist der Stand des Funken-Panels (state.erzeugen.stand()). Beides speichert und lädt die Konfiguration (configs.js). ----
const slotKey = function (s) { return s && s.provider && s.model ? s.provider + '|' + s.model : ''; };
export function slotAusKey(k) { const i = String(k || '').indexOf('|'); return i > 0 ? { provider: k.slice(0, i), model: k.slice(i + 1) } : null; }
let slotLauf = false, slotZeit = 0;   // die Liste wird neu geholt, wenn das Konfigurationsblatt gezeichnet wird (die Engine kann beim Start noch nicht erreichbar gewesen sein), höchstens alle 3 s
export async function fuelleSlots(sofort) {
    const sel = $('slot-lesen'); if (!sel || slotLauf || (!sofort && Date.now() - slotZeit < 3000)) return;
    slotLauf = true; slotZeit = Date.now();
    try { await fuelleSlotsLauf(sel); } finally { slotLauf = false; }
}
async function fuelleSlotsLauf(sel) {
    const cur = settings.bildLesen || '', opts = [{ v: '', t: t('slotNone') }], gesehen = {};
    const add = function (p, m) { const k = p.id + '|' + m; if (!gesehen[k]) { gesehen[k] = true; opts.push({ v: k, t: p.name + ' · ' + m }); } };
    for (const p of PV.list()) {
        if (!p.local && !(PV.onlineAllowed() && (!p.needsKey || PV.getKey(p.id)))) continue;
        let names = [];
        try { names = await PV.models(p.id); } catch (e) { continue; }
        for (const m of names) {
            const v = p.format === 'ollama' ? await PV.vision(p.id, m) : PV.mediaCan(p.id, m, 'image_in');
            if (v === 'yes' || (p.local && v === 'unknown' && p.format !== 'ollama')) add(p, m);
        }
    }
    if (cur && !gesehen[cur]) { const s = slotAusKey(cur), p = s && PV.get(s.provider); opts.push({ v: cur, t: (p ? p.name : s ? s.provider : '?') + ' · ' + (s ? s.model : cur) }); }
    sel.innerHTML = opts.map(function (o) { return '<option value="' + o.v.replace(/"/g, '&quot;') + '">' + o.t.replace(/[<>&]/g, '') + '</option>'; }).join('');
    sel.value = cur;
    zeigeErzeugen();
}
export function zeigeErzeugen() {
    const e = $('slot-erz'); if (!e) return;
    const s = state.erzeugen ? state.erzeugen.stand() : null;
    const aus = !PV.onlineAllowed();   // offline gibt es keine Bild-Erzeugung: der Wert bleibt gespeichert, ist aber inaktiv
    e.style.opacity = aus ? '.5' : '';
    e.textContent = aus ? t('slotMakeOff') : s ? t('slotMake', { m: (PV.get(s.provider) ? PV.get(s.provider).name : s.provider) + ' · ' + s.model }) : t('slotMakeNone');
}
export function initSlots() {
    const sel = $('slot-lesen'); if (!sel) return;
    sel.addEventListener('change', function () { settings.bildLesen = sel.value; saveSettings(); });
    zeigeErzeugen(); fuelleSlots();
}
