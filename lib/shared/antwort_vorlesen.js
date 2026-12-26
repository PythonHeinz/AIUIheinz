/* lib/shared/antwort_vorlesen.js – eine Antwort vorlesen (Vorlese-Knopf in Heinz Chat und Heinz Dashboard).
 * Eigene Standardstimme (Seite „Stimmen“) als KI-Stimme über die Anbieterschicht, sonst die Stimme des Browsers.
 * ES module (docs/MODULE.md): imports what it uses, exports what other files use. */

import { HeinzProviders as PV } from '../providers.js';

const TAG = { en: 'en-US', de: 'de-DE' };
const TEXTE = {
    en: { ai: 'AI voice', ask: 'Your own voice: the recording and this answer ({n} characters) are sent to OpenRouter, estimated {usd}. Send? (asked once per session)', unknown: 'price unknown', fail: 'Your own voice failed: ' },
    de: { ai: 'KI-Stimme', ask: 'Eigene Stimme: Aufnahme und diese Antwort ({n} Zeichen) gehen an OpenRouter, geschätzt {usd}. Senden? (einmal je Sitzung)', unknown: 'Preis unbekannt', fail: 'Die eigene Stimme ging nicht: ' },
};
export const kiStimmeText = (lang) => (TEXTE[lang] || TEXTE.en).ai;

export function sprechText(md) {
    return String(md || '')
        .replace(/```[\s\S]*?(?:```|$)/g, ' ')
        .replace(/`([^`]*)`/g, '$1')
        .replace(/[*_#>|~]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
function browserStimme(tag) {
    const alle = (window.speechSynthesis.getVoices && window.speechSynthesis.getVoices()) || [];
    const norm = (v) => (v.lang || '').toLowerCase().replace('_', '-');
    const voll = tag.toLowerCase(), basis = voll.split('-')[0];
    const passt = alle.filter((v) => norm(v).startsWith(basis));
    return passt.find((v) => v.localService && norm(v) === voll) || passt.find((v) => v.localService) || passt.find((v) => norm(v) === voll) || passt[0] || null;
}

let lauf = 0, ende = null;   // ende: meldet dem letzten Aufrufer, dass nichts mehr läuft
export function halt() {
    lauf++; PV.stopSpeaking(); if (window.speechSynthesis) window.speechSynthesis.cancel();
    const f = ende; ende = null; if (f) f();
}
// opts: { lang, an(), aus(), ki() }: an = es läuft, ki = die KI-Stimme ist zu hören, aus = fertig oder angehalten
export async function vorlesen(md, opts) {
    const text = sprechText(md);
    if (!text) return;
    halt();
    const my = lauf, lang = opts.lang === 'de' ? 'de' : 'en', L = TEXTE[lang];
    const fertig = () => { if (my !== lauf) return; ende = null; opts.aus(); };
    ende = opts.aus;
    if (!PV.defaultVoice().startsWith('own:')) {
        if (!window.speechSynthesis) return fertig();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = TAG[lang];
        const v = browserStimme(u.lang);
        if (v) u.voice = v;
        u.onstart = () => { if (my === lauf) opts.an(); };
        u.onend = u.onerror = fertig;
        window.speechSynthesis.speak(u);
        return;
    }
    opts.an();
    const sprich = () => PV.speak(null, text, { lang, onAudio: () => { if (my === lauf && opts.ki) opts.ki(); } });
    try {
        try { await sprich(); }
        catch (e) {
            if (e.code !== 'CONFIRM_NEEDED') throw e;
            const summe = e.usd === null ? null : (e.usd / e.chars) * text.length;   // e.* gilt für den ersten Abschnitt, gefragt wird für die ganze Antwort
            const usd = summe === null ? L.unknown : (summe < 0.01 ? '< 0.01 $' : summe.toFixed(2) + ' $');
            if (my === lauf && window.confirm(L.ask.replace('{n}', text.length).replace('{usd}', usd))) { PV.confirmSpeechCost(); if (my === lauf) await sprich(); }
        }
    } catch (e) { if (my === lauf) window.alert(L.fail + (e.message || e.code)); }
    fertig();
}
