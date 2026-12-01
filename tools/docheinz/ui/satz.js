/* tools/docheinz/ui/satz.js – Bedienfeld für Satzspiegel und Aussehen (im Einstellungsblatt der Leseansicht).
 * Baut die Regler aus einer Tabelle; liest und schreibt Werte nur über die Schnittstelle api (Leseansicht hält die Daten):
 *   api = { t, get(k), set(k, v), scope(), setScope(book), reset(), profiles(), saveProfile(name), applyProfile(id), deleteProfile(id) } */
import { $ } from './base.js';
import { LIMITS } from '../mod/satz.js';
import { FONTS } from '../mod/schriften.js';

const PALETTE = {
    bgc: [['#fbfbf8', 'c_paper'], ['#f4ecd8', 'c_sepia'], ['#e9e4d6', 'c_cream'], ['#d8d8d4', 'c_gray'], ['#3a3a38', 'c_dgray'], ['#1c1c1a', 'c_dark'], ['#1e1913', 'c_warm'], ['#140f0a', 'c_ember'], ['#000000', 'c_black']],
    fgc: [['#1d1d1b', 'c_ink'], ['#3b3228', 'c_brown'], ['#4a4a46', 'c_dtext'], ['#000000', 'c_black'], ['#e6e2d8', 'c_ltext'], ['#c9c4b8', 'c_lgray'], ['#d9c7a0', 'c_candle'], ['#b8a98a', 'c_amber'], ['#a67c52', 'c_dim']],
};
// Fertige Farbpaare (Text auf Hintergrund): ein Tipp setzt beides; eigene Farben stehen hinter „Eigene Farben“
export const PRESETS = [
    ['pr_bw', '#000000', '#ffffff'], ['pr_paper', '#1d1d1b', '#fbfbf8'], ['pr_sepia', '#3b3228', '#f4ecd8'],
    ['pr_gray', '#1d1d1b', '#d8d8d4'], ['pr_candle', '#d9c7a0', '#1e1913'], ['pr_night', '#e6e2d8', '#1c1c1a'],
    ['pr_oled', '#c9c4b8', '#000000'], ['pr_green', '#33ff66', '#000000'], ['pr_amber', '#ffb000', '#000000'],
];
const THEME_OPTS = [['auto', 't_auto'], ['lt', 't_lt'], ['sepia', 't_sepia'], ['dk', 't_dk'], ['black', 't_black'], ['custom', 't_custom']];
const GROUPS = [
    { id: 'font', items: [{ k: 'size', step: 1, d: 0, label: 'r_size' }, { k: 'font', select: 'fonts', label: 'r_font' }, { k: 'theme', select: THEME_OPTS, label: 'r_theme' }] },
    { id: 'space', items: [{ k: 'lh', step: 0.05, d: 2 }, { k: 'ps', step: 0.05, d: 2 }, { k: 'ind', step: 0.1, d: 1 }] },
    { id: 'margin', items: [{ k: 'mx', step: 1, d: 0 }, { k: 'my', step: 1, d: 0 }, { k: 'maxw', step: 10, d: 0 }] },
    { id: 'cols', items: [{ k: 'cols', select: [[1, 'l_c1'], [2, 'l_c2']] }] },
    { id: 'text', items: [{ k: 'just', sw: 1 }, { k: 'hyph', sw: 1 }, { k: 'wid', sw: 1 }, { k: 'ws', step: 0.01, d: 2 }, { k: 'ls', step: 0.005, d: 3 }, { k: 'fw', step: 100, d: 0 }] },
    { id: 'color', items: [{ k: 'preset', presets: true }, { k: 'bri', step: 1, d: 0 }, { k: 'fgc', color: true }, { k: 'bgc', color: true }] },
];
const ALL = GROUPS.flatMap(g => g.items);
const INST = [];                                              // alle gebauten Bedienfelder: { api, root } (Leser und Menü)
const host = (root, id) => root.querySelector('[data-lk="' + id + '"]');

function row(it, API, root) {
    const t = API.t, sync = () => syncAll(false);
    if (it.sw) {          // Schalter in einer Katalogzeile (.row + .sw)
        const lab = document.createElement('label'); lab.className = 'row'; lab.dataset.k = it.k;
        const tx = document.createElement('span'); tx.className = 'tx'; tx.append(Object.assign(document.createElement('b'), { textContent: t(it.label || 'k_' + it.k) }));
        if (['just', 'hyph', 'wid'].includes(it.k)) tx.append(Object.assign(document.createElement('small'), { textContent: t('k_' + it.k + 'S') }));
        const sw = document.createElement('span'); sw.className = 'sw';
        const i = document.createElement('input'); i.type = 'checkbox'; i.addEventListener('change', () => { API.set(it.k, i.checked ? 1 : 0); sync(false); });
        sw.append(i, document.createElement('i'));
        lab.append(tx, sw);
        return lab;
    }
    if (it.presets) {
        const box = document.createElement('div'); box.className = 'dh-pres'; box.dataset.k = it.k;
        PRESETS.forEach(([key, fg, bg]) => {
            const b = document.createElement('button'); b.type = 'button'; b.className = 'dh-pre'; b.dataset.fg = fg; b.dataset.bg = bg;
            b.innerHTML = '<span class="s" style="background:' + bg + ';color:' + fg + '">Aa</span><small></small>'; b.lastChild.textContent = t(key);
            b.setAttribute('aria-label', t(key));
            b.addEventListener('click', () => { API.set('fgc', fg); API.set('bgc', bg); sync(); });
            box.appendChild(b);
        });
        return box;
    }
    const lab = document.createElement('label'); lab.className = 'fld'; lab.dataset.k = it.k;
    const head = document.createElement('span');
    head.append(Object.assign(document.createElement('span'), { textContent: t(it.label || 'k_' + it.k) }), document.createTextNode(' '), Object.assign(document.createElement('b'), { className: 'v' }));
    lab.appendChild(head);
    if (it.select) {
        const sel = document.createElement('select'); sel.className = 'sel';
        const lg = API.lang && API.lang() === 'de' ? 'de' : 'en', opts = it.select === 'fonts' ? FONTS.map(f => [f.id, f.label[lg]]) : it.select.map(([v, key]) => [v, t(key)]);
        opts.forEach(([v, text]) => sel.appendChild(Object.assign(document.createElement('option'), { value: v, textContent: text })));
        sel.addEventListener('change', () => { API.set(it.k, /^-?\d+(\.\d+)?$/.test(sel.value) ? +sel.value : sel.value); sync(false); });
        lab.appendChild(sel);
    } else if (it.color) {
        const box = document.createElement('div'); box.className = 'dh-sw';
        const row = document.createElement('div'); row.className = 'dh-swr';
        PALETTE[it.k].forEach(([hex, key]) => {
            const b = document.createElement('button'); b.type = 'button'; b.className = 'dh-swb'; b.dataset.c = hex;
            b.style.background = hex; b.title = t(key); b.setAttribute('aria-label', t(key) + ' ' + hex);
            b.addEventListener('click', () => { API.set(it.k, hex); sync(false); });
            row.appendChild(b);
        });
        const more = document.createElement('button'); more.type = 'button'; more.className = 'dh-swb dh-swm'; more.textContent = '…'; more.title = t('c_custom');
        more.setAttribute('aria-label', t('c_custom'));
        row.appendChild(more);
        const cust = document.createElement('div'); cust.className = 'dh-swc'; cust.hidden = true;
        const i = document.createElement('input'); i.type = 'color';
        i.addEventListener('input', () => { API.set(it.k, i.value); sync(false); });
        const hx = document.createElement('input'); hx.type = 'text'; hx.className = 'dh-hex'; hx.maxLength = 7; hx.placeholder = '#rrggbb'; hx.setAttribute('aria-label', t('c_hex'));
        hx.addEventListener('change', () => { let v = hx.value.trim(); if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v; if (/^#[0-9a-f]{6}$/i.test(v)) { API.set(it.k, v.toLowerCase()); } sync(false); });
        cust.append(i, hx);
        more.addEventListener('click', () => { cust.hidden = !cust.hidden; });
        box.append(row, cust);
        lab.appendChild(box);
    } else {
        const i = document.createElement('input'); i.type = 'range'; i.min = LIMITS[it.k][0]; i.max = LIMITS[it.k][1]; i.step = it.step;
        i.addEventListener('input', () => { API.set(it.k, +i.value); sync(false); });
        lab.appendChild(i);
    }
    return lab;
}

export function buildLookUi(api, root = $('r-set')) {
    const at = INST.findIndex(x => x.root === root); if (at >= 0) INST.splice(at, 1);
    INST.push({ api, root });
    const t = api.t, mine = root.id === 'r-set';                // die festen Kennungen (prof-name …) nur im Leser
    for (const g of GROUPS) {
        const h = host(root, g.id); if (!h) continue; h.textContent = ''; g.items.forEach(it => h.appendChild(row(it, api, root)));
        if (g.id === 'color') {                                   // eigene Farben hinter einem Knopf, damit die Seite nicht überladen wirkt
            const adv = document.createElement('div'); adv.className = 'dh-adv'; adv.hidden = true;
            h.querySelectorAll('label[data-k=fgc], label[data-k=bgc]').forEach(l => adv.appendChild(l));
            const more = document.createElement('button'); more.type = 'button'; more.className = 'pill dh-advb'; more.textContent = t('c_own') + ' …'; more.setAttribute('aria-expanded', 'false');
            more.addEventListener('click', () => { adv.hidden = !adv.hidden; more.setAttribute('aria-expanded', adv.hidden ? 'false' : 'true'); });
            h.append(more, adv);
        }
    }
    const h = host(root, 'prof'); if (!h) { syncAll(); return; } h.textContent = '';
    const f = document.createElement('div'); f.className = 'dh-pform';
    const n = document.createElement('input'); n.type = 'text'; if (mine) n.id = 'prof-name'; n.maxLength = 40; n.placeholder = t('l_pname');
    const s = document.createElement('button'); s.type = 'button'; s.className = 'pill'; if (mine) s.id = 'prof-save'; s.textContent = t('l_psave');
    s.addEventListener('click', () => { const v = n.value.trim(); if (!v) return; api.saveProfile(v); n.value = ''; syncAll(); });
    f.append(n, s);
    const list = document.createElement('div'); list.className = 'dh-plist'; if (mine) list.id = 'prof-list';
    h.append(f, list);
    syncAll();
}

export function sync(full = true) { syncAll(full); }
function syncAll(full = true) { INST.forEach(x => syncOne(x.api, x.root, full)); }
function syncOne(API, root, full) {
    const t = API.t;
    root.querySelectorAll('[data-k]').forEach(l => {
        const k = l.dataset.k, v = API.get(k), it = ALL.find(x => x.k === k);
        if (!it) return;
        if (it.presets) {
            const fg = String(API.get('fgc')).toLowerCase(), bg = String(API.get('bgc')).toLowerCase();
            let hit = false; l.querySelectorAll('.dh-pre').forEach(b => { const on = b.dataset.fg === fg && b.dataset.bg === bg; if (on) hit = true; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
            const more = l.parentElement && l.parentElement.querySelector('.dh-advb'); if (more) more.classList.toggle('acc', !hit);
            return;
        }
        const out = l.querySelector('.v');
        if (it.sw) l.querySelector('input').checked = !!+v;
        else if (it.select) l.querySelector('select').value = String(v);
        else if (it.color) {
            const c = String(v).toLowerCase();
            l.querySelectorAll('.dh-swb[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === c));
            l.querySelector('input[type=color]').value = c; const hx = l.querySelector('.dh-hex'); if (hx !== document.activeElement) hx.value = c;
            if (out) out.textContent = c;
        }
        else { const i = l.querySelector('input'); if (full || i !== document.activeElement) i.value = v; if (out) out.textContent = it.color ? '' : (+v).toFixed(it.d); }
    });
    const list = root.querySelector('.dh-plist');
    if (list && full) {
        list.textContent = '';
        const ps = API.profiles();
        if (!ps.length) list.appendChild(Object.assign(document.createElement('p'), { className: 'help', textContent: t('l_pnone') }));
        ps.forEach(p => {
            const r = document.createElement('div'); r.className = 'dh-prow';
            const a = document.createElement('button'); a.type = 'button'; a.textContent = p.name; a.dataset.id = p.id; a.addEventListener('click', () => { API.applyProfile(p.id); syncAll(); });
            const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', t('l_pdel')); x.addEventListener('click', () => { API.deleteProfile(p.id); syncAll(); });
            r.append(a, x); list.appendChild(r);
        });
    }
}
