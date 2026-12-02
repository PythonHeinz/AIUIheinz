/* tools/wikiheinz/ui/wiki.js – Reiter „Mein Wiki“: Seitenliste, Editor, Export und Wiederherstellen, Merkzettel anderer Werkzeuge (Postfach, erst nach Rückfrage). Logik in ../../../lib/wissen/eigene.js. */
import { modulAusInhalt } from '../../../lib/wissen/module.js';
import { HeinzStore, HeinzPostfach } from './base.js';
import { $, t, S, on, emit, msg, jetzt, esc, eigene, ladeQuellen, herunterladen } from './state.js';
import { neueQuelle, ART, EIGEN_ID, DOMAENEN } from '../../../lib/wissen/quelle.js';
import { TYPEN } from '../../../lib/wissen/karte.js';
import { speichere, haengeAn, zitatBlock, seiten, loescheSeite, exportJSON, exportDateien, wiederherstellen } from '../../../lib/wissen/eigene.js';
import { volltext } from '../../../lib/wissen/suche.js';
import { keyOf } from '../../../lib/wissen/schluessel.js';
import { zip } from '../../../lib/wissen/zip.js';

let bearbeitet = null, loeschScharf = 0;
const einst = () => HeinzStore.get('heinz_wikiheinz_settings', {}) || {};

async function sicherStellen() {
    if (!eigene()) { await S.sp.quelleSetzen(neueQuelle({ id: EIGEN_ID, name: 'Mein Wiki', art: ART.EIGEN, sprache: 'de' })); await ladeQuellen(); }
    return eigene();
}
async function zaehle(g) { const q = eigene(); if (!q) return; q.anzahl = (await seiten(S.sp, q.id)).length; if (g) q.geaendert = new Date().toISOString(); await S.sp.quelleSetzen(q); await ladeQuellen(); }

let listeSeq = 0, sammlung = '', sammScharf = 0;
const sammlungVon = (e) => (e.h && e.h.sammlung) || '';
const kapitelVon = (e) => { const k = (e.kennzahlen || []).find(x => x.key === 'Kapitel'); return k ? String(k.val) : ''; };
const vorschau = (e) => { const m = (e.module || []).find(x => x.t === 'text' && x.titel !== 'Einleitung') || (e.module || [])[0]; return String(m ? m.text : e.x || '').replace(/\[\[([^\[\]|]+?)(?:\|([^\[\]]*))?\]\]/g, (a, b, c) => c || b).replace(/[#>*_`\[\]]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120); };
async function sammlungenFuellen(alle) {
    const namen = [...new Set(alle.map(sammlungVon).filter(Boolean))].sort(), sel = $('w-samml');
    if (sammlung && !namen.includes(sammlung) && sammlung !== '-') sammlung = '';
    sel.innerHTML = '<option value="">' + esc(t('sammAll')) + '</option><option value="-">' + esc(t('sammOwn')) + '</option>' + namen.map(n => '<option value="' + esc(n) + '">' + esc(n) + '</option>').join('');
    sel.value = sammlung; $('w-sammlbox').hidden = !namen.length; $('b-samml-del').hidden = !sammlung || sammlung === '-';
}
export async function liste() {
    const id = ++listeSeq, q = eigene(), box = $('seiten'), f = $('wq').value.trim(), neu = document.createDocumentFragment();
    const alle = q ? await seiten(S.sp, q.id) : [], passt = (e) => !sammlung || (sammlung === '-' ? !sammlungVon(e) : sammlungVon(e) === sammlung);
    await sammlungenFuellen(alle);
    let sicht = alle.filter(passt);
    if (sammlung && sammlung !== '-') sicht.sort((a, b) => kapitelVon(a).localeCompare(kapitelVon(b), 'de', { numeric: true }));
    let l;
    if (q && f && keyOf(f)) { const treffer = new Set(sicht.map(e => e.t)); l = (await volltext(S.sp, q.id, f, 200)).filter(r => treffer.has(r.titel)).map(r => ({ titel: r.titel, text: r.text })); }
    else l = sicht.map(e => ({ titel: e.t, text: vorschau(e), kap: sammlung && sammlung !== '-' ? kapitelVon(e) : '' }));
    for (const r of l) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'wh-hit'; b.dataset.t = r.titel;
        b.innerHTML = '<b></b><small></small>'; b.firstChild.textContent = (r.kap && r.kap !== '0' ? r.kap + ' · ' : '') + r.titel; b.lastChild.textContent = f ? String(r.text || '').replace(/[#>*_`\[\]]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) : r.text;
        neu.appendChild(b);
    }
    if (id !== listeSeq) return;                                  // nur die neueste Abfrage zeichnet (sonst erscheint die Liste doppelt)
    box.replaceChildren(neu);
    $('wikiinfo').textContent = l.length ? t('pages', { n: l.length }) : t('pagesNone');
    const n = q ? q.anzahl : 0, ex = einst().export, w = $('wikiwarn');
    w.hidden = !n || (ex && !(q.geaendert && q.geaendert > ex));
    w.textContent = !ex ? t('warnNever') : t('warnOld', { d: String(ex).slice(0, 10) });
}
async function sammlungLoeschen() {
    const q = eigene(); if (!q || !sammlung || sammlung === '-') return;
    const l = (await seiten(S.sp, q.id)).filter(e => sammlungVon(e) === sammlung);
    if (!sammScharf) { sammScharf = setTimeout(() => { sammScharf = 0; }, 4000); msg(t('sammConfirm', { n: sammlung, m: l.length }), 'warn'); return; }
    clearTimeout(sammScharf); sammScharf = 0;
    for (const e of l) await loescheSeite(S.sp, q.id, e.t);
    msg(t('sammDone', { n: sammlung, m: l.length }), 'ok'); sammlung = ''; await zaehle(true); await liste(); emit('geaendert');
}

function auswahlFuellen() {
    const f = (id, liste, pre, leer) => { const sel = $(id), alt = sel.value; sel.innerHTML = (leer ? '<option value="">' + t(leer) + '</option>' : '') + liste.map(x => '<option value="' + x + '">' + t(pre + x) + '</option>').join(''); sel.value = alt || (leer ? '' : liste[0]); };
    f('e-typ', TYPEN, 'typ_'); f('e-dom', DOMAENEN, 'dom_', 'noDomain');
}
function editor(titel, text, istNeu, e) {
    bearbeitet = istNeu ? null : titel;
    $('v-liste').hidden = true; $('v-edit').hidden = false;
    auswahlFuellen(); $('e-typ').value = (e && e.typ) || 'begriff'; $('e-dom').value = (e && e.domaene) || '';
    $('e-titel').value = titel || ''; $('e-text').value = text || ''; $('b-del').hidden = istNeu;
    $('e-info').textContent = ''; window.scrollTo(0, 0);
}
// Entwurf (ui/entwurf.js): Stand des offenen Editors lesen und wieder setzen
export function editorStand() { return $('v-edit').hidden ? null : { alt: bearbeitet, titel: $('e-titel').value, text: $('e-text').value, typ: $('e-typ').value, domaene: $('e-dom').value }; }
export function editorSetzen(d) { emit('tab', 'wiki'); editor(d.alt || '', '', !d.alt); $('e-titel').value = d.titel; $('e-text').value = d.text; if (d.typ) $('e-typ').value = d.typ; if (d.domaene !== undefined) $('e-dom').value = d.domaene; }
function schliesse() { $('v-edit').hidden = true; $('v-liste').hidden = false; bearbeitet = null; liste(); }

async function start({ titel }) {
    emit('tab', 'wiki'); const q = await sicherStellen();
    const e = titel ? (await S.sp.hole(q.id, keyOf(titel))).find(x => x.t === titel) : null;
    S.editHatModule = !!(e && e.module && e.module.length);
    editor(titel || '', e ? e.x : '', !e, e);
}
async function speicherKlick() {
    const titel = $('e-titel').value.trim(); if (!titel) { msg(t('needTitle'), 'err'); return; }
    const q = await sicherStellen();
    if (bearbeitet && bearbeitet !== titel) await loescheSeite(S.sp, q.id, bearbeitet);
    await speichere(S.sp, q.id, { titel, text: $('e-text').value, typ: $('e-typ').value, domaene: $('e-dom').value, module: (S.editHatModule ? modulAusInhalt($('e-text').value, $('e-typ').value) : undefined) }, new Date().toISOString());
    await zaehle(true); msg(t('saved'), 'ok'); schliesse(); emit('geaendert');
}
async function loeschKlick() {
    if (!bearbeitet) return;
    if (!loeschScharf) { loeschScharf = setTimeout(() => { loeschScharf = 0; }, 4000); msg(t('del') + '?', 'warn'); return; }
    clearTimeout(loeschScharf); loeschScharf = 0;
    await loescheSeite(S.sp, eigene().id, bearbeitet); await zaehle(true); msg(t('deleted'), 'ok'); schliesse(); emit('geaendert');
}
async function markiereExport() { const s = einst(); s.export = new Date().toISOString(); await HeinzStore.set('heinz_wikiheinz_settings', s); await liste(); }

// ---- Merkzettel aus dem Postfach: werden nur nach Klick auf „Aufnehmen“ ins Wiki übernommen, nie automatisch ----
const verwerfen = new Map();
const zettelText = (e) => { const d = e.daten || {}, h = d.herkunft || null; return e.art === 'zitat' ? zitatBlock({ ...(h || {}), zitat: d.zitat || d.text }) + (d.notiz ? '\n\n' + String(d.notiz) : '') : String(d.text || ''); };
export async function zettel() {
    const l = HeinzPostfach.offen('wikiheinz'), box = $('zettel'), tab = document.querySelector('#tabs button[data-tab="wiki"]');
    if (l.length) tab.dataset.n = String(l.length); else delete tab.dataset.n;
    $('zettelbox').hidden = !l.length; $('zettelkopf').textContent = l.length ? t('zettelAsk') : '';
    const neu = document.createDocumentFragment();
    for (const e of l) {
        const d = e.daten || {}, h = d.herkunft || null, det = document.createElement('div'); det.className = 'wh-ex wh-zettel'; det.dataset.id = e.id;
        const sum = document.createElement('b'); sum.textContent = String(d.titel || (h && h.buch) || t('zettelUntitled')); det.appendChild(sum);
        const p = document.createElement('p'); p.textContent = zettelText(e).slice(0, 600); det.appendChild(p);
        const kl = document.createElement('small'), teile = []; if (h && (h.buch || h.autor)) teile.push(t('origin', { o: [h.autor, h.buch, h.kapitel].filter(Boolean).join(', ') })); if (e.von) teile.push(t('zettelFrom', { v: e.von })); kl.textContent = teile.join(' · '); det.appendChild(kl);
        const row = document.createElement('div'); row.className = 'wh-row';
        const ja = document.createElement('button'); ja.type = 'button'; ja.className = 'pill acc'; ja.dataset.act = 'add'; ja.dataset.id = e.id; ja.textContent = t('zettelAdd');
        const nein = document.createElement('button'); nein.type = 'button'; nein.className = 'pill danger'; nein.dataset.act = 'drop'; nein.dataset.id = e.id; nein.textContent = verwerfen.has(e.id) ? t('zettelDropAsk') : t('zettelDrop');
        row.append(ja, nein); det.appendChild(row); neu.appendChild(det);
    }
    box.replaceChildren(neu);
}
async function zettelKlick(ev) {
    const b = ev.target.closest('button[data-act]'); if (!b) return;
    const e = HeinzPostfach.offen('wikiheinz').find(x => x.id === b.dataset.id); if (!e) return zettel();
    if (b.dataset.act === 'drop') {
        if (!verwerfen.has(e.id)) { verwerfen.set(e.id, setTimeout(() => { verwerfen.delete(e.id); zettel(); }, 4000)); return zettel(); }
        clearTimeout(verwerfen.get(e.id)); verwerfen.delete(e.id); await HeinzPostfach.entfernen(e.id); msg(t('zettelDropped'), 'ok'); return zettel();
    }
    const block = zettelText(e).trim(); if (!block) return msg(t('zettelEmpty'), 'err');
    const d = e.daten || {}, h = d.herkunft || null, titel = String(d.titel || (h && h.buch) || t('zettelUntitled')).trim(), tags = (d.tags || []).filter(Boolean).map(x => '#' + String(x).replace(/^#/, '')).join(' ');
    try {
        const q = await sicherStellen();
        await haengeAn(S.sp, q.id, titel, block + (tags ? '\n\n' + tags : ''), h, new Date().toISOString());   // hängt an eine vorhandene Seite an, überschreibt nichts
        await HeinzPostfach.entfernen(e.id);                                                                      // erst nach dem Speichern: bei einem Fehler bleibt der Zettel
        await zaehle(true); msg(t('zettelAdded', { t: titel }), 'ok'); await liste(); emit('geaendert');
    } catch (err) { msg(t('zettelFail', { why: err.message }), 'err'); }
    await zettel();
}

export function initWiki() {
    $('seiten').addEventListener('click', (ev) => { const b = ev.target.closest('.wh-hit'); if (b) emit('open', { q: eigene().id, titel: b.dataset.t }); });
    $('b-neu').addEventListener('click', () => start({ titel: '' }));
    $('wq').addEventListener('input', () => liste());
    $('w-samml').addEventListener('change', (ev) => { sammlung = ev.target.value; sammScharf = 0; liste(); });
    $('b-samml-del').addEventListener('click', sammlungLoeschen);
    $('b-save').addEventListener('click', speicherKlick); $('b-cancel').addEventListener('click', schliesse); $('b-del').addEventListener('click', loeschKlick);
    $('b-exp-json').addEventListener('click', async () => { const q = eigene(); if (!q) return; herunterladen('mein-wiki-' + jetzt() + '.json', await exportJSON(S.sp, q.id), 'application/json'); await markiereExport(); });
    $('b-exp-zip').addEventListener('click', async () => {
        const q = eigene(); if (!q) return;
        const d = await exportDateien(S.sp, q.id); d.push({ name: '_wikiheinz.json', text: await exportJSON(S.sp, q.id) });
        herunterladen('mein-wiki-' + jetzt() + '.zip', zip(d), 'application/zip'); await markiereExport();
    });
    $('f-rest').addEventListener('change', async (ev) => {
        const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
        try { const q = await sicherStellen(), n = await wiederherstellen(S.sp, q.id, await f.text()); await zaehle(true); msg(t('restored', { n }), 'ok'); await liste(); emit('geaendert'); }
        catch (e) { msg(t('restoreFail', { why: e.message }), 'err'); }
    });
    on('edit', start); on('quellen', liste); on('lang', () => { liste(); zettel(); if (!$('v-edit').hidden) auswahlFuellen(); });
    liste();
    $('zettel').addEventListener('click', zettelKlick);
    HeinzPostfach.beiNeu('wikiheinz', () => { zettel(); const n = HeinzPostfach.offen('wikiheinz').length; if (n) msg(t('zettelWaiting', { n }), 'warn'); });
    document.addEventListener('visibilitychange', async () => { if (!document.hidden) { await HeinzPostfach.neuLaden(); zettel(); } });
    HeinzPostfach.neuLaden().then(() => { zettel(); const n = HeinzPostfach.offen('wikiheinz').length; if (n) msg(t('zettelWaiting', { n }), 'warn'); });
}
