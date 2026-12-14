/* tools/companion/ui/chat.js – Chatseite (Gerüst): Personenleiste, Modellwahl, API-Schlüssel, „Online erlauben“. Noch kein Senden. */
import { HeinzProviders as P } from '../../../lib/providers.js';
import { t } from './i18n.js';
import * as M from '../mod/daten.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => Heinz.esc(s);
let modelle = [];

Heinz.header({ sub: { en: 'Companions', de: 'Companions' }, back: '/' });
await M.start();

/* Gewählt ist nur, wer im Chat eingeblendet ist; ein ausgeblendeter Companion erscheint nirgends auf dieser Seite. */
function aktiv() { const d = M.lesen(), sichtbar = M.imChat(d); return [d, sichtbar.find((c) => c.id === d.aktiv) || sichtbar[0] || null, sichtbar]; }
function blatt(auf) { $('cp-blatt').classList.toggle('open', auf); $('cp-scrim').classList.toggle('open', auf); }

function male() {
    const [d, c, sichtbar] = aktiv();
    $('cp-leiste').innerHTML = sichtbar.map((x) => '<button type="button" role="tab" class="cp-taste' + (x === c ? ' an' : '') + '" aria-selected="' + (x === c) + '" data-id="' + esc(x.id) + '" style="--mc:' + M.farbe(d, x) + '"><span class="kappe">' + esc((x.name || '?').trim().charAt(0).toUpperCase() || '?') + '</span><span class="nm">' + esc(x.name) + '</span></button>').join('');
    $('cp-leiste').hidden = !c;
    const zdr = c && c.zdr !== false;
    $('cp-status').innerHTML = c ? '<span>' + t('engine') + '</span><b>' + esc(c.modell || t('stKein')) + '</b><em id="cp-zdr" class="' + (zdr ? 'an' : 'aus') + '">' + t(zdr ? 'zdrAnK' : 'zdrAusK') + '</em>' : '';
    $('cp-hinweise').innerHTML = P.onlineAllowed() ? '' : '<div class="notice warn" id="cp-online"><span>' + t('online') + ' <small>' + t('onlineH') + '</small><br><button class="pill acc" type="button" id="cp-online-an">' + t('onlineAn') + '</button></span></div>';
    $('cp-verlauf').textContent = c ? t('leer') : t('niemand');
    $('cp-text').placeholder = t('eingabe');
    $('cp-text').title = t('bald');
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
