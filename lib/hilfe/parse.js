/* lib/hilfe/parse.js – ein Handbuchkapitel (Markdown mit Kopfdaten) in durchsuchbare Module zerlegen (rein, ohne Oberfläche, ohne Netz).
 *   parseKapitel(md) -> { kopf, titel, module: [{ abschnitt, text }], woerter: [..], fragen: [..], siehe: [ids], platzhalter }
 *     kopf        Kopfdaten (id, typ, titel_de, titel_en, status, stand, pfad, tags …)
 *     module      Abschnitte als Einheit; Tabellenzeilen („Wenn etwas nicht klappt“) werden je eine Zeile ein Modul; Platzhalterzeilen entfallen
 *     woerter     „Auch gesucht als“ (Synonyme), fragen: „Typische Fragen“ – beide zählen in der Suche stärker als der Fließtext
 *     platzhalter true, wenn das Kapitel nur ein Gerüst ist (kein Modul mit echtem Inhalt außer Ziel/Wozu)
 *   parseIndex(md) -> [{ frage, id }]   Zeilen „Ich möchte … | Kapitel“ des Aufgabenindex (INDEX.md)
 * Das Handbuch gehört dem Handbuch-Strang; diese Datei liest es nur. */

const PLATZHALTER = /noch aus der Probe|\(Phase 2\)|\(folgt\)|\(noch zu füllen\)/i;
const NICHT_SUCHEN = new Set(['siehe auch', 'stand und status', 'auch gesucht als', 'typische fragen']);

export function kopfUndText(md) {
    const m = /^---\n([\s\S]*?)\n---\n?/.exec(String(md || '')); const kopf = {};
    if (!m) return { kopf, text: String(md || '') };
    for (const z of m[1].split('\n')) { const i = z.indexOf(':'); if (i > 0) kopf[z.slice(0, i).trim()] = z.slice(i + 1).trim(); }
    return { kopf, text: String(md).slice(m[0].length) };
}

const liste = (s) => String(s || '').split(/[,;\n]/).map(x => x.replace(/^[-*]\s*/, '').trim()).filter(Boolean);
export const ohneMarkdown = (s) => String(s || '').replace(/`([^`]*)`/g, '$1').replace(/\*\*([^*]*)\*\*/g, '$1').replace(/\*([^*]*)\*/g, '$1').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^#+\s*/gm, '').replace(/\s*\n\s*/g, ' ').replace(/\s+/g, ' ').trim();

function tabellenZeilen(text) {
    const z = text.split('\n').filter(l => /^\s*\|/.test(l)).map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
    return z.filter((r, i) => i > 1 || !(i === 0 || /^[-: ]+$/.test(r.join('')))).filter(r => r.length > 1 && !/^[-: ]+$/.test(r.join('')));
}

export function parseKapitel(md) {
    const { kopf, text } = kopfUndText(md), titelZeile = /^#\s+(.+)$/m.exec(text);
    const teile = text.split(/^##\s+/m), vor = teile.shift();
    const out = { kopf, titel: titelZeile ? titelZeile[1].trim() : kopf.titel_de || kopf.id || '', module: [], woerter: [], fragen: [], siehe: [], platzhalter: false };
    const vorText = ohneMarkdown(String(vor || '').replace(/^#\s+.+$/m, '')); if (vorText) out.module.push({ abschnitt: out.titel, text: vorText });
    let inhalt = 0;
    for (const t of teile) {
        const nl = t.indexOf('\n'), name = (nl < 0 ? t : t.slice(0, nl)).trim(), body = nl < 0 ? '' : t.slice(nl + 1).trim(), key = name.toLowerCase();
        if (key === 'auch gesucht als') { out.woerter = liste(body); continue; }
        if (key === 'typische fragen') { out.fragen = liste(body.replace(/^\s*[-*]\s*/gm, '\n')); continue; }
        if (key === 'siehe auch') { out.siehe = (body.match(/\b[A-Z]\d{1,2}\b/g) || []); continue; }
        if (NICHT_SUCHEN.has(key) || !body) continue;
        if (/^\s*\|/m.test(body)) {
            for (const r of tabellenZeilen(body)) { const s = r.join(' – '); if (PLATZHALTER.test(s)) continue; out.module.push({ abschnitt: name, text: ohneMarkdown(s) }); if (key !== 'voraussetzungen') inhalt++; }
            continue;
        }
        if (PLATZHALTER.test(body) && !/[a-zäöü]{4,}[\s\S]{80,}/.test(body.replace(PLATZHALTER, ''))) continue;
        const klar = ohneMarkdown(body); if (!klar) continue;
        out.module.push({ abschnitt: name, text: klar }); if (!['ziel', 'wozu / wann', 'voraussetzungen'].includes(key)) inhalt++;
    }
    out.platzhalter = inhalt === 0 || (kopf.status === 'in-arbeit' && PLATZHALTER.test(String(md)) && inhalt < 2);
    return out;
}

export function parseIndex(md) {
    const { text } = kopfUndText(md), out = [];
    for (const l of text.split('\n')) {
        const m = /^\|\s*(.+?)\s*\|\s*([A-E]\d{1,2})\b[^|]*\|\s*$/.exec(l);
        if (m && !/^ich möchte/i.test(m[1]) && !/^-+$/.test(m[1])) out.push({ frage: m[1].replace(/`/g, ''), id: m[2] });
    }
    return out;
}
