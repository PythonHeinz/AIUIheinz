/* tools/szenenwerkstatt/mod/senden.js – eine Anfrage an OpenRouter, als Strom. Gekürzte Kopie aus tools/companion/mod/senden.js (Beschluss 17.12.2026).
 * Schalter „Online erlauben“ und Schlüssel kommen aus lib/providers.js. Nie still wechseln: ein Modell, keine Ersatzliste, kein zweiter Versuch. */
const fehler = (art, text) => Object.assign(new Error(text || art), { art });

/* Google läuft über den vorhandenen Weg in lib/providers.js (eigenes Format, kein ZDR). */
export async function sendenGoogle(P, model, messages, onText, signal, temperature) {
    let text = '';
    try { await P.chat('google', { model, messages, signal, options: temperature === undefined ? {} : { temperature }, onDelta: (stueck) => { text += stueck; onText(text); } }); } catch (e) {
        if (e.name === 'AbortError') throw e;
        throw fehler(e.code === 'NO_KEY' || e.status === 401 || e.status === 403 ? 'key' : e.code === 'ONLINE_BLOCKED' ? 'online' : 'dienst', e.message);
    }
    if (!text.trim()) throw fehler('leer');
    return text;
}

/* Eine Konfiguration aus dem Dashboard (Modellfeld „config:<id>“): eigene Engine, eigenes Modell, Request-JSON, Prompt-Zusatz; Weg über HeinzProviders.chat (Beschluss 21.12.2026).
 * Der Schalter „Datenschutz“ (teil.provider.zdr) gilt auch hier: OpenRouter bekommt provider.zdr, lokale Engines brauchen nichts, jede andere Engine wird abgelehnt. */
async function sendenKonfig(P, teil, messages, onText, signal) {
    const c = P.configRef(teil.model);
    if (!c) throw fehler('modell');
    let text = '';
    try { text = (await P.configChat(c, messages, { signal, temperature: teil.temperature, zdr: !!(teil.provider && teil.provider.zdr), onDelta: (s) => { text += s; onText(text); } })).text || text; } catch (e) {
        if (e.name === 'AbortError') throw e;
        throw fehler(e.code === 'ZDR_UNAVAILABLE' ? 'zdr' : e.code === 'NO_KEY' || e.status === 401 || e.status === 403 ? 'key' : e.code === 'ONLINE_BLOCKED' ? 'online' : 'dienst', e.message);
    }
    if (!text.trim()) throw fehler('leer');
    return text;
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
    let text = '', rest = '';
    const zeile = (z) => {
        if (z.indexOf('data:') !== 0) return;
        const d = z.slice(5).trim();
        if (d === '[DONE]') return;
        const j = JSON.parse(d);
        if (j.error) throw fehler(art(j.error.code, j.error.message || ''), j.error.message || 'error');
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
    if (!text.trim()) throw fehler('leer');
    return text;
}
