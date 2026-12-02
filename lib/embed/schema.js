/* lib/embed/schema.js – Aufgaben-Präfixe der Einbettungsmodelle (asymmetrisch: Dokument und Frage bekommen verschiedene Vorsätze).
 * Das Schema steht im Index; ein anderes Schema macht den Index ungültig. Quellen: Modellkarten (EmbeddingGemma 1: „title: … | text: …“ und „task: search result | query: …“;
 * nomic-embed-text: „search_document: “ und „search_query: “). EmbeddingGemma 2 (Doku LiteRT-LM, 02.12.2026): „task: search result | text: “ (Dokument) und „task: search query | text: “ (Frage), Leerraum vorher abschneiden. */
const SCHEMEN = {
    gemma2: { id: 'gemma2-aufgabe', dok: (text) => 'task: search result | text: ' + String(text).trim(), frage: (q) => 'task: search query | text: ' + String(q).trim() },
    gemma: { id: 'gemma-aufgabe', dok: (text, titel) => 'title: ' + (titel || 'none') + ' | text: ' + text, frage: (q) => 'task: search result | query: ' + q },
    nomic: { id: 'nomic-search', dok: (text) => 'search_document: ' + text, frage: (q) => 'search_query: ' + q },
    keins: { id: 'ohne', dok: (text, titel) => (titel ? titel + '\n' : '') + text, frage: (q) => q }
};
export function schemaFuer(modell) {
    const m = String(modell || '').toLowerCase();
    if (/embedding-?gemma[-_]?(2|v2)/.test(m)) return SCHEMEN.gemma2;
    if (/embedding-?gemma/.test(m)) return SCHEMEN.gemma;
    if (/nomic/.test(m)) return SCHEMEN.nomic;
    return SCHEMEN.keins;
}
