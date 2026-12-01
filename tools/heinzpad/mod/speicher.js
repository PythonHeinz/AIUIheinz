/* tools/heinzpad/mod/speicher.js – Ablage von heinzPAD in einer eigenen IndexedDB `heinz_heinzpad` (Regel Insel, docs/agent/NEUES_WERKZEUG.md 3; nicht in `heinz`, nicht in Sicherungen).
 * Speicher `klaenge`: Rohdatei als Blob wie geliefert oder importiert plus Metadaten; Speicher `sets`: Belegung der Pads als JSON, verweist auf Klang-IDs.
 * ES module, Ebene 0 (importiert nichts). Ist IndexedDB nicht verfügbar oder gesperrt, hält ein Rückfall im Arbeitsspeicher die Daten bis zum Neuladen (`modus()` = 'memory').
 *   open()                       -> Promise<'db'|'memory'>
 *   klangLegen(blob, meta)       -> Promise<id>     meta: { name, art, ki, modell, prompt, dauer, rate, kanaele }
 *   klangHolen(id)               -> Promise<record|null>      record: { id, blob, mime, bytes, ts, name, art, ki, modell, prompt, dauer, rate, kanaele }
 *   klangListe()                 -> Promise<[record ohne blob]>
 *   klangLoeschen(id), klangAktualisieren(id, teil)
 *   setLegen(set), setHolen(id), setListe(), setLoeschen(id)
 *   groesse()                    -> Promise<{ anzahl, bytes }>
 *   aufraeumen(belegt)           -> Promise<{ entfernt, bytes }>  löscht Klänge, deren ID in keinem Set (Menge `belegt`) vorkommt */
const DB = 'heinz_heinzpad', V = 1;
let dbp = null, art = 'db';
const mem = { klaenge: new Map(), sets: new Map() };

export const modus = () => art;

export function open() {
    if (dbp) return dbp;
    dbp = new Promise((ok) => {
        if (!window.indexedDB) { art = 'memory'; return ok(art); }
        let rq;
        try { rq = indexedDB.open(DB, V); } catch (e) { art = 'memory'; return ok(art); }
        rq.onupgradeneeded = () => { const d = rq.result; if (!d.objectStoreNames.contains('klaenge')) d.createObjectStore('klaenge', { keyPath: 'id' }); if (!d.objectStoreNames.contains('sets')) d.createObjectStore('sets', { keyPath: 'id' }); };
        rq.onsuccess = () => { dbp = Promise.resolve('db'); open.db = rq.result; ok('db'); };
        rq.onerror = rq.onblocked = () => { art = 'memory'; ok(art); };
    });
    return dbp;
}

function tx(store, mode, fn) {
    return open().then(() => new Promise((ok, nein) => {
        if (art === 'memory') { try { ok(fn(null, mem[store])); } catch (e) { nein(e); } return; }
        const t = open.db.transaction(store, mode), s = t.objectStore(store);
        let res;
        try { res = fn(s, null); } catch (e) { nein(e); return; }
        t.oncomplete = () => ok(res && res.result !== undefined ? res.result : res);
        t.onerror = t.onabort = () => nein(t.error || new Error('Speicher'));
    }));
}

const neueId = () => 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function klangLegen(blob, meta) {
    meta = meta || {};
    const rec = { id: neueId(), blob, mime: blob.type || 'audio/mpeg', bytes: blob.size, ts: Date.now(), name: String(meta.name || '').slice(0, 60), art: meta.art || 'import', ki: meta.ki === true,
        modell: meta.modell || '', prompt: meta.prompt || '', kosten: typeof meta.kosten === 'number' ? meta.kosten : null, dauer: meta.dauer || 0, rate: meta.rate || 0, kanaele: meta.kanaele || 0 };
    return tx('klaenge', 'readwrite', (s, m) => { if (m) m.set(rec.id, rec); else s.put(rec); }).then(() => rec.id);
}
export const klangHolen = (id) => tx('klaenge', 'readonly', (s, m) => (m ? (m.get(id) || null) : s.get(id))).then((r) => r || null);
export function klangListe() {
    return tx('klaenge', 'readonly', (s, m) => (m ? Array.from(m.values()) : s.getAll())).then((l) => (l || []).map((r) => { const o = Object.assign({}, r); delete o.blob; return o; }));
}
export const klangLoeschen = (id) => tx('klaenge', 'readwrite', (s, m) => { if (m) m.delete(id); else s.delete(id); });
export function klangAktualisieren(id, teil) {
    return klangHolen(id).then((r) => { if (!r) return null; const n = Object.assign({}, r, teil || {}, { id: r.id, blob: r.blob }); return tx('klaenge', 'readwrite', (s, m) => { if (m) m.set(id, n); else s.put(n); }); });
}
export const setLegen = (set) => tx('sets', 'readwrite', (s, m) => { if (m) m.set(set.id, set); else s.put(set); });
export const setHolen = (id) => tx('sets', 'readonly', (s, m) => (m ? (m.get(id) || null) : s.get(id))).then((r) => r || null);
export const setListe = () => tx('sets', 'readonly', (s, m) => (m ? Array.from(m.values()) : s.getAll())).then((l) => l || []);
export const setLoeschen = (id) => tx('sets', 'readwrite', (s, m) => { if (m) m.delete(id); else s.delete(id); });

export function groesse() { return klangListe().then((l) => ({ anzahl: l.length, bytes: l.reduce((n, r) => n + (r.bytes || 0), 0) })); }

export async function aufraeumen(belegt) {
    const l = await klangListe(); let entfernt = 0, bytes = 0;
    for (const r of l) if (!belegt.has(r.id)) { await klangLoeschen(r.id); entfernt++; bytes += r.bytes || 0; }
    return { entfernt, bytes };
}
