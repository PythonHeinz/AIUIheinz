/* tools/reheinz/main.js – Einstieg von ReHeinz (Stufe 1): Takt, Drum-Synthese, 16-Step-Sequencer.
 * ES module, Ebene 2. Verdrahtet Oberfläche (ui/), Muster (mod/muster.js), Klang (mod/klang.js) und Zeitgeber (mod/takt.js).
 * Zustand liegt im Objekt `muster` (Daten, kommen aus dem Arbeitsstand) und im Objekt `zs` (nur Oberfläche). Fassade für Tests: window.HeinzReheinz.
 * Arbeitsstand: kleine Parameter in localStorage unter `heinz_reheinz_arbeit` (Stufe 4 ersetzt das durch die eigene IndexedDB `heinz_reheinz`). */
import { Heinz, $ } from './ui/base.js';
import { D } from './ui/i18n.js';
import { regler } from './ui/regler.js';
import { SPUREN, SCHRITTE, BPM_MIN, BPM_MAX, BPM_STANDARD, VOL_STANDARD, bereinigen, klemmeBpm, hoerbar, umschalten, tapBpm } from './mod/muster.js';
import * as K from './mod/klang.js';
import { neuerTakt } from './mod/takt.js';

const SCHLUESSEL = 'heinz_reheinz_arbeit';
const muster = bereinigen(Heinz.lsGet(SCHLUESSEL, null));
const zs = { tipps: [], leerenFrage: 0, gestoppt: false, spurRegler: {}, bpmRegler: null, letzterSchritt: -1 };
const t = (k, v) => Heinz.t(D, k, v);

/* ---------- Sichern (verzögert, klein) ---------- */
let sichernId = 0;
const sichern = () => { clearTimeout(sichernId); sichernId = setTimeout(() => Heinz.lsSet(SCHLUESSEL, muster), 250); };

/* ---------- Takt ---------- */
const takt = neuerTakt({
    kontext: () => K.kontext(),
    muster: () => muster,
    spiele: (schritt, zeit) => {
        const h = hoerbar(muster);
        SPUREN.forEach((n) => { if (h[n] && muster.spuren[n].an[schritt]) K.spiele(n, zeit, n === 'kick' || n === 'snare' ? 0.95 : 0.8, muster.kit); });
    }
});

/* ---------- Aufbau ---------- */
function baueSpuren() {
    const seq = $('seq'), kopf = $('nummern');
    for (let i = 1; i <= SCHRITTE; i++) { const s = document.createElement('span'); s.textContent = String(i); kopf.appendChild(s); }
    SPUREN.forEach((n) => {
        const z = document.createElement('div');
        z.className = 'rh-spur'; z.dataset.s = n;
        z.innerHTML = '<div class="rh-spurkopf"><button type="button" class="rh-name" data-a="hoeren"></button>' +
            '<button type="button" class="rh-taste rh-ms m" data-a="stumm" aria-pressed="false">M</button>' +
            '<button type="button" class="rh-taste rh-ms s" data-a="solo" aria-pressed="false">S</button><div class="rh-knob" data-a="vol"></div></div>' +
            '<div class="rh-steps"></div>';
        const reihe = z.querySelector('.rh-steps');
        for (let i = 0; i < SCHRITTE; i++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'rh-step'; b.dataset.n = String(i); b.setAttribute('aria-pressed', 'false'); reihe.appendChild(b); }
        seq.appendChild(z);
        zs.spurRegler[n] = regler(z.querySelector('.rh-knob'), { min: 0, max: 100, standard: VOL_STANDARD, schritt: 1, wert: muster.spuren[n].vol, pixel: 160,
            beiAenderung: (w) => { muster.spuren[n].vol = w; pegel(); sichern(); } });
    });
}
function pegel() { const h = hoerbar(muster); SPUREN.forEach((n) => K.setzePegel(n, muster.spuren[n].vol, h[n])); }

/* ---------- Zeichnen ---------- */
function texte() {
    document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = t(e.dataset.i); });
    document.querySelectorAll('[data-ia]').forEach((e) => { e.setAttribute('aria-label', t(e.dataset.ia)); });
    SPUREN.forEach((n) => {
        const z = document.querySelector('.rh-spur[data-s="' + n + '"]'), nm = t(n);
        const name = z.querySelector('.rh-name'); name.textContent = nm; name.setAttribute('aria-label', t('hear', { spur: nm }));
        z.querySelector('.m').setAttribute('aria-label', t('mute', { spur: nm }));
        z.querySelector('.s').setAttribute('aria-label', t('solo', { spur: nm }));
        z.querySelector('.rh-knob').setAttribute('aria-label', t('vol', { spur: nm }));
        z.querySelectorAll('.rh-step').forEach((b, i) => b.setAttribute('aria-label', t('step', { n: i + 1, spur: nm })));
    });
    $('play-txt').textContent = t(takt.laeuft() ? 'stop' : 'play');
    $('leeren').textContent = t(zs.leerenFrage ? 'clearAgain' : 'clear');
    infoZeile(); hinweis();
}
function zeichneMuster() {
    SPUREN.forEach((n) => {
        const z = document.querySelector('.rh-spur[data-s="' + n + '"]'), s = muster.spuren[n];
        z.querySelectorAll('.rh-step').forEach((b, i) => b.setAttribute('aria-pressed', s.an[i] ? 'true' : 'false'));
        z.querySelector('.m').setAttribute('aria-pressed', s.stumm ? 'true' : 'false');
        z.querySelector('.s').setAttribute('aria-pressed', s.solo ? 'true' : 'false');
        zs.spurRegler[n].setze(s.vol, true);
    });
    zeigeBpm();
    document.querySelectorAll('#kit [data-k]').forEach((b) => b.classList.toggle('an', b.dataset.k === muster.kit));
    pegel();
}
const zeigeBpm = () => { $('bpm-wert').textContent = muster.bpm.toFixed(1); if (zs.bpmRegler) zs.bpmRegler.setze(muster.bpm, true); $('bpm').setAttribute('aria-valuetext', muster.bpm.toFixed(1) + ' BPM'); };
function hinweis() {
    const z = K.zustand();
    let s = '';
    if (!window.AudioContext && !window.webkitAudioContext) s = t('noAudio');
    else if (zs.gestoppt) s = t('hintHidden');
    else if (z !== 'running') s = t('hintStart');
    $('hinweis').textContent = s;
}
function infoZeile() { $('info').textContent = takt.laeuft() ? t('clock', { art: takt.art() === 'worker' ? t('clockWorker') : t('clockMain') }) : ''; }
function playZeichnen() {
    const an = takt.laeuft();
    $('play').setAttribute('aria-pressed', an ? 'true' : 'false');
    $('play-sym').textContent = an ? '■' : '▶';
    $('play-txt').textContent = t(an ? 'stop' : 'play');
    infoZeile();
}

/* ---------- Wiedergabe ---------- */
function start() {
    const c = K.starten();
    if (!c) { hinweis(); return; }
    zs.gestoppt = false;
    pegel();
    takt.start();
    playZeichnen(); hinweis(); anzeige();
}
function stopp(grund) {
    takt.stopp(); K.stoppAlles();
    if (grund === 'hintergrund') zs.gestoppt = true;
    playZeichnen(); hinweis(); anzeige(true);
}

/* Anzeige: folgt der Audiozeit (requestAnimationFrame liest currentTime), nicht dem Takt des Zeitgebers */
let rafId = 0;
function anzeige(aus) {
    const c = K.kontext();
    const s = aus || !c || !takt.laeuft() ? -1 : takt.aktuell(c.currentTime - (c.outputLatency || c.baseLatency || 0));
    if (s !== zs.letzterSchritt) {
        zs.letzterSchritt = s;
        document.querySelectorAll('.jetzt').forEach((e) => e.classList.remove('jetzt'));
        if (s >= 0) {
            $('nummern').children[s].classList.add('jetzt');
            document.querySelectorAll('.rh-spur').forEach((z) => z.querySelectorAll('.rh-step')[s].classList.add('jetzt'));
        }
        document.querySelectorAll('#leds i').forEach((l, i) => l.classList.toggle('an', s >= 0 && Math.floor(s / 4) === i && s % 4 === 0));
    }
    cancelAnimationFrame(rafId);
    if (takt.laeuft()) rafId = requestAnimationFrame(() => anzeige());
}

/* ---------- Bedienung (ein Listener je Ereignisart, keine Inline-Handler) ---------- */
function bindeBedienung() {
    $('play').addEventListener('click', () => { if (takt.laeuft()) stopp(); else start(); });
    $('tap').addEventListener('pointerdown', (e) => {
        e.preventDefault();
        zs.tipps.push(performance.now()); zs.tipps = zs.tipps.slice(-8);
        const b = tapBpm(zs.tipps);
        if (b) setzeBpm(b);
    });
    $('tap').addEventListener('click', (e) => { if (e.detail === 0) { zs.tipps.push(performance.now()); const b = tapBpm(zs.tipps); if (b) setzeBpm(b); } });   // Tastatur
    $('bpm-minus').addEventListener('click', () => setzeBpm(muster.bpm - 0.1));
    $('bpm-plus').addEventListener('click', () => setzeBpm(muster.bpm + 0.1));
    $('kit').addEventListener('click', (e) => {
        const b = e.target.closest('[data-k]');
        if (!b) return;
        muster.kit = b.dataset.k; zeichneMuster(); sichern();
    });
    $('leeren').addEventListener('click', () => {
        if (!zs.leerenFrage) {
            zs.leerenFrage = 1; $('leeren').classList.add('frage'); texte(); $('hinweis').textContent = t('clearHelp');
            setTimeout(() => { zs.leerenFrage = 0; $('leeren').classList.remove('frage'); texte(); }, 3000);
            return;
        }
        zs.leerenFrage = 0; $('leeren').classList.remove('frage');
        SPUREN.forEach((n) => muster.spuren[n].an.fill(0));
        zeichneMuster(); texte(); sichern(); $('hinweis').textContent = t('cleared');
    });
    const seq = $('seq');
    seq.addEventListener('click', (e) => {
        const z = e.target.closest('.rh-spur');
        if (!z) return;
        const n = z.dataset.s, st = e.target.closest('.rh-step'), akt = e.target.closest('[data-a]');
        if (st) { const an = umschalten(muster, n, Number(st.dataset.n)); st.setAttribute('aria-pressed', an ? 'true' : 'false'); sichern(); return; }
        if (!akt) return;
        if (akt.dataset.a === 'stumm') muster.spuren[n].stumm = !muster.spuren[n].stumm;
        else if (akt.dataset.a === 'solo') muster.spuren[n].solo = !muster.spuren[n].solo;
        else return;
        zeichneMuster(); sichern();
    });
    seq.addEventListener('pointerdown', (e) => {   // Spurname antippen: Klang anhören (startet bei der ersten Berührung auch den Ton)
        const nm = e.target.closest('.rh-name');
        if (!nm) return;
        e.preventDefault();
        const c = K.starten();
        if (!c) return;
        pegel();
        K.spiele(nm.closest('.rh-spur').dataset.s, c.currentTime + 0.005, 0.9, muster.kit);
        hinweis();
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && takt.laeuft()) stopp('hintergrund'); });   // nicht von allein weiterspielen
    window.addEventListener('pagehide', () => { if (takt.laeuft()) stopp('hintergrund'); });
    K.beiZustand(() => hinweis());
}
function setzeBpm(b) { muster.bpm = klemmeBpm(b); zeigeBpm(); sichern(); }

/* ---------- Start ---------- */
Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
baueSpuren();
zs.bpmRegler = regler($('bpm'), { min: BPM_MIN, max: BPM_MAX, standard: BPM_STANDARD, schritt: 0.1, wert: muster.bpm, pixel: 240, fein: 0.2, beiAenderung: (w) => { muster.bpm = klemmeBpm(w); zeigeBpm(); sichern(); } });
bindeBedienung();
texte(); zeichneMuster();
Heinz.onLang(() => { document.documentElement.lang = Heinz.lang; texte(); });
document.documentElement.lang = Heinz.lang;

window.HeinzReheinz = { muster, takt, klang: K, zs, start, stopp, setzeBpm, ready: true };
document.documentElement.setAttribute('data-reheinz', 'ready');
