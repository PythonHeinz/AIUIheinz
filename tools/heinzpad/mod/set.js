/* tools/heinzpad/mod/set.js – reine Datenlogik von heinzPAD: Pad, Set, Taktraster, Zuschnitt, Export und Import. Kein DOM, kein Audio, keine Importe (deshalb ohne Browser testbar,
 * tests/test_heinzpad_phase1.py). ES module, Ebene 0.
 *   Pad: { name, farbe 0..7, klang: id|null, modus: 'einmal'|'halten'|'schleife'|'ein-aus', vol 0..1, start s, ende s|null, fadeIn ms, fadeOut ms, ton Halbtöne -24..24 }
 *   Set: { id, name, bpm 40..240, quant: bool, pads: { "0".."63": Pad } }   64 Pads = 4 Bänke zu 16 (4 × 4)
 * Zuschnitt, Fade, Lautstärke, Tonhöhe sind Einstellungen am Pad; die Rohdatei des Klangs bleibt unverändert (Regel „Originale bleiben“). */

export const GRENZEN = { pads: 64, bank: 16, bpmMin: 40, bpmMax: 240, tonMax: 24, fadeMaxMs: 5000, padSekunden: 60, loopSekunden: 180, aufnahmeSekunden: 30, speicherWarnMB: 150 };
export const MODI = ['einmal', 'halten', 'schleife', 'ein-aus'];
export const FARBEN = 8;

const zahl = (v, lo, hi, vorgabe) => { const n = typeof v === 'string' ? parseFloat(v) : v; return typeof n === 'number' && isFinite(n) ? Math.min(hi, Math.max(lo, n)) : vorgabe; };

export function neuesPad(teil) {
    const p = { name: '', farbe: 0, klang: null, modus: 'einmal', vol: 0.8, start: 0, ende: null, fadeIn: 0, fadeOut: 0, ton: 0 };
    return Object.assign(p, teil || {});
}

export function padBereinigen(p) {
    p = p && typeof p === 'object' ? p : {};
    const ende = p.ende === null || p.ende === undefined ? null : zahl(p.ende, 0, 3600, null);
    const start = zahl(p.start, 0, 3600, 0);
    return {
        name: String(p.name || '').slice(0, 24), farbe: Math.round(zahl(p.farbe, 0, FARBEN - 1, 0)), klang: typeof p.klang === 'string' && p.klang ? p.klang : null,
        modus: MODI.includes(p.modus) ? p.modus : 'einmal', vol: zahl(p.vol, 0, 1, 0.8), start: ende !== null && start >= ende ? 0 : start, ende,
        fadeIn: Math.round(zahl(p.fadeIn, 0, GRENZEN.fadeMaxMs, 0)), fadeOut: Math.round(zahl(p.fadeOut, 0, GRENZEN.fadeMaxMs, 0)), ton: Math.round(zahl(p.ton, -GRENZEN.tonMax, GRENZEN.tonMax, 0)),
    };
}

export function neuesSet(name, id) {
    return { id: id || ('s' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), name: String(name || 'Set').slice(0, 32), bpm: 120, quant: false, pads: {} };
}

export function setBereinigen(s) {
    s = s && typeof s === 'object' ? s : {};
    const pads = {};
    Object.keys(s.pads && typeof s.pads === 'object' ? s.pads : {}).forEach((k) => {
        const i = parseInt(k, 10);
        if (String(i) === k && i >= 0 && i < GRENZEN.pads) pads[k] = padBereinigen(s.pads[k]);
    });
    return { id: String(s.id || neuesSet().id), name: String(s.name || 'Set').slice(0, 32), bpm: Math.round(zahl(s.bpm, GRENZEN.bpmMin, GRENZEN.bpmMax, 120)), quant: s.quant === true, pads };
}

export const padHolen = (set, i) => padBereinigen(set.pads[String(i)] || neuesPad());

/** Nächster Schlag des Taktrasters ab `jetzt` (Sekunden der Audiouhr); `anker` ist der Zeitpunkt von Schlag 0. */
export function naechsterSchlag(jetzt, anker, bpm) {
    const d = 60 / zahl(bpm, GRENZEN.bpmMin, GRENZEN.bpmMax, 120), n = Math.ceil((jetzt - anker) / d - 1e-9);
    return anker + Math.max(0, n) * d;
}

/** Abspielplan eines Pads für einen Puffer der Länge `dauer` (Sekunden): Ausschnitt, Tempofaktor aus der Tonhöhe, Dauer auf der Uhr. */
export function plan(pad, dauer) {
    pad = padBereinigen(pad);
    const start = Math.min(pad.start, Math.max(0, dauer - 0.001)), ende = Math.min(pad.ende === null ? dauer : pad.ende, dauer);
    const laenge = Math.max(0.001, ende - start), rate = Math.pow(2, pad.ton / 12);
    return { start, ende, laenge, rate, uhr: laenge / rate, fadeIn: pad.fadeIn / 1000, fadeOut: Math.min(pad.fadeOut / 1000, laenge / rate / 2) };
}

/** Grobe Größe der dekodierten Puffer in MB (Gleitkomma, 4 Byte je Wert) – Grundlage der Speicherwarnung (Vorschlag in docs/HEINZPAD_PHASE0.md 6). */
export function puffergroesseMB(klaenge) {
    return Math.round(klaenge.reduce((n, k) => n + (k.dauer || 0) * (k.rate || 44100) * (k.kanaele || 2) * 4, 0) / 1048576 * 10) / 10;
}

/** Dateien eines Exports: { format: 'heinzpad-set', version: 1, set, klaenge: [{ id, name, art, ki, modell, prompt, mime, data (Base64) }] } */
export function exportBauen(set, klaenge) {
    const gebraucht = new Set(Object.values(set.pads).map((p) => p.klang).filter(Boolean));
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
    return { ok: true, set, klaenge, fehler: null };
}
