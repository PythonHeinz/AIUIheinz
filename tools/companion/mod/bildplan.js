/* Bildanfrage einer Figur: aus den Einstellungen im Admin-Board (Reiter „Bilder“) und einer Szene ein Auftrag für die Bildfunktion. Ohne DOM.
 * Das Senden selbst macht die Bildfunktion des Fundaments (Strang Bild, `image.make`); hier wird nur zusammengesetzt. */
export const STAERKE = ['0.4', '0.6', '0.8', '1.0', '1.2'];

/* { prompt, lora: { name, staerke } | null } oder null, wenn Bilder für diese Figur aus sind oder keine Szene da ist.
 * Reihenfolge im Prompt: Auslösewort, festes Aussehen, Szene; so bleibt die Figur auf allen Bildern gleich beschrieben. */
export function anfrage(c, szene) {
    const b = c && c.bild, s = String(szene || '').trim();
    if (!b || !b.an || !s) return null;
    const prompt = [b.ausloeser, b.aussehen, s].map((x) => String(x || '').trim()).filter(Boolean).join(', ');
    const staerke = Math.min(1.5, Math.max(0, Number(b.staerke))) || 0.8, name = String(b.lora || '').trim();
    return { prompt, lora: name ? { name, staerke } : null };
}
