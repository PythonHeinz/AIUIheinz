/* tools/studio/ui/ki.js – Blatt „KI“ (Ablauf B): Bild erzeugen oder das offene Bild per Anweisung ändern. Fundament nur lesend (HeinzProviders.generate, Kostenpreise).
 * Regeln: ohne „Online erlauben“ und Schlüssel kein Aufruf (grau mit Grund); Preis vorab; die Kostengrenze (Einstellungen) blockiert einen Aufruf, dessen Schätzung darüber liegt;
 * die Bytes der Antwort bleiben unverändert (Wasserzeichen), Ergebnisse tragen „KI“ + Modell und landen als NEUES Bild in der Bibliothek, das Original bleibt. Keine Personenerkennung. */
import { Heinz, HeinzProviders as PV, HeinzCaps, formatUsd, HeinzStore, $ } from './base.js';
import { S, t, on, emit, msg } from './state.js';
import { E } from './buehne.js';
import { nimmBild, ladeListe } from './bibliothek.js';
import { exportiereDokument } from '../mod/bildio.js';
import { vorlageFehler, SEITEN, GROESSEN, pruefeKosten, schaetzung, aufrufDaten, bearbeitenMoeglich, inBlob, dateiname, herkunft } from '../mod/ki.js';
import { oeffneBlatt } from './dock.js';

const KEY = 'heinz_studio_ki';
const VORGABEN = { cut: 'Cut out the main subject and place it on a plain white background. Keep the subject itself unchanged.', remove: 'Remove the following from the image and fill the area naturally, change nothing else: ', bg: 'Keep the main subject unchanged and replace the background with: ' };
const K = { modus: 'erzeugen', engine: '', modell: '', aspect: '', size: '', n: 1, modelle: {}, lade: false, laeuft: null, ergebnisse: [], bestaetigt: false };
const usd = (v) => formatUsd(v, Heinz.lang === 'de' ? 'de' : 'en');
const bildAnbieter = () => (PV.imageProviders ? PV.imageProviders() : []);   // reine Bildanbieter (WaveSpeed) kennt PV.get nicht; nur zum Bearbeiten
const engines = () => PV.list().filter((p) => !p.local).concat(K.modus === 'bearbeiten' ? bildAnbieter() : []);
const engineVon = (id) => PV.get(id) || bildAnbieter().filter((x) => x.id === id)[0] || null;
const aktEngine = () => engineVon(K.engine);
const bildAllein = () => !!E.bild && !!E.dok;

function lade() { const g = HeinzStore.get(KEY, {}) || {}; ['engine', 'modell', 'aspect', 'size'].forEach((k) => { if (typeof g[k] === 'string') K[k] = g[k]; }); if (g.n) K.n = aufrufDaten({ anzahl: g.n }).n; }
const speichere = () => HeinzStore.set(KEY, { engine: K.engine, modell: K.modell, aspect: K.aspect, size: K.size, n: K.n });

function grund() {   // warum der Knopf grau ist (oder null)
    const p = aktEngine();
    if (!p) return t('kiNoModels');
    if (!PV.onlineAllowed()) return t('kiOff');
    if (p.needsKey && !PV.getKey(p.id)) return t('kiNoKey', { e: p.name });
    if (K.modus === 'bearbeiten') {
        if (!bildAllein()) return t('kiNoImage');
        if (!bearbeitenMoeglich(p).ok) return t('kiEditEngine');
    }
    if (K.lade) return t('kiLoading');
    if (!K.modell) return t('kiNoModels');
    return null;
}

async function ladeModelle() {
    const p = aktEngine();
    if (!p || !PV.onlineAllowed() || (p.needsKey && !PV.getKey(p.id)) || K.modelle[p.id]) { zeichne(); return; }
    if (p.format === 'wavespeed') { K.modelle[p.id] = { models: PV.wavespeedEditModels(), verified: false }; if (K.modelle[p.id].models.indexOf(K.modell) < 0) K.modell = K.modelle[p.id].models[0]; zeichne(); return; }
    K.lade = true; zeichne();
    try { K.modelle[p.id] = await PV.imageModels(p.id); } catch (e) { K.modelle[p.id] = { models: [], verified: false, fehler: e && e.message ? e.message : String(e) }; }
    K.lade = false;
    const l = K.modelle[p.id].models;
    if (l.indexOf(K.modell) < 0) K.modell = l[0] || '';
    zeichne();
}

async function preis() {
    try { await HeinzCaps.load(); } catch (e) { /* ohne Daten: Preis unbekannt */ }
    const d = HeinzCaps.data && HeinzCaps.data();
    return schaetzung(d, K.engine, K.modell, null, { groesse: K.size || '1K', anzahl: K.n }).usd;
}

function optionen(sel, liste, wert, label) { sel.innerHTML = liste.map((v) => '<option value="' + Heinz.esc(v) + '"' + (v === wert ? ' selected' : '') + '>' + Heinz.esc(label ? label(v) : v) + '</option>').join(''); }

let zeichneT = 0;
async function zeichne() {
    const my = ++zeichneT, p = aktEngine();
    $('ki-modus').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.m === K.modus));
    $('ki-modushelp').textContent = t(K.modus === 'erzeugen' ? 'kiHelpCreate' : 'kiHelpEdit');
    optionen($('ki-engine'), engines().map((e) => e.id), K.engine, (id) => (engineVon(id) || {}).name || id);
    const m = K.modelle[K.engine], liste = m ? m.models : [];
    optionen($('ki-model'), liste.length ? liste : [''], K.modell, (v) => v || (K.lade ? t('kiLoading') : t('kiNoModels')));
    $('ki-modelhelp').textContent = m && m.models.length && m.verified === false ? t('kiUnverified') : '';
    optionen($('ki-aspect'), SEITEN, K.aspect, (v) => v || t('kiAuto'));
    optionen($('ki-size'), GROESSEN, K.size, (v) => v || t('kiAuto'));
    $('ki-n').value = String(K.n);
    $('row-aspect').hidden = K.modus === 'bearbeiten';
    $('ki-presets').hidden = $('ki-presethelp').hidden = K.modus !== 'bearbeiten';
    $('ki-prompt').placeholder = K.modus === 'erzeugen' ? t('kiPromptPh') : '';
    $('ki-sum').textContent = [(engineVon(K.engine) || {}).name || K.engine, (K.modell || '').replace(/^models\//, ''), K.modus === 'erzeugen' && K.aspect ? K.aspect : '', K.size || '', K.n > 1 ? K.n + '×' : ''].filter(Boolean).join(' · ');
    // Mauer-Hinweis: was verlässt das Gerät
    const leave = $('ki-leave'); leave.hidden = !p || !PV.onlineAllowed();
    if (!leave.hidden) leave.textContent = t(K.modus === 'bearbeiten' ? 'kiLeave' : 'kiLeaveText', { e: p.name }) + (K.modus === 'bearbeiten' && p.format === 'wavespeed' ? ' ' + t('kiLeaveWs') : '');
    // Kosten
    const g = grund(), est = g ? null : await preis();
    if (my !== zeichneT) return;
    const chk = pruefeKosten(est, S.cfg.kostenGrenzeUsd);
    let txt = t('kiEstimate', { usd: usd(est) }) + ' · ' + t('kiLimit', { usd: usd(S.cfg.kostenGrenzeUsd) });
    if (!g && chk.grund === 'limit') txt += '\n' + t('kiBlockLimit');
    if (!g && chk.grund === 'zero') txt += '\n' + t('kiBlockZero');
    if (!g && chk.grund === 'unknown' && K.bestaetigt) txt += '\n' + t('kiUnknown');
    $('ki-kosten').textContent = g || txt; $('ki-kosten').style.whiteSpace = 'pre-line';
    const go = $('ki-go'); go.disabled = !!g || !chk.ok || !!K.laeuft;
    $('ki-go-t').textContent = K.laeuft ? t('kiWorking') : K.bestaetigt && chk.grund === 'unknown' ? t('kiConfirm') : t(K.modus === 'erzeugen' ? 'kiGoCreate' : 'kiGoEdit');
    $('ki-stop').hidden = !K.laeuft;
    zeichneErgebnisse();
}

function zeichneErgebnisse() {
    const r = $('ki-res'); r.innerHTML = '';
    K.ergebnisse.forEach((e, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'st-th' + (e.id ? ' got' : ''); b.dataset.i = String(i);
        b.setAttribute('aria-label', e.id ? t('kiOpen') : t('kiTake'));
        const im = document.createElement('img'); im.alt = ''; im.src = e.url; b.appendChild(im);
        const tag = document.createElement('span'); tag.className = 'st-tag'; tag.textContent = t('kiBadge') + ' · ' + (e.id ? t('kiTaken') : t('kiTake')); b.appendChild(tag);
        r.appendChild(b);
    });
    $('ki-take').hidden = !K.ergebnisse.some((e) => !e.id);
}

async function bildFuerAnweisung() {
    const r = await exportiereDokument(E.bild.blob, E.dok, { format: 'jpeg', qualitaet: 0.9, ziel: { modus: 'langkante', wert: 2048 }, maxMP: S.cfg.maxMP });   // Zuschnitt, Farben und Zeichnungen inklusive; Ortsdaten fallen weg
    return new Promise((ok, nein) => { const fr = new FileReader(); fr.onload = () => { const s = String(fr.result); ok({ mime: 'image/jpeg', data: s.slice(s.indexOf(',') + 1) }); }; fr.onerror = () => nein(fr.error); fr.readAsDataURL(r.blob); });
}

async function los() {
    const prompt = $('ki-prompt').value.trim();
    if (!prompt) { meldung(t('kiNeedPrompt'), 'warn'); return; }
    if (grund()) return;
    const est = await preis(), chk = pruefeKosten(est, S.cfg.kostenGrenzeUsd);
    if (!chk.ok) { zeichne(); return; }
    if (chk.grund === 'unknown' && !K.bestaetigt) { K.bestaetigt = true; zeichne(); return; }   // unbekannter Preis: zweiter Tipp
    K.bestaetigt = false;
    const d = aufrufDaten({ anzahl: K.n, aspect: K.aspect, size: K.size }), ac = new AbortController(), vonId = K.modus === 'bearbeiten' && E.bild ? E.bild.meta.id : null;
    K.laeuft = ac; meldung(''); zeichne();
    try {
        const req = { model: K.modell, prompt: prompt, n: d.n, size: d.size, signal: ac.signal };
        if (K.modus === 'bearbeiten') req.images = [await bildFuerAnweisung()]; else req.aspect = d.aspect;
        const r = await PV.generate(K.engine, req);
        const je = typeof r.cost === 'number' ? r.cost : (est === null ? null : est);
        r.images.forEach((im) => K.ergebnisse.push({ blob: im.data ? inBlob(im.data, im.mime) : null, url: im.data ? '' : im.url, mime: im.mime || 'image/png', prompt: prompt, modus: K.modus, von: vonId, usd: r.images.length ? (je === null ? null : je / r.images.length) : null, id: null }));
        for (const e of K.ergebnisse) { if (e.blob && !e.url) e.url = URL.createObjectURL(e.blob); }
        meldung(r.images.length > 1 ? t('kiDoneN', { n: r.images.length, usd: usd(je) }) : t('kiDone', { usd: usd(je) }), 'ok');
    } catch (e) {
        if (e && (e.name === 'AbortError' || ac.signal.aborted)) meldung(t('kiCancelled'));
        else if (e && e.code === 'NO_IMAGE') meldung(t('kiRefused', { m: e.message }), 'warn');
        else meldung(vorlageFehler(e, Heinz.lang, K.modus === 'bearbeiten') || t('kiFailed', { m: e && e.message ? e.message : String(e) }), 'err');
    } finally { K.laeuft = null; zeichne(); }
}

function meldung(text, kind) { const el = $('ki-msg'); el.textContent = text; el.className = 'notice' + (kind ? ' ' + kind : ''); el.hidden = !text; }

async function uebernimm(e, oeffne) {
    if (e.id) { if (oeffne) { S.auswahl = e.id; emit('open', e.id); } return e.id; }
    let blob = e.blob;
    if (!blob && e.url) { try { blob = await (await fetch(e.url)).blob(); } catch (x) { meldung(t('kiFailed', { m: String(x && x.message || x) }), 'err'); return null; } }   // Anbieter lieferte eine Adresse
    const i = K.ergebnisse.indexOf(e);
    e.id = await nimmBild(blob, dateiname(e.prompt, i, blob.type || e.mime), herkunft({ engine: K.engine, modell: K.modell, modus: e.modus, prompt: e.prompt, von: e.von, usd: e.usd }));
    await ladeListe();
    return e.id;
}

export function initKi() {
    lade();
    const alle = engines().map((e) => e.id);
    if (alle.indexOf(K.engine) < 0) K.engine = alle.indexOf('google') >= 0 ? 'google' : (alle[0] || '');
    $('ki-modus').addEventListener('click', (ev) => { const b = ev.target.closest('[data-m]'); if (!b) return; K.modus = b.dataset.m; K.bestaetigt = false; if (engines().map((e) => e.id).indexOf(K.engine) < 0) { K.engine = 'google'; K.modell = ''; ladeModelle(); } else zeichne(); });
    $('ki-engine').addEventListener('change', (ev) => { K.engine = ev.target.value; K.modell = ''; K.bestaetigt = false; speichere(); ladeModelle(); });
    $('ki-model').addEventListener('change', (ev) => { K.modell = ev.target.value; K.bestaetigt = false; speichere(); zeichne(); });
    $('ki-aspect').addEventListener('change', (ev) => { K.aspect = ev.target.value; speichere(); zeichne(); });
    $('ki-size').addEventListener('change', (ev) => { K.size = ev.target.value; K.bestaetigt = false; speichere(); zeichne(); });
    $('ki-n').addEventListener('change', (ev) => { K.n = aufrufDaten({ anzahl: ev.target.value }).n; K.bestaetigt = false; speichere(); zeichne(); });
    $('ki-presets').addEventListener('click', (ev) => { const b = ev.target.closest('[data-p]'); if (!b || !VORGABEN[b.dataset.p]) return; const f = $('ki-prompt'); f.value = VORGABEN[b.dataset.p]; K.bestaetigt = false; f.focus(); f.setSelectionRange(f.value.length, f.value.length); });
    $('ki-prompt').addEventListener('input', () => { K.bestaetigt = false; });
    $('ki-go').addEventListener('click', los);
    $('ki-stop').addEventListener('click', () => { if (K.laeuft) K.laeuft.abort(); });
    $('ki-res').addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-i]'); if (!b) return;
        const e = K.ergebnisse[+b.dataset.i], war = !!e.id, id = await uebernimm(e, true);
        if (id && !war) { S.auswahl = id; emit('open', id); msg(t('kiAdded'), 'ok'); }
        if (id) oeffneBlatt(null);
    });
    $('ki-all').addEventListener('click', async () => { for (const e of K.ergebnisse) if (!e.id) await uebernimm(e, false); zeichneErgebnisse(); msg(t('kiAdded'), 'ok'); });
    on('blatt', (n) => { if (n === 'ai') { K.bestaetigt = false; if (!K.modell || !K.modelle[K.engine]) ladeModelle(); else zeichne(); } });
    on('cfg', () => zeichne()); on('lang', () => zeichne()); on('geoeffnet', () => zeichne()); on('geleert', () => zeichne());
    zeichne();
}
