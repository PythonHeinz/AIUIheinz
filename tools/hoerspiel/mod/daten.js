/* tools/hoerspiel/mod/daten.js – Stücke der Szenenwerkstatt NUR LESEN; eigene Einstellungen unter heinz_hoerspiel_v1 (localStorage, in der
 * Gesamtsicherung enthalten). Je Stück: { regie, klammern, umfang: null (alle) | [Szenen-Kennungen], rollen: { rolle: { stimme, modell } },
 * fassung: { "rolle\nText": Sprechfassung }, ansage, teile } */
import { lesen } from '../../szenenwerkstatt/mod/daten.js';
import { fassung } from '../../szenenwerkstatt/mod/folgen.js';
import { aufbereiten } from '../../szenenwerkstatt/mod/aufbereiten.js';
import { nameVon } from '../../szenenwerkstatt/mod/prompt.js';
import { zuTakes, ERZAEHLER, REGIE } from './takes.js';

export const KEY = 'heinz_hoerspiel_v1';
function alles() {
    try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && typeof x === 'object') return Object.assign({ stueck: '', referenz: '20', pauseW: 0.4, pauseE: 0.8, stuecke: {} }, x); } catch { /* neu anfangen */ }
    return { stueck: '', referenz: '20', pauseW: 0.4, pauseE: 0.8, stuecke: {} };
}
export const einstellungen = alles;
export function setze(tu) { const x = alles(); tu(x); try { localStorage.setItem(KEY, JSON.stringify(x)); } catch { /* voll: gilt bis zum Neuladen */ } return x; }
export const jeStueck = (id) => Object.assign({ regie: 'stumm', klammern: false, umfang: null, rollen: {}, fassung: {}, ansage: false, teile: false }, alles().stuecke[id]);
export const setzeStueck = (id, tu) => setze((x) => { const s = jeStueck(id); tu(s); x.stuecke[id] = s; });

/* Stücke mit ihrer gezeigten Fassung: alle Szenen der in der Szenenwerkstatt gewählten Linie */
export function stuecke() {
    const d = lesen();
    return { d, liste: d.stuecke.map((st) => ({ id: st.id, name: st.name, linie: fassung(d, st).map((k) => k.s) })) };
}
/* -> { szenen, rollen: [{ id, name }], takes } für die gewählten Szenen */
export function bereite(d, stueck, ein) {
    const szenen = stueck.linie.filter((s) => !ein.umfang || ein.umfang.includes(s.id));
    if (!szenen.length) return { szenen, rollen: [], takes: [] };
    const buch = aufbereiten(d, szenen, { erzaehler: true, regie: true, anfuehrung: false });
    const namen = new Map();
    const kapitel = buch.kapitel.map((k, i) => {
        const s = szenen[i], ids = {};
        ['a', 'b'].forEach((seite) => {
            const name = nameVon(d, s, seite).replace(/\s+/g, ' ').trim(), id = s[seite] || name;
            if (!(name in ids)) ids[name] = id;
        });
        Object.entries(ids).forEach(([name, id]) => namen.set(id, name));
        return { szene: s.id, bloecke: k.bloecke, ids };
    });
    const takes = zuTakes(kapitel, ein);
    const da = new Set(takes.filter((t) => t.typ === 'take').map((t) => t.rolle));
    const hatRegie = kapitel.some((k) => k.bloecke.some((b) => b.art === 'regie'));
    const rollen = [{ id: ERZAEHLER, name: '' }, ...[...namen].map(([id, name]) => ({ id, name })), ...(hatRegie ? [{ id: REGIE, name: '' }] : [])]
        .map((r) => Object.assign(r, { spricht: da.has(r.id) }));
    return { szenen, rollen, takes, hatRegie };
}
