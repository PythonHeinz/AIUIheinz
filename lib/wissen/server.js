/* lib/wissen/server.js – Speicher mit Serveranteil: importierte Wikipedia-Quellen liegen in der SQLite-Datei des Servers (wissenserver.py, data/wiki/), „Mein Wiki“ und alles andere bleibt im lokalen Speicher.
 *   mitServer(lokal, holen?) -> Promise<Speicher>   gleiche Schnittstelle wie db.js / speicher.js; ohne erreichbaren, eingeschalteten Server kommt `lokal` unverändert zurück
 * Der Server-Teil ist schreibgeschützt für die Seite (hole, praefix, quellen, quelleLoeschen); der Import läuft auf dem Server im Hintergrund und überlebt Seitenwechsel und
 * das Leeren der Browserdaten. Zusätzlich auf dem Speicher: `server` (true), `serverStatus()`, `serverImport(datei, quelle)`, `serverStopp()`.
 * Nur Anfragen an die eigene Adresse; `holen(methode, pfad, body)` -> { status, json } ist für Tests austauschbar. */
const holenStandard = async (methode, pfad, body) => {
    const o = { method: methode, cache: 'no-store', headers: {} };
    if (methode !== 'GET') { o.headers['X-Heinz'] = '1'; if (body !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); } }
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, timer = ctl ? setTimeout(() => ctl.abort(), 30000) : null;
    if (ctl) o.signal = ctl.signal;
    try { const r = await fetch(pfad, o); let j = null; try { j = await r.json(); } catch (e) { j = null; } return { status: r.status, json: j }; } finally { if (timer) clearTimeout(timer); }
};

export async function mitServer(lokal, holen) {
    const get = holen || holenStandard;
    if (!holen && (typeof fetch !== 'function' || typeof location === 'undefined' || !/^https?:$/.test(location.protocol))) return lokal;
    let st = null;
    try { const r = await get('GET', '/api/wissen'); st = r.status === 200 ? r.json : null; } catch (e) { st = null; }
    if (!st || st.aus || !st.aktiv) return lokal;
    let ids = new Set((st.quellen || []).map((q) => q.id));
    const lesen = async () => { const r = await get('GET', '/api/wissen'); if (r.status !== 200 || !r.json || !r.json.aktiv) throw new Error('server'); ids = new Set((r.json.quellen || []).map((q) => q.id)); return r.json; };
    const eintraege = async (pfad) => { const r = await get('GET', pfad); if (r.status !== 200 || !r.json) throw new Error('server ' + r.status); return r.json.eintraege || []; };
    return {
        server: true,
        async quellen() {
            let s = null; try { s = await lesen(); } catch (e) { s = { quellen: [...ids].map((id) => ({ id })) }; }
            const lok = (await lokal.quellen()).filter((q) => !ids.has(q.id));
            return lok.concat((s.quellen || []).map((q) => ({ ...q })));
        },
        async quelle(id) { if (ids.has(id)) { const q = (await this.quellen()).find((x) => x.id === id); return q || null; } return lokal.quelle(id); },
        quelleSetzen: (q) => lokal.quelleSetzen(q),
        async quelleLoeschen(id, onProgress) {
            if (!ids.has(id)) return lokal.quelleLoeschen(id, onProgress);
            const r = await get('DELETE', '/api/wissen/quelle/' + encodeURIComponent(id));
            if (r.status !== 200) throw new Error((r.json && r.json.error) || 'server ' + r.status);
            ids.delete(id); if (onProgress) onProgress(1, 1);
        },
        add: (qid, e) => lokal.add(qid, e),
        put: (e) => lokal.put(e),
        loesche: (qid, k, t) => lokal.loesche(qid, k, t),
        hole: (qid, k) => ids.has(qid) ? eintraege('/api/wissen/hole?q=' + encodeURIComponent(qid) + '&k=' + encodeURIComponent(k)) : lokal.hole(qid, k),
        praefix: (qid, k, limit) => ids.has(qid) ? eintraege('/api/wissen/praefix?q=' + encodeURIComponent(qid) + '&k=' + encodeURIComponent(k) + '&limit=' + (limit || 50)) : lokal.praefix(qid, k, limit),
        alle: async (qid) => ids.has(qid) ? [] : lokal.alle(qid),
        info() { return { ...lokal.info(), server: true }; },
        async serverStatus() { try { return await lesen(); } catch (e) { return null; } },
        async serverImport(datei, quelle) { const r = await get('POST', '/api/wissen/import', { datei, quelle }); return { ok: r.status === 200, status: r.status, fehler: r.json && r.json.error || '' }; },
        async serverStopp() { await get('POST', '/api/wissen/import/stop', {}); },
    };
}
