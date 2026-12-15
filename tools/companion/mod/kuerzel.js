/* tools/companion/mod/kuerzel.js – ein früherer Gedächtnis-Lauf hat den Benutzer „G“ genannt; der Code schreibt das aus, mit passendem Fall. */
const G = /(?:(?<![\p{L}])(mit|von|bei|zu|nach|aus|seit)\s+)?(?<![\p{L}\p{N}\-.\[\/])(?<!\d )G(['’]s)?(?![\p{L}\p{N}\-\]\/'’])/giu;

export function ausschreiben(text, de) {
    return String(text || '').replace(G, (alles, vor, gen, stelle, ganz) => {
        if (!/G(['’]s)?$/.test(alles)) return alles;      // ein kleines g (Gramm) ist kein Kürzel
        const satzanfang = /(^|[.!?:]\s+|\n\s*[-•]?\s*)$/.test(ganz.slice(0, stelle));
        const gross = (s) => (satzanfang && !vor ? s[0].toUpperCase() + s.slice(1) : s);
        const wort = de ? (gen ? 'meines Gegenübers' : vor ? 'meinem Gegenüber' : 'mein Gegenüber') : 'the other person' + (gen ? '’s' : '');
        return (vor ? alles.slice(0, alles.lastIndexOf('G')) : '') + gross(wort);
    });
}

/* Nur das Gedächtnis: Zusammenfassung, Stand, Erinnerungen. Unterhaltung und Angaben des Entwicklers bleiben, wie sie sind. */
export function gedaechtnisAusschreiben(c) {
    const g = c.gedaechtnis, de = c.sprache !== 'en';
    if (!g) return;
    ['zusammenfassung', 'stand'].forEach((k) => { if (g[k]) g[k] = ausschreiben(g[k], de); });
    (g.chronik || []).forEach((e) => { if (e.text) e.text = ausschreiben(e.text, de); });
    (g.eintraege || []).forEach((e) => ['text', 'stich'].forEach((k) => { if (e[k]) e[k] = ausschreiben(e[k], de); }));
}
