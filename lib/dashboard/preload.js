/* lib/dashboard/preload.js – Modell vorladen, Modusleiste und Modus-Stil, Sprachknopf.
 * ES module (docs/MODULE.md): imports what it uses, exports what other files use. */

import { $, HeinzBegruessung, PV, esc } from './base.js';
import { buildMessages, buildOptions } from './build.js';
import { renderQuick, updateChatBar, updateChip, updateCtxCount } from './caps.js';
import { resolveModel } from './config.js';
import { newChat, renderSavedList, saveCurrentToList } from './conversations.js';
import { normalizeMode } from './engine.js';
import { hooks } from './hooks.js';
import { applyI18n, queryHinweis, t } from './i18n.js';
import { ICON, updateMenuInfo } from './menu.js';
import { applySavedParams, markState, modelKey, promptChanged, resetToPerson, toneSent } from './params.js';
import { persistCurrent, saveSettings } from './persist.js';
import { loadThreads, renderPrompts } from './settings.js';
import { updateReadBtn } from './speech.js';
import { settings, state } from './state.js';
import { checkServer, renderRing } from './status.js';

// ===== Modell vorladen: Modell und Systemprompt im Hintergrund warm machen =====
export const KEEP_ALIVE = PV.KEEP_ALIVE;   // gemeinsam mit allen Tools (lib/providers.js)
let preloadTimer = null, preloadHideTimer = null;
export function preloadKeyNow() {
    return [settings.provider, $('model-select').value, settings.mode, promptChanged() ? 'own' + settings.ownPrompt.length : 'base', settings.lang, !!settings.fast,
        toneSent(), parseInt($('param-ctx').value, 10), parseInt($('param-threads').value, 10)].join('|');
}
function setPreloadStatus(kind) {
    clearTimeout(preloadHideTimer);
    state.preloadReady = kind === 'ready';
    if (state.preloadReady) preloadHideTimer = setTimeout(function () { state.preloadReady = false; renderRing(); }, 4000);
    renderRing();
}
export function abortPreload() {
    clearTimeout(preloadTimer);
    if (state.preloadAbort) { state.preloadAbort.abort(); state.preloadAbort = null; }
    setPreloadStatus('');
}
export function schedulePreload() {
    clearTimeout(preloadTimer);
    if (!settings.preload || settings.provider !== 'ollama') return;
    preloadTimer = setTimeout(preloadModel, 1200);
}
// Es bleibt nur das gewählte Modell im Arbeitsspeicher: sonst halten mehrere Modelle (mit 30 min keep_alive)
// und große Kontexte den Speicher, und Android beendet Termux (Absturz am Handy 10.11.2026).
export async function unloadOthers(model) { await PV.prepare('ollama', model); }
function alreadyLoaded(model, opts) { return PV.loadedWith('ollama', model, opts); }
async function preloadModel() {
    if (!settings.preload || state.generating || state.speedTesting || settings.provider !== 'ollama') return;
    const model = $('model-select').value;
    const key = preloadKeyNow();
    if (!model || key === state.preloadKey) return;
    if (state.preloadAbort) state.preloadAbort.abort();
    const ac = new AbortController();
    state.preloadAbort = ac;
    setPreloadStatus('loading');
    try {
        await unloadOthers(model);
        if (ac.signal.aborted) return;
        const opts = buildOptions(state.MODE_PRESETS[settings.mode]);
        delete opts.stop; delete opts.num_predict;
        opts.num_predict = 1;
        // Model already in memory and the last request (any page) used the same load options: nothing would be loaded, and the
        // preload would only make Ollama read the mode prompt again (seconds on the phone). Skip it.
        if (await alreadyLoaded(model, opts)) {
            state.preloadKey = key;
            if (state.preloadAbort === ac) setPreloadStatus('ready');
            checkServer();
            return;
        }
        await PV.chat('ollama', { model: model, stream: false, keepAlive: KEEP_ALIVE, options: opts, signal: ac.signal,
            messages: buildMessages(false, '', [{ role: 'user', content: '.' }], true) });
        state.preloadKey = key;
        if (state.preloadAbort === ac) setPreloadStatus('ready');
        checkServer();
    } catch (e) {
        if (e.name !== 'AbortError' && state.preloadAbort === ac) setPreloadStatus('');
    } finally {
        if (state.preloadAbort === ac) state.preloadAbort = null;
        renderRing();
    }
}
// Kippschalter (Hellmodus, Entwurf 01.12.2026): Sechskantmutter, Bohrung, Hebel mit Kugel; unten = aus, oben (mit Farbstein der Person) = gewählt. Die Farbverläufe stehen in `dashboard.html` (`#tg-defs`).
const HEX = (function () { let a = []; for (let i = 0; i < 6; i++) { const t = Math.PI / 3 * i + Math.PI / 6; a.push((28 + 22 * Math.cos(t)).toFixed(1) + ',' + (25 + 22 * Math.sin(t)).toFixed(1)); } return a.join(' '); })();
const HEXR = (function () { let a = []; for (let i = 0; i < 6; i++) { const t = Math.PI / 3 * i + Math.PI / 6; a.push((28 + 25.5 * Math.cos(t)).toFixed(1) + ',' + (25 + 25.5 * Math.sin(t)).toFixed(1)); } return a.join(' '); })();
const KIPPER = '<svg class="tg" viewBox="0 0 56 50" aria-hidden="true" focusable="false">'
    + '<polygon class="ring" points="' + HEXR + '"/>'
    + '<polygon points="' + HEX + '" fill="url(#tg-nut)" stroke="#7d8591" stroke-width="1"/>'
    + '<circle cx="28" cy="25" r="14" fill="url(#tg-nut)" stroke="#7d8591"/><circle cx="28" cy="25" r="11.5" fill="url(#tg-hole)" stroke="#4b5058"/>'
    + '<g class="lv dn"><rect x="24.8" y="25" width="6.4" height="11" rx="3.2" fill="url(#tg-rod)" stroke="#7d8591" stroke-width=".6"/><circle cx="28" cy="38" r="4.8" fill="url(#tg-rod)" stroke="#7d8591" stroke-width=".7"/><circle cx="26.7" cy="36.7" r="1" fill="#fff" opacity=".8"/></g>'
    + '<g class="lv up"><rect x="24.8" y="15" width="6.4" height="11" rx="3.2" fill="url(#tg-rod)" stroke="#7d8591" stroke-width=".6"/><circle cx="28" cy="13" r="5.6" fill="url(#tg-rod)" stroke="#7d8591" stroke-width=".7"/><circle class="jewel" cx="28" cy="13" r="2.8"/><circle cx="26.9" cy="11.9" r=".9" fill="#fff" opacity=".7"/></g></svg>';
// Personenleiste: wird aus MODE_PRESETS gebaut (Nativ, Heinz, Wilson, Audit, Code, Kreativ). Heinz trägt einen Ring (Ausgangspunkt der App).
// Der Stern an der gewählten Person zeigt „geändert“ (gefüllt) oder einen gemerkten eigenen Stand (umrandet; Tipp holt ihn zurück).
function renderModeBar() {
    const bar = $('mode-bar');
    bar.setAttribute('aria-label', t('chooseMode'));
    bar.querySelectorAll('.mode-pill').forEach(function (b) { b.remove(); });
    Object.keys(state.MODE_PRESETS).forEach(function (m) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'mode-pill' + (m === settings.mode ? ' active' : '') + (m === 'heinz' ? ' home' : '');
        b.setAttribute('data-mode', m);
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', m === settings.mode ? 'true' : 'false');
        b.title = t('m_' + m);
        b.style.setProperty('--mc', state.MODE_PRESETS[m].color);
        b.style.setProperty('--mo', state.MODE_PRESETS[m].on || '#fff');
        b.innerHTML = '<span class="mi">' + ICON('m-' + m, '') + '</span>' + KIPPER + '<span class="mn">' + esc(t('mb_' + m)) + '</span><span class="led-trough" aria-hidden="true"><i class="led-slit"></i></span>';
        b.onclick = function () { pickMode(m); };
        bar.appendChild(b);
    });
    renderMarks();
}
export function renderMarks() {
    const bar = $('mode-bar'); if (!bar) return;
    bar.querySelectorAll('.mode-pill').forEach(function (e) { e.classList.remove('chg', 'kept'); e.title = t('m_' + e.getAttribute('data-mode')); e.removeAttribute('data-changed'); });
    // Another person that was left with a change (auto stand) shows the LED dimmed: it returns by itself. A stand saved by a reset (no auto) shows no LED: reset means gone, only the button brings it back
    bar.querySelectorAll('.mode-pill').forEach(function (e) {
        const m = e.getAttribute('data-mode');
        const ks = settings.lastStand && settings.lastStand[modelKey(m)];
        if (m !== settings.mode && ks && ks.auto) { e.classList.add('kept'); e.title = t('m_' + m) + ' · ' + t('ledKept'); }
    });
    const st = markState(), b = bar.querySelector('.mode-pill[data-mode="' + settings.mode + '"]');
    if (!st || !b) return;
    b.classList.add('chg'); b.setAttribute('data-changed', st);   // LED-Ring: Prompt oder Ton weicht von der Vorgabe der Person ab
    b.title = t('m_' + settings.mode) + ' · ' + t('ledPerson');
}
export function pickPerson(m) { $('mode-select').value = m; updateModeUI(); }
function pickMode(m) {
    if (state.generating || state.speedTesting) return;
    if (m === settings.mode) { resetToPerson(); renderPrompts(); renderMarks(); return; }   // Rücksprung auf die Vorgabe dieser Person
    $('mode-select').value = m;
    updateModeUI();
}
export function applyModeStyling() {
    renderModeBar();
    renderSavedList();
    const preset = state.MODE_PRESETS[settings.mode];
    const ctxBox = $('context');
    const modelSel = $('model-select');
    $('context-wrapper').hidden = preset.ctx === 'none';
    const rs = document.documentElement.style;
    rs.setProperty('--acc', preset.color); rs.setProperty('--onacc', preset.on || '#fff');   // one accent per mode
    ctxBox.classList.remove('req-warn');
    $('context-wrapper').classList.toggle('req', preset.ctx === 'required');
    ctxBox.placeholder = t(preset.ctx === 'required' ? 'ctxRequired' : 'ctxOptional');
    $('ctx-label').textContent = t(preset.ctx === 'required' ? 'ctxLabelReq' : 'ctxLabelOpt');
    updateCtxCount(); updateChatBar(); updateMenuInfo();
    $('fast-mode').checked = !!settings.fast;
    $('param-fastn').value = settings.fastN; $('fastn-val').textContent = settings.fastN;
    $('preload-on').checked = settings.preload; 
}
// Nutzer wechselt den Modus: Preset-Modell + Preset-Regler (außer bei Standardwerten)
export function updateModeUI() {
    // Zuerst den alten Chat unter seinem Modus und Modell speichern, danach erst umstellen
    if (state.chatHistory.length) saveCurrentToList();
    applyPerson();
    HeinzBegruessung.neu(); queryHinweis();
    newChat(false);  // Moduswechsel = neuer Chat (der alte ist oben schon gespeichert)
    checkServer();
}
// Wiederherstellen eines Entwurfs (lib/dashboard/entwurf.js): die Person setzen, ohne die offene Unterhaltung anzufassen (gehört sie zu dieser Person, bleibt sie offen)
export function restorePerson(m) {
    $('mode-select').value = m;
    applyPerson();
    checkServer();
}
function applyPerson() {
    settings.mode = normalizeMode($('mode-select').value);
    const preset = state.MODE_PRESETS[settings.mode];
    // Mode = prompt + sampling only. The chosen model stays (the bench tests any model with any mode, and the model choice is shared
    // with the other pages, so a mode click must not unload it). The preset model is only a suggestion when nothing usable is chosen.
    if (settings.provider === 'ollama' && state.MODELS.indexOf(settings.model) < 0) settings.model = resolveModel(preset);
    $('model-select').value = settings.model;
    loadThreads();
    schedulePreload();
    applySavedParams();
    saveSettings();
    applyModeStyling();
}
export function onModelChange() {
    settings.model = $('model-select').value;
    updateChip();
    settings.modelByProvider[settings.provider] = settings.model;
    $('model-free').value = settings.provider === 'ollama' ? '' : settings.model;
    loadThreads();
    applySavedParams();
    hooks.call('applyModelConfig');   // the configuration assigned to the new model loads with it
    schedulePreload();
    saveSettings();
    persistCurrent();
    checkServer();
    renderQuick();
}
export function updateLangBtn() {
    document.querySelectorAll('#lang-btn span').forEach(function (s) {
        s.classList.toggle('active', s.getAttribute('data-l') === settings.lang);
    });
}
export function toggleLang() {
    settings.lang = settings.lang === 'en' ? 'de' : 'en';
    saveSettings();
    updateLangBtn();
    applyI18n();
    window.speechSynthesis.cancel(); updateReadBtn(false);
    schedulePreload();
}

export function onPreloadToggle() {
    settings.preload = $('preload-on').checked;
    saveSettings();
    if (settings.preload) schedulePreload(); else abortPreload();
}
