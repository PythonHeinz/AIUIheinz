/* lib/diffwort.js – Wortvergleich zweier Texte für die Person „Lecture“ (docs/PERSONEN.md, Zusatzpersonen). Blatt: importiert nichts.
 *
 * Das Modell gibt nur den korrigierten Text aus; welche Wörter sich geändert haben und wie viele Änderungen es sind, berechnet der Code.
 *   HeinzDiff.vergleiche(alt, neu) -> { teile: [{ art: 'gleich'|'alt'|'neu', text }], anzahl }
 * `anzahl` zählt Änderungsgruppen: ein ersetztes Wort (alt + neu nebeneinander) ist eine Änderung, ebenso ein eingefügtes oder gestrichenes.
 * Sehr lange Texte (über MAX Teile) werden nicht verglichen: dann `null`, die Seite zeigt den Text ohne Markierung. */
export const HeinzDiff = (function (global) {
    'use strict';
    var MAX = 1500;
    // Wörter und Satzzeichen mit dem Leerraum dahinter; verglichen wird nur das Wort, der Leerraum bleibt am Wort (so spalten sich Gruppen nicht an Leerzeichen)
    function teile(s) {
        var r = [], m, re = /([\wäöüÄÖÜßéèàáâêîôûç]+|[^\s\w])(\s*)/g, rest = String(s || ''), vor = rest.match(/^\s*/)[0];
        while ((m = re.exec(rest.slice(vor.length)))) r.push({ w: m[1], sp: m[2] });
        if (vor && r.length) r[0].vor = vor;
        return r;
    }
    function text(t) { return (t.vor || '') + t.w + t.sp; }
    function vergleiche(alt, neu) {
        var a = teile(alt), b = teile(neu);
        if (a.length > MAX || b.length > MAX) return null;
        var n = a.length, m = b.length, i, j;
        var L = []; for (i = 0; i <= n; i++) { L.push(new Array(m + 1).fill(0)); }
        for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) L[i][j] = a[i].w === b[j].w ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
        var roh = []; i = 0; j = 0;
        while (i < n && j < m) {
            if (a[i].w === b[j].w) { roh.push({ art: 'gleich', text: text(b[j]) }); i++; j++; }
            else if (L[i + 1][j] >= L[i][j + 1]) { roh.push({ art: 'alt', text: text(a[i]) }); i++; }
            else { roh.push({ art: 'neu', text: text(b[j]) }); j++; }
        }
        while (i < n) roh.push({ art: 'alt', text: text(a[i++]) });
        while (j < m) roh.push({ art: 'neu', text: text(b[j++]) });
        // Gruppen: alt vor neu; zusammenhängende Änderungen (ohne gleiches Wort dazwischen) sind eine Änderung
        var out = [], anzahl = 0, imGrund = true, gruppe = [];
        function schliesse() { if (!gruppe.length) return; ['alt', 'neu'].forEach(function (k) { var t = gruppe.filter(function (g) { return g.art === k; }).map(function (g) { return g.text; }).join(''); if (t) out.push({ art: k, text: t }); }); gruppe = []; anzahl++; }
        roh.forEach(function (t) {
            if (t.art === 'gleich') { schliesse(); var l = out[out.length - 1]; if (l && l.art === 'gleich') l.text += t.text; else out.push({ art: 'gleich', text: t.text }); }
            else gruppe.push(t);
        });
        schliesse();
        return { teile: out, anzahl: anzahl };
    }
    var api = { vergleiche: vergleiche };
    return global.HeinzDiff = api;
})(typeof window !== 'undefined' ? window : globalThis);
