/* tools/rezeptblock/mod/menge.js – Mengen umrechnen (rein, Node-Test). Der Zettel bleibt unverändert: gerechnet wird nur für die Anzeige.
 * Was nicht sicher als Zahl lesbar ist („?“, „etwas“), bleibt ohne Ergebnis. */

const BRUCH = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
const EINE = '(\\d+\\s+\\d+\\s*/\\s*\\d+|\\d+\\s*/\\s*\\d+|\\d*\\s*[½¼¾⅓⅔]|\\d+(?:[.,]\\d+)?)';
const FORM = new RegExp('^((?:ca\\.|etwa|approx\\.)\\s*)?' + EINE + '(?:\\s*[-–]\\s*' + EINE + ')?$', 'i');

function eine(s) {
    let m = /^(\d*)\s*([½¼¾⅓⅔])$/.exec(s);
    if (m) return Number(m[1] || 0) + BRUCH[m[2]];
    m = /^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(s);
    if (m) return Number(m[3]) ? Number(m[1] || 0) + m[2] / m[3] : NaN;
    return Number(s.replace(',', '.'));
}
/** „ca. 2-3“ -> { vor: 'ca. ', werte: [2, 3] }; sonst null. */
export function lies(s) {
    const m = FORM.exec(String(s || '').trim());
    if (!m) return null;
    const werte = [m[2], m[3]].filter(Boolean).map(eine);
    return werte.every(Number.isFinite) ? { vor: m[1] || '', werte } : null;
}

const TROPFEN = /^(tr\.?|trpf\.?|tropfen|drops?)$/i;
/** Gerundet: Tropfen ganz, ab 10 eine Nachkommastelle, darunter zwei. */
function zeige(x, einheit, komma) {
    const r = TROPFEN.test(einheit) ? Math.round(x) : Number(x.toFixed(x >= 10 ? 1 : 2));
    return komma ? String(r).replace('.', ',') : String(r);
}
const positiv = (s) => { const g = lies(s); return g && g.werte.length === 1 && g.werte[0] > 0 ? g.werte[0] : 0; };

/** Umgerechnete Menge einer Zutat als Text, '' = nicht berechenbar. mengen: { von, auf, spalte }.
 * Prozentangaben gelten als Anteil der Zielmenge in Gramm; alles andere wird mit auf/von malgenommen. */
export function rechne(z, mengen, komma = true) {
    const zwei = mengen && mengen.spalte === 2;
    const g = lies(zwei ? z.menge2 : z.menge), einheit = (zwei ? z.einheit2 : z.einheit) || '';
    const auf = positiv(mengen && mengen.auf), von = positiv(mengen && mengen.von);
    const prozent = einheit === '%';
    if (!g || !auf || (!prozent && !von)) return '';
    const faktor = prozent ? auf / 100 : auf / von;
    return g.vor + g.werte.map((w) => zeige(w * faktor, einheit, komma)).join('–') + (prozent ? ' g' : einheit ? ' ' + einheit : '');
}

/** Vorschlag für „Rezept ist für“: 100 bei Prozenten, sonst die Summe, wenn alle Mengen in g stehen; sonst leer. */
export function vorschlag(module, spalte = 1) {
    const alle = module.flatMap((m) => m.zutaten).map((z) => (spalte === 2 ? [z.menge2, z.einheit2] : [z.menge, z.einheit])).filter(([m]) => m);
    if (!alle.length) return '';
    if (alle.every(([, e]) => e === '%')) return '100';
    let summe = 0;
    for (const [m, e] of alle) {
        const g = lies(m);
        if (e !== 'g' || !g || g.werte.length !== 1) return '';
        summe += g.werte[0];
    }
    return String(Number(summe.toFixed(2))).replace('.', ',');
}
