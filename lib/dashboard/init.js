/* lib/dashboard/init.js – Start der Seite: Daten laden, gespeicherte Einstellungen und Unterhaltung einsetzen, Oberfläche aufbauen.
 * ES module (docs/MODULE.md): called once by main.js. Reports "ready" on window.HeinzDashboard (facade, main.js). */

import { $, Heinz, HeinzCaps, HeinzDashboardData, HeinzPersonas, HeinzStore, PV } from './base.js';
import { autosize, renderCaps, renderModelSheet, renderQuick, renderThink, updateChatBar, updateCtxCount } from './caps.js';
import { fillModelSelect, loadModels } from './config.js';
import { renderSavedList, saveCurrentToList } from './conversations.js';
import { fillProviderSelect, normalizeMode, renderEngineUI } from './engine.js';
import { entwurfAnwenden, entwurfBereit, entwurfLaden, entwurfScroll, entwurfVerwerfen } from './entwurf.js';
import { hooks } from './hooks.js';
import { applyI18n, t } from './i18n.js';
import { setSheetTitle } from './menu.js';
import { chatBox, renderChatFromHistory } from './messages.js';
import { applySavedParams, onSlider, startOnHeinz } from './params.js';
import { initPad, repaintPad } from './pad.js';
import { showStoreProblem, saveSettings } from './persist.js';
import { startMeldungen, zeichneGlocke } from './meldungen.js';
import { applyModelConfig, renderConfigs } from './configs.js';
import { applyModeStyling, onModelChange, pickPerson, renderMarks, schedulePreload, updateLangBtn } from './preload.js';
import { pickEngine } from './quick.js';
import { askGemma } from './send.js';
import { srGate, srPlan, srRestore } from './series.js';
import { initRequestJson, renderRequestJson } from './requestjson.js';
import { loadThreads, renderPrompts } from './settings.js';
import { setSliders } from './sliders.js';
import { renderSpeedTest } from './speedtest.js';
import { settings, state } from './state.js';
import { checkServer } from './status.js';
import { showVersion } from './update.js';
import { bildZeile, initBild, initSlots, zeigeBildSeite } from './bild.js';
import { initWissen, repaintWissen } from './wissen.js';

// ===== Rückrufe für die unteren Dateien (hooks.js): vor dem ersten Aufruf registriert =====
hooks.on('applyModelConfig', applyModelConfig);
hooks.on('applyUIFromSettings', applyUIFromSettings);
hooks.on('askGemma', askGemma);
hooks.on('onModelChange', onModelChange);
hooks.on('pickEngine', pickEngine);
hooks.on('renderMarks', renderMarks);
hooks.on('pickPerson', pickPerson);
hooks.on('renderConfigs', renderConfigs);
hooks.on('renderModelSheet', renderModelSheet);
hooks.on('renderPrompts', renderPrompts);
hooks.on('renderRequestJson', renderRequestJson);
hooks.on('renderQuick', renderQuick);
hooks.on('renderSavedList', renderSavedList);
hooks.on('bildZeile', bildZeile);
hooks.on('zeigeBildSeite', zeigeBildSeite);
hooks.on('repaintLang', function () {
    const ph = chatBox.querySelector('.placeholder');
    if (ph && !state.chatHistory.length) ph.textContent = ph.getAttribute('data-new') ? t('readyNew') : t('ready');
    applyModeStyling();
    renderSavedList();
    renderEngineUI();
    setSheetTitle(); updateCtxCount();
    zeichneGlocke(); repaintWissen(); repaintPad();
});
hooks.on('schedulePreload', schedulePreload);
hooks.on('srGate', srGate);
hooks.on('srPlan', srPlan);
hooks.on('updateChatBar', updateChatBar);

// ===== Start =====
export function applyUIFromSettings() {
    settings.mode = normalizeMode(settings.mode);
    fillModelSelect();
    loadThreads();
    $('mode-select').value = settings.mode;
    fillProviderSelect();
    renderEngineUI();
    updateLangBtn();
    applyI18n();
}
// Daten aus lib/data einsetzen (Texte, Modi, Prüfsätze); Persona-Werte kommen aus lib/personas.js.
function applyDashboardData(D) {
    state.I18N = D.i18n;
    state.PROMPTS = {};
    ['en', 'de'].forEach(function (l) {
        state.PROMPTS[l] = Object.assign({}, D.modes.prompts[l]);
        state.PROMPTS[l].wilson = HeinzPersonas.get('wilson').system;   // personas live outside the models: lib/personas.js
        state.PROMPTS[l].heinz = HeinzPersonas.get('heinz').system;
    });
    state.MODE_PRESETS = {};
    Object.keys(D.modes.presets).forEach(function (m) {
        const d = D.modes.presets[m], p = d.persona ? HeinzPersonas.get(d.persona) : null, o = {};
        if (p) { o.temp = p.options.temperature; o.top_p = p.options.top_p; o.top_k = p.options.top_k; o.model = p.model; o.alt = p.alt; o.stop = p.stop; o.lines = p.lines; }
        Object.keys(d).forEach(function (k) { if (k !== 'persona') o[k] = d[k]; });
        state.MODE_PRESETS[m] = o;
    });
    state.ST_SHORT = D.bench.speedtest.short;
    state.ST_LONG = D.bench.speedtest.longIntro + D.bench.speedtest.longFill.repeat(D.bench.speedtest.longRepeat);
    state.SR_AXES = D.bench.seriesAxes;
}
export async function initDashboard() {
    await HeinzStore.open();
    HeinzStore.onProblem(showStoreProblem);
    const D = await HeinzDashboardData.load();
    applyDashboardData(D);
    startMeldungen(D.meldungen, { draftDiscard: function () { entwurfVerwerfen(); } });
    const s = HeinzStore.get('heinz_settings', {});
    if (s.model) settings.model = s.model;
    const prevMode = normalizeMode(s.mode || 'heinz');   // die App startet immer auf Heinz; die letzte Person liefert nur die Startwerte der Regler
    if (s.lang === 'de' || s.lang === 'en') settings.lang = s.lang;
    settings.theme = Heinz.theme;
    // Die frühere Quellenwahl (Modell/Modus/Eigene, „Nur Modus-Vorgaben“) gibt es nicht mehr. Ihre Schlüssel werden nicht gelöscht
    // (Rückfall), aber weder gelesen noch benutzt: sie bleiben nur beim Speichern erhalten.
    ['sysSrc', 'paramSrcBy', 'modesOnly', 'ownSystem', 'useDefault', 'personasExternal'].forEach(function (k) { if (k in s) settings[k] = s[k]; });
    settings.ownPrompt = typeof s.ownPrompt === 'string' ? s.ownPrompt : '';
    settings.ownOn = !!s.ownOn; settings.toneOn = !!s.toneOn;
    settings.reqJson = typeof s.reqJson === 'string' ? s.reqJson : '';   // Request-JSON / Custom Overrides (requestjson.js)
    settings.preload = s.preload !== false;
    settings.fast = !!s.fast;
    if (s.backend === 'gpu') settings.backend = 'gpu';
    if (s.modelByProvider && typeof s.modelByProvider === 'object') settings.modelByProvider = s.modelByProvider;
    if (s.provider && PV.get(s.provider) && (PV.get(s.provider).local || PV.onlineAllowed())) settings.provider = s.provider;
    if (typeof s.bildLesenErsatz === 'string') settings.bildLesenErsatz = s.bildLesenErsatz;
    if (typeof s.bildLesen === 'string') settings.bildLesen = s.bildLesen;   // Platz „Bild lesen“ der Konfiguration (bild.js)
    if (s.fastN > 0) settings.fastN = parseInt(s.fastN, 10);
    if (s.threads && typeof s.threads === 'object') settings.threads = s.threads;
    // einmalige Bereinigung (24.11.2026), siehe lib/providers.js: gespeicherte Threads über 4 entfallen, danach gilt der Standard 2
    if (s.threadsFixed) settings.threadsFixed = 1;
    else { Object.keys(settings.threads).forEach(function (k) { if (settings.threads[k] > 4 || settings.threads[k] === 0) delete settings.threads[k]; }); settings.threadsFixed = 1; saveSettings(); }
    if (s.params && isFinite(s.params.temp)) settings.params = s.params;
    if (s.modelParams && typeof s.modelParams === 'object') settings.modelParams = s.modelParams;
    if (s.lastStand && typeof s.lastStand === 'object') settings.lastStand = s.lastStand;
    if (s.thinkBy && typeof s.thinkBy === 'object') settings.thinkBy = s.thinkBy;

    const draft = entwurfLaden();   // Entwurf jünger als 12 Stunden (lib/dashboard/entwurf.js): Eingabe, Quelltext, Person kommen zurück
    const cur = HeinzStore.get('heinz_current', null);
    if (cur && Array.isArray(cur.messages) && cur.messages.length) {
        if (cur.provider && PV.get(cur.provider) && (PV.get(cur.provider).local || PV.onlineAllowed())) settings.provider = cur.provider;
        settings.model = cur.model || settings.model;
        state.chatHistory = cur.messages;
        state.currentSavedId = cur.savedId || null; state.currentName = cur.name || '';
        $('context').value = cur.context || '';
        if (normalizeMode(cur.mode || 'heinz') !== 'heinz' && !(draft && draft.person === normalizeMode(cur.mode))) {
            // Die App startet auf Heinz: die offene Unterhaltung einer anderen Person geht unter ihrer Person in die Liste (nichts geht verloren).
            // Ausnahme: der Entwurf gehört zu genau dieser Person, dann bleibt ihre Unterhaltung offen und die Person kommt zurück.
            settings.mode = normalizeMode(cur.mode);
            saveCurrentToList();
            state.chatHistory = []; state.currentSavedId = null; state.currentName = ''; $('context').value = '';
            HeinzStore.remove('heinz_current');
        }
    }

    // Engine und Modell kommen immer als Paar: Wurde die gespeicherte Engine abgelehnt (zum Beispiel Online aus),
    // gehört das gespeicherte Modell zu einer anderen Engine und wird nicht übernommen.
    const modelOwner = (cur && Array.isArray(cur.messages) && cur.messages.length && cur.provider) ? cur.provider : (s.provider || 'ollama');
    if (settings.provider !== modelOwner) settings.model = (settings.modelByProvider && settings.modelByProvider[settings.provider]) || '';

    // Regler: gespeicherte Werte, sonst Vorgabe der letzten Person; danach Start auf Heinz auf seiner Vorgabe
    const pr = state.MODE_PRESETS[prevMode] || state.MODE_PRESETS.heinz;
    const pm = settings.params || { temp: pr.temp || 0.7, topp: pr.top_p || 0.9, topk: pr.top_k || 40, ctx: 8192 };
    setSliders(pm.temp, pm.topp, pm.topk, pm.ctx || 8192);
    settings.params = { temp: pm.temp, topp: pm.topp, topk: pm.topk, ctx: pm.ctx || 8192 };
    startOnHeinz(prevMode);

    applyUIFromSettings(); applySavedParams(); initWissen(); initBild(); initSlots(); initRequestJson(); initPad(onSlider);
    entwurfAnwenden(draft);   // Phase 1: Eingabe, Quelltext, Person, Prompt, Ton (die zugeordnete Konfiguration überschreibt sie nicht)
    renderChatFromHistory();
    entwurfScroll(draft);
    renderSavedList();
    autosize(); updateCtxCount();
    checkServer();
    if (HeinzCaps) HeinzCaps.load().then(function () { renderQuick(); renderCaps(); renderThink(); });
    const modelleGeladen = loadModels().then(schedulePreload);
    entwurfBereit(draft, modelleGeladen);   // Phase 2 und Start des Sicherns
    setInterval(function () { if (!document.hidden) checkServer(); }, 10000);   // Ampel folgt dem echten Zustand (z. B. Modell geht nach keep_alive schlafen)
    showVersion();
    const lastSt = HeinzStore.get('heinz_speedtest', null);
    if (lastSt && Array.isArray(lastSt.rows)) { state.stRows = lastSt.rows; state.stMeta = lastSt.meta; renderSpeedTest(); }
    srRestore();
    window.HeinzDashboard.ready = true;
}
