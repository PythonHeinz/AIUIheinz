/* tools/mischpult/ui/state.js – Zustand; Regler, Voreinstellungen und Verlauf im HeinzStore (heinz_mischpult_*), Entwurf über lib/shared/entwurf.js. */
import { HeinzStore } from './base.js';
import { faderNormal, ZIELE } from '../mod/rezepte.js';

const STAND = 'heinz_mischpult_stand', PRESETS = 'heinz_mischpult_presets', VERLAUF = 'heinz_mischpult_verlauf';
export const MAX_VERLAUF = 10, MAX_PRESETS = 20;

export const S = { ziel: 'straffen', fader: faderNormal(), xy: { x: 0.5, y: 0.5 }, anbieter: '', modell: '', quelle: '', ergebnis: '' };

export function einstellungen() { return { ziel: S.ziel, fader: { ...S.fader }, xy: { ...S.xy } }; }
export function setze(e) {
    if (!e || typeof e !== 'object') return;
    if (ZIELE.includes(e.ziel)) S.ziel = e.ziel;
    S.fader = faderNormal(e.fader);
    const w = (v) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : 0.5);
    S.xy = { x: w(e.xy && e.xy.x), y: w(e.xy && e.xy.y) };
}
export function lade() {
    const s = HeinzStore.get(STAND, null);
    if (s) { setze(s); S.anbieter = String(s.anbieter || ''); S.modell = String(s.modell || ''); }
}
export function merke() { HeinzStore.set(STAND, { ...einstellungen(), anbieter: S.anbieter, modell: S.modell }); }

const liste = (k) => { const l = HeinzStore.get(k, []); return Array.isArray(l) ? l : []; };
export const presets = () => liste(PRESETS);
export function presetSpeichern(name) {
    name = String(name || '').trim().slice(0, 40);
    if (!name) return;
    HeinzStore.set(PRESETS, [{ name, ...einstellungen() }, ...presets().filter((p) => p.name !== name)].slice(0, MAX_PRESETS));
}
export function presetWeg(name) { HeinzStore.set(PRESETS, presets().filter((p) => p.name !== name)); }
export const verlauf = () => liste(VERLAUF);
export function verlaufDazu() { HeinzStore.set(VERLAUF, [{ zeit: Date.now(), quelle: S.quelle, ergebnis: S.ergebnis, ...einstellungen() }, ...verlauf()].slice(0, MAX_VERLAUF)); }
export function verlaufWeg(zeit) { HeinzStore.set(VERLAUF, verlauf().filter((v) => v.zeit !== zeit)); }
