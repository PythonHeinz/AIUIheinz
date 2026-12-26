/* lib/dashboard/send.js – Senden und Abbrechen: Systemprompt, Nachrichten, Optionen, Anfrage.
 * ES module (docs/MODULE.md): imports what it uses, exports what other files use. */

import { stopReading } from './speech.js';
import { $, Heinz, PV, vorlageFehler, bildAuftrag, kontextMitBildNotiz, quellenKurz } from './base.js';
import { buildMessages, buildOptions } from './build.js';
import { exitFull, setQuery, thinkEffort, thinkSend } from './caps.js';
import { t } from './i18n.js';
import { erledige, melde } from './meldungen.js';
import { appendKiMessage, appendLoadingMessage, appendUserMessage, renderChatFromHistory, setChips, setLoadingText, showProtoBtn, showStatsExtra, updateAssistantMessage } from './messages.js';
import { persistCurrent } from './persist.js';
import { requestExtra } from './requestjson.js';
import { perfColors, pulse } from './pixelbar.js';
import { KEEP_ALIVE, abortPreload, preloadKeyNow, unloadOthers } from './preload.js';
import { capsStates, exchangeText, paramsText } from './protocol.js';
import { settings, state } from './state.js';
import { frageFuerWissen, holeWissen, mitWissen, wissenJetzt } from './wissen.js';

// eigene Meldung statt Browser-Fenster (alert): die Glocke zeigt den Grund; sie verschwindet beim nächsten Senden oder nach dem Lesen
function bildHinweis(text, art) {
    if (!text) { erledige('bild-note'); return; }
    melde('bild-note', art ? { text, art } : { text });
}
import { checkServer, renderRing } from './status.js';

// ===== Senden / Abbrechen =====
export function setGenerating(on) {
    state.generating = on; state.gotToken = false;
    const sb = $('send-btn');
    sb.classList.toggle('stopping', on);
    document.body.classList.toggle('gen', on);
    sb.setAttribute('data-click', on ? 'abortGeneration' : 'askGemma');
    sb.querySelector('use').setAttribute('href', 'lib/icons.svg#i-' + (on ? 'stop' : 'send'));
    sb.title = t(on ? 'stopGen' : 'send');
    renderRing();
}
export function abortGeneration() {
    if (state.currentAbortController) state.currentAbortController.abort();
}

export function errText(err, prov) {
    if (err.code === 'ONLINE_BLOCKED') return t('onlineBlocked');
    if (err.code === 'NO_KEY') return t('needKey');
    if (err.http) {
        if (prov === 'ollama') return err.message + (err.http === 404 ? t('hint404') : t('hintCors'));
        return err.message + (err.http === 401 || err.http === 403 ? t('hintKey') : err.http === 429 ? t('hintLimit') : err.http === 404 ? t('hintNoModel') : '');
    }
    if (err instanceof TypeError) {
        return prov === 'ollama' ? t('connFail', { m: err.message }) : t('connFailGeneric', { n: (PV.get(prov) || {}).name || prov, m: err.message });
    }
    return err.message;
}
// Verlauf für das Modell: erzeugte Bilder und ihre Aufträge gehören nicht in den Kontext des Chatmodells
function kontextVerlauf() { return kontextMitBildNotiz(state.chatHistory, Heinz.lang); }
// Bild erzeugen (Schritt 3): Auftrag und Ergebnis stehen im Verlauf, Kosten und Kennzeichnung im Panel und an der Nachricht
async function erzeugeBild(text) {
    bildHinweis('');
    // Mit angehängtem Bild wird es bearbeitet (Bild plus Anweisung: Google, OpenRouter, WaveSpeed-Edit-Modelle); das Foto verlässt dazu das Gerät, deshalb vorher die Frage des Bildhinweises
    const ids = state.anhang ? state.anhang.ids() : []; let eingaben = [];
    if (ids.length) {
        if (!(await state.anhang.fragen(state.erzeugen.ziel()))) return;
        eingaben = (await state.anhang.nimm()).images;
    }
    const auftrag = bildAuftrag(text, state.chatHistory, Heinz.lang, state.erzeugen.grenze());   // Verlauf vor diesem Auftrag
    const userMsg = { role: 'user', content: text, gen: true }; if (ids.length) userMsg.medien = ids;
    state.chatHistory.push(userMsg);
    appendUserMessage(text, null, ids);
    if (ids.length) state.anhang.leeren();
    const platz = { medien: [], model: '' };
    const msgId = 'msg-' + Date.now();
    appendKiMessage(platz, msgId);
    setQuery(''); exitFull(); document.getElementById('query').blur();
    state.currentAbortController = new AbortController();
    setGenerating(true);
    try {
        const r = await state.erzeugen.erzeugen(auftrag.prompt, state.currentAbortController.signal, eingaben);
        state.chatHistory.push({ role: 'assistant', content: '', ki: true, medien: r.ids, verlauf: auftrag.n || undefined, engine: r.engine, model: r.model, usd: r.usd });
    } catch (e) {
        state.chatHistory.pop();
        setQuery(text); if (ids.length) state.anhang.setze(ids);
        if (!(e && e.name === 'AbortError')) bildHinweis(vorlageFehler(e, Heinz.lang, ids.length > 0) || (e && e.message) || String(e), 'fehler');
    }
    state.currentAbortController = null; setGenerating(false);
    persistCurrent();
    renderChatFromHistory();
}
export async function askGemma() {
    if (state.generating || state.speedTesting || state.seriesRunning) return;
    const contextText = document.getElementById('context').value.trim();
    const queryInput = document.getElementById('query');
    const queryText = queryInput.value.trim();
    const mode = settings.mode;
    const selectedModel = document.getElementById('model-select').value;

    if (!queryText) return;
    if (state.erzeugen && state.erzeugen.an()) return erzeugeBild(queryText);   // Bildmodus: der Text ist ein Bildauftrag
    stopReading();

    bildHinweis('');
    // Bild angehängt: prüfen, ob das Modell Bilder liest, dann der Hinweis „verlässt das Gerät“ (nur Engines außerhalb des Geräts)
    let bild = null;
    const an = state.anhang;
    if (an && an.ids().length) {
        const pr = await an.pruefen();
        if (!pr.ok) { bildHinweis(pr.grund); return; }
        if (!(await an.fragen())) return;
        bild = await an.nimm();
    }

    const preset = state.MODE_PRESETS[mode];
    if (preset.ctx === 'required' && !contextText) {
        const box = $('context');
        box.classList.add('req-warn');
        box.placeholder = t('ctxRequiredWarn');
        box.focus();
        return;
    }

    const useCtx = !!contextText && preset.ctx !== 'none';
    const note = useCtx ? t('ctxNote', { n: contextText.length }) : null;

    const wz = wissenJetzt();                                   // Wissensabfrage: null = aus, { lokal: false } = Online-Engine (keine Auszüge)
    const vorher = state.chatHistory.slice();                   // Verlauf vor der neuen Frage (für kurze Nachfragen)
    const note2 = wz && wz.lokal === false ? t('wissenLocal') : null;
    const userMsg = { role: 'user', content: queryText, note: note };
    if (bild && bild.ids.length) userMsg.medien = bild.ids;
    state.chatHistory.push(userMsg);
    appendUserMessage(queryText, note2 || note, userMsg.medien);
    if (bild) an.leeren();
    setQuery(''); exitFull(); queryInput.blur();

    abortPreload();
    const warmKey = preloadKeyNow();
    const fastUsed = !!settings.fast;
    let apiMessages = buildMessages(useCtx, contextText, kontextVerlauf());

    const msgId = 'msg-' + Date.now();
    appendLoadingMessage(msgId);
    const waitStart = Date.now();
    const waitTimer = setInterval(function () {
        const w = document.querySelector('#' + msgId + ' .wait-s');
        if (w) w.textContent = Math.round((Date.now() - waitStart) / 1000) + ' s';
    }, 1000);

    state.currentAbortController = new AbortController();
    setGenerating(true);
    let quellen = null;
    if (wz && wz.lokal !== false) {
        try {
            const k = await holeWissen(frageFuerWissen(queryText, vorher), wz, selectedModel, state.currentAbortController.signal, function (p) { setLoadingText(msgId, t('ph_' + p)); });
            if (k) { apiMessages = mitWissen(apiMessages, k); if (k.verwendet && k.verwendet.length) quellen = quellenKurz(k.verwendet); }
            setLoadingText(msgId, t('working') + ' ');
        } catch (err) {
            if (err && err.name === 'AbortError') {
                clearInterval(waitTimer); state.currentAbortController = null; setGenerating(false); state.chatHistory.pop();
                updateAssistantMessage(msgId, '*' + t('aborted') + '*'); persistCurrent(); return;
            }
            // die Suche ist fehlgeschlagen: ohne Auszüge antworten
            setLoadingText(msgId, t('wissenErr'));
        }
    }

    let outputBuffer = '';
    let finalStats = null;
    let aborted = false;
    let errorMsg = null;
    let renderTimer = null;

    const scheduleRender = function () {
        if (renderTimer) return;
        renderTimer = setTimeout(function () {
            renderTimer = null;
            updateAssistantMessage(msgId, outputBuffer, fastUsed);
        }, 60);
    };

    const prov = settings.provider;
    const opts = buildOptions(preset);
    const protoHead = paramsText() + capsStates();   // Momentaufnahme zum Sendezeitpunkt

    try {
        if (prov === 'ollama') await unloadOthers(selectedModel);
        if (bild) apiMessages = await an.bilderAnhaengen(apiMessages, kontextVerlauf());   // nach dem Wissen-Zusatz: Eintrag i des Verlaufs ist Nachricht offset + i
        const result = await PV.chat(prov, {
            model: selectedModel, messages: apiMessages, options: opts, keepAlive: KEEP_ALIVE, backend: settings.backend,
            reasoningEffort: thinkEffort(), thinking: thinkSend(), extra: requestExtra(),
            signal: state.currentAbortController.signal,
            onDelta: function (d) { outputBuffer += d; scheduleRender(); pulse.e = Math.min(1, pulse.e + 0.3); if (!state.gotToken) { state.gotToken = true; renderRing(); } if (state.eqPx) state.eqPx.wake(); }
        });
        finalStats = result.stats;
        if (bild) an.danach(result.stats, PV.lastExchange && PV.lastExchange.provider === prov ? PV.lastExchange.usage : null);
    } catch (err) {
        if (err.name === 'AbortError') aborted = true;
        else errorMsg = errText(err, prov);
    } finally {
        if (renderTimer) { clearTimeout(renderTimer); renderTimer = null; }
        clearInterval(waitTimer);
        state.currentAbortController = null;
        setGenerating(false);
    }

    if (outputBuffer) {
        let shown = outputBuffer;
        if (aborted) shown += fastUsed ? '\n\n' + t('aborted') : '\n\n*' + t('aborted') + '*';
        if (errorMsg) shown += fastUsed ? '\n\n' + t('error') + ' ' + errorMsg : '\n\n**' + t('error') + '** ' + errorMsg;
        if (finalStats && finalStats.finishReason === 'length' && !aborted) shown += fastUsed ? '\n\n' + t('cutLength') : '\n\n*' + t('cutLength') + '*';
        updateAssistantMessage(msgId, shown, fastUsed);
        const entry = fastUsed ? { role: 'assistant', content: outputBuffer, plain: true } : { role: 'assistant', content: outputBuffer };
        if (quellen) { entry.quellen = quellen; const dv = document.getElementById(msgId); if (dv) setChips(dv, quellen, outputBuffer); }
        state.chatHistory.push(entry);
        if (finalStats && !aborted && !errorMsg) state.preloadKey = warmKey;
        checkServer();
    } else {
        state.chatHistory.pop();  // keine Antwort: Frage nicht im Verlauf behalten
        if (bild) an.setze(bild.ids);   // das Bild bleibt angehängt, damit nichts verloren geht
        updateAssistantMessage(msgId, aborted
            ? '*' + t('aborted') + '*'
            : '**' + t('error') + '** ' + (errorMsg || (finalStats && finalStats.finishReason === 'length' ? t('cutLength') : t('noAnswer'))));
    }

    const protoText = protoHead + exchangeText(finalStats, PV.lastExchange && PV.lastExchange.provider === prov ? PV.lastExchange : null, errorMsg);
    const asDiv = document.getElementById(msgId);
    if (asDiv) { asDiv._proto = protoText; showProtoBtn(asDiv); }
    if (finalStats) {
        document.getElementById('dash-p-tok').innerText = finalStats.promptTokens || 0;
        document.getElementById('dash-a-tok').innerText = finalStats.outputTokens || 0;
        document.getElementById('dash-start').innerText = (((finalStats.loadMs || 0) + (finalStats.promptMs || 0)) / 1000).toFixed(1);
        document.getElementById('dash-speed').innerText = finalStats.tokensPerSec ? finalStats.tokensPerSec.toFixed(1) : '–';
        state.lastStats = finalStats; showStatsExtra(finalStats);
        perfColors();
    }

    persistCurrent();
}
