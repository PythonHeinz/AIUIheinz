/* lib/dashboard/params.js – Person, Ton und eigener Stand: Vorgabe, „geändert“, gemerkter Stand, Regler-Ereignis.
 * ES module (docs/MODULE.md): imports what it uses, exports what other files use.
 *
 * Begriffe (docs/agent/BEGRIFFE.md): Person = früherer Modus (Code: settings.mode), dazu Nativ (`native`: keine Person, Herstellerwerte).
 * Ton = Temperatur, Top-P, Top-K (die Regler); Kontextfenster und Threads sind Laufzeit und werden von Person, Nativ und Rücksprung nie angefasst.
 *
 * Zustand (alles in heinz_settings, keine Quellenwahl mehr):
 *   settings.params   aktuelle Reglerwerte {temp, topp, topk, ctx}
 *   settings.toneOn   nur bei Nativ: Ton wurde vom Benutzer gesetzt (sonst Herstellerwerte, nichts wird gesendet)
 *   settings.ownOn    eigener Prompt ist aktiv (Text in settings.ownPrompt, einmal insgesamt)
 * „Geändert“ wird abgeleitet und ist zwei getrennte Angaben: Ton geändert (toneChanged) und Prompt geändert (promptChanged); beide leuchten als LED.
 * Zurücksetzen und Personenwechsel holen die Vorgabe; der eigene Stand geht als „letzter Stand“ in settings.lastStand (ein Eintrag je Engine, Modell und Person).
 * (settings.modelParams ist veraltet und wird nur unverändert aufbewahrt.) Ausnahme: settings.lastStand, siehe „Letzter Stand“. */

import { $, PV } from './base.js';
import { hooks } from './hooks.js';
import { saveSettings } from './persist.js';
import { syncPad } from './pad.js';
import { readSliders, setSliders } from './sliders.js';
import { settings, state } from './state.js';

export const NATIVE = 'native';
export function isNative(mode) { return (mode || settings.mode) === NATIVE; }
export function modelKey(mode) { return settings.provider + '|' + ($('model-select').value || settings.model || '') + '|' + (mode || settings.mode); }
export const nativeParams = {};
export function nativeKey() { return settings.provider + '|' + ($('model-select').value || settings.model || ''); }
async function loadNative() {
    const k = nativeKey();
    if (nativeParams[k] !== undefined || settings.provider !== 'ollama') return;
    try { nativeParams[k] = await PV.show('ollama', $('model-select').value || settings.model); } catch (e) { nativeParams[k] = null; }
    if (nativeKey() === k) showTone();
}

// ===== Vorgabe der Person =====
let snap = null;   // Vorgabe, wie sie auf den Reglern landet (Schrittweite der Regler kann einen Wert leicht verschieben)
export function presetTone(mode) {
    const m = mode || settings.mode;
    if (isNative(m)) return null;
    if (snap && snap.mode === m) return { temp: snap.temp, topp: snap.topp, topk: snap.topk };
    const p = state.MODE_PRESETS[m] || state.MODE_PRESETS.heinz;
    return { temp: p.temp, topp: p.top_p, topk: p.top_k };
}
export function basePromptText(mode) {
    const m = mode || settings.mode;
    if (isNative(m) || !state.PROMPTS[settings.lang] || state.PROMPTS[settings.lang][m] === undefined) return '';
    const P = state.PROMPTS[settings.lang];
    // Personen mit Zeilen pro Nachricht (Heinz): im Feld steht der Prompt ohne Sprach- und Laune-Zeile; die Zeile zur Sprache der Nachricht hängt build.js bei jeder Nachricht an
    const L = state.MODE_PRESETS[m] && state.MODE_PRESETS[m].lines;
    const tail = L ? '' : ' ' + P.respond;
    return P[m] + tail + (settings.fast ? ' ' + P.plain : '');
}
function sameTone(a, b) { return !!a && !!b && a.temp === b.temp && a.topp === b.topp && a.topk === b.topk; }

// ===== „geändert“ (abgeleitet) =====
export function toneChanged(mode) {
    const m = mode || settings.mode;
    if (isNative(m)) return !!settings.toneOn;
    return !sameTone(settings.params, presetTone(m));
}
export function promptChanged(mode) { return !!settings.ownOn && (settings.ownPrompt || '') !== basePromptText(mode); }
// Eigenes Request-JSON (Sektion im Reiter PROMPT): aktiv, sobald der Text nicht leer ist (auch ungültig: er sperrt dann das Senden)
export function jsonChanged() { return !!(settings.reqJson || '').trim(); }
export function isChanged() { return toneChanged() || promptChanged() || jsonChanged(); }
// Ton, der gesendet wird: Nativ sendet erst nach der ersten eigenen Änderung etwas
export function toneSent() { return !isNative() || !!settings.toneOn; }
// 'on' = Ton, Prompt oder Request-JSON weicht von der Vorgabe ab (LED am Personenknopf), '' = Vorgabe
export function markState() { return isChanged() ? 'on' : ''; }

// ===== Letzter Stand =====
// Vor jedem Zurücksetzen und Wechsel (Person, Modell, App-Start) wird der geänderte Prompt und Ton dieser Person und dieses Modells
// als „letzter Stand“ abgelegt (settings.lastStand[Engine|Modell|Person], immer nur einer). „Letzten Stand laden“ holt ihn zurück.
// auto = Person- oder Modellwechsel: der Stand kommt beim Zurückwechseln von selbst wieder (e.auto); ohne Änderung verfällt ein früherer Eintrag.
// Reset und App-Start sichern ohne auto: dann bleibt der Stand nur über „Letzten Stand laden“ erreichbar.
function keepStand(key, mode, auto) {
    if (!key) return;
    const tone = toneChanged(mode), pr = promptChanged(mode), js = jsonChanged();
    if (!tone && !pr && !js) { if (auto && settings.lastStand && settings.lastStand[key] && settings.lastStand[key].auto) delete settings.lastStand[key]; return; }
    if (!settings.lastStand) settings.lastStand = {};
    const e = auto ? { auto: true } : {};
    if (tone) e.tone = { temp: settings.params.temp, topp: settings.params.topp, topk: settings.params.topk };
    if (pr) e.prompt = settings.ownPrompt || '';
    if (js) e.json = settings.reqJson;
    settings.lastStand[key] = e;
}
export function lastStand() { const m = settings.lastStand || {}; return m[modelKey()] || null; }
export function loadLastStand() {
    const e = lastStand();
    if (!e) return;
    if (e.tone) { setSliders(e.tone.temp, e.tone.topp, e.tone.topk, currentCtx()); settings.params = readSliders(); if (isNative()) settings.toneOn = true; }
    if (typeof e.prompt === 'string') { settings.ownOn = true; settings.ownPrompt = e.prompt; }
    if (typeof e.json === 'string') settings.reqJson = e.json;
    saveSettings(); hooks.call('schedulePreload'); hooks.call('renderPrompts'); showTone();
}

// ===== Zurücksetzen ===== und zurücksetzen =====
let at = { key: '', mode: '' };   // unter diesem Schlüssel und dieser Person stehen die Werte auf den Reglern
function currentCtx() { const c = parseInt($('param-ctx').value, 10); return c > 0 ? c : 8192; }
function loadVorgabe() {
    const ctx = currentCtx(), p = presetTone();
    settings.toneOn = false;
    snap = null;
    if (p) { const fresh = presetTone(); setSliders(fresh.temp, fresh.topp, fresh.topk, ctx); }
    settings.params = readSliders();
    if (p) snap = { mode: settings.mode, temp: settings.params.temp, topp: settings.params.topp, topk: settings.params.topk };
}
export function showDash(on) { ['temp', 'topp', 'topk'].forEach(function (n) { if (on) $('val-' + n).innerText = '–'; }); }
// Zeichnet die Regler nach dem Zustand: Nativ ohne eigenen Ton zeigt die Herstellerwerte (oder „–“), nichts wird gesendet
export function showTone() {
    if (isNative() && !settings.toneOn) {
        const v = nativeParams[nativeKey()] || null;
        if (v) { setSliders(v.temp, v.topp, v.topk, currentCtx()); settings.params = readSliders(); } else showDash(true);
    }
    hooks.call('renderQuick');
}
// Nach Wechsel von Person oder Modell: der neue Schlüssel startet auf der Vorgabe der Person (eigene Änderungen entfallen).
export function applySavedParams() {
    const k = modelKey();
    if (at.key !== k) {
        keepStand(at.key, at.mode, true);
        if (at.mode !== settings.mode) settings.ownOn = false;   // Personenwechsel: Prompt zurück auf die Vorgabe
        settings.reqJson = '';   // Person oder Modell gewechselt: das JSON gehört zu Engine und Modell, es kommt über den letzten Stand zurück
        loadVorgabe();
        at = { key: k, mode: settings.mode };
        const back = lastStand();
        if (back && back.auto) loadLastStand();   // diese Person (mit diesem Modell) war zuvor geändert: ihre Änderung kommt zurück
        saveSettings(); hooks.call('schedulePreload');
    }
    showTone(); loadNative();
}
// Start der App: immer Heinz auf seiner Vorgabe.
// Voraussetzung: settings.params ist gesetzt und die Regler stehen darauf (init.js).
export function startOnHeinz(prevMode) {
    keepStand(modelKey(prevMode), prevMode);
    settings.mode = 'heinz'; settings.ownOn = false; settings.reqJson = '';
    loadVorgabe();
    at = { key: modelKey(), mode: 'heinz' };
    saveSettings();
}
// Rücksprung (Tipp auf die aktive Person): Ton und Prompt dieser Person auf ihre Vorgabe, bei Nativ auf die Herstellerwerte
export function resetToPerson() {
    keepStand(modelKey(), settings.mode);
    settings.ownOn = false; settings.reqJson = '';
    loadVorgabe();
    saveSettings(); hooks.call('schedulePreload'); hooks.call('renderPrompts'); showTone();
}
// „Reset“ im Fenster Ton: nur der Ton zurück auf die Vorgabe
export function resetParams() {
    if (!toneChanged()) return;
    keepStand(modelKey(), settings.mode);
    loadVorgabe();
    saveSettings(); hooks.call('schedulePreload'); showTone();
}
// „Reset“ im Fenster Prompt: Prompt zurück auf die Vorgabe (bei Nativ: kein Prompt) und das Request-JSON leer
export function resetPrompt() {
    if (!promptChanged() && !jsonChanged()) return;
    keepStand(modelKey(), settings.mode);
    settings.ownOn = false; settings.reqJson = '';
    saveSettings(); hooks.call('schedulePreload'); hooks.call('renderPrompts'); hooks.call('renderMarks');
}

// Laufzeit (Kontextfenster, Threads) gehört zum Modell, nicht zur Person: eigener Zustand „geändert“ gegenüber den Standardwerten (lib/providers.js)
export function runtimeChanged() {
    return parseInt($('param-ctx').value, 10) !== PV.DEFAULT_CTX || parseInt($('param-threads').value, 10) !== PV.DEFAULT_THREADS;
}

// ===== Regler =====
// Benutzer bewegt einen Regler: bei Nativ wird daraus „Nativ*“. Programmatische Änderungen (Obergrenze, Empfehlung) gehen über syncSliders.
export function onSlider() {
    if (isNative()) settings.toneOn = true;
    syncSliders();
}
export function syncSliders() {
    const v = readSliders();
    $('val-temp').innerText = v.temp;
    $('val-topp').innerText = v.topp;
    $('val-topk').innerText = v.topk;
    $('val-ctx').innerText = v.ctx;
    syncPad();
    settings.params = v;
    saveSettings();
    hooks.call('schedulePreload');
    hooks.call('renderQuick');
}
