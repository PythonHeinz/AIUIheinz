/* Kopf-Panel: Stereo-VU-Meter (zwei LED-Reihen am Master), PLAY-Taste (je nach Ansicht), Anzeige-LEDs. Nur Oberfläche, kein Audio-Ausgang. */
import * as K from '../mod/klang.js';
import { S } from './state.js';
import { $ } from './base.js';

const SEG = 14, ERSTER = -12;   // Segmente von -12 bis +1 VU
let messung = null;
const stand = [0, 0];

function vuBauen() {
    const v = $('vu'); v.textContent = '';
    ['l', 'r'].forEach((k) => {
        const z = document.createElement('div'); z.className = 'hp-vur'; z.dataset.k = k;
        for (let i = 0; i < SEG; i++) { const s = document.createElement('i'); s.className = i >= 12 ? 'rot' : i >= 9 ? 'gelb' : 'gruen'; z.appendChild(s); }
        v.appendChild(z);
    });
    const sk = document.createElement('div'); sk.className = 'hp-vuskala';
    [-12, -9, -6, -3, 0, 1].forEach((d) => { const s = document.createElement('span'); s.textContent = d > 0 ? '+' + d : String(d); s.style.left = ((d - ERSTER + 0.5) / SEG * 100) + '%'; sk.appendChild(s); });
    v.appendChild(sk);
}

function messungBauen() {
    const ctx = K.kontext(), m = K.ausgang();
    if (!ctx || !m) return null;
    try {
        const sp = ctx.createChannelSplitter(2), l = ctx.createAnalyser(), r = ctx.createAnalyser();
        l.fftSize = r.fftSize = 1024; m.connect(sp); sp.connect(l, 0); sp.connect(r, 1);
        return { l, r, a: new Float32Array(1024), b: new Float32Array(1024) };
    } catch (e) { return null; }
}
const spitze = (an, puf) => { an.getFloatTimeDomainData(puf); let p = 0; for (let i = 0; i < puf.length; i++) { const x = Math.abs(puf[i]); if (x > p) p = x; } return p; };

function vuZeichnen() {
    if (!messung) messung = messungBauen();
    let pl = 0, pr = 0;
    if (messung) { pl = spitze(messung.l, messung.a); pr = spitze(messung.r, messung.b); if (pr < 1e-6 && pl > 1e-4) pr = pl; }
    [pl, pr].forEach((p, c) => {
        const vu = p > 1e-5 ? 20 * Math.log10(p) + 6 : -99;   // 0 VU = -6 dBFS (Spitze)
        stand[c] = vu > stand[c] ? vu : Math.max(-99, stand[c] - 0.9);
        const z = $('vu').children[c];
        if (z) for (let i = 0; i < SEG; i++) z.children[i].classList.toggle('an', stand[c] >= ERSTER + i);
    });
}

/** Welche Taste „läuft“, hängt von der Ansicht ab. */
const SPIEL = { pads: 'takt', seq: 'mu-play', looper: 'lo-t1-play', song: 'so-play' };
const spielEl = () => {
    if (S.ansicht === 'looper') { for (const id of ['lo-t1-play', 'lo-t2-play']) if (!$(id).disabled) return $(id); return !$('lo-ghost').hidden ? $('lo-g-play') : $('lo-t2-play'); }
    return $(SPIEL[S.ansicht] || 'takt');
};

export function init() {
    vuBauen();
    $('play').addEventListener('click', () => { const e = spielEl(); if (e && !e.disabled) { K.starten(); e.click(); } });
    (function schleife() {
        vuZeichnen();
        const e = spielEl(), an = !!(e && e.classList.contains('lauf'));
        $('play').classList.toggle('lauf', an); $('play').setAttribute('aria-pressed', an ? 'true' : 'false');
        $('play').disabled = !!(e && e.disabled);
        requestAnimationFrame(schleife);
    })();
}
