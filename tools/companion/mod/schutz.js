/* tools/companion/mod/schutz.js – Datenschutz vor dem Senden (ohne DOM). Zwei Stufen:
 *   streichen(text)  Kontonummern, Kartennummern, Passwörter, PINs, Türcodes: weg, auch nicht gespeichert.
 *   tarnung(namen)   Namen aus den Personenlisten, E-Mail, Telefonnummern, Anschriften: Platzhalter hinaus, Original zurück.
 * Die Tabelle entsteht je Anfrage im Arbeitsspeicher und verlässt das Gerät nicht. Namen, die in keiner Liste stehen, werden nicht erkannt. */
const WEG = '[entfernt]';
export function streichen(text) {
    return String(text)
        .replace(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,3})?\b/g, WEG)
        .replace(/\b(?:\d[ -]?){13,19}\b/g, WEG + ' ')
        .replace(/\b((?:passwort|kennwort|password|passcode|pin|türcode|tuercode|door code|zugangscode|kontonummer)\b(?:\s+(?:ist|is|lautet))?\s*[:=]?\s+)(?!\[)("[^"]*"|\S+)/gi, '$1' + WEG);
}

const MUSTER = [
    ['MAIL', /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g],
    ['ADR', /(?<![\p{L}])\p{Lu}[\p{L}-]*(?:straße|strasse|str\.|weg|gasse|platz|allee|ring)\s*\d+\s?[a-z]?(?![\p{L}\d])/gu],
    ['ORT', /\b\d{5}\s+\p{Lu}[\p{L}-]+/gu],
    ['NR', /(?<![\d.:])(?:\+|0)\d(?:[ /-]?\d){5,}(?![\d.:])/g]
];
const sicher = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function tarnung(namen) {
    const hin = new Map(), zurueck = new Map(), zahl = {};
    function platz(art, wert) {
        if (!hin.has(wert)) { zahl[art] = (zahl[art] || 0) + 1; const p = '[' + art + zahl[art] + ']'; hin.set(wert, p); zurueck.set(p, wert); }
        return hin.get(wert);
    }
    // ganze Namen zuerst, dann die einzelnen Teile
    const liste = [];
    namen.map((n) => String(n || '').trim()).filter((n) => n.length > 1).forEach((n) => { liste.push(n); n.split(/\s+/).filter((t) => t.length > 2).forEach((t) => liste.push(t)); });
    const sortiert = [...new Set(liste)].sort((a, b) => b.length - a.length);
    return {
        verbergen(text) {
            let s = streichen(text);
            MUSTER.forEach(([art, re]) => { s = s.replace(re, (w) => platz(art, w)); });
            sortiert.forEach((n) => { s = s.replace(new RegExp('(?<![\\p{L}\\d])' + sicher(n) + '(?=s?(?![\\p{L}\\d]))', 'giu'), () => platz('P', n)); });
            return s;
        },
        zeigen: (text) => String(text).replace(/\[(?:MAIL|ADR|ORT|NR|P)\d+\]/g, (p) => (zurueck.has(p) ? zurueck.get(p) : p))
    };
}
