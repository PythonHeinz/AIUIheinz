/* tools/docheinz/ui/schlagwort.js – Verwaltung der gemeinsamen Schlagwörter (Bücher und Notizen), Logik in ../mod/schlagwort.js.
 * initTags({ t, say, books, registry, setRegistry, save, refresh }) einmal beim Start; setTagsOpen(on) zeigt/versteckt das Feld #tagman. */
import { $ } from './base.js';
import { tagStats, addToRegistry, renameTag, removeTag } from '../mod/schlagwort.js';
import { MAX_TAGS, MAX_TAG_LEN } from '../mod/bibliothek.js';
import { MAX_MARK_TAGS } from '../mod/schlagwort.js';

const S = { env: null, open: false, edit: '', del: '' };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, data) => { const b = el('button', cls, text); b.type = 'button'; Object.assign(b.dataset, data || {}); return b; };
const icon = (cls, name, label, data) => { const b = btn(cls, '', data); b.setAttribute('aria-label', label); b.title = label; b.innerHTML = '<svg class="i"><use href="../../lib/icons.svg#' + name + '"/></svg>'; return b; };

export function renderTags() {
    const box = $('tagman'); if (!box || !S.env) return;
    box.hidden = !S.open; box.textContent = '';
    if (!S.open) return;
    const t = S.env.t, stats = tagStats(S.env.books(), S.env.registry());
    const head = el('div', 'dh-fth'); head.append(el('b', '', t('tm_title')), icon('ibtn dh-x', 'i-x', t('ft_close'), { tm: 'close' })); box.appendChild(head);
    box.appendChild(el('p', 'help', t('tm_help', { a: MAX_TAGS, b: MAX_MARK_TAGS, c: MAX_TAG_LEN })));
    const add = el('div', 'dh-tmadd'), inp = el('input', 'inp'); inp.id = 'tm-new'; inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.placeholder = t('tm_new'); inp.maxLength = 80;
    add.append(inp, icon('ibtn', 'i-plus', t('tm_add'), { tm: 'add' })); box.appendChild(add);
    if (!stats.length) box.appendChild(el('p', 'help', t('tm_empty')));
    for (const x of stats) {
        const row = el('div', 'dh-tmrow');
        if (S.edit === x.tag) {
            const i2 = el('input', 'inp'); i2.id = 'tm-ren'; i2.type = 'text'; i2.value = x.tag; i2.maxLength = 80; i2.spellcheck = false;
            row.append(i2, btn('pill acc', 'OK', { tm: 'rok', tag: x.tag }), btn('pill', t('delNo'), { tm: 'rno' }));
        } else if (S.del === x.tag) {
            row.classList.add('ask');
            row.append(el('span', 'tx', t('tm_delAsk', { t: x.tag, b: x.books, m: x.marks })), btn('pill', t('delNo'), { tm: 'dno' }), btn('pill acc', t('tm_del'), { tm: 'dok', tag: x.tag }));
        } else {
            const tx = el('span', 'tx'); tx.append(el('b', '', '#' + x.tag), el('small', '', x.free ? t('tm_free') : t('tm_counts', { b: x.books, m: x.marks })));
            const acts = el('span', 'dh-dacts'); acts.append(icon('ibtn', 'i-pencil', t('d_ren'), { tm: 'ren', tag: x.tag }), icon('ibtn', 'i-trash', t('tm_del'), { tm: 'del', tag: x.tag }));
            row.append(tx, acts);
        }
        box.appendChild(row);
    }
}

async function patchAll(patches) {
    for (const p of patches) { const { id, ...rest } = p; await S.env.save(id, rest); }
}
async function doRename(from, to) {
    const r = renameTag(S.env.books(), S.env.registry(), from, to); if (!r.tag) { S.edit = ''; renderTags(); return; }
    await patchAll(r.patches); S.env.setRegistry(r.registry);
    S.edit = ''; S.env.refresh(); renderTags();
    S.env.say(r.merged ? S.env.t('tm_merged', { t: r.tag }) : S.env.t('tm_renamed'), 'ok');
}
function addNew() {
    const i = $('tm-new'); if (!i || !i.value.trim()) return;
    S.env.setRegistry(addToRegistry(S.env.registry(), i.value)); renderTags(); const n = $('tm-new'); if (n) n.focus();
}

export function setTagsOpen(on) { S.open = !!on; if (!on) { S.edit = ''; S.del = ''; } renderTags(); }
export function initTags(env) {
    S.env = env;
    const box = $('tagman');
    box.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        if (e.target.id === 'tm-new') addNew(); else if (e.target.id === 'tm-ren') doRename(S.edit, e.target.value);
    });
    box.addEventListener('click', async (e) => {
        const b = e.target.closest('button[data-tm]'); if (!b) return;
        const d = b.dataset;
        if (d.tm === 'close') document.dispatchEvent(new CustomEvent('dh-view', { detail: 'lib' }));
        else if (d.tm === 'add') addNew();
        else if (d.tm === 'ren') { S.edit = d.tag; S.del = ''; renderTags(); const i = $('tm-ren'); if (i) { i.focus(); i.select(); } }
        else if (d.tm === 'rno') { S.edit = ''; renderTags(); }
        else if (d.tm === 'rok') {
            const v = $('tm-ren').value;
            if (renameTag(S.env.books(), S.env.registry(), d.tag, v).merged && !S.mergeOk) { S.mergeOk = true; S.env.say(S.env.t('tm_mergeAsk', { t: v.trim() }), 'warn'); return; }
            S.mergeOk = false; await doRename(d.tag, v);
        }
        else if (d.tm === 'del') { S.del = d.tag; S.edit = ''; renderTags(); }
        else if (d.tm === 'dno') { S.del = ''; renderTags(); }
        else if (d.tm === 'dok') {
            const r = removeTag(S.env.books(), S.env.registry(), d.tag); await patchAll(r.patches); S.env.setRegistry(r.registry);
            S.del = ''; S.env.refresh(); renderTags(); S.env.say(S.env.t('tm_removed'), 'ok');
        }
    });
}
