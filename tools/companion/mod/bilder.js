/* tools/companion/mod/bilder.js – gesendete Bilder der Companions in einer eigenen IndexedDB (nur auf dem Gerät). Bewusst getrennt vom gemeinsamen
 * Medienspeicher (lib/shared/medien.js): dessen „Medien aufräumen“ im Dashboard kennt die Companion-Unterhaltungen nicht und würde die Bilder löschen,
 * und die Sicherung mit Medien nähme sie mit. Bis zum Senden liegen Anhänge im gemeinsamen Speicher, `uebernehmen()` zieht sie um. */
import { HeinzMedien } from '../../../lib/shared/medien.js';

let dbp = null;
function db() {
    if (!dbp) dbp = new Promise((ok, nein) => {
        const rq = indexedDB.open('heinz_companion_bilder', 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore('bilder');
        rq.onsuccess = () => ok(rq.result);
        rq.onerror = () => { dbp = null; nein(rq.error); };
    });
    return dbp;
}
const tx = (modus, fn) => db().then((d) => new Promise((ok, nein) => {
    const t = d.transaction('bilder', modus), r = fn(t.objectStore('bilder'));
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => nein(t.error);
}));

export async function uebernehmen(ids) {
    for (const id of ids) {
        const r = await HeinzMedien.holen(id);
        if (!r) continue;
        await tx('readwrite', (s) => s.put(r.blob, id));
        await HeinzMedien.loeschen(id);
    }
    return ids;
}
/* Ein erzeugtes Bild ablegen; gibt die Kennung zurück. */
export async function ablegen(blob) {
    const id = 'cpb' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    await tx('readwrite', (s) => s.put(blob, id));
    return id;
}
export const loeschen = async (ids) => { for (const id of ids) await tx('readwrite', (s) => s.delete(id)); };
export const holen = (id) => tx('readonly', (s) => s.get(id));
export async function dataUrl(id) {
    const blob = await tx('readonly', (s) => s.get(id));
    if (!blob) return '';
    return new Promise((ok, nein) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => nein(f.error); f.readAsDataURL(blob); });
}
