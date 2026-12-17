/* tools/szenenwerkstatt/ui/einstellungen.js – Register „Einstellungen“: Sichern, Einspielen, Hilfe und Info. */
import { t } from './i18n.js';
import * as M from '../mod/daten.js';
import * as S from '../mod/sicherung.js';
import { fileName } from '../mod/text.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => Heinz.esc(String(s === undefined || s === null ? '' : s));
let auswahl = false, gewaehlt = new Set(), datei = null, meldung = '', einMeldung = '', H = null;

export function einrichten(helfer) { H = helfer; }
const haken = (attr, an, text) => '<label class="sz-haken">' + '<input ' + attr + (an ? ' checked' : '') + '> ' + text + '</label>';
const zahlen = (z) => t('sichZahlen', { s: z.stuecke, z: z.szenen, f: z.figuren });

function vorschau(d) {
    if (!datei) return '';
    const v = S.vergleiche(d, datei), da = v.da.stuecke + v.da.szenen + v.da.figuren;
    return '<div class="notice"><span><b>' + esc(t('sichVom', { d: datei.datum.slice(0, 10) || '?' })) + '</b><br><small>' + t('sichNeu') + ' ' + zahlen(v.neu) + '<br>' + t('sichDa') + ' ' + zahlen(v.da) + '</small></span></div>' +
        (da ? '<button class="pill sz-klein" type="button" data-ein="behalten">' + t('sichBehalten') + '</button> <button class="pill sz-klein danger" type="button" data-ein="ersetzen">' + t('sichErsetzen') + '</button>'
            : '<button class="pill sz-klein acc" type="button" data-ein="behalten">' + t('sichHolen') + '</button>');
}

export function seite(d) {
    gewaehlt = new Set([...gewaehlt].filter((id) => d.stuecke.some((s) => s.id === id)));
    return '<h3 class="caps">' + t('sichT') + '</h3><small class="help">' + t('sichH') + '</small>' +
        haken('type="radio" name="sz-sich" value="alles"', !auswahl, t('sichAlles')) + haken('type="radio" name="sz-sich" value="auswahl"', auswahl, t('sichWahl')) +
        (auswahl ? '<div class="sz-wahlliste">' + (d.stuecke.map((s) => haken('type="checkbox" data-sichern="' + esc(s.id) + '"', gewaehlt.has(s.id), esc(s.name))).join('') || '<small class="help">' + t('stueckH') + '</small>') + '</div>' : '') +
        '<button class="pill sz-klein" type="button" id="sz-sichern"' + (auswahl && !gewaehlt.size ? ' disabled' : '') + '>' + t('sichDatei') + '</button><small class="help" aria-live="polite">' + esc(meldung) + '</small>' +
        '<h3 class="caps">' + t('einT') + '</h3><small class="help">' + t('einH') + '</small><input class="inp" type="file" id="sz-sichdatei" aria-label="' + t('einT') + '">' + vorschau(d) +
        '<small class="help" aria-live="polite">' + esc(einMeldung) + '</small>' +
        '<h3 class="caps">' + t('hilfeKurz') + '</h3><a class="pill sz-klein" href="#hilfe">' + t('hilfeT') + '</a>' +
        '<h3 class="caps">' + t('infoT') + '</h3><p class="help">' + t('infoZahlen', { z: zahlen({ stuecke: d.stuecke.length, szenen: d.szenen.length, figuren: d.figuren.length }) }) + '</p><p class="help">' + t('infoOrt') + '</p>';
}

export async function klick(b) {
    if (b.id === 'sz-sichern') {
        const d = M.lesen(), ids = auswahl ? [...gewaehlt] : null, p = S.packen(d, ids);
        const eins = ids && ids.length === 1 && d.stuecke.find((s) => s.id === ids[0]);
        const name = fileName(eins ? eins.name : 'Szenenwerkstatt_' + p.datum.slice(0, 10), 'json', 'szenenwerkstatt');
        const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(p, null, 1)], { type: 'application/json' }));
        a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(u), 8000);
        meldung = t('dateiDa', { f: name }); H.nachziehen(); return true;
    }
    if (b.dataset.ein && datei) {
        const d0 = datei, v = S.vergleiche(M.lesen(), d0), ersetzen = b.dataset.ein === 'ersetzen';
        if (ersetzen && !H.sicher(b, t('sichSicher'))) return true;
        if (await H.schreiben((d) => { S.einspielen(d, d0, ersetzen); })) { datei = null; einMeldung = t(ersetzen ? 'sichFertigErsetzt' : 'sichFertig', { z: zahlen(v.neu) }); }
        H.nachziehen(); return true;
    }
    return false;
}

export async function eingabe(el) {
    if (el.name === 'sz-sich') { auswahl = el.value === 'auswahl'; meldung = ''; }
    else if (el.dataset.sichern) { if (el.checked) gewaehlt.add(el.dataset.sichern); else gewaehlt.delete(el.dataset.sichern); meldung = ''; }
    else if (el.id === 'sz-sichdatei') {
        datei = null; einMeldung = '';
        if (el.files[0]) try { datei = S.lese(await el.files[0].text()); } catch (e) { einMeldung = t('sichFalsch'); }
    }
    else return false;
    H.nachziehen(); return true;
}
