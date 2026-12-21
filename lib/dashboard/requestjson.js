/* lib/dashboard/requestjson.js – Sektion „Request-JSON / Custom Overrides“ im Reiter PROMPT (Fenster „Modell & Person“).
 * ES module (docs/MODULE.md): baut die gemeinsame Sektion (lib/shared/requestjson.js) und hängt sie unter die Systemprompt-Box.
 *   settings.reqJson   der Rohtext des eigenen JSON ('' = keins). „Geändert“ (LED am Reiter PROMPT und am Personenknopf) heißt: der Text ist nicht leer.
 * Die Vorschau baut dieselbe Anfrage wie das Senden (PV.previewChat, lib/providers.js), mit Platzhalter für den Verlauf. Das Vorladen (preload.js) schickt das JSON nicht mit. */

import { $, Heinz, PV, baueRequestJson } from './base.js';
import { buildOptions, buildSystemPrompt } from './build.js';
import { thinkEffort, thinkSend } from './caps.js';
import { hooks } from './hooks.js';
import { jsonChanged } from './params.js';
import { saveSettings } from './persist.js';
import { settings, state } from './state.js';

// was in den Body der Anfrage eingemischt wird (undefined = nichts); ungültiger Text geht mit und bricht in PV.chat mit Meldung ab
export function requestExtra() { return jsonChanged() ? settings.reqJson : undefined; }

export function initRequestJson() {
    const slot = $('rj-text'); if (!slot) return;
    state.rjText = baueRequestJson({
        PV: PV, sprache: function () { return Heinz.lang; }, ohne: ['messages', 'contents'],
        holen: function () { return settings.reqJson || ''; },
        setzen: function (v) { settings.reqJson = v; saveSettings(); },
        onChange: function () { hooks.call('renderPrompts'); hooks.call('renderMarks'); hooks.call('renderQuick'); },
        vorschau: function (text) {
            const model = $('model-select').value || settings.model;
            if (!model) return null;
            const sys = buildSystemPrompt(settings.mode, false), msgs = (sys ? [{ role: 'system', content: sys }] : []).concat([{ role: 'user', content: '…' }]);
            return PV.previewChat(settings.provider, { model: model, messages: msgs, options: buildOptions(state.MODE_PRESETS[settings.mode]), keepAlive: PV.KEEP_ALIVE, backend: settings.backend, reasoningEffort: thinkEffort(), thinking: thinkSend(), extra: text || undefined });
        }
    });
    slot.appendChild(state.rjText.el);
    state.rjText.aktualisieren();
}
// Vorschau und Kopf neu zeichnen (Ton, Prompt, Modell, Person oder Sprache haben sich geändert)
export function renderRequestJson() { if (state.rjText) state.rjText.aktualisieren(); }
