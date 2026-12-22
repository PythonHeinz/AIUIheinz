/* lib/chat/send.js – Senden, Abbruch und Anfrage an die Engine.
 * ES module (docs/MODULE.md): imports what it uses, exports what other files use. */

import { $, Heinz, HeinzPersonas, haltWach, tipp, HeinzSprache, HeinzWissen, PV, bildAuftrag, vorlageFehler, frageFuerSuche, kontextMitBildNotiz, quellenKurz, systemMit, wissenZustand } from './base.js';
import { persist } from './conversations.js';
import { t } from './i18n.js';
import { renderSheet } from './model.js';
import { state } from './state.js';
import { ring } from './status.js';
import { notice, renderLog, setBusy } from './view.js';

// ---- Wissen: der Schalter über dem Eingabefeld (lib/chat/wissen.js, Zustand `heinz_wissen`), nicht die Konfiguration ----
// Nur Engines auf diesem Gerät: Auszüge gehen nie an eine Online-Engine. Der Baustein ruft kein Modell selbst auf; `senden` kommt von hier.
function wissenZustandJetzt() {
    var c = PV.chatConfig(), w = wissenZustand(c && c.model === state.S.model ? c.wissen : null);
    if (!w.an) return null;
    var p = PV.get(state.S.provider);
    if (!p || !p.local) { notice('warn', t('wissenLocal')); return null; }
    return w;
}
// Kurze Nachfragen („Das ist falsch“) haben kein Thema: lief die vorige Antwort mit Quellen, geht die vorige Frage in die Suche ein.
function frageFuerWissen(q) {
    var n = state.msgs.length, prevA = state.msgs[n - 3], prevU = state.msgs[n - 4];
    return frageFuerSuche(q, prevU && prevU.role === 'user' ? prevU.content : '', !!(prevA && prevA.role === 'assistant' && prevA.quellen && prevA.quellen.length));
}
function holeWissen(q, w, rt, signal) {
    var senden = function (a) {
        return PV.chat(state.S.provider, { model: state.S.model, system: a.system, messages: [{ role: 'user', content: a.user }], format: a.format, signal: signal, options: Object.assign({}, rt.options || {}, { temperature: 0, num_predict: 80 }), keepAlive: rt.keepAlive, extra: PV.chatExtra(state.S.provider, state.S.model) }).then(function (r) { return r.text; });
    };
    state.phase = 'suche'; ring();
    return HeinzWissen.kontext(frageFuerWissen(q), { senden: senden, quellen: w.quellen && w.quellen.length ? w.quellen : undefined, begriffeVom: w.begriffe === 'modell' ? 'modell' : 'app', signal: signal,
        onStatus: function (s) { state.phase = s; ring(); renderLog(true); } })
        .then(function (k) {
            var m = state.msgs[state.msgs.length - 1];
            if (k && k.verwendet && k.verwendet.length) m.quellen = quellenKurz(k.verwendet);
            return k;
        }, function (e) { if (e && e.name === 'AbortError') throw e; state.phase = ''; notice('warn', t('wissenErr')); return null; });
}
// Personen mit Zeilen pro Nachricht (Heinz, lib/personas.js): Ist die zugewiesene Konfiguration unverändert diese Person, hängt der Chat die Sprachzeile zur Sprache der Nachricht
// (und selten die Laune-Zeile) an das Ende des Systemprompts, wie das Dashboard. Ein geänderter Prompt gilt genau, wie der Benutzer ihn geschrieben hat.
function zeilenFuer(q) {
    var c = PV.chatConfig();
    if (!c || c.model !== state.S.model || !c.person) return '';
    var p = HeinzPersonas.get(c.person);
    if (!p || !p.lines || c.prompt !== p.system) return '';
    return HeinzSprache.anhang(p, q, Heinz.lang);
}
function systemMitK(k, zeilen) { var s = systemMit(PV.chatSystemFor(state.S.model) || '', k); return zeilen ? s + '\n\n' + zeilen : s; }
// ---- sending ----
export function send() {
    if (state.gen) { if (state.abort) state.abort.abort(); return; }
    var q = $('q').value.trim(); if (!q) return;
    if (state.erzeugen && state.erzeugen.an()) return erzeuge(q);   // Bildmodus: der Text ist ein Bildauftrag, kein Chat mit dem Modell
    if (!state.S.model) { notice('warn', t('noModel')); Heinz.sheetOpen('sh-model'); renderSheet(); return; }
    var a = state.anhang;
    if (!a || !a.ids().length) return starte(q, null);
    // mit Bild: erst prüfen, ob das Modell Bilder liest, dann der Hinweis „verlässt das Gerät“ (nur Engines außerhalb des Geräts), dann senden
    a.pruefen().then(function (r) {
        if (!r.ok) { notice('warn', r.grund); return; }
        return a.fragen(r.ersatz).then(function (ok) {
            if (!ok) return;
            return a.nimm().then(function (b) {
                if (!r.ersatz) return starte(q, b, r.hinweis);
                // Bild-lesen-Platz: dessen Modell beschreibt das Bild, das Chatmodell antwortet mit dieser Beschreibung
                notice('', ''); setBusy(true); state.abort = new AbortController();
                return a.lesen(r.ersatz, b.ids).then(function (text) {
                    setBusy(false); state.abort = null;
                    starte(q, b, a.hinweisGelesen(r.ersatz), { text: text, von: r.ersatz.model });
                }, function (e) {
                    setBusy(false); state.abort = null;
                    var code = e && e.code;
                    notice('err', code === 'ONLINE_BLOCKED' ? t('blocked') : code === 'NO_KEY' ? t('noKey') : a.fehlerGelesen(r.ersatz, e));
                });
            });
        });
    });
}
// Bild erzeugen (Schritt 3): Auftrag und Ergebnis stehen in der Unterhaltung, gehören aber nicht in den Kontext des Chatmodells (`gen`, `ki`)
// Mit angehängtem Bild wird es bearbeitet (Bild plus Anweisung: Google, OpenRouter, WaveSpeed-Edit-Modelle); das Foto verlässt dazu das Gerät, deshalb vorher die Frage des Bildhinweises.
async function erzeuge(q) {
    notice('', '');
    var ids = state.anhang ? state.anhang.ids() : [], eingaben = [];
    if (ids.length) {
        if (!(await state.anhang.fragen(state.erzeugen.ziel()))) return;
        eingaben = (await state.anhang.nimm()).images;
    }
    var am = { role: 'assistant', content: '', ki: true, medien: [] }, um = { role: 'user', content: q, gen: true }; if (ids.length) um.medien = ids;
    var auftrag = bildAuftrag(q, state.msgs, Heinz.lang, state.erzeugen.grenze());   // Verlauf vor diesem Auftrag
    state.msgs.push(um); state.msgs.push(am);
    if (ids.length) state.anhang.leeren();
    leereEingabe(q); setBusy(true); renderLog(true);
    var frei = haltWach();
    state.abort = new AbortController();
    state.erzeugen.erzeugen(auftrag.prompt, state.abort.signal, eingaben).then(function (r) {
        am.medien = r.ids; if (auftrag.n) am.verlauf = auftrag.n; am.engine = r.engine; am.model = r.model; if (r.usd !== null && r.usd !== undefined) am.usd = r.usd;
        tipp();
    }, function (e) {
        state.msgs.pop(); state.msgs.pop(); $('q').value = q; autosize(); if (ids.length) state.anhang.setze(ids);
        if (!(e && e.name === 'AbortError')) notice('err', vorlageFehler(e, Heinz.lang, ids.length > 0) || t('err', { m: (e && e.message) || '' }));
    }).then(function () { frei(); setBusy(false); state.abort = null; persist(); renderLog(false); });
}
// Eingabefeld nach dem Absenden leeren. Handy-Tastaturen (Android) können den eben getippten Text, der noch im Vorschlagsmodus steht, wieder einsetzen
// (Handytest 04.12.2026: der Text blieb im Feld, während das Modell antwortete). Solange die Antwort läuft, wird derselbe Text kurz darauf noch einmal entfernt.
function leereEingabe(gesendet) {
    var f = $('q'); f.value = ''; autosize();
    [60, 250, 700, 1500].forEach(function (ms) {
        setTimeout(function () { var g = $('q'); if (state.gen && g.value === gesendet) { g.blur(); g.value = ''; autosize(); } }, ms);
    });
}
// `state.einmal` (Teilen, lib/chat/teilen.js) gilt nur für genau diese Nachricht: Zeilen für die Person „Leser“, Kennzeichnung der Nachricht, kein Wissen (die Nachricht ist ein ganzer Artikel,
// kein Suchbegriff) und ein Rückruf, wenn die Antwort fertig ist (Person zurück).
export function starte(q, bild, hinweis, gelesen) {
    var ein = state.einmal && state.einmal.q === q ? state.einmal : null; state.einmal = null;
    notice(hinweis && !gelesen ? 'warn' : '', hinweis || '');
    var um = { role: 'user', content: q }; if (bild && bild.ids.length) um.medien = bild.ids; if (ein && ein.teilen) um.teilen = ein.teilen;
    if (gelesen) { um.bildText = gelesen.text; um.bildVon = gelesen.von; }
    state.msgs.push(um); state.msgs.push({ role: 'assistant', content: '', person: PV.chatPerson() || '', personName: PV.chatPersonName(PV.chatPerson()) || undefined });
    if (bild) state.anhang.leeren();
    leereEingabe(q); setBusy(true); renderLog(true);
    var frei = haltWach();   // Bildschirm an, bis die Antwort da ist (Vibration am Ende nur bei sichtbarer Seite)
    state.abort = new AbortController();
    var raw = kontextMitBildNotiz(state.msgs.slice(0, -1), Heinz.lang).map(function (m) { return { role: m.role, content: m.content, medien: m.medien, bildText: m.bildText, bildVon: m.bildVon }; });
    var histP = raw.some(function (m) { return m.medien && m.medien.length; }) ? state.anhang.bilderFuer(raw) : Promise.resolve(raw.map(function (m) { return { role: m.role, content: m.content }; }));
    var rt = PV.chatRuntime(state.S.provider, state.S.model);   // Threads, Kontext (aus der Konfiguration des Chat), Haltezeit
    var sig = state.abort.signal, w = ein ? null : wissenZustandJetzt(), zeilen = ein && ein.zeilen ? ein.zeilen : zeilenFuer(q);
    var pre = w ? holeWissen(q, w, rt, sig) : Promise.resolve(null);
    pre.then(function (k) { return PV.prepare(state.S.provider, state.S.model).then(function () { return k; }); }).then(function (k) { state.phase = ''; ring(); return histP.then(function (hist) { return PV.chat(state.S.provider, { model: state.S.model, system: systemMitK(k, zeilen), messages: hist, options: Object.assign({}, state.S.provider === 'ollama' ? PV.chatSamplingFor(state.S.model) : {}, rt.options), keepAlive: rt.keepAlive, extra: PV.chatExtra(state.S.provider, state.S.model), stream: true, signal: state.abort.signal, onDelta: function (d) { if (!state.gotTok) { state.gotTok = true; ring(); } state.msgs[state.msgs.length - 1].content += d; renderLog(true); } }); }); })
        .then(function (res) {
            if (bild && res && state.anhang) state.anhang.danach(res.stats, PV.lastExchange && PV.lastExchange.provider === state.S.provider ? PV.lastExchange.usage : null);
            tipp();   // fertig: ein kurzer Tipp (nicht bei Abbruch oder Fehler)
        }, function (e) {
            if (e && e.name === 'AbortError') { state.msgs[state.msgs.length - 1].content += (state.msgs[state.msgs.length - 1].content ? ' ' : '') + t('stopped'); return; }
            var code = e && e.code, m = code === 'ONLINE_BLOCKED' ? t('blocked') : code === 'NO_KEY' ? t('noKey') : t('err', { m: (e && e.message) || '' });
            if (!state.msgs[state.msgs.length - 1].content) state.msgs.pop();
            if (state.msgs.length && state.msgs[state.msgs.length - 1].role === 'user') { $('q').value = state.msgs.pop().content; autosize(); if (bild && state.anhang) state.anhang.setze(bild.ids); }
            notice('err', m);
        }).then(function () { frei(); state.phase = ''; setBusy(false); state.abort = null; persist(); renderLog(false); if (ein && ein.danach) ein.danach(); });
}
export function autosize() { var q = $('q'); q.style.height = 'auto'; q.style.height = (q.value ? Math.min(q.scrollHeight, innerHeight * .34) : parseFloat(getComputedStyle(q).lineHeight) + parseFloat(getComputedStyle(q).paddingTop) + parseFloat(getComputedStyle(q).paddingBottom) || 44) + 'px'; }
