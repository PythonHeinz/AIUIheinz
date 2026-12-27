/* tools/buchfrage/mod/db.js – importierte Bücher als Text, eigene IndexedDB „buchfrage“.
 * Der Name beginnt absichtlich nicht mit „heinz“: So nimmt die Sicherung (lib/shared/sicherung.js) Buchtexte nie von selbst mit (Beschluss: nur auf ausdrückliche Wahl). */
const wrap = req => new Promise((ok, no) => { req.onsuccess = () => ok(req.result); req.onerror = () => no(req.error); });
function open() {
    return new Promise((ok, no) => {
        const r = indexedDB.open('buchfrage', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('buecher', { keyPath: 'id' });
        r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
}
async function mit(modus, f) {
    const db = await open();
    try {
        const tx = db.transaction('buecher', modus);
        const fertig = new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => no(tx.error || new Error('abort')); });
        const res = await wrap(f(tx.objectStore('buecher')));
        await fertig;
        return res;
    } finally { db.close(); }
}
export const alle = () => mit('readonly', s => s.getAll());
export const hole = id => mit('readonly', s => s.get(id));
export const lege = buch => mit('readwrite', s => s.put(buch));
export const loesche = id => mit('readwrite', s => s.delete(id));
