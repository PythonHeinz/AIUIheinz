/* lib/dashboard/caps.js – Schnittstellenwissen: Regler nach Zustand, Denken.
 * ES module (docs/MODULE.md): imports what it uses, exports what other files use. */

import { $, Heinz, HeinzCaps, HeinzStore, PV, bildMarke, esc, sichtVorladen } from './base.js';
import { hooks } from './hooks.js';
import { t } from './i18n.js';
import { ICON, closeAll, stGate } from './menu.js';
import { isNative, lastStand, nativeKey, nativeParams, onSlider, runtimeChanged, syncSliders, toneChanged } from './params.js';
import { getSaved, saveSettings } from './persist.js';
import { padLock, syncPad } from './pad.js';
import { chipWake, initChip } from './pixelbar.js';
import { settings, state } from './state.js';

// ===== Schnittstellenwissen: Regler nach Zustand, Denken (HeinzCaps, lib/capabilities.json) =====
// Zustände: on = regelbar; unknown = regelbar, gesendet, als „ungeklärt“ gekennzeichnet; off/error/fixed/config = ausgegraut, nicht gesendet.
const CAP_BLOCKED = ['off', 'error', 'fixed', 'config'];
const CAP_CARDS = ['sc-temp', 'sc-topp', 'sc-topk', 'sc-ctx', 'sc-threads', 'fastn-card'];
let capOpen = {};
export function capCtx() {
    const pv = PV.get(settings.provider) || PV.get('ollama');
    return { id: pv.id, url: pv.baseUrl, model: $('model-select').value || settings.model || '' };
}
function capCell(key) { const c = capCtx(); return HeinzCaps ? HeinzCaps.cell(c.id, c.url, c.model, key) : { state: 'on' }; }
function capBlocked(cell) { return CAP_BLOCKED.indexOf(cell.state) >= 0; }
export function capSendable(key) { return !capBlocked(capCell(key)); }
function capHint(cell) { return cell.hint ? (cell.hint[settings.lang] || cell.hint.en) : ''; }
function capInfo(cell) {
    let txt = capHint(cell);
    if (!txt && cell.state !== 'on') txt = t('capSt_' + cell.state);
    if (cell.status) txt += (txt ? ' ' : '') + t('capSrc') + ': ' + t('capSrc_' + cell.status) + '.';
    return txt;
}
// Obergrenze der Temperatur: Wert aus der Modellliste (Google: maxTemperature), sonst 2 bei Online-/OpenAI-Wegen, 1 bei lokalen Engines
function tempRange() {
    const inp = $('param-temp'); if (!inp) return;
    const c = capCtx(), pv = PV.get(settings.provider) || PV.get('ollama');
    const mm = PV.modelMeta ? PV.modelMeta(c.model) : null;
    let mx = 1;
    if (mm && typeof mm.maxTemperature === 'number' && mm.maxTemperature > 0) mx = mm.maxTemperature;
    else if (!pv.local) mx = 2;
    if (parseFloat(inp.max) !== mx) { inp.max = String(mx); if (parseFloat(inp.value) > mx) { inp.value = mx; syncSliders(); } syncPad(); }
}
export function renderCaps() {
    if (!HeinzCaps || !HeinzCaps.ready()) return;
    tempRange(); hooks.call('srGate');
    padLock(!capSendable('top_p'), !capSendable('temperature'));
    CAP_CARDS.forEach(function (id) {
        const card = $(id); if (!card) return;
        const cell = capCell(card.getAttribute('data-cap-card'));
        const blocked = capBlocked(cell), unk = cell.state === 'unknown', hint = capHint(cell);
        card.classList.toggle('cap-blocked', blocked);
        card.setAttribute('data-cap-state', cell.state);
        const inp = card.querySelector('input');
        if (inp) {
            inp.classList.toggle('cap-lock', blocked);
            if (id === 'sc-threads') inp.disabled = blocked || settings.provider !== 'ollama';
            else if (id === 'fastn-card') inp.disabled = blocked;
            else inp.disabled = blocked;
        }
        let row = card.querySelector('.cap-row');
        const rec = typeof cell.recommended === 'number' && id === 'sc-temp' ? cell.recommended : null;
        const hasTag = blocked || unk || hint;
        if (!hasTag && rec === null) { if (row) row.remove(); return; }
        if (!row) { row = document.createElement('div'); row.className = 'cap-row'; card.appendChild(row); }
        const open = !!capOpen[id];
        const tag = blocked ? t('capLocked') : unk ? t('capUnk') : t('capNote');
        let html = hasTag ? '<button type="button" class="cap-tag' + (unk ? ' unk' : '') + '" data-cap-toggle="' + id + '">' + esc(tag) + '</button>' : '';
        if (hasTag && open) html += '<div class="cap-text">' + esc(capInfo(cell)) + '</div>';
        if (rec !== null) {
            const cur = parseFloat($('param-temp').value);
            html += '<div class="cap-text">' + esc(hint ? hint : '') + (hint ? ' ' : '') + '<b>' + esc(t('capRec', { v: rec })) + '</b>' +
                (cur !== rec ? '<br><button type="button" class="pill" data-cap-apply="' + rec + '">' + esc(t('capApply')) + '</button>' : '') + '</div>';
        }
        row.innerHTML = html;
    });
}
document.addEventListener('click', function (e) {
    const ap = e.target.closest && e.target.closest('[data-cap-apply]');
    if (ap) { applyRecommended(parseFloat(ap.getAttribute('data-cap-apply'))); return; }
    const card = e.target.closest && e.target.closest('[data-cap-card]');
    if (!card || !card.id) return;
    if (card.classList.contains('cap-blocked') || e.target.closest('[data-cap-toggle]')) { capOpen[card.id] = !capOpen[card.id]; renderCaps(); }
});
function applyRecommended(v) {
    $('param-temp').value = v; onSlider();   // wie ein eigener Griff am Regler: die Person ist dann „geändert“
}
// Denken als ein Schalter Schnell | Tief (nur bei Modellen, deren Regel ein thinking-Objekt hat)
export function thinkRule() { const c = capCtx(); return HeinzCaps && HeinzCaps.ready() ? HeinzCaps.thinking(c.id, c.url, c.model) : null; }
function thinkKey() { const c = capCtx(); return c.id + '|' + c.model; }
export function thinkStage() { const v = (settings.thinkBy || {})[thinkKey()]; return v === 'fast' || v === 'deep' ? v : ''; }
// reasoning_effort = Name der Stufe aus der Regel (Schlüssel von effortMap); nie zusammen mit thinking_level oder thinking_budget
export function thinkEffortFor(st) {
    const r = thinkRule();
    if (!r || !st) return '';
    const e = r[st];
    return e && r.effortMap && Object.prototype.hasOwnProperty.call(r.effortMap, e) ? e : '';
}
export function thinkEffort() { return thinkEffortFor(thinkStage()); }
// Native route (Google): the same rule gives the level or the token budget, sent as thinkingConfig; null = send nothing
export function thinkSendFor(st) {
    const r = thinkRule(), e = thinkEffortFor(st);
    if (!r || !e) return null;
    return { kind: r.kind, value: r.effortMap[e] };
}
export function thinkSend() { return thinkSendFor(thinkStage()); }
// Name des gesendeten Feldes je Weg: nativ thinkingLevel/thinkingBudget, sonst reasoning_effort
export function thinkWire(sd) {
    if (settings.provider === 'google') return (sd.kind === 'budget' ? 'thinkingBudget ' : 'thinkingLevel ') + sd.value;
    return 'reasoning_effort ' + thinkEffort();
}
export function setThink(st) {
    if (!thinkRule()) return;
    if (!settings.thinkBy) settings.thinkBy = {};
    const k = thinkKey();
    if (settings.thinkBy[k] === st) delete settings.thinkBy[k]; else settings.thinkBy[k] = st;   // zweites Tippen = zurück auf Modellstandard
    saveSettings(); renderThink(); thinkPopZu();
}
// Denken-Popup (Entwurf 01.12.2026): die Pille zeigt die Stufe, ein Tipp öffnet Schnell und Tief; ein Tipp daneben oder auf die gewählte Stufe schließt wieder.
export function thinkPopZu() { const p = $('think-pop'), b = $('think-pill'); if (p) p.hidden = true; if (b) b.setAttribute('aria-expanded', 'false'); }
export function thinkPop() { const p = $('think-pop'), b = $('think-pill'); if (!p) return; p.hidden = !p.hidden; b.setAttribute('aria-expanded', String(!p.hidden)); }
document.addEventListener('click', function (ev) { const p = $('think-pop'); if (p && !p.hidden && !ev.target.closest('#think-pop, #think-pill')) thinkPopZu(); });
export function renderThink() {
    const row = $('think-row'); if (!row) return;
    const r = thinkRule();
    row.hidden = !r;
    const pw = $('prompt-wrap'); if (pw) pw.classList.toggle('tk', !!r);   // Pille in der Eingabezeile: zweizeiliges Feld
    if (!r) return;
    const st = thinkStage(), e = thinkEffort();
    $('think-fast').classList.toggle('on', st === 'fast'); $('think-deep').classList.toggle('on', st === 'deep');
    $('think-cur').textContent = st === 'fast' ? t('thinkFast') : st === 'deep' ? t('thinkDeep') : t('thinkAuto');
    $('think-note').textContent = e ? (settings.provider === 'google' ? t('thinkSentNative', { w: thinkWire(thinkSend()) }) : t('thinkSent', { e: e })) : t('thinkDefault');
}
export function renderQuick() {
    hooks.call('renderRequestJson');   // die Vorschau der Anfrage hängt an Ton, Prompt, Modell und Person
    if (!$('q-engine-val')) return;
    const pv = PV.get(settings.provider) || PV.get('ollama');
    const online = !pv.local && !pv.custom;
    const noKey = pv.needsKey && !PV.getKey(pv.id);
    $('q-engine-val').textContent = pv.name + (online ? ' · ' + t('chipOnline') : '') + (noKey ? ' · ' + t('qNoKey') : '');
    $('q-model-val').textContent = $('model-select').value || settings.model || '–';
    const list = $('q-eng-list');
    list.innerHTML = PV.list().map(function (p) {
        const on = !p.local && !p.custom, locked = on && !PV.onlineAllowed();
        return '<button type="button" class="row eng' + (locked ? ' locked' : '') + (p.id === settings.provider ? ' sel-on' : '') + '" data-eng="' + p.id + '">' +
            '<span class="tx"><b>' + esc(p.name) + (on ? ' · ' + t('chipOnline') : '') + '</b><small>' + esc(locked ? t('qLockedSub') : (p.local ? t('qLocalSub') : t('qOnlineSub') + (PV.getKey(p.id) ? ' · ' + t('qKeyHave') : ''))) + '</small></span>' +
            (locked ? ICON('lock') : ICON('check', 'sm ck')) + '</button>';
    }).join('');
    list.querySelectorAll('[data-eng]').forEach(function (b) { b.onclick = function () { hooks.call('pickEngine', b.getAttribute('data-eng')); }; });
    $('q-lock').hidden = !state.qLockEng;
    if (state.qLockEng) $('q-lock-txt').textContent = t('qLocked', { n: (PV.get(state.qLockEng) || {}).name || '' });
    stGate(); hooks.call('renderPrompts');
    $('thr-title').textContent = t('thrTitle') + ' · ' + ($('model-select').value || settings.model || ''); $('thr-note').textContent = t('thrNote');
    const d = toneChanged(), tgt = $('model-select').value || settings.model || '';
    $('q-reset').disabled = !d; $('q-reset').classList.toggle('act', d);
    $('pp-tab').classList.toggle('chg', d);
    $('last-load').disabled = !lastStand(); hooks.call('renderConfigs');
    $('rt-title').classList.toggle('chg', runtimeChanged()); $('rt-reset').disabled = !runtimeChanged(); $('rt-reset').classList.toggle('act', runtimeChanged());
    if (isNative() && !settings.toneOn) $('q-note').textContent = nativeParams[nativeKey()] ? t('qNoteModel', { m: tgt }) : t('qNoteModelNone');
    else if (d) $('q-note').textContent = t('qNoteChanged', { m: t('mb_' + settings.mode) });
    else $('q-note').textContent = t('qNoteMode', { m: t('mb_' + settings.mode) });
    hooks.call('renderMarks');
    renderCaps(); renderThink();
}
export function updateChip() {
    const p = PV.get(settings.provider) || PV.get('ollama');
    const online = !p.local && !p.custom;
    const e = $('chip-engine');
    e.textContent = p.name + (online ? ' · ' + t('chipOnline') : '');
    e.classList.toggle('online', online);
    $('chip-model').textContent = settings.model || '–';
    initChip(); chipWake(); renderQuick();
}
export function updateActs() {

}
export function updateChatBar() {
    updateActs();
    const first = state.chatHistory.find(function (m) { return m.role === 'user'; });
    $('chat-title').textContent = state.currentName || (first ? first.content.replace(/\s+/g, ' ').slice(0, 40) : t('chatNew'));
    const n = getSaved().filter(function (c) { return (c.mode || 'wilson') === settings.mode; }).length;
    $('chats-count').textContent = n ? String(n) : '';
    if ($('scope-all')) $('scope-all').textContent = t('scopeAllS') + ' · ' + getSaved().length;
}
export function updateCtxCount() { const n = $('context').value.length; $('ctx-count').textContent = n ? n + ' ' + t('chars') : ''; $('ctx-clear').hidden = !n; $('context-wrapper').classList.toggle('has-text', !!n); }
function fmtK(n) { return n >= 1000000 ? (Math.round(n / 100000) / 10) + 'M' : n >= 1000 ? Math.round(n / 1000) + 'k' : String(n); }
// Zuletzt benutzt und Favoriten je Engine (nur das Dashboard liest sie): heinz_model_recent / heinz_model_fav = { <Engine>: [Modellnamen] }
const RECENT_MAX = 3;
function listFor(key) { const o = HeinzStore.get(key, {}) || {}; return Array.isArray(o[settings.provider]) ? o[settings.provider] : []; }
function saveListFor(key, arr) { const o = HeinzStore.get(key, {}) || {}; o[settings.provider] = arr; HeinzStore.set(key, o); }
function toggleFav(n) { const f = listFor('heinz_model_fav'); saveListFor('heinz_model_fav', f.indexOf(n) >= 0 ? f.filter(function (x) { return x !== n; }) : f.concat([n])); renderModelSheet(); }
let restOpen = false;
export function renderModelSheet() {
    const p = PV.get(settings.provider) || PV.get('ollama');
    $('ms-title').textContent = p.name;
    let all = Array.prototype.map.call($('model-select').options, function (o) { return o.value; });
    // Bild angehängt: bei Cloud-Engines nur Modelle zeigen, die Bilder lesen (Anbieterangabe); „unbekannt“ bleibt, „nein“ fällt weg.
    // Bilderzeugung (Schritt 3) nutzt dieselbe Prüfung mit need 'image_out'.
    const bildNoetig = !p.local && state.anhang && state.anhang.ids().length;
    let weg = 0;
    if (bildNoetig) { const vor = all.length; all = all.filter(function (n) { return PV.mediaCan(settings.provider, n, 'image_in') !== 'no'; }); weg = vor - all.length; }
    sichtVorladen(PV, settings.provider, all, function () { renderModelSheet(); });   // Ollama: Bilderlesen je Modell im Hintergrund erfragen
    $('model-search').hidden = false;
    const q = $('model-search').value.trim().toLowerCase();
    const fav = listFor('heinz_model_fav');
    const box = $('model-list');
    box.innerHTML = '';
    const row = function (n) {
        const i = n.indexOf(':');
        const name = i < 0 ? n : n.slice(0, i), tag = i < 0 ? '' : n.slice(i + 1);
        const loaded = settings.provider === 'ollama' && state.loadedNames.some(function (x) { return x === n || x.indexOf(n) === 0; });
        const w = document.createElement('div'); w.className = 'mwrap';
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'mrow' + (n === settings.model ? ' on' : '');
        b.setAttribute('data-model', n);
        const mm = PV.modelMeta ? PV.modelMeta(n) : null;
        const info = mm ? [mm.inputTokenLimit ? t('metaIn') + ' ' + fmtK(mm.inputTokenLimit) : '', mm.outputTokenLimit ? t('metaOut') + ' ' + fmtK(mm.outputTokenLimit) : '', mm.thinking ? t('metaThink') : ''].filter(Boolean).join(' · ') : '';
        b.innerHTML = '<span class="mt"><b>' + esc(name) + '</b><small>' + esc(tag + (loaded ? (tag ? ' · ' : '') + t('modelLoaded') : '') + (info ? (tag || loaded ? ' · ' : '') + info : '')) + '</small></span>' +
            bildMarke(PV.mediaCan(settings.provider, n, 'image_in'), Heinz.lang) +
            (loaded ? '<span class="ld"></span>' : '') + (n === settings.model ? ICON('check', 'ck') : '');
        b.onclick = function () { pickModel(n); };
        const st = document.createElement('button'); st.type = 'button'; st.className = 'mstar' + (fav.indexOf(n) >= 0 ? ' on' : '');
        st.setAttribute('aria-label', t('modelFav')); st.setAttribute('aria-pressed', fav.indexOf(n) >= 0 ? 'true' : 'false'); st.title = t('modelFav'); st.innerHTML = ICON('star', '');
        st.onclick = function () { toggleFav(n); };
        w.append(b, st); return w;
    };
    const head = function (txt) { const h = document.createElement('div'); h.className = 'caps grp'; h.textContent = txt; box.appendChild(h); };
    let shown = 0;
    if (q) {   // Suche: eine flache Trefferliste
        all.filter(function (n) { return n.toLowerCase().indexOf(q) >= 0; }).forEach(function (n) { box.appendChild(row(n)); shown++; });
    } else if (all.length <= 8) {
        all.forEach(function (n) { box.appendChild(row(n)); shown++; });
    } else {   // viele Modelle: Zuletzt benutzt, Favoriten, der Rest eingeklappt; jedes Modell steht nur einmal
        const rec = [settings.model].concat(listFor('heinz_model_recent')).filter(function (n, i, a) { return n && all.indexOf(n) >= 0 && a.indexOf(n) === i; }).slice(0, RECENT_MAX);
        const favs = fav.filter(function (n) { return all.indexOf(n) >= 0 && rec.indexOf(n) < 0; });
        const rest = all.filter(function (n) { return rec.indexOf(n) < 0 && favs.indexOf(n) < 0; });
        if (rec.length) { head(t('modelsRecent')); rec.forEach(function (n) { box.appendChild(row(n)); shown++; }); }
        if (favs.length) { head(t('modelsFav')); favs.forEach(function (n) { box.appendChild(row(n)); shown++; }); }
        if (rest.length) {
            const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'row'; tg.id = 'model-rest-toggle'; tg.setAttribute('aria-expanded', restOpen ? 'true' : 'false');
            tg.innerHTML = '<span class="tx"><b>' + esc(t('modelsRest', { n: rest.length })) + '</b></span>' + ICON('chev-d', 'sm go');
            tg.onclick = function () { restOpen = !restOpen; renderModelSheet(); };
            box.appendChild(tg); shown++;
            if (restOpen) rest.forEach(function (n) { box.appendChild(row(n)); });
        }
    }
    if (weg) { const h = document.createElement('p'); h.className = 'hint'; h.textContent = t('modelsImgOnly', { n: weg }); box.insertBefore(h, box.firstChild); }
    $('model-empty').textContent = shown ? '' : t(all.length ? 'nothingFound' : 'noModels');
}
function pickModel(n) {
    saveListFor('heinz_model_recent', [n].concat(listFor('heinz_model_recent').filter(function (x) { return x !== n; })).slice(0, 6));
    $('model-select').value = n; hooks.call('onModelChange');
    if (state.modelFromPanel) { state.modelFromPanel = false; $('model-sheet').classList.remove('open'); } else closeAll();
}
export function setQuery(v) { $('query').value = v; autosize(); }
export function autosize() {
    const ta = $('query');
    if (ta.closest('.full')) return;
    const box = ta.closest('.prompt'), was = box.classList.contains('multi'), v = ta.value;
    ta.style.height = 'auto';
    const cs = getComputedStyle(ta), lh = parseFloat(cs.lineHeight) || 24, pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const wraps = ta.scrollHeight - pad > lh * 1.4;      // zweite Zeile
    const multi = !!v && (v.indexOf('\n') >= 0 || wraps || (was && v.length > 22));
    box.classList.toggle('multi', multi);
    ta.style.height = 'auto';
    // leer: eine Zeile, auch wenn der Platzhalter im schmaleren Feld (Bild- und Mikrofonknopf) umbricht
    ta.style.height = (v ? Math.min(ta.scrollHeight, window.innerHeight * 0.4) : lh + pad) + 'px';
}
export function exitFull() {
    document.querySelectorAll('.full').forEach(function (el) {
        el.classList.remove('full');
        const u = el.querySelector('button[data-click="toggleFull"] use'); if (u) u.setAttribute('href', 'lib/icons.svg#i-expand');
    });
    autosize();
}
export function toggleFull(id) {
    const el = $(id), on = !el.classList.contains('full');
    exitFull();
    if (!on) return;
    el.classList.add('full');
    const u = el.querySelector('button[data-click="toggleFull"] use'); if (u) u.setAttribute('href', 'lib/icons.svg#i-shrink');
    el.querySelector('textarea').focus();
}
$('query').addEventListener('input', autosize);
// Handy: Enter = neue Zeile (Senden mit dem Pfeil); Tastatur am Rechner: Enter sendet, Umschalt+Enter = neue Zeile
$('query').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !window.matchMedia('(pointer: coarse)').matches) { e.preventDefault(); hooks.call('askGemma'); }
});
document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (document.querySelector('.full')) exitFull(); else closeAll();
});
// Tastatur oder Splitscreen: ist wenig Platz, geben Modusleiste, Zaehler, Aktionen und Kontext ihn an den Chat ab
function setKbd() {
    const a = document.activeElement;
    const small = (window.visualViewport ? window.visualViewport.height : window.innerHeight) < 560;
    document.body.classList.toggle('kbd', small && a === $('query'));
    document.body.classList.toggle('kbd-ctx', small && a === $('context'));
}
['focusin', 'focusout'].forEach(function (ev) { document.addEventListener(ev, function () { setTimeout(setKbd, 0); }); });
if (window.visualViewport) window.visualViewport.addEventListener('resize', setKbd);
