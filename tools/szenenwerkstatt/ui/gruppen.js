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
let ui, suche = '', vorschlag = null, laeuft = false, meldung = '';
export function einrichten(bausteine) { ui = bausteine; }

const passt = (d, f) => { const g = d.einstellungen.gruppe; return !g || (g === G.OHNE_GRUPPE ? !G.gruppeVon(f) : f.gruppe === g); };
export const filtern = (d, figuren) => figuren.filter((f) => passt(d, f));
export const sucheText = (f) => (f.name + ' ' + (f.unterzeile || '')).toLowerCase();
const trifft = (text) => suche.toLowerCase().split(/\s+/).every((w) => text.includes(w));
export const verborgen = (f) => !trifft(sucheText(f));

export function optionen(d, gewaehlt) {
    return '<option value="">' + t('ohneGruppe') + '</option>' + G.GRUPPEN.map((g) => '<option value="' + g.id + '"' + (g.id === gewaehlt ? ' selected' : '') + '>' + esc(G.gruppenName(d, g.id, lang())) + '</option>').join('');
}
export const blattFeld = (d, f) => '<label class="sz-gruppenfeld"><span>' + t('gruppe') + '</span><select class="sel" id="sz-gruppe">' + optionen(d, f.gruppe) + '</select></label>';

/* Kopf der Liste: Suchfeld, Pillen, Umbenennen und Vorschlag */
export function kopf(d) {
    if (!d.figuren.length) return '';
    const wahl = d.einstellungen.gruppe || '';
    const pille = (id, name, farbe) => '<button type="button" class="pill sz-klein' + (wahl === id ? ' an' : '') + '" aria-pressed="' + (wahl === id) + '" data-gruppe="' + id + '"' + (farbe ? ' style="--mc:' + farbe + '"' : '') + '>' + (farbe ? '<i></i>' : '') + esc(name) + '</button>';
    const offen = d.figuren.filter((f) => !G.gruppeVon(f)).length;
    return '<input class="sel sz-finden" id="sz-finden" type="search" value="' + esc(suche) + '" placeholder="' + t('finden') + '" aria-label="' + t('finden') + '">' +
        '<div class="sz-gruppen">' + pille('', t('alleGruppen')) + G.GRUPPEN.map((g) => pille(g.id, G.gruppenName(d, g.id, lang()), g.farbe)).join('') + pille(G.OHNE_GRUPPE, t('ohneGruppe'), G.GRAU) + '</div>' +
        (wahl && wahl !== G.OHNE_GRUPPE ? '<button class="pill sz-klein" type="button" data-edit="@gruppe" data-label="' + esc(t('gruppeName')) + '">' + t('umbenennen') + '</button> ' : '') +
        (offen ? '<button class="pill sz-klein" type="button" id="sz-vorschlagen"' + (laeuft ? ' disabled' : '') + '>' + (laeuft ? t('vorschlagLaeuft') : t('vorschlagen', { n: offen })) + '</button>' : '') +
        (meldung ? '<p class="help" id="sz-gruppen-meldung">' + esc(meldung) + '</p>' : '');
}

/* Kontrollliste statt der Figurenliste, solange ein Vorschlag offen ist; sonst '' */
export function kontrolle(d) {
    if (!vorschlag) return '';
    return '<h3 class="caps">' + t('pruefen') + '</h3><small class="help">' + t('pruefenH') + '</small>' + vorschlag.map((v, i) => '<div class="sz-karte"><h3>' + esc(v.name) + '</h3><select class="sel" data-gv="' + i + '" data-gk="gruppe" aria-label="' + t('gruppe') + '">' + optionen(d, v.gruppe) + '</select><input class="sel sz-finden" data-gv="' + i + '" data-gk="unterzeile" value="' + esc(v.unterzeile) + '" aria-label="' + t('unterzeile') + '"></div>').join('') +
        '<div><button class="pill acc" type="button" id="sz-gv-ok">' + t('uebernehmen') + '</button> <button class="pill" type="button" id="sz-gv-ab">' + t('abbrechen') + '</button></div>';
}

/* Eingaben (Suche und Kontrollliste); true, wenn erledigt */
export function eingabe(el) {
    if (el.id === 'sz-finden') { suche = el.value; document.querySelectorAll('.sz-figur[data-suche]').forEach((k) => { k.hidden = !trifft(k.dataset.suche); }); return true; }
    if (el.dataset.gv !== undefined) { if (vorschlag) vorschlag[Number(el.dataset.gv)][el.dataset.gk] = el.value; return true; }
    return false;
}

async function fragen() {
    const d = M.lesen(), figuren = d.figuren.filter((f) => !G.gruppeVon(f)).slice(0, HOECHSTENS);
    const { vermittler, model } = M.teileModell(M.modellVon(d, 'erzaehler'));
    meldung = ''; laeuft = true; ui.nachziehen();
    try {
        if (!model) throw Object.assign(new Error('modell'), { art: 'modell' });
        const messages = G.nachrichten(d, figuren, lang()), signal = new AbortController().signal;
        const text = vermittler === 'google' ? await sendenGoogle(P, model, messages, () => {}, signal)
            : await senden(P, d.einstellungen.zdr ? { model, provider: { zdr: true } } : { model }, messages, () => {}, signal);
        const liste = G.lese(d, json(text), figuren);
        if (!liste.some((v) => v.gruppe)) throw Object.assign(new Error('format'), { art: 'format' });
        vorschlag = liste;
    } catch (e) { meldung = t('f_' + e.art) === 'f_' + e.art ? t('f_dienst', { e: e.message }) : t('f_' + e.art, { e: e.message }); }
    laeuft = false;
    ui.nachziehen();
}

/* Klicks; true, wenn erledigt */
export async function klick(b) {
    if (b.dataset.gruppe !== undefined) { if (await ui.schreiben((d) => { d.einstellungen.gruppe = b.dataset.gruppe; })) ui.nachziehen(); }
    else if (b.id === 'sz-vorschlagen') await fragen();
    else if (b.id === 'sz-gv-ab') { vorschlag = null; ui.nachziehen(); }
    else if (b.id === 'sz-gv-ok') {
        const liste = vorschlag;
        if (await ui.schreiben((d) => { liste.forEach((v) => { const f = M.finde(d, v.id); if (!f) return; if (v.gruppe) f.gruppe = v.gruppe; if (v.unterzeile.trim()) f.unterzeile = v.unterzeile.trim(); }); })) { vorschlag = null; ui.nachziehen(); window.scrollTo(0, 0); }
    } else return false;
    return true;
}
