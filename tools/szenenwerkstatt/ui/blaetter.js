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
export const menueKnopf = () => '<button class="sz-kik sz-rechts sz-punkte" type="button" id="sz-menue" aria-haspopup="true" aria-expanded="false" aria-label="' + t('menue') + '">⋯</button>';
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

export function schliesse() { dlg = null; huelle.hidden = true; menueZu(); const b = $('sz-fblatt'); if (b) b.hidden = true; }

/* ---------- „Figur hinzufügen“: Blatt von unten wie bei den Modellen ---------- */
const blatt = document.createElement('div');
blatt.id = 'sz-fblatt'; blatt.className = 'sz-blatt'; blatt.hidden = true;
blatt.innerHTML = '<div class="sz-mfeld" role="dialog" aria-modal="true" aria-labelledby="sz-ftitel"><span class="sz-griff"></span><div class="sz-ed-kopf"><h3 id="sz-ftitel"></h3><button class="pill sz-ed-x" type="button" id="sz-fzu"></button></div>' +
    '<input class="inp" type="text" id="sz-fsuche" autocomplete="off" autocapitalize="off" spellcheck="false"><div id="sz-fliste" class="sz-blattliste"></div></div>';
document.body.appendChild(blatt);
let ziel = '';      // Stück, dessen Besetzung ergänzt wird

function hoehe() { const v = window.visualViewport; if (v) { blatt.style.height = v.height + 'px'; blatt.style.top = v.offsetTop + 'px'; } }
if (window.visualViewport) { visualViewport.addEventListener('resize', hoehe); visualViewport.addEventListener('scroll', hoehe); }
function liste() {
    const d = M.lesen(), dabei = d.stuecke.find((s) => s.id === ziel).besetzung;
    const woerter = $('sz-fsuche').value.toLowerCase().split(/\s+/).filter(Boolean);
    const treffer = d.figuren.filter((f) => woerter.every((w) => (f.name + ' ' + (f.unterzeile || '')).toLowerCase().includes(w))).sort((a, b) => dabei.includes(a.id) - dabei.includes(b.id));
    $('sz-fliste').innerHTML = treffer.map((f) => {
        const drin = dabei.includes(f.id), unter = [f.unterzeile, drin ? t('bereits') : ''].filter(Boolean).join(' · ');
        return '<button type="button" class="sz-mein' + (drin ? ' sz-drin' : '') + '" data-' + (drin ? 'figur-raus' : 'figur') + '="' + esc(f.id) + '"><i class="sz-farbpunkt" style="--mc:' + M.farbe(d, f.id) + '"></i><span><b>' + esc(f.name) + '</b>' + (unter ? '<small>' + esc(unter) + '</small>' : '') + '</span>' + (drin ? '<em class="sz-rausk">' + esc(t('rausK')) + '</em>' : '') + '</button>';
    }).join('') || '<small class="help">' + t('keinTreffer') + '</small>';
}
export function figurWahl(stId) {
    ziel = stId;
    $('sz-ftitel').textContent = t('figurDazu'); $('sz-fzu').innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'; $('sz-fzu').setAttribute('aria-label', t('schliessen'));
    $('sz-fsuche').value = ''; $('sz-fsuche').placeholder = t('sucheName'); $('sz-fsuche').setAttribute('aria-label', t('sucheName'));
    liste(); blatt.hidden = false; hoehe(); $('sz-fliste').scrollTop = 0; history.pushState({ fig: 1 }, '');
}
$('sz-fsuche').addEventListener('input', () => { liste(); $('sz-fliste').scrollTop = 0; });
blatt.addEventListener('click', async (e) => {
    if (e.target === blatt || e.target.closest('#sz-fzu')) { history.back(); return; }
    const r = e.target.closest('[data-figur-raus]');
    if (r) { await herausnehmen(ziel, r.dataset.figurRaus); liste(); return; }
    const b = e.target.closest('[data-figur]');
    if (!b || b.disabled) return;
    if (!await H.schreiben((d) => { M.besetze(d, ziel, b.dataset.figur); })) return;
    blatt.hidden = true; history.back(); H.nachziehen();
});

/* ---------- „Rückgängig“ nach dem × an einer Figur ---------- */
const banner = document.createElement('div');
banner.id = 'sz-zurueckholen'; banner.hidden = true; banner.setAttribute('role', 'status');
document.body.appendChild(banner);
let weg = null, uhr = 0;
export async function herausnehmen(stId, figId) {
    const d = M.lesen(), platz = d.stuecke.find((s) => s.id === stId).besetzung.indexOf(figId), f = M.finde(d, figId);
    if (platz < 0 || !await H.schreiben((x) => { const st = x.stuecke.find((s) => s.id === stId); st.besetzung = st.besetzung.filter((i) => i !== figId); })) return;
    weg = { stId, figId, platz };
    banner.innerHTML = '<span>' + esc(t('entfernt', { n: f.name })) + '</span><button type="button" class="pill acc">' + t('rueckgaengig') + '</button>';
    banner.hidden = false; clearTimeout(uhr); uhr = setTimeout(bannerZu, 6000);
    H.nachziehen();
}
function bannerZu() { weg = null; banner.hidden = true; clearTimeout(uhr); }
banner.addEventListener('click', async (e) => {
    if (!weg || !e.target.closest('button')) return;
    const o = weg;
    bannerZu();
    if (await H.schreiben((d) => { const st = d.stuecke.find((s) => s.id === o.stId); if (st && !st.besetzung.includes(o.figId)) st.besetzung.splice(o.platz, 0, o.figId); })) H.nachziehen();
});
window.addEventListener('hashchange', bannerZu);
