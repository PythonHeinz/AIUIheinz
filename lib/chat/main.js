/* lib/chat/main.js – Einstiegsmodul des Chat (chat.html lädt nur dieses Modul).
 * Opens the store, takes over the saved state, wires the page and starts it; reports data-heinz-chat=ready on <html> when built (tests wait for it).
 * ES module (docs/MODULE.md). */

import './actions.js';
import { $, Heinz, HeinzCaps, HeinzStore, PV, baueAnhang, baueErzeugen, onCodeCopy } from './base.js';
import { initWissen } from './wissen.js';
import { initPerson } from './person.js';
import { entwurfStart, entwurfVerwerfen } from './entwurf.js';
import { teilenStart } from './teilen.js';
import { melde, startMeldungen, zeichneGlocke } from './meldungen.js';
import { chatAct, newChat, persist, renderHist, save, selDelete, selEnd } from './conversations.js';
import { t, tx } from './i18n.js';
import { applyChatConfig, loadModels, pickEngine, pickModel, renderSheet } from './model.js';
import { autosize, send } from './send.js';
import { state } from './state.js';
import { vorlesenTippen } from './vorlesen.js';
import { checkStatus, onlineAnswer, pv } from './status.js';
import { head, renderLog, onBildText, onTeilenText } from './view.js';

// Engine and model come only from the configuration of the Chat (assigned one or built-in default); nothing is taken over from the dashboard.
// heinz_slim keeps only the id of the open conversation (older provider/model entries there are not read).
function initState() {
    var saved = Heinz.lsGet('heinz_slim', null);
    state.S = { provider: 'ollama', model: '', chat: saved && +saved.chat ? +saved.chat : 0 };
    applyChatConfig();
    state.chats = HeinzStore.get('heinz_slim_chats', []);
    if (!Array.isArray(state.chats)) state.chats = [];
    state.cur = state.chats.filter(function (c) { return c.id === state.S.chat; })[0] || null;
    state.msgs = state.cur ? state.cur.messages.slice() : [];
}
function openModelSheet() { Heinz.sheetOpen('sh-model'); renderSheet(); loadModels(); }
function heinzChatMain() {
    initState();
    Heinz.ringLogo($('ring-logo'));
    setInterval(function () { if (!document.hidden && !state.gen) checkStatus(); }, 5000);
    // Kommt die Seite wieder in den Vordergrund (Zurück von „Konfigurationen“, App-Wechsel), kann dort eine andere Konfiguration zugewiesen worden sein: neu lesen (04.12.2026).
    var cfgKey = function () { var c = PV.chatConfig(); return [c.id, c.provider, c.model, PV.chatPerson()].join('|'); }, lastCfg = cfgKey();
    var frisch = function () { if (document.hidden || state.gen) return; var k = cfgKey(); if (k === lastCfg) return; lastCfg = k; applyChatConfig(); head(); renderSheet(); checkStatus(); };
    document.addEventListener('visibilitychange', frisch); window.addEventListener('pageshow', frisch);

    // ---- wiring ----
    $('send').onclick = send; $('q').addEventListener('input', autosize);
    state.erzeugen = baueErzeugen({ PV: PV, sprache: function () { return Heinz.lang; }, daten: function () { return HeinzCaps.data(); }, nurLesen: true, meldung: function (text) { melde('chat-note', { text: text, art: 'warn', instanz: 'ersatz' }); }, wo: $('thumbs'), eingabe: $('q'), senden: $('send'), wurzel: document.body });
    // Plus-Knopf (wie im Dashboard, Wunsch 01.12.2026): Menü mit Kamera, Galerie, Bild erzeugen und Bildeinstellungen (öffnet das Fenster); bei Bildmodus an ein X, das den Modus beendet.
    // Der Funken-Knopf bleibt unsichtbar im DOM und trägt den Zustand. Der Fänger muss vor dem Menü des Anhangs registriert sein.
    var genKnopf = function () { return document.querySelector('.gen-knopf'); };
    $('attach').addEventListener('click', function (ev) { if (document.body.classList.contains('gen-bild') && genKnopf()) { ev.stopImmediatePropagation(); genKnopf().click(); } });
    var plusTx = { en: ['Create image', 'Image settings'], de: ['Bild erzeugen', 'Bildeinstellungen'] };
    state.anhang = baueAnhang({ zusatz: function () { var tx = plusTx[Heinz.lang === 'de' ? 'de' : 'en']; return [
            { symbol: 'i-sparkle', text: tx[0], tun: function () { if (genKnopf()) genKnopf().click(); } },
            { symbol: 'i-sliders', text: tx[1], tun: function () { state.erzeugen.einstellungen(); } }]; }, PV: PV, sprache: function () { return Heinz.lang; }, daten: function () { return HeinzCaps.data(); }, knopf: $('attach'), leiste: $('thumbs'), kosten: $('costline'), hinweis: $('bild-ask'), bildLesen: function () { return PV.chatSlot('bildLesen'); }, meldung: function (text) { melde('chat-note', { text: text, art: 'warn', instanz: 'ersatz-lesen' }); },
        wohin: function () { return { provider: state.S.provider, model: state.S.model, zeichen: $('q').value.length }; } });
    $('mod').onclick = openModelSheet;
    $('ask-yes').onclick = function () { onlineAnswer(true); }; $('ask-no').onclick = function () { onlineAnswer(false); };
    $('hist').onclick = function () { persist(); renderHist(); Heinz.sheetOpen('sh-hist'); };
    $('new').onclick = newChat;
    $('eng').addEventListener('click', function (e) { var b = e.target.closest('[data-eng]'); if (b) pickEngine(b.getAttribute('data-eng')); });
    $('models').addEventListener('click', function (e) { var b = e.target.closest('[data-model]'); if (b) pickModel(b.getAttribute('data-model')); });
    $('free').addEventListener('change', function () { var v = $('free').value.trim(); if (v) pickModel(v); });
    $('chats').addEventListener('click', function (e) {
        var a = e.target.closest('[data-act]'); if (a) { chatAct(a.getAttribute('data-act'), +a.getAttribute('data-id'), a); return; }
    });
    $('sel-del').addEventListener('click', selDelete); $('sel-x').addEventListener('click', selEnd);
    $('log').addEventListener('click', function (e) { if (onBildText(e) || onTeilenText(e)) return; if (e.target.closest('[data-setup]')) { openModelSheet(); return; } if (onCodeCopy(e, Heinz.copy)) return; if (e.target.closest('[data-vl]')) { vorlesenTippen(); return; } var b = e.target.closest('[data-cp]'); if (b) Heinz.copy(state.msgs[+b.getAttribute('data-cp')].content).then(function () { b.innerHTML = '<svg class="i sm"><use href="/lib/icons.svg#i-check"/></svg>'; }); });
    Heinz.onLang(function () { head(); renderLog(state.gen); renderSheet(); $('mv-h').textContent = t('mvTitle'); $('mv-close').textContent = t('mvClose'); $('mv-more').textContent = t('mvMore'); zeichneGlocke(); });
    function fit() { if (window.visualViewport) document.documentElement.style.setProperty('--appH', Math.round(visualViewport.height * visualViewport.scale) + 'px'); }
    if (window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); } fit();
    initPerson(initWissen());
    head(); renderLog(); autosize();
    $('mv-h').textContent = t('mvTitle'); $('mv-close').textContent = t('mvClose'); $('mv-more').textContent = t('mvMore');
    fetch('/lib/data/meldungen.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (tab) { startMeldungen(tab, { draftDiscard: entwurfVerwerfen }); });
    entwurfStart();   // angefangene Nachricht und Stelle in der Unterhaltung kommen zurück (lib/chat/entwurf.js)
    teilenStart();   // „Teilen › Heinz UI“: geteilter Inhalt wird zur neuen Unterhaltung mit der Person „Leser“ (lib/chat/teilen.js); ohne ?teilen= tut es nichts
    // storage problems (IndexedDB missing, full, copy failed) stay visible, not silent
    HeinzStore.onProblem(function (p) { melde('store-note', { text: tx('st_' + p.code), instanz: p.code }); });
    document.documentElement.setAttribute('data-heinz-chat', 'ready');
}
HeinzStore.open().then(heinzChatMain, heinzChatMain);
