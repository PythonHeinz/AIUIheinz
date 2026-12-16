/* lib/dashboard/bild.js – Bildanhang des Dashboards (Auftrag Bild Schritt 2): baut die Steuerung aus lib/shared/bild.js und hängt sie an `state.anhang`.
 * ES module (docs/MODULE.md). Importiert nur base.js und state.js; `send.js` und `messages.js` benutzen `state.anhang`. */

import { $, PV, Heinz, HeinzCaps, baueAnhang, baueErzeugen } from './base.js';
import { t } from './i18n.js';
import { saveSettings } from './persist.js';
import { renderModelSheet } from './caps.js';
import { settings, state } from './state.js';
import { switchProvider } from './engine.js';
import { openMenu } from './menu.js';
import { melde } from './meldungen.js';

export function initBild() {
    state.erzeugen = baueErzeugen({ PV: PV, sprache: function () { return Heinz.lang; }, daten: function () { return HeinzCaps.data(); }, aktuell: function () { return settings.provider; }, wo: $('thumbs'), eingabe: $('query'), senden: $('send-btn'), wurzel: document.body,
        meldung: function (text) { melde('bild-note', { text: text, art: 'warn', instanz: 'ersatz' }); },
        zumSchluessel: function (id) { if (id !== settings.provider) switchProvider(id); openMenu('engine'); } });
    // Plus-Knopf (Entwurf 01.12.2026): ist der Bildmodus an, zeigt er ein X und beendet den Modus; sonst öffnet er das Menü mit Kamera, Galerie, Bild erzeugen und den Bildeinstellungen.
    // Der Funken-Knopf bleibt im DOM (unsichtbar) und trägt den Zustand; das Menü löst ihn aus. Dieser Fänger muss vor dem Menü des Anhangs registriert sein.
    const gen = function () { return document.querySelector('#prompt-wrap .gen-knopf'); };
    $('attach').addEventListener('click', function (ev) { if (document.body.classList.contains('gen-bild') && gen()) { ev.stopImmediatePropagation(); gen().click(); } });
    state.anhang = baueAnhang({ zusatz: function () { return [
            { symbol: 'i-sparkle', text: t('plusGen'), tun: function () { if (gen()) gen().click(); } },
            { symbol: 'i-sliders', text: t('plusBild'), tun: function () { openMenu('bild'); } }]; }, PV: PV, sprache: function () { return Heinz.lang; }, daten: function () { return HeinzCaps.data(); }, knopf: $('attach'), leiste: $('thumbs'), kosten: $('costline'), hinweis: $('bild-ask'),
        onChange: function () { renderModelSheet(); },
        wohin: function () { return { provider: settings.provider, model: $('model-select').value, zeichen: $('query').value.length }; } });
}

// ---- Plätze der Konfiguration (Konzept 20.1): „Bild lesen“ wählt das Modell, das angehängte Bilder liest, wenn das Chatmodell es nicht kann;
// „Bild erzeugen“ ist der Stand des Funken-Panels (state.erzeugen.stand()). Beides speichert und lädt die Konfiguration (configs.js). ----
const slotKey = function (s) { return s && s.provider && s.model ? s.provider + '|' + s.model : ''; };
export function slotAusKey(k) { const i = String(k || '').indexOf('|'); return i > 0 ? { provider: k.slice(0, i), model: k.slice(i + 1) } : null; }
let slotLauf = false, slotZeit = 0, letzteOpts = [];   // die Liste wird neu geholt, wenn das Konfigurationsblatt gezeichnet wird (die Engine kann beim Start noch nicht erreichbar gewesen sein), höchstens alle 3 s
export async function fuelleSlots(sofort) {
    const sel = $('slot-lesen'); if (!sel || slotLauf || (!sofort && Date.now() - slotZeit < 3000)) return;
    slotLauf = true; slotZeit = Date.now();
    try { await fuelleSlotsLauf(sel); } finally { slotLauf = false; }
}
async function fuelleSlotsLauf(sel) {
    const cur = settings.bildLesen || '', opts = [{ v: '', t: t('slotNone') }], gesehen = {};
    const add = function (p, m) { const k = p.id + '|' + m; if (!gesehen[k]) { gesehen[k] = true; opts.push({ v: k, t: p.name + ' · ' + m }); } };
    for (const p of PV.list()) {
        if (!p.local && !(PV.onlineAllowed() && (!p.needsKey || PV.getKey(p.id)))) continue;
        let names = [];
        try { names = await PV.models(p.id); } catch (e) { continue; }
        for (const m of names) {
            const v = p.format === 'ollama' ? await PV.vision(p.id, m) : PV.mediaCan(p.id, m, 'image_in');
            if (v === 'yes' || (p.local && v === 'unknown' && p.format !== 'ollama')) add(p, m);
        }
    }
    if (cur && !gesehen[cur]) { const s = slotAusKey(cur), p = s && PV.get(s.provider); opts.push({ v: cur, t: (p ? p.name : s ? s.provider : '?') + ' · ' + (s ? s.model : cur) }); }
    sel.innerHTML = opts.map(function (o) { return '<option value="' + o.v.replace(/"/g, '&quot;') + '">' + o.t.replace(/[<>&]/g, '') + '</option>'; }).join('');
    sel.value = cur;
    letzteOpts = opts; fuelleErsatz(opts, cur);
    zeigeErzeugen();
}
// Ersatzmodell des Platzes „Bild lesen“: nur Modelle derselben Engine, die auch Bilder lesen (Konzept 20.2)
function fuelleErsatz(opts, cur) {
    const e = $('slot-lesen-ers'), l = $('slot-lesen-ers-l'); if (!e) return;
    const s = slotAusKey(cur), liste = s ? opts.filter(function (o) { const k = slotAusKey(o.v); return k && k.provider === s.provider && o.v !== cur; }) : [];
    if (l) l.hidden = !liste.length;
    if (!liste.length) { settings.bildLesenErsatz = ''; return; }
    e.innerHTML = '<option value="">' + t('slotNone') + '</option>' + liste.map(function (o) { return '<option value="' + slotAusKey(o.v).model.replace(/"/g, '&quot;') + '">' + slotAusKey(o.v).model.replace(/[<>&]/g, '') + '</option>'; }).join('');
    e.value = settings.bildLesenErsatz || '';
    if (e.value !== (settings.bildLesenErsatz || '')) settings.bildLesenErsatz = '';
}
// Menüseite „Bilder“ (Seitenleiste): fasst alles zu Bildern der geladenen Konfiguration zusammen und erlaubt, es dort einzustellen
const kurz = function (m) { return String(m || '').replace(/^models\//, ''); };
export function bildZeile() {
    const l = slotAusKey(settings.bildLesen), e = state.erzeugen ? state.erzeugen.stand() : null;
    return t('bildLine', { l: l ? kurz(l.model) : '–', e: e ? kurz(e.model) : '–' });
}
export async function zeigeBildSeite() {
    if (state.erzeugen) state.erzeugen.einbetten($('bild-erz'));
    fuelleSlots(true); zeigeZuordnung();
    const el = $('bild-info'); if (!el) return;
    const m = $('model-select').value || settings.model, p = PV.get(settings.provider);
    el.textContent = t('bildInfoWait');
    let v = 'unknown';
    try { v = p && p.format === 'ollama' ? await PV.vision(settings.provider, m) : PV.mediaCan(settings.provider, m, 'image_in'); } catch (e) { /* bleibt unbekannt */ }
    el.textContent = t('bildInfo', { m: kurz(m), v: t(v === 'yes' ? 'bildYes' : v === 'no' ? 'bildNo' : 'bildUnk') });
}
// Zuordnung (PV.zuordnung): nur diese Knöpfe ändern, was Heinz Chat und Companions nehmen; die Auswahl darüber ist zum Ausprobieren
export function zeigeZuordnung() {
    if (!$('zu-chat')) return;
    const z = PV.zuordnung(), c = z.chatBild, p = c && PV.get(c.provider);
    const chat = PV.imageProviders().filter(function (x) { return c && x.id === c.provider; })[0];
    $('zu-chat').textContent = c ? (p || chat ? (p || chat).name : c.provider) + ' · ' + c.model : t('zuNone');
    $('zu-comp').textContent = z.compBild || t('zuNone');
}
function zuordnen(teil) { PV.setZuordnung(teil); $('zu-note').textContent = t('zuSaved'); zeigeZuordnung(); }
function initZuordnung() {
    if (!$('zu-chat')) return;
    $('zu-chat-setzen').addEventListener('click', function () {
        const s = state.erzeugen ? state.erzeugen.stand() : null;
        if (!s) { $('zu-note').textContent = t('zuFirst'); return; }
        zuordnen({ chatBild: s });
    });
    $('zu-comp-setzen').addEventListener('click', function () {
        const s = state.erzeugen ? state.erzeugen.stand() : null;
        if (!s || s.provider !== 'openrouter') { $('zu-note').textContent = t('zuOnlyOr'); return; }
        zuordnen({ compBild: s.model });
    });
    $('zu-chat-weg').addEventListener('click', function () { zuordnen({ chatBild: null }); });
    $('zu-comp-weg').addEventListener('click', function () { zuordnen({ compBild: '' }); });
    zeigeZuordnung();
}
export function zeigeErzeugen() {
    const e = $('slot-erz'); if (!e) return;
    const s = state.erzeugen ? state.erzeugen.stand() : null;
    const aus = !PV.onlineAllowed();   // offline gibt es keine Bild-Erzeugung: der Wert bleibt gespeichert, ist aber inaktiv
    e.style.opacity = aus ? '.5' : '';
    e.textContent = aus ? t('slotMakeOff') : s ? t('slotMake', { m: (PV.get(s.provider) ? PV.get(s.provider).name : s.provider) + ' · ' + s.model }) : t('slotMakeNone');
}
export function initSlots() {
    const sel = $('slot-lesen'); if (!sel) return;
    sel.addEventListener('change', function () { settings.bildLesen = sel.value; settings.bildLesenErsatz = ''; saveSettings(); fuelleErsatz(letzteOpts, sel.value); });
    const ers = $('slot-lesen-ers'); if (ers) ers.addEventListener('change', function () { settings.bildLesenErsatz = ers.value; saveSettings(); });
    initZuordnung(); zeigeErzeugen(); fuelleSlots();
}
