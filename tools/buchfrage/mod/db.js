/* tools/buchfrage/mod/db.js – importierte Bücher als Text, eigene IndexedDB „buchfrage“.
 * Der Name beginnt absichtlich nicht mit „heinz“: So nimmt die Sicherung (lib/shared/sicherung.js) Buchtexte nie von selbst mit (Beschluss: nur auf ausdrückliche Wahl). */
const wrap = req => new Promise((ok, no) => { req.onsuccess = () => ok(req.result); req.onerror = () => no(req.error); });
function open() {
    return new Promise((ok, no) => {
        const r = indexedDB.open('buchfrage', 2);
        r.onupgradeneeded = () => {
            // buecher: importiert · auszug: gelesener Text der docHeinz-Bücher (nur Zwischenspeicher) · stellen: gesendete Fundstellen je Frage
            for (const n of ['buecher', 'auszug', 'stellen']) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' });
        };
        r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
}
async function mit(modus, f, name = 'buecher') {
    const db = await open();
    try {
        const tx = db.transaction(name, modus);
        const fertig = new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => no(tx.error || new Error('abort')); });
        const res = await wrap(f(tx.objectStore(name)));
        await fertig;
        return res;
    } finally { db.close(); }
}
export const alle = () => mit('readonly', s => s.getAll());
export const hole = id => mit('readonly', s => s.get(id));
export const lege = buch => mit('readwrite', s => s.put(buch));
export const loesche = id => mit('readwrite', s => s.delete(id));
export const auszug = id => mit('readonly', s => s.get(id), 'auszug');
export const legeAuszug = a => mit('readwrite', s => s.put(a), 'auszug');
export const stellen = id => mit('readonly', s => s.get(id), 'stellen');
export const legeStellen = a => mit('readwrite', s => s.put(a), 'stellen');
export const loescheStellen = id => mit('readwrite', s => s.delete(id), 'stellen');
