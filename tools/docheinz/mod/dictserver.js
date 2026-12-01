/* tools/docheinz/mod/dictserver.js – Wörterbücher auf dem Server (dictserver.py, Ordner data/woerterbuch): Import im Hintergrund, Nachschlagen, Umbenennen, Löschen.
 * Der Server liest die Dateien selbst; die Seite fragt nur nach dem Fortschritt und darf geschlossen werden. Löscht der Browser seine Daten, bleiben sie erhalten.
 *   serverStatus() -> { woerterbuecher, dateien, import } | null (null: kein Server-Speicher, z. B. --no-speicher oder kein SQLite)
 *   serverStart(datei, name) / serverStopp()      -> { ok, status, body }
 *   withServer(db) -> db mit dictList/dictFind/dictRename/dictRemove, das lokale (IndexedDB) und Server-Wörterbücher zusammenführt (Server-Ids beginnen mit „s-“) */
const IS_SERVER = (id) => /^s-/.test(String(id));
async function call(url, opt) {
    try { const r = await fetch(url, opt); let body = {}; try { body = await r.json(); } catch { body = {}; } return { ok: r.ok, status: r.status, body }; }
    catch { return { ok: false, status: 0, body: {} }; }
}
const post = (url, o) => call(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Heinz': '1' }, body: JSON.stringify(o || {}) });

export async function serverStatus() { const r = await call('/api/woerterbuch'); return r.ok && r.body && r.body.aktiv ? r.body : null; }
export const serverStart = (datei, name) => post('/api/woerterbuch/import', { datei, name });
export const serverStopp = () => post('/api/woerterbuch/stop');

// Browser-Wörterbuch auf den Server kopieren (Stapel zu 4000 Einträgen); die lokale Kopie bleibt, bis der Nutzer sie löscht
export async function serverSichern(db, meta, onProgress) {
    const id = ('s-b-' + String(meta.id).toLowerCase().replace(/[^a-z0-9]/g, '')).slice(0, 39);
    let nach = 0, n = 0, erster = true;
    for (;;) {
        const p = await db.dictLesen(meta.id, nach, 4000);
        const ende = p.ende;
        const r = await post('/api/woerterbuch/aufnehmen', { id, name: meta.name, erster, letzter: ende, eintraege: p.rows.map(x => [x.w, x.d, x.o || x.w, x.r || '']) });
        if (!r.ok) { const e = new Error((r.body && r.body.error) || 'upload'); e.status = r.status; throw e; }
        erster = false; n += p.rows.length; nach = p.last;
        if (onProgress) onProgress(n);
        if (ende) return { id, count: r.body.count };
    }
}

export function withServer(db) {
    let bekannt = null;                                                         // Ids der Server-Wörterbücher beim letzten Listen (null: noch unbekannt)
    const liste = async () => { const st = await serverStatus(); bekannt = st ? st.woerterbuecher.map(m => m.id) : []; return st ? st.woerterbuecher : []; };
    return Object.assign({}, db, {
        async dictList() { const [lokal, srv] = await Promise.all([db.dictList(), liste()]); return lokal.concat(srv); },
        async dictFind(keys) {
            const out = await db.dictFind(keys);
            if (bekannt && !bekannt.length) return out;
            const r = await call('/api/woerterbuch/finde?' + keys.slice(0, 8).map(k => 'k=' + encodeURIComponent(k)).join('&'));
            return r.ok && r.body && Array.isArray(r.body.eintraege) ? out.concat(r.body.eintraege) : out;
        },
        async dictRename(id, name) {
            if (!IS_SERVER(id)) return db.dictRename(id, name);
            const r = await post('/api/woerterbuch/benenne', { id, name }); if (!r.ok) throw new Error('rename');
        },
        async dictRemove(id, onProgress) {
            if (!IS_SERVER(id)) return db.dictRemove(id, onProgress);
            const r = await call('/api/woerterbuch/' + encodeURIComponent(id), { method: 'DELETE', headers: { 'X-Heinz': '1' } }); if (!r.ok) throw new Error('remove');
        },
    });
}
