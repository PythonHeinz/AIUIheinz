/* lib/shared/modellquelle.js – gemeinsame Quelle der Modellseiten (tools/models „Modelle“ und tools/modellkompass).
 * Beide Seiten bekommen hier dieselben Roh-Angaben je Modell (Kontext, Preis, Ein- und Ausgabe, Denken, LoRA) und dieselben Bildmodell-Listen.
 * Kein DOM; das Netz nur über HeinzProviders (PV), das die Sperre „Online erlauben“ und den Schlüssel selbst prüft.
 *
 *   orFelder(record, id)        OpenRouter-Eintrag der Modellliste -> Roh-Angaben
 *   rohText(PV, p, id)          Roh-Angaben eines Textmodells (OpenRouter-Eintrag, Google-Metadaten)
 *   loraInfo(p, id)             { wert: 'ja' | 'nein' | 'wahrscheinlich' | 'unbekannt', quelle: 'endpoint' | 'schema' | 'schemaNein' | 'name' | 'none' | null } für ein Bildmodell
 *   rohBild(p, id)              Roh-Angaben eines Bildmodells (für anreichern() des Modellkompass)
 *   bildModelle(PV, p, online)  Bildmodelle eines reinen Bildanbieters: feste Liste plus – mit Schlüssel – die Liste des Anbieters
 *                               -> { ids, quelle: 'fest' | 'live' | 'fehler' | 'unlesbar', anzahl, gesamt, fehler, felder, details: { id: { name, type, price, params, lora } } }
 */

// OpenRouter: Preis je Mio. Token, Kontext, Ein- und Ausgabearten, Denken, gratis, Ablauf
export function orFelder(r, id) {
    const roh = {};
    if (!r) return roh;
    const pr = r.pricing || {}, num = (x) => (x === undefined || x === null || x === '' || Number(x) < 0 || isNaN(Number(x)) ? null : Number(x) * 1e6);
    const a = num(pr.prompt), b = num(pr.completion);
    if (a !== null && b !== null) roh.preis = { in: Math.round(a * 1e4) / 1e4, out: Math.round(b * 1e4) / 1e4 };
    if (r.context_length) roh.ctx = r.context_length;
    const ar = r.architecture || {};
    if (Array.isArray(ar.input_modalities)) roh.in = ar.input_modalities;
    if (Array.isArray(ar.output_modalities)) roh.out = ar.output_modalities;
    if (Array.isArray(r.supported_parameters)) roh.denken = r.supported_parameters.indexOf('reasoning') >= 0 || r.supported_parameters.indexOf('include_reasoning') >= 0;
    if (/:free$/.test(id)) roh.gratis = true;
    if (r.expiration_date) roh.ablauf = true;
    return roh;
}

export function rohText(PV, p, id) {
    const roh = { v: p.id, id };
    if (p.id === 'openrouter') {
        Object.assign(roh, orFelder(PV.modelRecord(p.id, id), id));
    } else if (p.format === 'gemini' || String(p.baseUrl).indexOf('generativelanguage.googleapis.com') >= 0) {
        const m = PV.modelMeta(id);
        if (m) { if (m.inputTokenLimit) roh.ctx = m.inputTokenLimit; if (m.thinking !== null && m.thinking !== undefined) roh.denken = m.thinking; }
    }
    return roh;
}

// LoRA bei Bildmodellen. „ja“ nur mit Beleg; ein „lora“ im Namen allein ist ein Namenshinweis („wahrscheinlich“); ohne Quelle „unbekannt“.
// Belege: die festen Modelle des Bildanbieters nutzen die LoRA-Endpunkte (lib/providers.js, docs/SCHNITTSTELLEN.md 25); die anderen Wege der App
// (Google, OpenRouter, Custom) reichen kein LoRA durch (P.generate: LORA_UNSUPPORTED).
export function loraInfo(p, id, detail) {
    const feste = (p && p.models) || [];
    if (p && p.lora) {
        if (feste.indexOf(id) >= 0) return { wert: 'ja', quelle: 'endpoint' };
        // Das Schema aus der Liste des Anbieters ist der beste Beleg: nennt es ein LoRA-Feld, ist es „ja“, nennt es keines, „nein“.
        if (detail && detail.lora === true) return { wert: 'ja', quelle: 'schema' };
        if (detail && detail.lora === false) return { wert: 'nein', quelle: 'schemaNein' };
        if (/lora/i.test(String(id))) return { wert: 'wahrscheinlich', quelle: 'name' };
        return { wert: 'unbekannt', quelle: null };
    }
    return { wert: 'nein', quelle: 'none' };
}

export function rohBild(p, id, detail) {
    const l = loraInfo(p, id, detail).wert;
    return { v: p.id, id, art: 'bild', lora: l === 'ja' ? true : l === 'nein' ? false : null };
}

export async function bildModelle(PV, p, online) {
    const fest = (p.models || []).slice();
    const r = { ids: fest, quelle: 'fest', anzahl: 0, gesamt: 0, fehler: '', felder: [], details: {} };
    if (!online || !PV.getKey(p.id) || !PV.wavespeedModelList || p.id !== 'wavespeed') return r;
    try {
        const l = await PV.wavespeedModelList();
        r.gesamt = l.total; r.anzahl = l.models.length; r.felder = l.sample || []; r.details = l.details || {};
        if (!l.models.length) { r.quelle = 'unlesbar'; return r; }
        r.ids = fest.concat(l.models.filter((m) => fest.indexOf(m) < 0));
        r.quelle = 'live';
    } catch (e) { r.quelle = 'fehler'; r.fehler = e && e.message ? e.message : String(e); }
    return r;
}
