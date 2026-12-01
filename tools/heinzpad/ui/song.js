/* tools/heinzpad/ui/song.js – Ansicht „Song“: Pattern-Bank P01..P16, Songkette und Portastudio (Spur 1 = Songkette, Spuren 2..8 = lineare Bandspuren).
 * Die Kette ist eine Liste von Pattern-Nummern im Set (`S.set.kette`, höchstens 128) und läuft im Takt-Geber (klang.js, Song-Modus). Die Muster bearbeitet der Sequencer.
 * Bandspuren (`S.set.tape`, 7 Stück): WAV 16 Bit Mono in der Ablage, beim Abspielen dekodiert und danach freigegeben (mod/band.js); Aufnahme mit Versatzausgleich ab Songanfang. */
import { S, K, SP, t, msg, sichern, latenzMs } from './state.js';
import { PATTERNS, KETTE_MAX, BAND, patternBelegt, songLaenge, neueBandspur } from '../mod/set.js';
import { wavVonInt16 } from '../mod/wav.js';
import * as B from '../mod/band.js';
import { patternName, patternWaehlen } from './muster.js';

const $ = (id) => document.getElementById(id);
let sel = -1, lauf = -1, clearZeit = 0, spurWegZeit = 0, spurSel = -1, arm = -1, rec = null, bandSteps = 0, m1 = false, raf = 0, spanZuletzt = 0, laeuft = false;
const LEER = { schritte: 16, humanize: false, spuren: [] };
const FARBE = [1, 1, 2, 2, 3, 3, 0];   // Kategoriefarbe je Bandspur (grün, grün, gelb, gelb, violett, violett, orange)

const kette = () => { if (!Array.isArray(S.set.kette)) S.set.kette = []; return S.set.kette; };
const tape = () => { if (!Array.isArray(S.set.tape) || S.set.tape.length !== BAND.spuren) S.set.tape = Array.from({ length: BAND.spuren }, (_, i) => (S.set.tape && S.set.tape[i]) || neueBandspur()); return S.set.tape; };
const aktiv = () => (Number.isInteger(S.set.aktiv) ? S.set.aktiv : 0);
const vorlauf = () => { try { const v = localStorage.getItem('hp-vorlauf'); return v === null ? 2 : [0, 1, 2, 4].includes(+v) ? +v : 2; } catch (e) { return 2; } };
const farbe = (i) => getComputedStyle(document.documentElement).getPropertyValue('--k' + i).trim() || '#999';
const sd = () => 15 / S.set.bpm;
function zeit(sekunden) { const s = Math.round(sekunden); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

function infoText() {
    const k = kette(), pats = Array.isArray(S.set.patterns) ? S.set.patterns : [], len = songLaenge(pats, k);
    return k.length ? t('soInfo', { n: Math.round(len / 16 * 10) / 10, z: zeit(len * sd()), m: KETTE_MAX - k.length }) : t('soLeerHinweis', { p: patternName(aktiv()) });
}
function spanSek() {
    const pats = Array.isArray(S.set.patterns) ? S.set.patterns : [], base = Math.max(songLaenge(pats, kette()) * sd(), 8 * 4 * sd() * 4 / 4, ...tape().map((b) => b.dauer || 0));
    return Math.max(base, laeuft ? Math.min(BAND.maxSekunden, aktuelleSek() + 8) : 0, 8);
}
function aktuelleSek() { const p = K.position(), b = K.musterBeginn(); return p === null || b === null ? 0 : Math.max(0, (p - b) * sd()); }

function spurZeichnen(canvas, i, span) {
    const g = canvas.getContext('2d'), w = canvas.width, h = canvas.height; g.clearRect(0, 0, w, h);
    if (i === 0) {   // Spur 1: Blöcke der Songkette
        const pats = Array.isArray(S.set.patterns) ? S.set.patterns : []; let x = 0; g.fillStyle = farbe(0);
        kette().forEach((p, j) => { const m = pats[p]; if (!m) return; const bw = m.schritte * sd() / span * w; g.globalAlpha = patternBelegt(m) ? (j % 2 ? 0.75 : 1) : 0.25; g.fillRect(Math.round(x) + 1, 4, Math.max(2, Math.round(bw) - 2), h - 8); x += bw; });
        g.globalAlpha = 1; return;
    }
    const b = tape()[i - 1]; if (!b.klang || !b.peaks.length) return;
    const ld = b.schleife ? Math.min(b.dauer, b.ldauer || b.dauer) : 0, bw = b.schleife ? w : Math.min(w, b.dauer / span * w), n = b.peaks.length; g.fillStyle = farbe(FARBE[i - 1]);
    for (let x = 0; x < bw; x += 2) { const pos = ld ? ((x / w * span) % ld) / b.dauer : x / bw; const v = b.peaks[Math.min(n - 1, Math.floor(pos * n))] / 100; const hh = Math.max(1, v * (h - 6)); g.fillRect(x, (h - hh) / 2, 1.5, hh); }
}
function lanesZeichnen() {
    const span = spanSek(); spanZuletzt = span;
    document.querySelectorAll('#so-band canvas').forEach((c) => spurZeichnen(c, +c.dataset.i, span));
}
function bandBauen() {
    const box = $('so-band'), kopf = $('so-kopf'); box.textContent = ''; box.appendChild(kopf);
    const tp = tape(), solo = tp.some((b) => b.solo);
    for (let i = 0; i < 8; i++) {
        const zeile = document.createElement('div'); zeile.className = 'so-spur hp-c' + (i === 0 ? 0 : FARBE[i - 1]) + (i === spurSel ? ' gew' : '');
        const nm = document.createElement('button'); nm.type = 'button'; nm.className = 'so-name';
        const b = i ? tp[i - 1] : null;
        nm.innerHTML = '<small>' + t('soTn', { n: i + 1 }) + '</small><b>' + (i === 0 ? t('soT1Name') : (b.klang ? zeit(b.dauer) : t('soLeer'))) + '</b>';
        nm.addEventListener('click', () => { spurSel = spurSel === i ? -1 : i; bandBauen(); lanesZeichnen(); zeichnenKnoepfe(); });
        const c = document.createElement('canvas'); c.width = 360; c.height = 44; c.dataset.i = String(i); c.className = 'so-wave'; c.setAttribute('aria-hidden', 'true');
        const ctl = document.createElement('div'); ctl.className = 'so-ctl';
        const reihe = document.createElement('div'); reihe.className = 'so-reihe';
        const mk = (txt, cls, label) => { const x = document.createElement('button'); x.type = 'button'; x.className = cls; x.textContent = txt; x.setAttribute('aria-label', label); x.title = label; return x; };
        if (i === 0) {
            const mu = mk('M', 'so-m', t('muMute')); mu.setAttribute('aria-pressed', m1 ? 'true' : 'false');
            mu.addEventListener('click', () => { m1 = !m1; mu.setAttribute('aria-pressed', m1 ? 'true' : 'false'); mischen(); });
            reihe.append(mu); ctl.append(reihe);
        } else {
            const rc = mk('●', 'so-r', t('soArm')); rc.setAttribute('aria-pressed', arm === i - 1 ? 'true' : 'false');
            rc.addEventListener('click', () => { if (rec) return; if (b.lock) { msg(t('soGesperrt', { n: i + 1 }), 'warn'); return; } arm = arm === i - 1 ? -1 : i - 1; zeichnen(); });
            const mu = mk('M', 'so-m', t('muMute')); mu.setAttribute('aria-pressed', b.stumm ? 'true' : 'false');
            mu.addEventListener('click', () => { b.stumm = !b.stumm; mu.setAttribute('aria-pressed', b.stumm ? 'true' : 'false'); zeile.classList.toggle('stumm', b.stumm); sichern(); mischen(); });
            const so = mk('S', 'so-s', t('soSolo')); so.setAttribute('aria-pressed', b.solo ? 'true' : 'false');
            so.addEventListener('click', () => { b.solo = !b.solo; so.setAttribute('aria-pressed', b.solo ? 'true' : 'false'); sichern(); mischen(); document.querySelectorAll('#so-band .so-s').forEach((x, k) => x.setAttribute('aria-pressed', tape()[k].solo ? 'true' : 'false')); });
            const lk = mk(b.lock ? '\u{1F512}' : '\u{1F513}', 'so-l', t('soSperre')); lk.setAttribute('aria-pressed', b.lock ? 'true' : 'false');
            lk.addEventListener('click', () => { b.lock = !b.lock; if (b.lock && arm === i - 1) arm = -1; sichern(); zeichnen(); });
            const lp = mk(b.schleife ? '\u{1F501}' : '1\u00D7', 'so-lp', t('soSchleife')); lp.setAttribute('aria-pressed', b.schleife ? 'true' : 'false');
            lp.addEventListener('click', () => { if (!b.klang) { msg(t('soSchleifeLeer'), 'warn'); return; } b.schleife = !b.schleife; if (b.schleife && !b.ldauer) b.ldauer = b.dauer; sichern(); zeichnen(); });
            reihe.append(rc, mu, so, lk, lp);
            const vo = document.createElement('input'); vo.type = 'range'; vo.min = '0'; vo.max = '100'; vo.value = String(Math.round(b.vol * 100)); vo.className = 'so-pegel'; vo.setAttribute('aria-label', t('soPegel')); vo.title = t('soPegel');
            vo.addEventListener('input', () => { b.vol = +vo.value / 100; mischen(); }); vo.addEventListener('change', () => sichern());
            ctl.append(reihe, vo);
            zeile.classList.toggle('stumm', b.stumm || (solo && !b.solo)); zeile.classList.toggle('armiert', arm === i - 1); zeile.classList.toggle('gesperrt', b.lock);
        }
        zeile.append(nm, c, ctl); box.appendChild(zeile);
    }
}
function zeichnenKnoepfe() {
    const k = kette(), tp = tape(), hat = sel >= 0 && sel < k.length, bandDa = tp.some((b) => b.klang), spielt = K.songLaeuft() || !!rec;
    $('so-links').disabled = !hat || sel === 0; $('so-rechts').disabled = !hat || sel >= k.length - 1; $('so-ersetzen').disabled = !hat; $('so-weg').disabled = !hat;
    $('so-add').textContent = t('soAdd', { p: patternName(aktiv()) }); $('so-add').disabled = k.length >= KETTE_MAX;
    $('so-leeren').disabled = !k.length;
    const bereit = k.length || bandDa || arm >= 0;
    $('so-play').disabled = !bereit && !spielt;
    $('so-play').textContent = spielt ? '■ ' + t(rec ? 'soStopRec' : 'soStop') : arm >= 0 ? '● ' + t('soRecSpur', { n: arm + 2 }) : '▶ ' + t('soPlay');
    $('so-play').classList.toggle('lauf', spielt); $('so-play').classList.toggle('aufnahme', !spielt && arm >= 0);
    const sp = spurSel >= 1 ? tp[spurSel - 1] : null; $('so-spurweg').disabled = !sp || !sp.klang || sp.lock || spielt;
    const mb = tp.reduce((n, b) => n + (b.klang ? b.dauer * 44100 * 2 / 1048576 : 0), 0);
    $('so-band-info').textContent = t('soBandInfo', { n: tp.filter((b) => b.klang).length, mb: Math.round(mb * 10) / 10, m: BAND.maxSekunden / 60 });
}

export function zeichnen() {
    if (!S.set) return;
    const pats = Array.isArray(S.set.patterns) ? S.set.patterns : [], k = kette(), a = aktiv();
    const bank = $('so-bank'); bank.textContent = '';
    for (let i = 0; i < PATTERNS; i++) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = patternName(i); b.className = 'so-p' + (i === a ? ' on' : '') + (patternBelegt(pats[i]) ? ' belegt' : '');
        b.setAttribute('aria-pressed', i === a ? 'true' : 'false'); b.setAttribute('aria-label', t('soPatAria', { p: patternName(i) }));
        b.addEventListener('click', () => { patternWaehlen(i); zeichnen(); });
        bank.appendChild(b);
    }
    const kb = $('so-kette'); kb.textContent = '';
    k.forEach((p, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = patternName(p); b.dataset.pos = String(i);
        b.className = 'so-c' + (i === sel ? ' sel' : '') + (i === lauf ? ' lauf' : '') + (patternBelegt(pats[p]) ? '' : ' leer');
        b.setAttribute('aria-label', t('soKetteAria', { n: i + 1, p: patternName(p) }));
        b.addEventListener('click', () => { sel = sel === i ? -1 : i; zeichnen(); });
        kb.appendChild(b);
    });
    $('so-info').textContent = infoText();
    bandBauen(); lanesZeichnen(); zeichnenKnoepfe();
}

function mischen() {
    const solo = B.mischen(tape()); K.musterPegel(m1 || solo ? 0 : 1);
    document.querySelectorAll('#so-band .so-spur').forEach((z, i) => { if (i) z.classList.toggle('stumm', tape()[i - 1].stumm || (solo && !tape()[i - 1].solo)); else z.classList.toggle('stumm', m1 || solo); });
}

function kopfLoop() {
    cancelAnimationFrame(raf);
    const lauf1 = () => {
        if (!laeuft || $('song').hidden) { $('so-kopf').hidden = true; if (laeuft) raf = requestAnimationFrame(lauf1); return; }
        const p = K.position(), b = K.musterBeginn();
        if (p === null || b === null) { $('so-kopf').hidden = true; } else {
            const sek = (p - b) * sd(), span = Math.max(spanZuletzt, 1), c = document.querySelector('#so-band canvas'), box = $('so-band').getBoundingClientRect();
            if (sek >= 0 && c) { const r = c.getBoundingClientRect(); $('so-kopf').hidden = false; $('so-kopf').style.left = Math.round(r.left - box.left + Math.min(1, sek / span) * r.width) + 'px'; $('so-kopf').style.top = Math.round(r.top - box.top) + 'px'; $('so-kopf').style.height = Math.round($('so-band').lastElementChild.getBoundingClientRect().bottom - r.top) + 'px'; } else $('so-kopf').hidden = true;
            if (rec && sek + 4 > spanZuletzt && spanZuletzt < BAND.maxSekunden) lanesZeichnen();
            if (rec) $('so-info').textContent = sek < 0 ? t('soEinzaehlen', { s: Math.ceil(-sek) }) : t('soRecLaeuft', { n: rec.i + 2, s: Math.round(sek) });
        }
        raf = requestAnimationFrame(lauf1);
    };
    raf = requestAnimationFrame(lauf1);
}

function ablauf(idx, pos) {
    const neu = idx < 0 || !K.songLaeuft() ? -1 : pos;
    if (idx < 0 && !rec) { B.stopp(); K.musterPegel(1); laeuft = false; cancelAnimationFrame(raf); if (!$('song').hidden) { $('so-kopf').hidden = true; $('so-info').textContent = infoText(); } }
    if (neu === lauf) { if (idx < 0 && !$('song').hidden) zeichnenKnoepfe(); return; }
    lauf = neu;
    if ($('song').hidden) return;
    document.querySelectorAll('#so-kette .so-c').forEach((b) => b.classList.toggle('lauf', +b.dataset.pos === lauf));
    zeichnenKnoepfe();
}

async function speichern(i, r) {
    const b = tape()[i], alt = b.klang;
    const blob = new Blob([wavVonInt16(r.daten, r.rate)], { type: 'audio/wav' });
    const id = await SP.klangLegen(blob, { name: t('soTn', { n: i + 2 }), art: 'aufnahme', ki: false, dauer: r.dauer, rate: r.rate, kanaele: 1 });
    S.klaenge.set(id, { id, name: t('soTn', { n: i + 2 }), art: 'aufnahme', ki: false, dauer: r.dauer, rate: r.rate, kanaele: 1, kosten: null });
    Object.assign(b, { klang: id, dauer: Math.round(r.dauer * 100) / 100, peaks: B.spitzen(r.daten, BAND.peaks) });
    if (alt && alt !== id && !Object.values(S.set.pads).some((p) => p.klang === alt)) { await SP.klangLoeschen(alt); S.klaenge.delete(alt); K.vergiss(alt); }   // alte Aufnahme nicht aufheben (kein Datenmüll)
    sichern();
}
async function spurLoeschen(i) {
    const b = tape()[i]; if (!b.klang) return; const alt = b.klang;
    Object.assign(b, neueBandspur(), { vol: b.vol, stumm: b.stumm, solo: b.solo, lock: b.lock });
    if (!Object.values(S.set.pads).some((p) => p.klang === alt)) { await SP.klangLoeschen(alt); S.klaenge.delete(alt); K.vergiss(alt); }
    sichern();
}

async function stoppen() {
    const war = rec; K.musterStopp(); B.stopp(); K.musterPegel(1); laeuft = false; cancelAnimationFrame(raf);
    if (war) {
        war.r.stopp(); msg(t('soSpeichert'), '');
        try { const r = await war.r.fertig; await speichern(war.i, r); msg(t('soGespeichert', { n: war.i + 2, s: Math.round(r.dauer) }), ''); }
        catch (e) { const c = e && e.message; if (c !== 'ABBRUCH') msg(t(['MIC', 'LEISE', 'TAKT', 'KURZ'].includes(c) ? 'soFehler_' + c : 'aufnahmeFehler', { e: c || 'error' }), 'warn'); }
        rec = null; arm = -1;
    }
    zeichnen();
}

async function spielen() {
    if (K.songLaeuft() || rec) { await stoppen(); return; }
    const tp = tape(); if (!kette().length && !tp.some((b) => b.klang) && arm < 0) { msg(t('soLeerHinweis', { p: patternName(aktiv()) }), 'warn'); return; }
    await K.starten(); K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: S.set.klick });
    let strom = null;
    try {
        if (arm >= 0) strom = await B.mikro();
        msg(t('soLaedt'), ''); await B.laden(tp, SP.klangHolen); msg('', '');
        bandSteps = Math.ceil(B.laengste(tp) / sd()) || (kette().length ? 0 : Math.ceil(Math.max(...tp.map((b) => (b.klang ? b.ldauer || b.dauer : 0))) / sd()));
        const st = K.songStarten(arm >= 0 ? vorlauf() : 0); if (!st) return;
        B.abspielen(tp, st.zeit, arm); mischen(); laeuft = true;
        if (arm >= 0) { rec = { i: arm, r: B.aufnehmen({ strom, zeit: st.zeit, latenzMs: latenzMs(), maxSek: BAND.maxSekunden }) }; strom = null; rec.r.fertig.catch(() => {}); }
        lauf = -1; zeichnen(); kopfLoop();
        if (rec) rec.r.fertig.then(() => { if (rec) stoppen(); }, () => { if (rec) stoppen(); });   // Höchstlänge erreicht oder Fehler: Song anhalten und sichern
    } catch (e) {
        if (strom) strom.getTracks().forEach((x) => x.stop());
        K.musterStopp(); B.stopp(); K.musterPegel(1); laeuft = false; rec = null; msg('', '');
        const c = e && e.message; msg(t(['MIC', 'TAKT'].includes(c) ? 'soFehler_' + c : 'aufnahmeFehler', { e: c || 'error' }), 'warn'); zeichnen();
    }
}
/** Brücke vom Looper: legt einen Clip als Kopie in die nächste freie Bandspur (Standard: Schleife über die ganze Kette). Gibt die Spurnummer (2..8) oder 0 zurück. */
export async function spurUebernehmen({ blob, dauer, ldauer, name, peaks, schleife = true, ki = false }) {
    const tp = tape(), i = tp.findIndex((b) => !b.klang && !b.lock);
    if (i < 0) { msg(t('soKeineSpur'), 'warn'); return 0; }
    const meta = { name: name || t('soTn', { n: i + 2 }), art: ki ? 'erzeugt' : 'aufnahme', ki, dauer, rate: 44100, kanaele: 1 };
    const id = await SP.klangLegen(blob, meta); S.klaenge.set(id, Object.assign({ id, kosten: null }, meta));
    Object.assign(tp[i], { klang: id, dauer: Math.round(dauer * 100) / 100, schleife, ldauer: schleife ? Math.round(Math.min(dauer, ldauer || dauer) * 1000) / 1000 : 0, peaks: (peaks || []).slice(0, BAND.peaks).map((x) => Math.round(x * 100)) });
    sichern(); if (!$('song').hidden) zeichnen();
    return i + 2;
}
export function stoppAlles() { if (rec) { stoppen(); return; } B.stopp(); K.musterPegel(1); laeuft = false; cancelAnimationFrame(raf); }

export function init() {
    K.setzeSong((rel) => {
        const pats = S.set.patterns, k = S.set.kette || []; let r = null, x = rel;
        for (let i = 0; i < k.length; i++) { const m = pats[k[i]]; if (!m) continue; if (x < m.schritte) { r = { muster: m, idx: x, pos: i }; break; } x -= m.schritte; }
        return r || ((rec || rel < bandSteps) ? { muster: LEER, idx: 0, pos: -1 } : null);   // Kette zu Ende, aber Bandspuren oder Aufnahme laufen noch
    });
    K.beiSchritt(ablauf);
    $('so-add').addEventListener('click', () => { const k = kette(); if (k.length >= KETTE_MAX) return; k.push(aktiv()); sel = k.length - 1; sichern(); zeichnen(); });
    $('so-links').addEventListener('click', () => { const k = kette(); if (sel > 0) { [k[sel - 1], k[sel]] = [k[sel], k[sel - 1]]; sel--; sichern(); zeichnen(); } });
    $('so-rechts').addEventListener('click', () => { const k = kette(); if (sel >= 0 && sel < k.length - 1) { [k[sel + 1], k[sel]] = [k[sel], k[sel + 1]]; sel++; sichern(); zeichnen(); } });
    $('so-ersetzen').addEventListener('click', () => { const k = kette(); if (sel >= 0 && sel < k.length) { k[sel] = aktiv(); sichern(); zeichnen(); } });
    $('so-weg').addEventListener('click', () => { const k = kette(); if (sel >= 0 && sel < k.length) { k.splice(sel, 1); sel = Math.min(sel, k.length - 1); sichern(); zeichnen(); } });
    $('so-leeren').addEventListener('click', () => {   // zweimal tippen, wie beim Papierkorb im Sequencer
        if (Date.now() - clearZeit > 4000) { clearZeit = Date.now(); msg(t('soLeerenFrage'), 'warn'); return; }
        clearZeit = 0; S.set.kette = []; sel = -1; msg('', ''); sichern(); zeichnen();
    });
    $('so-spurweg').addEventListener('click', async () => {
        if (spurSel < 1) return;
        if (Date.now() - spurWegZeit > 4000) { spurWegZeit = Date.now(); msg(t('soSpurWegFrage', { n: spurSel + 1 }), 'warn'); return; }
        spurWegZeit = 0; msg('', ''); await spurLoeschen(spurSel - 1); zeichnen();
    });
    $('so-play').addEventListener('click', spielen);
    document.addEventListener('hp-pattern-gewechselt', () => { if (!$('song').hidden) zeichnen(); });
}
