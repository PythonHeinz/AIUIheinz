/* lib/dashboard/configs.js – Konfigurationen im Dashboard: aktuellen Stand benannt speichern und eine gespeicherte laden.
 * ES module (docs/MODULE.md). Die Ablage liegt in lib/providers.js (PV.configs …), die Verwaltung (umbenennen, löschen, exportieren,
 * dem Chat zuweisen) auf der Hub-Seite „Konfigurationen“ (tools/configs). Eine Konfiguration = Engine, Modell, Person, Prompt, Ton
 * und ein Abbild der Laufzeit. Kein Höchstwert für die Anzahl.
 * Laden: Engine, Modell, Person, Prompt, Ton und Laufzeit werden gesetzt; gehört die Konfiguration zu einer anderen Engine, wechselt das Dashboard dorthin
 * (Online-Engines nur mit „Online erlauben“; ist das Modell nicht installiert, steht ein Hinweis).
 * Zuordnung Modell → Konfiguration (PV.setModelConfig): Wird ein Modell geladen (App-Start, Modellwechsel), lädt seine zugeordnete Konfiguration
 * automatisch mit (applyModelConfig). Der Chat ist davon getrennt (Knopf „Im Chat verwenden“, eigene Zuweisung).
 * Die Wissensabfrage hat einen eigenen Schalter über dem Eingabefeld (lib/dashboard/wissen.js); die Konfiguration trägt nur ihre Voreinstellung (Feld `wissen`).
 * Kontext und Threads sind Teil der Konfiguration: das Dashboard setzt sie nur für seine eigene Arbeit (der Chat liest sie aus seiner Konfiguration). */

import { $, PV, setzeWissen, wissenZustand } from './base.js';
import { fuelleSlots, slotAusKey, zeigeErzeugen } from './bild.js';
import { buildOptions } from './build.js';
import { hooks } from './hooks.js';
import { t } from './i18n.js';
import { melde } from './meldungen.js';
import { isNative, jsonChanged, promptChanged, showTone, syncSliders } from './params.js';
import { saveSettings } from './persist.js';
import { readSliders, setSliders } from './sliders.js';
import { loadThreads } from './settings.js';
import { settings, state } from './state.js';

function note(msg) { const n = $('cfg-note'); if (n) n.textContent = msg || ''; }

// Der aktuelle Stand als Konfiguration (ohne Namen)
export function currentConfig() {
    const mode = settings.mode, preset = state.MODE_PRESETS[mode];
    const P = state.PROMPTS[settings.lang];
    const prompt = promptChanged() ? (settings.ownPrompt || '') : isNative() ? '' : P[mode];
    const o = buildOptions(preset);
    const tone = {};
    ['temperature', 'top_p', 'top_k'].forEach(function (k) { if (o[k] !== undefined) tone[k] = o[k]; });
    const w = wissenZustand(); w.quellen = w.quellen.slice();   // Wissensabfrage: nur der Zustand des Schalters; aus = Feld fehlt
    const bl = slotAusKey(settings.bildLesen), be = state.erzeugen ? state.erzeugen.stand() : null;   // Plätze für Bilder (Konzept 20.1); nicht gesetzt = Feld fehlt
    return Object.assign({
        provider: settings.provider, model: $('model-select').value || settings.model || '', person: mode, prompt: prompt,
        tone: Object.keys(tone).length ? tone : null, stop: o.stop ? o.stop.slice() : [],
        runtime: { ctx: parseInt($('param-ctx').value, 10), threads: parseInt($('param-threads').value, 10) }
    }, jsonChanged() ? { requestJson: settings.reqJson } : {}, w.an ? { wissen: w } : {}, bl ? { bildLesen: settings.bildLesenErsatz ? Object.assign({ ersatz: settings.bildLesenErsatz }, bl) : bl } : {}, be ? { bildErzeugen: be } : {});
}
let selId = '';   // die zuletzt bediente Konfiguration der Liste (Aktionen ohne Zeile, z. B. aus Tests, nehmen sie)
const esc = function (x) { return String(x).replace(/[<>&"]/g, ''); };
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
function icon(n) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'i sm'); u.setAttribute('href', 'lib/icons.svg#i-' + n); s.appendChild(u); return s; }
let openMenuId = '';
export function renderConfigs() {
    fuelleSlots();   // Liste „Bild lesen“ aktuell halten
    const box = $('cfg-list'); if (!box) return;
    const cur = $('model-select').value || settings.model || '';
    const list = PV.configs().slice().sort(function (a, b) {
        const ac = a.model === cur && a.provider === settings.provider ? 0 : 1, bc = b.model === cur && b.provider === settings.provider ? 0 : 1;
        return ac - bc || a.name.localeCompare(b.name);
    });
    if (!list.some(function (c) { return c.id === selId; })) selId = list.length ? list[0].id : '';
    const chatId = PV.chatConfigId();
    box.textContent = '';
    list.forEach(function (c) {
        const mOn = PV.modelConfigId(c.provider, c.model) === c.id, cOn = chatId === c.id, shut = openMenuId !== c.id;
        const row = el('div', 'cfg-row'); row.dataset.id = c.id;
        const top = el('div', 'cfg-top'), tx = el('span', 'tx');
        const badges = [mOn ? t('cfgBadgeModel') : '', cOn ? t('cfgBadgeChat') : ''].filter(Boolean).join(' · ');
        tx.append(el('b', 'cfg-name', esc(c.name)), el('small', '', esc(c.model) + ' · ' + (state.MODE_PRESETS[c.person] ? t('mb_' + c.person) : esc(c.person || '')) + (badges ? ' · ' + badges : '')));
        const load = el('button', 'pill cfg-do-load', t('cfgLoad')); load.type = 'button';
        const more = el('button', 'round cfg-more' + (shut ? '' : ' open')); more.type = 'button'; more.setAttribute('aria-label', t('cfgMore')); more.title = t('cfgMore'); more.appendChild(icon('dots'));
        top.append(tx, load, more);
        const menu = el('div', 'cfg-menu'); menu.hidden = shut;
        const b1 = el('button', 'pill cfg-do-model' + (mOn ? ' on' : ''), t(mOn ? 'cfgModelOn' : 'cfgModel')), b2 = el('button', 'pill cfg-do-chat' + (cOn ? ' on' : ''), t(cOn ? 'cfgUseOn' : 'cfgUse'));
        const b3 = el('button', 'pill cfg-do-rename', t('cfgRename')), b4 = el('button', 'pill danger cfg-do-del', t('cfgDelete'));
        [b1, b2, b3, b4].forEach(function (b) { b.type = 'button'; });
        menu.append(b1, b2, b3, b4); row.append(top);
        // Überschreiben: gilt der Eintrag als geladen (gleiche Engine und gleiches Modell wie der aktuelle Stand), steht „Speichern“ sichtbar unter dem Namen
        if (c.model === cur && c.provider === settings.provider) {
            const sv = el('button', 'pill cfg-do-save', t('cfgSaveOver')); sv.type = 'button';
            sv.onclick = function () { overwriteConfig(c); };
            row.append(sv);
        }
        row.append(menu); box.appendChild(row);
        load.onclick = function () { selId = c.id; loadConfig(c.id); };
        more.onclick = function () { openMenuId = openMenuId === c.id ? '' : c.id; renderConfigs(); };
        b1.onclick = function () { selId = c.id; assignModelConfig(c.id); };
        b2.onclick = function () { selId = c.id; useConfigInChat(c.id); };
        b3.onclick = function () { renameStart(row, c); };
        let sure = 0;
        b4.onclick = function () {
            if (!sure) { sure = setTimeout(function () { sure = 0; b4.classList.remove('sure'); b4.textContent = t('cfgDelete'); }, 3000); b4.classList.add('sure'); b4.textContent = t('cfgDeleteSure'); return; }
            clearTimeout(sure); PV.deleteConfig(c.id); openMenuId = ''; renderConfigs(); note(t('cfgDeleted', { n: c.name }));
        };
    });
    $('cfg-empty').hidden = !!list.length;
    renderOwnPersons();
    const mi = $('mz-cfgs'); if (mi) mi.textContent = t('mzCfgN', { n: list.length });
}
function renameStart(row, c) {
    const nm = row.querySelector('.cfg-name'), inp = el('input', 'inp'); inp.type = 'text'; inp.maxLength = 80; inp.value = c.name; inp.setAttribute('aria-label', t('cfgRename'));
    nm.replaceWith(inp); inp.focus(); inp.select();
    let done = false;
    const fin = function (ok) {
        if (done) return; done = true;
        if (ok && inp.value.trim() && PV.renameConfig(c.id, inp.value)) note(t('cfgRenamed', { n: inp.value.trim() }));
        renderConfigs();
    };
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); fin(true); } else if (e.key === 'Escape') fin(false); });
    inp.addEventListener('blur', function () { fin(true); });
}
// Überschreibt genau diese Konfiguration (Id und Name bleiben) mit dem aktuellen Stand, ohne neuen Eintrag.
function overwriteConfig(c) {
    if (!($('model-select').value || settings.model)) { note(t('cfgNoModel')); return; }
    const n = currentConfig(); n.id = c.id; n.name = c.name;
    const stored = PV.saveConfig(n);
    if (stored) selId = stored.id;
    renderConfigs();
    note(t('cfgOverwritten', { n: c.name }));
}
// ---- Eigene Personen (Schritt 3 der Personen): Prompt und Ton des aktuellen Stands unter einem Namen, ohne Modell; im Chat unter „Person“ wählbar ----
function personNote(msg) { const n = $('per-note'); if (n) n.textContent = msg || ''; }
export function renderOwnPersons() {
    const box = $('per-list'); if (!box) return;
    const list = PV.ownPersons().slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    box.textContent = '';
    list.forEach(function (p) {
        const row = el('div', 'cfg-row'); row.dataset.id = p.id;
        const top = el('div', 'cfg-top'), tx = el('span', 'tx');
        tx.append(el('b', 'cfg-name', esc(p.name)), el('small', '', p.von && state.MODE_PRESETS[p.von] ? t('mb_' + p.von) : ''));
        const load = el('button', 'pill per-do-load', t('perLoad')), del = el('button', 'pill danger per-do-del', t('perDelete'));
        load.type = 'button'; del.type = 'button';
        top.append(tx, load, del); row.append(top); box.appendChild(row);
        load.onclick = function () { loadOwnPerson(p.id); };
        let sure = 0;
        del.onclick = function () {
            if (!sure) { sure = setTimeout(function () { sure = 0; del.classList.remove('sure'); del.textContent = t('perDelete'); }, 3000); del.classList.add('sure'); del.textContent = t('cfgDeleteSure'); return; }
            clearTimeout(sure); PV.deleteOwnPerson(p.id); renderOwnPersons(); personNote(t('perDeleted', { n: p.name }));
        };
    });
    const e = $('per-empty'); if (e) e.hidden = !!list.length;
}
// Speichert Prompt und Ton des aktuellen Stands als eigene Person; gleicher Name (ohne Rücksicht auf Groß- und Kleinschreibung) aktualisiert die vorhandene
export function saveOwnPerson() {
    const name = $('per-name').value.trim();
    if (!name) { personNote(t('perNameFirst')); return; }
    const c = currentConfig(), old = PV.ownPersons().filter(function (x) { return x.name.toLowerCase() === name.toLowerCase(); })[0];
    const stored = PV.saveOwnPerson({ id: old ? old.id : '', name: name, prompt: c.prompt, tone: c.tone, stop: c.stop, von: settings.mode });
    if (!stored) { personNote(t('perNameFirst')); return; }
    $('per-name').value = '';
    renderOwnPersons();
    personNote(t(old ? 'perOverwritten' : 'perSaved', { n: stored.name }));
}
// Lädt Prompt und Ton einer eigenen Person in das Dashboard (Person der Vorlage, eigener Prompt); Engine, Modell und Laufzeit bleiben
export function loadOwnPerson(id) {
    const p = PV.ownPerson(id); if (!p) return;
    const model = $('model-select').value || settings.model || '';
    applyConfig({ name: p.name, provider: settings.provider, model: model, person: state.MODE_PRESETS[p.von] ? p.von : 'native', prompt: p.prompt, tone: p.tone, stop: p.stop, runtime: null }, false);
    personNote(t('perLoaded', { n: p.name }));
}
export function saveConfig() {
    const name = $('cfg-name').value.trim();
    if (!name) { note(t('cfgNameFirst')); return; }
    if (!($('model-select').value || settings.model)) { note(t('cfgNoModel')); return; }
    const c = currentConfig(); c.name = name;
    const stored = PV.saveConfig(c);
    $('cfg-name').value = '';
    if (stored) selId = stored.id;
    renderConfigs();
    note(t('cfgSaved', { n: name }));
}
// Zuordnung Modell → Konfiguration: die gewählte Konfiguration gehört zu ihrem Modell und lädt künftig mit ihm. Zweiter Tipp löst die Zuordnung.
export function assignModelConfig(id) {
    id = id || selId; const c = PV.configById(id);
    if (!c) return;
    const on = PV.modelConfigId(c.provider, c.model) === id;
    PV.setModelConfig(c.provider, c.model, on ? '' : id);
    renderConfigs();
    note(t(on ? 'cfgModelUnassigned' : 'cfgModelAssigned', { n: c.name, m: c.model }));
}
export function useConfigInChat(id) {
    id = id || selId; const c = PV.configById(id);
    if (!c) return;
    const on = PV.chatConfigId() === id;
    PV.setChatConfig(on ? '' : id);
    renderConfigs();
    note(t(on ? 'cfgUnassigned' : 'cfgAssigned', { n: c.name }));
}
// Aufruf aus dem Hub („Jetzt parametrieren“): /dashboard.html?config=<Id> (oder „default“ für die Standardkonfiguration des Chat). Die Konfiguration
// lädt, sobald die Modellliste da ist (applyModelConfig); danach verschwindet der Parameter aus der Adresse.
state.openConfig = new URLSearchParams(location.search).get('config') || '';
function cfgById(id) { return id === PV.DEFAULT_CONFIG_ID ? PV.defaultChatConfig() : PV.configById(id); }
export function loadConfig(id) {
    const c = cfgById(id || selId);
    if (c) applyConfig(c, false);
}
// auto = true: die dem Modell zugeordnete Konfiguration lädt mit dem Modell (Modell und Engine stimmen schon); Hinweis erscheint als Band.
function applyConfig(c, auto) {
    if (c.builtin) c = Object.assign({}, c, { name: t('cfgDefaultName'), person: c.person || 'native' });
    const parts = [];
    // 1. Engine und Modell: die Konfiguration gehört zu ihrer Engine, also wechselt das Dashboard dorthin (Online-Engines nur mit „Online erlauben“)
    const eng = PV.get(c.provider);
    if (c.model) state.cfgKey = c.provider + '|' + c.model;   // ausdrücklich geladen: die Zuordnung des Modells überschreibt sie nicht
    if (c.provider !== settings.provider) {
        if (!eng) parts.push(t('cfgNoEngine', { e: c.provider }));
        else if (!eng.local && !PV.onlineAllowed()) parts.push(t('cfgEngineLocked', { e: eng.name }));
        else {
            settings.modelByProvider[c.provider] = c.model || settings.modelByProvider[c.provider];
            hooks.call('pickEngine', c.provider); parts.push(t('cfgOtherEngine', { e: eng.name }));
        }
    }
    const cur = $('model-select').value || settings.model || '';
    if (c.provider === settings.provider && c.model && c.model !== cur) {
        const has = Array.prototype.some.call($('model-select').options, function (o) { return o.value === c.model; });
        if (has) { $('model-select').value = c.model; hooks.call('onModelChange'); }
        else parts.push(t('cfgNoSuchModel', { m: c.model }));
    }
    // 2. Person (setzt Vorgaben für Prompt und Ton)
    if (state.MODE_PRESETS[c.person] && c.person !== settings.mode) hooks.call('pickPerson', c.person);
    // 3. Prompt: gleicht er der Vorgabe der Person, bleibt die Vorgabe; sonst ist er der eigene Text
    const P = state.PROMPTS[settings.lang];
    const base = isNative() ? '' : P[settings.mode];
    if (c.prompt === base) settings.ownOn = false; else { settings.ownOn = true; settings.ownPrompt = c.prompt; }
    settings.reqJson = typeof c.requestJson === 'string' ? c.requestJson : '';   // 3a. Request-JSON der Konfiguration (fehlt es, ist es leer)
    // 3b. Wissen: Voreinstellung der Konfiguration setzt den Schalter (fehlt das Feld, bleibt er wie er ist)
    if (c.wissen) setzeWissen(c.wissen);
    // 3c. Plätze für Bilder: fehlt ein Feld, bleibt der Platz wie er ist
    if (c.bildLesen) { settings.bildLesen = c.bildLesen.provider + '|' + c.bildLesen.model; settings.bildLesenErsatz = c.bildLesen.ersatz || ''; fuelleSlots(true); }
    if (c.bildErzeugen && state.erzeugen) { state.erzeugen.setze(c.bildErzeugen); zeigeErzeugen(); }
    // 4. Ton und Laufzeit
    const rt = c.runtime || {}, ctx = rt.ctx > 0 ? rt.ctx : readSliders().ctx;
    if (c.tone && c.tone.temperature !== undefined) {
        setSliders(c.tone.temperature, c.tone.top_p !== undefined ? c.tone.top_p : readSliders().topp, c.tone.top_k !== undefined ? c.tone.top_k : readSliders().topk, ctx);
        if (isNative()) settings.toneOn = true;
    } else { const v = readSliders(); setSliders(v.temp, v.topp, v.topk, ctx); }
    settings.params = readSliders();
    if (typeof rt.threads === 'number') { if (!settings.threads) settings.threads = {}; settings.threads[$('model-select').value || settings.model] = rt.threads; loadThreads(); }
    saveSettings(); hooks.call('schedulePreload'); hooks.call('renderPrompts'); showTone();
    // sichtbarer Hinweis: das Laden schreibt still die geteilte Laufzeit (gilt für Dashboard und Chat)
    const rtNote = t('cfgRuntimeSet', { c: readSliders().ctx, t: $('param-threads').value });
    const msg = (parts.length ? t('cfgLoadedPart', { n: c.name, h: parts.join(' ') }) : t(auto ? 'cfgAutoLoaded' : 'cfgLoaded', { n: c.name, m: c.model })) + ' ' + rtNote;
    note(msg); showAuto(msg);
}
function showAuto(msg) { melde('cfg-auto', { text: msg }); }   // Glocke (Info, läuft nach einigen Minuten ab), kein Band mehr
// Das Modell wurde geladen (App-Start, Modellwechsel): seine zugeordnete Konfiguration lädt mit. Pro Modell nur einmal je Wechsel,
// damit Laden der Modellliste oder Neuzeichnen die Änderungen des Nutzers nicht überschreibt. Modell ohne Zuordnung: Standard;
// kam das Kontextfenster von der Konfiguration des vorigen Modells, geht es auf den Standard zurück (Laufzeit gehört zum Modell).
export function applyModelConfig() {
    if (state.openConfig) {
        const id = state.openConfig, want = cfgById(id);
        state.openConfig = '';
        try { history.replaceState(null, '', location.pathname); } catch (e) { /* the parameter just stays in the address */ }
        if (want) { state.cfgAuto = false; applyConfig(want, false); return; }
        note(t('cfgGone')); showAuto(t('cfgGone'));
    }
    const model = $('model-select').value || settings.model || '', key = settings.provider + '|' + model;
    if (!model || state.cfgKey === key) return;
    // Entwurf wiederhergestellt (lib/dashboard/entwurf.js): der Stand des Nutzers gilt, die Konfiguration des Modells lädt erst beim nächsten Modellwechsel
    if (state.cfgSkip) { state.cfgSkip = false; state.cfgKey = key; return; }
    const prevAuto = state.cfgAuto;
    state.cfgKey = key; state.cfgAuto = false;
    const c = PV.modelConfig(settings.provider, model);
    if (c) { state.cfgAuto = true; applyConfig(c, true); return; }
    if (prevAuto) { $('param-ctx').value = PV.DEFAULT_CTX; loadThreads(); syncSliders(); }
}
