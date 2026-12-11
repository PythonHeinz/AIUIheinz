/* tools/picco/ui/main.js – Einstieg der Sendeseite: Texte EN/DE, Gerät verbinden, Text als Rahmen senden, Entwurf sichern. */
import { HeinzStore } from '../../../lib/store.js';
import { entwurfLesen, entwurfLoeschen } from '../../../lib/shared/entwurf.js';
import { baueText, zerlege, zeitText, leseStatus, MAX_BYTES, leseInhalt, abgleich, uhrBefehl, leseAktion, titelVon, idFuerTitel } from '../mod/rahmen.js';
import * as funk from '../mod/funk.js';
import * as L from '../mod/liste.js';
import * as N from '../mod/notizen.js';
import * as K from '../mod/kalender.js';
import * as B from '../mod/buch.js';

const D = {
    en: {
        sub: 'Picco', kein: 'Picco not connected', getrennt: 'Bluetooth: not connected', verbindet: 'Connecting…', verbunden: 'Bluetooth: connected',
        verbinden: 'Connect', trennen: 'Disconnect', titelL: 'Title', textL: 'Text', zeitL: 'add time', senden: 'Send to Picco',
        sendet: 'Sending {n} of {m}…', gesendet: 'Sent at {t} ({b} bytes).', fehler: 'Not sent: {e}', zuLang: 'Too long: {b} of {max} bytes.',
        groesse: '{b} bytes', abgebrochen: 'No device chosen.', stBereit: 'ready', stEmpfangen: 'received', stGeloescht: 'deleted', hakenNeu: '{n} item(s) ticked on the Picco taken over.', loeschen: 'Delete this page on the Picco', loeschenSicher: 'Tap again to delete “{t}”', geloescht: 'Page “{t}” deleted on the Picco.', ohneTitel: 'A page needs a title to be deleted.', akku: 'battery {a} %',
        nobt: 'This browser has no Web Bluetooth. Use Chrome on Android and open Heinz UI via localhost.',
        unsicher: 'Bluetooth needs a secure address. Open Heinz UI via http://localhost:3000.',
        info: 'On the Picco, open Dashboard first so it is visible over Bluetooth. Your texts never go over the internet; only the calendar, if you set it up, is read from Google.',
        rListe: 'Shopping list', rText: 'Notes', listeTitel: 'Shopping', leer: 'The list is empty. Add items above, several at once with commas.',
        eintragPh: 'Milk, bread, …', mitErledigtL: 'send ticked items too', aufraeumen: 'Remove ticked', alleL: 'Select all', weg: 'Remove',
        rNotizen: 'Notes', notizName: 'Note', neueNotiz: 'New note', keineNotiz: 'No notes yet. Each note becomes its own page on the Picco.', zurueck: '‹ All notes',
        ohneText: '(empty)', maxNotizen: 'At most {n} notes fit on the Picco.', entfernen: 'Remove note from the phone', entfernenSicher: 'Tap again to remove “{t}”',
        fLeer: 'The note needs a title.', fReserviert: '“{t}” is a page the app fills itself (shopping list or calendar). Choose another title.', fDoppelt: 'Another note already has this title. On the Picco each title is one page.',
        alles: 'Send everything (list + {n} notes)', notizLoeschen: 'Delete “{t}”', loeschenKurz: 'Delete', notizWeg: 'Note “{t}” deleted.', notizWegPicco: 'Note “{t}” deleted, also on the Picco.', langTipp: 'Tap a note to edit it, press and hold to delete it.', allesSendet: 'Sending page {n} of {m}…', allesFertig: '{n} pages sent at {t}.',
        rKal: 'Calendar', kalLinkL: 'Secret iCal address of your Google Calendar', kalLinkPh: 'https://calendar.google.com/calendar/ical/…/basic.ics',
        kalHilfe: 'Google Calendar › Settings › your calendar › “Secret address in iCal format”, copy it here. Anyone who has this address can read the calendar, so it stays in this browser only: not in backups, not on the server copy, not in the repo. The Picco gets today and the next 7 days without attendees and descriptions. The calendar is read from Google over the internet, so “Allow online” must be on.',
        kalAnL: 'Send the calendar to the Picco (page “Kalender”)', kalAbrufKnopf: 'Fetch now', kalWeg: 'Remove address', kalVorschauL: 'What the Picco gets', kalLeer: 'Nothing fetched yet.', kalSenden: 'Fetch and send calendar',
        kalFormat: 'This does not look like an iCal address (https://… ending in .ics).', kalHolt: 'Fetching calendar…', kalHolOk: 'Fetched at {t}: {n} dates in the next 7 days.', kalStand: 'Last fetch: {t}.',
        kalAdresse: 'The address is missing or is not a Google iCal address.', kalOffline: 'Switch on “Allow online” in the Hub first: the calendar is fetched from Google.', kalAbrufFehler: 'Google did not answer.', kalGross: 'The calendar is larger than 4 MB.', kalKein: 'That address did not return a calendar.',
        kalGesendet: 'Calendar sent at {t}.', kalSyncFehler: 'Calendar not updated ({e}); the Picco keeps the last one{w}.', kalVon: ' from {t}', kalNichtAn: 'Tick “Send the calendar to the Picco” first.',
        abgleicht: 'Syncing: page {n} of {m}…', abgleichFertig: 'Synced at {t}: {n} page(s) sent, {m} deleted.', aktuell: 'Picco is up to date ({t}).', stUhr: 'clock set',
        rBuch: 'Books', buchL: 'Book (EPUB) for the Picco', buchSenden: 'Send book to Picco',
        buchHilfe: 'On the Picco just keep the Dashboard open. One tap does the rest: connect, switch on the Picco\'s Wi-Fi (home network or your hotspot), send the book, switch Wi-Fi off.',
        buchWlan: 'Picco is joining Wi-Fi…', buchLaedt: 'Sending “{n}”: {p} %…', buchOk: '“{n}” is on the Picco (library).', buchKeinWlan: 'The Picco reached no saved Wi-Fi. Switch on your hotspot, or save a network once on the Picco under Transfer.',
        buchUploadFehler: 'Sending failed: {e}', buchKeinEpub: 'Only EPUB files.', buchZuGross: 'The book is larger than {m} MB.', buchAlt: 'The Picco needs firmware v0.14 or newer for books.', buchZeit: 'The Picco did not answer in time.', buchNichtVerbunden: 'No Bluetooth connection. Is the Dashboard open on the Picco?', buchVerbinde: 'Connecting to the Picco…', buchUmweg: 'Sending “{n}” through the Heinz server…', buchUmwegFehler: 'The Heinz server could not reach the Picco: {e}', buchNetz: 'No connection to {a} ({art} after {s} s, {k} of {g} KB sent). Is the phone in the same Wi-Fi as the Picco?',
    },
    de: {
        sub: 'Picco', kein: 'Picco nicht verbunden', getrennt: 'Bluetooth: nicht verbunden', verbindet: 'Verbinde…', verbunden: 'Bluetooth: verbunden',
        verbinden: 'Verbinden', trennen: 'Trennen', titelL: 'Titel', textL: 'Text', zeitL: 'Uhrzeit anfügen', senden: 'An Picco senden',
        sendet: 'Sende {n} von {m}…', gesendet: 'Gesendet um {t} ({b} Bytes).', fehler: 'Nicht gesendet: {e}', zuLang: 'Zu lang: {b} von {max} Bytes.',
        groesse: '{b} Bytes', abgebrochen: 'Kein Gerät gewählt.', stBereit: 'bereit', stEmpfangen: 'empfangen', stGeloescht: 'gelöscht', hakenNeu: '{n} am Picco abgehakte Artikel übernommen.', loeschen: 'Diese Seite am Picco löschen', loeschenSicher: 'Nochmal tippen: „{t}“ löschen', geloescht: 'Seite „{t}“ am Picco gelöscht.', ohneTitel: 'Zum Löschen braucht die Seite einen Titel.', akku: 'Akku {a} %',
        nobt: 'Dieser Browser hat kein Web Bluetooth. Nimm Chrome auf Android und öffne Heinz UI über localhost.',
        unsicher: 'Bluetooth braucht eine sichere Adresse. Öffne Heinz UI über http://localhost:3000.',
        info: 'Am Picco zuerst „Dashboard“ öffnen, dann ist er per Bluetooth sichtbar. Deine Texte gehen nie übers Internet; nur der Kalender wird, wenn du ihn einrichtest, bei Google gelesen.',
        rListe: 'Einkaufsliste', rText: 'Notizen', listeTitel: 'Einkauf', leer: 'Die Liste ist leer. Oben Einträge hinzufügen, mehrere auf einmal mit Komma.',
        eintragPh: 'Milch, Brot, …', mitErledigtL: 'Abgehakte mitsenden', aufraeumen: 'Abgehakte entfernen', alleL: 'Alle auswählen', weg: 'Entfernen',
        rNotizen: 'Notizen', notizName: 'Notiz', neueNotiz: 'Neue Notiz', keineNotiz: 'Noch keine Notizen. Jede Notiz wird am Picco eine eigene Seite.', zurueck: '‹ Alle Notizen',
        ohneText: '(leer)', maxNotizen: 'Mehr als {n} Notizen passen nicht auf den Picco.', entfernen: 'Notiz am Handy entfernen', entfernenSicher: 'Nochmal tippen: „{t}“ entfernen',
        fLeer: 'Die Notiz braucht einen Titel.', fReserviert: '„{t}“ ist eine Seite, die die App selbst füllt (Einkaufsliste oder Kalender). Bitte anderen Titel wählen.', fDoppelt: 'Eine andere Notiz hat schon diesen Titel. Am Picco ist jeder Titel eine Seite.',
        alles: 'Alles senden (Liste + {n} Notizen)', notizLoeschen: '„{t}“ löschen', loeschenKurz: 'Löschen', notizWeg: 'Notiz „{t}“ gelöscht.', notizWegPicco: 'Notiz „{t}“ gelöscht, auch am Picco.', langTipp: 'Notiz antippen zum Bearbeiten, lange drücken zum Löschen.', allesSendet: 'Sende Seite {n} von {m}…', allesFertig: '{n} Seiten gesendet um {t}.',
        rKal: 'Kalender', kalLinkL: 'Geheime iCal-Adresse deines Google Kalenders', kalLinkPh: 'https://calendar.google.com/calendar/ical/…/basic.ics',
        kalHilfe: 'Google Kalender › Einstellungen › dein Kalender › „Geheime Adresse im iCal-Format“, hier einfügen. Wer die Adresse kennt, kann den Kalender lesen. Sie bleibt deshalb nur in diesem Browser: nicht in Sicherungen, nicht in der Serverkopie, nicht im Repo. Der Picco bekommt heute und die nächsten 7 Tage, ohne Teilnehmer und Beschreibungen. Der Kalender wird über das Internet von Google gelesen, „Online erlauben“ muss also an sein.',
        kalAnL: 'Kalender an den Picco senden (Seite „Kalender“)', kalAbrufKnopf: 'Jetzt abrufen', kalWeg: 'Adresse entfernen', kalVorschauL: 'Das bekommt der Picco', kalLeer: 'Noch nichts abgerufen.', kalSenden: 'Kalender abrufen und senden',
        kalFormat: 'Das sieht nicht nach einer iCal-Adresse aus (https://… mit Endung .ics).', kalHolt: 'Rufe Kalender ab…', kalHolOk: 'Abgerufen um {t}: {n} Termine in den nächsten 7 Tagen.', kalStand: 'Letzter Abruf: {t}.',
        kalAdresse: 'Die Adresse fehlt oder ist keine iCal-Adresse von Google.', kalOffline: 'Schalte im Hub zuerst „Online erlauben“ ein: der Kalender wird bei Google abgerufen.', kalAbrufFehler: 'Google hat nicht geantwortet.', kalGross: 'Der Kalender ist größer als 4 MB.', kalKein: 'Unter dieser Adresse liegt kein Kalender.',
        kalGesendet: 'Kalender gesendet um {t}.', kalSyncFehler: 'Kalender nicht aktualisiert ({e}); der Picco behält den letzten{w}.', kalVon: ' von {t}', kalNichtAn: 'Hake zuerst „Kalender an den Picco senden“ an.',
        abgleicht: 'Abgleich: Seite {n} von {m}…', abgleichFertig: 'Abgeglichen um {t}: {n} Seite(n) gesendet, {m} gelöscht.', aktuell: 'Picco ist aktuell ({t}).', stUhr: 'Uhr gestellt',
        rBuch: 'Bücher', buchL: 'Buch (EPUB) für den Picco', buchSenden: 'Buch an Picco senden',
        buchHilfe: 'Am Picco nur das Dashboard offen lassen. Ein Tipp erledigt den Rest: verbinden, WLAN am Picco einschalten (Heim-WLAN oder dein Hotspot), Buch senden, WLAN wieder aus.',
        buchWlan: 'Picco verbindet sich mit dem WLAN…', buchLaedt: 'Sende „{n}“: {p} %…', buchOk: '„{n}“ ist auf dem Picco (Bibliothek).', buchKeinWlan: 'Der Picco hat kein gespeichertes WLAN erreicht. Hotspot einschalten oder einmal am Picco unter Übertragung ein Netz speichern.',
        buchUploadFehler: 'Senden fehlgeschlagen: {e}', buchKeinEpub: 'Nur EPUB-Dateien.', buchZuGross: 'Das Buch ist größer als {m} MB.', buchAlt: 'Für Bücher braucht der Picco Firmware v0.14 oder neuer.', buchZeit: 'Der Picco hat nicht rechtzeitig geantwortet.', buchNichtVerbunden: 'Keine Bluetooth-Verbindung. Ist am Picco das Dashboard offen?', buchVerbinde: 'Verbinde mit dem Picco…', buchUmweg: 'Sende „{n}“ über den Heinz-Server…', buchUmwegFehler: 'Der Heinz-Server erreicht den Picco nicht: {e}', buchNetz: 'Keine Verbindung zu {a} ({art} nach {s} s, {k} von {g} KB gesendet). Ist das Handy im selben WLAN wie der Picco?',
    }
};
const $ = (id) => document.getElementById(id);
const S = { buch: { datei: null, meldung: null }, kal: { link: '', an: false, termine: null, abruf: 0, holt: false, meldung: null, sync: null }, abgleich: false, gesendet: [], menue: null, scharf: false, wegScharf: false, name: '', status: '', verbunden: false, beschaeftigt: false, ergebnis: null, reiter: 'liste', liste: [], notizen: [], offen: null };
const LISTE = 'heinz_picco_liste', REITER = 'heinz_picco_reiter', NOTIZEN = 'heinz_picco_notizen', GESENDET = 'heinz_picco_gesendet';
const RESERVIERT = [D.en.listeTitel, D.de.listeTitel, K.SEITE, 'Calendar', K.SEITE_BALD, K.SEITE_TERMINE];   // Seiten, die die App selbst füllt
const KAL = 'picco_kalender', KAL_T = 'picco_kalender_termine';   // bewusst ohne „heinz“: die geheime Adresse gehört in keine Sicherung und nicht auf den Server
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
    const ks = kalSeiten(); if (ks) { out.push(ks.kalender); if (ks.gleich) out.push(ks.gleich); out.push(ks.termine); }
    return out;
}
/* ---- Kalender (Google Kalender per geheimer iCal-Adresse, nur lesen; Auswertung in mod/kalender.js) ---- */
const online = () => Heinz.lsGet('heinz_online', false) === true;
function kalSpeichern() { Heinz.lsSet(KAL, { link: S.kal.link, an: S.kal.an }); }
/* Die Seiten aus dem zuletzt abgerufenen Stand, frisch auf „jetzt“ gerechnet (Heute/Morgen stimmen auch bei altem Abruf). Null, wenn aus oder nichts abgerufen. */
function kalSeiten() { return S.kal.an && S.kal.termine ? K.seiten(S.kal.termine, new Date(), Heinz.lang, new Date(S.kal.abruf)) : null; }
const kalUhr = () => zeitText(new Date(S.kal.abruf));
/* Abruf über den Server (POST /api/kalender; Google erlaubt den Abruf aus dem Browser nicht). -> { ok, k, v } */
async function kalHolen() {
    if (!S.kal.link || K.adresseFehler(S.kal.link)) return { ok: false, k: 'kalAdresse' };
    if (!online()) return { ok: false, k: 'kalOffline' };
    S.kal.holt = true; S.kal.meldung = { k: 'kalHolt' }; zeige();
    try {
        const r = await fetch('/api/kalender', { method: 'POST', cache: 'no-store', headers: { 'X-Heinz': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ url: S.kal.link }) });
        const o = await r.json().catch(() => ({}));
        if (!r.ok || typeof o.ics !== 'string') return { ok: false, k: { adresse: 'kalAdresse', 'zu-gross': 'kalGross', 'kein-kalender': 'kalKein' }[o.kind] || 'kalAbrufFehler' };
        const jetzt = new Date(), fenster = K.abrufFenster(jetzt), liste = K.termine(o.ics, fenster.start, fenster.tage);
        S.kal.termine = liste; S.kal.abruf = jetzt.getTime(); Heinz.lsSet(KAL_T, { abruf: S.kal.abruf, termine: liste });
        return { ok: true, k: 'kalHolOk', v: { t: kalUhr().split(' ')[1], n: K.seiten(liste, jetzt, Heinz.lang).anzahl } };
    } catch (e) { return { ok: false, k: 'kalAbrufFehler' }; }
    finally { S.kal.holt = false; }
}
/* Abruf mit Meldung im Reiter; beim Abgleich zusätzlich eine Warnzeile, wenn der alte Stand bleibt. */
async function kalAbrufen(beiAbgleich = false) {
    const r = await kalHolen();
    S.kal.meldung = { k: r.k, v: r.v };
    S.kal.sync = beiAbgleich && !r.ok ? { e: t(r.k), w: S.kal.termine ? t('kalVon', { t: kalUhr() }) : '' } : null;
    zeige(); return r;
}
async function kalSenden() {
    if (!S.kal.an) { S.kal.meldung = { k: 'kalNichtAn' }; return zeige(); }
    if (S.abgleich) { await kalAbrufen(); return abgleichen({ ohneAbruf: true }); }
    const r = await kalAbrufen(); const ks = kalSeiten(); if (!ks) return;
    S.beschaeftigt = 'sende'; zeige();
    try { await funk.sende(zerlege(ks.kalender)); merke(K.SEITE); await funk.sende(zerlege(ks.termine)); merke(K.SEITE_TERMINE); S.ergebnis = { k: 'kalGesendet', v: { t: zeitText(new Date()).split(' ')[1] } }; }
    catch (e) { S.ergebnis = { k: 'fehler', v: { e: (e && e.message) || String(e) } }; }
    S.beschaeftigt = false; zeige(); return r;
}
function kalLinkEingabe() {
    S.kal.link = $('pc-kal-link').value.trim(); kalSpeichern();
    if (!S.kal.link) S.kal.meldung = null;
    zeige();
}
function kalWeg() { S.kal = { ...S.kal, link: '', an: false, termine: null, abruf: 0, meldung: null, sync: null }; Heinz.lsSet(KAL, { link: '', an: false }); try { localStorage.removeItem(KAL_T); } catch (e) { /* nichts zu entfernen */ } $('pc-kal-link').value = ''; zeige(); }
function zeigeKalender() {
    const ks = kalSeiten() || (S.kal.termine ? K.seiten(S.kal.termine, new Date(), Heinz.lang, new Date(S.kal.abruf)) : null);
    $('pc-kal-an').checked = S.kal.an;
    const fe = S.kal.link ? K.adresseFehler(S.kal.link) : '';
    $('pc-kal-fehler').hidden = !fe; $('pc-kal-fehler').textContent = fe ? t('kalFormat') : '';
    $('pc-kal-vorschau').textContent = ks ? ks.kalender + (ks.gleich ? '\n\n' + ks.gleich : '') : t('kalLeer');
    const m = S.kal.meldung;
    $('pc-kal-stand').textContent = m ? t(m.k, m.v) : S.kal.termine ? t('kalStand', { t: kalUhr() }) : '';
    $('pc-kal-abruf').disabled = S.kal.holt || !S.kal.link || !!fe;
    $('pc-kal-weg').disabled = !S.kal.link && !S.kal.termine;
    $('pc-kal-senden').disabled = !S.verbunden || !!S.beschaeftigt || S.kal.holt || !S.kal.link || !!fe || !S.kal.an;
    const sw = $('pc-kal-sync'); sw.hidden = !S.kal.sync; sw.textContent = S.kal.sync ? t('kalSyncFehler', S.kal.sync) : '';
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
async function abgleichen(opt = {}) {
    if (!S.verbunden || !S.abgleich || S.beschaeftigt) return;
    S.beschaeftigt = 'sende'; zeige();
    try {
        if (S.kal.an && !opt.ohneAbruf) await kalAbrufen(true);    // schlägt der Abruf fehl, bleibt der letzte Stand (die Seite am Picco wird nicht gelöscht)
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
    if (S.kal.an) await kalAbrufen(true);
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
function reiter(r) { S.menue = null; S.reiter = ['text', 'kal', 'buch'].includes(r) ? r : 'liste'; Heinz.lsSet(REITER, S.reiter); S.offen = null; S.scharf = false; S.ergebnis = null; $('pc-ergebnis').textContent = ''; zeigeNotizen(); zeige(); }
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
    $('pc-liste').hidden = S.reiter !== 'liste'; $('pc-notizen').hidden = S.reiter !== 'text' || !!notiz; $('pc-textteil').hidden = !notiz; $('pc-kalender').hidden = S.reiter !== 'kal'; $('pc-buecher').hidden = S.reiter !== 'buch';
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
    document.querySelectorAll('[data-ph]').forEach((e) => { e.placeholder = t(e.getAttribute('data-ph')); });
    $('pc-leer').hidden = S.liste.length > 0;
    $('pc-aufraeumen').disabled = !S.liste.some((e) => e.erledigt);
    const alleBox = $('pc-alle'), nAb = S.liste.filter((e) => e.erledigt).length;
    $('pc-alle-zeile').hidden = !S.liste.length;
    alleBox.checked = !!S.liste.length && nAb === S.liste.length; alleBox.indeterminate = nAb > 0 && nAb < S.liste.length;
    document.querySelectorAll('.pc-weg').forEach((x) => x.setAttribute('aria-label', t('weg')));
    const b = bytes(), nichts = leer();
    $('pc-groesse').textContent = b > MAX_BYTES ? t('zuLang', { b, max: MAX_BYTES }) : t('groesse', { b });
    $('pc-senden').disabled = !S.verbunden || !!S.beschaeftigt || nichts || b > MAX_BYTES || !!tf;
    const lb = $('pc-loeschen');
    lb.disabled = !S.verbunden || !!S.beschaeftigt || !seitenTitel() || !!tf;
    lb.classList.toggle('scharf', S.scharf);
    lb.textContent = S.scharf ? t('loeschenSicher', { t: seitenTitel() }) : t('loeschen');
    zeigeKalender();
    zeigeBuch();
    if (S.ergebnis) $('pc-ergebnis').textContent = t(S.ergebnis.k, S.ergebnis.v);
}

/* ---- Bücher per WLAN (ab Firmware v0.14; Ablauf in mod/buch.js) ---- */
let wlanWarten = null;   // wartet auf „wlan=<IP>“ oder „wlan-fehler“ im Status
function buchStatus(st) {
    const w = B.wlanStand(leseStatus(st).zustand);
    if (wlanWarten && (w.stand === 'bereit' || w.stand === 'fehler')) { const f = wlanWarten; wlanWarten = null; f(w); }
}
function buchHochladen(adresse, datei) {
    return new Promise((ok, fehler) => {
        const x = new XMLHttpRequest(), fd = new FormData();
        fd.append('file', datei, datei.name);
        x.open('POST', adresse);
        x.upload.onprogress = (e) => { if (e.lengthComputable) { S.buch.meldung = { k: 'buchLaedt', v: { n: datei.name, p: Math.floor((100 * e.loaded) / e.total) } }; zeige(); } };
        x.onload = () => (x.status >= 200 && x.status < 300 ? ok() : fehler(new Error((x.responseText || '').trim() || 'HTTP ' + x.status)));
        // Netzfehler: mit Einzelheiten, damit sich am Gerät sehen lässt, wo es hakt (Adresse, Zeit, gesendete Bytes).
        const t0 = Date.now(); let gesendet = 0;
        x.upload.addEventListener('progress', (e) => { gesendet = e.loaded; });
        const genau = (art) => new Error(t('buchNetz', { a: adresse.replace(/\?.*$/, ''), s: ((Date.now() - t0) / 1000).toFixed(1), k: Math.round(gesendet / 1024), g: Math.round(datei.size / 1024), art }));
        x.onerror = () => { const f = genau('error'); f.direkt = gesendet === 0; fehler(f); };
        x.ontimeout = () => fehler(genau('timeout'));
        x.timeout = 10 * 60 * 1000;
        x.send(fd);
    });
}
async function buchUeberServer(ip, datei, direktFehler) {
    S.buch.meldung = { k: 'buchUmweg', v: { n: datei.name } }; zeige();
    let r;
    try {
        r = await fetch('/api/picco/buch?ip=' + encodeURIComponent(ip) + '&name=' + encodeURIComponent(datei.name),
            { method: 'POST', cache: 'no-store', headers: { 'X-Heinz': '1', 'Content-Type': 'application/octet-stream' }, body: datei });
    } catch (e) { throw direktFehler; }
    if (r.status === 404) throw direktFehler;   // älterer Heinz-Server ohne Weiterleitung
    const o = await r.json().catch(() => ({}));
    if (!r.ok || !o.ok) throw new Error(t('buchUmwegFehler', { e: o.error || 'HTTP ' + r.status }));
}
async function buchSenden() {
    const datei = S.buch.datei, bf = B.buchFehler(datei);
    if (bf) { S.buch.meldung = { k: bf === 'zu-gross' ? 'buchZuGross' : 'buchKeinEpub', v: { m: B.MAX_BUCH / 1048576 } }; return zeige(); }
    if (!S.verbunden) {
        // Der Tipp auf „Senden“ darf die Bluetooth-Verbindung selbst aufbauen.
        S.buch.meldung = { k: 'buchVerbinde' }; zeige();
        await verbinden();
        if (!S.verbunden) { S.buch.meldung = { k: 'buchNichtVerbunden' }; return zeige(); }
    }
    S.beschaeftigt = 'buch'; S.buch.meldung = { k: 'buchWlan' }; zeige();
    let an = false, ok = false;
    try {
        try { await funk.steuere(B.buchBefehl(datei.name)); } catch (e) { /* nur der Bildschirm am Picco */ }
        const warte = new Promise((ok) => { wlanWarten = ok; setTimeout(() => { if (wlanWarten === ok) { wlanWarten = null; ok({ stand: 'zeit', ip: '' }); } }, 90000); });
        an = await funk.steuere(B.WLAN_AN);
        if (!an) { wlanWarten = null; S.buch.meldung = { k: 'buchAlt' }; return; }
        const w = await warte;
        if (w.stand !== 'bereit') { S.buch.meldung = { k: w.stand === 'fehler' ? 'buchKeinWlan' : 'buchZeit' }; return; }
        try { await buchHochladen(B.uploadAdresse(w.ip, '/'), datei); }
        catch (e) {
            // Chrome darf der Seite den Weg ins Heimnetz verwehren: dann reicht der Heinz-Server das Buch weiter.
            if (!e || !e.direkt) throw e;
            await buchUeberServer(w.ip, datei, e);
        }
        S.buch.meldung = { k: 'buchOk', v: { n: datei.name } }; ok = true;
    } catch (e) { S.buch.meldung = { k: 'buchUploadFehler', v: { e: (e && e.message) || String(e) } }; }
    finally {
        if (an) { try { await funk.steuere(B.WLAN_AUS); } catch (e) { /* der Picco schaltet nach 3 Minuten selbst ab */ } }
        try { await funk.steuere(ok ? B.BUCH_FERTIG : B.BUCH_FEHLER); } catch (e) { /* nur der Bildschirm am Picco */ }
        S.beschaeftigt = false; zeige();
    }
}
function zeigeBuch() {
    $('pc-buch-senden').disabled = !!S.beschaeftigt || !S.buch.datei;
    $('pc-buch-stand').textContent = S.buch.meldung ? t(S.buch.meldung.k, S.buch.meldung.v) : '';
}

async function verbinden() {
    if (S.verbunden) { funk.vergiss(); S.verbunden = false; S.abgleich = false; S.status = ''; return zeige(); }
    S.beschaeftigt = 'verbinde'; S.ergebnis = null; zeige();
    try {
        const g = await funk.verbinde((st) => { S.status = st; buchStatus(st); zeige(); }, () => { S.verbunden = false; S.status = ''; zeige(); }, (namen) => {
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
        const k = Heinz.lsGet(KAL, {}) || {}, kt = Heinz.lsGet(KAL_T, null);
        S.kal.link = typeof k.link === 'string' ? k.link : ''; S.kal.an = k.an === true;
        if (kt && Array.isArray(kt.termine) && Number.isFinite(kt.abruf)) { S.kal.termine = kt.termine.filter((x) => x && typeof x.titel === 'string' && Number.isFinite(x.von) && Number.isFinite(x.bis)); S.kal.abruf = kt.abruf; }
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
    { const r = Heinz.lsGet(REITER, 'liste'); S.reiter = ['text', 'kal', 'buch'].includes(r) ? r : 'liste'; }
    document.querySelectorAll('[data-reiter]').forEach((b) => b.addEventListener('click', () => reiter(b.dataset.reiter)));
    $('pc-hinzu').addEventListener('click', hinzu);
    $('pc-eintrag').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); hinzu(); } });
    $('pc-aufraeumen').addEventListener('click', () => speichereListe(L.ohneErledigte(S.liste)));
    $('pc-alle').addEventListener('change', (e) => speichereListe(L.alleSetzen(S.liste, e.target.checked)));
    $('pc-mit-erledigt').addEventListener('change', zeige);
    zeigeListe();
    ['pc-titel', 'pc-text'].forEach((id) => $(id).addEventListener('input', notizEingabe));
    $('pc-zeit').addEventListener('input', zeige);
    $('pc-neu-notiz').addEventListener('click', neueNotiz);
    $('pc-zurueck').addEventListener('click', zurNotizliste);
    $('pc-entfernen').addEventListener('click', entfernen);
    $('pc-alles').addEventListener('click', allesSenden);
    $('pc-kal-link').value = S.kal.link;
    $('pc-kal-link').addEventListener('input', kalLinkEingabe);
    $('pc-kal-an').addEventListener('change', () => { S.kal.an = $('pc-kal-an').checked; kalSpeichern(); zeige(); });
    $('pc-kal-abruf').addEventListener('click', () => kalAbrufen());
    $('pc-kal-weg').addEventListener('click', kalWeg);
    $('pc-kal-senden').addEventListener('click', kalSenden);
    $('pc-buch-datei').addEventListener('change', () => { S.buch.datei = $('pc-buch-datei').files[0] || null; S.buch.meldung = null; zeige(); });
    $('pc-buch-senden').addEventListener('click', buchSenden);
    document.addEventListener('pointerdown', (e) => { if (S.menue && !e.target.closest('.pc-notizliste li.offen')) menueZu(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menueZu(); });
    zeigeNotizen();
    zeige();
    window.HeinzPicco = { ready: true, texte: D, inhalt, zustand: S, reiter, allePaket, abgleichen, kalAbrufen, buchSenden };
}
start();
