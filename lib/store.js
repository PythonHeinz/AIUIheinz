/* lib/store.js – storage layer of the app (Beschluss docs/KONZEPT.md 22.4 and 20.6): everything the pages keep (settings, conversations, results).
 * Plain script, no build. Global: HeinzStore. Values are JSON; keys start with "heinz".
 *   HeinzStore.configure({ db })   -> optional name of the IndexedDB database, only before the first open(); without it the name stays "heinz" (hub pages never call it; a ported package sets it from paket.json). Key prefix "heinz" and backups are unchanged.
 *   HeinzStore.open()               -> Promise (never rejects); load the backend once before the first read (idempotent)
 *   HeinzStore.get(key, fallback)   -> value (synchronous, from the opened backend); fallback when missing or not valid JSON
 *   HeinzStore.set(key, value)      -> Promise; writes through to the backend; a failed write is reported (onProblem), the old value stays
 *   HeinzStore.remove(key)          -> Promise
 *   HeinzStore.reload(key)          -> Promise; reads a routed key again from IndexedDB (another page may have written it; reading stays synchronous from memory); no-op for keys in localStorage
 *   HeinzStore.exportAll(withKeys)  -> Promise of { key: rawJsonString } for all "heinz*" keys (API keys "heinz_keys" only with withKeys)
 *   HeinzStore.importAll(data)      -> Promise; writes all "heinz*" keys of a backup (old backup files work unchanged)
 *   HeinzStore.info()               -> { backend: 'indexeddb' | 'localstorage', problems: [...] } (synchronous)
 *   HeinzStore.status()             -> Promise of info() plus { persisted, usage, quota, migrated } (navigator.storage; null where unknown)
 *   HeinzStore.onProblem(fn)        -> fn({ code, key, message }) now for known problems and later for new ones.
 *                                      codes: fallback (IndexedDB not usable, localStorage in use), quota (storage full, write not done), sicherung (server copy could not be written),
 *                                      write (other write error), migrate (copy check failed, localStorage kept), nearfull (80 % of the quota used)
 * Which keys live where (KEEP_LOCAL = small switches stay in localStorage, everything else routed here goes to IndexedDB):
 *   conversations: heinz_chats, heinz_slim_chats, heinz_current, heinz_companion, heinz_companion_chat_<id>, heinz_szenenwerkstatt     results: heinz_series, heinz_speedtest, heinz_postfach, heinz_entwurf_<page> (drafts of the pages, lib/shared/entwurf.js; never exported or imported)     media: reserved (empty object store)
 *   API keys (heinz_keys), settings and engine lists stay in localStorage; no export without the "keys" tick.
 * Server copy (docs/agent/AUFTRAG_Sicherung.md): with server.py running, every "heinz*" key except API keys, mailbox, drafts and bookkeeping is mirrored to data/speicher/ on the device
 *   (PUT /api/speicher/<key>, about 0.8 s after the last change; DELETE when removed). An emptied browser loses nothing: open() restores missing values from the server and reloads the page once.
 *   Rule: a browser without the mark "heinz_sicherung" (new or cleared) takes the server values; a marked browser keeps its own values and pushes differences to the server.
 *   Without the server (plain file hosting, ported packages with configure({ db })) nothing is mirrored; info().sicherung says 'server' | 'aus' | 'fehler'.
 * Reading stays synchronous: open() loads the routed records into memory once; writes go to memory first and to IndexedDB after.
 * Backend contract (a test or a later version swaps only this object with setBackend):
 *   { open(): Promise, get(key): string|null (sync, after open), put(key, raw): Promise, del(key): Promise, keys(): Promise<string[]> } */
export const HeinzStore = (function () {
    'use strict';
    var ROUTE = { heinz_chats: 'conversations', heinz_slim_chats: 'conversations', heinz_current: 'conversations', heinz_series: 'results', heinz_speedtest: 'results', heinz_postfach: 'results', heinz_companion: 'conversations', heinz_szenenwerkstatt: 'conversations' };
    var CHAT_PREFIX = 'heinz_companion_chat_';      // one key per companion (conversation), routed like heinz_chats; the list of companions is heinz_companion
    var DB_NAME = 'heinz', DB_VERSION = 1, STORES = ['conversations', 'results', 'media'];
    var MIGRATION_KEY = 'heinz_idb_migration';      // in localStorage: which keys were copied (never exported, never imported)
    var NOT_SAVED = {}; NOT_SAVED[MIGRATION_KEY] = 1; NOT_SAVED.heinz_postfach = 1;      // the mailbox between tools (lib/shared/postfach.js) is never part of a backup, with or without API keys
    var DRAFT_PREFIX = 'heinz_entwurf_';      // drafts of the pages (lib/shared/entwurf.js): one key per page, in IndexedDB like the results, never exported or imported
    function storeOf(key) { return Object.prototype.hasOwnProperty.call(ROUTE, key) ? ROUTE[key] : (key.indexOf(DRAFT_PREFIX) === 0 ? 'results' : (key.indexOf(CHAT_PREFIX) === 0 ? 'conversations' : '')); }
    function notSaved(key) { return !!NOT_SAVED[key] || key.indexOf(DRAFT_PREFIX) === 0; }
    var problems = [], listeners = [];

    function report(code, key, err) {
        var p = { code: code, key: key || '', message: err && err.message ? String(err.message) : '' };
        if (!problems.some(function (q) { return q.code === code && q.key === p.key; })) problems.push(p);
        listeners.forEach(function (f) { try { f(p); } catch (e) {} });
    }
    function isQuota(e) { return !!e && (e.name === 'QuotaExceededError' || e.code === 22 || e.name === 'NS_ERROR_DOM_QUOTA_REACHED'); }

    // ---------- localStorage (small switches; also the fallback for everything) ----------
    var local = {
        get: function (key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
        put: function (key, raw) {
            try { localStorage.setItem(key, raw); return Promise.resolve(); } catch (e) { console.warn('localStorage not available', e); return Promise.reject(e); }
        },
        del: function (key) { try { localStorage.removeItem(key); } catch (e) {} return Promise.resolve(); },
        keys: function () {
            var out = [];
            try { for (var i = 0; i < localStorage.length; i++) out.push(localStorage.key(i)); } catch (e) {}
            return out;
        }
    };

    // ---------- IndexedDB helpers ----------
    function idbOpen() {
        return new Promise(function (resolve, reject) {
            if (!window.indexedDB) return reject(new Error('indexedDB is not available'));
            var done = false, timer = setTimeout(function () { if (!done) { done = true; reject(new Error('indexedDB did not answer')); } }, 4000), rq;
            function fin(ok, v) { if (done) { if (ok && v && v.close) v.close(); return; } done = true; clearTimeout(timer); ok ? resolve(v) : reject(v); }
            try { rq = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { return fin(false, e); }
            rq.onupgradeneeded = function () {
                var db = rq.result;
                STORES.forEach(function (n) { if (!db.objectStoreNames.contains(n)) db.createObjectStore(n); });
            };
            rq.onsuccess = function () { fin(true, rq.result); };
            rq.onerror = function () { fin(false, rq.error || new Error('indexedDB open failed')); };
        });
    }
    function idbLoad(db, name) {
        return new Promise(function (resolve, reject) {
            var m = {}, t = db.transaction(name, 'readonly'), rq = t.objectStore(name).openCursor();
            rq.onsuccess = function () { var c = rq.result; if (c) { if (typeof c.value === 'string') m[c.key] = c.value; c.continue(); } };
            t.oncomplete = function () { resolve(m); };
            t.onerror = t.onabort = function () { reject(t.error || new Error('read failed')); };
        });
    }
    function idbPut(db, name, key, raw) {
        return new Promise(function (resolve, reject) {
            var t = db.transaction(name, 'readwrite');
            try { t.objectStore(name).put(raw, key); } catch (e) { return reject(e); }
            t.oncomplete = function () { resolve(); };
            t.onerror = t.onabort = function () { reject(t.error || new Error('write failed')); };
        });
    }
    function idbDel(db, name, key) {
        return new Promise(function (resolve, reject) {
            var t = db.transaction(name, 'readwrite');
            try { t.objectStore(name).delete(key); } catch (e) { return reject(e); }
            t.oncomplete = function () { resolve(); };
            t.onerror = t.onabort = function () { reject(t.error || new Error('delete failed')); };
        });
    }
    function idbGet(db, name, key) {
        return new Promise(function (resolve, reject) {
            var t = db.transaction(name, 'readonly'), rq = t.objectStore(name).get(key);
            t.oncomplete = function () { resolve(rq.result === undefined ? null : rq.result); };
            t.onerror = t.onabort = function () { reject(t.error || new Error('read failed')); };
        });
    }

    // ---------- default backend: routed keys in IndexedDB (with a copy in memory), the rest in localStorage ----------
    var db = null, mode = 'local', cache = {};      // mode: 'idb' | 'local' (fallback or before open)
    function routed(key) { return mode === 'idb' && !!storeOf(key); }
    function countOf(raw) { try { var v = JSON.parse(raw); return Array.isArray(v) ? v.length : 1; } catch (e) { return -1; } }
    function readFlag() { try { var f = JSON.parse(local.get(MIGRATION_KEY)); if (f && f.done && typeof f.done === 'object') return f; } catch (e) {} return { done: {} }; }

    // Copy what the old version kept in localStorage. Each key is written, read back and compared (full text and number of entries) before it counts as
    // moved; the old entry stays untouched (way back stays open), only the flag in MIGRATION_KEY marks it. A key marked once is never copied again,
    // so a conversation list emptied later does not come back from the old copy.
    function migrate() {
        var flag = readFlag(), keys = Object.keys(ROUTE).concat(local.keys().filter(function (k) { return k.indexOf(CHAT_PREFIX) === 0; })), changed = false;
        function step(i) {
            if (i >= keys.length) {
                if (changed) { try { localStorage.setItem(MIGRATION_KEY, JSON.stringify(flag)); } catch (e) { /* flag lost: next start checks again and finds the keys in IndexedDB */ } }
                return Promise.resolve(true);
            }
            var k = keys[i], store = storeOf(k);
            if (flag.done[k]) return step(i + 1);
            if (cache[k] !== undefined) { flag.done[k] = { at: new Date().toISOString(), n: countOf(cache[k]), already: true }; changed = true; return step(i + 1); }
            var raw = local.get(k);
            if (raw === null || raw === undefined) return step(i + 1);
            return idbPut(db, store, k, raw).then(function () { return idbGet(db, store, k); }).then(function (back) {
                if (back !== raw || countOf(back) !== countOf(raw)) throw new Error('copy of ' + k + ' differs from the original');
                cache[k] = raw; flag.done[k] = { at: new Date().toISOString(), n: countOf(raw), bytes: raw.length }; changed = true;
                return step(i + 1);
            }).catch(function (e) {
                idbDel(db, store, k).catch(function () {});     // no half copy: it would count as "already moved" at the next start
                report(isQuota(e) ? 'quota' : 'migrate', k, e);
                return false;
            });
        }
        return step(0);
    }

    // ---------- server copy (data/speicher/ via server.py) ----------
    var SYNC_MARK = 'heinz_sicherung', SYNC_DENY = { heinz_keys: 1, heinz_postfach: 1, heinz_idb_migration: 1, heinz_sicherung: 1, heinz_chat_default_v3: 1 }, SYNC_DELAY = 800;
    function syncKey(key) { return typeof key === 'string' && /^heinz[a-z0-9_]{1,80}$/.test(key) && !SYNC_DENY[key] && key.indexOf(DRAFT_PREFIX) !== 0; }
    var Sync = {
        state: 'aus', packaged: false, muted: false, timers: {}, pending: {}, failed: {},
        http: function (method, key, body, ms) {
            var ctl = window.AbortController ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, ms || 5000) : null;
            var opt = { method: method, cache: 'no-store', headers: { 'X-Heinz': '1' }, signal: ctl ? ctl.signal : undefined };
            if (body !== undefined) { opt.body = body; if (body.length < 60000) opt.keepalive = true; } else if (method === 'DELETE') opt.keepalive = true;
            return fetch('/api/speicher' + (key ? '/' + key : ''), opt).then(function (r) { clearTimeout(timer); return r; }, function (e) { clearTimeout(timer); throw e; });
        },
        push: function (key, raw) {
            if (this.state !== 'server' || this.muted || !syncKey(key)) return;
            this.pending[key] = raw;
            Sync.tomb(key, 0);
            clearTimeout(this.timers[key]);
            this.timers[key] = setTimeout(function () { Sync.flushKey(key); }, SYNC_DELAY);
        },
        remove: function (key) {
            if (this.state !== 'server' || this.muted || !syncKey(key)) return;
            this.pending[key] = null; Sync.tomb(key, 1);
            clearTimeout(this.timers[key]);
            this.timers[key] = setTimeout(function () { Sync.flushKey(key); }, SYNC_DELAY);
        },
        // Recently deleted keys (this tab, 2 minutes): a page loaded right after the delete may list the key on the server before the DELETE has arrived; it must not bring it back.
        tomb: function (key, set) {
            try {
                var t = JSON.parse(sessionStorage.getItem('heinz_sync_del') || '{}'), now = Date.now(), o = {};
                Object.keys(t).forEach(function (k) { if (now - t[k] < 120000) o[k] = t[k]; });
                if (set === 1) o[key] = now; else if (set === 0) delete o[key];
                if (set !== undefined) sessionStorage.setItem('heinz_sync_del', JSON.stringify(o));
                return !!o[key];
            } catch (e) { return false; }
        },
        flushKey: function (key) {
            clearTimeout(this.timers[key]); delete this.timers[key];
            if (!Object.prototype.hasOwnProperty.call(this.pending, key)) return Promise.resolve();
            var raw = this.pending[key]; delete this.pending[key];
            return Sync.http(raw === null ? 'DELETE' : 'PUT', key, raw === null ? undefined : raw).then(function (r) {
                if (r.ok || (raw === null && r.status === 404)) { delete Sync.failed[key]; if (!Object.keys(Sync.failed).length && Sync.state === 'fehler') Sync.state = 'server'; return; }
                throw new Error('server answered ' + r.status);
            }).catch(function (e) {
                Sync.failed[key] = 1; Sync.state = 'fehler';
                if (!Object.prototype.hasOwnProperty.call(Sync.pending, key)) Sync.pending[key] = raw;      // a newer value stays, otherwise try again later
                report('sicherung', key, e);
                clearTimeout(Sync.timers[key]); Sync.timers[key] = setTimeout(function () { Sync.flushKey(key); }, 15000);
            });
        },
        flushAll: function () { return Promise.all(Object.keys(this.pending).map(function (k) { return Sync.flushKey(k); })); },
        // Start after the backend is open: ask the server, restore what the browser lacks, push what the server lacks. Never rejects; resolves with { changed: n }.
        start: function () {
            var self = this, none = { changed: 0 };
            if (self.packaged || !window.fetch || !/^https?:$/.test(location.protocol)) return Promise.resolve(none);
            return self.http('GET', '', undefined, 2500).then(function (r) { if (!r.ok) throw new Error('no server copy'); return r.json(); }).then(function (list) {
                if (list.aus) throw new Error('server copy is switched off');
                var onServer = {}; (list.keys || []).forEach(function (k) { if (syncKey(k.key)) onServer[k.key] = +k.size || 0; });
                var fresh = !local.get(SYNC_MARK), changed = 0;
                return Promise.resolve(backend.keys()).then(function (keys) {
                    var mine = {}; keys.filter(syncKey).forEach(function (k) { mine[k] = 1; });
                    var names = Object.keys(onServer), i = 0;
                    function bytes(v) { try { return window.TextEncoder ? new TextEncoder().encode(v).length : v.length; } catch (e) { return -1; } }
                    function next() {
                        if (i >= names.length) return Promise.resolve();
                        var k = names[i++];
                        if (!fresh && mine[k]) return next();           // a marked browser keeps its own value (pushed below if different)
                        if (!mine[k] && self.tomb(k)) { self.pending[k] = null; self.flushKey(k); return next(); }      // deleted a moment ago in this tab: delete again, do not restore
                        return self.http('GET', k, undefined, 8000).then(function (r) { return r.ok ? r.text() : null; }).then(function (raw) {
                            if (raw === null || raw === undefined) return;
                            if (mine[k] && backend.get(k) === raw) return;
                            self.muted = true;
                            return Promise.resolve(backend.put(k, raw)).then(function () { changed++; }, function () {}).then(function () { self.muted = false; });
                        }).catch(function () {}).then(next);
                    }
                    return next().then(function () {
                        self.state = 'server';
                        Object.keys(mine).forEach(function (k) {
                            var v = backend.get(k);
                            if (v === null || v === undefined) return;
                            if (!Object.prototype.hasOwnProperty.call(onServer, k) || (!fresh && onServer[k] !== bytes(v))) self.push(k, v);      // missing on the server, or (marked browser) different: the browser value wins
                        });
                        try { localStorage.setItem(SYNC_MARK, JSON.stringify({ since: new Date().toISOString() })); } catch (e) {}
                        return { changed: changed };
                    });
                });
            }).catch(function () { self.state = 'aus'; self.muted = false; return none; });
        }
    };
    // Pages that write to localStorage directly (lib/core.js, lib/providers.js) are covered by one hook, so no writer is forgotten.
    (function hook() {
        try {
            if (window.__heinzSyncHook || !window.Storage) return;
            window.__heinzSyncHook = true;
            var si = Storage.prototype.setItem, ri = Storage.prototype.removeItem;
            Storage.prototype.setItem = function (k, v) { si.apply(this, arguments); try { if (this === window.localStorage) Sync.push(String(k), String(v)); } catch (e) {} };
            Storage.prototype.removeItem = function (k) { ri.apply(this, arguments); try { if (this === window.localStorage) Sync.remove(String(k)); } catch (e) {} };
            window.addEventListener('pagehide', function () { Sync.flushAll(); });
            document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') Sync.flushAll(); });
        } catch (e) {}
    })();

    var defaultBackend = {
        open: function () {
            return idbOpen().then(function (d) {
                db = d;
                db.onversionchange = function () { try { db.close(); } catch (e) {} };
                return Promise.all(['conversations', 'results'].map(function (n) { return idbLoad(db, n); }));
            }).then(function (parts) {
                cache = {}; parts.forEach(function (m) { Object.keys(m).forEach(function (k) { cache[k] = m[k]; }); });
                return migrate();
            }).then(function (ok) {
                if (!ok) { mode = 'local'; cache = {}; try { db.close(); } catch (e) {} db = null; return; }   // keep working from the untouched old copy
                mode = 'idb';
                if (window.navigator && navigator.storage) {
                    if (navigator.storage.persisted) navigator.storage.persisted().then(function (p) { return p || (navigator.storage.persist ? navigator.storage.persist() : false); }).catch(function () {});
                    if (navigator.storage.estimate) navigator.storage.estimate().then(function (e) { if (e && e.quota && e.usage / e.quota >= 0.8) report('nearfull', '', null); }).catch(function () {});
                }
            }, function (e) {
                mode = 'local'; db = null; cache = {};
                report('fallback', '', e);
            });
        },
        get: function (key) {
            if (routed(key)) return cache[key] === undefined ? null : cache[key];
            return local.get(key);
        },
        put: function (key, raw) {
            if (!routed(key)) return local.put(key, raw).catch(function (e) { report(isQuota(e) ? 'quota' : 'write', key, e); throw e; });
            var before = cache[key];
            cache[key] = raw;       // readers see the new value at once; if the write fails, the old one comes back
            Sync.push(key, raw);
            return idbPut(db, storeOf(key), key, raw).catch(function (e) {
                if (cache[key] === raw) { if (before === undefined) delete cache[key]; else cache[key] = before; }
                report(isQuota(e) ? 'quota' : 'write', key, e);
                throw e;
            });
        },
        del: function (key) {
            if (!routed(key)) return local.del(key);
            var before = cache[key];
            delete cache[key];
            Sync.remove(key);
            return idbDel(db, storeOf(key), key).catch(function (e) { if (before !== undefined && cache[key] === undefined) cache[key] = before; report('write', key, e); throw e; });
        },
        reload: function (key) {
            if (!routed(key) || !db) return Promise.resolve();
            return idbGet(db, storeOf(key), key).then(function (raw) { if (raw === null || raw === undefined) delete cache[key]; else cache[key] = raw; });
        },
        keys: function () {
            var out = local.keys();
            if (mode === 'idb') {
                out = out.filter(function (k) { return !storeOf(k); });     // old copies of moved keys do not count
                Object.keys(cache).forEach(function (k) { out.push(k); });
            }
            return Promise.resolve(out);
        }
    };

    var backend = defaultBackend, opened = null;
    var Store = window.HeinzStore = {
        setBackend: function (b) { backend = b; opened = null; },
        configure: function (o) { if (o && typeof o.db === 'string' && /^[A-Za-z0-9_.-]{1,64}$/.test(o.db) && !opened) { DB_NAME = o.db; Sync.packaged = true; } return DB_NAME; },
        open: function () {
            if (!opened) opened = Promise.resolve(backend.open()).catch(function (e) { report('fallback', '', e); }).then(function () {
                if (backend !== defaultBackend) return;
                return Sync.start().then(function (res) {
                    // Values came back from the server: modules that read localStorage directly have already run, so the page loads once more (not more than once in 30 s).
                    if (res.changed > 0) {
                        var last = 0; try { last = +sessionStorage.getItem('heinz_sicherung_reload') || 0; } catch (e) {}
                        if (Date.now() - last > 30000) {
                            try { sessionStorage.setItem('heinz_sicherung_reload', String(Date.now())); } catch (e) {}
                            location.reload();
                            return new Promise(function (ok) { setTimeout(ok, 4000); });
                        }
                    }
                });
            }).catch(function () {});
            return opened;
        },
        sicherungJetzt: function () { return Sync.flushAll(); },
        get: function (key, fallback) {
            try { var v = backend.get(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
        },
        set: function (key, value) { return Promise.resolve(backend.put(key, JSON.stringify(value))).catch(function () {}); },
        remove: function (key) { return Promise.resolve(backend.del(key)).catch(function () {}); },
        reload: function (key) { return Promise.resolve(backend.reload ? backend.reload(key) : undefined).catch(function () {}); },
        exportAll: function (withKeys) {
            return Promise.resolve(backend.keys()).then(function (keys) {
                var data = {};
                keys.forEach(function (k) {
                    if (k.indexOf('heinz') !== 0 || notSaved(k) || (k === 'heinz_keys' && !withKeys)) return;
                    var v = backend.get(k);
                    if (v !== null && v !== undefined) data[k] = v;
                });
                return data;
            });
        },
        importAll: function (data) {
            return Promise.all(Object.keys(data).filter(function (k) { return k.indexOf('heinz') === 0 && !notSaved(k); }).map(function (k) {
                return backend.put(k, data[k]);
            }));
        },
        info: function () { return { backend: backend === defaultBackend && mode === 'idb' ? 'indexeddb' : 'localstorage', sicherung: backend === defaultBackend ? Sync.state : 'aus', problems: problems.slice() }; },
        status: function () {
            var info = Store.info(); info.persisted = null; info.usage = null; info.quota = null; info.migrated = Object.keys(readFlag().done);
            var jobs = [];
            if (window.navigator && navigator.storage) {
                if (navigator.storage.persisted) jobs.push(navigator.storage.persisted().then(function (p) { info.persisted = !!p; }).catch(function () {}));
                if (navigator.storage.estimate) jobs.push(navigator.storage.estimate().then(function (e) { info.usage = e.usage; info.quota = e.quota; }).catch(function () {}));
            }
            return Promise.all(jobs).then(function () { return info; });
        },
        onProblem: function (fn) { listeners.push(fn); problems.forEach(function (p) { try { fn(p); } catch (e) {} }); }
    };
    return Store;
})();
