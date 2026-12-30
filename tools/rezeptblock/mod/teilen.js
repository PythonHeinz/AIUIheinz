/* tools/rezeptblock/mod/teilen.js – zwei Rezepte auf einem Zettel: in Notizen aufteilen (rein, Node-Test). Geteilt wird nur auf Tippen. */

/** Gezogener Trennstrich, wie ihn der Leseauftrag schreibt. */
export const istTrenner = (z) => /^(?:[-–—_=*]\s*){3,}$/.test(z);
const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const inhalt = (m) => m.zutaten.length || m.schritte.length;

/** Module je Rezept (Feld `rezept`). Restmodule bleiben beim ersten. Weniger als zwei Gruppen mit Zutaten oder Schritten: [] */
export function gruppen(module) {
    const g = new Map();
    const lose = [];
    for (const m of module) {
        if (m.rest) { lose.push(m); continue; }
        const k = m.rezept || 1;
        g.set(k, [...(g.get(k) || []), m]);
    }
    const l = [...g.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
    if (l.length < 2 || !l.every((v) => v.some(inhalt))) return [];
    l[0] = [...l[0], ...lose];
    return l;
}

/** Den gelesenen Text an den Überschriften der Rezepte schneiden; gelingt das nicht sicher, bekommt jede Notiz den ganzen Text. */
export function teileText(roh, titel) {
    const l = String(roh || '').split('\n');
    const ab = titel.map((t) => l.findIndex((z) => norm(z) && norm(z) === norm(t)));
    if (!ab.every((i, k) => i >= 0 && (k === 0 || i > ab[k - 1]))) return titel.map(() => roh);
    return ab.map((i, k) => l.slice(k === 0 ? 0 : i, k + 1 < ab.length ? ab[k + 1] : l.length).filter((z) => !istTrenner(z.trim())).join('\n').trim());
}

/** Aus einer Notiz je Gruppe eine eigene: Titel = Name des ersten Moduls, Fotos, Ordner, Art und Schlagwörter bleiben. */
export function teile(n, g) {
    const titel = g.map((v, i) => v[0].name || (i ? (n.titel + ' ' + (i + 1)).trim() : n.titel));
    const texte = teileText(n.rohtext, titel);
    return g.map((module, i) => {
        const neu = { ...n, titel: titel[i], module: module.map(({ rezept, ...m }) => m), rohtext: texte[i], schlagworte: [...(n.schlagworte || [])], usd: i ? 0 : n.usd };
        delete neu.mengen; delete neu.spalten;
        return neu;
    });
}
