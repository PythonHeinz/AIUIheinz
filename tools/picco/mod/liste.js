/* tools/picco/mod/liste.js – Einkaufsliste (reine Funktionen, keine Oberfläche). Ein Eintrag ist { id, text, erledigt }.
 * Die Funktionen ändern nichts an der übergebenen Liste, sie geben eine neue zurück. Gespeichert wird von der Seite (HeinzStore, Schlüssel heinz_picco_liste). */
export const MAX_EINTRAEGE = 200, MAX_ZEICHEN = 80;

const sauber = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, MAX_ZEICHEN);
let zaehler = 0;
const neueId = () => Date.now().toString(36) + '-' + (zaehler++).toString(36);

export function pruefe(liste) {
    return (Array.isArray(liste) ? liste : []).filter((e) => e && typeof e.text === 'string' && sauber(e.text))
        .slice(0, MAX_EINTRAEGE).map((e) => ({ id: String(e.id || neueId()), text: sauber(e.text), erledigt: !!e.erledigt }));
}
/* Mehrere Einträge auf einmal: Zeilen oder Kommas („Milch, Brot“). Gleiche offene Einträge kommen nicht doppelt. */
export function hinzu(liste, eingabe) {
    const neu = String(eingabe || '').split(/[\n,;]+/).map(sauber).filter(Boolean), out = liste.slice();
    for (const text of neu) {
        if (out.length >= MAX_EINTRAEGE) break;
        const da = out.find((e) => !e.erledigt && e.text.toLowerCase() === text.toLowerCase());
        if (!da) out.push({ id: neueId(), text, erledigt: false });
    }
    return out;
}
export const umschalten = (liste, id) => liste.map((e) => e.id === id ? { ...e, erledigt: !e.erledigt } : e);
export const entferne = (liste, id) => liste.filter((e) => e.id !== id);
export const ohneErledigte = (liste) => liste.filter((e) => !e.erledigt);
/* „Alle auswählen“: alle Einträge abhaken oder alle wieder frei. */
export const alleSetzen = (liste, erledigt) => liste.map((e) => (e.erledigt === erledigt ? e : { ...e, erledigt }));
/* Text für den Picco: offene zuerst, erledigte danach; nur ASCII-Zeichen für die Haken (Schrift des Picco). */
export function alsText(liste, { mitErledigten = true } = {}) {
    const offen = liste.filter((e) => !e.erledigt).map((e) => '[ ] ' + e.text);
    const fertig = mitErledigten ? liste.filter((e) => e.erledigt).map((e) => '[x] ' + e.text) : [];
    return offen.concat(fertig).join('\n');
}

/* Haken vom Picco übernehmen: `namen` = am Picco abgehakte Artikel (Text, eine Zeile je Artikel). Zuordnung über den Namen (ohne Groß/Klein),
 * nur Haken setzen, nie entfernen (ein fehlender Name kann auch nach dem Senden am Handy abgehakt worden sein). Liefert { liste, neu }. */
export function hakenVomPicco(liste, namen) {
    const set = new Set(String(namen || '').split('\n').map((n) => sauber(n).toLowerCase()).filter(Boolean));
    let neu = 0;
    const out = liste.map((e) => { if (!e.erledigt && set.has(e.text.toLowerCase())) { neu++; return { ...e, erledigt: true }; } return e; });
    return { liste: out, neu };
}
