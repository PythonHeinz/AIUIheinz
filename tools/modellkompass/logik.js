/* tools/modellkompass/logik.js – Modellkompass: reine Funktionen (kein DOM, kein Netz, kein Speicher).
 *
 *   anreichern(caps, kd, roh, o)         -> Eintrag mit Fähigkeiten, Herkunft und Datenschutz (je Aussage ja / nein / unbekannt)
 *   filtern(eintraege, filter, kd)       -> { treffer: [{ e, offen: [Kriterien ohne Daten] }] }
 *   empfehlung(treffer, filter, meine)   -> { belastbar, grund, items: [{ e, warum: [..] }] }  (höchstens 5)
 *   parameterHilfe(caps, kd, o)          -> Zeilen „Was du einstellen kannst“ und die Felder des Request-JSON
 *
 * Regeln (docs/agent/AUFTRAG_Modellkompass.md): Ausschlüsse nur aus Daten („nein“), Eignung nur aus der geprüften Liste
 * (kd.geprueft), keine eigene Gesamtnote, jede Aussage mit Herkunft. „unbekannt“ wird nie als „ja“ behandelt.
 */
import { blatt, engineFuer } from '../models/blatt.js';
import { finde, eignung, zensur as zensurVon } from '../../lib/shared/anreicherung.js';

// Schlüssel der eigenen Angaben: dieselbe Form wie lib/shared/modellnotizen.js (ohne „models/“ vor der Modellkennung)
const mk = (e) => e.v + '|' + String(e.id).replace(/^models\//, '');

export const tri = (b) => (b === true ? 'ja' : b === false ? 'nein' : 'unbekannt');
const hat = (liste, x) => (Array.isArray(liste) ? tri(liste.indexOf(x) >= 0) : 'unbekannt');
const FELD_KOSTEN = (e) => (e.preis && typeof e.preis.in === 'number' ? e.preis.in + (typeof e.preis.out === 'number' ? e.preis.out : 0) : null);

/* roh: { v, id, art?, ctx?, preis?: {in,out} (USD je Mio. Token), gratis?, in?, out?, denken?, lora?, ablauf? }
 * o:   { provider, baseUrl, format, model } wie für blatt(). */
export function anreichern(caps, kd, roh, o, enr) {
    const vm = (kd.vermittler || {})[roh.v] || {};
    const b = o && caps ? blatt(caps, o) : null;
    const medien = b && b.medien ? b.medien : null;
    const ein = roh.in || (medien && medien.in) || null, aus = roh.out || (medien && medien.out) || null;
    const embed = roh.art === 'embed' || /embed/i.test(roh.id);
    const art = roh.art || (embed ? 'embed' : (aus && aus.indexOf('image') >= 0 && aus.indexOf('text') < 0 ? 'bild' : 'text'));
    const herkunft = {};
    herkunft.kann = roh.in || roh.out ? 'Liste des Anbieters' : (medien ? 'capabilities.json (' + (medien.status || '?') + ')' : null);
    let denken = roh.denken === undefined ? null : roh.denken;
    if (denken === null && b) { denken = b.denken ? true : null; if (b.denken) herkunft.denken = 'capabilities.json (' + ((b.regel && b.regel.status) || '?') + ')'; }
    else if (denken !== null) herkunft.denken = 'Liste des Anbieters';
    let json = 'unbekannt';
    if (b && b.json && b.json.mode) { json = b.json.mode === 'none' ? 'nein' : 'ja'; herkunft.json = 'capabilities.json (' + (b.json.status || '?') + ')'; }
    const preis = roh.preis || (b && b.preis && b.preis.usd && typeof b.preis.usd.in === 'number' ? { in: b.preis.usd.in, out: b.preis.usd.out } : null);
    if (preis) herkunft.preis = roh.preis ? 'Liste des Anbieters' : 'capabilities.json (' + ((b.preis && b.preis.status) || '?') + ')';
    let gratis = roh.gratis === undefined ? null : roh.gratis;
    if (gratis === null && preis && preis.in === 0 && preis.out === 0) gratis = true;
    else if (gratis === null && preis) gratis = false;
    const ctx = typeof roh.ctx === 'number' && roh.ctx > 0 ? roh.ctx : null;
    if (ctx) herkunft.ctx = 'Liste des Anbieters';
    const fach = ((kd.fachmodelle && kd.fachmodelle.eintraege) || []).filter((g) => new RegExp(g.match, 'i').test(roh.id));
    let geprueft = null;
    for (const g of (kd.geprueft && kd.geprueft.eintraege) || []) {
        if (g.v === roh.v && new RegExp(g.match, 'i').test(roh.id)) { geprueft = g; break; }
    }
    const ex = finde(enr, roh.id);
    const ze = zensurVon(ex);
    // Inhaltsfilter: Fremdquelle (UGI) vor den Angaben des Anbieters; „kein Anbieterfilter“ allein heißt nicht „offen“ (das Modell kann selbst ablehnen)
    const zensur = ze ? { wert: ze.wert, quelle: ze.quelle + (ze.w10 !== null ? ' ' + ze.w10 + '/10' : '') } : vm.inhaltsfilter === 'nein' ? { wert: 'offen', quelle: 'Anbieter' } : vm.inhaltsfilter === 'ja' ? { wert: 'streng', quelle: 'Anbieter' } : { wert: 'unbekannt', quelle: null };
    return {
        v: roh.v, id: roh.id, art, enr: ex, zensur, lokal: !!vm.lokal, region: vm.region || null, stufe: vm.stufe === undefined ? null : vm.stufe,
        zdr: vm.zdr || 'unbekannt', inhaltsfilter: vm.inhaltsfilter || 'unbekannt',
        vermittlerHerkunft: vm.quelle ? vm.quelle + (vm.stand ? ' (' + vm.stand + ')' : '') : null, vermittlerHinweis: vm.hinweis || null,
        kann: { text: art === 'text' ? 'ja' : (art === 'embed' || art === 'bild' ? 'nein' : hat(aus, 'text')), bild_aus: art === 'bild' ? 'ja' : hat(aus, 'image'),
            bild_ein: hat(ein, 'image'), audio: ein || aus ? tri((ein || []).indexOf('audio') >= 0 || (aus || []).indexOf('audio') >= 0) : 'unbekannt', embed: tri(art === 'embed') },
        denken: tri(art === 'text' ? denken : false), json: art === 'text' ? json : 'nein', ctx, preis, gratis: tri(gratis),
        lora: roh.lora === undefined || roh.lora === null ? 'unbekannt' : tri(roh.lora),
        ablaeuft: !!(b && b.abkuendigung) || !!roh.ablauf, herkunft, geprueft, fachEintraege: fach, faecher: fach.map((g) => g.fach),
    };
}

// ein Kriterium einer Anwendung -> ja / nein / unbekannt
function braucht(e, k) {
    switch (k) {
        case 'text': return e.kann.text;
        case 'ctx32k': return e.ctx === null ? 'unbekannt' : tri(e.ctx >= 32000);
        case 'json': return e.json;
        case 'denken': return e.denken;
        case 'bild_aus': return e.kann.bild_aus;
        case 'bild_ein': return e.kann.bild_ein;
        case 'audio': return e.kann.audio;
        case 'embed': return e.kann.embed;
        default: return 'unbekannt';
    }
}

export const FILTER_LEER = () => ({ fach: '', anwendungen: [], suche: '', herkunft: '', region: '', stufeMax: null, zdr: false, gratis: false, preisMax: null,
    denken: false, bildEin: false, json: false, audio: false, embed: false, ctxMin: null, lora: false, inhaltsfilter: '', vermittler: [], nurMeine: false, unbekanntZeigen: true });

export function filtern(eintraege, f, kd, meine) {
    const anw = ((kd && kd.anwendungen) || []).filter((a) => f.anwendungen.indexOf(a.id) >= 0);
    const such = String(f.suche || '').trim().toLowerCase();
    const treffer = [];
    for (const e of eintraege) {
        if (such && (e.id + ' ' + e.v).toLowerCase().indexOf(such) < 0) continue;
        if (f.vermittler.length && f.vermittler.indexOf(e.v) < 0) continue;
        if (f.nurMeine && !(meine && meine[mk(e)] && (meine[mk(e)].gemerkt || meine[mk(e)].note))) continue;
        const pruef = []; // [name, wert]
        for (const a of anw) for (const k of a.braucht) pruef.push([a.id + ':' + k, braucht(e, k)]);
        if (f.fach) pruef.push(['fach', tri((e.faecher || []).indexOf(f.fach) >= 0)]);
        if (f.herkunft === 'lokal') pruef.push(['lokal', tri(e.lokal)]);
        if (f.herkunft === 'cloud') pruef.push(['cloud', tri(!e.lokal)]);
        if (f.region === 'eu') pruef.push(['region', e.lokal ? 'ja' : e.region ? tri(['FR', 'DE', 'CH', 'EU', 'SE', 'AT'].indexOf(e.region) >= 0) : 'unbekannt']);
        if (f.stufeMax !== null) pruef.push(['stufe', e.stufe === null ? 'unbekannt' : tri(e.stufe <= f.stufeMax)]);
        if (f.zdr) pruef.push(['zdr', e.zdr]);
        if (f.gratis) pruef.push(['gratis', e.lokal ? 'ja' : e.gratis]);
        if (f.preisMax !== null) { const p = FELD_KOSTEN(e); pruef.push(['preis', e.lokal ? 'ja' : p === null ? 'unbekannt' : tri(p <= f.preisMax)]); }
        if (f.denken) pruef.push(['denken', e.denken]);
        if (f.bildEin) pruef.push(['bildEin', e.kann.bild_ein]);
        if (f.json) pruef.push(['json', e.json]);
        if (f.audio) pruef.push(['audio', e.kann.audio]);
        if (f.embed) pruef.push(['embed', e.kann.embed]);
        if (f.ctxMin !== null) pruef.push(['ctx', e.ctx === null ? 'unbekannt' : tri(e.ctx >= f.ctxMin)]);
        if (f.lora) pruef.push(['lora', e.lora]);
        if (f.inhaltsfilter === 'offen') pruef.push(['inhaltsfilter', e.zensur.wert === 'unbekannt' ? 'unbekannt' : tri(e.zensur.wert === 'offen')]);   // Unzensiert / wenig Filter: UGI, sonst Angabe des Anbieters
        else if (f.inhaltsfilter) pruef.push(['inhaltsfilter', f.inhaltsfilter === 'ja' ? e.inhaltsfilter : (e.inhaltsfilter === 'unbekannt' ? 'unbekannt' : tri(e.inhaltsfilter === 'nein'))]);
        if (pruef.some((p) => p[1] === 'nein')) continue;
        const offen = pruef.filter((p) => p[1] === 'unbekannt').map((p) => p[0]);
        if (offen.length && !f.unbekanntZeigen) continue;
        treffer.push({ e, offen });
    }
    treffer.sort((a, b) => a.offen.length - b.offen.length || a.e.v.localeCompare(b.e.v) || a.e.id.localeCompare(b.e.id, 'en', { numeric: true }));
    return { treffer };
}

// Empfehlung: die geprüfte Liste entscheidet; ohne belastbare Datenbasis steht das so da und die Reihenfolge ist nur Preis, dann Name.
// Stärke ohne Benchmark: neueres Modell (Erscheinungsdatum aus der Anreicherung), größerer Kontext, mehr Fähigkeiten; der Preis entscheidet nur zuletzt
const faehigkeiten = (e) => [e.denken, e.kann && e.kann.bild_ein, e.json === 'ja', e.kann && e.kann.audio].filter((x) => x === true).length;
const erstellt = (e) => (e.enr && e.enr.or && e.enr.or.erstellt) || 0;
const staerke = (a, b, ohnePreis) => erstellt(b) - erstellt(a) || (b.ctx || 0) - (a.ctx || 0) || faehigkeiten(b) - faehigkeiten(a) || ohnePreis(a) - ohnePreis(b) || a.id.localeCompare(b.id);

// opt.sortierung: 'eignung' (Standard) oder 'preis' (aufsteigend); Preis ist nur beim Zweck „Alltag & günstig“ von sich aus das Maß
export function empfehlung(treffer, f, meine, kd, opt) {
    const preisSort = !!(opt && opt.sortierung === 'preis');
    const sel = f.anwendungen || [];
    const ohnePreis = (e) => (e.lokal ? 0 : FELD_KOSTEN(e) === null ? Infinity : FELD_KOSTEN(e));
    const note = (e) => ((meine && meine[mk(e)] && meine[mk(e)].note) || 0);
    if (f.fach) {
        // Fachmodelle: Die Zuordnung kommt aus der Liste mit Quelle (kd.fachmodelle); die Reihenfolge ist Note, lokal, Preis, Name.
        const fm = treffer.filter((t) => (t.e.faecher || []).indexOf(f.fach) >= 0);
        fm.sort((a, b) => note(b.e) - note(a.e) || ohnePreis(a.e) - ohnePreis(b.e) || a.e.id.localeCompare(b.e.id));
        return { belastbar: true, grund: null, fach: true, items: fm.slice(0, 5).map((t) => ({ e: t.e, warum: [{ k: 'fach', eintrag: t.e.fachEintraege.find((g) => g.fach === f.fach) }].concat(warum(t.e, sel, meine, kd).filter((w) => w.k !== 'geprueft')) })) };
    }
    if (sel.length) {
        // Rangfolge: eigene Bewertung > geprüfte Liste (eigener Test) > Fremdquelle (EQ-Bench, OpenRouter) > Preis. Jedes Glied nennt seine Quelle.
        const punkte = (e) => { const v = sel.map((a) => eignung(e.enr, a)).filter(Boolean); return v.length === sel.length ? { score: v.reduce((x, y) => x + y.score, 0) / v.length, quelle: v[0].quelle } : null; };
        const wirb = sel.length === 1 && (sel[0] === 'alltag' || sel[0] === 'lesen_lang') ? sel[0] : null;   // Alltag: Preis ist das Maß; lange Texte: Kontext
        const kand = treffer.filter((t) => !t.offen.length).map((t) => ({ t, note: note(t.e), gep: !!(t.e.geprueft && sel.every((a) => (t.e.geprueft.empfohlen || []).indexOf(a) >= 0)), sc: punkte(t.e) }));
        kand.sort((a, b) => b.note - a.note || (b.gep ? 1 : 0) - (a.gep ? 1 : 0) || (b.sc ? b.sc.score : -1) - (a.sc ? a.sc.score : -1)
            || (wirb === 'lesen_lang' ? (b.t.e.ctx || 0) - (a.t.e.ctx || 0) : 0) || ohnePreis(a.t.e) - ohnePreis(b.t.e) || a.t.e.id.localeCompare(b.t.e.id));
        if (preisSort) {   // eigene Sortierung: eigene Note zuerst, dann Preis aufsteigend, bei Gleichstand die bessere Eignung
            kand.sort((a, b) => b.note - a.note || ohnePreis(a.t.e) - ohnePreis(b.t.e) || (b.sc ? b.sc.score : -1) - (a.sc ? a.sc.score : -1) || a.t.e.id.localeCompare(b.t.e.id));
            if (kand.length) return { belastbar: true, grund: null, sortierung: 'preis', items: kand.slice(0, 5).map((x) => ({ e: x.t.e, warum: warum(x.t.e, sel, meine, kd, x, f, 'alltag').filter((w) => w.k !== 'ctx') })) };
        }
        const belegt = wirb ? kand : kand.filter((x) => x.note || x.gep || x.sc);
        if (belegt.length) {
            return { belastbar: true, grund: null, items: belegt.slice(0, 5).map((x) => ({ e: x.t.e, warum: warum(x.t.e, sel, meine, kd, x, f, wirb) })) };
        }
    }
    const reihe = treffer.filter((t) => !t.offen.length).concat(treffer.filter((t) => t.offen.length));
    if (sel.length && !preisSort) {   // keine Benchmark-Werte für diesen Zweck: nach Stärke (neu, Kontext, Fähigkeiten), nicht nach Preis
        const st = reihe.slice().sort((a, b) => (a.offen.length ? 1 : 0) - (b.offen.length ? 1 : 0) || staerke(a.e, b.e, ohnePreis));
        const je2 = {}, aus2 = [];
        for (const t of st) { je2[t.e.v] = (je2[t.e.v] || 0) + 1; if (je2[t.e.v] <= 2) aus2.push(t); if (aus2.length === 5) break; }
        return { belastbar: false, grund: 'keineDaten', sortierung: 'staerke', items: aus2.map((t) => ({ e: t.e, warum: [{ k: 'staerke' }].concat(t.e.lokal ? [{ k: 'lokal' }] : t.e.preis ? [{ k: 'preis', preis: t.e.preis, herkunft: t.e.herkunft.preis }] : []) })) };
    }
    reihe.sort((a, b) => ohnePreis(a.e) - ohnePreis(b.e) || a.e.id.localeCompare(b.e.id));
    // Vorschlag nach Merkmalen (keine Rangfolge der Güte): höchstens 2 je Vermittler, damit nicht alle fünf vom selben Anbieter kommen
    const je = {}, aus = [];
    for (const t of reihe) { je[t.e.v] = (je[t.e.v] || 0) + 1; if (je[t.e.v] <= 2) aus.push(t); if (aus.length === 5) break; }
    return { belastbar: false, sortierung: preisSort ? 'preis' : null, grund: sel.length ? 'keineDaten' : 'keineAufgabe',
        items: aus.map((t) => ({ e: t.e, warum: [{ k: 'sortiert', text: null }] })) };
}

function warum(e, sel, meine, kd, x, f, wirb) {
    const w = [];
    const n = meine && meine[mk(e)] && meine[mk(e)].note;
    if (n) w.push({ k: 'note', note: n });
    const g = e.geprueft;
    if (g && (!x || x.gep)) w.push({ k: 'geprueft', art: g.art, quelle: g.quelle, stand: g.stand, entwurf: !!g.entwurf });
    if (x && x.sc) w.push({ k: 'eignung', score: Math.round(x.sc.score), quelle: x.sc.quelle });
    if (f && f.inhaltsfilter === 'offen' && e.zensur.quelle) w.push({ k: 'zensur', wert: e.zensur.wert, quelle: e.zensur.quelle });
    if (wirb === 'lesen_lang' && e.ctx) w.push({ k: 'ctx', ctx: e.ctx });
    if (e.lokal) w.push({ k: 'lokal' });
    else if (e.preis) w.push({ k: 'preis', preis: e.preis, herkunft: e.herkunft.preis });
    return w;
}

/* Parameter-Hilfe: alle Parameter für ein Modell mit Zustand und Herkunft (aus capabilities.json) plus den Felder-Satz
 * des Request-JSON für das Format der Engine. o wie für blatt(). */
export function parameterHilfe(caps, kd, o) {
    const b = blatt(caps, o);
    const fmt = o.format === 'ollama' ? 'ollama' : o.format === 'gemini' ? 'gemini' : 'openai';   // Google über den kompatiblen Endpunkt hat Format openai
    const zeilen = b.params.map((p) => ({ key: p.key, label: p.label, state: p.state || 'unknown', via: p.via || null, empfohlen: p.recommended, status: p.status || null,
        hint: p.hint || null, text: (kd.parameter || {})[p.key] || null }));
    return { engine: b.engine, engineName: b.engineName, format: fmt, zeilen, request: (kd.requestJson.formate || {})[fmt] || null, denken: b.denken, json: b.json };
}

export { engineFuer };

/* Bekannte Fachmodelle eines Fachgebiets, die in den geladenen Listen nicht vorkommen (Hinweis „gibt es, hast du nicht“). */
export function fachBekannt(kd, fach, eintraege) {
    return ((kd.fachmodelle && kd.fachmodelle.eintraege) || []).filter((g) => g.fach === fach && !eintraege.some((e) => new RegExp(g.match, 'i').test(e.id)));
}
