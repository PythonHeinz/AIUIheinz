/* tools/heinzpad/ui/werk.js – Clip-Workbench im Song-Studio: Clip aus der Bibliothek wählen, auf Beats zuschneiden, filtern, Drive/Delay/Hall/Modulation, anhören, dann als neuen Clip in die Song-Spur.
 * Das Original bleibt unverändert; gerendert wird offline (mod/werk.js), der Code rechnet, nichts davon braucht ein Modell. */
import { S, K, SP, t, msg } from './state.js';
import { werkStandard, werkBereinigen, WERK, hpHz, lpHz, rendern, spektrum } from '../mod/werk.js';
import { spitzen } from '../mod/band.js';
import { aktuellerClip, clipUebernehmen } from './song.js';

const $ = (id) => document.getElementById(id);
let quelle = null, p = werkStandard(), spiel = null, ergebnis = null, zaehler = 0;
const REGLER = [['hp', 'soWerkHp', (v) => hpHz(v) + ' Hz'], ['lp', 'soWerkLp', (v) => lpHz(v) + ' Hz'], ['drive', 'soWerkDrive'], ['delay', 'soWerkDelay'], ['hall', 'soWerkHall'], ['mod', 'soWerkMod']];
const bpm = () => S.set.bpm;
const prozent = (v) => Math.round(v * 100) + ' %';

function stoppen() { if (spiel) { try { spiel.stop(); } catch (e) { /* schon aus */ } try { spiel.disconnect(); } catch (e) { /* weg */ } spiel = null; } $('so-werk-hoeren').textContent = t('soWerkHoeren'); }
function malen(daten, spek) {
    const w = $('so-werk-wave'), c = w.getContext('2d'), st = getComputedStyle(document.documentElement); c.clearRect(0, 0, w.width, w.height);
    const sp = spitzen(daten, 160), mitte = w.height / 2, b = w.width / sp.length; c.fillStyle = st.getPropertyValue('--accent') || '#7cf';
    sp.forEach((v, i) => { const h = Math.max(1, v * mitte * 0.95); c.fillRect(i * b, mitte - h, Math.max(1, b - 1), h * 2); });
    const s = $('so-werk-spek'), d = s.getContext('2d'); d.clearRect(0, 0, s.width, s.height); const bw = s.width / spek.length;
    spek.forEach((v, i) => { const h = v * s.height * 0.95; d.fillRect(i * bw, s.height - h, Math.max(1, bw - 2), h); });
}
async function rechnen() {
    if (!quelle) return null; const nr = ++zaehler, r = await rendern(quelle.daten, quelle.rate, bpm(), p); if (nr !== zaehler) return null;
    ergebnis = r; malen(r, spektrum(r, quelle.rate)); const sek = r.length / quelle.rate;
    $('so-werk-info').textContent = t('soWerkInfo', { s: (Math.round(sek * 100) / 100).toString(), b: p.beats || Math.round(sek * bpm() / 60 * 10) / 10 }); return r;
}
let timer = 0; const verzoegert = () => { clearTimeout(timer); timer = setTimeout(() => { rechnen(); }, 150); };

function bauen() {
    const bt = $('so-werk-beats'); bt.textContent = '';
    WERK.beats.forEach((n) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (p.beats === n ? ' on' : ''); b.dataset.beats = String(n); b.textContent = n ? n + ' ' + t('soWerkBeat') : t('soWerkOriginal'); b.setAttribute('aria-pressed', p.beats === n ? 'true' : 'false'); b.addEventListener('click', () => { p.beats = n; bauen(); stoppen(); verzoegert(); }); bt.appendChild(b); });
    const rg = $('so-werk-regler'); rg.textContent = '';
    REGLER.forEach(([k, key, fmt]) => {
        const l = document.createElement('label'); l.className = 'so-werk-r'; const a = document.createElement('span'), i = document.createElement('input'), z = document.createElement('output');
        a.textContent = t(key); i.type = 'range'; i.min = '0'; i.max = '100'; i.value = String(Math.round(p[k] * 100)); i.id = 'so-werk-' + k; i.setAttribute('aria-label', t(key)); z.textContent = (fmt || prozent)(p[k]);
        i.addEventListener('input', () => { p[k] = +i.value / 100; z.textContent = (fmt || prozent)(p[k]); stoppen(); verzoegert(); }); l.append(a, i, z); rg.appendChild(l);
    });
    const md = $('so-werk-mod'); md.textContent = '';
    WERK.modZiele.forEach((z) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (p.modZiel === z ? ' on' : ''); b.dataset.ziel = z; b.textContent = t(z === 'filter' ? 'soWerkZielFilter' : 'soWerkZielTremolo'); b.setAttribute('aria-pressed', p.modZiel === z ? 'true' : 'false'); b.addEventListener('click', () => { p.modZiel = z; bauen(); stoppen(); verzoegert(); }); md.appendChild(b); });
    WERK.modRaten.forEach((r) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (p.modRate === r ? ' on' : ''); b.dataset.rate = String(r); b.textContent = r < 1 ? '1/' + Math.round(1 / r) : String(r); b.setAttribute('aria-label', t('soWerkRate', { r: b.textContent })); b.setAttribute('aria-pressed', p.modRate === r ? 'true' : 'false'); b.addEventListener('click', () => { p.modRate = r; bauen(); stoppen(); verzoegert(); }); md.appendChild(b); });
}
async function oeffnen() {
    const c = aktuellerClip(); if (!c) return; await K.starten(); const rec = await SP.klangHolen(c.klang); if (!rec || !rec.blob) { msg(t('soWerkFehlt'), 'warn'); return; }
    const ab = await K.kontext().decodeAudioData(await rec.blob.arrayBuffer()), mono = new Float32Array(ab.length), ch = ab.numberOfChannels;
    for (let k = 0; k < ch; k++) { const d = ab.getChannelData(k); for (let i = 0; i < mono.length; i++) mono[i] += d[i] / ch; }
    quelle = { daten: mono, rate: ab.sampleRate, name: c.name }; p = werkStandard(); $('so-werk').hidden = false; $('so-werk-titel').textContent = t('soWerkTitel', { n: c.name }); bauen(); await rechnen();
}
function schliessen() { stoppen(); quelle = null; ergebnis = null; zaehler++; $('so-werk').hidden = true; }

export function init() {
    $('so-werk-auf').addEventListener('click', () => { oeffnen(); });
    $('so-werk-zu').addEventListener('click', schliessen);
    $('so-werk-hoeren').addEventListener('click', async () => {
        if (spiel) { stoppen(); return; } const r = ergebnis || await rechnen(); if (!r) return; await K.starten(); const ctx = K.kontext(), b = ctx.createBuffer(1, r.length, quelle.rate); b.copyToChannel(r, 0);
        const q = ctx.createBufferSource(); q.buffer = b; q.connect(K.ausgang() || ctx.destination); q.onended = () => { if (spiel === q) { spiel = null; $('so-werk-hoeren').textContent = t('soWerkHoeren'); } }; q.start(); spiel = q; $('so-werk-hoeren').textContent = '■ ' + t('soStop');
    });
    $('so-werk-song').addEventListener('click', async () => {
        if (!quelle) return; stoppen(); clearTimeout(timer); const r = await rendern(quelle.daten, quelle.rate, bpm(), werkBereinigen(p)), nm = quelle.name.replace(/ FX$/, '').slice(0, 20) + ' FX';
        const o = await clipUebernehmen({ daten: r, rate: quelle.rate, name: nm, ki: false }); if (!o) return;
        msg(o.spur ? t('soWerkInSpur', { s: o.spur, b: o.takt }) : t('soWerkInPalette'), '');
    });
    document.addEventListener('hp-clip-weg', schliessen);
}
