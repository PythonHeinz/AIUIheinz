/* tools/heinzpad/ui/muster.js – Ansicht „Muster“ (Step-Sequencer, Ebene 3). Spuren = Tasten, 16 Schritte je Takt (Sechzehntel), Abspielen über den Takt-Geber der Klangmaschine.
 * Das Muster liegt im Set (`S.set.muster`); Änderungen wirken sofort, auch während es spielt. Die Schritte werden nur umgeschaltet, nicht neu gezeichnet. */
import { S, K, t, sichern, pad, laden, emit } from './state.js';
import { MUSTER, musterBereinigen } from '../mod/set.js';

const $ = (id) => document.getElementById(id);
const padName = (nr) => pad(nr).name || t('padNr', { n: nr + 1 });

function muster() { S.set.muster = musterBereinigen(S.set.muster); return S.set.muster; }
function aendern(fn) { fn(muster()); sichern(); }

export function zeichnen() {
    const m = muster(), box = $('mu-spuren'); box.textContent = '';
    $('mu-laenge').value = String(m.schritte);
    $('mu-play').classList.toggle('lauf', K.musterLaeuft());
    $('mu-play').textContent = K.musterLaeuft() ? t('muStopp') : t('muSpiel');
    // Auswahl: nur Tasten mit Klang, die noch keine Spur haben
    const sel = $('mu-pad'); sel.textContent = '';
    const belegt = new Set(m.spuren.map((s) => s.pad));
    Object.keys(S.set.pads).map(Number).sort((a, b) => a - b).forEach((nr) => {
        if (!S.set.pads[nr].klang || belegt.has(nr)) return;
        const o = document.createElement('option'); o.value = String(nr); o.textContent = (nr + 1) + ' · ' + padName(nr); sel.appendChild(o);
    });
    $('mu-add').disabled = !sel.options.length || m.spuren.length >= MUSTER.spuren;
    $('mu-leer').hidden = !!m.spuren.length;
    m.spuren.forEach((sp, si) => {
        const z = document.createElement('div'); z.className = 'mu-spur hp-c' + pad(sp.pad).farbe + (sp.stumm ? ' stumm' : '');
        const kopf = document.createElement('div'); kopf.className = 'mu-kopf';
        const nm = document.createElement('button'); nm.type = 'button'; nm.className = 'pill mu-name'; nm.textContent = padName(sp.pad); nm.title = t('muHoer');
        nm.addEventListener('click', async () => { await K.starten(); const p = pad(sp.pad), b = p.klang && (K.gepuffert(p.klang) || await laden(p.klang)); if (b) K.druecken(sp.pad, Object.assign({}, p, { modus: 'einmal' }), b, { einrasten: false }); });
        const st = document.createElement('button'); st.type = 'button'; st.className = 'pill mu-m' + (sp.stumm ? ' on' : ''); st.textContent = 'M'; st.title = t('muStumm'); st.setAttribute('aria-pressed', sp.stumm ? 'true' : 'false');
        st.addEventListener('click', () => { aendern((mm) => { mm.spuren[si].stumm = !mm.spuren[si].stumm; }); zeichnen(); });
        const x = document.createElement('button'); x.type = 'button'; x.className = 'pill mu-x'; x.textContent = '×'; x.title = t('muWeg'); x.setAttribute('aria-label', t('muWeg'));
        x.addEventListener('click', () => { aendern((mm) => { mm.spuren.splice(si, 1); }); zeichnen(); });
        kopf.append(nm, st, x); z.appendChild(kopf);
        for (let zeile = 0; zeile < m.schritte / 16; zeile++) {
            const r = document.createElement('div'); r.className = 'mu-schritte';
            for (let i = 0; i < 16; i++) {
                const idx = zeile * 16 + i, b = document.createElement('button'); b.type = 'button';
                b.className = 'mu-s' + (sp.an[idx] ? ' on' : '') + (i % 4 === 0 ? ' g' : ''); b.dataset.i = idx; b.setAttribute('aria-label', t('muSchritt', { n: idx + 1 })); b.setAttribute('aria-pressed', sp.an[idx] ? 'true' : 'false');
                b.addEventListener('click', () => { aendern((mm) => { mm.spuren[si].an[idx] = !mm.spuren[si].an[idx]; b.classList.toggle('on', mm.spuren[si].an[idx]); b.setAttribute('aria-pressed', mm.spuren[si].an[idx] ? 'true' : 'false'); }); });
                r.appendChild(b);
            }
            z.appendChild(r);
        }
        box.appendChild(z);
    });
}

export function init() {
    K.setzeMuster(() => (S.set ? muster() : null), (nr) => { const p = pad(nr), b = p.klang ? K.gepuffert(p.klang) : null; return b ? { pad: p, buf: b } : null; });
    $('mu-play').addEventListener('click', () => {
        if (K.musterLaeuft()) { K.musterStopp(); zeichnen(); return; }
        K.starten(); K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: S.set.klick }); K.musterStart(); zeichnen();
    });
    $('mu-add').addEventListener('click', () => { const nr = parseInt($('mu-pad').value, 10); if (Number.isNaN(nr)) return; aendern((mm) => { const an = new Array(32).fill(false); mm.spuren.push({ pad: nr, stumm: false, an }); }); zeichnen(); });
    $('mu-laenge').addEventListener('change', () => { aendern((mm) => { mm.schritte = parseInt($('mu-laenge').value, 10); }); zeichnen(); });
    $('mu-aus').addEventListener('click', () => { aendern((mm) => { mm.spuren.forEach((sp) => sp.an.fill(false)); }); zeichnen(); });
    K.beiSchritt((idx) => {
        document.querySelectorAll('#mu-spuren .mu-s.cur').forEach((e) => e.classList.remove('cur'));
        if (idx >= 0) document.querySelectorAll('#mu-spuren .mu-s[data-i="' + idx + '"]').forEach((e) => e.classList.add('cur'));
        $('mu-play').classList.toggle('lauf', K.musterLaeuft()); $('mu-play').textContent = K.musterLaeuft() ? t('muStopp') : t('muSpiel');
    });
}
