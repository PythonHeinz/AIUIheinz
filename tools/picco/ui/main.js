/* tools/picco/ui/main.js – Einstieg der Sendeseite: Texte EN/DE, Gerät verbinden, Text als Rahmen senden, Entwurf sichern. */
import { HeinzStore } from '../../../lib/store.js';
import { entwurfLesen, entwurfWaechter } from '../../../lib/shared/entwurf.js';
import { baueText, zerlege, zeitText, leseStatus, MAX_BYTES } from '../mod/rahmen.js';
import * as funk from '../mod/funk.js';
import * as L from '../mod/liste.js';

const D = {
    en: {
        sub: 'Picco', kein: 'Picco not connected', getrennt: 'Bluetooth: not connected', verbindet: 'Connecting…', verbunden: 'Bluetooth: connected',
        verbinden: 'Connect', trennen: 'Disconnect', titelL: 'Title', textL: 'Text', zeitL: 'add time', senden: 'Send to Picco',
        sendet: 'Sending {n} of {m}…', gesendet: 'Sent at {t} ({b} bytes).', fehler: 'Not sent: {e}', zuLang: 'Too long: {b} of {max} bytes.',
        groesse: '{b} bytes', abgebrochen: 'No device chosen.', stBereit: 'ready', stEmpfangen: 'received', stGeloescht: 'deleted', hakenNeu: '{n} item(s) ticked on the Picco taken over.', loeschen: 'Delete this page on the Picco', loeschenSicher: 'Tap again to delete “{t}”', geloescht: 'Page “{t}” deleted on the Picco.', ohneTitel: 'A page needs a title to be deleted.', akku: 'battery {a} %',
        nobt: 'This browser has no Web Bluetooth. Use Chrome on Android and open Heinz UI via localhost.',
        unsicher: 'Bluetooth needs a secure address. Open Heinz UI via http://localhost:3000.',
        info: 'On the Picco, open Dashboard first so it is visible over Bluetooth. Nothing goes over the internet.',
        rListe: 'Shopping list', rText: 'Text', listeTitel: 'Shopping', leer: 'The list is empty. Add items above, several at once with commas.',
        eintragPh: 'Milk, bread, …', mitErledigtL: 'send ticked items too', aufraeumen: 'Remove ticked', weg: 'Remove'
    },
    de: {
        sub: 'Picco', kein: 'Picco nicht verbunden', getrennt: 'Bluetooth: nicht verbunden', verbindet: 'Verbinde…', verbunden: 'Bluetooth: verbunden',
        verbinden: 'Verbinden', trennen: 'Trennen', titelL: 'Titel', textL: 'Text', zeitL: 'Uhrzeit anfügen', senden: 'An Picco senden',
        sendet: 'Sende {n} von {m}…', gesendet: 'Gesendet um {t} ({b} Bytes).', fehler: 'Nicht gesendet: {e}', zuLang: 'Zu lang: {b} von {max} Bytes.',
        groesse: '{b} Bytes', abgebrochen: 'Kein Gerät gewählt.', stBereit: 'bereit', stEmpfangen: 'empfangen', stGeloescht: 'gelöscht', hakenNeu: '{n} am Picco abgehakte Artikel übernommen.', loeschen: 'Diese Seite am Picco löschen', loeschenSicher: 'Nochmal tippen: „{t}“ löschen', geloescht: 'Seite „{t}“ am Picco gelöscht.', ohneTitel: 'Zum Löschen braucht die Seite einen Titel.', akku: 'Akku {a} %',
        nobt: 'Dieser Browser hat kein Web Bluetooth. Nimm Chrome auf Android und öffne Heinz UI über localhost.',
        unsicher: 'Bluetooth braucht eine sichere Adresse. Öffne Heinz UI über http://localhost:3000.',
        info: 'Am Picco zuerst „Dashboard“ öffnen, dann ist er per Bluetooth sichtbar. Nichts geht übers Internet.',
        rListe: 'Einkaufsliste', rText: 'Text', listeTitel: 'Einkauf', leer: 'Die Liste ist leer. Oben Einträge hinzufügen, mehrere auf einmal mit Komma.',
        eintragPh: 'Milch, Brot, …', mitErledigtL: 'Abgehakte mitsenden', aufraeumen: 'Abgehakte entfernen', weg: 'Entfernen'
    }
};
const $ = (id) => document.getElementById(id);
const S = { scharf: false, name: '', status: '', verbunden: false, beschaeftigt: false, ergebnis: null, reiter: 'liste', liste: [] };
const LISTE = 'heinz_picco_liste', REITER = 'heinz_picco_reiter';
const t = (k, v) => Heinz.t(D, k, v);

function statusText() {
    if (!S.status) return '';
    const st = leseStatus(S.status), z = { bereit: t('stBereit'), empfangen: t('stEmpfangen'), geloescht: t('stGeloescht') }[st.zustand] || st.zustand;
    return [z, st.akku === null ? '' : t('akku', { a: st.akku })].filter(Boolean).join(' · ');
}
function seitenTitel() { return S.reiter === 'liste' ? t('listeTitel') : $('pc-titel').value.replace(/[\r\n]+/g, ' ').trim(); }
async function loeschen() {
    const titel = seitenTitel();
    if (!titel) { S.ergebnis = { k: 'ohneTitel' }; return zeige(); }
    if (!S.scharf) { S.scharf = true; zeige(); setTimeout(() => { S.scharf = false; zeige(); }, 4000); return; }
    S.scharf = false; S.beschaeftigt = 'sende'; zeige();
    try { await funk.sende(zerlege(baueText({ titel, text: '', zeit: '' }))); S.ergebnis = { k: 'geloescht', v: { t: titel } }; }
    catch (e) { S.ergebnis = { k: 'fehler', v: { e: (e && e.message) || String(e) } }; }
    S.beschaeftigt = false; zeige();
}
function inhalt() {
    const zeit = $('pc-zeit').checked ? zeitText(new Date()) : '';
    if (S.reiter === 'liste') return baueText({ titel: t('listeTitel'), text: L.alsText(S.liste, { mitErledigten: $('pc-mit-erledigt').checked }), zeit });
    return baueText({ titel: $('pc-titel').value, text: $('pc-text').value, zeit });
}
function leer() { return S.reiter === 'liste' ? !L.alsText(S.liste, { mitErledigten: $('pc-mit-erledigt').checked }) : !$('pc-text').value.trim() && !$('pc-titel').value.trim(); }
function speichereListe(neu) { S.liste = neu; HeinzStore.set(LISTE, neu); zeigeListe(); zeige(); }
function zeigeListe() {
    const ul = $('pc-eintraege'), frag = document.createDocumentFragment();
    S.liste.forEach((e) => {
        const li = document.createElement('li'); li.className = e.erledigt ? 'fertig' : ''; li.dataset.id = e.id;
        const lab = document.createElement('label'), cb = document.createElement('input'), sp = document.createElement('span');
        cb.type = 'checkbox'; cb.checked = e.erledigt; cb.addEventListener('change', () => speichereListe(L.umschalten(S.liste, e.id)));
        sp.textContent = e.text; lab.append(cb, sp);
        const x = document.createElement('button'); x.type = 'button'; x.className = 'pc-weg'; x.textContent = '×'; x.setAttribute('aria-label', t('weg'));
        x.addEventListener('click', () => speichereListe(L.entferne(S.liste, e.id)));
        li.append(lab, x); frag.append(li);
    });
    ul.replaceChildren(frag);
}
function hinzu() { const i = $('pc-eintrag'); if (!i.value.trim()) return; speichereListe(L.hinzu(S.liste, i.value)); i.value = ''; i.focus(); }
function reiter(r) { S.reiter = r === 'text' ? 'text' : 'liste'; Heinz.lsSet(REITER, S.reiter); S.ergebnis = null; $('pc-ergebnis').textContent = ''; zeige(); }
function bytes() { return new TextEncoder().encode(inhalt()).length; }

function zeige() {
    document.documentElement.lang = Heinz.lang;
    document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = t(e.getAttribute('data-i')); });
    $('pc-name').textContent = S.verbunden ? S.name : t('kein');
    $('pc-status').textContent = S.verbunden ? t('verbunden') + (statusText() ? ' · ' + statusText() : '') : S.beschaeftigt === 'verbinde' ? t('verbindet') : t('getrennt');
    $('pc-verbinden').textContent = S.verbunden ? t('trennen') : t('verbinden');
    const v = funk.verfuegbar(), h = $('pc-hinweis');
    h.hidden = v === 'ok'; h.textContent = v === 'unsicher' ? t('unsicher') : v === 'kein-bluetooth' ? t('nobt') : '';
    $('pc-verbinden').disabled = v !== 'ok' || !!S.beschaeftigt;
    document.querySelectorAll('[data-reiter]').forEach((b) => { const an = b.dataset.reiter === S.reiter; b.classList.toggle('on', an); b.setAttribute('aria-selected', an); });
    $('pc-liste').hidden = S.reiter !== 'liste'; $('pc-textteil').hidden = S.reiter !== 'text';
    $('pc-eintrag').placeholder = t('eintragPh');
    $('pc-leer').hidden = S.liste.length > 0;
    $('pc-aufraeumen').disabled = !S.liste.some((e) => e.erledigt);
    document.querySelectorAll('.pc-weg').forEach((x) => x.setAttribute('aria-label', t('weg')));
    const b = bytes(), nichts = leer();
    $('pc-groesse').textContent = b > MAX_BYTES ? t('zuLang', { b, max: MAX_BYTES }) : t('groesse', { b });
    $('pc-senden').disabled = !S.verbunden || !!S.beschaeftigt || nichts || b > MAX_BYTES;
    const lb = $('pc-loeschen');
    lb.disabled = !S.verbunden || !!S.beschaeftigt || !seitenTitel();
    lb.classList.toggle('scharf', S.scharf);
    lb.textContent = S.scharf ? t('loeschenSicher', { t: seitenTitel() }) : t('loeschen');
    if (S.ergebnis) $('pc-ergebnis').textContent = t(S.ergebnis.k, S.ergebnis.v);
}

async function verbinden() {
    if (S.verbunden) { funk.vergiss(); S.verbunden = false; S.status = ''; return zeige(); }
    S.beschaeftigt = 'verbinde'; S.ergebnis = null; zeige();
    try {
        const g = await funk.verbinde((st) => { S.status = st; zeige(); }, () => { S.verbunden = false; S.status = ''; zeige(); }, (namen) => {
            const r = L.hakenVomPicco(S.liste, namen);
            if (r.neu) { S.ergebnis = { k: 'hakenNeu', v: { n: r.neu } }; speichereListe(r.liste); }
        });
        S.name = g.name; S.verbunden = true;
    } catch (e) {
        S.ergebnis = e && e.name === 'NotFoundError' ? { k: 'abgebrochen' } : { k: 'fehler', v: { e: (e && e.message) || String(e) } };
        funk.vergiss();
    }
    S.beschaeftigt = false; zeige();
}

async function senden() {
    let rahmen;
    try { rahmen = zerlege(inhalt()); } catch (e) { S.ergebnis = { k: 'zuLang', v: { b: e.bytes, max: MAX_BYTES } }; return zeige(); }
    S.beschaeftigt = 'sende'; zeige();
    try {
        await funk.sende(rahmen, (n, m) => { S.ergebnis = { k: 'sendet', v: { n, m } }; zeige(); });
        S.ergebnis = { k: 'gesendet', v: { t: zeitText(new Date()).split(' ')[1], b: bytes() } };
    } catch (e) { S.ergebnis = { k: 'fehler', v: { e: (e && e.message) || String(e) } }; }
    S.beschaeftigt = false; zeige();
}

async function start() {
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    Heinz.onLang(zeige);
    try {
        await HeinzStore.open();
        S.liste = L.pruefe(HeinzStore.get(LISTE, []));
        const e = entwurfLesen('picco');
        if (e) { $('pc-titel').value = e.titel || ''; $('pc-text').value = e.text || ''; }
        entwurfWaechter({ seite: 'picco', sammle: () => ($('pc-titel').value || $('pc-text').value) ? { titel: $('pc-titel').value, text: $('pc-text').value } : null });
    } catch (err) { /* Entwurf ist eine Zugabe */ }
    $('pc-verbinden').addEventListener('click', verbinden);
    $('pc-senden').addEventListener('click', senden);
    $('pc-loeschen').addEventListener('click', loeschen);
    S.reiter = Heinz.lsGet(REITER, 'liste') === 'text' ? 'text' : 'liste';
    document.querySelectorAll('[data-reiter]').forEach((b) => b.addEventListener('click', () => reiter(b.dataset.reiter)));
    $('pc-hinzu').addEventListener('click', hinzu);
    $('pc-eintrag').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); hinzu(); } });
    $('pc-aufraeumen').addEventListener('click', () => speichereListe(L.ohneErledigte(S.liste)));
    $('pc-mit-erledigt').addEventListener('change', zeige);
    zeigeListe();
    ['pc-titel', 'pc-text', 'pc-zeit'].forEach((id) => $(id).addEventListener('input', zeige));
    zeige();
    window.HeinzPicco = { ready: true, texte: D, inhalt, zustand: S, reiter };
}
start();
