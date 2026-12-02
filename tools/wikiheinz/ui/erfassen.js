/* tools/wikiheinz/ui/erfassen.js – Reiter „Erfassen“: Rohtext einfügen, nach festen Regeln in eine Wissenskarte sortieren, prüfen und in Mein Wiki speichern. Logik in ../../../lib/wissen/erfassen.js. */
import { $, t, S, emit, msg, eigene, ladeQuellen, on } from './state.js';
import { neueQuelle, ART, EIGEN_ID, DOMAENEN } from '../../../lib/wissen/quelle.js';
import { TYPEN, kennzahlenText } from '../../../lib/wissen/karte.js';
import { erfasse } from '../../../lib/wissen/erfassen.js';
import { speichere } from '../../../lib/wissen/eigene.js';
import { keyOf } from '../../../lib/wissen/schluessel.js';

let roh = '';
function auswahl() {
    const f = (id, l, pre, leer) => { const sel = $(id), alt = sel.value; sel.innerHTML = (leer ? '<option value="">' + t(leer.k) + '</option>' : '') + l.map(x => '<option value="' + x + '">' + t(pre + x) + '</option>').join(''); sel.value = alt; if (sel.value !== alt) sel.value = ''; };
    f('c-typ', TYPEN, 'typ_', { k: 'capAuto' }); f('c-typ2', TYPEN, 'typ_'); f('c-dom', DOMAENEN, 'dom_', { k: 'noDomain' });
}
function zeige(vorschau) { $('c-eingabe').hidden = vorschau; $('c-vorschau').hidden = !vorschau; window.scrollTo(0, 0); }
function sortieren() {
    roh = $('c-roh').value; if (!roh.trim()) { msg(t('capEmpty'), 'err'); return; }
    const r = erfasse(roh, { typ: $('c-typ').value, quelle: $('c-quelle').value });
    $('c-titel').value = r.titel; $('c-typ2').value = r.typ; $('c-dom').value = ''; $('c-kennz').value = kennzahlenText(r.kennzahlen); $('c-text').value = r.inhalt;
    const h = $('c-hinweis'); h.textContent = r.hinweise.map(k => t(k === 'noSteps' ? 'capNoSteps' : 'capNoTitle')).join(' '); h.hidden = !r.hinweise.length;
    zeige(true);
}
async function speichern() {
    const titel = $('c-titel').value.trim(); if (!titel) { msg(t('needTitle'), 'err'); return; }
    if (!eigene()) { await S.sp.quelleSetzen(neueQuelle({ id: EIGEN_ID, name: 'Mein Wiki', art: ART.EIGEN, sprache: 'de' })); await ladeQuellen(); }
    const q = eigene();
    if ((await S.sp.hole(q.id, keyOf(titel))).some(e => e.t === titel)) { msg(t('capExists'), 'err'); return; }       // nie still überschreiben
    await speichere(S.sp, q.id, { titel, text: $('c-text').value, typ: $('c-typ2').value, domaene: $('c-dom').value, kennzahlen: $('c-kennz').value, roh }, new Date().toISOString());
    q.anzahl = (await S.sp.alle(q.id)).filter(e => !e.v).length; q.geaendert = new Date().toISOString(); await S.sp.quelleSetzen(q); await ladeQuellen();
    msg(t('capSaved'), 'ok'); $('c-roh').value = ''; $('c-quelle').value = ''; roh = ''; zeige(false); emit('geaendert');
}
export function initErfassen() {
    auswahl(); on('lang', auswahl);
    $('c-sortieren').addEventListener('click', sortieren); $('c-save').addEventListener('click', speichern); $('c-zurueck').addEventListener('click', () => zeige(false));
}
