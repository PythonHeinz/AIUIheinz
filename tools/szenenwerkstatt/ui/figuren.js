/* tools/szenenwerkstatt/ui/figuren.js – Einstieg: Figurenliste, Figurenblatt und Modelle. Die Ansicht steht in der Adresse
 * (#stuecke, #stueck/<id>, #figuren, #modelle, #figur/<id>/<reiter>), damit die Zurück-Geste zur Liste führt. Texte sind Lesekarten: Wischen scrollt, Antippen öffnet das Blatt. */
import { t } from './i18n.js';
import * as M from '../mod/daten.js';
import * as V from '../mod/vorlage.js';
import * as S from '../mod/szenenvorlage.js';
import * as K from '../mod/stueckvorlage.js';
import * as Lo from '../mod/lokal.js';
import { merkeWeg } from '../mod/folgen.js';
import * as Z from './szenen.js';
import { hilfe } from './hilfe.js';
import * as Gr from './gruppen.js';
import { baueXYPad } from '../../../lib/shared/xypad.js';
import * as Es from './einstellungen.js';
import * as Mo from './modelle.js';
import * as Bl from './blaetter.js';
import { gruppenName } from '../mod/gruppen.js';
import { HeinzStore } from '../../../lib/store.js';
import { HeinzProviders as P } from '../../../lib/providers.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => Heinz.esc(String(s === undefined || s === null ? '' : s));
const REITER = ['tFigur', 'tWissen', 'tLeute', 'tRegler', 'tModell'];
const NEU = { wissen: () => ({ titel: '', text: '', immer: true }), personen: () => ({ name: '', rolle: '', notiz: '' }) };
const G_IDS = (id) => !!id && id !== '@ohne';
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
    return '<button type="button" class="sz-lese" data-edit="' + pfad + '" data-label="' + esc(label) + '">' + kopf(label, hilfe) + '<span class="pv' + (v ? '' : ' leer') + '">' + esc(v || t('leerFeld')) + '</span><svg class="i sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg></button>';
}
const schalter = (o, pfad, label) => '<div class="sz-schalter"><span>' + label + '</span><label class="sw"><input type="checkbox" aria-label="' + esc(label) + '" data-pfad="' + pfad + '"' + (holen(o, pfad) ? ' checked' : '') + '><i></i></label></div>';
const karte = (inhalt, liste, i) => '<div class="sz-karte">' + inhalt + '<button class="pill sz-klein" type="button" data-weg="' + liste + '" data-i="' + i + '">' + t('weg') + '</button></div>';
const plus = (liste, label) => '<button class="pill sz-plus" type="button" data-neu="' + liste + '"><svg class="i"><use href="/lib/icons.svg#i-plus"/></svg>' + label + '</button>';

function stufen(f, r, i) {
    const offen = aufgeklappt.has(f.id + ':' + i), n = r.stufe - 1;
    const stufe = (s, k) => lese(f, 'regler.' + i + '.saetze.' + k, t('stufe', { n: k + 1 })).replace('class="sz-lese"', 'class="sz-lese' + (k === n ? ' an' : '') + '"');
    return (offen ? r.saetze.map(stufe).join('') : lese(f, 'regler.' + i + '.saetze.' + n, t('satz'))) +
        '<button class="pill sz-klein" type="button" data-alle="' + i + '" aria-expanded="' + offen + '">' + t(offen ? 'stufenZu' : 'stufenAlle') + '</button>';
}
/* Figur als Text (JSON), wie im Companion: Anweisung kopieren, Antwort einfügen, Figur kopieren. */
const EINMAL = { de: '\n\nWICHTIG: Der Nutzer beschreibt gleich in einer Nachricht, was er will. Antworte darauf sofort mit genau einem JSON-Codeblock im Format oben. Keine Rückfragen, keine Begrüßung, kein Text davor oder danach.', en: '\n\nIMPORTANT: The user describes what they want in one message. Answer right away with exactly one JSON code block in the format above. No questions, no greeting, no text before or after.' };
const modellBlock = () => '<div class="sz-modellblock"><h3 class="caps">' + t('mitModell') + '</h3><small class="help">' + t('mitModellH') + '</small>' + wegWahl() + '<textarea id="sz-beschr" class="sz-auto" rows="3" placeholder="' + esc(t('beschrPlatz')) + '"></textarea>' +
    '<div class="sz-reihe"><button class="pill sz-klein sz-ok" type="button" id="sz-modell-los">' + t('mitModellKnopf') + '</button><button class="pill sz-klein" type="button" id="sz-modell-halt" hidden>' + t('abbrechen') + '</button></div><small class="help" id="sz-modell-stand" role="status"></small></div><hr class="sz-trenn"><h3 class="caps">' + t('perKopie') + '</h3>';
const wegWahl = () => { const e = M.lesen().einstellungen; if (e.weg === 'lokal') setTimeout(lokalModelle, 0); return '<div class="sz-reihe sz-weg"><select id="sz-weg" aria-label="' + esc(t('wegWahl')) + '"><option value="cloud"' + (e.weg === 'lokal' ? '' : ' selected') + '>' + t('wegCloud') + '</option><option value="lokal"' + (e.weg === 'lokal' ? ' selected' : '') + '>' + t('wegLokal') + '</option></select><select id="sz-lokalmodell" aria-label="' + esc(t('wegLokalModell')) + '"' + (e.weg === 'lokal' ? '' : ' hidden') + '><option value="' + esc(e.lokalModell || '') + '">' + esc(e.lokalModell || t('wegLaden')) + '</option></select></div>' + (e.weg === 'lokal' ? '' : '<small class="help" id="sz-cloudmodell">' + t('cloudModell', { m: esc(M.teileModell(M.modellVon(M.lesen(), 'erzaehler')).model || t('wegKein')) }) + '</small>'); };
/* Modelle der lokalen Engine holen und in die Auswahl setzen; Fehler stehen im Status */
async function lokalModelle() {
    const sel = $('sz-lokalmodell'), stand = $('sz-modell-stand'); if (!sel) return;
    try {
        const liste = await P.models('litert'), aktuell = M.lesen().einstellungen.lokalModell || '';
        if (!liste.length) { stand.textContent = t('lokalLeer'); return; }
        sel.innerHTML = liste.map((m) => '<option value="' + esc(m) + '"' + (m === aktuell ? ' selected' : '') + '>' + esc(m) + '</option>').join('');
        if (!liste.includes(aktuell)) await M.aendern((d) => { d.einstellungen.lokalModell = liste[0]; });
    } catch (e) { stand.textContent = t('f_lokal'); }
}
let modellLauf = null;
async function modellAusfuellen() {
    const wunsch = $('sz-beschr').value.trim(), stand = $('sz-modell-stand'), los = $('sz-modell-los'), halt = $('sz-modell-halt'), o = ort(), d = M.lesen(), lang = Heinz.lang === 'de' ? 'de' : 'en';
    if (!wunsch) { stand.textContent = t('beschrFehlt'); return; }
    const lokal = d.einstellungen.weg === 'lokal', anw = o.seite === 'szene' ? S.anweisung(d, ziel(d), lang) : o.seite === 'stuecke' ? K.anweisung(d, lang) : V.ANWEISUNG[lang] || V.ANWEISUNG.en;
    const figur = o.seite !== 'szene' && o.seite !== 'stuecke';
    modellLauf = new AbortController(); los.disabled = true; halt.hidden = false; stand.textContent = t('mitModellLaeuft');
    const zeigen = (text) => { $('sz-json').value = text; neuerText(); };
    try {
        if (!lokal) {
            const text = await Gr.anModell([{ role: 'system', content: anw + EINMAL[lang] }, { role: 'user', content: wunsch }], modellLauf.signal);
            zeigen(text.trim()); stand.textContent = t(V.json(text) ? 'mitModellFertig' : 'mitModellKaputt');
        } else {
            const model = d.einstellungen.lokalModell; if (!model) throw Object.assign(new Error('modell'), { art: 'modell' });
            const frage = async (messages) => { let text = ''; await P.chat('litert', { model, messages, signal: modellLauf.signal, options: { temperature: 0.6 }, onDelta: (x) => { text += x; } }); return text; };
            if (!figur) {
                const text = await frage([{ role: 'system', content: anw + EINMAL[lang] }, { role: 'user', content: wunsch }]);
                zeigen(text.trim()); stand.textContent = t(V.json(text) ? 'mitModellFertig' : 'mitModellKaputt');
            } else {
                const gesamt = {}, fehlt = [];
                for (let i = 0; i < Lo.SCHRITT_ANZAHL; i++) {
                    stand.textContent = t('lokalSchritt', { i: i + 1, n: Lo.SCHRITT_ANZAHL });
                    const text = await frage(Lo.schritt(i, wunsch, lang, gesamt));
                    if (Lo.einfuegen(i, text, gesamt)) zeigen(JSON.stringify(gesamt, null, 1)); else fehlt.push(i + 1);
                }
                stand.textContent = fehlt.length ? t('lokalTeil', { s: fehlt.join(', ') }) : t('mitModellFertig');
            }
        }
        $('sz-json').scrollIntoView({ block: 'nearest' });
    } catch (e) { stand.textContent = e.name === 'AbortError' ? t('mitModellAbbruch') : e.art ? Gr.fehlerText(e) : t('f_lokal'); }
    modellLauf = null; los.disabled = false; halt.hidden = true;
}
const alsText = (modus) => modellBlock() + '<small class="help">' + t(modus === 'stueck' ? 'stueckKiH' : modus ? 'aussenH' : 'einfH') + '</small><div class="sz-reihe"><button class="pill sz-klein" type="button" id="sz-anweisung">' + t('einfKopie') + '</button>' + (modus ? '' : ' <button class="pill sz-klein" type="button" id="sz-ausgeben">' + t('ausKopie') + '</button>') + '</div>' +
    '<textarea class="inp sz-json" rows="3" id="sz-json" aria-label="' + t('einfFeld') + '" placeholder="' + t('einfFeld') + '"></textarea><div class="sz-reihe"><button class="pill sz-klein" type="button" id="sz-ablage">' + t('einfAblage') + '</button> <button class="pill sz-klein sz-ok" type="button" id="sz-uebernehmen">' + t('einfOk') + '</button></div><small class="help" id="sz-einf-stand"></small>';
const jsonKnopf = () => '<button class="pill sz-klein sz-jsonknopf" type="button" id="sz-jsonauf"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4H5v16h3M16 4h3v16h-3"/></svg> ' + t('jsonT') + '</button>';
// neuer Text im Einfügefeld: alte Meldung und angefangene Bestätigung zurücksetzen
function neuerText() { const b = $('sz-uebernehmen'); delete b.dataset.sicher; if (b.textContent !== t('einfOk')) b.textContent = t('einfOk'); $('sz-einf-stand').textContent = $('sz-json').value ? t('einfZeichen', { n: $('sz-json').value.length }) : ''; }
const kopieren = async (b, text, meldung) => { try { await Heinz.copy(text); b.textContent = meldung; } catch (e) { $('sz-einf-stand').textContent = t('einfKeinZugriff'); } };
/* Figurenblatt: in welchen Stücken die Figur mitspielt; Liste: Filter nach Stück. */
const stueckNamen = (d, figId) => d.stuecke.filter((s) => s.besetzung.includes(figId)).map((s) => s.name).join(' · ');
/* nur die eigenen Stücke als Marken; die übrigen kommen über die Auswahl mit Suchfeld dazu */
const stueckMarken = (d, f) => {
    if (!d.stuecke.length) return '<small class="help">' + t('stueckFehlt') + '</small>';
    return d.stuecke.filter((s) => s.besetzung.includes(f.id)).map((s) => '<span class="sz-rolle" data-stueckrolle="' + esc(s.id) + '"><a href="#stueck/' + esc(s.id) + '">' + esc(s.name) + '</a></span>').join('') +
        (d.stuecke.some((s) => !s.besetzung.includes(f.id)) ? '<button class="sz-rolle sz-pluschip" type="button" id="sz-zu-stueck" aria-label="' + esc(t('zuStueck')) + '" title="' + esc(t('zuStueck')) + '">+</button>' : '');
};
const stueck = (d, id) => d.stuecke.find((s) => s.id === id);
/* XY-Pad über den Reglern: frech (waagerecht) und eigensinnig (senkrecht), fünf Stufen je Achse (lib/shared/xypad.js). Die Regler darunter bleiben die Wahrheit. */
const xyIndex = (f) => { const x = f.regler.findIndex((r) => r.key === 'frech'), y = f.regler.findIndex((r) => r.key === 'eigen'); return x >= 0 && y >= 0 ? { x, y } : null; };
const stufeZuPad = (s) => (s - 1) / 4, padZuStufe = (v) => Math.round(v * 4) + 1;
let xy = null;
function kartePflegen(i, f) {      // Zahl, Regler und Lesekarten einer Reglerkarte nach einer Änderung von außen auf den Stand der Figur bringen
    const k = document.querySelector('[data-pfad="regler.' + i + '.stufe"]');
    if (!k) return;
    const karte = k.closest('.slidercard'), n = f.regler[i].stufe;
    k.value = n; karte.querySelector('output').textContent = t('stufe', { n });
    while (karte.lastElementChild && !karte.lastElementChild.classList.contains('sz-regler')) karte.lastElementChild.remove();
    karte.insertAdjacentHTML('beforeend', stufen(f, f.regler[i], i));
}
function xyBauen(f) {
    xy = null;
    const ix = xyIndex(f), host = $('sz-xy');
    if (!ix || !host) return;
    const id = f.id, zeige = (a, b) => [[ix.x, a], [ix.y, b]].forEach(([i, s]) => {
        const r = document.querySelector('[data-pfad="regler.' + i + '.stufe"]');
        if (r) { r.value = s; r.closest('.slidercard').querySelector('output').textContent = t('stufe', { n: s }); }
    });
    xy = { ix, pad: baueXYPad({
        x: stufeZuPad(f.regler[ix.x].stufe), y: stufeZuPad(f.regler[ix.y].stufe), snap: 5, ariaLabel: t('xyAria'),
        labels: { left: t('xyL'), right: t('xyR'), top: t('xyT'), bottom: t('xyB') },
        onTick: () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* ohne Haptik */ } },
        onInput: (p) => zeige(padZuStufe(p.x), padZuStufe(p.y)),
        onChange: async (p) => {
            const sx = padZuStufe(p.x), sy = padZuStufe(p.y);
            if (!await schreiben((d) => { const g = M.finde(d, id); g.regler[ix.x].stufe = sx; g.regler[ix.y].stufe = sy; })) return;
            const g = M.finde(M.lesen(), id);
            kartePflegen(ix.x, g); kartePflegen(ix.y, g);
        }
    }) };
    host.appendChild(xy.pad.el);
}
function xySync(f) { if (xy) xy.pad.set(stufeZuPad(f.regler[xy.ix.x].stufe), stufeZuPad(f.regler[xy.ix.y].stufe)); }
const BLATT = {
    tFigur: (d, f) => '<div class="sz-paar">' + lese(f, 'name', t('name')) + lese(f, 'unterzeile', t('unterzeile'), t('unterzeileH')) + '</div>' + Gr.blattFeld(d, f) + '<h3 class="caps">' + t('tStuecke') + '</h3><div class="sz-stueckchips">' + stueckMarken(d, f) + '</div><div class="sz-jsonzeile">' + jsonKnopf() + '</div>' +
        [['abWer', ['kern', 'vorgeschichte', 'wesen']], ['abSpricht', ['sprechweise', 'beispiele']], ['abLeit', ['grenzen', 'regeln', 'tabus', 'ziel', 'geheimnis']]].map(([titel, keys]) => '<h3 class="caps sz-abschnitt">' + t(titel) + '</h3>' +
            keys.filter((k) => M.FELDER.includes(k)).map((k) => '<div class="sz-fk sz-fk-' + k + '">' + lese(f, 'felder.' + k, t(k), t(k + 'H')) + '</div>').join('')).join('') +
        '',
    tWissen: (d, f) => '<small class="help">' + t('wissenH') + '</small>' + f.wissen.map((w, i) => karte(lese(f, 'wissen.' + i + '.titel', t('titel')) + lese(f, 'wissen.' + i + '.text', t('text')) + schalter(f, 'wissen.' + i + '.immer', t('immer')), 'wissen', i)).join('') + plus('wissen', t('wissenNeu')),
    tLeute: (d, f) => '<small class="help">' + t('leuteH') + '</small>' + f.personen.map((p, i) => karte(lese(f, 'personen.' + i + '.name', t('name')) + lese(f, 'personen.' + i + '.rolle', t('rolle')) + lese(f, 'personen.' + i + '.notiz', t('notiz')), 'personen', i)).join('') + plus('personen', t('leuteNeu')),
    tRegler: (d, f) => '<small class="help">' + t('satzH') + '</small>' + (xyIndex(f) ? '<div id="sz-xy"></div>' : '') + f.regler.map((r, i) => '<div class="slidercard"><div class="sc-top"><b>' + t('r_' + r.key) + '</b><output>' + t('stufe', { n: r.stufe }) + '</output></div>' +
        '<div class="sz-regler"><input type="range" min="1" max="5" step="1" value="' + r.stufe + '" aria-label="' + t('r_' + r.key) + '" data-pfad="regler.' + i + '.stufe"></div>' + stufen(f, r, i) + '</div>').join(''),
    tModell: (d, f) => '<section class="sz-mkarte"><div class="sz-mkopf"><h3>' + t('figModell') + '</h3></div><p class="help">' + t('figModellH', { m: esc(d.einstellungen.modell || t('keines')) }) + '</p>' + Mo.feld(f, 'modell', t('figModell'), t('wieModell')) + (f.modell ? '<button class="pill sz-klein sz-reset" type="button" id="sz-modell-reset">' + t('modellReset') + '</button>' : '') + Mo.temperatur(f, 'temperatur', t('wieStandard'), true) + '</section>'
};

const rueck = (href, name) => '<a class="sz-kik sz-zurueck" href="' + href + '" aria-label="' + esc(name) + '" title="' + esc(name) + '"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a>';
const ikon = (pfad) => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + pfad + '</svg>';
const aktionen = () => '<button class="sz-kik" type="button" id="sz-doppeln" aria-label="' + esc(t('doppeln')) + '" title="' + esc(t('doppeln')) + '">' + ikon('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>') + '</button><button class="sz-kik sz-kik-rot" type="button" id="sz-loeschen" aria-label="' + esc(t('wegFigur')) + '" title="' + esc(t('wegFigur')) + '">' + ikon('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>') + '</button>';
function liste(d) {
    const wahl = d.einstellungen.stueck;
    if (Gr.kontrolle(d)) return Gr.kontrolle(d);
    const figuren = Gr.filtern(d, d.figuren).filter((f) => !wahl || (wahl === M.OHNE_STUECK ? !d.stuecke.some((s) => s.besetzung.includes(f.id)) : stueck(d, wahl).besetzung.includes(f.id)));
    const filter = d.stuecke.length ? '<select class="sel sz-stueck" id="sz-filter" aria-label="' + t('stueck') + '"><option value="">' + t('alle') + '</option><option value="' + M.OHNE_STUECK + '"' + (wahl === M.OHNE_STUECK ? ' selected' : '') + '>' + t('ohneStueck') + '</option>' + d.stuecke.map((s) => '<option value="' + esc(s.id) + '"' + (s.id === wahl ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select>' : '';
    const neu = '<button class="sz-neu" type="button" id="sz-neu" aria-label="' + t('neu') + '" title="' + t('neu') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M19 7v6M16 10h6"/></svg></button>';
    return (d.figuren.length ? Gr.kopf(d, neu, filter) : '<div class="sz-oben">' + filter + neu + '</div>') + (figuren.length ? figuren.map((f) => {
        const in_ = stueckNamen(d, f.id);
        return '<a class="sz-figur"' + (Gr.verborgen(f) ? ' hidden' : '') + ' data-suche="' + esc(Gr.sucheText(f)) + '" href="#figur/' + esc(f.id) + '" style="--mc:' + M.farbe(d, f.id) + '"><span class="sz-kappe">' + esc((f.name || '?').trim().charAt(0).toUpperCase() || '?') + '</span><span class="tx"><b>' + esc(f.name) + '</b>' + (in_ && !String(f.unterzeile || '').toLowerCase().includes(in_.toLowerCase()) ? '<em class="sz-heimat">' + esc(in_) + '</em>' : '') + '<small>' + esc(f.unterzeile || f.felder.kern || t('ohneKern')) + '</small></span><svg class="i sm"><use href="/lib/icons.svg#i-chev-r"/></svg></a>';
    }).join('') : '<p class="help">' + t(d.figuren.length && (d.einstellungen.gruppe || d.einstellungen.geschlecht) ? 'leerGruppe' : wahl ? 'leerStueck' : 'leer') + '</p>');
}
function male() {
    const o = ort(), d = M.lesen();
    $('sz-haupt').classList.remove('sz-register');
    if (o.seite === 'figur') {
        const f = M.finde(d, o.id);
        $('sz-inhalt').style.setProperty('--mc', M.farbe(d, f.id));
        $('sz-haupt').innerHTML = rueck('#figuren', t('zurueck')) + '<b class="sz-wer sz-kopftitel" style="color:' + M.farbe(d, f.id) + '">' + esc(f.name) + '</b>' + aktionen();
        $('sz-inhalt').innerHTML = '<div class="sz-reiter sz-reiter-fig" style="--mc:' + M.farbe(d, f.id) + '" role="tablist">' + REITER.map((r) => '<button type="button" role="tab" aria-selected="' + (r === o.reiter) + '" class="' + (r === o.reiter ? 'an' : '') + '" data-reiter="' + r + '">' + t(r) + '</button>').join('') + '</div>' + BLATT[o.reiter](d, f);
        xy = null; if (o.reiter === 'tRegler') xyBauen(f);
    } else if (o.seite === 'szene' || o.seite === 'dialog') {
        const s = ziel(d), dia = o.seite === 'dialog';
        const kik = (pfad) => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + pfad + '</svg>';
        $('sz-haupt').innerHTML = '<a class="sz-kik sz-zurueck" href="#stueck/' + esc(s.stueck) + '" aria-label="' + esc(stueck(d, s.stueck).name) + '" title="' + esc(stueck(d, s.stueck).name) + '">' + kik('<path d="M15 5l-7 7 7 7"/>') + '</a><b class="sz-kopftitel">' + esc(Z.titel(d, s)) + '</b>' +
            (dia ? '<a class="sz-kik" href="#szene/' + esc(s.id) + '" aria-label="' + t('vorbereiten') + '" title="' + t('vorbereiten') + '">' + kik('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>') + '</a>' + (s.beitraege.length ? '<button class="sz-kik" type="button" id="sz-export" aria-label="' + t('exportK') + '" title="' + t('exportK') + '">' + kik('<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>') + '</button>' : '') : '');
        $('sz-inhalt').innerHTML = dia ? Z.dialog(d, s) : Z.vorbereiten(d, s);
        const wz = document.querySelector('.sz-weg'); if (wz) wz.scrollLeft = wz.scrollWidth;      // aktueller Stein im Blick
    } else if (o.seite === 'hilfe') {
        $('sz-haupt').innerHTML = rueck('#einstellungen', t('tEinstellungen')) + '<b class="sz-wer sz-kopftitel">' + t('hilfeT') + '</b>';
        $('sz-inhalt').innerHTML = hilfe(Heinz.lang === 'de' ? 'de' : 'en');
    } else if (o.seite === 'stueck') {
        $('sz-haupt').innerHTML = rueck('#stuecke', t('tStuecke')) + '<b class="sz-wer sz-kopftitel">' + esc(stueck(d, o.id).name) + '</b>' + Bl.menueKnopf();
        $('sz-inhalt').innerHTML = Z.stueckSeite(d, stueck(d, o.id));
    } else {
        $('sz-haupt').classList.add('sz-register');
        $('sz-haupt').innerHTML = [['stuecke', 'tStuecke'], ['figuren', 'tFiguren'], ['modelle', 'tModelle'], ['einstellungen', 'tEinstellungen']].map(([s, k]) => '<button type="button" role="tab" aria-selected="' + (s === o.seite) + '" class="' + (s === o.seite ? 'an' : '') + '" data-seite="' + s + '">' + t(k) + '</button>').join('');
        $('sz-inhalt').innerHTML = o.seite === 'modelle' ? Mo.seite(d, bereit()) : o.seite === 'einstellungen' ? Es.seite(d) : o.seite === 'figuren' ? liste(d) : Z.stuecke(d);
    }
    if (['stuecke', 'figuren', 'modelle', 'einstellungen'].includes(o.seite)) $('sz-inhalt').dataset.reg = o.seite; else delete $('sz-inhalt').dataset.reg;
    const an = document.querySelector('.sz-chipleiste .an'); if (an) { const l = an.parentElement; l.scrollLeft = Math.max(0, an.offsetLeft - l.clientWidth / 2 + an.offsetWidth / 2); }
    document.documentElement.style.setProperty('--sz-kopf', (56 + $('sz-haupt').offsetHeight) + 'px');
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
const EINZEILIG = /(^|\.)(titel|ort|zeit|name|unterzeile|@gruppe)$|^@gruppe$/;
function oeffnen(pfad, label) {
    if (pfad === '@neu' || pfad === '@name') { Bl.name(pfad === '@neu' ? '' : ort().id); return; }
    const d = M.lesen();
    const wert = pfad === '@regie' ? Z.regieEntwurf() : pfad === '@gruppe' ? gruppenName(d, d.einstellungen.gruppe, Heinz.lang) : holen(ziel(d), pfad);
    offen = { hash: location.hash || '#figuren', pfad, alt: String(wert || '') };
    $('sz-ed-titel').textContent = label;
    $('sz-ed-text').value = offen.alt;
    $('sz-ed-ok').textContent = t(pfad === '@regie' ? 'uebernehmen' : 'speichern'); $('sz-ed-ab').textContent = t('abbrechen'); delete $('sz-ed-ab').dataset.sicher;
    $('sz-ed-text').rows = EINZEILIG.test(pfad) ? 2 : 6; $('sz-ed-text').classList.toggle('kurz', EINZEILIG.test(pfad));
    ed().classList.toggle('gross', ort().seite === 'figur' && !EINZEILIG.test(pfad));
    ed().hidden = false; hoehe(); history.pushState({ ed: 1 }, ''); $('sz-ed-text').focus();
}
function zu() { offen = null; ed().hidden = true; }

/* Auswahl mit Suchfeld: Stücke zu einer Figur (die Modellauswahl liegt in modelle.js). */
let wahl = null;      // { hash, pfad, leer }
const WAHL_HOECHSTENS = 200;
function wahlHoehe() { const v = window.visualViewport; if (v) { $('sz-wahl').style.height = v.height + 'px'; $('sz-wahl').style.top = v.offsetTop + 'px'; } }
if (window.visualViewport) { visualViewport.addEventListener('resize', wahlHoehe); visualViewport.addEventListener('scroll', wahlHoehe); }
function wahlListe() {      // Stücke, in denen die Figur noch nicht mitspielt
        const woerter = $('sz-suche').value.toLowerCase().split(/\s+/).filter(Boolean);
        const frei = M.lesen().stuecke.filter((s) => !s.besetzung.includes(wahl.figur) && woerter.every((w) => s.name.toLowerCase().includes(w)));
        $('sz-treffer').innerHTML = frei.map((s) => '<button type="button" class="sz-eintrag" data-wert="' + esc(s.id) + '">' + esc(s.name) + '</button>').join('') || '<small class="help">' + t('keinTreffer') + '</small>';
}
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
    const { figur } = wahl;
    if (!await schreiben((d) => { M.besetze(d, b.dataset.wert, figur); })) return;
    wahlZu(); history.back(); nachziehen();
});
window.addEventListener('popstate', () => { if (offen) zu(); if (wahl) wahlZu(); Mo.schliesse(); Bl.schliesse(); Z.exportZu(); });
/* die geöffnete Szene bestimmt, welche Fassung das Stück danach zeigt */
function merke() { const o = ort(); if (o.seite === 'szene' || o.seite === 'dialog') schreiben((d) => merkeWeg(d, o.id)); }
window.addEventListener('hashchange', () => { Z.verlassen(); male(); window.scrollTo(0, ort().seite === 'dialog' ? document.body.scrollHeight : 0); merke(); });
$('sz-ed-x').addEventListener('click', () => $('sz-ed-ab').click());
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
    if (!await speichere(hash, pfad, wert)) return;      // Blatt bleibt offen, der Text geht nicht verloren
    zu(); history.back(); nachziehen();
    const k = document.querySelector('[data-edit="' + pfad + '"]');
    if (k) { k.classList.add('ok'); k.insertAdjacentHTML('beforeend', '<em class="sz-ok">' + t('gesichert') + '</em>'); setTimeout(() => { k.classList.remove('ok'); const e = k.querySelector('.sz-ok'); if (e) e.remove(); }, 2500); }
});

/* zweimal tippen, bevor etwas gelöscht wird */
function sicher(b, text) { if (b.dataset.sicher) return true; b.dataset.sicher = '1'; b.textContent = text; setTimeout(() => { if (b.isConnected) nachziehen(); }, 4000); return false; }

const klickAlle = async (e) => {
    if (e.target === $('sz-exblatt')) { history.back(); return; }
    const b = e.target.closest('button');
    if (!b) { const zug = e.target.closest('[data-zug]'); if (zug) Z.antippen(zug); return; }
    const o = ort();
    if (b.dataset.edit) oeffnen(b.dataset.edit, b.dataset.label);
    else if (b.dataset.modell) Mo.oeffne(b);
    else if (b.id === 'sz-stueckki') Z.exBlatt(t('stueckKi'), alsText('stueck'), false, true);
    else if (b.id === 'sz-aussenauf') Z.exBlatt(t('aussen'), alsText(true), false, true);
    else if (b.id === 'sz-jsonauf') Z.exBlatt(t('jsonT'), alsText(), false, true);
    else if (b.id === 'sz-modell-reset') { await schreiben((d) => { M.finde(d, o.id).modell = ''; }); nachziehen(); }
    else if (b.id === 'sz-menue') Bl.oeffneMenue(b, o.id);
    else if (b.id === 'sz-zu-stueck') blattAuf({ figur: o.id }, t('zuStueck'));
    else if (b.dataset.ausStueck) { if (!$('sz-exblatt').hidden) history.back(); await schreiben((d) => { const s = stueck(d, b.dataset.ausStueck); s.besetzung = s.besetzung.filter((x) => x !== o.id); }); nachziehen(); }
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
    else if (b.dataset.raus) { if (!$('sz-exblatt').hidden) history.back(); await Bl.herausnehmen(o.id, b.dataset.raus); }
    else if (b.id === 'sz-aufnehmen') Bl.figurWahl(o.id);
    else if (b.dataset.neu) { await schreiben((d) => { M.finde(d, o.id)[b.dataset.neu].push(NEU[b.dataset.neu]()); }); nachziehen(); }
    else if (b.dataset.weg) { if (!sicher(b, t('sicher'))) return; await schreiben((d) => { M.finde(d, o.id)[b.dataset.weg].splice(Number(b.dataset.i), 1); }); nachziehen(); }
    else if (b.id === 'sz-modell-los') await modellAusfuellen();
    else if (b.id === 'sz-modell-halt') { if (modellLauf) modellLauf.abort(); }
    else if (b.id === 'sz-anweisung') await kopieren(b, o.seite === 'szene' ? S.anweisung(M.lesen(), ziel(M.lesen()), Heinz.lang) : o.seite === 'stuecke' ? K.anweisung(M.lesen(), Heinz.lang) : V.ANWEISUNG[Heinz.lang] || V.ANWEISUNG.en, t('einfKopiert'));
    else if (b.id === 'sz-ausgeben') { const s = V.ausgeben(M.finde(M.lesen(), o.id)); await kopieren(b, s, t('ausKopiert', { n: s.length })); }
    else if (b.id === 'sz-ablage') {
        try { $('sz-json').value = await navigator.clipboard.readText(); neuerText(); } catch (er) { $('sz-einf-stand').textContent = t('einfKeinZugriff'); }
    }
    else if (b.id === 'sz-uebernehmen') {      // Figurenblatt oder Szene, je nach Seite
        const szene = o.seite === 'szene', j = (szene ? S : o.seite === 'stuecke' ? K : V).lese($('sz-json').value);
        if (!j) { $('sz-einf-stand').textContent = t('einfFehler'); return; }
        if (o.seite === 'stuecke') {      // neues Stück anlegen, nichts wird überschrieben: ein Tipp genügt
            let neu = null;
            if (!await schreiben((d) => { neu = K.uebernehmen(d, j); })) return;
            $('sz-json').value = ''; nachziehen(); $('sz-einf-stand').textContent = t(neu.szene ? 'stueckAngelegtSz' : 'stueckAngelegt', { n: neu.name }); return;
        }
        if (!b.dataset.sicher) { b.dataset.sicher = '1'; b.textContent = t('einfSicher', { n: szene ? t('dieSzene') : M.finde(M.lesen(), o.id).name }); return; }
        if (!await schreiben((d) => { (szene ? S : V).uebernehmen(objekt(d, o.seite, o.id), j); })) return;
        delete b.dataset.sicher; b.textContent = t('einfOk'); nachziehen(); $('sz-einf-stand').textContent = t(j.unvollstaendig ? 'einfTeil' : 'einfFertig');
    }
    else if (b.id === 'sz-loeschen') {
        if (!sicher(b, t('wegFigurSicher', { n: M.finde(M.lesen(), o.id).name }))) return;
        if (await schreiben((d) => { d.figuren = d.figuren.filter((f) => f.id !== o.id); })) { history.replaceState(null, '', '#figuren'); male(); window.scrollTo(0, 0); }
    }
};
document.querySelector('.sz').addEventListener('click', klickAlle);
$('sz-exblatt').addEventListener('click', klickAlle);
/* Auswahllisten hören auf „change“ (am Handy kam bei ihnen kein „input“ an), Regler auf „input“. */
async function feld(e) {
    const el = e.target, pfad = el.dataset.pfad;
    if (el.id === 'sz-json') return neuerText();
    if (el.id === 'sz-weg') { await M.aendern((d) => { d.einstellungen.weg = el.value === 'lokal' ? 'lokal' : 'cloud'; }); $('sz-lokalmodell').hidden = el.value !== 'lokal'; if ($('sz-cloudmodell')) $('sz-cloudmodell').hidden = el.value === 'lokal'; $('sz-modell-stand').textContent = ''; if (el.value === 'lokal') lokalModelle(); return; }
    if (el.id === 'sz-lokalmodell') return M.aendern((d) => { d.einstellungen.lokalModell = el.value; });
    if (el.id === 'sz-filter') { if (await schreiben((d) => { d.einstellungen.stueck = el.value; })) nachziehen(); return; }
    if (Gr.eingabe(el)) return;
    if (await Es.eingabe(el)) return;
    if (el.id === 'sz-fremd') { const o = ort(); await schreiben((d) => { objekt(d, o.seite, o.id).fremd = el.checked; }); return; }
    if (el.id === 'sz-geschlechtwahl') { const id = ort().id; await schreiben((d) => { M.finde(d, id).geschlecht = el.value; }); nachziehen(); return; }
    if (el.id === 'sz-gruppe') { const id = ort().id; await schreiben((d) => { M.finde(d, id).gruppe = el.value; }); nachziehen(); return; }
    if (ort().seite === 'stueck' && await Z.tarnFeld(el, ort().id)) return;
    if (el.id === 'sz-stil') { await schreiben((d) => { d.einstellungen.stil = el.value; }); return; }
    if (el.id === 'sz-umfang' || el.id === 'sz-miterzaehler' || el.id === 'sz-mitmodelle') { await schreiben((d) => { if (el.id === 'sz-umfang') d.einstellungen.umfang = el.value; else d.einstellungen[el.id === 'sz-miterzaehler' ? 'mitErzaehler' : 'mitModelle'] = el.checked; }); return; }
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
        xySync(f);
    } else if (el.tagName === 'SELECT') nachziehen();
}
$('sz-inhalt').addEventListener('input', (e) => { if (e.target.type === 'range' || e.target.id === 'sz-json') feld(e); else if (e.target.id === 'sz-finden') Gr.eingabe(e.target); });
$('sz-exblatt').addEventListener('change', (e) => feld(e));
let folgenUhr = 0;
$('sz-exblatt').addEventListener('input', (e) => {
    if (e.target.classList.contains('sz-auto')) Z.autoHoehe(e.target);
    if ((e.target.dataset.pfad || '').startsWith('folgen.')) { clearTimeout(folgenUhr); folgenUhr = setTimeout(() => feld(e), 500); }      // Folgen sofort mitschreiben, auch wenn das Blatt ohne Feldwechsel schließt
});
$('sz-inhalt').addEventListener('change', (e) => { if (e.target.type !== 'range' && e.target.id !== 'sz-json') feld(e); });

/* Hinweis im Dialog, solange nichts gesendet werden kann */
const bereit = () => { const m = M.lesen().einstellungen.modell; return !!(m && (P.isConfigRef(m) ? P.configReady(P.configRef(m)) : P.onlineAllowed() && P.getKey(M.teileModell(m).vermittler))); };
const hinweis = () => (bereit() ? '' : '<div class="notice warn"><span>' + t('nichtBereit') + ' <a href="#modelle">' + t('tModelle') + '</a></span></div>');
Z.einrichten({ lese, nachziehen, schreiben, sicher, oeffnen, hinweis });
Gr.einrichten({ nachziehen, schreiben });
Es.einrichten({ nachziehen, schreiben, sicher });
Mo.einrichten({ nachziehen, speichere });
Bl.einrichten({ nachziehen, schreiben });
Heinz.header({ sub: { en: 'Scene workshop', de: 'Szenenwerkstatt' }, back: '/' });
await HeinzStore.open();
Heinz.onLang(male);
male();
merke();
document.documentElement.dataset.sz = 'bereit';
