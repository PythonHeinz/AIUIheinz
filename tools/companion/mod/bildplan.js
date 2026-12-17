/* Bildanfrage einer Figur: aus den Einstellungen im Admin-Board (Reiter „Bilder“) und einer Szene ein Auftrag für die Bildfunktion. Ohne DOM.
 * Das Senden selbst macht die Bildfunktion des Fundaments (Strang Bild, `image.make`); hier wird nur zusammengesetzt. */
export const STAERKE = ['0.4', '0.6', '0.8', '0.9', '0.95', '1.0', '1.2'];
/* Bildanbieter je Figur: OpenRouter (Bildmodell aus der Liste, kein LoRA) oder WaveSpeed (Bildmodell moss|flux, LoRA möglich). Ein LoRA passt nur zum Basismodell, mit dem es trainiert wurde. */
export const ANBIETER = ['openrouter', 'wavespeed'], BILDMODELLE = ['moss', 'flux'];
export const anbieter = (c) => (c && c.bild && c.bild.anbieter === 'wavespeed' ? 'wavespeed' : 'openrouter');
/* LoRA-Adresse ohne Zugangsdaten: Parameter wie token oder api_key fliegen raus. Ein Token gehört nie in die Figur (Sicherung, Export), sondern nur in Schlüssel-Felder. */
const GEHEIM = /^(token|api[_-]?key|key|access[_-]?token|auth|authorization)$/i;
export function ohneToken(adresse) {
    const s = String(adresse || '').trim(), q = s.indexOf('?');
    if (q < 0) return s;
    const rest = s.slice(q + 1).split('&').filter((x) => { let k = x.split('=')[0]; try { k = decodeURIComponent(k); } catch (e) { /* kaputte Kodierung: roh prüfen */ } return x && !GEHEIM.test(k); });
    return s.slice(0, q) + (rest.length ? '?' + rest.join('&') : '');
}

/* Teile eines Textes, die auf ein Muster passen, fallen weg. Geteilt wird an Satzzeichen und vor „with/and/mit/und“, damit der Rest stehen bleibt. */
function sieben(text, muster) {
    const weg = [];
    const rein = String(text || '').split(/[,;.\n]+/).map((satz) => satz.split(/(?=\s(?:with|and|mit|und)\s)/i).filter((x) => { if (!muster.test(x)) return true; weg.push(x.trim()); return false; }).join('').trim()).filter(Boolean);
    return { rein: rein.join(', '), weg };
}

/* Hilfsmittel gehören in die Szene, nie ins feste Aussehen: sonst sind sie auf jedem Bild, auch wenn sie nicht passen. */
const HILFSMITTEL = /wheel\s?chair|crutch|prosthe(?:sis|ses|tic)|walking (?:frame|stick|cane)|\bwalker\b|rollator|\bcane\b|rollstuhl|krücke|prothese|gehstock|gehhilfe/i;
export const festes = (text) => sieben(text, HILFSMITTEL);

/* Ohne ausdrücklichen Wunsch kein Smartphone im Bild: „selfie“ zieht bei Bildmodellen das Gerät in die Hand. `wunsch` ist die letzte eigene Nachricht. */
export function ohneHandy(szene, wunsch) {
    if (/handy|smart ?phone|\bphone\b|telefon|spiegel|mirror/i.test(String(wunsch || ''))) return szene;
    const s = String(szene || '').replace(/\s*(?:taken |shot )?(?:with|on) (?:a|her|his|my|the) (?:smart ?|cell ?|mobile )?phone(?: camera)?/gi, '').replace(/\b(?:mirror )?selfie\b/gi, 'portrait photo');
    return sieben(s, /\b(?:smart ?phones?|cell ?phones?|mobile phones?|phones?|selfie stick)\b/i).rein;
}

/* { prompt, lora: { name (= Adresse der LoRA-Datei), staerke } | null } oder null, wenn Bilder für diese Figur aus sind oder keine Szene da ist.
 * Reihenfolge im Prompt: Auslösewort, festes Aussehen, Szene; so bleibt die Figur auf allen Bildern gleich beschrieben. */
export function anfrage(c, szene) {
    const b = c && c.bild, s = String(szene || '').trim();
    if (!b || !b.an || !s) return null;
    const detail = /^close-?up of\b/i.test(s); // Detailwunsch (nur Fuß, Hände): kein festes Aussehen, sonst kommt wieder die ganze Person ins Bild
    const prompt = (detail ? [s] : [b.ausloeser, festes(b.aussehen).rein, s]).map((x) => String(x || '').trim()).filter(Boolean).join(', ');
    const staerke = Math.min(1.5, Math.max(0, Number(b.staerke))) || 0.8, name = ohneToken(b.lora);
    return { prompt, lora: name ? { name, staerke } : null };
}

/* Fester Startwert je Person (nur WaveSpeed): leer oder keine ganze Zahl im gültigen Bereich heißt „jedes Mal neu“ (null). */
export function seed(c) {
    const t = String((c && c.bild && c.bild.seed) || '').trim();
    return /^\d+$/.test(t) && Number(t) <= 2147483647 ? Number(t) : null;
}
/* Bilder, die die Figur heute (Ortszeit) erzeugt hat, und das Tageslimit (Standard 10). */
export const LIMITS = ['3', '10', '30'];
export const limit = (c) => { const n = parseInt(c && c.bild && c.bild.limit, 10); return n > 0 ? n : 10; };
export function heute(verlauf, jetzt) {
    const a = new Date(jetzt); a.setHours(0, 0, 0, 0);
    return (Array.isArray(verlauf) ? verlauf : []).filter((m) => m && m.erzeugt && m.zeit >= a.getTime()).length;
}
export const uebrig = (c, verlauf, jetzt) => Math.max(0, limit(c) - heute(verlauf, jetzt));

/* Warum geht es nicht? Leer = es geht. Gründe: 'aus' (Bilder aus), 'modell' (kein OpenRouter-Bildmodell; bei WaveSpeed hat die Figur immer eines), 'keins' (Tageslimit erreicht). */
export function grund(c, verlauf, jetzt) {
    const b = c && c.bild;
    if (!b || !b.an || c.typ === 'selbst') return 'aus';
    if (anbieter(c) === 'openrouter' && !String(b.modell || '').trim()) return 'modell';
    return uebrig(c, verlauf, jetzt) ? '' : 'keins';
}
