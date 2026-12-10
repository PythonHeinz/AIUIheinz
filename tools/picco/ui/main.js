/* tools/picco/ui/main.js – Einstieg der Sendeseite: Texte EN/DE, Gerät verbinden, Text als Rahmen senden, Entwurf sichern. */
import { HeinzStore } from '../../../lib/store.js';
import { entwurfLesen, entwurfLoeschen } from '../../../lib/shared/entwurf.js';
import { baueText, zerlege, zeitText, leseStatus, MAX_BYTES, leseInhalt, abgleich, uhrBefehl, leseAktion, titelVon, idFuerTitel } from '../mod/rahmen.js';
import * as funk from '../mod/funk.js';
import * as L from '../mod/liste.js';
import * as N from '../mod/notizen.js';

const D = {
    en: {
        sub: 'Picco', kein: 'Picco not connected', getrennt: 'Bluetooth: not connected', verbindet: 'Connecting…', verbunden: 'Bluetooth: connected',
        verbinden: 'Connect', trennen: 'Disconnect', titelL: 'Title', textL: 'Text', zeitL: 'add time', senden: 'Send to Picco',
        sendet: 'Sending {n} of {m}…', gesendet: 'Sent at {t} ({b} bytes).', fehler: 'Not sent: {e}', zuLang: 'Too long: {b} of {max} bytes.',
        groesse: '{b} bytes', abgebrochen: 'No device chosen.', stBereit: 'ready', stEmpfangen: 'received', stGeloescht: 'deleted', hakenNeu: '{n} item(s) ticked on the Picco taken over.', loeschen: 'Delete this page on the Picco', loeschenSicher: 'Tap again to delete “{t}”', geloescht: 'Page “{t}” deleted on the Picco.', ohneTitel: 'A page needs a title to be deleted.', akku: 'battery {a} %',
        nobt: 'This browser has no Web Bluetooth. Use Chrome on Android and open Heinz UI via localhost.',
        unsicher: 'Bluetooth needs a secure address. Open Heinz UI via http://localhost:3000.',
        info: 'On the Picco, open Dashboard first so it is visible over Bluetooth. Nothing goes over the internet.',
        rListe: 'Shopping list', rText: 'Notes', listeTitel: 'Shopping', leer: 'The list is empty. Add items above, several at once with commas.',
        eintragPh: 'Milk, bread, …', mitErledigtL: 'send ticked items too', aufraeumen: 'Remove ticked', weg: 'Remove',
        rNotizen: 'Notes', kacheln: 'Start page tiles', notizName: 'Note', neueNotiz: 'New note', keineNotiz: 'No notes yet. Each note becomes its own page on the Picco.', zurueck: '‹ All notes',
        ohneText: '(empty)', maxNotizen: 'At most {n} notes fit on the Picco.', entfernen: 'Remove note from the phone', entfernenSicher: 'Tap again to remove “{t}”',
        fLeer: 'The note needs a title.', fReserviert: '“{t}” is the shopping list page on the Picco. Choose another title.', fDoppelt: 'Another note already has this title. On the Picco each title is one page.',
        alles: 'Send everything (list + {n} notes)', notizLoeschen: 'Delete “{t}”', loeschenKurz: 'Delete', notizWeg: 'Note “{t}” deleted.', notizWegPicco: 'Note “{t}” deleted, also on the Picco.', langTipp: 'Tap a note to edit it, press and hold to delete it.', allesSendet: 'Sending page {n} of {m}…', allesFertig: '{n} pages sent at {t}.',
        abgleicht: 'Syncing: page {n} of {m}…', abgleichFertig: 'Synced at {t}: {n} page(s) sent, {m} deleted.', aktuell: 'Picco is up to date ({t}).', stUhr: 'clock set'
    },
    de: {
        sub: 'Picco', kein: 'Picco nicht verbunden', getrennt: 'Bluetooth: nicht verbunden', verbindet: 'Verbinde…', verbunden: 'Bluetooth: verbunden',
        verbinden: 'Verbinden', trennen: 'Trennen', titelL: 'Titel', textL: 'Text', zeitL: 'Uhrzeit anfügen', senden: 'An Picco senden',
        sendet: 'Sende {n} von {m}…', gesendet: 'Gesendet um {t} ({b} Bytes).', fehler: 'Nicht gesendet: {e}', zuLang: 'Zu lang: {b} von {max} Bytes.',
        groesse: '{b} Bytes', abgebrochen: 'Kein Gerät gewählt.', stBereit: 'bereit', stEmpfangen: 'empfangen', stGeloescht: 'gelöscht', hakenNeu: '{n} am Picco abgehakte Artikel übernommen.', loeschen: 'Diese Seite am Picco löschen', loeschenSicher: 'Nochmal tippen: „{t}“ löschen', geloescht: 'Seite „{t}“ am Picco gelöscht.', ohneTitel: 'Zum Löschen braucht die Seite einen Titel.', akku: 'Akku {a} %',
        nobt: 'Dieser Browser hat kein Web Bluetooth. Nimm Chrome auf Android und öffne Heinz UI über localhost.',
        unsicher: 'Bluetooth braucht eine sichere Adresse. Öffne Heinz UI über http://localhost:3000.',
        info: 'Am Picco zuerst „Dashboard“ öffnen, dann ist er per Bluetooth sichtbar. Nichts geht übers Internet.',
        rListe: 'Einkaufsliste', rText: 'Notizen', listeTitel: 'Einkauf', leer: 'Die Liste ist leer. Oben Einträge hinzufügen, mehrere auf einmal mit Komma.',
        eintragPh: 'Milch, Brot, …', mitErledigtL: 'Abgehakte mitsenden', aufraeumen: 'Abgehakte entfernen', weg: 'Entfernen',
        rNotizen: 'Notizen', kacheln: 'Kacheln der Startseite', notizName: 'Notiz', neueNotiz: 'Neue Notiz', keineNotiz: 'Noch keine Notizen. Jede Notiz wird am Picco eine eigene Seite.', zurueck: '‹ Alle Notizen',
        ohneText: '(leer)', maxNotizen: 'Mehr als {n} Notizen passen nicht auf den Picco.', entfernen: 'Notiz am Handy entfernen', entfernenSicher: 'Nochmal tippen: „{t}“ entfernen',
        fLeer: 'Die Notiz braucht einen Titel.', fReserviert: '„{t}“ ist am Picco die Seite der Einkaufsliste. Bitte anderen Titel wählen.', fDoppelt: 'Eine andere Notiz hat schon diesen Titel. Am Picco ist jeder Titel eine Seite.',
        alles: 'Alles senden (Liste + {n} Notizen)', notizLoeschen: '„{t}“ löschen', loeschenKurz: 'Löschen', notizWeg: 'Notiz „{t}“ gelöscht.', notizWegPicco: 'Notiz „{t}“ gelöscht, auch am Picco.', langTipp: 'Notiz antippen zum Bearbeiten, lange drücken zum Löschen.', allesSendet: 'Sende Seite {n} von {m}…', allesFertig: '{n} Seiten gesendet um {t}.',
        abgleicht: 'Abgleich: Seite {n} von {m}…', abgleichFertig: 'Abgeglichen um {t}: {n} Seite(n) gesendet, {m} gelöscht.', aktuell: 'Picco ist aktuell ({t}).', stUhr: 'Uhr gestellt'
    }
};
const $ = (id) => document.getElementById(id);
const S = { abgleich: false, gesendet: [], menue: null, scharf: false, wegScharf: false, name: '', status: '', verbunden: false, beschaeftigt: false, ergebnis: null, reiter: 'liste', liste: [], notizen: [], offen: null };
const LISTE = 'heinz_picco_liste', REITER = 'heinz_picco_reiter', NOTIZEN = 'heinz_picco_notizen', GESENDET = 'heinz_picco_gesendet';
const RESERVIERT = [D.en.listeTitel, D.de.listeTitel];
const t = (k, v) => Heinz.t(D, k, v);

function statusText() {
    if (!S.status) return '';
    const st = leseStatus(S.status), z = { bereit: t('stBereit'), empfangen: t('stEmpfangen'), geloescht: t('stGeloescht'), 'uhr-gestellt': t('stUhr') }[st.zustand] || st.zustand;
    return [z, st.akku === null ? '' : t('akku', { a: st.akku })].filter(Boolean).join(' · ');
}
const offeneNotiz = () => S.reiter === 'text' ? S.notizen.find((n) => n.id === S.offen) || null : null;
function seitenTitel() { const n = offeneNotiz(); return S.reiter === 'liste' ? t('listeTitel') : n ? n.titel.trim() : ''; }
function sendbar() { return S.reiter === 'liste' || !!offeneNotiz(); }
function titelFehler() { const n = offeneNotiz(); return n ? N.titelFehler(S.notizen, n.id, RESERVIERT) : ''; }
async function loeschen() {
    const titel = seitenTitel();
    if (!titel) { S.ergebnis = { k: 'ohneTitel' }; return zeige(); }
    if (!S.scharf) { S.scharf = true; zeige(); setTimeout(() => { S.scharf = false; zeige(); }, 4000); return; }
    S.scharf = false; S.beschaeftigt = 'sende'; zeige();
    try { await funk.sende(zerlege(baueText({ titel, text: '', zeit: '' }))); merke(titel, true); S.ergebnis = { k: 'geloescht', v: { t: titel } }; }
    catch (e) { S.ergebnis = { k: 'fehler', v: { e: (e && e.message) || String(e) } }; }
    S.beschaeftigt = false; zeige();
}
function inhalt() {
    const zeit = $('pc-zeit').checked ? zeitText(new Date()) : '';
    if (S.reiter === 'liste') return baueText({ titel: t('listeTitel'), text: L.alsText(S.liste, { mitErledigten: $('pc-mit-erledigt').checked }), zeit });
    const n = offeneNotiz();
    return n ? baueText({ titel: n.titel, text: n.text, zeit }) : '';
}
function leer() { const n = offeneNotiz(); return S.reiter === 'liste' ? !L.alsText(S.liste, { mitErledigten: $('pc-mit-erledigt').checked }) : !n || !n.text.trim(); }
/* Alle Seiten auf einmal: Einkaufsliste (falls nicht leer) und jede Notiz mit Text und gültigem Titel. */
function allePaket() {
    const zeit = $('pc-zeit').checked ? zeitText(new Date()) : '', out = [];
    const lt = L.alsText(S.liste, { mitErledigten: $('pc-mit-erledigt').checked });
    if (lt) out.push(baueText({ titel: t('listeTitel'), text: lt, zeit }));
    S.notizen.forEach((n) => { if (n.text.trim() && !N.titelFehler(S.notizen, n.id, RESERVIERT)) out.push(baueText({ titel: n.titel, text: n.text, zeit })); });
    return out;
}
function speichereNotizen(neu) { S.notizen = neu; HeinzStore.set(NOTIZEN, neu); }
/* Übersicht der Notizen: Tippen öffnet zum Bearbeiten, lange tippen (oder Rechtsklick) zeigt nur „Löschen“ (Wunsch des Entwicklers 10.12.2026). */
const LANG_MS = 550;
function zeigeNotizen() {
    const ul = $('pc-notizliste'), frag = document.createDocumentFragment();
    S.notizen.forEach((n) => {
        const li = document.createElement('li'), b = document.createElement('button'), ti = document.createElement('b'), vs = document.createElement('small');
        b.type = 'button'; b.dataset.id = n.id; ti.textContent = n.titel.trim() || '–'; vs.textContent = N.vorschau(n) || t('ohneText');
        let uhr = null, lang = false, x0 = 0, y0 = 0;
        const halt = () => { clearTimeout(uhr); uhr = null; };
        b.addEventListener('pointerdown', (e) => { lang = false; x0 = e.clientX; y0 = e.clientY; halt(); uhr = setTimeout(() => { lang = true; menue(n.id); }, LANG_MS); });
        b.addEventListener('pointermove', (e) => { if (uhr && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) halt(); });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => b.addEventListener(ev, halt));
        b.addEventListener('contextmenu', (e) => { e.preventDefault(); halt(); lang = true; menue(n.id); });
        b.addEventListener('click', (e) => { if (lang) { e.preventDefault(); lang = false; return; } oeffne(n.id); });
        b.append(ti, vs); li.append(b);
        if (S.menue === n.id) {
            const m = document.createElement('div'), del = document.createElement('button');
            m.className = 'pc-menue'; del.type = 'button'; del.className = 'pill pc-menue-loeschen'; const tx = document.createElement('span'); tx.textContent = t('loeschenKurz'); del.setAttribute('aria-label', t('notizLoeschen', { t: n.titel.trim() || '–' }));
            del.innerHTML = '<svg class="i sm"><use href="/lib/icons.svg#i-trash"/></svg>'; del.append(tx);
            del.addEventListener('click', () => notizLoeschen(n.id));
            m.append(del); li.append(m); li.classList.add('offen');
        }
        frag.append(li);
    });
    ul.replaceChildren(frag);
}
/* Notiz am Handy löschen; ist der Picco verbunden, auch dort (Titel mit leerem Text löscht die Seite). */
async function notizLoeschen(id) {
    const n = S.notizen.find((x) => x.id === id); S.menue = null; if (!n) return;
    const amPicco = S.verbunden && !S.beschaeftigt && !N.titelFehler(S.notizen, id, RESERVIERT);
    speichereNotizen(N.entferne(S.notizen, id)); zeigeNotizen();
    S.ergebnis = { k: 'notizWeg', v: { t: n.titel.trim() || '–' } }; zeige();
    if (!amPicco) return;
    S.beschaeftigt = 'sende'; zeige();
    try { await funk.sende(zerlege(baueText({ titel: n.titel, text: '', zeit: '' }))); merke(n.titel, true); S.ergebnis = { k: 'notizWegPicco', v: { t: n.titel.trim() } }; }
    catch (e) { S.ergebnis = { k: 'fehler', v: { e: (e && e.message) || String(e) } }; }
    S.beschaeftigt = false; zeige();
}
function menue(id) { S.menue = id; zeigeNotizen(); const d = document.querySelector('.pc-menue-loeschen'); if (d) d.focus(); }
function menueZu() { if (S.menue) { S.menue = null; zeigeNotizen(); } }
function oeffne(id) {
    const n = S.notizen.find((x) => x.id === id); if (!n) return;
    S.menue = null;
    S.offen = id; S.wegScharf = false; S.scharf = false; S.ergebnis = null; $('pc-ergebnis').textContent = '';
    $('pc-titel').value = n.titel; $('pc-text').value = n.text; zeige();
}
function zurNotizliste() { S.offen = null; S.wegScharf = false; S.scharf = false; zeigeNotizen(); zeige(); }
function neueNotiz() {
    const r = N.neu(S.notizen, t('notizName'));
    if (!r) { S.ergebnis = { k: 'maxNotizen', v: { n: N.MAX_NOTIZEN } }; return zeige(); }
    speichereNotizen(r.notizen); oeffne(r.id); $('pc-text').focus();
}
/* Öffnet die Notiz „_kacheln“ und legt sie mit den acht Standardkacheln an, wenn es sie noch nicht gibt. */
function kachelnOeffnen() {
    const r = N.kacheln(S.notizen);
    if (!r) { S.ergebnis = { k: 'maxNotizen', v: { n: N.MAX_NOTIZEN } }; return zeige(); }
    if (r.notizen !== S.notizen) speichereNotizen(r.notizen);
    oeffne(r.id);
}
function notizEingabe() {
    const n = offeneNotiz(); if (!n) return;
    speichereNotizen(N.aendere(S.notizen, n.id, { titel: $('pc-titel').value, text: $('pc-text').value })); zeige();
}
function entfernen() {
    const n = offeneNotiz(); if (!n) return;
    if (!S.wegScharf) { S.wegScharf = true; zeige(); setTimeout(() => { S.wegScharf = false; zeige(); }, 4000); return; }
    speichereNotizen(N.entferne(S.notizen, n.id)); zurNotizliste();
}
/* Titel, die die App an den Picco geschickt hat: nur solche löscht der Abgleich dort wieder. */
function merke(titel, weg = false) {
    const id = idFuerTitel(titel), ohne = S.gesendet.filter((x) => idFuerTitel(x) !== id);
    S.gesendet = weg ? ohne : ohne.concat([String(titel).trim()]);
    HeinzStore.set(GESENDET, S.gesendet);
}
/* Abgleich (Firmware ab v0.5): nur Neues und Geändertes senden, von der App früher gesendete und hier gelöschte Seiten am Picco löschen. */
async function abgleichen() {
    if (!S.verbunden || !S.abgleich || S.beschaeftigt) return;
    S.beschaeftigt = 'sende'; zeige();
    try {
        const r = abgleich(allePaket(), leseInhalt(await funk.inhalt()), S.gesendet);
        const auftraege = r.senden.map((n) => ({ titel: titelVon(n), rahmen: zerlege(n), weg: false }))
            .concat(r.loeschen.map((x) => ({ titel: x, rahmen: zerlege(baueText({ titel: x, text: '', zeit: '' })), weg: true })));
        for (let i = 0; i < auftraege.length; i++) {
            S.ergebnis = { k: 'abgleicht', v: { n: i + 1, m: auftraege.length } }; zeige();
            await funk.sende(auftraege[i].rahmen);
            merke(auftraege[i].titel, auftraege[i].weg);
        }
        const uhr = zeitText(new Date()).split(' ')[1];
        S.ergebnis = auftraege.length ? { k: 'abgleichFertig', v: { t: uhr, n: r.senden.length, m: r.loeschen.length } } : { k: 'aktuell', v: { t: uhr } };
    } catch (e) { S.ergebnis = { k: 'fehler', v: { e: (e && e.message) || String(e) } }; }
    S.beschaeftigt = false; zeige();
}
async function allesSenden() {
    const seiten = allePaket(); if (!seiten.length) return;
    let pakete;
    try { pakete = seiten.map((x) => zerlege(x)); } catch (e) { S.ergebnis = { k: 'zuLang', v: { b: e.bytes, max: MAX_BYTES } }; return zeige(); }
    S.beschaeftigt = 'sende'; zeige();
    try {
        for (let i = 0; i < pakete.length; i++) { S.ergebnis = { k: 'allesSendet', v: { n: i + 1, m: pakete.length } }; zeige(); await funk.sende(pakete[i]); merke(titelVon(seiten[i])); }
        S.ergebnis = { k: 'allesFertig', v: { n: pakete.length, t: zeitText(new Date()).split(' ')[1] } };
    } catch (e) { S.ergebnis = { k: 'fehler', v: { e: (e && e.message) || String(e) } }; }
    S.beschaeftigt = false; zeige();
}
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
function reiter(r) { S.menue = null; S.reiter = r === 'text' ? 'text' : 'liste'; Heinz.lsSet(REITER, S.reiter); S.offen = null; S.scharf = false; S.ergebnis = null; $('pc-ergebnis').textContent = ''; zeigeNotizen(); zeige(); }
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
    const notiz = offeneNotiz();
    $('pc-liste').hidden = S.reiter !== 'liste'; $('pc-notizen').hidden = S.reiter !== 'text' || !!notiz; $('pc-textteil').hidden = !notiz;
    $('pc-sendeteil').hidden = !sendbar();
    $('pc-keine-notiz').hidden = S.notizen.length > 0; $('pc-lang-tipp').hidden = !S.notizen.length;
    $('pc-neu-notiz').disabled = S.notizen.length >= N.MAX_NOTIZEN;
    const tf = titelFehler(), fe = $('pc-titel-fehler');
    fe.hidden = !tf; fe.textContent = tf ? t({ leer: 'fLeer', reserviert: 'fReserviert', doppelt: 'fDoppelt' }[tf], { t: notiz ? notiz.titel.trim() : '' }) : '';
    $('pc-entfernen').classList.toggle('scharf', S.wegScharf);
    $('pc-entfernen').textContent = S.wegScharf && notiz ? t('entfernenSicher', { t: notiz.titel.trim() || '–' }) : t('entfernen');
    const alle = allePaket().length, ab = $('pc-alles');
    ab.textContent = t('alles', { n: S.notizen.filter((n) => n.text.trim()).length }); ab.disabled = !S.verbunden || !!S.beschaeftigt || !alle;
    $('pc-eintrag').placeholder = t('eintragPh');
    $('pc-leer').hidden = S.liste.length > 0;
    $('pc-aufraeumen').disabled = !S.liste.some((e) => e.erledigt);
    document.querySelectorAll('.pc-weg').forEach((x) => x.setAttribute('aria-label', t('weg')));
    const b = bytes(), nichts = leer();
    $('pc-groesse').textContent = b > MAX_BYTES ? t('zuLang', { b, max: MAX_BYTES }) : t('groesse', { b });
    $('pc-senden').disabled = !S.verbunden || !!S.beschaeftigt || nichts || b > MAX_BYTES || !!tf;
    const lb = $('pc-loeschen');
    lb.disabled = !S.verbunden || !!S.beschaeftigt || !seitenTitel() || !!tf;
    lb.classList.toggle('scharf', S.scharf);
    lb.textContent = S.scharf ? t('loeschenSicher', { t: seitenTitel() }) : t('loeschen');
    if (S.ergebnis) $('pc-ergebnis').textContent = t(S.ergebnis.k, S.ergebnis.v);
}

async function verbinden() {
    if (S.verbunden) { funk.vergiss(); S.verbunden = false; S.abgleich = false; S.status = ''; return zeige(); }
    S.beschaeftigt = 'verbinde'; S.ergebnis = null; zeige();
    try {
        const g = await funk.verbinde((st) => { S.status = st; zeige(); }, () => { S.verbunden = false; S.status = ''; zeige(); }, (namen) => {
            const r = L.hakenVomPicco(S.liste, namen);
            if (r.neu) { S.ergebnis = { k: 'hakenNeu', v: { n: r.neu } }; speichereListe(r.liste); }
        }, (roh) => { if (leseAktion(roh).aktion === 'abgleich') abgleichen(); });
        S.name = g.name; S.verbunden = true; S.abgleich = !!g.abgleich;
        if (S.abgleich) { try { await funk.steuere(uhrBefehl()); } catch (e) { /* Uhr ist eine Zugabe */ } S.beschaeftigt = false; await abgleichen(); }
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
        if (seitenTitel()) merke(seitenTitel());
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
        S.notizen = N.pruefe(HeinzStore.get(NOTIZEN, []));
        const gs = HeinzStore.get(GESENDET, []);
        S.gesendet = Array.isArray(gs) ? gs.filter((x) => typeof x === 'string') : [];
        /* Übernahme: der frühere einzelne Text (Entwurf) wird zur ersten Notiz. */
        const e = entwurfLesen('picco');
        if (e && !S.notizen.length && ((e.titel || '').trim() || (e.text || '').trim())) {
            const r = N.neu([], t('notizName'));
            speichereNotizen(N.aendere(r.notizen, r.id, { titel: (e.titel || '').trim() || r.notizen[0].titel, text: e.text || '' }));
            entwurfLoeschen('picco');
        }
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
    ['pc-titel', 'pc-text'].forEach((id) => $(id).addEventListener('input', notizEingabe));
    $('pc-zeit').addEventListener('input', zeige);
    $('pc-neu-notiz').addEventListener('click', neueNotiz);
    $('pc-kacheln').addEventListener('click', kachelnOeffnen);
    $('pc-zurueck').addEventListener('click', zurNotizliste);
    $('pc-entfernen').addEventListener('click', entfernen);
    $('pc-alles').addEventListener('click', allesSenden);
    document.addEventListener('pointerdown', (e) => { if (S.menue && !e.target.closest('.pc-notizliste li.offen')) menueZu(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menueZu(); });
    zeigeNotizen();
    zeige();
    window.HeinzPicco = { ready: true, texte: D, inhalt, zustand: S, reiter, allePaket, abgleichen };
}
start();
