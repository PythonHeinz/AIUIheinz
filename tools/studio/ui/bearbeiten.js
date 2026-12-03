/* tools/studio/ui/bearbeiten.js – Blatt „Export“: Format, Qualität, Größe, Dateiname. Zeichnet das Dokument (Zuschnitt + Objekte) in voller Auflösung des Originals (../mod/bildio.js exportiereDokument). */
import { $ } from './base.js';
import { S, t, on, emit, msg } from './state.js';
import { loescheBild } from '../mod/db.js';
import { exportiereDokument } from '../mod/bildio.js';
import { zielGroesse, exportName, mb, speicherMB } from '../mod/formate.js';
import { nimmBild, ladeListe } from './bibliothek.js';
import { E, schliesse, vergiss } from './buehne.js';
import { oeffneBlatt } from './dock.js';
import { liesMeta, metaJson, metaCsv } from '../mod/meta.js';
import { Heinz } from './base.js';

let delPending = 0;
function lade(blob, name) {
    const u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 30000);
}
const aktuellesZiel = () => ({ modus: S.ex.modus, wert: S.ex.wert });

export function zeichneExport() {
    const ex = S.ex;
    $('t-del').textContent = t(delPending ? 'delSure' : 'delImg');
    if (!E.dok) { $('bea-info').textContent = t('exportNone'); return; }
    const m = E.bild.meta, c = E.dok.crop;
    $('bea-info').textContent = t('beaInfo', { name: m.name, fmt: (m.format || '?').toUpperCase(), w: m.w, h: m.h, mb: mb(m.bytes) }) + ' · ' + t('beaMem', { mb: speicherMB(m.w, m.h) }) + (c.w < E.dok.w || c.h < E.dok.h ? ' · ' + t('cropped', { w: Math.round(c.w), h: Math.round(c.h) }) : '');
    document.querySelectorAll('#seg-fmt [data-fmt]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-fmt') === ex.format));
    document.querySelectorAll('#seg-size [data-size]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-size') === ex.modus));
    $('row-q').hidden = ex.format === 'png'; $('q').value = ex.qualitaet; $('q-wert').textContent = ex.qualitaet + ' %';
    $('row-wert').hidden = ex.modus === 'original'; $('l-wert').textContent = t(ex.modus === 'prozent' ? 'pctL' : 'edgeL');
    if (document.activeElement !== $('wert')) $('wert').value = ex.wert;
    const z = zielGroesse(Math.round(c.w), Math.round(c.h), aktuellesZiel(), S.cfg.maxMP), mp = (z.w * z.h / 1e6).toFixed(1);
    $('ziel-info').textContent = t(z.begrenzt ? 'zielCap' : 'zielInfo', { w: z.w, h: z.h, mp: z.begrenzt ? S.cfg.maxMP : mp });
    if (!$('dname').dataset.edit) $('dname').value = exportName(m.name, ex.format, z.w, z.h);
}

async function exportiereAktuelles() {
    if (!E.dok) return msg(t('exportNone'), 'warn');
    const ex = S.ex, knopf = $('b-export'); knopf.disabled = true;
    const dok = JSON.parse(JSON.stringify(E.dok)); dok.crop = { x: Math.round(dok.crop.x), y: Math.round(dok.crop.y), w: Math.round(dok.crop.w), h: Math.round(dok.crop.h) };
    try {
        const r = await exportiereDokument(E.bild.blob, dok, { format: ex.format, qualitaet: ex.qualitaet / 100, ziel: aktuellesZiel(), maxMP: S.cfg.maxMP });
        const name = ($('dname').value || '').trim() || exportName(E.bild.meta.name, ex.format, r.w, r.h);
        lade(r.blob, name);
        if ($('in-bib').checked) { await nimmBild(r.blob, name, { art: 'export', von: E.bild.meta.id }); await ladeListe(); }
        msg(t('exported', { name: name, mb: mb(r.blob.size) }), 'ok');
    } catch (e) { msg(t('exportFail'), 'err'); }
    finally { knopf.disabled = false; }
}

async function loesche() {
    if (!E.bild) return;
    if (!delPending) { delPending = setTimeout(() => { delPending = 0; zeichneExport(); }, 4000); zeichneExport(); return; }
    clearTimeout(delPending); delPending = 0;
    const id = E.bild.meta.id; await loescheBild(id); await vergiss(id); schliesse(); S.auswahl = null;
    await ladeListe(); msg(t('deleted'), 'ok'); oeffneBlatt('lib');
}

let meta = null;
async function zeigeMeta() {
    if (!E.bild) return;
    const b = new Uint8Array(await E.bild.blob.slice(0, 512 * 1024).arrayBuffer()); meta = liesMeta(b);
    const z = [], f = (id) => meta.felder.find((x) => x.id === id);
    meta.felder.forEach((x) => z.push([t('mf_' + x.id), x.wert]));
    z.push([t('metaProfile'), meta.profil || t('metaUnknown')]);
    $('meta-table').innerHTML = (meta.felder.length ? '' : '<div class="help">' + Heinz.esc(t('metaNone')) + '</div>') + '<table class="st-tbl">' + z.map((r) => '<tr><td>' + Heinz.esc(r[0]) + '</td><td>' + Heinz.esc(String(r[1])) + '</td></tr>').join('') + '</table>';
    const g = $('meta-gps'); g.hidden = !meta.ort; if (meta.ort) g.textContent = t('metaGps', { lat: meta.ort.lat, lon: meta.ort.lon });
    $('meta-out').hidden = false; void f;
}
export function initBearbeiten() {
    $('b-meta').addEventListener('click', zeigeMeta);
    $('meta-out').addEventListener('click', (ev) => { const b = ev.target.closest('[data-mx]'); if (!b || !meta || !E.bild) return; const n = E.bild.meta.name; if (b.dataset.mx === 'json') lade(new Blob([metaJson(meta, n)], { type: 'application/json' }), n.replace(/\.[^.]+$/, '') + '_meta.json'); else lade(new Blob(['\ufeff' + metaCsv(meta, n)], { type: 'text/csv;charset=utf-8' }), n.replace(/\.[^.]+$/, '') + '_meta.csv'); });
    on('blatt', (n) => { if (n === 'exp') { meta = null; $('meta-out').hidden = true; } });
    on('blatt', (n) => { if (n === 'exp') { $('dname').dataset.edit = ''; zeichneExport(); } });
    on('lang', zeichneExport); on('cfg', zeichneExport);
    $('seg-fmt').addEventListener('click', (ev) => { const b = ev.target.closest('[data-fmt]'); if (!b) return; S.ex.format = b.getAttribute('data-fmt'); $('dname').dataset.edit = ''; zeichneExport(); });
    $('seg-size').addEventListener('click', (ev) => { const b = ev.target.closest('[data-size]'); if (!b) return; S.ex.modus = b.getAttribute('data-size'); S.ex.wert = S.ex.modus === 'prozent' ? 50 : 1600; $('dname').dataset.edit = ''; zeichneExport(); });
    $('q').addEventListener('input', () => { S.ex.qualitaet = +$('q').value; zeichneExport(); });
    $('wert').addEventListener('input', () => { const v = parseInt($('wert').value, 10); if (v > 0) { S.ex.wert = v; $('dname').dataset.edit = ''; zeichneExport(); } });
    $('dname').addEventListener('input', () => { $('dname').dataset.edit = '1'; });
    $('b-export').addEventListener('click', exportiereAktuelles);
    $('b-del').addEventListener('click', loesche);
}
