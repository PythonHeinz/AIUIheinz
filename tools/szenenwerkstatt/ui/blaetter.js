/* tools/szenenwerkstatt/ui/blaetter.js – kleine Ebenen: Namensdialog fürs Stück und das Menü „⋯“ der Stück-Seite. */
import { t } from './i18n.js';
import * as M from '../mod/daten.js';

const esc = (s) => Heinz.esc(String(s === undefined || s === null ? '' : s));
let H = null, dlg = null;      // dlg: { id } – leere id: neues Stück
export function einrichten(helfer) { H = helfer; }

const huelle = document.createElement('div');
huelle.id = 'sz-dlg'; huelle.hidden = true;
huelle.innerHTML = '<form class="sz-dlg-feld" role="dialog" aria-modal="true" aria-labelledby="sz-dlg-titel"><h3 id="sz-dlg-titel"></h3><input class="inp" type="text" id="sz-dlg-text" autocomplete="off" maxlength="80">' +
    '<div class="sz-dlg-knoepfe"><button class="pill" type="button" id="sz-dlg-ab"></button><button class="pill sz-ed-ok" type="submit" id="sz-dlg-ok"></button></div></form>';
document.body.appendChild(huelle);
const $ = (id) => document.getElementById(id);

export function name(id) {
    const st = id ? M.lesen().stuecke.find((s) => s.id === id) : null;
    dlg = { id: id || '' };
    $('sz-dlg-titel').textContent = t(id ? 'umbenennen' : 'stueckNeu');
    $('sz-dlg-text').value = st ? st.name : '';
    $('sz-dlg-text').placeholder = t('stueckPlatz'); $('sz-dlg-text').setAttribute('aria-label', t('stueckName'));
    $('sz-dlg-ab').textContent = t('abbrechen'); $('sz-dlg-ok').textContent = t(id ? 'speichern' : 'erstellen');
    huelle.hidden = false; history.pushState({ dlg: 1 }, ''); $('sz-dlg-text').focus();      // im selben Tipp, damit die Tastatur aufgeht
}
huelle.addEventListener('click', (e) => { if (e.target === huelle || e.target.id === 'sz-dlg-ab') history.back(); });
huelle.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = $('sz-dlg-text').value.replace(/\s+/g, ' ').trim(), o = dlg;
    if (!o || !text) return;
    const neu = o.id ? null : M.neuesStueck(text);
    if (!await H.schreiben((d) => { if (neu) d.stuecke.push(neu); else d.stuecke.find((s) => s.id === o.id).name = text; })) return;
    if (neu) window.addEventListener('popstate', () => { location.hash = 'stueck/' + neu.id; }, { once: true });      // erst den Dialog schließen, dann ins Stück
    schliesse(); history.back(); if (!neu) H.nachziehen();
});

/* ---------- Menü „⋯“ ---------- */
export const menueKnopf = () => '<button class="pill sz-rechts sz-punkte" type="button" id="sz-menue" aria-haspopup="true" aria-expanded="false" aria-label="' + t('menue') + '">⋯</button>';
const menue = document.createElement('div');
menue.id = 'sz-mn'; menue.hidden = true; menue.setAttribute('role', 'menu');
document.body.appendChild(menue);
let stueckId = '';
export function oeffneMenue(knopf, id) {
    if (!menue.hidden) { menueZu(); return; }
    stueckId = id;
    menue.innerHTML = [['um', 'umbenennen'], ['doppeln', 'duplizieren'], ['weg', 'loeschen']].map(([a, k]) => '<button type="button" role="menuitem" data-mn="' + a + '">' + t(k) + '</button>').join('');
    const r = knopf.getBoundingClientRect();
    menue.style.top = (r.bottom + 6) + 'px'; menue.style.right = Math.max(8, document.documentElement.clientWidth - r.right) + 'px';
    menue.hidden = false; knopf.setAttribute('aria-expanded', 'true');
}
function menueZu() { menue.hidden = true; const k = $('sz-menue'); if (k) k.setAttribute('aria-expanded', 'false'); }
document.addEventListener('click', (e) => { if (!menue.hidden && !menue.contains(e.target) && !e.target.closest('#sz-menue')) menueZu(); });
window.addEventListener('scroll', menueZu, { passive: true });
menue.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-mn]');
    if (!b) return;
    const id = stueckId, a = b.dataset.mn;
    if (a === 'um') { menueZu(); name(id); return; }
    if (a === 'doppeln') {
        const alt = M.lesen().stuecke.find((s) => s.id === id);
        let neu = '';
        if (await H.schreiben((d) => { neu = M.doppleStueck(d, id, t('kopieName', { n: alt.name })); })) { menueZu(); location.hash = 'stueck/' + neu; }
        return;
    }
    if (!b.dataset.sicher) {      // zweiter Tipp löscht
        const n = M.lesen().szenen.filter((s) => s.stueck === id).length;
        b.dataset.sicher = '1'; b.textContent = t(n === 0 ? 'stueckWegSicher' : n === 1 ? 'stueckWegSzene' : 'stueckWegSzenen', { n }); return;
    }
    if (await H.schreiben((d) => { M.loescheStueck(d, id); })) { menueZu(); history.replaceState(null, '', '#stuecke'); H.nachziehen(); }
});

export function schliesse() { dlg = null; huelle.hidden = true; menueZu(); }
