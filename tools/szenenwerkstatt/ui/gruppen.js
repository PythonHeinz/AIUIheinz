/* tools/szenenwerkstatt/ui/gruppen.js – Figurenliste: Pillen je Gruppe, Suchfeld, und „Gruppen vorschlagen“ mit Kontrollliste. */
import { t } from './i18n.js';
import * as M from '../mod/daten.js';
import * as G from '../mod/gruppen.js';
import { json } from '../mod/vorlage.js';
import { senden, sendenGoogle } from '../mod/senden.js';
import { HeinzProviders as P } from '../../../lib/providers.js';

const HOECHSTENS = 60;      // je Anfrage; der Rest folgt beim nächsten Antippen
const esc = (s) => Heinz.esc(String(s === undefined || s === null ? '' : s));
const lang = () => (Heinz.lang === 'de' ? 'de' : 'en');
let ui, suche = '', vorschlag = null, laeuft = false, meldung = '', drawer = false;
export function einrichten(bausteine) { ui = bausteine; }

const passt = (d, f) => { const g = d.einstellungen.gruppe, s = d.einstellungen.geschlecht; return (!g || (g === G.OHNE_GRUPPE ? !G.gruppeVon(f) : f.gruppe === g)) && (!s || f.geschlecht === s); };
const unfertig = (f) => !G.gruppeVon(f) || !f.geschlecht;
export const filtern = (d, figuren) => figuren.filter((f) => passt(d, f));
export const sucheText = (f) => (f.name + ' ' + (f.unterzeile || '')).toLowerCase();
const trifft = (text) => suche.toLowerCase().split(/\s+/).every((w) => text.includes(w));
export const verborgen = (f) => !trifft(sucheText(f));

const geschlechtOptionen = (gewaehlt) => '<option value="">' + t('ohneAngabe') + '</option>' + G.GESCHLECHTER.map((s) => '<option value="' + s.id + '"' + (s.id === gewaehlt ? ' selected' : '') + '>' + s.zeichen + ' ' + s[lang()] + '</option>').join('');

/* runder Knopf: alle → ♀ → ♂ → (anderes, falls es so eine Figur gibt) → alle */
export function geschlechtKnopf(d) {
    const s = G.GESCHLECHTER.find((x) => x.id === d.einstellungen.geschlecht);
    const titel = t('geschlecht') + ': ' + (s ? s[lang()] : t('alleGruppen'));
    return '<button class="sz-rund' + (s ? ' an' : '') + '" type="button" id="sz-geschlecht" aria-label="' + titel + '" title="' + titel + '">' + (s ? s.zeichen : '⚥') + '</button>';
}

export function optionen(d, gewaehlt) {
    return '<option value="">' + t('ohneGruppe') + '</option>' + G.GRUPPEN.map((g) => '<option value="' + g.id + '"' + (g.id === gewaehlt ? ' selected' : '') + '>' + esc(G.gruppenName(d, g.id, lang())) + '</option>').join('');
}
export const blattFeld = (d, f) => '<div class="sz-chipreihe"><label class="sz-gruppenfeld"><span>' + t('gruppe') + '</span><select class="sel" id="sz-gruppe">' + optionen(d, f.gruppe) + '</select></label>' +
    '<label class="sz-gruppenfeld"><span>' + t('geschlecht') + '</span><select class="sel" id="sz-geschlechtwahl">' + geschlechtOptionen(f.geschlecht) + '</select></label></div>';

/* Kopf der Liste: Suchfeld, Pillen, Umbenennen und Vorschlag */
export function kopf(d, neuKnopf, stueckFilter) {
    if (!d.figuren.length) return '';
    const wahl = d.einstellungen.gruppe || '';
    const pille = (id, name, farbe) => '<button type="button" class="pill sz-klein sz-chip' + (farbe ? ' sz-gfarbe' : '') + (wahl === id ? ' an' : '') + '" aria-pressed="' + (wahl === id) + '" data-gruppe="' + id + '"' + (farbe ? ' style="--mc:' + farbe + '"' : '') + '>' + esc(name) + '</button>';
    const offen = d.figuren.filter(unfertig).length;
    const aktiv = !wahl ? t('alleGruppen') : wahl === G.OHNE_GRUPPE ? t('ohneGruppe') : G.gruppenName(d, wahl, lang());
    return '<div class="sz-suchzeile"><input class="sel sz-finden" id="sz-finden" type="search" value="' + esc(suche) + '" placeholder="' + t('finden') + '" aria-label="' + t('finden') + '">' + geschlechtKnopf(d) + (neuKnopf || '') + '</div>' +
        '<div class="sz-filterzeile">' + (stueckFilter || '') + '<button type="button" class="sz-gfilter' + (wahl ? ' an' : '') + '" id="sz-gfilter" aria-expanded="' + drawer + '">' + t('gruppeFilter', { g: aktiv }) + ' <span aria-hidden="true">' + (drawer ? '▴' : '▾') + '</span></button></div>' +
        (drawer ? '<div class="sz-drawer">' + pille('', t('alleGruppen')) + pille(G.OHNE_GRUPPE, t('ohneGruppe')) + G.GRUPPEN.map((g) => pille(g.id, G.gruppenName(d, g.id, lang()), g.farbe)).join('') + '</div>' : '') +
        ((wahl && wahl !== G.OHNE_GRUPPE) || offen ? '<div class="sz-gruppenrest">' +
        (wahl && wahl !== G.OHNE_GRUPPE ? '<button class="pill sz-klein" type="button" data-edit="@gruppe" data-label="' + esc(t('gruppeName')) + '" aria-label="' + esc(t('umbenennen')) + '" title="' + esc(t('umbenennen')) + '"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/></svg> ' + t('umbenennen') + '</button>' : '') +
        (offen ? '<button class="pill sz-klein" type="button" id="sz-vorschlagen"' + (laeuft ? ' disabled' : '') + '>' + (laeuft ? t('vorschlagLaeuft') : t('vorschlagen', { n: offen })) + '</button>' : '') + '</div>' : '') +
        (meldung ? '<p class="help" id="sz-gruppen-meldung">' + esc(meldung) + '</p>' : '');
}

/* Kontrollliste statt der Figurenliste, solange ein Vorschlag offen ist; sonst '' */
export function kontrolle(d) {
    if (!vorschlag) return '';
    return '<h3 class="caps">' + t('pruefen') + '</h3><small class="help">' + t('pruefenH') + '</small>' + vorschlag.map((v, i) => '<div class="sz-karte"><h3>' + esc(v.name) + '</h3><select class="sel" data-gv="' + i + '" data-gk="gruppe" aria-label="' + t('gruppe') + '">' + optionen(d, v.gruppe) + '</select><select class="sel sz-finden" data-gv="' + i + '" data-gk="geschlecht" aria-label="' + t('geschlecht') + '">' + geschlechtOptionen(v.geschlecht) + '</select><input class="sel sz-finden" data-gv="' + i + '" data-gk="unterzeile" value="' + esc(v.unterzeile) + '" aria-label="' + t('unterzeile') + '"></div>').join('') +
        '<div><button class="pill acc" type="button" id="sz-gv-ok">' + t('uebernehmen') + '</button> <button class="pill" type="button" id="sz-gv-ab">' + t('abbrechen') + '</button></div>';
}

/* Eingaben (Suche und Kontrollliste); true, wenn erledigt */
export function eingabe(el) {
    if (el.id === 'sz-finden') { suche = el.value; document.querySelectorAll('.sz-figur[data-suche]').forEach((k) => { k.hidden = !trifft(k.dataset.suche); }); return true; }
    if (el.dataset.gv !== undefined) { if (vorschlag) vorschlag[Number(el.dataset.gv)][el.dataset.gk] = el.value; return true; }
    return false;
}

/* eine Anfrage an das als Erzähler eingestellte Modell (Cloud); wirft Fehler mit .art; gemeinsam für „Gruppen vorschlagen“ und „Mit Modell ausfüllen“ */
export async function anModell(messages, signal) {
    const d = M.lesen(), { vermittler, model } = M.teileModell(M.modellVon(d, 'erzaehler'));
    if (!model) throw Object.assign(new Error('modell'), { art: 'modell' });
    return vermittler === 'google' ? sendenGoogle(P, model, messages, () => {}, signal)
        : senden(P, d.einstellungen.zdr ? { model, provider: { zdr: true } } : { model }, messages, () => {}, signal);
}
export const fehlerText = (e) => (t('f_' + e.art) === 'f_' + e.art ? t('f_dienst', { e: e.message }) : t('f_' + e.art, { e: e.message }));

async function fragen() {
    const d = M.lesen(), figuren = d.figuren.filter(unfertig).slice(0, HOECHSTENS);
    const { vermittler, model } = M.teileModell(M.modellVon(d, 'erzaehler'));
    meldung = ''; laeuft = true; ui.nachziehen();
    try {
        if (!model) throw Object.assign(new Error('modell'), { art: 'modell' });
        const messages = G.nachrichten(d, figuren, lang()), signal = new AbortController().signal;
        const text = vermittler === 'google' ? await sendenGoogle(P, model, messages, () => {}, signal)
            : await senden(P, d.einstellungen.zdr ? { model, provider: { zdr: true } } : { model }, messages, () => {}, signal);
        const liste = G.lese(d, json(text), figuren);
        if (!liste.some((v) => v.gruppe || v.geschlecht)) throw Object.assign(new Error('format'), { art: 'format' });
        vorschlag = liste;
    } catch (e) { meldung = t('f_' + e.art) === 'f_' + e.art ? t('f_dienst', { e: e.message }) : t('f_' + e.art, { e: e.message }); }
    laeuft = false;
    ui.nachziehen();
}

/* Klicks; true, wenn erledigt */
export async function klick(b) {
    if (b.id === 'sz-gfilter') { drawer = !drawer; ui.nachziehen(); }
    else if (b.dataset.gruppe !== undefined) { drawer = false; if (await ui.schreiben((d) => { d.einstellungen.gruppe = b.dataset.gruppe; })) ui.nachziehen(); }
    else if (b.id === 'sz-geschlecht') {
        if (await ui.schreiben((d) => { const folge = ['', 'w', 'm'].concat(d.figuren.some((f) => f.geschlecht === 'x') ? ['x'] : []); d.einstellungen.geschlecht = folge[(folge.indexOf(d.einstellungen.geschlecht || '') + 1) % folge.length]; })) ui.nachziehen();
    } else if (b.id === 'sz-vorschlagen') await fragen();
    else if (b.id === 'sz-gv-ab') { vorschlag = null; ui.nachziehen(); }
    else if (b.id === 'sz-gv-ok') {
        const liste = vorschlag;
        if (await ui.schreiben((d) => { liste.forEach((v) => { const f = M.finde(d, v.id); if (!f) return; if (v.gruppe) f.gruppe = v.gruppe; if (v.geschlecht) f.geschlecht = v.geschlecht; if (v.unterzeile.trim()) f.unterzeile = v.unterzeile.trim(); }); })) { vorschlag = null; ui.nachziehen(); window.scrollTo(0, 0); }
    } else return false;
    return true;
}
