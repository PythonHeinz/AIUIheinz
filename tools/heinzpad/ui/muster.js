/* tools/heinzpad/ui/muster.js – Ansicht „Sequencer“ (16 Schritte je Takt). Spuren entstehen automatisch aus den Pads der aktiven Bank, die einen Klang haben; keine Auswahllisten.
 * Das Muster liegt im Set (`S.set.muster`, je Pad eine Spur, die beim ersten Antippen eines Schritts angelegt wird); Änderungen wirken sofort, auch während es spielt. */
import { S, K, t, sichern, pad, padNr, laden, msg } from './state.js';
import { musterBereinigen, beatFuellen, GRENZEN } from '../mod/set.js';

const $ = (id) => document.getElementById(id);
let seite = 0, alle = false, variante = 0, clearZeit = 0;
const SICHTBAR = 5;
const padName = (nr) => pad(nr).name || t('padNr', { n: nr + 1 });

function muster() { S.set.muster = musterBereinigen(S.set.muster); return S.set.muster; }
function aendern(fn) { fn(muster()); sichern(); }
function bankPads() { const aus = []; for (let i = 0; i < GRENZEN.bank; i++) { const nr = padNr(i); if (pad(nr).klang) aus.push(nr); } return aus; }
function spur(nr, anlegen) {
    const m = muster(); let sp = m.spuren.find((s) => s.pad === nr);
    if (!sp && anlegen) { sp = { pad: nr, stumm: false, an: new Array(32).fill(false) }; m.spuren.push(sp); }
    return sp || null;
}
function statusText(idx) {
    const m = muster();
    $('mu-status').textContent = t('muStatus', { n: idx >= 0 ? (idx % 16) + 1 + (m.schritte === 32 ? (idx >= 16 ? 16 : 0) : 0) : '\u2013', s: K.musterLaeuft() ? t('muSync') : t('muSteht') });
}
function playLabel() {
    const an = K.musterLaeuft(); $('mu-play').classList.toggle('lauf', an); $('mu-play').textContent = (an ? '\u25A0 ' : '\u25B6 ') + t('muStartStopp');
}

let zoom = 1;
function zoomAnwenden() {
    const mx = $('mu-matrix'); $('mu-innen').style.width = (zoom * 100) + '%';
    document.querySelectorAll('#mu-zoom button').forEach((b) => b.classList.toggle('on', +b.dataset.z === zoom));
    $('mu-scroll').hidden = zoom === 1; if (zoom === 1) mx.scrollLeft = 0; scrollBalken();
}
function scrollBalken() { const mx = $('mu-matrix'), r = mx.scrollWidth - mx.clientWidth; $('mu-scroll').value = r > 0 ? Math.round(mx.scrollLeft / r * 1000) : 0; }
function imBild(idx) {
    if (zoom === 1 || idx < 0) return; const mx = $('mu-matrix'), e = document.querySelector('#mu-nummern i[data-i="' + idx + '"]'); if (!e) return;
    const mr = mx.getBoundingClientRect(), er = e.getBoundingClientRect(), x = er.left - mr.left;
    if (x < 76 || x + er.width > mr.width) { mx.scrollLeft += x - 80; scrollBalken(); }
}

export function zeichnen() {
    const m = muster(), box = $('mu-spuren'); box.textContent = '';
    if (m.schritte !== 32) seite = 0;
    $('muster').classList.toggle('mu-zwei', m.schritte === 32);
    document.querySelectorAll('#mu-laenge button').forEach((b) => b.classList.toggle('on', +b.dataset.s === m.schritte));
    $('mu-bar').hidden = m.schritte !== 32;
    document.querySelectorAll('#mu-bar button').forEach((b) => b.classList.toggle('on', +b.dataset.b === seite));
    const nums = $('mu-nummern'); nums.textContent = '';
    for (let i = 0; i < 16; i++) { const e = document.createElement('i'); e.textContent = String(seite * 16 + i + 1); e.dataset.i = seite * 16 + i; if (i % 4 === 0) e.className = 'g'; nums.appendChild(e); }
    const pads = bankPads(), zeigen = alle ? pads : pads.slice(0, SICHTBAR);
    $('mu-mehr').hidden = pads.length <= SICHTBAR; $('mu-mehr').textContent = t(alle ? 'muWeniger' : 'muMehr', { n: pads.length });
    $('mu-leer').hidden = !!pads.length; nums.hidden = !pads.length;
    $('mu-fuellen').disabled = !pads.length;
    playLabel(); statusText(-1);
    zeigen.forEach((nr, z) => {
        const p = pad(nr), sp = spur(nr, false), meta = p.klang && S.klaenge.get(p.klang);
        const zeile = document.createElement('div'); zeile.className = 'mu-spur hp-c' + p.farbe;
        const nm = document.createElement('button'); nm.type = 'button'; nm.className = 'mu-name'; nm.title = t('muHoer');
        const l1 = document.createElement('small'); l1.textContent = t('muSpur', { n: String(z + 1).padStart(2, '0') });
        const l2 = document.createElement('b'); l2.textContent = padName(nr);
        nm.append(l1, l2); if (meta && meta.ki) { const k = document.createElement('small'); k.textContent = '[AI]'; nm.appendChild(k); }
        nm.addEventListener('click', async () => { await K.starten(); const q = pad(nr), b = q.klang && (K.gepuffert(q.klang) || await laden(q.klang)); if (b) K.druecken(nr, Object.assign({}, q, { modus: 'einmal' }), b, { einrasten: false }); });
        zeile.appendChild(nm);
        const r = document.createElement('div'); r.className = 'mu-schritte';
        for (let i = 0; i < 16; i++) {
            const idx = seite * 16 + i, an = !!(sp && sp.an[idx]), b = document.createElement('button'); b.type = 'button';
            b.className = 'mu-s' + (an ? ' on' : '') + (i % 4 === 3 && i < 15 ? ' gap' : ''); b.dataset.i = idx; b.dataset.nr = nr;
            b.setAttribute('aria-label', t('muSchritt', { n: idx + 1 })); b.setAttribute('aria-pressed', an ? 'true' : 'false');
            b.addEventListener('click', () => {
                aendern(() => { const s2 = spur(nr, true); s2.an[idx] = !s2.an[idx]; b.classList.toggle('on', s2.an[idx]); b.setAttribute('aria-pressed', s2.an[idx] ? 'true' : 'false'); });
            });
            r.appendChild(b);
        }
        zeile.appendChild(r); box.appendChild(zeile);
    });
}

export function init() {
    K.setzeMuster(() => (S.set ? muster() : null), (nr) => { const p = pad(nr), b = p.klang ? K.gepuffert(p.klang) : null; return b ? { pad: p, buf: b } : null; });
    $('mu-play').addEventListener('click', () => {
        if (K.musterLaeuft()) { K.musterStopp(); zeichnen(); return; }
        K.starten(); K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: S.set.klick }); K.musterStart(); zeichnen();
    });
    document.querySelectorAll('#mu-laenge button').forEach((b) => b.addEventListener('click', () => { aendern((mm) => { mm.schritte = +b.dataset.s; }); zeichnen(); }));
    document.querySelectorAll('#mu-bar button').forEach((b) => b.addEventListener('click', () => { seite = +b.dataset.b; zeichnen(); }));
    $('mu-mehr').addEventListener('click', () => { alle = !alle; zeichnen(); });
    $('mu-aus').addEventListener('click', () => {   // zweimal tippen: ein Fehltipp löscht kein Muster
        if (Date.now() - clearZeit > 4000) { clearZeit = Date.now(); msg(t('muClearFrage'), 'warn'); return; }
        clearZeit = 0; msg('', ''); aendern((mm) => { mm.spuren.forEach((sp) => sp.an.fill(false)); }); zeichnen();
    });
    $('mu-fuellen').addEventListener('click', () => {
        const m = muster(), r = beatFuellen(bankPads().map((nr) => ({ nr, name: pad(nr).name, farbe: pad(nr).farbe })), m.schritte, variante);
        if (!Object.keys(r).length) { msg(t('muFuellenKeine'), 'warn'); return; }
        variante++;
        aendern(() => { Object.keys(r).forEach((nr) => { spur(+nr, true).an = r[nr]; }); }); zeichnen(); msg(t('muFuellenOk', { bpm: S.set.bpm }), '');
    });
    document.querySelectorAll('#mu-zoom button').forEach((b) => b.addEventListener('click', () => { zoom = +b.dataset.z; zoomAnwenden(); }));
    $('mu-scroll').addEventListener('input', () => { const mx = $('mu-matrix'); mx.scrollLeft = (+$('mu-scroll').value / 1000) * (mx.scrollWidth - mx.clientWidth); });
    $('mu-matrix').addEventListener('scroll', scrollBalken, { passive: true });
    K.beiSchritt((idx) => {
        document.querySelectorAll('#mu-spuren .mu-s.cur, #mu-nummern i.cur').forEach((e) => e.classList.remove('cur'));
        if (idx >= 0) document.querySelectorAll('#mu-spuren .mu-s[data-i="' + idx + '"], #mu-nummern i[data-i="' + idx + '"]').forEach((e) => e.classList.add('cur'));
        imBild(idx); playLabel(); statusText(idx);
    });
}
