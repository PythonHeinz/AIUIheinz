/* tools/heinzpad/ui/looper.js – Ansicht „Looper“: Spur 1 Beat (Sequencer), Spur 2 Eigenaufnahme (takt-genau, mit Latenzausgleich), Spur 3 KI-Begleitung mit Vorschau (Ghost).
 * Der Zustand lebt nur in dieser Sitzung; gespeichert wird in der Ablage (Aufnahme und übernommene KI-Begleitung als Klang) und auf Wunsch auf einer freien Taste.
 * Der Vorschlag für die Begleitung kommt aus Regeln (Tonart der Aufnahme per tonart.js, Vorlage, BPM), ohne lokales Sprachmodell; das folgt mit der KI-Steuerung im Sequencer. */
import { S, K, SP, t, msg, pad, padSetzen, padNr, padLeer, GRENZEN, usd, latenzMs } from './state.js';
import { LAENGEN } from '../mod/set.js';
import { VORLAGEN, vorlageText, TONARTEN } from '../mod/vorlagen.js';
import { tonartErkennen } from '../mod/tonart.js';
import { wavKodieren } from '../mod/wav.js';
import * as LP from '../mod/looper.js';
import * as ER from '../mod/erzeugen.js';
import { clipUebernehmen } from './song.js';
import { gebrauchteKlaenge } from '../mod/buendel.js';

const $ = (id) => document.getElementById(id);
const VOR = (() => { try { const v = +localStorage.getItem('hp-vorlauf'); return [0, 1, 2, 4].includes(v) && localStorage.getItem('hp-vorlauf') !== null ? v : 2; } catch (e) { return 2; } })();
const L = { vor: VOR, takte: 4, t1: null, lock1: false, t2: null, lock2: false, t3: null, rec: null, recArt: null, tonart: null, manuell: null, vi: 0, erzeugt: false, phase: null };
const BEGLEITUNG = VORLAGEN.filter((v) => v.id.startsWith('back_'));
const lang = () => (document.documentElement.lang === 'de' ? 'de' : 'en');
const vorlage = () => BEGLEITUNG[L.vi % BEGLEITUNG.length];
const tonartName = () => L.manuell || (L.tonart && L.tonart.name) || 'A minor';
const tonartText = (n) => n.replace(' major', ' ' + t('dur')).replace(' minor', ' ' + t('moll'));

function spitzen(daten, n) {
    const o = new Float32Array(n), schritt = Math.max(1, Math.floor(daten.length / n));
    for (let i = 0; i < n; i++) { let m = 0; for (let j = i * schritt, e = Math.min(daten.length, j + schritt); j < e; j += Math.max(1, schritt >> 3)) m = Math.max(m, Math.abs(daten[j])); o[i] = m; }
    return o;
}
function malen(c, sp, farbe, pos, mk) {
    const g = c.getContext('2d'), w = c.width, h = c.height; g.clearRect(0, 0, w, h);
    if (sp) { g.fillStyle = farbe; const bw = w / sp.length; for (let i = 0; i < sp.length; i++) { const bh = Math.max(2, sp[i] * h * 0.95); g.fillRect(i * bw, (h - bh) / 2, Math.max(1, bw - 1), bh); } }
    if (mk) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, mk.a * w, h); g.fillRect(mk.b * w, 0, w - mk.b * w, h); g.fillStyle = '#ffb000'; g.fillRect(Math.round(mk.a * w), 0, 3, h); g.fillRect(Math.round(mk.b * w) - 3, 0, 3, h); }
    if (pos !== null && pos !== undefined) { g.fillStyle = '#fff'; g.fillRect(Math.round(pos * w), 0, 2, h); }
}
const farbe = (i) => getComputedStyle(document.documentElement).getPropertyValue('--k' + i).trim() || '#999';

function statusText() {
    const l = latenzMs();
    let s = L.phase === 'wartet' ? t('loWartet') : L.phase === 'laeuft' ? t('loLaeuft') : t('loAktiv', { ms: l });
    if (L.phase) s += ' · ' + t('loLatenz', { ms: l });
    $('lo-status-t').textContent = s;
}

export function zeichnen() {
    const m = S.set.muster, steps = m.spuren.reduce((n, sp) => n + sp.an.slice(0, m.schritte).filter(Boolean).length, 0);
    const kurz = window.matchMedia('(orientation: landscape) and (max-height: 560px)').matches;   // Querformat: kurze Status-Texte
    const t1 = L.t1;
    $('lo-t1-titel').textContent = t('loT1') + ' \u00B7 ' + (t1 ? t('loEigene', { n: t1.takte }) : steps ? t('loKurzBereit') : t('loKurzKein'));
    $('lo-t1-rs').textContent = L.rec && L.recArt === 't1' ? '\u25A0 ' + t('loAbbrechen') : '\u25CF ' + t('loRs'); $('lo-t1-rs').classList.toggle('danger', L.recArt === 't1' && !!L.rec); $('lo-t1-rs').disabled = (!L.rec && (!steps || L.lock1)) || (!!L.rec && L.recArt !== 't1');
    $('lo-t1-lock').textContent = L.lock1 ? '\u{1F512}' : '\u{1F513}'; $('lo-t1-lock').setAttribute('aria-pressed', L.lock1 ? 'true' : 'false');
    $('lo-t1-weg').disabled = !t1 || L.lock1 || !!L.rec; $('lo-t1-play').disabled = !t1; $('lo-t1-pad').disabled = !t1 || !t1.klangId; $('lo-t1-song').disabled = !t1 || !t1.klangId;
    const l1 = !!(t1 && t1.voice && t1.voice.laeuft() && !t1.stumm); $('lo-t1-play').textContent = l1 ? '\u23F8' : '\u25B6'; $('lo-t1-play').classList.toggle('lauf', l1);
    $('lo-t2-lock').textContent = L.lock2 ? '\u{1F512}' : '\u{1F513}'; $('lo-t2-lock').setAttribute('aria-pressed', L.lock2 ? 'true' : 'false');
    const t2 = L.t2;
    $('lo-t2-titel').textContent = t('loT2') + ' · ' + (t2 ? t('loEigene', { n: t2.takte }) : t(kurz ? 'loKurzBereit' : 'loNochNicht'));
    $('lo-t2-rec').textContent = L.rec && L.recArt === 't2' ? '■ ' + t('loAbbrechen') : '● ' + t('loAufnehmen'); $('lo-t2-rec').classList.toggle('danger', L.recArt === 't2' && !!L.rec); $('lo-t2-rec').disabled = !!L.rec && L.recArt !== 't2';
    $('rec').classList.toggle('lauf', !!L.rec); $('rec').setAttribute('aria-pressed', L.rec ? 'true' : 'false');
    $('lo-t2-weg').disabled = !t2 || L.lock2 || !!L.rec; $('lo-t2-play').disabled = !t2; $('lo-t2-pad').disabled = !t2 || !t2.klangId; $('lo-t2-song').disabled = !t2 || !t2.klangId;
    $('lo-t2-play').textContent = t2 && t2.voice && t2.voice.laeuft() && !t2.stumm ? '⏸' : '▶';
    document.querySelectorAll('#lo-takte button').forEach((b) => { b.classList.toggle('on', +b.dataset.b === L.takte); b.disabled = !!L.rec; });
    document.querySelectorAll('#lo-vor button').forEach((b) => { b.classList.toggle('on', +b.dataset.v === L.vor); b.disabled = !!L.rec; });
    const z = ER.zustand(), v = vorlage();
    { const sel = $('lo-vorschlag'), sp = lang(); if (sel.dataset.sprache !== sp || sel.options.length !== BEGLEITUNG.length) { sel.innerHTML = ''; BEGLEITUNG.forEach((b, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = sp === 'de' ? b.de : b.en; sel.appendChild(o); }); sel.dataset.sprache = sp; }
      if (sel.value !== String(L.vi % BEGLEITUNG.length)) sel.value = String(L.vi % BEGLEITUNG.length); }
    $('lo-extra').placeholder = t('loExtra');
    $('lo-ki-hinweis').textContent = !z.online ? t('hinOnline') : !z.schluessel ? t('hinKey') : t('loHinweis', { i: lang() === 'de' ? v.de : v.en, k: tonartText(tonartName()), bpm: S.set.bpm, n: L.takte });
    $('lo-gen').disabled = !!L.erzeugt || !z.online || !z.schluessel;
    ER.preis(ER.MODELLE[0].id).then((p) => { $('lo-gen').textContent = '✨ ' + t('loGenerieren') + (p.usd === null ? '' : ' (~$' + usd(p.usd) + ')'); });
    $('lo-ghost').hidden = !(L.t3 && L.t3.ghost);
    { const g = L.t3 && L.t3.ghost ? L.t3 : null, an = !!(g && g.voice && g.voice.laeuft()); $('lo-g-play').textContent = an ? '⏸' : '▶'; $('lo-g-play').classList.toggle('lauf', an);
      document.querySelectorAll('#lo-fit button').forEach((b) => b.classList.toggle('on', !!g && Math.abs((g.ende - g.start) - (+b.dataset.n) * 240 / S.set.bpm) < 0.03));
      const ts = $('lo-tonart'); if (ts && ts.value !== (L.manuell || 'auto')) ts.value = L.manuell || 'auto'; }
    if (L.t3 && L.t3.ghost) $('lo-zeit').textContent = t('loZeit', { a: L.t3.start.toFixed(2), b: L.t3.ende.toFixed(2), d: (L.t3.ende - L.t3.start).toFixed(2) });
    statusText();
}

function stimmeStoppen(spur) { if (spur && spur.voice) { spur.voice.stopp(); spur.voice = null; } }
export function stoppAlles() {
    if (L.rec) L.rec.abbrechen();
    stimmeStoppen(L.t1); stimmeStoppen(L.t2); stimmeStoppen(L.t3);
    zeichnen();
}
function taktSichern() {
    K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: S.set.klick });
    if (!K.taktLaeuft()) K.taktStart();
}
function starteSchleife(spur, pegel) {
    taktSichern(); stimmeStoppen(spur);
    const ctx = K.kontext(), wann = K.naechsterTaktbeginn(ctx.currentTime + 0.03) || ctx.currentTime;
    spur.voice = LP.schleife(spur.buf, { wann, dauer: spur.takte * 240 / S.set.bpm, pegel });
}
function pegel(spur, vol) { return spur.stumm ? 0 : vol; }

async function klangAblegen(spur, meta) {
    const blob = new Blob([wavKodieren([spur.daten || spur.buf.getChannelData(0)], spur.rate || spur.buf.sampleRate)], { type: 'audio/wav' });
    const id = await SP.klangLegen(blob, Object.assign({ dauer: spur.buf.duration, rate: spur.buf.sampleRate, kanaele: 1 }, meta));
    K.merke(id, spur.buf); S.klaenge.set(id, Object.assign({ id, dauer: spur.buf.duration, rate: spur.buf.sampleRate, kanaele: 1, kosten: null }, meta));
    return id;
}
function aufFreieTaste(klang, name, farbeNr, takte) {
    const von = S.bank * GRENZEN.bank; let nr = null;
    for (let i = 0; i < GRENZEN.bank; i++) if (padLeer(von + i)) { nr = von + i; break; }
    if (nr === null) { msg(t('loKeineTaste'), 'warn'); return null; }
    const beats = takte * 4;
    padSetzen(nr, { klang, name, farbe: farbeNr, modus: 'schleife', start: 0, ende: null, laenge: LAENGEN.includes(beats) ? beats : null });
    return nr;
}

export async function aufnahme() {
    if (L.rec) { if (L.recArt === 't2') L.rec.abbrechen(); return; }
    L.recArt = 't2';
    await K.starten(); document.dispatchEvent(new Event('hp-quelle-start')); taktSichern();
    const klickAlt = S.set.klick, zaehler = $('lo-count'), beatS = 60 / S.set.bpm;
    const zaehlerAus = () => { zaehler.hidden = true; zaehler.classList.remove('rec'); K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: klickAlt }); };
    try {
        if (L.vor > 0) K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: true });   // beim Einzählen immer hörbarer Klick
        L.rec = await LP.aufnehmen({ takte: L.takte, bpm: S.set.bpm, latenzMs: latenzMs(), vorlauf: L.vor, bei: (p) => {
            if (L.phase !== p.phase) { L.phase = p.phase; statusText(); if (p.phase === 'laeuft') K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: klickAlt }); }   // Klick nur zum Einzählen erzwungen, sonst landet er in der Aufnahme
            zaehler.hidden = false;
            if (p.phase === 'wartet') { const n = Math.max(1, Math.ceil(p.rest / beatS - 0.02)); zaehler.classList.remove('rec'); zaehler.innerHTML = n + '<small>' + t('loZaehlt', { b: n }) + '</small>'; }
            else { zaehler.classList.add('rec'); const b = Math.min(L.takte, Math.floor(p.pos * L.takte) + 1); zaehler.innerHTML = '\u25CF ' + t('loGo') + '<small>' + t('loAufnahmeLaeuft', { b, n: L.takte }) + '</small>'; }
        } });
        L.phase = 'wartet'; zeichnen();
        const r = await L.rec.fertig; L.rec = null; L.recArt = null; L.phase = null; zaehlerAus();
        const ctx = K.kontext(), buf = ctx.createBuffer(1, r.daten.length, r.rate); buf.copyToChannel(r.daten, 0);
        stimmeStoppen(L.t2);
        S.aufnahme = { daten: r.daten, rate: r.rate, bpm: r.bpm };   // Anschläge für die KI im Sequencer
        const alt = L.t2; L.t2 = { buf, daten: r.daten, rate: r.rate, takte: r.takte, bpm: r.bpm, stumm: false, vol: alt ? alt.vol : 1, name: t('loName'), peaks: spitzen(r.daten, 160), voice: null, klangId: null };
        L.tonart = tonartErkennen(r.daten, r.rate, 12); L.vi = 0;
        starteSchleife(L.t2, pegel(L.t2, L.t2.vol));
        L.t2.klangId = await klangAblegen(L.t2, { name: t('loName'), art: 'aufnahme', ki: false });
        msg(t('loOk', { t: L.tonart ? tonartText(L.tonart.name) : '?' }), '');
    } catch (e) {
        L.rec = null; L.recArt = null; L.phase = null; zaehlerAus();
        const c = e && e.message; if (c !== 'ABBRUCH') msg(t(['MIC', 'LEISE', 'TAKT'].includes(c) ? 'loFehler_' + c : 'aufnahmeFehler', { e: c || 'error' }), 'warn');
    }
    zeichnen();
}

async function spurLoeschen(k) {   // Aufnahme löschen; die Klangdaten gehen nur weg, wenn sie kein Pad und kein Clip eines Sets braucht
    const sp = L[k], gesperrt = k === 't1' ? L.lock1 : L.lock2; if (!sp || gesperrt || L.rec) return;
    stimmeStoppen(sp); L[k] = null; zeichnen();
    if (sp.klangId) { const noch = new Set(); [S.set, ...S.sets.filter((x) => x.id !== S.set.id)].forEach((x) => gebrauchteKlaenge(x).forEach((id) => noch.add(id))); if (!noch.has(sp.klangId)) { await SP.klangLoeschen(sp.klangId); S.klaenge.delete(sp.klangId); } }
    msg(t('loWegOk'), '');
}

/** RESAMPLE: das Pattern läuft vom Anfang an und der Master-Ausgang wird takt-genau mitgeschnitten (ohne Klick); das Ergebnis ist eine normale Audio-Spur. */
async function resample() {
    if (L.rec) { if (L.recArt === 't1') L.rec.abbrechen(); return; }
    if (L.lock1) return;
    const m = S.set.muster; if (!m.spuren.some((sp) => !sp.stumm && sp.an.slice(0, m.schritte).some(Boolean))) { msg(t('loKeinMuster'), 'warn'); return; }
    L.recArt = 't1'; await K.starten(); document.dispatchEvent(new Event('hp-quelle-start'));
    const klickAlt = S.set.klick, zaehler = $('lo-count');
    const aus = () => { zaehler.hidden = true; zaehler.classList.remove('rec'); K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: klickAlt }); };
    try {
        if (K.musterLaeuft()) K.musterStopp();
        K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: false });   // der Klick gehört nicht in die Aufnahme
        K.musterStart(); const wann = K.musterZeit();
        L.rec = LP.mitschneiden({ takte: L.takte, bpm: S.set.bpm, wann, bei: (p) => {
            zaehler.hidden = false; zaehler.classList.add('rec'); const b = Math.min(L.takte, Math.floor(p.pos * L.takte) + 1);
            zaehler.innerHTML = '\u25CF RESAMPLE<small>' + t('loAufnahmeLaeuft', { b, n: L.takte }) + '</small>';
        } });
        zeichnen();
        const r = await L.rec.fertig; L.rec = null; L.recArt = null; aus(); K.musterStopp();
        const ctx = K.kontext(), buf = ctx.createBuffer(1, r.daten.length, r.rate); buf.copyToChannel(r.daten, 0);
        stimmeStoppen(L.t1);
        const alt = L.t1; L.t1 = { buf, daten: r.daten, rate: r.rate, takte: r.takte, bpm: r.bpm, stumm: false, vol: alt ? alt.vol : 1, name: t('loRsName'), peaks: spitzen(r.daten, 160), voice: null, klangId: null };
        starteSchleife(L.t1, pegel(L.t1, L.t1.vol));
        L.t1.klangId = await klangAblegen(L.t1, { name: t('loRsName'), art: 'resample', ki: false });
        msg(t('loRsOk', { n: r.takte }), '');
    } catch (e) {
        L.rec = null; L.recArt = null; aus(); K.musterStopp();
        const c = e && e.message; if (c !== 'ABBRUCH') msg(t(['LEISE', 'TAKT'].includes(c) ? 'loFehler_' + c : 'aufnahmeFehler', { e: c || 'error' }), 'warn');
    }
    zeichnen();
}

async function generieren() {
    const v = vorlage(), text = vorlageText(v, S.set.bpm, tonartName()).replace(/[\s.,]+$/, '') + ', exactly ' + L.takte + (L.takte === 1 ? ' bar' : ' bars') + ' loop, isolated stem without any drums or percussion' + ($('lo-extra').value.trim() ? ', ' + $('lo-extra').value.trim() : ''), z = ER.zustand();   // Song-Kontext: Tempo, Tonart und Taktzahl im Prompt
    const takteN = L.takte;
    if (!z.online || !z.schluessel) { zeichnen(); return; }
    L.erzeugt = true; $('lo-gen').disabled = true; $('lo-ki-hinweis').textContent = t('laeuft');
    try {
        const r = await ER.erzeugen({ modell: ER.MODELLE[0].id, text, ohneGesang: true });
        await K.starten(); const buf = await K.dekodieren(await r.blob.arrayBuffer());
        stimmeStoppen(L.t3);
        kiAnbieten({ buf, blob: r.blob, r, takte: takteN, name: (lang() === 'de' ? v.de : v.en).slice(0, 20), text });
    } catch (e) {
        const c = e && /recit/i.test(String((e && e.message) || '')) ? 'RECITATION' : e && e.code; msg(['RECITATION', 'ONLINE_BLOCKED', 'NO_KEY', 'NO_AUDIO', 'SOUND_UNSUPPORTED', 'BAD_REQUEST'].includes(c) ? t('fehler_' + c) : t('fehler_x', { m: (e && e.message) || '?' }), 'warn');
    }
    L.erzeugt = false; zeichnen();
}
/** Zeigt einen erzeugten Klang als Vorschau mit Trimmer (Start-/Endmarke); Übernehmen geht erst danach (→ Pad, → Song-Spur). */
function kiVorschauToggle() {   // ▶ an der KI-Vorschau: läuft sie, anhalten; sonst Sequencer mitstarten und im Takt einsteigen
    const s = L.t3; if (!s || !s.ghost) return;
    if (s.voice && s.voice.laeuft()) { stimmeStoppen(s); zeichnen(); return; }
    K.starten(); if (!K.musterLaeuft() && !K.songLaeuft() && $('mu-play')) $('mu-play').click();
    vorschauNeu(); zeichnen();
}
function kiDehnen() {   // Ausschnitt auf eine ganze Taktzahl dehnen oder stauchen (Tonhöhe ändert sich mit)
    const s = L.t3; if (!s || !s.ghost) return; const takt = 240 / S.set.bpm, aus = kiAusschnitt(s), len = aus.buf.duration, n = Math.max(1, Math.round(len / takt)), ziel = n * takt, f = ziel / len;
    if (Math.abs(f - 1) > 0.25) { msg(t('loDehnZuviel', { p: Math.round((f - 1) * 100) }), 'warn'); return; }
    const rate = aus.buf.sampleRate, nl = Math.round(ziel * rate), buf = K.kontext().createBuffer(aus.buf.numberOfChannels, nl, rate);
    for (let c = 0; c < aus.buf.numberOfChannels; c++) { const q = aus.buf.getChannelData(c), z = new Float32Array(nl); for (let i = 0; i < nl; i++) { const x = i / f, i0 = Math.floor(x), fr = x - i0; z[i] = q[Math.min(q.length - 1, i0)] * (1 - fr) + q[Math.min(q.length - 1, i0 + 1)] * fr; } buf.copyToChannel(z, c); }
    s.buf = buf; s.peaks = spitzen(buf.getChannelData(0), 160); s.start = 0; s.ende = buf.duration; s.idKey = ''; vorschauNeu(); zeichnen(); msg(t('loGedehnt', { n, p: Math.round((f - 1) * 100) }), '');
}
export function kiAnbieten({ buf, blob, r, takte, name, text }) {
    stimmeStoppen(L.t3);
    const takt = 240 / S.set.bpm;
    L.t3 = { buf, blob, r, ghost: true, takte, stumm: false, vol: 1, name, peaks: spitzen(buf.getChannelData(0), 160), voice: null, text, start: 0, ende: Math.min(buf.duration, takte * takt), id: null, idKey: '' };
    vorschauNeu(); zeichnen();
}
function vorschauNeu() {   // Schleife über den gewählten Ausschnitt
    const s = L.t3; if (!s) return; stimmeStoppen(s);
    const tmp = { buf: kiAusschnitt(s).buf, takte: 0 }; tmp.takte = tmp.buf.duration * S.set.bpm / 240;
    starteSchleife(tmp, 0.9); s.voice = tmp.voice;
}
function kiAusschnitt(s) {
    const rate = s.buf.sampleRate, a = Math.max(0, Math.round(s.start * rate)), b = Math.min(s.buf.length, Math.max(a + 1, Math.round(s.ende * rate))), ch = [];
    for (let c = 0; c < s.buf.numberOfChannels; c++) ch.push(s.buf.getChannelData(c).slice(a, b));
    const buf = K.kontext().createBuffer(ch.length, b - a, rate); ch.forEach((d, c) => buf.copyToChannel(d, c));
    return { buf, ch };
}
function kiMarke(clientX, an) {   // Marke am Zeiger verschieben; bei aktivem SNAP auf Schlaggrenzen
    const s = L.t3; if (!s) return; const c = $('lo-t3-wave'), r = c.getBoundingClientRect();
    let sek = Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * s.buf.duration;
    if (S.set.quant) { const beat = 60 / S.set.bpm; sek = Math.round(sek / beat) * beat; }
    sek = Math.max(0, Math.min(s.buf.duration, sek));
    const min = 0.1;
    if (an === 'start') s.start = Math.min(sek, s.ende - min); else s.ende = Math.max(sek, s.start + min);
}
function kiFit(n) {
    const s = L.t3; if (!s) return; const len = n * 240 / S.set.bpm;
    if (s.start + len > s.buf.duration + 0.01) { s.start = Math.max(0, s.buf.duration - len); }
    if (len > s.buf.duration + 0.01) { s.start = 0; s.ende = s.buf.duration; msg(t('loFitKurz', { n }), 'warn'); } else s.ende = s.start + len;
    vorschauNeu(); zeichnen();
}
async function kiUebernehmen(ziel) {
    const s = L.t3; if (!s || !s.ghost) return;
    const key = s.start.toFixed(3) + '|' + s.ende.toFixed(3), a = kiAusschnitt(s), rate = a.buf.sampleRate;
    if (s.idKey !== key) {   // gleicher Ausschnitt wird nur einmal abgelegt (Pad und Song-Spur teilen sich den Klang)
        const meta = { name: s.name, art: 'erzeugt', ki: true, modell: ER.MODELLE[0].id, prompt: s.r.prompt, kosten: s.r.usd === null ? null : s.r.usd, dauer: a.buf.duration, rate, kanaele: a.ch.length };
        const id = await SP.klangLegen(new Blob([wavKodieren(a.ch, rate)], { type: 'audio/wav' }), meta);
        K.merke(id, a.buf); S.klaenge.set(id, Object.assign({ id }, meta)); s.id = id; s.idKey = key;
    }
    const takte = Math.max(1, Math.round(a.buf.duration / (240 / S.set.bpm)));
    if (ziel === 'pad') { const nr = aufFreieTaste(s.id, s.name, 3, takte); if (nr !== null) msg(t('loAufTaste', { n: nr + 1 }), ''); }
    else { const sn = await clipUebernehmen({ daten: a.ch[0], rate, name: s.name, ki: true }); if (sn) msg((sn.spur ? t('loInSpur', { n: sn.spur, b: sn.takt }) : t('loInPalette')) + (sn.beat ? ' \u00B7 ' + t('soBeatMit', { p: sn.beat }) : ''), ''); }
    zeichnen();
}
function verwerfen() { stimmeStoppen(L.t3); L.t3 = null; zeichnen(); }

function schleifeAnimation() {
    const pos = K.position();
    if (pos !== null && !$('looper').hidden) {
        [['lo-t1-wave', L.t1, 0], ['lo-t2-wave', L.t2, 1], ['lo-t3-wave', L.t3, 3]].forEach(([id, sp, f]) => {
            if (!sp) { if (id !== 'lo-t3-wave') malen($(id), null, farbe(f), null); return; }
            const ctx = K.kontext(), p = sp.voice && sp.voice.laeuft() && ctx ? (((ctx.currentTime - sp.voice.start) % sp.voice.dauer) + sp.voice.dauer) % sp.voice.dauer / sp.voice.dauer : null;
            const mk = id === 'lo-t3-wave' && sp.start !== undefined ? { a: sp.start / sp.buf.duration, b: sp.ende / sp.buf.duration } : null;
            malen($(id), sp.peaks, sp.ghost ? 'rgba(160,180,200,.6)' : id === 'lo-t1-wave' ? '#3a2100' : farbe(f), p !== null && ctx.currentTime >= sp.voice.start ? (mk ? mk.a + p * (mk.b - mk.a) : p) : null, mk);
        });
    } else if (!$('looper').hidden) {
        [['lo-t1-wave', L.t1, 0], ['lo-t2-wave', L.t2, 1], ['lo-t3-wave', L.t3, 3]].forEach(([id, sp, f]) => malen($(id), sp ? sp.peaks : null, sp && sp.ghost ? 'rgba(160,180,200,.6)' : id === 'lo-t1-wave' ? '#3a2100' : farbe(f), null));
    }
    requestAnimationFrame(schleifeAnimation);
}

export function init(oeffneMenue) {
    $('lo-t2-rec').addEventListener('click', aufnahme);
    $('lo-vor').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { if (!L.rec) { L.vor = +b.dataset.v; try { localStorage.setItem('hp-vorlauf', String(L.vor)); } catch (e) { /* ohne Speicher */ } zeichnen(); } }));
    $('lo-takte').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { if (!L.rec) { L.takte = +b.dataset.b; zeichnen(); } }));
    $('lo-t1-rs').addEventListener('click', resample);
    $('lo-t1-lock').addEventListener('click', () => { L.lock1 = !L.lock1; zeichnen(); });
    $('lo-t1-weg').addEventListener('click', () => spurLoeschen('t1'));
    $('lo-t1-play').addEventListener('click', async () => {
        const sp = L.t1; if (!sp) return; await K.starten();
        if (sp.voice && sp.voice.laeuft()) stimmeStoppen(sp); else starteSchleife(sp, pegel(sp, sp.vol));
        zeichnen();
    });
    $('lo-t1-vol').addEventListener('input', () => { const sp = L.t1; if (sp) { sp.vol = +$('lo-t1-vol').value / 100; if (sp.voice) sp.voice.pegel(pegel(sp, sp.vol)); } });
    $('lo-t1-pad').addEventListener('click', () => { const sp = L.t1; if (!sp || !sp.klangId) return; const nr = aufFreieTaste(sp.klangId, sp.name, 0, sp.takte); if (nr !== null) msg(t('loAufTaste', { n: nr + 1 }), ''); });
    $('lo-t1-song').addEventListener('click', async () => {
        const sp = L.t1; if (!sp || !sp.klangId) return;
        const sn = await clipUebernehmen({ daten: sp.daten, rate: sp.rate, name: sp.name });
        if (sn) msg((sn.spur ? t('loInSpur', { n: sn.spur, b: sn.takt }) : t('loInPalette')), '');
    });
    $('lo-t2-weg').addEventListener('click', () => spurLoeschen('t2'));
    $('lo-t2-lock').addEventListener('click', () => { L.lock2 = !L.lock2; zeichnen(); });
    $('lo-t2-play').addEventListener('click', async () => {
        const s = L.t2; if (!s) return; await K.starten();
        if (s.voice && s.voice.laeuft()) stimmeStoppen(s); else starteSchleife(s, pegel(s, s.vol));
        zeichnen();
    });
    $('lo-t2-vol').addEventListener('input', () => { const s = L.t2; if (s) { s.vol = +$('lo-t2-vol').value / 100; if (s.voice) s.voice.pegel(pegel(s, s.vol)); } });
    $('lo-t2-pad').addEventListener('click', () => { const s = L.t2; if (!s || !s.klangId) return; const nr = aufFreieTaste(s.klangId, s.name, 2, s.takte); if (nr !== null) msg(t('loAufTaste', { n: nr + 1 }), ''); });
    $('lo-t2-song').addEventListener('click', async () => {
        const s = L.t2; if (!s || !s.klangId) return;
        const sn = await clipUebernehmen({ daten: s.daten, rate: s.rate, name: s.name });
        if (sn) msg((sn.spur ? t('loInSpur', { n: sn.spur, b: sn.takt }) : t('loInPalette')) + (sn.beat ? ' · ' + t('soBeatMit', { p: sn.beat }) : ''), '');
    });
    $('lo-vorschlag').addEventListener('change', (e) => { L.vi = +e.target.value; zeichnen(); });
    $('lo-gen').addEventListener('click', generieren);
    $('lo-pad').addEventListener('click', () => kiUebernehmen('pad')); $('lo-song').addEventListener('click', () => kiUebernehmen('song')); $('lo-nein').addEventListener('click', verwerfen);
    { const ts = $('lo-tonart'); ts.innerHTML = ''; const o0 = document.createElement('option'); o0.value = 'auto'; o0.dataset.auto = '1'; ts.appendChild(o0);
      TONARTEN.forEach((k) => ['major', 'minor'].forEach((m) => { const o = document.createElement('option'); o.value = k + ' ' + m; o.dataset.k = k + ' ' + m; ts.appendChild(o); }));
      const beschriften = () => { Array.from(ts.options).forEach((o) => { o.textContent = o.dataset.auto ? t('loTonartAuto', { k: L.tonart ? tonartText(L.tonart.name) : tonartText('A minor') }) : tonartText(o.dataset.k); }); };
      beschriften(); ts.addEventListener('change', () => { L.manuell = ts.value === 'auto' ? null : ts.value; zeichnen(); }); document.addEventListener('hp-sprache', beschriften); ts.addEventListener('focus', beschriften); }
    $('lo-g-play').addEventListener('click', kiVorschauToggle); $('lo-dehnen').addEventListener('click', kiDehnen);
    $('lo-fit').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => kiFit(+b.dataset.n)));
    (() => {   // Marken ziehen: die nähere Marke folgt dem Finger
        const c = $('lo-t3-wave'); let an = null;
        c.addEventListener('pointerdown', (e) => { const s = L.t3; if (!s) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * s.buf.duration; an = Math.abs(x - s.start) <= Math.abs(x - s.ende) ? 'start' : 'ende'; c.setPointerCapture(e.pointerId); kiMarke(e.clientX, an); });
        c.addEventListener('pointermove', (e) => { if (an) kiMarke(e.clientX, an); });
        const ende = () => { if (an) { an = null; vorschauNeu(); zeichnen(); } };
        c.addEventListener('pointerup', ende); c.addEventListener('pointercancel', ende);
    })();
    $('lo-einst').addEventListener('click', oeffneMenue);
    $('rec').addEventListener('click', () => { if (S.ansicht === 'seq') { document.dispatchEvent(new Event('hp-seq-rec')); return; }   // im SEQ gehört REC dem Einspielen auf den Pads
        document.dispatchEvent(new CustomEvent('hp-looper-zeigen')); aufnahme(); });
    requestAnimationFrame(schleifeAnimation);
}

window.matchMedia('(orientation: landscape) and (max-height: 560px)').addEventListener('change', () => { const e = document.getElementById('looper'); if (e && !e.hidden) zeichnen(); });
