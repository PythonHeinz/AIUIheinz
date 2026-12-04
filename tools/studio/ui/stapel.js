/* tools/studio/ui/stapel.js – Blatt „Stapel mit KI“: eine Aufgabe über viele Fotos der Bibliothek, ein Foto je Anfrage (HeinzProviders.chat mit Bild), Ergebnis als Tabelle mit CSV/JSON/Markdown.
 * Zuerst auf dem Gerät (Ollama, LiteRT-LM), Cloud je Lauf zuschaltbar mit Vorschau und der Kostengrenze aus den Einstellungen (blockiert). Der Lauf wird nach jedem Foto gespeichert (kv `stapel:letzter`)
 * und lässt sich pausieren und fortsetzen. Zählen, Summieren und Gruppieren macht der Code (../mod/stapel.js). Keine Personenerkennung. */
import { Heinz, HeinzProviders as PV, HeinzCaps, formatUsd, $ } from './base.js';
import { S, t, on, msg } from './state.js';
import { holeBild, kvGet, kvPut, kvDel } from '../mod/db.js';
import { vorschau } from '../mod/bildio.js';
import { pruefeKosten } from '../mod/ki.js';
import { AUFGABEN, baueAnfrage, liesAntwort, klassenListe, neuerLauf, naechste, fortschritt, auswertung, zeilen, csv, markdown, jsonText, schaetzeLauf } from '../mod/stapel.js';
import { preisFuer, kostenNachher } from '../../../lib/shared/kosten.js';
import { oeffneBlatt } from './dock.js';
import { exportiereDokument } from '../mod/bildio.js';
import { exportName } from '../mod/formate.js';
import { neuesDokument } from '../mod/objekte.js';
import { quellGroesse } from '../mod/lage.js';
import { farbeMit } from '../mod/farbe.js';
import { schreibeZip } from '../mod/zip.js';

const KV = 'stapel:letzter', KANTE = 1024, MAX_FEHLER_IN_FOLGE = 3;
const B = { sel: new Set(), aufgabe: 'describe', klassen: '', was: '', wolke: false, engine: '', modell: '', modelle: {}, lade: false, lauf: null, fortsetzbar: false, laeuft: null, bestaetigt: false };
const usd = (v) => formatUsd(v, Heinz.lang === 'de' ? 'de' : 'en');
const urls = new Map();

const engines = () => PV.list().filter((p) => (B.wolke ? !p.local : p.local));
const params = () => (B.aufgabe === 'classify' ? { klassen: klassenListe(B.klassen) } : B.aufgabe === 'count' ? { was: B.was.trim() } : {});
const namen = () => { const m = {}; S.liste.forEach((x) => { m[x.id] = x.name; }); return m; };
const anzahlOffen = () => (B.fortsetzbar && B.lauf ? naechste(B.lauf).length : B.sel.size);
const geaendert = () => { B.fortsetzbar = false; B.bestaetigt = false; };

function grund() {
    if (B.laeuft) return null;
    if (!B.fortsetzbar) {
        if (!B.sel.size) return t('bNoPhotos');
        if (B.aufgabe === 'classify' && params().klassen.length < 2) return t('bNeedClasses');
        if (B.aufgabe === 'count' && !params().was) return t('bNeedWhat');
    }
    const p = PV.get(B.engine);
    if (!p) return t('bNoEngine');
    if (B.wolke) {
        if (!PV.onlineAllowed()) return t('kiOff');
        if (p.needsKey && !PV.getKey(p.id)) return t('kiNoKey', { e: p.name });
    }
    if (B.lade) return t('kiLoading');
    if (!B.modell) return t('bNoModels');
    return null;
}

async function ladeModelle() {
    const p = PV.get(B.engine);
    if (!p || B.modelle[p.id] || (B.wolke && (!PV.onlineAllowed() || (p.needsKey && !PV.getKey(p.id))))) { zeichne(); return; }
    B.lade = true; zeichne();
    let l = [];
    try { l = (await PV.models(p.id)).map((m) => (typeof m === 'string' ? m : m.id || m.name || '')).filter(Boolean).filter((m) => PV.mediaCan(p.id, m, 'image_in') !== 'no'); } catch (e) { l = []; }
    B.modelle[p.id] = l; B.lade = false;
    if (l.indexOf(B.modell) < 0) B.modell = l[0] || '';
    zeichne();
}

function optionen(sel, liste, wert, label) { sel.innerHTML = liste.map((v) => '<option value="' + Heinz.esc(v) + '"' + (v === wert ? ' selected' : '') + '>' + Heinz.esc(label ? label(v) : v) + '</option>').join(''); }

let zT = 0;
async function zeichne() {
    const my = ++zT;
    urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear();
    $('b-grid').innerHTML = S.liste.map((m) => { const u = m.thumb ? (urls.set(m.id, URL.createObjectURL(m.thumb)), urls.get(m.id)) : ''; return '<button type="button" class="st-th' + (B.sel.has(m.id) ? ' on got' : '') + '" data-id="' + Heinz.esc(m.id) + '" aria-pressed="' + B.sel.has(m.id) + '" aria-label="' + Heinz.esc(m.name) + '"><img alt="" src="' + u + '"></button>'; }).join('');
    $('b-count').textContent = B.sel.size + ' / ' + S.liste.length;
    $('b-task').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.a === B.aufgabe));
    $('b-wo').querySelectorAll('button').forEach((b) => b.classList.toggle('on', (b.dataset.w === 'wolke') === B.wolke));
    $('b-row-klassen').hidden = B.aufgabe !== 'classify'; $('b-row-was').hidden = B.aufgabe !== 'count';
    optionen($('b-engine'), engines().map((e) => e.id), B.engine, (id) => (PV.get(id) || {}).name || id);
    const l = B.modelle[B.engine] || [];
    optionen($('b-model'), l.length ? l : [''], B.modell, (v) => v || (B.lade ? t('kiLoading') : t('bNoModels')));
    const p = PV.get(B.engine), leave = $('b-leave'); leave.hidden = !(B.wolke && p); if (!leave.hidden) leave.textContent = t('bLeave', { e: p.name });
    const g = grund(); let est = null, chk = { ok: true, grund: null };
    if (!g && B.wolke && !B.laeuft) {
        try { await HeinzCaps.load(); } catch (e) { /* ohne Daten: Preis unbekannt */ }
        if (my !== zT) return;
        est = schaetzeLauf(HeinzCaps.data && HeinzCaps.data(), B.engine, B.modell, null, { anzahl: anzahlOffen() }).usd;
        chk = pruefeKosten(est, S.cfg.kostenGrenzeUsd);
    }
    let txt = g || (B.wolke ? t('bCostCloud', { n: anzahlOffen(), usd: usd(est), lim: usd(S.cfg.kostenGrenzeUsd) }) : t('bCostLocal'));
    if (!g && B.wolke && chk.grund === 'limit') txt += '\n' + t('bCostLimit');
    if (!g && B.wolke && chk.grund === 'zero') txt += '\n' + t('bCostZero');
    if (!g && B.wolke && chk.grund === 'unknown' && B.bestaetigt) txt += '\n' + t('bCostUnknown');
    $('b-kosten').textContent = txt; $('b-kosten').style.whiteSpace = 'pre-line';
    $('b-go').disabled = !!g || !chk.ok || !!B.laeuft;
    $('b-go-t').textContent = B.laeuft ? t('bRunning') : B.fortsetzbar ? t('bResume', { n: anzahlOffen() }) : t('bRun');
    $('b-stop').hidden = !B.laeuft;
    zeichneErgebnis();
}

const thumbUrls = new Map();
function zeichneErgebnis() {
    const l = B.lauf, box = $('b-res'); box.hidden = !l;
    if (!l) { $('b-prog').textContent = ''; return; }
    const f = fortschritt(l);
    $('b-prog').textContent = t('bProg', { i: f.fertig, n: f.gesamt, e: f.fehler });
    const lab = (k) => (k === 'sum' ? t('bSumSum') : k === 'photos' ? t('bSumPhotos') : k === 'none' ? t('bSumNone') : k);
    $('b-sum').innerHTML = auswertung(l).map((r) => '<div><b>' + Heinz.esc(lab(r.label)) + '</b>: ' + r.wert + '</div>').join('');
    thumbUrls.forEach((u) => URL.revokeObjectURL(u)); thumbUrls.clear();
    const th = (id) => { const m = S.liste.find((x) => x.id === id); if (!m || !m.thumb) return ''; const u = URL.createObjectURL(m.thumb); thumbUrls.set(id, u); return '<img class="st-rth" alt="" src="' + u + '">'; };
    $('b-table').innerHTML = '<table class="st-tbl">' + zeilen(l, namen()).map((r) => '<tr><td class="st-rc">' + th(r.id) + '<div class="st-rn">' + Heinz.esc(r.name) + '</div></td><td>' + (r.fehler ? '<i>' + Heinz.esc(t('bErr', { m: r.fehler })) + '</i>' : Heinz.esc(r.wert)) + '</td></tr>').join('') + '</table>';
}

const meldung = (text, kind) => { const el = $('b-msg'); el.textContent = text; el.className = 'notice' + (kind ? ' ' + kind : ''); el.hidden = !text; };
const speichern = (l) => kvPut(KV, JSON.parse(JSON.stringify(l))).catch(() => {});
const alsBase64 = (blob) => new Promise((ok, nein) => { const fr = new FileReader(); fr.onload = () => { const s = String(fr.result); ok(s.slice(s.indexOf(',') + 1)); }; fr.onerror = () => nein(fr.error); fr.readAsDataURL(blob); });
const kurz = (e) => String((e && e.message) || e || 'error').slice(0, 120);

async function laufen() {
    const l = B.lauf, ac = new AbortController(), a = baueAnfrage(l.aufgabe, l.params, Heinz.lang === 'de' ? 'de' : 'en'); let daten = null;
    if (l.wolke) { try { await HeinzCaps.load(); } catch (e) { /* Preis unbekannt */ } daten = HeinzCaps.data && HeinzCaps.data(); }
    const je = l.wolke ? schaetzeLauf(daten, l.engine, l.modell, null, { anzahl: 1 }).je : null;
    Object.keys(l.ergebnisse).forEach((id) => { if (l.ergebnisse[id].fehler) delete l.ergebnisse[id]; });   // Fehlgeschlagene kommen beim Fortsetzen noch einmal dran
    l.status = 'laeuft'; B.laeuft = ac; meldung(''); zeichne();
    let reihe = 0;
    for (const id of naechste(l)) {
        if (ac.signal.aborted) break;
        if (l.wolke) { const c = pruefeKosten(l.summeUsd + (je || 0), S.cfg.kostenGrenzeUsd); if (c.grund === 'limit' || c.grund === 'zero') { meldung(t('bCostStop'), 'warn'); break; } }
        try {
            const bild = await holeBild(id); if (!bild) throw new Error('photo missing');
            const v = await vorschau(bild.blob, KANTE);
            const r = await PV.chat(l.engine, { model: l.modell, system: a.system, messages: [{ role: 'user', content: a.prompt, images: [{ mime: 'image/jpeg', data: await alsBase64(v.thumb) }] }], schema: a.schema, options: { temperature: 0 }, signal: ac.signal, timeoutMs: 240000 });
            const w = liesAntwort(l.aufgabe, r.text, l.params);
            let u = null;
            if (l.wolke) { u = kostenNachher(preisFuer(daten, l.engine, l.modell, null), r.stats, null).usd; if (u === null) u = je; l.summeUsd += u || 0; }
            l.ergebnisse[id] = { wert: w.wert, usd: u }; reihe = 0;
        } catch (e) {
            if (ac.signal.aborted || (e && e.name === 'AbortError')) break;
            if (e && (e.code === 'NO_VISION' || e.code === 'NO_KEY')) { meldung(t('bStopErr', { m: kurz(e) }), 'err'); break; }
            l.ergebnisse[id] = { fehler: kurz(e) }; reihe++;
            if (reihe >= MAX_FEHLER_IN_FOLGE) { meldung(t('bStopErr', { m: kurz(e) }), 'err'); await speichern(l); break; }
        }
        await speichern(l); zeichneErgebnis();
    }
    const offen = naechste(l).length || Object.keys(l.ergebnisse).some((k) => l.ergebnisse[k].fehler);
    l.status = naechste(l).length ? 'pausiert' : 'fertig';
    B.fortsetzbar = !!naechste(l).length; B.laeuft = null;
    if (ac.signal.aborted) meldung(t('bPaused')); else if (!$('b-msg').textContent && !naechste(l).length) meldung(t('bDoneAll'), 'ok');
    await speichern(l); zeichne(); return offen;
}

async function los() {
    if (grund()) return;
    if (!B.fortsetzbar) {
        const l = neuerLauf({ id: 'l' + Date.now().toString(36), aufgabe: B.aufgabe, params: params(), engine: B.engine, modell: B.modell, wolke: B.wolke, ids: S.liste.filter((m) => B.sel.has(m.id)).map((m) => m.id).reverse() });
        if (B.wolke) {   // Grenze je Lauf: blockiert den Start, unbekannter Preis verlangt einen zweiten Tipp
            try { await HeinzCaps.load(); } catch (e) { /* unbekannt */ }
            const est = schaetzeLauf(HeinzCaps.data && HeinzCaps.data(), B.engine, B.modell, null, { anzahl: l.ids.length }).usd, c = pruefeKosten(est, S.cfg.kostenGrenzeUsd);
            if (!c.ok) { zeichne(); return; }
            if (c.grund === 'unknown' && !B.bestaetigt) { B.bestaetigt = true; zeichne(); return; }
        }
        B.bestaetigt = false; B.lauf = l;
    }
    laufen();
}

function laden(name, text, mime) {
    const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: mime }));
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}

let zipLaeuft = false;
async function zipExport() {   // Auswahl mit allen Änderungen exportieren (Einstellungen des Export-Blatts) und als ZIP laden
    if (zipLaeuft || B.laeuft) return;
    const ids = S.liste.filter((m) => B.sel.has(m.id)).map((m) => m.id); if (!ids.length) { meldung(t('bNoPhotos'), 'warn'); return; }
    zipLaeuft = true; $('b-zip').disabled = true;
    const ein = [], benutzt = new Set(), ex = S.ex;
    try {
        for (let i = 0; i < ids.length; i++) {
            meldung(t('zipProg', { i: i + 1, n: ids.length }));
            const r = await holeBild(ids[i]); if (!r) continue;
            let dok = null; try { const d = await kvGet('doc:' + ids[i]); if (d && d.v === 1 && Array.isArray(d.objekte) && quellGroesse(d).w === r.meta.w && quellGroesse(d).h === r.meta.h) dok = d; } catch (e) { dok = null; }
            dok = dok || neuesDokument(ids[i], r.meta.w, r.meta.h); dok.farbe = farbeMit(dok.farbe);
            const o = await exportiereDokument(r.blob, dok, { format: ex.format, qualitaet: ex.qualitaet / 100, ziel: { modus: ex.modus, wert: ex.wert }, maxMP: S.cfg.maxMP });
            let n = exportName(r.meta.name, ex.format, o.w, o.h), k = 1; while (benutzt.has(n)) n = exportName(r.meta.name, ex.format, o.w, o.h).replace(/(\.[a-z0-9]+)$/i, '_' + (++k) + '$1');
            benutzt.add(n); ein.push({ name: n, daten: new Uint8Array(await o.blob.arrayBuffer()) });
        }
        const z = schreibeZip(ein), a = document.createElement('a'), u = URL.createObjectURL(z);
        a.href = u; a.download = 'studio-export-' + new Date().toISOString().slice(0, 10) + '.zip'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000);
        meldung(t('zipDone', { n: ein.length }), 'ok');
    } catch (e) { meldung(t('zipFail', { m: kurz(e) }), 'err'); }
    finally { zipLaeuft = false; $('b-zip').disabled = false; }
}

export function initStapel() {
    $('b-zip').addEventListener('click', zipExport);
    $('b-stapel').addEventListener('click', () => oeffneBlatt('batch'));
    $('b-grid').addEventListener('click', (ev) => { const b = ev.target.closest('[data-id]'); if (!b || B.laeuft) return; const id = b.dataset.id; if (B.sel.has(id)) B.sel.delete(id); else B.sel.add(id); geaendert(); zeichne(); });
    $('b-all').addEventListener('click', () => { if (B.laeuft) return; S.liste.forEach((m) => B.sel.add(m.id)); geaendert(); zeichne(); });
    $('b-none').addEventListener('click', () => { if (B.laeuft) return; B.sel.clear(); geaendert(); zeichne(); });
    $('b-task').addEventListener('click', (ev) => { const b = ev.target.closest('[data-a]'); if (!b || B.laeuft || AUFGABEN.indexOf(b.dataset.a) < 0) return; B.aufgabe = b.dataset.a; geaendert(); zeichne(); });
    $('b-wo').addEventListener('click', (ev) => { const b = ev.target.closest('[data-w]'); if (!b || B.laeuft) return; B.wolke = b.dataset.w === 'wolke'; B.engine = ''; B.modell = ''; geaendert(); wahlEngine(); });
    $('b-engine').addEventListener('change', (ev) => { B.engine = ev.target.value; B.modell = ''; geaendert(); ladeModelle(); });
    $('b-model').addEventListener('change', (ev) => { B.modell = ev.target.value; geaendert(); zeichne(); });
    $('b-klassen').addEventListener('input', (ev) => { B.klassen = ev.target.value; geaendert(); zeichne(); });
    $('b-was').addEventListener('input', (ev) => { B.was = ev.target.value; geaendert(); zeichne(); });
    $('b-go').addEventListener('click', los);
    $('b-stop').addEventListener('click', () => { if (B.laeuft) B.laeuft.abort(); });
    $('b-res').addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-x]'); if (!b || !B.lauf) return;
        const n = namen(), d = new Date(B.lauf.ts).toISOString().slice(0, 10), base = 'studio-batch-' + B.lauf.aufgabe + '-' + d;
        if (b.dataset.x === 'csv') laden(base + '.csv', '﻿' + csv(B.lauf, n), 'text/csv;charset=utf-8');
        else if (b.dataset.x === 'json') laden(base + '.json', jsonText(B.lauf, n), 'application/json');
        else if (b.dataset.x === 'md') laden(base + '.md', markdown(B.lauf, n), 'text/markdown');
        else { try { await navigator.clipboard.writeText(markdown(B.lauf, n)); msg(t('bCopied'), 'ok'); } catch (e) { msg(t('kiFailed', { m: kurz(e) }), 'warn'); } }
    });
    on('blatt', (n) => { if (n === 'batch') { meldung(''); if (!B.engine) wahlEngine(); else zeichne(); } });
    on('liste', () => { const ids = new Set(S.liste.map((m) => m.id)); B.sel.forEach((id) => { if (!ids.has(id)) B.sel.delete(id); }); if ($('sh-batch').classList.contains('open')) zeichne(); });
    on('geleert', () => { B.lauf = null; B.fortsetzbar = false; B.sel.clear(); kvDel(KV).catch(() => {}); zeichne(); });
    on('cfg', () => zeichne()); on('lang', () => zeichne());
    kvGet(KV).then((l) => { if (l && l.v === 1 && l.ids) { if (l.status === 'laeuft') l.status = 'pausiert'; B.lauf = l; B.fortsetzbar = naechste(l).length > 0; B.aufgabe = l.aufgabe; B.wolke = !!l.wolke; B.engine = l.engine; B.modell = l.modell; l.ids.forEach((id) => B.sel.add(id)); if (l.aufgabe === 'classify') B.klassen = (l.params.klassen || []).join(', '); if (l.aufgabe === 'count') B.was = l.params.was || ''; $('b-klassen').value = B.klassen; $('b-was').value = B.was; } }).catch(() => {});
}

async function wahlEngine() {   // Gerät: die erste laufende Engine mit einem Modell, das Bilder lesen kann (LiteRT-LM, dann Ollama, dann eigene)
    const l = engines().map((e) => e.id);
    if (B.wolke) { if (l.indexOf(B.engine) < 0) B.engine = l.indexOf('google') >= 0 ? 'google' : (l[0] || ''); await ladeModelle(); return; }
    const reihe = ['litert', 'ollama'].filter((x) => l.indexOf(x) >= 0).concat(l.filter((x) => x !== 'litert' && x !== 'ollama'));
    if (l.indexOf(B.engine) >= 0 && B.modelle[B.engine] && B.modelle[B.engine].length) { zeichne(); return; }
    for (const id of reihe) { B.engine = id; B.modell = ''; await ladeModelle(); if ((B.modelle[id] || []).length) return; }
}
