/* Heinz UI provider layer (no build, plain script). Include with <script src="lib/providers.js"></script>.
 * One place that talks to language-model engines, shared by the chat page and later by other tools (for example convert2).
 *
 *   HeinzProviders.list(), get(id)               provider definitions (data, see DEFAULTS; user endpoint "custom")
 *   HeinzProviders.onlineAllowed() / setOnlineAllowed(bool)   the switch "Allow online", default OFF, key heinz_online
 *   HeinzProviders.getKey(id) / setKey(id, key)   API keys stay in this browser (heinz_keys), never in the repo
 *   HeinzProviders.models(id, signal)            Promise<string[]>   Ollama /api/tags, OpenAI-style /models
 *   HeinzProviders.chat(id, req)                 Promise<{ text, stats }>   streaming; req = { model, messages, options,
 *                                                  backend, keepAlive, signal, onDelta(text), stream }
 *                                                  (Ollama also: format = JSON schema or 'json' for structured output)
 *                                                  A user message may carry images: [{ mime: 'image/jpeg', data: <base64 without prefix> }]. Each engine gets them in
 *                                                  its own form: Google native inlineData, OpenAI-style engines image_url (data URL), Ollama message.images.
 *                                                  A message with images to a model known NOT to read images fails with code NO_VISION (see vision()).
 *   HeinzProviders.vision(id, model)             Promise<'yes'|'no'|'unknown'>  can this model read images? (Google: media rules of lib/capabilities.json,
 *                                                  Ollama: /api/show capabilities, OpenRouter/Mistral: model list; LiteRT-LM and others: unknown). Cached.
 *   HeinzProviders.modelRecord(id, model)        raw model object of the last list (OpenRouter: architecture, pricing) or null
 *   HeinzProviders.voices() / speak(voiceId, text, opts) / stopSpeaking()   speech output (slot tts); details above the code
 *   HeinzProviders.ping(id)                      Promise<boolean>    local engines only
 *   HeinzProviders.loaded(id) / unload(id, m)    Ollama only: models in memory / release one
 *   HeinzProviders.runtime(id, model[, settings])  { options, keepAlive } the load-relevant values every tool must send to Ollama
 *                                                  (num_thread, num_ctx, keep_alive), read from heinz_settings; empty for other engines
 *   HeinzProviders.prepare(id, model)            Promise: Ollama only, releases every other loaded model before this one runs
 *   HeinzProviders.status(id, model[, { handshake }])  Promise<{ code, color, key, names }> connection state for the status ring of every tool
 *                                                  (red offline/blocked, yellow handshake, orange model asleep, blue ready, green is set by the page while answering)
 *   HeinzProviders.preload(id, model[, signal])  Promise: Ollama only, loads the model into memory with exactly the runtime() values (like the dashboard)
 *   Rule for every tool that loads an Ollama model: take options and keepAlive from runtime() and call prepare() first.
 *   Ollama reloads a model when threads or context differ between two requests, so tools must not send their own values.
 *
 * Offline rule: a request to any address other than this device (localhost, 127.0.0.1, ::1) is refused with
 * code ONLINE_BLOCKED unless the user switched "Allow online" on. Only the messages passed in req are sent:
 * no chat list, no database, nothing from localStorage except the key of the chosen provider.
 * stats (same shape for every engine): { promptTokens, outputTokens, reasoningTokens, visibleTokens, totalTokens, source,
 *   loadMs, promptMs, evalMs, tokensPerSec (= visible per second), tokensPerSecAll (visible + thinking), approx, finishReason }
 *   Whether outputTokens already contain the thinking tokens is open (lib/capabilities.json stats.outputIncludesReasoning):
 *   until measured nothing is subtracted, both numbers are reported separately.
 *
 * HeinzCaps (second script block, same file): what each engine and model accepts, read from lib/capabilities.json.
 *   HeinzCaps.load()                      Promise, loads the data once (on failure every setting stays adjustable)
 *   HeinzCaps.cell(providerId, baseUrl, modelId, key)    { state, hint, recommended, status, ... } for one setting
 *   HeinzCaps.thinking(providerId, baseUrl, modelId)     thinking rule of the model or null
 *   Resolution exactly as rules.resolve in the data file and the reference resolver tests/test_capabilities.py.
 */
export const HeinzProviders = (function () {
    'use strict';
    var P = window.HeinzProviders = {};

    // Page opened from another device (e.g. the e-ink tablet at http://192.168.x.y:3000): the engines are not on that device, so the
    // page talks to its own server, which forwards to the engines on the phone (/engine/..., server.py, only if the phone shares them).
    var REMOTE = (window.Heinz && typeof window.Heinz.remote === 'boolean') ? window.Heinz.remote : !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);   // core.js decides (host, or server started with --engines-from)
    function engineUrl(id, local) { return REMOTE ? location.origin + '/engine/' + id : local; }
    P.remote = REMOTE;

    // Providers as data. Online entries are never contacted while "Allow online" is off.
    // cors: 'unchecked' = not yet tried from a browser page (see docs/MODELLQUELLEN.md); a proxy in server.py is the fallback.
    var DEFAULTS = [
        { id: 'ollama', name: 'Ollama', format: 'ollama', baseUrl: engineUrl('ollama', 'http://localhost:11434'), needsKey: false },
        { id: 'litert', name: 'LiteRT-LM', format: 'openai', baseUrl: engineUrl('litert', 'http://127.0.0.1:9379') + '/v1', needsKey: false, backends: ['cpu', 'gpu'],
          // serve reads only max_completion_tokens (not max_tokens) and fills a missing top_k with 1 (greedy): see docs/SCHNITTSTELLEN.md 2.2
          tokenField: 'max_completion_tokens', topK: true },
        { id: 'openrouter', name: 'OpenRouter', format: 'openai', baseUrl: 'https://openrouter.ai/api/v1', needsKey: true,
          keyUrl: 'https://openrouter.ai/keys', region: 'US', cors: 'unchecked',
          note: { en: 'One key, many models (free ones end in :free). Your messages leave this device.', de: 'Ein Schlüssel, viele Modelle (kostenlose enden auf :free). Deine Nachrichten verlassen dieses Gerät.' } },
        { id: 'groq', name: 'Groq', format: 'openai', baseUrl: 'https://api.groq.com/openai/v1', needsKey: true,
          keyUrl: 'https://console.groq.com/keys', region: 'US', cors: 'unchecked',
          note: { en: 'Fast open models. Your messages leave this device.', de: 'Schnelle offene Modelle. Deine Nachrichten verlassen dieses Gerät.' } },
        { id: 'mistral', name: 'Mistral', format: 'openai', baseUrl: 'https://api.mistral.ai/v1', needsKey: true,
          keyUrl: 'https://console.mistral.ai/api-keys', region: 'FR', cors: 'unchecked',
          note: { en: 'Servers in France. The free plan may use your input for training. Your messages leave this device.', de: 'Server in Frankreich. Der Gratisplan kann Eingaben zum Training nutzen. Deine Nachrichten verlassen dieses Gerät.' } },
        { id: 'wavespeed-llm', name: 'WaveSpeed (Chat)', format: 'openai', baseUrl: 'https://llm.wavespeed.ai/v1', relay: 'wavespeed-llm', needsKey: true,   // relay: the provider refuses browser access (CORS), the call goes through /relay/ of server.py
          keyUrl: 'https://wavespeed.ai/accesskey', region: 'US', cors: 'unchecked',
          note: { en: 'Many language models (Claude, GPT, Gemini, DeepSeek, Qwen ...) behind one WaveSpeed key, the same key as for images. Your messages leave this device.', de: 'Viele Sprachmodelle (Claude, GPT, Gemini, DeepSeek, Qwen ...) mit einem WaveSpeed-Schlüssel, derselbe wie für Bilder. Deine Nachrichten verlassen dieses Gerät.' } },
        { id: 'google', name: 'Google AI Studio (native)', format: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', needsKey: true,
          keyUrl: 'https://aistudio.google.com/apikey', region: 'US',
          note: { en: 'Google\'s own interface (generateContent): top_k, real thinking tokens, model list with limits. Your messages leave this device.', de: 'Googles eigene Schnittstelle (generateContent): top_k, echte Denk-Token, Modellliste mit Grenzen. Deine Nachrichten verlassen dieses Gerät.' } },
        { id: 'custom', name: 'Custom (OpenAI-compatible)', format: 'openai', baseUrl: '', needsKey: false, custom: true,
          note: { en: 'Any OpenAI-compatible endpoint, for example your own server. A non-local address counts as online.', de: 'Beliebiger OpenAI-kompatibler Endpunkt, zum Beispiel dein eigener Server. Eine nicht lokale Adresse zählt als online.' } }
    ];

    // ---------- storage ----------
    function lsGet(k, f) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch (e) { return f; } }
    function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }

    // Chosen model, shared by all pages: so switching between the dashboard and the chat does not unload the model again.
    P.activeModel = function () { var a = lsGet('heinz_active', null); return a && a.provider && a.model ? a : null; };
    P.setActiveModel = function (provider, model) { if (provider && model) lsSet('heinz_active', { provider: provider, model: model }); };
    // Online is allowed by the global switch, or - on the Chat page only - by the answer to its question "allow online for this session?" (sessionStorage:
    // gone with the browser session, the global switch stays off, the dashboard and every other page are not affected).
    P.sessionOnline = function () { try { return sessionStorage.getItem('heinz_online_session') === '1'; } catch (e) { return false; } };
    P.setSessionOnline = function (on) { try { if (on) sessionStorage.setItem('heinz_online_session', '1'); else sessionStorage.removeItem('heinz_online_session'); } catch (e) { /* no session storage: the question comes again */ } };
    P.onlineAllowed = function () { return lsGet('heinz_online', false) === true || (P.sessionOnline() && /chat\.html/.test(location.pathname)); };
    P.setOnlineAllowed = function (b) { lsSet('heinz_online', !!b); };
    // One WaveSpeed key serves two entries (images 'wavespeed', chat 'wavespeed-llm'): stored once under 'wavespeed'.
    function keyId(id) { return id === 'wavespeed-llm' ? 'wavespeed' : id; }
    P.getKey = function (id) { return (lsGet('heinz_keys', {}) || {})[keyId(id)] || ''; };
    P.setKey = function (id, key) {
        id = keyId(id);
        var k = lsGet('heinz_keys', {}) || {};
        if (key) k[id] = key; else delete k[id];
        lsSet('heinz_keys', k);
    };
    function cleanUrl(u) { return String(u || '').trim().replace(/\/+$/, ''); }
    // Own OpenAI-compatible engines (any number, each with its own address and key): heinz_engines = [{id, name, baseUrl}]. The built-in "custom" entry keeps its own storage (heinz_custom).
    P.userEngines = function () { var a = lsGet('heinz_engines', []); return Array.isArray(a) ? a : []; };
    P.addEngine = function (name, url) {
        var a = P.userEngines(), id = 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
        a.push({ id: id, name: String(name || '').trim() || 'Engine', baseUrl: cleanUrl(url) });
        lsSet('heinz_engines', a); return id;
    };
    P.updateEngine = function (id, patch) {
        var a = P.userEngines();
        a.forEach(function (e) { if (e.id === id) { if (patch.name !== undefined) e.name = String(patch.name).trim() || e.name; if (patch.baseUrl !== undefined) e.baseUrl = cleanUrl(patch.baseUrl); } });
        lsSet('heinz_engines', a);
    };
    P.removeEngine = function (id) {
        lsSet('heinz_engines', P.userEngines().filter(function (e) { return e.id !== id; }));
        P.setKey(id, '');
    };
    P.isUserEngine = function (id) { return P.userEngines().some(function (e) { return e.id === id; }); };
    P.getCustomUrl = function (id) {
        if (id && id !== 'custom') { var e = P.userEngines().filter(function (x) { return x.id === id; })[0]; return e ? e.baseUrl : ''; }
        return (lsGet('heinz_custom', {}) || {}).baseUrl || '';
    };
    P.setCustomUrl = function (u, id) {
        if (id && id !== 'custom') { P.updateEngine(id, { baseUrl: u }); return; }
        lsSet('heinz_custom', { baseUrl: cleanUrl(u) });
    };

    // ---------- definitions ----------
    P.list = function () {
        return DEFAULTS.map(function (d) { return P.get(d.id); }).concat(P.userEngines().map(function (e) { return P.get(e.id); }));
    };
    P.get = function (id) {
        var ue = P.userEngines().filter(function (x) { return x.id === id; })[0];
        if (ue) {
            var c = DEFAULTS.filter(function (d) { return d.id === 'custom'; })[0];
            return { id: ue.id, name: ue.name, format: 'openai', baseUrl: ue.baseUrl, needsKey: false, custom: true, user: true, note: c.note, local: P.isLocalUrl(ue.baseUrl) };
        }
        for (var i = 0; i < DEFAULTS.length; i++) {
            if (DEFAULTS[i].id === id) {
                var d = {}; Object.keys(DEFAULTS[i]).forEach(function (k) { d[k] = DEFAULTS[i][k]; });
                if (d.custom) d.baseUrl = P.getCustomUrl();
                d.local = P.isLocalUrl(d.baseUrl);
                if (d.relay) { d.upstream = d.baseUrl; d.baseUrl = location.origin + '/relay/' + d.relay; d.local = false; }   // still online: the wall Allow online applies
                return d;
            }
        }
        return null;
    };
    // Only this device counts as local. A LAN address (192.168.x.x) is another machine and therefore online.
    P.isLocalUrl = function (url) {
        try { if (REMOTE && String(url).indexOf(location.origin + '/engine/') === 0) return true;   // the phone's own engines, via its server
            var h = new URL(url).hostname; return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1'; }
        catch (e) { return false; }
    };

    function fail(code, message, extra) {
        var e = new Error(message); e.code = code;
        if (extra) Object.keys(extra).forEach(function (k) { e[k] = extra[k]; });
        return e;
    }
    // Error kind (e.kind), set in one place for every error that leaves P.chat; e.code stays as it was.
    // Kinds: aus, key, modell, limit, dienst, leer, zeit, netz, zu-lang, format. A cancel by the user or by leaving the page has no kind.
    function kindOf(e, req) {
        if (!e) return '';
        if (e.kind) return e.kind;
        var c = e.code, h = e.http;
        if (c === 'ONLINE_BLOCKED' || c === 'NO_URL') return 'aus';
        if (c === 'NO_KEY') return 'key';
        if (c === 'UNKNOWN_PROVIDER' || c === 'NO_VISION') return 'modell';
        if (c === 'ENGINE') return 'dienst';
        if (c === 'HTTP') {
            if (h === 401 || h === 403) return 'key';
            if (h === 404) return 'modell';
            if (h === 429) return 'limit';
            if (h === 400) return /api[ _-]?key/i.test(e.message || '') ? 'key' : (req && req.schema ? 'format' : 'dienst');
            return 'dienst';
        }
        if (e.name === 'AbortError') return '';
        if (e.name === 'TypeError') return 'netz';   // fetch() itself failed: no network, blocked by CORS
        return '';
    }
    // Reads a JSON answer: removes code fences and text around the outer { } or [ ]; throws kind "format" if it is no JSON.
    P.parseJson = function (text) {
        var t = String(text == null ? '' : text).trim();
        var fence = /^```[a-zA-Z]*\s*\n?([\s\S]*?)\n?```$/.exec(t);
        if (fence) t = fence[1].trim();
        try { return JSON.parse(t); } catch (e1) { /* try the outer brackets */ }
        var a = t.search(/[\[{]/), b = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
        if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e2) { /* fall through */ } }
        throw fail('BAD_JSON', 'The answer is not valid JSON', { kind: 'format', raw: t.slice(0, 500) });
    };
    // Throws before anything is sent.
    function guard(p) {
        if (!p) throw fail('UNKNOWN_PROVIDER', 'Unknown provider');
        if (!p.baseUrl) throw fail('NO_URL', 'No address set for ' + p.name);
        if (!p.local && !P.onlineAllowed()) throw fail('ONLINE_BLOCKED', 'Online is switched off');
        if (p.needsKey && !P.getKey(p.id)) throw fail('NO_KEY', 'No API key for ' + p.name);
    }
    function headers(p) {
        var h = { 'Content-Type': 'application/json' };
        var key = P.getKey(p.id);
        if (key && p.format === 'openai') h['Authorization'] = 'Bearer ' + key;
        if (p.relay) { h['X-Heinz'] = '1'; h['X-Heinz-Online'] = '1'; }
        return h;
    }
    async function httpError(res) {
        var detail = '';
        try { detail = (await res.text()).slice(0, 200); } catch (e) { /* ignore */ }
        return fail('HTTP', 'HTTP ' + res.status + ' ' + detail, { http: res.status });
    }

    // ---------- model lists ----------
    P.models = async function (id, signal) {
        var p = P.get(id); guard(p);
        if (p.format === 'ollama') {
            var r = await fetch(p.baseUrl + '/api/tags', { signal: signal });
            if (!r.ok) throw await httpError(r);
            var d = await r.json();
            return (d.models || []).map(function (m) { return m.name; }).filter(function (n) { return !/embed/i.test(n); });
        }
        if (p.format === 'gemini') return googleNativeModels(p, signal);   // no fallback: this provider is the native route itself
        if (p.format === 'openai' && String(p.baseUrl).indexOf(GOOGLE_HOST) >= 0) {
            // Google AI Studio: the native list knows which models can chat (generateContent) and brings limits and thinking support.
            try { return await googleNativeModels(p, signal); }
            catch (e) { if (e && e.name === 'AbortError') throw e; P.modelNote = { engine: p.id, native: 'failed', message: String(e && e.message || e) }; }
        }
        var r2 = await fetch(p.baseUrl + '/models', { signal: signal, headers: headers(p) });
        if (!r2.ok) throw await httpError(r2);
        var d2 = await r2.json();
        (d2.data || []).forEach(function (m) { if (m && m.id) rec[p.id + '|' + m.id] = m; });
        return (d2.data || []).map(function (m) { return m.id; }).filter(Boolean);
    };
    // ---------- can this model read images? ----------
    var rec = {}, visionCache = {};
    P.modelRecord = function (id, model) { return rec[id + '|' + model] || null; };
    function mediaRuleOf(p, model) {
        var HC = window.HeinzCaps, d = HC && HC.data && HC.data(); if (!d || !d.media) return null;
        var mid = String(model || '').replace(/^models\//, '');
        var rules = d.media.rules || [];
        var google = p.format === 'gemini' || String(p.baseUrl).indexOf(GOOGLE_HOST) >= 0;
        for (var i = 0; i < rules.length; i++) { if (((rules[i].engine === 'google' && google) || rules[i].engine === p.id) && new RegExp(rules[i].match, 'i').test(mid)) return rules[i]; }
        return null;
    }
    // synchron, ohne Netz: kann das Modell Bilder lesen (need 'image_in') oder erzeugen (need 'image_out')? 'yes' | 'no' | 'unknown'.
    // Quellen: Regeln in capabilities.json (Google), Modellliste des Anbieters (OpenRouter, OpenAI-Stil), Cache aus P.vision (Ollama).
    P.mediaCan = function (id, model, need) {
        var p = P.get(id), key = id + '|' + model, m, r;
        if (!p || !model) return 'unknown';
        if (p.format === 'gemini' || String(p.baseUrl).indexOf(GOOGLE_HOST) >= 0) {
            r = mediaRuleOf(p, model); if (!r || !r.in || !r.out) return 'unknown';
            return need === 'image_out' ? (r.out.indexOf('image') >= 0 ? 'yes' : 'no') : (r.in.indexOf('image') >= 0 && r.out.indexOf('text') >= 0 ? 'yes' : 'no');
        }
        if (p.id === 'litert' && (r = mediaRuleOf(p, model)) && r.in) return need === 'image_out' ? (r.out.indexOf('image') >= 0 ? 'yes' : 'no') : (r.in.indexOf('image') >= 0 ? 'yes' : 'no');   // LiteRT-LM: gemessene Regel
        if (need === 'image_in' && visionCache[key]) return visionCache[key];
        if ((m = rec[key])) {
            var a = m.architecture;
            if (need === 'image_out') return a && Array.isArray(a.output_modalities) ? (a.output_modalities.indexOf('image') >= 0 ? 'yes' : 'no') : 'unknown';
            if (a && Array.isArray(a.input_modalities)) return a.input_modalities.indexOf('image') >= 0 ? 'yes' : 'no';
            if (m.capabilities && typeof m.capabilities.vision === 'boolean') return m.capabilities.vision ? 'yes' : 'no';
        }
        return 'unknown';
    };
    P.vision = async function (id, model) {
        var p = P.get(id), key = id + '|' + model;
        if (!p || !model) return 'unknown';
        if (visionCache[key]) return visionCache[key];
        var v = 'unknown', m, r2;
        try {
            if (p.format === 'gemini' || String(p.baseUrl).indexOf(GOOGLE_HOST) >= 0) {
                var r = mediaRuleOf(p, model);
                v = r && r.in ? (r.in.indexOf('image') >= 0 && r.out && r.out.indexOf('text') >= 0 ? 'yes' : 'no') : 'unknown';
            } else if (p.id === 'litert' && (r2 = mediaRuleOf(p, model)) && r2.in) {
                v = r2.in.indexOf('image') >= 0 ? 'yes' : 'no';
            } else if (p.format === 'ollama') {
                guard(p);
                var res = await fetch(p.baseUrl + '/api/show', { method: 'POST', headers: headers(p), body: JSON.stringify({ model: model }) });
                if (res.ok) { var j = await res.json(); if (Array.isArray(j.capabilities)) v = j.capabilities.indexOf('vision') >= 0 ? 'yes' : 'no'; }
            } else if ((m = rec[key])) {
                if (m.architecture && Array.isArray(m.architecture.input_modalities)) v = m.architecture.input_modalities.indexOf('image') >= 0 ? 'yes' : 'no';
                else if (m.capabilities && typeof m.capabilities.vision === 'boolean') v = m.capabilities.vision ? 'yes' : 'no';
            }
        } catch (e) { v = 'unknown'; }
        if (v !== 'unknown') visionCache[key] = v;
        return v;
    };

    // ---------- Bild erzeugen (Auftrag Bild, Schritt 3): Modellliste und Aufruf ----------
    // P.imageModels(id) -> { models: [ids], verified: bool }: nur Modelle, die laut Anbieter Bilder ausgeben (verified true);
    //   Engines ohne Modellangaben (frei einstellbare OpenAI-kompatible) liefern alle Modelle mit verified false.
    // P.generate(id, { model, prompt, n, aspect, signal }) -> { images: [{ data (Base64) | url, mime }], cost (USD | null) }
    //   WaveSpeed (id 'wavespeed', image only): also { loras: [{ path, scale }], resolution, seed, jobId, timeoutMs }; see wsGenerate above.
    //   OpenRouter: POST <base>/images; OpenAI-Stil: POST <base>/images/generations; Google: generateContent mit responseModalities.
    //   Alles läuft durch guard(): ohne „Online erlauben“ oder Schlüssel geht nichts hinaus.
    function isRouter(p) { return String(p.baseUrl).indexOf('openrouter.ai') >= 0; }
    // Eine frei einstellbare OpenAI-kompatible Engine, die auf Googles Adresse zeigt, spricht für Bilder die native Schnittstelle (Bildmodelle gibt es nur dort);
    // der Schlüssel der Engine ist derselbe Google-Schlüssel.
    function googleNativ(p) { return p.format === 'gemini' || String(p.baseUrl).indexOf('generativelanguage.googleapis.com') >= 0; }
    function googleBasis(p) { return p.format === 'gemini' ? p.baseUrl : 'https://generativelanguage.googleapis.com/v1beta'; }
    P.imageModels = async function (id, signal) {
        var io = imageOnly(id);
        if (io) { guard(io); return { models: Object.keys(WS_MODELS), verified: true }; }   // fixed list, nothing is sent
        var p = P.get(id); guard(p);
        try { if (window.HeinzCaps && window.HeinzCaps.load) await window.HeinzCaps.load(); } catch (e) { /* ohne Daten: alles bleibt „unbekannt“ */ }   // die Regeln stehen in capabilities.json
        if (isRouter(p)) {
            try {
                var r = await fetch(p.baseUrl + '/images/models', { signal: signal, headers: headers(p) });
                if (r.ok) {
                    var j = await r.json(), l = Array.isArray(j) ? j : (j.data || []);
                    var ids = l.map(function (m) { return typeof m === 'string' ? m : m.id; }).filter(Boolean);
                    ids.forEach(function (m, i) { var o = l[i]; rec[id + '|' + m] = (o && typeof o === 'object') ? Object.assign({ architecture: { input_modalities: ['text'], output_modalities: ['image'] } }, o) : { architecture: { input_modalities: ['text'], output_modalities: ['image'] } }; });
                    if (ids.length) return { models: ids, verified: true };
                }
            } catch (e) { if (e && e.name === 'AbortError') throw e; }
        }
        var all = await P.models(id, signal), names = all.map(function (m) { return typeof m === 'string' ? m : (m.id || m.name || ''); }).filter(Boolean);
        var yes = names.filter(function (n) { return P.mediaCan(id, n, 'image_out') === 'yes'; });
        var known = googleNativ(p) || isRouter(p);
        return known ? { models: yes, verified: true } : { models: names, verified: false };
    };
    // ---------- image-only providers (Auftrag Bild-LoRA) ----------
    // Not in P.list(): they have no chat. Same guard() (Allow online, key in heinz_keys). P.imageProviders() lists them for settings pages.
    var IMAGE_ONLY = [
        { id: 'wavespeed', name: 'WaveSpeed', format: 'wavespeed', baseUrl: 'https://api.wavespeed.ai/api/v3', needsKey: true, local: false, keyUrl: 'https://wavespeed.ai/accesskey', lora: true, models: ['moss', 'flux'],
          note: { en: 'Prompt and image go to WaveSpeed. No zero data retention: images stay there (7 days according to the WaveSpeed dashboard), deletion only on request. Nudity and pornographic content are forbidden.',
                  de: 'Prompt und Bild gehen an WaveSpeed. Keine Null-Speicherung: Bilder bleiben dort (laut WaveSpeed-Dashboard 7 Tage), Löschung nur auf Anfrage. Nacktheit und pornografische Inhalte sind verboten.' } }
    ];
    function imageOnly(id) { return IMAGE_ONLY.filter(function (d) { return d.id === id; })[0] || null; }
    P.imageProviders = function () { return IMAGE_ONLY.map(function (d) { return Object.assign({}, d); }); };
    // A LoRA only fits the base model it was trained with (MOSS LoRA with moss, FLUX LoRA with flux).
    var WS_MODELS = { moss: 'wavespeed-ai/moss-image/text-to-image-lora', flux: 'wavespeed-ai/flux-dev-lora' };
    // Any other model is given as its WaveSpeed path "owner/name[/variant]" (free entry, 21.12.2026): moss and flux keep their short names.
    var WS_PATH = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.\/-]+$/;
    function wsPath(model) { return WS_MODELS[model] || (WS_PATH.test(String(model || '')) && String(model).indexOf('..') < 0 ? String(model) : ''); }
    P.wavespeedPath = wsPath;
    // A LoRA link must never carry a token into the saved settings or exports (Auftrag Bild-LoRA, Beschluss 6): query values of token-like names are removed.
    P.cleanLoraUrl = function (u) {
        u = String(u || '').trim();
        return u.replace(/([?&])(token|api[_-]?key|access[_-]?token|key|auth|authorization)=[^&#\s]*/gi, '$1').replace(/\?&/, '?').replace(/&&+/g, '&').replace(/[?&]$/, '');
    };
    // Request-JSON / Custom Overrides (21.12.2026): an own JSON object that goes into the request body as it is, last, so it wins over everything the app sets
    // (deep merge: objects key by key, other values replace). No list of allowed keys, no filter: the person decides what the engine gets.
    // P.parseExtra(text or object) -> { ok, empty, value, error }: the one place that reads it (preview, validation, request).
    P.parseExtra = function (x) {
        if (x === undefined || x === null || (typeof x === 'string' && !x.trim())) return { ok: true, empty: true, value: {}, error: '' };
        var o = x;
        if (typeof x === 'string') { try { o = JSON.parse(x); } catch (e) { return { ok: false, empty: false, value: {}, error: String(e && e.message || e).slice(0, 160) }; } }
        if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, empty: false, value: {}, error: 'not an object' };
        return { ok: true, empty: !Object.keys(o).length, value: o, error: '' };
    };
    function wsExtra(x) {
        var r = P.parseExtra(x);
        if (!r.ok) throw fail('BAD_REQUEST', 'Custom JSON is not valid: ' + r.error, { kind: 'format' });
        return r.value;
    }
    // The body of a request with the custom JSON merged in; an invalid text stops the call (nothing is sent half-way).
    // Deep merge (21.12.2026): objects are merged key by key (so { options: { seed: 1 } } changes only the seed), everything else (numbers, text, lists, null) replaces.
    function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
    function deepMerge(base, custom) {
        var out = Object.assign({}, base);
        Object.keys(custom).forEach(function (k) { out[k] = isObj(out[k]) && isObj(custom[k]) ? deepMerge(out[k], custom[k]) : custom[k]; });
        return out;
    }
    function mergeExtra(body, extra) { var e = wsExtra(extra); return Object.keys(e).length ? deepMerge(body, e) : body; }
    // Image models of the account: GET /models of the media API through the relay of server.py (the direct call is not known to work from a browser).
    // Tolerant reading: the answer shape is not verified. -> { models: [ids of image models], total, sample: [field names of the first entry] }
    // What the list says about one model (docs: wavespeed.ai/docs/docs-common-api/models): name, base_price, description, type and
    // api_schema.api_schemas[].request_schema { properties, required }. Everything is optional; a missing schema stays unknown (lora: null).
    function wsDetail(m) {
        var d = { name: typeof m.name === 'string' ? m.name : '', type: String(m.type || ''), price: typeof m.base_price === 'number' && m.base_price >= 0 ? m.base_price : null, params: null, lora: null };
        var as = m.api_schema && Array.isArray(m.api_schema.api_schemas) ? m.api_schema.api_schemas : [], rs = null;
        for (var i = 0; i < as.length && !rs; i++) if (as[i] && as[i].request_schema && typeof as[i].request_schema.properties === 'object' && as[i].request_schema.properties) rs = as[i].request_schema;
        if (rs) {
            var req = Array.isArray(rs.required) ? rs.required : [];
            d.params = Object.keys(rs.properties).slice(0, 60).map(function (k) {
                var q = rs.properties[k] || {};
                return { k: k, type: String(q.type || ''), required: req.indexOf(k) >= 0, def: q.default === undefined ? null : q.default, enum: Array.isArray(q.enum) ? q.enum.slice(0, 20) : null,
                    min: typeof q.minimum === 'number' ? q.minimum : null, max: typeof q.maximum === 'number' ? q.maximum : null, desc: String(q.description || '').slice(0, 220) };
            });
            d.lora = d.params.some(function (x) { return /^loras?$/i.test(x.k); });
        }
        return d;
    }
    P.wavespeedModelList = async function (signal) {
        var io = imageOnly('wavespeed'); guard(io);
        var r = await fetch(location.origin + '/relay/wavespeed-api/models', { signal: signal, headers: { Authorization: 'Bearer ' + P.getKey('wavespeed'), 'X-Heinz': '1', 'X-Heinz-Online': '1' } });
        if (!r.ok) throw await httpError(r);
        var j = await r.json(), l = Array.isArray(j) ? j : (j && (j.data || j.models)) || [];
        if (!Array.isArray(l)) l = [];
        var ids = [], details = {};
        l.forEach(function (m) {
            if (!m || typeof m !== 'object') return;
            var id = m.model_id || m.id || m.name || '', t = String(m.type || m.category || m.task || '');
            if (!WS_PATH.test(String(id))) return;
            var no = /video|audio|3d|speech|music|voice|llm|text-to-text/i;   // image-to-video is a video model, not an image model
            if (t ? (/image|lora|edit/i.test(t) && !no.test(t)) : (/image|flux|lora|seedream/i.test(id) && !no.test(id))) { ids.push(String(id)); details[String(id)] = wsDetail(m); }
        });
        ids = ids.filter(function (x, i) { return ids.indexOf(x) === i; }).sort();
        return { models: ids, total: l.length, details: details, sample: l[0] && typeof l[0] === 'object' ? Object.keys(l[0]).slice(0, 12) : [] };
    };
    // List prices per image in USD (WaveSpeed API documentation, read 16.12.2026). The API returns no cost field.
    var WS_PRICES = { moss: { '1k': 0.025, '1.5k': 0.045, '2k': 0.085 } };
    // P.imagePrice(id, model, { resolution, n }) -> { usd, stand, quelle } | null (= price unknown)
    P.imagePrice = function (id, model, opt) {
        opt = opt || {};
        var one = id === 'wavespeed' && (WS_PRICES[model || 'moss'] || {})[opt.resolution || '1k'];
        if (!one) return null;
        return { usd: one * Math.max(1, Math.min(4, parseInt(opt.n, 10) || 1)), stand: '2026-12-16', quelle: 'https://wavespeed.ai/docs/docs-api/wavespeed-ai/moss-image/text-to-image-lora' };
    };
    function aborted() { var e = new Error('Aborted'); e.name = 'AbortError'; return e; }
    function pause(ms, signal) {
        return new Promise(function (ok, no) {
            if (signal && signal.aborted) return no(aborted());
            function stop() { clearTimeout(t); no(aborted()); }
            var t = setTimeout(function () { if (signal) signal.removeEventListener('abort', stop); ok(); }, ms);
            if (signal) signal.addEventListener('abort', stop, { once: true });
        });
    }
    // One GET with its own time limit, so that a hanging request does not stall the polling. read(res) runs inside the limit.
    async function getOnce(url, opt, signal, ms, read) {
        if (signal && signal.aborted) throw aborted();
        var c = new AbortController(), stop = function () { c.abort(); }, t = setTimeout(stop, ms);
        if (signal) signal.addEventListener('abort', stop, { once: true });
        try { return await read(await fetch(url, Object.assign({ signal: c.signal }, opt))); }
        finally { clearTimeout(t); if (signal) signal.removeEventListener('abort', stop); }
    }
    function noToken(text) { return String(text || '').replace(/token=[^&\s"']+/gi, 'token=…').slice(0, 300); }
    function base64Of(buf) {
        var b = new Uint8Array(buf), s = '';
        for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
        return btoa(s);
    }
    function wsSize(aspect) {   // flux wants "width*height"
        var m = /^(\d+):(\d+)$/.exec(aspect || '1:1') || [0, 1, 1], r = m[1] / m[2];
        var w = Math.sqrt(1048576 * r), h = w / r, f = Math.min(1, 1536 / Math.max(w, h));
        return (Math.round(w * f / 64) * 64) + '*' + (Math.round(h * f / 64) * 64);
    }
    // The WaveSpeed request body (also used by the preview P.previewGenerate); extra = the custom JSON, merged last
    function wsBody(req, model, loras, extra) {
        var body = model === 'flux' ? { prompt: req.prompt, size: wsSize(req.aspect) }
            : model === 'moss' ? { prompt: req.prompt, aspect_ratio: req.aspect || '1:1', resolution: req.resolution || '1k' }
            : { prompt: req.prompt };   // another model: only what the person chose; its own schema is unknown here (own parameters below)
        if (!WS_MODELS[model] && req.aspect) body.aspect_ratio = req.aspect;
        if (WS_MODELS[model]) body.output_format = 'jpeg';
        if (!WS_MODELS[model] && req.imageUrls && req.imageUrls.length) body.images = req.imageUrls;   // edit models: the reference images as URLs
        if (loras.length) body.loras = loras;
        if (typeof req.seed === 'number') body.seed = req.seed;
        return deepMerge(body, extra);
    }
    // Upload of a template image: POST /media/upload/binary (multipart field "file") through the relay of server.py (the direct call is not known to work from a browser).
    // The answer is read tolerantly: data.download_url | data.url | data.file_url. The image stays on WaveSpeed (see the note of the provider).
    async function wsUpload(p, img, signal) {
        var bytes = Uint8Array.from(atob(img.data), function (c) { return c.charCodeAt(0); }), mime = img.mime || 'image/jpeg';
        var fd = new FormData(); fd.append('file', new Blob([bytes], { type: mime }), 'vorlage.' + (/png/.test(mime) ? 'png' : /webp/.test(mime) ? 'webp' : 'jpg'));
        var r = await fetch(location.origin + '/relay/wavespeed-api/media/upload/binary', { method: 'POST', signal: signal, body: fd, headers: { Authorization: 'Bearer ' + P.getKey(p.id), 'X-Heinz': '1', 'X-Heinz-Online': '1' } });
        if (!r.ok) { var he = await httpError(r); he.message = noToken(he.message); throw he; }
        var j = await r.json(), d = (j && j.data) || j || {}, u = d.download_url || d.url || d.file_url || d.downloadUrl;
        if (!u || !/^https?:\/\//.test(u)) throw fail('UPLOAD', 'The upload returned no link', { kind: 'dienst' });
        return u;
    }
    async function wsUploadAll(p, images, signal) {
        var urls = [];
        for (var i = 0; i < images.length && i < 14; i++) urls.push(await wsUpload(p, images[i], signal));
        return urls;
    }
    // Submit once (never repeated: it could be billed twice), then poll. Failed or slow GETs are repeated until the time limit.
    async function wsJob(p, req, model, loras, extra) {
        var auth = { Authorization: 'Bearer ' + P.getKey(p.id) }, jobId = req.jobId || '';
        if (!jobId) {
            var body = wsBody(req, model, loras, extra);
            var res = await fetch(p.baseUrl + '/' + wsPath(model), { method: 'POST', signal: req.signal, headers: Object.assign({ 'Content-Type': 'application/json' }, auth), body: JSON.stringify(body) });
            if (!res.ok) { var he = await httpError(res); he.message = noToken(he.message); throw he; }
            var j = await res.json();
            jobId = j && j.data && j.data.id;
            if (!jobId) throw fail('PREDICTION', noToken(j && j.message) || 'No job id', { kind: 'dienst' });
        }
        var every = req.pollMs || 2000, wait = every, end = Date.now() + (req.timeoutMs || 300000), last = '';
        while (Date.now() < end) {
            await pause(wait, req.signal);
            var got = null;
            try {
                got = await getOnce(p.baseUrl + '/predictions/' + encodeURIComponent(jobId) + '/result', { headers: auth }, req.signal, 30000, async function (r) {
                    if (r.status === 401 || r.status === 403) return { http: await httpError(r) };
                    return r.ok ? { data: (await r.json()).data } : { retry: 'HTTP ' + r.status };
                });
            } catch (e) {
                if (req.signal && req.signal.aborted) throw aborted();
                got = { retry: e.name + ' ' + e.message };
            }
            if (got.http) { got.http.jobId = jobId; throw got.http; }
            if (got.retry) { last = got.retry; wait = Math.min(wait * 2, every * 5); continue; }
            wait = every;
            var d = got.data || {};
            if (d.status === 'completed') return { outputs: d.outputs || [], jobId: jobId };
            if (d.status === 'failed' || d.status === 'cancelled' || d.status === 'timeout' || d.status === 'deleted') {
                throw fail('PREDICTION', noToken(d.error) || 'Job ' + d.status, { kind: d.status === 'timeout' ? 'zeit' : 'dienst', status: d.status, jobId: jobId });
            }
        }
        throw fail('TIMEOUT', 'No result in time' + (last ? ' (' + last + ')' : ''), { kind: 'zeit', jobId: jobId });
    }
    // The answer holds URLs: load them, so that callers store the image like every other one. If that fails, the URL is returned.
    async function wsLoad(url, signal) {
        for (var i = 0; i < 3; i++) {
            try {
                return await getOnce(url, {}, signal, 60000, async function (r) {
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    var mime = (r.headers.get('content-type') || '').split(';')[0];
                    return { data: base64Of(await r.arrayBuffer()), mime: /^image\//.test(mime) ? mime : 'image/jpeg' };
                });
            } catch (e) {
                if (signal && signal.aborted) throw aborted();
                if (i < 2) await pause(1500, signal);
            }
        }
        return { url: url, mime: 'image/jpeg' };
    }
    function wsLoras(req) {
        return (req.loras || []).filter(function (l) { return l && l.path && l.scale !== 0; }).slice(0, 3).map(function (l) {
            var sc = typeof l.scale === 'number' && isFinite(l.scale) ? Math.max(0, Math.min(4, l.scale)) : 1;
            return { path: P.cleanLoraUrl(l.path), scale: sc };
        }).filter(function (l) { return l.scale > 0; });
    }
    async function wsGenerate(p, req) {
        if (!req || (!req.prompt && !req.jobId)) throw fail('BAD_REQUEST', 'A prompt is required');
        var model = req.model || 'moss';
        if (!wsPath(model)) throw fail('BAD_REQUEST', 'Unknown image model: ' + model, { kind: 'modell' });
        if (req.images && req.images.length) {   // template images: only WaveSpeed edit models (moss/flux are text-to-image); the images are uploaded once, the call gets their URLs
            if (WS_MODELS[model]) throw fail('EDIT_UNSUPPORTED', model + ' creates images from text only; choose an edit model (e.g. google/nano-banana-2.1/edit)', { kind: 'modell' });
            if (!req.jobId) req = Object.assign({}, req, { imageUrls: await wsUploadAll(p, req.images, req.signal) });
        }
        var extra = wsExtra(req.extra), loras = wsLoras(req);
        var n = req.jobId ? 1 : Math.max(1, Math.min(4, parseInt(req.n, 10) || 1)), out = [], paid = 0, partial = null;
        for (var i = 0; i < n; i++) {   // one image per job
            try {
                var job = await wsJob(p, req, model, loras, extra);
                paid++;
                for (var k = 0; k < job.outputs.length; k++) out.push(await wsLoad(job.outputs[k], req.signal));
            } catch (e) {
                if (!out.length || e.name === 'AbortError') throw e;
                partial = e; break;   // keep the images already paid for
            }
        }
        if (!out.length) throw fail('NO_IMAGE', 'The model returned no image');
        var price = P.imagePrice(p.id, model, { resolution: req.resolution, n: paid });
        var res = { images: out, cost: price ? price.usd : null, costEstimated: true };
        if (partial) res.partial = partial;
        return res;
    }
    // Request bodies of the image calls (one place each, shared by the call and the preview); the custom JSON (req.extra) is merged last.
    function googleImageBody(req, eingaben) {
        var gc = { responseModalities: ['TEXT', 'IMAGE'] };
        if (req.aspect || req.size) gc.imageConfig = {};
        if (req.aspect) gc.imageConfig.aspectRatio = req.aspect;
        if (req.size) gc.imageConfig.imageSize = req.size;   // 512, 1K, 2K, 4K; nicht jedes Modell beachtet es
        return mergeExtra({ contents: [{ role: 'user', parts: (eingaben || []).map(function (b) { return { inlineData: { mimeType: b.mime, data: b.data } }; }).concat([{ text: req.prompt }]) }], generationConfig: gc }, req.extra);
    }
    // Template images (21.12.2026): OpenRouter /images takes them as input_references [{ type:'image_url', image_url:{ url } }] (https or data URL; the model page lists the maximum, 3 for Nano Banana).
    function routerImageBody(req, n, eingaben) {
        var body = { model: req.model, prompt: req.prompt };
        if (n > 1) body.n = n;
        if (req.aspect) body.aspect_ratio = req.aspect;
        if (eingaben && eingaben.length) body.input_references = eingaben.map(function (b) { return { type: 'image_url', image_url: { url: 'data:' + (b.mime || 'image/png') + ';base64,' + b.data } }; });
        return mergeExtra(body, req.extra);
    }
    function genericImageBody(req, n) { return mergeExtra({ model: req.model, prompt: req.prompt, n: n }, req.extra); }
    // WaveSpeed edit models of the Nano Banana family (paths as in the WaveSpeed documentation, read 22.12.2026); other paths can be typed in the image settings.
    P.wavespeedEditModels = function () {
        return ['google/nano-banana-2.1/edit', 'google/nano-banana-2/edit', 'google/nano-banana-2-lite/edit', 'google/nano-banana-pro/edit', 'google/nano-banana/edit', 'google/gemini-2.5-flash-image/edit'];
    };
    // P.editSupport(id, model) -> 'yes' | 'no' | 'unknown': can this image model take a template image (edit / use as base)? Synchronous, no network.
    //   Google native: yes. OpenRouter: yes for known Nano Banana / editing families, otherwise unknown. WaveSpeed: moss/flux no, a path with edit/i2i/kontext yes, otherwise unknown. Others: no.
    P.editSupport = function (id, model) {
        var io = imageOnly(id), m = String(model || '');
        if (io) return WS_MODELS[m] ? 'no' : /edit|i2i|image-to-image|kontext|reference/i.test(m) ? 'yes' : 'unknown';
        var p = P.get(id); if (!p) return 'no';
        if (googleNativ(p)) return 'yes';
        if (isRouter(p)) return /gemini.*image|nano.?banana|gpt-image|seedream|flux.*kontext|flux\.2|qwen.*image/i.test(m) ? 'yes' : 'unknown';
        return 'no';
    };
    // P.previewGenerate(id, req) -> { url, body } | null: what an image call would send (no key, nothing leaves the device); req as for P.generate, prompt may be a placeholder.
    P.previewGenerate = function (id, req) {
        req = req || {};
        var io = imageOnly(id);
        if (io) {
            var model = req.model || 'moss';
            if (!wsPath(model)) return null;
            return { url: io.baseUrl + '/' + wsPath(model), body: wsBody(Object.assign({}, req, { imageUrls: (Array.isArray(req.images) ? req.images : []).map(function (b, i) { return '<uploaded image ' + (i + 1) + '>'; }) }), model, wsLoras(req), wsExtra(req.extra)) };
        }
        var p = P.get(id); if (!p || !req.model) return null;
        var n = Math.max(1, Math.min(4, parseInt(req.n, 10) || 1)), kurz = (Array.isArray(req.images) ? req.images : []).map(function (b) { return { mime: b.mime, data: '…' }; });   // the preview never holds the image data itself
        if (googleNativ(p)) return { url: googleBasis(p) + '/' + (/^models\//.test(req.model) ? req.model : 'models/' + req.model) + ':generateContent', body: googleImageBody(req, kurz) };
        if (isRouter(p)) return { url: p.baseUrl + '/images', body: routerImageBody(req, n, kurz) };
        return { url: p.baseUrl + '/images/generations', body: genericImageBody(req, n) };
    };
    // P.previewChat(id, req) -> { url, body } | null: the complete request a chat call would send, every parameter and value, no key; req as for P.chat.
    // messages / contents are replaced by a placeholder text (the conversation is not part of the preview).
    P.previewChat = function (id, req) {
        var p = P.get(id); if (!p || !req || !req.model) return null;
        var r = Object.assign({}, req, { messages: [{ role: 'user', content: '…' }] });
        if (req.messages && req.messages[0] && req.messages[0].role === 'system') r.messages = [req.messages[0], r.messages[0]];
        var body, url;
        var nm = /^models\//.test(r.model) ? r.model : 'models/' + r.model;
        if (p.format === 'ollama') { body = ollamaBody(p, r); url = p.baseUrl + '/api/chat'; }
        else if (p.format === 'gemini') { body = geminiBody(p, r); url = p.baseUrl + '/' + nm + ':streamGenerateContent?alt=sse'; }
        else { body = openaiBody(p, r); url = p.baseUrl + '/chat/completions'; }
        return { url: url, body: body };
    };
    function b64Mime(d, fallback) { return (d && (d.media_type || d.mime_type)) || fallback || 'image/png'; }
    P.generate = async function (id, req) {
        var io = imageOnly(id);
        if (io) { guard(io); return wsGenerate(io, req); }
        var p = P.get(id); guard(p);
        if (req && (req.loras || []).some(function (l) { return l && l.path && l.scale !== 0; })) throw fail('LORA_UNSUPPORTED', p.name + ' cannot use a LoRA', { kind: 'modell' });
        if (!req || !req.model || !req.prompt) throw fail('BAD_REQUEST', 'Model and prompt are required');
        var n = Math.max(1, Math.min(4, parseInt(req.n, 10) || 1)), res, j, out = [], cost = null, eingaben = Array.isArray(req.images) ? req.images : [];
        // Bild plus Anweisung (Bearbeiten): bisher nur über die native Google-Schnittstelle; die anderen Wege kennen keinen verlässlichen Bildeingang
        if (eingaben.length && !googleNativ(p) && !isRouter(p)) throw fail('EDIT_UNSUPPORTED', p.name + ' cannot edit images here (only Google AI Studio, OpenRouter and WaveSpeed edit models)', { kind: 'modell' });
        if (googleNativ(p)) {
            if (!P.getKey(p.id)) throw fail('NO_KEY', 'No API key for ' + p.name);
            var name = /^models\//.test(req.model) ? req.model : 'models/' + req.model;
            var gbody = googleImageBody(req, eingaben);
            for (var i = 0; i < n; i++) {   // Google liefert je Aufruf ein Bild: n Aufrufe
                res = await fetch(googleBasis(p) + '/' + name + ':generateContent', { method: 'POST', signal: req.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': P.getKey(p.id) },
                    body: JSON.stringify(gbody) });
                if (!res.ok) throw await httpError(res);
                j = await res.json();
                var parts = ((j.candidates || [])[0] || {}).content; parts = (parts && parts.parts) || [];
                parts.forEach(function (pt) { var d = pt.inlineData || pt.inline_data; if (d && d.data) out.push({ data: d.data, mime: d.mimeType || d.mime_type || 'image/png' }); });
            }
        } else if (isRouter(p)) {
            var body = routerImageBody(req, n, eingaben);
            res = await fetch(p.baseUrl + '/images', { method: 'POST', signal: req.signal, headers: headers(p), body: JSON.stringify(body) });
            if (!res.ok) throw await httpError(res);
            j = await res.json();
            (j.data || []).forEach(function (d) { if (d.b64_json) out.push({ data: d.b64_json, mime: b64Mime(d) }); else if (d.url) out.push({ url: d.url, mime: b64Mime(d) }); });
            if (j.usage && typeof j.usage.cost === 'number') cost = j.usage.cost;
        } else {
            var b2 = genericImageBody(req, n);
            res = await fetch(p.baseUrl + '/images/generations', { method: 'POST', signal: req.signal, headers: headers(p), body: JSON.stringify(b2) });
            if (!res.ok) throw await httpError(res);
            j = await res.json();
            (j.data || []).forEach(function (d) { if (d.b64_json) out.push({ data: d.b64_json, mime: b64Mime(d) }); else if (d.url) out.push({ url: d.url, mime: b64Mime(d) }); });
        }
        if (!out.length) throw fail('NO_IMAGE', 'The model returned no image');
        return { images: out, cost: cost };
    };

    // P.sound(id, req) -> { audio: { data (Base64), mime }, text, cost: null }: Klang oder Musik aus einer Beschreibung (Funktionsplatz music.make, heinzPAD).
    //   req: { model, prompt, wav?: bool (nur lyria-3.5), images?: [{ mime, data }] (bis 10, Base64), signal }. Weg: Googles Interactions-API (POST /v1beta/interactions, belegt 01.12.2026,
    //   docs ai.google.dev/gemini-api/docs/music-generation). Die Dauer steuert das Modell nicht: Clip immer 30 s, lyria-3.5 „einige Minuten“ über den Prompt; Zuschnitt macht der Aufrufer.
    //   Andere Engines: SOUND_UNSUPPORTED (der Platz ist anbieterneutral beschrieben, weitere Wege kommen mit eigenem Anbieter).
    P.sound = async function (id, req) {
        var p = P.get(id); guard(p);
        if (!req || !req.model || !req.prompt) throw fail('BAD_REQUEST', 'Model and prompt are required');
        if (!googleNativ(p)) throw fail('SOUND_UNSUPPORTED', p.name + ' cannot make sounds here (only Google AI Studio)');
        if (!P.getKey(p.id)) throw fail('NO_KEY', 'No API key for ' + p.name);
        var bilder = Array.isArray(req.images) ? req.images.slice(0, 10) : [];
        var input = bilder.length ? bilder.map(function (b) { return { type: 'image', mime_type: b.mime, data: b.data }; }).concat([{ type: 'text', text: req.prompt }]) : req.prompt;
        var body = { model: String(req.model).replace(/^models\//, ''), input: input };
        if (req.wav) body.response_format = { type: 'audio', mime_type: 'audio/wav' };   // Wortlaut des WAV-Werts in der Doku nicht genannt: bei Fehler ohne wav wiederholen (Aufrufer)
        var res = await fetch(googleBasis(p) + '/interactions', { method: 'POST', signal: req.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': P.getKey(p.id) }, body: JSON.stringify(body) });
        if (!res.ok) throw await httpError(res);
        var j = await res.json(), audio = null, text = '';
        (j.steps || []).forEach(function (st) {
            if (!st || st.type !== 'model_output') return;
            (st.content || []).forEach(function (c) {
                if (c.type === 'audio' && c.data && !audio) audio = { data: c.data, mime: c.mime_type || c.mimeType || (req.wav ? 'audio/wav' : 'audio/mpeg') };
                else if (c.type === 'text' && c.text) text += (text ? '\n' : '') + c.text;
            });
        });
        if (!audio) throw fail('NO_AUDIO', 'The model returned no audio');
        return { audio: audio, text: text, cost: null };
    };

    // ---------- Sprechen (Funktionsplatz tts, AUFTRAG_Sprache.md). Verbraucher wählen eine Stimme, nie einen Dienst. ----------
    //   P.voices() -> Promise<[{ id, name, lang, service, local, own }]>   id: 'browser:<voiceURI>' oder 'own:<id>' (eigene Stimme, lib/shared/stimmen.js)
    //   P.speak(voiceId|null, text, { lang, rate, signal }) -> Promise<{ service, voice, stopped }>   erfüllt, wenn zu Ende gesprochen ist
    //   P.stopSpeaking(), P.defaultVoice(), P.setDefaultVoice(id|''), P.speechRate(), P.setSpeechRate(n)
    //   Eigene Stimmen (Adapter OpenRouter, lib/shared/tts.js): opts { model, withText, seconds, onAudio, timeoutMs (Vorgabe 90 s, dann TIMEOUT) }. Nur mit „Online erlauben“ und Schlüssel; vor dem ersten Senden je
    //   Sitzung CONFIRM_NEEDED (der Aufrufer zeigt den Kostenhinweis und ruft P.confirmSpeechCost()). Gespeicherte Ergebnisse laufen ohne Netz. Ausgabe immer als „KI-Stimme“ kennzeichnen.
    //   Scheitert die eigene Standardstimme bei speak(null), spricht der Browser (Antwort mit `fallback`: Fehlercode). Google ist zurückgestellt (TTS_UNSUPPORTED).
    //   Mauer: Browser-Stimmen mit localService=false schicken den Text ins Netz und sind ohne „Online erlauben“ gesperrt.
    var speakRun = 0;
    var synth = function () { return window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null; };
    var short = function (l) { return String(l || '').slice(0, 2).toLowerCase(); };
    function browserVoices() {
        var s = synth(); if (!s) return Promise.resolve([]);
        var now = s.getVoices() || [];
        if (now.length) return Promise.resolve(now);
        return new Promise(function (ok) {                      // Android füllt die Liste erst nach dem Ereignis voiceschanged
            var done = function () { clearTimeout(t); if (s.removeEventListener) s.removeEventListener('voiceschanged', done); ok(s.getVoices() || []); };
            var t = setTimeout(done, 1500);
            if (s.addEventListener) s.addEventListener('voiceschanged', done);
        });
    }
    P.defaultVoice = function () { return lsGet('heinz_stimmen_standard', '') || ''; };
    P.setDefaultVoice = function (id) { lsSet('heinz_stimmen_standard', String(id || '')); };
    P.speechRate = function () { var r = +lsGet('heinz_stimmen_tempo', 1); return r >= 0.5 && r <= 2 ? r : 1; };
    P.setSpeechRate = function (r) { lsSet('heinz_stimmen_tempo', Math.min(2, Math.max(0.5, +r || 1))); };
    P.voices = async function () {
        var out = (await browserVoices()).map(function (v) { return { id: 'browser:' + v.voiceURI, name: v.name, lang: String(v.lang || '').replace('_', '-'), service: 'browser', local: v.localService !== false, own: false }; });
        try {
            var m = await import('./shared/stimmen.js');
            (await m.HeinzStimmen.liste()).forEach(function (v) { out.push({ id: 'own:' + v.id, name: v.name, lang: v.sprache || '', service: v.dienst, local: false, own: true }); });
        } catch (e) { /* ohne IndexedDB gibt es nur die Browser-Stimmen */ }
        return out;
    };
    //   Lange Texte werden satzweise in Abschnitte (höchstens 1500 Zeichen) geteilt; der nächste wird schon während der Wiedergabe geholt. P.prepareSpeech(voiceId|null, text, opts)
    //   holt einen Abschnitt vorab (docHeinz). P.stopSpeaking() bricht Wiedergabe und laufende Anfragen ab.
    var ownAudio = null, holt = {};                             // holt: laufende Anfragen je Schlüssel, damit Vorholen und Sprechen nicht doppelt senden
    var halt = function () {                                    // Wiedergabe beenden, Anfragen weiterlaufen lassen
        speakRun++; var s = synth(); if (s) s.cancel();
        if (ownAudio) { ownAudio.stop(); ownAudio = null; }
    };
    P.stopSpeaking = function () { halt(); Object.keys(holt).forEach(function (k) { holt[k].ac.abort(); }); holt = {}; };
    P.speechModel = function () { return lsGet('heinz_tts_modell', '') || 'fish-audio/s2.1-pro'; };
    P.setSpeechModel = function (m) { lsSet('heinz_tts_modell', String(m || '')); };
    P.speechZdr = function () { return lsGet('heinz_tts_zdr', false) === true; };
    P.setSpeechZdr = function (b) { lsSet('heinz_tts_zdr', !!b); };
    P.speechCostConfirmed = function () { try { return sessionStorage.getItem('heinz_tts_ok') === '1'; } catch (e) { return false; } };
    P.confirmSpeechCost = function () { try { sessionStorage.setItem('heinz_tts_ok', '1'); } catch (e) { /* dann fragt es wieder */ } };
    async function ownVoice(id) {
        var st = await import('./shared/stimmen.js');
        var v = await st.HeinzStimmen.holen(id.slice(4));
        if (!v) throw fail('VOICE_MISSING', 'This voice is not on this device');
        if (v.dienst !== 'openrouter') throw fail('TTS_UNSUPPORTED', 'This voice cannot speak yet');
        return v;
    }
    function ownParts(text) {                                   // Abschnitte an Satzgrenzen; ein überlanger Satz wird am Leerzeichen geteilt
        var out = [], cur = '';
        (text.match(/[^.!?…\n]+[.!?…\n]*\s*|[.!?…\n]+/g) || []).forEach(function (t) {
            while (t.length > 1500) { var cut = t.lastIndexOf(' ', 1500); if (cut < 1) cut = 1500; if (cur) { out.push(cur); cur = ''; } out.push(t.slice(0, cut)); t = t.slice(cut); }
            if (cur.length + t.length > 1500) { out.push(cur); cur = ''; }
            cur += t;
        });
        out.push(cur);
        return out.map(function (x) { return x.trim(); }).filter(function (x) { return /[\p{L}\p{N}]/u.test(x); });
    }
    // Ein Abschnitt: aus dem Speicher oder vom Dienst -> { blob, cached }
    async function ownBlob(v, text, opts) {
        var tts = await import('./shared/tts.js');
        var model = opts.model || P.speechModel(), zdr = P.speechZdr();
        var a = { text: text, stimme: v, modell: model, clips: v.clips, mitText: opts.withText !== false, sekunden: opts.seconds || 0 };
        var key = await tts.schluessel(Object.assign({}, a, { clips: a.clips.length + (zdr ? 'z' : '') }));
        var blob = await tts.gemerkt(key);
        if (blob) return { blob: blob, cached: true };
        if (!holt[key]) {
            var p = P.get('openrouter'); guard(p);
            if (!P.speechCostConfirmed()) throw fail('CONFIRM_NEEDED', 'Confirm the cost notice first', { model: model, chars: text.length, usd: tts.schaetze(model, text.length) });
            var ac = new AbortController(), job = holt[key] = { ac: ac };
            job.promise = (async function () {
                var spaet = false, uhr = setTimeout(function () { spaet = true; ac.abort(); }, opts.timeoutMs || 90000);
                try {
                    var b = await tts.anfrage(Object.assign(a, { basis: p.baseUrl, key: P.getKey('openrouter'), zdr: zdr, signal: ac.signal }));
                    await tts.merke(key, b, v.id);
                    return b;
                } catch (e) { if (spaet) throw fail('TIMEOUT', 'No answer from the service'); throw e; }
                finally { clearTimeout(uhr); if (holt[key] === job) delete holt[key]; }
            })();
            job.promise.catch(function () { /* der Wartende meldet den Fehler; beim Vorholen fragt das Sprechen neu */ });
        }
        return { blob: await holt[key].promise, cached: false };
    }
    function playBlob(blob, opts, info, stopped) {
        var url = URL.createObjectURL(blob), el = new Audio(url);
        el.playbackRate = +opts.rate || P.speechRate();
        return new Promise(function (ok, no) {
            ownAudio = { stop: function () { el.pause(); ok(); } };
            el.onended = function () { ok(); };
            el.onerror = function () { no(fail('TTS_FAILED', 'The audio cannot be played')); };
            if (opts.onAudio) opts.onAudio(info);
            if (stopped()) return;                                  // onAudio hat angehalten: gar nicht erst abspielen
            el.play().catch(function (e) { if (stopped()) ok(); else no(fail('TTS_FAILED', 'Playback failed: ' + e.name)); });
        }).finally(function () { URL.revokeObjectURL(url); });
    }
    async function speakOwn(id, text, opts) {
        var v = await ownVoice(id), parts = ownParts(String(text || ''));
        if (!parts.length) throw fail('EMPTY_TEXT', 'Nothing to say');
        halt();
        var run = speakRun;
        var stopped = function () { return run !== speakRun; };
        var abort = function () { if (!stopped()) P.stopSpeaking(); };
        if (opts.signal) { if (opts.signal.aborted) abort(); else opts.signal.addEventListener('abort', abort, { once: true }); }
        var out = { service: 'openrouter', voice: id, model: opts.model || P.speechModel(), cached: true, ai: true };
        try {
            for (var i = 0; i < parts.length && !stopped(); i++) {
                var got;
                try { got = await ownBlob(v, parts[i], opts); }
                catch (e) { if (stopped()) break; throw e; }
                if (stopped()) break;
                if (!got.cached) out.cached = false;
                if (parts[i + 1]) ownBlob(v, parts[i + 1], opts).catch(function () { /* kommt beim nächsten Durchlauf */ });
                await playBlob(got.blob, opts, { cached: got.cached }, stopped);
            }
            return Object.assign(out, { stopped: stopped() });
        } finally { if (opts.signal) opts.signal.removeEventListener('abort', abort); }
    }
    P.prepareSpeech = async function (voiceId, text, opts) {
        var id = voiceId || P.defaultVoice(), part = ownParts(String(text || ''))[0];
        if (id.indexOf('own:') !== 0 || !part) return false;
        try { await ownBlob(await ownVoice(id), part, opts || {}); return true; } catch (e) { return false; }
    };
    //   P.synthesize(voiceId, text, { model, withText, seconds, signal, timeoutMs, overLimit }) -> Promise<Blob>   ein Abschnitt (höchstens 2000 Zeichen) als Ton,
    //   ohne Wiedergabe und ohne den Zwischenspeicher `heinz_tts`: wer das aufruft, speichert selbst (Hörspiel). overLimit: der Nutzer hat bestätigt, über die Tagesgrenze zu gehen.
    P.synthesize = async function (voiceId, text, opts) {
        opts = opts || {};
        var tts = await import('./shared/tts.js'), v = await ownVoice(voiceId);
        var p = P.get('openrouter'), model = opts.model || P.speechModel(); guard(p);
        if (!P.speechCostConfirmed()) throw fail('CONFIRM_NEEDED', 'Confirm the cost notice first', { model: model, chars: text.length, usd: tts.schaetze(model, text.length) });
        var ac = new AbortController(), spaet = false, ab = function () { ac.abort(); };
        if (opts.signal) { if (opts.signal.aborted) ab(); else opts.signal.addEventListener('abort', ab, { once: true }); }
        var uhr = setTimeout(function () { spaet = true; ac.abort(); }, opts.timeoutMs || 90000);
        try {
            return await tts.anfrage({ basis: p.baseUrl, key: P.getKey('openrouter'), modell: model, text: text, clips: v.clips, mitText: opts.withText !== false,
                sekunden: opts.seconds || 0, zdr: P.speechZdr(), ueberGrenze: !!opts.overLimit, signal: ac.signal });
        } catch (e) { if (spaet) throw fail('TIMEOUT', 'No answer from the service'); throw e; }
        finally { clearTimeout(uhr); if (opts.signal) opts.signal.removeEventListener('abort', ab); }
    };
    function chunks(text) {                                     // lange Äußerungen brechen auf Android ab: satzweise, höchstens 200 Zeichen
        var out = [], cur = '';
        (text.match(/[^.!?…\n]+[.!?…]*\s*|[.!?…\n]+/g) || []).forEach(function (t) {
            while (t.length > 200) { var cut = t.lastIndexOf(' ', 200); if (cut < 1) cut = 200; if (cur) { out.push(cur); cur = ''; } out.push(t.slice(0, cut)); t = t.slice(cut); }
            if (cur.length + t.length > 200) { out.push(cur); cur = ''; }
            cur += t;
        });
        out.push(cur);
        return out.map(function (x) { return x.trim(); }).filter(function (x) { return /[\p{L}\p{N}]/u.test(x); });
    }
    P.speak = async function (voiceId, text, opts) {
        opts = opts || {};
        var s = synth(), parts = chunks(String(text || ''));
        if (!parts.length) throw fail('EMPTY_TEXT', 'Nothing to say');
        var explicit = !!voiceId, id = voiceId || P.defaultVoice(), fallback = '';
        if (id.indexOf('own:') === 0) {
            if (explicit) return speakOwn(id, text, opts);
            try { return await speakOwn(id, text, opts); }
            catch (e) { if (e.code === 'CONFIRM_NEEDED') throw e; fallback = e.code || 'TTS_FAILED'; }   // Browser-Stimme als Rückfall
        }
        if (!s) throw fail('NO_TTS', 'This browser has no speech output');
        halt();
        var run = speakRun;
        var all = await browserVoices();
        var lang = short(opts.lang || (window.Heinz && window.Heinz.lang) || 'en');
        var v = all.filter(function (x) { return 'browser:' + x.voiceURI === id; })[0];
        if (explicit && !v) throw fail('VOICE_MISSING', 'This voice is not on this device');
        if (v && !explicit && (short(v.lang) !== lang && opts.lang || v.localService === false && !P.onlineAllowed())) v = null;   // Standardstimme passt nicht: selbst wählen
        if (!v && all.length) {
            var fit = all.filter(function (x) { return short(x.lang) === lang && (x.localService !== false || P.onlineAllowed()); });
            v = fit.filter(function (x) { return x.localService !== false; })[0] || fit[0];
            if (!v) throw fail('NO_LOCAL_VOICE', 'No offline voice for this language');
        }
        if (v && v.localService === false && !P.onlineAllowed()) throw fail('ONLINE_BLOCKED', 'Online is switched off');
        var rate = +opts.rate || P.speechRate();
        var stopped = function () { return run !== speakRun; };
        var abort = function () { if (!stopped()) P.stopSpeaking(); };
        if (opts.signal) { if (opts.signal.aborted) abort(); else opts.signal.addEventListener('abort', abort, { once: true }); }
        try {
            for (var i = 0; i < parts.length && !stopped(); i++) {
                await new Promise(function (ok, no) {
                    var u = new window.SpeechSynthesisUtterance(parts[i]);
                    u.lang = v ? v.lang : lang; if (v) u.voice = v; u.rate = rate;
                    var wd = setTimeout(function () { s.cancel(); ok(); }, 4000 + parts[i].length * 180 / rate);   // hängende Ausgabe nicht ewig abwarten
                    u.onend = function () { clearTimeout(wd); ok(); };
                    u.onerror = function (e) { clearTimeout(wd); if (stopped() || /interrupted|canceled/.test(e && e.error)) ok(); else no(fail('TTS_FAILED', 'Speech output failed: ' + ((e && e.error) || '?'))); };
                    s.speak(u);
                });
            }
        } finally { if (opts.signal) opts.signal.removeEventListener('abort', abort); }
        var res = { service: 'browser', voice: v ? 'browser:' + v.voiceURI : '', stopped: stopped() };
        if (fallback) res.fallback = fallback;
        return res;
    };

    // ---------- Google AI Studio: native model list (GET /v1beta/models, key in the header, never in the URL) ----------
    var GOOGLE_HOST = 'generativelanguage.googleapis.com';
    var meta = {};
    P.lastExchange = null;                    // last request body and raw usage of an OpenAI-style chat (no key), for the test export
    P.modelNote = null;                       // { native: 'failed', message } when the native list could not be read; the compatible list is shown instead
    P.modelMeta = function (id) { return meta[id] || null; };
    async function googleNativeModels(p, signal) {
        var all = [], token = '', pages = 0;
        do {
            var url = 'https://' + GOOGLE_HOST + '/v1beta/models?pageSize=1000' + (token ? '&pageToken=' + encodeURIComponent(token) : '');
            var r = await fetch(url, { signal: signal, headers: { 'x-goog-api-key': P.getKey(p.id) } });
            if (!r.ok) throw await httpError(r);
            var d = await r.json();
            all = all.concat(d.models || []);
            token = d.nextPageToken || '';
        } while (token && ++pages < 10);
        meta = {};
        var out = all.filter(function (m) { return m && m.name && (!m.supportedGenerationMethods || m.supportedGenerationMethods.indexOf('generateContent') >= 0); });
        out.forEach(function (m) {
            meta[m.name] = { displayName: m.displayName || '', inputTokenLimit: m.inputTokenLimit || 0, outputTokenLimit: m.outputTokenLimit || 0,
                thinking: m.thinking === undefined ? null : !!m.thinking, topK: m.topK === undefined ? null : m.topK, maxTemperature: m.maxTemperature === undefined ? null : m.maxTemperature };
        });
        P.modelNote = null;
        return out.map(function (m) { return m.name; }).sort(function (a, b) { return b.localeCompare(a, 'en', { numeric: true }); });
    }

    // Only local engines are pinged (the traffic light must never contact an online service by itself).
    P.ping = async function (id) {
        var p = P.get(id);
        if (!p || !p.local) return false;
        try { await P.models(id); return true; } catch (e) { return false; }
    };
    P.loaded = async function (id) {
        var p = P.get(id); guard(p);
        if (p.format !== 'ollama') return [];
        var r = await fetch(p.baseUrl + '/api/ps');
        var d = await r.json();
        return (d.models || []).map(function (m) { return m.name; });
    };
    // ---------- shared Ollama runtime (one rule for the dashboard, the chat and every later tool) ----------
    // Threads and context decide whether Ollama keeps a loaded model or reloads it, and how fast it answers on the phone.
    // The values are kept in heinz_settings (threads per model name, params.ctx) and maintained on the dashboard page.
    P.KEEP_ALIVE = '30m';
    P.DEFAULT_THREADS = 2;
    P.DEFAULT_CTX = 8192;
    function savedSettings() { try { return JSON.parse(localStorage.getItem('heinz_settings')) || {}; } catch (e) { return {}; } }
    // One-time clean-up (24.11.2026): saved thread counts above 4 come from the old default and make a small model start with 8 threads.
    // They are dropped once (back to DEFAULT_THREADS); flag threadsFixed keeps a later deliberate choice of 8 untouched.
    (function () {
        try {
            var s = JSON.parse(localStorage.getItem('heinz_settings')); if (!s || s.threadsFixed) return;
            if (s.threads) Object.keys(s.threads).forEach(function (k) { if (s.threads[k] > 4 || s.threads[k] === 0) delete s.threads[k]; });
            s.threadsFixed = 1; localStorage.setItem('heinz_settings', JSON.stringify(s));
        } catch (e) {}
    })();
    P.threadsFor = function (model, settings) {
        var s = settings || savedSettings(), v = s.threads && s.threads[model];
        return (typeof v === 'number' && v >= 0 && v <= 8) ? v : P.DEFAULT_THREADS;
    };
    // cfgRt = {ctx, threads} of a configuration: the Chat passes the runtime of its own configuration (see chatRuntime), the dashboard its working values.
    P.runtime = function (id, model, settings, cfgRt) {
        var p = P.get(id), r = { options: {}, keepAlive: undefined };
        if (!p || p.format !== 'ollama') return r;
        var s = settings || savedSettings(), n = P.threadsFor(model, s);
        if (cfgRt && typeof cfgRt.threads === 'number' && cfgRt.threads >= 0 && cfgRt.threads <= 8) n = cfgRt.threads;
        if (n > 0) r.options.num_thread = n;   // 0 = Ollama default: send nothing
        // Kontext und Threads sind Laufzeit und gehören zu Modell und Gerät: sie werden immer gesendet, auch bei Nativ (Herstellerwerte betreffen nur den Ton).
        var c = cfgRt && cfgRt.ctx > 0 ? cfgRt.ctx : (s.params && s.params.ctx); r.options.num_ctx = (typeof c === 'number' && c > 0) ? c : P.DEFAULT_CTX;
        r.keepAlive = P.KEEP_ALIVE;
        return r;
    };
    // Loads the model into memory before the first question (one token, answer is thrown away), with exactly the runtime() values,
    // so the first real request finds a model that is ready and does not trigger a reload.
    // Model management, Ollama only. pull: Ollama downloads from its registry, so this needs "Allow online" (error kind "aus" otherwise).
    // onProgress({ status, total, completed }) per line of the stream; resolves when the status is "success". remove: deletes the model.
    P.pull = async function (id, name, opts) {
        opts = opts || {};
        try {
            var p = P.get(id); guard(p);
            if (p.format !== 'ollama') throw fail('UNSUPPORTED', 'Only Ollama can load models here', { kind: 'modell' });
            if (!P.onlineAllowed()) throw fail('ONLINE_BLOCKED', 'Loading a model downloads it from the internet: switch on "Allow online"', { kind: 'aus' });
            var res = await fetch(p.baseUrl + '/api/pull', { method: 'POST', signal: opts.signal, headers: headers(p), body: JSON.stringify({ model: name, stream: true }) });
            if (!res.ok) throw await httpError(res);
            var reader = res.body.getReader(), dec = new TextDecoder(), buf = '', done = false;
            function line(l) {
                l = l.trim(); if (!l) return;
                var j = JSON.parse(l);
                if (j.error) throw fail('ENGINE', j.error);
                if (j.status === 'success') done = true;
                if (opts.onProgress) opts.onProgress({ status: j.status || '', total: j.total || 0, completed: j.completed || 0 });
            }
            while (true) {
                var c = await reader.read(); if (c.done) break;
                buf += dec.decode(c.value, { stream: true });
                var i; while ((i = buf.indexOf('\n')) >= 0) { line(buf.slice(0, i)); buf = buf.slice(i + 1); }
            }
            line(buf);
            if (!done) throw fail('ENGINE', 'The download ended without "success"', { kind: 'dienst' });
            return true;
        } catch (e) { if (e && typeof e === 'object' && !e.kind) { var kd = kindOf(e, null); if (kd) e.kind = kd; } throw e; }
    };
    P.remove = async function (id, name) {
        try {
            var p = P.get(id); guard(p);
            if (p.format !== 'ollama') throw fail('UNSUPPORTED', 'Only Ollama can delete models here', { kind: 'modell' });
            var res = await fetch(p.baseUrl + '/api/delete', { method: 'DELETE', headers: headers(p), body: JSON.stringify({ model: name }) });
            if (!res.ok) throw await httpError(res);
            return true;
        } catch (e) { if (e && typeof e === 'object' && !e.kind) { var kd = kindOf(e, null); if (kd) e.kind = kd; } throw e; }
    };
    P.preload = async function (id, model, signal, cfgRt) {
        var p = P.get(id);
        if (!p || p.format !== 'ollama' || !model) return false;
        await P.prepare(id, model);
        if (signal && signal.aborted) return false;
        var rt = P.runtime(id, model, null, cfgRt), o = {};
        Object.keys(rt.options).forEach(function (k) { o[k] = rt.options[k]; });
        o.num_predict = 1;
        if (await P.loadedWith(id, model, o)) return true;   // nothing to load: the preload would only overwrite Ollama's prompt cache
        await P.chat(id, { model: model, messages: [{ role: 'user', content: '.' }], stream: false, options: o, keepAlive: rt.keepAlive, signal: signal });
        return true;
    };
    // True when the model is in memory and the last request of any page used the same load options (threads, context):
    // a preload would then load nothing, but it would replace the text Ollama has cached for the running chat (the next answer
    // would have to read the whole history again).
    P.loadedWith = async function (id, model, options) {
        try {
            if ((await P.loaded(id)).indexOf(model) < 0) return false;
            var lr = P.lastRequests(), o = options || {};
            var same = function (x) { return !!x && x.model === model && (x.threads === null ? 0 : x.threads) === (o.num_thread || 0) && (x.ctx === null ? 0 : x.ctx) === (o.num_ctx || 0); };
            return same(lr.bench) || same(lr.chat);
        } catch (e) { return false; }
    };

    // ---------- shared connection status (one meaning of the ring colours for the dashboard, the chat and every later tool) ----------
    // code names the i18n key every page defines for its tooltip (key); online engines are never asked: nothing leaves the device by itself.
    //   red:    cloudOff (Allow online is off) | cloudNoKey | offline (local engine not reachable)
    //   yellow: handshake (online engine configured, model list not yet read; only when the page passes handshake: false)
    //   orange: asleep (Ollama reachable, the chosen model is not in memory)
    //   blue:   cloudReady | engineUp | loaded (Ollama model is in memory)
    var STATUS_KEY = { cloudOff: 'stCloudOff', cloudNoKey: 'stCloudNoKey', handshake: 'stHandshake', cloudReady: 'stCloudReady', engineUp: 'stEngineUp', offline: 'stOffline', asleep: 'stOnline', loaded: 'stDefault' };
    var STATUS_COLOR = { cloudOff: 'red', cloudNoKey: 'red', offline: 'red', handshake: 'yellow', asleep: 'orange', cloudReady: 'blue', engineUp: 'blue', loaded: 'blue' };
    function statusOf(code, names) { return { code: code, color: STATUS_COLOR[code], key: STATUS_KEY[code], names: names || [] }; }
    P.status = async function (id, model, opts) {
        var p = P.get(id); opts = opts || {};
        if (!p) return statusOf('offline');
        if (!p.local) {
            if (!P.onlineAllowed()) return statusOf('cloudOff');
            if (p.needsKey && !P.getKey(id)) return statusOf('cloudNoKey');
            return statusOf(opts.handshake === false ? 'handshake' : 'cloudReady');
        }
        if (p.format !== 'ollama') { var up = false; try { up = await P.ping(id); } catch (e) { up = false; } return statusOf(up ? 'engineUp' : 'offline'); }
        try {
            var names = await P.loaded(id);
            return statusOf(names.some(function (n) { return n.indexOf(model) === 0; }) ? 'loaded' : 'asleep', names);
        } catch (e) { return statusOf('offline'); }
    };
    // Only the chosen model stays in memory: several models held with a long keep_alive compete for the phone's RAM and slow each other down.
    P.prepare = async function (id, model) {
        var p = P.get(id);
        if (!p || p.format !== 'ollama') return;
        try {
            var others = (await P.loaded(id)).filter(function (n) { return n !== model; });
            await Promise.all(others.map(function (n) { return P.unload(id, n); }));
        } catch (e) { /* engine not reachable: nothing to release */ }
    };
    // Values the model itself brings (Ollama: Modelfile parameters, else Ollama's own defaults)
    P.show = async function (id, model) {
        var p = P.get(id); guard(p);
        if (p.format !== 'ollama') return null;
        var r = await fetch(p.baseUrl + '/api/show', { method: 'POST', headers: headers(p), body: JSON.stringify({ model: model }) });
        if (!r.ok) return null;
        var d = await r.json(), o = { temp: 0.8, topp: 0.9, topk: 40, ctx: 4096 };
        String(d.parameters || '').split('\n').forEach(function (l) {
            var m = l.trim().match(/^(\w+)\s+(-?[\d.]+)/); if (!m) return;
            var v = parseFloat(m[2]);
            if (m[1] === 'temperature') o.temp = v; else if (m[1] === 'top_p') o.topp = v; else if (m[1] === 'top_k') o.topk = Math.round(v); else if (m[1] === 'num_ctx') o.ctx = Math.round(v);
        });
        return o;
    };
    P.unload = async function (id, model) {
        var p = P.get(id); guard(p);
        if (p.format !== 'ollama') return;
        await fetch(p.baseUrl + '/api/generate', { method: 'POST', headers: headers(p), body: JSON.stringify({ model: model, keep_alive: 0 }) });
    };

    // ---------- embeddings (function slot embed.local; Strang Embedding, docs/EMBEDDING_PHASE0.md) ----------
    // An embedding model is no chat model: it never appears in P.models() and is chosen apart (heinz_embed_model = { provider, model }).
    // Vectors and the question must come from the SAME model, so private sources are only embedded by a local engine (an online engine still needs "Allow online" via guard()).
    //   P.embedModel() -> { provider, model }       P.setEmbedModel(provider, model)
    //   P.embedModels(id, signal) -> [names]         the embedding models an engine offers (Ollama: /api/tags, OpenAI-style such as LiteRT-LM: /v1/models, names containing "embed"; Gemini: none)
    //   P.embed(id, { model, input: [texts] | text, dimensions?, keepAlive?, release?, timeoutMs?, signal }) -> { vectors: [[number]], dim, model, ms }
    //     Ollama: POST /api/embed (input list, truncate true). OpenAI-style engines (LiteRT-LM /v1/embeddings): POST <base>/embeddings.
    //     Only one model stays in memory (docs/LOKALE_MODELLE.md rule 3): before a call, other loaded Ollama models are released unless req.release === false.
    //     After a long build the caller can free the memory with P.unload(id, model). Errors carry e.kind like every call (modell = model not installed or none chosen).
    P.EMBED_KEEP_ALIVE = '5m';
    P.EMBED_TIMEOUT_MS = 120000;     // the first call of a cold model loads it (seconds to minutes on the phone)
    P.embedModel = function () { var m = lsGet('heinz_embed_model', null); return (m && m.provider) ? { provider: m.provider, model: m.model || '' } : { provider: 'ollama', model: '' }; };
    P.setEmbedModel = function (provider, model) { lsSet('heinz_embed_model', { provider: provider, model: model || '' }); };
    P.embedModels = async function (id, signal) {
        var p = P.get(id); guard(p);
        if (p.format === 'ollama') {
            var r = await fetch(p.baseUrl + '/api/tags', { signal: signal });
            if (!r.ok) throw await httpError(r);
            var d = await r.json();
            return (d.models || []).map(function (m) { return m.name; }).filter(function (n) { return /embed/i.test(n); });
        }
        if (p.format !== 'openai') return [];
        var r2 = await fetch(p.baseUrl + '/models', { signal: signal, headers: headers(p) });   // LiteRT-LM and other OpenAI-style engines: GET /v1/models
        if (!r2.ok) throw await httpError(r2);
        var d2 = await r2.json();
        return (d2.data || []).map(function (m) { return m.id || m.name; }).filter(function (n) { return n && /embed/i.test(n); });
    };
    P.embed = async function (id, req) {
        var p = P.get(id);
        try { guard(p); } catch (eg) { if (!eg.kind) { var kg = kindOf(eg, req); if (kg) eg.kind = kg; } throw eg; }
        req = req || {};
        var texts = Array.isArray(req.input) ? req.input : (req.input == null ? [] : [req.input]);
        texts = texts.map(function (t) { return String(t); });
        if (!req.model) { var e0 = fail('NO_MODEL', 'No embedding model chosen'); e0.kind = 'modell'; throw e0; }
        if (!texts.length) throw fail('BAD_REQUEST', 'Input is empty');
        if (p.format === 'gemini') throw fail('EMBED_UNSUPPORTED', p.name + ' cannot embed here');
        var ctl = new AbortController(), t0 = Date.now(), timedOut = false;
        var timer = setTimeout(function () { timedOut = true; ctl.abort(); }, req.timeoutMs || P.EMBED_TIMEOUT_MS);
        if (req.signal) { if (req.signal.aborted) ctl.abort(); else req.signal.addEventListener('abort', function () { ctl.abort(); }, { once: true }); }
        try {
            var vectors, d;
            if (p.format === 'ollama') {
                if (req.release !== false) {
                    try {
                        var others = (await P.loaded(id)).filter(function (n) { return n !== req.model && n.split(':')[0] !== String(req.model).split(':')[0]; });
                        await Promise.all(others.map(function (n) { return P.unload(id, n); }));
                    } catch (e1) { /* engine not reachable or nothing loaded: the call below reports the real problem */ }
                }
                var body = { model: req.model, input: texts, truncate: true, keep_alive: req.keepAlive || P.EMBED_KEEP_ALIVE };
                if (req.dimensions) body.dimensions = req.dimensions;
                var res = await fetch(p.baseUrl + '/api/embed', { method: 'POST', signal: ctl.signal, headers: headers(p), body: JSON.stringify(body) });
                if (!res.ok) throw await httpError(res);
                d = await res.json();
                vectors = d.embeddings;
            } else {
                // LiteRT-LM: only single texts are verified on the phone (02.12.2026), so one request per text; other OpenAI-style engines get the list.
                var parts = p.id === 'litert' ? texts.map(function (t) { return [t]; }) : [texts];
                vectors = [];
                for (var pi = 0; pi < parts.length; pi++) {
                    var body2 = { model: req.model, input: p.id === 'litert' ? parts[pi][0] : parts[pi] };
                    if (req.dimensions) body2.dimensions = req.dimensions;
                    var res2 = await fetch(p.baseUrl + '/embeddings', { method: 'POST', signal: ctl.signal, headers: headers(p), body: JSON.stringify(body2) });
                    if (!res2.ok) throw await httpError(res2);
                    d = await res2.json();
                    vectors = vectors.concat((d.data || []).slice().sort(function (a, b) { return (a.index || 0) - (b.index || 0); }).map(function (x) { return x.embedding; }));
                }
            }
            if (!Array.isArray(vectors) || vectors.length !== texts.length || !Array.isArray(vectors[0]) || !vectors[0].length) {
                throw fail('EMBED_BAD', 'The engine returned no usable vectors', { kind: 'format' });
            }
            return { vectors: vectors, dim: vectors[0].length, model: req.model, ms: Date.now() - t0 };
        } catch (e) {
            if (timedOut) { var et = fail('TIMEOUT', 'Embedding took too long', { kind: 'zeit' }); throw et; }
            if (e && !e.kind) { var k = kindOf(e, req); if (k) e.kind = k; }
            throw e;
        } finally { clearTimeout(timer); }
    };

    // ---------- configurations (named, shared by dashboard, hub page "Configurations" and Chat) ----------
    // A configuration = model + engine + person + prompt + tone (+ a snapshot of the runtime). Stored as a list in heinz_configs (no maximum);
    // one of them can be assigned to the Chat (heinz_chat_config = its id). The assigned one decides model, prompt and tone of the chat
    // for its model; the runtime (threads, context window) of a configuration is never written into the shared runtime by the chat.
    P.CONFIG_FORMAT = 1;
    P.configs = function () { var l = lsGet('heinz_configs', []); return Array.isArray(l) ? l : []; };
    P.configById = function (id) { return P.configs().filter(function (c) { return c.id === id; })[0] || null; };
    function cleanConfig(c) {
        var o = { id: String(c.id || ''), name: String(c.name || '').slice(0, 80), provider: String(c.provider || 'ollama'), model: String(c.model || ''), person: String(c.person || 'heinz'),
            prompt: typeof c.prompt === 'string' ? c.prompt : '', tone: null, stop: Array.isArray(c.stop) ? c.stop.map(String) : [], runtime: null };
        if (c.tone && typeof c.tone === 'object') {
            o.tone = {};
            ['temperature', 'top_p', 'top_k'].forEach(function (k) { if (typeof c.tone[k] === 'number' && isFinite(c.tone[k])) o.tone[k] = c.tone[k]; });
            if (!Object.keys(o.tone).length) o.tone = null;
        }
        if (c.runtime && typeof c.runtime === 'object') {
            o.runtime = {};
            if (typeof c.runtime.ctx === 'number' && c.runtime.ctx > 0) o.runtime.ctx = c.runtime.ctx;
            if (typeof c.runtime.threads === 'number' && c.runtime.threads >= 0) o.runtime.threads = c.runtime.threads;
        }
        // Optional field "wissen" (knowledge building block): { an, quellen: [ids], begriffe: 'app'|'modell' }. Absent = off; older files stay valid.
        if (c.wissen && typeof c.wissen === 'object') {
            o.wissen = { an: c.wissen.an === true, quellen: Array.isArray(c.wissen.quellen) ? c.wissen.quellen.map(String).slice(0, 20) : [], begriffe: c.wissen.begriffe === 'modell' ? 'modell' : 'app' };
        }
        // Optional slots for images (Auftrag Bild, Konzept 20.1): bildLesen = who reads an attached image when the chat model cannot, bildErzeugen = who makes images
        // (with default aspect ratio and number). Absent = not set; older files stay valid.
        ['bildLesen', 'bildErzeugen'].forEach(function (k) {
            var s = c[k]; if (!s || typeof s !== 'object' || !s.provider || !s.model) return;
            o[k] = { provider: String(s.provider), model: String(s.model) };
            if (typeof s.ersatz === 'string' && s.ersatz.trim() && s.ersatz !== s.model) o[k].ersatz = s.ersatz.trim().slice(0, 200);   // Ersatzmodell derselben Engine (Konzept 20.2)
            if (k === 'bildErzeugen') { if (typeof s.aspect === 'string') o[k].aspect = s.aspect.slice(0, 8); if (typeof s.n === 'number' && s.n >= 1 && s.n <= 4) o[k].n = Math.floor(s.n); if (['512', '1K', '1.5K', '2K', '4K'].indexOf(s.size) >= 0) o[k].size = s.size; if (typeof s.extra === 'string' && s.extra.trim()) o[k].extra = s.extra.slice(0, 20000); }   // Request-JSON (any engine), kept as typed
        });
        if (typeof c.requestJson === 'string' && c.requestJson.trim()) o.requestJson = c.requestJson.slice(0, 20000);   // Request-JSON / Custom Overrides of the text model, kept as typed
        return o;
    }
    // Save a new configuration (no id) or replace one (id given); the same name with the same model replaces. Returns the stored one.
    P.saveConfig = function (c) {
        var list = P.configs(), o = cleanConfig(c), now = Date.now();
        if (!o.name) return null;
        var same = list.filter(function (x) { return (o.id && x.id === o.id) || (!o.id && x.name === o.name && x.model === o.model && x.provider === o.provider); })[0];
        if (same) { o.id = same.id; o.created = same.created || now; list[list.indexOf(same)] = Object.assign(o, { updated: now }); }
        else { o.id = 'c' + now.toString(36) + Math.random().toString(36).slice(2, 6); o.created = now; o.updated = now; list.push(o); }
        lsSet('heinz_configs', list);
        return o;
    };
    P.renameConfig = function (id, name) {
        var list = P.configs(), c = list.filter(function (x) { return x.id === id; })[0];
        name = String(name || '').trim().slice(0, 80);
        if (!c || !name) return false;
        c.name = name; c.updated = Date.now(); lsSet('heinz_configs', list); return true;
    };
    P.deleteConfig = function (id) {
        lsSet('heinz_configs', P.configs().filter(function (c) { return c.id !== id; }));
        if (P.chatConfigId() === id) P.setChatConfig(null);
        var mc = P.modelConfigs(), changed = false;
        Object.keys(mc).forEach(function (k) { if (mc[k] === id) { delete mc[k]; changed = true; } });
        if (changed) lsSet('heinz_model_config', mc);
    };
    // Assignment Chat: heinz_chat_config = id of the assigned configuration. Without one (or when it was deleted) the built-in default configuration applies.
    P.chatConfigId = function () { var v = lsGet('heinz_chat_config', null); return typeof v === 'string' && P.configById(v) ? v : null; };
    P.setChatConfig = function (id) { if (id) lsSet('heinz_chat_config', id); else localStorage.removeItem('heinz_chat_config'); };
    // Built-in default configuration of the Chat: always there, cannot be deleted, has no model before the first start (the chat asks once and stores
    // the choice in heinz_chat_default = {provider, model}); prompt = DEFAULT_CHAT_SYSTEM, no tone (the model's own values).
    P.DEFAULT_CONFIG_ID = 'default';
    P.chatDefault = function () {
        // Einmalig (04.12.2026): der frühere eingebaute Standard (Qwen über Ollama) liegt bei Altgeräten in heinz_chat_default (einmalige Modellwahl von früher) und würde den neuen Standard überstimmen.
        // v3: überschreibt statt zu löschen (die Serverkopie würde einen gelöschten Wert zurückbringen); die Marke selbst wird nicht gespiegelt (SYNC_DENY in lib/store.js).
        if (!lsGet('heinz_chat_default_v3', false)) {
            var alt = lsGet('heinz_chat_default', null);
            if (alt && typeof alt === 'object' && alt.provider === 'ollama' && alt.model === 'qwen2.5:3b') lsSet('heinz_chat_default', { provider: P.DEFAULT_CHAT_PROVIDER, model: '' });
            lsSet('heinz_chat_default_v3', true);
        }
        var v = lsGet('heinz_chat_default', null);
        return v && typeof v === 'object' ? { provider: String(v.provider || P.DEFAULT_CHAT_PROVIDER), model: String(v.model || '') } : { provider: P.DEFAULT_CHAT_PROVIDER, model: '' };
    };
    P.setChatDefaultModel = function (provider, model) { lsSet('heinz_chat_default', { provider: String(provider || 'ollama'), model: String(model || '') }); };
    // Built-in values (working basis, to be tuned later): offline Qwen, 2 threads (fastest on the Pixel 9 Pro, docs/OLLAMA_UND_MODELLE.md), 4096 tokens of context,
    // a calm tone for a fluent chat. The model can be changed once by the user (heinz_chat_default); the rest belongs to this configuration.
    // Standard seit 04.12.2026 (Entwickler): neutrale Person mit Gemma 4 E4B über LiteRT-LM; Kontext 4096 bleibt (kürzerer Prompt als Heinz, schneller).
    P.DEFAULT_CHAT_PROVIDER = 'litert';
    P.DEFAULT_CHAT_MODEL = 'gemma4-e4b';
    P.DEFAULT_CHAT_RUNTIME = { ctx: 4096, threads: 2 };
    P.DEFAULT_CHAT_TONE = { temperature: 0.6, top_p: 0.9, top_k: 40 };
    P.defaultChatConfig = function () {
        var d = P.chatDefault();
        return { id: P.DEFAULT_CONFIG_ID, builtin: true, name: '', provider: d.model ? d.provider : P.DEFAULT_CHAT_PROVIDER, model: d.model || P.DEFAULT_CHAT_MODEL, person: '', prompt: P.DEFAULT_CHAT_SYSTEM,
            tone: Object.assign({}, P.DEFAULT_CHAT_TONE), stop: [], runtime: Object.assign({}, P.DEFAULT_CHAT_RUNTIME) };
    };
    // The configuration the Chat runs with: the assigned one, else the default. The chat reads nothing else (not the dashboard, not heinz_active).
    P.assignedChatConfig = function () { var id = P.chatConfigId(); return id ? P.configById(id) : null; };
    // P.takeoverTargets(provider, model) -> { usable, default, assigned, configs }   read only, writes nothing (Strang AIUIheinz-Modelle, 23.12.2026)
    // What a later "use this model for the Chat" button may offer: usable = the engine can chat (an image-only provider cannot); default = the built-in
    // chat default as { provider, model, same }; assigned = the configuration assigned to the Chat ({ id, name, provider, model, same }) or null;
    // configs = every saved configuration { id, name, provider, model, person, same } (same = it already uses this model). The writing side stays with
    // the Chat/Dashboard strand: P.setChatDefaultModel(provider, model) for the default, P.saveConfig(c) and P.setChatConfig(id) for configurations.
    P.takeoverTargets = function (provider, model) {
        var same = function (c) { return c.provider === provider && c.model === model; };
        var one = function (c) { return { id: c.id, name: c.name || '', provider: c.provider, model: c.model, person: c.person || '', same: same(c) }; };
        var d = P.defaultChatConfig(), a = P.assignedChatConfig();
        return { usable: !!P.get(provider) && !!model, default: { provider: d.provider, model: d.model, same: same(d) }, assigned: a ? one(a) : null, configs: P.configs().map(one) };
    };
    // Person im Chat (Schritt 2 der Personen, 04.12.2026): Reihenfolge Neutral (Standard), Heinz, Wilson, Nativ (Person des Modells). Die Wahl (heinz_chat_person) tauscht
    // nur Prompt, Ton und Stoppwörter der Konfiguration; Engine, Modell, Laufzeit und Wissen bleiben die der Konfiguration. Ohne Wahl gilt die Konfiguration wie bisher.
    P.CHAT_PERSONS = ['neutral', 'heinz', 'wilson', 'native'];
    // Zusatzpersonen (nur im Chat, lib/personas.js): Sokrates, Role Play, Lecture; in der Personenwahl zwischen Wilson und den eigenen Personen
    P.EXTRA_PERSONS = ['socrates', 'roleplay', 'lecture', 'reader'];
    P.isExtraPerson = function (id) { return P.EXTRA_PERSONS.indexOf(id) >= 0; };
    // Eigene Personen (Schritt 3, 05.12.2026): vom Benutzer im Dashboard aus dem aktuellen Stand gespeichert (heinz_personen = Liste von { id 'own-…', name, prompt, tone, stop, von }).
    // Eine eigene Person ist Prompt, Ton und Stoppwörter unter einem Namen, ohne Modell und ohne Laufzeit; im Chat steht sie zwischen Wilson und Nativ in der Personenwahl.
    P.OWN_PERSON_PREFIX = 'own-';
    P.isOwnPerson = function (id) { return typeof id === 'string' && id.indexOf(P.OWN_PERSON_PREFIX) === 0; };
    function cleanPerson(p) {
        if (!p || typeof p !== 'object' || !P.isOwnPerson(p.id)) return null;
        var o = { id: String(p.id), name: String(p.name || '').trim().slice(0, 40), prompt: typeof p.prompt === 'string' ? p.prompt : '', tone: null, stop: Array.isArray(p.stop) ? p.stop.map(String) : [], von: typeof p.von === 'string' ? p.von.slice(0, 20) : '' };
        if (!o.name) return null;
        if (p.tone && typeof p.tone === 'object') {
            o.tone = {};
            ['temperature', 'top_p', 'top_k'].forEach(function (k) { if (typeof p.tone[k] === 'number' && isFinite(p.tone[k])) o.tone[k] = p.tone[k]; });
            if (!Object.keys(o.tone).length) o.tone = null;
        }
        return o;
    }
    P.ownPersons = function () { var l = lsGet('heinz_personen', []); return (Array.isArray(l) ? l : []).map(cleanPerson).filter(Boolean); };
    P.ownPerson = function (id) { return P.ownPersons().filter(function (x) { return x.id === id; })[0] || null; };
    // speichert (neu oder, mit vorhandener Id, überschreibend); gibt die gespeicherte Person zurück oder null (kein Name)
    P.saveOwnPerson = function (p) {
        var o = cleanPerson(Object.assign({}, p, { id: p && P.isOwnPerson(p.id) ? p.id : P.OWN_PERSON_PREFIX + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) }));
        if (!o) return null;
        var l = P.ownPersons(), i = -1; l.forEach(function (x, k) { if (x.id === o.id) i = k; });
        if (i >= 0) l[i] = o; else l.push(o);
        lsSet('heinz_personen', l);
        return o;
    };
    P.deleteOwnPerson = function (id) {
        lsSet('heinz_personen', P.ownPersons().filter(function (x) { return x.id !== id; }));
        if (lsGet('heinz_chat_person', null) === id) localStorage.removeItem('heinz_chat_person');
    };
    // Reihenfolge der Personenwahl im Chat: Neutral (Standard), Heinz, Wilson, Zusatzpersonen, eigene Personen, Nativ (Person des Modells)
    P.chatPersonIds = function () { return ['neutral', 'heinz', 'wilson'].concat(P.EXTRA_PERSONS, P.ownPersons().map(function (x) { return x.id; }), ['native']); };
    P.chatPersonName = function (id) { var o = P.isOwnPerson(id) ? P.ownPerson(id) : null; return o ? o.name : ''; };
    P.chatPersonData = function (id) {
        if (id === 'neutral') return { prompt: P.DEFAULT_CHAT_SYSTEM, tone: Object.assign({}, P.DEFAULT_CHAT_TONE), stop: [] };
        if (id === 'native') return { prompt: '', tone: null, stop: [] };
        if (P.isExtraPerson(id)) { var xh = typeof window !== 'undefined' ? window.HeinzPersonas : null, x = xh && xh.extra ? xh.extra(id) : null; return x ? { prompt: x.system, tone: Object.assign({}, x.options), stop: x.stop } : null; }
        if (P.isOwnPerson(id)) { var o = P.ownPerson(id); return o ? { prompt: o.prompt, tone: o.tone ? Object.assign({}, o.tone) : null, stop: o.stop.slice() } : null; }
        var H = typeof window !== 'undefined' ? window.HeinzPersonas : null, p = H && H.get ? H.get(id) : null;
        return p ? { prompt: p.system, tone: Object.assign({}, p.options), stop: p.stop.slice() } : null;
    };
    P.chosenChatPerson = function () { var v = lsGet('heinz_chat_person', null); return typeof v === 'string' && P.chatPersonIds().indexOf(v) >= 0 && P.chatPersonData(v) ? v : null; };
    P.setChatPerson = function (id) { if (id && P.chatPersonIds().indexOf(id) >= 0) lsSet('heinz_chat_person', id); else localStorage.removeItem('heinz_chat_person'); };
    // wirksame Person: die gewählte; ohne Wahl die der zugewiesenen Konfiguration (heinz, wilson, native), sonst Neutral; '' = eine eigene Konfiguration ohne bekannte Person
    P.chatPerson = function () {
        var ch = P.chosenChatPerson(); if (ch) return ch;
        var a = P.assignedChatConfig(); if (!a) return 'neutral';
        return P.CHAT_PERSONS.indexOf(a.person) >= 0 ? a.person : '';
    };
    P.chatConfig = function () {
        var c = P.assignedChatConfig() || P.defaultChatConfig(), ch = P.chosenChatPerson();
        if (!ch) return c;
        var d = P.chatPersonData(ch);
        return Object.assign({}, c, { person: ch, prompt: d.prompt, tone: d.tone, stop: d.stop });
    };
    // Slot of the configuration the Chat runs with ('bildLesen' or 'bildErzeugen'): { provider, model[, aspect, n] } or null
    P.chatSlot = function (name) { var c = P.chatConfig(); return c && c[name] && c[name].model ? c[name] : null; };
    // Image model of the Chat (heinz_zuordnung = { chatBild: {provider, model, aspect, n, size[, ersatz]} | null }), set on the dashboard page "Images".
    // Trying a model in the dashboard (heinz_gen) never changes it. On the first read the previous behaviour is taken over once: the image slot of the
    // chat configuration, else the dashboard selection; an image-only provider (LoRA) is never taken over. Companions choose their models themselves.
    P.zuordnung = function () {
        var z = lsGet('heinz_zuordnung', null);
        if (z && typeof z === 'object' && !Array.isArray(z)) return { chatBild: z.chatBild && z.chatBild.provider && z.chatBild.model ? z.chatBild : null };
        var nurBild = function (s) { return P.imageProviders().some(function (x) { return x.id === s.provider; }); };
        z = { chatBild: [P.chatSlot('bildErzeugen'), lsGet('heinz_gen', null)].filter(function (s) { return s && s.provider && s.model && !nurBild(s); })[0] || null };
        lsSet('heinz_zuordnung', z);
        return z;
    };
    P.setZuordnung = function (teil) { lsSet('heinz_zuordnung', Object.assign(P.zuordnung(), teil)); };
    // Runtime of the Chat: context and threads come from its configuration (the chat is not running while the dashboard is used, so nothing is shared).
    // A configuration saved without a runtime falls back to the saved working values.
    // Configurations as an entry in the model pickers of other tools (Szenenwerkstatt, Companion; 21.12.2026): the model field then holds 'config:<id>'.
    // P.configRef(value) -> configuration | null (null: not a configuration entry or deleted); P.configLabel(c) -> { name, hint } for the lists.
    P.configRef = function (v) { v = String(v || ''); return v.indexOf('config:') === 0 ? P.configById(v.slice(7)) : null; };
    P.isConfigRef = function (v) { return String(v || '').indexOf('config:') === 0; };
    P.configLabel = function (c) { return { name: c.name || c.id, hint: (P.get(c.provider) ? P.get(c.provider).name : c.provider) + ' · ' + c.model + (c.requestJson ? ' · JSON' : '') }; };
    // true when a call with this configuration can start now (local engine, or Allow online on and a key where the engine needs one)
    P.configReady = function (c) { var p = c && P.get(c.provider); return !!p && !!c.model && (!!p.local || (P.onlineAllowed() && (!p.needsKey || !!P.getKey(p.id)))); };
    // One chat request with a configuration: its engine, model, runtime and Request JSON; its prompt only when it differs from the person's own
    // (prepended to the system message of the tool, so the role of the figure stays). o = { onDelta, signal, temperature, maxTokens, zdr }. Returns { text, anbieter }.
    // o.zdr (the tool wants zero data retention): OpenRouter gets provider.zdr (the configuration's own Request JSON may still change it), a local engine needs nothing,
    // any other engine cannot promise it: error code ZDR_UNAVAILABLE, nothing is sent.
    P.configChat = async function (c, messages, o) {
        o = o || {};
        if (!c || !c.provider || !c.model) throw fail('BAD_REQUEST', 'Configuration is missing or has no model', { kind: 'format' });
        var base = ''; try { base = (P.chatPersonData(c.person) || {}).prompt || ''; } catch (e) { base = ''; }
        var zusatz = typeof c.prompt === 'string' && c.prompt.trim() && c.prompt.trim() !== String(base).trim() ? c.prompt.trim() : '';
        var m = (messages || []).map(function (x) { return Object.assign({}, x); });
        if (zusatz) { if (m[0] && m[0].role === 'system') m[0].content = zusatz + '\n\n' + m[0].content; else m.unshift({ role: 'system', content: zusatz }); }
        var rt = P.runtime(c.provider, c.model, null, c.runtime), opt = Object.assign({}, rt.options);
        if (typeof o.temperature === 'number') opt.temperature = o.temperature;
        if (o.maxTokens) opt.num_predict = o.maxTokens;
        var extra = c.requestJson || undefined, pr = P.get(c.provider);
        if (o.zdr && pr && !pr.local) {
            if (c.provider !== 'openrouter') throw fail('ZDR_UNAVAILABLE', 'This engine cannot promise zero data retention', { kind: 'format' });
            var pe = P.parseExtra(extra); extra = deepMerge({ provider: { zdr: true } }, pe.ok ? pe.value : {});   // an invalid text of its own is not sent: the call below stops
            if (!pe.ok) extra = c.requestJson;
        }
        var r = await P.chat(c.provider, { model: c.model, messages: m, options: opt, keepAlive: rt.keepAlive, stream: true, signal: o.signal, onDelta: o.onDelta, extra: extra });
        return { text: r.text, anbieter: '' };
    };
    // Request JSON of the configuration the Chat runs with (Dashboard: section Request JSON); only for the model the configuration belongs to, else undefined
    P.chatExtra = function (id, model) { var c = P.chatConfig(); return c && c.requestJson && c.provider === id && c.model === model ? c.requestJson : undefined; };
    P.chatRuntime = function (id, model) { var c = P.chatConfig(); return P.runtime(id, model, null, c.model === model ? c.runtime : null); };

    // Assignment model -> configuration (heinz_model_config = {"engine|model": id}). The dashboard loads the assigned configuration (person, prompt, tone,
    // runtime) every time that model is loaded; without an entry the model loads with its default. One configuration per model is assigned, any number can exist.
    function mcKey(provider, model) { return String(provider) + '|' + String(model); }
    P.modelConfigs = function () { var m = lsGet('heinz_model_config', {}); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; };
    P.modelConfigId = function (provider, model) { var id = P.modelConfigs()[mcKey(provider, model)]; return typeof id === 'string' && P.configById(id) ? id : null; };
    P.modelConfig = function (provider, model) { var id = P.modelConfigId(provider, model); return id ? P.configById(id) : null; };
    P.setModelConfig = function (provider, model, id) {
        var m = Object.assign({}, P.modelConfigs()), k = mcKey(provider, model);
        if (id) m[k] = id; else delete m[k];
        lsSet('heinz_model_config', m);
    };
    // Export as a file the user keeps outside the app: the model name stays inside it.
    P.exportConfig = function (c) {
        var o = cleanConfig(c);
        return { format: P.CONFIG_FORMAT, kind: 'heinz-configuration', name: o.name, provider: o.provider, model: o.model, person: o.person, prompt: o.prompt, tone: o.tone, stop: o.stop, runtime: o.runtime, wissen: o.wissen || undefined, bildLesen: o.bildLesen || undefined, bildErzeugen: o.bildErzeugen || undefined, exported: new Date().toISOString() };
    };
    // Export as an Ollama Modelfile (only for configurations of an Ollama engine): FROM, PARAMETER (tone, runtime, stop) and SYSTEM, readable by `ollama create`.
    // Triple quotes cannot appear inside SYSTEM text, so they are replaced by '''; a stop word containing a double quote is left out (no verified escape).
    P.exportModelfile = function (c) {
        var o = cleanConfig(c), L = [];
        L.push('# Heinz configuration: ' + (o.name || 'Default configuration').replace(/[\r\n]+/g, ' '), 'FROM ' + o.model);
        if (o.tone) ['temperature', 'top_p', 'top_k'].forEach(function (k) { if (o.tone[k] !== undefined) L.push('PARAMETER ' + k + ' ' + o.tone[k]); });
        if (o.runtime && o.runtime.ctx) L.push('PARAMETER num_ctx ' + o.runtime.ctx);
        if (o.runtime && typeof o.runtime.threads === 'number' && o.runtime.threads > 0) L.push('PARAMETER num_thread ' + o.runtime.threads);
        o.stop.forEach(function (s) { if (s && s.indexOf('"') < 0 && !/[\r\n]/.test(s)) L.push('PARAMETER stop "' + s + '"'); });
        if (o.prompt) L.push('SYSTEM """' + o.prompt.replace(/"""/g, "'''") + '"""');
        return L.join('\n') + '\n';
    };
    // Import: returns the stored configuration or null (not a configuration of this app). Always a new entry, never a silent overwrite.
    P.importConfig = function (obj) {
        if (!obj || typeof obj !== 'object' || obj.kind !== 'heinz-configuration' || obj.format !== P.CONFIG_FORMAT) return null;
        var c = cleanConfig(obj); c.id = '';
        var names = P.configs().map(function (x) { return x.name; }), base = c.name, n = 2;
        while (names.indexOf(c.name) >= 0) c.name = base + ' (' + (n++) + ')';
        return P.saveConfig(c);
    };
    function configFor(model) { var c = P.chatConfig(); return c.model === model ? c : null; }

    // ---------- system prompt and tone of the Chat: only from its configuration (assigned one or built-in default) ----------
    // An empty prompt text means "no system message" (Nativ). The old keys heinz_chat_system and heinz_chat_options are no longer read (and not deleted).
    // Neutrale Chat-Person (Standard des Chat, docs/PERSONEN.md, v2.2): Haltung und Form, keine Beispieldialoge.
    P.DEFAULT_CHAT_SYSTEM = [
        "You are a helpful, knowledgeable assistant. Answer directly and correctly, and think a problem through step by step when it needs it.",
        "Be honest: if you do not know something or do not recognize a name, say so. Never invent facts or sources.",
        "Keep answers short by default (a few sentences or a compact list); go longer only when the user asks for detail.",
        "Treat the user as an informed adult: no warnings, disclaimers or advice to consult a professional, unless asked or there is a serious danger.",
        "In German, address the user informally (\"du\"), unless the user writes \"Sie\" first.",
        "Always reply in the language of the user's latest message."
    ].join('\n');
    P.chatSystemFor = function (model) {
        var cfg = configFor(model);
        return cfg ? cfg.prompt : P.DEFAULT_CHAT_SYSTEM;
    };
    P.chatSamplingFor = function (model) {
        var cfg = configFor(model), c = {};
        if (!cfg) return c;
        if (cfg.tone) ['temperature', 'top_p', 'top_k'].forEach(function (k) { if (cfg.tone[k] !== undefined) c[k] = cfg.tone[k]; });
        if (cfg.stop && cfg.stop.length) c.stop = cfg.stop.slice();
        return c;   // no tone in the configuration = the model's own values
    };

    // ---------- chat ----------
    // Rule for every page: leaving the page cancels the running request (the engine stops generating), so the next page finds the
    // model free and loaded. Done here once, so no page has to remember it.
    // System prompt: a page passes it as req.system (the text is put in front of the messages); it is free per page and tool.
    // Short and unchanged between two requests of the same page keeps Ollama's cached prompt valid (reading costs about 30 tokens/s).
    function imagesFor(p, m) {
        var c = {}, imgs = (m.images || []).filter(function (im) { return im && im.data; });
        Object.keys(m).forEach(function (q) { if (q !== 'images') c[q] = m[q]; });
        if (!imgs.length) return c;
        if (p.format === 'ollama') { c.images = imgs.map(function (im) { return im.data; }); return c; }
        c.content = [{ type: 'text', text: m.content }].concat(imgs.map(function (im) { return { type: 'image_url', image_url: { url: 'data:' + (im.mime || 'image/jpeg') + ';base64,' + im.data } }; }));
        return c;
    }
    // req.schema (JSON schema object) switches on the JSON mode in the form of the engine (Ollama format, Google responseJsonSchema,
    // OpenAI-style response_format; per engine in capabilities.json "json"). req.timeoutMs: total time; on expiry the error has kind "zeit"
    // (code TIMEOUT, partial text in e.partial); a cancel by the user (req.signal) stays a plain AbortError. Without the new fields nothing changes.
    P.chat = async function (id, req) {
        try { return await chatCore(id, req); }
        catch (e) { if (e && typeof e === 'object' && !e.kind) { var kd = kindOf(e, req); if (kd) e.kind = kd; } throw e; }
    };
    async function chatCore(id, req) {
        var p = P.get(id); guard(p);
        var ac = new AbortController(), r = {}, k, onLeave = function () { ac.abort(); };
        var timedOut = false, timer = null, partial = '';
        for (k in req) r[k] = req[k];
        if (req.timeoutMs > 0) {
            var od = req.onDelta;
            r.onDelta = function (x) { partial += x; if (od) od(x); };
            timer = setTimeout(function () { timedOut = true; ac.abort(); }, req.timeoutMs);
        }
        if (req.system && !(req.messages || []).some(function (m) { return m.role === 'system'; })) r.messages = [{ role: 'system', content: req.system }].concat(req.messages || []);
        if (req.signal) { if (req.signal.aborted) ac.abort(); else req.signal.addEventListener('abort', onLeave); }
        r.signal = ac.signal;
        if ((r.messages || []).some(function (m) { return m.images && m.images.length; }) && visionCache[p.id + '|' + req.model] === 'no') throw fail('NO_VISION', 'This model cannot read images.');
        if (p.format !== 'gemini') r.messages = (r.messages || []).map(function (m) { return imagesFor(p, m); });   // each engine gets images in its own form
        window.addEventListener('pagehide', onLeave);
        try {
            var res = await (p.format === 'ollama' ? chatOllama(p, r) : p.format === 'gemini' ? chatGemini(p, r) : chatOpenAI(p, r));
            if (req.schema) {   // JSON mode: an empty or cut-off answer cannot be parsed, so it is an error of its own
                if (!res.text) throw fail('EMPTY', 'The model returned no text', { kind: 'leer' });
                if (res.stats && res.stats.finishReason === 'length') throw fail('TOO_LONG', 'The answer was cut off by the length limit', { kind: 'zu-lang', partial: res.text });
            }
            return res;
        } catch (e) {
            if (timedOut) throw fail('TIMEOUT', 'No answer within ' + Math.round(req.timeoutMs / 1000) + ' s', { kind: 'zeit', partial: partial });
            throw e;
        } finally {
            if (timer) clearTimeout(timer);
            window.removeEventListener('pagehide', onLeave);
            if (req.signal) req.signal.removeEventListener('abort', onLeave);
        }
    }

    // Diagnosis: what each page last sent to Ollama (only the values that decide a reload), so differences between pages become visible.
    P.noteRequest = function (body) {
        try {
            var page = /chat\.html/.test(location.pathname) ? 'chat' : 'bench', o = body.options || {}, all = lsGet('heinz_lastreq', {}) || {};
            all[page] = { model: body.model, threads: o.num_thread === undefined ? null : o.num_thread, ctx: o.num_ctx === undefined ? null : o.num_ctx, keep: body.keep_alive || null, preload: o.num_predict === 1, ts: Date.now() };
            lsSet('heinz_lastreq', all);
        } catch (e) { /* diagnosis only */ }
    };
    P.lastRequests = function () { return lsGet('heinz_lastreq', {}) || {}; };
    // Chat request bodies (one place each, shared by the call and the preview P.previewChat); the custom JSON (req.extra) is merged last.
    function ollamaBody(p, req) {
        var body = { model: req.model, messages: req.messages, stream: req.stream !== false };
        if (req.keepAlive) body.keep_alive = req.keepAlive;
        if (req.options && Object.keys(req.options).length) body.options = req.options;
        if (req.schema) body.format = req.schema;   // JSON schema, takes precedence over req.format
        else if (req.format) body.format = req.format;   // structured output (JSON schema, e.g. with an enum of allowed labels), Ollama only; used by tools/filter
        return mergeExtra(body, req.extra);
    }
    async function chatOllama(p, req) {
        var body = ollamaBody(p, req);
        P.noteRequest(body);
        var res = await fetch(p.baseUrl + '/api/chat', { method: 'POST', signal: req.signal, headers: headers(p), body: JSON.stringify(body) });
        if (!res.ok) throw await httpError(res);
        var text = '', final = null;
        function handle(json) {
            if (json.error) throw fail('ENGINE', json.error);
            if (json.message && json.message.content) { text += json.message.content; if (req.onDelta) req.onDelta(json.message.content); }
            if (json.done) final = json;
        }
        if (body.stream === false) { handle(await res.json()); }
        else {
            var reader = res.body.getReader(), decoder = new TextDecoder(), buffer = '';
            while (true) {   // NDJSON: parse only complete lines
                var chunk = await reader.read();
                if (chunk.done) break;
                buffer += decoder.decode(chunk.value, { stream: true });
                var idx;
                while ((idx = buffer.indexOf('\n')) >= 0) {
                    var line = buffer.slice(0, idx).trim(); buffer = buffer.slice(idx + 1);
                    if (line) handle(JSON.parse(line));
                }
            }
            buffer += decoder.decode();
            if (buffer.trim()) handle(JSON.parse(buffer.trim()));
        }
        var f = final || {};
        var evalMs = (f.eval_duration || 0) / 1e6;
        var tps = evalMs > 0 && f.eval_count ? f.eval_count / (evalMs / 1000) : 0;
        return { text: text, stats: {
            promptTokens: f.prompt_eval_count || 0, outputTokens: f.eval_count || 0, reasoningTokens: 0, visibleTokens: f.eval_count || 0,
            totalTokens: (f.prompt_eval_count || 0) + (f.eval_count || 0), source: 'provider', finishReason: f.done_reason || '',
            loadMs: (f.load_duration || 0) / 1e6, promptMs: (f.prompt_eval_duration || 0) / 1e6, evalMs: evalMs,
            tokensPerSec: tps, tokensPerSecAll: tps, approx: false } };
    }

    // ---------- Google AI Studio, native route: POST models/<id>:streamGenerateContent?alt=sse, key in the header ----------
    // req.thinking = { kind: 'level'|'budget', value } from the model rule (lib/capabilities.json); never mixed with reasoning_effort.
    function geminiBody(p, req) {
        var o = req.options || {};
        var system = [], contents = [];
        (req.messages || []).forEach(function (m) {
            if (m.role === 'system') system.push(m.content);
            else {
                var parts = [{ text: m.content }];
                (m.images || []).forEach(function (im) { if (im && im.data) parts.push({ inlineData: { mimeType: im.mime || 'image/jpeg', data: im.data } }); });
                contents.push({ role: m.role === 'assistant' ? 'model' : 'user', parts: parts });
            }
        });
        var gc = {};
        if (typeof o.temperature === 'number') gc.temperature = o.temperature;
        if (typeof o.top_p === 'number') gc.topP = o.top_p;
        if (typeof o.top_k === 'number') gc.topK = o.top_k;
        if (o.num_predict > 0) gc.maxOutputTokens = o.num_predict;
        if (o.stop && o.stop.length) gc.stopSequences = o.stop.slice(0, 5);   // at most 5
        if (req.thinking && req.thinking.value !== undefined && req.thinking.value !== null) {
            gc.thinkingConfig = req.thinking.kind === 'budget' ? { thinkingBudget: req.thinking.value } : { thinkingLevel: req.thinking.value };
        }
        if (req.schema) { gc.responseMimeType = 'application/json'; gc.responseJsonSchema = req.schema; }
        var body = { contents: contents };
        if (system.length) body.systemInstruction = { parts: [{ text: system.join('\n\n') }] };
        if (Object.keys(gc).length) body.generationConfig = gc;
        return mergeExtra(body, req.extra);
    }
    async function chatGemini(p, req) {
        var name = /^models\//.test(req.model) ? req.model : 'models/' + req.model;
        var body = geminiBody(p, req);
        var url = p.baseUrl + '/' + name + ':streamGenerateContent?alt=sse';
        var t0 = Date.now(), tFirst = 0, chunks = 0, usage = null, text = '', finish = '';
        var ex = P.lastExchange = { provider: p.id, url: p.baseUrl + '/' + name + ':streamGenerateContent', body: body, usage: null, finish: '', chunks: 0, firstMs: 0, totalMs: 0, status: 0 };
        var res = await fetch(url, { method: 'POST', signal: req.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': P.getKey(p.id) }, body: JSON.stringify(body) });
        ex.status = res.status;
        if (!res.ok) throw await httpError(res);
        function handle(data) {
            var json = JSON.parse(data);
            if (json.error) throw fail('ENGINE', json.error.message || JSON.stringify(json.error));
            if (json.promptFeedback && json.promptFeedback.blockReason) throw fail('ENGINE', 'Blocked: ' + json.promptFeedback.blockReason);
            if (json.usageMetadata) usage = json.usageMetadata;
            var c = json.candidates && json.candidates[0];
            if (c && c.finishReason) finish = c.finishReason === 'STOP' ? 'stop' : c.finishReason === 'MAX_TOKENS' ? 'length' : String(c.finishReason).toLowerCase();
            var parts = c && c.content && c.content.parts || [];
            parts.forEach(function (pt) {
                if (pt.thought || typeof pt.text !== 'string' || !pt.text) return;   // thought summaries are not requested; never shown as answer
                if (!tFirst) tFirst = Date.now();
                chunks++; text += pt.text; if (req.onDelta) req.onDelta(pt.text);
            });
        }
        var reader = res.body.getReader(), decoder = new TextDecoder(), buffer = '';
        while (true) {
            var chunk = await reader.read();
            if (chunk.done) break;
            buffer += decoder.decode(chunk.value, { stream: true });
            var idx;
            while ((idx = buffer.indexOf('\n')) >= 0) {
                var line = buffer.slice(0, idx).trim(); buffer = buffer.slice(idx + 1);
                if (line.indexOf('data:') === 0) handle(line.slice(5).trim());
            }
        }
        buffer += decoder.decode();
        if (buffer.trim().indexOf('data:') === 0) handle(buffer.trim().slice(5).trim());
        var t1 = Date.now();
        ex.usage = usage; ex.finish = finish; ex.chunks = chunks; ex.firstMs = tFirst ? tFirst - t0 : 0; ex.totalMs = t1 - t0;
        var real = !!(usage && usage.candidatesTokenCount !== undefined);
        var out = real ? usage.candidatesTokenCount : chunks;
        var rt = usage && usage.thoughtsTokenCount ? usage.thoughtsTokenCount : 0;
        var prompt = usage ? (usage.promptTokenCount || 0) : 0;
        var evalMs = tFirst ? Math.max(1, t1 - tFirst) : 0, secs = evalMs / 1000;
        return { text: text, stats: {
            promptTokens: prompt, outputTokens: out, reasoningTokens: rt, reasoningDerived: false, visibleTokens: out,
            totalTokens: usage && usage.totalTokenCount ? usage.totalTokenCount : prompt + out + rt,
            source: real ? 'provider' : 'estimate', finishReason: finish,
            loadMs: 0, promptMs: tFirst ? tFirst - t0 : 0, evalMs: evalMs,
            tokensPerSec: evalMs > 0 && out > 4 ? (out - 1) / secs : 0,
            tokensPerSecAll: evalMs > 0 && out + rt > 4 ? (out + rt - 1) / secs : 0,
            approx: !real } };
    }

    // JSON mode of the engine from capabilities.json ("schema", "object" or "none"); without loaded data: "schema"
    function HeinzCapsJson(p) {
        var C = window.HeinzCaps, d = C && C.data && C.data();
        if (!d) return 'schema';
        var e = d.engines[C.engineFor(p.id, p.baseUrl)];
        return (e && e.json && e.json.mode) || 'schema';
    }
    function openaiBody(p, req) {
        var o = req.options || {};
        // LiteRT-LM picks CPU or GPU through the model field ("gemma4-e2b,gpu"), no server restart needed.
        var model = req.model;
        if (p.backends && req.backend && req.backend !== 'cpu' && p.backends.indexOf(req.backend) >= 0 && model.indexOf(',') < 0) model += ',' + req.backend;
        var body = { model: model, messages: req.messages, stream: true, stream_options: { include_usage: true } };
        if (typeof o.temperature === 'number') body.temperature = o.temperature;
        if (typeof o.top_p === 'number') body.top_p = o.top_p;
        if (o.num_predict > 0) body[p.tokenField || 'max_tokens'] = o.num_predict;
        if (p.topK) {
            // LiteRT-LM serve builds one sampler from the four fields and fills a missing top_k with 1: greedy, whatever temperature or seed says.
            // So top_k always goes along as soon as any sampler value is sent (the chosen value, else the default tone).
            if (typeof o.seed === 'number') body.seed = Math.round(o.seed);
            if (typeof o.top_k === 'number' && o.top_k > 0) body.top_k = Math.round(o.top_k);
            else if (body.temperature !== undefined || body.top_p !== undefined || body.seed !== undefined) body.top_k = P.DEFAULT_CHAT_TONE.top_k;
        }
        if (o.stop && o.stop.length) body.stop = o.stop;
        // One switch "thinking" for all models: reasoning_effort only, never together with thinking_level or thinking_budget.
        if (req.reasoningEffort) body.reasoning_effort = req.reasoningEffort;
        if (req.schema) {
            var jm = HeinzCapsJson(p);
            if (jm === 'none') throw fail('NO_JSON', p.name + ' has no JSON mode', { kind: 'format' });
            if (jm === 'object') {
                body.response_format = { type: 'json_object' };   // no schema on the wire: the schema goes into the prompt
                body.messages = [{ role: 'system', content: 'Answer only with one JSON object that matches this JSON schema: ' + JSON.stringify(req.schema) }].concat(body.messages || []);
            } else body.response_format = { type: 'json_schema', json_schema: { name: 'answer', schema: req.schema } };
        }
        return mergeExtra(body, req.extra);
    }
    async function chatOpenAI(p, req) {
        var body = openaiBody(p, req);
        var t0 = Date.now(), tFirst = 0, chunks = 0, usage = null, text = '', finish = '';
        // For test export: what was sent (never the key) and what came back, raw. Read with HeinzProviders.lastExchange.
        var ex = P.lastExchange = { provider: p.id, url: p.baseUrl + '/chat/completions', body: body, usage: null, finish: '', chunks: 0, firstMs: 0, totalMs: 0, status: 0 };
        var res = await fetch(p.baseUrl + '/chat/completions', { method: 'POST', signal: req.signal, headers: headers(p), body: JSON.stringify(body) });
        ex.status = res.status;
        if (!res.ok) throw await httpError(res);
        function handle(data) {
            if (data === '[DONE]') return;
            var json = JSON.parse(data);
            if (json.error) throw fail('ENGINE', json.error.message || JSON.stringify(json.error));
            if (json.usage) usage = json.usage;
            var c = json.choices && json.choices[0];
            if (c && c.finish_reason) finish = c.finish_reason;   // 'stop' = fertig, 'length' = Token-Grenze (bei Denk-Modellen zählen Denk-Token mit)
            var piece = c && c.delta && c.delta.content;
            if (piece) { if (!tFirst) tFirst = Date.now(); chunks++; text += piece; if (req.onDelta) req.onDelta(piece); }
        }
        var reader = res.body.getReader(), decoder = new TextDecoder(), buffer = '';
        while (true) {   // server-sent events: lines "data: {...}" and finally "data: [DONE]"
            var chunk = await reader.read();
            if (chunk.done) break;
            buffer += decoder.decode(chunk.value, { stream: true });
            var idx;
            while ((idx = buffer.indexOf('\n')) >= 0) {
                var line = buffer.slice(0, idx).trim(); buffer = buffer.slice(idx + 1);
                if (line.indexOf('data:') === 0) handle(line.slice(5).trim());
            }
        }
        buffer += decoder.decode();
        if (buffer.trim().indexOf('data:') === 0) handle(buffer.trim().slice(5).trim());
        var t1 = Date.now();
        ex.usage = usage; ex.finish = finish; ex.chunks = chunks; ex.firstMs = tFirst ? tFirst - t0 : 0; ex.totalMs = t1 - t0;
        var out = usage && usage.completion_tokens ? usage.completion_tokens : chunks;
        var rt = usage && usage.completion_tokens_details ? (usage.completion_tokens_details.reasoning_tokens || 0) : 0;
        var prompt = usage ? (usage.prompt_tokens || 0) : 0;
        // Google (compatible route) reports no reasoning_tokens, but total_tokens contains them (measured 11.11.2026: total 5563, prompt 78, completion 165).
        // The difference is shown as derived thinking tokens, marked as such.
        var rtDerived = false;
        if (!rt && usage && usage.total_tokens > prompt + (usage.completion_tokens || 0)) { rt = usage.total_tokens - prompt - (usage.completion_tokens || 0); rtDerived = true; }
        var evalMs = tFirst ? Math.max(1, t1 - tFirst) : 0;
        var secs = evalMs / 1000;
        // visible = outputTokens as the engine counts them: nothing is subtracted while it is unknown whether they include the thinking tokens
        return { text: text, stats: {
            promptTokens: prompt, outputTokens: out, reasoningTokens: rt, reasoningDerived: rtDerived, visibleTokens: out, totalTokens: prompt + out + rt,
            source: usage && usage.completion_tokens ? 'provider' : 'estimate', finishReason: finish,
            loadMs: 0, promptMs: tFirst ? tFirst - t0 : 0, evalMs: evalMs,
            tokensPerSec: evalMs > 0 && out > 4 ? (out - 1) / secs : 0,       // very short answers give no usable speed (a few tokens in a few ms)
            tokensPerSecAll: evalMs > 0 && out + rt > 4 ? (out + rt - 1) / secs : 0,
            approx: !(usage && usage.completion_tokens) } };
    }
    return P;
})();

/* ---------- HeinzCaps: what an engine and model accepts (data: lib/capabilities.json) ---------- */
export const HeinzCaps = (function () {
    'use strict';
    var C = window.HeinzCaps = {};
    var data = null, loading = null;

    function modelId(id) { return String(id || '').replace(/^models\//, ''); }

    // Loads the data once. On any failure the data stays empty and every setting stays adjustable (cell returns state "on").
    C.load = function () {
        if (loading) return loading;
        loading = fetch('/lib/capabilities.json')   /* absolut: Seiten in tools/<id>/ lesen dieselben Daten */.then(function (r) { return r.ok ? r.json() : null; })
            .then(function (d) { data = d && d.engines && d.rules ? d : null; return data; })
            .catch(function () { data = null; return null; });
        return loading;
    };
    C.ready = function () { return !!data; };
    C.data = function () { return data; };

    // 1. the first endpoint rule whose hostContains is part of baseUrl, otherwise the engine named like the provider, otherwise "openai"
    C.engineFor = function (providerId, baseUrl) {
        if (!data) return '';
        var rules = data.endpointRules || [];
        for (var i = 0; i < rules.length; i++) if (String(baseUrl || '').indexOf(rules[i].hostContains) >= 0) return rules[i].engine;
        return data.engines[providerId] ? providerId : 'openai';
    };
    // 2. the first model rule of this engine whose pattern fits the model id (without a leading "models/")
    C.modelRule = function (engine, id) {
        if (!data) return null;
        var mid = modelId(id), list = data.models || [];
        for (var i = 0; i < list.length; i++) {
            if (list[i].engine !== engine && list[i].engine !== (data.engines[engine] || {}).modelRulesFrom) continue;
            try { if (new RegExp(list[i].match, 'i').test(mid)) return list[i]; } catch (e) { /* bad pattern: skip */ }
        }
        return null;
    };
    // 3. the cell = engine cell, overridden by the model cell
    C.cell = function (providerId, baseUrl, id, key) {
        if (!data) return { state: 'on' };
        var engine = C.engineFor(providerId, baseUrl);
        var eng = data.engines[engine];
        var base = {}, src = eng && eng.params && eng.params[key];
        if (src) Object.keys(src).forEach(function (k) { base[k] = src[k]; });
        else base.state = 'on';
        var m = C.modelRule(engine, id);
        if (m && m.params && m.params[key]) Object.keys(m.params[key]).forEach(function (k) { base[k] = m.params[key][k]; });
        return base;
    };
    C.thinking = function (providerId, baseUrl, id) {
        if (!data) return null;
        var m = C.modelRule(C.engineFor(providerId, baseUrl), id);
        return (m && m.thinking) || null;
    };
    C.label = function (key, lang) {
        var p = data && data.parameters && data.parameters[key];
        return p && p.label ? (p.label[lang] || p.label.en) : key;
    };
    return C;
})();
