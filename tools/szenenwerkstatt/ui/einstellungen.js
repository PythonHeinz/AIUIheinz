/* tools/szenenwerkstatt/ui/einstellungen.js – Register „Einstellungen“: Sichern, Einspielen, Hilfe und Info. */
import { t } from './i18n.js';
import * as M from '../mod/daten.js';
import * as S from '../mod/sicherung.js';
import { fileName } from '../mod/text.js';
import * as A from '../../../lib/shared/austausch.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => Heinz.esc(String(s === undefined || s === null ? '' : s));
let auswahl = false, gewaehlt = new Set(), datei = null, meldung = '', einMeldung = '', tauschMeldung = '', tauschQuelle = '', H = null;
export const WERKZEUG = 'szenenwerkstatt';      // Kennung des Pakets im Austausch (lib/shared/austausch.js)
const tauschFehler = (e) => t({ offline: 'tauschOffline', gesperrt: 'tauschGesperrt', zugross: 'tauschZuGross', format: 'tauschFormat' }[e && e.message] || 'tauschOffline');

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

const kartei = (titel, inhalt) => '<section class="sz-mkarte"><div class="sz-mkopf"><h3>' + titel + '</h3></div>' + inhalt + '</section>';
const segm = (wert, an, text) => '<label class="sz-segr' + (an ? ' an' : '') + '"><input type="radio" name="sz-sich" value="' + wert + '"' + (an ? ' checked' : '') + '><span>' + text + '</span></label>';
const zaehler = (n, text) => '<span class="sz-zaehl"><b>' + n + '</b> ' + text + '</span>';

export function seite(d) {
    gewaehlt = new Set([...gewaehlt].filter((id) => d.stuecke.some((s) => s.id === id)));
    return kartei(t('sichT'), '<small class="help">' + t('sichH') + '</small><div class="sz-segreihe" role="radiogroup">' + segm('alles', !auswahl, t('sichAlles')) + segm('auswahl', auswahl, t('sichWahl')) + '</div>' +
        (auswahl ? '<div class="sz-wahlliste">' + (d.stuecke.map((s) => haken('type="checkbox" data-sichern="' + esc(s.id) + '"', gewaehlt.has(s.id), esc(s.name))).join('') || '<small class="help">' + t('stueckH') + '</small>') + '</div>' : '') +
        '<button class="pill sz-klein sz-voll" type="button" id="sz-sichern"' + (auswahl && !gewaehlt.size ? ' disabled' : '') + '>' + t('sichDatei') + '</button><small class="help" aria-live="polite">' + esc(meldung) + '</small>') +
        kartei(t('einT'), '<small class="help">' + t('einH') + '</small><label class="pill sz-upload"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M5 20h14"/></svg> ' + t('dateiWahl') + '<input type="file" id="sz-sichdatei" aria-label="' + t('einT') + '"></label>' + (tauschQuelle ? '' : vorschau(d)) +
        '<small class="help" aria-live="polite">' + esc(einMeldung) + '</small>') +
        kartei(t('tauschT'), '<small class="help">' + t('tauschH') + '</small><button class="pill sz-klein sz-voll" type="button" id="sz-tausch-geben"' + (auswahl && !gewaehlt.size ? ' disabled' : '') + '>' + t('tauschGeben') + '</button><button class="pill sz-klein sz-voll" type="button" id="sz-tausch-holen">' + t('tauschHolen') + '</button>' +
            (tauschQuelle ? '<div class="notice"><span>' + esc(tauschQuelle) + '</span></div>' : '') + (tauschQuelle ? vorschau(d) : '') + '<small class="help" aria-live="polite">' + esc(tauschMeldung) + '</small>') +
        kartei(t('hilfeKurz'), '<a class="pill sz-klein" href="#hilfe">' + t('hilfeT') + '</a>') +
        kartei(t('infoT'), '<div class="sz-zaehler">' + zaehler(d.stuecke.length, t('zStuecke')) + zaehler(d.szenen.length, t('zSzenen')) + zaehler(d.figuren.length, t('zFiguren')) + '</div><p class="help">' + t('infoOrt') + '</p>');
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
    if (b.id === 'sz-tausch-geben') {
        const d = M.lesen(), p = S.packen(d, auswahl ? [...gewaehlt] : null);
        try { await A.bereitstellen(WERKZEUG, p); tauschMeldung = t('tauschDa', { z: zahlen({ stuecke: p.stuecke.length, szenen: p.szenen.length, figuren: p.figuren.length }) }); } catch (e) { tauschMeldung = tauschFehler(e); }
        H.nachziehen(); return true;
    }
    if (b.id === 'sz-tausch-holen') {
        datei = null; tauschQuelle = ''; tauschMeldung = '';
        try {
            const g = await A.geraet(), p = await A.hole(A.fremdesFach(g), WERKZEUG);
            if (!p) tauschMeldung = t('tauschNichts');
            else { A.markiereGesehen(WERKZEUG, p.datum); datei = S.lese(JSON.stringify(p.inhalt)); tauschQuelle = t('tauschQuelle', { g: t('tauschG_' + p.geraet), d: p.datum.slice(0, 16).replace('T', ' ') }); }
        } catch (e) { tauschMeldung = tauschFehler(e); }
        H.nachziehen(); return true;
    }
    if (b.dataset.ein && datei) {
        const d0 = datei, v = S.vergleiche(M.lesen(), d0), ersetzen = b.dataset.ein === 'ersetzen';
        if (ersetzen && !H.sicher(b, t('sichSicher'))) return true;
        if (await H.schreiben((d) => { S.einspielen(d, d0, ersetzen); })) { datei = null; einMeldung = t(ersetzen ? 'sichFertigErsetzt' : 'sichFertig', { z: zahlen(v.neu) }); if (tauschQuelle) { tauschMeldung = einMeldung; einMeldung = ''; tauschQuelle = ''; } }
        H.nachziehen(); return true;
    }
    return false;
}

export async function eingabe(el) {
    if (el.name === 'sz-sich') { auswahl = el.value === 'auswahl'; meldung = ''; }
    else if (el.dataset.sichern) { if (el.checked) gewaehlt.add(el.dataset.sichern); else gewaehlt.delete(el.dataset.sichern); meldung = ''; }
    else if (el.id === 'sz-sichdatei') {
        datei = null; einMeldung = ''; tauschQuelle = '';
        if (el.files[0]) try { datei = S.lese(await el.files[0].text()); } catch (e) { einMeldung = t('sichFalsch'); }
    }
    else return false;
    H.nachziehen(); return true;
}
