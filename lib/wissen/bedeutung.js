/* lib/wissen/bedeutung.js – Suche nach Bedeutung für Quellen von „lib/wissen/“ (Anschluss an lib/embed/, Strang WikiHeinz). Reiner Code ohne window; HeinzEmbed wird übergeben.
 *   bedeutungMoeglich(q)                      -> true für fertige Quellen bis VOLLTEXT_MAX Einträge (Bücher, T4-Wiki, Handbuch, Mein Wiki); die Wikipedia gehört nicht dazu
 *   embedQuelle(sp, qid)                      -> { id, stand, einheiten } für HeinzEmbed.plane/baue (je Eintrag eine Einheit: gruppe = „k|titel“, abschnitt = Titel, ref = { seite } bei Büchern)
 *   zusatzFuer(embed, sp, { quellen })        -> async (frage, wörter) => Treffer im Format von suche() (für sammle(o.zusatz) / HeinzWissen.konfiguriere({ zusatz }))
 * Der Index selbst liegt in der Ablage von lib/embed/ und gehört nicht ins Backup; er wird aus der Quelle neu gebaut. Fragt jemand ohne Index oder mit ausgeschalteter Einbettung, kommt eine leere Liste. */
import { VOLLTEXT_MAX, passendeAbsaetze } from './suche.js';
import { woerter } from './schluessel.js';
import { ohneBilder } from './bild.js';

export const bedeutungMoeglich = (q) => !!q && q.fertig !== false && q.anzahl > 0 && !(q.anzahl > VOLLTEXT_MAX);

const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
/** Stand der Quelle: Anzahl, Name und der Anfang der ersten Einträge. Ändert er sich (anderes Buch unter gleichem Namen, Neuimport), gilt der Index als veraltet. */
async function standVon(sp, q) {
    const erste = (await sp.praefix(q.id, '', 6)).map(e => e.k + ':' + String(e.x || '').length + ':' + String(e.x || '').slice(0, 80)).join('|');
    return q.anzahl + ':' + fnv(q.name + '|' + erste);
}

export async function embedQuelle(sp, qid) {
    const q = await sp.quelle(qid); if (!bedeutungMoeglich(q)) throw new Error('Quelle nicht geeignet');
    const einheiten = [];
    for (const e of await sp.alle(qid)) {                                    // nur kleine Quellen (bedeutungMoeglich)
        if (e.v) continue;
        const text = ohneBilder(String(e.x || '')).trim(); if (!text) continue;
        const u = { gruppe: e.k + '|' + e.t, abschnitt: e.t, text }; if (e.seite) u.ref = { seite: e.seite };
        einheiten.push(u);
    }
    return { id: qid, stand: await standVon(sp, q), einheiten };
}

export function zusatzFuer(embed, sp, { quellen, max = 2 } = {}) {
    return async (frage) => {
        if (!embed || !embed.an || !embed.an()) return [];
        const ws = woerter(frage), out = [];
        for (const q of await sp.quellen()) {
            if (quellen && !quellen.includes(q.id)) continue; if (!bedeutungMoeglich(q)) continue;
            let r; try { r = await embed.suche(q.id, frage, { max, stand: await standVon(sp, q) }); } catch (e) { continue; }
            if (!r || r.zustand !== 'bereit') continue;
            for (const t of r.treffer || []) {
                const i = String(t.id).indexOf('|'), k = String(t.id).slice(0, i), titel = String(t.id).slice(i + 1);
                const e = (await sp.hole(q.id, k)).find(x => x.t === titel); if (!e || e.v) continue;
                out.push({ q: q.id, titel: e.t, text: passendeAbsaetze(ohneBilder(String(e.x || '')), ws, 900), via: '', k: e.k, punkte: t.punkte, voll: false, seite: e.seite || 0 });
            }
        }
        return out.sort((a, b) => b.punkte - a.punkte);
    };
}
