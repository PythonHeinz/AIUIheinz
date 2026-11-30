/* tools/docheinz/ui/notizen.js – Übersicht aller Markierungen und Notizen über alle Bücher (Logik in ../mod/sammlung.js).
 * initNotes({ t, books, open, save }) einmal beim Start; renderNotes() nach jeder Änderung der Liste.
 *   open(bookId, jumpTo) öffnet das Buch an der Stelle; save(bookId, marks) speichert die geänderten Markierungen des Buchs. */
import { $, HeinzPostfach } from './base.js';
import { collect, markTags, filterItems, groupItems, countBy, toMarkdownAll } from '../mod/sammlung.js';
import { COLORS, updateMark, removeMark } from '../mod/markierung.js';
import { parseTags } from '../mod/bibliothek.js';

const S = { env: null, open: false, q: '', color: '', tag: '', notesOnly: false, by: 'book', edit: '' };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, data) => { const b = el('button', cls, text); b.type = 'button'; Object.assign(b.dataset, data || {}); return b; };
const xBtn = (label, data) => { const b = btn('ibtn dh-x', '', data); b.setAttribute('aria-label', label); b.title = label; b.innerHTML = '<svg class="i"><use href="../../lib/icons.svg#i-x"/></svg>'; return b; };
const labels = () => { const t = S.env.t; return { title: t('nt_mdTitle'), color: COLORS.map(c => t('mk_' + c)), note: t('m_noteL'), ai: t('mk_ai'), pageNote: t('mk_pn'), untagged: t('nt_untagged'), count: t('nt_mdCount') }; };
const current = () => filterItems(collect(S.env.books()), { q: S.q, color: S.color, tag: S.tag, notesOnly: S.notesOnly });
export const markdown = () => toMarkdownAll(current(), S.by, labels());

export function renderNotes(keepFocus) {
    const box = $('notes'); if (!box || !S.env) return;
    box.hidden = !S.open;
    if (!S.open) { box.textContent = ''; return; }
    const t = S.env.t, all = collect(S.env.books()), allTags = markTags(all);
    const base = filterItems(all, { q: S.q, color: S.color, notesOnly: S.notesOnly }), tags = markTags(base);
    if (S.tag && !tags.some(x => x.tag.toLowerCase() === S.tag.toLowerCase())) S.tag = '';
    const items = filterItems(all, { q: S.q, color: S.color, tag: S.tag, notesOnly: S.notesOnly }), c = countBy(items);
    const hadFocus = keepFocus && document.activeElement && document.activeElement.id === 'nt-q', pos = hadFocus ? document.activeElement.selectionStart : 0;
    box.textContent = '';
    const head = el('div', 'dh-fth'); head.append(el('b', '', t('nt_title')), xBtn(t('ft_close'), { nt: 'close' })); box.appendChild(head);
    if (!all.length) { box.appendChild(el('p', 'help', t('nt_none'))); return; }
    const q = el('input', 'inp'); q.id = 'nt-q'; q.type = 'search'; q.autocomplete = 'off'; q.spellcheck = false; q.placeholder = t('nt_search'); q.value = S.q; box.appendChild(q);
    const cols = el('div', 'dh-chips dh-ntcrow');
    cols.appendChild(btn('pill' + (!S.color ? ' acc' : ''), t('tg_all'), { ntc: '' }));
    COLORS.forEach((k, i) => { const b = btn('dh-ntc c' + i + (S.color === k ? ' on' : ''), '', { ntc: k }); b.setAttribute('aria-label', t('mk_' + k)); b.title = t('mk_' + k); b.setAttribute('aria-pressed', S.color === k ? 'true' : 'false'); cols.appendChild(b); });
    cols.appendChild(btn('pill' + (S.notesOnly ? ' acc' : ''), t('mk_onlyN'), { nt: 'notes' }));
    box.appendChild(cols);
    const view = el('div', 'dh-viewrow');
    const sel = el('select', 'sel dh-tagsel'); sel.id = 'nt-tag'; sel.setAttribute('aria-label', t('tg_btn'));
    const o0 = el('option', '', t('nt_allTags') + ' · ' + base.length); o0.value = ''; sel.appendChild(o0);
    tags.forEach(x => { const o = el('option', '', '#' + x.tag + ' · ' + x.count); o.value = x.tag; sel.appendChild(o); });
    sel.value = S.tag; if (tags.length || S.tag) view.appendChild(sel);
    const sw = el('label', 'dh-swl'); sw.append(el('span', S.by === 'book' ? 'on' : '', t('nt_byBook')));
    const tg = el('span', 'sw'); const cb = document.createElement('input'); cb.type = 'checkbox'; cb.id = 'nt-by'; cb.checked = S.by === 'tag'; cb.setAttribute('aria-label', t('nt_by'));
    tg.append(cb, document.createElement('i')); sw.append(tg, el('span', S.by === 'tag' ? 'on' : '', t('nt_byTag'))); view.appendChild(sw);
    const ex = el('div', 'dh-nactrow'), ico = (n) => '<svg class="i"><use href="../../lib/icons.svg#' + n + '"/></svg>';
    const pc = btn('dh-rbtn', '', { nt: 'copy' }), ps = btn('dh-rbtn acc', '', { nt: 'save' }), pw = btn('dh-rbtn', '', { nt: 'sendall' });
    pc.innerHTML = ico('i-copy'); ps.innerHTML = ico('i-download'); pw.innerHTML = ico('i-help-send');
    pc.title = pc.ariaLabel = t('m_copyMd'); ps.title = ps.ariaLabel = t('m_export'); pw.title = pw.ariaLabel = t('nt_sendAll', { n: items.length });
    const cnt = el('p', 'help', t('nt_count', { n: c.marks, b: c.books, m: c.notes })), rb = el('div', 'dh-ract'); rb.append(pc, ps, pw);
    ex.append(cnt, rb);
    box.appendChild(view); box.appendChild(ex);
    for (const g of groupItems(items, S.by)) {
        const title = S.by === 'book' ? g.title : S.by === 'tag' ? (g.key === '' ? t('nt_untagged') : '#' + g.title) : g.key === 'pn' ? t('mk_pn') : t('mk_' + g.key);
        box.appendChild(el('div', 'dh-group', title + ' · ' + g.items.length));
        g.items.forEach(({ book, mark: m }) => {
            const id = book.id + '|' + m.id, row = el('div', 'dh-ni ' + (m.pn ? 'cp' : 'c' + m.color) + (S.edit === id ? ' ed' : ''));
            const b = btn('dh-mq ' + (m.pn ? 'cp' : 'c' + m.color), '', { nt: 'go', b: book.id, m: m.id });
            b.append(el('span', 'q', m.pn ? (m.text ? m.text + ' …' : '') : m.text), el('small', '', (S.by === 'book' ? '' : book.title + ' · ') + (m.pn ? t('mk_pn') + ' · ' : '') + t('r_part', { n: m.ch + 1 })));
            if (m.note) b.appendChild(el('span', 'n', (m.ai ? t('mk_ai') + ': ' : '') + m.note));
            if ((m.tags || []).length) b.appendChild(el('small', 'dh-tags', m.tags.map(x => '#' + x).join(' ')));
            b.classList.add('dh-cmp');
            row.appendChild(b);
            const side = el('div', 'dh-nside'), mk = (cls, d, icon, label) => { const x = btn(cls, icon ? '' : '#', Object.assign({ nt: d, id }, {})); x.setAttribute('aria-label', label); x.title = label; if (icon) x.innerHTML = '<svg class="i"><use href="../../lib/icons.svg#' + icon + '"/></svg>'; return x; };
            side.append(mk('ibtn dh-tgbtn', 'tg', '', t('tg_btn')), mk('ibtn', 'cp1', 'i-copy', t('m_copyMd')), mk('ibtn', 'sv1', 'i-download', t('m_export')), mk('ibtn', 'send', 'i-help-send', t('nt_send')), mk('ibtn', 'del', 'i-trash', t('mk_del')));
            row.appendChild(side);
            if (S.edit === id) {
                const ed = el('div', 'dh-nedit'), inp = el('input', 'inp'); inp.id = 'nt-tg'; inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.placeholder = t('tg_phM'); inp.value = (m.tags || []).join(', ');
                inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveTags(book.id, m.id, inp.value); });
                const used = (S.env.suggest ? S.env.suggest() : allTags.map(x => x.tag)).filter(x => !(m.tags || []).some(c => c.toLowerCase() === x.toLowerCase())).slice(0, 10), chips = el('div', 'dh-chips');
                used.forEach(x => chips.appendChild(btn('pill', '#' + x, { nt: 'tgadd', tag: x })));
                chips.appendChild(btn('pill', t('tm_all'), { nt: 'tgman' }));
                const bt = el('div', 'dh-xb'); bt.append(btn('pill', t('delNo'), { nt: 'tgno' }), btn('pill acc', t('tg_ok'), { nt: 'tgok', b: book.id, m: m.id }));
                ed.append(chips, inp, el('small', 'help', t('tm_limitN')), bt); row.appendChild(ed);
            }
            box.appendChild(row);
        });
    }
    if (!items.length) box.appendChild(el('p', 'help', t('nt_empty')));
    if (hadFocus) { const n = $('nt-q'); n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* ok */ } }
}

// ---- An WikiHeinz senden: legt einen Merkzettel ins Postfach; WikiHeinz fragt vor dem Übernehmen (Stufe 4 des Strangs AIUIheinz-Wissen) ----
export function zettelVon(book, m, t) {
    const h = { buch: book.title || '', autor: book.author || '', kapitel: m.pn ? t('mk_pn') : t('r_part', { n: (m.ch || 0) + 1 }) };
    const daten = { titel: book.title || '', zitat: m.text || '', herkunft: h };
    if (m.note) daten.notiz = (m.ai ? t('mk_ai') + ': ' : '') + m.note;
    if ((m.tags || []).length) daten.tags = m.tags.slice();
    return daten;
}
async function sende(items) {
    const t = S.env.t; let ok = 0, voll = false, lang = false;
    for (const { book, mark } of items) {
        const daten = zettelVon(book, mark, t);
        if (!daten.zitat && !daten.notiz) continue;
        let r; try { r = await HeinzPostfach.legen('wikiheinz', 'zitat', daten, { von: 'docheinz' }); } catch { r = { zustand: 'fehler' }; }
        if (r.zustand === 'abgelegt') ok++; else if (r.zustand === 'voll') { voll = true; break; } else if (r.zustand === 'zu-lang') lang = true;
    }
    if (voll) S.env.say(t('nt_full') + (ok ? ' ' + t('nt_sentN', { n: ok }) : ''), 'warn');
    else if (ok) S.env.say(ok === 1 && !lang ? t('nt_sent') : t('nt_sentN', { n: ok }) + (lang ? ' ' + t('nt_tooLong') : ''), 'ok');
    else S.env.say(lang ? t('nt_tooLong') : t('nt_sendFail'), 'warn');
}

async function saveTags(bookId, markId, text) {
    const b = S.env.books().find(x => x.id === bookId); if (!b) return;
    b.marks = updateMark(b.marks, markId, { tags: parseTags(text) });
    await S.env.save(bookId, b.marks);
    S.edit = ''; S.env.refresh();
}

function download(name, text) {
    const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }));
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}

export function setNotesOpen(on) { S.open = !!on; renderNotes(); }
export function initNotes(env) {
    S.env = env;
    const box = $('notes');
    box.addEventListener('input', (e) => { if (e.target.id === 'nt-q') { S.q = e.target.value; renderNotes(true); } });
    box.addEventListener('change', (e) => { if (e.target.id === 'nt-tag') { S.tag = e.target.value; renderNotes(); } else if (e.target.id === 'nt-by') { S.by = e.target.checked ? 'tag' : 'book'; renderNotes(); } });
    box.addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b) return;
        const d = b.dataset;
        if ('ntc' in d) { S.color = d.ntc; renderNotes(); }
        else if (d.nt === 'close') document.dispatchEvent(new CustomEvent('dh-view', { detail: 'lib' }));
        else if (d.nt === 'tgman') document.dispatchEvent(new CustomEvent('dh-menu', { detail: 'tags' }));
        else if (d.nt === 'notes') { S.notesOnly = !S.notesOnly; renderNotes(); }
        else if (d.nt === 'copy') { try { await navigator.clipboard.writeText(markdown()); S.env.say(S.env.t('nt_copied'), 'ok'); } catch { S.env.say(S.env.t('nt_copyFail'), 'warn'); } }
        else if (d.nt === 'save') download('docheinz-notizen.md', markdown());
        else if (d.nt === 'go') { const bk = S.env.books().find(x => x.id === d.b), m = bk && bk.marks.find(x => x.id === d.m); if (m) S.env.open(d.b, m.pn ? { ch: m.ch, frac: m.frac || 0 } : { ch: m.ch, start: m.start, len: m.len }); }
        else if (d.nt === 'send') { const [bid, mid] = d.id.split('|'), it = collect(S.env.books()).find(x => x.book.id === bid && x.mark.id === mid); if (it) await sende([it]); }
        else if (d.nt === 'sendall') await sende(current());
        else if (d.nt === 'tg') { S.edit = S.edit === d.id ? '' : d.id; renderNotes(); const i = $('nt-tg'); if (i) { i.focus(); const row = i.closest('.dh-ni'); [0, 400].forEach(ms => setTimeout(() => { try { row.scrollIntoView({ block: 'start' }); } catch { /* ok */ } }, ms)); } }
        else if (d.nt === 'cp1' || d.nt === 'sv1') {
            const [bid, mid] = d.id.split('|'), it = collect(S.env.books()).find(x => x.book.id === bid && x.mark.id === mid); if (!it) return;
            const md = toMarkdownAll([it], S.by, labels());
            if (d.nt === 'sv1') download('docheinz-notiz.md', md);
            else { try { await navigator.clipboard.writeText(md); S.env.say(S.env.t('nt_copied'), 'ok'); } catch { S.env.say(S.env.t('nt_copyFail'), 'warn'); } }
        }
        else if (d.nt === 'tgno') { S.edit = ''; renderNotes(); }
        else if (d.nt === 'tgok') saveTags(d.b, d.m, $('nt-tg').value);
        else if (d.nt === 'tgadd') { const i = $('nt-tg'); i.value = parseTags(i.value + ',' + d.tag).join(', '); i.focus(); }
        else if (d.nt === 'del') { const [bid, mid] = d.id.split('|'), bk = S.env.books().find(x => x.id === bid); if (bk) { bk.marks = removeMark(bk.marks, mid); await S.env.save(bid, bk.marks); S.env.refresh(); } }
    });
}
