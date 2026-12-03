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
export const MUSTER = { spuren: 16, schritteListe: [16, 32, 64] };   // 1, 2 oder 4 Takte
export const neuesMuster = () => ({ schritte: 16, spuren: [] });
/** Patterns (Korg-DS-10/Rebirth-Art): 16 Patterns P01..P16 pro Set, `aktiv` ist das im Sequencer bearbeitete; `muster` zeigt immer auf `patterns[aktiv]`. */
export const PATTERNS = 16;
/** Arrangement-Raster (Ansicht „Song“): 8 frei belegbare Spuren, bis 160 Takte. Ein Block ist ein Pattern { ab, len, p } oder ein Audio-Clip { ab, len, klang } an einer Taktposition (ab = Takt ab 0).
 * Die Clip-Bibliothek `clips` verweist auf WAV-Klänge der Ablage; Audio-Blöcke spielen den Clip einmal ab Blockanfang. */
export const ARR = { spuren: 8, takte: 160, clips: 40 };
export const BAND = { maxSekunden: 480, peaks: 200 };
/** Pegelfaktor je Anschlagstärke 1..3. */
export const VEL = [1, 0.4, 0.7, 1];
export const velFaktor = (sp, idx) => VEL[(sp.vel && sp.vel[idx]) || 3] || 1;
export const taktSekunden = (bpm) => 240 / bpm;
/** Spur: Pegel `vol` 0..1, `pan` −1..1, `filter` 0..1 (Tiefpass, 1 = offen), `schleife` (Blockgruppe wiederholt sich bis Songende), `sperre` (keine Änderungen, keine Aufnahme). */
export const neueArrSpur = (i) => ({ name: 'TRACK ' + (i + 1), stumm: false, solo: false, vol: 0.8, pan: 0, filter: 1, schleife: false, sperre: false, bloecke: [] });
export const neuesArr = () => ({ start: 0, spuren: Array.from({ length: ARR.spuren }, (_, i) => neueArrSpur(i)) });
export function clipBereinigen(c) {
    if (!c || typeof c !== 'object' || typeof c.klang !== 'string' || !c.klang) return null;
    return { klang: c.klang.slice(0, 80), name: String(c.name || '').slice(0, 24), dauer: Math.round(zahl(c.dauer, 0, BAND.maxSekunden + 5, 0) * 100) / 100, ki: c.ki === true,
        peaks: Array.isArray(c.peaks) ? c.peaks.slice(0, BAND.peaks).map((x) => Math.round(zahl(x, 0, 100, 0))) : [] };
}
/** Länge eines Blocks in Takten (Audio: aus der Clip-Dauer und dem Tempo, damit eine Tempoänderung den Block nicht verfälscht). */
export function blockLaenge(b, bpm, clips) {
    if (b.klang) { const c = (clips || []).find((x) => x.klang === b.klang), d = c ? c.dauer : b.len * taktSekunden(bpm); return Math.max(1, Math.ceil(d / taktSekunden(bpm) - 0.01)); }
    return Math.max(1, b.len);
}
function blockBereinigen(b, patterns) {
    if (!b || typeof b !== 'object') return null;
    const ab = Math.round(zahl(b.ab, 0, ARR.takte - 1, -1)); if (ab < 0) return null;
    const len = Math.round(zahl(b.len, 1, ARR.takte, 1)), mx = Math.min(len, ARR.takte - ab);
    if (typeof b.klang === 'string' && b.klang) return { ab, len: mx, klang: b.klang.slice(0, 80) };
    const p = Math.round(zahl(b.p, 0, patterns - 1, -1)); return p < 0 ? null : { ab, len: mx, p };
}
export function arrBereinigen(a, clips) {
    a = a && typeof a === 'object' ? a : {};
    const klaenge = new Set((clips || []).map((c) => c.klang));
    const spuren = Array.from({ length: ARR.spuren }, (_, i) => {
        const r = Array.isArray(a.spuren) && a.spuren[i] && typeof a.spuren[i] === 'object' ? a.spuren[i] : {};
        const bl = (Array.isArray(r.bloecke) ? r.bloecke : []).map((b) => blockBereinigen(b, PATTERNS)).filter((b) => b && (!b.klang || klaenge.has(b.klang))).sort((x, y) => x.ab - y.ab);
        const frei = []; let ende = 0; bl.forEach((b) => { if (b.ab >= ende) { frei.push(b); ende = b.ab + blockLaenge(b, 120, clips); } });   // keine Überlappung
        return { name: String(r.name || '').slice(0, 12) || 'TRACK ' + (i + 1), stumm: r.stumm === true, solo: r.solo === true, vol: Math.round(zahl(r.vol, 0, 1, 0.8) * 100) / 100, pan: Math.round(zahl(r.pan, -1, 1, 0) * 100) / 100, filter: Math.round(zahl(r.filter, 0, 1, 1) * 100) / 100, schleife: r.schleife === true, sperre: r.sperre === true, bloecke: frei };
    });
    return { start: Math.round(zahl(a.start, 0, ARR.takte - 1, 0)), spuren };
}
/** Block setzen; Blöcke, die er überdeckt, werden entfernt. Gibt false zurück, wenn er nicht mehr ins Raster passt. */
export function arrSetzen(spur, block, bpm, clips) {
    const len = blockLaenge(block, bpm, clips), ende = block.ab + len;
    if (block.ab < 0 || ende > ARR.takte) return false;
    spur.bloecke = spur.bloecke.filter((o) => o.ab + blockLaenge(o, bpm, clips) <= block.ab || o.ab >= ende);
    spur.bloecke.push(Object.assign({}, block, { len })); spur.bloecke.sort((x, y) => x.ab - y.ab); return true;
}
/** Index des Blocks, der den Takt `takt` belegt, sonst -1. */
export const arrBlockBei = (spur, takt, bpm, clips) => spur.bloecke.findIndex((o) => takt >= o.ab && takt < o.ab + blockLaenge(o, bpm, clips));
/** Block ab `block.ab` lückenlos wiederholen, solange er vor Takt `bis` (exklusiv) endet. Gibt die Zahl der gesetzten Blöcke zurück. */
export function arrFuellen(spur, block, bis, bpm, clips) {
    const len = blockLaenge(block, bpm, clips); let n = 0;
    for (let ab = block.ab; ab + len <= Math.min(bis, ARR.takte); ab += len) { if (arrSetzen(spur, Object.assign({}, block, { ab }), bpm, clips)) n++; }
    return n;
}
/** Songlänge in Takten (Ende des letzten Blocks). */
export function arrLaenge(arr, bpm, clips) {
    let m = 0; arr.spuren.forEach((sp) => sp.bloecke.forEach((b) => { m = Math.max(m, b.ab + blockLaenge(b, bpm, clips)); })); return m;
}
export const arrHoerbar = (arr, sp) => !sp.stumm && (!arr.spuren.some((x) => x.solo) || sp.solo);
/** Zyklus einer Spur mit Schleife: Takte [von, bis) von der ersten Blockposition bis zum Ende des letzten Blocks; null ohne Blöcke. */
export function arrZyklus(sp, bpm, clips) {
    if (!sp.bloecke.length) return null; const von = sp.bloecke[0].ab; let bis = von; sp.bloecke.forEach((b) => { bis = Math.max(bis, b.ab + blockLaenge(b, bpm, clips)); });
    return { von, bis };
}
/** Alle Pattern-Blöcke, die am Schritt `rel` (Sechzehntel ab Rasteranfang) klingen: [{ muster, idx, vol, spur }]. Spuren mit Schleife wiederholen ihre Blockgruppe über das Ende hinaus. */
export function arrSchritt(arr, patterns, rel, bpm, clips) {
    const aus = [], takt = Math.floor(rel / 16);
    arr.spuren.forEach((sp, i) => {
        if (!arrHoerbar(arr, sp)) return;
        let t = takt; const z = sp.schleife ? arrZyklus(sp, bpm || 120, clips || []) : null;
        if (z && t >= z.bis) t = z.von + ((t - z.von) % (z.bis - z.von));
        const b = sp.bloecke.find((o) => o.p !== undefined && t >= o.ab && t < o.ab + o.len), m = b && patterns[b.p];
        if (m) aus.push({ muster: m, idx: (rel - (takt - t) * 16 - b.ab * 16) % m.schritte, vol: sp.vol, spur: i });
    });
    return aus;
}
/** Umwandlung alter Sets (Songkette `kette`, Bandspuren `tape`) in das Raster: Kette → Spur 1, Bandspuren → Clips ab Takt 1 (Schleifen über die Kettenlänge wiederholt). */
function arrAusAlt(s, patterns) {
    const arr = neuesArr(), clips = [], kette = (Array.isArray(s.kette) ? s.kette : []).map((x) => Math.round(Number(x))).filter((x) => x >= 0 && x < PATTERNS);
    let ab = 0; kette.forEach((p) => { const m = patterns[p], len = m ? Math.max(1, Math.ceil(m.schritte / 16)) : 1; if (ab + len <= ARR.takte) arr.spuren[0].bloecke.push({ ab, len, p }); ab += len; });
    (Array.isArray(s.tape) ? s.tape : []).slice(0, ARR.spuren - 1).forEach((b, i) => {
        if (!b || typeof b.klang !== 'string' || !b.klang) return;
        const c = clipBereinigen({ klang: b.klang, name: 'TRACK ' + (i + 2), dauer: b.dauer, peaks: b.peaks }); if (!c) return; clips.push(c);
        const sp = arr.spuren[i + 1]; sp.stumm = b.stumm === true; sp.solo = b.solo === true; sp.vol = zahl(b.vol, 0, 1, 0.8);
        const len = blockLaenge({ klang: c.klang, len: 1 }, 120, clips), schleife = b.schleife === true && kette.length;
        if (schleife) arrFuellen(sp, { ab: 0, len, klang: c.klang }, Math.max(ab, len), 120, clips); else arrSetzen(sp, { ab: 0, len, klang: c.klang }, 120, clips);
    });
    return { arr, clips };
}
export function musterBereinigen(m) {
    m = m && typeof m === 'object' ? m : {};
    const spuren = (Array.isArray(m.spuren) ? m.spuren : []).map((sp) => {
        if (!sp || typeof sp !== 'object') return null;
        const nr = Math.round(Number(sp.pad));
        if (!(nr >= 0 && nr < GRENZEN.pads)) return null;
        const an = []; for (let i = 0; i < 64; i++) an.push(!!(sp.an && sp.an[i]));
        const vol = Number(sp.vol), r = { pad: nr, stumm: sp.stumm === true, lock: sp.lock === true, vol: Number.isFinite(vol) ? Math.min(1, Math.max(0, vol)) : 1, an };
        if (Array.isArray(sp.vel) && sp.vel.some((v) => Math.round(+v) >= 1 && Math.round(+v) < 3)) { r.vel = []; for (let i = 0; i < 64; i++) r.vel.push(Math.round(zahl(sp.vel[i], 1, 3, 3))); }   // Anschlagstärke je Schritt 1 leise · 2 mittel · 3 laut (fehlt = überall laut)
        if (sp.melodie === true) { r.melodie = true; r.ton = []; for (let i = 0; i < 64; i++) r.ton.push(Math.round(zahl(sp.ton && sp.ton[i], -GRENZEN.tonMax, GRENZEN.tonMax, 0))); }   // Melodie-Spur: Halbtonschritt je Sechzehntel (0 = Originalton des Pads)
        else if (Array.isArray(sp.ton) && sp.ton.some((v) => Math.round(+v) !== 0 && Number.isFinite(+v))) { r.ton = []; for (let i = 0; i < 64; i++) r.ton.push(Math.round(zahl(sp.ton[i], -GRENZEN.tonMax, GRENZEN.tonMax, 0))); }   // Drum-Spur mit Tonhöhe einzelner Schritte (Halbtöne)
        return r;
    }).filter(Boolean).slice(0, MUSTER.spuren);
    return { schritte: MUSTER.schritteListe.includes(m.schritte) ? m.schritte : 16, humanize: m.humanize === true, spuren };
}

export function neuesSet(name, id) {
    const patterns = Array.from({ length: PATTERNS }, neuesMuster);
    return { id: id || ('s' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), name: String(name || 'Set').slice(0, 32), bpm: 120, quant: false, raster: 1, klick: true, muster: patterns[0], patterns, aktiv: 0, arr: neuesArr(), clips: [], pads: {} };
}

export function setBereinigen(s) {
    s = s && typeof s === 'object' ? s : {};
    const pads = {};
    Object.keys(s.pads && typeof s.pads === 'object' ? s.pads : {}).forEach((k) => {
        const i = parseInt(k, 10);
        if (String(i) === k && i >= 0 && i < GRENZEN.pads) pads[k] = padBereinigen(s.pads[k]);
    });
    const roh = Array.isArray(s.patterns) ? s.patterns : null;   // ältere Sets haben nur `muster`: es wird zu P01
    const patterns = Array.from({ length: PATTERNS }, (_, i) => musterBereinigen(roh ? roh[i] : (i === 0 ? s.muster : null)));
    const aktiv = Math.min(PATTERNS - 1, Math.max(0, Math.round(zahl(s.aktiv, 0, PATTERNS - 1, 0))));
    let clips = (Array.isArray(s.clips) ? s.clips : []).map(clipBereinigen).filter(Boolean).slice(0, ARR.clips), arr;
    if (s.arr && typeof s.arr === 'object') arr = arrBereinigen(s.arr, clips);
    else { const alt = arrAusAlt(s, patterns); clips = alt.clips; arr = arrBereinigen(alt.arr, clips); }
    return { id: String(s.id || neuesSet().id), name: String(s.name || 'Set').slice(0, 32), bpm: Math.round(zahl(s.bpm, GRENZEN.bpmMin, GRENZEN.bpmMax, 120) * 10) / 10, quant: s.quant === true, raster: RASTER.includes(s.raster) ? s.raster : 1, klick: s.klick !== false, muster: patterns[aktiv], patterns, aktiv, arr, clips, pads };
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
    const gebraucht = new Set(Object.values(set.pads).map((p) => p.klang).filter(Boolean)); (set.clips || []).forEach((c) => { if (c && c.klang) gebraucht.add(c.klang); });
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
    set.clips = set.clips.filter((c) => da.has(c.klang)); set.arr = arrBereinigen(set.arr, set.clips);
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
        const an = new Array(64).fill(false); let k = 0;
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
