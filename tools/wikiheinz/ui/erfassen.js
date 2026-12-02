/* tools/wikiheinz/ui/erfassen.js – Reiter „Erfassen“: Rohtext einfügen, nach festen Regeln in eine Wissenskarte sortieren, prüfen und in Mein Wiki speichern. Logik in ../../../lib/wissen/erfassen.js. */
import { $, t, S, emit, msg, eigene, ladeQuellen, on } from './state.js';
import { neueQuelle, ART, EIGEN_ID, DOMAENEN } from '../../../lib/wissen/quelle.js';
import { TYPEN, kennzahlenText } from '../../../lib/wissen/karte.js';
import { erfasse, sortiereMitKi } from '../../../lib/wissen/erfassen.js';
import { kiZugang, kiVorbereiten, kiSenden, kiFehler } from './modellwahl.js';
import { speichere } from '../../../lib/wissen/eigene.js';
import { keyOf } from '../../../lib/wissen/schluessel.js';

let roh = '';
function auswahl() {
    const f = (id, l, pre, leer) => { const sel = $(id), alt = sel.value; sel.innerHTML = (leer ? '<option value="">' + t(leer.k) + '</option>' : '') + l.map(x => '<option value="' + x + '">' + t(pre + x) + '</option>').join(''); sel.value = alt; if (sel.value !== alt) sel.value = ''; };
    f('c-typ', TYPEN, 'typ_', { k: 'capAuto' }); f('c-typ2', TYPEN, 'typ_'); f('c-dom', DOMAENEN, 'dom_', { k: 'noDomain' });
}
function zeige(vorschau) { $('c-eingabe').hidden = vorschau; $('c-vorschau').hidden = !vorschau; window.scrollTo(0, 0); }
function vorschau(r) {
    $('c-titel').value = r.titel; $('c-typ2').value = r.typ; $('c-dom').value = DOMAENEN.includes(r.domaene) ? r.domaene : ''; $('c-kennz').value = kennzahlenText(r.kennzahlen); $('c-text').value = r.inhalt;
    const h = $('c-hinweis'); h.textContent = r.hinweise.map(k => t(k === 'noSteps' ? 'capNoSteps' : k === 'unlabeled' ? 'capUnlabeled' : 'capNoTitle')).join(' '); h.hidden = !r.hinweise.length;
    zeige(true);
}
function sortieren() {
    roh = $('c-roh').value; if (!roh.trim()) { msg(t('capEmpty'), 'err'); return; }
    vorschau(erfasse(roh, { typ: $('c-typ').value, quelle: $('c-quelle').value }));
}
let ac = null, onlineOk = '';
const modellZeile = () => kiZugang();
async function mitKi() {
    if (ac) return;
    roh = $('c-roh').value; if (!roh.trim()) { msg(t('capEmpty'), 'err'); return; }
    const z = modellZeile(), fehler = $('c-fehler'); fehler.hidden = true; fehler.className = 'notice err';
    if (!z.model) { fehler.hidden = false; fehler.textContent = t('capNoModel'); return; }
    if (z.zustand === 'blocked') { fehler.hidden = false; fehler.textContent = t('onlineOff'); return; }
    if (z.zustand === 'online' && onlineOk !== z.provider) {                  // der Rohtext verlässt das Gerät: eigene Rückfrage je Engine
        fehler.hidden = false; fehler.className = 'notice warn'; fehler.textContent = t('capOnlineAsk', { name: z.name }) + ' ';
        const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.textContent = t('onlineYes');
        b.addEventListener('click', () => { onlineOk = z.provider; fehler.hidden = true; mitKi(); }); fehler.appendChild(b); return;
    }
    ac = new AbortController(); $('c-ki').disabled = true; $('c-sortieren').disabled = true; $('c-stop').hidden = false;
    const status = (s) => { $('c-status').textContent = s.phase === 'typ' ? t('capTypeStatus') : t('capLinesStatus', { a: s.von, b: s.bis, n: s.von_gesamt }); };
    try {
        await kiVorbereiten();
        vorschau(await sortiereMitKi({ text: roh, typ: $('c-typ').value, quelle: $('c-quelle').value, senden: (a) => kiSenden(a, ac.signal), signal: ac.signal, onStatus: status, domaenen: DOMAENEN }));
    } catch (e) { if (ac.signal.aborted) msg(t('capAborted'), 'warn'); else { fehler.hidden = false; fehler.textContent = kiFehler(e); } }
    ac = null; $('c-ki').disabled = false; $('c-sortieren').disabled = false; $('c-stop').hidden = true; $('c-status').textContent = '';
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
    $('c-sortieren').addEventListener('click', sortieren); $('c-ki').addEventListener('click', mitKi); $('c-stop').addEventListener('click', () => { if (ac) ac.abort(); });
    on('tabwechsel', (n) => { if (n === 'erfassen') modellZeile(); }); on('lang', modellZeile); $('c-save').addEventListener('click', speichern); $('c-zurueck').addEventListener('click', () => zeige(false));
}
