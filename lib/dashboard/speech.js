/* lib/dashboard/speech.js – Diktat und Vorlesen.
 * ES module (docs/MODULE.md): imports what it uses, exports what other files use. */

import { setQuery } from './caps.js';
import { halt, kiStimmeText, vorlesen } from './base.js';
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
function lastAssistantText() {
    for (let i = state.chatHistory.length - 1; i >= 0; i--) {
        if (state.chatHistory[i].role === 'assistant') return state.chatHistory[i].content;
    }
    return '';
}
function speakResponse() {
    vorlesen(lastAssistantText(), { lang: settings.lang, an: () => updateReadBtn(true), aus: () => updateReadBtn(false), ki: () => kennzeichne(true) });
}
/* Kennzeichnung neben dem Knopf, solange die KI-Stimme spricht. */
function kennzeichne(an) {
    document.querySelectorAll('.msg-ai').forEach((e) => e.remove());
    if (!an) return;
    document.querySelectorAll('.msg:last-child .msg-read').forEach((b) => b.after(Object.assign(document.createElement('small'), { className: 'msg-ai', textContent: kiStimmeText(settings.lang) })));
}
export function updateReadBtn(on) {
    if (!on) kennzeichne(false);
    state.speaking = on;
    document.querySelectorAll('.msg-read use').forEach(function (u) { u.setAttribute('href', 'lib/icons.svg#i-' + (on ? 'stop' : 'volume')); });
    if (state.eqPx) state.eqPx.wake();
}
export function toggleRead() { if (state.speaking) stopReading(); else speakResponse(); }
export function stopReading() { halt(); updateReadBtn(false); }
