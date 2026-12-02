/* tools/wikiheinz/ui/modellwahl.js – eigene Modellwahl für „Erfassen“ (getrennt von „Fragen“): Konfiguration aus dem Dashboard oder Engine und Modell einzeln; Cloud-Engines nur mit „Online erlauben“.
 *   Beim ersten Mal ist die Wahl mit der unter „Fragen“ vorbelegt. Zugriff aufs Modell nur über HeinzProviders. */
import { HeinzStore, HeinzProviders as PV, $ } from './base.js';
import { t, on } from './state.js';

const KEY = 'heinz_wikiheinz_settings', DEF = { provider: 'ollama', model: 'qwen2.5:3b', config: '' };
let cfg = { ...DEF }, seq = 0, geladen = false;
const cfgObj = () => (cfg.config ? PV.configById(cfg.config) : null);
const lokal = (id) => { const p = PV.get(id); return !!p && !!p.local; };
const erlaubt = (id) => lokal(id) || PV.onlineAllowed();        // Cloud-Engines nur mit „Online erlauben“
const speichern = () => { zeigeSumme(); const s = HeinzStore.get(KEY, {}) || {}; s.erfassen = { ...cfg }; return HeinzStore.set(KEY, s); };
function zeigeSumme() { const p = PV.get(cfg.provider); $('c-par-sum').textContent = [p ? p.name : cfg.provider, cfg.model || '–'].join(' · '); }

export function kiZugang() { const p = PV.get(cfg.provider); return { provider: cfg.provider, model: cfg.model, name: p ? p.name : cfg.provider, zustand: lokal(cfg.provider) ? 'local' : (PV.onlineAllowed() ? 'online' : 'blocked') }; }
export async function kiSieht() { try { return await PV.vision(cfg.provider, cfg.model); } catch (e) { return 'unknown'; } }
export async function kiVorbereiten() { try { await PV.prepare(cfg.provider, cfg.model); } catch (e) { /* die erste Anfrage meldet ein echtes Problem */ } }
export async function kiSenden(a, signal) {
    const kf = cfgObj(), rt = PV.runtime(cfg.provider, cfg.model, undefined, kf && kf.runtime) || {};
    const r = await PV.chat(cfg.provider, { model: cfg.model, system: a.system, messages: [{ role: 'user', content: a.user, images: a.bilder }], signal,
        options: Object.assign({}, rt.options || {}, kf && kf.tone ? kf.tone : {}, kf && kf.stop && kf.stop.length ? { stop: kf.stop.slice() } : {}, { temperature: 0, num_predict: a.maxTok || 100 }), keepAlive: rt.keepAlive });
    return r.text;
}
export function kiFehler(e) {
    if (e instanceof TypeError) return t('offline');
    if (e && e.code === 'ONLINE_BLOCKED') return t('blocked');
    if (e && e.http === 404) return t('modelNotFound', { m: cfg.model });
    return t('failed', { m: String(e && e.message || e) });
}

function fillProviders() {
    const sel = $('c-provider'); sel.textContent = '';
    PV.list().filter(p => erlaubt(p.id)).forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.name + (p.local ? '' : ' ☁'); sel.appendChild(o); });
    if (!erlaubt(cfg.provider) && PV.get(cfg.provider)) { const o = document.createElement('option'); o.value = cfg.provider; o.textContent = PV.get(cfg.provider).name + ' ☁'; sel.appendChild(o); }
    sel.value = cfg.provider;
}
async function fillModels() {
    const n = ++seq, sel = $('c-model'); sel.textContent = '';
    let names = []; try { names = await PV.models(cfg.provider); } catch (e) { names = []; }
    if (n !== seq) return;
    if (cfg.model && names.indexOf(cfg.model) < 0) names = [cfg.model].concat(names);
    names.forEach(m => { const o = document.createElement('option'); o.value = m; o.textContent = m; sel.appendChild(o); });
    sel.value = cfg.model; $('c-modelhelp').textContent = names.length <= 1 ? t('modelNone') : '';
}
function fillConfigs() {
    const sel = $('c-cfgsel'); sel.replaceChildren();
    const a = document.createElement('option'); a.value = ''; a.textContent = t('cfgDefault'); sel.appendChild(a);
    const liste = PV.configs().filter(f => erlaubt(f.provider));
    liste.forEach(f => { const o = document.createElement('option'); o.value = f.id; o.textContent = f.name + ' · ' + f.model + (lokal(f.provider) ? '' : ' ☁'); sel.appendChild(o); });
    sel.value = cfg.config && liste.some(f => f.id === cfg.config) ? cfg.config : '';
    $('c-cfghelp').textContent = liste.length ? '' : t('cfgNone');
}
function wendeKonfigAn(id) {
    if (!id) cfg = { ...DEF };
    else { const f = PV.configById(id); if (!f) return; cfg = { provider: f.provider, model: f.model, config: f.id }; }
    speichern(); fillProviders(); fillModels();
}
export function initModellwahl() {
    const s = HeinzStore.get(KEY, {}) || {}, f = s.fragen || {};
    cfg = { ...DEF, ...(s.erfassen ? s.erfassen : { provider: f.provider || DEF.provider, model: f.model || DEF.model, config: f.config || '' }) };
    zeigeSumme(); fillProviders(); fillConfigs();
    $('c-cfgsel').addEventListener('change', (e) => wendeKonfigAn(e.target.value));
    $('c-provider').addEventListener('change', (e) => { cfg = { provider: e.target.value, model: '', config: '' }; fillConfigs(); speichern(); fillModels().then(() => { const m = $('c-model'); if (!cfg.model && m.value) { cfg.model = m.value; speichern(); } }); });
    $('c-model').addEventListener('change', (e) => { cfg.model = e.target.value; cfg.config = ''; fillConfigs(); speichern(); PV.setActiveModel(cfg.provider, cfg.model); });
    on('tabwechsel', (n) => { if (n !== 'erfassen') return; fillProviders(); fillConfigs(); if (!geladen) { geladen = true; fillModels(); } });   // „Online erlauben“ wird im Dashboard-Menü geschaltet: Liste beim Öffnen des Reiters erneuern
    on('lang', () => { zeigeSumme(); fillProviders(); fillConfigs(); });
}
