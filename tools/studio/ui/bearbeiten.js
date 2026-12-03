/* tools/studio/ui/bearbeiten.js – Reiter „Bearbeiten“ (Phase 1a: Ansicht und Export mit Format, Qualität, Größe). Rechnen und Zeichnen machen ../mod/formate.js und ../mod/bildio.js. */
import { $ } from './base.js';
import { S, t, on, emit, msg } from './state.js';
import { holeBild, loescheBild } from '../mod/db.js';
import { exportiere } from '../mod/bildio.js';
import { zielGroesse, exportName, mb, speicherMB } from '../mod/formate.js';
import { nimmBild, ladeListe } from './bibliothek.js';

let cur = null, prevUrl = '', delPending = 0;

function lade(blob, name) {
    const u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 30000);
}
const aktuellesZiel = () => ({ modus: S.ex.modus, wert: S.ex.wert });

export function zeichne() {
    $('bea-leer').hidden = !!cur; $('bea-box').hidden = !cur;
    if (!cur) return;
    const m = cur.meta, ex = S.ex;
    $('bea-info').textContent = t('beaInfo', { name: m.name, fmt: (m.format || '?').toUpperCase(), w: m.w, h: m.h, mb: mb(m.bytes) }) + ' · ' + t('beaMem', { mb: speicherMB(m.w, m.h) });
    document.querySelectorAll('#seg-fmt [data-fmt]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-fmt') === ex.format));
    document.querySelectorAll('#seg-size [data-size]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-size') === ex.modus));
    $('row-q').hidden = ex.format === 'png'; $('q').value = ex.qualitaet; $('q-wert').textContent = ex.qualitaet + ' %';
    $('row-wert').hidden = ex.modus === 'original'; $('l-wert').textContent = t(ex.modus === 'prozent' ? 'pctL' : 'edgeL');
    if (document.activeElement !== $('wert')) $('wert').value = ex.wert;
    const z = zielGroesse(m.w, m.h, aktuellesZiel(), S.cfg.maxMP), mp = (z.w * z.h / 1e6).toFixed(1);
    $('ziel-info').textContent = t(z.begrenzt ? 'zielCap' : 'zielInfo', { w: z.w, h: z.h, mp: z.begrenzt ? S.cfg.maxMP : mp });
    if (!$('dname').dataset.edit) $('dname').value = exportName(m.name, ex.format, z.w, z.h);
    $('t-del').textContent = t(delPending ? 'delSure' : 'del');
}

async function oeffne(id) {
    const r = await holeBild(id); if (!r) return;
    cur = r; $('dname').dataset.edit = '';
    if (prevUrl) URL.revokeObjectURL(prevUrl);
    prevUrl = URL.createObjectURL(r.blob); $('prev').src = prevUrl;
    zeichne();
}

async function exportiereAktuelles() {
    if (!cur) return;
    const ex = S.ex, knopf = $('b-export'); knopf.disabled = true;
    try {
        const r = await exportiere(cur.blob, { format: ex.format, qualitaet: ex.qualitaet / 100, ziel: aktuellesZiel(), maxMP: S.cfg.maxMP });
        const name = ($('dname').value || '').trim() || exportName(cur.meta.name, ex.format, r.w, r.h);
        lade(r.blob, name);
        if ($('in-bib').checked) { await nimmBild(r.blob, name, { art: 'export', von: cur.meta.id }); await ladeListe(); }
        msg(t('exported', { name: name, mb: mb(r.blob.size) }), 'ok');
    } catch (e) { msg(t('exportFail'), 'err'); }
    finally { knopf.disabled = false; }
}

async function loesche() {
    if (!cur) return;
    if (!delPending) { delPending = setTimeout(() => { delPending = 0; zeichne(); }, 4000); zeichne(); return; }
    clearTimeout(delPending); delPending = 0;
    const id = cur.meta.id; await loescheBild(id); cur = null; S.auswahl = null;
    if (prevUrl) { URL.revokeObjectURL(prevUrl); prevUrl = ''; }
    $('prev').removeAttribute('src');
    await ladeListe(); zeichne(); msg(t('deleted'), 'ok'); emit('tab', 'bib');
}

export function initBearbeiten() {
    on('open', oeffne);
    on('lang', zeichne);
    document.getElementById('seg-fmt').addEventListener('click', (ev) => { const b = ev.target.closest('[data-fmt]'); if (!b) return; S.ex.format = b.getAttribute('data-fmt'); $('dname').dataset.edit = ''; zeichne(); });
    document.getElementById('seg-size').addEventListener('click', (ev) => { const b = ev.target.closest('[data-size]'); if (!b) return; S.ex.modus = b.getAttribute('data-size'); S.ex.wert = S.ex.modus === 'prozent' ? 50 : 1600; $('dname').dataset.edit = ''; zeichne(); });
    $('q').addEventListener('input', () => { S.ex.qualitaet = +$('q').value; zeichne(); });
    $('wert').addEventListener('input', () => { const v = parseInt($('wert').value, 10); if (v > 0) { S.ex.wert = v; $('dname').dataset.edit = ''; zeichne(); } });
    $('dname').addEventListener('input', () => { $('dname').dataset.edit = '1'; });
    $('b-export').addEventListener('click', exportiereAktuelles);
    $('b-del').addEventListener('click', loesche);
}
