/* tools/logbuch/ui/db.js – eigene Datenbanken (docs/agent/NEUES_WERKZEUG.md Abschnitt 3; Speicherbeschluss 31.12.2026).
 * `heinz_logbuch`: Einträge samt Fotos (`eintraege`) und die Fotos des ungespeicherten Entwurfs (`entwurf`); Teil der Sicherung.
 * `logbuch_audio`: Tonaufnahmen. Der Name beginnt absichtlich nicht mit „heinz“: so bleiben Stimmen außerhalb der Sicherung (wie beim Tonband). */
const DBS = { heinz_logbuch: ['eintraege', 'entwurf'], logbuch_audio: ['audio'] };
const offen = {};
function db(name) {
    return offen[name] || (offen[name] = new Promise((ok, no) => {
        const r = indexedDB.open(name, 1);
        r.onupgradeneeded = () => DBS[name].forEach((s) => r.result.createObjectStore(s));
        r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); delete offen[name]; }; ok(r.result); };
        r.onerror = () => { delete offen[name]; no(r.error); };
    }));
}
async function tu(name, store, art, fn) {
    const d = await db(name);
    return new Promise((ok, no) => {
        const tx = d.transaction(store, art), r = fn(tx.objectStore(store));
        tx.oncomplete = () => ok(r.result); tx.onerror = tx.onabort = () => no(tx.error);
    });
}
export const alle = () => tu('heinz_logbuch', 'eintraege', 'readonly', (s) => s.getAll());
export const schreibe = (e) => tu('heinz_logbuch', 'eintraege', 'readwrite', (s) => s.put(e, e.id));
export const loesche = (id) => tu('heinz_logbuch', 'eintraege', 'readwrite', (s) => s.delete(id));
export const fotosLesen = () => tu('heinz_logbuch', 'entwurf', 'readonly', (s) => s.get('fotos'));
export const fotosSchreiben = (l) => tu('heinz_logbuch', 'entwurf', 'readwrite', (s) => (l.length ? s.put(l, 'fotos') : s.delete('fotos')));
export const audioLesen = (id) => tu('logbuch_audio', 'audio', 'readonly', (s) => s.get(id));
export const audioSchreiben = (id, blob) => tu('logbuch_audio', 'audio', 'readwrite', (s) => (blob ? s.put(blob, id) : s.delete(id)));
