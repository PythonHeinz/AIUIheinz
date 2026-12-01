/* tools/docheinz/ui/main.js – Einstieg von docHeinz: Bibliothek (Hinzufügen, Liste, Suche, Sortierung, Löschen) und Start der Leseansicht. Formatarbeit machen die Module in ../mod/. */
import { Heinz, HeinzStore, $, entwurfLesen, entwurfWaechter } from './base.js';
import { D } from './i18n.js';
import { openDb, storage, persist } from '../mod/db.js';
import { withServer } from '../mod/dictserver.js';
import { formatOf, openSource, describe, BuchFehler } from '../mod/buch.js';
import { makeRecord, signature, filterSort, percent, initial, parseTags, allTags, hasTag } from '../mod/bibliothek.js';
import { Clock, addSecs } from '../mod/statistik.js';
import { initStat, setStatOpen, resume as renderResume, renderStat } from './statistik.js';
import { isReading } from './vorlesen.js';
import { collect, markTags } from '../mod/sammlung.js';
import { initNotes, setNotesOpen, renderNotes } from './notizen.js';
import { initTags, setTagsOpen } from './schlagwort.js';
import { suggestions, tagStats } from '../mod/schlagwort.js';
import { buildLookUi } from './satz.js';
import { clean as cleanLook, full as fullLook, DEFAULTS as LOOK_DEFAULTS } from '../mod/satz.js';
import { findCover } from '../mod/cover.js';
import { inkMap, textAxis, gutterAt, rotated, cropped, skewAngle, leveled, binarized, mainColumns, dewarped } from './seite.js';
import { scaleCover, photoToPage, enhanceForOcr } from './bild.js';
import { imagesToPdf, readPhotoPages } from '../mod/bilder-pdf.js';
import { openCamera, cameraSupported } from './kamera.js';
import { isFont, DEFAULT_FONT } from '../mod/schriften.js';
import { exportBook, FORMATS } from '../mod/exportieren.js';
import { LANGS, makeRecognizer } from '../mod/ocr.js';
import { searchBook, rankBooks, MIN_QUERY } from '../mod/volltext.js';
import { bookChapters } from './volltext.js';
import { cloudState, cloudModels, transcribe } from './cloud.js';
import { COLORS } from '../mod/markierung.js';
import { initDict, setDictOpen } from './woerterbuch.js';
import { buildAiChips } from './auswahl.js';
import { wikiOn, setWikiOn, wikiAllowed } from './wikipedia.js';
import { openReader, close as closeReader, applyTheme, applySize, applyBtns, relabel, THEMES } from './leser.js';

const K = (n) => 'heinz_docheinz_' + n;
const MAX_MB = 150;
const t = (k, v) => Heinz.t(D, k, v);
const state = { view: 'lib', db: null, books: [], q: '', sort: 'recent', ocrAsk: '', cloudAsk: '', photoAsk: '', addTo: '', ocrLang: '', ocrJob: null, size: 19, theme: 'auto', font: 'serif', btns: false, full: false, gap: false, look: {}, bookLook: {}, profiles: [], confirm: '', msgs: [], exp: '', expFmt: 'epub', expNotes: false, tag: '', tagEdit: '', log: {} };
const coverUrls = [];
const SORTS = ['recent', 'title', 'author', 'added', 'progress'];
const mb = (n) => (n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n >= 1e6 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB');

function msg(lines, kind) {
    const el = $('msg');
    el.textContent = [].concat(lines).join('\n');
    el.className = 'notice dh-msg' + (kind ? ' ' + kind : '');
    el.hidden = false;
    clearTimeout(msg.t);
    msg.t = setTimeout(() => { el.hidden = true; }, kind === 'ok' ? 9000 : 60000);
    el.onclick = () => { el.hidden = true; };
}

function applyI18n() {
    document.documentElement.lang = Heinz.lang;
    document.querySelectorAll('[data-i]').forEach(e => { e.textContent = t(e.getAttribute('data-i')); });
    document.querySelectorAll('[data-ph]').forEach(e => { e.placeholder = t(e.getAttribute('data-ph')); });
    document.querySelectorAll('[data-i-label]').forEach(e => { const s = t(e.getAttribute('data-i-label')); e.setAttribute('aria-label', s); e.title = s; });
    document.title = 'AIUIheinz · ' + t('title');
    const sel = $('sort');
    sel.textContent = '';
    SORTS.forEach(s => { const o = document.createElement('option'); o.value = s; o.textContent = t('so_' + s); sel.appendChild(o); });
    sel.value = state.sort;
    relabel(t, Heinz.lang);
    render();
    storeLine();
}

// ---------- Liste ----------
function bookRow(b) {
    const row = document.createElement('div');
    row.className = 'row dh-book';
    row.dataset.id = b.id;
    if (state.confirm === b.id) {
        row.classList.add('ask');
        const q = document.createElement('span');
        q.className = 'dh-ask';
        q.textContent = t('delAsk', { t: b.title });
        const no = document.createElement('button'); no.type = 'button'; no.className = 'pill'; no.textContent = t('delNo'); no.dataset.act = 'no';
        const yes = document.createElement('button'); yes.type = 'button'; yes.className = 'pill danger'; yes.textContent = t('delYes'); yes.dataset.act = 'yes';
        row.append(q, no, yes);
        return row;
    }
    if (state.tagEdit === b.id) return tagRow(b, row);
    if (state.exp === b.id) return exportRow(b, row);
    if (state.ocrAsk === b.id) return ocrRow(b, row);
    if (state.photoAsk === b.id) return photoRow(b, row);
    const open = document.createElement('button');
    open.type = 'button'; open.className = 'dh-open'; open.dataset.act = 'open';
    const cover = document.createElement('span');
    cover.className = 'tile dh-cover'; cover.textContent = initial(b.title);
    if (b.cover instanceof Blob) {
        const img = document.createElement('img');
        img.alt = ''; img.decoding = 'async';
        const u = URL.createObjectURL(b.cover);
        coverUrls.push(u);
        img.src = u;
        cover.textContent = ''; cover.classList.add('has');
        cover.appendChild(img);
    }
    const tx = document.createElement('span'); tx.className = 'dh-tx';
    const ti = document.createElement('b'); ti.textContent = b.title;
    const au = document.createElement('small'); au.className = 'dh-meta';
    const mt = document.createElement('span'); mt.textContent = [b.author, t('fmt_' + b.format), mb(b.size)].filter(Boolean).join(' · ');
    const p = percent(b, b.ch, b.frac);
    const pr = document.createElement('span'); pr.className = 'dh-pct';
    const job = state.ocrJob && state.ocrJob.id === b.id ? state.ocrJob : null;
    const need = b.ocrTotal && (b.ocr || []).length < b.ocrTotal;
    pr.textContent = job ? t('o_run', { i: job.i, n: b.ocrTotal }) : need ? t('o_part', { i: (b.ocr || []).length, n: b.ocrTotal }) : b.done || p >= 99 ? t('done') : (p > 0 || b.lastRead ? t('pct', { n: p }) : t('unread'));
    au.append(mt, pr);
    tx.append(ti, au);
    if ((b.tags || []).length) { const tg = document.createElement('small'); tg.className = 'dh-tags'; tg.textContent = b.tags.map(x => '#' + x).join(' '); tx.appendChild(tg); }
    if (b.done || p > 0) { const bar = document.createElement('span'); bar.className = 'dh-bar'; const fill = document.createElement('i'); fill.style.width = (b.done ? 100 : p) + '%'; bar.appendChild(fill); tx.appendChild(bar); }   // kein leerer Balken bei 0 %
    open.append(cover, tx);
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'ibtn dh-del'; del.dataset.act = 'del'; del.setAttribute('aria-label', t('del') + ': ' + b.title); del.title = t('del');
    del.innerHTML = '<svg class="i"><use href="../../lib/icons.svg#i-trash"/></svg>';
    const ex = document.createElement('button');
    ex.type = 'button'; ex.className = 'ibtn dh-exp'; ex.dataset.act = 'exp'; ex.setAttribute('aria-label', t('x_export') + ': ' + b.title); ex.title = t('x_export');
    ex.innerHTML = '<svg class="i"><use href="../../lib/icons.svg#i-download"/></svg>';
    const extra = [];
    if (need || job) {
        const oc = document.createElement('button');
        oc.type = 'button'; oc.className = 'pill acc dh-ocr'; oc.dataset.act = job ? 'ocrstop' : 'ocr'; oc.textContent = job ? '■' : 'OCR';
        oc.setAttribute('aria-label', (job ? t('o_stop') : t('o_start')) + ': ' + b.title); oc.title = job ? t('o_stop') : t('o_start');
        extra.push(oc);
    }
    if (b.photo && !job) {
        const pa = document.createElement('button');
        pa.type = 'button'; pa.className = 'pill dh-ocr'; pa.dataset.act = 'padd'; pa.textContent = '+ ' + t('p_page');
        pa.setAttribute('aria-label', t('p_addTitle', { t: b.title })); pa.title = t('p_addTitle', { t: b.title });
        extra.push(pa);
    }
    const tb = document.createElement('button');
    tb.type = 'button'; tb.className = 'ibtn dh-tgbtn'; tb.dataset.act = 'tg'; tb.textContent = '#'; tb.setAttribute('aria-label', t('tg_title', { t: b.title })); tb.title = t('tg_btn');
    row.append(open, ...extra, tb, ex, del);
    return row;
}

// ---------- Schlagwörter (wirken zugleich als Sammlungen) ----------
function tagRow(b, row) {
    row.classList.add('exp', 'tg');
    const h = document.createElement('div'); h.className = 'dh-xh'; h.textContent = t('tg_title', { t: b.title });
    const inp = document.createElement('input'); inp.id = 'tg-in'; inp.className = 'inp'; inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false;
    inp.placeholder = t('tg_ph'); inp.value = (b.tags || []).join(', ');
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveTags(b.id, inp.value); });
    row.append(h, inp);
    const used = suggestions(state.books, state.registry).filter(x => !hasTag(b, x)).slice(0, 12).map(x => ({ tag: x }));
    if (used.length) {
        const lab = document.createElement('small'); lab.className = 'help'; lab.textContent = t('tg_sugg');
        const box = document.createElement('div'); box.className = 'dh-chips';
        used.forEach(x => { const c = document.createElement('button'); c.type = 'button'; c.className = 'pill'; c.dataset.act = 'tgadd'; c.dataset.tag = x.tag; c.textContent = '#' + x.tag; box.appendChild(c); });
        const more = document.createElement('button'); more.type = 'button'; more.className = 'pill'; more.dataset.act = 'tgman'; more.textContent = t('tm_all'); box.appendChild(more);
        row.append(lab, box);
    }
    const hp = document.createElement('small'); hp.className = 'help'; hp.textContent = t('tg_help'); row.appendChild(hp);
    const bt = document.createElement('div'); bt.className = 'dh-xb';
    const no = document.createElement('button'); no.type = 'button'; no.className = 'pill'; no.dataset.act = 'tgno'; no.textContent = t('delNo');
    const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'pill acc'; ok.dataset.act = 'tgok'; ok.textContent = t('tg_ok');
    bt.append(no, ok); row.appendChild(bt);
    return row;
}
async function saveTags(id, text) {
    const rec = state.books.find(b => b.id === id); if (!rec) return;
    rec.tags = parseTags(text);
    try { await state.db.update(id, { tags: rec.tags }); } catch { msg(t('e_open'), 'err'); }
    if (state.tag && !allTags(state.books).some(x => x.tag.toLowerCase() === state.tag.toLowerCase())) state.tag = '';
    state.tagEdit = ''; render();
}
function renderTagbar() {
    const bar = $('tagbar'), tags = allTags(state.books);
    bar.textContent = ''; bar.hidden = !tags.length;
    if (!tags.length) return;
    const mk = (label, tag, on) => { const c = document.createElement('button'); c.type = 'button'; c.className = 'pill' + (on ? ' acc' : ''); c.dataset.tag = tag; c.setAttribute('aria-pressed', on ? 'true' : 'false'); c.textContent = label; bar.appendChild(c); };
    mk(t('tg_all'), '', !state.tag);
    tags.forEach(x => mk('#' + x.tag + ' ' + x.count, x.tag, state.tag && x.tag.toLowerCase() === state.tag.toLowerCase()));
}

// ---------- Seiten zu einem Foto-Buch hinzufügen ----------
function photoRow(b, row) {
    row.classList.add('exp');
    const h = document.createElement('b'); h.className = 'dh-xh'; h.textContent = t('p_addTitle', { t: b.title });
    const hp = document.createElement('p'); hp.className = 'help'; hp.textContent = t('p_addHelp', { n: b.ocrTotal });
    const bt = document.createElement('div'); bt.className = 'dh-xb';
    const no = Object.assign(document.createElement('button'), { type: 'button', className: 'pill', textContent: t('delNo') }); no.dataset.act = 'pno';
    const gal = Object.assign(document.createElement('button'), { type: 'button', className: 'pill', textContent: t('p_gallery') }); gal.dataset.act = 'pgal';
    const cam = Object.assign(document.createElement('button'), { type: 'button', className: 'pill acc', id: 'p-cam', textContent: t('p_camera') }); cam.dataset.act = 'pcam';
    bt.append(no, gal, cam); row.append(h, hp, bt);
    return row;
}
async function appendPhotos(id, files) {
    files = byTime(files || []);
    if (!files.length) return;
    try {
        const add = [];
        for (let i = 0; i < files.length; i++) { msg(t('p_reading', { i: i + 1, n: files.length }), 'ok'); add.push(await photoToPage(files[i])); }
        await appendPages(id, add);
    } catch { msg(t('p_err'), 'err'); }
}
async function appendPages(id, add) {
    const rec = state.books.find(b => b.id === id);
    if (!rec || !add.length) return;
    try {
        const blob = await state.db.file(id);
        const old = readPhotoPages(new Uint8Array(await blob.arrayBuffer()));
        const pdf = imagesToPdf([...old, ...add]);
        const src = await openSource(pdf, 'pdf', rec.name, { ocr: rec.ocr || [] });
        const { lens } = await describe(src);
        Object.assign(rec, { size: pdf.length, sig: signature(rec.name, pdf.length), ocrTotal: old.length + add.length, chapters: src.chapters.length, toc: src.toc.map(x => ({ title: x.title, href: x.href, level: x.level })), lens });
        await state.db.put(rec, new Blob([pdf], { type: 'application/pdf' }));
        state.photoAsk = ''; state.ocrAsk = id;
        await reload();
        msg(t('p_added', { n: add.length }), 'ok');
    } catch { msg(t('p_err'), 'err'); }
}

// ---------- Texterkennung (OCR) ----------
function ocrRow(b, row) {
    row.classList.add('exp');
    const h = document.createElement('b'); h.className = 'dh-xh'; h.textContent = t('o_head', { t: b.title });
    const sel = document.createElement('select'); sel.className = 'sel'; sel.id = 'o-lang'; sel.setAttribute('aria-label', t('o_lang'));
    LANGS.forEach(l => sel.appendChild(Object.assign(document.createElement('option'), { value: l, textContent: t('o_l_' + l.replace('+', '_')) })));
    sel.value = state.ocrLang || (Heinz.lang === 'de' ? 'deu' : 'eng');
    const hp = document.createElement('p'); hp.className = 'help'; hp.textContent = t('o_help', { i: (b.ocr || []).length, n: b.ocrTotal });
    const bt = document.createElement('div'); bt.className = 'dh-xb';
    const no = Object.assign(document.createElement('button'), { type: 'button', className: 'pill', textContent: t('delNo') }); no.dataset.act = 'ocrno';
    const go = Object.assign(document.createElement('button'), { type: 'button', className: 'pill acc', id: 'o-go', textContent: t('o_go') }); go.dataset.act = 'ocrgo';
    bt.append(no, go); row.append(h, sel, hp, bt);
    if (b.photo) cloudBlock(b, row);
    return row;
}
// Cloud-Erkennung (nur Foto-Bücher): Knopf nur mit „Online erlauben“ und Google-Schlüssel; vor dem Senden Bestätigung je Buch.
function cloudBlock(b, row) {
    const c = cloudState(), box = document.createElement('div'); box.className = 'dh-cloud';
    const hp = document.createElement('p'); hp.className = 'help';
    if (!c.online || !c.key) { hp.textContent = t('c_need'); box.append(hp); row.append(box); return; }
    if (state.cloudAsk !== b.id) {
        const bt = Object.assign(document.createElement('button'), { type: 'button', className: 'pill', id: 'c-ask', textContent: t('c_btn') }); bt.dataset.act = 'cloudask';
        hp.textContent = t('c_help'); box.append(hp, bt); row.append(box); return;
    }
    const warn = document.createElement('p'); warn.className = 'help'; warn.textContent = t('c_warn', { n: b.ocrTotal });
    const sel = document.createElement('select'); sel.className = 'sel'; sel.id = 'c-model'; sel.setAttribute('aria-label', t('c_model'));
    const fill = (names, pick) => { sel.textContent = ''; names.forEach(n => sel.appendChild(Object.assign(document.createElement('option'), { value: n, textContent: n }))); sel.value = pick; };
    fill(['gemini-flash-latest'], 'gemini-flash-latest');
    cloudModels().then(m => { if (m.names.length) fill(m.names, m.pick); }).catch(() => { /* Vorgabe bleibt */ });
    const bt = document.createElement('div'); bt.className = 'dh-xb';
    const no = Object.assign(document.createElement('button'), { type: 'button', className: 'pill', textContent: t('delNo') }); no.dataset.act = 'cloudno';
    const go = Object.assign(document.createElement('button'), { type: 'button', className: 'pill acc', id: 'c-go', textContent: t('c_go') }); go.dataset.act = 'cloudgo';
    bt.append(no, go); box.append(warn, sel, bt); row.append(box);
}
async function runOcrCloud(id, model) {
    const rec = state.books.find(b => b.id === id);
    if (!rec || state.ocrJob || !model) return;
    const job = { id, i: (rec.ocr || []).length, stop: false };
    state.ocrJob = job; state.ocrAsk = ''; state.cloudAsk = ''; render();
    let lock = null;
    try {
        try { lock = navigator.wakeLock ? await navigator.wakeLock.request('screen') : null; } catch { /* ohne Bildschirmsperre */ }
        const blob = await state.db.file(id);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const pages = readPhotoPages(bytes);
        for (let p = (rec.ocr || []).length + 1; p <= rec.ocrTotal && !job.stop; p++) {
            job.i = p; msg(t('c_page', { i: p, n: rec.ocrTotal }), 'ok'); render();
            const jpg = new Blob([pages[p - 1].jpeg], { type: 'image/jpeg' });
            let text;
            try { text = await transcribe(model, jpg); } catch (e) { if (e && e.code === 'ONLINE_BLOCKED') throw e; text = await transcribe(model, jpg); }   // eine Wiederholung je Seite
            rec.ocr = (rec.ocr || []).concat([text.trim() ? text : ' ']);
            await state.db.update(id, { ocr: rec.ocr });
        }
        const done = rec.ocr.length >= rec.ocrTotal;
        if (done || job.stop) {
            const s2 = await openSource(bytes, 'pdf', rec.name, { ocr: rec.ocr });
            const { lens } = await describe(s2);
            rec.lens = lens; await state.db.update(id, { lens });
        }
        msg(done ? t('o_done', { name: rec.title }) : t('o_paused', { i: rec.ocr.length, n: rec.ocrTotal }), done ? 'ok' : 'warn');
    } catch (e) {
        msg(e && e.code === 'ONLINE_BLOCKED' ? t('c_blocked') : t('c_err'), 'err');
    } finally {
        if (lock) { try { lock.release(); } catch { /* freigegeben */ } }
        state.ocrJob = null; render();
    }
}
// Foto-Seite lesen: Drehung erkennen (Zeilenrichtung, dann Probe der Richtung), Doppelseite am Falz teilen, linke Seite zuerst.
async function readPhotoPage(canvas, rz) {
    const small = c => { const k = Math.min(1, 1600 / Math.max(c.width, c.height)); const o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o; };
    const turn = d => (d ? rotated(canvas, d) : canvas);
    // Ausrichtung: Probe-OCR (Wortsicherheit); Reihenfolge nach Zeilenrichtung, Abbruch bei sicherem Treffer
    const order = textAxis(inkMap(canvas)) === 90 ? [90, 270, 0, 180] : [0, 180, 90, 270];
    let up = turn(order[0]), bs = await rz.score(small(up));
    for (let i = 1; i < order.length && bs < 60; i++) { const c = turn(order[i]), s = await rz.score(small(c)); if (s > bs) { bs = s; up = c; } }
    const piece = async c => {
        let lv = dewarped(c); if (lv === c) lv = leveled(c, skewAngle(inkMap(c)));
        const [x0, x1] = mainColumns(inkMap(lv));
        return rz.recognize(binarized(cropped(lv, x0, x1)), { minWord: 30, minBig: 20, minKeep: 0.5 });   // Fotos: großzügiger, die Säuberung hat Hintergrund schon entfernt
    };
    const g = gutterAt(inkMap(up));
    if (g === null) return piece(up);
    const left = await piece(cropped(up, 0, Math.min(1, g + 0.01))), right = await piece(cropped(up, Math.max(0, g - 0.01), 1));
    return [left, right].filter(x => x.trim()).join('\n\n');
}
async function runOcr(id, lang) {
    const rec = state.books.find(b => b.id === id);
    if (!rec || state.ocrJob) return;
    const job = { id, i: (rec.ocr || []).length, stop: false };
    state.ocrJob = job; state.ocrAsk = ''; state.ocrLang = lang; render();
    let lock = null, rz = null;
    try {
        try { lock = navigator.wakeLock ? await navigator.wakeLock.request('screen') : null; } catch { /* ohne Bildschirmsperre */ }
        msg(t('o_loading'), 'ok');
        const blob = await state.db.file(id);
        const src = await openSource(new Uint8Array(await blob.arrayBuffer()), 'pdf', rec.name, { ocr: rec.ocr || [] });
        rz = await makeRecognizer(lang);
        const canvas = document.createElement('canvas');
        for (let p = (rec.ocr || []).length + 1; p <= rec.ocrTotal && !job.stop; p++) {
            job.i = p; msg(t('o_page', { i: p, n: rec.ocrTotal }), 'ok'); render();
            let wpx = 1800;
            if (rec.photo) { const sz = await src.pdf.size(p); wpx = Math.min(3200, Math.round(sz.w * 150 / 72)); }   // Foto-Seiten in Originalauflösung
            await src.pdf.render(p, canvas, wpx, 1).done;
            const text = rec.photo ? await readPhotoPage(canvas, rz) : await rz.recognize(canvas);
            rec.ocr = (rec.ocr || []).concat([text.trim() ? text : ' ']);
            await state.db.update(id, { ocr: rec.ocr });
        }
        canvas.width = canvas.height = 1;
        const done = rec.ocr.length >= rec.ocrTotal;
        if (done || job.stop) {
            const s2 = await openSource(new Uint8Array(await blob.arrayBuffer()), 'pdf', rec.name, { ocr: rec.ocr });
            const { lens } = await describe(s2);
            rec.lens = lens; await state.db.update(id, { lens });
        }
        msg(done ? t('o_done', { name: rec.title }) : t('o_paused', { i: rec.ocr.length, n: rec.ocrTotal }), done ? 'ok' : 'warn');
    } catch (e) {
        msg(t('o_err'), 'err');
    } finally {
        if (rz) { try { rz.end(); } catch { /* beendet */ } }
        if (lock) { try { lock.release(); } catch { /* freigegeben */ } }
        state.ocrJob = null; render();
    }
}

// ---------- Export ----------
function exportRow(b, row) {
    row.classList.add('exp');
    const h = document.createElement('b'); h.className = 'dh-xh'; h.textContent = t('x_export') + ': ' + b.title;
    const sel = document.createElement('select'); sel.className = 'sel'; sel.id = 'x-fmt'; sel.setAttribute('aria-label', t('x_fmt'));
    FORMATS.forEach(f => sel.appendChild(Object.assign(document.createElement('option'), { value: f.id, textContent: t('x_f_' + f.id) })));
    sel.value = state.expFmt;
    row.append(h, sel);
    const n = (b.marks || []).length;
    if (n) {
        const lab = document.createElement('label'); lab.className = 'row dh-xs';
        lab.innerHTML = '<span class="tx"><b></b><small></small></span><span class="sw"><input type="checkbox" id="x-notes"><i></i></span>';
        lab.querySelector('b').textContent = t('x_notes'); lab.querySelector('small').textContent = t('x_notesS', { n });
        lab.querySelector('input').checked = state.expNotes;
        row.appendChild(lab);
    }
    const bt = document.createElement('div'); bt.className = 'dh-xb';
    const no = Object.assign(document.createElement('button'), { type: 'button', className: 'pill', textContent: t('delNo') }); no.dataset.act = 'xno';
    const go = Object.assign(document.createElement('button'), { type: 'button', className: 'pill acc', id: 'x-go', textContent: t('x_go') }); go.dataset.act = 'xgo';
    bt.append(no, go); row.appendChild(bt);
    return row;
}
function saveFile(blob, name) {
    const a = document.createElement('a'), u = URL.createObjectURL(blob);
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 8000);
}
function printHtml(html) {
    const f = document.createElement('iframe');
    f.className = 'dh-printframe'; f.setAttribute('aria-hidden', 'true'); f.srcdoc = html;
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch { /* ohne Druckdialog */ } setTimeout(() => f.remove(), 120000); };
    document.body.appendChild(f);
}
async function runExport(id) {
    const rec = state.books.find(x => x.id === id);
    if (!rec) return;
    const fmt = state.expFmt, notes = state.expNotes && (rec.marks || []).length ? rec.marks : null;
    state.exp = ''; render();
    msg(t('x_working'), 'ok');
    try {
        const blob = await state.db.file(id);
        if (!blob) throw new Error('file');
        const src = await openSource(new Uint8Array(await blob.arrayBuffer()), rec.format, rec.name, rec.ocrTotal ? { ocr: rec.ocr || [] } : {});
        const labels = { color: COLORS.map(c => t('mk_' + c)), note: t('m_noteL'), ai: t('mk_ai'), count: t('m_count'), part: t('r_part', { n: '{n}' }), pageNote: t('mk_pn'), section: t('x_notesH') };
        const out = await exportBook(src, rec, fmt, { notes, labels, language: Heinz.lang });
        if (out.kind === 'print') { printHtml(out.html); msg(t('x_pdf'), 'ok'); return; }
        saveFile(new Blob([out.bytes || out.text], { type: out.mime }), out.name);
        msg(t('x_done', { f: out.name }), 'ok');
    } catch (e) {
        msg(t('x_err'), 'err');
    }
}

function render() {
    const list = $('list');
    list.textContent = '';
    coverUrls.splice(0).forEach(u => URL.revokeObjectURL(u));
    const shown = filterSort(state.books, state.q, state.sort, state.tag);
    let lastAu = null;
    shown.forEach(b => {
        if (state.sort === 'author') {
            const au = (b.author || '').trim() || t('au_none');
            if (au !== lastAu) { lastAu = au; const hd = document.createElement('div'); hd.className = 'dh-group'; hd.textContent = au; list.appendChild(hd); }
        }
        list.appendChild(bookRow(b));
    });
    renderTagbar(); renderResume(); renderStat(); renderNotes();
    $('tools').hidden = state.books.length < 2 && !state.q && !state.tag;
    $('ftbar').hidden = !(state.books.length && state.q.trim().length >= MIN_QUERY);
    $('count').textContent = state.books.length ? (state.books.length === 1 ? t('count_one') : t('count_n', { n: state.books.length })) : '';
    const empty = $('empty');
    empty.hidden = shown.length > 0;
    empty.textContent = state.books.length ? t('emptyQ') : t('empty0');
}

async function storeLine() {
    const s = await storage();
    const el = $('store');
    if (s.usage == null || s.quota == null) { el.textContent = ''; return; }
    const warn = s.quota > 0 && s.usage / s.quota > 0.9;
    el.textContent = t(warn ? 'stWarn' : 'st', { u: mb(s.usage), q: mb(s.quota) });
    el.classList.toggle('dh-warn', warn);
}

async function reload() { state.books = await state.db.list(); render(); }

// ---------- Titelbild ----------
async function withCover(rec, bytes) {
    rec.coverTried = true;
    const c = await findCover(bytes);
    const blob = c ? await scaleCover(c.bytes, c.type) : null;
    if (blob) rec.cover = blob;
}
// Bücher aus Phase 1 bekommen ihr Titelbild nachträglich, einmal je Buch
async function backfillCovers() {
    for (const b of state.books.filter(x => x.format === 'epub' && !x.cover && !x.coverTried)) {
        try {
            const blob = await state.db.file(b.id);
            const patch = { coverTried: true };
            if (blob) { const c = await findCover(new Uint8Array(await blob.arrayBuffer())); const sc = c ? await scaleCover(c.bytes, c.type) : null; if (sc) patch.cover = sc; }
            Object.assign(b, patch);
            await state.db.update(b.id, patch);
        } catch { /* dieses Buch bleibt ohne Bild */ }
    }
    render();
}

// ---------- Hinzufügen ----------
// Reihenfolge von Fotos: nach Aufnahmezeit (Dateinamen der Galerie sind nicht chronologisch); ohne Zeitangaben bleibt die Auswahlreihenfolge
function byTime(list) {
    const l = Array.from(list);
    return l.every(f => f.lastModified > 0) ? l.map((f, i) => [f, i]).sort((a, b) => a[0].lastModified - b[0].lastModified || a[1] - b[1]).map(x => x[0]) : l;
}
function makePhotoFile(pages) {
    const d = new Date(), z = n => String(n).padStart(2, '0');
    const name = t('p_name') + ' ' + d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' ' + z(d.getHours()) + z(d.getMinutes()) + '.pdf';
    return new File([imagesToPdf(pages)], name, { type: 'application/pdf' });
}
async function addFiles(files, pre) {
    files = Array.from(files || []);
    let photoName = '';
    if (pre && pre.length) { const pf = makePhotoFile(pre); photoName = pf.name; files = [pf]; }
    if (!files.length) return;
    const lines = [];
    // Fotos von Buchseiten: alle Bilder dieser Auswahl werden ein Buch (Bilder -> PDF -> Texterkennung)
    const isImg = f => /^image\//.test(f.type || '') || /\.(jpe?g|png|webp|bmp|gif|heic|heif)$/i.test(f.name || '');
    const imgs = byTime(files.filter(isImg));
    if (imgs.length) {
        files = files.filter(f => !isImg(f));
        try {
            const pages = [];
            for (let i = 0; i < imgs.length; i++) { msg(t('p_reading', { i: i + 1, n: imgs.length }), 'ok'); pages.push(await photoToPage(imgs[i])); }
            const pf = makePhotoFile(pages); photoName = pf.name; files.unshift(pf);
        } catch { lines.push(t('p_err')); }
    }
    let added = 0;
    persist();
    const known = new Set(state.books.map(b => b.sig));
    for (const f of files) {
        const name = f.name || 'book';
        try {
            if (f.size > MAX_MB * 1048576) { lines.push(t('e_big', { name, n: MAX_MB })); continue; }
            if (known.has(signature(name, f.size))) { lines.push(t('m_dup', { name })); continue; }
            const format = formatOf(name, f.type);
            const bytes = new Uint8Array(await f.arrayBuffer());
            msg(t('m_reading', { name }), 'ok');
            let src, scan = false;
            try { src = await openSource(bytes, format, name); }
            catch (e) { if (e instanceof BuchFehler && e.code === 'scanned') { src = await openSource(bytes, format, name, { ocr: [] }); scan = true; } else throw e; }
            const { lens } = await describe(src, (i, n) => { if (n > 1) msg(t('m_reading', { name }) + ' ' + Math.round(100 * i / n) + ' %', 'ok'); });
            const rec = makeRecord(src, { name, size: f.size, lens });
            if (scan) { rec.ocr = []; rec.ocrTotal = src.pages; if (name === photoName) { rec.photo = true; rec.title = name.replace(/\.pdf$/, ''); } else lines.push(t('o_scanAdded', { name })); }
            if (format === 'epub') await withCover(rec, bytes);
            await state.db.put(rec, new Blob([bytes], { type: f.type || 'application/octet-stream' }));
            known.add(rec.sig);
            added++;
        } catch (e) {
            if (e instanceof BuchFehler) lines.push(t('e_' + e.code, { name, ext: e.detail }));
            else if (e && e.code === 'full') lines.push(t('e_full', { name }));
            else lines.push(t('e_unreadable', { name }));
        }
    }
    await reload();
    storeLine();
    if (photoName) { const pb = state.books.find(b => b.name === photoName); if (pb && pb.ocrTotal) { state.ocrAsk = pb.id; state.confirm = ''; state.exp = ''; render(); } }
    if (added) lines.unshift(t('m_added', { n: added }));
    else if (!lines.length) lines.push(t('m_none'));
    msg(lines, added && lines.length === 1 ? 'ok' : (added ? 'warn' : 'err'));
}

// ---------- Volltextsuche über alle Bücher ----------
let ftRun = 0;
function renderFt() {
    const box = $('ft'), f = state.ft;
    box.hidden = !f; box.textContent = '';
    if (!f) return;
    const head = document.createElement('div'); head.className = 'dh-fth';
    const h = document.createElement('b'); h.textContent = t('ft_title', { q: f.q });
    const x = Object.assign(document.createElement('button'), { type: 'button', className: 'pill', textContent: t('ft_close') }); x.dataset.ft = 'close';
    head.append(h, x); box.appendChild(head);
    if (f.busy) { const p = document.createElement('p'); p.className = 'help'; p.textContent = t('ft_prep', { i: f.i, n: f.n }) + ' ' + t('ft_note'); box.appendChild(p); }
    else if (!f.items.length) { const p = document.createElement('p'); p.className = 'help'; p.textContent = t('ft_none', { n: f.n }); box.appendChild(p); }
    f.items.forEach(it => {
        const b = document.createElement('div'); b.className = 'dh-ftb'; b.textContent = it.title + ' · ' + t('ft_n', { n: it.count }); box.appendChild(b);
        it.hits.forEach(hit => {
            const s = Object.assign(document.createElement('button'), { type: 'button', className: 'dh-fts' });
            const m = document.createElement('mark'); m.textContent = hit.hit;
            s.append(document.createTextNode(hit.before + ' '), m, document.createTextNode(' ' + hit.after));
            s.dataset.ft = 'hit'; s.dataset.id = it.id; s.dataset.ch = hit.ch; s.dataset.start = hit.start; s.dataset.len = hit.len;
            box.appendChild(s);
        });
    });
}
function closeFt() { ftRun++; state.ft = null; renderFt(); }
async function fullSearch() {
    const q = state.q.trim();
    if (q.length < MIN_QUERY || !state.db) return;
    const my = ++ftRun, items = [];
    state.ft = { q, items, i: 0, n: state.books.length, busy: true };
    renderFt();
    for (let k = 0; k < state.books.length; k++) {
        if (my !== ftRun) return;
        const rec = state.books[k];
        state.ft.i = k + 1; renderFt();
        try {
            const chapters = await bookChapters(state.db, rec), r = searchBook({ chapters }, q);
            if (r) { items.push({ id: rec.id, title: rec.title, ...r }); state.ft.items = rankBooks(items); }
        } catch { /* dieses Buch überspringen */ }
    }
    if (my === ftRun) { state.ft.busy = false; renderFt(); }
}

// ---------- Aufbau der Oberfläche: Reiter, Menü rechts, Import-Leiste links ----------
const VIEWS = ['lib', 'notes', 'dict', 'stat'];
function setView(v) {
    if (!VIEWS.includes(v)) v = 'lib';
    state.view = v;
    $('sec-shelf').hidden = v !== 'lib';
    $('b-plus').hidden = v !== 'lib';
    if (v !== 'lib') popOpen(false);
    setNotesOpen(v === 'notes'); setDictOpen(v === 'dict'); setStatOpen(v === 'stat');
    document.querySelectorAll('#tabs .dh-ntab').forEach(b => { const on = b.dataset.view === v; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
}
const syncWiki = () => { const ok = wikiAllowed(); $('sw-wiki').checked = ok && wikiOn(); $('sw-wiki').disabled = !ok; $('wiki-hint').hidden = ok; $('wiki-hint').textContent = ok ? '' : t('w_needOnline'); };
function popOpen(on) {
    const pop = $('add-pop'); pop.hidden = !on; $('b-plus').setAttribute('aria-expanded', on ? 'true' : 'false');
}
// ---------- Standard-Aussehen für alle Bücher (Menü); im Leser gilt jede Änderung nur für das offene Buch ----------
const LOOK_CTX = { themes: THEMES, isFont };
const gLook = () => fullLook({ size: state.size, theme: state.theme, font: state.font, ...state.look }, null);
function putLook(key, val) {
    if (['size', 'theme', 'font'].includes(key)) { state[key] = val; HeinzStore.set(K(key), val); }
    else { state.look[key] = val; HeinzStore.set(K('look'), state.look); }
}
const menuLookApi = () => ({
    t, lang: () => Heinz.lang,
    get: (k) => gLook()[k],
    set: (k, v) => { const o = cleanLook({ [k]: v }, LOOK_CTX); if (!(k in o)) return; putLook(k, o[k]); if (k === 'fgc' || k === 'bgc') putLook('theme', 'custom'); },
    reset: () => { Object.entries(LOOK_DEFAULTS).forEach(([k, v]) => putLook(k, v)); state.look = {}; HeinzStore.set(K('look'), state.look); },
    profiles: () => state.profiles,
    saveProfile: (name) => { const look = cleanLook(gLook(), LOOK_CTX), same = state.profiles.find(p => p.name === name); if (same) same.look = look; else state.profiles.push({ id: 'p' + Date.now().toString(36), name, look }); HeinzStore.set(K('profiles'), state.profiles); },
    applyProfile: (id) => { const p = state.profiles.find(x => x.id === id); if (p) Object.entries(cleanLook(p.look, LOOK_CTX)).forEach(([k, v]) => putLook(k, v)); },
    deleteProfile: (id) => { state.profiles = state.profiles.filter(p => p.id !== id); HeinzStore.set(K('profiles'), state.profiles); },
});
const MENU_PAGES = { ai: 'mc_ai', look: 'mc_look', tags: 'mc_tags', store: 'mn_store', lfont: 'm_font', lspace: 'm_space', llayout: 'm_layout', ltext: 'm_text', lcolor: 'm_color', lctl: 'm_ctl', lprof: 'm_prof', lapp: 'mc_app' };
const MENU_UP = { lfont: 'look', lspace: 'look', llayout: 'look', ltext: 'look', lcolor: 'look', lctl: 'look', lprof: 'look', lapp: 'look' };
function menuPage(pg) {                                   // '' = Startseite mit den Kacheln, sonst eine Unterseite
    if (!MENU_PAGES[pg]) pg = '';
    document.querySelectorAll('#menu .dh-mpage').forEach(e => { e.hidden = e.dataset.page !== pg; });
    $('mn-home').hidden = !!pg; $('menu-back').hidden = !pg;
    $('menu-t').textContent = t(pg ? MENU_PAGES[pg] : 'mn_title'); $('menu').dataset.page = pg; setTagsOpen(pg === 'tags');
    const body = document.querySelector('#menu .dh-mb'); if (body) body.scrollTop = 0;
}
function menuOpen(on, pg) {
    if (!on) setTagsOpen(false);
    $('menu').classList.toggle('open', on); $('menu-scrim').classList.toggle('open', on); $('menu').setAttribute('aria-hidden', on ? 'false' : 'true');
    const b = $('b-menu'); if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) {
        popOpen(false); $('sw-full').checked = state.full; $('m-btns').checked = state.btns; $('m-gap').checked = state.gap; buildLookUi(menuLookApi(), $('menu')); buildAiChips(t); syncWiki(); document.querySelectorAll('#mn-theme button').forEach(x => x.classList.toggle('on', x.dataset.th === Heinz.theme));
        $('mc-tags-s').textContent = t('mc_tagsN', { n: tagStats(state.books, state.registry).length });
        menuPage(pg === undefined ? ($('menu').dataset.page || '') : pg);
    }
}
function addHamburger() {          // drei Balken rechts in der gemeinsamen Kopfzeile (die Kopfzeile selbst bleibt unverändert; sie wird bei Sprachwechsel neu gezeichnet)
    const slot = document.querySelector('#app-header .slot.right');
    if (!slot || document.getElementById('b-menu')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'b-menu'; b.className = 'ib'; b.setAttribute('aria-label', t('mn_title')); b.setAttribute('aria-expanded', 'false'); b.title = t('mn_title');
    b.innerHTML = '<svg class="i"><use href="../../lib/icons.svg#i-menu"/></svg>';
    b.addEventListener('click', () => { const on = !$('menu').classList.contains('open'); menuOpen(on, on ? '' : undefined); });
    slot.appendChild(b);
}
function initChrome() {
    document.querySelectorAll('#tabs .dh-ntab').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
    document.addEventListener('dh-view', (e) => setView(e.detail));
    document.addEventListener('dh-menu', (e) => menuOpen(true, e.detail));
    const pop = $('add-pop'), pk = {};
    const item = (id, icon, key, hint, go) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'dh-popi'; b.dataset.id = id; b.setAttribute('role', 'menuitem');
        b.innerHTML = '<span class="dh-poptile"><svg class="i"><use href="../../lib/icons.svg#' + icon + '"/></svg></span><span class="dh-poptx"><b></b><small></small></span>';
        b.addEventListener('click', () => { popOpen(false); go(); });
        pop.appendChild(b); pk[id] = { b, key, hint };
    };
    item('files', 'i-doc', 'pl_files', 'pl_filesS', () => $('file').click());
    item('photos', 'i-layers', 'pl_photos', 'pl_photosS', () => $('file-img').click());
    if (cameraSupported()) item('cam', 'i-expand', 'pl_cam', 'pl_camS', () => openCamera({ t, onDone: (pg) => addFiles([], pg), onCancel: () => {}, onError: () => msg(t('k_denied'), 'warn') }));
    const relabelBar = () => Object.values(pk).forEach(x => { x.b.querySelector('b').textContent = t(x.key); x.b.querySelector('small').textContent = t(x.hint); });
    relabelBar();
    $('b-plus').addEventListener('click', (e) => { e.stopPropagation(); menuOpen(false); popOpen($('add-pop').hidden); });
    document.addEventListener('click', (e) => { if (!$('add-pop').hidden && !e.target.closest('#add-pop')) popOpen(false); });
    $('menu-x').addEventListener('click', () => menuOpen(false));
    $('menu').addEventListener('click', (e) => { const c = e.target.closest('.dh-mcell[data-page]'); if (c) menuPage(c.dataset.page); });
    $('mn-lreset').addEventListener('click', () => { if (!state.lreset) { state.lreset = true; msg(t('l_resetStdAsk'), 'warn'); setTimeout(() => { state.lreset = false; }, 8000); return; } state.lreset = false; menuLookApi().reset(); buildLookUi(menuLookApi(), $('menu')); msg(t('l_resetStdDone'), 'ok'); });
    $('m-btns').addEventListener('change', (e) => { state.btns = e.target.checked; HeinzStore.set(K('btns'), state.btns ? 1 : 0); });
    $('m-gap').addEventListener('change', (e) => { state.gap = e.target.checked; HeinzStore.set(K('gap'), state.gap ? 1 : 0); });
    $('menu-back').addEventListener('click', () => menuPage(MENU_UP[$('menu').dataset.page] || ''));
    $('menu-scrim').addEventListener('click', () => menuOpen(false));
    document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if ($('menu').classList.contains('open')) { if ($('menu').dataset.page) menuPage(MENU_UP[$('menu').dataset.page] || ''); else menuOpen(false); } else popOpen(false); });
    $('mn-theme').addEventListener('click', (e) => { const b = e.target.closest('button[data-th]'); if (!b) return; Heinz.setTheme(b.dataset.th); menuOpen(true, 'lapp'); });
    addHamburger(); Heinz.onLang(() => { addHamburger(); relabelBar(); });
    setView('lib');
}

// ---------- Lesezeit (nur bei offenem Buch, sichtbarem Bildschirm und Bedienung) ----------
const clock = new Clock(); let clockTimer = 0, clockRec = null, clockUnsaved = 0;
const touch = () => clock.touch(Date.now());
function tickClock() {
    const add = clock.tick(Date.now(), document.visibilityState === 'visible', isReading());
    if (add > 0 && clockRec) { clockRec.secs = Math.round(((+clockRec.secs || 0) + add) * 10) / 10; state.log = addSecs(state.log, Date.now(), add); clockUnsaved += add; if (clockUnsaved >= 30) saveClock(); }
}
function saveClock() {
    if (!clockRec) return; clockUnsaved = 0;
    HeinzStore.set(K('stats'), state.log);
    state.db.update(clockRec.id, { secs: clockRec.secs }).catch(() => {});
}
function startClock(rec) {
    stopClock(); clockRec = rec; clock.start(Date.now());
    ['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'].forEach(ev => document.addEventListener(ev, touch, { capture: true, passive: true }));
    clockTimer = setInterval(tickClock, 5000);
    document.addEventListener('visibilitychange', onVis);
}
function onVis() { if (document.visibilityState === 'hidden') { tickClock(); saveClock(); } else clock.start(Date.now()); }
function stopClock() {
    if (!clockRec) return;
    tickClock(); saveClock(); clearInterval(clockTimer); clockRec = null;
    ['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'].forEach(ev => document.removeEventListener(ev, touch, { capture: true }));
    document.removeEventListener('visibilitychange', onVis);
}

// ---------- Öffnen ----------
async function openBook(id, jumpTo = null) {
    const rec = state.books.find(b => b.id === id);
    if (!rec) return;
    try {
        const blob = await state.db.file(id);
        if (!blob) throw new Error('file');
        const src = await openSource(new Uint8Array(await blob.arrayBuffer()), rec.format, rec.name, rec.ocrTotal ? { ocr: rec.ocr || [] } : {});
        await state.db.update(id, { lastRead: Date.now() });
        rec.lastRead = Date.now();
        startClock(rec);
        await openReader(rec, src, {
            jumpTo, t, lang: () => Heinz.lang, cover: rec.cover instanceof Blob ? rec.cover : null, size: state.size, theme: state.theme, font: state.font, look: state.look, bookLook: state.bookLook[id] || null, profiles: state.profiles, btns: state.btns, full: state.full, gap: state.gap,
            onLook: ({ global, book }) => {
                state.size = global.size; state.theme = global.theme; state.font = global.font;
                HeinzStore.set(K('size'), global.size); HeinzStore.set(K('theme'), global.theme); HeinzStore.set(K('font'), global.font);
                state.look = Object.fromEntries(Object.entries(global).filter(([k]) => !['size', 'theme', 'font'].includes(k))); HeinzStore.set(K('look'), state.look);
                if (book) state.bookLook[id] = book; else delete state.bookLook[id];
                HeinzStore.set(K('booklook'), state.bookLook);
            },
            onProfiles: (list) => { state.profiles = list; HeinzStore.set(K('profiles'), list); },
            marks: rec.marks || [],
            usedTags: () => suggestions(state.books, state.registry),
            onMarks: async (list) => { rec.marks = list; try { await state.db.update(id, { marks: list }); } catch { /* Markierungen bleiben im Speicher, bis der Reader schließt */ } },
            onProgress: async ({ ch, frac, pct }) => { Object.assign(rec, { ch, frac, done: pct >= 99 || rec.done && pct >= 95 }); try { await state.db.update(id, { ch, frac, done: rec.done }); } catch { /* Fortschritt ist nicht kritisch */ } },
            onSettings: (p) => { if (p.size) { state.size = p.size; HeinzStore.set(K('size'), p.size); } if (p.theme) { state.theme = p.theme; HeinzStore.set(K('theme'), p.theme); } if (p.font) { state.font = p.font; HeinzStore.set(K('font'), p.font); } if ('gap' in p) { state.gap = p.gap; HeinzStore.set(K('gap'), p.gap ? 1 : 0); } if ('full' in p) { state.full = p.full; HeinzStore.set(K('full'), p.full ? 1 : 0); } if ('btns' in p) { state.btns = p.btns; HeinzStore.set(K('btns'), p.btns ? 1 : 0); } },
            onClose: () => { stopClock(); render(); },
        });
    } catch (e) {
        console.error('open', e && e.message);
        closeReader();
        msg(t('e_open'), 'err');
    }
}

async function remove(id) {
    await state.db.remove(id);
    if (state.bookLook[id]) { delete state.bookLook[id]; HeinzStore.set(K('booklook'), state.bookLook); }
    state.confirm = '';
    await reload();
    storeLine();
    msg(t('m_deleted'), 'ok');
}

async function start() {
    await HeinzStore.open();
    state.sort = SORTS.includes(HeinzStore.get(K('sort'))) ? HeinzStore.get(K('sort')) : 'recent';
    const sz = +HeinzStore.get(K('size'), 19); state.size = sz >= 10 && sz <= 60 ? sz : 19;
    state.look = HeinzStore.get(K('look'), {}) || {}; state.bookLook = HeinzStore.get(K('booklook'), {}) || {}; state.profiles = HeinzStore.get(K('profiles'), []) || [];
    state.theme = THEMES.includes(HeinzStore.get(K('theme'))) ? HeinzStore.get(K('theme')) : 'auto';
    state.font = isFont(HeinzStore.get(K('font'))) ? HeinzStore.get(K('font')) : DEFAULT_FONT;
    state.btns = +HeinzStore.get(K('btns'), 0) === 1;
    state.full = +HeinzStore.get(K('full'), 0) === 1;
    state.gap = +HeinzStore.get(K('gap'), 0) === 1;
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    Heinz.onLang(applyI18n);
    applyTheme(state.theme);
    applyI18n();
    Heinz.enhanceSelects('select.sel');

    $('file').addEventListener('change', (e) => { addFiles(e.target.files); e.target.value = ''; });
    $('file-cam').addEventListener('change', (e) => { appendPhotos(state.addTo, e.target.files); e.target.value = ''; });
    $('file-pg').addEventListener('change', (e) => { appendPhotos(state.addTo, e.target.files); e.target.value = ''; });
    $('file-img').addEventListener('change', (e) => { addFiles(e.target.files); e.target.value = ''; });
    initChrome();
    $('q').addEventListener('input', (e) => { state.q = e.target.value; if (state.ft) closeFt(); render(); });
    $('ft-go').addEventListener('click', fullSearch);
    state.log = HeinzStore.get(K('stats'), {}) || {};
    state.registry = (() => { const r = HeinzStore.get(K('tags'), []); return Array.isArray(r) ? r.filter(x => typeof x === 'string') : []; })();
    initDict({ db: () => state.db, t, say: msg });
    initStat({ t, lang: () => Heinz.lang, books: () => state.books, log: () => state.log, open: (id) => openBook(id), cover: (b) => { if (!(b.cover instanceof Blob)) return ''; const u = URL.createObjectURL(b.cover); coverUrls.push(u); return u; } });
    initTags({ t, say: msg, books: () => state.books, registry: () => state.registry, setRegistry: (l) => { state.registry = l; HeinzStore.set(K('tags'), l); },
        save: async (id, patch) => { const rec = state.books.find(b => b.id === id); if (rec) Object.assign(rec, patch); try { await state.db.update(id, patch); } catch { msg(t('e_open'), 'err'); } }, refresh: () => render() });
    initNotes({ t, say: msg, suggest: () => suggestions(state.books, state.registry), books: () => state.books, open: (id, jump) => openBook(id, jump), refresh: () => render(), save: async (id, marks) => { try { await state.db.update(id, { marks }); } catch { msg(t('e_open'), 'err'); } } });
    $('tagbar').addEventListener('click', (e) => { const c = e.target.closest('button[data-tag]'); if (!c) return; state.tag = c.dataset.tag; if (!state.tag) { state.q = ''; $('q').value = ''; if (state.ft) closeFt(); } render(); });
    $('sw-wiki').addEventListener('change', (e) => setWikiOn(e.target.checked));
    $('sw-full').addEventListener('change', (e) => { state.full = e.target.checked; HeinzStore.set(K('full'), state.full ? 1 : 0); });
    $('ft').addEventListener('click', (e) => {
        const b = e.target.closest('[data-ft]');
        if (!b) return;
        if (b.dataset.ft === 'close') closeFt();
        else if (b.dataset.ft === 'hit') openBook(b.dataset.id, { ch: +b.dataset.ch, start: +b.dataset.start, len: +b.dataset.len });
    });
    $('sort').addEventListener('change', (e) => { state.sort = e.target.value; HeinzStore.set(K('sort'), state.sort); render(); });
    $('list').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-act]');
        const row = e.target.closest('.dh-book');
        if (!btn || !row) return;
        const id = row.dataset.id;
        if (btn.dataset.act === 'open') openBook(id);
        else if (btn.dataset.act === 'del') { state.confirm = id; render(); }
        else if (btn.dataset.act === 'no') { state.confirm = ''; render(); }
        else if (btn.dataset.act === 'yes') remove(id);
        else if (btn.dataset.act === 'tg') { state.tagEdit = id; state.confirm = ''; state.exp = ''; state.ocrAsk = ''; state.photoAsk = ''; render(); const i = document.getElementById('tg-in'); if (i) i.focus(); }
        else if (btn.dataset.act === 'tgno') { state.tagEdit = ''; render(); }
        else if (btn.dataset.act === 'tgok') saveTags(id, document.getElementById('tg-in').value);
        else if (btn.dataset.act === 'tgman') menuOpen(true, 'tags');
        else if (btn.dataset.act === 'tgadd') { const i = document.getElementById('tg-in'); i.value = parseTags(i.value + ',' + btn.dataset.tag).join(', '); i.focus(); }
        else if (btn.dataset.act === 'exp') { state.exp = id; state.confirm = ''; render(); }
        else if (btn.dataset.act === 'xno') { state.exp = ''; render(); }
        else if (btn.dataset.act === 'xgo') runExport(id);
        else if (btn.dataset.act === 'padd') { state.photoAsk = id; state.confirm = ''; state.exp = ''; state.ocrAsk = ''; render(); }
        else if (btn.dataset.act === 'pno') { state.photoAsk = ''; render(); }
        else if (btn.dataset.act === 'pcam') { state.addTo = id; if (cameraSupported()) openCamera({ t, onDone: (pg) => appendPages(id, pg), onCancel: () => {}, onError: () => $('file-cam').click() }); else $('file-cam').click(); }
        else if (btn.dataset.act === 'pgal') { state.addTo = id; $('file-pg').click(); }
        else if (btn.dataset.act === 'ocr') { state.ocrAsk = id; state.confirm = ''; state.exp = ''; render(); }
        else if (btn.dataset.act === 'ocrno') { state.ocrAsk = ''; state.cloudAsk = ''; render(); }
        else if (btn.dataset.act === 'ocrgo') runOcr(id, document.getElementById('o-lang').value);
        else if (btn.dataset.act === 'cloudask') { state.cloudAsk = id; render(); }
        else if (btn.dataset.act === 'cloudno') { state.cloudAsk = ''; render(); }
        else if (btn.dataset.act === 'cloudgo') runOcrCloud(id, document.getElementById('c-model').value);
        else if (btn.dataset.act === 'ocrstop' && state.ocrJob) { state.ocrJob.stop = true; msg(t('o_stopping'), 'ok'); }
    });
    $('list').addEventListener('change', (e) => {
        if (e.target.id === 'x-fmt') state.expFmt = e.target.value;
        else if (e.target.id === 'x-notes') state.expNotes = e.target.checked;
    });
    document.addEventListener('dragover', (e) => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) { e.preventDefault(); document.body.classList.add('dh-drop'); } });
    document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dh-drop'); });
    document.addEventListener('drop', (e) => { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) { e.preventDefault(); document.body.classList.remove('dh-drop'); addFiles(e.dataTransfer.files); } });

    try { state.db = withServer(await openDb()); await reload(); }
    catch { msg(t('e_idb'), 'err'); $('b-plus').disabled = true; $('file').disabled = true; }
    document.documentElement.setAttribute('data-dh', 'ready');
    if (state.db) backfillCovers();
    // Entwurf (lib/shared/entwurf.js): das Suchfeld der Bibliothek überlebt App-Wechsel; Leseposition und Bücher liegen schon im Speicher
    const dq = entwurfLesen('docheinz');
    if (dq && dq.v === 1 && typeof dq.q === 'string' && dq.q) { $('q').value = dq.q; $('q').dispatchEvent(new Event('input')); msg(t('draft'), 'ok'); }
    entwurfWaechter({ seite: 'docheinz', sammle: () => ($('q').value.trim() ? { v: 1, q: $('q').value } : null) });
}

start();
