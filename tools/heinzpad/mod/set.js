/* tools/heinzpad/mod/set.js – reine Datenlogik von heinzPAD: Pad, Set, Taktraster, Zuschnitt, Export und Import. Kein DOM, kein Audio, keine Importe (deshalb ohne Browser testbar,
 * tests/test_heinzpad_phase1.py). ES module, Ebene 0.
 *   Pad: { name, farbe 0..7, klang: id|null, modus: 'einmal'|'halten'|'schleife'|'ein-aus', vol 0..1, start s, ende s|null, fadeIn ms, fadeOut ms, ton Halbtöne -24..24 }
 *   Set: { id, name, bpm 40..240, quant: bool, pads: { "0".."63": Pad } }   64 Pads = 4 Bänke zu 16 (4 × 4)
 * Zuschnitt, Fade, Lautstärke, Tonhöhe sind Einstellungen am Pad; die Rohdatei des Klangs bleibt unverändert (Regel „Originale bleiben“). */

export const GRENZEN = { pads: 64, bank: 16, bpmMin: 40, bpmMax: 240, tonMax: 24, fadeMaxMs: 5000, padSekunden: 60, loopSekunden: 180, aufnahmeSekunden: 30, speicherWarnMB: 150 };
export const MODI = ['einmal', 'halten', 'schleife', 'ein-aus'];
export const FARBEN = 4;   // Kategorien: 0 Drums (orange), 1 Bass/Loops (grün), 2 Stimme/Mikro (gelb), 3 KI (violett); ältere Werte 4..7 werden zu 0
/** Längen einer Taste in Schlägen (Viervierteltakt: 1 Schlag = 1/4, 4 Schläge = 1 Takt); null = frei. */
export const RASTER = [0.25, 0.5, 1, 2, 4];   // Einrastraster in Schlägen
export const LAENGEN = [null, 0.25, 0.5, 1, 2, 4, 8, 16];

const zahl = (v, lo, hi, vorgabe) => { const n = typeof v === 'string' ? parseFloat(v) : v; return typeof n === 'number' && isFinite(n) ? Math.min(hi, Math.max(lo, n)) : vorgabe; };

export function neuesPad(teil) {
    const p = { name: '', farbe: 0, klang: null, modus: 'einmal', vol: 0.8, start: 0, ende: null, fadeIn: 0, fadeOut: 0, ton: 0, laenge: null, tempo: false, stumm: false };
    return Object.assign(p, teil || {});
}

export function padBereinigen(p) {
    p = p && typeof p === 'object' ? p : {};
    const ende = p.ende === null || p.ende === undefined ? null : zahl(p.ende, 0, 3600, null);
    const start = zahl(p.start, 0, 3600, 0);
    return {
        name: String(p.name || '').slice(0, 24), farbe: (() => { const f = Math.round(zahl(p.farbe, 0, 7, 0)); return f < FARBEN ? f : 0; })(), stumm: p.stumm === true, klang: typeof p.klang === 'string' && p.klang ? p.klang : null,
        modus: MODI.includes(p.modus) ? p.modus : 'einmal', vol: zahl(p.vol, 0, 1, 0.8), start: ende !== null && start >= ende ? 0 : start, ende,
        fadeIn: Math.round(zahl(p.fadeIn, 0, GRENZEN.fadeMaxMs, 0)), fadeOut: Math.round(zahl(p.fadeOut, 0, GRENZEN.fadeMaxMs, 0)), ton: Math.round(zahl(p.ton, -GRENZEN.tonMax, GRENZEN.tonMax, 0)), laenge: LAENGEN.includes(p.laenge) ? p.laenge : null, tempo: p.tempo === true,
    };
}

/** Muster (Step-Sequencer): `schritte` 16 (ein Takt, Sechzehntel) oder 32 (zwei Takte); bis zu 8 Spuren, je eine Taste (`pad`) mit 32 Schritt-Schaltern (`an`) und Stummschaltung. */
export const MUSTER = { spuren: 16, schritteListe: [16, 32] };
export const neuesMuster = () => ({ schritte: 16, spuren: [] });
/** Patterns und Songkette (Korg-DS-10/Rebirth-Art): 16 Patterns P01..P16 pro Set, `aktiv` ist das im Sequencer bearbeitete; `muster` zeigt immer auf `patterns[aktiv]`.
 * Die Songkette `kette` ist eine Liste von Pattern-Nummern (0..15), höchstens 128, und spielt sie nacheinander ab. */
export const PATTERNS = 16, KETTE_MAX = 128;
/** Bandspuren (Portastudio, Spuren 2..8 der Ansicht „Song“): lineare Aufnahmen ab Songanfang. `klang` verweist auf einen WAV-Klang in der Ablage; `peaks` ist die Wellenform (0..100). */
export const BAND = { spuren: 7, maxSekunden: 480, peaks: 200 };
export const neueBandspur = () => ({ klang: null, stumm: false, solo: false, lock: false, vol: 0.8, dauer: 0, peaks: [], schleife: false, ldauer: 0 });
export function bandspurBereinigen(b) {
    b = b && typeof b === 'object' ? b : {};
    const klang = typeof b.klang === 'string' && b.klang ? b.klang.slice(0, 80) : null;
    const schleife = klang ? b.schleife === true : false;
    return { klang, schleife, ldauer: schleife ? Math.round(zahl(b.ldauer, 0, BAND.maxSekunden, 0) * 1000) / 1000 : 0, stumm: b.stumm === true, solo: b.solo === true, lock: b.lock === true, vol: Math.round(zahl(b.vol, 0, 1, 0.8) * 100) / 100,
        dauer: klang ? Math.round(zahl(b.dauer, 0, BAND.maxSekunden + 5, 0) * 100) / 100 : 0,
        peaks: klang && Array.isArray(b.peaks) ? b.peaks.slice(0, BAND.peaks).map((x) => Math.round(zahl(x, 0, 100, 0))) : [] };
}
export function musterBereinigen(m) {
    m = m && typeof m === 'object' ? m : {};
    const spuren = (Array.isArray(m.spuren) ? m.spuren : []).map((sp) => {
        if (!sp || typeof sp !== 'object') return null;
        const nr = Math.round(Number(sp.pad));
        if (!(nr >= 0 && nr < GRENZEN.pads)) return null;
        const an = []; for (let i = 0; i < 32; i++) an.push(!!(sp.an && sp.an[i]));
        const vol = Number(sp.vol); return { pad: nr, stumm: sp.stumm === true, lock: sp.lock === true, vol: Number.isFinite(vol) ? Math.min(1, Math.max(0, vol)) : 1, an };
    }).filter(Boolean).slice(0, MUSTER.spuren);
    return { schritte: MUSTER.schritteListe.includes(m.schritte) ? m.schritte : 16, humanize: m.humanize === true, spuren };
}

export function neuesSet(name, id) {
    const patterns = Array.from({ length: PATTERNS }, neuesMuster);
    return { id: id || ('s' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), name: String(name || 'Set').slice(0, 32), bpm: 120, quant: false, raster: 1, klick: true, muster: patterns[0], patterns, aktiv: 0, kette: [], tape: Array.from({ length: BAND.spuren }, neueBandspur), pads: {} };
}

export function setBereinigen(s) {
    s = s && typeof s === 'object' ? s : {};
    const pads = {};
    Object.keys(s.pads && typeof s.pads === 'object' ? s.pads : {}).forEach((k) => {
        const i = parseInt(k, 10);
        if (String(i) === k && i >= 0 && i < GRENZEN.pads) pads[k] = padBereinigen(s.pads[k]);
    });
    const tape = Array.from({ length: BAND.spuren }, (_, i) => bandspurBereinigen(Array.isArray(s.tape) ? s.tape[i] : null));
    const roh = Array.isArray(s.patterns) ? s.patterns : null;   // ältere Sets haben nur `muster`: es wird zu P01
    const patterns = Array.from({ length: PATTERNS }, (_, i) => musterBereinigen(roh ? roh[i] : (i === 0 ? s.muster : null)));
    const aktiv = Math.min(PATTERNS - 1, Math.max(0, Math.round(zahl(s.aktiv, 0, PATTERNS - 1, 0))));
    const kette = (Array.isArray(s.kette) ? s.kette : []).map((x) => Math.round(Number(x))).filter((x) => x >= 0 && x < PATTERNS).slice(0, KETTE_MAX);
    return { id: String(s.id || neuesSet().id), name: String(s.name || 'Set').slice(0, 32), bpm: Math.round(zahl(s.bpm, GRENZEN.bpmMin, GRENZEN.bpmMax, 120) * 10) / 10, quant: s.quant === true, raster: RASTER.includes(s.raster) ? s.raster : 1, klick: s.klick !== false, muster: patterns[aktiv], patterns, aktiv, kette, tape, pads };
}

export const padHolen = (set, i) => padBereinigen(set.pads[String(i)] || neuesPad());

/** Nächster Schlag des Taktrasters ab `jetzt` (Sekunden der Audiouhr); `anker` ist der Zeitpunkt von Schlag 0. */
export function naechsterSchlag(jetzt, anker, bpm, schlaege) {
    const d = 60 / zahl(bpm, GRENZEN.bpmMin, GRENZEN.bpmMax, 120) * (RASTER.includes(schlaege) ? schlaege : 1), n = Math.ceil((jetzt - anker) / d - 1e-9);
    return anker + Math.max(0, n) * d;
}

/** Abspielplan eines Pads für einen Puffer der Länge `dauer` (Sekunden): Ausschnitt, Tempofaktor aus der Tonhöhe, Dauer auf der Uhr. */
export function plan(pad, dauer, bpm) {
    pad = padBereinigen(pad);
    const start = Math.min(pad.start, Math.max(0, dauer - 0.001)), ende = Math.min(pad.ende === null ? dauer : pad.ende, dauer), rate = Math.pow(2, pad.ton / 12);
    const k = pad.tempo ? rate : 1, r = pad.tempo ? 1 : rate;   // tempo: Puffer wird um `rate` gedehnt (Positionen × k), die Uhr läuft in Originalzeit
    let seg = Math.max(0.001, ende - start), beschnitten = false;
    if (pad.laenge) { const w = pad.laenge * 60 / zahl(bpm, GRENZEN.bpmMin, GRENZEN.bpmMax, 120) * r; if (w < seg) { seg = w; beschnitten = true; } }   // Länge in Schlägen, auf der Uhr gemessen
    const uhr = seg / r;
    return { start: start * k, ende: (start + seg) * k, laenge: seg * k, rate, uhr, beschnitten, gedehnt: pad.tempo && pad.ton !== 0, fadeIn: pad.fadeIn / 1000, fadeOut: Math.min(Math.max(pad.fadeOut / 1000, beschnitten ? 0.008 : 0), uhr / 2) };
}

/** BPM, wenn `sekunden` Klang genau `takte` Takte (4/4) lang sein sollen; null außerhalb 40..240. */
export function bpmAus(sekunden, takte) {
    if (!(sekunden > 0) || !(takte > 0)) return null;
    const b = Math.round(takte * 4 * 60 / sekunden * 10) / 10;
    return b >= GRENZEN.bpmMin && b <= GRENZEN.bpmMax ? b : null;
}

/** Erste und letzte Stelle (Sekunden) über der Schwelle (Anteil des Spitzenwerts); null, wenn alles still ist. `rand`: Sicherheitsabstand in Sekunden. */
export function stilleGrenzen(daten, rate, schwelle, rand) {
    let mx = 0;
    for (let i = 0; i < daten.length; i++) { const a = Math.abs(daten[i]); if (a > mx) mx = a; }
    if (mx < 1e-4) return null;
    const lim = mx * (schwelle || 0.03);
    let a = 0, b = daten.length - 1;
    while (a < b && Math.abs(daten[a]) < lim) a++;
    while (b > a && Math.abs(daten[b]) < lim) b--;
    const r = rand === undefined ? 0.01 : rand;
    return { start: Math.max(0, a / rate - r), ende: Math.min(daten.length / rate, (b + 1) / rate + r) };
}

/** Grobe Größe der dekodierten Puffer in MB (Gleitkomma, 4 Byte je Wert) – Grundlage der Speicherwarnung (Vorschlag in docs/HEINZPAD_PHASE0.md 6). */
export function puffergroesseMB(klaenge) {
    return Math.round(klaenge.reduce((n, k) => n + (k.dauer || 0) * (k.rate || 44100) * (k.kanaele || 2) * 4, 0) / 1048576 * 10) / 10;
}

/** Dateien eines Exports: { format: 'heinzpad-set', version: 1, set, klaenge: [{ id, name, art, ki, modell, prompt, mime, data (Base64) }] } */
export function exportBauen(set, klaenge) {
    const gebraucht = new Set(Object.values(set.pads).map((p) => p.klang).filter(Boolean)); (set.tape || []).forEach((b) => { if (b && b.klang) gebraucht.add(b.klang); });
    return { format: 'heinzpad-set', version: 1, set: setBereinigen(set), klaenge: klaenge.filter((k) => gebraucht.has(k.id)) };
}

/** Prüft eine Importdatei; liefert { ok, set, klaenge, fehler } und nie etwas Ungeprüftes. Fehlende Klänge entfernen den Verweis am Pad. */
export function importPruefen(obj) {
    if (!obj || typeof obj !== 'object' || obj.format !== 'heinzpad-set') return { ok: false, fehler: 'format' };
    if (obj.version !== 1) return { ok: false, fehler: 'version' };
    const set = setBereinigen(obj.set), klaenge = [];
    (Array.isArray(obj.klaenge) ? obj.klaenge : []).forEach((k) => {
        if (k && typeof k.id === 'string' && typeof k.data === 'string' && k.data.length && /^[A-Za-z0-9+/=\s]+$/.test(k.data.slice(0, 200))) {
            klaenge.push({ id: k.id, name: String(k.name || '').slice(0, 60), art: ['import', 'aufnahme', 'erzeugt'].includes(k.art) ? k.art : 'import', ki: k.ki === true, modell: String(k.modell || '').slice(0, 60),
                prompt: String(k.prompt || '').slice(0, 2000), mime: String(k.mime || 'audio/mpeg').slice(0, 40), data: k.data });
        }
    });
    const da = new Set(klaenge.map((k) => k.id));
    Object.keys(set.pads).forEach((k) => { if (set.pads[k].klang && !da.has(set.pads[k].klang)) set.pads[k].klang = null; });
    set.tape = set.tape.map((b) => (b.klang && !da.has(b.klang) ? neueBandspur() : b));
    return { ok: true, set, klaenge, fehler: null };
}

/** Auto-Slice: `n` gleich lange Abschnitte zwischen Start und Ende (Sekunden). Gibt [{start, ende}] zurück, [] bei ungültiger Eingabe. */
export function sliceGrenzen(start, ende, n) {
    if (!(ende > start) || !Number.isInteger(n) || n < 2 || n > 16) return [];
    const d = (ende - start) / n, aus = [];
    for (let i = 0; i < n; i++) aus.push({ start: Math.round((start + i * d) * 1e4) / 1e4, ende: Math.round((start + (i + 1) * d) * 1e4) / 1e4 });
    return aus;
}

/** Beat-Vorschlag ohne Cloud: ordnet Pads nach Name/Kategorie einer Rolle zu (Kick, Snare/Clap, Hi-Hat, Perkussion, Bass/Loop) und legt passende Schritte.
 * `pads`: [{nr, name, farbe}]; `schritte` 16|32; `variante` (0,1,2 …) ändert Füllschläge und Hi-Hat-Auslassungen reproduzierbar. Gibt {nr: bool[32]} zurück ({} ohne Schlagzeug). */
export function beatFuellen(pads, schritte, variante) {
    const rolle = (p) => { const n = String(p.name || '').toLowerCase(); return /kick|bd|bass ?drum|fu(ß|ss)trommel/.test(n) ? 'kick' : /snare|clap|rim|schnarr/.test(n) ? 'snare' : /hat|hh|hihat/.test(n) ? 'hat' : p.farbe === 0 ? 'perc' : null; };
    const zufall = (i) => { const x = Math.sin((i + 1) * 12.9898 + (variante | 0) * 78.233) * 43758.5453; return x - Math.floor(x); };
    const aus = {}; let perc = 0, hatDa = false;
    const rollen = pads.map((p) => ({ nr: p.nr, r: rolle(p) })).filter((x) => x.r);
    if (!rollen.length) return aus;
    hatDa = rollen.some((x) => x.r === 'hat');
    rollen.forEach((x) => {
        const an = new Array(32).fill(false); let k = 0;
        for (let i = 0; i < schritte; i++) {
            const b = i % 16, takt2 = i >= 16;
            if (x.r === 'kick') an[i] = b === 0 || b === 8 || (b === 4 && variante % 2 === 1) || (b === 10 && zufall(i) > (takt2 ? .3 : .55)) || (b === 14 && takt2 && zufall(i) > .6);
            else if (x.r === 'snare') an[i] = b === 4 || b === 12 || (takt2 && b === 15 && zufall(i) > .6);
            else if (x.r === 'hat') an[i] = b % 2 === 0 && !(b === 14 && zufall(i) > .7);
            else { k = perc; an[i] = (b === (3 + 5 * k) % 16 || b === (11 + 3 * k) % 16) && zufall(i + k) > .25; }
        }
        if (x.r === 'perc') perc++;
        aus[x.nr] = an;
    });
    if (!hatDa) { const p = pads.find((q) => rolle(q) === 'perc'); if (p && aus[p.nr]) for (let i = 0; i < schritte; i += 2) aus[p.nr][i] = true; }
    return aus;
}

/** Ist im Pattern mindestens ein Schritt gesetzt? */
export const patternBelegt = (m) => !!(m && m.spuren && m.spuren.some((sp) => sp.an.slice(0, m.schritte).some(Boolean)));

/** Songkette: Pattern am Schritt `rel` (Sechzehntel ab Songanfang). { muster, idx, pos } mit pos = Stelle in der Kette; null hinter dem Ende. */
export function songSchritt(patterns, kette, rel) {
    if (!Array.isArray(patterns) || !Array.isArray(kette) || !(rel >= 0)) return null;
    for (let i = 0; i < kette.length; i++) {
        const m = patterns[kette[i]]; if (!m) continue;
        if (rel < m.schritte) return { muster: m, idx: rel, pos: i };
        rel -= m.schritte;
    }
    return null;
}
/** Länge der Songkette in Sechzehnteln. */
export const songLaenge = (patterns, kette) => (kette || []).reduce((n, k) => n + ((patterns && patterns[k]) ? patterns[k].schritte : 0), 0);
