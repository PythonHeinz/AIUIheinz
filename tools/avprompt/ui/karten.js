/* tools/avprompt/ui/karten.js – Eingabefelder, Szenenvorlagen und die Karten mit den Auswahllisten. Nur Oberfläche; Zusammenbau in ../mod/bauen.js. */
import { Heinz, $ } from './base.js';
import { S, t, emit, sichern } from './state.js';
import { vorbelegen } from '../mod/bauen.js';

const nm = (o) => (o && (o[Heinz.lang] || o.en)) || '';
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const MULTI = new Set(['ton']);
let letzte = {}; // Karte -> zuletzt angetippter Eintrag (für die Erklärung)


const IC = {
    szene: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 15l5-4 4 3 3-2 6 5"/>',
    tageszeit: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
    wetter: '<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 11a3.5 3.5 0 0 0 1 7z"/>',
    epoche: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    mode: '<path d="M8 4l4 2 4-2 5 4-3 3v9H6v-9L3 8z"/>',
    kamera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    bewegung: '<path d="M4 12h14M13 7l5 5-5 5"/>',
    tempo: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/>',
    schnitt: '<path d="M4 7h7v10H4zM13 7h7v10h-7z"/>',
    licht: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.3.3.5.8.5 1.1v1h6v-1c0-.3.2-.8.5-1.1A6 6 0 0 0 12 3z"/>',
    stimmung: '<circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.5 2.3 2 4 2s3-.5 4-2M9 9.5h.01M15 9.5h.01"/>',
    farbwirkung: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    stil: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
    kunst: '<rect x="4" y="4" width="16" height="16"/><rect x="8" y="8" width="8" height="8"/>',
    ton: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>',
    format: '<rect x="4" y="7" width="16" height="10"/>',
    dauer: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9"/>',
    looks: '<path d="M6 4h12v17l-6-4-6 4z"/>'
};
const icon = (id) => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[id] || '<rect x="5" y="5" width="14" height="14"/>') + '</svg>';
export function symbole() { document.querySelectorAll('[data-ic]').forEach(e => { e.innerHTML = icon(e.dataset.ic); }); }

function wachsen(ta) { ta.style.height = 'auto'; ta.style.height = Math.max(40, ta.scrollHeight) + 'px'; }
export function felderHoehe() { document.querySelectorAll('.av-ta').forEach(wachsen); }
const schluessel = (g, u) => g.id + (u ? '.' + u : '');
const eintraege = (gid, uid) => S.katalog.eintraege.filter(e => e.gruppe === gid && (!uid || e.untergruppe === uid) && e.gilt.includes(S.z.art));
const eigene = (gid, uid) => S.z.eigene.filter(e => e.gruppe === gid && (e.untergruppe || '') === (uid || ''));

export function waehle(key, id, multi) {
    const cur = S.z.auswahl[key] || [];
    let neu;
    if (cur.includes(id)) neu = cur.filter(x => x !== id);
    else neu = multi ? cur.concat(id) : [id];
    if (neu.length) S.z.auswahl[key] = neu; else delete S.z.auswahl[key];
    sichern(); emit('auswahl');
}

function chip(key, e, multi) {
    const b = el('button', 'av-chip' + (e.marke ? ' marke' : ''), nm(e.name));
    b.type = 'button'; b.dataset.key = key; b.dataset.id = e.id;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => { letzte[key] = e.id; waehle(key, e.id, multi); });
    return b;
}

function erklaerung(key, kopf) {
    const box = el('div', 'av-expl help'); box.dataset.expl = key; box.hidden = true; kopf.appendChild(box); return box;
}

function eigenFeld(g, uid, key) {
    const w = el('div', 'av-own');
    const inp = el('input', 'inp'); inp.type = 'text'; inp.placeholder = t('ownPh'); inp.setAttribute('aria-label', t('own'));
    const add = el('button', 'av-btn', t('ownAdd')); add.type = 'button';
    add.addEventListener('click', () => {
        const v = inp.value.trim(); if (!v) return;
        const id = 'eigen.' + Date.now().toString(36) + Math.floor(Math.random() * 100);
        S.z.eigene.push({ id, gruppe: g.id, untergruppe: uid || '', text: v });
        inp.value = '';
        MULTI.has(g.id) ? waehle(key, id, true) : waehle(key, id, false);
        emit('neu');
    });
    w.append(inp, add); return w;
}

function karte(g) {
    const d = el('details', 'av-card panel'); d.dataset.gruppe = g.id;
    const sm = el('summary'); const kopf = el('span', 'av-sum'); kopf.append(el('b', '', nm(g.name)), el('span', 'av-pick', '')); const ic = el('span', 'av-ic'); ic.dataset.ic = g.id; sm.append(ic, kopf, el('span', 'av-ind', '+')); d.appendChild(sm);
    const subs = g.untergruppen || [null];
    for (const u of subs) {
        const key = schluessel(g, u && u.id);
        if (u) d.appendChild(el('div', 'caps av-sub', nm(u.name)));
        const row = el('div', 'av-chips'); row.dataset.key = key;
        for (const e of eintraege(g.id, u && u.id)) row.appendChild(chip(key, e, MULTI.has(g.id)));
        for (const x of eigene(g.id, u && u.id)) { const b = chip(key, { id: x.id, name: { en: x.text, de: x.text } }, MULTI.has(g.id)); b.classList.add('eigen'); row.appendChild(b); }
        d.appendChild(row);
        const ex = erklaerung(key, d);
        const txt = el('div', 'av-txts'); txt.dataset.txt = key; d.appendChild(txt);
        d.appendChild(eigenFeld(g, u && u.id, key));
        if (!eintraege(g.id, u && u.id).length && !u) d.appendChild(el('p', 'help', t('none')));
    }
    return d;
}

export function karten() {
    const host = $('karten'); host.textContent = '';
    for (const g of S.katalog.gruppen) {
        if (g.typ !== 'auswahl' || g.id === 'szene' || !g.gilt.includes(S.z.art)) continue;
        host.appendChild(karte(g));
    }
    aktualisieren();
}

function szenen() {
    const host = $('szenen'); host.textContent = '';
    const aus = el('button', 'av-chip', t('sceneNone')); aus.type = 'button'; aus.dataset.szene = '';
    aus.addEventListener('click', () => { S.z.szene = ''; sichern(); emit('szene'); });
    host.appendChild(aus);
    for (const e of eintraege('szene')) {
        const b = el('button', 'av-chip', nm(e.name)); b.type = 'button'; b.dataset.szene = e.id;
        b.addEventListener('click', () => {
            S.z.szene = e.id;
            const v = vorbelegen(S.katalog, e.id, S.z.art);
            for (const k of Object.keys(v)) S.z.auswahl[k] = v[k];
            S.z.prompt = null; sichern(); emit('szene'); emit('auswahl');
        });
        host.appendChild(b);
    }
}

export function felder() {
    const frei = S.katalog.gruppen.filter(g => g.typ === 'freitext' && g.gilt.includes(S.z.art));
    const haupt = $('felder-haupt'), mehr = $('felder-mehr');
    haupt.textContent = ''; mehr.textContent = '';
    for (const g of frei) {
        const w = el('div', 'av-field');
        const l = el('label', 'caps', nm(g.name)); l.htmlFor = 'f-' + g.id;
        const ta = el('textarea', 'inp av-ta'); ta.id = 'f-' + g.id; ta.rows = g.pflicht ? 2 : 2; ta.placeholder = nm(g.frage);
        ta.value = S.z.frei[g.id] || '';
        ta.addEventListener('input', () => { wachsen(ta); S.z.frei[g.id] = ta.value; sichern(); emit('frei'); });
        w.append(l, ta);
        (g.pflicht ? haupt : mehr).appendChild(w);
    }
}

export function texteFelder() {
    // Eingabefelder für Einträge mit Platzhalter (zum Beispiel Dialog, Musik), nur wenn gewählt.
    document.querySelectorAll('[data-txt]').forEach(host => {
        const key = host.dataset.txt; host.textContent = '';
        for (const id of S.z.auswahl[key] || []) {
            const e = S.katalog.eintraege.find(x => x.id === id);
            if (!e || !e.platzhalter) continue;
            const w = el('div', 'av-field'); const l = el('label', 'caps', nm(e.name));
            const ta = el('textarea', 'inp av-ta'); ta.rows = 2; ta.placeholder = t('textPh'); ta.value = S.z.texte[id] || ''; ta.id = 't-' + id; l.htmlFor = ta.id;
            ta.addEventListener('input', () => { wachsen(ta); S.z.texte[id] = ta.value; sichern(); emit('frei'); });
            w.append(l, ta); host.appendChild(w);
        }
    });
}

export function aktualisieren() {
    const idx = new Map(S.katalog.eintraege.map(e => [e.id, e]));
    document.querySelectorAll('.av-chips').forEach(row => {
        const sel = S.z.auswahl[row.dataset.key] || [];
        row.querySelectorAll('.av-chip').forEach(b => b.setAttribute('aria-pressed', sel.includes(b.dataset.id) ? 'true' : 'false'));
    });
    document.querySelectorAll('#karten .av-card').forEach(d => {
        const gid = d.dataset.gruppe, g = S.katalog.gruppen.find(x => x.id === gid);
        const namen = [];
        for (const u of (g.untergruppen || [null])) {
            for (const id of S.z.auswahl[schluessel(g, u && u.id)] || []) {
                const e = idx.get(id); const x = S.z.eigene.find(y => y.id === id);
                namen.push(e ? nm(e.name).replace(/\s*\(.*\)/, '') : (x ? x.text : ''));
            }
        }
        d.querySelector('.av-pick').textContent = namen.join(', ');
        d.classList.toggle('on', namen.length > 0);
        const ind = d.querySelector('.av-ind'); if (ind) ind.textContent = namen.length ? '✓' : '+';
    });
    document.querySelectorAll('.av-expl').forEach(b => {
        const id = letzte[b.dataset.expl]; const e = id && idx.get(id);
        const aktiv = e && (S.z.auswahl[b.dataset.expl] || []).includes(id);
        if (!aktiv) { b.hidden = true; return; }
        b.textContent = nm(e.erklaerung) + (e.zeitraum ? ' (' + e.zeitraum + ')' : '') + (e.hinweis ? ' ' + nm(e.hinweis) : '');
        b.hidden = false;
    });
    document.querySelectorAll('[data-szene]').forEach(b => b.setAttribute('aria-pressed', b.dataset.szene === (S.z.szene || '') ? 'true' : 'false'));
    const sz = S.z.szene && idx.get(S.z.szene);
    if ($('szene-pick')) $('szene-pick').textContent = sz ? nm(sz.name) : '';
    const sc = $('szene-card'); if (sc) { sc.classList.toggle('on', !!sz); sc.querySelector('.av-ind').textContent = sz ? '✓' : '+'; }
    symbole();
    texteFelder();
    felderHoehe();
}

export function initKarten() {
    szenen(); felder(); karten();
}
export function neuAufbauen() { letzte = {}; szenen(); felder(); karten(); }
