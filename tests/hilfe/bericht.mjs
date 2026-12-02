// Misst die Trefferquote der Handbuch-Suche gegen tests/hilfe/fragen.json:  node tests/hilfe/bericht.mjs
import fs from 'node:fs';
import { aufbereiten, suche } from '../../lib/hilfe/index.js';
const D = new URL('../../docs/benutzer/', import.meta.url).pathname;
export function ladeIndex() { const manifest = JSON.parse(fs.readFileSync(D + 'manifest.json', 'utf8')), dateien = {}; for (const c of manifest.chapters) dateien[c.file] = fs.readFileSync(D + c.file, 'utf8'); return aufbereiten({ manifest, dateien }); }
export function messe() {
    const ix = ladeIndex(), fr = JSON.parse(fs.readFileSync(new URL('./fragen.json', import.meta.url), 'utf8')).fragen, z = { n: 0, top1: 0, top3: 0, leerN: 0, leerOk: 0, fehler: [] };
    for (const q of fr) {
        const r = suche(q.f, { index: ix, max: 3 }), ids = r.treffer.map(t => t.id);
        if (q.leer) { z.leerN++; if (!ids.length) z.leerOk++; else z.fehler.push('SOLLTE LEER SEIN: ' + q.f + ' -> ' + ids.join(',')); continue; }
        z.n++; if (ids[0] && q.ok.includes(ids[0])) z.top1++; if (ids.some(i => q.ok.includes(i))) z.top3++; else z.fehler.push('KEIN TREFFER: ' + q.f + ' (erwartet ' + q.ok[0] + ') -> ' + (ids.join(',') || 'leer'));
        if (ids[0] && !q.ok.includes(ids[0]) && ids.some(i => q.ok.includes(i))) z.fehler.push('nur unter den ersten 3: ' + q.f + ' -> ' + ids.join(','));
    }
    return z;
}
if (import.meta.url === 'file://' + process.argv[1]) { const z = messe(); console.log(`Antwortfragen: ${z.n}, Treffer auf Platz 1: ${z.top1} (${Math.round(100 * z.top1 / z.n)} %), in den ersten 3: ${z.top3} (${Math.round(100 * z.top3 / z.n)} %); Fragen ohne Antwort richtig leer: ${z.leerOk}/${z.leerN}`); z.fehler.forEach(f => console.log(' -', f)); }
