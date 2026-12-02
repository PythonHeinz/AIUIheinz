// Messung der Einbettungssuche am Handy (Termux, Node) – Messplan EM1 bis EM6 aus docs/EMBEDDING_PHASE0.md.
//   cd ~/AIUIheinz && node tests/embed/messen.mjs --modell embeddinggemma,nomic-embed-text
// Optionen: --litert <URL> (Standard aus; z. B. http://127.0.0.1:9379 – misst dann LiteRT-LM über /v1/embeddings statt Ollama; Modellname z. B. embeddinggemma2, Zusatz ,gpu möglich)   --ollama <URL> (Standard http://localhost:11434)   --modell <Name[,Name]>   --form f32|int8   --dim <Zahl> (Matryoshka-Kürzung)   --stapel <Zahl> (Standard 16)
//           --fragen <Datei[,Datei]> (Format wie tests/hilfe/fragen.json; Standard: fragen.json und, falls vorhanden, fragen_umschreibung.json)   --ohne-aufbau (nur EM1, EM5, EM6)
// Schreibt die Ergebnisse auf den Bildschirm und nach data/embed-messung-<Zeitstempel>.json (data/ ist nicht im Repo). Das Handbuch wird auf dem Gerät eingebettet, nichts verlässt das Handy.
// Der Index liegt nur im Arbeitsspeicher (kein Browser nötig). Dieses Skript ist ein Messwerkzeug und spricht Ollama bewusst direkt an (wie speedtest.js im Dashboard).
import fs from 'node:fs';
import path from 'node:path';
import { neuerEmbed } from '../../lib/embed/kern.js';
import { neuerSpeicher } from '../../lib/embed/speicher.js';
import { schemaFuer } from '../../lib/embed/schema.js';
import { kuerze } from '../../lib/embed/vektor.js';
import { suche as wortSuche } from '../../lib/hilfe/index.js';
import { ladeIndex } from '../hilfe/bericht.mjs';
import { handbuchQuelle, WURZEL } from './hilfsmittel.mjs';

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const OLLAMA = String(arg('ollama', 'http://localhost:11434')).replace(/\/+$/, '');
const LITERT = arg('litert', false) === false ? '' : String(arg('litert', 'http://127.0.0.1:9379')).replace(/\/+$/, '');
const MODELLE = String(arg('modell', 'embeddinggemma')).split(',').map(s => s.trim()).filter(Boolean);
const FORM = arg('form', 'f32'), DIM = Number(arg('dim', 0)) || 0, STAPEL = Number(arg('stapel', 16)) || 16, OHNE_AUFBAU = arg('ohne-aufbau', false) === true;
const sek = (ms) => Math.round(ms) / 1000, med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const ram = () => { try { const m = fs.readFileSync('/proc/meminfo', 'utf8'); const g = (k) => Number((m.match(new RegExp(k + ':\\s+(\\d+)')) || [0, 0])[1]) / 1024; return { freiMB: Math.round(g('MemAvailable')), gesamtMB: Math.round(g('MemTotal')) }; } catch (e) { return null; } };

async function litertEmbed(model, texte) {
    const t0 = performance.now(), vectors = [];
    for (const t of texte) { // Einzelanfragen: Stapel in /v1/embeddings ist bei LiteRT-LM nicht belegt
        const r = await fetch(LITERT + '/v1/embeddings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model, input: t }) });
        if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200)), { kind: r.status === 404 ? 'modell' : 'dienst' });
        const d = await r.json(); vectors.push(d.data[0].embedding);
    }
    return { vectors, ms: performance.now() - t0 };
}
async function ollamaEmbed(model, texte, dimensions) {
    if (LITERT) return litertEmbed(model, texte);
    const t0 = performance.now();
    const r = await fetch(OLLAMA + '/api/embed', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model, input: texte, truncate: true, keep_alive: '5m', ...(dimensions ? { dimensions } : {}) }) });
    if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200)), { kind: r.status === 404 ? 'modell' : 'dienst' });
    const d = await r.json();
    return { vectors: d.embeddings, ms: performance.now() - t0 };
}
const kosinus = (a, b) => { let s = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return s / Math.sqrt(x * y); };

const GLEICH = [['Wie sichere ich meine Daten?', 'Wie mache ich eine Datensicherung?'], ['Das Modell antwortet sehr langsam.', 'Die Antworten dauern ewig.'], ['Ich möchte ein Foto in den Chat einfügen.', 'Wie hänge ich ein Bild an?'],
    ['Wie lade ich die Wikipedia aufs Handy?', 'Offline-Lexikon herunterladen und einrichten'], ['Online-Modelle ausschalten', 'Verbindung ins Internet sperren'], ['Wo trage ich den API-Schlüssel ein?', 'Zugangsschlüssel für den Cloud-Dienst hinterlegen'],
    ['Wie ziehe ich auf ein neues Handy um?', 'Alle Daten auf ein anderes Telefon übertragen'], ['Die Standheizung programmieren', 'Vorwahluhr einstellen'], ['Das Programm startet nicht.', 'Der Start schlägt fehl.'], ['Wie ändere ich den Systemprompt?', 'Die Grundanweisung für das Modell bearbeiten']];
const ANDERS = [['Wie sichere ich meine Daten?', 'Wie lösche ich meine Daten?'], ['Ein Foto an den Chat anhängen', 'Ein Foto aus dem Chat löschen'], ['Wikipedia aufs Handy laden', 'Wikipedia im Browser öffnen'], ['Online-Modelle einschalten', 'Online-Modelle ausschalten'],
    ['Das Modell antwortet langsam', 'Das Modell antwortet auf Englisch'], ['API-Schlüssel eintragen', 'API-Schlüssel widerrufen'], ['Neues Handy einrichten', 'Altes Handy verkaufen'], ['Heizung programmieren', 'Heizung entlüften'],
    ['Programm starten', 'Programm beenden'], ['Systemprompt ändern', 'Systemprompt exportieren']];

const rrf = (listen, k = 60, gew = []) => { const s = new Map(); listen.forEach((l, li) => l.forEach((id, i) => s.set(id, (s.get(id) || 0) + (gew[li] || 1) / (k + i + 1)))); return [...s.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]); };
const einzigartig = (ids) => [...new Set(ids)];

async function messeModell(model, fragen, hilfeIndex) {
    const aus = { modell: model, form: FORM, dim: DIM || null, stapel: STAPEL }, ps = async () => { if (LITERT) return null; try { return (await (await fetch(OLLAMA + '/api/ps')).json()).models.map(m => ({ name: m.name, groesseMB: Math.round((m.size || 0) / 1048576) })); } catch (e) { return null; } };
    console.log(`\n=== ${model} ===`);
    aus.ramVor = ram();
    // EM1/EM5: Tempo, Vektorlänge, Kaltstart
    try {
        const kalt = await ollamaEmbed(model, ['Wie sichere ich meine Daten?'], DIM);
        aus.dim = kalt.vectors[0].length; aus.kaltstartS = sek(kalt.ms);
        const warm = []; for (let i = 0; i < 5; i++) warm.push((await ollamaEmbed(model, ['Wie sichere ich meine Daten, Nummer ' + i + '?'], DIM)).ms);
        const lang = 'Ein Satz im Handbuch beschreibt, wie man Einstellungen findet und ändert. '.repeat(14);
        const stapelT = await ollamaEmbed(model, Array.from({ length: 16 }, (_, i) => lang + i), DIM);
        aus.einzelWarmS = sek(med(warm)); aus.stapel16LangS = sek(stapelT.ms); aus.jeLangesStueckS = sek(stapelT.ms / 16);
        console.log(`EM1/EM5  Vektorlänge ${aus.dim} | erste Anfrage (kalt) ${aus.kaltstartS} s | kurze Frage warm ${aus.einzelWarmS} s | 16 Stücke à ${lang.length} Zeichen ${aus.stapel16LangS} s (${aus.jeLangesStueckS} s je Stück)`);
        aus.ps = await ps(); aus.ramMitModell = ram(); console.log('EM4      geladen: ' + JSON.stringify(aus.ps) + ' | RAM frei vorher/nachher (MB): ' + (aus.ramVor ? aus.ramVor.freiMB + ' / ' + (aus.ramMitModell || {}).freiMB : 'unbekannt'));
    } catch (e) { console.log('FEHLER bei EM1: ' + e.message + '\n  Modell installiert? ' + (LITERT ? 'litert-lm list' : 'ollama pull ' + model)); aus.fehler = String(e.message); return aus; }
    // EM6: Deutsch-Probe
    const schema = schemaFuer(model), paar = async (p) => { const r = await ollamaEmbed(model, [schema.dok(p[0], ''), schema.dok(p[1], '')], DIM); return kosinus(kuerze(r.vectors[0], DIM), kuerze(r.vectors[1], DIM)); };
    const g = [], a = []; for (const p of GLEICH) g.push(await paar(p)); for (const p of ANDERS) a.push(await paar(p));
    const mean = (x) => x.reduce((s, y) => s + y, 0) / x.length; let besser = 0; g.forEach((x, i) => { if (x > a[i]) besser++; });
    aus.em6 = { gleicheBedeutung: Math.round(mean(g) * 1000) / 1000, aehnlichAnders: Math.round(mean(a) * 1000) / 1000, gleichHoeher: besser + ' von ' + g.length };
    console.log(`EM6      Kosinus: gleiche Bedeutung Ø ${aus.em6.gleicheBedeutung} | ähnlich aussehend, andere Bedeutung Ø ${aus.em6.aehnlichAnders} | Paar mit gleicher Bedeutung höher: ${aus.em6.gleichHoeher}`);
    if (OHNE_AUFBAU) return aus;
    // Aufbau des Handbuch-Index auf dem Gerät
    const hb = handbuchQuelle(), anbieter = { modell: async () => model, embed: (t, o) => ollamaEmbed(model, t, o && o.dimensions), freigeben: async () => { if (!LITERT) await fetch(OLLAMA + '/api/generate', { method: 'POST', body: JSON.stringify({ model, keep_alive: 0 }) }); } };
    const E = neuerEmbed({ anbieter, speicher: neuerSpeicher(), stapel: STAPEL });
    const plan = await E.plane(hb, { form: FORM, dim: aus.dim }), akku0 = null; let letzte = 0;
    console.log(`Aufbau   ${plan.stuecke} Stücke, ${plan.zeichen} Zeichen, Index ca. ${(plan.bytes / 1048576).toFixed(2)} MB ...`);
    const b = await E.baue(hb, { form: FORM, dim: DIM, stapel: STAPEL, onFortschritt: (p) => { if (p.sekunden - letzte > 15) { letzte = p.sekunden; process.stdout.write(`  ${p.fertig}/${p.gesamt} nach ${Math.round(p.sekunden)} s\n`); } } });
    aus.aufbau = { stuecke: plan.stuecke, sekunden: Math.round(b.sekunden * 10) / 10, sJeStueck: Math.round(b.sekunden / Math.max(1, b.neu) * 1000) / 1000, bytes: plan.bytes }; aus.ramNachAufbau = ram();
    console.log(`EM4      Aufbau fertig: ${aus.aufbau.sekunden} s gesamt, ${aus.aufbau.sJeStueck} s je Stück | RAM frei danach: ${aus.ramNachAufbau ? aus.ramNachAufbau.freiMB + ' MB' : 'unbekannt'} (Akku und Wärme bitte von Hand notieren)`);
    // Trefferquote: Wort / Bedeutung / beides (Rang-Mischung, RRF k = 60)
    const z = { n: 0, wort: [0, 0], bed: [0, 0], hyb: [0, 0], hyb2: [0, 0] }, fehl = { wort: [], bed: [], hyb: [], hyb2: [] }, tZeit = [], topA = [], topL = [];
    for (const q of fragen) {
        const w = einzigartig(wortSuche(q.f, { index: hilfeIndex, max: 10 }).treffer.map(t => t.id));
        const t0 = performance.now(), r = await E.suche('handbuch', q.f, { max: 30 }); tZeit.push(performance.now() - t0);
        const bIds = einzigartig(r.treffer.map(t => t.id)); (q.leer ? topL : topA).push(r.treffer[0] ? r.treffer[0].punkte : 0);
        if (q.leer) continue;
        const h = rrf([w, bIds]), h2 = rrf([w, bIds], 60, [1, 2]); z.n++;
        for (const [k, ids] of [['wort', w], ['bed', bIds], ['hyb', h], ['hyb2', h2]]) { if (ids[0] && q.ok.includes(ids[0])) z[k][0]++; if (ids.slice(0, 3).some(i => q.ok.includes(i))) z[k][1]++; else fehl[k].push(q.f + ' (erwartet ' + q.ok[0] + ' → ' + ids.slice(0, 3).join(',') + ')'); }
    }
    const pr = (p) => p[0] + ' (' + Math.round(100 * p[0] / z.n) + ' %) / ' + p[1] + ' (' + Math.round(100 * p[1] / z.n) + ' %)';
    const ø = (x) => x.length ? Math.round(1000 * x.reduce((s, y) => s + y, 0) / x.length) / 1000 : 0, r3 = (v) => Math.round(1000 * v) / 1000;
    aus.treffer = { fragen: z.n, wortPlatz1_Top3: pr(z.wort), bedeutungPlatz1_Top3: pr(z.bed), hybridPlatz1_Top3: pr(z.hyb), hybridBedeutungDoppeltPlatz1_Top3: pr(z.hyb2), suchzeitMedianS: sek(med(tZeit)), kosinusPlatz1: { mitAntwort: ø(topA), ohneAntwort: ø(topL), mitAntwortMin: topA.length ? r3(Math.min(...topA)) : 0, ohneAntwortMax: topL.length ? r3(Math.max(...topL)) : 0 }, fehlgriffe: fehl };
    console.log(`Treffer  ${z.n} Fragen mit Antwort; Platz 1 / unter den ersten 3:\n         Wortsuche  ${pr(z.wort)}\n         Bedeutung  ${pr(z.bed)}\n         Beides     ${pr(z.hyb)}\n         Beides, Bedeutung doppelt gewichtet  ${pr(z.hyb2)}\n         Suchzeit je Frage (Median) ${aus.treffer.suchzeitMedianS} s | Kosinus Platz 1: Fragen mit Antwort Ø ${ø(topA)} (kleinster ${aus.treffer.kosinusPlatz1.mitAntwortMin}), ohne Antwort Ø ${ø(topL)} (größter ${aus.treffer.kosinusPlatz1.ohneAntwortMax}) – liegt der kleinste „mit“ über dem größten „ohne“, trägt eine Schwelle`);
    for (const k of ['bed', 'hyb']) if (fehl[k].length) console.log('  ' + (k === 'bed' ? 'Bedeutung' : 'Beides') + ' ohne Treffer unter den ersten 3:\n    - ' + fehl[k].join('\n    - '));
    await anbieter.freigeben(); return aus;
}

const dateien = String(arg('fragen', '')).split(',').filter(x => x && x !== 'true');
if (!dateien.length) { dateien.push(path.join(WURZEL, 'tests/hilfe/fragen.json')); const u = path.join(WURZEL, 'tests/hilfe/fragen_umschreibung.json'); if (fs.existsSync(u)) dateien.push(u); }
const fragen = dateien.flatMap(f => JSON.parse(fs.readFileSync(f, 'utf8')).fragen);
console.log(`Messung Einbettungssuche | Ollama ${OLLAMA} | Form ${FORM}${DIM ? ', ' + DIM + ' Dimensionen' : ''} | ${fragen.length} Fragen aus ${dateien.length} Datei(en) | ${new Date().toISOString()}`);
const hilfeIndex = ladeIndex(), ergebnis = [];
for (const m of MODELLE) ergebnis.push(await messeModell(m, fragen, hilfeIndex));
const out = path.join(WURZEL, 'data'); try { fs.mkdirSync(out, { recursive: true }); const f = path.join(out, 'embed-messung-' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + '.json'); fs.writeFileSync(f, JSON.stringify({ zeit: new Date().toISOString(), ollama: OLLAMA, litert: LITERT || null, form: FORM, dim: DIM, ergebnis }, null, 1)); console.log('\nErgebnis gespeichert: ' + path.relative(WURZEL, f) + ' (zum Kopieren in docs/EMBEDDING_PHASE0.md oder an Claude)'); } catch (e) { console.log('\n(Datei nicht geschrieben: ' + e.message + ')'); }
