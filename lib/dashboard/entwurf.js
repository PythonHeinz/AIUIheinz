/* lib/dashboard/entwurf.js – Entwurf des Dashboards: Eingabe, Quelltext, Person, Prompt-Änderungen, Ton und Scrollposition überleben App-Wechsel und Seitenwechsel
 * (Strang AIUIheinz-Fix-Zustand, docs/agent/AUFTRAG_Fix_Zustand.md; Speicher und Wächter: lib/shared/entwurf.js, Schlüssel `heinz_entwurf_dashboard`).
 * ES module (docs/MODULE.md). init.js ruft `entwurfLaden`, `entwurfAnwenden`, `entwurfScroll` und `entwurfBereit`; actions.js ruft `entwurfVerwerfen`.
 *
 * Ursache des Verlusts: Android entlädt die Seite im Hintergrund, beim Zurückkehren startet sie neu („Start mit Heinz“, leere Eingabe), und `applyModelConfig` setzt Person,
 * Prompt, Ton, Kontext und Threads aus der dem Modell zugeordneten Konfiguration (Band „geladen“). Darum läuft die Wiederherstellung so:
 *   1. Phase 1 (synchron, vor dem Zeichnen der Unterhaltung): Eingabe und Quelltext, Person, eigener Prompt, Ton. `state.cfgSkip` verhindert, dass die zugeordnete Konfiguration beim
 *      ersten Modellstand wieder alles überschreibt (kein Band „geladen“, sondern der Hinweis „Entwurf wiederhergestellt“).
 *   2. Phase 2 (nachdem die Modellliste da ist, `entwurfBereit`): Person, Prompt und Ton noch einmal setzen, denn die Wahl des geteilten Modells kann Ton und Regler auf die Vorgabe
 *      zurückstellen (`applySavedParams`); hat der Nutzer inzwischen etwas bedient, bleibt sein Stand. Erst danach beginnt das Sichern (der Wächter würde sonst den Zwischenstand speichern).
 * Ein Entwurf entsteht nur, wenn etwas Ungesendetes oder Eingefügtes da ist (Eingabe oder Quelltext); Absenden leert die Eingabe, ohne Quelltext verschwindet der Entwurf.
 * Der Entwurf ändert nie Kontextfenster oder Threads (Laufzeit gehört zum Modell) und schreibt Person und Ton nur über die bestehenden Funktionen. */

import { $, entwurfLesen, entwurfLoeschen, entwurfWaechter } from './base.js';
import { autosize, updateCtxCount } from './caps.js';
import { hooks } from './hooks.js';
import { erledige, melde } from './meldungen.js';
import { chatBox } from './messages.js';
import { promptChanged, showTone, toneChanged } from './params.js';
import { saveSettings } from './persist.js';
import { restorePerson } from './preload.js';
import { readSliders, setSliders } from './sliders.js';
import { settings, state } from './state.js';

const SEITE = 'dashboard';
let waechter = null, beruehrt = false;

// ===== Sammeln =====
export function entwurfSammeln() {
    const eingabe = $('query').value, kontext = $('context').value;
    if (!eingabe.trim() && !kontext.trim()) return null;   // nichts Ungesendetes: kein Entwurf
    const v = readSliders(), unten = chatBox.scrollHeight - chatBox.scrollTop - chatBox.clientHeight < 60;
    return {
        v: 1, person: settings.mode, eingabe: eingabe, kontext: kontext,
        ownOn: promptChanged(), ownPrompt: promptChanged() ? (settings.ownPrompt || '') : '', reqJson: settings.reqJson || '',
        toneOn: !!settings.toneOn, ton: toneChanged() || !!settings.toneOn ? { temp: v.temp, topp: v.topp, topk: v.topk } : null,
        provider: settings.provider, model: $('model-select').value || settings.model || '',
        chatId: state.currentSavedId || null, scroll: { top: Math.round(chatBox.scrollTop), unten: unten }
    };
}

// ===== Wiederherstellen =====
// Liest den Entwurf (null: kalter Start). Ein Aufruf aus dem Hub mit ?config= hat Vorrang (der Nutzer hat die Konfiguration ausdrücklich verlangt).
export function entwurfLaden() {
    if (state.openConfig) return null;
    const d = entwurfLesen(SEITE);
    return d && d.v === 1 ? d : null;
}
function gleicheUnterhaltung(d) { return (d.chatId || null) === (state.currentSavedId || null); }
function zustandSetzen(d) {
    const person = typeof d.person === 'string' && state.MODE_PRESETS[d.person] ? d.person : settings.mode;
    if (settings.mode !== person) restorePerson(person);
    if (d.ownOn && typeof d.ownPrompt === 'string') { settings.ownOn = true; settings.ownPrompt = d.ownPrompt; }
    if (typeof d.reqJson === 'string') settings.reqJson = d.reqJson;
    if (d.ton && isFinite(d.ton.temp) && isFinite(d.ton.topp) && isFinite(d.ton.topk)) {
        setSliders(d.ton.temp, d.ton.topp, d.ton.topk, readSliders().ctx);   // das Kontextfenster bleibt, wie es ist
        settings.params = readSliders();
        settings.toneOn = !!d.toneOn;
    }
    saveSettings(); hooks.call('schedulePreload'); hooks.call('renderPrompts'); hooks.call('renderMarks'); showTone();
}
// Phase 1
export function entwurfAnwenden(d) {
    if (!d) return;
    state.cfgSkip = true;
    if (typeof d.eingabe === 'string' && d.eingabe) $('query').value = d.eingabe;
    if (typeof d.kontext === 'string' && gleicheUnterhaltung(d)) $('context').value = d.kontext;
    zustandSetzen(d);
    autosize(); updateCtxCount();
    beruehrt = false;
    const merke = function () { beruehrt = true; };
    document.addEventListener('pointerdown', merke, { once: true, capture: true });
    document.addEventListener('keydown', merke, { once: true, capture: true });
    melde('draft-note', { key: 'draftRestored' });   // Glocke, Knopf „Verwerfen“ im Verlauf (lib/data/meldungen.json)
}
// nach renderChatFromHistory: dieselbe Stelle in der Unterhaltung
export function entwurfScroll(d) {
    if (!d || !d.scroll || !state.chatHistory.length || !gleicheUnterhaltung(d) || d.scroll.unten) return;   // unten: renderChatFromHistory steht schon dort
    chatBox.scrollTop = d.scroll.top;
}
// Phase 2 und Start des Sicherns: `geladen` ist das Versprechen der Modellliste (loadModels); höchstens 5 s Wartezeit (Online-Engine ohne Antwort)
export function entwurfBereit(d, geladen) {
    const warte = new Promise(function (r) { setTimeout(r, 5000); });
    Promise.race([Promise.resolve(geladen).catch(function () { }), warte]).then(function () {
        if (d) { state.cfgSkip = false; if (!beruehrt) zustandSetzen(d); }
        waechter = entwurfWaechter({ seite: SEITE, sammle: entwurfSammeln });
    });
}
// „Verwerfen“: wie ein kalter Start (Heinz, leeres Eingabefeld, zugeordnete Konfiguration lädt)
export function entwurfVerwerfen() {
    if (waechter) waechter.stop();
    erledige('draft-note');
    entwurfLoeschen(SEITE).then(function () { location.reload(); });
}
