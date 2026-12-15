/* tools/companion/ui/chat.js – Chatseite (Gerüst): schlanke Kopfzeile und Eingabeleiste wie im Heinz Chat, Personenleiste, Modellwahl, Senden mit Bildern. */
import { HeinzProviders as P } from '../../../lib/providers.js';
import { t } from './i18n.js';
import * as M from '../mod/daten.js';
import { system, VERLAUF } from '../mod/prompt.js';
import { tarnung, streichen } from '../mod/schutz.js';
import { senden, anbieterListe } from '../mod/senden.js';
import { baueAnhang } from '../../../lib/shared/bild.js';
import * as B from '../mod/bilder.js';
import * as G from '../mod/merken.js';
import { marken } from '../mod/zeit.js';
import { verdacht, regie, abfrage, regieWissen } from '../mod/rahmen.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => Heinz.esc(s);
let modelle = [];
const spick = {};       // je Companion der Spickzettel der letzten Anfrage (nur im Arbeitsspeicher)
const anbieter = {};     // je Modell die geladene Anbieterliste
const laufend = {};      // je Companion eine offene Anfrage: { text, ab }
const offen = {};        // je Companion die letzte Störung: { art, meldung }
const ENTWURF = 'heinz_companion_entwurf';
let entwurf = {};        // je Companion der noch nicht gesendete Text (nur für diese Browser-Sitzung)
try { entwurf = JSON.parse(sessionStorage.getItem(ENTWURF)) || {}; } catch (e) { /* ohne Entwurf */ }
const merke = () => { if (gezeigt) entwurf[gezeigt] = $('cp-text').value; try { sessionStorage.setItem(ENTWURF, JSON.stringify(entwurf)); } catch (e) { /* nur Komfort */ } };
const gemerkt = {};     // je Companion: Meldung des letzten Gedächtnis-Laufs, nach einem Fehler die Zahl offener Nachrichten
const angehaengt = {};   // je Companion die noch nicht gesendeten Bilder
let wechsel = Promise.resolve();
let gezeigt = '';

Heinz.ringLogo($('cp-logo'));
await M.start();
const anhang = baueAnhang({
    PV: P, sprache: () => Heinz.lang, knopf: $('cp-plus'), leiste: $('cp-thumbs'), hinweis: $('cp-bildfrage'),
    wohin: () => { const c = aktiv()[1]; return { provider: 'openrouter', model: (c && c.modell) || '', zeichen: $('cp-text').value.length }; }
});
// das Menü des Bausteins verweist relativ auf die Symbole (Seiten im Wurzelverzeichnis); hier liegt die Seite zwei Ebenen tiefer
$('cp-plus').addEventListener('click', () => document.querySelectorAll('.attach-menu use').forEach((u) => { const h = u.getAttribute('href'); if (h.indexOf('lib/') === 0) u.setAttribute('href', '/' + h); }));

function hoehe() { const q = $('cp-text'); q.style.height = 'auto'; q.style.height = (q.value ? Math.min(q.scrollHeight, innerHeight * .34) : 44) + 'px'; }
function zeigeBilder(box) {
    box.querySelectorAll('img[data-bild]').forEach(async (im) => { im.src = await B.dataUrl(im.dataset.bild); im.onload = () => { box.scrollTop = box.scrollHeight; }; });
}

/* Gewählt ist nur, wer im Chat eingeblendet ist; ein ausgeblendeter Companion erscheint nirgends auf dieser Seite. */
function aktiv() { const d = M.lesen(), sichtbar = M.imChat(d); return [d, sichtbar.find((c) => c.id === d.aktiv) || sichtbar[0] || null, sichtbar]; }
function blatt(auf) { $('cp-blatt').classList.toggle('open', auf); $('cp-scrim').classList.toggle('open', auf); }

function meta(m) { if (m.start) return ''; return [m.modell, m.anbieter, m.zdr ? t('zdrKurz') : t('ohneZdrKurz')].filter(Boolean).map(esc).join(' · '); }
/* Kopieren wie im Heinz Chat (einzelne Blase) und im Heinz Dashboard (ganze Unterhaltung). Kopiert wird der Text, wie er auf dem Gerät steht. */
const kopierKnopf = (nr, ich) => '<button type="button" class="cp-kop' + (ich ? ' ich' : '') + '" data-kop="' + nr + '" aria-label="' + esc(t('kopieren')) + '"><svg class="i sm"><use href="/lib/icons.svg#i-copy"/></svg></button>';
const alsText = (m) => ((m.bilder || []).length ? '[' + t('bild') + '] ' : '') + m.text;
async function kopiere(knopf, text) {
    const use = knopf.querySelector('use'), alt = use.getAttribute('href');
    try { await Heinz.copy(text); } catch (e) { return; }
    use.setAttribute('href', '/lib/icons.svg#i-check'); knopf.classList.add('ok');
    setTimeout(() => { use.setAttribute('href', alt); knopf.classList.remove('ok'); }, 1500);
}
const eroeffnet = new Set();
/* Leere Unterhaltung mit „Erster Nachricht“: die Figur beginnt. Die Nachricht wird gespeichert und geht damit auch später als Verlauf mit. */
function eroeffnen(c) {
    const e = c && c.typ !== 'selbst' ? String((c.felder && c.felder.erste) || '').trim() : '';
    if (!e || eroeffnet.has(c.id) || M.verlauf(c.id).length) return;
    eroeffnet.add(c.id);
    M.verlaufSetzen(c.id, [{ rolle: 'assistant', text: e, zeit: Date.now(), start: true }]).then(() => { eroeffnet.delete(c.id); maleVerlauf(); });
}
function maleVerlauf() {
    const [, c] = aktiv(), box = $('cp-verlauf'), knopf = $('cp-senden');
    eroeffnen(c);
    const liste = c ? M.verlauf(c.id) : [], l = c && laufend[c.id], f = c && offen[c.id];
    let h = liste.map((m, nr) => '<div class="cp-blase ' + (m.rolle === 'user' ? 'ich' : 'du') + '">' + (m.bilder || []).map((id) => '<img class="cp-bild" alt="" data-bild="' + esc(id) + '">').join('') + esc(m.text) + (m.rolle === 'user' ? '' : '<small>' + meta(m) + '</small>') + '</div>' + kopierKnopf(nr, m.rolle === 'user')).join('');
    // Seite verlassen, bevor die Antwort kam: die eigene Nachricht steht noch offen
    if (!l && !f && liste.length && liste[liste.length - 1].rolle === 'user') h += '<button type="button" class="pill cp-nochmal" id="cp-erneut">' + t('erneut') + '</button>';
    if (l) h += '<div class="cp-blase du laeuft">' + esc(l.text || t('tippt')) + '</div>';
    if (f) h += '<div class="notice warn" id="cp-stoerung"><span>' + esc(f.meldung) + '<br>' + (f.art === 'zdr' ? '<button type="button" class="pill" id="cp-ohne">' + t('einmalOhne') + '</button> <button type="button" class="pill" id="cp-egal">' + t('abbrechen') + '</button>' : '<button type="button" class="pill" id="cp-erneut">' + t('erneut') + '</button>') + '</span></div>';
    box.innerHTML = h || '<p class="cp-leer">' + (c ? t('leer') : t('niemand')) + '</p>';
    box.scrollTop = box.scrollHeight;
    zeigeBilder(box);
    knopf.disabled = !c;
    $('cp-alles').disabled = !liste.length;
    $('cp-alles').setAttribute('aria-label', t('allesKopieren'));
    knopf.setAttribute('aria-label', t(l ? 'stoppen' : 'senden'));
    knopf.classList.toggle('stopp', !!l);
    knopf.innerHTML = '<svg class="i"><use href="/lib/icons.svg#i-' + (l ? 'stop' : 'send') + '"/></svg>';
}

function maleSpick() {
    const [, c] = aktiv(), s = c && spick[c.id], feld = $('cp-spick-text');
    $('cp-spick').textContent = t(feld.hidden ? 'spick' : 'spickZu');
    feld.textContent = s ? s.text + '\n\n' + t('spickN', { n: s.n }) : t('spickLeer');
}
function standMerken() {
    const [, c] = aktiv(), knopf = $('cp-merken'), m = c && gemerkt[c.id];
    const n = c ? G.neue(c, M.verlauf(c.id)).length : 0;
    knopf.textContent = t('merkenJetzt');
    knopf.disabled = !n || (m && m.laeuft) || !c.modell || !P.onlineAllowed() || !P.getKey('openrouter');
    $('cp-merken-h').textContent = m && m.text ? m.text : n ? t('merkenOffen', { n }) : t('merkenNichts');
}
/* Gedächtnis-Lauf im Hintergrund; von selbst alle 20 neuen Nachrichten, von Hand aus dem Menü. Nach einem Fehler erst 6 Nachrichten später wieder. */
async function merken(id, vonHand, min) {
    const c = M.finde(M.lesen(), id);
    if (!c) return;
    const n = G.neue(c, M.verlauf(id)).length, vorher = gemerkt[id];
    if (!vonHand && (!G.faellig(c, M.verlauf(id), min || G.ALLE) || (vorher && vorher.n && n < vorher.n + 6))) return;
    gemerkt[id] = { laeuft: true, text: t('merkenLaeuft') };
    standMerken();
    try {
        const r = await G.lauf(P, id, Heinz.lang);
        gemerkt[id] = r ? { text: t(r.frei ? 'merkenFertig' : 'merkenFreigabe', { n: r.n }) } : {};
    } catch (e) { gemerkt[id] = { n, text: t('merkenFehler', { e: e.message }) }; }
    standMerken();
}

/* Antwort auf die letzte eigene Nachricht holen. Getarnt wird alles, was hinausgeht; zurückgetauscht alles, was kommt. */
async function antworten(id, ohneZdr) {
    const d = M.lesen(), c = M.finde(d, id), liste = M.verlauf(id);
    if (laufend[id] || !liste.length || liste[liste.length - 1].rolle !== 'user') return;
    delete offen[id];
    const tarn = tarnung(d.liste.flatMap((x) => x.personen.map((p) => p.name)));
    const teil = M.anfrage(ohneZdr ? Object.assign({}, c, { zdr: false }) : c);
    const messages = [{ role: 'system', content: tarn.verbergen(system(c, liste[liste.length - 1].text, new Date(), Heinz.lang, liste.slice(-4, -1).map((m) => m.text))) }];
        
    const l = laufend[id] = { text: '', ab: new AbortController() };
    maleVerlauf();
    const fenster = liste.slice(-VERLAUF), de = c.sprache === 'de' || (c.sprache !== 'en' && Heinz.lang === 'de');
    const vorsatz = marken(fenster, Date.now(), de);      // erst nach dem Tarnen davor: der Filter soll Daten nicht für Nummern halten
    spick[id] = { text: messages[0].content, n: fenster.length };
    for (const [nr, m] of fenster.entries()) {
        let content = vorsatz[nr] + tarn.verbergen(m.text);
        if (nr === fenster.length - 1 && m.rolle === 'user' && c.typ !== 'selbst' && verdacht(m.text)) content += regie(de);
        else if (nr === fenster.length - 1 && m.rolle === 'user' && c.typ !== 'selbst' && abfrage(fenster.filter((x) => x.rolle === 'user').map((x) => x.text))) content += regieWissen(de);
        if (m.bilder && m.bilder.length) {
            const urls = (await Promise.all(m.bilder.map(B.dataUrl))).filter(Boolean);
            content = (content ? [{ type: 'text', text: content }] : []).concat(urls.map((url) => ({ type: 'image_url', image_url: { url } })));
        }
        messages.push({ role: m.rolle, content });
    }
    const fertig = (text, anbieter) => M.verlaufSetzen(id, M.verlauf(id).concat({ rolle: 'assistant', text, zeit: Date.now(), modell: teil.model, anbieter, zdr: !!(teil.provider && teil.provider.zdr) }));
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
    if (!offen[id]) merken(id);
    ruhe(id);
}
/* Auslöser nach einer Pause: 15 Minuten ohne Nachricht, Seite in den Hintergrund oder frisch geöffnet; dann genügen G.RUHE neue Nachrichten. */
const ruheZeit = {};
function ruhe(id) { clearTimeout(ruheZeit[id]); ruheZeit[id] = setTimeout(() => merken(id, false, G.RUHE), 15 * 60e3); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && gezeigt) merken(gezeigt, false, G.RUHE); });
async function abschicken() {
    const [, c] = aktiv();
    if (!c) return;
    if (laufend[c.id]) { laufend[c.id].ab.abort(); return; }
    const text = streichen($('cp-text').value.trim()), id = c.id;
    if (!text && !anhang.ids().length) return;
    if (anhang.ids().length) {
        const p = await anhang.pruefen();
        if (!p.ok) { offen[id] = { art: 'bild', meldung: p.grund }; maleVerlauf(); return; }
        if (!(await anhang.fragen()) || gezeigt !== id) return;
    }
    const bilder = await B.uebernehmen(anhang.ids());
    anhang.leeren();
    delete offen[id];
    $('cp-text').value = ''; hoehe(); merke();
    await M.verlaufSetzen(id, M.verlauf(id).concat(Object.assign({ rolle: 'user', text, zeit: Date.now() }, bilder.length ? { bilder } : {})));
    await antworten(id);
}

function male() {
    const [d, c, sichtbar] = aktiv();
    $('cp-leiste').innerHTML = sichtbar.map((x) => '<button type="button" role="tab" class="cp-taste' + (x === c ? ' an' : '') + '" aria-selected="' + (x === c) + '" data-id="' + esc(x.id) + '" style="--mc:' + M.farbe(d, x) + '"><span class="kappe">' + esc((x.name || '?').trim().charAt(0).toUpperCase() || '?') + '</span><span class="nm">' + esc(x.name) + '</span></button>').join('');
    $('cp-leiste').hidden = !c;
    const zdr = c && c.zdr !== false;
    $('cp-status').innerHTML = c ? '<b>' + esc(c.modell || t('stKein')) + '</b><em id="cp-zdr" class="' + (zdr ? 'an' : 'aus') + '">' + t(zdr ? 'zdrAnK' : 'zdrAusK') + '</em>' : '';
    $('cp-hinweise').innerHTML = P.onlineAllowed() ? '' : '<div class="notice warn" id="cp-online"><span>' + t('online') + ' <small>' + t('onlineH') + '</small><br><button class="pill acc" type="button" id="cp-online-an">' + t('onlineAn') + '</button></span></div>';
    const jetzt = c ? c.id : '';
    if (jetzt !== gezeigt) {
        const vorher = gezeigt;
        merke();
        $('cp-text').value = entwurf[jetzt] || ''; gezeigt = jetzt; hoehe();
        // Anhänge gehören zu ihrem Companion: beim Wechsel weglegen und die des neuen holen
        wechsel = wechsel.then(async () => { if (vorher) angehaengt[vorher] = anhang.ids(); anhang.leeren(); await anhang.setze(angehaengt[jetzt]); });
    }
    anhang.aktualisiere();
    maleVerlauf();
    $('cp-verbergen').checked = !!d.verbergen;
    $('cp-verbergen-l').textContent = t('verbergen');
    $('cp-verbergen-h').textContent = t('verbergenH');
    standMerken();
    maleSpick();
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
    const wahl = (c && c.anbieterWahl) || '', liste = (c && anbieter[c.modell]) || [];
    const eintraege = wahl && !liste.some(([k]) => k === wahl) ? [[wahl, wahl], ...liste] : liste;
    $('cp-anbieter').innerHTML = '<option value="">' + t('anbieterAuto') + '</option>' + eintraege.map(([k, n]) => '<option value="' + esc(k) + '"' + (k === wahl ? ' selected' : '') + '>' + esc(n) + '</option>').join('');
    $('cp-anbieter').disabled = !c;
    $('cp-anbieter-l').textContent = t('anbieterWahl');
    $('cp-anbieter-h').textContent = t('anbieterWahlH');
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
    else if (b.id === 'cp-menu') blatt(true);
    else if (b.dataset.kop !== undefined) await kopiere(b, alsText(M.verlauf(gezeigt)[Number(b.dataset.kop)]));
    else if (b.id === 'cp-alles') { const name = M.finde(M.lesen(), gezeigt).name; await kopiere(b, M.verlauf(gezeigt).map((m) => (m.rolle === 'user' ? t('ichName') : name) + ': ' + alsText(m)).join('\n\n')); }
    else if (b.id === 'cp-zu') blatt(false);
    else if (b.id === 'cp-senden') await abschicken();
    else if (b.id === 'cp-spick') { $('cp-spick-text').hidden = !$('cp-spick-text').hidden; maleSpick(); }
    else if (b.id === 'cp-merken') await merken(gezeigt, true);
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
        try {
            modelle = (await P.models('openrouter')).sort();
            const [, c] = aktiv();
            if (c && c.modell) anbieter[c.modell] = await anbieterListe(P, c.modell);
            male();
        }
        catch (er) { $('cp-fehler').textContent = t('modellFehler', { e: er.message }); $('cp-fehler').hidden = false; b.disabled = false; }
    }
});
$('cp-modell').addEventListener('change', async (e) => {
    const [, c] = aktiv();
    if (!c) return;
    await M.aendern((d) => { const x = M.finde(d, c.id); x.modell = e.target.value; x.anbieterWahl = ''; });
    male();
});
$('cp-anbieter').addEventListener('change', async (e) => {
    const [, c] = aktiv();
    if (!c) return;
    await M.aendern((d) => { M.finde(d, c.id).anbieterWahl = e.target.value; });
    male();
});
$('cp-verbergen').addEventListener('change', async (e) => { const an = e.target.checked; await M.aendern((d) => { d.verbergen = an; }); male(); });
$('cp-text').addEventListener('input', () => { hoehe(); merke(); });
function passe() { if (window.visualViewport) document.documentElement.style.setProperty('--appH', Math.round(visualViewport.height * visualViewport.scale) + 'px'); }
if (window.visualViewport) { visualViewport.addEventListener('resize', passe); visualViewport.addEventListener('scroll', passe); } passe();
Heinz.onLang(male);
window.addEventListener('pageshow', male);
{ const [, c0] = aktiv(), l0 = c0 ? M.verlauf(c0.id) : []; if (c0 && l0.length && Date.now() - l0[l0.length - 1].zeit > 15 * 60e3) merken(c0.id, false, G.RUHE); }
male();
