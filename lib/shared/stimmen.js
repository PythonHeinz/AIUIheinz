/* lib/shared/stimmen.js – Ablage der eigenen Stimmen (AUFTRAG_Sprache.md, Beschluss 2). Eigene IndexedDB `heinz_stimmen`, nur auf diesem Gerät:
 * nicht im Repo und nicht in `HeinzStore.exportAll` (Sicherungen enthalten keine Aufnahmen). ES module, importiert nichts.
 * Stimme: { id, name, sprache, dienst: 'openrouter'|'google', dienstKennung?, clips: [{ blob (WAV), vorlage, sekunden }],
 *           zustimmung: { eigene: bool, bestaetigt: true, datum: 'JJJJ-MM-TT' }, ts }
 *   HeinzStimmen.MAX (20), MAX_CLIPS (3)
 *   liste() -> Promise<[{ id, name, sprache, dienst, clips (Anzahl), bytes, zustimmung, ts }]>
 *   holen(id), legen(stimme) -> Promise<id>, loeschen(id)
 *   speicher() -> Promise<{ anzahl, bytes, dauerhaft: true|false|null }>;  dauerhaft() bittet den Browser, nichts von selbst zu räumen
 * Fehler haben `code`: VOICES_FULL, BAD_VOICE, NO_CONSENT. */
const DB = 'heinz_stimmen', STORE = 'stimmen';
export const MAX = 20, MAX_CLIPS = 3;
let dbp = null;

const fehler = (code, text) => Object.assign(new Error(text || code), { code });
function oeffne() {
    if (dbp) return dbp;
    dbp = new Promise((ok, nein) => {
        if (!window.indexedDB) return nein(new Error('indexedDB is not available'));
        const rq = indexedDB.open(DB, 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore(STORE, { keyPath: 'id' });
        rq.onsuccess = () => ok(rq.result);
        rq.onerror = () => nein(rq.error);
    });
    dbp.catch(() => { dbp = null; });
    return dbp;
}
function tx(modus, fn) {
    return oeffne().then((db) => new Promise((ok, nein) => {
        const t = db.transaction(STORE, modus);
        let r, eigener = null;
        try { r = fn(t.objectStore(STORE), (e) => { eigener = e; t.abort(); }); } catch (e) { return nein(e); }
        t.oncomplete = () => ok(r && 'result' in r ? r.result : r);
        t.onerror = t.onabort = () => nein(eigener || t.error || new Error('voice storage failed'));
    }));
}
const groesse = (v) => (v.clips || []).reduce((n, c) => n + ((c.blob && c.blob.size) || 0), 0);
const kurz = (v) => ({ id: v.id, name: v.name, sprache: v.sprache, dienst: v.dienst, clips: v.clips.length, bytes: groesse(v), zustimmung: v.zustimmung, ts: v.ts });

async function liste() { return ((await tx('readonly', (s) => s.getAll())) || []).sort((a, b) => a.ts - b.ts).map(kurz); }
async function legen(v) {
    const name = String((v && v.name) || '').trim();
    const clips = v && Array.isArray(v.clips) ? v.clips : [];
    if (!name || !['openrouter', 'google'].includes(v.dienst) || !clips.length || clips.length > MAX_CLIPS || !clips.every((c) => c && c.blob instanceof Blob)) throw fehler('BAD_VOICE');
    if (!v.zustimmung || v.zustimmung.bestaetigt !== true) throw fehler('NO_CONSENT');
    const rec = Object.assign({}, v, { id: v.id || 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name, clips, ts: v.ts || Date.now() });
    await tx('readwrite', (s, abbruch) => {                                  // Grenze in derselben Transaktion: zwei Tabs können sie nicht überholen
        const rq = s.getAllKeys();
        rq.onsuccess = () => { if (!rq.result.includes(rec.id) && rq.result.length >= MAX) abbruch(fehler('VOICES_FULL')); else s.put(rec); };
    });
    return rec.id;
}
async function dauerhaft() { try { return navigator.storage && navigator.storage.persist ? await navigator.storage.persist() : null; } catch { return null; } }
async function speicher() {
    const l = await liste();
    let fest = null;
    try { if (navigator.storage && navigator.storage.persisted) fest = await navigator.storage.persisted(); } catch { /* unbekannt */ }
    return { anzahl: l.length, bytes: l.reduce((n, v) => n + v.bytes, 0), dauerhaft: fest };
}

export const HeinzStimmen = {
    MAX, MAX_CLIPS, liste, legen, speicher, dauerhaft,
    holen: (id) => tx('readonly', (s) => s.get(id)).then((v) => v || null),
    loeschen: (id) => tx('readwrite', (s) => s.delete(id)).then(() => undefined),
};
