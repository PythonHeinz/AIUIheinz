/* tools/rezeptblock/mod/db.js – eigener Speicher des Werkzeugs: IndexedDB `heinz_rezeptblock`, Store `notizen` (Fotos als Blob).
 * Nur auf dem Gerät, nicht in der Sicherung. */
const NAME = 'heinz_rezeptblock', STORE = 'notizen';
export const ENTWURF = '_entwurf';   // die eine ungespeicherte Notiz, keine Notiz der Liste
let db = null;
function oeffne() {
    if (db) return db;
    db = new Promise((ok, nein) => {
        const r = indexedDB.open(NAME, 1);
        r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
        r.onsuccess = () => ok(r.result);
        r.onerror = () => { db = null; nein(r.error); };
    });
    return db;
}
async function tun(modus, f) {
    const d = await oeffne();
    return new Promise((ok, nein) => {
        const tx = d.transaction(STORE, modus), r = f(tx.objectStore(STORE));
        tx.oncomplete = () => ok(r.result);
        tx.onerror = tx.onabort = () => nein(tx.error);
    });
}
export const alle = async () => (await tun('readonly', (s) => s.getAll())).sort((a, b) => b.ts - a.ts);
export const lege = (n) => tun('readwrite', (s) => s.put(n));
export const loesche = (id) => tun('readwrite', (s) => s.delete(id));
export async function dauerhaft() { try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch { /* unbekannt */ } }
