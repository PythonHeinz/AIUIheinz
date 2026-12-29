/* tools/rezeptblock/ui/main.js – Seite Rezeptblock (Auftrag docs/agent/AUFTRAG_Rezeptblock.md, Schritt 1: Foto, Einlesen, Prüfen, Speichern).
 * Nichts geht ohne „Online erlauben“ und ohne Tipp auf „Einlesen“ nach außen; nichts wird ohne „Speichern“ abgelegt. */
import { HeinzProviders as P, HeinzCaps } from '../../../lib/providers.js';
import { HeinzStore } from '../../../lib/store.js';
import { verkleinern } from '../../../lib/shared/bild.js';
import { preisFuer, schaetzeLesen, kostenNachher, formatUsd } from '../../../lib/shared/kosten.js';
import * as DB from '../mod/db.js';
import * as L from '../mod/lesen.js';

const H = window.Heinz;
const D = {
    en: {
        sub: 'handwritten notes', foto: 'Photograph note', galerie: 'From gallery', weiteresFoto: 'Another photo', hFotos: 'Photos of this note', hModell: 'Model', leser: 'Provider (reads the handwriting)', modell: 'Model', modellWahl: 'Choose a model …',
        anbieter2: 'Provider for sorting', gleich: 'Same as reading', modell2: 'Model for sorting', regler: 'Settings', temp: 'Temperature', kante: 'Image size (longest side, px)', zdr: 'Zero data retention (OpenRouter)',
        lesen: 'Read in', stopp: 'Stop', verwerfen: 'Discard', sicher: 'Tap again to discard', roh: 'Text as read', neugliedern: 'Sort again from this text', titel: 'Title', ordner: 'Folder (sub-folder with /)', art: 'Kind', worte: 'Keywords (comma separated)',
        kosmetik: 'Cosmetics', koch: 'Cooking', anleitung: 'Instructions', sonst: 'Other', modul: 'Module', modulName: 'Module name', rueck: 'Undo', speichern: 'Save', loeschen: 'Delete note', loeschSicher: 'Tap again to delete for good', zuruecktext: 'Back without saving',
        zutat: 'Ingredient', schritt: 'Step', notiz: 'Note', menge: 'Amount', einheit: 'Unit', name: 'Name', merge: 'Join with module above', hoch: 'Up', runter: 'Down', weg: 'Remove', rest: 'Not assigned', alles: 'Note',
        leer: 'No notes yet.', ohneOrdner: 'Without folder', ohneTitel: 'Untitled', gespeichert: 'Saved.', geloescht: 'Deleted.', speicher: 'Not saved: {e}', bildFehler: 'This picture cannot be read.', maxFotos: 'At most {n} photos per note.',
        online: '“Allow online” is off. Switch it on in the Heinz Dashboard, or choose a model on the device.', key: 'No API key for this provider. Enter it in the Heinz Dashboard.', listeFehler: 'Model list not loaded: {e}', keinModell: 'No model that reads images found here.', ungewiss: 'image reading not confirmed',
        geht: 'Leaves the device: {n} photo(s). Handwriting can contain personal things.', geht2: 'Sorting also sends the text that was read.', lokal: 'Stays on the device. Whether this model can read your handwriting has not been tested yet.',
        kosten: 'Estimate: about {k}', kostenLokal: 'No cost.', danach: 'Cost: {k}', warte1: 'Reading the handwriting …', warte2: 'Sorting into modules …', abbruch: 'Stopped.', leerText: 'The model read no text.',
        fehler: 'Not read: {e}', novision: 'This model cannot read images. Choose another one.', gliederFehler: 'Sorting failed ({e}). The text is here as one section; you can sort again.', pruefen: 'Check against the photo, especially numbers and “?”.', ersetzen: 'Tap again: your changes to the modules are replaced',
    },
    de: {
        sub: 'handschriftliche Zettel', foto: 'Zettel fotografieren', galerie: 'Aus der Galerie', weiteresFoto: 'Weiteres Foto', hFotos: 'Fotos dieser Notiz', hModell: 'Modell', leser: 'Anbieter (liest die Handschrift)', modell: 'Modell', modellWahl: 'Modell wählen …',
        anbieter2: 'Anbieter fürs Gliedern', gleich: 'Wie beim Lesen', modell2: 'Modell fürs Gliedern', regler: 'Regler', temp: 'Temperatur', kante: 'Bildgröße (längste Seite, px)', zdr: 'Zero Data Retention (OpenRouter)',
        lesen: 'Einlesen', stopp: 'Stopp', verwerfen: 'Verwerfen', sicher: 'Zum Verwerfen nochmal tippen', roh: 'Gelesener Text', neugliedern: 'Aus diesem Text neu gliedern', titel: 'Titel', ordner: 'Ordner (Unterordner mit /)', art: 'Art', worte: 'Schlagwörter (mit Komma)',
        kosmetik: 'Naturkosmetik', koch: 'Kochen', anleitung: 'Anleitung', sonst: 'Sonstiges', modul: 'Modul', modulName: 'Modulname', rueck: 'Rückgängig', speichern: 'Speichern', loeschen: 'Notiz löschen', loeschSicher: 'Nochmal tippen: endgültig löschen', zuruecktext: 'Zurück ohne Speichern',
        zutat: 'Zutat', schritt: 'Schritt', notiz: 'Notiz', menge: 'Menge', einheit: 'Einheit', name: 'Name', merge: 'Mit Modul darüber zusammenführen', hoch: 'Nach oben', runter: 'Nach unten', weg: 'Entfernen', rest: 'Nicht zugeordnet', alles: 'Notiz',
        leer: 'Noch keine Notizen.', ohneOrdner: 'Ohne Ordner', ohneTitel: 'Ohne Titel', gespeichert: 'Gespeichert.', geloescht: 'Gelöscht.', speicher: 'Nicht gespeichert: {e}', bildFehler: 'Dieses Bild ist nicht lesbar.', maxFotos: 'Höchstens {n} Fotos je Notiz.',
        online: '„Online erlauben“ ist aus. Schalte es im Heinz Dashboard ein oder wähle ein Modell auf dem Gerät.', key: 'Für diesen Anbieter fehlt der API-Schlüssel. Trage ihn im Heinz Dashboard ein.', listeFehler: 'Modellliste nicht geladen: {e}', keinModell: 'Hier gibt es kein Modell, das Bilder liest.', ungewiss: 'Bilderlesen nicht bestätigt',
        geht: 'Verlässt das Gerät: {n} Foto(s). Handschrift kann Persönliches enthalten.', geht2: 'Zum Gliedern geht auch der gelesene Text raus.', lokal: 'Bleibt auf dem Gerät. Ob dieses Modell deine Handschrift lesen kann, ist noch nicht geprüft.',
        kosten: 'Schätzung: etwa {k}', kostenLokal: 'Keine Kosten.', danach: 'Kosten: {k}', warte1: 'Lese die Handschrift …', warte2: 'Gliedere in Module …', abbruch: 'Gestoppt.', leerText: 'Das Modell hat keinen Text gelesen.',
        fehler: 'Nicht eingelesen: {e}', novision: 'Dieses Modell liest keine Bilder. Wähle ein anderes.', gliederFehler: 'Gliedern misslungen ({e}). Der Text steht als ein Abschnitt da; du kannst neu gliedern.', pruefen: 'Mit dem Foto vergleichen, besonders Zahlen und „?“.', ersetzen: 'Nochmal tippen: deine Änderungen an den Modulen werden ersetzt',
    },
};
const t = (k, v) => H.t(D, k, v);
const $ = (id) => document.getElementById(id);
const el = (tag, props, ...kinder) => { const e = Object.assign(document.createElement(tag), props); e.append(...kinder); return e; };
const SET = 'heinz_rezeptblock_einstellungen', MAX_FOTOS = 6;

const S = { ansicht: 'liste', notizen: [], fotos: [], entwurf: null, stapel: [], lauf: null, listen: {}, urls: [] };
let set = {};

function meldung(text, art = '') { const m = $('msg'); m.className = 'notice' + (art ? ' ' + art : ''); m.textContent = text; m.hidden = !text; if (text) m.scrollIntoView({ block: 'nearest' }); }
const url = (blob) => { const u = URL.createObjectURL(blob); S.urls.push(u); return u; };
function zeige(ansicht) {
    S.ansicht = ansicht;
    for (const a of ['liste', 'neu', 'pruefen']) $('v-' + a).hidden = a !== ansicht;
    window.scrollTo(0, 0);
}
function merke() {
    set = { anbieter: $('anbieter').value, modell: $('modell').value || set.modell || '', anbieter2: $('anbieter2').value, modell2: $('modell2').value || set.modell2 || '', temp: $('temp').value, kante: $('kante').value, zdr: $('zdr').checked };
    HeinzStore.set(SET, set);
}

/* ---- Liste ---- */
async function ladeNotizen() {
    try { S.notizen = await DB.alle(); } catch (e) { S.notizen = []; meldung(t('speicher', { e: e.message }), 'err'); }
    zeichneListe();
}
const ordnerNamen = () => [...new Set(S.notizen.map((n) => n.ordner).filter(Boolean))].sort((a, b) => a.localeCompare(b, H.lang));
function knopfNotiz(n) {
    const b = el('button', { type: 'button', className: 'rb-notiz' }, el('b', { textContent: n.titel || t('ohneTitel') }),
        el('small', { textContent: t(n.art) + ' · ' + new Date(n.ts).toLocaleDateString(H.lang === 'de' ? 'de-DE' : 'en-GB') }));
    b.onclick = () => oeffne(n);
    return b;
}
function zeichneListe() {
    const box = $('notizen');
    $('ordnerliste').replaceChildren(...ordnerNamen().map((o) => el('option', { value: o })));
    if (!S.notizen.length) { box.replaceChildren(el('div', { className: 'help', textContent: t('leer') })); return; }
    const ordner = ordnerNamen();
    if (!ordner.length) { box.replaceChildren(...S.notizen.map(knopfNotiz)); return; }
    const gruppe = (name, l) => el('details', { className: 'rb-ordner', open: true }, el('summary', { textContent: name + ' (' + l.length + ')' }), ...l.map(knopfNotiz));
    const ohne = S.notizen.filter((n) => !n.ordner);
    box.replaceChildren(...ordner.map((o) => gruppe(o.split('/').join(' › '), S.notizen.filter((n) => n.ordner === o))), ...(ohne.length ? [gruppe(t('ohneOrdner'), ohne)] : []));
}

/* ---- Fotos ---- */
async function nimmDateien(dateien) {
    if (!dateien.length) return;
    meldung('');
    const kante = Math.max(600, Math.min(2400, +$('kante').value || 1600));
    for (const d of dateien) {
        if (S.fotos.length >= MAX_FOTOS) { meldung(t('maxFotos', { n: MAX_FOTOS }), 'warn'); break; }
        try { S.fotos.push(await verkleinern(d, { max: kante })); }
        catch { meldung(t('bildFehler'), 'err'); }
    }
    if (!S.fotos.length) return;
    zeige('neu'); zeichneFotos(); zeichneModellwahl();
}
const tausche = (a, i, j) => { if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; };
function mini(zeichen, titel, tun, aus) {
    const b = el('button', { type: 'button', className: 'rb-mini', textContent: zeichen, title: titel, disabled: !!aus });
    b.setAttribute('aria-label', titel);
    b.onclick = tun;
    return b;
}
function zeichneFotos() {
    $('fotos').replaceChildren(...S.fotos.map((f, i) => el('div', { className: 'rb-foto' }, vorschau(f), el('span', { textContent: (i + 1) + ' / ' + S.fotos.length }),
        mini('↑', t('hoch'), () => { tausche(S.fotos, i, i - 1); zeichneFotos(); }, i === 0),
        mini('↓', t('runter'), () => { tausche(S.fotos, i, i + 1); zeichneFotos(); }, i === S.fotos.length - 1),
        mini('×', t('weg'), () => { S.fotos.splice(i, 1); zeichneFotos(); zeichneKosten(); }))));
}
function vorschau(f) {
    const img = el('img', { src: url(f.blob), alt: '' });
    img.onclick = () => { $('vollbild').src = img.src; $('voll').hidden = false; };
    return img;
}
const base64 = (blob) => new Promise((ok, nein) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => nein(r.error); r.readAsDataURL(blob); });

/* ---- Modelle ---- */
const nutzbar = (p) => p && p.baseUrl && (p.local || (P.onlineAllowed() && (!p.needsKey || P.getKey(p.id))));
const anbieterListe = () => P.list().filter((p) => p.baseUrl);
const id2 = () => $('anbieter2').value || $('anbieter').value;
const modell2 = () => ($('anbieter2').value ? $('modell2').value : $('modell').value);
/** Modellliste eines Anbieters; bilder = nur Modelle, die Bilder lesen (lokal: nur bestätigte). */
async function liste(id, bilder) {
    const key = id + (bilder ? '|b' : '');
    if (S.listen[key]) return S.listen[key];
    const p = P.get(id);
    if (!nutzbar(p)) return [];
    let l = (await P.models(id)).map((m) => ({ id: m, sieht: '' }));
    if (bilder) {
        for (const m of l) m.sieht = p.local ? await P.vision(id, m.id) : P.mediaCan(id, m.id, 'image_in');
        l = l.filter((m) => (p.local ? m.sieht === 'yes' : m.sieht !== 'no'));
    }
    return (S.listen[key] = l.sort((a, b) => a.id.localeCompare(b.id)));
}
async function fuelle(select, id, bilder, wunsch) {
    let l = [], fehler = '';
    const nr = (select.dataset.nr = String(+(select.dataset.nr || 0) + 1));   // nur der jüngste Aufruf füllt die Liste
    select.replaceChildren(el('option', { value: '', textContent: t('modellWahl') }));
    try { l = await liste(id, bilder); } catch (e) { fehler = t('listeFehler', { e: e.message }); }
    if (select.dataset.nr !== nr) return fehler;
    for (const m of l) select.append(el('option', { value: m.id, textContent: m.id.replace(/^models\//, '') + (m.sieht === 'unknown' ? ' · ' + t('ungewiss') : '') }));
    select.value = l.some((m) => m.id === wunsch) ? wunsch : '';
    if (!fehler && bilder && !l.length && nutzbar(P.get(id))) fehler = t('keinModell');
    return fehler;
}
async function zeichneModellwahl() {
    const a = $('anbieter'), b = $('anbieter2');
    const aktiv = P.activeModel(), wunschA = a.value || set.anbieter || (aktiv && aktiv.provider) || 'ollama', wunschB = b.options.length ? b.value : set.anbieter2 || '';
    const optionen = () => anbieterListe().map((p) => el('option', { value: p.id, textContent: p.name }));
    a.replaceChildren(...optionen()); a.value = anbieterListe().some((p) => p.id === wunschA) ? wunschA : anbieterListe()[0].id;
    b.replaceChildren(el('option', { value: '', textContent: t('gleich') }), ...optionen()); b.value = anbieterListe().some((p) => p.id === wunschB) ? wunschB : '';
    $('m2feld').hidden = !b.value;
    zeichneKosten();
    S.listeFehler = await fuelle($('modell'), a.value, true, $('modell').value || set.modell);
    if (b.value) await fuelle($('modell2'), b.value, false, $('modell2').value || set.modell2);
    zeichneKosten();
}
const preis = (anbieter, modell) => preisFuer(HeinzCaps.data && HeinzCaps.data(), anbieter, modell, P.modelRecord(anbieter, modell));
function schaetzung() {
    const id = $('anbieter').value, m = $('modell').value, p = P.get(id), p2 = P.get(id2());
    let usd = 0;
    if (!p.local) { const x = schaetzeLesen(preis(id, m), { bilder: S.fotos, zeichen: L.LESE_SYSTEM.length + 100, ausgabeToken: 600 * S.fotos.length }).usd; if (x === null) return null; usd += x; }
    if (!p2.local) { const x = schaetzeLesen(preis(id2(), modell2()), { zeichen: L.GLIEDER_SYSTEM.length + 1200 * S.fotos.length, ausgabeToken: 400 }).usd; if (x === null) return null; usd += x; }
    return usd;
}
function sperre() {
    for (const id of [$('anbieter').value, id2()]) {
        const p = P.get(id);
        if (!p.local && !P.onlineAllowed()) return t('online');
        if (p.needsKey && !P.getKey(id)) return t('key');
    }
    return '';
}
function zeichneKosten() {
    if (!$('anbieter').value) return;
    const p = P.get($('anbieter').value), p2 = P.get(id2()), grund = sperre(), bereit = !grund && $('modell').value && modell2() && S.fotos.length;
    const h = grund || S.listeFehler || '';
    $('hinweis').textContent = h; $('hinweis').hidden = !h;
    $('zdrzeile').hidden = $('anbieter').value !== 'openrouter' && id2() !== 'openrouter';
    let text = p.local ? t('lokal') : t('geht', { n: S.fotos.length });
    if (!p2.local && p.local) text = t('geht2'); else if (!p2.local) text += ' ' + t('geht2');
    if ($('modell').value && modell2()) text += '\n' + (p.local && p2.local ? t('kostenLokal') : t('kosten', { k: formatUsd(schaetzung(), H.lang) }));
    $('kosten').textContent = text;
    $('lesen').disabled = !bereit || !!S.lauf;
    $('stopp').hidden = !S.lauf;
}

/* ---- Einlesen ---- */
async function frage(id, model, messages, extraReq, signal) {
    const p = P.get(id), temp = $('temp').value === '' ? 0.1 : +$('temp').value;
    const req = { model, messages, stream: true, signal, options: { temperature: temp }, ...extraReq };
    if (p.local) {   // Regeln docs/LOKALE_MODELLE.md: gemeinsame Laufzeit, nur ein Modell im Speicher
        const rt = P.runtime(id, model);
        await P.prepare(id, model);
        P.setActiveModel(id, model);
        req.options = { ...rt.options, ...req.options };
        req.keepAlive = rt.keepAlive;
    }
    if (id === 'openrouter' && $('zdr').checked) req.extra = { provider: { zdr: true } };
    P.lastExchange = null;
    const res = await P.chat(id, req);
    const nutzung = (P.lastExchange && P.lastExchange.usage) || {};
    const usd = p.local ? 0 : kostenNachher(preis(id, model), res.stats, nutzung).usd;
    return { text: res.text || '', usd };
}
const summe = (a, b) => (a === null || b === null ? null : a + b);
async function gliedere(roh, signal) {
    const l = L.zeilen(roh);
    const r = await frage(id2(), modell2(), [{ role: 'system', content: L.GLIEDER_SYSTEM }, { role: 'user', content: '<note>\n' + L.nummeriert(l) + '\n</note>' }], { schema: L.SCHEMA }, signal);
    let o = null;
    try { o = P.parseJson(r.text); } catch { /* unten als unbrauchbar */ }
    return { erg: L.baue(o, l, t('rest')), usd: r.usd };
}
const fehlertext = (e) => (e && e.code === 'NO_VISION' ? t('novision') : (e && e.message) || String(e));
async function einlesen() {
    if (S.lauf) return;
    const ac = new AbortController();
    S.lauf = ac; zeichneKosten(); meldung(t('warte1'));
    merke();
    try {
        const id = $('anbieter').value, model = $('modell').value;
        const images = await Promise.all(S.fotos.map(async (f) => ({ mime: 'image/jpeg', data: await base64(f.blob) })));
        const r = await frage(id, model, [{ role: 'system', content: L.LESE_SYSTEM }, { role: 'user', content: L.leseAuftrag(images.length), images }], {}, ac.signal);
        const l = L.zeilen(r.text);
        if (!l.length) throw new Error(t('leerText'));
        const roh = l.join('\n');
        meldung(t('warte2'));
        let erg = null, usd = r.usd, warum = '';
        try { const g = await gliedere(roh, ac.signal); erg = g.erg; usd = summe(usd, g.usd); if (!erg) warum = 'JSON'; }
        catch (e) { if (ac.signal.aborted) throw e; warum = fehlertext(e); usd = null; }
        S.entwurf = { id: null, ordner: '', ...(erg || L.rueckfall(l, t('alles'))), rohtext: roh, fotos: S.fotos, modelle: { lesen: id + ' · ' + model, gliedern: id2() + ' · ' + modell2() }, usd };
        S.stapel = [];
        meldung(warum ? t('gliederFehler', { e: warum }) : t('pruefen'), warum ? 'warn' : '');
        zeichnePruefen(); zeige('pruefen');
    } catch (e) {
        meldung(ac.signal.aborted ? t('abbruch') : t('fehler', { e: fehlertext(e) }), ac.signal.aborted ? 'warn' : 'err');
    } finally {
        S.lauf = null; zeichneKosten();
    }
}

/* ---- Prüfen ---- */
function sichere() { S.stapel.push(JSON.stringify(S.entwurf.module)); if (S.stapel.length > 30) S.stapel.shift(); $('zurueck').disabled = false; S.geaendert = true; }
function aendere(f) { sichere(); f(); zeichneModule(); }
function feld(cls, wert, hinweis, setze, mehrzeilig) {
    const e = el(mehrzeilig ? 'textarea' : 'input', { className: (mehrzeilig ? 'rb-ta ' : 'inp ') + cls, value: wert, placeholder: hinweis });
    e.setAttribute('aria-label', hinweis);
    if (mehrzeilig) e.rows = 2;
    e.onfocus = () => { e.dataset.vorher = e.value; };
    e.oninput = () => { if (e.dataset.vorher !== undefined) { sichere(); delete e.dataset.vorher; } setze(e.value); S.geaendert = true; };
    return e;
}
/** ↑/↓ verschieben innerhalb der Liste; am Rand geht der Eintrag ins Nachbarmodul. */
function schiebe(i, art, j, um) {
    const m = S.entwurf.module, a = m[i][art], ziel = j + um;
    if (ziel >= 0 && ziel < a.length) return tausche(a, j, ziel);
    const n = m[i + um];
    if (n) { const [x] = a.splice(j, 1); if (um < 0) n[art].push(x); else n[art].unshift(x); }
}
function knoepfe(i, art, j) {
    const m = S.entwurf.module;
    return [mini('↑', t('hoch'), () => aendere(() => schiebe(i, art, j, -1)), j === 0 && i === 0),
        mini('↓', t('runter'), () => aendere(() => schiebe(i, art, j, 1)), j === m[i][art].length - 1 && i === m.length - 1),
        mini('×', t('weg'), () => aendere(() => m[i][art].splice(j, 1)))];
}
function zeichneModul(m, i) {
    const alle = S.entwurf.module;
    const kopf = el('div', { className: 'rb-zeile rb-kopf' }, feld('rb-mname', m.name, t('modulName'), (v) => { m.name = v; }),
        mini('↑', t('hoch'), () => aendere(() => tausche(alle, i, i - 1)), i === 0),
        mini('↓', t('runter'), () => aendere(() => tausche(alle, i, i + 1)), i === alle.length - 1),
        mini('×', t('weg'), () => aendere(() => alle.splice(i, 1))));
    kopf.firstChild.style.flex = '1';
    const zutaten = m.zutaten.map((z, j) => el('div', { className: 'rb-zeile rb-zutat' }, feld('rb-menge', z.menge, t('menge'), (v) => { z.menge = v; }), feld('rb-einheit', z.einheit, t('einheit'), (v) => { z.einheit = v; }),
        feld('rb-name', z.name, t('name'), (v) => { z.name = v; }), ...knoepfe(i, 'zutaten', j)));
    zutaten.forEach((z) => { z.querySelector('.rb-name').style.flex = '1'; });
    const schritte = m.schritte.map((s, j) => el('div', { className: 'rb-zeile rb-schritt' }, feld('', s, t('schritt'), (v) => { m.schritte[j] = v; }, true), ...knoepfe(i, 'schritte', j)));
    const plus = (name, tun) => { const b = el('button', { type: 'button', className: 'pill', textContent: '+ ' + name }); b.onclick = () => aendere(tun); return b; };
    const reihe = el('div', { className: 'rb-row' }, plus(t('zutat'), () => m.zutaten.push({ menge: '', einheit: '', name: '' })), plus(t('schritt'), () => m.schritte.push('')));
    if (i > 0) {
        const b = el('button', { type: 'button', className: 'pill rb-merge', textContent: t('merge') });
        b.onclick = () => aendere(() => { const o = alle[i - 1]; o.zutaten.push(...m.zutaten); o.schritte.push(...m.schritte); o.notiz = [o.notiz, m.notiz].filter(Boolean).join('\n'); alle.splice(i, 1); });
        reihe.append(b);
    }
    return el('div', { className: 'panel rb-modul' }, kopf, ...zutaten, ...schritte, feld('rb-notizfeld', m.notiz, t('notiz'), (v) => { m.notiz = v; }, true), reihe);
}
function zeichneModule() { $('module').replaceChildren(...S.entwurf.module.map(zeichneModul)); }
function zeichnePruefen() {
    const e = S.entwurf;
    S.geaendert = false;
    $('bilder').replaceChildren(...e.fotos.map(vorschau));
    $('roh').value = e.rohtext; $('titel').value = e.titel; $('ordner').value = e.ordner; $('worte').value = e.schlagworte.join(', ');
    $('art').replaceChildren(...L.ARTEN.map((a) => el('option', { value: a, textContent: t(a) }))); $('art').value = e.art;
    $('danach').textContent = e.usd === 0 ? '' : t('danach', { k: formatUsd(e.usd, H.lang) });
    $('verwerftext').textContent = t(e.id ? 'zuruecktext' : 'verwerfen');
    $('loeschen').hidden = !e.id;
    $('zurueck').disabled = !S.stapel.length;
    zeichneModule();
}
function liesKopf() {
    const e = S.entwurf;
    e.titel = $('titel').value.trim(); e.ordner = L.ordnerPfad($('ordner').value); e.art = $('art').value; e.rohtext = $('roh').value;
    e.schlagworte = $('worte').value.split(',').map((s) => s.trim()).filter(Boolean);
}
function oeffne(n) {
    S.entwurf = JSON.parse(JSON.stringify({ ...n, fotos: [] }));
    S.entwurf.fotos = n.fotos; S.stapel = [];
    meldung(''); zeichnePruefen(); zeige('pruefen');
}
function ende(text) {
    S.entwurf = null; S.fotos = []; S.stapel = []; S.geaendert = false;
    for (const u of S.urls.splice(0)) URL.revokeObjectURL(u);
    meldung(text || ''); zeichneListe(); zeige('liste');
}
async function speichern() {
    liesKopf();
    const e = S.entwurf, jetzt = Date.now();
    const n = { ...e, id: e.id || 'n' + jetzt.toString(36) + Math.floor(Math.random() * 1296).toString(36), ts: e.ts || jetzt, geaendert: jetzt };
    try { await DB.lege(n); } catch (x) { meldung(t('speicher', { e: (x && x.message) || x }), 'err'); return; }
    DB.dauerhaft();
    await ladeNotizen();
    ende(t('gespeichert'));
}
/** Zweimal tippen für alles, was nicht zurückzuholen ist. */
function zweimal(knopf, schrift, frageKey, tun) {
    let bis = 0;
    knopf.onclick = () => {
        if (Date.now() > bis) { bis = Date.now() + 4000; const alt = schrift.textContent; schrift.textContent = t(frageKey); setTimeout(() => { if (schrift.textContent === t(frageKey)) schrift.textContent = alt; }, 4000); return; }
        bis = 0; tun();
    };
}
let ersetzenBis = 0;
async function neuGliedern() {
    if (S.lauf) return;
    if (S.geaendert && Date.now() > ersetzenBis) { ersetzenBis = Date.now() + 4000; meldung(t('ersetzen'), 'warn'); return; }
    ersetzenBis = 0;
    const grund = sperre();
    if (grund || !modell2()) { meldung(grund || t('modellWahl'), 'warn'); return; }
    liesKopf();
    const ac = new AbortController(), e = S.entwurf;
    S.lauf = ac; $('neugliedern').disabled = true; meldung(t('warte2'));
    try {
        const g = await gliedere(e.rohtext, ac.signal);
        if (S.entwurf !== e) return;
        if (!g.erg) { meldung(t('gliederFehler', { e: 'JSON' }), 'warn'); return; }
        sichere();
        Object.assign(e, { module: g.erg.module, art: g.erg.art, schlagworte: g.erg.schlagworte, titel: e.titel || g.erg.titel, usd: summe(e.usd === undefined ? 0 : e.usd, g.usd) });
        const stapel = S.stapel.slice();
        zeichnePruefen(); S.stapel = stapel; $('zurueck').disabled = false; meldung(t('pruefen'));
    } catch (x) { meldung(t('fehler', { e: fehlertext(x) }), 'err'); }
    finally { S.lauf = null; $('neugliedern').disabled = false; }
}

/* ---- Start ---- */
function sprache() {
    H.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    for (const e of document.querySelectorAll('[data-i]')) e.textContent = t(e.dataset.i);
    zeichneListe();
    if (S.ansicht === 'neu') zeichneModellwahl();
    if (S.ansicht === 'pruefen') { liesKopf(); const g = S.geaendert; zeichnePruefen(); S.geaendert = g; }
}
async function start() {
    await HeinzStore.open();
    set = HeinzStore.get(SET, {}) || {};
    try { await HeinzCaps.load(); } catch { /* ohne Daten: Preis unbekannt */ }
    $('temp').value = set.temp !== undefined && set.temp !== '' ? set.temp : 0.1;
    $('kante').value = set.kante || 1600;
    $('zdr').checked = set.zdr !== false;
    sprache();
    H.onLang(sprache);
    H.enhanceSelects();

    const kamera = () => $('ein-kamera').click(), galerie = () => $('ein-galerie').click();
    $('foto').onclick = kamera; $('mehrfoto').onclick = kamera; $('galerie').onclick = galerie; $('mehrgalerie').onclick = galerie;
    for (const id of ['ein-kamera', 'ein-galerie']) $(id).onchange = () => { const f = [...$(id).files]; $(id).value = ''; nimmDateien(f); };
    $('anbieter').onchange = () => { $('modell').value = ''; set.modell = ''; zeichneModellwahl().then(merke); };
    $('anbieter2').onchange = () => { $('modell2').value = ''; set.modell2 = ''; zeichneModellwahl().then(merke); };
    for (const id of ['modell', 'modell2', 'zdr', 'temp', 'kante']) $(id).onchange = () => { merke(); zeichneKosten(); };
    $('lesen').onclick = einlesen;
    $('stopp').onclick = () => S.lauf && S.lauf.abort();
    zweimal($('abbrechen'), $('abbrechen').querySelector('span'), 'sicher', () => { if (S.lauf) S.lauf.abort(); ende(); });
    const verwerfen = $('verwerfen');
    zweimal(verwerfen, $('verwerftext'), 'sicher', () => ende());
    const fragen = verwerfen.onclick;
    verwerfen.onclick = () => (S.entwurf.id && !S.geaendert ? ende() : fragen());
    zweimal($('loeschen'), $('loeschen').querySelector('span'), 'loeschSicher', async () => {
        try { await DB.loesche(S.entwurf.id); } catch (x) { meldung(t('speicher', { e: x.message }), 'err'); return; }
        await ladeNotizen(); ende(t('geloescht'));
    });
    for (const id of ['titel', 'ordner', 'worte', 'roh', 'art']) $(id).addEventListener('input', () => { S.geaendert = true; });
    $('neumodul').onclick = () => aendere(() => S.entwurf.module.push({ name: '', zutaten: [], schritte: [], notiz: '' }));
    $('zurueck').onclick = () => { if (!S.stapel.length) return; S.entwurf.module = JSON.parse(S.stapel.pop()); $('zurueck').disabled = !S.stapel.length; zeichneModule(); };
    $('neugliedern').onclick = neuGliedern;
    $('speichern').onclick = speichern;
    $('voll').onclick = () => { $('voll').hidden = true; };
    window.addEventListener('beforeunload', (e) => { if (S.entwurf && (!S.entwurf.id || S.geaendert)) e.preventDefault(); });

    await ladeNotizen();
    document.documentElement.dataset.rezeptblock = 'ready';
}
start();
