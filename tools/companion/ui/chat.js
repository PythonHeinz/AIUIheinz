/* tools/companion/ui/chat.js – Chatseite (Gerüst): Personenleiste, Modellwahl, API-Schlüssel, „Online erlauben“. Noch kein Senden. */
import { HeinzProviders as P } from '../../../lib/providers.js';
import { t } from './i18n.js';
import * as M from '../mod/daten.js';
import { system, VERLAUF } from '../mod/prompt.js';
import { tarnung, streichen } from '../mod/schutz.js';
import { senden } from '../mod/senden.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => Heinz.esc(s);
let modelle = [];
const laufend = {};      // je Companion eine offene Anfrage: { text, ab }
const offen = {};        // je Companion die letzte Störung: { art, meldung }
const entwurf = {};      // je Companion der noch nicht gesendete Text
let gezeigt = '';

Heinz.header({ sub: { en: 'Companions', de: 'Companions' }, back: '/' });
await M.start();

/* Gewählt ist nur, wer im Chat eingeblendet ist; ein ausgeblendeter Companion erscheint nirgends auf dieser Seite. */
function aktiv() { const d = M.lesen(), sichtbar = M.imChat(d); return [d, sichtbar.find((c) => c.id === d.aktiv) || sichtbar[0] || null, sichtbar]; }
function blatt(auf) { $('cp-blatt').classList.toggle('open', auf); $('cp-scrim').classList.toggle('open', auf); }

function meta(m) { return [m.modell, m.anbieter, m.zdr ? t('zdrKurz') : t('ohneZdrKurz')].filter(Boolean).map(esc).join(' · '); }
function maleVerlauf() {
    const [, c] = aktiv(), box = $('cp-verlauf'), knopf = $('cp-senden');
    const liste = c ? M.verlauf(c.id) : [], l = c && laufend[c.id], f = c && offen[c.id];
    let h = liste.map((m) => '<div class="cp-blase ' + (m.rolle === 'user' ? 'ich' : 'du') + '">' + esc(m.text) + (m.rolle === 'user' ? '' : '<small>' + meta(m) + '</small>') + '</div>').join('');
    // Seite verlassen, bevor die Antwort kam: die eigene Nachricht steht noch offen
    if (!l && !f && liste.length && liste[liste.length - 1].rolle === 'user') h += '<button type="button" class="pill cp-nochmal" id="cp-erneut">' + t('erneut') + '</button>';
    if (l) h += '<div class="cp-blase du laeuft">' + esc(l.text || t('tippt')) + '</div>';
    if (f) h += '<div class="notice warn" id="cp-stoerung"><span>' + esc(f.meldung) + '<br>' + (f.art === 'zdr' ? '<button type="button" class="pill" id="cp-ohne">' + t('einmalOhne') + '</button> <button type="button" class="pill" id="cp-egal">' + t('abbrechen') + '</button>' : '<button type="button" class="pill" id="cp-erneut">' + t('erneut') + '</button>') + '</span></div>';
    box.innerHTML = h || '<p class="cp-leer">' + (c ? t('leer') : t('niemand')) + '</p>';
    box.scrollTop = box.scrollHeight;
    knopf.disabled = !c;
    knopf.setAttribute('aria-label', t(l ? 'stoppen' : 'senden'));
    knopf.classList.toggle('stopp', !!l);
    knopf.innerHTML = '<svg class="i"><use href="/lib/icons.svg#i-' + (l ? 'stop' : 'send') + '"/></svg>';
}

/* Antwort auf die letzte eigene Nachricht holen. Getarnt wird alles, was hinausgeht; zurückgetauscht alles, was kommt. */
async function antworten(id, ohneZdr) {
    const d = M.lesen(), c = M.finde(d, id), liste = M.verlauf(id);
    if (laufend[id] || !liste.length || liste[liste.length - 1].rolle !== 'user') return;
    delete offen[id];
    const tarn = tarnung(d.liste.flatMap((x) => x.personen.map((p) => p.name)));
    const teil = M.anfrage(ohneZdr ? Object.assign({}, c, { zdr: false }) : c);
    const messages = [{ role: 'system', content: tarn.verbergen(system(c, liste[liste.length - 1].text, new Date(), Heinz.lang)) }]
        .concat(liste.slice(-VERLAUF).map((m) => ({ role: m.rolle, content: tarn.verbergen(m.text) })));
    const l = laufend[id] = { text: '', ab: new AbortController() };
    maleVerlauf();
    const fertig = (text, anbieter) => M.verlaufSetzen(id, M.verlauf(id).concat({ rolle: 'assistant', text, zeit: Date.now(), modell: teil.model, anbieter, zdr: !!teil.provider }));
    try {
        const r = await senden(P, teil, messages, (text) => { l.text = tarn.zeigen(text); if (gezeigt === id) maleVerlauf(); }, l.ab.signal);
        // nur speichern, wenn die Unterhaltung nicht inzwischen neu begonnen wurde
        if (!l.verworfen) await fertig(tarn.zeigen(r.text), r.anbieter);
    } catch (e) {
        if (l.ab.signal.aborted) { if (!l.verworfen && l.text) await fertig(l.text, ''); }
        else {
            const art = e.art || (e.name === 'TypeError' ? 'netz' : 'dienst');
            const texte = { zdr: 'ohneZdr', online: 'eOnline', key: 'eKey', modell: 'eModell', leer: 'eLeer', netz: 'eNetz', dienst: 'eDienst' };
            offen[id] = { art, meldung: t(texte[art], { e: e.message }) };
        }
    }
    delete laufend[id];
    male();
}
async function abschicken() {
    const [, c] = aktiv();
    if (!c) return;
    if (laufend[c.id]) { laufend[c.id].ab.abort(); return; }
    const text = streichen($('cp-text').value.trim());
    if (!text) return;
    $('cp-text').value = '';
    const liste = M.verlauf(c.id);
    await M.verlaufSetzen(c.id, liste.concat({ rolle: 'user', text, zeit: Date.now() }));
    await antworten(c.id);
}

function male() {
    const [d, c, sichtbar] = aktiv();
    $('cp-leiste').innerHTML = sichtbar.map((x) => '<button type="button" role="tab" class="cp-taste' + (x === c ? ' an' : '') + '" aria-selected="' + (x === c) + '" data-id="' + esc(x.id) + '" style="--mc:' + M.farbe(d, x) + '"><span class="kappe">' + esc((x.name || '?').trim().charAt(0).toUpperCase() || '?') + '</span><span class="nm">' + esc(x.name) + '</span></button>').join('');
    $('cp-leiste').hidden = !c;
    const zdr = c && c.zdr !== false;
    $('cp-status').innerHTML = c ? '<span>' + t('engine') + '</span><b>' + esc(c.modell || t('stKein')) + '</b><em id="cp-zdr" class="' + (zdr ? 'an' : 'aus') + '">' + t(zdr ? 'zdrAnK' : 'zdrAusK') + '</em>' : '';
    $('cp-hinweise').innerHTML = P.onlineAllowed() ? '' : '<div class="notice warn" id="cp-online"><span>' + t('online') + ' <small>' + t('onlineH') + '</small><br><button class="pill acc" type="button" id="cp-online-an">' + t('onlineAn') + '</button></span></div>';
    const jetzt = c ? c.id : '';
    if (jetzt !== gezeigt) { if (gezeigt) entwurf[gezeigt] = $('cp-text').value; $('cp-text').value = entwurf[jetzt] || ''; gezeigt = jetzt; }
    maleVerlauf();
    $('cp-schutz').textContent = t('schutz');
    $('cp-neustart').textContent = t('neuStart'); delete $('cp-neustart').dataset.sicher;
    $('cp-neustart').disabled = !c || !M.verlauf(c.id).length;
    $('cp-neustart-h').textContent = t('neuStartH');
    $('cp-text').placeholder = t('eingabe');
    $('cp-menu').setAttribute('aria-label', t('menu'));
    $('cp-blatt-titel').textContent = c ? c.name : t('menu');
    $('cp-zu').textContent = t('schliessen');
    const ids = c && c.modell && !modelle.includes(c.modell) ? [c.modell, ...modelle] : modelle;
    $('cp-modell').innerHTML = '<option value="">' + t('modellWahl') + '</option>' + ids.map((m) => '<option value="' + esc(m) + '"' + (c && m === c.modell ? ' selected' : '') + '>' + esc(m) + '</option>').join('');
    $('cp-modell').disabled = !c;
    $('cp-modell-l').textContent = t('modell');
    $('cp-laden').textContent = t('modellLaden');
    $('cp-laden').disabled = !P.onlineAllowed() || !P.getKey('openrouter');
    $('cp-schluessel').innerHTML = P.getKey('openrouter') ? '<small class="help">' + t('keyDa') + '</small>' : '<div class="notice" id="cp-key"><span><b>' + t('keyL') + '</b><br><small>' + t('keyH') + '</small><input class="inp" type="password" id="cp-key-feld" autocomplete="off"><button class="pill" type="button" id="cp-key-ok">' + t('keySpeichern') + '</button></span></div>';
    $('cp-infos').innerHTML = c ? '<dt>' + t('stAnbieter') + '</dt><dd>' + t('stAnbieterW') + '</dd><dt>ZDR</dt><dd>' + t(zdr ? 'stZdrAn' : 'stZdrAus') + ' · <a href="admin.html#' + esc(c.id) + '/tModell">' + t('aendern') + '</a></dd>' : '';
    $('cp-admin').textContent = t('admin');
    $('cp-admin').href = c ? 'admin.html#' + c.id : 'admin.html';
}

document.body.addEventListener('click', async (e) => {
    if (e.target.id === 'cp-scrim') return blatt(false);
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.id) { await M.aendern((d) => { d.aktiv = b.dataset.id; }); male(); }
    else if (b.id === 'cp-menu' || b.id === 'cp-status') blatt(true);
    else if (b.id === 'cp-zu') blatt(false);
    else if (b.id === 'cp-senden') await abschicken();
    else if (b.id === 'cp-erneut') await antworten(gezeigt);
    else if (b.id === 'cp-ohne') await antworten(gezeigt, true);
    else if (b.id === 'cp-egal') { delete offen[gezeigt]; maleVerlauf(); }
    else if (b.id === 'cp-neustart') {
        if (!b.dataset.sicher) { b.dataset.sicher = '1'; b.textContent = t('neuStartSicher'); return; }
        if (laufend[gezeigt]) { laufend[gezeigt].verworfen = true; laufend[gezeigt].ab.abort(); }
        delete offen[gezeigt];
        await M.verlaufLoeschen(gezeigt);
        blatt(false); male();
    }
    else if (b.id === 'cp-online-an') { P.setOnlineAllowed(true); male(); }
    else if (b.id === 'cp-key-ok') { const v = $('cp-key-feld').value.trim(); if (v) { P.setKey('openrouter', v); male(); } }
    else if (b.id === 'cp-laden') {
        $('cp-fehler').hidden = true;
        b.disabled = true;
        try { modelle = (await P.models('openrouter')).sort(); male(); }
        catch (er) { $('cp-fehler').textContent = t('modellFehler', { e: er.message }); $('cp-fehler').hidden = false; b.disabled = false; }
    }
});
$('cp-modell').addEventListener('change', async (e) => {
    const [, c] = aktiv();
    if (!c) return;
    await M.aendern((d) => { M.finde(d, c.id).modell = e.target.value; });
    male();
});
Heinz.onLang(male);
window.addEventListener('pageshow', male);
male();
