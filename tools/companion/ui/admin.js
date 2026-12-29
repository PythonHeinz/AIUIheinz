/* tools/companion/ui/admin.js – Admin-Board (ohne Passwort): je Companion sieben Reiter. Schalter, Auswahlen und Regler speichern sofort.
 * Texte stehen als Lesekarten da (data-edit), damit Wischen nur scrollt; Antippen öffnet das Bearbeitungsblatt mit Speichern und Abbrechen.
 * Felder tragen data-pfad bzw. data-edit (Weg im Objekt des Companions), Listen data-neu / data-weg. */
import { t } from './i18n.js';
import * as M from '../mod/daten.js';
import * as V from '../mod/vorlage.js';
import * as LO from '../mod/lokal.js';
import { senden } from '../mod/senden.js';
import * as S from '../mod/sicherung.js';
import * as AX from '../mod/austausch.js';
import * as A from '../../../lib/shared/austausch.js';
import * as BP from '../mod/bildplan.js';
import * as MB from './mblatt.js';
import { HeinzProviders as P } from '../../../lib/providers.js';
import { baueXYPad } from '../../../lib/shared/xypad.js';

let geladen = null;      // gewählte Sicherung, bis sie eingespielt wird
let tauschListe = [], tauschQuelle = '', tauschMeldung = '';      // Austausch Handy/Tablet: geholte Figuren, Herkunft, letzte Meldung
const tauschFehler = (e) => t({ offline: 'tauschOffline', gesperrt: 'tauschGesperrt', zugross: 'tauschZuGross', format: 'tauschFormat' }[e && e.message] || 'tauschOffline');

const $ = (id) => document.getElementById(id);
const esc = (s) => Heinz.esc(String(s === undefined || s === null ? '' : s));
const REITER = ['tPers', 'tLeben', 'tWissen', 'tLeute', 'tMem', 'tVerh', 'tModell', 'tBild'];
const RFARBE = { tPers: '#4285f4', tLeben: '#34a853', tWissen: '#fbbc05', tLeute: '#00acc1', tMem: '#b184ec', tVerh: '#fb8c00', tModell: '#b4d630', tBild: '#ec5f95' };
let reiter = 'tPers', id = '', archivSicht = false, entsperrt = false, pinMeldung = '';

Heinz.header({ sub: { en: 'Admin board', de: 'Admin-Board' }, back: '/' });
await M.start();
/* Ohne Ziel in der Adresse (Aufruf aus dem Hub) nie im Archiv landen; der Verweis aus dem Chat nennt die Person. */
const sichtbare = (d, archiv) => d.liste.filter((c) => !!c.archiv === archiv).sort((a, b) => (b.id === M.ICH) - (a.id === M.ICH));
function waehle(wunsch) {
    const d = M.lesen(), liste = sichtbare(d, archivSicht);
    id = (liste.find((c) => c.id === wunsch) || liste.find((c) => c.id === d.aktiv) || liste[0] || { id: '' }).id;
}
function start() {
    const d = M.lesen(), [von, blatt] = location.hash.slice(1).split('/'), ziel = d.liste.find((c) => c.id === von);
    archivSicht = !!(ziel && ziel.archiv && !d.verbergen);
    if (REITER.includes(blatt)) reiter = blatt;
    waehle(von);
}
start();
const person = () => M.finde(M.lesen(), id);
const holen = (o, pfad) => pfad.split('.').reduce((x, k) => (x === undefined ? x : x[k]), o);
function setzen(o, pfad, wert) { const k = pfad.split('.'), letzter = k.pop(); k.reduce((x, s) => x[s], o)[letzter] = wert; }

const kopf = (label, hilfe) => '<span class="fld-t">' + label + '</span>' + (hilfe ? '<small class="help">' + hilfe + '</small>' : '');
function lese(c, pfad, label, hilfe) {
    const v = String(holen(c, pfad) === undefined ? '' : holen(c, pfad));
    return '<button type="button" class="cp-lese" data-edit="' + pfad + '" data-label="' + esc(label) + '">' + kopf(label, hilfe) + '<span class="pv' + (v ? '' : ' leer') + '">' + esc(v || t('leerFeld')) + '</span><svg class="i sm"><use href="/lib/icons.svg#i-expand"/></svg></button>';
}
const zeile = lese, feld = lese;
const schalter = (c, pfad, label) => '<div class="cp-schalter"><span>' + label + '</span><label class="sw"><input type="checkbox" aria-label="' + esc(label) + '" data-pfad="' + pfad + '"' + (holen(c, pfad) ? ' checked' : '') + '><i></i></label></div>';
/* Karten: Titel, „i“ mit den Erklärungen (statt Absätzen unter jedem Feld) und der Inhalt */
const info = (...texte) => '<details class="cp-info"><summary aria-label="' + esc(t('mehrDazu')) + '">i</summary><div class="cp-infotext">' + texte.filter(Boolean).map((x) => '<p>' + x + '</p>').join('') + '</div></details>';
const mkarte = (titel, inhalt, infoHtml, extra) => '<section class="cp-mkarte' + (extra || '') + '"><div class="cp-mkopf"><h3>' + titel + '</h3>' + (infoHtml || '') + '</div>' + inhalt + '</section>';
const mzeile = (ziel, label, wert, leer) => '<button type="button" class="cp-lese cp-mzeile" data-mblatt="' + ziel + '" data-label="' + esc(label) + '">' + kopf(label) + '<span class="pv' + (wert ? '' : ' leer') + '">' + esc(wert || leer) + '</span><svg class="i sm"><use href="/lib/icons.svg#i-chev-r"/></svg></button>';
const wahl = (c, pfad, label, optionen) => '<label class="fld">' + kopf(label) + '<select class="sel" data-pfad="' + pfad + '">' + optionen.map(([v, n]) => '<option value="' + v + '"' + (holen(c, pfad) === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>';
let suche = '';
const passt = (m) => !suche || [m.text, m.stich, m.datum].join(' ').toLowerCase().includes(suche.toLowerCase());
const treffer = (c) => ({ chronik: (c.gedaechtnis.chronik || []).filter(passt).length, eintraege: c.gedaechtnis.eintraege.filter(passt).length });
function memKopf(c) {
    const g = c.gedaechtnis, a = (g.chronik || []).length, b = g.eintraege.length, tr = treffer(c);
    const auch = suche && [g.stand, g.zusammenfassung].some((x) => String(x || '').toLowerCase().includes(suche.toLowerCase()));
    return '<div class="cp-suche"><div class="help"><b>' + t('summe') + ': ' + a + ' ' + t('chronik') + ' · ' + b + ' ' + t('erinn') + '</b></div>' +
        '<input class="inp" id="ad-suche" type="search" autocomplete="off" placeholder="' + t('suchen') + '" value="' + suche.replace(/"/g, '&quot;') + '">' +
        (suche ? '<div class="help">' + t('treffer') + ': ' + tr.chronik + ' ' + t('chronik') + ' · ' + tr.eintraege + ' ' + t('erinn') + (auch ? ' · ' + t('auchText') : '') + '</div>' +
            (tr.chronik + tr.eintraege ? '<button class="pill cp-klein" type="button" id="ad-treffer-weg">' + t('trefferWeg') + '</button>' : '') : '') + '</div>';
}
const karte = (inhalt, liste, i) => '<div class="cp-karte">' + inhalt + '<button class="pill cp-klein" type="button" data-weg="' + liste + '" data-i="' + i + '">' + t('weg') + '</button></div>';
const plus = (liste, label) => '<button class="pill cp-plus" type="button" data-neu="' + liste + '"><svg class="i"><use href="/lib/icons.svg#i-plus"/></svg>' + label + '</button>';

const STANDARD = 3;      // Stufe, mit der jeder Regler beginnt; Marke am Regler und Hinweis bei Abweichung
const stufenText = (n) => t('stufe', { n }) + (n === STANDARD ? '' : ' · ' + t('standard', { n: STANDARD }));
const aufgeklappt = new Set();      // Regler (Companion:Nummer), deren fünf Stufen gerade offen sind
function stufen(c, r, i) {
    if (!aufgeklappt.has(c.id + ':' + i)) return '';
    return r.saetze.map((s, n) => '<button type="button" class="cp-stufe' + (n === r.stufe - 1 ? ' an' : '') + '" data-edit="regler.' + i + '.saetze.' + n + '" data-label="' + esc(t('stufe', { n: n + 1 })) + '"><b>' + (n + 1) + '</b><span class="pv' + (s ? '' : ' leer') + '">' + esc(s || t('leerFeld')) + '</span></button>').join('');
}
/* XY-Pad über den Wesensreglern: frech (waagerecht) und eigensinnig (senkrecht), fünf Stufen je Achse (lib/shared/xypad.js). Die Regler darunter bleiben die Wahrheit. */
const xyIndex = (c) => { const x = c.regler.findIndex((r) => r.key === 'frech'), y = c.regler.findIndex((r) => r.key === 'eigen'); return x >= 0 && y >= 0 ? { x, y } : null; };
const stufeZuPad = (s) => (s - 1) / 4, padZuStufe = (v) => Math.round(v * 4) + 1;
let xy = null;
const reglerEl = (i) => document.querySelector('[data-pfad="regler.' + i + '.stufe"]');
function kartePflegen(i, wert) {      // Zahl, Satz-Lesekarte und markierte Stufe einer Reglerkarte auf einen Wert bringen
    const el = reglerEl(i); if (!el) return;
    const karteEl = el.closest('.slidercard'), satz = karteEl.querySelector('.cp-lese'), neuPfad = 'regler.' + i + '.saetze.' + (wert - 1);
    el.value = wert; karteEl.querySelector('output').textContent = stufenText(wert);
    if (satz) satz.outerHTML = lese(person(), neuPfad, t('satz'));
    karteEl.querySelectorAll('.cp-stufe').forEach((z, n) => z.classList.toggle('an', n === wert - 1));
}
function xyBauen(c) {
    xy = null;
    const ix = xyIndex(c), host = $('ad-xy');
    if (!ix || !host) return;
    const cid = c.id;
    xy = { ix, pad: baueXYPad({
        x: stufeZuPad(c.regler[ix.x].stufe), y: stufeZuPad(c.regler[ix.y].stufe), snap: 5, ariaLabel: t('xyAria'),
        labels: { left: t('xyL'), right: t('xyR'), top: t('xyT'), bottom: t('xyB') },
        onTick: () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* ohne Haptik */ } },
        onInput: (p) => { [[ix.x, padZuStufe(p.x)], [ix.y, padZuStufe(p.y)]].forEach(([i, s]) => { const el = reglerEl(i); if (el) { el.value = s; el.closest('.slidercard').querySelector('output').textContent = stufenText(s); } }); },
        onChange: async (p) => {
            const sx = padZuStufe(p.x), sy = padZuStufe(p.y);
            try { await M.aendern((d) => { const g = M.finde(d, cid); g.regler[ix.x].stufe = sx; g.regler[ix.y].stufe = sy; }); await M.neuLesen(); } catch (er) { $('ad-stand').textContent = t('speicherFehler', { e: er && er.message ? er.message : String(er) }); return; }
            kartePflegen(ix.x, sx); kartePflegen(ix.y, sy);
        }
    }) };
    host.appendChild(xy.pad.el);
}
function xySync(c) { if (xy) xy.pad.set(stufeZuPad(c.regler[xy.ix.x].stufe), stufeZuPad(c.regler[xy.ix.y].stufe)); }
function regler(c, r, i) {
    const name = r.key ? t('r_' + r.key) : r.name, n = r.stufe - 1;
    return '<div class="slidercard"><div class="sc-top"><b>' + esc(name) + '</b><output>' + stufenText(r.stufe) + '</output></div>' +
        '<div class="cp-regler"><input type="range" min="1" max="5" step="1" value="' + r.stufe + '" aria-label="' + esc(name) + '" data-pfad="regler.' + i + '.stufe"></div>' +
        (aufgeklappt.has(c.id + ':' + i) ? '' : lese(c, 'regler.' + i + '.saetze.' + n, t('satz'))) + stufen(c, r, i) +
        '<button class="pill cp-klein" type="button" data-alle="' + i + '" aria-expanded="' + aufgeklappt.has(c.id + ':' + i) + '">' + t(aufgeklappt.has(c.id + ':' + i) ? 'stufenZu' : 'stufenAlle') + '</button> ' +
        (r.key ? '' : '<button class="pill cp-klein" type="button" data-weg="regler" data-i="' + i + '">' + t('weg') + '</button>') + '</div>';
}

/* Temperatur: Regler 0 bis 2; leer = Standard des Anbieters (nichts wird mitgeschickt), Regler steht dann in der Mitte. */
const tempText = (w) => (w === null ? t('tempStd') : w.toFixed(1).replace('.', t('komma')));
function temperaturRegler(c) {
    const w = M.temperatur(c.temperatur);
    return '<div class="slidercard" id="ad-temp"><div class="sc-top"><b>' + t('temp') + '</b><output>' + tempText(w) + '</output></div>' +
        '<div class="cp-regler"><input type="range" min="0" max="1.5" step="0.1" value="' + (w === null ? 1 : Math.min(w, 1.5)) + '" aria-label="' + t('temp') + '" data-pfad="temperatur"></div>' +
        '<button class="pill cp-klein" type="button" id="ad-temp-std">' + t('tempStd') + '</button></div>';
}

const SEITEN = {
    tPers: (c) => (c.id === M.ICH ? '<div class="notice"><span>' + t('ichH') + '</span></div>' : '') +
        mkarte(t('cPerson'), zeile(c, 'name', t('name')) + wahl(c, 'sprache', t('spracheL'), [['native', t('spNative')], ['de', 'Deutsch'], ['en', 'English']])) +
        mkarte(t('einf'), modellBlock(c) + '<button class="pill cp-klein" type="button" id="ad-anweisung">' + t('einfKopie') + '</button> <button class="pill cp-klein" type="button" id="ad-smart">' + t('einfSmart') + '</button> <button class="pill cp-klein" type="button" id="ad-ausgeben">' + t('ausKopie') + '</button> <button class="pill cp-klein" type="button" id="ad-ausgeben-kurz">' + t('ausKurz') + '</button><textarea class="inp cp-satz" rows="3" id="ad-json" aria-label="' + t('einfFeld') + '" placeholder="' + t('einfFeld') + '"></textarea><button class="pill cp-klein" type="button" id="ad-ablage">' + t('einfAblage') + '</button> <button class="pill cp-klein" type="button" id="ad-uebernehmen">' + t('einfOk') + '</button><small class="help" id="ad-einf-stand"></small>', info(t('einfH'))) +
        mkarte(t('tPers'), M.PERSOENLICHKEIT.map((k) => (k === 'stopp' ? zeile : feld)(c, 'felder.' + k, t(k), t(k + 'H'))).join('')),
    tLeben: (c) => '<h3 class="caps">' + t('wochenplan') + '</h3><small class="help">' + t('wochenplanH') + '</small>' + M.TAGE.map((d) => feld(c, 'woche.' + d, t('tag_' + d))).join('') + feld(c, 'wochenplan', t('immerPlan')) + '<h3 class="caps">' + t('boegen') + '</h3><small class="help">' + t('boegenH') + '</small>' +
        c.boegen.map((b, i) => karte(zeile(c, 'boegen.' + i + '.titel', t('titel')) + feld(c, 'boegen.' + i + '.stand', t('stand')) + feld(c, 'boegen.' + i + '.weiter', t('weiter')), 'boegen', i)).join('') + plus('boegen', t('bogenNeu')),
    tWissen: (c) => '<small class="help">' + t('wissenH') + '</small>' +
        c.wissen.map((w, i) => karte(zeile(c, 'wissen.' + i + '.titel', t('titel')) + feld(c, 'wissen.' + i + '.text', t('text')) + schalter(c, 'wissen.' + i + '.immer', t('immer')), 'wissen', i)).join('') + plus('wissen', t('wissenNeu')),
    tLeute: (c) => '<small class="help">' + t(c.typ === 'selbst' ? 'leuteHSelbst' : 'leuteH') + '</small>' +
        c.personen.map((p, i) => karte(zeile(c, 'personen.' + i + '.name', t('name')) + zeile(c, 'personen.' + i + '.rolle', t('rolle')) + feld(c, 'personen.' + i + '.notiz', t('notiz')), 'personen', i)).join('') + plus('personen', t('leuteNeu')),
    tMem: (c) => memKopf(c) + feld(c, 'gedaechtnis.stand', t('standL'), t('standH')) + feld(c, 'gedaechtnis.zusammenfassung', t('zus'), t('zusH')) + '<h3 class="caps">' + t('chronik') + ' · ' + (c.gedaechtnis.chronik || []).length + '</h3><small class="help">' + t('chronikH') + '</small>' + (c.gedaechtnis.chronik || []).map((m, i) => !passt(m) ? '' : karte(zeile(c, 'gedaechtnis.chronik.' + i + '.datum', t('datum')) + feld(c, 'gedaechtnis.chronik.' + i + '.text', t('text')), 'gedaechtnis.chronik', i)).join('') + plus('gedaechtnis.chronik', t('chronikNeu')) + '<h3 class="caps">' + t('erinn') + ' · ' + c.gedaechtnis.eintraege.length + '</h3><small class="help">' + t('memH') + '</small>' +
        c.gedaechtnis.eintraege.map((m, i) => { if (!passt(m)) return ''; const p = 'gedaechtnis.eintraege.' + i + '.'; return karte(wahl(c, p + 'art', t('art'), [['fakt', t('fakt')], ['album', t('album')]]) + (m.veraltet && !m.frei ? '<small class="help">' + t('veraltet') + '</small>' : '') + zeile(c, p + 'datum', t('datum')) + feld(c, p + 'text', t('text')) + zeile(c, p + 'stich', t('stich')) + zeile(c, p + 'gewicht', t('gewicht')) + schalter(c, p + 'frei', t('frei')), 'gedaechtnis.eintraege', i); }).join('') + plus('gedaechtnis.eintraege', t('memNeu')),
    tVerh: (c) => mkarte(t('tVerh'), M.SCHALTER.filter((k) => !(c.id === M.ICH && k === 'erfinden')).map((k) => schalter(c, 'schalter.' + k, t(k)) + (k === 'bleibt' || k === 'merkt' || k === 'termine' || k === 'meldet' ? '<small class="help">' + t(k + 'H') + '</small>' : '')).join(''), info(t('satzH'))) +
        ['wesen', 'verhalten', 'eigen'].map((g) => { const reg = (g === 'wesen' && xyIndex(c) ? '<div id="ad-xy"></div>' : '') + c.regler.map((r, i) => (r.gruppe === g ? regler(c, r, i) : '')).join(''); return g !== 'eigen' && !reg ? '' : mkarte(t(g === 'wesen' ? 'gWesen' : g === 'verhalten' ? 'gVerhalten' : 'gEigen'), reg + (g === 'eigen' ? '<label class="fld">' + t('reglerName') + '<input class="inp" id="ad-regler-name" autocomplete="off"></label>' + plus('regler', t('reglerNeu')) : '')); }).join(''),
    tModell: (c) => mkarte(t('mTextModell'), mzeile('text', t('mModellL'), P.isConfigRef(c.modell) ? (P.configRef(c.modell) ? P.configLabel(P.configRef(c.modell)).name : t('konfigWeg')) : c.modell, t('mKeins')) + temperaturRegler(c) + wahl(c, 'nachdenken', t('denken'), [['', t('denkenStd')], ['aus', t('denkenAus')]]), info(t('mTextInfo'), t('tempH'), t('denkenH'))) +
        mkarte(t('mDatenschutz'), schalter(c, 'zdr', t('zdr')), info(t('zdrH'))) + standardBlock(c) +
        mkarte(t('stimme'), lese(c, 'stimme', t('stimme')), info(t('stimmeH')), ' matt'),
    tBild: (c) => {
        const ws = BP.anbieter(c) === 'wavespeed', b = c.bild, weg = BP.festes(b.aussehen).weg;
        const bildWert = ws ? 'WaveSpeed · ' + String(b.bildmodell || 'moss').toUpperCase() : (b.modell ? 'OpenRouter · ' + b.modell : '');
        return mkarte(t('mBilder'), schalter(c, 'bild.an', t('bildAn')) + wahl(c, 'bild.limit', t('bildLimit'), ['3', '10', '30'].map((v) => [v, v])), info(t('bildH'), t('bildAnH'), t('bildLimitH'))) +
            mkarte(t('mAussehenK'), feld(c, 'bild.aussehen', t('bildAussehen')) + (weg.length ? '<div class="notice warn" id="ad-hilfsmittel"><span>' + esc(t('bildWeg', { x: weg.join(', ') })) + '</span></div>' : '') + feld(c, 'bild.hinweise', t('bildHinweise')), info(t('bildAussehenH'), t('bildHinweiseH'))) +
            mkarte(t('mBildModell'), mzeile('bild', t('mModellL'), bildWert, t('mKeins')) +
                (ws ? mzeile('ersatz', t('bildErsatzKopf'), b.modell, t('mKeins')) + zeile(c, 'bild.lora', t('bildLora')) + wahl(c, 'bild.staerke', t('bildStaerke'), BP.STAERKE.map((v) => [v, v])) + zeile(c, 'bild.ausloeser', t('bildAusloeser')) + zeile(c, 'bild.seed', t('bildSeed')) : ''),
                info(t('bildAnbH'), t('bildBMH') + (ws && (!P.onlineAllowed() || !P.getKey('wavespeed')) ? ' ' + t('bildWsKein') : ''), t('bildModellH'), ws ? t('bildErsatzH') : '', ws ? t('bildLoraH') : '', ws ? t('bildStaerkeH') : '', ws ? t('bildAusloeserH') : '', ws ? t('bildSeedH') : ''));
    }
};

const NEU = {
    boegen: () => ({ titel: '', stand: '', weiter: '' }), wissen: () => ({ titel: '', text: '', immer: false }), personen: () => ({ name: '', rolle: '', notiz: '' }),
    'gedaechtnis.chronik': () => ({ datum: new Date().toISOString().slice(0, 10), text: '' }),
    'gedaechtnis.eintraege': () => ({ art: 'fakt', datum: new Date().toISOString().slice(0, 10), text: '', stich: '', gewicht: '3', frei: false })
};

function taste(d, x) {
    return '<button type="button" role="tab" class="cp-taste' + (x.id === id ? ' an' : '') + (x.id === M.ICH ? ' ich' : '') + (x.imChat ? '' : ' versteckt') + '" aria-selected="' + (x.id === id) + '" data-id="' + esc(x.id) + '" style="--mc:' + M.farbe(d, x) + '"><span class="kappe">' + esc((x.name || '?').trim().charAt(0).toUpperCase() || '?') + '</span><span class="nm">' + esc(x.name) + '</span><span class="led-trough" aria-hidden="true"><i class="led-slit"></i></span></button>';
}
function leiste() {
    const d = M.lesen(), liste = sichtbare(d, archivSicht), ich = liste.find((x) => x.id === M.ICH), rest = liste.filter((x) => x.id !== M.ICH);
    const aus = '<span class="led-trough" aria-hidden="true"><i class="led-slit"></i></span>';
    const knopf = (kennung, zeichen, name) => '<button type="button" class="cp-taste neu" id="' + kennung + '"><span class="kappe">' + zeichen + '</span><span class="nm">' + name + '</span>' + aus + '</button>';
    const symbol = (sy) => '<svg class="i sm"><use href="/lib/icons.svg#i-' + sy + '"/></svg>';
    $('ad-leiste').innerHTML = '<div class="cp-reihe">' + (archivSicht ? knopf('ad-zurueck', symbol('arrow-l'), t('zurueckL')) : knopf('ad-neu', symbol('plus'), t('neu'))) + (ich ? taste(d, ich) : '') + (ich && rest.length ? '<i class="cp-trenner"></i>' : '') + rest.map((x) => taste(d, x)).join('') +
        (archivSicht ? '' : knopf('ad-archiv', symbol('layers'), t('archiv'))) + '</div>';
    const reihe = $('ad-leiste').querySelector('.cp-reihe');
    const pfeil = () => $('ad-leiste').classList.toggle('mehr', reihe.scrollWidth - reihe.clientWidth - reihe.scrollLeft > 4);
    reihe.addEventListener('scroll', pfeil, { passive: true }); requestAnimationFrame(pfeil);
}
window.addEventListener('resize', () => { const r = document.querySelector('#ad-leiste .cp-reihe'); if (r) $('ad-leiste').classList.toggle('mehr', r.scrollWidth - r.clientWidth - r.scrollLeft > 4); });
/* Kurzzeile für die Fehlersuche: Speicherort, Serverkopie, Größe der Daten, bekannte Speicherprobleme, Bild-Einstellungen der gezeigten Person */
function speicherInfo() {
    try {
        const i = HeinzStore.info(), d = M.lesen(), c = d && id ? M.finde(d, id) : null, kb = d ? Math.round(JSON.stringify(d).length / 1024) : 0;
        return [i.backend, 'Kopie ' + i.sicherung, kb + ' KB', c ? c.id + ' limit ' + (c.bild && c.bild.limit) : '', i.problems.length ? 'Probleme: ' + i.problems.map((p) => p.code + ' ' + p.key).join(', ') : ''].filter(Boolean).join(' · ');
    } catch (e) { return String(e && e.message || e); }
}
function standardBlock(c) {
    const st = M.lesen().standard;
    return mkarte(t('stdTitel'), (st && st.modell ? '<p class="help">' + esc(t('stdAktuell')) + ' <b>' + esc(P.isConfigRef(st.modell) ? (P.configRef(st.modell) ? P.configLabel(P.configRef(st.modell)).name : t('konfigWeg')) : st.modell) + '</b> · ' + esc(t(st.zdr === false ? 'ohneZdrKurz' : 'zdrAnK')) + (st.bild ? ' · ' + esc(t('stdBild')) + ' <b>' + esc(st.bild.modell) + '</b>' : '') + '</p>' : '') +
        '<button type="button" class="pill" id="ad-std-setzen"' + (c.modell ? '' : ' disabled') + '>' + esc(t('stdSetzen')) + '</button>' + (st && st.modell ? ' <button type="button" class="pill" id="ad-std-weg">' + esc(t('stdWeg')) + '</button>' : ''), info(esc(t('stdH'))));
}
/* „Mit Modell ausfüllen“ wie in der Szenenwerkstatt: Cloud mit dem Standardmodell (Admin-Board, „Standard für neue Personen“, sonst das Modell der Person)
 * oder ein lokales LiteRT-LM-Modell. Das Ergebnis landet als Entwurf im Einfügefeld und wird erst mit „Übernehmen“ gespeichert. */
const cloudModell = (d, c) => { const st = d.standard; return st && st.modell ? { modell: st.modell, zdr: st.zdr !== false } : { modell: c.modell || '', zdr: c.zdr !== false }; };
const modellBlock = (c) => {
    const d = M.lesen(), lokal = d.modellWeg === 'lokal', cm = cloudModell(d, c);
    if (lokal) setTimeout(lokalModelle, 0);
    return '<h4 class="caps">' + t('mitModell') + '</h4><small class="help">' + t('mitModellH') + '</small><div class="cp-reihe2"><select class="inp" id="ad-weg" aria-label="' + esc(t('wegWahl')) + '"><option value="cloud"' + (lokal ? '' : ' selected') + '>' + t('wegCloud') + '</option><option value="lokal"' + (lokal ? ' selected' : '') + '>' + t('wegLokal') + '</option></select>' +
        '<select class="inp" id="ad-lokalmodell" aria-label="' + esc(t('wegLokalModell')) + '"' + (lokal ? '' : ' hidden') + '><option value="' + esc(d.lokalModell || '') + '">' + esc(d.lokalModell || t('wegLaden')) + '</option></select></div>' +
        '<small class="help" id="ad-cloudmodell"' + (lokal ? ' hidden' : '') + '>' + t('cloudModell', { m: esc(cm.modell || t('wegKein')), z: cm.zdr ? 'ZDR' : '' }) + '</small>' +
        '<textarea class="inp cp-satz" rows="3" id="ad-beschr" aria-label="' + esc(t('beschrPlatz')) + '" placeholder="' + esc(t('beschrPlatz')) + '"></textarea>' +
        '<button class="pill cp-klein" type="button" id="ad-modell-los">' + t('mitModellKnopf') + '</button> <button class="pill cp-klein" type="button" id="ad-modell-halt" hidden>' + t('abbrechen') + '</button><small class="help" id="ad-modell-stand" role="status"></small><hr class="cp-trenn"><h4 class="caps">' + t('perKopie') + '</h4>';
};
async function lokalModelle() {
    const sel = $('ad-lokalmodell'), stand = $('ad-modell-stand'); if (!sel) return;
    try {
        const liste = await P.models('litert'), aktuell = M.lesen().lokalModell || '';
        if (!liste.length) { stand.textContent = t('lokalLeer'); return; }
        sel.innerHTML = liste.map((m) => '<option value="' + esc(m) + '"' + (m === aktuell ? ' selected' : '') + '>' + esc(m) + '</option>').join('');
        if (!liste.includes(aktuell)) await M.aendern((d) => { d.lokalModell = liste[0]; });
    } catch (e) { stand.textContent = t('eLokal'); }
}
const MODELL_FEHLER = { zdr: 'ohneZdr', online: 'eOnline', key: 'eKey', modell: 'eModell', leer: 'eLeer', netz: 'eNetz', dienst: 'eDienst' };
let modellLauf = null;
async function modellAusfuellen() {
    const wunsch = $('ad-beschr').value.trim(), stand = $('ad-modell-stand'), los = $('ad-modell-los'), halt = $('ad-modell-halt'), d = M.lesen(), lang = Heinz.lang === 'de' ? 'de' : 'en';
    if (!wunsch) { stand.textContent = t('beschrFehlt'); return; }
    const zeigen = (text) => { $('ad-json').value = text; neuerText(); };
    modellLauf = new AbortController(); los.disabled = true; halt.hidden = false; stand.textContent = t('mitModellLaeuft');
    try {
        if (d.modellWeg !== 'lokal') {
            const cm = cloudModell(d, person());
            if (!cm.modell) throw Object.assign(new Error('modell'), { art: 'modell' });
            const teil = cm.zdr ? { model: cm.modell, provider: { zdr: true } } : { model: cm.modell };
            const r = await senden(P, teil, [{ role: 'system', content: V.ANWEISUNG + LO.EINMAL[lang] }, { role: 'user', content: wunsch }], () => {}, modellLauf.signal);
            zeigen(r.text.trim()); stand.textContent = t(V.json(r.text) ? 'mitModellFertig' : 'mitModellKaputt');
        } else {
            const model = d.lokalModell; if (!model) throw Object.assign(new Error('modell'), { art: 'modell' });
            const frage = async (messages) => { let text = ''; await P.chat('litert', { model, messages, signal: modellLauf.signal, options: { temperature: 0.6 }, onDelta: (x) => { text += x; } }); return text; };
            const gesamt = {}, fehlt = [];
            for (let i = 0; i < LO.SCHRITT_ANZAHL; i++) {
                stand.textContent = t('lokalSchritt', { i: i + 1, n: LO.SCHRITT_ANZAHL });
                const text = await frage(LO.schritt(i, wunsch, lang, gesamt));
                if (LO.einfuegen(i, text, gesamt)) zeigen(JSON.stringify(gesamt, null, 1)); else fehlt.push(i + 1);
            }
            stand.textContent = fehlt.length ? t('lokalTeil', { s: fehlt.join(', ') }) : t('mitModellFertig');
        }
        $('ad-json').scrollIntoView({ block: 'nearest' });
    } catch (e) { stand.textContent = e.name === 'AbortError' ? t('mitModellAbbruch') : e.art && MODELL_FEHLER[e.art] ? t(MODELL_FEHLER[e.art], { e: e.message }) : t('eLokal'); }
    modellLauf = null; los.disabled = false; halt.hidden = true;
}
const AK_UP = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M5 20h14"/></svg>';
const akSym = (sy) => '<svg class="i"><use href="/lib/icons.svg#i-' + sy + '"/></svg>';
const ak = (kennung, sy, label, extra) => '<button type="button" class="cp-ak' + (extra || '') + '" id="' + kennung + '">' + akSym(sy) + '<span>' + label + '</span></button>';
/* Steuerblock: Name, „Im Chat zeigen“ und alle Aktionen der gewählten Person stehen oben, über den Karten mit den Eingaben */
function steuer(d, c) {
    if (!c) return '<a class="pill cp-admin" id="ad-chat" href="index.html">' + esc(t('chat')) + '</a>';
    const ich = c.id === M.ICH, n = ich ? 5 : 6;
    return '<section class="cp-steuer" style="--mc:' + M.farbe(d, c) + '" aria-label="' + esc(t('steuerInfo')) + '">' +
        '<div class="cp-st-kopf"><div class="cp-st-name"><b>' + esc(c.name) + '</b><small id="ad-voll">' + esc(t('imChatH', { n: M.belegt(d) })) + '</small></div>' +
        '<div class="cp-st-sw"><span>' + esc(t('imChat')) + '</span><label class="sw"><input type="checkbox" aria-label="' + esc(t('imChat')) + '" data-pfad="imChat"' + (c.imChat ? ' checked' : '') + '><i></i></label></div>' +
        info(esc(t('sichH')), esc(t(c.archiv ? 'archivHolenH' : 'insArchivH')), esc(t('vergessenH'))) + '</div>' +
        '<div class="cp-aks" style="--n:' + n + '"><a class="cp-ak" id="ad-chat" href="index.html">' + akSym('chats') + '<span>' + esc(t('akChat')) + '</span></a>' +
        ak('ad-sichern', 'save', esc(t('akSichern'))) + '<label class="cp-ak" for="ad-datei">' + AK_UP + '<span>' + esc(t('akLaden')) + '</span></label>' +
        ak('ad-ablegen', c.archiv ? 'arrow-l' : 'layers', esc(t(c.archiv ? 'akHolen' : 'akArchiv'))) + ak('ad-vergessen', 'refresh', esc(t('akVergessen'))) +
        (ich ? '' : ak('ad-loeschen', 'trash', esc(t('akLoeschen')), ' rot')) + '</div>' +
        '<input type="file" id="ad-datei" hidden><p class="cp-warn" id="ad-warn" hidden></p><small class="help" id="ad-sich-stand"></small>' +
        '<button class="pill cp-klein cp-einspielen" type="button" id="ad-einspielen"' + (geladen ? '' : ' hidden') + '>' + esc(t('sichEinsetzen')) + '</button>' + tauschKarte() + '</section>';
}
/* Karte „Austausch mit dem anderen Gerät“ (lib/shared/austausch.js): alle Figuren als Text bereitstellen, vom anderen Gerät holen und je Figur übernehmen */
function tauschKarte() {
    const d = M.lesen();
    return '<div class="cp-tausch" id="ad-tausch"><b>' + esc(t('tauschT')) + '</b><small class="help">' + esc(t('tauschH')) + '</small>' +
        '<button class="pill cp-klein" type="button" id="ad-tausch-geben">' + esc(t('tauschGeben')) + '</button> <button class="pill cp-klein" type="button" id="ad-tausch-holen">' + esc(t('tauschHolen')) + '</button>' +
        (tauschQuelle ? '<small class="help">' + esc(tauschQuelle) + '</small>' : '') +
        tauschListe.map((s, i) => '<div class="cp-reihe"><span>' + esc(s.figur.name) + ' · ' + esc(t('sichInfo', { n: s.figur.name, n2: s.verlauf.length, am: s.am.slice(0, 10) })) + ' ' + esc(t(S.istDa(d, s) ? 'tauschErsetzt' : 'tauschNeu')) + '</span> <button class="pill cp-klein" type="button" data-tausch-ein="' + i + '">' + esc(t('tauschEin')) + '</button></div>').join('') +
        '<small class="help" aria-live="polite" id="ad-tausch-stand">' + esc(tauschMeldung) + '</small></div>';
}
function pinBlock() {
    const hat = !!M.lesen().archivPin;
    return '<div class="notice"><span><b>' + esc(t('pinTitel')) + '</b><br><small>' + esc(t('pinH')) + '</small><br><input type="password" inputmode="numeric" maxlength="4" autocomplete="off" id="ad-pin-neu" placeholder="' + esc(t('pinNeuL')) + '"> <button type="button" class="pill" id="ad-pin-setzen">' + esc(t(hat ? 'pinAendern' : 'pinSetzen')) + '</button>' + (hat ? ' <button type="button" class="pill" id="ad-pin-weg">' + esc(t('pinEntfernen')) + '</button>' : '') + (pinMeldung ? '<br><small>' + esc(pinMeldung) + '</small>' : '') + '</span></div>';
}
function male() {
    const gesperrt = archivSicht && !!M.lesen().archivPin && !entsperrt;
    if (gesperrt) {
        $('ad-leiste').innerHTML = '<div class="cp-reihe"><button type="button" class="cp-taste neu" id="ad-zurueck"><span class="kappe"><svg class="i sm"><use href="/lib/icons.svg#i-arrow-l"/></svg></span><span class="nm">' + t('zurueckL') + '</span><span class="led-trough" aria-hidden="true"><i class="led-slit"></i></span></button></div>';
        $('ad-reiter').hidden = true; $('ad-reiter').innerHTML = ''; $('ad-steuer').innerHTML = ''; $('ad-inhalt').style.removeProperty('--ra');
        $('ad-inhalt').innerHTML = '<div class="notice"><span>' + esc(t('pinFrage')) + '<br><input type="password" inputmode="numeric" maxlength="4" autocomplete="off" id="ad-pin" aria-label="PIN"> <button type="button" class="pill acc" id="ad-pin-ok">' + esc(t('pinOk')) + '</button>' + (pinMeldung ? '<br><small>' + esc(pinMeldung) + '</small>' : '') + '</span></div>';
        $('ad-stand').textContent = ''; return;
    }
    leiste();
    $('ad-reiter').hidden = !id;
    $('ad-steuer').innerHTML = steuer(M.lesen(), id ? person() : null);
    $('ad-reiter').innerHTML = REITER.map((r) => '<button type="button" role="tab" aria-selected="' + (r === reiter) + '" class="' + (r === reiter ? 'an' : '') + '" data-reiter="' + r + '" style="--ra:' + RFARBE[r] + '">' + t(r) + '</button>').join('');
    $('ad-inhalt').style.setProperty('--ra', RFARBE[reiter]);
    $('ad-inhalt').innerHTML = (archivSicht ? pinBlock() : '') + (id ? SEITEN[reiter](person()) : '<p class="help">' + t(archivSicht ? 'archivLeer' : 'alleArchiviert') + '</p>');
    xy = null; if (id && reiter === 'tVerh') xyBauen(person());
    Heinz.syncRanges($('ad-inhalt'));
    $('ad-stand').textContent = t('gespeichert') + ' · ' + speicherInfo();
}

/* Bearbeitungsblatt von unten (Szenenwerkstatt-Stil), Speichern und Abbrechen unten über der Tastatur.
 * Die Zurück-Geste schließt es wie Abbrechen. */
let neuTimer = 0;
let offen = null;      // { id, pfad, alt }
const ed = () => $('ad-editor');
function hoehe() { const v = window.visualViewport; if (v) { ed().style.height = v.height + 'px'; ed().style.top = v.offsetTop + 'px'; } }  // das Blatt sitzt über der Tastatur
if (window.visualViewport) { visualViewport.addEventListener('resize', hoehe); visualViewport.addEventListener('scroll', hoehe); }
function oeffnen(karteEl) {
    const pfad = karteEl.dataset.edit, wert = holen(person(), pfad);
    offen = { id, pfad, alt: String(wert === undefined ? '' : wert) };
    $('ad-ed-titel').textContent = karteEl.dataset.label;
    $('ad-ed-text').value = offen.alt;
    $('ad-ed-ok').textContent = t('speichern'); $('ad-ed-ab').textContent = t('abbrechen'); delete $('ad-ed-ab').dataset.sicher;
    ed().style.setProperty('--ra', getComputedStyle($('ad-inhalt')).getPropertyValue('--ra').trim() || 'var(--pri)');
    ed().hidden = false; hoehe(); history.pushState({ ed: 1 }, '');
}
function zu() { offen = null; ed().hidden = true; }
window.addEventListener('popstate', () => { if (offen) zu(); });
$('ad-ed-ab').addEventListener('click', () => {
    const b = $('ad-ed-ab');
    if ($('ad-ed-text').value !== offen.alt && !b.dataset.sicher) { b.dataset.sicher = '1'; b.textContent = t('verwerfen'); return; }
    history.back();
});
$('ad-ed-x').addEventListener('click', () => $('ad-ed-ab').click());
$('ad-ed-text').addEventListener('input', () => { const b = $('ad-ed-ab'); delete b.dataset.sicher; b.textContent = t('abbrechen'); });
$('ad-ed-ok').addEventListener('click', async () => {
    const { id: wer, pfad } = offen, roh = $('ad-ed-text').value, y = window.scrollY, wert = pfad === 'bild.lora' ? BP.ohneToken(roh) : roh, tokenWeg = wert !== roh.trim() && pfad === 'bild.lora';
    await M.aendern((d) => { setzen(M.finde(d, wer), pfad, wert); });
    history.back(); zu(); male(); window.scrollTo(0, y);
    const k = document.querySelector('[data-edit="' + pfad + '"]');
    if (k) { k.classList.add('ok'); k.insertAdjacentHTML('beforeend', '<em class="cp-ok">' + t(tokenWeg ? 'tokenWeg' : 'gesichert') + '</em>'); setTimeout(() => { k.classList.remove('ok'); const e = k.querySelector('.cp-ok'); if (e) e.remove(); }, tokenWeg ? 7000 : 2500); }
});

/* Modellwahl als Suchblatt: Text (OpenRouter), Bild (OpenRouter oder WaveSpeed) und der OpenRouter-Ersatz bei WaveSpeed */
function mblattOeffnen(ziel) {
    const c = person(), wer = c.id, darfOr = () => P.onlineAllowed() && !!P.getKey('openrouter');
    const sichern = (fn) => async () => { await M.aendern((d) => fn(M.finde(d, wer))); male(); };
    if (ziel === 'text') {
        const istK = P.isConfigRef(c.modell), ks = P.configs().filter((k) => k.provider && k.model);
        MB.oeffne({ titel: t('mTextModell'), art: 'text', vermittler: [['openrouter', 'OpenRouter'], ['config', t('mKonfig')]], vermittlerStart: istK ? 'config' : 'openrouter', aktuell: c.modell, aktuellVermittler: istK ? 'config' : 'openrouter', eigen: true,
            statisch: { config: ks.map((k) => 'config:' + k.id) }, anzeige: (v, m) => { const k = v === 'config' ? P.configRef(m) : null; return k ? P.configLabel(k) : null; },
            holen: () => P.models('openrouter'), darf: (v) => v !== 'config' && darfOr(), gewaehlt: (v, w) => sichern((x) => { x.modell = w; x.anbieterWahl = ''; })() });
    } else if (ziel === 'bild') {
        const ws = BP.anbieter(c) === 'wavespeed';
        MB.oeffne({ titel: t('mBildModell'), art: 'bild', vermittler: [['openrouter', 'OpenRouter'], ['wavespeed', 'WaveSpeed']], vermittlerStart: ws ? 'wavespeed' : 'openrouter',
            aktuell: ws ? String(c.bild.bildmodell || 'moss') : c.bild.modell, aktuellVermittler: ws ? 'wavespeed' : 'openrouter', eigen: true,
            statisch: { wavespeed: BP.BILDMODELLE }, holen: async () => (await P.imageModels('openrouter')).models, darf: (v) => v === 'openrouter' && darfOr(),
            gewaehlt: (v, w) => sichern((x) => { x.bild.anbieter = v; if (v === 'wavespeed') x.bild.bildmodell = w; else x.bild.modell = w; })() });
    } else if (ziel === 'ersatz') {
        MB.oeffne({ titel: t('bildErsatzKopf'), art: 'bild', vermittler: [['openrouter', 'OpenRouter']], aktuell: c.bild.modell, aktuellVermittler: 'openrouter', eigen: true,
            holen: async () => (await P.imageModels('openrouter')).models, darf: darfOr, gewaehlt: (v, w) => sichern((x) => { x.bild.modell = w; })() });
    }
}

let problem = '';      // letzte Meldung des Speichers (HeinzStore meldet Schreibfehler nur über diesen Weg)
HeinzStore.onProblem((p) => { problem = p.code + (p.message ? ': ' + p.message : ''); });
document.addEventListener('change', async (e) => {
    if (e.target.id !== 'ad-datei' || !e.target.files[0]) return;
    const s = S.lese(await e.target.files[0].text()), st = $('ad-sich-stand'), b = $('ad-einspielen');
    e.target.value = '';
    geladen = s;
    delete b.dataset.sicher; b.hidden = !s;
    if (!s) { st.textContent = t('sichFehler'); return; }
    st.textContent = t('sichInfo', { n: s.figur.name, n2: s.verlauf.length, am: s.am.slice(0, 10) }) + ' ' + t(S.istDa(M.lesen(), s) ? 'sichErsetzt' : 'sichNeu', { n: s.figur.name });
});

/* zweimal tippen, bevor etwas gelöscht wird */
function sicher(b, text) {
    if (b.dataset.sicher) return true;
    b.dataset.sicher = '1';
    if (b.classList.contains('cp-ak')) { b.classList.add('scharf'); b.querySelector('span').textContent = t('akSicher'); const w = $('ad-warn'); if (w) { w.textContent = text; w.hidden = false; } }
    else b.textContent = text;
    setTimeout(() => { if (b.isConnected) male(); }, 4000); return false;
}

document.querySelector('.cp').addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.edit) oeffnen(b);
    else if (b.dataset.alle) { const k = id + ':' + b.dataset.alle, y = window.scrollY; if (!aufgeklappt.delete(k)) aufgeklappt.add(k); male(); window.scrollTo(0, y); }
    else if (b.dataset.id) { id = b.dataset.id; history.replaceState(null, '', '#' + id); await M.aendern((d) => { d.aktiv = id; }); male(); }
    else if (b.dataset.reiter) { reiter = b.dataset.reiter; male(); }
    else if (b.id === 'ad-pin-ok') {
        if (M.pinStimmt(M.lesen(), $('ad-pin').value)) { entsperrt = true; pinMeldung = ''; } else pinMeldung = t('pinFalsch');
        male();
    }
    else if (b.id === 'ad-pin-setzen') {
        const p = $('ad-pin-neu').value;
        if (!M.pinGueltig(p)) { pinMeldung = t('pinUngueltig'); return male(); }
        const n = M.pinNeu(p); await M.aendern((d) => { d.archivPin = n; }); pinMeldung = t('pinGesetzt'); male();
    }
    else if (b.id === 'ad-pin-weg') { if (!sicher(b, t('pinEntfernenSicher'))) return; await M.aendern((d) => { delete d.archivPin; }); pinMeldung = t('pinWeg'); male(); }
    else if (b.id === 'ad-archiv' || b.id === 'ad-zurueck') { archivSicht = b.id === 'ad-archiv'; entsperrt = false; pinMeldung = ''; waehle(''); reiter = 'tPers'; history.replaceState(null, '', location.pathname); male(); }
    else if (b.id === 'ad-ablegen') {
        const wer = id, hinein = !person().archiv;
        // beim Archivieren verlässt die Person den Chat; zurück kommt sie nur über „Im Chat zeigen“
        await M.aendern((d) => { const c = M.finde(d, wer); c.archiv = hinein; if (hinein) c.imChat = false; });
        if (!hinein) archivSicht = false;
        waehle(hinein ? '' : wer); history.replaceState(null, '', location.pathname); male(); window.scrollTo(0, 0);
    }
    else if (b.dataset.mblatt) mblattOeffnen(b.dataset.mblatt);
    else if (b.id === 'ad-std-setzen') { const c = person(); await M.aendern((d) => { d.standard = { modell: c.modell, zdr: c.zdr !== false }; if (c.bild && c.bild.modell) d.standard.bild = { anbieter: c.bild.anbieter || 'openrouter', bildmodell: c.bild.bildmodell || 'moss', modell: c.bild.modell }; }); male(); }
    else if (b.id === 'ad-std-weg') { await M.aendern((d) => { delete d.standard; }); male(); }
    else if (b.id === 'ad-neu') {
        // gegen versehentliches Antippen: erst „Sicher?“, erst der zweite Tipp legt die Person an
        const nm = b.querySelector('.nm');
        if (!b.classList.contains('scharf')) { b.classList.add('scharf'); nm.textContent = t('akSicher'); neuTimer = setTimeout(() => { b.classList.remove('scharf'); nm.textContent = t('neu'); }, 4000); return; }
        clearTimeout(neuTimer);
        const c = M.neu('figur', 'Companion'); await M.aendern((d) => { M.standardAnwenden(d, c); d.liste.push(c); d.aktiv = c.id; }); id = c.id; reiter = 'tPers'; history.replaceState(null, '', '#' + id); male();
    }
    else if (b.id === 'ad-smart') { await Heinz.copy(V.ANWEISUNG_SMART); b.textContent = t('einfKopiert'); }
    else if (b.id === 'ad-anweisung') { await Heinz.copy(V.ANWEISUNG); b.textContent = t('einfKopiert'); }
    else if (b.id === 'ad-ausgeben-kurz') { const s = V.ausgeben(person(), true); await Heinz.copy(s); b.textContent = t('ausKopiert', { n: s.length }); }
    else if (b.id === 'ad-ausgeben') { const s = V.ausgeben(person()); await Heinz.copy(s); b.textContent = t('ausKopiert', { n: s.length }); }
    else if (b.id === 'ad-sichern') {
        const c = person(), r = S.sichern(c, M.verlauf(c.id));
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([r.text], { type: 'application/json' })); a.download = S.dateiname(c.name);
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        $('ad-sich-stand').textContent = t('sichGespeichert', { n: r.nachrichten, b: r.ohneBilder });
    }
    else if (b.id === 'ad-tausch-geben') {
        try { const inh = await AX.packen(); await A.bereitstellen(AX.ID, inh); tauschMeldung = t('tauschDa', { n: inh.figuren.length }); } catch (e) { tauschMeldung = tauschFehler(e); }
        male();
    }
    else if (b.id === 'ad-tausch-holen') {
        tauschListe = []; tauschQuelle = ''; tauschMeldung = '';
        try {
            const p = await A.hole(A.fremdesFach(await A.geraet()), AX.ID);
            if (!p) tauschMeldung = t('tauschNichts');
            else { A.markiereGesehen(AX.ID, p.datum); tauschListe = AX.lesen(p.inhalt); tauschQuelle = t('tauschQuelle', { g: t('tauschG_' + p.geraet), d: p.datum.slice(0, 16).replace('T', ' ') }); if (!tauschListe.length) tauschMeldung = t('tauschFormat'); }
        } catch (e) { tauschMeldung = tauschFehler(e); }
        male();
    }
    else if (b.dataset.tauschEin !== undefined) {
        const s = tauschListe[+b.dataset.tauschEin];
        if (!s) return;
        if (S.istDa(M.lesen(), s) && !sicher(b, t('tauschSicher', { n: s.figur.name }))) return;
        tauschListe = tauschListe.filter((x) => x !== s);
        await M.aendern((d) => { S.einsetzen(d, s); });
        await M.verlaufSetzen(s.figur.id, s.verlauf);
        id = s.figur.id; history.replaceState(null, '', '#' + id); male(); $('ad-stand').textContent = t('sichFertig');
    }
    else if (b.id === 'ad-einspielen') {
        if (!geladen) return;
        if (S.istDa(M.lesen(), geladen) && !sicher(b, t('sichSicher', { n: geladen.figur.name }))) return;
        const s = geladen; geladen = null;
        await M.aendern((d) => { S.einsetzen(d, s); });
        await M.verlaufSetzen(s.figur.id, s.verlauf);
        id = s.figur.id; history.replaceState(null, '', '#' + id); male(); $('ad-stand').textContent = t('sichFertig');
    }
    else if (b.id === 'ad-modell-los') await modellAusfuellen();
    else if (b.id === 'ad-modell-halt') { if (modellLauf) modellLauf.abort(); }
    else if (b.id === 'ad-ablage') {
        try { $('ad-json').value = await navigator.clipboard.readText(); neuerText(); }
        catch (er) { $('ad-einf-stand').textContent = t('einfKeinZugriff'); }
    }
    else if (b.id === 'ad-uebernehmen') {
        const sich = S.lese($('ad-json').value);       // eine eingefügte Sicherung der Person (Rückfall, wenn die Dateiwahl am Gerät nicht klappt)
        if (sich) { geladen = sich; $('ad-einspielen').hidden = false; delete $('ad-einspielen').dataset.sicher; $('ad-sich-stand').textContent = t('sichInfo', { n: sich.figur.name, n2: sich.verlauf.length, am: sich.am.slice(0, 10) }) + ' ' + t(S.istDa(M.lesen(), sich) ? 'sichErsetzt' : 'sichNeu', { n: sich.figur.name }); return; }
        const j = V.lese($('ad-json').value);
        if (!j) { $('ad-einf-stand').textContent = t('einfFehler'); return; }
        if (!b.dataset.sicher) { b.dataset.sicher = '1'; b.textContent = t('einfSicher', { n: person().name }); return; }
        await M.aendern((d) => { V.uebernehmen(M.finde(d, id), j); }); male(); $('ad-stand').textContent = t('einfFertig');
        if (j.unvollstaendig) $('ad-einf-stand').textContent = t('einfTeil');
    }
    else if (b.id === 'ad-temp-std') { await M.aendern((d) => { M.finde(d, id).temperatur = ''; }); male(); }
    else if (b.id === 'ad-vergessen') {
        if (!sicher(b, t('vergessenSicher', { n: person().name }))) return;
        await M.vergessen(id); male(); $('ad-stand').textContent = t('vergessenFertig');
    }
    else if (b.id === 'ad-loeschen') {
        if (!sicher(b, t('wegPersonSicher', { n: person().name }))) return;
        await M.verlaufLoeschen(id);
        await M.aendern((d) => { d.liste = d.liste.filter((x) => x.id !== id); });
        waehle(''); history.replaceState(null, '', location.pathname); male();
    } else if (b.dataset.neu === 'regler') {
        const name = $('ad-regler-name').value.trim();
        if (!name) { $('ad-regler-name').focus(); return; }
        await M.aendern((d) => { M.finde(d, id).regler.push({ gruppe: 'eigen', name, stufe: 3, saetze: ['', '', '', '', ''] }); }); male();
    } else if (b.dataset.neu) { await M.aendern((d) => { holen(M.finde(d, id), b.dataset.neu).push(NEU[b.dataset.neu]()); }); male(); }
    else if (b.id === 'ad-treffer-weg') {
        if (!sicher(b, t('sicher'))) return;
        await M.aendern((d) => { const g = M.finde(d, id).gedaechtnis; g.chronik = (g.chronik || []).filter((m) => !passt(m)); g.eintraege = g.eintraege.filter((m) => !passt(m)); }); male();
    } else if (b.dataset.weg) {
        if (!sicher(b, t('sicher'))) return;
        await M.aendern((d) => { holen(M.finde(d, id), b.dataset.weg).splice(Number(b.dataset.i), 1); }); male();
    }
});
// neuer Text im Einfügefeld: alte Meldung und angefangene Bestätigung zurücksetzen
function neuerText() { const b = $('ad-uebernehmen'); delete b.dataset.sicher; b.textContent = t('einfOk'); $('ad-einf-stand').textContent = $('ad-json').value ? t('einfZeichen', { n: $('ad-json').value.length }) : ''; }
$('ad-inhalt').addEventListener('input', (e) => {
    if (e.target.id !== 'ad-suche') return;
    suche = e.target.value.trim(); const pos = e.target.selectionStart; male();
    const neu = $('ad-suche'); if (neu) { neu.focus(); neu.setSelectionRange(pos, pos); }
});
/* Auswahllisten melden sich je nach Gerät mit „input“ oder erst mit „change“ (am Handy kam bei Auswahllisten kein „input“ an, der Wert wurde nie gespeichert): Listen hören auf „change“, alles andere auf „input“. */
const speichern = async (e) => {
    const el = e.target, pfad = el.dataset.pfad;
    if (el.id === 'ad-json') return neuerText();
    if (el.id === 'ad-beschr') return;
    if (el.id === 'ad-weg') { await M.aendern((d) => { d.modellWeg = el.value === 'lokal' ? 'lokal' : 'cloud'; }); $('ad-lokalmodell').hidden = el.value !== 'lokal'; $('ad-cloudmodell').hidden = el.value === 'lokal'; $('ad-modell-stand').textContent = ''; if (el.value === 'lokal') lokalModelle(); return; }
    if (el.id === 'ad-lokalmodell') { await M.aendern((d) => { d.lokalModell = el.value; }); return; }
    if (!pfad) return;
    const wert = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value;
    if (pfad === 'imChat' && wert && M.belegt(M.lesen()) >= M.MAX_IM_CHAT) { el.checked = false; $('ad-voll').textContent = t('imChatVoll'); return; }
    let fehler = '';
    try { await M.aendern((d) => { setzen(M.finde(d, id), pfad, wert); }); } catch (er) { fehler = er && er.message ? er.message : String(er); }
    // gespeichert? Sonst nicht still auf den alten Wert zurückspringen, sondern den Grund zeigen
    if (!fehler) { await M.neuLesen(); if (String(holen(person(), pfad)) !== String(wert)) fehler = problem || 'Der Speicher des Browsers hat den Wert nicht behalten'; }
    if (fehler) { console.warn('Companion: Speichern fehlgeschlagen', pfad, fehler); male(); $('ad-stand').textContent = t('speicherFehler', { e: fehler }); return; }
    if (/^gedaechtnis\.eintraege\.\d+\.art$/.test(pfad)) return male();
    if (pfad === 'bild.anbieter') return male();
    if (pfad === 'imChat') { $('ad-voll').textContent = t('imChatH', { n: M.belegt(M.lesen()) }); leiste(); return; }
    if (pfad === 'temperatur') { el.closest('.slidercard').querySelector('output').textContent = tempText(wert); return; }
    if (el.type === 'range') {      // nur die Karte nachziehen, der Regler bleibt unter dem Finger
        kartePflegen(Number(pfad.split('.')[1]), wert);
        xySync(person());
    }
};
for (const feldId of ['ad-inhalt', 'ad-steuer']) {
    $(feldId).addEventListener('input', (e) => { if (e.target.tagName !== 'SELECT') speichern(e); });
    $(feldId).addEventListener('change', (e) => { if (e.target.tagName === 'SELECT') speichern(e); });
}
Heinz.onLang(male);
// aus dem Zurück-Speicher des Browsers: neu lesen, damit der Schalter „Archiv verbergen“ gilt
window.addEventListener('pageshow', (e) => { if (e.persisted) { start(); male(); } });
male();

$('ad-inhalt').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'ad-pin') $('ad-pin-ok').click(); });
