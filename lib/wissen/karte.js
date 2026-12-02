/* lib/wissen/karte.js – Die „Wissenskarte“: eine Seite in immer gleicher Form, gleich aus welcher Quelle (Wikipedia, Nischen-Wiki, Mein Wiki).
 *   Felder: id, titel, typ, domaene, quelle { name, url, stand }, kennzahlen [{ key, val, einheit }], inhalt, medien [{ datei, caption }], tags, verweise (IDs)
 *   TYPEN = begriff | komponente | anleitung | stoerung | rezept | notiz | kommentar      DOMAENEN: siehe quelle.js
 *   slug(titel) -> Kurzform für die ID      praefixVon(quelle) -> Kürzel der Quelle (wikipedia, meinwiki, t4wiki …)      idVon(quelle, titel) -> „t4wiki:zuheizer“
 *   karte(eintrag, quelle) -> Wissenskarte. Importierte Einträge tragen nur { t, x }: ID, Domäne und Typ kommen aus der Quelle und aus Standardwerten (Typ „begriff“),
 *   damit nichts je Eintrag gespeichert werden muss (4,6 Millionen Wikipedia-Einträge). Mein Wiki speichert typ, domaene, kennzahlen, medien und tags je Seite.
 *   normKennzahlen(x) -> geprüfte Liste (Name-Wert-Paare, auch aus Text „Name: Wert“ je Zeile)      kennzahlenText(liste) -> Text „Name: Wert“ je Zeile */
import { keyOf } from './schluessel.js';
import { DOMAENEN, STANDARD_DOMAENE, ART, EIGEN_ID, linkZu } from './quelle.js';
import { bildZeile } from './bild.js';

export const TYPEN = ['begriff', 'komponente', 'anleitung', 'stoerung', 'rezept', 'notiz', 'kommentar'];
export const slug = (titel) => keyOf(titel).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'seite';
export function praefixVon(q) {
    if (!q) return 'quelle';
    if (q.praefix) return q.praefix;
    if (q.art === ART.EIGEN || q.id === EIGEN_ID) return 'meinwiki';
    if (q.wikipedia) return 'wikipedia';
    return String(q.id || 'quelle').replace(/-(?:jsonl|json|txt|gz)\b/g, '').replace(/[^a-z0-9]+/g, '').slice(0, 20) || 'quelle';
}
export const idVon = (q, titel) => praefixVon(q) + ':' + slug(titel);

export function normKennzahlen(x) {
    const l = typeof x === 'string' ? x.split('\n').map(z => { const i = z.indexOf(':'); return i > 0 ? { key: z.slice(0, i), val: z.slice(i + 1) } : null; }) : Array.isArray(x) ? x : [];
    return l.filter(k => k && String(k.key || '').trim() && String(k.val == null ? '' : k.val).trim())
        .map(k => ({ key: String(k.key).trim().slice(0, 80), val: String(k.val).trim().slice(0, 200), einheit: String(k.einheit || '').trim().slice(0, 20) })).slice(0, 60);
}
export const kennzahlenText = (l) => (l || []).map(k => k.key + ': ' + k.val + (k.einheit && !String(k.val).includes(k.einheit) ? ' ' + k.einheit : '')).join('\n');

export function karte(e, q) {
    e = e || {};
    const titel = String(e.t != null ? e.t : e.titel || ''), inhalt = String(e.x != null ? e.x : e.inhalt || '');
    const medien = Array.isArray(e.medien) ? e.medien.filter(m => m && m.datei) : inhalt.split('\n').map(bildZeile).filter(Boolean).map(b => ({ datei: b.name, caption: b.text }));
    const verweise = Array.isArray(e.verweise) ? e.verweise : (e.links || []).map(l => idVon(q, l));
    const quelleDomaene = q && DOMAENEN.includes(q.domaene) ? q.domaene : STANDARD_DOMAENE;
    return {
        id: e.id || idVon(q, titel), titel,
        typ: TYPEN.includes(e.typ) ? e.typ : 'begriff',
        domaene: DOMAENEN.includes(e.domaene) ? e.domaene : quelleDomaene,
        quelle: { name: q ? q.name : '', url: (q && (q.url || linkZu(q, titel))) || '', stand: q ? q.stand || '' : '' },
        kennzahlen: normKennzahlen(e.kennzahlen), inhalt, medien, tags: e.tags || [], verweise
    };
}
