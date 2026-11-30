/* lib/shared/medien.js – Medienspeicher (Konzept 20.6): Bilder der Unterhaltungen liegen als Blob in IndexedDB (Datenbank `heinz`, Objektspeicher `media`),
 * die Unterhaltung verweist nur auf die Medien-ID (`medien: [id]` an der Nachricht). So bleibt der Verlauf (Text) klein.
 * ES module (docs/MODULE.md). Importiert nur `../store.js`; `HeinzStore.open()` legt die Objektspeicher an, darum wird zuerst darauf gewartet.
 *   HeinzMedien.legen(blob, { w, h, art, ki, herkunft })  -> Promise<id>   art: 'foto' (angehängt) | 'erzeugt' (von einem Bildmodell); ki: true = „KI-erzeugt“
 *   HeinzMedien.holen(id)        -> Promise<{ id, blob, mime, bytes, w, h, ts, art, ki, herkunft } | null>
 *   HeinzMedien.base64(id)       -> Promise<{ mime, data } | null>   data = Base64 ohne Präfix (so geht es an die Engines, lib/providers.js)
 *   HeinzMedien.url(id)          -> Promise<string|null>             Object-URL zum Anzeigen (wird je ID gemerkt, `freigeben()` gibt sie frei)
 *   HeinzMedien.loeschen(id)     -> Promise
 *   HeinzMedien.liste()          -> Promise<[{ id, bytes, ts, art, ki }]>
 *   HeinzMedien.groesse()        -> Promise<{ anzahl, bytes }>       für die Größenanzeige (Export, Aufräumen)
 *   HeinzMedien.aufraeumen(belegt) -> Promise<{ entfernt, bytes }>    löscht alle Medien, deren ID nicht in der Menge `belegt` steht (die Seite sammelt die IDs aus allen Unterhaltungen)
 *   HeinzMedien.exportieren()    -> Promise<[{ id, mime, art, ki, ts, w, h, data }]>   für die Sicherung (Base64); ungeprüft große Mengen: Größe vorher mit groesse() zeigen
 *   HeinzMedien.importieren(liste) -> Promise<number>
 * Medien liegen nur auf diesem Gerät; sie gehören nicht in `HeinzStore.exportAll` (das kennt nur Text). */
import { HeinzStore } from '../store.js';

const DB = 'heinz', STORE = 'media';
let dbp = null;
const urls = {};

function oeffne() {
    if (dbp) return dbp;
    dbp = Promise.resolve(HeinzStore.open()).then(() => new Promise((ok, nein) => {
        if (!window.indexedDB) return nein(new Error('indexedDB is not available'));
        const rq = indexedDB.open(DB);   // ohne Version: öffnet die vorhandene Datenbank, Store legt HeinzStore an
        rq.onsuccess = () => {
            const db = rq.result;
            if (!db.objectStoreNames.contains(STORE)) { db.close(); return nein(new Error('media store missing')); }
            ok(db);
        };
        rq.onerror = () => nein(rq.error || new Error('indexedDB open failed'));
    }));
    dbp.catch(() => { dbp = null; });
    return dbp;
}
function tx(modus, fn) {
    return oeffne().then((db) => new Promise((ok, nein) => {
        const t = db.transaction(STORE, modus), s = t.objectStore(STORE);
        let r;
        try { r = fn(s); } catch (e) { return nein(e); }
        t.oncomplete = () => ok(r && 'result' in r ? r.result : r);
        t.onerror = t.onabort = () => nein(t.error || new Error('media transaction failed'));
    }));
}
const neueId = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const istMedium = (v) => !!v && typeof v === 'object' && v.blob instanceof Blob;   // der Speicher kann auch Reste anderer Art halten: nur Medien zählen

function alsBase64(blob) {
    return new Promise((ok, nein) => {
        const fr = new FileReader();
        fr.onload = () => { const s = String(fr.result); ok(s.slice(s.indexOf(',') + 1)); };
        fr.onerror = () => nein(fr.error);
        fr.readAsDataURL(blob);
    });
}
function ausBase64(b64, mime) {
    const bin = atob(b64), a = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new Blob([a], { type: mime });
}

export const HeinzMedien = {
    legen(blob, o) {
        o = o || {};
        const id = o.id || neueId();
        const rec = { id: id, blob: blob, mime: blob.type || 'application/octet-stream', bytes: blob.size, w: o.w || 0, h: o.h || 0, ts: o.ts || Date.now(),
            art: o.art === 'erzeugt' ? 'erzeugt' : 'foto', ki: o.ki === true, herkunft: o.herkunft || '' };
        return tx('readwrite', (s) => s.put(rec, id)).then(() => id);
    },
    holen(id) { return tx('readonly', (s) => s.get(id)).then((v) => (istMedium(v) ? v : null)); },
    base64(id) { return this.holen(id).then((r) => (r ? alsBase64(r.blob).then((data) => ({ mime: r.mime, data: data })) : null)); },
    url(id) {
        if (urls[id]) return Promise.resolve(urls[id]);
        return this.holen(id).then((r) => { if (!r) return null; urls[id] = URL.createObjectURL(r.blob); return urls[id]; });
    },
    freigeben(id) { if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; } },
    loeschen(id) { this.freigeben(id); return tx('readwrite', (s) => s.delete(id)).then(() => undefined); },
    liste() {
        return tx('readonly', (s) => s.getAll()).then((a) => (a || []).filter(istMedium).map((r) => ({ id: r.id, bytes: r.bytes, ts: r.ts, art: r.art, ki: r.ki })));
    },
    groesse() { return this.liste().then((l) => ({ anzahl: l.length, bytes: l.reduce((n, r) => n + (r.bytes || 0), 0) })); },
    aufraeumen(belegt) {
        return this.liste().then((l) => {
            const weg = l.filter((r) => !belegt.has(r.id));
            return Promise.all(weg.map((r) => this.loeschen(r.id))).then(() => ({ entfernt: weg.length, bytes: weg.reduce((n, r) => n + (r.bytes || 0), 0) }));
        });
    },
    exportieren() {
        return this.liste().then((l) => Promise.all(l.map((m) => this.holen(m.id).then((r) => alsBase64(r.blob).then((data) =>
            ({ id: r.id, mime: r.mime, art: r.art, ki: r.ki, ts: r.ts, w: r.w, h: r.h, herkunft: r.herkunft, data: data }))))));
    },
    importieren(liste) {
        const gueltig = (Array.isArray(liste) ? liste : []).filter((m) => m && typeof m.id === 'string' && typeof m.data === 'string' && /^image\//.test(m.mime || ''));
        return Promise.all(gueltig.map((m) => this.legen(ausBase64(m.data, m.mime), { id: m.id, w: m.w, h: m.h, art: m.art, ki: m.ki === true, ts: m.ts, herkunft: m.herkunft }))).then(() => gueltig.length);
    },
};
