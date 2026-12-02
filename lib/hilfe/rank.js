/* lib/hilfe/rank.js – Wörter, Wortstämme und Wertung der Handbuchsuche (rein). Der Code wählt aus, nie ein Modell.
 *   stamm(wort)     -> Wortstamm: klein, Umlaute gefaltet, deutsche Endungen ab, auf 7 Zeichen gekürzt („Konfigurationen“, „Konfiguration“ -> „konfigu“, „zuweisen“, „Zuweisung“ -> „zuweis“)
 *   begriffe(text)  -> eindeutige Stämme ohne Füllwörter (Fragewörter, „ich“, „möchte“ …)
 *   wertung(kapitel, begriffe, idf) -> { punkte, abgedeckt, modul } Wertung eines Kapitels: Titel und Zusatzwörter zählen am stärksten, dann die Frageliste, dann der Fließtext
 * Wertung je Frage: Anteil der Fragestämme, die das Kapitel trifft, geht quadratisch ein; ein einzelner Zufallstreffer reicht nicht. */
import { keyOf } from '../wissen/schluessel.js';

const FUELL = new Set(('der die das den dem des ein eine einen einem einer eines und oder aber ist sind war wird werden hat haben ' +
    'was wer wie wo wann warum wieso weshalb welche welcher welches gibt es man mir mich dir uns ich du er sie wir ihr in im am an auf aus bei mit nach von vom zu zum zur ' +
    'uber unter fur gegen durch um ob wenn dass als auch noch nur sehr bitte kann kannst konnen konnte soll muss will mochte mochten moechte ' +
    'mein meine meinen meinem meiner dein deine nicht kein keine nichts ja nein mal dann doch also dieser diese dieses jetzt hier dort dafur dabei damit ' +
    'bekomme bekommen mache machen finde finden gehe geht tue tun brauche brauchen wissen weiss zeig zeige ' +
    'the a an and or but is are was were be been what who how where when why which does do did has have of in on at to from by for with about it this that tell me please i my can')
    .split(' ').map(keyOf));
const ENDUNGEN = ['ungen', 'ung', 'ern', 'en', 'er', 'es', 'e', 'n', 's'];

export function stamm(wort) {
    let w = keyOf(wort).replace(/[^\p{L}\p{N}]/gu, '');
    for (const e of ENDUNGEN) if (w.length - e.length >= 4 && w.endsWith(e)) { w = w.slice(0, -e.length); break; }
    return w.slice(0, 7);
}
export function begriffe(text) {
    const out = [];
    for (const w of String(text || '').normalize('NFC').split(/[^\p{L}\p{N}-]+/u)) {
        const k = keyOf(w); if (k.length < 2 || FUELL.has(k)) continue;
        const s = stamm(k); if (s.length >= 2 && !out.includes(s)) out.push(s);
    }
    return out;
}
const menge = (text) => new Set(begriffe(text));

/** Vorbereitung eines Kapitels: Stammmengen für Titel, Zusatzwörter, Fragen, Module. */
export function bereite(k, indexZeilen) {
    const zus = [].concat(k.woerter, (k.kopf.tags || '').replace(/[\[\]]/g, '').split(','), indexZeilen || []);
    return {
        titel: menge((k.kopf.titel_de || '') + ' ' + (k.kopf.titel_en || '') + ' ' + k.titel), extra: menge(zus.join(' ')),
        fragen: k.fragen.map(menge), module: k.module.map(m => ({ kopf: menge(m.abschnitt), text: begriffe(m.text) }))
    };
}
/** Dokumenthäufigkeit der Stämme über alle Kapitel (Wörter wie „Konfiguration“, die überall vorkommen, zählen weniger). */
export function berechneIdf(vorbereitet) {
    const df = new Map(), n = vorbereitet.length || 1;
    for (const v of vorbereitet) { const s = new Set([...v.titel, ...v.extra]); v.module.forEach(m => m.text.forEach(w => s.add(w))); v.fragen.forEach(f => f.forEach(w => s.add(w))); s.forEach(w => df.set(w, (df.get(w) || 0) + 1)); }
    return (w) => Math.log(1 + n / (df.get(w) || 0.5));
}

export function wertung(v, q, idf) {
    if (!q.length) return { punkte: 0, abgedeckt: 0, modul: -1 };
    const alle = new Set([...v.titel, ...v.extra]); v.module.forEach(m => m.text.forEach(w => alle.add(w))); v.fragen.forEach(f => f.forEach(w => alle.add(w)));
    let p = 0, treffer = 0, schwer = 0, gesamtGewicht = 0;
    for (const w of q) {
        const g = idf(w); gesamtGewicht += g;
        const b = (v.titel.has(w) ? 3 : 0) + (v.extra.has(w) ? 2.5 : 0);
        if (alle.has(w)) { treffer++; schwer += g; }
        p += g * b;
    }
    for (const f of v.fragen) { let c = 0; for (const w of q) if (f.has(w)) c++; if (c) p += 6 * (c / Math.max(q.length, f.size)) * (c / q.length) * 2; }
    // bestes Modul: Fließtext und Abschnittsüberschrift
    let besteM = -1, besteP = 0;
    v.module.forEach((m, i) => { let mp = 0, c = 0; const t = new Set(m.text); for (const w of q) { const g = idf(w); if (t.has(w)) { mp += g * Math.min(2, 1 + m.text.filter(x => x === w).length * 0.25); c++; } if (m.kopf.has(w)) { mp += g * 1.5; c++; } } mp *= 0.4 + 0.6 * (c / (2 * q.length)); if (mp > besteP) { besteP = mp; besteM = i; } });
    const anteil = gesamtGewicht ? schwer / gesamtGewicht : 0;
    return { punkte: (p + besteP) * (0.25 + 0.75 * anteil * anteil), abgedeckt: anteil, modul: besteM };
}
