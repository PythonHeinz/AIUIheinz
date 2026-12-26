/* lib/chat/view.js – Kopfzeile, Nachrichtenliste, Hinweisband und Sendeknopf.
 * ES module (docs/MODULE.md): imports what it uses, exports what other files use. */

import { $, Heinz, HeinzBegruessung, HeinzDiff, HeinzPersonas, PV, chipListe, esc, kiKosten, kiText, kiVerlauf, md } from './base.js';
import { t, personName } from './i18n.js';
import { erledige, melde } from './meldungen.js';
import { state } from './state.js';
import { vorlesenPruefen } from './vorlesen.js';
import { checkStatus, preload, pv, ring } from './status.js';

export function head() {
    var p = pv();
    $('mod-t').textContent = (state.S.model || t('model')) + (p.local ? '' : ' · ' + t('cloud'));
    $('q').placeholder = hinweis();
    document.title = t('title');
    checkStatus(); preload();
}
// Begrüßung und Eingabehinweis richten sich nach der Person des Chats (lib/begruessung.js, docs/PERSONEN.md Abschnitt 7)
function personId() { return PV.chatPerson() || 'neutral'; }
function hinweis() { var id = personId(); return HeinzBegruessung.hinweis(id, Heinz.lang, PV.isExtraPerson(id) ? personName(id) : PV.chatPersonName(id)); }
function gruss() { return HeinzBegruessung.gruss(personId(), Heinz.lang); }
export function neueBegruessung() { HeinzBegruessung.neu(); }
var bildOffen = {};
// Tipp auf ein gelesenes Bild in der Nachricht; true, wenn der Tipp behandelt wurde
export function onBildText(e) {
    var im = e.target.closest && e.target.closest('.msg-img[data-bt]'); if (!im) return false;
    var m = state.msgs[+im.getAttribute('data-bt')]; if (!m || !m.bildText) return true; bildOffen[m.bildText] = !bildOffen[m.bildText]; renderLog(false); return true;
}
// Mitscrollen nur, solange man unten ist (wie bei den üblichen Chat-Apps): Wer während einer Antwort nach oben liest, wird nicht nach unten gezogen.
// `abseits` folgt der Scrollposition (mehr als 60 px über dem Ende); `lief`: der vorige Aufruf war ein Streaming-Aufruf. Der erste Aufruf einer Antwort (direkt nach dem Senden)
// und alle Aufrufe außerhalb einer Antwort (Unterhaltung öffnen, neuer Chat) springen wie bisher nach unten.
var abseits = false, lief = false;
(function () { var b = $('log'); if (b) b.addEventListener('scroll', function () { abseits = b.scrollHeight - b.scrollTop - b.clientHeight > 60; }, { passive: true }); })();
// ---- Geteilte Nachricht (Teilen › Heinz UI, lib/chat/teilen.js): Überschrift und Herkunft, der Text klappt per Antippen auf (wie das gelesene Bild, kein eigenes Bedienelement) ----
var teilenOffen = {};
var TEILEN_VORSCHAU = 240;
export function hostVon(a) { try { return new URL(a).hostname.replace(/^www\./, ''); } catch (e) { return a || ''; } }
function teilenAnsicht(m, i) {
    var x = m.teilen, h = x.adresse ? hostVon(x.adresse) : '', name = x.titel || h || t('teilenText');
    var meta = [h, x.holen ? t('teilenAdresse', { a: h }) : t('teilenZeichen', { n: x.zeichen }), x.gekuerzt ? t('teilenGekuerzt') : ''].filter(Boolean);
    if (x.holen && h) meta = [t('teilenAdresse', { a: h })];
    var text = x.holen ? '' : (teilenOffen[i + ':' + m.content.length] || m.content.length <= TEILEN_VORSCHAU ? m.content : m.content.slice(0, TEILEN_VORSCHAU).trimEnd() + ' …');
    return '<div class="msg u share" data-tl="' + i + '"><div><b>' + esc(name) + '</b>\n<small>' + esc(meta.join(' · ')) + '</small>' + (text ? '\n<span class="share-t">' + esc(text) + '</span>' : '') + '</div></div>';
}
export function onTeilenText(e) {
    var b = e.target.closest && e.target.closest('.msg.share[data-tl]'); if (!b) return false;
    var i = +b.getAttribute('data-tl'), m = state.msgs[i]; if (!m || !m.teilen || m.teilen.holen) return true;
    var k = i + ':' + m.content.length; teilenOffen[k] = !teilenOffen[k]; renderLog(false);
    return true;
}
export function renderLog(streaming) {
    var box = $('log');
    var halten = lief && abseits, y = box.scrollTop;   // vor dem Neuaufbau merken
    lief = !!streaming;
    if (!state.msgs.length) vorlesenPruefen();
    if (!state.msgs.length && !state.S.model) { box.innerHTML = '<div class="empty"><b>' + esc(gruss()) + '</b><span>' + esc(t('setupSentence')) + '</span><button type="button" class="pill" data-setup>' + esc(t('setupBtn')) + '</button></div>'; return; }   // first start: the default configuration has no model yet
    if (!state.msgs.length) { box.innerHTML = '<div class="empty"><b>' + esc(gruss()) + '</b><span>' + esc(t('sub', { m: state.S.model || '–' })) + '</span></div>'; return; }
    box.innerHTML = state.msgs.map(function (m, i) {
        if (m.role === 'user') {
            if (m.teilen) return teilenAnsicht(m, i);
            // Gelesenes Bild: Antippen des Bildes zeigt/verbirgt den Text, den das Chatmodell bekommen hat (kein eigenes Bedienelement)
            var bt = m.bildText ? ' data-bt="' + i + '"' : '';
            return '<div class="msg u">' + (m.medien || []).map(function (id) { return '<img class="msg-img" data-medium="' + esc(id) + '"' + bt + ' alt="">'; }).join('')
                + (m.bildText && bildOffen[m.bildText] ? '<div class="bild-text">' + esc(m.bildText) + '</div>' : '') + '<div>' + esc(m.content) + '</div></div>';
        }
        if (m.ki) return '<div class="msg a ki">' + (m.medien || []).map(function (id) { return '<img class="msg-img" data-medium="' + esc(id) + '" alt="' + esc(kiText(Heinz.lang)) + '">'; }).join('') + (streaming && i === state.msgs.length - 1 && !(m.medien || []).length ? '<i class="ph">' + esc(kiText(Heinz.lang) + ' …') + '</i>' : '<span class="ki-badge">' + esc(kiText(Heinz.lang)) + (m.model ? ' · ' + esc(m.model) : '') + (kiKosten(m, Heinz.lang) ? ' · ' + esc(kiKosten(m, Heinz.lang)) : '') + (kiVerlauf(m, Heinz.lang) ? ' · ' + esc(kiVerlauf(m, Heinz.lang)) : '') + '</span>') + '</div>';
        var last = streaming && i === state.msgs.length - 1;
        var wait = last && !m.content && state.phase ? '<i class="ph">' + esc(t('ph_' + state.phase)) + '</i>' : '';
        return '<div class="msg a">' + wait + (last ? md(m.content) : diffAntwort(i) || md(m.content)) + (last ? '<span class="cur"></span>' : '') + quellenChips(m) + (last ? '' : '<br><button class="ibtn cp" type="button" data-cp="' + i + '" aria-label="' + t('copy') + '"><svg class="i sm"><use href="/lib/icons.svg#i-copy"/></svg></button>' + (i === state.msgs.length - 1 && m.content ? '<button class="ibtn cp" type="button" data-vl aria-label="' + t('readAloud') + '"><svg class="i sm"><use href="/lib/icons.svg#i-volume"/></svg></button>' : '')) + '</div>';
    }).join('');
    vorlesenPruefen();
    if (state.anhang) state.anhang.zeigeBilder(box);
    if (halten) box.scrollTop = y; else box.scrollTo({ top: box.scrollHeight, behavior: 'instant' });   // 'instant': das CSS `scroll-behavior: smooth` würde jeden Schritt animieren und gegen das Lesen ankämpfen
}
// Person mit Wortvergleich (Lecture, lib/personas.js `diff`): fertige Antwort gegen die Nachricht davor, geändertes Wort alt durchgestrichen, neu hervorgehoben, darunter die Zahl.
// Gesendet, gespeichert und kopiert wird der reine Text (m.content); ohne Vergleich (kein Treffer, zu lang) zeigt die Seite die Antwort wie jede andere.
function diffAntwort(i) {
    var m = state.msgs[i], x = m && m.person ? HeinzPersonas.extra(m.person) : null, u = state.msgs[i - 1];
    if (!x || !x.diff || !u || u.role !== 'user' || !m.content) return '';
    var r = HeinzDiff.vergleiche(u.content, m.content); if (!r) return '';
    var h = r.teile.map(function (p) { return p.art === 'gleich' ? esc(p.text) : '<' + (p.art === 'alt' ? 'del' : 'ins') + ' class="dif-' + p.art + '">' + esc(p.text.replace(/\s+$/, '')) + '</' + (p.art === 'alt' ? 'del' : 'ins') + '>' + (/\s$/.test(p.text) ? ' ' : ''); }).join('');
    return '<p class="dif">' + h + '</p><p class="dif-n">' + esc(r.anzahl === 0 ? t('dif0') : r.anzahl === 1 ? t('dif1') : t('difN', { n: r.anzahl })) + '</p>';
}
// Quellenchips unter der Antwort (Titel, Link, Lizenz); nur http(s)-Links werden zu Links. Gespeichert mit der Unterhaltung (m.quellen).
function quellenChips(m) {
    if (!m.quellen || !m.quellen.length) return '';
    var c = chipListe(m.content, m.quellen);   // the model named sources: only those; otherwise all excerpts it was given, labelled as such
    return '<div class="src">' + (c.alle ? '<span class="srcl">' + esc(t('excerpts')) + '</span>' : '') + c.liste.map(function (q) {
        var txt = '[' + q.nr + '] ' + esc(q.titel) + (q.lizenz ? ' · ' + esc(q.lizenz) : '');
        return /^https?:\/\//.test(q.link || '') ? '<a class="chip" href="' + esc(q.link) + '" target="_blank" rel="noopener noreferrer" title="' + esc(q.angabe || '') + '">' + txt + '</a>' : '<span class="chip" title="' + esc(q.angabe || '') + '">' + txt + '</span>';
    }).join('') + '</div>';
}
// Hinweise des Chats gehen in die Glocke (Meldung `chat-note`; leerer Text räumt alle weg). Jeder Text ist eine eigene Instanz: mehrere Fehler stehen getrennt im Verlauf.
export function notice(kind, text) {
    if (!text) { erledige('chat-note'); return; }
    melde('chat-note', { text: text, art: kind === 'err' ? 'fehler' : kind === 'warn' ? 'warn' : 'info', instanz: text });
}
export function setBusy(b) {
    state.gen = b; if (b) { state.gotTok = false; if (state.preAbort) { state.preAbort = null; } } ring(); if (!b) checkStatus();
    $('send').innerHTML = '<svg class="i"><use href="/lib/icons.svg#i-' + (b ? 'stop' : 'send') + '"/></svg>';
    $('send').setAttribute('aria-label', b ? 'Stop' : 'Send');
}
