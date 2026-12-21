/* tools/companion/ui/mblatt.js – Modellwahl als Blatt von unten: oben die Vermittler als Chips, darunter Suchleiste, geladene Liste und ein Feld für eine selbst
 * eingetragene Kennung (für Modelle, die noch nicht in der Liste stehen, und für den Betrieb ohne Netz oder Schlüssel). Das Blatt speichert nichts selbst:
 * `gewaehlt(vermittler, wert)` des Aufrufers tut das. Farben nur aus lib/core.css. */
import { t } from './i18n.js';

const esc = (s) => Heinz.esc(String(s === undefined || s === null ? '' : s));
const MAX = 200;
const listen = {};      // geladene Listen je Schlüssel (o.art + ':' + Vermittler); gelten bis zum Neuladen der Seite
let o = null, wer = '', suche = '', stand = '';

const blatt = document.createElement('div');
blatt.className = 'cp-mblatt'; blatt.hidden = true;
blatt.innerHTML = '<div class="cp-mfeld" role="dialog" aria-modal="true" aria-labelledby="mb-titel"><span class="cp-griff"></span>' +
    '<div class="cp-mkopf2"><h3 id="mb-titel"></h3><button class="pill cp-mx" type="button" id="mb-zu"><svg class="i sm"><use href="/lib/icons.svg#i-x"/></svg></button></div>' +
    '<div class="cp-mwahl" id="mb-verm"></div>' +
    '<div class="cp-msuche"><input class="inp" type="search" id="mb-suche" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="pill cp-klein" type="button" id="mb-laden"></button></div>' +
    '<small class="help" id="mb-stand"></small>' +
    '<div class="cp-meigen" id="mb-eigen"><input class="inp" type="text" id="mb-eigen-feld" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="pill cp-klein" type="button" id="mb-eigen-ok"></button></div>' +
    '<div class="cp-mliste" id="mb-liste"></div></div>';
document.body.appendChild(blatt);
const $ = (id) => document.getElementById(id);

function hoehe() { const v = window.visualViewport; if (v) { blatt.style.height = v.height + 'px'; blatt.style.top = v.offsetTop + 'px'; } }
if (window.visualViewport) { visualViewport.addEventListener('resize', hoehe); visualViewport.addEventListener('scroll', hoehe); }

const schluessel = () => o.art + ':' + wer;
const quelle = () => (o.statisch && o.statisch[wer]) || listen[schluessel()] || null;
const darf = () => !!(o.holen && o.darf(wer));

function chips() {
    $('mb-verm').innerHTML = o.vermittler.map(([id, name]) => '<button type="button" class="pill cp-vp' + (id === wer ? ' an' : '') + '" data-verm="' + esc(id) + '" aria-pressed="' + (id === wer) + '">' + esc(name) + '</button>').join('');
}
function kopf() {
    const fest = !!(o.statisch && o.statisch[wer]);
    $('mb-laden').hidden = fest; $('mb-eigen').hidden = fest || !o.eigen;
    $('mb-laden').textContent = t('mLaden'); $('mb-laden').disabled = !darf();
    $('mb-eigen-ok').textContent = t('mUebernehmen');
    const l = quelle();
    $('mb-stand').textContent = fest ? '' : stand || (l ? t('mGeladen', { n: l.length }) : darf() ? '' : t('mOffline'));
}
function liste() {
    const l = (quelle() || []).slice(), aktuell = o.aktuell && o.aktuellVermittler === wer ? o.aktuell : '';
    const q = suche.trim().toLowerCase(), treffer = l.filter((m) => { if (!q) return true; const x = o.anzeige && o.anzeige(wer, m); return (x ? x.name + ' ' + x.hint : m).toLowerCase().includes(q); });
    const fremd = aktuell && !l.includes(aktuell) && !(o.statisch && o.statisch[wer]);      // Modell der Person steht nicht in der Liste: oben mit Hinweis
    const zeile = (m, an, hinweis) => {
        const x = o.anzeige && o.anzeige(wer, m);      // Konfigurationen: Name statt Kennung
        if (x) return '<button type="button" class="cp-mein' + (an ? ' an' : '') + '" data-wert="' + esc(m) + '"><span><b>' + esc(x.name) + '</b><small>' + esc(x.hint) + '</small></span>' + (an ? '<em aria-hidden="true">✓</em>' : '') + '</button>';
        const i = m.indexOf('/');
        return '<button type="button" class="cp-mein' + (an ? ' an' : '') + '" data-wert="' + esc(m) + '"><span><b>' + esc(i > 0 ? m.slice(i + 1) : m) + '</b><small>' + esc(hinweis || (i > 0 ? m.slice(0, i) : '')) + '</small></span>' + (an ? '<em aria-hidden="true">✓</em>' : '') + '</button>';
    };
    const kopfzeilen = fremd && (!q || aktuell.toLowerCase().includes(q)) ? zeile(aktuell, true, t('mNichtInListe')) : '';
    $('mb-liste').innerHTML = kopfzeilen + treffer.slice(0, MAX).map((m) => zeile(m, m === aktuell)).join('') +
        (treffer.length > MAX ? '<p class="help">' + t('mMehr', { n: treffer.length - MAX }) + '</p>' : '') +
        (!treffer.length && !kopfzeilen ? '<p class="help">' + t(l.length ? 'mKeinTreffer' : 'mLeer') + '</p>' : '');
}
async function laden() {
    if (!darf()) return;
    const mein = wer, key = schluessel();
    stand = t('mLaedt'); kopf();
    try { listen[key] = (await o.holen(mein)).slice().sort(); stand = ''; }
    catch (e) { stand = t('mFehler', { e: e && e.message ? e.message : String(e) }); }
    if (o && wer === mein) { kopf(); liste(); }
}
function zeigen() { chips(); kopf(); liste(); }

export function oeffne(opt) {
    o = opt; wer = o.vermittlerStart || o.vermittler[0][0]; suche = ''; stand = '';
    $('mb-titel').textContent = o.titel;
    $('mb-suche').placeholder = t('mSuche'); $('mb-suche').value = '';
    $('mb-eigen-feld').placeholder = t('mEigen'); $('mb-eigen-feld').value = '';
    blatt.hidden = false; hoehe(); document.body.classList.add('cp-mzu-lock');
    zeigen();
    if (!quelle() && darf()) laden();
}
export function schliesse() { blatt.hidden = true; o = null; document.body.classList.remove('cp-mzu-lock'); }

async function waehle(wert) {
    const w = String(wert || '').trim();
    if (!w || !o) return;
    const f = o.gewaehlt;
    schliesse();
    await f(wer, w);
}
blatt.addEventListener('click', (e) => {
    if (e.target === blatt) return schliesse();
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'mb-zu') schliesse();
    else if (b.dataset.verm) { wer = b.dataset.verm; stand = ''; suche = ''; $('mb-suche').value = ''; zeigen(); if (!quelle() && darf()) laden(); }
    else if (b.id === 'mb-laden') laden();
    else if (b.id === 'mb-eigen-ok') waehle($('mb-eigen-feld').value);
    else if (b.dataset.wert) waehle(b.dataset.wert);
});
$('mb-suche').addEventListener('input', (e) => { suche = e.target.value; liste(); });
$('mb-eigen-feld').addEventListener('keydown', (e) => { if (e.key === 'Enter') waehle(e.target.value); });
