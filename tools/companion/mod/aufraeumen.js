/* Verlauf aufräumen: suchen, Nachrichten löschen, Älteres löschen. Ohne DOM.
 * Das Gedächtnis (Erinnerungen, Zusammenfassung, Chronik) bleibt unberührt; nur der Verlauf schrumpft. */
export const BEHALTEN = 10;      // so viele neueste Nachrichten löscht „Älteres löschen“ nie
export const TREFFER = 30;

/* Treffer (neueste zuerst) mit Auszug rund um die Fundstelle; Groß- und Kleinschreibung egal, leere Suche = nichts. */
export function suche(verlauf, begriff) {
    const b = String(begriff || '').trim().toLowerCase();
    if (!b) return [];
    const aus = [];
    for (let i = verlauf.length - 1; i >= 0 && aus.length < TREFFER; i--) {
        const m = verlauf[i], text = String(m.text || m.szene || ''), pos = text.toLowerCase().indexOf(b);
        if (pos >= 0) aus.push({ zeit: m.zeit, rolle: m.rolle, auszug: (pos > 30 ? '…' : '') + text.slice(Math.max(0, pos - 30), pos + b.length + 60) + (pos + b.length + 60 < text.length ? '…' : '') });
    }
    return aus;
}

/* Nachrichten mit diesen Zeitstempeln entfernen: { rest, weg } (weg samt Bildkennungen) */
export function entfernen(verlauf, zeiten) {
    const s = new Set(zeiten), weg = verlauf.filter((m) => s.has(m.zeit));
    return { rest: verlauf.filter((m) => !s.has(m.zeit)), weg, bilder: weg.flatMap((m) => m.bilder || []) };
}

/* Zeitstempel aller Nachrichten, die älter als tage Tage sind, ohne die neuesten BEHALTEN */
export function aelterAls(verlauf, tage, jetzt) {
    const grenze = jetzt - tage * 86400e3;
    return verlauf.slice(0, Math.max(0, verlauf.length - BEHALTEN)).filter((m) => (m.zeit || 0) < grenze).map((m) => m.zeit);
}

/* Wie viele Gedächtnis-Läufe nötig wären, um den ganzen Verlauf neu auszuwerten */
export const laeufe = (verlauf, proLauf) => Math.ceil(verlauf.length / proLauf);
