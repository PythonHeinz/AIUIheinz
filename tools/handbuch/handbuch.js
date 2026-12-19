/* tools/handbuch/handbuch.js – Handbuch in der App lesen (Quelle: docs/benutzer/, Liste: docs/benutzer/manifest.json).
 * Je Kapitel: Lesen, „am Gerät geprüft“ markieren, Anmerkung notieren; „Prüfliste kopieren“ legt alles als Text in die Zwischenablage.
 * Einstellungen: Heinz.store('handbuch') (Schlüssel heinz.handbuch.*), nur kleine Daten. ES module, keine Kreise. */
import { HeinzMarkdown } from '/lib/shared/markdown.js';

const Heinz = window.Heinz;
const BASE = '/docs/benutzer/';
const D = {
    en: { sub: 'manual', ttl: 'Manual', intro: 'The manual is written in German so far. Mark a chapter as checked once you have followed it on the device, and note where the text and the app differ.', copy: 'Copy checklist', copied: 'Checklist copied.', back: 'List', done: 'Checked on the device', undone: 'Checked on the device ✓', noteL: 'Note (where text and app differ)', loading: 'Loading …', fail: 'The manual could not be loaded: {m}', stabil: 'stable', beta: 'beta', 'in-arbeit': 'in progress', partA: 'A · Understand', partB: 'B · Set up', partC: 'C · Use', partI: 'Index', partD: 'D · Reference', partE: 'E · Background', empty: 'No chapters found.', head: 'Manual checklist', byPart: 'By part', byTool: 'By tool', general: 'General: understand and set up', allTools: 'All tools' },
    de: { sub: 'handbuch', ttl: 'Handbuch', intro: 'Das Handbuch liegt bisher nur auf Deutsch vor. Markiere ein Kapitel als geprüft, sobald du es am Gerät nachvollzogen hast, und notiere, wo Text und App voneinander abweichen.', copy: 'Prüfliste kopieren', copied: 'Prüfliste kopiert.', back: 'Liste', done: 'Am Gerät geprüft', undone: 'Am Gerät geprüft ✓', noteL: 'Anmerkung (wo Text und App abweichen)', loading: 'Lade …', fail: 'Das Handbuch konnte nicht geladen werden: {m}', stabil: 'stabil', beta: 'beta', 'in-arbeit': 'in Arbeit', partA: 'A · Verstehen', partB: 'B · Einrichten', partC: 'C · Benutzen', partI: 'Index', partD: 'D · Nachschlagen', partE: 'E · Hintergrund', empty: 'Keine Kapitel gefunden.', head: 'Prüfliste Handbuch', byPart: 'Nach Teilen', byTool: 'Nach Werkzeugen', general: 'Allgemein: verstehen und einrichten', allTools: 'Alle Werkzeuge' }
};
const t = (k, v) => Heinz.t(D, k, v);
const store = Heinz.store('handbuch');
const $ = (id) => document.getElementById(id);
const state = { chapters: [], tools: [], cur: null, w: new URLSearchParams(location.search).get('w') || '' };
const PARTS = ['INDEX', 'A', 'B', 'C', 'D', 'E'];
const partKey = (id) => (id === 'INDEX' ? 'partI' : 'part' + id[0]);

const marks = () => store.get('marks', {});          // { id: { ok: bool, note: string } }
const mark = (id) => marks()[id] || { ok: false, note: '' };
function saveMark(id, patch) {
    const all = marks();
    all[id] = Object.assign(mark(id), patch);
    if (!all[id].ok && !all[id].note) delete all[id];
    store.set('marks', all);
}
const titleOf = (c) => (Heinz.lang === 'de' ? c.titel_de : c.titel_en) || c.titel_de;

const rowHtml = function (c) {
    const m = mark(c.id);
    return '<button type="button" class="hb-row' + (m.ok ? ' ok' : '') + '" data-id="' + Heinz.esc(c.id) + '"><span class="hb-id">' + Heinz.esc(c.id === 'INDEX' ? '≡' : c.id) + '</span><span class="hb-t">' + Heinz.esc(titleOf(c)) + '</span><span class="hb-st">' + (m.ok ? '✓ ' : '') + Heinz.esc(t(c.status)) + '</span></button>';
};
const nameOf = (w) => (Heinz.lang === 'de' ? w.de : w.en) || w.de;

function renderList() {
    $('ttl').textContent = t('ttl'); $('intro').textContent = t('intro'); $('copy-btn').textContent = t('copy');
    if (!state.chapters.length) { $('list').innerHTML = ''; $('sicht').innerHTML = ''; return; }
    const sicht = state.w ? 'tool' : (store.get('sicht', 'part'));
    $('sicht').innerHTML = state.w
        ? '<button type="button" class="pill" data-sicht="all">‹ ' + Heinz.esc(t('allTools')) + '</button>'
        : ['part', 'tool'].map((s) => '<button type="button" class="pill' + (sicht === s ? ' on' : '') + '" data-sicht="' + s + '">' + Heinz.esc(t(s === 'part' ? 'byPart' : 'byTool')) + '</button>').join('');
    let h = '';
    if (sicht === 'tool') {
        state.tools.filter((w) => !state.w || w.id === state.w).concat(state.w ? [] : [{ id: '', de: t('general'), en: t('general') }]).forEach(function (w) {
            const items = state.chapters.filter((c) => (c.werkzeug || '') === w.id);
            if (!items.length) return;
            h += '<div class="caps hb-h">' + Heinz.esc(nameOf(w)) + '</div>' + items.map(rowHtml).join('');
        });
    } else {
        PARTS.forEach(function (p) {
            const items = state.chapters.filter((c) => (c.id === 'INDEX' ? 'INDEX' : c.id[0]) === p);
            if (!items.length) return;
            h += '<div class="caps hb-h">' + Heinz.esc(t(p === 'INDEX' ? 'partI' : 'part' + p)) + '</div>' + items.map(rowHtml).join('');
        });
    }
    $('list').innerHTML = h;
}

function show(view) { $('list-view').hidden = view !== 'list'; $('read-view').hidden = view !== 'read'; window.scrollTo(0, 0); }

function renderCheck() {
    const m = mark(state.cur.id);
    $('done-btn').textContent = t(m.ok ? 'undone' : 'done'); $('done-btn').classList.toggle('on', m.ok);
    $('note-l').textContent = t('noteL'); $('back-btn').textContent = '‹ ' + t('back');
    if (document.activeElement !== $('note')) $('note').value = m.note || '';
}

async function openChapter(id, deep) {
    const c = state.chapters.find((x) => x.id === id); if (!c) return;
    if (deep) history.replaceState({ hb: 1, id: id, deep: 1 }, ''); else if (history.state && history.state.hb) history.replaceState({ hb: 1, id: id, deep: history.state.deep }, ''); else history.pushState({ hb: 1, id: id }, '');
    state.cur = c; show('read'); $('doc').textContent = t('loading');
    $('meta').textContent = c.id + ' · ' + t(c.status) + ' · ' + c.stand;
    renderCheck();
    try {
        const r = await fetch(BASE + c.file, { cache: 'no-cache' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const text = (await r.text()).replace(/^---\n[\s\S]*?\n---\n/, '');
        $('doc').innerHTML = linkIds(HeinzMarkdown.parse(text));
    } catch (e) { $('doc').textContent = t('fail', { m: e.message }); }
}

// Kapitel-ids im Text (A4, C3 …) werden zu Links, aber nur, wenn es das Kapitel gibt; Tags und Code bleiben unberührt.
function linkIds(html) {
    const known = new Set(state.chapters.map((c) => c.id));
    let inCode = 0;
    return html.split(/(<[^>]+>)/).map(function (part) {
        if (part[0] === '<') { if (/^<(code|pre|a)\b/.test(part)) inCode++; else if (/^<\/(code|pre|a)>/.test(part)) inCode = Math.max(0, inCode - 1); return part; }
        if (inCode) return part;
        return part.replace(/\b([A-E]\d{1,2})\b/g, function (m) { return known.has(m) ? '<a href="#" class="hb-ref" data-ref="' + m + '">' + m + '</a>' : m; });
    }).join('');
}

function checklist() {
    const lines = ['# ' + t('head'), ''];
    state.chapters.forEach(function (c) {
        const m = mark(c.id);
        if (!m.ok && !m.note) return;
        lines.push('- ' + c.id + ' ' + c.titel_de + ': ' + (m.ok ? 'am Gerät geprüft' : 'nicht geprüft') + (m.note ? ' – ' + m.note.replace(/\s+/g, ' ') : ''));
    });
    if (lines.length === 2) lines.push('(noch nichts markiert)');
    return lines.join('\n');
}

function wire() {
    $('sicht').addEventListener('click', function (e) {
        const b = e.target.closest('[data-sicht]'); if (!b) return;
        if (b.dataset.sicht === 'all') { state.w = ''; history.replaceState(null, '', location.pathname); store.set('sicht', 'tool'); } else store.set('sicht', b.dataset.sicht);
        renderList();
    });
    $('list').addEventListener('click', function (e) { const b = e.target.closest('.hb-row'); if (b) openChapter(b.dataset.id); });
    $('doc').addEventListener('click', function (e) { const a = e.target.closest('.hb-ref'); if (a) { e.preventDefault(); openChapter(a.dataset.ref); } });
    // Zurück aus einem Kapitel führt zur Kapitelliste, nicht aus dem Handbuch: Knopf, Pfeil der Kopfzeile und Zurück-Taste des Geräts
    const toList = function () { if (history.state && history.state.deep) history.replaceState(null, ''); show('list'); renderList(); };
    const inRead = function () { return !$('read-view').hidden; };
    // Direkt per Link geöffnetes Kapitel (?k=…): Zurück-Taste und Pfeil führen zur Seite davor (z. B. Kachel), der Knopf „Liste“ zur Kapitelliste
    $('back-btn').addEventListener('click', function () { if (history.state && history.state.hb && !history.state.deep) history.back(); else toList(); });
    window.addEventListener('popstate', function () { if (inRead()) toList(); });
    $('app-header').addEventListener('click', function (e) {
        const a = e.target.closest('a.ib'); if (!a || !inRead()) return;
        e.preventDefault(); if (history.state && history.state.hb) history.back(); else toList();
    });
    $('done-btn').addEventListener('click', function () { saveMark(state.cur.id, { ok: !mark(state.cur.id).ok }); renderCheck(); });
    $('note').addEventListener('input', function () { saveMark(state.cur.id, { note: $('note').value }); });
    $('copy-btn').addEventListener('click', function () {
        const txt = checklist();
        const done = () => { $('msg').textContent = t('copied'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { $('msg').textContent = txt; });
        else $('msg').textContent = txt;
    });
}

async function main() {
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    wire(); renderList();
    try {
        const r = await fetch(BASE + 'manifest.json', { cache: 'no-cache' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const mf = await r.json(); state.chapters = mf.chapters || []; state.tools = mf.werkzeuge || [];
        $('msg').textContent = state.chapters.length ? '' : t('empty');
    } catch (e) { $('msg').textContent = t('fail', { m: e.message }); }
    renderList();
    const want = new URLSearchParams(location.search).get('k');
    if (want) openChapter(want, true);
    Heinz.onLang(function () { renderList(); if (state.cur && !$('read-view').hidden) { renderCheck(); $('meta').textContent = state.cur.id + ' · ' + t(state.cur.status) + ' · ' + state.cur.stand; } });
    document.documentElement.setAttribute('data-hb', 'ready');
}
main();
