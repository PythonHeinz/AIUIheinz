/* tools/avprompt/ui/main.js – Einstieg von AVprompt: Daten laden, Kopf, Art, Profil, Sprache, Looks. Zusammenbau in ../mod/bauen.js. */
import { Heinz, HeinzStore, $ } from './base.js';
import { D } from './i18n.js';
import { S, t, laden, sichern, beiAenderung, emit, profil, bereinigen, looksSichern } from './state.js';
import { initKarten, neuAufbauen, aktualisieren, felder } from './karten.js';
import { zeichnen, initVorschau, textenNeu } from './vorschau.js';

const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

function applyI18n() {
    document.documentElement.lang = Heinz.lang;
    document.querySelectorAll('[data-i]').forEach(e => { e.textContent = t(e.getAttribute('data-i')); });
    document.querySelectorAll('[data-ph]').forEach(e => { e.placeholder = t(e.getAttribute('data-ph')); });
    document.title = 'AIUIheinz · ' + t('title');
}
function msg(text, kind) { const m = $('msg'); m.textContent = text || ''; m.className = 'help' + (kind ? ' ' + kind : ''); m.hidden = !text; }

function artKnoepfe() {
    document.querySelectorAll('#art button').forEach(b => b.classList.toggle('on', b.dataset.art === S.z.art));
    document.querySelectorAll('#sprache button').forEach(b => b.classList.toggle('on', b.dataset.s === S.z.sprache));
}
function profilListe() {
    const sel = $('profil'); sel.textContent = '';
    for (const p of S.profile.profile.filter(x => x.art === S.z.art)) { const o = el('option', '', p.name + ' · ' + p.anbieter); o.value = p.id; sel.appendChild(o); }
    sel.value = profil().id;
}
function looksListe() {
    const host = $('looks'); host.textContent = '';
    if (!S.looks.length) { host.appendChild(el('p', 'help', t('lookNone'))); return; }
    S.looks.forEach((l, i) => {
        const w = el('div', 'av-look');
        const b = el('button', 'av-chip', l.name); b.type = 'button';
        b.addEventListener('click', () => {
            S.z.art = l.art || S.z.art; S.z.auswahl = JSON.parse(JSON.stringify(l.auswahl || {})); S.z.eigene = (l.eigene || []).slice();
            S.z.frei = Object.assign({}, l.frei || {}); S.z.texte = Object.assign({}, l.texte || {}); S.z.prompt = null;
            bereinigen(); sichern(); alles();
        });
        const d = el('button', 'av-btn', t('lookDel')); d.type = 'button';
        d.addEventListener('click', () => { S.looks.splice(i, 1); looksSichern(); looksListe(); });
        w.append(b, d); host.appendChild(w);
    });
}
function alles() { artKnoepfe(); profilListe(); neuAufbauen(); aktualisieren(); looksListe(); zeichnen(); }

function leeren() {
    S.z.szene = ''; S.z.auswahl = {}; S.z.frei = {}; S.z.texte = {}; S.z.eigene = []; S.z.prompt = null;
    sichern(); alles();
}

(async function init() {
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    await HeinzStore.open();
    applyI18n();
    try {
        const get = async (n) => { const r = await fetch('data/' + n); if (!r.ok) throw new Error(n); return r.json(); };
        [S.katalog, S.profile, S.quellen] = await Promise.all([get('katalog.json'), get('profile.json'), get('quellen.json')]);
    } catch (e) { msg(t('loadFail'), 'warn'); window.__avpromptFail = true; return; }
    laden();
    if (S.z.sprache !== 'de' && S.z.sprache !== 'en') S.z.sprache = 'en';
    bereinigen();
    document.querySelectorAll('#art button').forEach(b => b.addEventListener('click', () => {
        if (S.z.art === b.dataset.art) return;
        S.z.art = b.dataset.art; S.z.prompt = null; bereinigen(); sichern(); alles();
    }));
    document.querySelectorAll('#sprache button').forEach(b => b.addEventListener('click', () => { S.z.sprache = b.dataset.s; sichern(); artKnoepfe(); zeichnen(); }));
    $('profil').addEventListener('change', () => { S.z.profil[S.z.art] = $('profil').value; sichern(); zeichnen(); });
    $('look-save').addEventListener('click', () => {
        const n = $('look-name').value.trim();
        if (!n) { msg(t('lookEmpty'), 'warn'); return; }
        const kopie = (o) => JSON.parse(JSON.stringify(o));
        S.looks = S.looks.filter(l => l.name !== n).concat({ name: n, art: S.z.art, auswahl: kopie(S.z.auswahl), eigene: kopie(S.z.eigene), frei: kopie(S.z.frei), texte: kopie(S.z.texte) });
        looksSichern(); looksListe(); $('look-name').value = ''; msg(t('lookSaved', { n }), '');
    });
    initKarten();
    initVorschau(leeren);
    beiAenderung((was) => {
        if (was === 'neu') { neuAufbauen(); }
        aktualisieren(); zeichnen();
    });
    applyI18n(); textenNeu(); alles();
    if (HeinzStore.mode && HeinzStore.mode() === 'memory') msg(t('storeMem'), 'warn');
    Heinz.onLang(() => { applyI18n(); textenNeu(); alles(); });
    window.__avpromptReady = true;
})();
