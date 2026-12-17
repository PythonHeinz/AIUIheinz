/* tools/szenenwerkstatt/ui/szenen.js – Szenenliste, Vorbereitung (#szene/<id>) und Dialog (#dialog/<id>). Die gemeinsamen Bausteine
 * (Lesekarten, Bearbeitungsblatt, zweimal tippen) kommen aus figuren.js. */
import { t } from './i18n.js';
import * as M from '../mod/daten.js';
import * as D from '../mod/prompt.js';
import { senden, sendenGoogle } from '../mod/senden.js';
import { HeinzProviders as P } from '../../../lib/providers.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => Heinz.esc(String(s === undefined || s === null ? '' : s));
const lang = () => (Heinz.lang === 'de' ? 'de' : 'en');

let lauf = null;          // { id, ab: AbortController, seite, text } solange Beiträge erzeugt werden
let offen = -1;           // angetippter Beitrag
let entwurf = '';         // Regie, noch nicht eingeworfen
let meldung = '';
let ui;                   // { lese, nachziehen, schreiben, sicher, modellFehlt }
export function einrichten(bausteine) { ui = bausteine; }

const titel = (d, s) => s.titel || D.nameVon(d, s, 'a') + ' & ' + D.nameVon(d, s, 'b');
export function liste(d) {
    const karten = d.szenen.slice().reverse().map((s) => '<a class="sz-figur" href="#' + (s.beitraege.length ? 'dialog' : 'szene') + '/' + esc(s.id) + '" style="--mc:' + M.farbe(d, s.a) + '"><span class="sz-kappe">' + s.beitraege.filter((b) => b.wer !== 'regie').length + '</span><span class="tx"><b>' + esc(titel(d, s)) + '</b><small>' + esc(s.ort || s.lage || '') + '</small></span><svg class="i sm"><use href="/lib/icons.svg#i-chev-r"/></svg></a>').join('');
    const genug = d.figuren.length >= 2;
    return (karten || '<p class="help">' + t('keineSzene') + '</p>') + (genug ? '' : '<p class="help">' + t('zweiFiguren') + '</p>') +
        '<button class="pill sz-plus" type="button" id="sz-szene-neu"' + (genug ? '' : ' disabled') + '><svg class="i"><use href="/lib/icons.svg#i-plus"/></svg>' + t('szeneNeu') + '</button>';
}

/* Figurenwahl aus allen Stücken, nach Stücken gruppiert */
function figurWahl(d, s, seite) {
    const option = (f) => '<option value="' + esc(f.id) + '"' + (f.id === s[seite] ? ' selected' : '') + '>' + esc(f.name) + '</option>';
    const gruppe = (name, figuren) => (figuren.length ? '<optgroup label="' + esc(name) + '">' + figuren.map(option).join('') + '</optgroup>' : '');
    const inhalt = d.stuecke.map((st) => gruppe(st.name, d.figuren.filter((f) => f.stueck === st.id))).join('') + gruppe(t('ohneStueck'), d.figuren.filter((f) => !f.stueck));
    return '<h3 class="caps">' + t(seite === 'a' ? 'figurA' : 'figurB') + '</h3><select class="sel sz-stueck" data-pfad="' + seite + '" aria-label="' + t(seite === 'a' ? 'figurA' : 'figurB') + '">' + (M.finde(d, s[seite]) ? '' : '<option value="" selected>' + esc(D.nameVon(d, s, seite)) + '</option>') + inhalt + '</select>' +
        ui.lese(s, 'heute.' + seite, t('heute'), t('heuteH'));
}
export function vorbereiten(d, s) {
    return figurWahl(d, s, 'a') + figurWahl(d, s, 'b') + '<h3 class="caps">' + t('szeneL') + '</h3>' +
        ui.lese(s, 'titel', t('titelSzene')) + ui.lese(s, 'ort', t('ort')) + ui.lese(s, 'zeit', t('zeit')) + ui.lese(s, 'lage', t('lage'), t('lageH')) +
        '<h3 class="caps">' + t('beitrag') + '</h3><select class="sel sz-stueck" data-pfad="laenge" aria-label="' + t('beitrag') + '">' + ['', 'kurz', 'mittel', 'lang'].map((x) => '<option value="' + x + '"' + (x === (s.laenge || '') ? ' selected' : '') + '>' + t('l_' + (x || 'figur')) + '</option>').join('') + '</select>' +
        (s.a === s.b ? '<p class="help">' + t('gleich') + '</p>' : '<a class="pill acc sz-plus" href="#dialog/' + esc(s.id) + '">' + t('dialogAuf') + '</a> ') +
        '<button class="pill danger sz-plus" type="button" id="sz-szene-weg">' + t('szeneWeg') + '</button>';
}

const inhaltHtml = (text) => D.teile(text).map((x) => (x.tat ? '<i>' + esc(x.text) + '</i>' : '<span>' + esc(x.text) + '</span>')).join(' ');
function beitrag(d, s, b, i) {
    const werkzeug = i === offen && !lauf ? '<div class="sz-tun"><button class="pill sz-klein" type="button" data-b="text">' + t('bearbeiten') + '</button>' + (b.wer !== 'regie' ? '<button class="pill sz-klein" type="button" data-b="neu">' + t('neuErzeugen') + '</button><button class="pill sz-klein" type="button" data-b="kopie">' + t('kopieren') + '</button>' : '') + '<button class="pill danger sz-klein" type="button" data-b="weg">' + t('weg') + '</button></div>' : '';
    if (b.wer === 'regie') return '<div class="sz-zug regie" data-zug="' + i + '"><small>' + (b.an ? t('nurAn', { n: esc(D.nameVon(d, s, b.an)) }) : t('regie')) + '</small><div>' + esc(b.text) + '</div>' + werkzeug + '</div>';
    return '<div class="sz-zug ' + b.wer + '" data-zug="' + i + '" style="--mc:' + M.farbe(d, s[b.wer]) + '"><small>' + esc(D.nameVon(d, s, b.wer)) + '</small><div>' + inhaltHtml(b.text) + '</div>' + werkzeug + '</div>';
}
export function dialog(d, s) {
    const bereit = M.finde(d, s.a) && M.finde(d, s.b) && s.a !== s.b;
    const laeuft = lauf && lauf.id === s.id;
    const runden = d.einstellungen.runden, begonnen = s.beitraege.some((b) => b.wer !== 'regie');
    return '<small class="help">' + esc([s.ort, s.zeit].filter(Boolean).join(' · ')) + '</small><div id="sz-verlauf">' + s.beitraege.map((b, i) => beitrag(d, s, b, i)).join('') +
        (laeuft ? '<div class="sz-zug ' + lauf.seite + ' laeuft" style="--mc:' + M.farbe(d, s[lauf.seite]) + '"><small>' + esc(D.nameVon(d, s, lauf.seite)) + '</small><div id="sz-strom">' + (lauf.text ? inhaltHtml(lauf.text) : t('schreibt')) + '</div></div>' : '') +
        '</div>' + (s.beitraege.length ? '<div class="sz-kopie"><label><input type="checkbox" id="sz-anfuehrung"' + (d.einstellungen.anfuehrung ? ' checked' : '') + '> ' + t('anfuehrung') + '</label><label><input type="checkbox" id="sz-mitregie"' + (d.einstellungen.mitRegie ? ' checked' : '') + '> ' + t('mitRegie') + '</label><button class="pill sz-klein" type="button" id="sz-skript">' + t('skript') + '</button></div>' : '') +
        (bereit ? '' : '<p class="help">' + t('figurFehlt') + '</p>') + ui.hinweis() +
        '<div class="sz-leiste"><p class="help" id="sz-meldung" aria-live="polite">' + esc(meldung) + '</p>' +
        '<button type="button" class="sz-regiefeld' + (entwurf ? '' : ' leer') + '" id="sz-regie" data-edit="@regie" data-label="' + t('regie') + '">' + esc(entwurf || t('regieFeld')) + '</button>' + (entwurf ? '<small class="help">' + t('regieOffen') + '</small>' : '') + '<div class="sz-zeile"><select class="sel" id="sz-an" aria-label="' + t('anWen') + '"><option value="">' + t('anBeide') + '</option><option value="a">' + esc(t('nurAn', { n: D.nameVon(d, s, 'a') })) + '</option><option value="b">' + esc(t('nurAn', { n: D.nameVon(d, s, 'b') })) + '</option></select><button class="pill" type="button" id="sz-regie-ok">' + t('einwerfen') + '</button></div>' +
        '<div class="sz-zeile"><select class="sel" id="sz-runden" aria-label="' + t('rundenL') + '">' + [1, 2, 3, 4, 5].map((n) => '<option value="' + n + '"' + (n === runden ? ' selected' : '') + '>' + t(n === 1 ? 'runde' : 'runden', { n }) + '</option>').join('') + '</select>' +
        (laeuft ? '<button class="pill danger" type="button" id="sz-halt">' + t('halt') + '</button>' : '<button class="pill acc" type="button" id="sz-weiter"' + (bereit ? '' : ' disabled') + '>' + t(begonnen ? 'weiter' : 'starten') + '</button>') + '</div></div>';
}

/* neu zeichnen, Adressat der Regie behalten; `unten` scrollt zum Ende */
function male(unten) {
    const an = $('sz-an') ? $('sz-an').value : '';
    ui.nachziehen();
    if ($('sz-an')) $('sz-an').value = an;
    if (unten) window.scrollTo(0, document.body.scrollHeight);
}
/* Der Regie-Entwurf entsteht im Bearbeitungsblatt und steht bis zum Einwerfen im Feld unten. */
export const regieEntwurf = () => entwurf;
export function regieSetzen(text) { entwurf = String(text).trim(); male(); }
async function einwerfen(id) {
    const text = entwurf, an = $('sz-an').value;
    if (!text) return true;
    if (!await ui.schreiben((d) => { holeSzene(d, id).beitraege.push(Object.assign({ wer: 'regie', text }, an ? { an } : {})); })) return false;
    entwurf = ''; male(true);
    return true;
}
export function halt() { if (lauf) lauf.ab.abort(); lauf = null; }
export function verlassen() { halt(); offen = -1; meldung = ''; entwurf = ''; }

const holeSzene = (d, id) => d.szenen.find((s) => s.id === id);
/* einen Beitrag erzeugen: am Ende anhängen oder die Stelle `index` ersetzen */
async function erzeugen(mein, id, seite, index) {
    const d = M.lesen(), s = holeSzene(d, id), ersetzt = index !== undefined;
    const { vermittler, model } = M.teileModell(M.modellVon(d, s[seite]));
    if (!model) throw Object.assign(new Error('modell'), { art: 'modell' });
    const temperature = M.temperaturVon(d, s[seite]);
    const teil = d.einstellungen.zdr ? { model, provider: { zdr: true } } : { model };
    if (temperature !== undefined) teil.temperature = temperature;
    Object.assign(mein, { seite, text: '' });
    male(!ersetzt);
    const messages = D.nachrichten(d, s, seite, ersetzt ? index : s.beitraege.length, lang());
    const zeigen = (x) => {
        mein.text = x;
        const el = $('sz-strom');
        if (el && lauf === mein) { const amEnde = window.innerHeight + window.scrollY >= document.body.scrollHeight - 80; el.innerHTML = inhaltHtml(x); if (amEnde) window.scrollTo(0, document.body.scrollHeight); }
    };
    const text = vermittler === 'google' ? await sendenGoogle(P, model, messages, zeigen, mein.ab.signal, temperature) : await senden(P, teil, messages, zeigen, mein.ab.signal);
    if (lauf !== mein) return false;
    await ui.schreiben((dd) => {
        const ss = holeSzene(dd, id), b = { wer: seite, text: D.saeubern(text, D.nameVon(dd, ss, seite)), modell: model + ' (' + M.VERMITTLER[vermittler] + (temperature === undefined ? '' : ', T ' + temperature.toFixed(1)) + ')' };
        ss.sprache = lang(); ss.namen = { a: D.nameVon(dd, ss, 'a'), b: D.nameVon(dd, ss, 'b') };
        if (ersetzt) ss.beitraege[index] = b; else ss.beitraege.push(b);
    });
    return true;
}
/* Ein Lauf hat ein eigenes Kennzeichen: Nach „Halt“ (auch zwischen zwei Beiträgen) macht er nicht weiter. */
async function laufen(id, aufgabe) {
    meldung = ''; offen = -1;
    const mein = lauf = { id, seite: 'a', text: '', ab: new AbortController() };
    try { await aufgabe(mein); } catch (e) {
        if (e.name !== 'AbortError') meldung = t('f_' + e.art) === 'f_' + e.art ? t('f_dienst', { e: e.message }) : t('f_' + e.art, { e: e.message });
    }
    if (lauf && lauf !== mein) return;      // inzwischen läuft ein neuer
    lauf = null;
    if (location.hash === '#dialog/' + id) male(!!meldung);
}
/* „Weiter“: n Runden, je Runde beide einmal */
function weiter(id) {
    laufen(id, async (mein) => {
        const n = M.lesen().einstellungen.runden * 2;
        for (let i = 0; i < n && lauf === mein; i++) if (!await erzeugen(mein, id, D.naechster(holeSzene(M.lesen(), id)))) return;
    });
}

/* Klicks der Szenenansichten; true, wenn erledigt */
export async function klick(b, o, e) {
    const id = o.id;
    if (b.id === 'sz-szene-neu') {
        const d = M.lesen(), wahl = d.einstellungen.stueck, erste = d.figuren.filter((f) => !wahl || f.stueck === wahl).concat(d.figuren);
        const s = M.neueSzene(erste[0].id, erste.find((f) => f.id !== erste[0].id).id);
        if (await ui.schreiben((dd) => { dd.szenen.push(s); })) location.hash = 'szene/' + s.id;
    } else if (b.id === 'sz-szene-weg') {
        if (!ui.sicher(b, t('szeneWegSicher'))) return true;
        if (await ui.schreiben((d) => { d.szenen = d.szenen.filter((s) => s.id !== id); })) location.hash = 'szenen';
    } else if (b.id === 'sz-weiter') { if (await einwerfen(id)) weiter(id); }
    else if (b.id === 'sz-halt') { halt(); male(); }
    else if (b.id === 'sz-regie-ok') await einwerfen(id);
    else if (b.id === 'sz-skript') {
        const d = M.lesen(), s = holeSzene(d, id), x = D.kopf(d, s) + '\n\n' + D.skript(d, s, d.einstellungen.anfuehrung, undefined, d.einstellungen.mitRegie);
        try { await Heinz.copy(x); b.textContent = t('ausKopiert', { n: x.length }); } catch (er) { $('sz-meldung').textContent = t('einfKeinZugriff'); }
    } else if (b.dataset.b) {
        const d = M.lesen(), s = holeSzene(d, id), i = offen;
        if (b.dataset.b === 'weg') {
            if (!ui.sicher(b, t('sicher'))) return true;
            await ui.schreiben((dd) => { holeSzene(dd, id).beitraege.splice(i, 1); }); offen = -1; male();
        } else if (b.dataset.b === 'neu') laufen(id, (mein) => erzeugen(mein, id, s.beitraege[i].wer, i));
        else if (b.dataset.b === 'kopie') {
            try { await Heinz.copy(D.skript(d, s, d.einstellungen.anfuehrung, [s.beitraege[i]])); b.textContent = t('einfKopiert'); } catch (er) { $('sz-meldung').textContent = t('einfKeinZugriff'); }
        } else if (b.dataset.b === 'text') ui.oeffnen('beitraege.' + i + '.text', t('bearbeiten'));
    } else return false;
    return true;
}
/* Tipp auf einen Beitrag zeigt seine Knöpfe */
export function antippen(zug) { if (lauf) return; const i = Number(zug.dataset.zug); offen = offen === i ? -1 : i; male(); }
