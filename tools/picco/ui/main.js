/* tools/picco/ui/main.js – Einstieg der Sendeseite: Texte EN/DE, Gerät verbinden, Text als Rahmen senden, Entwurf sichern. */
import { HeinzStore } from '../../../lib/store.js';
import { entwurfLesen, entwurfWaechter } from '../../../lib/shared/entwurf.js';
import { baueText, zerlege, zeitText, MAX_BYTES } from '../mod/rahmen.js';
import * as funk from '../mod/funk.js';

const D = {
    en: {
        sub: 'Picco', kein: 'Picco not connected', getrennt: 'Bluetooth: not connected', verbindet: 'Connecting…', verbunden: 'Bluetooth: connected',
        verbinden: 'Connect', trennen: 'Disconnect', titelL: 'Title', textL: 'Text', zeitL: 'add time', senden: 'Send to Picco',
        sendet: 'Sending {n} of {m}…', gesendet: 'Sent at {t} ({b} bytes).', fehler: 'Not sent: {e}', zuLang: 'Too long: {b} of {max} bytes.',
        groesse: '{b} bytes', abgebrochen: 'No device chosen.',
        nobt: 'This browser has no Web Bluetooth. Use Chrome on Android and open Heinz UI via localhost.',
        unsicher: 'Bluetooth needs a secure address. Open Heinz UI via http://localhost:3000.',
        info: 'On the Picco, open Dashboard first so it is visible over Bluetooth. Nothing goes over the internet.'
    },
    de: {
        sub: 'Picco', kein: 'Picco nicht verbunden', getrennt: 'Bluetooth: nicht verbunden', verbindet: 'Verbinde…', verbunden: 'Bluetooth: verbunden',
        verbinden: 'Verbinden', trennen: 'Trennen', titelL: 'Titel', textL: 'Text', zeitL: 'Uhrzeit anfügen', senden: 'An Picco senden',
        sendet: 'Sende {n} von {m}…', gesendet: 'Gesendet um {t} ({b} Bytes).', fehler: 'Nicht gesendet: {e}', zuLang: 'Zu lang: {b} von {max} Bytes.',
        groesse: '{b} Bytes', abgebrochen: 'Kein Gerät gewählt.',
        nobt: 'Dieser Browser hat kein Web Bluetooth. Nimm Chrome auf Android und öffne Heinz UI über localhost.',
        unsicher: 'Bluetooth braucht eine sichere Adresse. Öffne Heinz UI über http://localhost:3000.',
        info: 'Am Picco zuerst „Dashboard“ öffnen, dann ist er per Bluetooth sichtbar. Nichts geht übers Internet.'
    }
};
const $ = (id) => document.getElementById(id);
const S = { name: '', status: '', verbunden: false, beschaeftigt: false, ergebnis: null };
const t = (k, v) => Heinz.t(D, k, v);

function inhalt() { return baueText({ titel: $('pc-titel').value, text: $('pc-text').value, zeit: $('pc-zeit').checked ? zeitText(new Date()) : '' }); }
function bytes() { return new TextEncoder().encode(inhalt()).length; }

function zeige() {
    document.documentElement.lang = Heinz.lang;
    document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = t(e.getAttribute('data-i')); });
    $('pc-name').textContent = S.verbunden ? S.name : t('kein');
    $('pc-status').textContent = S.verbunden ? t('verbunden') + (S.status ? ' · ' + S.status : '') : S.beschaeftigt === 'verbinde' ? t('verbindet') : t('getrennt');
    $('pc-verbinden').textContent = S.verbunden ? t('trennen') : t('verbinden');
    const v = funk.verfuegbar(), h = $('pc-hinweis');
    h.hidden = v === 'ok'; h.textContent = v === 'unsicher' ? t('unsicher') : v === 'kein-bluetooth' ? t('nobt') : '';
    $('pc-verbinden').disabled = v !== 'ok' || !!S.beschaeftigt;
    const b = bytes(), leer = !$('pc-text').value.trim() && !$('pc-titel').value.trim();
    $('pc-groesse').textContent = b > MAX_BYTES ? t('zuLang', { b, max: MAX_BYTES }) : t('groesse', { b });
    $('pc-senden').disabled = !S.verbunden || !!S.beschaeftigt || leer || b > MAX_BYTES;
    if (S.ergebnis) $('pc-ergebnis').textContent = t(S.ergebnis.k, S.ergebnis.v);
}

async function verbinden() {
    if (S.verbunden) { funk.vergiss(); S.verbunden = false; S.status = ''; return zeige(); }
    S.beschaeftigt = 'verbinde'; S.ergebnis = null; zeige();
    try {
        const g = await funk.verbinde((st) => { S.status = st; zeige(); }, () => { S.verbunden = false; S.status = ''; zeige(); });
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
        const e = entwurfLesen('picco');
        if (e) { $('pc-titel').value = e.titel || ''; $('pc-text').value = e.text || ''; }
        entwurfWaechter({ seite: 'picco', sammle: () => ($('pc-titel').value || $('pc-text').value) ? { titel: $('pc-titel').value, text: $('pc-text').value } : null });
    } catch (err) { /* Entwurf ist eine Zugabe */ }
    $('pc-verbinden').addEventListener('click', verbinden);
    $('pc-senden').addEventListener('click', senden);
    ['pc-titel', 'pc-text', 'pc-zeit'].forEach((id) => $(id).addEventListener('input', zeige));
    zeige();
    window.HeinzPicco = { ready: true, texte: D, inhalt, zustand: S };
}
start();
