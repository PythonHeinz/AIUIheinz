/* lib/embed/schema.js – Aufgaben-Präfixe der Einbettungsmodelle (asymmetrisch: Dokument und Frage bekommen verschiedene Vorsätze).
 * Das Schema steht im Index; ein anderes Schema macht den Index ungültig. Quellen: Modellkarten (EmbeddingGemma 1: „title: … | text: …“ und „task: search result | query: …“;
 * nomic-embed-text: „search_document: “ und „search_query: “). EmbeddingGemma 2: Wortlaut vor der Messung an der Modellkarte prüfen (hier wie Fassung 1, Annahme). */
const SCHEMEN = {
    gemma: { id: 'gemma-aufgabe', dok: (text, titel) => 'title: ' + (titel || 'none') + ' | text: ' + text, frage: (q) => 'task: search result | query: ' + q },
    nomic: { id: 'nomic-search', dok: (text) => 'search_document: ' + text, frage: (q) => 'search_query: ' + q },
    keins: { id: 'ohne', dok: (text, titel) => (titel ? titel + '\n' : '') + text, frage: (q) => q }
};
export function schemaFuer(modell) {
    const m = String(modell || '').toLowerCase();
    if (/embeddinggemma|embedding-gemma/.test(m)) return SCHEMEN.gemma;
    if (/nomic/.test(m)) return SCHEMEN.nomic;
    return SCHEMEN.keins;
}
