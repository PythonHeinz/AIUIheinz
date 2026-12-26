/* lib/shared/sicherung.js – Gesamtsicherung des Browserspeichers (Strang AIUIheinz-Sicherung, Werkzeug tools/sicherung/).
 * Eine Datei enthält: alle `heinz*`-Schlüssel (HeinzStore.exportAll) und den Inhalt der eigenen IndexedDB-Datenbanken der Werkzeuge
 * (docHeinz-Bücher, Mein Wiki, Studio, Filter) plus die Medien der Datenbank `heinz`. Die Datenbanken werden allgemein gelesen
 * (Speicher, Schema, Datensätze samt Blobs); ein neues Werkzeug mit eigener Datenbank `heinz_<id>` ist damit ohne Änderung dabei.
 *   HeinzSicherung.uebersicht()                 -> Promise<{ dbs: [{ name, stores: [{ name, count }], total }], schaetzung }>
 *   HeinzSicherung.sichere(opt, onProgress)     -> Promise<{ blob, dateiname, bytes, kopf }>   opt: { dbs: [Name]|null (null = alle), keys: true, apiKeys: false }
 *   HeinzSicherung.pruefe(file)                 -> Promise<kopf>   liest nur die Kopfzeile; wirft Error('format') oder Error('unvollstaendig')
 *   HeinzSicherung.spiele(file, opt, onProgress)-> Promise<{ keys, dbs: { name: Anzahl }, uebersprungen: [..] }>   opt: { dbs: [Name]|null, keys: true }; mischt in den vorhandenen Bestand (gleiche Schlüssel werden überschrieben, nichts wird gelöscht)
 * Dateiformat (Text und Binärteile abwechselnd, nie alles im Arbeitsspeicher; Blobs werden nicht in Base64 verpackt):
 *   Zeile `HEINZ-SICHERUNG 1`, dann je Eintrag eine JSON-Zeile { t, …, p: [Länge, …] } + die Binärteile (Längen in `p`) + Zeilenumbruch, am Ende `HEINZ-ENDE`.
 *   Einträge: kopf (Datum, Übersicht), keys (JSON aller Schlüssel als Binärteil), db (Schema je Speicher), r (ein Datensatz: Schlüssel k, Wert v).
 *   Werte tragen Markierungen für Blob ($b), ArrayBuffer ($a), Typed Arrays ($v), Date ($d), Map ($m), Set ($s), undefined ($u), NaN/Infinity ($n), BigInt ($i); Objekte mit eigenem `$`-Schlüssel stehen in `$o`.
 * Nie gesichert: `heinz_embed` (Neuaufbau aus der Quelle), `heinz_stimmen` (eigene Stimmaufnahmen), `heinz_tts` (damit erzeugte Sprachausgaben), importierte Wikipedia-Quellen im Browser (Art `import`, neu erzeugbar), die Wörterbuch-Speicher von docHeinz (liegen auf dem Server), API-Schlüssel (nur auf ausdrücklichen Wunsch).
 * Importiert nur ../store.js (Ebene 1 in lib/shared/). */
import { HeinzStore } from '../store.js';

const MAGIC = 'HEINZ-SICHERUNG 1', ENDE = 'HEINZ-ENDE';
const STAPEL_N = 400, STAPEL_BYTES = 12 * 1024 * 1024;
const NAME_RE = /^(heinz|docheinz)(_[a-z0-9_]+)?$/;
const NIE = { heinz_embed: 1, heinz_stimmen: 1, heinz_tts: 1 };                 // Bedeutungssuche: neu aufbaubar. Stimmen: Aufnahmen verlassen das Gerät nicht mit einer Sicherung (AUFTRAG_Sprache.md)
const REGELN = {
    heinz: { nur: ['media'] },                                    // alles andere in `heinz` steckt in HeinzStore.exportAll (Schlüssel, Unterhaltungen, Ergebnisse)
    docheinz: { ohne: ['dict', 'dictmeta'] },                     // Wörterbücher liegen seit 01.12.2026 auf dem Server (dictserver.py)
};
const TYPEN = ['Int8Array', 'Uint8Array', 'Uint8ClampedArray', 'Int16Array', 'Uint16Array', 'Int32Array', 'Uint32Array', 'Float32Array', 'Float64Array', 'BigInt64Array', 'BigUint64Array', 'DataView'];

const wrap = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const fertig = (tx) => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => no(tx.error || new Error('abort')); });
const fehler = (code, text) => { const e = new Error(text || code); e.code = code; return e; };

function oeffneDb(name, version, aufbau) {
    return new Promise((ok, no) => {
        let r;
        try { r = version ? indexedDB.open(name, version) : indexedDB.open(name); } catch (e) { return no(e); }
        if (aufbau) r.onupgradeneeded = () => aufbau(r.result);
        r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(fehler('blocked'));
    });
}
async function dbNamen() {
    if (typeof indexedDB === 'undefined' || !indexedDB.databases) return [];
    try { await HeinzStore.open(); } catch (e) { /* ohne Datenbank `heinz` geht es trotzdem weiter */ }
    try { return (await indexedDB.databases()).map((d) => d.name).filter((n) => n && NAME_RE.test(n) && !NIE[n]).sort(); } catch (e) { return []; }
}
const speicherNamen = (db, regel) => [...db.objectStoreNames].filter((s) => (!regel || !regel.nur || regel.nur.includes(s)) && (!regel || !regel.ohne || !regel.ohne.includes(s)));
function schemaVon(db, name) {
    const st = db.transaction(name, 'readonly').objectStore(name);
    return { name, keyPath: st.keyPath === undefined ? null : st.keyPath, autoIncrement: !!st.autoIncrement,
        indexes: [...st.indexNames].map((i) => { const x = st.index(i); return { name: i, keyPath: x.keyPath, unique: x.unique, multiEntry: x.multiEntry }; }) };
}
/** Was aus einem Speicher gesichert wird: Bereiche und Filter (Mein Wiki: ohne importierte Wikipedia-Quellen, die sich neu erzeugen lassen). */
async function auswahl(dbName, db, store) {
    if (dbName === 'heinz_wikiheinz' && (store === 'quellen' || store === 'eintraege')) {
        const q = await wrap(db.transaction('quellen').objectStore('quellen').getAll());
        const ok = q.filter((x) => x && x.art !== 'import');
        if (store === 'quellen') return { bereiche: [null], keep: (v) => v && v.art !== 'import' };
        return { bereiche: ok.map((x) => IDBKeyRange.bound([x.id], [x.id, []])), keep: null };   // gleicher Bereich wie lib/wissen/db.js alle()
    }
    return { bereiche: [null], keep: null };
}
async function zaehle(db, store, a) {
    let n = 0;
    for (const b of a.bereiche) {
        if (!a.keep) { n += await wrap(db.transaction(store).objectStore(store).count(b || undefined)); continue; }
        await new Promise((ok, no) => {
            const rq = db.transaction(store).objectStore(store).openCursor(b || undefined);
            rq.onsuccess = () => { const c = rq.result; if (!c) return ok(); if (a.keep(c.value)) n++; c.continue(); };
            rq.onerror = () => no(rq.error);
        });
    }
    return n;
}

// ---------- Werte ----------
function kodiere(v, parts) {
    switch (typeof v) {
        case 'undefined': return { $u: 1 };
        case 'number': return Number.isFinite(v) ? v : { $n: String(v) };
        case 'bigint': return { $i: String(v) };
        case 'string': case 'boolean': return v;
        case 'function': case 'symbol': return null;
    }
    if (v === null) return null;
    if (v instanceof Blob) { parts.push(v); return { $b: parts.length - 1, m: v.type }; }
    if (v instanceof ArrayBuffer) { parts.push(new Blob([v])); return { $a: parts.length - 1 }; }
    if (ArrayBuffer.isView(v)) { parts.push(new Blob([v])); return { $v: v.constructor.name, i: parts.length - 1 }; }
    if (v instanceof Date) return { $d: v.getTime() };
    if (Array.isArray(v)) return v.map((x) => kodiere(x, parts));
    if (v instanceof Map) return { $m: [...v].map(([a, b]) => [kodiere(a, parts), kodiere(b, parts)]) };
    if (v instanceof Set) return { $s: [...v].map((x) => kodiere(x, parts)) };
    const o = {}; let esc = false;
    for (const k of Object.keys(v)) { if (k.charAt(0) === '$') esc = true; o[k] = kodiere(v[k], parts); }
    return esc ? { $o: o } : o;
}
async function dekodiere(v, teile) {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) { const r = []; for (const x of v) r.push(await dekodiere(x, teile)); return r; }
    const k = Object.keys(v)[0];
    if (k === '$u') return undefined;
    if (k === '$n') return Number(v.$n);
    if (k === '$i') return BigInt(v.$i);
    if (k === '$b') return new Blob([teile[v.$b]], { type: v.m || '' });
    if (k === '$a') return teile[v.$a].arrayBuffer();
    if (k === '$v') { if (!TYPEN.includes(v.$v)) throw fehler('format'); const C = globalThis[v.$v]; return new C(await teile[v.i].arrayBuffer()); }
    if (k === '$d') return new Date(v.$d);
    if (k === '$m') { const m = new Map(); for (const [a, b] of v.$m) m.set(await dekodiere(a, teile), await dekodiere(b, teile)); return m; }
    if (k === '$s') { const s = new Set(); for (const x of v.$s) s.add(await dekodiere(x, teile)); return s; }
    const src = k === '$o' ? v.$o : v, o = {};
    for (const key of Object.keys(src)) o[key] = await dekodiere(src[key], teile);
    return o;
}
function eintrag(kopf, parts) { kopf.p = parts.map((b) => b.size); return [JSON.stringify(kopf) + '\n', ...parts, '\n']; }

// ---------- Übersicht ----------
async function plan(opt) {
    const namen = await dbNamen(), out = [];
    for (const name of namen) {
        if (opt && opt.dbs && !opt.dbs.includes(name)) continue;
        let db;
        try { db = await oeffneDb(name); } catch (e) { continue; }
        try {
            const stores = [];
            for (const s of speicherNamen(db, REGELN[name])) {
                const a = await auswahl(name, db, s);
                stores.push({ name: s, schema: schemaVon(db, s), a, count: await zaehle(db, s, a) });
            }
            out.push({ name, version: db.version, stores });
        } finally { db.close(); }
    }
    return out;
}
async function uebersicht() {
    const p = await plan(null);
    let est = null; try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); est = { usage: e.usage || 0, quota: e.quota || 0 }; } } catch (e) { /* ohne Schätzung */ }
    return { dbs: p.map((d) => ({ name: d.name, stores: d.stores.map((s) => ({ name: s.name, count: s.count })), total: d.stores.reduce((n, s) => n + s.count, 0) })), schaetzung: est };
}

// ---------- Sichern ----------
function bis(range, last) {                                       // Bereich hinter `last` fortsetzen; null, wenn nichts mehr kommt
    if (!range) return IDBKeyRange.lowerBound(last, true);
    if (indexedDB.cmp(last, range.upper) >= 0) return null;
    return IDBKeyRange.bound(last, range.upper, true, range.upperOpen);
}
function nimm(db, dbName, store, range, keep, teile) {
    return new Promise((ok, no) => {
        const rq = db.transaction(store, 'readonly').objectStore(store).openCursor(range || undefined);
        let n = 0, bytes = 0, last = null, gelesen = 0;
        rq.onsuccess = () => {
            const c = rq.result;
            if (!c) return ok({ n, gelesen, last, mehr: false });
            last = c.key; gelesen++;
            if (!keep || keep(c.value)) {
                const parts = [], k = kodiere(c.key, parts), v = kodiere(c.value, parts);   // Schlüssel zuerst: Blobs stehen nur im Wert
                const e = eintrag({ t: 'r', db: dbName, s: store, k, v }, parts);
                for (const x of e) { teile.push(x); bytes += typeof x === 'string' ? x.length : x.size; }
                n++;
            }
            if (gelesen >= STAPEL_N || bytes >= STAPEL_BYTES) return ok({ n, gelesen, last, mehr: true });
            c.continue();
        };
        rq.onerror = () => no(rq.error);
    });
}
async function sichere(opt, onProgress) {
    opt = Object.assign({ dbs: null, keys: true, apiKeys: false }, opt || {});
    const prog = onProgress || (() => {});
    const p = await plan(opt), teile = [MAGIC + '\n'];
    const kopf = { t: 'kopf', app: 'heinz-ui-sicherung', version: 1, date: new Date().toISOString(), keys: !!opt.keys, apiKeys: !!(opt.keys && opt.apiKeys),
        dbs: p.map((d) => ({ name: d.name, stores: d.stores.map((s) => ({ name: s.name, count: s.count })) })) };
    teile.push(...eintrag(kopf, []));
    if (opt.keys) {
        prog({ phase: 'keys' });
        const data = await HeinzStore.exportAll(!!opt.apiKeys);
        teile.push(...eintrag({ t: 'keys', n: Object.keys(data).length }, [new Blob([JSON.stringify(data)], { type: 'application/json' })]));
    }
    const gesamt = p.reduce((n, d) => n + d.stores.reduce((m, s) => m + s.count, 0), 0); let getan = 0;
    for (const d of p) {
        const db = await oeffneDb(d.name);
        try {
            teile.push(...eintrag({ t: 'db', db: d.name, stores: d.stores.map((s) => s.schema) }, []));
            for (const s of d.stores) {
                for (const b of s.a.bereiche) {
                    let range = b;
                    while (range !== undefined) {
                        const r = await nimm(db, d.name, s.name, range, s.a.keep, teile);
                        getan += r.n; prog({ phase: 'db', db: d.name, store: s.name, done: getan, total: gesamt });
                        if (teile.length > 64) { teile.splice(0, teile.length, new Blob(teile)); }   // das Erzeugte in einen Blob falten: der Browser hält ihn außerhalb des Arbeitsspeichers
                        if (!r.mehr) break;
                        range = bis(b, r.last); if (range === null) break;
                    }
                }
            }
        } finally { db.close(); }
    }
    teile.push(ENDE + '\n');
    const blob = new Blob(teile, { type: 'application/octet-stream' });
    return { blob, dateiname: 'heinz-sicherung-' + kopf.date.slice(0, 10) + '.heinzbak', bytes: blob.size, kopf };
}

// ---------- Lesen ----------
class Leser {
    constructor(file) { this.f = file; this.base = 0; this.buf = new Uint8Array(0); this.bpos = 0; }
    get pos() { return this.base + this.bpos; }
    async zeile() {
        for (;;) {
            const i = this.buf.indexOf(10, this.bpos);
            if (i >= 0) { const s = new TextDecoder().decode(this.buf.subarray(this.bpos, i)); this.bpos = i + 1; return s; }
            const naechste = this.base + this.buf.length;
            if (naechste >= this.f.size) { if (this.bpos >= this.buf.length) return null; const s = new TextDecoder().decode(this.buf.subarray(this.bpos)); this.bpos = this.buf.length; return s; }
            const neu = new Uint8Array(await this.f.slice(naechste, naechste + 1048576).arrayBuffer());
            const rest = this.buf.subarray(this.bpos), m = new Uint8Array(rest.length + neu.length); m.set(rest, 0); m.set(neu, rest.length);
            this.base += this.bpos; this.buf = m; this.bpos = 0;
        }
    }
    nimm(len) { const b = this.f.slice(this.pos, this.pos + len); this.springe(this.pos + len); return b; }
    springe(abs) { if (abs >= this.base && abs <= this.base + this.buf.length) this.bpos = abs - this.base; else { this.base = abs; this.buf = new Uint8Array(0); this.bpos = 0; } }
}
async function eintragLesen(r) {
    const z = await r.zeile(); if (z === null || z === ENDE) return null;
    let k; try { k = JSON.parse(z); } catch (e) { throw fehler('format'); }
    const teile = []; for (const len of k.p || []) teile.push(r.nimm(len));
    r.springe(r.pos + 1);                                         // der Zeilenumbruch nach den Binärteilen
    return { k, teile };
}
async function pruefe(file) {
    if (!file || !file.size) throw fehler('format');
    const tail = await file.slice(Math.max(0, file.size - 64)).text();
    const r = new Leser(file);
    if ((await r.zeile()) !== MAGIC) throw fehler('format');
    if (!tail.endsWith(ENDE + '\n')) throw fehler('unvollstaendig');
    const e = await eintragLesen(r);
    if (!e || e.k.t !== 'kopf') throw fehler('format');
    return e.k;
}

// ---------- Einspielen ----------
async function ziel(name, schemaListe) {
    const vorhanden = new Set(await (indexedDB.databases ? indexedDB.databases() : []).then((l) => l.map((d) => d.name)).catch(() => []));
    if (name === 'heinz') { await HeinzStore.open(); return oeffneDb('heinz'); }
    if (vorhanden.has(name)) return oeffneDb(name);
    return oeffneDb(name, 1, (db) => {                            // neu: Version 1; die App hebt sie selbst an und ergänzt fehlende Speicher (alle Werkzeuge prüfen mit contains)
        for (const s of schemaListe) {
            const st = db.createObjectStore(s.name, Object.assign(s.keyPath !== null ? { keyPath: s.keyPath } : {}, s.autoIncrement ? { autoIncrement: true } : {}));
            for (const i of s.indexes || []) st.createIndex(i.name, i.keyPath, { unique: i.unique, multiEntry: i.multiEntry });
        }
    });
}
async function spiele(file, opt, onProgress) {
    opt = Object.assign({ dbs: null, keys: true }, opt || {});
    const prog = onProgress || (() => {});
    const kopf = await pruefe(file);
    const r = new Leser(file); await r.zeile();
    const out = { keys: 0, dbs: {}, uebersprungen: [] };
    const gesamt = (kopf.dbs || []).reduce((n, d) => n + d.stores.reduce((m, s) => m + s.count, 0), 0); let getan = 0;
    let db = null, name = null, schema = {}, aktiv = false, pend = [], pendBytes = 0;
    const flush = async () => {
        if (!pend.length) return;
        const nach = {}; pend.forEach((x) => { (nach[x.s] = nach[x.s] || []).push(x); });
        for (const s of Object.keys(nach)) {
            const tx = db.transaction(s, 'readwrite'), st = tx.objectStore(s), sc = schema[s], fin = fertig(tx);
            try { nach[s].forEach((x) => { if (sc.keyPath !== null) st.put(x.v); else st.put(x.v, x.k); }); } catch (e) { try { tx.abort(); } catch (e2) { /* schon abgebrochen */ } await fin.catch(() => {}); throw e; }
            try { await fin; } catch (e) { throw e && (e.name === 'QuotaExceededError' || e.code === 22) ? fehler('full') : e; }
        }
        out.dbs[name] = (out.dbs[name] || 0) + pend.length; getan += pend.length; pend = []; pendBytes = 0;
        prog({ phase: 'db', db: name, done: getan, total: gesamt });
    };
    const schliesse = async () => { try { await flush(); } finally { if (db) { db.close(); db = null; } } };
    try {
        for (;;) {
            const e = await eintragLesen(r);
            if (!e) break;
            const k = e.k;
            if (k.t === 'keys') {
                if (!opt.keys) continue;
                prog({ phase: 'keys' });
                const data = JSON.parse(await e.teile[0].text());
                await HeinzStore.importAll(data); out.keys = Object.keys(data).length;
            } else if (k.t === 'db') {
                await schliesse();
                name = k.db; schema = {}; k.stores.forEach((s) => { schema[s.name] = s; });
                aktiv = !opt.dbs || opt.dbs.includes(name);
                if (!aktiv) { out.uebersprungen.push(name); continue; }
                db = await ziel(name, k.stores);
                for (const s of k.stores) if (!db.objectStoreNames.contains(s.name)) { delete schema[s.name]; out.uebersprungen.push(name + '/' + s.name); }
            } else if (k.t === 'r') {
                if (!aktiv || !schema[k.s]) continue;
                const v = await dekodiere(k.v, e.teile), key = await dekodiere(k.k, e.teile);
                pend.push({ s: k.s, k: key, v }); pendBytes += JSON.stringify(k.v).length + (k.p || []).reduce((a, b) => a + b, 0);
                if (pend.length >= STAPEL_N || pendBytes >= STAPEL_BYTES) await flush();
            }
        }
    } finally { await schliesse(); }
    return out;
}

export const HeinzSicherung = { uebersicht, sichere, pruefe, spiele, NAME_RE, REGELN };
