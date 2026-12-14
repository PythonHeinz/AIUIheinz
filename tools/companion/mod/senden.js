/* tools/companion/mod/senden.js – eine Anfrage an OpenRouter, eigener Weg statt HeinzProviders.chat: nur so gehen provider.zdr mit und der antwortende
 * Unteranbieter zurück, ohne das Fundament zu ändern. Schalter „Online erlauben“ und Schlüssel kommen weiter aus lib/providers.js.
 * Nie still wechseln: ein Modell, keine Ersatzliste, kein zweiter Versuch. */
const fehler = (art, text) => Object.assign(new Error(text || art), { art });

export async function senden(P, teil, messages, onText, signal) {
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
