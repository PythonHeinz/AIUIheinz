/* tools/hoerspiel/mod/lager.js – erzeugte Takes in der eigenen IndexedDB `heinz_hoerspiel_audio` (nie in der Sicherung, keine Obergrenze wie bei heinz_tts). */
import { schluessel } from '../../../lib/shared/tts.js';

const DB = 'heinz_hoerspiel_audio', STORE = 'takes';
let dbp = null;
function oeffne() {
    if (!dbp) dbp = new Promise((ok, nein) => {
        const rq = indexedDB.open(DB, 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore(STORE, { keyPath: 'key' });
        rq.onsuccess = () => ok(rq.result);
        rq.onerror = () => nein(rq.error);
    });
    dbp.catch(() => { dbp = null; });
    return dbp;
}
const tx = (modus, fn) => oeffne().then((db) => new Promise((ok, nein) => {
    const t = db.transaction(STORE, modus), r = fn(t.objectStore(STORE));
    t.oncomplete = () => ok(r && 'result' in r ? r.result : undefined);
    t.onerror = t.onabort = () => nein(t.error);
}));

/** Alles, was den Ton ändert: Text, Stimme samt Stand, Modell, Länge der Stimmprobe, ZDR. */
export const taktSchluessel = ({ text, stimme, modell, ref, zdr }) =>
    schluessel({ text, stimme, modell, clips: stimme.clips.length + (zdr ? 'z' : ''), mitText: true, sekunden: ref === '20' ? 20 : 0 });
export const alleSchluessel = () => tx('readonly', (s) => s.getAllKeys()).then((l) => new Set(l)).catch(() => new Set());
export const holen = (key) => tx('readonly', (s) => s.get(key)).then((e) => (e ? e.blob : null)).catch(() => null);
export const legen = (key, blob, stueck) => tx('readwrite', (s) => { s.put({ key, blob, stueck, ts: Date.now() }); });
