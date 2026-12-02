// Gemeinsame Hilfen der Embedding-Tests: ein Schein-Embedder (Wörter auf Dimensionen gehasht; prüft die Mechanik, misst KEINE Bedeutungsgüte) und die Handbuch-Einheiten.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseKapitel } from '../../lib/hilfe/parse.js';
import { hash } from '../../lib/embed/teilen.js';

export const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const STAMM = (w) => w.toLowerCase().replace(/[^a-zäöüß0-9]/g, '').replace(/(en|er|e|n|s)$/, '');

/** Schein-Anbieter: Modellname, Zähler der Aufrufe, optional Vorsatz-Prüfung. */
export function scheinAnbieter({ modell = 'schein-embed', dim = 64, synonyme = {} } = {}) {
    const a = { aufrufe: [], modellName: modell, frei: 0 };
    a.modell = async () => { if (!a.modellName) throw Object.assign(new Error('kein Modell'), { kind: 'modell' }); return a.modellName; };
    a.embed = async (texte) => {
        a.aufrufe.push(texte.slice());
        return { vectors: texte.map(t => { const v = new Array(dim).fill(0); for (const w of t.split(/\s+/)) { const s = STAMM(synonyme[STAMM(w)] || w); if (s.length > 2) v[parseInt(hash(s), 16) % dim] += 1; } return v; }) };
    };
    a.freigeben = async () => { a.frei++; };
    return a;
}

export function handbuchQuelle() {
    const d = path.join(WURZEL, 'docs', 'benutzer'), einheiten = [];
    let kapitelZahl = 0;
    for (const f of fs.readdirSync(d).filter(f => /^[ABC]\d+-.*\.md$/.test(f)).sort()) {
        const k = parseKapitel(fs.readFileSync(path.join(d, f), 'utf8'));
        if (k.platzhalter) continue;
        kapitelZahl++;
        for (const m of k.module) einheiten.push({ gruppe: k.kopf.id, abschnitt: m.abschnitt || k.titel, text: m.text });
    }
    return { id: 'handbuch', stand: hash(JSON.stringify(einheiten)), einheiten, kapitelZahl };
}
