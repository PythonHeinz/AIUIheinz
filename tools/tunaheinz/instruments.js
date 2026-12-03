/* tools/tunaheinz/instruments.js – Instrumentendaten. Instrumente sind JSON-Dateien in instruments/ (Format wie in Gitarren Heinz, docs/TUNAHEINZ.md).
   Neue Instrumente und Stimmungen brauchen keine Codeänderung: Datei anlegen, in instruments/index.json eintragen. */
import { pick } from './i18n.js';

export const list = () => fetch('instruments/index.json').then((r) => {
    if (!r.ok) throw new Error('instruments/index.json');
    return r.json();
});

// Fehlerliste (leer = gültig)
export function validate(inst) {
    const e = [];
    const ld = (o) => o && typeof o.de === 'string' && o.de && typeof o.en === 'string' && o.en;
    if (!inst || typeof inst !== 'object') return ['kein Objekt'];
    if (!/^[a-z0-9-]+$/.test(inst.id || '')) e.push('id');
    if (!ld(inst.name)) e.push('name de/en');
    if (inst.referenceNote !== 'A4') e.push('referenceNote muss A4 sein');
    if (!Array.isArray(inst.strings) || !inst.strings.length) { e.push('strings'); return e; }
    const ids = {};
    inst.strings.forEach((s, i) => {
        if (!/^[a-z0-9]+$/.test(s.id || '')) e.push('strings[' + i + '].id');
        if (ids[s.id]) e.push('doppelte id ' + s.id);
        ids[s.id] = true;
        if (typeof s.note !== 'string' || !/^[A-G]#?-?\d$/.test(s.note)) e.push('strings[' + i + '].note');
        if (!Number.isInteger(s.semitones)) e.push('strings[' + i + '].semitones');
        if (!ld(s.label)) e.push('strings[' + i + '].label de/en');
    });
    const dt = inst.detect;   // optional: Suchbereiche der Tonerkennung je Instrument (Halbtöne), sonst Vorgaben aus dsp.js
    if (dt !== undefined) {
        if (!dt || typeof dt !== 'object') e.push('detect');
        else ['manualSpan', 'autoSpan'].forEach((k) => { if (dt[k] !== undefined && !(typeof dt[k] === 'number' && dt[k] > 0 && dt[k] <= 6)) e.push('detect.' + k); });
    }
    const h = inst.headstock;
    if (h) {
        const used = [].concat(h.left || [], h.right || []);
        if (used.length !== inst.strings.length) e.push('headstock: Anzahl Mechaniken passt nicht zu strings');
        used.forEach((id) => { if (!ids[id]) e.push('headstock: unbekannte Saite ' + id); });
        if (new Set(used).size !== used.length) e.push('headstock: Saite doppelt');
    }
    return e;
}

export const load = (id) => fetch('instruments/' + id + '.json').then((r) => {
    if (!r.ok) throw new Error('instruments/' + id);
    return r.json();
}).then((inst) => {
    const err = validate(inst);
    if (err.length) throw new Error('Instrument ' + id + ': ' + err.join('; '));
    return inst;
});

// Frequenz einer Saite bei Bezugston refHz (A4)
export const freq = (semitones, refHz) => refHz * Math.pow(2, semitones / 12);
// Saiten mit berechneter Frequenz; Reihenfolge wie in der Datei (tief nach hoch)
export const resolve = (inst, refHz) => inst.strings.map((s) => ({ id: s.id, note: s.note, semitones: s.semitones, label: s.label, freq: freq(s.semitones, refHz) }));
// Beschriftung der Saite in der aktuellen Sprache (H/B folgt der Sprache)
export const label = (s) => pick(s.label);
