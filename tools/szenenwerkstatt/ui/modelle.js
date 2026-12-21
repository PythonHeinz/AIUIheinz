/* tools/szenenwerkstatt/ui/modelle.js – Register „Modelle“ als drei Karten und die Modellauswahl als Blatt von unten.
 * Vermittler, Schlüssel, „Online erlauben“ und die Modellliste liegen im Blatt. Farben nur aus lib/core.css. */
import { t } from './i18n.js';
import * as M from '../mod/daten.js';
import { HeinzProviders as P } from '../../../lib/providers.js';

const esc = (s) => Heinz.esc(String(s === undefined || s === null ? '' : s));
const HOECHSTENS = 200;
const listen = {}, stand = {};      // je Vermittler: Liste und Meldung
let offen = null, H = null;      // offen: { hash, pfad, leer, wer }
export function einrichten(helfer) { H = helfer; }

const konfigName = (wert) => { const c = P.configRef(wert); return c ? P.configLabel(c).name : t('konfigWeg'); };      // Name der Konfiguration; gelöscht: Hinweis
const info = (text) => '<details class="sz-info"><summary aria-label="' + t('mehrDazu') + '">i</summary><p>' + text + '</p></details>';
const badge = (wer) => '<span class="sz-verm ' + wer + '">' + M.VERMITTLER[wer] + '</span>';
export function feld(o, pfad, titel, leer) {
    const jetzt = o[pfad] || '', x = M.teileModell(jetzt);
    return '<button type="button" class="pill sz-mpille" data-modell="' + pfad + '" data-label="' + esc(titel) + '" data-leer="' + esc(leer || '') + '" aria-label="' + esc(titel) + '"><span class="pv' + (jetzt ? '' : ' leer') + '">' + esc(jetzt ? (x.vermittler === 'config' ? konfigName(jetzt) : x.model) : leer || t('keines')) + '</span>' +
        (jetzt ? badge(x.vermittler) : '') + '<svg class="i sm"><use href="/lib/icons.svg#i-chev-r"/></svg></button>';
}
export function temperatur(o, pfad, leer, erklaert) {
    const jetzt = o[pfad] || '';
    return '<div class="sz-temp"><label><span>' + t('temperatur') + '</span><select class="sel" data-pfad="' + pfad + '"><option value="">' + esc(leer) + '</option>' +
        M.TEMPERATUREN.map((v) => '<option value="' + v + '"' + (v === jetzt ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></label>' + (erklaert ? info(t('temperaturH')) : '') + '</div>';
}
const karte = (titel, unter, inhalt, extra) => '<section class="sz-mkarte' + (extra || '') + '"><div class="sz-mkopf"><h3>' + titel + '</h3>' + unter + '</div>' + inhalt + '</section>';

export function seite(d, bereit) {
    const e = d.einstellungen;
    const or = [M.modellVon(d, ''), M.modellVon(d, 'erzaehler')].concat(d.figuren.map((f) => f.modell)).some((m) => m && M.teileModell(m).vermittler === 'openrouter');
    return (bereit ? '' : '<div class="notice warn"><span>' + t('mNichtBereit') + '</span></div>') +
        karte(t('modell'), info(t('standardInfo')), '<p class="help">' + t('standardU') + '</p>' + feld(e, 'modell', t('modell'), '') + temperatur(e, 'temperatur', t('vorgabe'), true)) +
        karte(t('erzaehlerK'), '', '<p class="help">' + t('erzaehlerU') + '</p>' + feld(e, 'erzaehler', t('erzaehlerK'), t('wieModell')) + temperatur(e, 'temperaturErzaehler', t('wieStandard'), false)) +
        karte(t('datenschutz'), info(t('zdrInfo')), '<div class="sz-schalter"><span><i class="sz-punkt' + (or && e.zdr ? ' an' : '') + '"></i>' + t('zdrL') + '</span><label class="sw"><input type="checkbox" aria-label="' + esc(t('zdrL')) + '" data-pfad="zdr"' + (e.zdr ? ' checked' : '') + '><i></i></label></div>' +
            '<p class="help">' + t('zdrKurz') + '</p>' + (or ? '' : '<p class="help">' + t('zdrKein') + '</p>'), ' sz-zdr' + (or ? '' : ' matt') + (or && e.zdr ? ' aktiv' : ''));
}

/* ---------- Blatt ---------- */
const blatt = document.createElement('div');
blatt.id = 'sz-mblatt'; blatt.hidden = true;
blatt.innerHTML = '<div class="sz-mfeld" role="dialog" aria-modal="true" aria-labelledby="sz-mtitel"><span class="sz-griff"></span><div class="sz-ed-kopf"><h3 id="sz-mtitel"></h3><button class="pill sz-ed-x" type="button" id="sz-mzu"></button></div>' +
    '<div class="sz-mwahl" id="sz-mverm"></div><input class="inp" type="text" id="sz-msuche" autocomplete="off" autocapitalize="off" spellcheck="false"><div id="sz-mliste"></div></div>';
document.body.appendChild(blatt);
const $ = (id) => document.getElementById(id);

function hoehe() { const v = window.visualViewport; if (v) { blatt.style.height = v.height + 'px'; blatt.style.top = v.offsetTop + 'px'; } }
if (window.visualViewport) { visualViewport.addEventListener('resize', hoehe); visualViewport.addEventListener('scroll', hoehe); }

const jetzt = () => { const [s, id] = offen.hash.slice(1).split('/'), d = M.lesen(); return (s === 'figur' ? M.finde(d, id) : d.einstellungen)[offen.pfad] || ''; };
const darf = () => offen.wer === 'config' || (P.onlineAllowed() && !!P.getKey(offen.wer));

function kopf() {
    $('sz-mverm').innerHTML = Object.entries(M.VERMITTLER).map(([id, n]) => '<button type="button" class="pill sz-vp ' + id + (id === offen.wer ? ' an' : '') + '" data-verm="' + id + '" aria-pressed="' + (id === offen.wer) + '">' + n + '</button>').join('') +
        '<button type="button" class="pill sz-neuladen" id="sz-mladen" aria-label="' + t('laden') + '" title="' + t('laden') + '"' + (darf() && offen.wer !== 'config' ? '' : ' disabled') + '>↻</button>';
}
function eintrag(wert, name, herkunft, an) {
    return '<button type="button" class="sz-mein' + (an ? ' an' : '') + '" data-wert="' + esc(wert) + '"><span><b>' + esc(name) + '</b>' + (herkunft ? '<small>' + esc(herkunft) + '</small>' : '') + '</span>' + (an ? '<em aria-hidden="true">✓</em>' : '') + '</button>';
}
const teile = (m) => { const x = M.teileModell(m), i = x.model.indexOf('/'); return i > 0 ? [x.model.slice(i + 1), x.model.slice(0, i)] : [x.model, x.vermittler === 'google' ? 'google' : '']; };

/* Eintragsliste „Config“: die im Dashboard gespeicherten Konfigurationen (Name, darunter Engine · Modell) */
function konfigListe() {
    const wahl = jetzt(), cs = P.configs(), roh = $('sz-msuche').value.trim().toLowerCase();
    const treffer = cs.filter((c) => !roh || (P.configLabel(c).name + ' ' + P.configLabel(c).hint).toLowerCase().includes(roh));
    $('sz-mliste').innerHTML = (offen.leer && !roh ? eintrag('', offen.leer, '', !wahl) : '') + treffer.map((c) => { const l = P.configLabel(c); return eintrag('config:' + c.id, l.name, l.hint, 'config:' + c.id === wahl); }).join('') +
        '<small class="help">' + esc(cs.length ? t('konfigH') : t('konfigLeer')) + '</small>';
}
function liste() {
    if (offen.wer === 'config') return konfigListe();
    const wer = offen.wer, name = M.VERMITTLER[wer], alle = listen[wer] || [], wahl = jetzt();
    const roh = $('sz-msuche').value.trim(), woerter = roh.toLowerCase().split(/\s+/).filter(Boolean);
    const treffer = alle.filter((m) => woerter.every((w) => M.teileModell(m).model.toLowerCase().includes(w)));
    const eigene = roh && !/\s/.test(roh) ? (wer === 'google' && !roh.startsWith('google:') ? 'google:' + roh : roh) : '';
    const zugang = (P.onlineAllowed() ? '' : '<div class="notice warn"><span>' + t('online') + ' <small>' + t('onlineH') + '</small><br><button class="pill acc" type="button" id="sz-online">' + t('onlineAn') + '</button></span></div>') +
        (P.getKey(wer) ? '' : '<div class="notice warn"><span><b>' + t('keyL', { n: name }) + '</b><br><small>' + t('keyH') + '</small><input class="inp sz-geheim" type="text" id="sz-key" autocomplete="off" aria-label="' + t('keyL', { n: name }) + '"><button class="pill acc" type="button" id="sz-key-ok">' + t('speichern') + '</button></span></div>');
    $('sz-mliste').innerHTML = zugang + (offen.leer && !roh ? eintrag('', offen.leer, '', !wahl) : '') +
        treffer.slice(0, HOECHSTENS).map((m) => { const [n, h] = teile(m); return eintrag(m, n, h, m === wahl); }).join('') +
        (treffer.length > HOECHSTENS ? '<small class="help">' + t('mehr', { n: treffer.length - HOECHSTENS }) + '</small>' : '') +
        (eigene && !alle.includes(eigene) ? eintrag(eigene, t('eigeneKennung', { m: eigene }), '', false) : '') +
        '<small class="help" aria-live="polite">' + esc(stand[wer] || (alle.length ? '' : t('ohneListe'))) + (alle.length && roh && !treffer.length ? t('keinTreffer') : '') + '</small>';
}
const zeige = () => { kopf(); liste(); };

async function laden() {
    const wer = offen.wer, name = M.VERMITTLER[wer];
    if (wer === 'config' || !darf()) return;
    stand[wer] = t('laedt'); liste();
    try {
        listen[wer] = (await P.models(wer)).map((x) => (typeof x === 'string' ? x : x.id || x.name)).map((x) => (wer === 'google' ? 'google:' + x.replace(/^models\//, '') : x)).sort();
        stand[wer] = t('geladen', { n: listen[wer].length, v: name });
    } catch (e) { stand[wer] = t('ladeFehler', { e: e.message }); }
    if (offen && offen.wer === wer) liste();
}
const wechsle = (wer) => { offen.wer = wer; zeige(); $('sz-mliste').scrollTop = 0; if (!listen[wer]) laden(); };

export function oeffne(el) {
    const hash = location.hash || '#figuren';
    offen = { hash, pfad: el.dataset.modell, leer: el.dataset.leer, wer: 'openrouter' };
    offen.wer = M.teileModell(jetzt() || M.lesen().einstellungen.modell).vermittler;
    $('sz-mtitel').textContent = el.dataset.label; $('sz-mzu').innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'; $('sz-mzu').setAttribute('aria-label', t('schliessen'));
    $('sz-msuche').value = ''; $('sz-msuche').placeholder = t('suche'); $('sz-msuche').setAttribute('aria-label', t('suche'));
    blatt.hidden = false; hoehe(); history.pushState({ blatt: 1 }, ''); wechsle(offen.wer);
}
export function schliesse() { offen = null; blatt.hidden = true; }

$('sz-msuche').addEventListener('input', () => { liste(); $('sz-mliste').scrollTop = 0; });
blatt.addEventListener('click', async (e) => {
    if (!offen) return;
    if (e.target === blatt) { history.back(); return; }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'sz-mzu') history.back();
    else if (b.dataset.verm) wechsle(b.dataset.verm);
    else if (b.id === 'sz-mladen') laden();
    else if (b.id === 'sz-online') { P.setOnlineAllowed(true); zeige(); laden(); H.nachziehen(); }
    else if (b.id === 'sz-key-ok') { const v = $('sz-key').value.trim(); if (v) { P.setKey(offen.wer, v); zeige(); laden(); H.nachziehen(); } }
    else if (b.dataset.wert !== undefined) {
        if (!await H.speichere(offen.hash, offen.pfad, b.dataset.wert)) return;
        schliesse(); history.back(); H.nachziehen();
    }
});
