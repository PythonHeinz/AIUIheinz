/* tools/companion/ui/chat.js – Chatseite (Gerüst): schlanke Kopfzeile und Eingabeleiste wie im Heinz Chat, Personenleiste, Modellwahl, Senden mit Bildern. */
import { HeinzProviders as P } from '../../../lib/providers.js';
import { t } from './i18n.js';
import * as M from '../mod/daten.js';
import { system, VERLAUF } from '../mod/prompt.js';
import { tarnung, streichen } from '../mod/schutz.js';
import { senden, anbieterListe } from '../mod/senden.js';

/* Konfigurationen aus dem Dashboard (Modellfeld „config:<id>“): bereit, wenn Engine und Zugang passen; Anzeigename statt Kennung */
const bereit = (c) => (P.isConfigRef(c.modell) ? P.configReady(P.configRef(c.modell)) : P.onlineAllowed() && !!P.getKey('openrouter'));
const modellName = (m) => (P.isConfigRef(m) ? (P.configRef(m) ? P.configLabel(P.configRef(m)).name : '?') : m);
import { baueAnhang } from '../../../lib/shared/bild.js';
import * as B from '../mod/bilder.js';
import * as BP from '../mod/bildplan.js';
import { installiere as vollbildInstallieren } from './vollbild.js';
import * as G from '../mod/merken.js';
import { marken, tagIso } from '../mod/zeit.js';
import * as TE from '../mod/termine.js';
import * as ER from '../mod/erkennen.js';
import * as NA from '../mod/nachholen.js';
import * as AU from '../mod/aufraeumen.js';
import { ics, dateiname as icsName } from '../mod/ics.js';
import { verdacht, regie, abfrage, regieWissen, regieFoto, fotoTrennen, FOTO_STANDARD } from '../mod/rahmen.js';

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
vollbildInstallieren((id) => { const [, c] = aktiv(), m = c && M.verlauf(c.id).find((x) => x.erzeugt && (x.bilder || []).includes(id)); return m ? (m.prompt || m.szene || '') : ''; });
const anhang = baueAnhang({
    PV: P, sprache: () => Heinz.lang, knopf: $('cp-plus'), leiste: $('cp-thumbs'), hinweis: $('cp-bildfrage'),
    wohin: () => { const c = aktiv()[1], k = c && P.configRef(c.modell); return { provider: k ? k.provider : 'openrouter', model: k ? k.model : (c && c.modell) || '', zeichen: $('cp-text').value.length }; }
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

const tagStart = (z) => { const d = new Date(z); d.setHours(0, 0, 0, 0); return d.getTime(); };
const uhr = (m) => m.zeit ? new Date(m.zeit).toLocaleTimeString(Heinz.lang === 'de' ? 'de-DE' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
function tagText(z, jetzt) {
    const tage = Math.round((tagStart(jetzt) - tagStart(z)) / 86400e3);
    return tage === 0 ? t('heute') : tage === 1 ? t('gestern') : new Date(z).toLocaleDateString(Heinz.lang === 'de' ? 'de-DE' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: new Date(z).getFullYear() === new Date(jetzt).getFullYear() ? undefined : 'numeric' });
}
/* Tagestrenner wie im Messenger: vor der ersten Nachricht und immer, wenn der Tag wechselt */
const trenner = (liste, nr, jetzt) => liste[nr].zeit && (nr === 0 || !liste[nr - 1].zeit || tagStart(liste[nr - 1].zeit) !== tagStart(liste[nr].zeit)) ? '<div class="cp-tag">' + esc(tagText(liste[nr].zeit, jetzt)) + '</div>' : '';
function meta(m) { if (m.start) return ''; return [m.modell, m.anbieter, m.zdr ? t('zdrKurz') : t('ohneZdrKurz')].filter(Boolean).map(esc).join(' · '); }
/* Kopieren wie im Heinz Chat (einzelne Blase) und im Heinz Dashboard (ganze Unterhaltung). Kopiert wird der Text, wie er auf dem Gerät steht. */
const kopierKnopf = (nr, ich) => '<button type="button" class="cp-kop' + (ich ? ' ich' : '') + '" data-kop="' + nr + '" aria-label="' + esc(t('kopieren')) + '"><svg class="i sm"><use href="/lib/icons.svg#i-copy"/></svg></button>';
const alsText = (m) => ((m.bilder || []).length ? '[' + t('bild') + '] ' : '') + (m.erzeugt ? 'Prompt: ' + (m.prompt || m.szene || '') : m.text);
async function kopiere(knopf, text) {
    const use = knopf.querySelector('use'), alt = use.getAttribute('href');
    try { await Heinz.copy(text); } catch (e) { return; }
    use.setAttribute('href', '/lib/icons.svg#i-check'); knopf.classList.add('ok');
    setTimeout(() => { use.setAttribute('href', alt); knopf.classList.remove('ok'); }, 1500);
}

/* Terminkarten: hängen an einer Nachricht (termin.nachricht = deren Zeit), liegen aber in c.termine und nicht im Verlauf. Ein Vorschlag wird erst nach
 * dem Bestätigen zum Termin. Karten ohne Nachricht (übernommene Vorhaben, Nachricht nach „Neu starten“ weg) stehen am Ende, solange sie noch zu bestätigen sind. */
const terminKnopf = (nr) => '<button type="button" class="cp-term" data-term="' + nr + '" aria-label="' + esc(t('terminKnopf')) + '"><svg class="i sm"><use href="/lib/icons.svg#i-timer"/></svg></button>';
const aktion = (nr, ich, mitTermin) => '<div class="cp-aktion' + (ich ? ' ich' : '') + '">' + kopierKnopf(nr, ich) + (mitTermin ? terminKnopf(nr) : '') + '</div>';
const feldK = (k, label, typ, wert) => '<label>' + esc(label) + '<input class="inp" type="' + typ + '" data-tf="' + k + '" value="' + esc(wert) + '"></label>';
const altDatum = (x, de) => { const alt = (M.finde(M.lesen(), gezeigt).termine || []).find((q) => q.id === x.ersetzt); return alt ? TE.datumText(alt, de) : ''; };
const imChatZeigen = new Set();      // bestätigte Termine, die der Kalender im Chat zeigen lässt (zum Verschieben und Absagen)
function karte(x, jetzt) {
    const st = TE.wirksam(x, jetzt), de = Heinz.lang === 'de';
    const kopf = '<b>' + esc(t(st === 'vorgeschlagen' && x.ersetzt ? 'k_verschiebung' : 'k_' + st)) + '</b>';
    if (st === 'bestaetigt') return '<div class="cp-karte" data-termin="' + esc(x.id) + '">' + kopf + esc(x.text || t('kTreffen')) + '<br>' + esc(TE.datumText(x, de)) + (x.ort ? ' · ' + esc(x.ort) : '') +
        '<div class="cp-kzeile"><button type="button" class="pill cp-klein" data-kverschieb="' + esc(x.id) + '">' + t('kVerschieben') + '</button><button type="button" class="pill cp-klein" data-kabs="' + esc(x.id) + '">' + t('kAbsagen') + '</button></div></div>';
    if (st !== 'vorgeschlagen') return '<div class="cp-karte" data-termin="' + esc(x.id) + '">' + kopf + esc(x.text || t('kTreffen')) + '<br>' + esc(TE.datumText(x, de)) + (x.ort ? ' · ' + esc(x.ort) : '') + '</div>';
    return '<div class="cp-karte" data-termin="' + esc(x.id) + '">' + kopf + feldK('text', t('kWas'), 'text', x.text) + feldK('datum', t('kDatum'), 'date', x.von.slice(0, 10)) + feldK('uhr', t('kUhr'), 'time', TE.hatUhr(x.von) ? x.von.slice(11, 16) : '') +
        feldK('bis', t('kBis'), 'date', x.bis ? x.bis.slice(0, 10) : '') + feldK('ort', t('kOrt'), 'text', x.ort) + (x.ersetzt ? '<small class="help">' + esc(t('kAltHinweis', { d: altDatum(x, de) })) + '</small>' : '<small class="help">' + esc(t('kHilfe')) + '</small>') + '<p class="cp-knote" hidden></p>' +
        '<div class="cp-kzeile"><button type="button" class="pill" data-kbest="' + esc(x.id) + '">' + t('kBestaetigen') + '</button><button type="button" class="pill" data-kweg="' + esc(x.id) + '">' + t('kWeg') + '</button></div></div>';
}
/* Alle Karten zu einer Nachricht (nach deren Zeit); nr = -1: die ohne Nachricht */
function karten(c, liste, nr, jetzt) {
    const alle = (c.typ === 'selbst' ? [] : c.termine || []).filter((x) => x && TE.gueltig(x.von));
    const hier = nr >= 0 ? alle.filter((x) => x.nachricht && x.nachricht === liste[nr].zeit) : alle.filter((x) => (TE.wirksam(x, jetzt) === 'vorgeschlagen' && !liste.some((m) => m.zeit === x.nachricht)) || (imChatZeigen.has(x.id) && TE.wirksam(x, jetzt) === 'bestaetigt'));      // ohne Nachricht nur, solange noch zu bestätigen: danach steht der Termin im Kalender
    return hier.map((x) => karte(x, jetzt)).join('');
}
/* Eine Karte aus ihren Feldern speichern (nur ein Vorschlag lässt sich ändern) */
async function karteSpeichern(card) {
    const id = card.dataset.termin, v = (k) => card.querySelector('[data-tf="' + k + '"]').value;
    const datum = v('datum'), uhr = v('uhr'), bis = v('bis');
    await M.aendern((d) => {
        const x = ((M.finde(d, gezeigt).termine) || []).find((q) => q.id === id);
        if (!x || x.status !== 'vorgeschlagen') return;
        if (TE.gueltig(datum)) x.von = datum + (uhr ? 'T' + uhr : '');
        x.bis = TE.gueltig(bis) && bis >= x.von.slice(0, 10) ? bis : '';
        x.text = v('text').trim(); x.ort = v('ort').trim();
    });
}

/* Kalender: die Termine der gewählten Figur (nicht „Me“). Hier nur Korrigieren und Rückgängig (und endgültig Löschen vergangener Termine); Absagen und Verschieben gehören in den Chat. */
const kalZustand = { korr: '', export: '' };
function kalender(auf) { $('cp-kal').classList.toggle('open', auf); $('cp-scrim').classList.toggle('open', auf); if (auf) maleKalender(); }
function kalEintraege(jetzt) {
    const [d, wahl] = aktiv();      // nur die Termine der gerade gewählten Person
    return d.liste.filter((c) => c.typ !== 'selbst' && wahl && c.id === wahl.id).flatMap((c) => (c.termine || []).filter((x) => x && TE.gueltig(x.von)).map((x) => ({ c, x, st: TE.wirksam(x, jetzt) })));
}
function maleKalender() {
    const jetzt = Date.now(), de = Heinz.lang === 'de', alle = kalEintraege(jetzt);
    const kommend = alle.filter((e) => e.st === 'bestaetigt').sort((a, b) => TE.beginn(a.x) - TE.beginn(b.x));
    const vorbei = alle.filter((e) => ['stattgefunden', 'abgesagt', 'verschoben'].includes(e.st)).sort((a, b) => TE.beginn(b.x) - TE.beginn(a.x)).slice(0, 30);
    const kopf = (e) => '<b>' + esc(e.c.name) + '</b>' + esc(e.x.text || t('kTreffen')) + '<br>' + esc(TE.datumText(e.x, de)) + (e.x.ort ? ' · ' + esc(e.x.ort) : '');
    const knoepfe = (e) => '<div class="cp-kzeile"><button type="button" class="pill cp-klein" data-kkorr="' + esc(e.x.id) + '">' + t('kalKorr') + '</button><button type="button" class="pill cp-klein" data-krueck="' + esc(e.x.id) + '" data-kc="' + esc(e.c.id) + '">' + t('kalRueck') + '</button><button type="button" class="pill cp-klein" data-kics="' + esc(e.x.id) + '">' + t('kalIcs') + '</button><button type="button" class="pill cp-klein" data-kimchat="' + esc(e.x.id) + '" data-kc="' + esc(e.c.id) + '">' + t('kalImChat') + '</button></div>';
    const form = (e) => feldK('text', t('kWas'), 'text', e.x.text) + feldK('datum', t('kDatum'), 'date', e.x.von.slice(0, 10)) + feldK('uhr', t('kUhr'), 'time', TE.hatUhr(e.x.von) ? e.x.von.slice(11, 16) : '') + feldK('bis', t('kBis'), 'date', e.x.bis ? e.x.bis.slice(0, 10) : '') + feldK('ort', t('kOrt'), 'text', e.x.ort) +
        '<p class="cp-knote" hidden>' + esc(t('kalFalsch')) + '</p><div class="cp-kzeile"><button type="button" class="pill cp-klein" data-ksave="' + esc(e.x.id) + '" data-kc="' + esc(e.c.id) + '">' + t('kalSpeichern') + '</button><button type="button" class="pill cp-klein" data-kabbr="1">' + t('kalAbbr') + '</button></div>';
    let h = '<small class="help">' + esc(t('kalNurBar')) + '</small>';
    if (kalZustand.export) {
        const n = kalZustand.export === 'alle' ? kommend.length : 1;
        h += '<div class="cp-kz cp-export"><p>' + esc(t('exHint')) + '</p>' + ['was', 'ort', 'name'].map((k) => '<label class="cp-hak"><input type="checkbox" data-ex="' + k + '"> ' + esc(t('ex' + k[0].toUpperCase() + k.slice(1))) + '</label>').join('') +
            '<small class="help">' + esc(t('kalAlleN', { n })) + '</small><div class="cp-kzeile"><button type="button" class="pill acc cp-klein" data-kexok="1">' + t('exOk') + '</button><button type="button" class="pill cp-klein" data-kabbr="1">' + t('kalAbbr') + '</button></div></div>';
    }
    if (!kommend.length && !vorbei.length) h += '<p class="help">' + esc(t('kalLeer')) + '</p>';
    if (kommend.length) {
        h += '<h3 class="caps">' + esc(t('kalKommend')) + '</h3><small class="help">' + esc(t('kalNurChat')) + '</small><button type="button" class="pill cp-klein" data-kics="alle">' + esc(t('kalIcsAlle')) + '</button>';
        h += kommend.map((e) => '<div class="cp-kz" data-kid="' + esc(e.x.id) + '">' + (kalZustand.korr === e.x.id ? form(e) : kopf(e) + knoepfe(e)) + '</div>').join('');
    }
    if (vorbei.length) h += '<h3 class="caps">' + esc(t('kalVorbei')) + '</h3>' + vorbei.map((e) => '<div class="cp-kz vorbei">' + kopf(e) + '<br><span class="cp-kstatus">' + esc(t('k_' + e.st)) + (e.st === 'stattgefunden' && e.x.rueckblick ? ': ' + esc(e.x.rueckblick) : '') + '</span><div class="cp-kzeile"><button type="button" class="pill cp-klein danger" data-kloesch="' + esc(e.x.id) + '" data-kc="' + esc(e.c.id) + '">' + t('kalLoesch') + '</button></div></div>').join('');
    $('cp-kal-inhalt').innerHTML = h;
}
/* Eine Kalenderdatei herunterladen (Klartext, nur auf dem Gerät) */
function icsLaden(eintraege, opt) {
    const text = ics(eintraege.map((e) => ({ t: e.x, name: e.c.name })), opt, Date.now(), Heinz.lang === 'de');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })); a.download = icsName(Date.now());
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* „Wie war's?“: nach einem gehaltenen Termin fragt die App beim Öffnen (ein Systemdialog, nicht die Figur). Die Antwort wird zur Erinnerung; leer lassen ist erlaubt. */
let wieOffen = null;
function wieWars() {
    if (wieOffen) return;
    const de = Heinz.lang === 'de', e = TE.abzufragen(M.lesen().liste, Date.now())[0];
    if (!e) return;
    wieOffen = { cid: e.c.id, tid: e.t.id, de: e.c.sprache === 'de' || (e.c.sprache !== 'en' && de) };
    $('cp-wie-titel').textContent = t('wieTitel');
    $('cp-wie-text').textContent = t('wieFrage', { n: e.c.name, was: e.t.text || t('kTreffen'), w: TE.datumText(e.t, de) + (e.t.ort ? ' · ' + e.t.ort : '') });
    $('cp-wie-ok').textContent = t('wieOk'); $('cp-wie-skip').textContent = t('wieSkip');
    $('cp-wie-feld').value = '';
    $('cp-wie').classList.add('open'); $('cp-scrim').classList.add('open');
}
async function wieAntwort(speichern) {
    if (!wieOffen) return;
    const w = wieOffen, text = speichern ? $('cp-wie-feld').value : '';
    await M.aendern((d) => { TE.rueckblick(M.finde(d, w.cid), w.tid, text, Date.now(), w.de); });
    wieOffen = null; $('cp-wie').classList.remove('open'); $('cp-scrim').classList.remove('open');
    beimOeffnen();      // mehrere verstrichene Termine werden nacheinander abgefragt
    maleVerlauf(true);
}
/* Nachholnachrichten: beim Öffnen, nach „Wie war's?“ und bei Rückkehr in die Seite. Eine Anfrage; erst nach dem Dialog, nie neben einer laufenden Antwort. Fehler bleiben still. */
const holt = new Set();
async function nachholen(id) {
    if (!id || holt.has(id) || wieOffen || laufend[id] || !P.onlineAllowed() || !P.getKey('openrouter')) return;
    const d = M.lesen(), c = M.finde(d, id), liste = M.verlauf(id), p = NA.plan(c, liste, Date.now());
    if (!p) return;
    holt.add(id);
    try {
        const de = c.sprache === 'de' || (c.sprache !== 'en' && Heinz.lang === 'de'), tarn = tarnung(d.liste.flatMap((x) => x.personen.map((q) => q.name)));
        const fenster = liste.slice(-VERLAUF), letzte = liste[liste.length - 1];
        const messages = [{ role: 'system', content: tarn.verbergen(system(c, '', new Date(), Heinz.lang, [])) }]
            .concat(fenster.map((m) => ({ role: m.rolle, content: tarn.verbergen(m.text) })))
            .concat({ role: 'user', content: tarn.verbergen(NA.auftrag(c, p.zeiten, de)) });
        const teil = M.anfrage(c);
        teil.reasoning = { effort: 'none' }; teil.max_tokens = 800;
        let r;
        try { r = await senden(P, teil, messages, () => {}); }
        catch (e) { if (!/reasoning/i.test(e.message)) throw e; delete teil.reasoning; r = await senden(P, teil, messages, () => {}); }
        const texte = NA.auslesen(r.text, p.zeiten.length).map((x) => tarn.zeigen(x));
        const jetzt = M.verlauf(id);      // inzwischen geschrieben oder neu begonnen: dann verwerfen
        if (!texte.length || !jetzt.length || jetzt[jetzt.length - 1].zeit !== letzte.zeit || laufend[id]) return;
        await M.aendern((dd) => { const x = M.finde(dd, id); if (x) x.nachholBis = Date.now(); });
        await M.verlaufSetzen(id, jetzt.concat(NA.nachrichten(texte, p.zeiten, { modell: modellName(teil.model), anbieter: r.anbieter, zdr: !!(teil.provider && teil.provider.zdr) })));
        if (gezeigt === id) maleVerlauf(true);
    } catch (e) { /* still */ } finally { holt.delete(id); }
}
const beimOeffnen = () => { wieWars(); if (!wieOffen) { const [, c] = aktiv(); if (c) nachholen(c.id); } };
const eroeffnet = new Set();
/* Leere Unterhaltung mit „Erster Nachricht“: die Figur beginnt. Die Nachricht wird gespeichert und geht damit auch später als Verlauf mit. */
function eroeffnen(c) {
    const e = c && c.typ !== 'selbst' ? String((c.felder && c.felder.erste) || '').trim() : '';
    if (!e || eroeffnet.has(c.id) || M.verlauf(c.id).length) return;
    eroeffnet.add(c.id);
    M.verlaufSetzen(c.id, [{ rolle: 'assistant', text: e, zeit: Date.now(), start: true }]).then(() => { eroeffnet.delete(c.id); maleVerlauf(); });
}
function pfeil() {
    const box = $('cp-verlauf'), p = $('cp-runter'), r = box.getBoundingClientRect();
    p.hidden = box.scrollHeight - box.scrollTop - box.clientHeight < 160;
    p.style.top = Math.round(r.bottom - 52) + 'px';
}
$('cp-verlauf').addEventListener('scroll', pfeil);
window.addEventListener('resize', pfeil);
function maleVerlauf(halten) {
    const [, c] = aktiv(), box = $('cp-verlauf'), knopf = $('cp-senden'), oben = box.scrollTop, jetzt = Date.now();
    eroeffnen(c);
    const liste = c ? M.verlauf(c.id) : [], l = c && laufend[c.id], f = c && offen[c.id];
    let h = liste.map((m, nr) => trenner(liste, nr, jetzt) + '<div class="cp-blase ' + (m.rolle === 'user' ? 'ich' : 'du') + '">' + (m.bilder || []).map((id) => '<img class="cp-bild" alt="" data-bild="' + esc(id) + '">').join('') + esc(m.text) + (m.erzeugt ? '<small>' + esc(t('bgKi') + (typeof m.kosten === 'number' ? ' · ' + (m.kostenGeschaetzt ? '~' : '') + m.kosten.toFixed(3) + ' USD' : '') + (typeof m.seed === 'number' ? ' · Seed ' + m.seed : '')) + '</small>' : '') + '<small>' + esc(uhr(m)) + (m.rolle === 'user' || m.start ? '' : ' · ' + meta(m)) + '</small>' + (m.erzeugt ? '<button type="button" class="pill cp-bildweg" data-bildweg="' + esc(String(m.zeit)) + '">' + esc(t('bildWeg')) + '</button>' : '') + '</div>' + aktion(nr, m.rolle === 'user', c.typ !== 'selbst') + karten(c, liste, nr, jetzt)).join('') + (c ? karten(c, liste, -1, jetzt) : '');
    // Seite verlassen, bevor die Antwort kam: die eigene Nachricht steht noch offen
    if (!l && !f && liste.length && liste[liste.length - 1].rolle === 'user') h += '<button type="button" class="pill cp-nochmal" id="cp-erneut">' + t('erneut') + '</button>';
    if (l) h += '<div class="cp-blase du laeuft">' + esc(l.text || t('tippt')) + '</div>';
    if (f) h += '<div class="notice warn" id="cp-stoerung"><span>' + esc(f.meldung) + '<br>' + (f.art === 'foto' ? (f.nachholen ? '<button type="button" class="pill" id="cp-nachholen">' + t('nachholen') + '</button> ' : '') + (f.szene && ersatzGeht(c) ? '<button type="button" class="pill" id="cp-ersatz">' + t('bgErsatz') + '</button> ' : '') + '<button type="button" class="pill" id="cp-egal">' + t('abbrechen') + '</button>' : f.art === 'zdr' ? '<button type="button" class="pill" id="cp-ohne">' + t('einmalOhne') + '</button> <button type="button" class="pill" id="cp-egal">' + t('abbrechen') + '</button>' : '<button type="button" class="pill" id="cp-erneut">' + t('erneut') + '</button>') + '</span></div>';
    box.innerHTML = h || '<p class="cp-leer">' + (c ? t('leer') : t('niemand')) + '</p>';
    box.scrollTop = halten ? oben : box.scrollHeight;
    zeigeBilder(box); pfeil();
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
    knopf.disabled = !n || (m && m.laeuft) || !c.modell || !bereit(c);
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

/* Bild erzeugen: Szene eingeben, die Person bleibt über ihr festes Aussehen gleich (mod/bildplan.js). Ein Aufruf an OpenRouter, Tageslimit je Person. */
const bg = { laeuft: false, text: '', modelle: [] };
const fotoAn = {};       // Schalter „Foto anfordern“ je Person; gilt nur für die nächste Nachricht
/* `alsErsatz`: dieselbe Person über OpenRouter mit ihrem Ersatzmodell, ohne LoRA und Auslösewort (Knopf „Mit OpenRouter erzeugen“, wenn WaveSpeed nicht geht; nie von selbst). */
const alsErsatz = (c) => Object.assign({}, c, { bild: Object.assign({}, c.bild, { anbieter: 'openrouter', lora: '', ausloeser: '' }) });
const ersatzGeht = (c) => !!c && BP.anbieter(c) === 'wavespeed' && !bgGrund(alsErsatz(c));
async function bgBlatt(auf) {
    if (!auf) { $('cp-bg').classList.remove('open'); $('cp-scrim').classList.remove('open'); return; }
    await M.neuLesen();       // das Admin-Board kann das Bildmodell inzwischen geändert haben
    blatt(false); bg.text = ''; bg.fehl = false;
    const [, c] = aktiv();
    $('cp-bg-feld').value = c ? letzteSzene(M.verlauf(c.id)) : '';      // der letzte Auftrag steht wieder da, zum Wiederholen oder Abwandeln
    maleBg();
    $('cp-bg').classList.add('open'); $('cp-scrim').classList.add('open');
}
const letzteSzene = (liste) => { for (let i = liste.length - 1; i >= 0; i--) if (liste[i].erzeugt && liste[i].szene) return liste[i].szene; return ''; };
function fotoKnopf(c) {
    const k = $('cp-foto'), da = !!c && c.typ !== 'selbst' && !!(c.bild && c.bild.an) && !bgGrund(c);
    k.hidden = !(c && c.typ !== 'selbst' && c.bild && c.bild.an);
    k.disabled = false; k.classList.toggle('dim', !da); k.classList.toggle('acc', da && !!fotoAn[c.id]); k.setAttribute('aria-pressed', String(da && !!fotoAn[c.id]));
    k.title = k.ariaLabel = t('fotoKnopf');
}
function bgGrund(c) {
    const g = BP.grund(c, M.verlauf(c.id), Date.now());
    if (g) return { aus: 'bgAus', modell: 'bgKeinModell', keins: 'bgKeins' }[g];
    const ws = BP.anbieter(c) === 'wavespeed';
    return !P.onlineAllowed() || !P.getKey(ws ? 'wavespeed' : 'openrouter') ? (ws ? 'bgOfflineWs' : 'bgOffline') : '';
}
function maleBg() {
    const [, c] = aktiv();
    if (!c) return;
    const g = bgGrund(c);
    $('cp-bg-titel').textContent = t('bgTitel'); $('cp-bg-zu').textContent = t('schliessen'); $('cp-bg-was').textContent = t('bgWas'); $('cp-bg-feld').placeholder = t('bgFeld');
    $('cp-bg-rest').textContent = c.bild && c.bild.an ? t('bgRest', { n: BP.uebrig(c, M.verlauf(c.id), Date.now()), m: BP.limit(c) }) : '';
    const ws = BP.anbieter(c) === 'wavespeed', aktuell = ws ? 'WaveSpeed · ' + ((c.bild && c.bild.bildmodell) || 'moss').toUpperCase() : (c.bild && c.bild.modell) || '', liste = Array.from(new Set([aktuell].concat(ws ? [] : bg.modelle))).filter(Boolean);
    $('cp-bg-modell-l').textContent = t('bgModellL'); $('cp-bg-laden').textContent = t('bgLaden'); $('cp-bg-laden').disabled = ws || bg.laeuft || !P.onlineAllowed() || !P.getKey('openrouter');
    $('cp-bg-modell').disabled = ws;       // bei WaveSpeed steht das Modell im Admin-Board (Reiter Bilder)
    $('cp-bg-modell').innerHTML = (aktuell ? '' : '<option value="">' + esc(t('bgNurHier')) + '</option>') + liste.map((x) => '<option value="' + esc(x) + '"' + (x === aktuell ? ' selected' : '') + '>' + esc(x) + '</option>').join('');
    $('cp-bg-stand').textContent = bg.text || (g ? t(g) : '');
    const ok = $('cp-bg-ok'); ok.textContent = t('bgErzeugen'); ok.disabled = bg.laeuft || !!g;
    const er = $('cp-bg-ersatz'); er.textContent = t('bgErsatz'); er.hidden = !((bg.fehl || g) && ersatzGeht(c)); er.disabled = bg.laeuft;
}
/* Ein Bild für die Person erzeugen und als ihre Nachricht ablegen. Wirft bei Fehlern (Sperre, Netz, Anbieter).
 * WaveSpeed: Bildmodell und LoRA kommen aus den Einstellungen der Person. Bei Zeitüberschreitung trägt der Fehler `nachholen` ({ jobId, szene, prompt }): der Auftrag läuft beim Anbieter weiter und kann ohne neue Kosten abgeholt werden.
 * `nachholen` (Parameter): { jobId, prompt } holt das Ergebnis eines früheren Auftrags ab. */
async function bildMachen(id, szene, nachholen, ersatz) {
    const d0 = M.lesen(), c0 = ersatz ? alsErsatz(M.finde(d0, id)) : M.finde(d0, id), a = BP.anfrage(c0, szene);
    if (!a || bgGrund(c0)) throw new Error(t(bgGrund(c0) || 'bgAus'));
    const tarn = tarnung(d0.liste.flatMap((x) => x.personen.map((p) => p.name))), ws = BP.anbieter(c0) === 'wavespeed';
    const modell = ws ? String(c0.bild.bildmodell || 'moss') : c0.bild.modell.trim(), prompt = nachholen && nachholen.prompt ? nachholen.prompt : a.prompt;
    const fest = BP.seed(c0), seed = !ws ? null : nachholen ? nachholen.seed : fest === null ? Math.floor(Math.random() * 2147483647) : fest;
    let r;
    try {
        if (!ws) r = await P.generate('openrouter', { model: modell, prompt: tarn.verbergen(a.prompt), aspect: '3:4' });
        else if (nachholen) r = await P.generate('wavespeed', { jobId: nachholen.jobId });
        else r = await P.generate('wavespeed', { model: modell, prompt: tarn.verbergen(a.prompt), aspect: '3:4', loras: a.lora ? [{ path: a.lora.name, scale: a.lora.staerke }] : [], seed });
    } catch (e) { if (e && e.jobId) e.nachholen = { jobId: e.jobId, szene, prompt, seed }; throw e; }
    const b = r.images[0], blob = b.data ? await (await fetch('data:' + (b.mime || 'image/png') + ';base64,' + b.data)).blob() : await (await fetch(b.url)).blob();
    const bid = await B.ablegen(blob);
    await M.verlaufSetzen(id, M.verlauf(id).concat({ rolle: 'assistant', text: '', szene, prompt, bilder: [bid], erzeugt: true, zeit: Date.now(), modell: ws ? 'wavespeed/' + modell : modell, ...(typeof seed === 'number' ? { seed } : {}), kosten: r.cost, kostenGeschaetzt: !!r.costEstimated }));
}
async function bildErzeugen(ersatz) {
    const [, c0] = aktiv(), szene = $('cp-bg-feld').value.trim();
    if (!c0 || !szene || bg.laeuft || bgGrund(ersatz ? alsErsatz(c0) : c0)) return;
    const id = c0.id;
    bg.laeuft = true; bg.text = t('bgArbeit'); maleBg();
    try {
        await bildMachen(id, szene, null, ersatz);
        bg.text = ''; bgBlatt(false); if (gezeigt === id) maleVerlauf();
    } catch (e) {
        if (e && e.nachholen) { offen[id] = { art: 'foto', meldung: t('bgFehler', { e: e.message || String(e) }), nachholen: e.nachholen, szene }; bg.text = ''; bgBlatt(false); if (gezeigt === id) maleVerlauf(); }
        else { bg.text = t('bgFehler', { e: e.message || String(e) }); bg.fehl = true; }
    }
    finally { bg.laeuft = false; maleBg(); }
}

/* Unterhaltung aufräumen: suchen, einzelne oder alte Nachrichten löschen, Gedächtnis neu aufbauen. */
const vl = { tage: 30, laeuft: false, text: '' };
function verlaufBlatt(auf) { $('cp-vl').classList.toggle('open', auf); $('cp-scrim').classList.toggle('open', auf); if (auf) { blatt(false); maleVl(true); } }
function maleVl(neu) {
    const [, c] = aktiv();
    if (!c) return;
    const liste = M.verlauf(c.id), de = Heinz.lang === 'de', n = AU.aelterAls(liste, vl.tage, Date.now()).length, laeufe = AU.laeufe(liste, G.HOECHSTENS);
    $('cp-vl-titel').textContent = t('vlTitel'); $('cp-vl-zu').textContent = t('schliessen'); $('cp-vl-such-l').textContent = t('vlSuche');
    $('cp-vl-alt-l').textContent = t('vlAltL'); $('cp-vl-neu-l').textContent = t('vlNeuL');
    if (neu) {
        $('cp-vl-tage').innerHTML = [7, 30, 90, 180].map((x) => '<option value="' + x + '"' + (x === vl.tage ? ' selected' : '') + '>' + esc(t('vlAlt', { n: x })) + '</option>').join('');
        $('cp-vl-such').value = '';
    }
    const tr = AU.suche(liste, $('cp-vl-such').value);
    $('cp-vl-treffer').innerHTML = !$('cp-vl-such').value.trim() ? '' : tr.length ? tr.map((x) => '<div class="cp-treffer"><small>' + esc(new Date(x.zeit).toLocaleString(de ? 'de-DE' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' })) + ' · ' + (x.rolle === 'user' ? esc(t('ichName')) : esc(c.name)) + '</small><br>' + esc(x.auszug) + '<br><button type="button" class="pill cp-klein" data-vldel="' + x.zeit + '">' + t('vlLoeschen') + '</button></div>').join('') : '<small class="help">' + esc(t('vlKeine')) + '</small>';
    $('cp-vl-alt-h').textContent = n ? t('vlAltH', { n }) : t('vlAltNichts');
    const alt = $('cp-vl-alt'); alt.textContent = t('vlAltKnopf', { n }); alt.disabled = !n || !!laufend[c.id]; delete alt.dataset.sicher;
    $('cp-vl-neu-h').textContent = t('vlNeuH', { n: laeufe });
    const nb = $('cp-vl-neu'); nb.textContent = t('vlNeuKnopf'); delete nb.dataset.sicher;
    nb.disabled = vl.laeuft || !liste.length || !c.modell || !bereit(c);
    $('cp-vl-neu-stand').textContent = vl.text || (nb.disabled && !vl.laeuft ? t('vlNeuOffline') : '');
}
async function nachrichtenWeg(id, zeiten) {
    const r = AU.entfernen(M.verlauf(id), zeiten);
    await M.verlaufSetzen(id, r.rest);
    if (r.bilder.length) await B.loeschen(r.bilder);
    maleVerlauf(true); maleVl();
}
async function neuAufbauen(id) {
    vl.laeuft = true; let neuE = 0, i = 0;
    const gesamt = AU.laeufe(M.verlauf(id), G.HOECHSTENS);
    try {
        await M.aendern((d) => { M.finde(d, id).gedaechtnis.bis = 0; });
        while (G.neue(M.finde(M.lesen(), id), M.verlauf(id)).length) {
            vl.text = t('vlNeuLaeuft', { i: ++i, n: gesamt }); maleVl();
            const r = await G.lauf(P, id, Heinz.lang, true);
            if (!r) break;
            neuE += r.n;
        }
        vl.text = t('vlNeuFertig', { n: neuE });
    } catch (e) { vl.text = t('vlNeuFehler', { e: e.message }); }
    vl.laeuft = false; maleVl(); standMerken();
}

/* Schritt 8: nach einer Antwort mit Datum oder Uhrzeit prüft eine kleine Anfrage, ob beide zugesagt haben. Nur ein Vorschlag (Karte), nie ein Termin.
 * Aus bei „Termine erkennen“ (Standard), bei „Me“, ohne Freigabe fürs Netz; Fehler bleiben still (die manuelle Karte gibt es weiter). */
const prueft = new Set();
async function erkennen(id) {
    const d = M.lesen(), c = M.finde(d, id), liste = M.verlauf(id), anker = liste[liste.length - 1];
    if (!c || c.typ === 'selbst' || !c.schalter.termine || !c.modell || prueft.has(id) || !bereit(c)) return;
    if (!anker || anker.rolle !== 'assistant' || !ER.verdaechtig(anker.text, anker.zeit)) return;
    prueft.add(id);
    try {
        const de = c.sprache === 'de' || (c.sprache !== 'en' && Heinz.lang === 'de'), tarn = tarnung(d.liste.flatMap((x) => x.personen.map((p) => p.name)));
        const messages = ER.auftrag(c, liste.slice(-ER.FENSTER), de).map((m) => ({ role: m.role, content: tarn.verbergen(m.content) }));
        const teil = M.anfrage(c);
        delete teil.temperature; teil.reasoning = { effort: 'none' }; teil.max_tokens = 200;
        let r;
        try { r = await senden(P, teil, messages, () => {}); }
        catch (e) { if (!/reasoning/i.test(e.message)) throw e; delete teil.reasoning; r = await senden(P, teil, messages, () => {}); }
        const j = ER.auslesen(r.text);
        if (j) { for (const k of ['was', 'ort', 'wann']) if (typeof j[k] === 'string') j[k] = tarn.zeigen(j[k]); }
        await M.aendern((dd) => {
            const x = M.finde(dd, id);
            if (!x || !M.verlauf(id).some((m) => m.zeit === anker.zeit)) return;
            const v = ER.vorschlag(x, j, anker, Date.now(), liste.slice(-ER.FENSTER));
            if (v) (x.termine = x.termine || []).push(v);
        });
        if (gezeigt === id) maleVerlauf(true);
    } catch (e) { /* still */ } finally { prueft.delete(id); }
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
    const taste = document.querySelector('#cp-leiste .cp-taste[data-id="' + id + '"]'); if (taste) taste.classList.add('denkt');
    maleVerlauf();
    const fenster = liste.slice(-VERLAUF), de = c.sprache === 'de' || (c.sprache !== 'en' && Heinz.lang === 'de');
    const foto = !!liste[liste.length - 1].foto && c.typ !== 'selbst' && !bgGrund(c);      // der Schalter „Foto“ war an und Bilder sind möglich
    const vorsatz = marken(fenster, Date.now(), de);      // erst nach dem Tarnen davor: der Filter soll Daten nicht für Nummern halten
    spick[id] = { text: messages[0].content, n: fenster.length };
    for (const [nr, m] of fenster.entries()) {
        let content = vorsatz[nr] + tarn.verbergen(m.erzeugt ? t('bgSzene', { s: m.szene || '' }) : m.text);
        if (nr === fenster.length - 1 && foto) content += tarn.verbergen(regieFoto(de, { hinweise: c.bild.hinweise, vorher: liste.filter((x) => x.erzeugt && x.szene).slice(-3).map((x) => x.szene) }));
        if (nr === fenster.length - 1 && m.rolle === 'user' && c.typ !== 'selbst' && verdacht(m.text)) content += regie(de);
        else if (nr === fenster.length - 1 && m.rolle === 'user' && c.typ !== 'selbst' && abfrage(fenster.filter((x) => x.rolle === 'user').map((x) => x.text))) content += regieWissen(de);
        if (m.bilder && m.bilder.length && !m.erzeugt) {
            const urls = (await Promise.all(m.bilder.map(B.dataUrl))).filter(Boolean);
            content = (content ? [{ type: 'text', text: content }] : []).concat(urls.map((url) => ({ type: 'image_url', image_url: { url } })));
        }
        messages.push({ role: m.rolle, content });
    }
    const fertig = (text, anbieter) => M.verlaufSetzen(id, M.verlauf(id).concat({ rolle: 'assistant', text, zeit: Date.now(), modell: modellName(teil.model), anbieter, zdr: !!(teil.provider && teil.provider.zdr) }));
    try {
        const r = await senden(P, teil, messages, (text) => { l.text = tarn.zeigen(foto ? fotoTrennen(text).text : text); if (gezeigt === id) maleVerlauf(); }, l.ab.signal);
        // nur speichern, wenn die Unterhaltung nicht inzwischen neu begonnen wurde
        if (!l.verworfen) {
            const teile = foto ? fotoTrennen(r.text) : { text: r.text, szene: '' };
            if (teile.text || !foto) await fertig(tarn.zeigen(teile.text), r.anbieter);
            if (foto) {
                l.text = t('bgArbeit'); maleVerlauf();
                const szene = BP.ohneHandy(tarn.zeigen(teile.szene), liste[liste.length - 1].text) || FOTO_STANDARD;
                try { await bildMachen(id, szene); }
                catch (er) { offen[id] = { art: 'foto', meldung: t('bgFehler', { e: er.message || String(er) }), nachholen: er.nachholen, szene }; }
            }
        }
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
    if (!offen[id]) { merken(id); erkennen(id); }
    ruhe(id);
}
/* Auslöser nach einer Pause: 15 Minuten ohne Nachricht, Seite in den Hintergrund oder frisch geöffnet; dann genügen G.RUHE neue Nachrichten. */
const ruheZeit = {};
function ruhe(id) { clearTimeout(ruheZeit[id]); ruheZeit[id] = setTimeout(() => merken(id, false, G.RUHE), 15 * 60e3); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && gezeigt) merken(gezeigt, false, G.RUHE); else if (document.visibilityState === 'visible') M.neuLesen().then(() => { male(); beimOeffnen(); }); });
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
    const mitFoto = !!fotoAn[id] && !bgGrund(c);
    fotoAn[id] = false; fotoKnopf(c);
    await M.verlaufSetzen(id, M.verlauf(id).concat(Object.assign({ rolle: 'user', text, zeit: Date.now() }, bilder.length ? { bilder } : {}, mitFoto ? { foto: true } : {})));
    await antworten(id);
}

function male() {
    const [d, c, sichtbar] = aktiv();
    $('cp-leiste').innerHTML = '<div class="cp-reihe">' + Array.from({ length: Math.min(M.MAX_IM_CHAT, Math.max(1, sichtbar.length)) }, (_, n) => {      // nur Personen, kein Platzhalter; ohne Person eine inaktive Taste
        const x = sichtbar[n];
        if (!x) return '<button type="button" class="cp-frei" disabled aria-label="' + esc(t('platzFrei')) + '"><span class="kappe">' + esc(t('platzFrei')) + '</span><span class="nm">' + (n + 1) + '</span><span class="led-trough" aria-hidden="true"><i class="led-slit"></i></span></button>';
        return '<button type="button" role="tab" class="cp-taste' + (x === c ? ' an' : '') + (x.id === M.ICH ? ' ich' : '') + (laufend[x.id] ? ' denkt' : '') + '" aria-selected="' + (x === c) + '" data-id="' + esc(x.id) + '" style="--mc:' + M.farbe(d, x) + '"><span class="kappe">' + esc((x.name || '?').trim().charAt(0).toUpperCase() || '?') + '</span><span class="nm">' + esc(x.name) + '</span><span class="led-trough" aria-hidden="true"><i class="led-slit"></i></span></button>';
    }).join('') + '</div>';
    $('cp-leiste').hidden = !c;
    const zdr = c && c.zdr !== false;
    $('cp-status').innerHTML = c ? '<b>' + esc(c.modell ? modellName(c.modell) : t('stKein')) + '</b><em id="cp-zdr" class="' + (zdr ? 'an' : 'aus') + '">' + t(zdr ? 'zdrAnK' : 'zdrAusK') + '</em>' : '';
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
    $('cp-vl-auf').textContent = t('vlOeffnen'); $('cp-vl-auf').disabled = !c || !M.verlauf(c.id).length;
    fotoKnopf(c);
    $('cp-bg-auf').textContent = t('bgKnopf'); $('cp-bg-auf').hidden = !c || c.typ === 'selbst' || !(c.bild && c.bild.an);
    $('cp-neustart').textContent = t('neuStart'); delete $('cp-neustart').dataset.sicher;
    $('cp-neustart').disabled = !c || !M.verlauf(c.id).length;
    $('cp-neustart-h').textContent = t('neuStartH');
    $('cp-text').placeholder = t('eingabe');
    $('cp-menu').setAttribute('aria-label', t('menu'));
    $('cp-blatt-titel').textContent = c ? c.name : t('menu');
    $('cp-zu').textContent = t('schliessen');
    $('cp-kal-titel').textContent = t('kalTitel'); $('cp-kal-zu').textContent = t('schliessen'); $('cp-kal-btn').setAttribute('aria-label', t('kalTitel'));
    const ids = c && c.modell && !P.isConfigRef(c.modell) && !modelle.includes(c.modell) ? [c.modell, ...modelle] : modelle;
    const konf = P.configs().filter((k) => k.provider && k.model), weg = c && P.isConfigRef(c.modell) && !P.configRef(c.modell);
    $('cp-modell').innerHTML = '<option value="">' + t('modellWahl') + '</option>' + (konf.length || weg ? '<optgroup label="' + esc(t('konfigGruppe')) + '">' + (weg ? '<option value="' + esc(c.modell) + '" selected>' + esc(t('konfigWeg')) + '</option>' : '') + konf.map((k) => '<option value="config:' + esc(k.id) + '"' + (c && c.modell === 'config:' + k.id ? ' selected' : '') + '>' + esc(P.configLabel(k).name) + '</option>').join('') + '</optgroup>' : '') + ids.map((m) => '<option value="' + esc(m) + '"' + (c && m === c.modell ? ' selected' : '') + '>' + esc(m) + '</option>').join('');
    $('cp-modell').disabled = !c;
    $('cp-modell-l').textContent = t('modell');
    const wahl = (c && c.anbieterWahl) || '', liste = (c && anbieter[c.modell]) || [];
    const eintraege = wahl && !liste.some(([k]) => k === wahl) ? [[wahl, wahl], ...liste] : liste;
    $('cp-anbieter').innerHTML = '<option value="">' + t('anbieterAuto') + '</option>' + eintraege.map(([k, n]) => '<option value="' + esc(k) + '"' + (k === wahl ? ' selected' : '') + '>' + esc(n) + '</option>').join('');
    $('cp-anbieter').disabled = !c || P.isConfigRef(c.modell);      // Unteranbieter gibt es nur bei OpenRouter-Modellen
    $('cp-anbieter-l').textContent = t('anbieterWahl');
    $('cp-anbieter-h').textContent = t('anbieterWahlH');
    $('cp-laden').textContent = t('modellLaden');
    $('cp-laden').disabled = !P.onlineAllowed() || !P.getKey('openrouter');
    $('cp-schluessel').innerHTML = P.getKey('openrouter') ? '<small class="help">' + t('keyDa') + '</small>' : '<div class="notice" id="cp-key"><span><b>' + t('keyL') + '</b><br><small>' + t('keyH') + '</small><input class="inp" type="password" id="cp-key-feld" autocomplete="off"><button class="pill" type="button" id="cp-key-ok">' + t('keySpeichern') + '</button></span></div>';
    $('cp-infos').innerHTML = c ? '<dt>' + t('stAnbieter') + '</dt><dd>' + t('stAnbieterW') + '</dd><dt>ZDR</dt><dd>' + t(zdr ? 'stZdrAn' : 'stZdrAus') + ' · <a href="admin.html#' + esc(c.id) + '/tModell">' + t('aendern') + '</a></dd>' : '';
    $('cp-admin').textContent = t('admin');
    $('cp-admin').href = c ? 'admin.html#' + c.id : 'admin.html';
}

document.body.addEventListener('input', (e) => { if (e.target.id === 'cp-vl-such') maleVl(); });
document.body.addEventListener('change', (e) => { if (e.target.id === 'cp-vl-tage') { vl.tage = Number(e.target.value) || 30; maleVl(); } });
document.body.addEventListener('change', (e) => { const card = e.target.closest('.cp-karte'); if (card && e.target.dataset.tf) karteSpeichern(card); });
document.body.addEventListener('click', async (e) => {
    if (e.target.id === 'cp-scrim') { if (wieOffen) return; kalender(false); $('cp-vl').classList.remove('open'); $('cp-bg').classList.remove('open'); return blatt(false); }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'cp-runter') { const v = $('cp-verlauf'); v.scrollTo({ top: v.scrollHeight, behavior: 'smooth' }); return; }
    if (b.dataset.bildweg) {
        if (!b.dataset.sicher) { b.dataset.sicher = '1'; b.textContent = t('bildWegSicher'); return; }
        const [, c] = aktiv(); if (c) await nachrichtenWeg(c.id, [Number(b.dataset.bildweg)]);
        return;
    }
    if (b.dataset.id) { await M.aendern((d) => { d.aktiv = b.dataset.id; }); male(); beimOeffnen(); }
    else if (b.id === 'cp-vl-auf') verlaufBlatt(true);
    else if (b.id === 'cp-bg-auf') bgBlatt(true);
    else if (b.id === 'cp-foto') { const [, c] = aktiv(); if (c) { const g = bgGrund(c); if (g) { offen[c.id] = { art: 'foto', meldung: t('fotoGesperrt') + ' ' + t(g) }; maleVerlauf(); } else { fotoAn[c.id] = !fotoAn[c.id]; fotoKnopf(c); } } }
    else if (b.id === 'cp-bg-zu') { $('cp-bg').classList.remove('open'); $('cp-scrim').classList.remove('open'); }
    else if (b.id === 'cp-bg-ok') await bildErzeugen();
    else if (b.id === 'cp-bg-ersatz') await bildErzeugen(true);
    else if (b.id === 'cp-ersatz') {
        const id = gezeigt, f = offen[id]; if (!f || !f.szene) return;
        offen[id] = { art: 'foto', meldung: t('bgArbeit') }; maleVerlauf();
        try { await bildMachen(id, f.szene, null, true); delete offen[id]; }
        catch (er) { offen[id] = { art: 'foto', meldung: t('bgFehler', { e: er.message || String(er) }), szene: f.szene }; }
        maleVerlauf();
    }
    else if (b.id === 'cp-bg-laden') {
        b.disabled = true; bg.text = '';
        try { bg.modelle = (await P.imageModels('openrouter')).models.slice().sort(); }
        catch (er) { bg.text = t('bgListeFehler', { e: er.message }); }
        maleBg();
    }
    else if (b.id === 'cp-vl-zu') { $('cp-vl').classList.remove('open'); $('cp-scrim').classList.remove('open'); }
    else if (b.dataset.vldel !== undefined) {
        if (!b.dataset.sicher) { b.dataset.sicher = '1'; b.textContent = t('vlLoeschenSicher'); return; }
        await nachrichtenWeg(gezeigt, [Number(b.dataset.vldel)]);
    }
    else if (b.id === 'cp-vl-alt') {
        const z = AU.aelterAls(M.verlauf(gezeigt), vl.tage, Date.now());
        if (!z.length) return;
        if (!b.dataset.sicher) { b.dataset.sicher = '1'; b.textContent = t('vlAltSicher', { n: z.length }); return; }
        await nachrichtenWeg(gezeigt, z);
    }
    else if (b.id === 'cp-vl-neu') {
        const n = AU.laeufe(M.verlauf(gezeigt), G.HOECHSTENS);
        if (!b.dataset.sicher) { b.dataset.sicher = '1'; b.textContent = t('vlNeuSicher', { n }); return; }
        delete b.dataset.sicher; neuAufbauen(gezeigt);
    }
    else if (b.id === 'cp-menu') blatt(true);
    else if (b.id === 'cp-kal-btn') { kalZustand.korr = ''; kalZustand.export = ''; kalender(true); }
    else if (b.id === 'cp-kal-zu') kalender(false);
    else if (b.dataset.kkorr !== undefined) { kalZustand.korr = b.dataset.kkorr; kalZustand.export = ''; maleKalender(); }
    else if (b.dataset.kabbr !== undefined) { kalZustand.korr = ''; kalZustand.export = ''; maleKalender(); }
    else if (b.dataset.ksave !== undefined) {
        const f = b.closest('.cp-kz'), v = (k) => f.querySelector('[data-tf="' + k + '"]').value, datum = v('datum'), uhr = v('uhr'), bis = v('bis');
        let ok = false;
        await M.aendern((d) => { ok = TE.korrigieren(M.finde(d, b.dataset.kc), b.dataset.ksave, { text: v('text'), ort: v('ort'), von: datum + (uhr ? 'T' + uhr : ''), bis: TE.gueltig(bis) && bis >= datum ? bis : '' }, Date.now()); });
        if (!ok) { const n = f.querySelector('.cp-knote'); n.hidden = false; return; }
        kalZustand.korr = ''; maleKalender(); maleVerlauf(true);
    }
    else if (b.dataset.kloesch !== undefined) {
        if (!b.dataset.sicher) { b.dataset.sicher = '1'; b.textContent = t('kalLoeschSicher'); return; }
        await M.aendern((d) => { TE.loeschen(M.finde(d, b.dataset.kc), b.dataset.kloesch, Date.now()); });
        maleKalender();
    }
    else if (b.dataset.krueck !== undefined) {
        if (!b.dataset.sicher) { b.dataset.sicher = '1'; b.textContent = t('kalRueckSicher'); return; }
        await M.aendern((d) => { TE.rueckgaengig(M.finde(d, b.dataset.kc), b.dataset.krueck, Date.now()); });
        maleKalender(); maleVerlauf(true);
    }
    else if (b.dataset.kics !== undefined) {
        if (b.dataset.kics === 'alle' && !kalEintraege(Date.now()).some((e) => e.st === 'bestaetigt')) return;
        kalZustand.export = b.dataset.kics; kalZustand.korr = ''; maleKalender();
    }
    else if (b.dataset.kexok !== undefined) {
        const opt = {}; document.querySelectorAll('#cp-kal-inhalt [data-ex]').forEach((i) => { opt[i.dataset.ex] = i.checked; });
        const kommend = kalEintraege(Date.now()).filter((e) => e.st === 'bestaetigt').sort((a, b2) => TE.beginn(a.x) - TE.beginn(b2.x));
        const wahl = kalZustand.export === 'alle' ? kommend : kommend.filter((e) => e.x.id === kalZustand.export);
        if (wahl.length) icsLaden(wahl, opt);
        kalZustand.export = ''; maleKalender();
    }
    else if (b.dataset.kimchat !== undefined) {
        imChatZeigen.add(b.dataset.kimchat);
        await M.aendern((d) => { d.aktiv = b.dataset.kc; if (!M.finde(d, b.dataset.kc).imChat) M.finde(d, b.dataset.kc).imChat = M.belegt(d) < M.MAX_IM_CHAT; });
        kalender(false); male();
    }
    else if (b.dataset.kverschieb !== undefined) {
        await M.aendern((d) => { TE.verschieben(M.finde(d, gezeigt), b.dataset.kverschieb, { von: ((M.finde(d, gezeigt).termine || []).find((q) => q.id === b.dataset.kverschieb) || {}).von, bis: ((M.finde(d, gezeigt).termine || []).find((q) => q.id === b.dataset.kverschieb) || {}).bis }, Date.now()); });
        imChatZeigen.delete(b.dataset.kverschieb); maleVerlauf();
    }
    else if (b.dataset.kabs !== undefined) {
        if (!b.dataset.sicher) { b.dataset.sicher = '1'; b.textContent = t('kAbsagenSicher'); return; }
        await M.aendern((d) => { TE.absagen(M.finde(d, gezeigt), b.dataset.kabs, Date.now()); });
        imChatZeigen.delete(b.dataset.kabs); maleVerlauf(true);
    }
    else if (b.id === 'cp-wie-ok' || b.id === 'cp-wie-skip') await wieAntwort(b.id === 'cp-wie-ok');
    else if (b.dataset.term !== undefined) {
        const m = M.verlauf(gezeigt)[Number(b.dataset.term)];
        if (!m) return;
        const von = TE.datumAus(m.text, m.zeit) || tagIso(m.zeit), neu = TE.neu({ von, quelle: 'hand', nachricht: m.zeit }, Date.now());
        await M.aendern((d) => { const c = M.finde(d, gezeigt); if (!(c.termine || []).some((x) => x.nachricht === m.zeit && x.status === 'vorgeschlagen')) (c.termine = c.termine || []).push(neu); });
        maleVerlauf(true);
    }
    else if (b.dataset.kbest !== undefined) {
        const card = b.closest('.cp-karte'), note = card.querySelector('.cp-knote');
        await karteSpeichern(card);
        const x = (M.finde(M.lesen(), gezeigt).termine || []).find((q) => q.id === b.dataset.kbest);
        if (!x) return;
        if (TE.lage(x, Date.now()) === 'vorbei') { note.textContent = t('kVergangen'); note.hidden = false; return; }
        await M.aendern((d) => { TE.bestaetigen(M.finde(d, gezeigt), b.dataset.kbest, {}, Date.now()); });
        maleVerlauf(true);
    }
    else if (b.dataset.kweg !== undefined) {
        await M.aendern((d) => { const c = M.finde(d, gezeigt); c.termine = (c.termine || []).filter((q) => !(q.id === b.dataset.kweg && q.status === 'vorgeschlagen')); });
        maleVerlauf(true);
    }
    else if (b.dataset.kop !== undefined) await kopiere(b, alsText(M.verlauf(gezeigt)[Number(b.dataset.kop)]));
    else if (b.id === 'cp-alles') { const name = M.finde(M.lesen(), gezeigt).name; await kopiere(b, M.verlauf(gezeigt).map((m) => (m.rolle === 'user' ? t('ichName') : name) + ': ' + alsText(m)).join('\n\n')); }
    else if (b.id === 'cp-zu') blatt(false);
    else if (b.id === 'cp-senden') await abschicken();
    else if (b.id === 'cp-spick') { $('cp-spick-text').hidden = !$('cp-spick-text').hidden; maleSpick(); }
    else if (b.id === 'cp-merken') await merken(gezeigt, true);
    else if (b.id === 'cp-erneut') await antworten(gezeigt);
    else if (b.id === 'cp-ohne') await antworten(gezeigt, true);
    else if (b.id === 'cp-egal') { delete offen[gezeigt]; maleVerlauf(); }
    else if (b.id === 'cp-nachholen') {
        const id = gezeigt, f = offen[id], n = f && f.nachholen; if (!n) return;
        offen[id] = { art: 'foto', meldung: t('bgArbeit') }; maleVerlauf();
        try { await bildMachen(id, n.szene, n); delete offen[id]; }
        catch (er) { offen[id] = { art: 'foto', meldung: t('bgFehler', { e: er.message || String(er) }), nachholen: er.nachholen || n, szene: n.szene }; }
        if (gezeigt === id) maleVerlauf();
    }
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
            if (c && c.modell && !P.isConfigRef(c.modell)) anbieter[c.modell] = await anbieterListe(P, c.modell);
            male();
        }
        catch (er) { $('cp-fehler').textContent = t('modellFehler', { e: er.message }); $('cp-fehler').hidden = false; b.disabled = false; }
    }
});
$('cp-bg-modell').addEventListener('change', async (e) => {
    const [, c] = aktiv();
    if (!c || !e.target.value) return;
    await M.aendern((d) => { M.finde(d, c.id).bild.modell = e.target.value; });
    maleBg();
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
window.addEventListener('pageshow', () => { M.neuLesen().then(male); });
{ const [, c0] = aktiv(), l0 = c0 ? M.verlauf(c0.id) : []; if (c0 && l0.length && Date.now() - l0[l0.length - 1].zeit > 15 * 60e3) merken(c0.id, false, G.RUHE); }
male();
beimOeffnen();
