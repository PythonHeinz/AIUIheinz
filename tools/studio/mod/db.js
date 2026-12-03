/* tools/studio/mod/db.js – eigene IndexedDB "heinz_studio" (Insel, NEUES_WERKZEUG.md 3): die Datenbank `heinz` wird nicht berührt, das Aufräumen im Dashboard löscht hier nichts.
 * Objektspeicher: `bilder` (id -> { blob }), `meta` (id -> { id, name, mime, format, bytes, w, h, ts, herkunft, thumb: Blob }), `kv` (Reste).
 *   speichereBild(blob, meta)  -> Promise<id>     legt Blob und Metadaten ab (Vorschaubild steckt in meta.thumb)
 *   holeBild(id)               -> Promise<{ blob, meta } | null>
 *   listeMeta()                -> Promise<[meta]>   neueste zuerst, ohne die großen Blobs
 *   loescheBild(id)            -> Promise
 *   loescheAlles()             -> Promise
 *   groesse()                  -> Promise<{ anzahl, bytes }>
 *   kvGet(key) / kvPut(key, wert) / kvDel(key)   kleine Werte (Arbeitsstand je Bild: 'doc:<id>')
 *   dbInfo()                   -> { mode: 'indexeddb' | 'memory' }   ohne IndexedDB (oder bei Fehler) nur Arbeitsspeicher: dann geht beim Neuladen alles verloren, die Oberfläche sagt es */
const NAME = 'heinz_studio', STORES = ['bilder', 'meta', 'kv'];
const mem = { bilder: new Map(), meta: new Map(), kv: new Map() };
let dbp = null, mode = 'indexeddb';

function open() {
    if (dbp) return dbp;
    dbp = new Promise((ok, nein) => {
        try {
            const r = indexedDB.open(NAME, 1);
            r.onupgradeneeded = () => { STORES.forEach((s) => { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); }); };
            r.onsuccess = () => ok(r.result);
            r.onerror = () => nein(r.error);
            r.onblocked = () => nein(new Error('blocked'));
        } catch (e) { nein(e); }
    }).catch(() => { mode = 'memory'; return null; });
    return dbp;
}
function anfrage(db, store, art, key, wert) {
    return new Promise((ok, nein) => {
        const t = db.transaction(store, art === 'get' || art === 'all' ? 'readonly' : 'readwrite'), s = t.objectStore(store);
        const r = art === 'get' ? s.get(key) : art === 'put' ? s.put(wert, key) : art === 'del' ? s.delete(key) : art === 'all' ? s.getAll() : s.clear();
        t.oncomplete = () => ok(art === 'get' || art === 'all' ? r.result : undefined);
        t.onerror = t.onabort = () => nein(t.error);
    });
}
async function lauf(store, art, key, wert) {
    const db = await open();
    if (db) { try { return await anfrage(db, store, art, key, wert); } catch (e) { mode = 'memory'; } }
    const m = mem[store];
    if (art === 'get') return m.get(key);
    if (art === 'all') return Array.from(m.values());
    if (art === 'put') m.set(key, wert); else if (art === 'del') m.delete(key); else m.clear();
}
const neueId = () => 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export async function speichereBild(blob, meta) {
    const id = (meta && meta.id) || neueId();
    const m = Object.assign({ name: 'image', mime: blob.type || '', format: '', w: 0, h: 0, herkunft: null, thumb: null }, meta, { id: id, bytes: blob.size, ts: (meta && meta.ts) || Date.now() });
    await lauf('bilder', 'put', id, { blob: blob });
    await lauf('meta', 'put', id, m);
    return id;
}
export async function holeBild(id) {
    const [b, m] = await Promise.all([lauf('bilder', 'get', id), lauf('meta', 'get', id)]);
    return b && m ? { blob: b.blob, meta: m } : null;
}
export async function listeMeta() { return ((await lauf('meta', 'all')) || []).sort((a, b) => b.ts - a.ts); }
export async function loescheBild(id) { await lauf('bilder', 'del', id); await lauf('meta', 'del', id); }
export async function loescheAlles() { await lauf('bilder', 'clear'); await lauf('meta', 'clear'); await lauf('kv', 'clear'); }
export const kvGet = (k) => lauf('kv', 'get', k);
export const kvPut = (k, v) => lauf('kv', 'put', k, v);
export const kvDel = (k) => lauf('kv', 'del', k);
export async function groesse() { const l = await listeMeta(); return { anzahl: l.length, bytes: l.reduce((n, m) => n + (m.bytes || 0), 0) }; }
export const dbInfo = () => ({ mode: mode });
