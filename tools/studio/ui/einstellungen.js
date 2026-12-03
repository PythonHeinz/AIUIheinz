/* tools/studio/ui/einstellungen.js – Reiter „Einstellungen“: Grenzen, Speicher, Formatprobe. Die Probe liest Dateien nur und speichert nichts. */
import { Heinz, $ } from './base.js';
import { S, t, on, emit, msg, speichereEinstellungen } from './state.js';
import { groesse, loescheAlles, dbInfo } from '../mod/db.js';
import { dekodiere, exportProbe } from '../mod/bildio.js';
import { erkenneFormat, mb } from '../mod/formate.js';
import { ladeListe } from './bibliothek.js';

let wipePending = 0;

async function speicherInfo() {
    const g = await groesse();
    let txt = dbInfo().mode === 'memory' ? t('stoMem') : t('stoInfo', { n: g.anzahl, mb: mb(g.bytes) });
    try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); txt += ' ' + t('stoQuota', { u: mb(e.usage), q: Math.round((e.quota || 0) / 1048576) }); } } catch (e) { /* ohne Angabe */ }
    $('sto-info').textContent = txt;
    $('t-wipe').textContent = wipePending ? t('wipeSure', { n: g.anzahl }) : t('wipe');
}
export const zeichneEinstellungen = () => { $('maxmp').value = S.cfg.maxMP; $('cap').value = S.cfg.kostenGrenzeUsd; speicherInfo(); };

async function probeDateien(files) {
    const tb = $('probe-tbl'); tb.innerHTML = '<tr><th>' + Heinz.esc(t('pFile')) + '</th><th>' + Heinz.esc(t('pFmt')) + '</th><th>' + Heinz.esc(t('pRead')) + '</th><th>' + Heinz.esc(t('pSize')) + '</th></tr>';
    for (const f of Array.from(files)) {
        const f0 = erkenneFormat(new Uint8Array(await f.slice(0, 600).arrayBuffer()));
        let ok = false, maße = '';
        try { const d = await dekodiere(f); ok = true; maße = d.w + ' × ' + d.h; d.schliessen(); } catch (e) { ok = false; }
        tb.insertAdjacentHTML('beforeend', '<tr><td>' + Heinz.esc(f.name) + '</td><td>' + Heinz.esc(f0.label) + '</td><td class="' + (ok ? 'ok' : 'no') + '">' + Heinz.esc(t(ok ? 'pYes' : 'pNo')) + '</td><td>' + Heinz.esc(maße + ' · ' + mb(f.size) + ' MB') + '</td></tr>');
    }
}
async function exportProbeAnzeigen() {
    const r = await exportProbe(), j = (v) => t(v ? 'expYes' : 'expNo');
    $('exp-probe').textContent = t('expProbe', { jpeg: j(r.jpeg), png: j(r.png), webp: j(r.webp), avif: j(r.avif) });
}

export function initEinstellungen() {
    const zahl = (el, min, max) => { const v = parseFloat(el.value); return isFinite(v) && v >= min && v <= max ? v : null; };
    $('maxmp').addEventListener('change', () => { const v = zahl($('maxmp'), 1, 200); if (v !== null) { S.cfg.maxMP = Math.round(v); speichereEinstellungen(); } zeichneEinstellungen(); emit('cfg'); });
    $('cap').addEventListener('change', () => { const v = zahl($('cap'), 0, 100000); if (v !== null) { S.cfg.kostenGrenzeUsd = v; speichereEinstellungen(); } zeichneEinstellungen(); });
    $('b-persist').addEventListener('click', async () => {
        if (!(navigator.storage && navigator.storage.persist)) return msg(t('persistNa'), 'warn');
        const ok = await navigator.storage.persist(); msg(t(ok ? 'persistOk' : 'persistNo'), ok ? 'ok' : 'warn');
    });
    $('b-wipe').addEventListener('click', async () => {
        if (!wipePending) { wipePending = setTimeout(() => { wipePending = 0; speicherInfo(); }, 4000); speicherInfo(); return; }
        clearTimeout(wipePending); wipePending = 0; await loescheAlles(); S.auswahl = null; await ladeListe(); await speicherInfo(); msg(t('wiped'), 'ok'); emit('geleert');
    });
    $('f-probe').addEventListener('change', (ev) => { const f = ev.target.files; probeDateien(f).finally(() => { ev.target.value = ''; }); });
    on('lang', () => { zeichneEinstellungen(); exportProbeAnzeigen(); });
    exportProbeAnzeigen();
}
