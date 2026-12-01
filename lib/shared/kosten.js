/* lib/shared/kosten.js – Kostenschätzung und Kosten danach für Bildaufrufe (Auftrag Bild, Haltung der App: niemandem das Geld aus der Tasche ziehen).
 * ES module (docs/MODULE.md), Blatt: importiert nichts, rechnet nur. Preise kommen ausschließlich aus Anbieterangaben:
 * `mediaPrices` in lib/capabilities.json (Google) oder, bei OpenRouter, aus dem Modelldatensatz der Modellliste (`pricing`). Fehlt etwas: „Preis unbekannt“, nie raten.
 *   preisFuer(daten, anbieter, modell, meta)  -> { inMio, outMio, bild, quelle } | null   USD je Million Token bzw. je Eingabebild; fehlende Felder null
 *   schaetzeLesen(preis, o)    -> { usd|null, nBilder, tokensIn, tokensOut, schaetzung: true }     o = { bilder: [{ w, h }], zeichen, ausgabeToken }
 *   schaetzeErzeugen(preis, o) -> { usd|null, schaetzung: true }                                  o = { groesse: '1K', anzahl: 1 }  (Preis je Bild nach Größe)
 *   schaetzeKlang(preis, o)    -> { usd|null, schaetzung: false }                                    o = { anzahl: 1 }  (Festpreis je Klang oder Lied, Lyria)
 *   kostenNachher(preis, stats, nutzung) -> { usd|null, quelle: 'anbieter'|'tokens'|null }          `nutzung.cost` (OpenRouter) hat Vorrang vor Token mal Preis
 *   formatUsd(usd, sprache)    -> '0,0040 $' / '$0.0040'; null -> 'Preis unbekannt' / 'price unknown'
 * Die Token je Foto nennt keine Anbieterseite für die aktuellen Modelle (capabilities.json mediaPrices.imageTokens, unbekannt): Die Schätzung nimmt darum eine
 * Obergrenze von einem Token je 750 Pixel und heißt „Schätzung“; echte Werte liefert danach die Antwort. */

const PIXEL_JE_TOKEN = 750, ZEICHEN_JE_TOKEN = 3, AUSGABE_VORGABE = 500;

const zahl = (v) => { const n = typeof v === 'string' ? parseFloat(v) : v; return typeof n === 'number' && isFinite(n) && n >= 0 ? n : null; };   // -1 (hängt vom Anbieter ab) und Fehlendes = unbekannt

export function preisFuer(daten, anbieter, modell, meta) {
    const id = String(modell || '').replace(/^models\//, '').toLowerCase();
    if (meta && meta.pricing) {   // OpenRouter: Preise vom Anbieter, je Token (USD); nichts wird gepflegt
        const pi = zahl(meta.pricing.prompt), po = zahl(meta.pricing.completion), pb = zahl(meta.pricing.image);
        return { inMio: pi === null ? null : pi * 1e6, outMio: po === null ? null : po * 1e6, bild: pb, quelle: 'anbieter' };
    }
    const items = daten && daten.mediaPrices && daten.mediaPrices.items;
    if (!items || !anbieter) return null;   // jede Engine: ein Custom-Ziel kann auf Google zeigen; Treffer nur über den Modellnamen
    let best = null;
    items.forEach((i) => { [i.id].concat(i.names || []).forEach((n) => { if (id.indexOf(n) === 0 && (!best || n.length > best.len)) best = Object.assign({}, i, { len: n.length }); }); });   // `names`: Zweitnamen eines Modells, z. B. nano-banana-pro-preview
    if (!best) return null;
    return { item: best, inMio: best.kind === 'vision_read' ? zahl(best.usd.in) : null, outMio: best.kind === 'vision_read' ? zahl(best.usd.out) : null,
        bild: null, bildPreise: best.kind === 'image_out' ? best.usd : null, quelle: 'preisliste' };
}

export function schaetzeLesen(preis, o) {
    o = o || {};
    const bilder = o.bilder || [], pix = bilder.reduce((n, b) => n + (b.w || 0) * (b.h || 0), 0);
    const tokensIn = Math.ceil(pix / PIXEL_JE_TOKEN) + Math.ceil((o.zeichen || 0) / ZEICHEN_JE_TOKEN), tokensOut = o.ausgabeToken || AUSGABE_VORGABE;
    let usd = null;
    if (preis && preis.inMio !== null && preis.outMio !== null) {
        usd = (tokensIn * preis.inMio + tokensOut * preis.outMio) / 1e6;
        if (preis.bild) usd += preis.bild * bilder.length;
    }
    return { usd: usd, nBilder: bilder.length, tokensIn: tokensIn, tokensOut: tokensOut, schaetzung: true };
}

export function schaetzeErzeugen(preis, o) {
    o = o || {};
    const n = o.anzahl || 1, g = o.groesse || '1K';
    let je = null;
    if (preis && preis.bildPreise) je = zahl(preis.bildPreise[g] !== undefined ? preis.bildPreise[g] : preis.bildPreise['1K']);
    else if (preis && preis.bild) je = preis.bild;
    return { usd: je === null ? null : je * n, schaetzung: true };
}

/* Klang oder Musik (heinzPAD, Funktionsplatz music.make): Google nennt einen Festpreis je Anfrage (`usd.perSong` in mediaPrices), unabhängig von der Länge innerhalb der Grenze.
 * o = { anzahl: 1 }  ->  { usd|null, schaetzung: false }   unbekannter Preis: usd null („Preis unbekannt“), nie raten. */
export function schaetzeKlang(preis, o) {
    o = o || {};
    const n = o.anzahl || 1, it = preis && preis.item;
    const je = it && it.kind === 'music' && it.usd ? zahl(it.usd.perSong) : null;
    return { usd: je === null ? null : je * n, schaetzung: false };
}

export function kostenNachher(preis, stats, nutzung) {
    if (nutzung && zahl(nutzung.cost) !== null) return { usd: zahl(nutzung.cost), quelle: 'anbieter' };
    if (preis && stats && preis.inMio !== null && preis.outMio !== null && (stats.promptTokens || stats.outputTokens)) {
        const out = (stats.outputTokens || 0) + (stats.reasoningTokens || 0);
        return { usd: ((stats.promptTokens || 0) * preis.inMio + out * preis.outMio) / 1e6, quelle: 'tokens' };
    }
    return { usd: null, quelle: null };
}

export function formatUsd(usd, sprache) {
    const de = sprache === 'de';
    if (usd === null || usd === undefined) return de ? 'Preis unbekannt' : 'price unknown';
    const s = usd < 0.1 ? usd.toFixed(4) : usd.toFixed(3);   // Cent-Bruchteile sichtbar: ein Bild kostet oft nur etwa 0,04 $
    return de ? s.replace('.', ',') + ' $' : '$' + s;
}
