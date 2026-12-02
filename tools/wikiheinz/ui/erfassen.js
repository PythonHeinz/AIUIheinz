/* tools/wikiheinz/ui/erfassen.js – Reiter „Erfassen“: Rohtext einfügen, nach festen Regeln in eine Wissenskarte sortieren, prüfen und in Mein Wiki speichern. Logik in ../../../lib/wissen/erfassen.js. */
import { $, t, S, emit, msg, eigene, ladeQuellen, on } from './state.js';
import { neueQuelle, ART, EIGEN_ID, DOMAENEN } from '../../../lib/wissen/quelle.js';
import { TYPEN, kennzahlenText } from '../../../lib/wissen/karte.js';
import { erfasse, sortiereMitKi } from '../../../lib/wissen/erfassen.js';
import { kiZugang, kiVorbereiten, kiSenden, kiSieht, kiFehler } from './modellwahl.js';
import { speichere } from '../../../lib/wissen/eigene.js';
import { modulAusInhalt, inhaltAusModule, normModule } from '../../../lib/wissen/module.js';
import { modulEditor } from './module.js';
import { keyOf } from '../../../lib/wissen/schluessel.js';

let roh = '', mods = [], editor = null, fotoListe = [];
function zeigeFotos() {
    const b = $('c-fotos'); b.hidden = !fotoListe.length; b.replaceChildren();
    fotoListe.forEach((f, i) => { const fg = document.createElement('figure'), im = document.createElement('img'), x = document.createElement('button'); im.src = 'data:' + f.mime + ';base64,' + f.data; im.alt = ''; x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', t('capPhotoDrop')); x.addEventListener('click', () => { fotoListe.splice(i, 1); zeigeFotos(); }); fg.append(im, x); b.appendChild(fg); });
}
async function fotoName(f) {                                              // Name aus dem Inhalt: dasselbe Foto ergibt denselben Namen
    const buf = await crypto.subtle.digest('SHA-256', Uint8Array.from(atob(f.data), c => c.charCodeAt(0)));
    return 'f' + Array.from(new Uint8Array(buf)).slice(0, 10).map(b => b.toString(16).padStart(2, '0')).join('') + '.jpg';
}
async function fotosSpeichern(qid) {                                       // -> medien [{ datei, caption }] | null bei Fehler
    const out = [];
    for (const f of fotoListe) {
        const name = await fotoName(f), bytes = Uint8Array.from(atob(f.data), c => c.charCodeAt(0));
        const r = await fetch('/api/wissen/bild?q=' + encodeURIComponent(qid) + '&n=' + name, { method: 'PUT', headers: { 'X-Heinz': '1' }, body: bytes }).catch(() => null);
        if (!r || !r.ok) return null; out.push({ datei: name, caption: '' });
    }
    return out;
}
const textAusModulen = (neuZeichnen) => { $('c-text').value = inhaltAusModule(mods); if (neuZeichnen && editor) editor.neu(); };
function auswahl() {
    const f = (id, l, pre, leer) => { const sel = $(id), alt = sel.value; sel.innerHTML = (leer ? '<option value="">' + t(leer.k) + '</option>' : '') + l.map(x => '<option value="' + x + '">' + t(pre + x) + '</option>').join(''); sel.value = alt; if (sel.value !== alt) sel.value = ''; };
    f('c-typ', TYPEN, 'typ_', { k: 'capAuto' }); f('c-typ2', TYPEN, 'typ_'); f('c-dom', DOMAENEN, 'dom_', { k: 'noDomain' });
}
function zeige(vorschau) { $('c-eingabe').hidden = vorschau; $('c-vorschau').hidden = !vorschau; window.scrollTo(0, 0); }
function vorschau(r) {
    $('c-titel').value = r.titel; $('c-typ2').value = r.typ; $('c-dom').value = DOMAENEN.includes(r.domaene) ? r.domaene : ''; $('c-kennz').value = kennzahlenText(r.kennzahlen); $('c-text').value = r.inhalt; mods = (r.module && r.module.length ? r.module : modulAusInhalt(r.inhalt, r.typ)).map(m => ({ ...m })); if (editor) editor.neu();
    const h = $('c-hinweis'); h.textContent = r.hinweise.map(k => t(k === 'noSteps' ? 'capNoSteps' : k === 'unlabeled' ? 'capUnlabeled' : k === 'titleSuggested' ? 'capTitleSuggested' : k === 'kiWeak' ? 'capKiWeak' : 'capNoTitle')).join(' '); h.hidden = !r.hinweise.length;
    const d = $('c-diag'); d.hidden = !(r.antworten && r.antworten.length); $('c-diagtext').textContent = (r.antworten || []).map((a, i) => (i + 1) + ': ' + a).join('\n---\n');
    zeige(true);
}
function sortieren() {
    roh = $('c-roh').value; if (!roh.trim()) { msg(t('capEmpty'), 'err'); return; }
    vorschau(erfasse(roh, { typ: $('c-typ').value, quelle: $('c-quelle').value }));
}
let ac = null, onlineOk = '';
const modellZeile = () => kiZugang();
/* Modell und Freigabe prüfen: kein Modell, „Online erlauben“ aus oder Rückfrage je Cloud-Engine; liefert den Zugang oder null (dann erscheint die Meldung, bei der Rückfrage ruft „Ja“ weiter() auf). */
function bereit(weiter) {
    const z = modellZeile(), fehler = $('c-fehler'); fehler.hidden = true; fehler.className = 'notice err';
    if (!z.model) { fehler.hidden = false; fehler.textContent = t('capNoModel'); return null; }
    if (z.zustand === 'blocked') { fehler.hidden = false; fehler.textContent = t('onlineOff'); return null; }
    if (z.zustand === 'online' && onlineOk !== z.provider) {                  // Text oder Foto verlässt das Gerät: eigene Rückfrage je Engine
        fehler.hidden = false; fehler.className = 'notice warn'; fehler.textContent = t('capOnlineAsk', { name: z.name }) + ' ';
        const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.textContent = t('onlineYes');
        b.addEventListener('click', () => { onlineOk = z.provider; fehler.hidden = true; weiter(); }); fehler.appendChild(b); return null;
    }
    return z;
}
function sperre(an) { $('c-ki').disabled = an; $('c-sortieren').disabled = an; $('c-foto').disabled = an; $('c-stop').hidden = !an; if (!an) $('c-status').textContent = ''; }
async function mitKi() {
    if (ac) return;
    roh = $('c-roh').value; if (!roh.trim()) { msg(t('capEmpty'), 'err'); return; }
    const fehler = $('c-fehler'); if (!bereit(mitKi)) return;
    ac = new AbortController(); sperre(true);
    const status = (s) => { $('c-status').textContent = s.phase === 'typ' ? t('capTypeStatus') : s.phase === 'titel' ? t('capTitleStatus') : s.phase === 'nach' ? t('capRetryStatus', { n: s.anzahl }) : t('capLinesStatus', { a: s.von, b: s.bis, n: s.von_gesamt }); };
    try {
        await kiVorbereiten();
        vorschau(await sortiereMitKi({ text: roh, typ: $('c-typ').value, quelle: $('c-quelle').value, senden: (a) => kiSenden(a, ac.signal), signal: ac.signal, onStatus: status, domaenen: DOMAENEN }));
    } catch (e) { if (ac.signal.aborted) msg(t('capAborted'), 'warn'); else { fehler.hidden = false; fehler.textContent = kiFehler(e); } }
    ac = null; sperre(false);
}
/* Foto lesen: verkleinern (längste Seite 1600 px, JPEG) und vom gewählten Modell abschreiben lassen; der Text landet im Rohtext-Feld zur Prüfung. */
async function verkleinere(datei) {
    const bmp = await createImageBitmap(datei), f = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * f)); c.height = Math.max(1, Math.round(bmp.height * f)); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); if (bmp.close) bmp.close();
    return { mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.85).split(',')[1] };
}
const FOTO_ANFRAGE = { system: 'You read text from photos. Answer only with the text.', user: 'Write down all text visible in this photo exactly as written, line by line, in reading order. Keep numbers, units, headings and list structure. Ignore the phone status bar (time, battery, signal) and text printed on objects inside pictures. Do not summarize, translate, explain or add anything. If there is no text, answer with nothing.' };
async function fotos(dateien) {
    if (ac || !dateien.length) return;
    const fehler = $('c-fehler'); if (!bereit(() => fotos(dateien))) return;
    if ((await kiSieht()) === 'no') { fehler.hidden = false; fehler.textContent = t('capNoVision'); return; }
    ac = new AbortController(); sperre(true); const teile = [];
    try {
        await kiVorbereiten();
        for (let i = 0; i < dateien.length; i++) {
            $('c-status').textContent = t('capPhotoStatus', { i: i + 1, n: dateien.length });
            let bild; try { bild = await verkleinere(dateien[i]); fotoListe.push(bild); } catch (e) { fehler.hidden = false; fehler.textContent = t('capPhotoBad'); continue; }
            const text = (await kiSenden({ ...FOTO_ANFRAGE, bilder: [bild], maxTok: 1500 }, ac.signal)).trim(); if (text) teile.push(text);
        }
        zeigeFotos();
        if (teile.length) { const f = $('c-roh'); f.value = (f.value.trim() ? f.value.trim() + '\n\n' : '') + teile.join('\n\n'); f.focus(); } else if (fehler.hidden) { fehler.hidden = false; fehler.textContent = t('capPhotoEmpty'); }
    } catch (e) { if (ac.signal.aborted) msg(t('capAborted'), 'warn'); else { fehler.hidden = false; fehler.textContent = kiFehler(e); } }
    ac = null; sperre(false);
    if (teile.length) mitKi();                                                  // gelesenen Text gleich sortieren; „Zurück“ führt zum Rohtext zum Prüfen
}
async function speichern() {
    const titel = $('c-titel').value.trim(); if (!titel) { msg(t('needTitle'), 'err'); return; }
    if (!eigene()) { await S.sp.quelleSetzen(neueQuelle({ id: EIGEN_ID, name: 'Mein Wiki', art: ART.EIGEN, sprache: 'de' })); await ladeQuellen(); }
    const q = eigene();
    if ((await S.sp.hole(q.id, keyOf(titel))).some(e => e.t === titel)) { msg(t('capExists'), 'err'); return; }       // nie still überschreiben
    let medien; if (fotoListe.length) { medien = await fotosSpeichern(q.id); if (!medien) { msg(t('capPhotoNoSave'), 'warn'); medien = []; } }
    await speichere(S.sp, q.id, { titel, text: $('c-text').value, typ: $('c-typ2').value, domaene: $('c-dom').value, kennzahlen: $('c-kennz').value, roh, module: mods, medien }, new Date().toISOString());
    fotoListe = []; zeigeFotos();
    q.anzahl = (await S.sp.alle(q.id)).filter(e => !e.v).length; q.geaendert = new Date().toISOString(); await S.sp.quelleSetzen(q); await ladeQuellen();
    msg(t('capSaved'), 'ok'); $('c-roh').value = ''; $('c-quelle').value = ''; roh = ''; zeige(false); emit('geaendert');
}
export function initErfassen() {
    auswahl();
    editor = modulEditor($('c-module'), { liste: () => mods, setze: (l) => { mods = l; $('c-text').value = inhaltAusModule(mods); }, typ: () => $('c-typ2').value, geaendert: () => {} });
    $('c-text').addEventListener('change', () => { mods = modulAusInhalt($('c-text').value, $('c-typ2').value); editor.neu(); });
    $('c-typ2').addEventListener('change', () => editor.neu()); on('lang', auswahl);
    $('c-sortieren').addEventListener('click', sortieren); $('c-ki').addEventListener('click', mitKi); $('c-stop').addEventListener('click', () => { if (ac) ac.abort(); });
    $('c-foto').addEventListener('click', () => $('c-fotodatei').click());
    $('c-fotodatei').addEventListener('change', (e) => { const l = Array.from(e.target.files || []); e.target.value = ''; fotos(l); });
    on('tabwechsel', (n) => { if (n === 'erfassen') modellZeile(); }); on('lang', modellZeile); $('c-save').addEventListener('click', speichern); $('c-zurueck').addEventListener('click', () => zeige(false));
}
