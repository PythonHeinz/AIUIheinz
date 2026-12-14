/* tools/companion/ui/chat.js – Chatseite (Gerüst): Personenleiste, Modellwahl, API-Schlüssel, „Online erlauben“. Noch kein Senden. */
import { HeinzProviders as P } from '../../../lib/providers.js';
import { t } from './i18n.js';
import * as M from '../mod/daten.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => Heinz.esc(s);
let modelle = [];

Heinz.header({ sub: { en: 'Companions', de: 'Companions' }, back: '/' });
await M.start();

function aktiv() { const d = M.lesen(); return [d, M.finde(d, d.aktiv)]; }

function male() {
    const [d, c] = aktiv();
    $('cp-leiste').innerHTML = d.liste.map((x) => '<button type="button" role="tab" class="cp-taste' + (x === c ? ' an' : '') + '" aria-selected="' + (x === c) + '" data-id="' + esc(x.id) + '" style="--mc:' + M.farbe(d, x) + '"><span class="kappe">' + esc((x.name || '?').trim().charAt(0).toUpperCase() || '?') + '</span><span class="nm">' + esc(x.name) + '</span></button>').join('');
    let h = '';
    if (!P.onlineAllowed()) h += '<div class="notice warn" id="cp-online"><span>' + t('online') + ' <small>' + t('onlineH') + '</small><br><button class="pill acc" type="button" id="cp-online-an">' + t('onlineAn') + '</button></span></div>';
    if (!P.getKey('openrouter')) h += '<div class="notice" id="cp-key"><span><b>' + t('keyL') + '</b><br><small>' + t('keyH') + '</small><input class="inp" type="password" id="cp-key-feld" autocomplete="off"><button class="pill" type="button" id="cp-key-ok">' + t('keySpeichern') + '</button></span></div>';
    $('cp-hinweise').innerHTML = h;
    const ids = c.modell && !modelle.includes(c.modell) ? [c.modell, ...modelle] : modelle;
    $('cp-modell').innerHTML = '<option value="">' + t('modellWahl') + '</option>' + ids.map((m) => '<option value="' + esc(m) + '"' + (m === c.modell ? ' selected' : '') + '>' + esc(m) + '</option>').join('');
    $('cp-modell-l').textContent = t('modell');
    $('cp-laden').textContent = t('modellLaden');
    $('cp-laden').disabled = !P.onlineAllowed() || !P.getKey('openrouter');
    $('cp-status').innerHTML = '<dt>' + t('stModell') + '</dt><dd>' + esc(c.modell || t('stKein')) + '</dd><dt>' + t('stAnbieter') + '</dt><dd>' + t('stAnbieterW') + '</dd>' +
        '<dt>ZDR</dt><dd id="cp-zdr" class="' + (c.zdr !== false ? 'an' : 'aus') + '">' + t(c.zdr !== false ? 'stZdrAn' : 'stZdrAus') + ' · <a href="admin.html#' + esc(c.id) + '/tModell">' + t('aendern') + '</a></dd>';
    $('cp-verlauf').textContent = t('leer');
    $('cp-text').placeholder = t('eingabe');
    $('cp-bald').textContent = t('bald');
    $('cp-admin').textContent = t('admin');
    $('cp-admin').href = 'admin.html#' + c.id;
}

document.querySelector('.cp').addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.id) { await M.aendern((d) => { d.aktiv = b.dataset.id; }); male(); }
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
    await M.aendern((d) => { M.finde(d, c.id).modell = e.target.value; });
});
Heinz.onLang(male);
window.addEventListener('pageshow', male);
male();
