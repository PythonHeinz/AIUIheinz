/* lib/embed/speicher.js – Ablage der Vektoren (Strang Embedding). Index immer lokal, nie im Repo, nicht in der Sicherung (Neuaufbau aus der Quelle).
 * Schnittstelle (async): meta(quelle) -> obj | null; setzeMeta(quelle, obj); vektoren(quelle) -> Map<hash, ArrayBuffer>; schreibe(quelle, [{ hash, vek }]); loescheVektoren(quelle, [hash]); loesche(quelle).
 * `neuerSpeicher()` = Arbeitsspeicher (Tests, Rückfall); `oeffneSpeicher()` = eigene IndexedDB „heinz_embed“ (Insel: andere Datenbanken bleiben unberührt), bei Fehler Rückfall auf den Arbeitsspeicher.
 * Der Text der Stücke wird nicht gespeichert (er steht in der Quelle); die Beschreibung der Stücke steht in meta. */
export function neuerSpeicher() {
    const metas = new Map(), vek = new Map();
    const v = (q) => { if (!vek.has(q)) vek.set(q, new Map()); return vek.get(q); };
    return {
        art: 'memory',
        async meta(q) { return metas.has(q) ? JSON.parse(JSON.stringify(metas.get(q))) : null; },
        async setzeMeta(q, m) { metas.set(q, JSON.parse(JSON.stringify(m))); },
        async vektoren(q) { return new Map(v(q)); },
        async schreibe(q, liste) { for (const e of liste) v(q).set(e.hash, e.vek.slice(0)); },
        async loescheVektoren(q, hashes) { for (const h of hashes) v(q).delete(h); },
        async loesche(q) { metas.delete(q); vek.delete(q); }
    };
}

const NAME = 'heinz_embed';
const wrap = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const fertig = (tx) => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = tx.onabort = () => rej(tx.error); });

export async function oeffneSpeicher() {
    let db;
    try {
        db = await new Promise((res, rej) => {
            const r = indexedDB.open(NAME, 1);
            r.onupgradeneeded = () => { r.result.createObjectStore('meta', { keyPath: 'quelle' }); r.result.createObjectStore('vektoren', { keyPath: ['quelle', 'hash'] }); };
            r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked'));
        });
    } catch (e) { return neuerSpeicher(); }
    const bereich = (q) => IDBKeyRange.bound([q, ''], [q, '￿']);
    return {
        art: 'indexeddb',
        async meta(q) { const r = await wrap(db.transaction('meta').objectStore('meta').get(q)); return r ? r.daten : null; },
        async setzeMeta(q, m) { const tx = db.transaction('meta', 'readwrite'); tx.objectStore('meta').put({ quelle: q, daten: m }); await fertig(tx); },
        async vektoren(q) {
            const alle = await wrap(db.transaction('vektoren').objectStore('vektoren').getAll(bereich(q)));
            return new Map(alle.map(e => [e.hash, e.vek]));
        },
        async schreibe(q, liste) { const tx = db.transaction('vektoren', 'readwrite'), st = tx.objectStore('vektoren'); for (const e of liste) st.put({ quelle: q, hash: e.hash, vek: e.vek }); await fertig(tx); },
        async loescheVektoren(q, hashes) { const tx = db.transaction('vektoren', 'readwrite'), st = tx.objectStore('vektoren'); for (const h of hashes) st.delete([q, h]); await fertig(tx); },
        async loesche(q) {
            const tx = db.transaction(['meta', 'vektoren'], 'readwrite');
            tx.objectStore('meta').delete(q); tx.objectStore('vektoren').delete(bereich(q)); await fertig(tx);
        }
    };
}
