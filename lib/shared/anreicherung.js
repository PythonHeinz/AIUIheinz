/* lib/shared/anreicherung.js – Anreicherung der Modelle mit Angaben aus Fremdquellen (data/model_enrichment.json), gemeinsam für
 * Modellkompass und Seite Modelle. Reine Funktionen und ein Lader, kein DOM.
 *
 *   slug(name)                 -> normalisierter Schlüssel (gleiche Regeln wie scripts/sync_benchmarks.py; Tabelle: tests/anreicherung/slug_faelle.json)
 *   finde(enr, name)           -> Eintrag oder null (genau, dann ohne Größe, dann Aliastabelle)
 *   eignung(eintrag, zweck)    -> { score: 0..100, quelle } oder null
 *   zensur(eintrag)            -> { wert: offen | moderat | streng, quelle, w10 } oder null
 *   ladeAnreicherung()         -> Promise<enr> (Server, sonst letzter Stand im Speicher, sonst leer); wirft nie
 * Offline-Regel: ohne Server oder Datei gilt der letzte gespeicherte Stand; ohne den auch nichts, ohne Fehlermeldung. */
const SPEICHER = 'heinz_anreicherung_stand';
const WEG = ['it', 'instruct', 'chat', 'hf', 'preview', 'latest', 'free', 'fp16', 'gguf', 'awq', 'gptq', 'beta', 'exp'];

export function slug(name) {
    let s = String(name || '').toLowerCase().trim().replace(/^models\//, '');
    s = s.slice(s.lastIndexOf('/') + 1).replace(/:/g, '-').replace(/_/g, '-');
    s = s.replace(/-(\d{4}-\d{2}-\d{2}|\d{8}|\d{4})(?=-|$)/g, '');
    const teile = s.split('-').filter((x) => x && WEG.indexOf(x) < 0 && !/^q\d/.test(x) && !/^int\d/.test(x)), aus = [];
    for (const x of teile) {   // „gemma-3“ -> „gemma3“, aber Größen („-27b“) behalten ihren Strich
        if (aus.length && /^\d/.test(x) && !/^\d+(\.\d+)?b$/.test(x) && /[a-z]$/.test(aus[aus.length - 1])) aus[aus.length - 1] += x; else aus.push(x);
    }
    return aus.join('-');
}
const OHNE_GROESSE = /-\d+(\.\d+)?b$/;
export function basis(s) { return String(s).replace(OHNE_GROESSE, ''); }

export function leer() { return { version: 1, stand: null, quellen: {}, aliase: {}, modelle: {} }; }

export function finde(enr, name) {
    if (!enr || !enr.modelle) return null;
    let s = slug(name);
    const al = enr.aliase || {};
    if (al[s]) s = al[s];
    return enr.modelle[s] || enr.modelle[basis(s)] || null;
}
export function eignung(eintrag, zweck) {
    const x = eintrag && eintrag.eignung && eintrag.eignung[zweck];
    return x && typeof x.score === 'number' ? { score: x.score, quelle: x.quelle || '' } : null;
}
export function zensur(eintrag) {
    const z = eintrag && eintrag.zensur;
    return z && ['offen', 'moderat', 'streng'].indexOf(z.wert) >= 0 ? { wert: z.wert, quelle: z.quelle || '', w10: z.w10 === undefined ? null : z.w10 } : null;
}
export async function ladeAnreicherung() {
    try {
        const r = await fetch('/api/anreicherung');
        if (r.ok) {
            const d = await r.json();
            if (d && d.modelle && Object.keys(d.modelle).length) { try { localStorage.setItem(SPEICHER, JSON.stringify(d)); } catch (e) { /* Speicher voll oder gesperrt */ } return d; }
        }
    } catch (e) { /* offline oder Server ohne Endpunkt */ }
    try { const v = JSON.parse(localStorage.getItem(SPEICHER) || 'null'); if (v && v.modelle) return v; } catch (e) { /* kein Stand */ }
    return leer();
}
