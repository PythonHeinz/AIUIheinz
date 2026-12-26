/* lib/shared/tts.js – Sprechen mit eigener Stimme über OpenRouter (POST /api/v1/audio/speech, Klonen ohne Profil: die Aufnahme geht mit jeder Anfrage mit).
 * Wird nur von lib/providers.js benutzt (P.speak, P.synthesize). Mauer, Schlüssel und Kostenhinweis prüft der Aufrufer; hier: Anfrage, Zwischenspeicher, Tagesgrenze, Wiedergabeformat.
 * ES module ohne Abhängigkeiten. Beleg: docs/SCHNITTSTELLEN.md 31 (Doku gelesen, nichts mit Schlüssel geprüft).
 * Speicher: IndexedDB `heinz_tts` (höchstens 200 Ergebnisse, nie in der Sicherung); Tageszähler localStorage `heinz_tts_tag`, Grenze `heinz_tts_grenze`. */

/* Modelle mit Klonen laut OpenRouter-Katalog, gelesen 25./26.12.2026. usd = je 1 Mio. Zeichen, sek = je erzeugter Sekunde; null = nicht bekannt. */
export const MODELLE = [
    { id: 'fish-audio/s2.1-pro', name: 'Fish S2.1 Pro', usd: 15, clips: 1, format: 'mp3' },
    { id: 'fish-audio/s2.1-pro-free:free', name: 'Fish S2.1 Pro (free)', usd: 0, clips: 1, format: 'mp3' },
    { id: 'fish-audio/s3-pro', name: 'Fish S3 Pro', usd: 15, clips: 1, format: 'mp3' },
    { id: 'heygen/heygen-voice-1', name: 'HeyGen Voice 1', usd: 15, clips: 1, format: 'pcm' },
    { id: 'bytedance-seed/seed-audio-1-0', name: 'Seed Audio 1.0', usd: null, sek: 0.0025, clips: 3, format: 'mp3' },
];
export const STANDARD = MODELLE[0].id, GRENZE = 20000, MAX_ZEICHEN = 2000, BEHALTEN = 200;
const DB = 'heinz_tts', STORE = 'audio';

const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* voll oder gesperrt */ } };
const heute = () => new Date().toLocaleDateString('sv');
function fail(code, message, extra) { return Object.assign(new Error(message), { code }, extra || {}); }

const info = (id) => MODELLE.find((m) => m.id === id) || { id, name: id, usd: null, clips: 1, format: 'mp3' };
const grenze = () => { const g = +lsGet('heinz_tts_grenze', GRENZE); return g >= 0 ? g : GRENZE; };
const setzeGrenze = (n) => lsSet('heinz_tts_grenze', Math.max(0, Math.round(+n || 0)));
const verbraucht = () => { const t = lsGet('heinz_tts_tag', null); return t && t.tag === heute() ? +t.zeichen || 0 : 0; };
const zaehle = (n) => lsSet('heinz_tts_tag', { tag: heute(), zeichen: Math.max(0, verbraucht() + n) });
/** Geschätzte Kosten in USD oder null. Bei Abrechnung je Sekunde grob mit 15 Zeichen je Sekunde. */
export const schaetze = (id, zeichen) => { const m = info(id); return m.usd !== null ? (zeichen * m.usd) / 1e6 : m.sek ? (zeichen / 15) * m.sek : null; };

let dbp = null;
function oeffne() {
    if (!dbp) dbp = new Promise((ok, nein) => {
        const rq = indexedDB.open(DB, 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore(STORE, { keyPath: 'key' });
        rq.onsuccess = () => ok(rq.result);
        rq.onerror = () => nein(rq.error);
    });
    dbp.catch(() => { dbp = null; });
    return dbp;
}
const tx = (modus, fn) => oeffne().then((db) => new Promise((ok, nein) => {
    const t = db.transaction(STORE, modus), r = fn(t.objectStore(STORE));
    t.oncomplete = () => ok(r && 'result' in r ? r.result : undefined);
    t.onerror = t.onabort = () => nein(t.error);
}));

/** Schlüssel aus allem, was das Ergebnis ändert. */
export async function schluessel(a) {
    const s = JSON.stringify([a.text, a.stimme.id, a.stimme.ts, a.modell, a.clips, a.mitText, a.sekunden || 0]);
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const gemerkt = (key) => tx('readonly', (s) => s.get(key)).then((e) => (e ? e.blob : null)).catch(() => null);
export async function merke(key, blob, stimme) {
    try {
        await tx('readwrite', (s) => { s.put({ key, blob, stimme, ts: Date.now() }); });
        const alle = await tx('readonly', (s) => s.getAll());
        if (alle.length > BEHALTEN) { alle.sort((a, b) => a.ts - b.ts); await tx('readwrite', (s) => alle.slice(0, alle.length - BEHALTEN).forEach((e) => s.delete(e.key))); }
    } catch { /* ohne Speicher wird beim nächsten Mal neu erzeugt */ }
}
/** Alle Ergebnisse einer Stimme löschen (beim Löschen der Stimme). */
export async function vergiss(stimme) {
    try { const alle = await tx('readonly', (s) => s.getAll()); await tx('readwrite', (s) => alle.filter((e) => e.stimme === stimme).forEach((e) => s.delete(e.key))); } catch { /* nichts gespeichert */ }
}

/* Ein Clip aus mehreren WAV (alle 24 kHz mono 16 Bit, Kopf 44 Byte), auf `sekunden` gekürzt. */
async function zusammen(clips, sekunden) {
    const teile = [];
    let rest = Math.round(sekunden * 24000) * 2;
    for (const c of clips) { if (rest <= 0) break; const d = c.blob.slice(44, 44 + rest); teile.push(d); rest -= d.size; }
    const n = teile.reduce((s, t) => s + t.size, 0);
    return new Blob([wavKopf(n, 24000), ...teile], { type: 'audio/wav' });
}
function wavKopf(n, rate) {
    const v = new DataView(new ArrayBuffer(44));
    const text = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    text(0, 'RIFF'); v.setUint32(4, 36 + n, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, n, true);
    return v.buffer;
}
const dataUri = (blob) => new Promise((ok, nein) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => nein(r.error); r.readAsDataURL(blob); });

const klon = {};
/* Fähigkeit am Endpunkt prüfen (nicht aus dem Namen raten). Nur ein klares „nein“ sperrt. */
async function pruefeKlonen(basis, modell, signal) {
    if (!(modell in klon)) {
        let j = null;
        try { const r = await fetch(basis + '/models/' + modell + '/endpoints', { signal }); if (r.ok) j = await r.json(); } catch (e) { if (e.name === 'AbortError') throw e; }
        const e = j && j.data && j.data.endpoints;
        if (!Array.isArray(e) || !e.length) return;
        klon[modell] = e.some((x) => x.supports_voice_cloning !== false);
    }
    if (!klon[modell]) throw fail('NO_CLONING', 'This model cannot copy a voice');
}

/** Referenzen für die Anfrage: je Clip die Aufnahme, dahinter auf Wunsch ihr Vorlesetext. */
export async function referenzen(clips, m, { mitText, sekunden }) {
    let l = clips.slice(0, 3);
    if (sekunden === 'erste') l = l.slice(0, 1);                 // Hörprobe: nur die erste Aufnahme
    else if (sekunden) l = [{ blob: await zusammen(l, sekunden) }];   // Hörprobe: die ersten n Sekunden als ein Clip; ohne Text (er passt nicht zum Ausschnitt)
    else if (l.length > m.clips) l = [{ blob: await zusammen(l, 120), vorlage: l.every((c) => c.vorlage) ? l.map((c) => c.vorlage).join(' ') : '' }];   // nimmt das Modell nur einen Clip: alle Aufnahmen aneinander
    l = l.slice(0, m.clips);
    const out = [];
    for (const c of l) {
        out.push({ type: 'input_audio', input_audio: { data: await dataUri(c.blob) } });
        if (mitText && c.vorlage) out.push({ type: 'text', text: c.vorlage });
    }
    return out;
}

/** Eine Anfrage an den Dienst -> Blob, den <audio> abspielen kann. a = { basis, key, modell, text, clips, mitText, sekunden, zdr, signal, ueberGrenze }. ueberGrenze: vom Nutzer bestätigt, zählt trotzdem mit */
export async function anfrage(a) {
    if (a.text.length > MAX_ZEICHEN) throw fail('TOO_LONG', 'Text is too long (at most ' + MAX_ZEICHEN + ' characters)', { max: MAX_ZEICHEN });
    if (!a.ueberGrenze && verbraucht() + a.text.length > grenze()) throw fail('DAILY_LIMIT', 'Daily limit reached', { grenze: grenze() });
    await pruefeKlonen(a.basis, a.modell, a.signal);
    const m = info(a.modell);
    const body = { model: a.modell, input: a.text, response_format: m.format, input_references: await referenzen(a.clips, m, a) };
    if (a.zdr) body.provider = { zdr: true };
    zaehle(a.text.length);                                    // vor dem Senden: auch ein abgebrochener Aufruf kann berechnet werden
    const sende = () => fetch(a.basis + '/audio/speech', { method: 'POST', signal: a.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.key }, body: JSON.stringify(body) });
    let res;
    try {
        try { res = await sende(); }
        catch (e) {                                           // Verbindung abgerissen („Failed to fetch“): nach kurzer Pause genau einmal neu
            if (e.name === 'AbortError') throw e;
            await new Promise((ok) => setTimeout(ok, 1500));
            res = await sende();
        }
    } catch (e) {
        if (e.name === 'AbortError') throw e;
        zaehle(-a.text.length);
        throw fail('NETWORK', 'No connection to OpenRouter (' + e.message + ')');
    }
    if (!res.ok) {
        zaehle(-a.text.length);
        let d = ''; try { d = (await res.text()).slice(0, 300); } catch { /* ohne Text */ }
        throw fail('HTTP', 'HTTP ' + res.status + ' ' + d, { http: res.status });
    }
    const typ = res.headers.get('content-type') || '', daten = await res.arrayBuffer();
    if (!daten.byteLength) throw fail('NO_AUDIO', 'The model returned no audio');
    if (m.format !== 'pcm') return new Blob([daten], { type: 'audio/mpeg' });
    const rate = +(/rate=(\d+)/.exec(typ) || [])[1] || 24000;   // Rate für HeyGen nicht belegt: 24 kHz angenommen
    return new Blob([wavKopf(daten.byteLength, rate), daten], { type: 'audio/wav' });
}

export { info, grenze, setzeGrenze, verbraucht, gemerkt };
