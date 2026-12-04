/* tools/heinzpad/ui/state.js – gemeinsamer Zustand der Seite, Speichern, Hilfen. Kleine Daten über HeinzStore (Präfix heinz_heinzpad_), Sets und Klänge in mod/speicher.js. */
import { Heinz, HeinzStore, $ } from './base.js';
import { D } from './i18n.js';
import * as SP from '../mod/speicher.js';
import * as K from '../mod/klang.js';
import { padHolen, neuesPad, padBereinigen, puffergroesseMB, GRENZEN } from '../mod/set.js';

export const KEY = { zustand: 'heinz_heinzpad_zustand', latenz: 'heinz_heinzpad_latenz' };
/** Aufnahme-Versatz in ms (gemessen oder getippt); die Aufnahme wird um diesen Wert nach vorn geschoben. */
export const latenzMs = () => { const v = HeinzStore.get(KEY.latenz, 0); return Number.isFinite(v) ? Math.min(1000, Math.max(0, Math.round(v))) : 0; };
export const t = (k, v) => Heinz.t(D, k, v);
export const S = { set: null, sets: [], bank: 0, modus: 'spielen', ansicht: 'pads', kontext: null, sel: null, klaenge: new Map(), aufnahme: null };   // klaenge: id -> Metadaten (ohne Blob)

const hoerer = [];
export const beiAenderung = (fn) => hoerer.push(fn);
export const emit = (was) => hoerer.forEach((f) => f(was));

let msgTimer = null;
export function msg(text, kind) { const m = $('msg'); clearTimeout(msgTimer); m.textContent = text || ''; m.className = text ? 'an' + (kind ? ' ' + kind : '') : ''; if (text) msgTimer = setTimeout(() => { m.textContent = ''; m.className = ''; }, kind === 'warn' ? 14000 : 6000); }   // fester Meldestreifen unter der Kopfzeile, Tippen blendet aus

let timer = null;
/** Schreibt Set und Auswahl sofort (vor Setwechsel, beim Ausblenden der Seite). */
export function sofort() {
    clearTimeout(timer); timer = null;
    HeinzStore.set(KEY.zustand, { set: S.set && S.set.id, bank: S.bank });
    return S.set ? SP.setLegen(S.set) : Promise.resolve();
}
export function sichern() { clearTimeout(timer); timer = setTimeout(sofort, 250); }
export const padNr = (i) => S.bank * GRENZEN.bank + i;
export const pad = (nr) => padHolen(S.set, nr);
let warm = null;
export function padSetzen(nr, teil) {
    S.set.pads[String(nr)] = padBereinigen(Object.assign({}, pad(nr), teil));
    sichern(); emit('pad');
    clearTimeout(warm); warm = setTimeout(() => { const q = pad(nr), b = q.klang && q.tempo && q.ton ? K.gepuffert(q.klang) : null; if (b) { try { K.dehnPuffer(b, q.ton); } catch (e) { /* Kontext fehlt noch */ } } }, 500);   // Dehnen vorrechnen, damit das Antippen nicht wartet
}
export const padLeer = (nr) => { const p = S.set.pads[String(nr)]; return !p || !p.klang; };
export const usd = (n) => (Math.round(n * 100) / 100).toFixed(2);

/** Puffer eines Klangs holen (aus dem Zwischenspeicher oder aus der Ablage) und für das Antippen bereitlegen. */
export async function laden(id) {
    K.starten();   // erzeugt den Kontext sofort (ohne Berührung bleibt er schlafend, Dekodieren geht trotzdem)
    return K.puffer(id, SP.klangHolen);
}
export async function setVorladen() {
    const ids = Array.from(new Set(Object.values(S.set.pads).map((p) => p.klang).filter(Boolean)));
    let fehler = false;
    for (const id of ids) { try { if (!(await laden(id))) fehler = true; } catch (e) { fehler = true; } }
    Object.values(S.set.pads).forEach((p) => { const b = p.klang && p.tempo && p.ton ? K.gepuffert(p.klang) : null; if (b) { try { K.dehnPuffer(b, p.ton); } catch (e) { /* Kontext fehlt noch: später beim Antippen */ } } });
    if (fehler) msg(t('ladenFehler'), 'warn');
}
export function speicherInfo() {
    const ids = new Set(Object.values(S.set.pads).map((p) => p.klang).filter(Boolean));
    const k = Array.from(ids).map((id) => S.klaenge.get(id)).filter(Boolean);
    const mb = puffergroesseMB(k);
    const kosten = k.reduce((n, r) => n + (typeof r.kosten === 'number' ? r.kosten : 0), 0);
    return { pads: Object.values(S.set.pads).filter((p) => p.klang).length, klaenge: ids.size, mb, kosten };
}
export { K, SP, neuesPad, GRENZEN, D };
