/* lib/wissen/eigene.js – „Mein Wiki“: Seiten anlegen, ändern, anhängen, löschen, Verweise und Schlagwörter lesen, Rückverweise, Export und Wiederherstellen (rein; der Speicher kommt als Parameter).
 *   verweise(md) -> Titel aus [[Titel]] und [[Titel|Anzeige]]      tags(md) -> Schlagwörter aus #wort (Überschriften mit „# “ zählen nicht)
 *   speichere(sp, qid, { titel, text, herkunft }, jetzt) -> Eintrag   haengeAn(sp, qid, titel, zusatz, herkunft, jetzt) -> Eintrag (legt die Seite an, wenn sie fehlt)
 *   loescheSeite(sp, qid, titel)   seiten(sp, qid) -> alphabetisch   rueckverweise(sp, qid, titel) -> Seiten, die auf `titel` verweisen
 *   zitatBlock(h) -> Markdown-Block aus einer Herkunft { buch, autor, kapitel, zitat, am }
 *   exportJSON(sp, qid) / wiederherstellen(sp, qid, json) -> Anzahl      importiereBuch(sp, json, dateiname) -> { quelle, n, ersetzt }   exportDateien(sp, qid) -> [{ name, text }] (je Seite eine Markdown-Datei mit Kopf) */
import { keyOf } from './schluessel.js';
import { TYPEN, normKennzahlen } from './karte.js';
import { DOMAENEN, ART, EIGEN_ID, neueQuelle } from './quelle.js';
import { normModule, inhaltAusModule } from './module.js';

export function verweise(md) {
    const out = [], re = /\[\[([^\[\]|]+?)(?:\|[^\[\]]*)?\]\]/g; let m;
    while ((m = re.exec(String(md || '')))) { const t = m[1].trim(); if (t && !out.includes(t)) out.push(t); }
    return out;
}
export function tags(md) {
    const out = [], re = /(?:^|[\s(])#([\p{L}][\p{L}\p{N}_-]*)/gu; let m;
    for (const z of String(md || '').split('\n')) { re.lastIndex = 0; while ((m = re.exec(z))) { const t = m[1].toLowerCase(); if (!out.includes(t)) out.push(t); } }
    return out;
}
export function zitatBlock(h) {
    h = h || {}; const z = [];
    if (h.zitat) z.push(String(h.zitat).trim().split('\n').map(l => '> ' + l).join('\n'));
    const q = [h.autor, h.buch ? '*' + h.buch + '*' : '', h.kapitel].filter(Boolean).join(', ');
    if (q) z.push('— ' + q + (h.am ? ' (' + h.am + ')' : ''));
    return z.join('\n\n');
}
const alt = async (sp, qid, titel) => (await sp.hole(qid, keyOf(titel))).find(e => e.t === titel) || (await sp.hole(qid, keyOf(titel)))[0] || null;

const normMedien = (l) => (Array.isArray(l) ? l : []).filter(m => m && /^[a-z0-9][a-z0-9-]{0,80}\.(jpg|png|gif|webp)$/.test(String(m.datei || ''))).map(m => ({ datei: String(m.datei), caption: String(m.caption || '').slice(0, 200) })).slice(0, 40);
export async function speichere(sp, qid, { titel, text, herkunft, typ, domaene, kennzahlen, medien, roh, module }, jetzt) {
    titel = String(titel || '').trim(); if (!titel) throw new Error('Titel fehlt');
    const k = keyOf(titel), vorher = await alt(sp, qid, titel), mods = module !== undefined ? normModule(module) : (vorher && vorher.module) || [], md = module !== undefined && mods.length ? inhaltAusModule(mods) : String(text || '');
    if (vorher && vorher.t !== titel) await sp.loesche(qid, vorher.k, vorher.t);
    const e = { q: qid, k, t: titel, x: md, v: '', tags: tags(md), links: verweise(md), h: herkunft || (vorher && vorher.h) || null, e: (vorher && vorher.e) || jetzt || '', g: jetzt || '',
        typ: TYPEN.includes(typ) ? typ : (vorher && TYPEN.includes(vorher.typ) ? vorher.typ : 'begriff'), domaene: DOMAENEN.includes(domaene) ? domaene : (vorher && vorher.domaene) || '',
        kennzahlen: kennzahlen !== undefined ? normKennzahlen(kennzahlen) : (vorher && vorher.kennzahlen) || [], medien: medien !== undefined ? normMedien(medien) : (vorher && vorher.medien) || [],
        module: module !== undefined || (text == null && mods.length) ? mods : [], roh: roh !== undefined ? String(roh || '').slice(0, 60000) : (vorher && vorher.roh) || '' };
    await sp.put(e); return e;
}
export async function haengeAn(sp, qid, titel, zusatz, herkunft, jetzt) {
    const v = await alt(sp, qid, titel), neu = v ? (v.x ? v.x + '\n\n' : '') + zusatz : zusatz;
    return speichere(sp, qid, { titel: v ? v.t : titel, text: neu, herkunft: herkunft || (v && v.h) }, jetzt);
}
export async function loescheSeite(sp, qid, titel) { const e = await alt(sp, qid, titel); if (e) await sp.loesche(qid, e.k, e.t); return !!e; }
export async function seiten(sp, qid) { return (await sp.alle(qid)).filter(e => !e.v).sort((a, b) => a.k < b.k ? -1 : a.k > b.k ? 1 : 0); }
export async function rueckverweise(sp, qid, titel) { const k = keyOf(titel); return (await seiten(sp, qid)).filter(e => (e.links || []).some(l => keyOf(l) === k) && e.k !== k); }

export async function exportJSON(sp, qid) {
    const q = await sp.quelle(qid);
    return JSON.stringify({ format: 'wikiheinz-1', quelle: q ? { id: q.id, name: q.name } : { id: qid }, seiten: (await seiten(sp, qid)).map(e => ({ titel: e.t, text: e.x, tags: e.tags || [], links: e.links || [], herkunft: e.h || null, erstellt: e.e || '', geaendert: e.g || '', typ: e.typ || 'begriff', domaene: e.domaene || '', kennzahlen: e.kennzahlen || [], medien: e.medien || [], module: e.module || [], roh: e.roh || '' })) }, null, 1);
}
export async function wiederherstellen(sp, qid, json) {
    let o; try { o = JSON.parse(String(json).replace(/^\uFEFF/, '')); } catch { throw new Error('Datei nicht lesbar (' + (String(json).length ? 'kein JSON, Anfang: „' + String(json).slice(0, 20).replace(/\s+/g, ' ') + '“' : 'leer, 0 Zeichen') + ')'); }
    if (!o || o.format !== 'wikiheinz-1' || !Array.isArray(o.seiten)) throw new Error('Kein WikiHeinz-Export');
    let n = 0;
    for (const s of o.seiten) { if (!s || !s.titel) continue; const k = keyOf(s.titel), md = String(s.text || ''); await sp.put({ q: qid, k, t: String(s.titel), x: md, v: '', tags: tags(md), links: verweise(md), h: s.herkunft || null, e: s.erstellt || '', g: s.geaendert || '',
        typ: TYPEN.includes(s.typ) ? s.typ : 'begriff', domaene: DOMAENEN.includes(s.domaene) ? s.domaene : '', kennzahlen: normKennzahlen(s.kennzahlen), medien: normMedien(s.medien), module: normModule(s.module), roh: String(s.roh || '').slice(0, 60000) }); n++; }
    return n;
}
/* Ein Handbuch (Export-Format wikiheinz-1 mit eigener Quellen-ID) als schreibgeschützte Quelle ablegen; eine vorhandene Quelle gleicher ID wird ersetzt.
   -> { quelle, n, ersetzt } */
export async function importiereBuch(sp, json, dateiname) {
    let o; try { o = JSON.parse(String(json).replace(/^\uFEFF/, '')); } catch { throw new Error('Datei nicht lesbar'); }
    if (!o || o.format !== 'wikiheinz-1' || !Array.isArray(o.seiten)) throw new Error('Kein WikiHeinz-Export');
    // Name und ID der Quelle: aus der Datei; trägt sie „Mein Wiki“ (Export) oder nichts, dann aus dem Dateinamen („heinz-handbuch.json“ -> „heinz handbuch“)
    const stamm = String(dateiname || '').replace(/\.json$/i, '').replace(/[-_]+/g, ' ').trim(), qd = o.quelle || {};
    const eigenes = !qd.id || qd.id === EIGEN_ID;
    const q = neueQuelle({ id: eigenes ? (stamm || 'handbuch') : qd.id, name: eigenes || !qd.name ? (stamm ? stamm.replace(/(^|\s)\S/g, c => c.toUpperCase()) : 'Handbuch') : qd.name, art: ART.BUCH, sprache: 'de', stand: String(o.stand || '').slice(0, 20), domaene: o.domaene, fertig: true });
    if (q.id === EIGEN_ID) q.id = 'handbuch';
    const ersetzt = !!(await sp.quelle(q.id)); if (ersetzt) await sp.quelleLoeschen(q.id);
    const l = [];
    for (const s of o.seiten) {
        // Bücher mit Seiten: `seite` (Zahl) und `kapitel` (Text) je Eintrag, `k` darf der feste Schlüssel „S0042“ sein; Seiten ohne Text bleiben erhalten (lückenlose Seitenzahlen).
        const seite = Number.isInteger(s && s.seite) && s.seite > 0 ? s.seite : 0;
        if (!s || !(s.titel || seite)) continue;
        const titel = String(s.titel || 'Seite ' + seite), k = (seite && s.k && keyOf(String(s.k))) || keyOf(titel), md = String(s.text || '');
        const z = { q: q.id, k, t: titel, x: md, v: '', tags: tags(md), links: verweise(md), h: s.herkunft || null, e: s.erstellt || '', g: s.geaendert || '',
            typ: TYPEN.includes(s.typ) ? s.typ : 'begriff', domaene: DOMAENEN.includes(s.domaene) ? s.domaene : '', kennzahlen: normKennzahlen(s.kennzahlen), medien: [], module: normModule(s.module), roh: '' };
        if (seite) { z.seite = seite; if (s.kapitel) z.kapitel = String(s.kapitel).slice(0, 200); }
        l.push(z);
    }
    await sp.add(q.id, l); q.anzahl = l.length; q.gelesen = l.length; await sp.quelleSetzen(q);
    return { quelle: q, n: l.length, ersetzt };
}
/* Ein gelesenes PDF (lib/embed/pdf.js `liesPdf`: { titel, seiten, ohneText, einheiten }) als schreibgeschütztes Buch ablegen: ein Eintrag je Seite
   (k = „s0042“, feste Stellenzahl, seite = 42, t = „Seite 42“, x = Seitentext; Seiten ohne Text bleiben mit leerem x, die Seitenzahlen bleiben lückenlos).
   Eine vorhandene Quelle gleicher ID wird ersetzt. -> { quelle, n, ohneText, ersetzt } */
export async function speicherePdfBuch(sp, pdf, dateiname) {
    if (!pdf || !(pdf.seiten > 0)) throw new Error('Keine Seiten');
    const stamm = String(dateiname || '').replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').trim(), name = String(pdf.titel || '').trim() || stamm || 'PDF-Buch';
    const q = neueQuelle({ id: stamm || name, name, art: ART.BUCH, sprache: 'de', fertig: true });
    const ersetzt = !!(await sp.quelle(q.id)); if (ersetzt) await sp.quelleLoeschen(q.id);
    const text = new Map((pdf.einheiten || []).map(e => [e.ref && e.ref.seite, String(e.text || '')])), stellen = Math.max(4, String(pdf.seiten).length), l = [];
    for (let n = 1; n <= pdf.seiten; n++) l.push({ q: q.id, k: 's' + String(n).padStart(stellen, '0'), t: 'Seite ' + n, x: text.get(n) || '', v: '', tags: [], links: [], h: null, e: '', g: '', typ: 'begriff', domaene: '', kennzahlen: [], medien: [], module: [], roh: '', seite: n });
    for (let i = 0; i < l.length; i += 500) await sp.add(q.id, l.slice(i, i + 500));
    q.anzahl = l.length; q.gelesen = l.length; await sp.quelleSetzen(q);
    return { quelle: q, n: l.length, ohneText: pdf.ohneText || 0, ersetzt };
}
const dateiname = (t) => String(t).normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Seite';
export async function exportDateien(sp, qid) {
    const out = [], benutzt = new Set();
    for (const e of await seiten(sp, qid)) {
        let n = dateiname(e.t), i = 1; while (benutzt.has(n.toLowerCase())) n = dateiname(e.t) + ' (' + (++i) + ')';
        benutzt.add(n.toLowerCase());
        const kopf = ['---', 'titel: ' + JSON.stringify(e.t)]; if ((e.tags || []).length) kopf.push('tags: [' + e.tags.join(', ') + ']'); if (e.g) kopf.push('geaendert: ' + e.g); if (e.typ && e.typ !== 'begriff') kopf.push('typ: ' + e.typ); if (e.domaene) kopf.push('domaene: ' + e.domaene); kopf.push('---', '');
        out.push({ name: n + '.md', text: kopf.join('\n') + '\n# ' + e.t + '\n\n' + e.x + '\n' });
    }
    return out;
}
