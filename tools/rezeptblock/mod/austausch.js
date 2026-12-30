/* tools/rezeptblock/mod/austausch.js – JSON-Export und -Import (rein, Node-Test). Importierte Dateien sind fremde Daten:
 * alles wird auf bekannte Felder, Typen und Längen zurückgeschnitten. Fotos als Base64 (nur JPEG). */
import { ARTEN, ordnerPfad } from './lesen.js';

export const FORMAT = 'heinz-rezeptblock';
export const packe = (notizen) => ({ format: FORMAT, v: 1, notizen });

const s = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const l = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const zahl = (v) => (Number.isFinite(v) && v > 0 ? v : 0);

function modul(m) {
    if (!m || typeof m !== 'object') return null;
    return {
        name: s(m.name, 80), notiz: s(m.notiz, 20000), ...(m.rest ? { rest: true } : {}),
        zutaten: l(m.zutaten, 300).filter((z) => z && typeof z === 'object').map((z) => ({ menge: s(z.menge, 40), einheit: s(z.einheit, 30), name: s(z.name, 500), ...(z.menge2 !== undefined ? { menge2: s(z.menge2, 40), einheit2: s(z.einheit2, 30) } : {}) })),
        schritte: l(m.schritte, 300).map((x) => s(x, 4000)),
    };
}
/** Notizen einer Datei; null = keine Rezeptblock-Datei. */
export function entpacke(o) {
    if (!o || o.format !== FORMAT || !Array.isArray(o.notizen)) return null;
    return o.notizen.slice(0, 5000).map((n) => {
        if (!n || typeof n !== 'object' || !/^n[a-z0-9]{4,30}$/.test(n.id)) return null;
        return {
            id: n.id, ts: zahl(n.ts) || Date.now(), geaendert: zahl(n.geaendert), titel: s(n.titel, 200), ordner: ordnerPfad(s(n.ordner, 200)),
            art: ARTEN.includes(n.art) ? n.art : 'sonst', schlagworte: l(n.schlagworte, 20).map((x) => s(x, 40)).filter(Boolean),
            module: l(n.module, 60).map(modul).filter(Boolean), rohtext: s(n.rohtext, 100000), modelle: {}, usd: 0,
            ...(/^https?:\/\/\S+$/i.test(s(n.quelle, 2000)) ? { quelle: s(n.quelle, 2000) } : {}),
            ...(n.ungeprueft === true ? { ungeprueft: true } : {}),
            ...(Array.isArray(n.spalten) ? { spalten: l(n.spalten, 2).map((x) => s(x, 20)) } : {}),
            ...(n.mengen && typeof n.mengen === 'object' ? { mengen: { von: s(n.mengen.von, 20), auf: s(n.mengen.auf, 20), spalte: n.mengen.spalte === 2 ? 2 : 1 } } : {}),
            fotos: l(n.fotos, 6).filter((f) => f && typeof f.data === 'string' && f.data.startsWith('/9j/') && f.data.length < 8e6 && /^[A-Za-z0-9+/]+=*$/.test(f.data))
                .map((f) => ({ data: f.data, w: zahl(f.w), h: zahl(f.h) })),
        };
    }).filter(Boolean);
}
/** Neu oder jünger als der Bestand? Sonst bleibt der Bestand. */
export const uebernehmen = (neu, alt) => !alt || neu.geaendert > (alt.geaendert || 0);
