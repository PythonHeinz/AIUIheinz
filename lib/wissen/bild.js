/* lib/wissen/bild.js – Bilder in Wiki-Texten. wikiholen.py schreibt jedes Bild als eigene Zeile „[[img:dateiname.jpg|Beschriftung]]“ in den Text; der Server liefert die Datei aus.
 *   bildZeile(zeile)      -> { name, text } | null
 *   zerlege(text)         -> [{ art: 'text', text } | { art: 'bild', name, text }]   (eine Zeile je Teil, leere Zeilen entfallen)
 *   ohneBilder(text)      -> Text ohne Bildzeilen (für Treffer und für die KI; eine Beschriftung bleibt als „Abbildung: …“)
 *   bildUrl(quelle, name) -> Adresse des Bildes auf dem Server */
const ZEILE = /^\[\[img:([a-z0-9][a-z0-9-]*\.(?:jpg|png|gif|webp))(?:\|(.*))?\]\]$/;
export const bildZeile = (z) => { const m = ZEILE.exec(String(z == null ? '' : z).trim()); return m ? { name: m[1], text: (m[2] || '').trim() } : null; };
export const zerlege = (x) => String(x || '').split('\n').map(z => z.trim()).filter(Boolean).map(z => { const b = bildZeile(z); return b ? { art: 'bild', name: b.name, text: b.text } : { art: 'text', text: z }; });
export const ohneBilder = (x) => String(x || '').split('\n').map(z => { const b = bildZeile(z); return b ? (b.text ? 'Abbildung: ' + b.text : null) : z; }).filter(z => z !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
export const bildUrl = (quelle, name) => '/api/wissen/bild?q=' + encodeURIComponent(quelle) + '&n=' + encodeURIComponent(name);
