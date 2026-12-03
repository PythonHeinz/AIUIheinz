/* tools/studio/ui/state.js – gemeinsamer Zustand, Meldungen, Einstellungen (klein über HeinzStore, Präfix heinz_studio_). Bilder liegen in ../mod/db.js. */
import { Heinz, HeinzStore, $ } from './base.js';
import { D } from './i18n.js';

export const t = (k, v) => Heinz.t(D, k, v);
export { $ };
export const DEFAULTS = { maxMP: 24, kostenGrenzeUsd: 5 };
export const S = {
    tab: 'bib', cfg: Object.assign({}, DEFAULTS), liste: [], auswahl: null,
    ex: { format: 'jpeg', qualitaet: 90, modus: 'original', wert: 1600, meta: { modus: 'keine', ort: false, f: {} } },
};
export async function ladeEinstellungen() { await HeinzStore.open(); S.cfg = Object.assign({}, DEFAULTS, HeinzStore.get('heinz_studio_settings', {}) || {}); }
export const speichereEinstellungen = () => HeinzStore.set('heinz_studio_settings', S.cfg);

const subs = {};
export const on = (n, f) => { (subs[n] = subs[n] || []).push(f); };
export const emit = (n, ...a) => { (subs[n] || []).forEach((f) => f(...a)); };

export function msg(text, kind) {
    const el = $('msg');
    el.textContent = text; el.className = 'notice' + (kind ? ' ' + kind : ''); el.hidden = !text;
    clearTimeout(msg.t);
    if (text && kind !== 'err') msg.t = setTimeout(() => { el.hidden = true; }, 7000);
}
