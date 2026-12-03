/* tools/studio/ui/bibliothek.js – Reiter „Bibliothek“: Import (Galerie, Kamera, Chat-Speicher lesend), Raster. Logik in ../mod/. */
import { Heinz, HeinzMedien, $ } from './base.js';
import { S, t, on, emit, msg } from './state.js';
import { speichereBild, listeMeta, dbInfo, groesse } from '../mod/db.js';
import { vorschau } from '../mod/bildio.js';
import { erkenneFormat, mb } from '../mod/formate.js';

const urls = new Map();   // id -> Object-URL des Vorschaubildes (wird beim Neuzeichnen freigegeben)
let chatKopiert = new Set();

export async function ladeListe() { S.liste = await listeMeta(); emit('liste'); }

// Ein Bild zur Zeit: lesen, Format prüfen, Vorschau, speichern. Das Original (die Bytes der Datei) bleibt unverändert.
export async function nimmBild(blob, name, herkunft) {
    const kopf = new Uint8Array(await blob.slice(0, 600).arrayBuffer()), f = erkenneFormat(kopf);
    let v;
    try { v = await vorschau(blob, 256); } catch (e) { const err = new Error(f.id === 'unbekannt' ? 'read' : 'format'); err.format = f; throw err; }
    return speichereBild(blob, { name: name, mime: blob.type || f.mime, format: f.id, w: v.w, h: v.h, thumb: v.thumb, herkunft: herkunft || { art: 'import' } });
}

export async function importiere(dateien) {
    const l = Array.from(dateien || []); if (!l.length) return;
    let ok = 0; const warum = [];
    for (let i = 0; i < l.length; i++) {
        msg(t('importing', { i: i + 1, n: l.length }));
        try { await nimmBild(l[i], l[i].name || 'photo', { art: 'import' }); ok++; }
        catch (e) { warum.push(e.message === 'format' ? t('skipFormat', { f: e.format.label, file: l[i].name }) : t('skipRead', { file: l[i].name })); }
    }
    await ladeListe();
    msg(warum.length ? t('importedSkip', { n: ok, s: warum.length, why: warum.join('; ') }) : t('imported', { n: ok }), warum.length ? 'warn' : 'ok');
}

function zeichneListe() {
    urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear();
    const g = $('grid');
    g.innerHTML = S.liste.map((m) => {
        const u = m.thumb ? (urls.set(m.id, URL.createObjectURL(m.thumb)), urls.get(m.id)) : '';
        return '<button type="button" class="st-th' + (m.id === S.auswahl ? ' on' : '') + '" data-id="' + Heinz.esc(m.id) + '" aria-label="' + Heinz.esc(m.name) + '"><img alt="" src="' + u + '"><span class="st-tag">' + Heinz.esc((m.herkunft && m.herkunft.ki ? t('kiBadge') + ' · ' : '') + (m.format || '').toUpperCase()) + '</span></button>';
    }).join('');
    groesse().then((s) => {
        $('bib-info').textContent = s.anzahl ? t('bibInfo', { n: s.anzahl, mb: mb(s.bytes) }) : t('bibEmpty');
    });
    const w = $('mem-warn'); w.hidden = dbInfo().mode !== 'memory'; w.textContent = t('memOnly');
}

async function zeigeChat() {
    const p = $('chat-panel'); p.hidden = !p.hidden;
    if (p.hidden) return;
    const grid = $('chat-grid'); grid.innerHTML = ''; $('chat-info').textContent = '';
    let alle = [];
    try { alle = (await HeinzMedien.liste()).sort((a, b) => b.ts - a.ts); } catch (e) { alle = []; }
    if (!alle.length) { $('chat-info').textContent = t('chatNone'); return; }
    const teil = alle.slice(0, 60);
    $('chat-info').textContent = t('chatInfo', { n: alle.length, m: teil.length });
    for (const m of teil) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'st-th' + (chatKopiert.has(m.id) ? ' got' : ''); b.setAttribute('data-cid', m.id);
        const im = document.createElement('img'); im.alt = ''; b.appendChild(im);
        if (m.ki) { const s = document.createElement('span'); s.className = 'st-tag'; s.textContent = t('chatTag'); b.appendChild(s); }
        grid.appendChild(b);
        HeinzMedien.url(m.id).then((u) => { if (u) im.src = u; });
    }
}

async function kopiereChat(id, knopf) {
    if (chatKopiert.has(id)) return;
    const r = await HeinzMedien.holen(id); if (!r) return;
    try {
        await nimmBild(r.blob, t('fromChatName', { id: id }), { art: 'chat', id: id, ki: r.ki === true });
        chatKopiert.add(id); knopf.classList.add('got'); await ladeListe(); msg(t('chatCopied'), 'ok');
    } catch (e) { msg(t('skipRead', { file: id }), 'warn'); }
}

export const importiereDateien = importiere;

export function initBibliothek() {
    $('f-import').addEventListener('change', (ev) => { const f = ev.target.files; importiere(f).finally(() => { ev.target.value = ''; }); });
    $('f-camera').addEventListener('change', (ev) => { const f = ev.target.files; importiere(f).finally(() => { ev.target.value = ''; }); });
    $('b-chat').addEventListener('click', zeigeChat);
    $('chat-grid').addEventListener('click', (ev) => { const b = ev.target.closest('[data-cid]'); if (b) kopiereChat(b.getAttribute('data-cid'), b); });
    $('grid').addEventListener('click', (ev) => { const b = ev.target.closest('[data-id]'); if (b) { S.auswahl = b.getAttribute('data-id'); zeichneListe(); emit('open', S.auswahl); } });
    on('liste', zeichneListe);
}
