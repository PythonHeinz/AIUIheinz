/* tools/hilfe/hilfe.js – „Frag Heinz“ (Phase 1): Suche im Handbuch ohne Modell. Quelle: docs/benutzer/ über lib/hilfe/ (HeinzHilfe).
 * Treffer sind Kapitelkarten mit Auszug, Stand und Pfad; Tippen öffnet das Kapitel im Handbuch (/tools/handbuch/index.html?k=<id>).
 * Steht nichts im Handbuch, sagt die Seite das. Es geht nichts nach außen. ES module, keine Kreise. */
import { laden, suche, vorschlaege } from '/lib/hilfe/index.js';

const Heinz = window.Heinz;
const D = {
    en: { sub: 'ask heinz', intro: 'Ask in your own words. The answer comes from the manual on this device, no model needed. The manual is written in German so far.', ph: 'e.g. How do I attach a photo?', go: 'Search',
        loading: 'Loading the manual …', fail: 'The manual could not be loaded ({m}).', none: 'Nothing about this in the manual. Try other words, or open the manual.', open: 'Open manual', hint: 'Try asking', folgt: 'The chapter for this is not written yet: {t}.', ch: 'Chapter', more: 'Possibly related', ctx: 'Asked from {t}', ctxOff: 'Search everything' },
    de: { sub: 'frag heinz', intro: 'Frag in eigenen Worten. Die Antwort kommt aus dem Handbuch auf diesem Gerät, ein Modell ist nicht nötig. Das Handbuch liegt bisher nur auf Deutsch vor.', ph: 'z. B. Wie hänge ich ein Foto an?', go: 'Suchen',
        loading: 'Handbuch wird geladen …', fail: 'Das Handbuch konnte nicht geladen werden ({m}).', none: 'Dazu steht nichts im Handbuch. Versuche andere Wörter oder öffne das Handbuch.', open: 'Handbuch öffnen', hint: 'Zum Beispiel fragen', folgt: 'Das Kapitel dazu ist noch nicht geschrieben: {t}.', ch: 'Kapitel', more: 'Vielleicht verwandt', ctx: 'Gefragt aus {t}', ctxOff: 'Überall suchen' }
};
const t = (k, v) => Heinz.t(D, k, v);
const $ = (id) => document.getElementById(id);
const esc = (s) => Heinz.esc(s);
const state = { frage: '', ergebnis: null, bereit: false, fehler: '', von: '', vonName: null, vonEntry: '' };
const VON_OK = /^[a-z0-9_-]{1,40}$/;   // werkzeug id from ?von=, never put into HTML unchecked
async function ladeVon() {
    const v = (new URLSearchParams(location.search).get('von') || '').toLowerCase(); if (!VON_OK.test(v)) return;
    state.von = v; state.vonName = { en: v, de: v };
    try { const r = await fetch('/api/tools'), l = await r.json(), tool = (l.tools || l).find(x => x.id === v); if (tool) { state.vonName = tool.name || state.vonName; state.vonEntry = tool.entry ? '/' + String(tool.entry).replace(/^\//, '') : ''; } } catch (e) { /* the id alone is enough */ }
}
const geprueft = () => { try { const m = Heinz.store('handbuch').get('marks', {}); return Object.keys(m).filter(k => m[k] && m[k].ok); } catch (e) { return []; } };

function render() {
    $('intro').textContent = t('intro'); $('q').placeholder = t('ph'); $('go').textContent = t('go');
    $('ctx').innerHTML = state.von ? '<span>' + esc(t('ctx', { t: Heinz.pick(state.vonName) || state.von })) + '</span> <button type="button" class="pill" id="ctx-off">' + esc(t('ctxOff')) + '</button>' : '';
    $('msg').textContent = state.fehler ? t('fail', { m: state.fehler }) : state.bereit ? '' : t('loading');
    const vs = state.bereit && !state.ergebnis ? vorschlaege({ max: 6 }) : [];
    $('vorschlaege').innerHTML = vs.length ? '<div class="caps" style="width:100%">' + esc(t('hint')) + '</div>' + vs.map(v => '<button type="button" class="pill" data-q="' + esc(v.frage) + '">' + esc(v.frage) + '</button>').join('') : '';
    const r = state.ergebnis; let h = '';
    if (r) {
        if (r.zustand === 'folgt') h += '<div class="hl-n">' + esc(t('folgt', { t: r.folgt.map(x => x.id + ' ' + x.titel).join(', ') })) + '</div>';
        else if (r.zustand === 'leer') h += '<div class="hl-n">' + esc(t('none')) + '</div>';
        r.treffer.forEach(function (k, i) {
            h += '<button type="button" class="hl-k' + (i === 0 ? ' top' : '') + '" data-id="' + esc(k.id) + '"><div class="hl-kt"><span class="hl-id">' + esc(k.id) + '</span><span class="hl-t">' + esc(k.titel) + '</span></div>' +
                (k.pfad && k.pfad !== 'außerhalb der App' ? '<div class="hl-pfad">' + esc(k.pfad) + '</div>' : '') + '<p class="hl-a">' + esc(k.auszug) + '</p>' + (k.hinweis ? '<p class="hl-h">' + esc(k.hinweis) + '</p>' : '') + '</button>';
        });
        if (r.zustand === 'ok' && r.folgt.length) h += '<div class="hl-n">' + esc(t('folgt', { t: r.folgt.map(x => x.id + ' ' + x.titel).join(', ') })) + '</div>';
    }
    $('treffer').innerHTML = h;
}

function frage(text) {
    state.frage = String(text || '').trim(); $('q').value = state.frage;
    state.ergebnis = state.frage ? suche(state.frage, { max: 4, sprache: Heinz.lang === 'de' ? 'de' : 'en', geprueft: geprueft(), bevorzuge: state.von ? ['werkzeug:' + state.von] : [] }) : null;
    render();
    const u = new URL(location.href); if (state.frage) u.searchParams.set('q', state.frage); else u.searchParams.delete('q'); history.replaceState(history.state, '', u);
}

async function main() {
    await ladeVon();
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: state.vonEntry || '/' });
    render();
    $('ctx').addEventListener('click', function (e) { if (e.target.closest('#ctx-off')) { state.von = ''; const u = new URL(location.href); u.searchParams.delete('von'); history.replaceState(history.state, '', u); if (state.frage) frage(state.frage); else render(); } });
    $('form').addEventListener('submit', function (e) { e.preventDefault(); frage($('q').value); });
    $('vorschlaege').addEventListener('click', function (e) { const b = e.target.closest('[data-q]'); if (b) frage(b.getAttribute('data-q')); });
    $('treffer').addEventListener('click', function (e) { const b = e.target.closest('[data-id]'); if (b) location.href = '/tools/handbuch/index.html?k=' + encodeURIComponent(b.getAttribute('data-id')); });
    Heinz.onLang(function () { if (state.frage) frage(state.frage); else render(); });
    const r = await laden(); state.bereit = r.zustand === 'bereit'; state.fehler = r.fehler || '';
    const q = new URLSearchParams(location.search).get('q'); if (q) frage(q); else render();
    document.documentElement.setAttribute('data-hilfe', state.bereit ? 'ready' : 'error');
}
main();
