/* tools/avprompt/ui/karten.js – Eingabefelder, Szenenvorlagen und die Karten mit den Auswahllisten. Nur Oberfläche; Zusammenbau in ../mod/bauen.js. */
import { Heinz, $ } from './base.js';
import { S, t, emit, sichern } from './state.js';
import { vorbelegen } from '../mod/bauen.js';

const nm = (o) => (o && (o[Heinz.lang] || o.en)) || '';
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const MULTI = new Set(['ton']);
let letzte = {}; // Karte -> zuletzt angetippter Eintrag (für die Erklärung)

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
    const add = el('button', 'pill', t('ownAdd')); add.type = 'button';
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
    const sm = el('summary'); const kopf = el('span', 'av-sum'); kopf.append(el('b', '', nm(g.name)), el('span', 'av-pick', '')); sm.appendChild(kopf); d.appendChild(sm);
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
        ta.addEventListener('input', () => { S.z.frei[g.id] = ta.value; sichern(); emit('frei'); });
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
            ta.addEventListener('input', () => { S.z.texte[id] = ta.value; sichern(); emit('frei'); });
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
    document.querySelectorAll('.av-card').forEach(d => {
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
    });
    document.querySelectorAll('.av-expl').forEach(b => {
        const id = letzte[b.dataset.expl]; const e = id && idx.get(id);
        const aktiv = e && (S.z.auswahl[b.dataset.expl] || []).includes(id);
        if (!aktiv) { b.hidden = true; return; }
        b.textContent = nm(e.erklaerung) + (e.zeitraum ? ' (' + e.zeitraum + ')' : '') + (e.hinweis ? ' ' + nm(e.hinweis) : '');
        b.hidden = false;
    });
    document.querySelectorAll('[data-szene]').forEach(b => b.setAttribute('aria-pressed', b.dataset.szene === (S.z.szene || '') ? 'true' : 'false'));
    texteFelder();
}

export function initKarten() {
    szenen(); felder(); karten();
}
export function neuAufbauen() { letzte = {}; szenen(); felder(); karten(); }
