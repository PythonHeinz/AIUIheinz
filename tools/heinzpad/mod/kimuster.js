/* tools/heinzpad/mod/kimuster.js – KI-Steuerung des Sequencers, rein (kein DOM, kein Netz). Das Modell liefert nur Vorschläge für Lücken in
 * bereits vorhandenen Spuren; Prüfen, Zählen und Zusammenführen macht der Code.
 *   rolleVon(name, farbe)                     'kick' | 'snare' | 'hat' | 'perc' | 'bass' | 'melodie' | 'sonst'
 *   luckenAuftrag({ bpm, schritte, spuren, akzente })  -> { system, user, schema }   JSON für das lokale Modell
 *   ghostPruefen(antwort, spuren, schritte)   -> { ghost: [{ pad, an[] }], verworfen }   gesperrte und unbekannte Spuren fallen weg, vorhandene Einsen bleiben
 *   variieren(an, schritte, seed, anteil)     -> neue an[] (verändert etwa 25 % der Schritte, reproduzierbar)
 *   akzenteAus(daten, rate, n)                -> n Ganzzahlen 0/1 (Anschläge einer Aufnahme auf n Sechzehntel) */
export function rolleVon(name, farbe) {
    const n = String(name || '').toLowerCase();
    return /kick|bd|bass ?drum|fu(ß|ss)trommel/.test(n) ? 'kick' : /snare|clap|rim|schnarr/.test(n) ? 'snare' : /hat|hh|hihat/.test(n) ? 'hat'
        : /bass/.test(n) ? 'bass' : /gitarre|guitar|git|keys|piano|synth|orgel|organ|pad|lead|voc/.test(n) ? 'melodie' : farbe === 0 ? 'perc' : 'sonst';
}

export const SCHEMA = {
    type: 'object', properties: { ghost_tracks: { type: 'array', items: { type: 'object', properties: { pad: { type: 'integer' }, pattern: { type: 'array', items: { type: 'integer' } } }, required: ['pad', 'pattern'] } } }, required: ['ghost_tracks']
};

export function luckenAuftrag({ bpm, schritte, spuren, akzente }) {
    const system = 'You are a drum and groove assistant for a step sequencer. Reply with JSON only. Never change locked tracks. Keep every step that is already 1. Add fitting steps in the empty places of the unlocked tracks. Use 0 and 1 only.';
    const nutz = { task: 'fill_gaps', bpm: Math.round(bpm * 10) / 10, steps: schritte, guitar_accents: akzente || [], tracks: spuren.map((s) => ({ pad: s.pad, name: s.name, role: s.rolle, locked: !!s.lock, pattern: s.an.slice(0, schritte).map((x) => (x ? 1 : 0)) })) };
    return { system, user: JSON.stringify(nutz), schema: SCHEMA };
}

function einlesen(text) {
    if (text && typeof text === 'object') return text;
    const s = String(text || ''), a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
}

export function ghostPruefen(antwort, spuren, schritte) {
    const o = einlesen(antwort), liste = o && Array.isArray(o.ghost_tracks) ? o.ghost_tracks : null;
    if (!liste) return { ghost: [], verworfen: 0, fehler: true };
    const ghost = []; let verworfen = 0;
    liste.forEach((g) => {
        const s = spuren.find((x) => x.pad === Math.round(Number(g && g.pad)));
        if (!s || s.lock || !Array.isArray(g.pattern) || ghost.some((x) => x.pad === s.pad)) { verworfen++; return; }
        const an = []; for (let i = 0; i < schritte; i++) an.push(!!s.an[i] || Number(g.pattern[i]) === 1);   // vorhandene Einsen bleiben immer
        const neu = an.reduce((z, v, i) => z + (v && !s.an[i] ? 1 : 0), 0);
        if (neu > 0) ghost.push({ pad: s.pad, an, neu }); else verworfen++;
    });
    return { ghost, verworfen, fehler: false };
}

export function variieren(an, schritte, seed, anteil) {
    const zufall = (i) => { const x = Math.sin((i + 1) * 12.9898 + (seed | 0) * 78.233) * 43758.5453; return x - Math.floor(x); };
    const aus = an.slice(), n = Math.max(1, Math.round(schritte * (anteil === undefined ? 0.25 : anteil)));
    const idx = []; for (let i = 0; i < schritte; i++) idx.push(i);
    idx.sort((a, b) => zufall(a) - zufall(b));
    idx.slice(0, n).forEach((i) => { aus[i] = !aus[i]; });
    return aus;
}

export function akzenteAus(daten, rate, n) {
    const fenster = Math.max(1, Math.round(rate * 0.01)), env = [];
    for (let i = 0; i + fenster <= daten.length; i += fenster) { let s = 0; for (let j = 0; j < fenster; j++) s += daten[i + j] * daten[i + j]; env.push(Math.sqrt(s / fenster)); }
    const aus = new Array(n).fill(0); if (!env.length) return aus;
    const flux = env.map((v, i) => Math.max(0, v - (env[i - 1] || 0))), max = Math.max(...flux); if (max < 1e-4) return aus;
    const per = env.length / n;
    for (let k = 0; k < n; k++) { let m = 0; for (let i = Math.floor(k * per); i < Math.floor((k + 1) * per); i++) m = Math.max(m, flux[i] || 0); aus[k] = m > max * 0.35 ? 1 : 0; }
    return aus;
}

/** Auftrag an das lokale Modell: eine kurze englische Musik-Beschreibung für KI-Klang (Lyria) passend zum Set. Antwort ist freier Text. */
export function begleitungAuftrag({ bpm, tonart, pads }) {
    const system = 'You write one short prompt (max 35 words, English, no quotes, no markdown) for an AI music generator. It describes a backing loop that fits the given tempo, key and instruments. Never mention vocals unless asked.';
    const user = 'Tempo: ' + Math.round(bpm) + ' BPM. Key: ' + (tonart || 'any') + '. Sounds already in the set: ' + (pads.length ? pads.join(', ') : 'none') + '. Write the prompt.';
    return { system, user };
}
export function begleitungBereinigen(text) {
    return String(text || '').replace(/```[a-z]*|```/g, '').replace(/^["'\s]+|["'\s]+$/g, '').replace(/\s+/g, ' ').slice(0, 300);
}
