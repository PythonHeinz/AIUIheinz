/* tools/wikiheinz/ui/quellen.js – Reiter „Quellen“: Liste, Import einer Wikipedia-Datei mit Fortschritt, Anhalten und Fortsetzen, Löschen in Stücken. Logik in ../../../lib/wissen/import.js. */
import { $, t, S, on, esc, msg, quelleVon, ladeQuellen, zahl, zim } from './state.js';
import { neueQuelle, ausDatei, ART } from '../../../lib/wissen/quelle.js';
import { importiereBuch, speicherePdfBuch } from '../../../lib/wissen/eigene.js';
import { importiere, zeilenAus, parseZeile } from '../../../lib/wissen/import.js';

let ac = null, scharf = '';

async function* lesen(stream) {
    const r = stream.getReader();
    try { for (;;) { const { done, value } = await r.read(); if (done) return; yield value; } } finally { try { r.releaseLock(); } catch (e) { /* schon frei */ } }
}
function strom(file, zaehler) {
    let s = file.stream();
    if (zaehler) s = s.pipeThrough(new TransformStream({ transform(c, ctl) { zaehler(c.length); ctl.enqueue(c); } }));
    return /\.gz$/i.test(file.name) ? s.pipeThrough(new DecompressionStream('gzip')) : s;
}
async function pruefeDatei(file) {                              // die erste nichtleere Zeile muss ein Eintrag sein
    const s = strom(file); let ok = false;
    try { for await (const z of zeilenAus(lesen(s))) { if (!z.trim()) continue; ok = !!parseZeile(z) || /^\{.*"word"/.test(z); break; } } catch (e) { ok = false; }
    try { await s.cancel(); } catch (e) { /* schon zu */ }
    return ok;
}

export function render() {
    const box = $('quellen'); box.innerHTML = '';
    for (const q of S.quellen) {
        const d = document.createElement('div'); d.className = 'wh-src';
        const z = [t('entries', { n: zahl(q.anzahl) }), q.art === ART.EIGEN ? t('writable') : t(q.fertig ? 'complete' : 'incomplete') + ' · ' + t('readOnly')]; if (q.art === ART.BUCH) z.push(t('bookTag'));
        if (q.art === ART.IMPORT && q.domaene) z.push(t('domain') + ': ' + t('dom_' + q.domaene)); if (q.lizenz) z.push(t('license', { l: q.lizenz })); if (q.stand) z.push(t('stand', { s: q.stand }));
        d.innerHTML = '<b>' + esc(q.name) + '</b><small>' + esc(z.join(' · ')) + '</small>';
        if (q.art !== ART.EIGEN) { const r = document.createElement('div'); r.className = 'wh-row'; r.innerHTML = '<button type="button" class="pill danger" data-del="' + esc(q.id) + '"><svg class="i sm"><use href="../../lib/icons.svg#i-trash"/></svg><span></span></button>'; r.querySelector('span').textContent = t('delete'); d.appendChild(r); }
        box.appendChild(d);
    }
}
async function speicherInfo() {
    let z = '';
    try {
        const e = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null, p = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null;
        const mb = (n) => n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : Math.round(n / 1e6) + ' MB';
        if (e && e.quota) z = t('usage', { u: mb(e.usage || 0), q: mb(e.quota) }) + (p === null ? '' : ' ' + t(p ? 'persisted' : 'notPersisted'));
    } catch (e) { z = ''; }
    $('speicherinfo').textContent = z + (S.sp.info().art === 'memory' ? ' ' + t('storeMem') : '');
}

async function buchImportieren(file) {                          // Handbuch-JSON (wikiheinz-1) -> eigene Quelle; false: keine solche Datei
    let text; try { text = await file.text(); } catch (e) { return false; }
    if (!/"format"\s*:\s*"wikiheinz-1"/.test(text.slice(0, 400))) return false;
    S.laeuft = true;
    try { const r = await importiereBuch(S.sp, text, file.name); msg(t(r.ersetzt ? 'bookUpdated' : 'bookDone', { n: zahl(r.n), name: r.quelle.name }), 'ok'); }
    catch (e) { msg(t('restoreFail', { why: e.message }), 'err'); }
    S.laeuft = false; await ladeQuellen(); speicherInfo(); return true;
}
async function pdfHinzufuegen(file) {                           // PDF -> Buch mit einer Seite je Eintrag (lib/embed/pdf.js liest, lib/wissen/eigene.js speichert)
    if (S.laeuft) return;
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') { msg(t('notAPdf'), 'err'); return; }
    S.laeuft = true;
    try {
        const { liesPdf } = await import('../../../lib/embed/pdf.js');       // pdf.js wird erst jetzt geladen
        const pdf = await liesPdf(file, { id: file.name, onSeite: (o) => msg(t('pdfRead', { n: zahl(o.seite), m: zahl(o.seiten) }), 'ok') });
        const r = await speicherePdfBuch(S.sp, pdf, file.name);
        msg(r.ohneText ? t('pdfDoneScan', { name: r.quelle.name, n: zahl(r.n), s: zahl(r.ohneText) }) : t('pdfDone', { name: r.quelle.name, n: zahl(r.n) }), 'ok');
    } catch (e) { msg(t('pdfFail', { why: e.message || String(e) }), 'err'); }
    S.laeuft = false; await ladeQuellen(); speicherInfo();
}
async function importieren(file) {
    if (S.laeuft) return;
    if (/\.json$/i.test(file.name) && await buchImportieren(file)) return;
    const meta = ausDatei(file.name) || { id: file.name.replace(/\.(jsonl|json|txt)(\.gz)?$/i, '').replace(/\.gz$/i, ''), name: file.name, art: ART.IMPORT };
    let q = quelleVon(neueQuelle(meta).id);
    if (q && q.fertig) { msg(t('exists'), 'err'); return; }
    if (!(await pruefeDatei(file))) { msg(t('notAFile'), 'err'); return; }
    q = q || neueQuelle(meta);
    S.laeuft = true; ac = new AbortController(); $('b-stop').hidden = false; $('prog').hidden = false; $('impinfo').textContent = '';
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* kein Schutz möglich */ }
    let bytes = 0, letzte = 0;
    try {
        const r = await importiere({ chunks: lesen(strom(file, (n) => { bytes += n; })), speicher: S.sp, quelle: q, signal: ac.signal,
            onProgress: (p) => { $('progbar').style.width = Math.min(99, Math.round(bytes / Math.max(1, file.size) * 100)) + '%'; $('impinfo').textContent = t('reading', { n: zahl(p.gespeichert) });
                if (Date.now() - letzte > 800) { letzte = Date.now(); ladeQuellen(); } } });
        msg(r.abgebrochen ? t('impStopped', { n: zahl(r.gespeichert) }) : t('impDone', { n: zahl(r.gespeichert) }), r.abgebrochen ? 'warn' : 'ok');
        if (!r.abgebrochen) $('progbar').style.width = '100%';
    } catch (e) { msg(t('impFail', { why: e && e.message || e }), 'err'); }
    S.laeuft = false; ac = null; $('b-stop').hidden = true; $('impinfo').textContent = '';
    setTimeout(() => { if (!S.laeuft) $('prog').hidden = true; }, 1500);
    await ladeQuellen(); speicherInfo();
}
async function loeschen(id) {
    const q = quelleVon(id); if (!q || S.laeuft) return;
    if (scharf !== id) { scharf = id; setTimeout(() => { scharf = ''; }, 4000); msg(t('confirmDel', { n: q.name }), 'warn'); return; }
    scharf = ''; S.laeuft = true;
    try { await S.sp.quelleLoeschen(id, (n, m) => msg(t('deleting', { n: zahl(n), m: zahl(m) }), '')); msg(t('delDone'), 'ok'); } catch (e) { msg(String(e && e.message || e), 'err'); }
    S.laeuft = false; await ladeQuellen(); speicherInfo();
}

export async function renderZim() {
    const st = await zim.status(true), el = $('zimstat');
    el.textContent = st.available ? t('zimOn', { f: st.datei, n: zahl(st.eintraege) }) : t(st.error === 'zstd' ? 'zimZstd' : st.error === 'offline' ? 'zimOffline' : st.error === 'none' ? 'zimNone' : 'zimBad', { x: st.text || '' });
}

export function initQuellen() {
    on('tabwechsel', (name) => { if (name === 'quellen') renderZim(); });
    on('lang', renderZim); renderZim();
    $('f-buch').addEventListener('change', async (ev) => { const f = ev.target.files[0]; ev.target.value = ''; if (!f || S.laeuft) return; if (!(await buchImportieren(f))) msg(t('notABook'), 'err'); });
    $('f-pdf').addEventListener('change', async (ev) => { const f = ev.target.files[0]; ev.target.value = ''; if (f) await pdfHinzufuegen(f); });
    $('f-import').addEventListener('change', (ev) => { const f = ev.target.files[0]; ev.target.value = ''; if (f) importieren(f); });
    $('b-stop').addEventListener('click', () => { if (ac) ac.abort(); });
    $('quellen').addEventListener('click', (ev) => { const b = ev.target.closest('[data-del]'); if (b) loeschen(b.dataset.del); });
    on('quellen', render); on('lang', () => { render(); speicherInfo(); });
    render(); speicherInfo();
}
