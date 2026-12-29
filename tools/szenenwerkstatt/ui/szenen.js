/* tools/szenenwerkstatt/ui/szenen.js – Stücke, Szenen eines Stücks, Vorbereitung (#szene/<id>) und Dialog (#dialog/<id>). Die gemeinsamen Bausteine
 * (Lesekarten, Bearbeitungsblatt, zweimal tippen) kommen aus figuren.js. */
import { t } from './i18n.js';
import * as M from '../mod/daten.js';
import * as D from '../mod/prompt.js';
import * as T from '../mod/tarnen.js';
import * as A from '../mod/ausgabe.js';
import * as F from '../mod/folgen.js';
import * as N from '../mod/gleisnetz.js';
import * as G from '../mod/gespraech.js';
import { senden, sendenGoogle } from '../mod/senden.js';
import { HeinzProviders as P } from '../../../lib/providers.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => Heinz.esc(String(s === undefined || s === null ? '' : s));
const lang = () => (Heinz.lang === 'de' ? 'de' : 'en');

let lauf = null;          // { id, ab: AbortController, seite, text } solange Beiträge erzeugt werden
let offen = -1;           // angetippter Beitrag
let entwurf = '';         // Regie, noch nicht eingeworfen
let adressat = '';        // an wen sie geht
let getauscht = false;    // ⇄: die andere Figur antwortet zuerst
let meldung = '';
let zuletztAktiv = null;  // Gleisnetz: { stueck, kanten:Set } vor dem letzten Wegwechsel – nur neu aktive Drähte leuchten kurz auf
let frisch = null;        // frisch angelegte Fortsetzung: { id, zurueck (Hash), snap } – nur für „Verwerfen & zurück“
let ui;                   // { lese, nachziehen, schreiben, sicher, modellFehlt }
export function einrichten(bausteine) { ui = bausteine; }

export const titel = (d, s) => s.titel || D.nameVon(d, s, 'a') + ' & ' + D.nameVon(d, s, 'b');
/* ein Kapitel der gezeigten Fassung; davor an Gabelungen die Weiche (aktiver Weg als Kürzel, die anderen mit Titel; gestrichelt: noch nicht gespielt) */
const kapitel = (d, st, k) => {
    const s = k.s, n = s.beitraege.filter((b) => b.wer !== 'regie').length;
    const luecke = n && !s.folgen ? 'ohneErinnerung' : s.folgen && s.folgen.stand !== s.beitraege.length ? 'erinnerungAlt' : '';
    const was = (s.folgen || {}).aenderung;
    /* An der Gabelung: wie die Wege heißen (Titel der Szene, sonst des noch ungespielten Vorschlags) */
    const vorige = k.vor && d.szenen.find((x) => x.id === k.vor), vorschlaege = ((vorige || {}).folgen || {}).vorschlaege || [];
    const weiche = k.vor && k.wege.length > 1 ? '<div class="sz-weiche">' + k.wege.filter((w) => !w.an).map((w) => {
        const x = w.id && d.szenen.find((y) => y.id === w.id), v = vorschlaege['AB'.indexOf(w.b)];
        const name = (x && x.titel) || (!w.id && v && v.titel) || '';
        return '<button type="button" class="' + (w.an ? 'an' : w.id ? '' : 'offen') + '" aria-pressed="' + w.an + '" aria-label="' + esc(t(w.id ? 'wegWahl' : 'wegOffen', { n: k.kap, b: w.b })) + '" data-wahl="' + esc(k.vor) + '" data-nach="' + esc(w.id) + '">' + (w.an ? w.b : '<b>' + w.b + '</b>' + (name ? ' · <span>' + esc(name) + '</span>' : '')) + '</button>';
    }).join('') + '</div>' : '';
    return weiche + '<div class="sz-kapitel"><a class="sz-figur" href="#' + (s.beitraege.length ? 'dialog' : 'szene') + '/' + esc(s.id) + '" style="--mc:' + M.farbe(d, s.a) + '"><span class="sz-kappe sz-nr">' + k.kap + '</span><span class="tx"><b>' + esc(titel(d, s)) + '</b><small>' + esc([n ? t(n === 1 ? 'beitrag1' : 'beitraegeN', { n }) : t('ungespielt'), s.ort || s.lage].filter(Boolean).join(' · ')) + '</small>' + (was ? '<small class="sz-was">' + esc(was) + '</small>' : '') + (luecke ? '<em class="sz-luecke">' + t(luecke) + '</em>' : '') + '</span></a></div>';
};
/* Pfad-Leiste: die gezeigte Fassung als Kette, z. B. I › 1 › A › 2 › 3 */
const pfadHtml = (fassung) => {
    const teile = [];
    fassung.forEach((k, i) => {
        const ziel = '#' + (k.s.beitraege.length ? 'dialog' : 'szene') + '/' + esc(k.s.id), buchstabe = (k.wege.length > 1 && (k.wege.find((w) => w.an) || {}).b) || '';
        if (buchstabe) teile.push('<a href="' + ziel + '" class="sz-pf">' + esc(buchstabe) + '</a>');
        teile.push('<a href="' + ziel + '" class="sz-pf' + (i === fassung.length - 1 ? ' an' : '') + '">' + k.kap + '</a>');
    });
    return teile.length ? '<nav class="sz-pfad" aria-label="' + t('wegL') + '">' + teile.join('<span>›</span>') + '</nav>' : '';
};
/* Wegzeile über einer Szene: die Vorgänger antippbar; bei langen Wegen der Anfang und die letzten drei */
export function wegzeile(d, s) {
    const nr = F.nummern(d, s.stueck), weg = F.linie(d, s), kurz = weg.length > 4 ? [weg[0], null].concat(weg.slice(-3)) : weg;
    return '<nav class="sz-weg" aria-label="' + t('wegL') + '">' + kurz.map((v) => (v ? '<a href="#' + (v.beitraege.length ? 'dialog' : 'szene') + '/' + esc(v.id) + '">' + nr.get(v.id).nr + '</a>' : '<span>…</span>') + '<span>→</span>').join('') + '<b>' + nr.get(s.id).nr + '</b><span>' + esc(titel(d, s)) + '</span></nav>' + nachholen(d, s);
}
/* Vorgänger mit Dialog, aber ohne „Szene beenden“: die Figuren wissen davon nichts. Der früheste zuerst, je Tipp eine Anfrage. */
let holt = '', holFehler = '';      // Szene, deren Erinnerungen gerade entstehen
function nachholen(d, s) {
    const fehlt = F.linie(d, s).find((v) => !v.folgen && v.beitraege.some((b) => b.wer !== 'regie'));
    if (!fehlt) return '';
    const nr = F.nummern(d, s.stueck).get(fehlt.id).nr, laeuft = holt === fehlt.id;
    return '<div class="notice warn"><span>' + esc(t('nichtBeendet', { n: nr })) + '<br><button class="pill acc sz-klein" type="button" data-erinnern="' + esc(fehlt.id) + '"' + (holt ? ' disabled' : '') + '>' + t(laeuft ? 'laedt' : 'erinnern') + '</button>' +
        (holFehler ? '<br><small>' + esc(holFehler) + '</small>' : '') + '</span></div>';
}
async function erinnern(id) {
    if (holt) return;
    holt = id; holFehler = ''; ui.nachziehen();
    try { await holeFolgen(id, new AbortController().signal, () => true); } catch (e) {
        holFehler = t('f_' + e.art) === 'f_' + e.art ? t('f_dienst', { e: e.message }) : t('f_' + e.art, { e: e.message });
    }
    holt = ''; ui.nachziehen();
}
const namen = (d, st) => st.besetzung.map((id) => M.finde(d, id).name).join(', ');
export function stuecke(d) {
    const zahl = (st) => d.szenen.filter((s) => s.stueck === st.id).length;
    /* Zeigt die Fassung weniger Szenen, als es gibt (andere Zweige), steht beides da */
    const stand = (st) => { const aktiv = F.fassung(d, st).length, alle = zahl(st); return { aktiv, zusatz: alle > aktiv ? '<em class="sz-heimat">' + t('aktivGesamt', { a: aktiv, g: alle }) + '</em>' : '' }; };
    return (d.stuecke.length ? d.stuecke.map((st) => '<a class="sz-figur" href="#stueck/' + esc(st.id) + '" style="--mc:' + M.farbe(d, st.besetzung[0]) + '"><span class="sz-kappe">' + stand(st).aktiv + '</span><span class="tx"><b>' + esc(st.name) + '</b>' + stand(st).zusatz + '<small>' + esc(namen(d, st) || t('ohneBesetzung')) + '</small></span><svg class="i sm"><use href="/lib/icons.svg#i-chev-r"/></svg></a>').join('') : '<p class="help">' + t('stueckH') + '</p>') +
        '<button class="pill sz-plus" type="button" data-edit="@neu" data-label="' + esc(t('stueckNeu')) + '"><svg class="i"><use href="/lib/icons.svg#i-plus"/></svg>' + t('stueckNeu') + '</button>' +
        '<button class="pill sz-klein sz-jsonknopf sz-aussenknopf" type="button" id="sz-stueckki"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4H5v16h3M16 4h3v16h-3"/></svg> ' + t('stueckKi') + '</button>';
}
/* Inhalt des Export-Blatts: Skript kopieren und Datei erzeugen */
export function exportHtml(d, s) {
    return '<div class="sz-schaltliste">' + schalter('sz-anfuehrung', d.einstellungen.anfuehrung, 'anfuehrung') + schalter('sz-mitregie', d.einstellungen.mitRegie, 'mitRegie') + '</div><div class="sz-kopie"><button class="pill sz-klein" type="button" id="sz-skript">' + t('skript') + '</button>' + (F.linie(d, s).length ? '<button class="pill sz-klein" type="button" id="sz-weg-kopie">' + t('wegKopie') + '</button>' : '') + '</div>' + dateiHtml(d, s);
}
/* Schalterzeile im Heinz-UI-Stil (.sw): die Zeile ist die Trefferfläche, das Kästchen bleibt für Tests und Tastatur erhalten */
const schalter = (id, an, text) => '<label class="sz-schalterzeile"><span>' + t(text) + '</span><span class="sw"><input type="checkbox" id="' + id + '"' + (an ? ' checked' : '') + '><i></i></span></label>';
/* Segmentwahl: das versteckte select hält den Wert (Daten wie bisher), die Knöpfe setzen ihn */
const segment = (id, label, wert, optionen) => '<select class="sel" id="' + id + '" aria-label="' + esc(label) + '" hidden>' + optionen.map((o) => '<option value="' + o[0] + '"' + (o[0] === wert ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>' +
    '<div class="sz-seg" role="group" aria-label="' + esc(label) + '">' + optionen.map((o) => '<button type="button" data-seg="' + id + '|' + o[0] + '" aria-pressed="' + (o[0] === wert) + '">' + esc(o[1]) + '</button>').join('') + '</div>';
/* Das Skript als Datei: Umfang und Zutaten wählen, dann das Format */
function dateiHtml(d, s) {
    const e = d.einstellungen, weg = F.linie(d, s).length;
    return '<h3 class="caps">' + t('dateiT') + '</h3><div class="sz-dateiwahl">' +
        (weg ? segment('sz-umfang', t('umfang'), e.umfang === 'szene' ? 'szene' : 'weg', [['weg', t('umfangWeg')], ['szene', t('umfangSzene')]]) : '') +
        segment('sz-stil', t('stil'), e.stil === 'drehbuch' ? 'drehbuch' : 'modern', [['modern', t('segModern')], ['drehbuch', t('segDreh')]]) + '</div>' +
        '<div class="sz-schaltliste">' + schalter('sz-miterzaehler', e.mitErzaehler !== false, 'mitErzaehler') + schalter('sz-mitmodelle', e.mitModelle, 'mitModelle') + '</div><div class="sz-kopie"><div class="sz-formate">' +
        ['epub', 'docx', 'pdf', 'md'].map((a) => '<button class="pill sz-klein" type="button" data-datei="' + a + '">' + { epub: 'EPUB', docx: 'Word', pdf: 'PDF', md: 'Markdown' }[a] + '</button>').join('') + '</div></div>';
}
function speichern(blob, name) {
    const a = document.createElement('a'), u = URL.createObjectURL(blob);
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 8000);
}
function drucken(html) {      // PDF entsteht im Druckdialog des Geräts
    document.querySelectorAll('.sz-druck').forEach((f) => f.remove());
    const f = document.createElement('iframe');
    f.className = 'sz-druck'; f.setAttribute('aria-hidden', 'true'); f.srcdoc = html;
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* ohne Druckdialog */ } };
    document.body.appendChild(f);
}
async function alsDatei(id, art) {
    const d = M.lesen(), s = holeSzene(d, id), e = d.einstellungen;
    const szenen = e.umfang === 'szene' ? [s] : F.linie(d, s).concat(s);
    try {
        const x = await A.datei(A.manuskript(d, szenen, { anfuehrung: e.anfuehrung, regie: e.mitRegie, erzaehler: e.mitErzaehler !== false, modelle: e.mitModelle, stil: e.stil }), art);
        if (x.html) drucken(x.html); else speichern(x.blob, x.name);
        $('sz-meldung').textContent = x.html ? t('dateiDruck') : t('dateiDa', { f: x.name });
    } catch (er) { $('sz-meldung').textContent = t('dateiFehler', { e: er.message }); }
}

/* Schalter und Namenstabelle am Stück */
function tarnHtml(d, st) {
    const an = !!(st.tarnung && st.tarnung.an);
    const karte = (mehr) => '<section class="sz-mkarte sz-tarnkarte"><div class="sz-tarnzeile"><h3>' + t('tarn') + '</h3><details class="sz-info"><summary aria-label="' + t('mehrDazu') + '">i</summary><p>' + t('tarnInfo') + '</p></details>' +
        '<label class="sw"><input type="checkbox" id="sz-tarn" aria-label="' + esc(t('tarn')) + '"' + (an ? ' checked' : '') + '><i></i></label></div><p class="help">' + t('tarnH') + '</p>' + mehr + '</section>';
    if (!an) return karte('');
    const feld = (z, i, k, label) => '<input class="sel" data-tn="' + i + '" data-tk="' + k + '" value="' + esc(z[k]) + '" placeholder="' + esc(label) + '" aria-label="' + esc(label) + '"' + (k === 'klar' && z.fest ? ' readonly' : '') + '>';
    return karte(T.zeilen(d, st).map((z, i) => '<div class="sz-name">' + feld(z, i, 'klar', t('tarnKlar')) + '<span>→</span>' + feld(z, i, 'ersatz', t('tarnErsatz')) +
        '<div>' + ['m', 'w', 'ort'].map((a) => '<button type="button" class="pill sz-klein" data-vorschlag="' + i + '" data-art="' + a + '" aria-label="' + esc(t('tarnV_' + a, { n: z.klar || t('tarnKlar') })) + '">' + t('tarnK_' + a) + '</button>').join('') +
        (z.fest ? '' : '<button type="button" class="pill danger sz-klein" data-tn-weg="' + i + '" aria-label="' + t('tarnWeg') + '">×</button>') + '</div></div>').join('') +
        '<button class="pill sz-klein" type="button" id="sz-tarn-neu">' + t('tarnNeu') + '</button>');
}
/* die ganze Tabelle speichern, nachdem `tu` sie geändert hat */
const tarnAendern = (stueckId, tu) => ui.schreiben((d) => {
    const st = d.stuecke.find((x) => x.id === stueckId), zeilen = T.zeilen(d, st);
    tu(zeilen);
    st.tarnung = Object.assign({}, st.tarnung, { namen: zeilen.map((z) => ({ klar: z.klar, ersatz: z.ersatz })) });
});
/* Haken und Felder der Tabelle (change); true, wenn erledigt */
export async function tarnFeld(el, stueckId) {
    if (el.id === 'sz-tarn') {
        if (await ui.schreiben((d) => { const st = d.stuecke.find((x) => x.id === stueckId); st.tarnung = Object.assign({ namen: [] }, st.tarnung, { an: el.checked }); })) ui.nachziehen();
    } else if (el.dataset.tn !== undefined) await tarnAendern(stueckId, (z) => { z[Number(el.dataset.tn)][el.dataset.tk] = el.value.trim(); });
    else return false;
    return true;
}

/* Gleisnetz: Szenen als Knoten, Fortsetzungen als Drähte; der aktive Weg leuchtet neutral, ungespielte Vorschläge sind gestrichelt */
function netzHtml(d, netz, stId) {
    const px = (n) => 'left:' + n.x + 'px;top:' + n.y + 'px;width:' + n.w + 'px;height:' + n.h + 'px;';
    const draht = (k) => '<path d="' + k.d + '"';
    const aktive = netz.kanten.filter((k) => k.aktiv), offene = netz.kanten.filter((k) => k.offen), stille = netz.kanten.filter((k) => !k.aktiv && !k.offen);
    const svg = '<svg class="sz-netz-svg" width="' + netz.breite + '" height="' + netz.hoehe + '" viewBox="0 0 ' + netz.breite + ' ' + netz.hoehe + '" aria-hidden="true">' +
        stille.map((k) => draht(k) + ' class="sz-netz-still"/>').join('') + offene.map((k) => draht(k) + ' class="sz-netz-offen"/>').join('') +
        aktive.map((k) => draht(k) + ' class="sz-netz-glow' + neuKlasse(k, stId) + '"/>').join('') + aktive.map((k) => draht(k) + ' class="sz-netz-kern' + neuKlasse(k, stId) + '"/>').join('') + '</svg>';
    const knoten = netz.knoten.map((n) => {
        if (n.art === 'offen') {
            const name = n.titel || t('wegN', { n: n.b });
            return '<button type="button" class="sz-netz-knoten offen" style="' + px(n) + '" data-netz-neu="' + esc(n.vorId) + '|' + n.zweig + '" aria-label="' + esc(t('netzNeuLabel', { b: n.b, t: name })) + '"><b class="nr">+ ' + esc(n.b) + '</b><span class="tit">' + esc(name) + '</span></button>';
        }
        const s = d.szenen.find((x) => x.id === n.id), name = s ? titel(d, s) : n.titel;
        const label = t(n.aktiv ? 'netzOeffnen' : 'netzWegAktivieren', { nr: n.nr, t: name }) + (n.luecke ? ', ' + t(n.luecke) : '');
        return '<button type="button" class="sz-netz-knoten' + (n.aktiv ? ' an' : '') + '" style="' + px(n) + '" data-netz-szene="' + esc(n.id) + '"' + (n.aktiv ? ' aria-current="true"' : '') + ' aria-label="' + esc(label) + '"><b class="nr">' + esc(n.nr) + '</b><span class="tit">' + esc(name) + '</span>' + (n.luecke ? '<i class="sz-netz-punkt" aria-hidden="true"></i>' : '') + '</button>';
    }).join('');
    return '<div class="sz-netz-wrap" role="group" aria-label="' + esc(t('netzLabel')) + '"><div class="sz-netz-buehne" style="width:' + netz.breite + 'px;height:' + netz.hoehe + 'px">' + svg + knoten + '</div></div><small class="help">' + t('netzLegende') + '</small>';
}
const kantenKey = (k) => k.von + '>' + k.nach;
const aktiveKanten = (netz) => new Set(netz.kanten.filter((k) => k.aktiv).map(kantenKey));
const neuKlasse = (k, stId) => (zuletztAktiv && zuletztAktiv.stueck === stId && !zuletztAktiv.kanten.has(kantenKey(k)) ? ' neu' : '');
const snapVon = (s) => JSON.stringify(['titel', 'ort', 'zeit', 'lage', 'a', 'b', 'heute', 'laenge', 'fremd', 'gespraech'].map((k) => s[k]));
/* Eine noch ungespielte Fortsetzung anlegen (oder, falls es sie schon gibt, nur öffnen) und deren Vorbereitung zeigen */
async function spieleWeg(vorId, i, zurueck) {
    const alt = holeSzene(M.lesen(), vorId), v = alt && alt.folgen && alt.folgen.vorschlaege[i];
    if (!alt || !v) return;
    const neu = Object.assign(M.neueSzene(alt.a, alt.b), { stueck: alt.stueck, eltern: alt.id, zweig: i, weg: 'AB'[i] + ': ' + v.titel, titel: v.titel, ort: v.ort || alt.ort, zeit: v.zeit || '', lage: v.lage, laenge: alt.laenge || '', fremd: !!alt.fremd });
    let ziel = neu.id, angelegt = false;
    const ok = await ui.schreiben((dd) => {
        const da = dd.szenen.find((x) => x.eltern === vorId && x.zweig === i);
        if (da) { ziel = da.id; return; }
        dd.szenen.push(neu); angelegt = true;
    });
    if (!ok) return;
    frisch = angelegt ? { id: neu.id, zurueck, snap: snapVon(neu) } : null;
    location.hash = 'szene/' + ziel;
}

/* Ein Stück: Besetzung und eine Fassung als Inhaltsverzeichnis */
export function stueckSeite(d, st) {
    const hier = d.szenen.filter((s) => s.stueck === st.id);
    const fassung = F.fassung(d, st), baum = fassung.map((k) => kapitel(d, st, k)).join('');
    const genug = d.figuren.length >= 2;
    const netz = N.baue(d, st), ansicht = d.einstellungen.stueckAnsicht === 'netz' && hier.length ? 'netz' : 'liste';
    const hKey = netz.hatStartWeiche && netz.hatListenWeiche ? 'fassungHBeide' : netz.hatStartWeiche ? 'fassungHStart' : netz.hatListenWeiche ? 'fassungH' : '';
    const schalterAnsicht = hier.length ? '<div class="sz-seg sz-ansicht" role="group" aria-label="' + esc(t('ansichtLabel')) + '">' + [['liste', 'ansichtListe'], ['netz', 'ansichtNetz']].map((o) => '<button type="button" data-stueckansicht="' + o[0] + '" aria-pressed="' + (o[0] === ansicht) + '">' + t(o[1]) + '</button>').join('') + '</div>' : '';
    const einstiege = fassung.length && fassung[0].wege.length > 1 ? '<div class="sz-einstiege" role="group" aria-label="' + esc(t('einstiege')) + '">' + fassung[0].wege.map((w) => '<button type="button" class="' + (w.an ? 'an' : '') + '" aria-pressed="' + w.an + '" data-wahl="" data-nach="' + esc(w.id) + '">' + esc(w.b) + '</button>').join('') + '</div>' : '';
    return pfadHtml(fassung) + '<h3 class="caps">' + t('besetzung') + '</h3><div class="sz-besetzung">' + st.besetzung.map((id) => '<span class="sz-rolle" data-rolle="' + esc(id) + '" style="--mc:' + M.farbe(d, id) + '"><a href="#figur/' + esc(id) + '">' + esc(M.finde(d, id).name) + '</a></span>').join('') +
        (d.figuren.length ? '<button class="sz-rolle sz-pluschip" type="button" id="sz-aufnehmen" aria-label="' + esc(t('aufnehmen')) + '" title="' + esc(t('aufnehmen')) + '">+</button>' : '') + '</div>' +
        '<div class="sz-szenenkopf"><span class="sz-kopflinks"><h3 class="caps">' + t('tSzenen') + '</h3><button class="sz-szenepill" type="button" id="sz-szene-neu" aria-label="' + esc(t('szeneNeu')) + '" title="' + esc(t('szeneNeu')) + '"' + (genug ? '' : ' disabled') + '>+ ' + t('szeneKurz') + '</button></span><span class="sz-kopfrechts">' + einstiege + '</span></div>' + schalterAnsicht + (ansicht === 'netz' ? netzHtml(d, netz, st.id) : (hKey ? '<small class="help">' + t(hKey) + '</small>' : '') + '<div class="sz-kette">' + (baum || '<p class="help">' + t('stueckLeer') + '</p>') + '</div>') + (genug ? '' : '<p class="help">' + t('zweiFiguren') + '</p>') +
        tarnHtml(d, st);
}

/* Folgen unter dem Dialog: alles antippbar zum Korrigieren; jeder Vorschlag wird eine eigene Fortsetzung. */
function folgenHtml(d, s) {
    const f = s.folgen;
    if (!f) return '';
    const v = f.vorschlaege, kind = v.length ? d.szenen.find((k) => k.eltern === s.id && k.zweig === wegTab) : null;
    const auszug = String(f.aenderung || '').split(/(?<=[.!?])\s/)[0];
    const pfeil = (an, x) => '<path class="' + (an ? 'an' : '') + '" d="M150 0 V10 Q150 20 ' + (x < 150 ? '140' : '160') + ' 20 H' + (x < 150 ? x + 10 : x - 10) + ' Q' + x + ' 20 ' + x + ' 30 V34 M' + (x - 5) + ' 29 L' + x + ' 35 L' + (x + 5) + ' 29"/>';
    return '<div id="sz-folgen" class="sz-abschluss"><div class="sz-kopfzeile"><h3>' + t('szeneBeendet') + '</h3><button type="button" class="sz-ik sz-mehr" id="sz-mehr" aria-label="' + t('mehr') + '" title="' + t('mehr') + '">⋯</button></div>' +
        (f.stand !== s.beitraege.length ? '<p class="help">' + t('folgenAlt') + '</p>' : '') +
        '<button type="button" class="sz-vorschau" id="sz-folgenauf"><span><b>' + esc(auszug) + '</b><small>' + t('folgenErinnerungen') + '</small></span><em>›</em></button>' +
        (v.length ? '<svg class="sz-gabel-svg" viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true">' + pfeil(wegTab === 0, 75) + pfeil(wegTab === 1, 225) + '</svg>' +
            '<div class="sz-gabel" role="group">' + v.map((w, i) => '<button type="button" class="sz-weg-knopf" data-wegtab="' + i + '" aria-pressed="' + (i === wegTab) + '">' + 'AB'[i] + ': ' + esc(w.titel) + '</button>').join('') + '</div>' +
            (kind ? '<a class="pill acc sz-glow sz-voll" href="#' + (kind.beitraege.length ? 'dialog' : 'szene') + '/' + esc(kind.id) + '">' + t('wegOeffnen') + '</a>' : '<button class="pill acc sz-glow sz-voll" type="button" data-weg-spielen="' + wegTab + '">' + t('wegWaehlen') + '</button>') : '') + '</div>';
}
/* in Auswahllisten: Name, dahinter die Unterzeile zur Orientierung */
const mitUnterzeile = (f) => (f.unterzeile ? f.name + ' (' + f.unterzeile + ')' : f.name);
/* Figurenwahl: zuerst die Besetzung, dann der übrige Pool (wer von dort gewählt wird, kommt in die Besetzung) */
/* Auswahl: das versteckte select hält den Wert (Daten über data-pfad), sichtbar ist ein Knopf bzw. ein Chip, der ein Blatt öffnet */
function auswahlSelect(titelText, pfad, wert, optionen, leer) {
    return '<select class="sel sz-stueck" data-pfad="' + pfad + '" aria-label="' + esc(titelText) + '" hidden>' + (leer || '') +
        optionen.map((o) => '<option value="' + esc(o[0]) + '"' + (o[0] === wert ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
}
function wahlFeld(titelText, pfad, wert, optionen, leer) {
    const aktuell = optionen.find((o) => o[0] === wert);
    return '<h3 class="caps">' + titelText + '</h3>' + auswahlSelect(titelText, pfad, wert, optionen, leer) +
        '<button type="button" class="sz-mein sz-wahlknopf" data-blatt="' + pfad + '"><span>' + esc(aktuell ? aktuell[1] : (leer ? t('neuerAnfang') : '')) + '</span><em>▾</em></button>';
}
function figurOptionen(d, s, seite) {
    const rollen = (d.stuecke.find((x) => x.id === s.stueck) || { besetzung: [] }).besetzung;
    const name = (f) => f.name || mitUnterzeile(f);
    const opt = d.figuren.filter((f) => rollen.includes(f.id)).concat(d.figuren.filter((f) => !rollen.includes(f.id))).map((f) => [f.id, name(f)]);
    if (!M.finde(d, s[seite])) opt.unshift(['', M.finde(d, s[seite]) ? D.nameVon(d, s, seite) : t('figurWaehlen')]);
    return opt;
}
/* Kompakte Figuren-Zeile: zwei Chips mit Glow in der Figurenfarbe; Tippen öffnet Rollenwahl und „Will heute“ */
function figurChips(d, s) {
    return '<div class="sz-figchips">' + ['a', 'b'].map((x) => auswahlSelect(t(x === 'a' ? 'figurA' : 'figurB'), x, s[x] || '', figurOptionen(d, s, x)) +
        '<button type="button" class="sz-figchip" data-figblatt="' + x + '" style="--mc:' + M.farbe(d, s[x]) + '"><small>' + t(x === 'a' ? 'figurA' : 'figurB') + '</small><b>' + esc(M.finde(d, s[x]) ? D.nameVon(d, s, x) : t('figurWaehlen')) + '</b></button>').join('') + '</div>';
}
function figurBlatt(id, x) {
    const d = M.lesen(), s = holeSzene(d, id), sel = document.querySelector('select[data-pfad="' + x + '"]');
    blattAuf(t(x === 'a' ? 'figurA' : 'figurB'), '<div class="sz-optliste">' + [...sel.options].map((o) => '<button type="button" class="sz-mein' + (o.selected ? ' an' : '') + '" data-opt="' + esc(o.value) + '" data-optpfad="' + x + '"><span><b>' + esc(o.textContent) + '</b></span>' + (o.selected ? '<em>✓</em>' : '') + '</button>').join('') + '</div>' +
        feldHtml(t('heute'), 'heute.' + x, (s.heute || {})[x]) + '<small class="help">' + t('heuteH') + '</small>', true, false);
}
/* Vorgänger wählen: jede Szene des Stücks außer dieser und ihren Fortsetzungen */
function folgtAuf(d, s) {
    const moeglich = d.szenen.filter((x) => x.stueck === s.stueck && x.id !== s.id && !F.linie(d, x).some((v) => v.id === s.id));
    if (!moeglich.length) return '';
    const nr = F.nummern(d, s.stueck);
    return wahlFeld(t('folgtAuf'), 'eltern', s.eltern || '', moeglich.map((x) => [x.id, nr.get(x.id).nr + ' · ' + titel(d, x)]), '<option value="">' + t('neuerAnfang') + '</option>') + '<small class="help">' + t('folgtAufH') + '</small>';
}
/* Anweisung für ein anderes Modell und das Feld für dessen Antwort; die Knöpfe bedient figuren.js wie im Figurenblatt */
const vonAussen = () => '<button class="pill sz-klein sz-jsonknopf sz-aussenknopf" type="button" id="sz-aussenauf"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4H5v16h3M16 4h3v16h-3"/></svg> ' + t('aussen') + '</button>';
/* Gesprächsführung der Szene: vier Stufen, bei „Eigene“ die Einzelregeln; ohne eigene Wahl gilt der Standard */
let gespEigen = false, gespBlatt = '';
function gespraechKarte(d, s, imBlatt) {
    const an = G.gilt(d, s), erbt = G.erbt(s), stufe = G.stufeVon(an), eigen = gespEigen || stufe === 'eigene', aktiv = eigen ? 'eigene' : stufe, L = G.STUFE_TEXT[lang()];
    const regeln = eigen ? '<div class="sz-leise-karte sz-gesp">' + G.REGELN.map((r) => '<button type="button" class="sz-schalterzeile" role="switch" aria-checked="' + an.includes(r.id) + '" data-gesp="' + r.id + '"><span class="sz-gtext"><b>' + esc(lang() === 'de' ? r.de : r.en) + '</b><small>' + esc(lang() === 'de' ? r.hDe : r.hEn) + '</small></span><span class="sw"><input type="checkbox" tabindex="-1" aria-hidden="true"' + (an.includes(r.id) ? ' checked' : '') + '><i></i></span></button>').join('') + '</div>' : '';
    return (imBlatt ? '' : '<h3 class="caps">' + t('gespraech') + '</h3>') + '<small class="help sz-gespintro">' + t('gespraechH') + '</small>' +
        '<div class="sz-seg" role="group" aria-label="' + t('gespraech') + '">' + G.STUFE_IDS.map((x) => '<button type="button" data-gstufe="' + x + '" aria-pressed="' + (x === aktiv) + '">' + esc(L[x][0]) + '</button>').join('') + '</div>' +
        '<small class="help">' + esc(L[aktiv][1]) + (erbt ? ' · ' + t('gespWie') : '') + '</small>' +
        (L[aktiv][2] ? '<small class="sz-beispiel">' + t('gespBeispiel') + ' ' + esc(L[aktiv][2]) + '</small>' : '') + regeln +
        '<div class="sz-gesp-links"><button class="sz-leise" type="button" id="sz-gesp-merken">' + t('gespMerken') + '</button>' + (erbt ? '' : '<button class="sz-leise" type="button" id="sz-gesp-erbt">' + t('gespWieStandard') + '</button>') + '</div>';
}
/* Gespräch ändern: speichern, bei laufender Szene eine Regie-Notiz setzen (eine vorhandene Notiz am Ende wird ersetzt), neu zeichnen */
async function gespSetzen(id, liste) {
    const l = lang();
    await ui.schreiben((x) => {
        const z = holeSzene(x, id), alt = G.gilt(x, z);
        if (liste === null) delete z.gespraech; else z.gespraech = liste;
        const neu = G.gilt(x, z);
        if (z.beitraege.length && !G.gleich(alt, neu)) {
            const text = G.notiz(neu, l), letzte = z.beitraege[z.beitraege.length - 1];
            if (letzte && letzte.gesp) { letzte.text = text; } else z.beitraege.push({ wer: 'regie', text, gesp: true });
        }
    });
    gespNeu(id);
}
function gespNeu(id) {
    ui.nachziehen();
    if (gespBlatt === id && !$('sz-exblatt').hidden) { const d = M.lesen(); $('sz-exinhalt').innerHTML = gespraechKarte(d, holeSzene(d, id), true); }
}
function gespBlattAuf(id) {
    const d = M.lesen(); gespBlatt = id;
    $('sz-exblatt').classList.add('kompakt'); $('sz-extitel').textContent = t('gespraech'); $('sz-exinhalt').innerHTML = gespraechKarte(d, holeSzene(d, id), true);
}
export function vorbereiten(d, s) {
    const laenge = ['', 'kurz', 'mittel', 'lang'];
    return wegzeile(d, s) + figurChips(d, s) + ui.lese(s, 'titel', t('titelSzene')) + ui.lese(s, 'lage', t('lage'), t('lageH')) +
        '<div class="sz-paar">' + ui.lese(s, 'ort', t('ort')) + ui.lese(s, 'zeit', t('zeit')) + '</div>' +
        folgtAuf(d, s) +
        '<div class="sz-leise-karte">' + schalter('sz-fremd', s.fremd, 'fremd') + '<small class="help">' + t('fremdH') + '</small></div>' + vonAussen() +
        gespraechKarte(d, s) + '<h3 class="caps">' + t('beitrag') + '</h3><select class="sel sz-stueck" data-pfad="laenge" aria-label="' + t('beitrag') + '" hidden>' + laenge.map((x) => '<option value="' + x + '"' + (x === (s.laenge || '') ? ' selected' : '') + '>' + t('l_' + (x || 'figur')) + '</option>').join('') + '</select>' +
        '<div class="sz-seg" role="group" aria-label="' + t('beitrag') + '">' + laenge.map((x) => '<button type="button" data-laenge="' + x + '" aria-pressed="' + (x === (s.laenge || '')) + '">' + t('lk_' + (x || 'figur')) + '</button>').join('') + '</div><small class="help" id="sz-laenge-hilfe">' + t('l_' + (s.laenge || 'figur')) + '</small>' +
        '<p class="sz-ende">' + (frisch && frisch.id === s.id && s.eltern && !s.beitraege.length && astVon(d, s).length === 1 ? '<button class="sz-leise" type="button" id="sz-verwerfen">' + t('verwerfenZurueck') + '</button> ' : '') + '<button class="sz-leise" type="button" id="sz-szene-weg">' + t(astVon(d, s).length > 1 ? 'astWeg' : 'szeneWeg') + '</button></p>' +
        '<div class="sz-startleiste">' + (s.a === s.b ? '<p class="help">' + t('gleich') + '</p>' : '<a class="pill acc sz-glow sz-voll" href="#dialog/' + esc(s.id) + '">' + t('dialogAuf') + '</a>') + '</div>';
}

/* Handlung kursiv und gedämpft in eigener Zeile, Rede darunter in Anführungszeichen (nur Anzeige, der gespeicherte Text bleibt unverändert) */
const inhaltHtml = (text, name) => D.teile(D.handlungMarkieren(text, name)).map((x) => (x.tat ? '<i class="sz-tat">' + esc(x.text) + '</i>' : '<span class="sz-rede">' + (/^["„“»]/.test(x.text) ? esc(x.text) : '„' + esc(x.text) + '“') + '</span>')).join('');
function beitrag(d, s, b, i) {
    const werkzeug = i === offen && !lauf ? '<div class="sz-tun"><button class="pill sz-klein" type="button" data-b="text">' + t('bearbeiten') + '</button>' + (b.wer !== 'regie' || b.von ? '<button class="pill sz-klein" type="button" data-b="neu">' + t('neuErzeugen') + '</button>' : '') + (b.wer !== 'regie' ? '<button class="pill sz-klein" type="button" data-b="kopie">' + t('kopieren') + '</button>' : '') + '<button class="pill danger sz-klein" type="button" data-b="weg">' + t('weg') + '</button></div>' : '';
    if (b.wer === 'regie') return '<div class="sz-zug regie" data-zug="' + i + '"><small>' + (b.von ? t('erzaehlerZug') : b.an ? t('nurAn', { n: esc(D.nameVon(d, s, b.an)) }) : t('regie')) + '</small><div>' + esc(b.text) + '</div>' + werkzeug + '</div>';
    return '<div class="sz-zug ' + b.wer + '" data-zug="' + i + '" style="--mc:' + M.farbe(d, s[b.wer]) + '"><small>' + esc(D.nameVon(d, s, b.wer)) + '</small><div>' + inhaltHtml(b.text, D.nameVon(d, s, b.wer)) + '</div>' + werkzeug + '</div>';
}
/* wer bei „Weiter“ anfängt; ein noch nicht eingeworfener Entwurf zählt schon mit */
function erste(d, s) {
    const probe = entwurf ? Object.assign({}, s, { beitraege: s.beitraege.concat({ wer: 'regie', text: entwurf, an: adressat }) }) : s;
    const x = D.naechster(probe, d);
    return getauscht ? D.andere(x) : x;
}
export function dialog(d, s) {
    const bereit = M.finde(d, s.a) && M.finde(d, s.b) && s.a !== s.b;
    const laeuft = lauf && lauf.id === s.id;
    const runden = d.einstellungen.runden, begonnen = s.beitraege.some((b) => b.wer !== 'regie');
    return wegzeile(d, s) + '<small class="help">' + esc([s.ort, s.zeit].filter(Boolean).join(' · ')) + '</small><div id="sz-verlauf">' + s.beitraege.map((b, i) => beitrag(d, s, b, i)).join('') +
        (laeuft && lauf.seite === 'r' ? '<div class="sz-zug regie laeuft"><small>' + t('erzaehlerZug') + '</small><div id="sz-strom">' + (lauf.text ? esc(lauf.text) : t('schreibt')) + '</div></div>' : '') +
        (laeuft && lauf.seite !== 'e' && lauf.seite !== 'r' ? '<div class="sz-zug ' + lauf.seite + ' laeuft" style="--mc:' + M.farbe(d, s[lauf.seite]) + '"><small>' + esc(D.nameVon(d, s, lauf.seite)) + '</small><div id="sz-strom">' + (lauf.text ? inhaltHtml(lauf.text, D.nameVon(d, s, lauf.seite)) : t('schreibt')) + '</div></div>' : '') +
        '</div>' + '' +
        (laeuft && lauf.seite === 'e' ? '<p class="help">' + t('erzaehlerSchreibt') + '</p>' : folgenHtml(d, s)) +
        (bereit && !laeuft && ['a', 'b'].every((x) => s.beitraege.some((b) => b.wer === x)) ? (s.folgen ? '' : '<button class="pill sz-plus" type="button" id="sz-ende">' + t('szeneEnde') + '</button>') : '') +
        (bereit ? '' : '<p class="help">' + t('figurFehlt') + '</p>') + ui.hinweis() +
        cockpit(d, s, bereit, laeuft, begonnen, runden);
}

/* Schlanke Leiste unten: Regie, Erzähler, Runden, Tauschen, Play/Halt (Beschluss 18.12.2026) */
const ik = (pfad) => '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + pfad + '</svg>';
const rundenText = (n) => (n === 0 ? '1A' : n + '×');
const taste = (id, inhalt, label, klasse) => '<button type="button" class="sz-taste' + (klasse || '') + '" id="' + id + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + inhalt + '<small>' + esc(label) + '</small></button>';
/* Kürzel für den Startknopf: so viele Buchstaben, wie nötig sind, um die andere Figur der Szene zu unterscheiden (Reiner/Renate: Rei/Ren), höchstens 3 */
function kuerzel(name, andere) {
    const w = Array.from(name || '?'), o = Array.from(andere || '').join('').toLowerCase();
    let n = 1;
    while (n < 3 && n < w.length && o.startsWith(w.slice(0, n).join('').toLowerCase())) n++;
    const k = w.slice(0, n);
    return k[0].toUpperCase() + k.slice(1).join('').toLowerCase();
}
function cockpit(d, s, bereit, laeuft, begonnen, runden) {
    const seite = erste(d, s), init = kuerzel(D.rufname(D.nameVon(d, s, seite)), D.rufname(D.nameVon(d, s, seite === 'a' ? 'b' : 'a')));
    const rn = t(runden === 0 ? 'antwort1' : runden === 1 ? 'runde' : 'runden', { n: runden });
    const aus = (h) => (bereit && !laeuft ? h : h.replace('<button ', '<button disabled '));
    return '<div class="sz-leiste"><p class="help" id="sz-meldung" aria-live="polite">' + esc(meldung) + '</p>' +
        '<div class="sz-chassis"><div class="sz-tasten">' +
        taste('sz-regie', ik('<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>'), t('regie'), entwurf ? ' punkt' : '') +
        aus(taste('sz-erzaehler', ik('<path d="M3 5h7a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H3z"/><path d="M21 5h-7a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h7z"/>'), t('erzaehlerZug'))) +
        '<div class="sz-rwrap">' + (rundenMenue ? '<div class="sz-pullout" id="sz-runden-pullout" role="menu">' + [3, 2, 1, 0].map((n) => '<button type="button" role="menuitem" data-runden="' + n + '" aria-pressed="' + (n === runden) + '" title="' + esc(t(n === 0 ? 'antwort1' : n === 1 ? 'runde' : 'runden', { n })) + '">' + rundenText(n) + '</button>').join('') + '</div>' : '') + taste('sz-runden', '<b class="sz-wert">' + rundenText(runden) + '</b>', t('rundenL'), '').replace('title="' + esc(t('rundenL')) + '"', 'title="' + esc(t('rundenL') + ': ' + rn) + '" aria-expanded="' + rundenMenue + '"') + '</div>' +
        (laeuft ? '' : taste('sz-tausch', ik('<path d="M7 7h12l-3-3M17 17H5l3 3"/>'), t('tauschK'), bereit ? '' : ' aus').replace('title="' + esc(t('tauschK')) + '"', 'title="' + esc(t('tausch')) + '"').replace('class="sz-taste', bereit ? 'class="sz-taste' : 'disabled class="sz-taste')) +
        '</div>' +
        (laeuft ? '<button type="button" class="sz-play halt" id="sz-halt" aria-label="' + t('halt') + '" title="' + t('halt') + '"><b>■</b></button>'
            : '<button type="button" class="sz-play" id="sz-weiter" style="--mc:' + (bereit ? M.farbe(d, s[seite]) : 'var(--muted)') + '" aria-label="' + t(begonnen ? 'weiter' : 'starten') + (bereit ? ': ' + esc(D.rufname(D.nameVon(d, s, seite))) : '') + '"' + (bereit ? '' : ' disabled') + '><b>' + esc(init) + '</b>' + ik('<path d="M7 5l12 7-12 7z" fill="currentColor"/>') + '</button>') +
        '</div></div>';
}

/* Empfänger der Regie als Pillen (das versteckte Auswahlfeld hält den Wert) */
function empfaenger(d, s) {
    const x = [['', t('beide')], ['a', D.nameVon(d, s, 'a')], ['b', D.nameVon(d, s, 'b')]];
    return '<div class="sz-an sz-an-voll" role="group" aria-label="' + t('anWen') + '">' + x.map((v) => '<button type="button" class="pill sz-klein" data-an="' + v[0] + '" aria-pressed="' + (v[0] === adressat) + '"' + (v[0] ? ' style="--mc:' + M.farbe(d, s[v[0]]) + '"' : '') + '>' + esc(v[1]) + '</button>').join('') + '</div>';
}
/* Regieblatt von unten: Empfänger, Text, „Setzen“ / „Setzen & los“; der Entwurf bleibt beim Schließen erhalten */
export function regieAuf(id) {
    const d = M.lesen(), s = holeSzene(d, id);
    $('sz-exblatt').classList.add('kompakt');
    $('sz-extitel').textContent = t('regie'); $('sz-exzu').setAttribute('aria-label', t('schliessen'));
    $('sz-exinhalt').innerHTML = '<button class="pill sz-klein sz-gespauf" type="button" id="sz-gesp-auf">' + t('gespraech') + ': ' + esc(G.STUFE_TEXT[lang()][G.stufeVon(G.gilt(d, s))][0]) + ' ›</button>' + empfaenger(d, s) + '<textarea class="inp sz-rtext sz-auto" id="sz-rtext" rows="3" aria-label="' + t('regie') + '" placeholder="' + esc(t('regieFeld')) + '"></textarea>' +
        '<div class="sz-zeile"><button class="pill sz-glow" type="button" id="sz-regie-ok">' + t('setzen') + '</button><button class="pill acc sz-glow" type="button" id="sz-regie-los">' + t('setzenLos') + '</button></div>';
    const tx = $('sz-rtext'); tx.value = entwurf;
    tx.addEventListener('input', () => { autoHoehe(tx); entwurf = tx.value; const k = $('sz-regie'); if (k) k.classList.toggle('punkt', !!entwurf.trim()); });
    $('sz-exblatt').hidden = false; history.pushState({ ex: 1 }, ''); autoHoehe(tx); tx.focus();
}
/* neu zeichnen, Adressat der Regie behalten; `unten` scrollt zum Ende */
function male(unten) {
    ui.nachziehen();
    if (unten) window.scrollTo(0, document.body.scrollHeight);
}
/* Der Regie-Entwurf entsteht im Bearbeitungsblatt und steht bis zum Einwerfen im Feld unten. */
export const regieEntwurf = () => entwurf;
export function regieSetzen(text) { entwurf = String(text).trim(); getauscht = false; male(); }
async function einwerfen(id) {
    const text = entwurf.trim(), an = adressat;
    if (!text) return true;
    if (!await ui.schreiben((d) => { holeSzene(d, id).beitraege.push(Object.assign({ wer: 'regie', text }, an ? { an } : {})); })) return false;
    entwurf = ''; adressat = ''; male(true);
    return true;
}
export function halt() { if (lauf) lauf.ab.abort(); lauf = null; }
export function verlassen() { zuletztAktiv = null; if (frisch && location.hash !== '#szene/' + frisch.id) frisch = null; halt(); wegTab = 0; blattNachziehen = false; exportZu(); runter.hidden = true; rundenMenue = false; offen = -1; meldung = ''; entwurf = ''; adressat = ''; getauscht = false; }

/* Schwebender „Zum Ende“-Knopf: Wer während der Erzeugung nach oben liest, wird nicht mehr nach unten gezogen (zeigen() scrollt nur am Ende mit) */
const runter = document.createElement('button');
runter.type = 'button'; runter.id = 'sz-runter'; runter.className = 'pill acc'; runter.hidden = true;
document.body.appendChild(runter);
runter.addEventListener('click', () => { window.scrollTo(0, document.body.scrollHeight); runter.hidden = true; });
window.addEventListener('scroll', () => {
    runter.hidden = !(lauf && lauf.seite !== 'e' && document.body.scrollHeight - window.innerHeight - window.scrollY > 160);
    if (!runter.hidden) runter.textContent = '↓ ' + t('zumEnde');
}, { passive: true });
let wegTab = 0, rundenMenue = false, blattNachziehen = false;      // welcher Weg (A/B) im Abschluss gezeigt wird
export function exportAuf(id) {
    const d = M.lesen(), s = holeSzene(d, id);
    $('sz-extitel').textContent = t('exportT'); $('sz-exzu').setAttribute('aria-label', t('schliessen'));
    $('sz-exblatt').classList.add('kompakt'); $('sz-exinhalt').innerHTML = exportHtml(d, s); $('sz-exblatt').hidden = false; history.pushState({ ex: 1 }, '');
}
export const exportZu = () => {
    const n = blattNachziehen; blattNachziehen = false; gespBlatt = ''; $('sz-exblatt').hidden = true;
    if (n) ui.nachziehen();
};
/* Textfelder in Blättern wachsen mit ihrem Inhalt (kein innerer Scrollbalken) */
export function autoHoehe(el) { el.style.height = 'auto'; el.style.height = (el.scrollHeight + el.offsetHeight - el.clientHeight) + 'px'; }
export const exBlatt = (...a) => blattAuf(...a);
function blattAuf(titelText, html, nachziehen, kompakt) {
    $('sz-exblatt').classList.toggle('kompakt', !!kompakt);
    $('sz-extitel').textContent = titelText; $('sz-exzu').setAttribute('aria-label', t('schliessen'));
    $('sz-exinhalt').innerHTML = html; $('sz-exblatt').hidden = false; history.pushState({ ex: 1 }, '');
    blattNachziehen = !!nachziehen; document.querySelectorAll('#sz-exinhalt .sz-auto').forEach(autoHoehe);
}
const feldHtml = (label, pfad, wert) => '<label class="sz-feld"><span class="caps">' + esc(label) + '</span><textarea class="inp sz-auto" rows="1" data-pfad="' + esc(pfad) + '" aria-label="' + esc(label) + '">' + esc(wert || '') + '</textarea></label>';
/* schreibt die Felder des Folgen-Blatts ausdrücklich (nicht nur beim Verlassen eines Feldes) */
async function folgenSpeichern(id, leeren) {
    const felder = [...document.querySelectorAll('#sz-exinhalt textarea[data-pfad^="folgen."]')].map((x) => [x.dataset.pfad.split('.'), x.value]);
    await ui.schreiben((d) => {
        const f = holeSzene(d, id).folgen;
        if (!f) return;
        felder.forEach(([p, v]) => { if (p[1] === 'aenderung') f.aenderung = v; else if (p[1] === 'erinnerung') { f.erinnerung = f.erinnerung || {}; f.erinnerung[p.slice(2).join('.')] = v; } });
    });
    if (leeren) { const m = document.getElementById('sz-meldung'); if (m) m.textContent = ''; }
}
function folgenAuf(id) {
    const d = M.lesen(), s = holeSzene(d, id), f = s.folgen;
    blattAuf(t('folgenErinnerungen'), (f.stand !== s.beitraege.length ? '<p class="help">' + t('folgenAlt') + '</p>' : '') + feldHtml(t('aenderung'), 'folgen.aenderung', f.aenderung) +
        ['a', 'b'].map((x) => feldHtml(t('erinnerung', { n: D.nameVon(d, s, x) }), 'folgen.erinnerung.' + s[x], (f.erinnerung || {})[s[x]])).join('') + '<small class="help">' + t('erinnerungH') + '</small>' + '<div class="sz-reihe"><button class="pill sz-klein" type="button" id="sz-folgen-leer">' + t('folgenLeeren') + '</button><button class="pill sz-klein sz-ok" type="button" id="sz-folgen-ok">' + t('speichern') + '</button></div>', true);
}
function wegAuf(id, i) {
    const d = M.lesen(), s = holeSzene(d, id), v = s.folgen && s.folgen.vorschlaege[i];
    if (!v) return;
    const p = 'folgen.vorschlaege.' + i + '.';
    blattAuf('AB'[i] + ': ' + v.titel, feldHtml(t('erzaehlung'), p + 'text', v.text) + feldHtml(t('ort'), p + 'ort', v.ort) + feldHtml(t('zeit'), p + 'zeit', v.zeit) + feldHtml(t('naechsteLage'), p + 'lage', v.lage), true);
}
function mehrAuf(id) {
    const eintrag = (idd, text, icon) => '<div class="sz-eintragzeile">' + ik(icon) + '<button type="button" class="sz-eintrag" id="' + idd + '">' + text + '</button></div>';
    blattAuf(t('mehr'), eintrag('sz-folgen-kopie', t('folgenKopie'), '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>') +
        eintrag('sz-ende', t('folgenNeu'), '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>') + '<small class="help">' + t('neuHinweis') + '</small>', false, true);
}
const holeSzene = (d, id) => d.szenen.find((s) => s.id === id);
/* die Szene und alles, was auf ihr aufbaut */
const astVon = (d, s) => d.szenen.filter((x) => x.id === s.id || F.linie(d, x).some((v) => v.id === s.id));
/* Einschub des Erzählers: am Ende anhängen oder die Stelle `index` ersetzen; der Regie-Entwurf dient als Hinweis */
function erzaehlen(id, index) {
    const an = adressat, hinweis = entwurf;
    laufen(id, async (mein) => {
        const d = M.lesen(), s = holeSzene(d, id), ersetzt = index !== undefined;
        Object.assign(mein, { seite: 'r', text: '' });
        male(!ersetzt);
        const messages = F.einschub(d, s, ersetzt ? index : s.beitraege.length, hinweis, lang());
        const text = (await anfragen(d, s, 'erzaehler', messages, (x) => { mein.text = x; if ($('sz-strom') && lauf === mein) $('sz-strom').textContent = x; }, mein.ab.signal)).replace(/\*/g, '').trim();
        if (lauf !== mein || !text) return;
        await ui.schreiben((dd) => {
            const ss = holeSzene(dd, id), alt = ersetzt ? ss.beitraege[index] : { an };
            const b = Object.assign({ wer: 'regie', von: 'erzaehler', text, modell: M.modellVon(dd, 'erzaehler') }, alt.an ? { an: alt.an } : {});
            if (ersetzt) ss.beitraege[index] = b; else ss.beitraege.push(b);
        });
        entwurf = ''; getauscht = false;
    });
}
/* einen Beitrag erzeugen: am Ende anhängen oder die Stelle `index` ersetzen */
async function erzeugen(mein, id, seite, index) {
    const d = M.lesen(), s = holeSzene(d, id), ersetzt = index !== undefined;
    const { vermittler, model } = M.teileModell(M.modellVon(d, s[seite])), temperature = M.temperaturVon(d, s[seite]);
    Object.assign(mein, { seite, text: '' });
    male(!ersetzt);
    const messages = D.nachrichten(d, s, seite, ersetzt ? index : s.beitraege.length, lang());
    const zeigen = (x) => {
        mein.text = x;
        const el = $('sz-strom');
        if (el && lauf === mein) { const amEnde = window.innerHeight + window.scrollY >= document.body.scrollHeight - 80; el.innerHTML = inhaltHtml(x, D.nameVon(d, s, seite)); if (amEnde) window.scrollTo(0, document.body.scrollHeight); }
    };
    const text = await anfragen(d, s, s[seite], messages, zeigen, mein.ab.signal);
    if (lauf !== mein) return false;
    await ui.schreiben((dd) => {
        const ss = holeSzene(dd, id), b = { wer: seite, text: D.entdoppeln(dd, ss, seite, ersetzt ? index : ss.beitraege.length, D.saeubern(text, D.nameVon(dd, ss, seite))), modell: model + ' (' + M.VERMITTLER[vermittler] + (temperature === undefined ? '' : ', T ' + temperature.toFixed(1)) + ')' };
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
    lauf = null; runter.hidden = true;
    if (location.hash === '#dialog/' + id) male(!!meldung);
}
/* „Szene beenden“: der Erzähler schreibt die Folgen; schon gespielte Wege bleiben bestehen. */
function beenden(id) {
    laufen(id, async (mein) => {
        Object.assign(mein, { seite: 'e', text: '' });
        male(true);
        await holeFolgen(id, mein.ab.signal, () => lauf === mein);
    });
}
/* die Folgen einer Szene beim Erzähler holen und speichern; `gilt` sagt, ob die Antwort noch gebraucht wird */
async function holeFolgen(id, signal, gilt) {
    const d = M.lesen(), s = holeSzene(d, id);
    const text = await anfragen(d, s, 'erzaehler', F.nachrichten(d, s, lang()), () => {}, signal);
    if (!gilt()) return;
    const folgen = F.lese(text, s);
    if (!folgen) throw Object.assign(new Error('format'), { art: 'format' });
    folgen.modell = M.modellVon(d, 'erzaehler');
    await ui.schreiben((dd) => {
        const alt = holeSzene(dd, id).folgen;      // schon gespielte Wege behalten ihren Vorschlag, sonst passt „Weg öffnen“ nicht mehr
        if (alt) dd.szenen.filter((k) => k.eltern === id && alt.vorschlaege[k.zweig]).forEach((k) => { folgen.vorschlaege[k.zweig] = alt.vorschlaege[k.zweig]; });
        holeSzene(dd, id).folgen = folgen;
    });
}
/* Jede Anfrage geht hier durch: Namen des Stücks tarnen und die Antwort zurückübersetzen */
async function anfragen(d, szene, wer, messages, zeigen, signal) {
    const tarn = T.tarnung(d, d.stuecke.find((x) => x.id === szene.stueck), lang());
    if (!tarn) return vermittle(d, wer, messages, zeigen, signal);
    const roh = await vermittle(d, wer, tarn.nachrichten(messages), (x) => zeigen(tarn.zeigen(x, true)), signal), p = tarn.pruefe(roh);
    meldung = [p.echt.length ? t('tarnEcht', { n: p.echt.join(', ') }) : '', p.rest.length ? t('tarnRest', { n: p.rest.join(', ') }) : ''].filter(Boolean).join(' ') || meldung;
    return tarn.zeigen(roh);
}
/* eine Anfrage beim Vermittler des gewählten Modells; wer = Figur-Kennung oder 'erzaehler' */
function vermittle(d, wer, messages, zeigen, signal) {
    const { vermittler, model } = M.teileModell(M.modellVon(d, wer)), temperature = M.temperaturVon(d, wer);
    if (!model) throw Object.assign(new Error('modell'), { art: 'modell' });
    if (vermittler === 'google') return sendenGoogle(P, model, messages, zeigen, signal, temperature);
    const teil = d.einstellungen.zdr ? { model, provider: { zdr: true } } : { model };
    if (temperature !== undefined) teil.temperature = temperature;
    return senden(P, teil, messages, zeigen, signal);
}
/* „Weiter“: n Runden, je Runde beide einmal */
function weiter(id, anfang) {
    laufen(id, async (mein) => {
        const n = M.lesen().einstellungen.runden * 2 || 1;
        for (let i = 0; i < n && lauf === mein; i++) if (!await erzeugen(mein, id, i ? D.naechster(holeSzene(M.lesen(), id), M.lesen()) : anfang)) return;
    });
}

/* Klicks der Szenenansichten; true, wenn erledigt */
export async function klick(b, o, e) {
    const id = o.id;
    if (rundenMenue && b.id !== 'sz-runden' && b.dataset.runden === undefined) { rundenMenue = false; const m = document.querySelector('.sz-pullout'); if (m) m.remove(); }
    if (b.id === 'sz-export') exportAuf(id);
    else if (b.id === 'sz-exzu') history.back();
    else if (b.dataset.wegtab !== undefined) { wegTab = Number(b.dataset.wegtab); ui.nachziehen(); wegAuf(id, wegTab); }
    else if (b.dataset.seg) {
        const [sid, wert] = b.dataset.seg.split('|'), sel = $(sid); sel.value = wert; sel.dispatchEvent(new Event('change', { bubbles: true }));
        b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }
    else if (b.dataset.figblatt) figurBlatt(id, b.dataset.figblatt);
    else if (b.id === 'sz-folgenauf') folgenAuf(id);
    else if (b.id === 'sz-folgen-ok') { await folgenSpeichern(id, false); history.back(); }
    else if (b.id === 'sz-folgen-leer') { if (!ui.sicher(b, t('folgenLeerSicher'))) return true; document.querySelectorAll('#sz-exinhalt textarea[data-pfad]').forEach((x) => { x.value = ''; autoHoehe(x); }); await folgenSpeichern(id, true); }
    else if (b.id === 'sz-mehr') mehrAuf(id);
    else if (b.dataset.an !== undefined) { adressat = b.dataset.an; getauscht = false; document.querySelectorAll('[data-an]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.an === adressat))); }
    else if (b.dataset.gstufe) { if (b.dataset.gstufe === 'eigene') { gespEigen = true; gespNeu(id); } else { gespEigen = false; await gespSetzen(id, G.STUFEN[b.dataset.gstufe].slice()); } }
    else if (b.dataset.gesp) { const x = M.lesen(); await gespSetzen(id, G.umschalten(G.gilt(x, holeSzene(x, id)), b.dataset.gesp)); }
    else if (b.id === 'sz-gesp-erbt') { gespEigen = false; await gespSetzen(id, null); }
    else if (b.id === 'sz-gesp-merken') { await ui.schreiben((x) => { x.einstellungen.gespraech = G.gilt(x, holeSzene(x, id)); delete holeSzene(x, id).gespraech; }); gespNeu(id); }
    else if (b.id === 'sz-gesp-auf') gespBlattAuf(id);
    else if (b.dataset.laenge !== undefined) { const sel = document.querySelector('select[data-pfad="laenge"]'); sel.value = b.dataset.laenge; sel.dispatchEvent(new Event('change', { bubbles: true })); }
    else if (b.dataset.blatt) {      // Auswahlblatt: Optionen des versteckten select als Liste
        const sel = document.querySelector('select[data-pfad="' + b.dataset.blatt + '"]');
        $('sz-extitel').textContent = sel.getAttribute('aria-label'); $('sz-exzu').setAttribute('aria-label', t('schliessen'));
        $('sz-exinhalt').innerHTML = [...sel.options].map((o) => '<button type="button" class="sz-mein' + (o.selected ? ' an' : '') + '" data-opt="' + esc(o.value) + '" data-optpfad="' + esc(b.dataset.blatt) + '"><span><b>' + esc(o.textContent) + '</b></span>' + (o.selected ? '<em>✓</em>' : '') + '</button>').join('');
        $('sz-exblatt').hidden = false; history.pushState({ ex: 1 }, '');
    } else if (b.dataset.opt !== undefined) {
        const sel = document.querySelector('select[data-pfad="' + b.dataset.optpfad + '"]'); sel.value = b.dataset.opt; sel.dispatchEvent(new Event('change', { bubbles: true })); exportZu();      // erst melden, dann das Blatt schließen: schließen zeichnet die Seite neu und löste das select vom Dokument
    }
    else if (b.dataset.erinnern) await erinnern(b.dataset.erinnern);
    else if (b.id === 'sz-tarn-neu') { if (await tarnAendern(id, (z) => z.push({ klar: '', ersatz: '' }))) ui.nachziehen(); }
    else if (b.dataset.vorschlag !== undefined) {
        if (await tarnAendern(id, (z) => {
            const liste = T.VORRAT[b.dataset.art], zeile = z[Number(b.dataset.vorschlag)], belegt = new Set(z.flatMap((x) => [x.klar, x.ersatz]));
            const ab = liste.indexOf(zeile.ersatz) + 1;
            zeile.ersatz = liste.map((x, i) => liste[(ab + i) % liste.length]).find((x) => !belegt.has(x)) || zeile.ersatz;
        })) ui.nachziehen();
    } else if (b.dataset.tnWeg !== undefined) { if (await tarnAendern(id, (z) => z.splice(Number(b.dataset.tnWeg), 1))) ui.nachziehen(); }
    else if (b.id === 'sz-szene-neu') {
        const d = M.lesen(), rollen = d.stuecke.find((x) => x.id === id).besetzung;
        const s = Object.assign(M.neueSzene(rollen[0] || '', rollen[1] || ''), { stueck: id });      // nur die Besetzung des Stücks; fehlt jemand, wählt man ihn in der Szene (kein stilles Auffüllen aus dem Pool)
        if (await ui.schreiben((dd) => { dd.szenen.push(s); M.besetze(dd, id, s.a); M.besetze(dd, id, s.b); })) location.hash = 'szene/' + s.id;
    } else if (b.id === 'sz-szene-weg') {      // mit der Szene geht ihr ganzer Ast (Beschluss 17.12.2026)
        const d = M.lesen(), ast = astVon(d, holeSzene(d, id)), zurueck = 'stueck/' + holeSzene(d, id).stueck;
        if (!ui.sicher(b, ast.length > 1 ? t('astWegSicher', { n: ast.length }) : t('szeneWegSicher'))) return true;
        if (await ui.schreiben((dd) => { const weg = new Set(astVon(dd, holeSzene(dd, id)).map((s) => s.id)); dd.szenen = dd.szenen.filter((s) => !weg.has(s.id)); })) location.hash = zurueck;
    } else if (b.dataset.wahl !== undefined) {
        const vor = b.dataset.wahl, nach = b.dataset.nach;
        if (!nach) location.hash = 'dialog/' + vor;      // ungespielter Weg: dort steht „Diesen Weg spielen“
        else if (await ui.schreiben((d) => { const st = d.stuecke.find((x) => x.id === id); st.wahl = Object.assign({}, st.wahl, { [vor]: nach }); })) ui.nachziehen();
    } else if (b.id === 'sz-ende') { if (!holeSzene(M.lesen(), id).folgen || ui.sicher(b, t('neuSchreibenSicher'))) { if (!$('sz-exblatt').hidden) { blattNachziehen = false; history.back(); } beenden(id); } }
    else if (b.dataset.wegSpielen) await spieleWeg(id, Number(b.dataset.wegSpielen), '#dialog/' + id);
    else if (b.dataset.stueckansicht) { zuletztAktiv = null; await ui.schreiben((dd) => { dd.einstellungen.stueckAnsicht = b.dataset.stueckansicht === 'netz' ? 'netz' : 'liste'; }); ui.nachziehen(); }
    else if (b.dataset.netzSzene) {
        const d = M.lesen(), x = holeSzene(d, b.dataset.netzSzene), st = x && d.stuecke.find((y) => y.id === x.stueck);
        if (!x || !st) return true;
        if (b.classList.contains('an')) { location.hash = (x.beitraege.length ? 'dialog' : 'szene') + '/' + x.id; return true; }
        /* 1. Tipp auf einen nicht aktiven Knoten: Weg wählen (Netz bleibt stehen, nur der Glanz wandert); 2. Tipp öffnet */
        const sl = (document.querySelector('.sz-netz-wrap') || {}).scrollLeft || 0, vorher = aktiveKanten(N.baue(d, st));
        if (!await ui.schreiben((dd) => { F.merkeWeg(dd, x.id); })) return true;
        zuletztAktiv = { stueck: st.id, kanten: vorher }; ui.nachziehen();
        const w = document.querySelector('.sz-netz-wrap'); if (w) w.scrollLeft = sl;
        setTimeout(() => { zuletztAktiv = null; }, 600);
    }
    else if (b.dataset.netzNeu) { const [vorId, idx] = b.dataset.netzNeu.split('|'), i = Number(idx); if (vorId && Number.isInteger(i) && i >= 0) await spieleWeg(vorId, i, '#stueck/' + id); }
    else if (b.id === 'sz-verwerfen') {
        const d = M.lesen(), x = holeSzene(d, id);
        if (!frisch || frisch.id !== id || !x) return true;
        if (snapVon(x) !== frisch.snap && !ui.sicher(b, t('verwerfenSicher'))) return true;
        const z = frisch.zurueck, eltern = x.eltern;
        if (await ui.schreiben((dd) => { dd.szenen = dd.szenen.filter((y) => y.id !== id); const s2 = dd.stuecke.find((y) => y.id === x.stueck); if (s2 && s2.wahl && s2.wahl[eltern] === id) delete s2.wahl[eltern]; })) { frisch = null; location.hash = z; }
    } else if (b.id === 'sz-folgen-kopie') {
        const f = holeSzene(M.lesen(), id).folgen;
        const x = [f.aenderung].concat(f.vorschlaege.map((v, i) => 'AB'[i] + ': ' + v.titel + '\n' + v.text)).filter(Boolean).join('\n\n');
        try { await Heinz.copy(x); b.textContent = t('einfKopiert'); } catch (er) { $('sz-meldung').textContent = t('einfKeinZugriff'); }
    } else if (b.id === 'sz-weiter') {
        const d = M.lesen(), anfang = erste(d, holeSzene(d, id));
        getauscht = false;
        if (await einwerfen(id)) weiter(id, anfang);
    }
    else if (b.id === 'sz-tausch') { getauscht = !getauscht; male(); }
    else if (b.id === 'sz-halt') { halt(); male(); }
    else if (b.id === 'sz-regie-ok') { getauscht = false; exportZu(); if (await einwerfen(id)) history.back(); }
    else if (b.id === 'sz-regie-los') { getauscht = false; const d = M.lesen(), anfang = erste(d, holeSzene(d, id)); exportZu(); history.back(); if (await einwerfen(id)) weiter(id, anfang); }
    else if (b.id === 'sz-regie') regieAuf(id);
    else if (b.id === 'sz-runden') {
        rundenMenue = !rundenMenue; male();
        const m = document.querySelector('.sz-pullout');      // zu wenig Platz über der Taste (kurze Szene): flach nebeneinander statt senkrecht
        if (m && m.getBoundingClientRect().top < 170) m.classList.add('quer');
    }
    else if (b.dataset.runden !== undefined) {
        const nach = Number(b.dataset.runden); rundenMenue = false;
        await ui.schreiben((x) => { x.einstellungen.runden = nach; });
        const text = t(nach === 0 ? 'antwort1' : nach === 1 ? 'runde' : 'runden', { n: nach }); meldung = text; male();
        setTimeout(() => { if (meldung === text) { meldung = ''; const m = $('sz-meldung'); if (m) m.textContent = ''; } }, 2500);
    }
    else if (b.id === 'sz-erzaehler') erzaehlen(id);
    else if (b.id === 'sz-skript') {
        const d = M.lesen(), s = holeSzene(d, id), x = D.kopf(d, s) + '\n\n' + D.skript(d, s, d.einstellungen.anfuehrung, undefined, d.einstellungen.mitRegie);
        try { await Heinz.copy(x); b.textContent = t('ausKopiert', { n: x.length }); } catch (er) { $('sz-meldung').textContent = t('einfKeinZugriff'); }
    } else if (b.id === 'sz-weg-kopie') {
        const d = M.lesen(), s = holeSzene(d, id);
        const x = F.linie(d, s).concat(s).map((y) => D.kopf(d, y) + '\n\n' + D.skript(d, y, d.einstellungen.anfuehrung, undefined, d.einstellungen.mitRegie)).join('\n\n\n');
        try { await Heinz.copy(x); b.textContent = t('ausKopiert', { n: x.length }); } catch (er) { $('sz-meldung').textContent = t('einfKeinZugriff'); }
    } else if (b.dataset.datei) await alsDatei(id, b.dataset.datei);
    else if (b.dataset.b) {
        const d = M.lesen(), s = holeSzene(d, id), i = offen;
        if (b.dataset.b === 'weg') {
            if (!ui.sicher(b, t('sicher'))) return true;
            await ui.schreiben((dd) => { holeSzene(dd, id).beitraege.splice(i, 1); }); offen = -1; male();
        } else if (b.dataset.b === 'neu') { if (s.beitraege[i].von) erzaehlen(id, i); else laufen(id, (mein) => erzeugen(mein, id, s.beitraege[i].wer, i)); }
        else if (b.dataset.b === 'kopie') {
            try { await Heinz.copy(D.skript(d, s, d.einstellungen.anfuehrung, [s.beitraege[i]])); b.textContent = t('einfKopiert'); } catch (er) { $('sz-meldung').textContent = t('einfKeinZugriff'); }
        } else if (b.dataset.b === 'text') ui.oeffnen('beitraege.' + i + '.text', t('bearbeiten'));
    } else return false;
    return true;
}
/* Tipp auf einen Beitrag zeigt seine Knöpfe */
export function antippen(zug) { if (lauf) return; const i = Number(zug.dataset.zug); offen = offen === i ? -1 : i; male(); }

/* Besetzung: Figur nur per Langdruck herausnehmen, mit kurzer Rückfrage im Blatt */
let druck = null, langGedrueckt = false;
const rolleVon = (e) => e.target.closest && e.target.closest('.sz-rolle[data-rolle], .sz-rolle[data-stueckrolle]');
let startX = 0, startY = 0;
document.addEventListener('pointerdown', (e) => {
    const r = rolleVon(e); if (!r) return;
    clearTimeout(druck); langGedrueckt = false; startX = e.clientX; startY = e.clientY;
    druck = setTimeout(() => {
        langGedrueckt = true;
        const d = M.lesen();
        if (r.dataset.stueckrolle) {
            const st = d.stuecke.find((x) => x.id === r.dataset.stueckrolle);
            blattAuf(esc(t('ausStueck', { n: st.name })), '<p class="help">' + esc(t('stueckRausFrage', { n: st.name })) + '</p><button class="pill sz-rot sz-voll" type="button" id="sz-raus-ok" data-aus-stueck="' + esc(st.id) + '">' + esc(t('rausOk')) + '</button>', false, true);
            return;
        }
        const f = M.finde(d, r.dataset.rolle);
        blattAuf(esc(t('raus', { n: f.name })), '<p class="help">' + esc(t('rausFrage', { n: f.name })) + '</p><button class="pill sz-rot sz-voll" type="button" id="sz-raus-ok" data-raus="' + esc(f.id) + '">' + esc(t('rausOk')) + '</button>', false, true);
    }, 550);
});
['pointerup', 'pointercancel', 'scroll'].forEach((n) => document.addEventListener(n, () => clearTimeout(druck), { passive: true, capture: true }));
/* Finger zittern: erst ab 12 px Bewegung gilt es nicht mehr als Langdruck */
document.addEventListener('pointermove', (e) => { if (Math.hypot(e.clientX - startX, e.clientY - startY) > 12) clearTimeout(druck); }, { passive: true, capture: true });
document.addEventListener('contextmenu', (e) => { if (rolleVon(e)) e.preventDefault(); });
document.addEventListener('click', (e) => { if (langGedrueckt && rolleVon(e)) { e.preventDefault(); e.stopPropagation(); } langGedrueckt = false; }, true);
