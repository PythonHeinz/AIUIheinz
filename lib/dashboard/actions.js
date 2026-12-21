/* lib/dashboard/actions.js – Zuordnung der Bedienelemente zu den Funktionen der Seite (ersetzt die Inline-Handler).
 * ES module (docs/MODULE.md): imports what it uses, exports what other files use. */

import { $, setzeVibration, tipp } from './base.js';
import { renderModelSheet, setThink, thinkPop, toggleFull, updateCtxCount } from './caps.js';
import { loadModels } from './config.js';
import { newChat, renameCurrent, renderSavedList, selDelete, selEnd, toggleChatScope, toggleChatSort } from './conversations.js';
import { addEngine, onBackend, onEngineName, onModelFree, onOnlineToggle, onProvider, onProviderKey, onProviderUrl, removeEngineTap } from './engine.js';
import { cleanMedia, closeAll, exportBackup, importBackup, openDrawer, menuBack, openMenu, openModels, setTheme, showPage } from './menu.js';
import { copyWholeChat, jumpBottom } from './messages.js';
import { saveConfig, saveOwnPerson } from './configs.js';
import { loadLastStand, onSlider, resetParams, resetPrompt } from './params.js';
import { persistCurrent } from './persist.js';
import { onModelChange, onPreloadToggle, toggleLang, updateModeUI } from './preload.js';
import { copyParams } from './protocol.js';
import { openModelsFromPanel, unlockOnline } from './quick.js';
import { abortGeneration, askGemma } from './send.js';
import { srPlan, srStart, srStop } from './series.js';
import { copySysPrompt, onFast, onOwnPromptInput, onThreads, pwTab, resetRuntime } from './settings.js';
import { startListening } from './speech.js';
import { applyBestThreads, copySpeedTest, startSpeedTest, stopSpeedTest } from './speedtest.js';
import { state } from './state.js';
import { doUpdate } from './update.js';

// A handler gets (arg, el, event): arg = data-arg (text or undefined), el = the element that carries the data attribute.
function reload() { location.reload(); }
function pickBackupFile() { $('bk-file').click(); }
function openModelsFromPanelIfAny() { if (state.MODELS.length) openModelsFromPanel(); }
function toggleFastCard(el) { const c = $('fastn-card'); c.hidden = !c.hidden; el.classList.toggle('open', !c.hidden); }
// Quelltext mit einem Tipp leeren; das Eingabeereignis sichert den leeren Stand (Unterhaltung, Entwurf) wie nach Tippen.
function clearContext() { const el = document.getElementById('context'); el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); }
function onContextInput(el) { persistCurrent(); el.classList.remove('req-warn'); updateCtxCount(); }
const ACTIONS = {
    // Kopfzeile, Menü, Seiten, Ansicht (menu.js, preload.js, update.js)
    openMenu: () => openMenu(), openDrawer: () => openDrawer(), openModels: () => openModels(), closeAll: () => closeAll(),
    showPage: (a) => showPage(a), menuBack: () => menuBack(), setTheme: (a) => setTheme(a), toggleLang: () => toggleLang(), doUpdate: () => doUpdate(),
    cleanMedia: () => cleanMedia(), exportBackup: () => exportBackup(), importBackup: (a, el) => importBackup(el), pickBackupFile: () => pickBackupFile(),
    reload: () => reload(),
    // Chat, Eingabe, Unterhaltungen (send.js, messages.js, conversations.js, speech.js)
    askGemma: () => askGemma(), abortGeneration: () => abortGeneration(), startListening: () => startListening(),
    newChat: (a) => newChat(a === 'true'), copyWholeChat: (a, el) => copyWholeChat(el), jumpBottom: () => jumpBottom(),
    renameCurrent: () => renameCurrent(), renderSavedList: () => renderSavedList(), toggleChatScope: () => toggleChatScope(),
    toggleChatSort: () => toggleChatSort(), selDelete: () => selDelete(), selEnd: () => selEnd(),
    onContextInput: (a, el) => onContextInput(el), clearContext: () => clearContext(), toggleFull: (a) => toggleFull(a),
    // Modell, Person, Regler, Prompt (preload.js, caps.js, quick.js, settings.js)
    onModelChange: () => onModelChange(), updateModeUI: () => updateModeUI(), loadModels: () => loadModels(), renderModelSheet: () => renderModelSheet(),
    openModelsFromPanel: () => openModelsFromPanel(), openModelsFromPanelIfAny: () => openModelsFromPanelIfAny(),
    setThink: (a) => setThink(a), thinkPop: () => thinkPop(), pwTab: (a) => pwTab(a),
    onOwnPromptInput: () => onOwnPromptInput(), copySysPrompt: () => copySysPrompt(),
    onSlider: () => onSlider(), resetParams: () => resetParams(), resetPrompt: () => resetPrompt(), resetRuntime: () => resetRuntime(), loadLastStand: () => loadLastStand(), saveConfig: () => saveConfig(), saveOwnPerson: () => saveOwnPerson(), 
    copyParams: () => copyParams(), onThreads: () => onThreads(), onFast: () => onFast(),
    onVibration: (a, el) => { setzeVibration(el.checked); if (el.checked) tipp(); },
    toggleFastCard: (a, el) => toggleFastCard(el), onPreloadToggle: () => onPreloadToggle(),
    // Engines und Online (engine.js, quick.js)
    onOnlineToggle: () => onOnlineToggle(), unlockOnline: () => unlockOnline(), addEngine: () => addEngine(), onEngineName: () => onEngineName(),
    onProvider: () => onProvider(), onBackend: () => onBackend(), onProviderUrl: () => onProviderUrl(), onProviderKey: () => onProviderKey(),
    onModelFree: () => onModelFree(), removeEngineTap: () => removeEngineTap(),
    // Testreihen, Tempo-Test (series.js, speedtest.js)
    srPlan: () => srPlan(), srStart: (a) => srStart(a === 'true' ? true : undefined), srStop: () => srStop(),
    startSpeedTest: () => startSpeedTest(), stopSpeedTest: () => stopSpeedTest(), applyBestThreads: () => applyBestThreads(), copySpeedTest: () => copySpeedTest()
};
// One listener per event kind for the whole page; goes up from the target like a bubbling inline handler would.
['click', 'input', 'change'].forEach(function (type) {
    const attr = 'data-' + type;
    document.addEventListener(type, function (e) {
        for (let el = e.target instanceof Element ? e.target : null; el; el = el.parentElement) {
            const name = el.getAttribute(attr);
            if (name === null) continue;
            const fn = ACTIONS[name];
            if (!fn) { console.error('Unknown action: ' + name); continue; }
            fn(el.getAttribute('data-arg') === null ? undefined : el.getAttribute('data-arg'), el, e);
        }
    });
});
