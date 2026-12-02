/* lib/wissen/module.js – Baukasten der Seitenmodule (rein). Eine strukturierte Seite besteht aus einer geordneten Liste von Modulen { id, t, titel, text, nr? }.
 *   ARTEN: schritt (nummeriert, Zeilen als Liste) | warnung (Sicherheitshinweis, roter Kasten) | hinweis (Tipp, Hinweis, eingerückt) | liste (Punkte, z. B. Werkzeug, Zutaten) | text (Fließtext) | notiz | bild (titel = Beschreibung, text = Pfad `bilder/<Name>.png`, Markdown `![Beschreibung](bilder/…)`)
 *   KATALOG[typ] -> feste Modulnamen je Seitentyp [{ name, art }] (die KI wählt nur daraus, sie erfindet keine Namen)
 *   modulAusInhalt(md, typ) -> Module aus dem Markdown der Erfassung      inhaltAusModule(module) -> Markdown (für Suche, Chat, Export; Rundreise zu modulAusInhalt)
 *   normModule(x) -> geprüfte Liste      schrittNr(module, i) -> angezeigte Nummer */
export const ARTEN = ['schritt', 'warnung', 'hinweis', 'liste', 'text', 'notiz', 'bild'];
export const BILD_PFAD = /^bilder\/[A-Za-z0-9][A-Za-z0-9._-]{0,80}\.(png|webp|jpe?g)$/i;      // Bilder liegen im Repo unter docs/benutzer/bilder/
const BILD_ZEILE = /^!\[([^\]]*)\]\((bilder\/[^)\s]+)\)\s*$/;
export const KATALOG = {
    anleitung: [{ name: 'Werkzeug & Material', art: 'liste' }, { name: 'Sicherheitshinweis', art: 'warnung' }, { name: 'Vorbereitung', art: 'schritt' }, { name: 'Arbeitsschritt', art: 'schritt' }, { name: 'Tipp', art: 'hinweis' }, { name: 'Abschluss', art: 'notiz' }],
    rezept: [{ name: 'Zutaten', art: 'liste' }, { name: 'Phase', art: 'liste' }, { name: 'Herstellung', art: 'schritt' }, { name: 'Sicherheitshinweis', art: 'warnung' }, { name: 'Haltbarkeit', art: 'notiz' }, { name: 'Abfüllung & Verpackung', art: 'notiz' }, { name: 'Anwendung', art: 'notiz' }],
    stoerung: [{ name: 'Symptom', art: 'text' }, { name: 'Ursache', art: 'text' }, { name: 'Lösung', art: 'schritt' }, { name: 'Sicherheitshinweis', art: 'warnung' }, { name: 'Notiz', art: 'notiz' }],
    kommentar: [{ name: 'Werk', art: 'text' }, { name: 'Zitat', art: 'hinweis' }, { name: 'Kommentar', art: 'text' }, { name: 'Fazit', art: 'notiz' }],
    notiz: [{ name: 'Notiz', art: 'text' }], begriff: [{ name: 'Text', art: 'text' }], komponente: [{ name: 'Text', art: 'text' }]
};
const WARN = /^(Achtung|Warnung|Vorsicht|Sicherheitshinweis|Sicherheit|Caution|Warning)\s*:\s*/i, HINW = /^(Hinweis|Tipp|Notiz|Note|Tip)\s*:\s*/i;
const SCHRITT_ABSCHNITT = /^(Zubereitung|Herstellung|Lösung|Loesung)$/i;
let zaehler = 0;
const uid = () => 'm' + Date.now().toString(36) + (zaehler++).toString(36);
const mod = (t, titel, text, nr) => { const m = { id: uid(), t, titel: titel || '', text: String(text || '').trim() }; if (nr) m.nr = +nr; return m; };
const ohnePunkt = (z) => z.replace(/^[-*•]\s+/, '');
const zeilen = (s) => String(s || '').split('\n').map(z => z.trim()).filter(Boolean);

export function modulAusInhalt(md, typ) {
    const out = []; let abschnitt = null;       // { name, z[] } vor dem ersten Schritt; Schritte laufen über schritt
    const fest = (name, z) => {                                         // Bildzeilen werden eigene Module hinter dem Abschnitt
        const bz = z.map(x => BILD_ZEILE.exec(String(x).trim())).filter(Boolean);
        festText(name, bz.length ? z.filter(x => !BILD_ZEILE.test(String(x).trim())) : z);
        for (const b of bz) if (BILD_PFAD.test(b[2])) out.push(mod('bild', b[1], b[2]));
    };
    const festText = (name, z) => {
        const l = z.filter(Boolean); if (!l.length) return;
        if (/^Schritte$/i.test(name)) name = 'Notiz';
        if (SCHRITT_ABSCHNITT.test(name)) { for (const x of l) pruefeZeile('schritt', name, ohnePunkt(x)); return; }
        const echt = l.filter(x => !WARN.test(ohnePunkt(x)) && !HINW.test(ohnePunkt(x))), extra = l.filter(x => !echt.includes(x));
        if (extra.length && echt.length) { festText(name, echt); for (const x of extra) pruefeZeile('notiz', name, ohnePunkt(x)); return; }
        if (!echt.length) { for (const x of extra) pruefeZeile('notiz', name, ohnePunkt(x)); return; }
        const punkte = /^(Zutaten|Werkzeug & Material|Phase\b.*)$/i.test(name) || l.every(x => /^[-*•]\s+/.test(x));
        if (punkte) out.push(mod('liste', name, l.map(ohnePunkt).join('\n')));
        else out.push(mod(/^(Symptom|Ursache|Werk|Kommentar)$/i.test(name) ? 'text' : 'notiz', name, l.map(ohnePunkt).join('\n')));
    };
    let schritt = null;
    const schliesse = () => { if (!schritt) return; const z = schritt.z; schritt.z = []; if (z.length) out.push(Object.assign(mod('schritt', schritt.titel, z.join('\n'), schritt.nr), {})); for (const w of schritt.extra) out.push(w); schritt = null; };
    function pruefeZeile(art, name, x) {
        let m;
        if ((m = WARN.exec(x))) out.push(mod('warnung', 'Sicherheitshinweis', x.slice(m[0].length)));
        else if ((m = HINW.exec(x))) out.push(mod('hinweis', /^(Tipp|Tip)$/i.test(m[1]) ? 'Tipp' : 'Hinweis', x.slice(m[0].length)));
        else out.push(mod(art, '', x));
    }
    const quelle = [];
    let letzte = '';        // Zitatzeilen aus inhaltAusModule: „> **Name:** Text“ (Warnung), „> *Name:* Text“ (Hinweis), Folgezeilen „> Text“
    const z = String(md || '').replace(/\r/g, '').split('\n').map(x => {
        let m = /^>\s*\*\*(.+?):\*\*\s*(.*)$/.exec(x); if (m) return (letzte = 'Achtung: ') + m[2];
        if ((m = /^>\s*\*(.+?):\*\s*(.*)$/.exec(x))) return (letzte = /^(Tipp|Tip)$/i.test(m[1]) ? 'Tipp: ' : 'Hinweis: ') + m[2];
        if ((m = /^>\s?(.*)$/.exec(x)) && letzte) return letzte + m[1];
        letzte = ''; return x;
    });
    let vor = [];       // Zeilen vor der ersten Überschrift
    for (const raw of z) {
        const x = raw.trimEnd(); let m;
        if (/^\*Quelle:.*\*$/.test(x.trim())) { quelle.push(x.trim().replace(/^\*Quelle:\s*|\*$/g, '')); continue; }
        if ((m = /^##\s+(.*)$/.exec(x))) { schliesse(); if (abschnitt) fest(abschnitt.name, abschnitt.z); else if (vor.some(Boolean)) out.push(mod('text', 'Einleitung', vor.join('\n'))); vor = []; abschnitt = /^Schritte$/i.test(m[1].trim()) ? { name: 'Schritte', z: [], schritte: true } : { name: m[1].trim(), z: [] }; continue; }
        if ((m = /^###\s+(?:Schritt|Step)\s*(\d+)\s*(?:[–:-]\s*(.*))?$/i.exec(x))) { schliesse(); if (abschnitt && !abschnitt.schritte) { fest(abschnitt.name, abschnitt.z); abschnitt = { name: 'Schritte', z: [], schritte: true }; } schritt = { nr: m[1], titel: (m[2] || '').trim(), z: [], extra: [] }; continue; }
        if (schritt) {
            const l = ohnePunkt(x.trim()); if (!l) continue;
            let w;
            if ((w = BILD_ZEILE.exec(x.trim()))) { if (BILD_PFAD.test(w[2])) schritt.extra.push(mod('bild', w[1], w[2])); }
            else if ((w = WARN.exec(l))) schritt.extra.push(mod('warnung', 'Sicherheitshinweis', l.slice(w[0].length)));
            else if ((w = HINW.exec(l))) schritt.extra.push(mod('hinweis', /^(Tipp|Tip)$/i.test(w[1]) ? 'Tipp' : 'Hinweis', l.slice(w[0].length)));
            else schritt.z.push(l);
            continue;
        }
        if (abschnitt) abschnitt.z.push(x.trim()); else vor.push(x);
    }
    schliesse();
    if (abschnitt) fest(abschnitt.name, abschnitt.z);
    else if (vor.some(Boolean)) out.push(mod('text', typ === 'notiz' || typ === 'begriff' ? '' : 'Einleitung', vor.join('\n')));
    if (quelle.length) out.push(mod('notiz', 'Quelle', quelle.join(', ')));
    return out;
}
export const schrittNr = (module, i) => { const m = module[i]; return m && m.nr ? m.nr : module.slice(0, i + 1).filter(x => x.t === 'schritt').length; };
export function inhaltAusModule(module) {
    const teile = []; let inSchritten = false;
    module = Array.isArray(module) ? module : [];
    module.forEach((m, i) => {
        const z = zeilen(m.text);
        if (m.t === 'bild') { if (BILD_PFAD.test(m.text)) teile.push('![' + String(m.titel || '').replace(/[\[\]]/g, '') + '](' + m.text.trim() + ')'); return; }
        if (m.t === 'schritt') {
            teile.push((inSchritten ? '' : '## Schritte\n') + '### Schritt ' + schrittNr(module, i) + (m.titel ? ' – ' + m.titel : '') + '\n' + z.map(x => '- ' + x).join('\n')); inSchritten = true;
            return;
        }
        if (m.t === 'warnung') { teile.push(z.map((x, k) => (k ? '' : '> **' + (m.titel || 'Sicherheitshinweis') + ':** ') + x).join('\n> ')); return; }
        if (m.t === 'hinweis') { teile.push('> *' + (m.titel || 'Hinweis') + ':* ' + z.join('\n> ')); return; }
        if (m.titel === 'Quelle') { teile.push('*Quelle: ' + z.join(', ') + '*'); return; }
        inSchritten = false;
        if (m.t === 'liste') teile.push((m.titel ? '## ' + m.titel + '\n' : '') + z.map(x => '- ' + x).join('\n'));
        else teile.push((m.titel && !['Notiz', 'Text', 'Einleitung'].includes(m.titel) ? '## ' + m.titel + '\n' : '') + z.join('\n'));
    });
    return teile.filter(Boolean).join('\n\n');
}
export function normModule(x) {
    return (Array.isArray(x) ? x : []).filter(m => m && ARTEN.includes(m.t) && (m.t !== 'bild' || BILD_PFAD.test(String(m.text || '').trim()))).map(m => {
        const o = { id: String(m.id || uid()).slice(0, 40), t: m.t, titel: String(m.titel || '').slice(0, 80), text: String(m.text || '').slice(0, 20000) };
        if (m.t === 'bild') o.text = o.text.trim();
        if (m.nr > 0) o.nr = Math.floor(m.nr); return o;
    }).slice(0, 200);
}
