/* lib/shared/vorlage.js – Meldung, wenn ein Vorlagenbild (Bild plus Anweisung) bei einem Bildmodell oder Vermittler nicht geht (22.12.2026).
 * Rein (kein DOM). vorlageFehler(e, spr, hatBild) -> Text | null: null heißt „kein Fall für diese Meldung“, der Aufrufer zeigt dann die Meldung des Anbieters.
 * Jeder Vermittler und jedes Bildmodell bleibt wählbar; geht das Vorlagenbild nicht, sagt die Meldung, was der Benutzer tun kann. */
const T = {
    en: {
        unsupported: 'This image model or provider cannot use a template image. Pick another image model (for example a Nano Banana edit model) or another provider (Google AI Studio, OpenRouter or WaveSpeed edit models), or remove the attached image to create a new picture from text.',
        refused: 'The provider did not accept the template image. This model may not support it: try another image model or choose another provider, or remove the attached image.'
    },
    de: {
        unsupported: 'Dieses Bildmodell oder dieser Vermittler kann kein Vorlagenbild verwenden. Wähle ein anderes Bildmodell (zum Beispiel ein Nano-Banana-Edit-Modell) oder einen anderen Vermittler (Google AI Studio, OpenRouter oder WaveSpeed-Edit-Modelle), oder entferne das angehängte Bild, um ein neues Bild aus Text zu erzeugen.',
        refused: 'Der Anbieter hat das Vorlagenbild nicht angenommen. Möglicherweise unterstützt dieses Modell es nicht: Probiere ein anderes Bildmodell oder wähle einen anderen Vermittler, oder entferne das angehängte Bild.'
    }
};
export function vorlageFehler(e, spr, hatBild) {
    const t = T[spr === 'de' ? 'de' : 'en'];
    if (e && e.code === 'EDIT_UNSUPPORTED') return t.unsupported;
    if (hatBild && e && e.code === 'HTTP' && [400, 404, 415, 422].indexOf(e.http) >= 0) return (e.message ? e.message + '\n' : '') + t.refused;
    if (hatBild && e && e.code === 'UPLOAD') return (e.message ? e.message + '\n' : '') + t.refused;
    return null;
}
