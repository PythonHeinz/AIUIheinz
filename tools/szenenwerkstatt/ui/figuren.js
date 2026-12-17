/* tools/szenenwerkstatt/ui/figuren.js – Einstieg: Figurenliste, Figurenblatt und Modelle. Die Ansicht steht in der Adresse
 * (#stuecke, #stueck/<id>, #figuren, #modelle, #figur/<id>/<reiter>), damit die Zurück-Geste zur Liste führt. Texte sind Lesekarten: Wischen scrollt, Antippen öffnet das Blatt. */
import { t } from './i18n.js';
import * as M from '../mod/daten.js';
import * as V from '../mod/vorlage.js';
import * as S from '../mod/szenenvorlage.js';
import { merkeWeg } from '../mod/folgen.js';
import * as Z from './szenen.js';
import { hilfe } from './hilfe.js';
import * as Gr from './gruppen.js';
import * as Es from './einstellungen.js';
import { gruppenName } from '../mod/gruppen.js';
import { HeinzStore } from '../../../lib/store.js';
import { HeinzProviders as P } from '../../../lib/providers.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => Heinz.esc(String(s === undefined || s === null ? '' : s));
const REITER = ['tFigur', 'tWissen', 'tLeute', 'tRegler', 'tModell'];
const NEU = { wissen: () => ({ titel: '', text: '', immer: true }), personen: () => ({ name: '', rolle: '', notiz: '' }) };
let modelle = [], ladeStand = '', vermittler = '';      // Liste und Schlüsselfeld gelten für den gewählten Vermittler
const gewaehlt = () => vermittler || M.teileModell(M.lesen().einstellungen.modell).vermittler;
const G_IDS = (id) => !!id && id !== '@ohne';
const anzeige = (m) => { const x = M.teileModell(m); return x.model + ' (' + M.VERMITTLER[x.vermittler] + ')'; };
const aufgeklappt = new Set();      // Regler (Figur:Nummer), deren fünf Stufen offen sind

function ort() {
    const [seite, id, reiter] = location.hash.slice(1).split('/');
    if (seite === 'figur' && M.finde(M.lesen(), id)) return { seite, id, reiter: REITER.includes(reiter) ? reiter : 'tFigur' };
    if ((seite === 'szene' || seite === 'dialog') && M.lesen().szenen.some((s) => s.id === id)) return { seite, id };
    if (seite === 'stueck' && M.lesen().stuecke.some((s) => s.id === id)) return { seite, id };
    return { seite: ['modelle', 'figuren', 'einstellungen', 'hilfe'].includes(seite) ? seite : 'stuecke' };
}
/* Wurzel eines Feldes: die gezeigte Figur, sonst die Einstellungen */
const objekt = (d, seite, id) => (seite === 'figur' ? M.finde(d, id) : seite === 'szene' || seite === 'dialog' ? d.szenen.find((s) => s.id === id) : d.einstellungen);
const ziel = (d) => objekt(d, ort().seite, ort().id);
const holen = (o, pfad) => pfad.split('.').reduce((x, k) => (x === undefined ? x : x[k]), o);
function setzen(o, pfad, wert) { const k = pfad.split('.'), letzter = k.pop(); k.reduce((x, s) => x[s], o)[letzter] = wert; }

const kopf = (label, hilfe) => '<span class="fld-t">' + label + '</span>' + (hilfe ? '<small class="help">' + hilfe + '</small>' : '');
function lese(o, pfad, label, hilfe) {
    const v = String(holen(o, pfad) || '');
    return '<button type="button" class="sz-lese" data-edit="' + pfad + '" data-label="' + esc(label) + '">' + kopf(label, hilfe) + '<span class="pv' + (v ? '' : ' leer') + '">' + esc(v || t('leerFeld')) + '</span><svg class="i sm"><use href="/lib/icons.svg#i-expand"/></svg></button>';
}
const schalter = (o, pfad, label) => '<div class="sz-schalter"><span>' + label + '</span><label class="sw"><input type="checkbox" aria-label="' + esc(label) + '" data-pfad="' + pfad + '"' + (holen(o, pfad) ? ' checked' : '') + '><i></i></label></div>';
const karte = (inhalt, liste, i) => '<div class="sz-karte">' + inhalt + '<button class="pill sz-klein" type="button" data-weg="' + liste + '" data-i="' + i + '">' + t('weg') + '</button></div>';
const plus = (liste, label) => '<button class="pill sz-plus" type="button" data-neu="' + liste + '"><svg class="i"><use href="/lib/icons.svg#i-plus"/></svg>' + label + '</button>';

/* Modellfeld: Antippen öffnet die Auswahl mit Suchfeld (unten, waehle()). */
function modellFeld(o, pfad, label, hilfe, leerText) {
    const jetzt = holen(o, pfad) || '';
    return '<button type="button" class="sz-lese" data-modell="' + pfad + '" data-label="' + esc(label) + '" data-leer="' + esc(leerText) + '">' + kopf(label, hilfe) + '<span class="pv' + (jetzt ? '' : ' leer') + '">' + esc(jetzt ? anzeige(jetzt) : leerText) + '</span><svg class="i sm"><use href="/lib/icons.svg#i-chev-r"/></svg></button>';
}
function temperaturFeld(o, pfad, leerText) {
    const jetzt = holen(o, pfad) || '';
    return '<label class="sz-temp"><span>' + t('temperatur') + '</span><select class="sel" data-pfad="' + pfad + '"><option value="">' + esc(leerText) + '</option>' +
        M.TEMPERATUREN.map((x) => '<option value="' + x + '"' + (x === jetzt ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label>';
}
function zugang() {
    const wer = gewaehlt(), online = P.onlineAllowed(), key = P.getKey(wer), name = M.VERMITTLER[wer];
    return (online ? '' : '<div class="notice warn"><span>' + t('online') + ' <small>' + t('onlineH') + '</small><br><button class="pill acc" type="button" id="sz-online">' + t('onlineAn') + '</button></span></div>') +
        '<h3 class="caps">' + t('vermittler') + '</h3><select class="sel sz-stueck" id="sz-vermittler" aria-label="' + t('vermittler') + '">' + Object.entries(M.VERMITTLER).map(([id, n]) => '<option value="' + id + '"' + (id === wer ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>' +
        (key ? '<small class="help">' + t('keyDa', { n: name }) + '</small>' : '<div class="notice"><span><b>' + t('keyL', { n: name }) + '</b><br><small>' + t('keyH') + '</small><input class="inp sz-geheim" type="text" id="sz-key" autocomplete="off" aria-label="' + t('keyL', { n: name }) + '"><button class="pill" type="button" id="sz-key-ok">' + t('keySpeichern') + '</button></span></div>') +
        '<button class="pill sz-klein" type="button" id="sz-laden"' + (online && key ? '' : ' disabled') + '>' + t('laden') + '</button><small class="help">' + (ladeStand ? esc(ladeStand) : t('ladeH', { n: name })) + '</small>';
}

function stufen(f, r, i) {
    const offen = aufgeklappt.has(f.id + ':' + i), n = r.stufe - 1;
    const stufe = (s, k) => lese(f, 'regler.' + i + '.saetze.' + k, t('stufe', { n: k + 1 })).replace('class="sz-lese"', 'class="sz-lese' + (k === n ? ' an' : '') + '"');
    return (offen ? r.saetze.map(stufe).join('') : lese(f, 'regler.' + i + '.saetze.' + n, t('satz'))) +
        '<button class="pill sz-klein" type="button" data-alle="' + i + '" aria-expanded="' + offen + '">' + t(offen ? 'stufenZu' : 'stufenAlle') + '</button>';
}
/* Figur als Text (JSON), wie im Companion: Anweisung kopieren, Antwort einfügen, Figur kopieren. */
const alsText = () => '<h3 class="caps">' + t('einf') + '</h3><small class="help">' + t('einfH') + '</small><button class="pill sz-klein" type="button" id="sz-anweisung">' + t('einfKopie') + '</button> <button class="pill sz-klein" type="button" id="sz-ausgeben">' + t('ausKopie') + '</button>' +
    '<textarea class="inp sz-json" rows="3" id="sz-json" aria-label="' + t('einfFeld') + '" placeholder="' + t('einfFeld') + '"></textarea><button class="pill sz-klein" type="button" id="sz-ablage">' + t('einfAblage') + '</button> <button class="pill sz-klein" type="button" id="sz-uebernehmen">' + t('einfOk') + '</button><small class="help" id="sz-einf-stand"></small>';
// neuer Text im Einfügefeld: alte Meldung und angefangene Bestätigung zurücksetzen
function neuerText() { const b = $('sz-uebernehmen'); delete b.dataset.sicher; b.textContent = t('einfOk'); $('sz-einf-stand').textContent = $('sz-json').value ? t('einfZeichen', { n: $('sz-json').value.length }) : ''; }
const kopieren = async (b, text, meldung) => { try { await Heinz.copy(text); b.textContent = meldung; } catch (e) { $('sz-einf-stand').textContent = t('einfKeinZugriff'); } };
/* Figurenblatt: in welchen Stücken die Figur mitspielt; Liste: Filter nach Stück. */
const stueckNamen = (d, figId) => d.stuecke.filter((s) => s.besetzung.includes(figId)).map((s) => s.name).join(' · ');
/* nur die eigenen Stücke als Marken; die übrigen kommen über die Auswahl mit Suchfeld dazu */
const stueckMarken = (d, f) => {
    if (!d.stuecke.length) return '<small class="help">' + t('stueckFehlt') + '</small>';
    return d.stuecke.filter((s) => s.besetzung.includes(f.id)).map((s) => '<span class="sz-rolle"><a href="#stueck/' + esc(s.id) + '">' + esc(s.name) + '</a><button type="button" data-aus-stueck="' + esc(s.id) + '" aria-label="' + esc(t('ausStueck', { n: s.name })) + '">×</button></span>').join('') +
        (d.stuecke.some((s) => !s.besetzung.includes(f.id)) ? '<div><button class="pill sz-klein" type="button" id="sz-zu-stueck">' + t('zuStueck') + '</button></div>' : '');
};
const stueck = (d, id) => d.stuecke.find((s) => s.id === id);
const BLATT = {
    tFigur: (d, f) => lese(f, 'name', t('name')) + lese(f, 'unterzeile', t('unterzeile'), t('unterzeileH')) + Gr.blattFeld(d, f) + '<h3 class="caps">' + t('tStuecke') + '</h3>' + stueckMarken(d, f) + alsText() + '<h3 class="caps">' + t('tFigur') + '</h3>' + M.FELDER.map((k) => lese(f, 'felder.' + k, t(k), t(k + 'H'))).join('') +
        '<button class="pill sz-plus" type="button" id="sz-doppeln">' + t('doppeln') + '</button> <button class="pill danger sz-plus" type="button" id="sz-loeschen">' + t('wegFigur') + '</button>',
    tWissen: (d, f) => '<small class="help">' + t('wissenH') + '</small>' + f.wissen.map((w, i) => karte(lese(f, 'wissen.' + i + '.titel', t('titel')) + lese(f, 'wissen.' + i + '.text', t('text')) + schalter(f, 'wissen.' + i + '.immer', t('immer')), 'wissen', i)).join('') + plus('wissen', t('wissenNeu')),
    tLeute: (d, f) => '<small class="help">' + t('leuteH') + '</small>' + f.personen.map((p, i) => karte(lese(f, 'personen.' + i + '.name', t('name')) + lese(f, 'personen.' + i + '.rolle', t('rolle')) + lese(f, 'personen.' + i + '.notiz', t('notiz')), 'personen', i)).join('') + plus('personen', t('leuteNeu')),
    tRegler: (d, f) => '<small class="help">' + t('satzH') + '</small>' + f.regler.map((r, i) => '<div class="slidercard"><div class="sc-top"><b>' + t('r_' + r.key) + '</b><output>' + t('stufe', { n: r.stufe }) + '</output></div>' +
        '<div class="sz-regler"><input type="range" min="1" max="5" step="1" value="' + r.stufe + '" aria-label="' + t('r_' + r.key) + '" data-pfad="regler.' + i + '.stufe"></div>' + stufen(f, r, i) + '</div>').join(''),
    tModell: (d, f) => modellFeld(f, 'modell', t('figModell'), t('figModellH', { m: esc(d.einstellungen.modell || t('keines')) }), t('standard')) + temperaturFeld(f, 'temperatur', t('wieStandard')) + '<small class="help">' + t('temperaturH') + '</small>' + zugang()
};

function liste(d) {
    const wahl = d.einstellungen.stueck;
    if (Gr.kontrolle(d)) return Gr.kontrolle(d);
    const figuren = Gr.filtern(d, d.figuren).filter((f) => !wahl || (wahl === M.OHNE_STUECK ? !d.stuecke.some((s) => s.besetzung.includes(f.id)) : stueck(d, wahl).besetzung.includes(f.id)));
    const filter = d.stuecke.length ? '<select class="sel sz-stueck" id="sz-filter" aria-label="' + t('stueck') + '"><option value="">' + t('alle') + '</option><option value="' + M.OHNE_STUECK + '"' + (wahl === M.OHNE_STUECK ? ' selected' : '') + '>' + t('ohneStueck') + '</option>' + d.stuecke.map((s) => '<option value="' + esc(s.id) + '"' + (s.id === wahl ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select>' : '';
    const neu = '<button class="sz-neu" type="button" id="sz-neu" aria-label="' + t('neu') + '" title="' + t('neu') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M19 7v6M16 10h6"/></svg></button>';
    return '<div class="sz-oben">' + filter + neu + '</div>' + Gr.kopf(d) + (figuren.length ? figuren.map((f) => {
        const in_ = stueckNamen(d, f.id);
        return '<a class="sz-figur"' + (Gr.verborgen(f) ? ' hidden' : '') + ' data-suche="' + esc(Gr.sucheText(f)) + '" href="#figur/' + esc(f.id) + '" style="--mc:' + M.farbe(d, f.id) + '"><span class="sz-kappe">' + esc((f.name || '?').trim().charAt(0).toUpperCase() || '?') + '</span><span class="tx"><b>' + esc(f.name) + '</b>' + (in_ ? '<em class="sz-heimat">' + esc(in_) + '</em>' : '') + '<small>' + esc(f.unterzeile || f.felder.kern || t('ohneKern')) + '</small></span><svg class="i sm"><use href="/lib/icons.svg#i-chev-r"/></svg></a>';
    }).join('') : '<p class="help">' + t(d.figuren.length && (d.einstellungen.gruppe || d.einstellungen.geschlecht) ? 'leerGruppe' : wahl ? 'leerStueck' : 'leer') + '</p>');
}
function modelleSeite(d) {
    const e = d.einstellungen;
    return modellFeld(e, 'modell', t('modell'), t('modellH'), t('keines')) + temperaturFeld(e, 'temperatur', t('vorgabe')) + modellFeld(e, 'erzaehler', t('erzaehler'), t('erzaehlerH'), t('standard')) + temperaturFeld(e, 'temperaturErzaehler', t('wieStandard')) + '<small class="help">' + t('temperaturH') + '</small>' +
        schalter(e, 'zdr', t('zdr')) + '<small class="help">' + t('zdrH') + '</small>' + zugang();
}

function male() {
    const o = ort(), d = M.lesen();
    $('sz-haupt').classList.remove('sz-register');
    if (o.seite === 'figur') {
        const f = M.finde(d, o.id);
        $('sz-haupt').innerHTML = '<a class="pill" href="#figuren">‹ ' + t('zurueck') + '</a><b class="sz-wer" style="color:' + M.farbe(d, f.id) + '">' + esc(f.name) + '</b>';
        $('sz-inhalt').innerHTML = '<div class="sz-reiter" role="tablist">' + REITER.map((r) => '<button type="button" role="tab" aria-selected="' + (r === o.reiter) + '" class="' + (r === o.reiter ? 'an' : '') + '" data-reiter="' + r + '">' + t(r) + '</button>').join('') + '</div>' + BLATT[o.reiter](d, f);
    } else if (o.seite === 'szene' || o.seite === 'dialog') {
        const s = ziel(d), dia = o.seite === 'dialog';
        $('sz-haupt').innerHTML = '<a class="pill" href="#stueck/' + esc(s.stueck) + '">‹ ' + esc(stueck(d, s.stueck).name) + '</a>' + (dia ? '<a class="pill sz-rechts" href="#szene/' + esc(s.id) + '">' + t('vorbereiten') + '</a>' : '');
        $('sz-inhalt').innerHTML = dia ? Z.dialog(d, s) : Z.vorbereiten(d, s);
    } else if (o.seite === 'hilfe') {
        $('sz-haupt').innerHTML = '<a class="pill" href="#einstellungen">‹ ' + t('tEinstellungen') + '</a><b class="sz-wer">' + t('hilfeT') + '</b>';
        $('sz-inhalt').innerHTML = hilfe(Heinz.lang === 'de' ? 'de' : 'en');
    } else if (o.seite === 'stueck') {
        $('sz-haupt').innerHTML = '<a class="pill" href="#stuecke">‹ ' + t('tStuecke') + '</a><b class="sz-wer">' + esc(stueck(d, o.id).name) + '</b>';
        $('sz-inhalt').innerHTML = Z.stueckSeite(d, stueck(d, o.id));
    } else {
        $('sz-haupt').classList.add('sz-register');
        $('sz-haupt').innerHTML = [['stuecke', 'tStuecke'], ['figuren', 'tFiguren'], ['modelle', 'tModelle'], ['einstellungen', 'tEinstellungen']].map(([s, k]) => '<button type="button" role="tab" aria-selected="' + (s === o.seite) + '" class="' + (s === o.seite ? 'an' : '') + '" data-seite="' + s + '">' + t(k) + '</button>').join('');
        $('sz-inhalt').innerHTML = o.seite === 'modelle' ? modelleSeite(d) : o.seite === 'einstellungen' ? Es.seite(d) : o.seite === 'figuren' ? liste(d) : Z.stuecke(d);
    }
    Heinz.syncRanges($('sz-inhalt'));
}
/* neu zeichnen, ohne die Scrollposition zu verlieren */
function nachziehen() { const y = window.scrollY; male(); window.scrollTo(0, y); }

async function schreiben(tu) {
    try { await M.aendern(tu); $('sz-stand').textContent = ''; return true; } catch (e) { $('sz-stand').textContent = t('fehler', { e: e.message || e }); return false; }
}
/* Feld der gezeigten Ansicht speichern. ziel() liest die Adresse, deshalb wird der Ort beim Öffnen gemerkt. */
const speichere = (hash, pfad, wert) => schreiben((d) => { const [s, id] = hash.slice(1).split('/'); setzen(objekt(d, s, id), pfad, wert); });

/* Bearbeitungsblatt: Speichern und Abbrechen oben, damit die Tastatur sie nie verdeckt; die Zurück-Geste wirkt wie Abbrechen. */
let offen = null;      // { hash, pfad, alt }
const ed = () => $('sz-editor');
function hoehe() { const v = window.visualViewport; if (v) { ed().style.height = v.height + 'px'; ed().style.top = v.offsetTop + 'px'; } }
if (window.visualViewport) { visualViewport.addEventListener('resize', hoehe); visualViewport.addEventListener('scroll', hoehe); }
function oeffnen(pfad, label) {
    const d = M.lesen();      // „@neu“ und „@name“: Name eines Stücks
    const wert = pfad === '@regie' ? Z.regieEntwurf() : pfad === '@neu' ? '' : pfad === '@name' ? stueck(d, ort().id).name : pfad === '@gruppe' ? gruppenName(d, d.einstellungen.gruppe, Heinz.lang) : holen(ziel(d), pfad);
    offen = { hash: location.hash || '#figuren', pfad, alt: String(wert || '') };
    $('sz-ed-titel').textContent = label;
    $('sz-ed-text').value = offen.alt;
    $('sz-ed-ok').textContent = t(pfad === '@regie' ? 'uebernehmen' : 'speichern'); $('sz-ed-ab').textContent = t('abbrechen'); delete $('sz-ed-ab').dataset.sicher;
    ed().hidden = false; hoehe(); history.pushState({ ed: 1 }, '');
}
function zu() { offen = null; ed().hidden = true; }

/* Modellauswahl: Suchfeld oben, jedes Wort muss vorkommen; eine eigene Kennung geht auch ohne Liste. */
let wahl = null;      // { hash, pfad, leer }
const WAHL_HOECHSTENS = 200;
function wahlHoehe() { const v = window.visualViewport; if (v) { $('sz-wahl').style.height = v.height + 'px'; $('sz-wahl').style.top = v.offsetTop + 'px'; } }
if (window.visualViewport) { visualViewport.addEventListener('resize', wahlHoehe); visualViewport.addEventListener('scroll', wahlHoehe); }
function wahlListe() {
    if (wahl.figur) {      // Stücke, in denen die Figur noch nicht mitspielt
        const woerter = $('sz-suche').value.toLowerCase().split(/\s+/).filter(Boolean);
        const frei = M.lesen().stuecke.filter((s) => !s.besetzung.includes(wahl.figur) && woerter.every((w) => s.name.toLowerCase().includes(w)));
        $('sz-treffer').innerHTML = frei.map((s) => '<button type="button" class="sz-eintrag" data-wert="' + esc(s.id) + '">' + esc(s.name) + '</button>').join('') || '<small class="help">' + t('keinTreffer') + '</small>';
        return;
    }
    const roh = $('sz-suche').value.trim(), woerter = roh.toLowerCase().split(/\s+/).filter(Boolean), jetzt = holen(ziel(M.lesen()), wahl.pfad) || '';
    const treffer = modelle.filter((m) => woerter.every((w) => anzeige(m).toLowerCase().includes(w)));
    const eintrag = (wert, text) => '<button type="button" class="sz-eintrag' + (wert === jetzt ? ' an' : '') + '" data-wert="' + esc(wert) + '">' + esc(text) + '</button>';
    const eigene = roh && !/\s/.test(roh) ? (gewaehlt() === 'google' && !roh.startsWith('google:') ? 'google:' + roh : roh) : '';
    $('sz-treffer').innerHTML = (roh ? '' : eintrag('', wahl.leer)) + treffer.slice(0, WAHL_HOECHSTENS).map((m) => eintrag(m, anzeige(m))).join('') +
        (treffer.length > WAHL_HOECHSTENS ? '<small class="help">' + t('mehr', { n: treffer.length - WAHL_HOECHSTENS }) + '</small>' : '') +
        (!modelle.length ? '<small class="help">' + t('ohneListe') + '</small>' : roh && !treffer.length ? '<small class="help">' + t('keinTreffer') + '</small>' : '') +
        (eigene && !modelle.includes(eigene) ? eintrag(eigene, t('eigeneKennung', { m: eigene })) : '');
}
function waehle(el) { blattAuf({ hash: location.hash || '#figuren', pfad: el.dataset.modell, leer: el.dataset.leer }, el.dataset.label); }
function blattAuf(neu, titel) {
    wahl = neu;
    $('sz-wahl-titel').textContent = titel; $('sz-wahl-zu').textContent = t('abbrechen');
    $('sz-suche').value = ''; $('sz-suche').placeholder = t('suche'); $('sz-suche').setAttribute('aria-label', t('suche'));
    wahlListe(); $('sz-wahl').hidden = false; $('sz-treffer').scrollTop = 0; wahlHoehe(); history.pushState({ wahl: 1 }, '');
}
function wahlZu() { wahl = null; $('sz-wahl').hidden = true; }
$('sz-suche').addEventListener('input', () => { wahlListe(); $('sz-treffer').scrollTop = 0; });
$('sz-wahl-zu').addEventListener('click', () => history.back());
$('sz-treffer').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-wert]');
    if (!b) return;
    const { hash, pfad, figur } = wahl;
    if (!await (figur ? schreiben((d) => { M.besetze(d, b.dataset.wert, figur); }) : speichere(hash, pfad, b.dataset.wert))) return;
    wahlZu(); history.back(); nachziehen();
});
window.addEventListener('popstate', () => { if (offen) zu(); if (wahl) wahlZu(); });
/* die geöffnete Szene bestimmt, welche Fassung das Stück danach zeigt */
function merke() { const o = ort(); if (o.seite === 'szene' || o.seite === 'dialog') schreiben((d) => merkeWeg(d, o.id)); }
window.addEventListener('hashchange', () => { Z.verlassen(); male(); window.scrollTo(0, ort().seite === 'dialog' ? document.body.scrollHeight : 0); merke(); });
$('sz-ed-ab').addEventListener('click', () => {
    const b = $('sz-ed-ab');
    if ($('sz-ed-text').value !== offen.alt && !b.dataset.sicher) { b.dataset.sicher = '1'; b.textContent = t('verwerfen'); return; }
    history.back();
});
$('sz-ed-text').addEventListener('input', () => { const b = $('sz-ed-ab'); delete b.dataset.sicher; b.textContent = t('abbrechen'); });
$('sz-ed-ok').addEventListener('click', async () => {
    const { hash, pfad } = offen;
    let wert = $('sz-ed-text').value;
    if (pfad === '@regie') { zu(); history.back(); Z.regieSetzen(wert); return; }
    if (pfad === 'name') wert = wert.replace(/\s+/g, ' ').trim() || t('neuName');
    if (pfad === '@gruppe') {      // leer setzt den Vorgabenamen zurück
        if (!await schreiben((d) => { d.einstellungen.gruppen = Object.assign({}, d.einstellungen.gruppen, { [d.einstellungen.gruppe]: wert.replace(/\s+/g, ' ').trim() }); })) return;
        zu(); history.back(); nachziehen(); return;
    }
    if (pfad.startsWith('@')) {
        const name = wert.replace(/\s+/g, ' ').trim();
        const neu = pfad === '@neu' && name ? M.neuesStueck(name) : null, id = offen.hash.split('/')[1];
        if (name && !await schreiben((d) => { if (neu) d.stuecke.push(neu); else stueck(d, id).name = name; })) return;
        if (neu) window.addEventListener('popstate', () => { location.hash = 'stueck/' + neu.id; }, { once: true });      // erst das Blatt schließen, dann ins Stück
        zu(); history.back(); if (!neu) nachziehen(); return;
    }
    if (!await speichere(hash, pfad, wert)) return;      // Blatt bleibt offen, der Text geht nicht verloren
    zu(); history.back(); nachziehen();
    const k = document.querySelector('[data-edit="' + pfad + '"]');
    if (k) { k.classList.add('ok'); k.insertAdjacentHTML('beforeend', '<em class="sz-ok">' + t('gesichert') + '</em>'); setTimeout(() => { k.classList.remove('ok'); const e = k.querySelector('.sz-ok'); if (e) e.remove(); }, 2500); }
});

/* zweimal tippen, bevor etwas gelöscht wird */
function sicher(b, text) { if (b.dataset.sicher) return true; b.dataset.sicher = '1'; b.textContent = text; setTimeout(() => { if (b.isConnected) nachziehen(); }, 4000); return false; }

document.querySelector('.sz').addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) { const zug = e.target.closest('[data-zug]'); if (zug) Z.antippen(zug); return; }
    const o = ort();
    if (b.dataset.edit) oeffnen(b.dataset.edit, b.dataset.label);
    else if (b.dataset.modell) waehle(b);
    else if (b.id === 'sz-zu-stueck') blattAuf({ figur: o.id }, t('zuStueck'));
    else if (b.dataset.ausStueck) { await schreiben((d) => { const s = stueck(d, b.dataset.ausStueck); s.besetzung = s.besetzung.filter((x) => x !== o.id); }); nachziehen(); }
    else if (await Gr.klick(b)) return;
    else if (await Es.klick(b)) return;
    else if (await Z.klick(b, o, e)) return;
    else if (b.dataset.seite) { history.replaceState(null, '', '#' + b.dataset.seite); male(); }
    else if (b.dataset.reiter) { history.replaceState(null, '', '#figur/' + o.id + '/' + b.dataset.reiter); male(); }
    else if (b.dataset.alle) { const k = o.id + ':' + b.dataset.alle; if (!aufgeklappt.delete(k)) aufgeklappt.add(k); nachziehen(); }
    else if (b.id === 'sz-neu') { const f = M.neueFigur(t('neuName')); if (await schreiben((d) => { d.figuren.push(f); M.besetze(d, d.einstellungen.stueck, f.id); if (G_IDS(d.einstellungen.gruppe)) f.gruppe = d.einstellungen.gruppe; f.geschlecht = d.einstellungen.geschlecht || ''; })) location.hash = 'figur/' + f.id; }
    else if (b.id === 'sz-doppeln') {      // z. B. dieselbe Person älter: neue Figur mit kopiertem Bogen, noch in keinem Stück
        const alt = M.finde(M.lesen(), o.id), f = Object.assign(JSON.parse(JSON.stringify(alt)), { id: M.neueFigur('').id, name: t('kopieName', { n: alt.name }) });
        if (await schreiben((d) => { d.figuren.push(f); })) location.hash = 'figur/' + f.id;
    }
    else if (b.dataset.raus) { await schreiben((d) => { const s = stueck(d, o.id); s.besetzung = s.besetzung.filter((x) => x !== b.dataset.raus); }); nachziehen(); }
    else if (b.dataset.neu) { await schreiben((d) => { M.finde(d, o.id)[b.dataset.neu].push(NEU[b.dataset.neu]()); }); nachziehen(); }
    else if (b.dataset.weg) { if (!sicher(b, t('sicher'))) return; await schreiben((d) => { M.finde(d, o.id)[b.dataset.weg].splice(Number(b.dataset.i), 1); }); nachziehen(); }
    else if (b.id === 'sz-anweisung') await kopieren(b, o.seite === 'szene' ? S.anweisung(M.lesen(), ziel(M.lesen()), Heinz.lang) : V.ANWEISUNG[Heinz.lang] || V.ANWEISUNG.en, t('einfKopiert'));
    else if (b.id === 'sz-ausgeben') { const s = V.ausgeben(M.finde(M.lesen(), o.id)); await kopieren(b, s, t('ausKopiert', { n: s.length })); }
    else if (b.id === 'sz-ablage') {
        try { $('sz-json').value = await navigator.clipboard.readText(); neuerText(); } catch (er) { $('sz-einf-stand').textContent = t('einfKeinZugriff'); }
    }
    else if (b.id === 'sz-uebernehmen') {      // Figurenblatt oder Szene, je nach Seite
        const szene = o.seite === 'szene', j = (szene ? S : V).lese($('sz-json').value);
        if (!j) { $('sz-einf-stand').textContent = t('einfFehler'); return; }
        if (!b.dataset.sicher) { b.dataset.sicher = '1'; b.textContent = t('einfSicher', { n: szene ? t('dieSzene') : M.finde(M.lesen(), o.id).name }); return; }
        if (!await schreiben((d) => { (szene ? S : V).uebernehmen(objekt(d, o.seite, o.id), j); })) return;
        nachziehen(); $('sz-einf-stand').textContent = t(j.unvollstaendig ? 'einfTeil' : 'einfFertig');
    }
    else if (b.id === 'sz-loeschen') {
        if (!sicher(b, t('wegFigurSicher', { n: M.finde(M.lesen(), o.id).name }))) return;
        if (await schreiben((d) => { d.figuren = d.figuren.filter((f) => f.id !== o.id); })) { history.replaceState(null, '', '#figuren'); male(); window.scrollTo(0, 0); }
    }
    else if (b.id === 'sz-stueck-weg') {
        if (!sicher(b, t('stueckWegSicher'))) return;
        if (await schreiben((d) => { d.stuecke = d.stuecke.filter((s) => s.id !== o.id); })) { history.replaceState(null, '', '#stuecke'); male(); }
    }
    else if (b.id === 'sz-online') { P.setOnlineAllowed(true); nachziehen(); }
    else if (b.id === 'sz-key-ok') { const v = $('sz-key').value.trim(); if (v) { P.setKey(gewaehlt(), v); nachziehen(); } }
    else if (b.id === 'sz-laden') {
        b.disabled = true; ladeStand = '';
        const wer = gewaehlt(), name = M.VERMITTLER[wer];
        try {
            modelle = (await P.models(wer)).map((x) => (typeof x === 'string' ? x : x.id || x.name)).map((x) => (wer === 'google' ? 'google:' + x.replace(/^models\//, '') : x)).sort();
            ladeStand = t('geladen', { n: modelle.length, v: name });
        }
        catch (er) { ladeStand = t('ladeFehler', { e: er.message }); }
        nachziehen();
    }
});
/* Auswahllisten hören auf „change“ (am Handy kam bei ihnen kein „input“ an), Regler auf „input“. */
async function feld(e) {
    const el = e.target, pfad = el.dataset.pfad;
    if (el.id === 'sz-json') return neuerText();
    if (el.id === 'sz-filter') { if (await schreiben((d) => { d.einstellungen.stueck = el.value; })) nachziehen(); return; }
    if (el.id === 'sz-an') return Z.adressatGewaehlt();
    if (Gr.eingabe(el)) return;
    if (await Es.eingabe(el)) return;
    if (el.id === 'sz-fremd') { const o = ort(); await schreiben((d) => { objekt(d, o.seite, o.id).fremd = el.checked; }); return; }
    if (el.id === 'sz-geschlechtwahl') { const id = ort().id; await schreiben((d) => { M.finde(d, id).geschlecht = el.value; }); nachziehen(); return; }
    if (el.id === 'sz-gruppe') { const id = ort().id; await schreiben((d) => { M.finde(d, id).gruppe = el.value; }); nachziehen(); return; }
    if (ort().seite === 'stueck' && await Z.tarnFeld(el, ort().id)) return;
    if (el.id === 'sz-stil') { await schreiben((d) => { d.einstellungen.stil = el.value; }); return; }
    if (el.id === 'sz-umfang' || el.id === 'sz-miterzaehler' || el.id === 'sz-mitmodelle') { await schreiben((d) => { if (el.id === 'sz-umfang') d.einstellungen.umfang = el.value; else d.einstellungen[el.id === 'sz-miterzaehler' ? 'mitErzaehler' : 'mitModelle'] = el.checked; }); return; }
    if (el.id === 'sz-aufnehmen') { await schreiben((d) => { M.besetze(d, ort().id, el.value); }); nachziehen(); return; }
    if (el.id === 'sz-vermittler') { vermittler = el.value; modelle = []; ladeStand = ''; nachziehen(); return; }
    if (el.id === 'sz-runden' || el.id === 'sz-anfuehrung' || el.id === 'sz-mitregie') { await schreiben((d) => { if (el.id === 'sz-runden') d.einstellungen.runden = Number(el.value); else d.einstellungen[el.id === 'sz-mitregie' ? 'mitRegie' : 'anfuehrung'] = el.checked; }); return; }
    if (!pfad) return;
    const wert = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value;
    if (!await speichere(location.hash, pfad, wert)) return;
    if (ort().seite === 'szene' && (pfad === 'a' || pfad === 'b')) await schreiben((d) => { M.besetze(d, ziel(d).stueck, wert); });
    if (pfad === 'eltern') await schreiben((d) => { Object.assign(ziel(d), { zweig: -1, weg: '' }); });
    if (el.type === 'range') {      // nur die Karte nachziehen, der Regler bleibt unter dem Finger
        const i = Number(pfad.split('.')[1]), k = el.closest('.slidercard'), f = M.finde(M.lesen(), ort().id);
        k.querySelector('output').textContent = t('stufe', { n: wert });
        while (k.lastElementChild && !k.lastElementChild.classList.contains('sz-regler')) k.lastElementChild.remove();
        k.insertAdjacentHTML('beforeend', stufen(f, f.regler[i], i));
    } else if (el.tagName === 'SELECT') nachziehen();
}
$('sz-inhalt').addEventListener('input', (e) => { if (e.target.type === 'range' || e.target.id === 'sz-json') feld(e); else if (e.target.id === 'sz-finden') Gr.eingabe(e.target); });
$('sz-inhalt').addEventListener('change', (e) => { if (e.target.type !== 'range' && e.target.id !== 'sz-json') feld(e); });

/* Hinweis im Dialog, solange nichts gesendet werden kann */
const hinweis = () => (P.onlineAllowed() && P.getKey(M.teileModell(M.lesen().einstellungen.modell).vermittler) && M.lesen().einstellungen.modell ? '' : '<div class="notice warn"><span>' + t('nichtBereit') + ' <a href="#modelle">' + t('tModelle') + '</a></span></div>');
Z.einrichten({ lese, nachziehen, schreiben, sicher, oeffnen, hinweis });
Gr.einrichten({ nachziehen, schreiben });
Es.einrichten({ nachziehen, schreiben, sicher });
Heinz.header({ sub: { en: 'Scene workshop', de: 'Szenenwerkstatt' }, back: '/' });
await HeinzStore.open();
Heinz.onLang(male);
male();
merke();
document.documentElement.dataset.sz = 'bereit';
