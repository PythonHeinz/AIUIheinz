/* tools/mischpult/ui/main.js – Seite Mischpult (Auftrag docs/agent/AUFTRAG_Mischpult.md). Alle Modellaufrufe nur über HeinzProviders.
 * Ins Postfach geht nichts von selbst, nur auf Tipp; Cloud-Engines nur mit „Online erlauben“ und Schlüssel. */
import { H, $, HeinzProviders as P, HeinzCaps, HeinzStore, HeinzPostfach, baueXYPad, entwurfLesen, entwurfWaechter } from './base.js';
import { t, D } from './i18n.js';
import { FADER, ZIELE, xyStufe, sampling, bauePrompt, werteDiff } from '../mod/rezepte.js';
import { S, lade, merke, setze, presets, presetSpeichern, presetWeg, verlauf, verlaufDazu, verlaufWeg } from './state.js';

let pad = null, lauf = null, waechter = null, sperre = { x: false, y: false }, listeNr = 0;

const msg = (text, art) => { const m = $('msg'); m.hidden = !text; m.textContent = text || ''; m.className = 'notice' + (art ? ' ' + art : ''); };
const konfig = () => (P.isConfigRef(S.anbieter) ? P.configRef(S.anbieter) : null);
const ziel = () => { const c = konfig(); return c ? { provider: c.provider, model: c.model } : { provider: S.anbieter, model: S.modell }; };
const neu = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
const knopf = (text, fn, cls) => { const b = neu('button', text, cls); b.type = 'button'; b.addEventListener('click', fn); return b; };

// ---------- Regler und Feld ----------
function faderBauen() {
    $('fader').replaceChildren(...FADER.map((k) => {
        const l = neu('label', undefined, 'mp-zeile'), i = document.createElement('input'), o = neu('output', String(S.fader[k]));
        Object.assign(i, { type: 'range', min: 0, max: 4, step: 1, value: S.fader[k], id: 'f-' + k });
        i.addEventListener('input', () => { S.fader[k] = Number(i.value); o.textContent = i.value; merke(); });
        l.append(neu('span', t('f_' + k)), i, o);
        return l;
    }));
}
function achsenZeigen() {
    ['x', 'y'].forEach((a) => { $(a).value = xyStufe(S.xy[a]); $(a + 'wert').textContent = String(xyStufe(S.xy[a])); });
}
function padBauen() {
    if (pad) pad.destroy();
    pad = baueXYPad({
        x: S.xy.x, y: S.xy.y, snap: 5, ariaLabel: t('xyAria'), labels: { left: t('xyL'), right: t('xyR'), top: t('xyT'), bottom: t('xyB') },
        onInput: (p) => { S.xy = { x: p.x, y: p.y }; achsenZeigen(); },
        onChange: merke,
    });
    pad.setLocked(sperre);
    $('xy').append(pad.el);
}
function sperren() {
    const { provider, model } = ziel(), p = P.get(provider);
    const zu = (key) => !!p && ['off', 'error', 'fixed', 'config'].includes(HeinzCaps.cell(provider, p.baseUrl, model, key).state);
    // mit einer Konfiguration reicht HeinzProviders.configChat nur die Temperatur durch: Top-P steht dann fest
    sperre = { x: !!konfig() || zu('top_p'), y: zu('temperature') };
    if (pad) pad.setLocked(sperre);
    $('x').disabled = sperre.x; $('y').disabled = sperre.y;
    const h = [sperre.x ? t('sperreX') : '', sperre.y ? t('sperreY') : ''].filter(Boolean).join(' ');
    $('sperre').hidden = !h; $('sperre').textContent = h;
}

// ---------- Modellwahl ----------
function hinweis() {
    const p = P.get(ziel().provider), cloud = !!p && !p.local;
    $('onlinezeile').hidden = !cloud; $('online').checked = P.onlineAllowed();
    const text = !cloud ? '' : !P.onlineAllowed() ? t('offline') : p.needsKey && !P.getKey(p.id) ? t('keinKey') : t('geht');
    $('hinweis').hidden = !text; $('hinweis').textContent = text;
}
function anbieterFuellen() {
    const sel = $('anbieter'), opt = (v, n) => { const o = neu('option', n); o.value = v; return o; };
    const engines = P.list().filter((p) => p.baseUrl).map((p) => opt(p.id, p.name));
    const konfs = P.configs().filter((c) => c.provider && c.model).map((c) => opt('config:' + c.id, t('konfig', { n: P.configLabel(c).name })));
    sel.replaceChildren(...engines, ...konfs);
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
    sel.replaceChildren(); hinweis(); sperren();
    if (c) return;
    const p = P.get(S.anbieter);
    if (!p || (!p.local && (!P.onlineAllowed() || (p.needsKey && !P.getKey(p.id))))) return;      // ohne Erlaubnis keine Anfrage nach außen
    let namen = [];
    try { namen = await P.models(S.anbieter); } catch (e) { if (nr === listeNr) { $('hinweis').hidden = false; $('hinweis').textContent = t('liste', { e: e.message }); } return; }
    if (nr !== listeNr) return;
    sel.replaceChildren(...namen.map((n) => { const o = neu('option', n); o.value = n; return o; }));
    if (!namen.length) { $('hinweis').hidden = false; $('hinweis').textContent = t('keineModelle'); }
    if (!namen.includes(S.modell)) S.modell = namen[0] || '';
    sel.value = S.modell;
    sperren();
}

// ---------- Ausgabe ----------
function zeigen(laufend) {
    $('ausgabe').hidden = !S.ergebnis && !laufend;
    const box = $('ergebnis'), diff = !laufend && S.ergebnis ? werteDiff(S.quelle, S.ergebnis) : null;
    $('zaehler').textContent = laufend ? t('ergebnisH') : !diff ? t('ohneDiff') : diff.anzahl === 1 ? t('zaehler1') : t('zaehler', { n: diff.anzahl });
    if (diff && $('diffan').checked) box.replaceChildren(...diff.teile.map((x) => neu(x.art === 'alt' ? 'del' : x.art === 'neu' ? 'ins' : 'span', x.text)));
    else box.textContent = S.ergebnis;
    ['kopieren', 'export', 'postfach'].forEach((id) => { $(id).disabled = !!laufend; });
}
async function mischen() {
    if (lauf) return;
    const text = $('text').value.trim(), { provider, model } = ziel(), c = konfig();
    if (!text) return msg(t('leer'), 'warn');
    if (!provider || !model) return msg(t('waehlen'), 'warn');
    const ac = lauf = new AbortController(), pr = bauePrompt({ text, ziel: S.ziel, fader: S.fader, xy: S.xy, lang: H.lang }), sm = sampling(S.xy);
    const vorher = { quelle: S.quelle, ergebnis: S.ergebnis };
    S.quelle = text; S.ergebnis = '';
    $('los').hidden = true; $('stopp').hidden = false; msg(t('laeuft')); zeigen(true);
    const onDelta = (d) => { S.ergebnis += d; $('ergebnis').textContent = S.ergebnis; };
    let ok = false;
    try {
        await P.prepare(provider, model);
        if (ac.signal.aborted) throw new DOMException('aborted', 'AbortError');
        let r;
        if (c) r = await P.configChat(c, pr.messages, { signal: ac.signal, onDelta, temperature: sperre.y ? undefined : sm.temperature });
        else {
            const rt = P.runtime(provider, model), options = { ...rt.options };
            if (!sperre.y) options.temperature = sm.temperature;
            if (!sperre.x) options.top_p = sm.top_p;
            r = await P.chat(provider, { model, messages: pr.messages, options, keepAlive: rt.keepAlive, stream: true, signal: ac.signal, onDelta });
        }
        S.ergebnis = (r.text || S.ergebnis).trim();
        ok = !!S.ergebnis;
        msg(ok ? '' : t('nichts'), ok ? '' : 'warn');
    } catch (e) {
        msg(ac.signal.aborted ? t('abbruch') : t('fehler', { e: e.message }), ac.signal.aborted ? 'warn' : 'err');
    }
    lauf = null; $('los').hidden = false; $('stopp').hidden = true;
    if (!S.ergebnis) Object.assign(S, vorher);       // ein Fehlschlag löscht das letzte Ergebnis nicht
    zeigen(false);
    if (ok) { verlaufDazu(); verlaufZeigen(); }
    waechter.jetzt();
}
function exportieren() {
    const regler = FADER.filter((k) => S.fader[k]).map((k) => t('f_' + k) + ' ' + S.fader[k]).join(', ');
    const md = '# ' + t('titel', { z: t('z_' + S.ziel) }) + '\n\n' + (regler ? regler + '\n\n' : '') + S.ergebnis + '\n';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' }));
    a.download = 'mischpult-' + new Date().toISOString().slice(0, 10) + '.md';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function insPostfach() {
    let r;
    try { r = await HeinzPostfach.legen('wikiheinz', 'merke', { titel: t('titel', { z: t('z_' + S.ziel) }), text: S.ergebnis, tags: ['mischpult'] }, { von: 'mischpult' }); }
    catch (e) { r = { zustand: 'fehler' }; }
    const k = { abgelegt: ['gelegt', 'ok'], voll: ['voll', 'warn'], 'zu-lang': ['zulang', 'warn'] }[r.zustand] || ['postFehler', 'err'];
    msg(t(k[0]), k[1]);
}

// ---------- Voreinstellungen und Verlauf ----------
function anwenden() { $('ziel').value = S.ziel; faderBauen(); achsenZeigen(); if (pad) pad.set(S.xy.x, S.xy.y); merke(); }
function eintrag(text, holen, weg) {
    const d = neu('div', undefined, 'mp-eintrag'), x = knopf('✕', weg, 'ibtn');
    x.setAttribute('aria-label', t('loeschen'));
    d.append(knopf(text, holen), x);
    return d;
}
function presetsZeigen() {
    const l = presets();
    $('presets').replaceChildren(...(l.length ? l.map((p) => eintrag(p.name, () => { setze(p); anwenden(); }, () => { presetWeg(p.name); presetsZeigen(); })) : [neu('div', t('keinPreset'), 'help')]));
}
function verlaufZeigen() {
    const l = verlauf();
    $('verlauf').replaceChildren(...(l.length ? l.map((v) => eintrag(v.quelle.slice(0, 80), () => {
        if (lauf) return;
        setze(v); S.quelle = v.quelle; S.ergebnis = v.ergebnis; $('text').value = v.quelle; anwenden(); zeigen(false); waechter.jetzt();
    }, () => { verlaufWeg(v.zeit); verlaufZeigen(); })) : [neu('div', t('keinVerlauf'), 'help')]));
}

function texte() {
    H.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    document.documentElement.lang = H.lang;
    document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = t(e.dataset.i); });
    $('text').placeholder = t('textPh'); $('presetname').placeholder = t('presetName');
    $('ziel').replaceChildren(...ZIELE.map((z) => { const o = neu('option', t('z_' + z)); o.value = z; return o; }));
    $('ziel').value = S.ziel;
    faderBauen(); achsenZeigen(); padBauen(); presetsZeigen(); verlaufZeigen();
}

async function start() {
    await HeinzStore.open();
    await HeinzCaps.load();
    lade();
    const e = entwurfLesen('mischpult');
    if (e) { setze(e); S.quelle = String(e.quelle || ''); S.ergebnis = String(e.ergebnis || ''); $('text').value = String(e.text || ''); }
    texte();
    anbieterFuellen();
    zeigen(false);
    waechter = entwurfWaechter({ seite: 'mischpult', sammle: () => ($('text').value || S.ergebnis ? { text: $('text').value, quelle: S.quelle, ergebnis: lauf ? '' : S.ergebnis, ziel: S.ziel, fader: S.fader, xy: S.xy } : null) });
    H.onLang(() => { texte(); anbieterFuellen(); const m = $('modellfeld').hidden; hinweis(); sperren(); zeigen(!!lauf); if (!m && !$('modell').options.length) modelleFuellen(); msg(''); });
    $('ziel').addEventListener('change', () => { S.ziel = $('ziel').value; merke(); });
    ['x', 'y'].forEach((a) => $(a).addEventListener('input', () => { S.xy[a] = Number($(a).value) / 4; achsenZeigen(); pad.set(S.xy.x, S.xy.y); merke(); }));
    $('anbieter').addEventListener('change', () => { S.anbieter = $('anbieter').value; S.modell = ''; merke(); modelleFuellen(); });
    $('modell').addEventListener('change', () => { S.modell = $('modell').value; P.setActiveModel(S.anbieter, S.modell); merke(); sperren(); });
    $('online').addEventListener('change', () => { P.setOnlineAllowed($('online').checked); modelleFuellen(); });
    $('los').addEventListener('click', mischen);
    $('stopp').addEventListener('click', () => lauf && lauf.abort());
    $('diffan').addEventListener('change', () => zeigen(!!lauf));
    $('kopieren').addEventListener('click', () => H.copy(S.ergebnis).then(() => msg(t('kopiert'), 'ok'), () => msg(t('kopierFehler'), 'err')));
    $('export').addEventListener('click', exportieren);
    $('postfach').addEventListener('click', insPostfach);
    $('presetneu').addEventListener('click', () => { presetSpeichern($('presetname').value); $('presetname').value = ''; presetsZeigen(); });
    await modelleFuellen();
    document.documentElement.dataset.mp = 'bereit';
}
start();
