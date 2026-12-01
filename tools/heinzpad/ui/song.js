/* tools/heinzpad/ui/song.js – Ansicht „Song“: Pattern-Bank P01..P16 und Songkette (Korg-DS-10/Rebirth-Art). Die Kette ist eine Liste von Pattern-Nummern im Set (`S.set.kette`, höchstens 128)
 * und spielt die Patterns taktsynchron nacheinander; gespielt wird vom Takt-Geber (klang.js, Song-Modus). Die Muster selbst werden im Sequencer bearbeitet. */
import { S, K, t, msg, sichern } from './state.js';
import { PATTERNS, KETTE_MAX, patternBelegt, songLaenge } from '../mod/set.js';
import { patternName, patternWaehlen } from './muster.js';

const $ = (id) => document.getElementById(id);
let sel = -1, lauf = -1, clearZeit = 0;

const kette = () => { if (!Array.isArray(S.set.kette)) S.set.kette = []; return S.set.kette; };
const aktiv = () => (Number.isInteger(S.set.aktiv) ? S.set.aktiv : 0);

function zeit(sekunden) { const s = Math.round(sekunden); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

function infoText() {
    const k = kette(), pats = Array.isArray(S.set.patterns) ? S.set.patterns : [], len = songLaenge(pats, k);
    return k.length ? t('soInfo', { n: Math.round(len / 16 * 10) / 10, z: zeit(len * 15 / S.set.bpm), m: KETTE_MAX - k.length }) : t('soLeerHinweis', { p: patternName(aktiv()) });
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
    $('so-add').textContent = t('soAdd', { p: patternName(a) }); $('so-add').disabled = k.length >= KETTE_MAX;
    const hat = sel >= 0 && sel < k.length;
    $('so-links').disabled = !hat || sel === 0; $('so-rechts').disabled = !hat || sel >= k.length - 1; $('so-ersetzen').disabled = !hat; $('so-weg').disabled = !hat;
    $('so-leeren').disabled = !k.length; $('so-play').disabled = !k.length && !K.songLaeuft();
    $('so-play').textContent = K.songLaeuft() ? '■ ' + t('soStop') : '▶ ' + t('soPlay');
    $('so-play').classList.toggle('lauf', K.songLaeuft());
    $('so-info').textContent = infoText();
}

function ablauf(idx, pos) {
    const neu = idx < 0 || !K.songLaeuft() ? -1 : pos;
    if (neu === lauf) return; lauf = neu;
    if ($('song').hidden) return;
    document.querySelectorAll('#so-kette .so-c').forEach((b) => b.classList.toggle('lauf', +b.dataset.pos === lauf));
    $('so-play').textContent = K.songLaeuft() ? '■ ' + t('soStop') : '▶ ' + t('soPlay'); $('so-play').classList.toggle('lauf', K.songLaeuft());
}

async function spielen() {
    if (K.songLaeuft()) { K.musterStopp(); zeichnen(); return; }
    if (!kette().length) { msg(t('soLeerHinweis', { p: patternName(aktiv()) }), 'warn'); return; }
    await K.starten(); K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: S.set.klick }); K.musterStart(true); lauf = -1; zeichnen();
}

export function init() {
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
    $('so-play').addEventListener('click', spielen);
    document.addEventListener('hp-pattern-gewechselt', () => { if (!$('song').hidden) zeichnen(); });
}
