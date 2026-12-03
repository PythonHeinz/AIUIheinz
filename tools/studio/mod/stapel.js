/* tools/studio/mod/stapel.js – reine Logik des Stapels (KI über viele eigene Fotos, ein Foto je Anfrage). Kein DOM, kein Netz.
 * Das Modell beschreibt, nennt Schlagwörter, ordnet ein oder listet; Zählen, Summieren, Gruppieren und Sortieren macht der Code. Keine Personenerkennung: Personen werden nur allgemein beschrieben.
 *   AUFGABEN                                 ['describe','keywords','classify','text','count']
 *   baueAnfrage(aufgabe, p, sprache)         -> { system, prompt, schema }          p = { klassen: [..], was: '..' }
 *   liesAntwort(aufgabe, text, p)            -> { wert }                           wert: Text | [Schlagwörter] | Klasse | Zahl; wirft bei unlesbarer Antwort
 *   anzeige(aufgabe, wert)                   -> Text für Tabelle und Export
 *   auswertung(lauf)                         -> [{ label, wert }]                    Verteilung, Häufigkeit, Summe (vom Code gezählt)
 *   zeilen(lauf, namen) / csv / markdown / json   Ausgabe; csv mit Anführungszeichen nach RFC 4180
 *   schaetzeLauf(daten, engine, modell, meta, o)  -> { usd|null, je|null }           Vorschau je Lauf (nur Cloud), nie geraten
 *   neuerLauf(o) / naechste(lauf)            Laufzustand (fortsetzbar): Fotos ohne Ergebnis kommen noch dran */
import { preisFuer, schaetzeLesen } from '../../../lib/shared/kosten.js';

export const AUFGABEN = ['describe', 'keywords', 'classify', 'text', 'count'];
const REGEL = { en: 'Never identify or name people; describe them only in general terms (for example "a person"). Answer only with the requested JSON.', de: 'Nenne oder erkenne niemals Personen; beschreibe sie nur allgemein (zum Beispiel „eine Person“). Antworte nur mit dem verlangten JSON.' };
export const KEINE = 'none';
const MAX_KEYWORDS = 12;

export function klassenListe(text) {
    const seen = new Set(), out = [];
    String(text || '').split(/[,;\n]+/).forEach((s) => { const k = s.trim(); if (k && !seen.has(k.toLowerCase()) && k.toLowerCase() !== KEINE) { seen.add(k.toLowerCase()); out.push(k); } });
    return out.slice(0, 20);
}

export function baueAnfrage(aufgabe, p, sprache) {
    p = p || {}; const de = sprache === 'de', sys = REGEL[de ? 'de' : 'en'];
    const o = (props, req) => ({ type: 'object', properties: props, required: req, additionalProperties: false });
    switch (aufgabe) {
        case 'describe': return { system: sys, prompt: de ? 'Beschreibe dieses Foto in ein bis zwei Sätzen. Antwort als JSON {"beschreibung": "..."}.' : 'Describe this photo in one or two sentences. Reply as JSON {"beschreibung": "..."}.', schema: o({ beschreibung: { type: 'string' } }, ['beschreibung']) };
        case 'keywords': return { system: sys, prompt: de ? 'Nenne bis zu ' + MAX_KEYWORDS + ' kurze Schlagwörter zu diesem Foto. Antwort als JSON {"schlagwoerter": ["..."]}.' : 'Give up to ' + MAX_KEYWORDS + ' short keywords for this photo. Reply as JSON {"schlagwoerter": ["..."]}.', schema: o({ schlagwoerter: { type: 'array', items: { type: 'string' } } }, ['schlagwoerter']) };
        case 'classify': {
            const k = (p.klassen || []).concat([KEINE]);
            return { system: sys, prompt: (de ? 'Ordne dieses Foto genau einer dieser Klassen zu: ' : 'Assign this photo to exactly one of these classes: ') + k.join(', ') + (de ? '. Passt keine, antworte "' + KEINE + '". Antwort als JSON {"klasse": "..."}.' : '. If none fits, answer "' + KEINE + '". Reply as JSON {"klasse": "..."}.'), schema: o({ klasse: { type: 'string', enum: k } }, ['klasse']) };
        }
        case 'text': return { system: sys, prompt: de ? 'Lies allen sichtbaren Text in diesem Foto Zeichen für Zeichen ab, ohne etwas zu ergänzen. Ist keiner zu sehen, gib einen leeren Text zurück. Antwort als JSON {"text": "..."}.' : 'Read all visible text in this photo exactly, adding nothing. If there is none, return an empty text. Reply as JSON {"text": "..."}.', schema: o({ text: { type: 'string' } }, ['text']) };
        case 'count': return { system: sys, prompt: (de ? 'Liste jedes sichtbare Exemplar dieser Sache einzeln auf: ' : 'List every visible instance of this one by one: ') + String(p.was || '').trim() + (de ? '. Gibt es keines, ist die Liste leer. Antwort als JSON {"objekte": ["..."]}.' : '. If there are none, the list is empty. Reply as JSON {"objekte": ["..."]}.'), schema: o({ objekte: { type: 'array', items: { type: 'string' } } }, ['objekte']) };
        default: throw new Error('unknown task');
    }
}

function json(text) {
    const s = String(text || '').trim(); if (!s) return null;
    try { return JSON.parse(s); } catch (e) { /* Zaun oder Vortext entfernen */ }
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; } }
    return null;
}

export function liesAntwort(aufgabe, text, p) {
    const j = json(text); if (!j || typeof j !== 'object') { const e = new Error('parse'); e.code = 'PARSE'; throw e; }
    const str = (v) => (typeof v === 'string' ? v.trim() : v === null || v === undefined ? '' : String(v).trim());
    switch (aufgabe) {
        case 'describe': return { wert: str(j.beschreibung) };
        case 'text': return { wert: str(j.text) };
        case 'keywords': {
            const seen = new Set(), out = [];
            (Array.isArray(j.schlagwoerter) ? j.schlagwoerter : []).forEach((x) => { const k = str(x).toLowerCase(); if (k && !seen.has(k)) { seen.add(k); out.push(k); } });
            return { wert: out.slice(0, MAX_KEYWORDS) };
        }
        case 'classify': {
            const k = str(j.klasse).toLowerCase(), hit = ((p && p.klassen) || []).find((c) => c.toLowerCase() === k);
            return { wert: hit || KEINE };
        }
        case 'count': {
            if (Array.isArray(j.objekte)) return { wert: j.objekte.length };
            const n = Number(j.anzahl); if (isFinite(n) && n >= 0) return { wert: Math.round(n) };
            const e = new Error('parse'); e.code = 'PARSE'; throw e;
        }
        default: throw new Error('unknown task');
    }
}

export const anzeige = (aufgabe, wert) => (aufgabe === 'keywords' ? (wert || []).join(', ') : wert === null || wert === undefined ? '' : String(wert));

export function neuerLauf(o) {
    return { v: 1, id: o.id, ts: o.ts || Date.now(), aufgabe: o.aufgabe, params: o.params || {}, engine: o.engine, modell: o.modell, wolke: !!o.wolke, ids: (o.ids || []).slice(), ergebnisse: {}, summeUsd: 0, status: 'neu' };
}
export const naechste = (lauf) => lauf.ids.filter((id) => !lauf.ergebnisse[id]);
export const fortschritt = (lauf) => ({ fertig: lauf.ids.filter((id) => lauf.ergebnisse[id] && !lauf.ergebnisse[id].fehler).length, fehler: lauf.ids.filter((id) => lauf.ergebnisse[id] && lauf.ergebnisse[id].fehler).length, gesamt: lauf.ids.length });

export function auswertung(lauf) {
    const ok = lauf.ids.map((id) => lauf.ergebnisse[id]).filter((r) => r && !r.fehler), out = [];
    if (lauf.aufgabe === 'classify') {
        const m = new Map(); ok.forEach((r) => m.set(r.wert, (m.get(r.wert) || 0) + 1));
        Array.from(m.entries()).sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).forEach(([k, n]) => out.push({ label: k, wert: n }));
    } else if (lauf.aufgabe === 'keywords') {
        const m = new Map(); ok.forEach((r) => (r.wert || []).forEach((k) => m.set(k, (m.get(k) || 0) + 1)));
        Array.from(m.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 20).forEach(([k, n]) => out.push({ label: k, wert: n }));
    } else if (lauf.aufgabe === 'count') {
        out.push({ label: 'sum', wert: ok.reduce((n, r) => n + (r.wert || 0), 0) }, { label: 'photos', wert: ok.filter((r) => r.wert > 0).length });
    } else if (lauf.aufgabe === 'text') {
        out.push({ label: 'photos', wert: ok.filter((r) => r.wert).length });
    }
    return out;
}

export function zeilen(lauf, namen) {
    return lauf.ids.map((id) => { const r = lauf.ergebnisse[id]; return { id: id, name: (namen && namen[id]) || id, wert: r ? (r.fehler ? '' : anzeige(lauf.aufgabe, r.wert)) : '', fehler: r && r.fehler ? r.fehler : '' }; });
}
const csvZelle = (s) => { s = String(s === null || s === undefined ? '' : s); return /[",\n\r;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export function csv(lauf, namen) {
    const z = zeilen(lauf, namen);
    return ['file,result,error'].concat(z.map((r) => [r.name, r.wert, r.fehler].map(csvZelle).join(','))).join('\r\n') + '\r\n';
}
const mdZelle = (s) => String(s || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
export function markdown(lauf, namen) {
    const z = zeilen(lauf, namen);
    return '| file | result |\n|---|---|\n' + z.map((r) => '| ' + mdZelle(r.name) + ' | ' + mdZelle(r.fehler ? '(' + r.fehler + ')' : r.wert) + ' |').join('\n') + '\n';
}
export function jsonText(lauf, namen) {
    return JSON.stringify({ aufgabe: lauf.aufgabe, parameter: lauf.params, engine: lauf.engine, modell: lauf.modell, wolke: lauf.wolke, erstellt: new Date(lauf.ts).toISOString(), summeUsd: lauf.wolke ? lauf.summeUsd : null,
        auswertung: auswertung(lauf), ergebnisse: lauf.ids.map((id) => { const r = lauf.ergebnisse[id] || {}; return { datei: (namen && namen[id]) || id, ergebnis: r.fehler ? null : (r.wert === undefined ? null : r.wert), fehler: r.fehler || null }; }) }, null, 2);
}

export function schaetzeLauf(daten, engine, modell, meta, o) {
    const p = preisFuer(daten, engine, modell, meta || null);
    if (!p) return { usd: null, je: null };
    const e = schaetzeLesen(p, { bilder: [{ w: o.kante || 1024, h: Math.round((o.kante || 1024) * 0.75) }], zeichen: o.zeichen || 400, ausgabeToken: o.ausgabeToken || 150 });
    return { usd: e.usd === null ? null : e.usd * (o.anzahl || 1), je: e.usd };
}
