/* lib/wissen/suche.js – Titel-Vorsilbe, Weiterleitungen, Volltext in „Mein Wiki“ (rein; der Speicher kommt als Parameter).
 *   suche(speicher, text, { quellen, limit, folge }) -> [{ q, titel, text, via, genau }]
 *     Treffer nach Titel-Vorsilbe in den Quellen (alle, wenn `quellen` fehlt); Weiterleitungen werden bis zu 3 Mal verfolgt (`via` = Titel, unter dem gefunden wurde);
 *     Reihenfolge: genauer Treffer, dann eigene Seiten vor Importquellen, dann Titel ohne reinen Zahlenzusatz (nicht „Köln 75“, „Köln 50667“), dann kürzerer Titel, dann alphabetisch.
 *   volltext(speicher, qid, text, limit) -> Seiten einer Quelle, in denen alle Wörter vorkommen (Titel zählt mehr)
 *   suchbegriffe(speicher, begriffe, { quellen, proBegriff, gesamt }) -> Treffer mehrerer Begriffe ohne Doppelte (für den Frage-Ablauf) */
import { keyOf } from './schluessel.js';
import { ohneBilder } from './bild.js';

async function lies(sp, qid, e, folge) {
    let cur = e, via = '', n = 0;
    while (folge && cur.v && n < 3) {
        const z = (await sp.hole(qid, keyOf(cur.v))).find(x => x.t === cur.v) || (await sp.hole(qid, keyOf(cur.v)))[0];
        if (!z) return null;
        via = via || e.t; cur = z; n++;
    }
    if (cur.v) return null;
    return { q: qid, titel: cur.t, text: ohneBilder(cur.x), via: via && via !== cur.t ? via : '', k: cur.k };
}

// Titel, der nach dem Suchtext nur noch Zahlen (und Trenner) hat: Postleitzahlen, Jahrgänge, Nummern („Köln 50667“); sie kommen hinter Titel mit Wortzusatz.
function zahlenZusatz(titelKey, k) { const rest = String(titelKey || '').slice(k.length); return rest.length > 0 && /^[\s\d.,\-]+$/.test(rest); }

export async function suche(sp, text, { quellen, limit = 20, folge = true } = {}) {
    const k = keyOf(text); if (!k) return [];
    const qs = quellen || (await sp.quellen()).map(q => q.id), meta = new Map((await sp.quellen()).map(q => [q.id, q]));
    const treffer = [], gesehen = new Set();
    for (const qid of qs) {
        for (const e of await sp.praefix(qid, k, limit * 4)) {
            const r = await lies(sp, qid, e, folge); if (!r) continue;
            const id = qid + '|' + r.titel; if (gesehen.has(id)) continue; gesehen.add(id);
            r.genau = e.k === k; r.zahl = !r.genau && zahlenZusatz(r.k || e.k, k); treffer.push(r);
        }
    }
    treffer.sort((a, b) => (b.genau - a.genau) || ((meta.get(b.q) && meta.get(b.q).art === 'eigen') - (meta.get(a.q) && meta.get(a.q).art === 'eigen')) || (a.zahl - b.zahl) ||
        a.titel.length - b.titel.length || (a.titel < b.titel ? -1 : a.titel > b.titel ? 1 : 0));
    return treffer.slice(0, limit);
}

export async function volltext(sp, qid, text, limit = 20) {
    const ws = String(text || '').normalize('NFC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1); if (!ws.length) return [];
    const out = [];
    for (const e of await sp.alle(qid)) {
        if (e.v) continue;                                                // Weiterleitungen haben keinen Text
        const t = String(e.t || '').toLowerCase(), x = String(e.x || '').toLowerCase(), tg = (e.tags || []).join(' ').toLowerCase();
        if (!ws.every(w => t.includes(w) || x.includes(w) || tg.includes(w))) continue;
        out.push({ q: qid, titel: e.t, text: ohneBilder(e.x), via: '', k: e.k, punkte: ws.reduce((s, w) => s + (t.includes(w) ? 3 : 0) + (tg.includes(w) ? 2 : 0) + (x.includes(w) ? 1 : 0), 0) });
    }
    out.sort((a, b) => b.punkte - a.punkte || a.titel.length - b.titel.length);
    return out.slice(0, limit);
}

export async function suchbegriffe(sp, begriffe, { quellen, proBegriff = 3, gesamt = 3 } = {}) {
    // Genaue Titeltreffer aller Begriffe kommen zuerst (die Frage „Was weißt du über Kempten?“ trifft „Kempten“ vor „Weißtafel“); Treffer nach Vorsilbe
    // nur von Begriffen, die selbst einen genauen Treffer haben. Gibt es keinen genauen Treffer, gelten wie bisher die Vorsilbentreffer in der Reihenfolge der Begriffe.
    const je = [];
    for (const b of begriffe || []) je.push(await suche(sp, b, { quellen, limit: proBegriff }));
    const out = [], gesehen = new Set(), nimm = (t) => { const id = t.q + '|' + t.titel; if (!gesehen.has(id)) { gesehen.add(id); out.push(t); } };
    je.forEach(ts => ts.filter(t => t.genau).forEach(nimm));
    const mitGenau = je.filter(ts => ts.some(t => t.genau));
    (mitGenau.length ? mitGenau : je).forEach(ts => ts.forEach(nimm));
    return out.slice(0, gesamt);
}

/* Volltext in kleinen Quellen (T4-Wiki, Handbuch, Mein Wiki): die Titelsuche findet nur Titelanfänge, „Vorwahluhr“ steckt aber in „Schalter E111 (Vorwahluhr)“.
 * Große Quellen (Wikipedia, Millionen Einträge) bleiben bei der Titelsuche. */
export const VOLLTEXT_MAX = 20000;
async function kleine(sp, quellen) { return (await sp.quellen()).filter(q => (!quellen || quellen.includes(q.id)) && !(q.anzahl > VOLLTEXT_MAX)); }
export async function volltextKlein(sp, text, { quellen, limit = 10 } = {}) {
    const out = [];
    for (const q of await kleine(sp, quellen)) out.push(...await volltext(sp, q.id, text, limit));
    return out.sort((a, b) => b.punkte - a.punkte || a.titel.length - b.titel.length).slice(0, limit);
}

// Wortstamm grob: „programmieren“ findet „programmierbare“ (Endung bis 3 Zeichen abschneiden bei langen Wörtern).
const stamm = (w) => (w.length > 7 ? w.slice(0, w.length - 3) : w);
/** Bester Seitentreffer je Quelle für eine Frage. Seltene Wörter zählen mehr als häufige (Gewicht ~ log(Seiten / Seiten mit dem Wort)): in einem T4-Wiki steht „T4“ überall und sagt nichts,
 *  „Standheizung“ und „programmieren“ unterscheiden die Seiten. Wörter auf mehr als der Hälfte der Seiten werden ignoriert. Der Titel zählt dreifach. Der Fragetext muss
 *  nicht den Titel treffen: im T4-Jargon heißt die Seite „Vorwahluhr“, nicht „Standheizung programmieren“. */
export async function volltextFrage(sp, ws, { quellen, limit = 1 } = {}) {
    const st = [...new Set((ws || []).filter(w => w.length >= 2).map(stamm))]; if (!st.length) return [];
    const out = [];
    for (const q of await kleine(sp, quellen)) {
        const seiten = [], df = st.map(() => 0);
        for (const e of await sp.alle(q.id)) {
            if (e.v) continue;
            const t = String(e.t || '').toLowerCase(), x = String(e.x || '').toLowerCase(), hit = st.map((w, i) => { const it = t.includes(w), ix = x.includes(w); if (it || ix) df[i]++; return it ? 2 : ix ? 1 : 0; });
            if (hit.some(Boolean)) seiten.push({ e, hit });
        }
        const N = Math.max(1, q.anzahl || seiten.length), gew = df.map(d => (d > N / 2 ? 0 : Math.log(1 + N / Math.max(1, d)))), nutz = gew.filter(g => g > 0).length;
        if (!nutz) continue;
        const need = nutz === 1 ? 1 : Math.max(2, Math.ceil(nutz / 2)), l = [];
        for (const { e, hit } of seiten) {
            let n = 0, p = 0; hit.forEach((h, i) => { if (h && gew[i] > 0) { n++; p += gew[i] * (h === 2 ? 3 : 1); } });
            if (n >= need) l.push({ q: q.id, titel: e.t, text: ohneBilder(e.x), via: '', k: e.k, punkte: p, voll: false });
        }
        l.sort((a, b) => b.punkte - a.punkte || a.titel.length - b.titel.length); out.push(...l.slice(0, limit));
    }
    return out;
}
/** Die Absätze einer Seite, die zu den Wörtern passen (statt nur der Seitenanfang), in Seitenreihenfolge, höchstens `max` Zeichen. */
export function passendeAbsaetze(text, ws, max = 900) {
    const st = (ws || []).map(stamm), ab = String(text || '').split(/\n+/).map(a => a.trim()).filter(Boolean);
    if (ab.join(' ').length <= max) return ab.join(' ');
    const sc = ab.map((a, i) => { const l = a.toLowerCase(); return { a, i, p: st.reduce((n, w) => n + (l.includes(w) ? 1 : 0), 0) }; });
    const pick = [], rest = sc.slice().sort((x, y) => y.p - x.p || x.i - y.i); let len = 0;
    for (const r of rest) { if (r.p <= 0 && pick.length) break; const a = r.a.slice(0, Math.max(120, max - len)); if (len + a.length > max) continue; pick.push({ ...r, a }); len += a.length + 1; }
    return pick.sort((x, y) => x.i - y.i).map(r => r.a).join(' ') || ab[0].slice(0, max);
}
