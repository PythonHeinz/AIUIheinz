/* lib/dashboard/speech.js – Diktat und Vorlesen.
 * ES module (docs/MODULE.md): imports what it uses, exports what other files use. */

import { setQuery } from './caps.js';
import { PV } from './base.js';
import { SPEECH_LANG } from './engine.js';
import { t } from './i18n.js';
import { settings, state } from './state.js';

// ===== Sprache ein/aus =====
export function startListening() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return alert(t('micUnsupported'));
    const recognition = new Recognition();
    recognition.lang = SPEECH_LANG[settings.lang];
    const micBtn = document.querySelector('.voice-btn');
    micBtn.classList.add('rec');
    recognition.onresult = (e) => { setQuery(e.results[0][0].transcript); };
    recognition.onend = () => { micBtn.classList.remove('rec'); };
    recognition.onerror = () => { micBtn.classList.remove('rec'); };
    recognition.start();
}
function pickVoice(langTag) {
    const voices = (window.speechSynthesis.getVoices && window.speechSynthesis.getVoices()) || [];
    const norm = function (v) { return (v.lang || '').toLowerCase().replace('_', '-'); };
    const full = langTag.toLowerCase();
    const base = full.split('-')[0];
    const matches = voices.filter(v => norm(v).startsWith(base));
    return matches.find(v => v.localService && norm(v) === full)
        || matches.find(v => v.localService)
        || matches.find(v => norm(v) === full)
        || matches[0] || null;
}
function speechText(md) {
    return md
        .replace(/```[\s\S]*?(?:```|$)/g, ' ')
        .replace(/`([^`]*)`/g, '$1')
        .replace(/[*_#>|~]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
function lastAssistantText() {
    for (let i = state.chatHistory.length - 1; i >= 0; i--) {
        if (state.chatHistory[i].role === 'assistant') return state.chatHistory[i].content;
    }
    return '';
}
function speakResponse() {
    const text = speechText(lastAssistantText());
    if (!text) return;
    if (PV.defaultVoice().startsWith('own:')) return speakOwn(text);
    window.speechSynthesis.cancel();
    const tag = SPEECH_LANG[settings.lang];
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = tag;
    const voice = pickVoice(tag);
    if (voice) utter.voice = voice;
    utter.onstart = function () { updateReadBtn(true); };
    utter.onend = utter.onerror = function () { updateReadBtn(false); };
    window.speechSynthesis.speak(utter);
}
/* Eigene Standardstimme (Seite „Stimmen“): KI-Stimme über die Anbieterschicht; ohne „Online erlauben“, Schlüssel oder Dienst spricht der Browser. */
const OWN_ERR = {
    en: { ask: 'Your own voice: the recording and this answer ({n} characters) are sent to OpenRouter, estimated {usd}. Send? (asked once per session)', unknown: 'price unknown', fail: 'Your own voice failed: ' },
    de: { ask: 'Eigene Stimme: Aufnahme und diese Antwort ({n} Zeichen) gehen an OpenRouter, geschätzt {usd}. Senden? (einmal je Sitzung)', unknown: 'Preis unbekannt', fail: 'Die eigene Stimme ging nicht: ' },
};
let lauf = 0;
async function speakOwn(text) {
    const my = ++lauf, L = OWN_ERR[settings.lang] || OWN_ERR.en;
    updateReadBtn(true);
    const sprich = () => PV.speak(null, text, { lang: settings.lang, onAudio: () => { if (my === lauf) kennzeichne(true); } });
    try {
        try { await sprich(); }
        catch (e) {
            if (e.code !== 'CONFIRM_NEEDED') throw e;
            const summe = e.usd === null ? null : (e.usd / e.chars) * text.length;   // e.* gilt für den ersten Abschnitt, gefragt wird für die ganze Antwort
            const usd = summe === null ? L.unknown : (summe < 0.01 ? '< 0.01 $' : summe.toFixed(2) + ' $');
            if (my === lauf && window.confirm(L.ask.replace('{n}', text.length).replace('{usd}', usd))) { PV.confirmSpeechCost(); await sprich(); }
        }
    } catch (e) { if (my === lauf) window.alert(L.fail + (e.message || e.code)); }
    if (my === lauf) updateReadBtn(false);
}
/* Kennzeichnung neben dem Knopf, solange die KI-Stimme spricht. */
function kennzeichne(an) {
    document.querySelectorAll('.msg-ai').forEach((e) => e.remove());
    if (!an) return;
    document.querySelectorAll('.msg:last-child .msg-read').forEach((b) => b.after(Object.assign(document.createElement('small'), { className: 'msg-ai', textContent: settings.lang === 'de' ? 'KI-Stimme' : 'AI voice' })));
}
export function updateReadBtn(on) {
    if (!on) kennzeichne(false);
    state.speaking = on;
    document.querySelectorAll('.msg-read use').forEach(function (u) { u.setAttribute('href', 'lib/icons.svg#i-' + (on ? 'stop' : 'volume')); });
    if (state.eqPx) state.eqPx.wake();
}
export function toggleRead() { if (state.speaking) stopReading(); else speakResponse(); }
export function stopReading() { lauf++; PV.stopSpeaking(); window.speechSynthesis.cancel(); updateReadBtn(false); }
