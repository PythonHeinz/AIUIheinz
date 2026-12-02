/* lib/hilfe/antwort.js – „Antwort formulieren“ (Frag Heinz, Phase 2). Ein Modell fasst die gefundenen Handbuch-Auszüge zu einer kurzen Antwort zusammen.
 * Reine Logik, kein Netz und kein Zugriff auf Engines: das Modell kommt als Funktion `chat(req)` von außen (die Seite reicht HeinzProviders durch).
 *   baueAufforderung(frage, treffer, module, { sprache, maxKapitel, maxZeichen }) -> { system, messages, quellen: [{ id, titel }] }
 *   beantworte(frage, treffer, module, { chat, sprache, signal, onDelta, ... }) -> { zustand: 'ok' | 'abgebrochen' | 'fehler', keineAntwort?, text, verweise: [id], unbekannt: [id], quellen, fehler? }
 * Regeln: Das Modell darf nur aus den Auszügen antworten; steht nichts Passendes darin, soll es das sagen. Verweise [C27] auf Kapitel, die nicht mitgeschickt wurden,
 * werden gemeldet (`unbekannt`) und aus dem Text entfernt. Ohne Treffer wird kein Modell gefragt. Fehler und Abbruch lassen die Karten der Seite unberührt. */

const SYSTEM = {
    de: 'Du beantwortest Fragen zur App Heinz UI. Nutze ausschließlich die Auszüge aus dem Handbuch in der Nachricht. Antworte kurz auf Deutsch, in höchstens fünf Sätzen oder einer kurzen Schrittfolge. Nenne am Ende der Antwort das Kapitel in eckigen Klammern, zum Beispiel [C7]. Steht die Antwort nicht in den Auszügen, antworte nur mit dem Wort KEINE_ANTWORT und sonst nichts.',
    en: 'You answer questions about the Heinz UI app. Use only the manual excerpts in the message. Answer briefly in English, in at most five sentences or a short list of steps. Name the chapter in square brackets at the end, for example [C7]. If the answer is not in the excerpts, reply with only the word KEINE_ANTWORT and nothing else.'
};
const kuerze = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + ' …' : s; };

export function baueAufforderung(frage, treffer, module, { sprache = 'de', maxKapitel = 3, maxZeichen = 1400 } = {}) {
    const lang = sprache === 'en' ? 'en' : 'de', quellen = [], bloecke = [];
    for (const k of (treffer || []).slice(0, maxKapitel)) {
        if (quellen.some(q => q.id === k.id)) continue;
        const ms = (module || []).filter(m => m.id === k.id), m = ms.find(x => x.abschnitt === k.abschnitt) || ms[0];
        const text = m ? m.text : k.auszug; if (!text) continue;
        quellen.push({ id: k.id, titel: k.titel });
        bloecke.push('[' + k.id + '] ' + k.titel + (k.pfad && k.pfad !== 'außerhalb der App' ? ' (' + k.pfad + ')' : '') + '\n' + kuerze(text, maxZeichen));
    }
    const kopf = lang === 'en' ? 'Manual excerpts:' : 'Auszüge aus dem Handbuch:', fr = lang === 'en' ? 'Question:' : 'Frage:';
    return { system: SYSTEM[lang], messages: [{ role: 'user', content: kopf + '\n\n' + bloecke.join('\n\n') + '\n\n' + fr + ' ' + String(frage || '').trim() }], quellen };
}

export function verweiseIn(text, erlaubt) {
    const ok = new Set(erlaubt || []), gefunden = [], unbekannt = [];
    String(text || '').replace(/\[([A-Z]\d{1,3})\]/g, (_, id) => { (ok.has(id) ? gefunden : unbekannt).includes(id) || (ok.has(id) ? gefunden : unbekannt).push(id); return _; });
    return { verweise: gefunden, unbekannt };
}

export async function beantworte(frage, treffer, module, { chat, sprache = 'de', signal, onDelta, options, maxKapitel, maxZeichen, timeoutMs = 120000 } = {}) {
    const a = baueAufforderung(frage, treffer, module, { sprache, maxKapitel, maxZeichen });
    if (!a.quellen.length) return { zustand: 'fehler', text: '', verweise: [], unbekannt: [], quellen: [], fehler: { kind: 'leer', message: 'no excerpts' } };
    if (typeof chat !== 'function') return { zustand: 'fehler', text: '', verweise: [], unbekannt: [], quellen: a.quellen, fehler: { kind: 'modell', message: 'no model function' } };
    let text = '';
    try {
        const r = await chat({ system: a.system, messages: a.messages, stream: true, signal, timeoutMs, options, onDelta: (d) => { text += d; if (onDelta) onDelta(d, text); } });
        if (r && typeof r.text === 'string' && !text) text = r.text; else if (r && typeof r.content === 'string' && !text) text = r.content;
    } catch (e) {
        if (e && (e.name === 'AbortError' || (signal && signal.aborted))) return { zustand: 'abgebrochen', text, verweise: [], unbekannt: [], quellen: a.quellen };
        return { zustand: 'fehler', text: e && e.partial ? String(e.partial) : text, verweise: [], unbekannt: [], quellen: a.quellen, fehler: { kind: (e && e.kind) || 'fehler', code: e && e.code || '', message: String(e && e.message || e) } };
    }
    text = text.trim();
    if (!text) return { zustand: 'fehler', text: '', verweise: [], unbekannt: [], quellen: a.quellen, fehler: { kind: 'format', message: 'empty answer' } };
    if (/KEINE_ANTWORT/i.test(text) || (/^(der|die|das)\b[^.]{0,60}\b(enthält|enthalten)\s+keine\b/i.test(text) && text.length < 220)) return { zustand: 'ok', keineAntwort: true, text: '', verweise: [], unbekannt: [], quellen: a.quellen };   // ehrliche Absage, kein Verweis
    const v = verweiseIn(text, a.quellen.map(q => q.id));
    for (const id of v.unbekannt) text = text.split('[' + id + ']').join('').replace(/ {2,}/g, ' ').trim();   // erfundene Verweise bleiben nicht stehen
    return { zustand: 'ok', text, verweise: v.verweise.length ? v.verweise : a.quellen.slice(0, 1).map(q => q.id), unbekannt: v.unbekannt, quellen: a.quellen };
}
