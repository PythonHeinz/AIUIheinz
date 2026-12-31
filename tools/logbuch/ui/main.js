/* tools/logbuch/ui/main.js – Seite Feld-Logbuch (Auftrag docs/agent/AUFTRAG_Logbuch.md). Modellaufrufe nur über HeinzProviders.
 * Ins Postfach geht nichts von selbst, nur auf Tipp und nur Text; Cloud-Engines nur mit „Online erlauben“ und Schlüssel. */
import { H, $, HeinzProviders as P, HeinzStore, HeinzPostfach, GRENZEN, entwurfLesen, entwurfWaechter, verkleinern } from './base.js';
import { t, D } from './i18n.js';
import * as E from '../mod/eintrag.js';
import * as DB from './db.js';

const STAND = 'heinz_logbuch_stand', MAX_FOTOS = 8, FELDER = ['titel', 'ort', 'tags', 'text', 'analyse'];
const S = { id: null, ts: null, fotos: [], audio: null, datei: '', offen: false, liste: [], anbieter: '', modell: '' };
let lauf = null, waechter = null, listeNr = 0, urls = [];

const msg = (text, art) => { const m = $('msg'); m.hidden = !text; m.textContent = text || ''; m.className = 'notice' + (art ? ' ' + art : ''); if (text) m.scrollIntoView({ block: 'nearest' }); };
const neu = (tag, text, klasse) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (klasse) e.className = klasse; return e; };
const opt = (v, n) => { const o = neu('option', n); o.value = v; return o; };
const knopf = (text, fn, klasse = 'pill') => { const b = neu('button', text, klasse); b.type = 'button'; b.addEventListener('click', fn); return b; };
const merke = () => HeinzStore.set(STAND, { anbieter: S.anbieter, modell: S.modell });
const konfig = () => (P.isConfigRef(S.anbieter) ? P.configRef(S.anbieter) : null);
const wahl = () => { const c = konfig(); return c ? { provider: c.provider, model: c.model } : { provider: S.anbieter, model: S.modell }; };
const sichern = () => { if (waechter) waechter.jetzt(); };
function speichernAls(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const alsDataUrl = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

// ---------- Formular ----------
const formular = () => E.normalisiere({
    id: S.id || undefined, ts: S.ts || undefined, ...Object.fromEntries(FELDER.map((f) => [f, $(f).value])),
    bilder: S.fotos, audio: S.audio,
});
const hatEingabe = () => S.offen || S.fotos.length > 0 || !!S.audio || FELDER.some((f) => $(f).value.trim());

function fotosZeigen() {
    urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
    $('fotos').replaceChildren(...S.fotos.map((f, i) => {
        const chip = neu('span', undefined, 'lb-chip'), img = neu('img'), u = URL.createObjectURL(f.blob);
        urls.push(u); img.src = u; img.alt = '';
        const x = knopf('×', () => { S.fotos.splice(i, 1); fotosGeaendert(); }, 'lb-x');
        x.setAttribute('aria-label', t('weg') + ': ' + f.name);
        chip.append(img, neu('span', f.name), x);
        return chip;
    }));
    kacheln(); hinweis();
}
// Kachel mit Akzentlinie, sobald über sie etwas im Formular liegt
function kacheln() {
    const belegt = { kamera: S.fotos.some((f) => f.quelle === 'kamera'), galerie: S.fotos.some((f) => f.quelle !== 'kamera'), ton: !!S.audio, datei: !!S.datei };
    Object.entries(belegt).forEach(([id, ja]) => $(id).classList.toggle('belegt', ja));
}
async function fotosGeaendert() {
    S.offen = true; fotosZeigen();
    try { await DB.fotosSchreiben(S.fotos); } catch (e) { msg(t('speicherFehler', { e: e.message }), 'err'); }
    sichern();
}
function audioZeigen() {
    const p = $('player');
    if (p.src) URL.revokeObjectURL(p.src);
    if (S.audio) p.src = URL.createObjectURL(S.audio.blob); else p.removeAttribute('src');
    $('audiobox').hidden = $('tonchip').hidden = !S.audio;
    $('audioname').textContent = S.audio ? S.audio.name : '';
    $('tonweg').setAttribute('aria-label', t('tonWeg'));
    kacheln();
}
function analyseZeigen() { $('analysefeld').hidden = !$('analyse').value && !lauf; }
function kopf() { $('kopfzeile').textContent = t(S.id ? 'hOffen' : 'hNeu'); }

async function fotosDazu(input, quelle) {
    const dateien = [...input.files]; input.value = '';
    if (!dateien.length) return;
    msg('');
    for (const d of dateien) {
        if (S.fotos.length >= MAX_FOTOS) { msg(t('fotoViel'), 'warn'); break; }
        try {
            const v = await verkleinern(d, { max: 1600 }), klein = await verkleinern(v.blob, { max: 240, qualitaet: 0.6 });
            S.fotos.push({ name: d.name || 'foto.jpg', w: v.w, h: v.h, quelle, blob: v.blob, vorschau: await alsDataUrl(klein.blob) });
        } catch (e) { msg(t('fotoFehler'), 'err'); }
    }
    fotosGeaendert();
}
async function tonDazu() {
    const f = $('tondatei').files[0]; $('tondatei').value = '';
    if (!f) return;
    if (!f.size || f.size > 50 * 1024 * 1024 || !(f.type.startsWith('audio/') || /\.(m4a|mp3|ogg|opus|wav|webm|aac|flac)$/i.test(f.name))) return msg(t('tonFehler'), 'err');
    S.audio = { name: f.name, typ: f.type, blob: f }; S.offen = true; audioZeigen(); msg('');
    try { await DB.audioSchreiben('entwurf', f); } catch (e) { msg(t('speicherFehler', { e: e.message }), 'err'); }
    sichern();
}
async function textDazu() {
    const f = $('textdatei').files[0]; $('textdatei').value = '';
    if (!f) return;
    let text = '';
    try { if (f.size <= 1024 * 1024) text = await f.text(); } catch (e) { text = ''; }
    if (!text.trim() || text.includes('\u0000')) return msg(t('dateiFehler'), 'err');
    const el = $('text');
    el.value = (el.value.trim() ? el.value.trimEnd() + '\n\n' : '') + text.trim();   // anhängen, nie ersetzen
    S.datei = f.name; kacheln(); msg(''); sichern();
}

async function leeren() {
    FELDER.forEach((f) => { $(f).value = ''; });
    Object.assign(S, { id: null, ts: null, fotos: [], audio: null, datei: '', offen: false });
    fotosZeigen(); audioZeigen(); analyseZeigen(); kopf();
    try { await DB.fotosSchreiben([]); await DB.audioSchreiben('entwurf', null); } catch (e) { /* verwaiste Entwurfsdaten werden beim nächsten Speichern ersetzt */ }
    sichern();
}
async function eintragSpeichern() {
    const e = formular();
    if (E.leer(e)) return msg(t('leer'), 'warn');
    try {
        e.bilder = S.fotos.map((f) => ({ name: f.name, w: f.w, h: f.h, blob: f.blob, vorschau: f.vorschau, quelle: f.quelle }));
        await DB.audioSchreiben(e.id, S.audio ? S.audio.blob : null);
        await DB.schreibe(e);
    } catch (err) { return msg(t('speicherFehler', { e: err.message }), 'err'); }
    await leeren(); await listeLaden(); msg(t('gespeichert'), 'ok');
}
async function oeffnen(e) {
    if (lauf) return;
    if (hatEingabe() && e.id !== S.id && !confirm(t('neuFrage'))) return;
    await leeren();
    Object.assign(S, { id: e.id, ts: e.ts, fotos: (e.bilder || []).map((b) => ({ ...b })), offen: false });
    $('titel').value = e.titel; $('ort').value = e.ort; $('tags').value = e.tags.join(', '); $('text').value = e.text; $('analyse').value = e.analyse || '';
    if (e.audio) {
        try { const blob = await DB.audioLesen(e.id); if (blob) S.audio = { ...e.audio, blob }; if (blob) await DB.audioSchreiben('entwurf', blob); } catch (err) { msg(t('fehler', { e: err.message }), 'err'); }
    }
    try { await DB.fotosSchreiben(S.fotos); } catch (err) { /* der Eintrag selbst bleibt erhalten */ }
    fotosZeigen(); audioZeigen(); analyseZeigen(); kopf(); msg(''); sichern();
    scrollTo(0, 0);
}

// ---------- Liste und Export ----------
const gezeigt = () => E.filtere(S.liste, { q: $('suche').value, tag: $('tagfilter').value });
function listeZeigen() {
    const tags = [...new Set(S.liste.flatMap((e) => e.tags))].sort((a, b) => a.localeCompare(b)), sel = $('tagfilter'), alt = sel.value;
    sel.replaceChildren(opt('', t('alleTags')), ...tags.map((g) => opt(g, '#' + g)));
    sel.value = tags.includes(alt) ? alt : '';
    const l = gezeigt();
    $('leerliste').hidden = !!l.length;
    $('md').disabled = $('epub').disabled = !l.length;
    $('liste').replaceChildren(...l.map((e) => {
        const li = neu('li'), tx = neu('div'), erstes = (e.bilder || [])[0];
        li.dataset.id = e.id;
        tx.append(neu('b', E.titelVon(e, H.lang)), neu('small', [E.zeitText(e.ts), e.ort, e.tags.map((g) => '#' + g).join(' '),
            e.bilder.length ? t('fotos', { n: e.bilder.length }) : '', e.audio ? t('tonDa') : ''].filter(Boolean).join(' · ')));
        if (erstes && erstes.vorschau) { const img = neu('img'); img.src = erstes.vorschau; img.alt = ''; li.append(img); }
        const reihe = neu('div', undefined, 'lb-row');
        reihe.append(knopf(t('oeffnen'), () => oeffnen(e)), knopf(t('loeschen'), async () => {
            if (lauf || !confirm(t('loeschFrage'))) return;
            try { await DB.loesche(e.id); await DB.audioSchreiben(e.id, null); } catch (err) { return msg(t('speicherFehler', { e: err.message }), 'err'); }
            if (S.id === e.id) { S.id = null; S.ts = null; kopf(); sichern(); }   // das offene Formular bleibt, als neuer Eintrag
            listeLaden();
        }, 'pill danger'));
        li.append(tx, reihe);
        return li;
    }));
}
async function listeLaden() {
    try { S.liste = (await DB.alle()).map((e) => ({ ...E.normalisiere(e), bilder: e.bilder || [] })); } catch (err) { msg(t('fehler', { e: err.message }), 'err'); return; }
    listeZeigen();
}
async function rohliste() {
    const roh = await DB.alle(), ids = gezeigt().map((e) => e.id);
    return roh.filter((e) => ids.includes(e.id));
}
function exportMd() {
    const l = gezeigt();
    if (l.length) speichernAls(new Blob([E.baueMarkdown(l, { lang: H.lang })], { type: 'text/markdown' }), 'logbuch-' + E.zeitText(Date.now()).slice(0, 10) + '.md');
}
async function exportEpub() {
    try {
        const l = await rohliste();
        if (!l.length) return;
        for (const e of l) for (const b of e.bilder || []) if (b.blob) b.daten = new Uint8Array(await b.blob.arrayBuffer());
        const bytes = E.baueEpub(l.map((e) => E.normalisiere(e)), { lang: H.lang });
        speichernAls(new Blob([bytes], { type: 'application/epub+zip' }), 'logbuch-' + E.zeitText(Date.now()).slice(0, 10) + '.epub');
    } catch (err) { msg(t('fehler', { e: err.message }), 'err'); }
}
async function insPostfach() {
    const el = $('text');
    const n = E.postfachNutzlast(formular(), { lang: H.lang, auswahl: el.value.slice(el.selectionStart, el.selectionEnd) });
    if (!n) return msg(t('keinText'), 'warn');
    let r;
    try { r = await HeinzPostfach.legen(n.an, n.art, n.daten, { von: 'logbuch' }); } catch (err) { r = { zustand: 'ungueltig' }; }
    if (r.zustand === 'abgelegt') msg(t('gelegt'), 'ok');
    else if (r.zustand === 'zu-lang') msg(t('zulang') + ' (max. ' + GRENZEN.zeichen + ')', 'warn');
    else msg(t(r.zustand === 'voll' ? 'voll' : 'ungueltig'), r.zustand === 'voll' ? 'warn' : 'err');
}

// ---------- Modellwahl und Analyse ----------
function hinweis() {
    const p = P.get(wahl().provider), cloud = !!p && !p.local;
    $('onlinezeile').hidden = !cloud; $('online').checked = P.onlineAllowed();
    const text = !cloud ? '' : !P.onlineAllowed() ? t('offline') : p.needsKey && !P.getKey(p.id) ? t('keinKey') : t('geht', { e: p.name, n: S.fotos.length });
    $('hinweis').hidden = !text; $('hinweis').textContent = text;
}
function anbieterFuellen() {
    const sel = $('anbieter');
    sel.replaceChildren(...P.list().filter((p) => p.baseUrl).map((p) => opt(p.id, p.name)),
        ...P.configs().filter((c) => c.provider && c.model).map((c) => opt('config:' + c.id, t('konfig', { n: P.configLabel(c).name }))));
    if (![...sel.options].some((o) => o.value === S.anbieter)) {
        const a = P.activeModel();
        S.anbieter = a && P.get(a.provider) ? a.provider : 'ollama';
        S.modell = a ? a.model : '';
    }
    sel.value = S.anbieter;
}
async function modelleFuellen() {
    const nr = ++listeNr, c = konfig(), sel = $('modell');
    $('modellfeld').hidden = !!c;
    sel.replaceChildren(); hinweis();
    if (c) return;
    const p = P.get(S.anbieter);
    if (!p || (!p.local && (!P.onlineAllowed() || (p.needsKey && !P.getKey(p.id))))) return;   // ohne Erlaubnis keine Anfrage nach außen
    let namen = [];
    try { namen = await P.models(S.anbieter); } catch (e) { if (nr === listeNr) { $('hinweis').hidden = false; $('hinweis').textContent = t('liste', { e: e.message }); } return; }
    if (nr !== listeNr) return;
    sel.replaceChildren(...namen.map((n) => opt(n, n)));
    if (!namen.length) { $('hinweis').hidden = false; $('hinweis').textContent = t('keineModelle'); }
    if (!namen.includes(S.modell)) S.modell = namen[0] || '';
    sel.value = S.modell;
}
function laufStand() {
    const laeuft = !!lauf;
    $('los').hidden = laeuft; $('stopp').hidden = !laeuft;
    $('analyse').readOnly = laeuft;
    ['speichern', 'neu', 'postfach'].forEach((id) => { $(id).disabled = laeuft; });
    analyseZeigen();
}
async function analysieren() {
    if (lauf) return;
    const { provider, model } = wahl(), c = konfig(), text = $('text').value, fotos = S.fotos.slice();
    if (!text.trim() && !fotos.length) return msg(t('nurTon'), 'warn');
    if (!provider || !model) return msg(t('waehlen'), 'warn');
    const ac = lauf = new AbortController(), vorher = $('analyse').value;
    let neuText = '';
    const onDelta = (d) => { neuText += d; $('analyse').value = neuText; };
    laufStand(); msg(t('laeuft'));
    try {
        const messages = E.bauePrompt({ text, bilder: fotos.length, lang: H.lang });
        if (fotos.length) {
            if (await P.vision(provider, model) === 'no') throw Object.assign(new Error('no vision'), { code: 'NO_VISION' });
            messages[messages.length - 1].images = await Promise.all(fotos.map(async (f) => ({ mime: 'image/jpeg', data: (await alsDataUrl(f.blob)).split(',')[1] })));
        }
        await P.prepare(provider, model);
        if (ac.signal.aborted) throw new DOMException('aborted', 'AbortError');
        let r;
        if (c) r = await P.configChat(c, messages, { signal: ac.signal, onDelta });
        else {
            const rt = P.runtime(provider, model);
            r = await P.chat(provider, { model, messages, options: { ...rt.options }, keepAlive: rt.keepAlive, stream: true, signal: ac.signal, onDelta });
        }
        neuText = (r.text || neuText).trim();
        $('analyse').value = neuText || vorher;
        S.offen = true;
        msg(neuText ? '' : t('nichts'), 'warn');
    } catch (e) {
        $('analyse').value = vorher;
        msg(ac.signal.aborted ? t('abbruch') : e.code === 'NO_VISION' ? t('novision') : t('fehler', { e: e.message }), ac.signal.aborted ? 'warn' : 'err');
    }
    lauf = null; laufStand(); sichern();
}

// ---------- Start ----------
function texte() {
    H.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    document.documentElement.lang = H.lang;
    document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = t(e.dataset.i); });
    document.querySelectorAll('[data-ph]').forEach((e) => { e.placeholder = t(e.dataset.ph); e.setAttribute('aria-label', t(e.dataset.ph)); });
    kopf();
}
async function wiederherstellen() {
    const d = entwurfLesen('logbuch');
    if (!d) {   // kein gültiger Entwurf: liegengebliebene Fotos und Töne entfernen
        await DB.fotosSchreiben([]); await DB.audioSchreiben('entwurf', null);
        return;
    }
    S.id = d.id || null; S.ts = d.ts0 || null; S.offen = true; S.datei = String(d.datei || '');
    FELDER.forEach((f) => { $(f).value = String(d[f] || ''); });
    const vorschauen = Array.isArray(d.vorschau) ? d.vorschau : [];
    if (vorschauen.length) {
        S.fotos = (await DB.fotosLesen()) || [];
        if (!S.fotos.length) {
            for (const v of vorschauen) S.fotos.push({ name: v.name, w: 0, h: 0, quelle: v.quelle, vorschau: v.bild, blob: await (await fetch(v.bild)).blob() });
            msg(t('nurVorschau'), 'warn');
        }
    }
    if (d.audio) { const blob = await DB.audioLesen('entwurf'); if (blob) S.audio = { ...d.audio, blob }; }
    if ($('msg').hidden) msg(t('entwurfDa'), 'ok');
}
async function start() {
    await HeinzStore.open();
    const s = HeinzStore.get(STAND, null);
    if (s) { S.anbieter = String(s.anbieter || ''); S.modell = String(s.modell || ''); }
    texte(); anbieterFuellen(); laufStand();
    try { await wiederherstellen(); } catch (e) { msg(t('fehler', { e: e.message }), 'err'); }
    fotosZeigen(); audioZeigen(); analyseZeigen(); kopf();
    waechter = entwurfWaechter({ seite: 'logbuch', sammle: () => {
        if (lauf) throw new Error('laeuft');   // ein halber Modelltext ersetzt den gesicherten Entwurf nicht
        if (!hatEingabe()) return null;
        return {
            id: S.id, ts0: S.ts, datei: S.datei, ...Object.fromEntries(FELDER.map((f) => [f, $(f).value])),
            vorschau: S.fotos.map((f) => ({ name: f.name, bild: f.vorschau, quelle: f.quelle })), audio: S.audio ? { name: S.audio.name, typ: S.audio.typ } : null,
        };
    } });
    await listeLaden();
    H.onLang(() => { texte(); anbieterFuellen(); fotosZeigen(); listeZeigen(); msg(''); });
    [['kamera', 'kameradatei'], ['galerie', 'galeriedatei'], ['ton', 'tondatei'], ['datei', 'textdatei']].forEach(([b, i]) => $(b).addEventListener('click', () => $(i).click()));
    $('kameradatei').addEventListener('change', () => fotosDazu($('kameradatei'), 'kamera'));
    $('galeriedatei').addEventListener('change', () => fotosDazu($('galeriedatei'), 'galerie'));
    $('tondatei').addEventListener('change', tonDazu);
    $('textdatei').addEventListener('change', textDazu);
    $('tonweg').addEventListener('click', async () => {
        S.audio = null; S.offen = true; audioZeigen();
        try { await DB.audioSchreiben('entwurf', null); } catch (e) { /* wird beim Speichern bereinigt */ }
        sichern();
    });
    $('speichern').addEventListener('click', eintragSpeichern);
    $('neu').addEventListener('click', () => { if (!hatEingabe() || confirm(t('neuFrage'))) { leeren(); msg(''); } });
    $('postfach').addEventListener('click', insPostfach);
    $('suche').addEventListener('input', listeZeigen);
    $('tagfilter').addEventListener('change', listeZeigen);
    $('md').addEventListener('click', exportMd);
    $('epub').addEventListener('click', exportEpub);
    $('anbieter').addEventListener('change', () => { S.anbieter = $('anbieter').value; S.modell = ''; merke(); modelleFuellen(); });
    $('modell').addEventListener('change', () => { S.modell = $('modell').value; P.setActiveModel(S.anbieter, S.modell); merke(); });
    $('online').addEventListener('change', () => { P.setOnlineAllowed($('online').checked); modelleFuellen(); });
    $('los').addEventListener('click', analysieren);
    $('stopp').addEventListener('click', () => lauf && lauf.abort());
    document.documentElement.dataset.lb = 'bereit';
    modelleFuellen();
}
start();
