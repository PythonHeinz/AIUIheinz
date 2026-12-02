/* tools/wikiheinz/ui/serverimport.js – Reiter „Quellen“: Import auf dem Server (wissenserver.py). Der Server liest eine Datei aus data/wiki und baut die Datenbank im Hintergrund;
 * diese Seite zeigt nur Dateiliste, Fortschritt und Anhalten und darf jederzeit geschlossen werden (beim Öffnen wird ein laufender Import wiedergefunden). */
import { $, t, S, on, esc, msg, quelleVon, ladeQuellen, zahl } from './state.js';
import { neueQuelle, ausDatei, ART, DOMAENEN } from '../../../lib/wissen/quelle.js';

let timer = null, zuletztLief = false;

const beschr = {};                  // Dateiname -> Beschreibung neben der Datei (<Datei>.meta von wikiholen.py) und die im Fenster gewählte Domäne
const meta = (name) => neueQuelle({ ...(ausDatei(name) || { id: name.replace(/\.(jsonl|json|txt)(\.gz)?$/i, ''), name, art: ART.IMPORT }), ...(beschr[name] || {}) });
const idVon = (name) => neueQuelle(ausDatei(name) || { id: name.replace(/\.(jsonl|json|txt)(\.gz)?$/i, ''), name, art: ART.IMPORT }).id;

function zeige(st) {
    const panel = $('srv-panel'), imp0 = $('imp-panel'); if (!st) { panel.hidden = true; imp0.hidden = false; return; }
    imp0.hidden = !S.laeuft;                        // der Import im Browser ist der Rückfall ohne Server; er bleibt nur sichtbar, solange einer läuft
    panel.hidden = false;
    const imp = st.import, laeuft = !!(imp && imp.laeuft);
    const box = $('srv-files'); box.innerHTML = '';
    if (!st.dateien.length) box.innerHTML = '<div class="help">' + esc(t('srvNoFiles')) + '</div>';
    for (const d of st.dateien) {
        beschr[d.name] = { ...(d.meta || {}), ...(beschr[d.name] && beschr[d.name].domaene ? { domaene: beschr[d.name].domaene } : {}) };
        const q = quelleVon(idVon(d.name)), fertig = !!(q && q.fertig), teil = q && !q.fertig && q.gelesen;
        const row = document.createElement('div'); row.className = 'wh-src';
        row.innerHTML = '<b>' + esc(d.name) + '</b><small>' + esc(t('srvSize', { m: zahl(Math.round(d.size / 1e6)) }) + (fertig ? ' · ' + t('complete') : teil ? ' · ' + t('incomplete') : '')) + '</small>'
            + (fertig ? '' : '<label class="fld wh-dom"><span>' + esc(t('domain')) + '</span><select class="sel" data-dom="' + esc(d.name) + '">' + DOMAENEN.map(x => '<option value="' + x + '"' + (meta(d.name).domaene === x ? ' selected' : '') + '>' + esc(t('dom_' + x)) + '</option>').join('') + '</select></label>'
            + '<div class="wh-row"><button type="button" class="pill acc" data-srv="' + esc(d.name) + '"' + (laeuft ? ' disabled' : '') + '><svg class="i sm"><use href="../../lib/icons.svg#i-doc"/></svg><span>' + esc(t('srvImport')) + '</span></button></div>');
        box.appendChild(row);
    }
    $('srv-stop').hidden = !laeuft; $('srv-prog').hidden = !(laeuft || (imp && imp.size && Date.now() - zuletztFertig < 2500));
    if (imp) {
        const p = imp.size ? Math.min(99, Math.round(imp.bytes / imp.size * 100)) : 0;
        $('srv-bar').style.width = (imp.fertig ? 100 : p) + '%';
        $('srv-info').textContent = laeuft ? t('srvRun', { n: zahl(imp.gespeichert), p }) : imp.fehler ? t('srvFail', { why: imp.fehler }) : '';
    } else $('srv-info').textContent = '';
}
let zuletztFertig = 0;

export async function aktualisiere() {
    const st = S.sp.serverStatus ? await S.sp.serverStatus() : null;
    if (!st) { zeige(null); return; }
    const imp = st.import;
    if (zuletztLief && imp && !imp.laeuft) {          // eben fertig geworden oder angehalten
        zuletztLief = false; zuletztFertig = Date.now();
        await ladeQuellen();
        msg(imp.fehler ? t('srvFail', { why: imp.fehler }) : imp.abgebrochen ? t('srvStopped', { n: zahl(imp.gespeichert) }) : t('srvDone', { n: zahl(imp.gespeichert) }), imp.fehler ? 'err' : imp.abgebrochen ? 'warn' : 'ok');
    }
    if (imp && imp.laeuft) { zuletztLief = true; if (!timer) timer = setInterval(aktualisiere, 1500); }
    else if (timer) { clearInterval(timer); timer = null; }
    zeige(st);
}

async function starten(name) {
    const q = quelleVon(idVon(name));
    if (q && q.fertig) { msg(t('srvExists'), 'err'); return; }
    const r = await S.sp.serverImport(name, meta(name));
    if (!r.ok) { msg(r.status === 409 ? (/exists/.test(r.fehler) ? t('srvExists') : t('srvBusy')) : t('srvFail', { why: r.fehler || r.status }), 'err'); return; }
    msg(t('srvStart'), 'ok'); zuletztLief = true; await aktualisiere();
}

export function initServerImport() {
    if (!S.sp.server) return;
    $('srv-files').addEventListener('change', (ev) => { const sel = ev.target.closest('[data-dom]'); if (sel) beschr[sel.dataset.dom] = { ...(beschr[sel.dataset.dom] || {}), domaene: sel.value }; });
    $('srv-files').addEventListener('click', (ev) => { const b = ev.target.closest('[data-srv]'); if (b && !b.disabled) starten(b.dataset.srv); });
    $('srv-stop').addEventListener('click', async () => { await S.sp.serverStopp(); aktualisiere(); });
    on('tabwechsel', (name) => { if (name === 'quellen') aktualisiere(); });
    on('quellen', () => { if (!$('srv-panel').hidden) aktualisiere(); });
    aktualisiere();
}
