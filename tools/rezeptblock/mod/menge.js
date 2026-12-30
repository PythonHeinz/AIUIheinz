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

/** Umgerechnete Menge einer Zutat als { menge, einheit }; null = nicht berechenbar. mengen: { von, auf, spalte }.
 * Prozentangaben gelten als Anteil der Zielmenge in Gramm; alles andere wird mit auf/von malgenommen. */
export function neueMenge(z, mengen, komma = true) {
    const zwei = mengen && mengen.spalte === 2;
    const g = lies(zwei ? z.menge2 : z.menge), einheit = (zwei ? z.einheit2 : z.einheit) || '';
    const auf = positiv(mengen && mengen.auf), von = positiv(mengen && mengen.von);
    const prozent = einheit === '%';
    if (!g || !auf || (!prozent && !von)) return null;
    const faktor = prozent ? auf / 100 : auf / von;
    return { menge: g.vor + g.werte.map((w) => zeige(w * faktor, einheit, komma)).join('–'), einheit: prozent ? 'g' : einheit };
}
export function rechne(z, mengen, komma = true) {
    const n = neueMenge(z, mengen, komma);
    return n ? [n.menge, n.einheit].filter(Boolean).join(' ') : '';
}

/** Ist die zweite Spalte frei? Dann dürfen neue Mengen hinein, sonst entsteht eine neue Notiz. */
export const zweiteFrei = (module) => module.every((m) => m.zutaten.every((z) => !z.menge2));

/** Module mit festgeschriebenen neuen Mengen: Spalte 1 = Quelle, Spalte 2 = umgerechnet. Die Eingabe bleibt unverändert. */
export function festschreiben(module, mengen, komma = true) {
    const zwei = mengen.spalte === 2;
    return module.map((m) => ({ ...m, zutaten: m.zutaten.map((z) => {
        const n = neueMenge(z, mengen, komma) || { menge: '', einheit: '' };
        return { menge: (zwei ? z.menge2 : z.menge) || '', einheit: (zwei ? z.einheit2 : z.einheit) || '', name: z.name, menge2: n.menge, einheit2: n.einheit };
    }) }));
}

const WERT = '(\\d+(?:[.,]\\d+)?)\\s*(g|ml|Gramm|Portionen|Portion|Personen|Person|Stück|Stk\\.?|servings|people)(?![\\p{L}])';
const ANSAGE = new RegExp('(?<![\\p{L}])(?:Gesamtmenge|Gesamtgewicht|Gesamt|Menge|Ansatzgröße|Ansatz|Rezept für|ergibt|für|total|makes|yields|serves)\\s*(?:von|of)?\\s*[:=]?\\s*(?:(?:ca\\.|etwa|approx\\.)\\s*)?' + WERT, 'iu');
const SERVES = /(?<![\p{L}])(?:serves|für)\s*:?\s*(\d+)\s*(?:$|[.)|,])/iu;
/** Gesamtmenge, die im abgeschriebenen Text steht: Spaltenkopf „100 g | 250 g“ (je Spalte) oder „Gesamtmenge: 100 g“, „für 4 Personen“. */
export function angabe(text, spalte = 1) {
    const zeilen = String(text || '').split('\n').map((z) => z.trim()).filter(Boolean);
    const werte = new RegExp(WERT, 'giu');
    for (const z of zeilen) {
        const teile = z.split('|').map((x) => x.trim()).filter(Boolean);
        const m = teile.map((x) => [...x.matchAll(werte)]).filter((x) => x.length === 1);
        // Kopfzeile: außer den Werten nur Überschriftwörter, keine Zutat
        const rest = z.replace(werte, ' ').replace(/(?<![\p{L}])(?:Gesamtmenge|Gesamt|Menge|Ansatz|Zutat(?:en)?|für|Spalte|umgerechnet)(?![\p{L}])/giu, ' ');
        if (m.length > 1 && !/\p{L}/u.test(rest) && m[spalte - 1]) return m[spalte - 1][0][1];
    }
    for (const z of zeilen) {
        if (/^[-•*]?\s*[\d½¼¾]/.test(z)) continue;   // Zutatenzeile
        const alle = [...z.matchAll(new RegExp(ANSAGE.source, 'giu'))];
        if (alle.length) return (alle[spalte - 1] || alle[0])[1];
        const s = SERVES.exec(z);
        if (s) return s[1];
    }
    return '';
}

/** Vorschlag für „Rezept ist für“: die Angabe aus dem Text, sonst 100 bei Prozenten, sonst die Summe, wenn alle Mengen in g stehen. */
export function vorschlag(module, spalte = 1, text = '') {
    const genannt = angabe(text, spalte);
    if (genannt) return genannt.replace('.', ',');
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

/** Ein Tipp auf „−“ oder „+“: neue Menge als Text; null = so nicht veränderbar (Bereich, „etwas“). Schrittweite nach Größe und Einheit. */
export function stufe(text, richtung, einheit = '', art = 'menge') {
    const roh = String(text || '').trim();
    const g = roh ? lies(roh) : { vor: '', werte: [0] };
    if (!g || g.werte.length !== 1) return null;
    const v = g.werte[0], x = richtung < 0 ? v - 1e-9 : v + 1e-9;
    let s;
    if (art === 'ziel') s = x < 20 ? 1 : x < 500 ? 10 : 50;
    else if (TROPFEN.test(einheit) || /^(stk\.?|stück|prisen?|teile?)$/i.test(einheit)) s = 1;
    else if (/^(el|tl|tbsp|tsp)$/i.test(einheit)) s = 0.5;
    else s = !roh ? 1 : x < 1 ? 0.1 : x < 10 ? 0.5 : x < 100 ? 1 : 5;
    const neu = Number(Math.max(0, v + richtung * s).toFixed(2));
    return g.vor + (String(text || '').includes('.') ? String(neu) : String(neu).replace('.', ','));
}
