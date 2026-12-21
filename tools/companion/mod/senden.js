/* tools/companion/mod/senden.js – eine Anfrage an OpenRouter, eigener Weg statt HeinzProviders.chat: nur so gehen provider.zdr mit und der antwortende
 * Unteranbieter zurück, ohne das Fundament zu ändern. Schalter „Online erlauben“ und Schlüssel kommen weiter aus lib/providers.js.
 * Nie still wechseln: ein Modell, keine Ersatzliste, kein zweiter Versuch. */
const fehler = (art, text) => Object.assign(new Error(text || art), { art });

/* Anbieter, die ein Modell bedienen: [Kurzname für provider.order, Anzeigename]. Nur eine Liste, ohne Gesprächsinhalt. */
export async function anbieterListe(P, modell) {
    if (!P.onlineAllowed()) throw fehler('online');
    const res = await fetch(P.get('openrouter').baseUrl + '/models/' + modell.split('/').map(encodeURIComponent).join('/') + '/endpoints', { headers: { Authorization: 'Bearer ' + P.getKey('openrouter') } });
    if (!res.ok) throw fehler('dienst', 'HTTP ' + res.status);
    const liste = new Map();
    ((await res.json()).data.endpoints || []).forEach((e) => { const kurz = String(e.tag || '').split('/')[0]; if (kurz) liste.set(kurz, e.provider_name || kurz); });
    return [...liste].sort((a, b) => a[1].localeCompare(b[1]));
}

/* Eine Konfiguration aus dem Dashboard (Modellfeld „config:<id>“): eigene Engine, eigenes Modell, Request-JSON, Prompt-Zusatz; Weg über HeinzProviders.chat (Beschluss 21.12.2026).
 * ZDR (teil.provider.zdr): OpenRouter bekommt provider.zdr, lokale Engines brauchen nichts, jede andere Engine wird abgelehnt (Art „zdr“). Unteranbieter und Denkmodus der Reihe gelten dort nicht. */
async function sendenKonfig(P, teil, messages, onText, signal) {
    const c = P.configRef(teil.model);
    if (!c) throw fehler('modell');
    let text = '';
    try { text = (await P.configChat(c, messages, { signal, temperature: teil.temperature, maxTokens: teil.max_tokens, zdr: !!(teil.provider && teil.provider.zdr), onDelta: (s) => { text += s; onText(text); } })).text || text; } catch (e) {
        if (e.name === 'AbortError') throw e;
        throw fehler(e.code === 'ZDR_UNAVAILABLE' ? 'zdr' : e.code === 'NO_KEY' || e.status === 401 || e.status === 403 ? 'key' : e.code === 'ONLINE_BLOCKED' ? 'online' : 'dienst', e.message);
    }
    if (!text) throw fehler('leer');
    return { text, anbieter: '' };
}

export async function senden(P, teil, messages, onText, signal) {
    if (P.isConfigRef(teil.model)) return sendenKonfig(P, teil, messages, onText, signal);
    if (!P.onlineAllowed()) throw fehler('online');
    const key = P.getKey('openrouter');
    if (!key) throw fehler('key');
    if (!teil.model) throw fehler('modell');
    const res = await fetch(P.get('openrouter').baseUrl + '/chat/completions', {
        method: 'POST', signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify(Object.assign({}, teil, { messages, stream: true }))
    });
    const zdr = !!(teil.provider && teil.provider.zdr);
    const art = (status, text) => (zdr && /no (allowed )?(endpoints|providers)|data policy|zdr|data retention/i.test(text) ? 'zdr' : status === 401 || status === 403 ? 'key' : 'dienst');
    if (!res.ok) {
        let text = '';
        try { text = (await res.text()).slice(0, 300); } catch (e) { /* nur der Status */ }
        throw fehler(art(res.status, text), 'HTTP ' + res.status + ' ' + text);
    }
    let text = '', anbieter = '', rest = '';
    const zeile = (z) => {
        if (z.indexOf('data:') !== 0) return;
        const d = z.slice(5).trim();
        if (d === '[DONE]') return;
        const j = JSON.parse(d);
        if (j.error) throw fehler(art(j.error.code, j.error.message || ''), j.error.message || 'error');
        if (j.provider) anbieter = j.provider;
        const stueck = j.choices && j.choices[0] && j.choices[0].delta && j.choices[0].delta.content;
        if (stueck) { text += stueck; onText(text); }
    };
    const leser = res.body.getReader(), dec = new TextDecoder();
    for (;;) {
        const { done, value } = await leser.read();
        if (done) break;
        rest += dec.decode(value, { stream: true });
        const zeilen = rest.split('\n');
        rest = zeilen.pop();
        zeilen.forEach((z) => zeile(z.trim()));
    }
    if (rest.trim()) zeile(rest.trim());
    if (!text) throw fehler('leer');
    return { text, anbieter };
}
