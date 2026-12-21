/* lib/chat/teilen.js – „Teilen › Heinz UI“ im Chat (Strang AIUIheinz-Teilen, docs/agent/AUFTRAG_Teilen.md, Ablauf und Gründe: docs/agent/TECHNIK.md „Teilen › Heinz UI“).
 * Der Chat bekommt keine neuen Knöpfe: Android schickt den geteilten Inhalt an den Server (POST /teilen), der leitet auf `chat.html?teilen=<Marke>` weiter; `teilenStart` holt den Inhalt
 * einmalig ab (POST /api/teilen/abholen), nimmt die Marke aus der Adresse und macht daraus eine neue Unterhaltung mit der Person, die unter Einrichten steht (Standard „Leser“).
 *   Text geteilt   -> Sprache und Länge prüft der Code (lib/shared/teilen.js), zu langer Text wird sichtbar gekürzt, dann geht die Nachricht an die Person (Engine auf diesem Gerät: sofort).
 *   Adresse geteilt -> nur mit „Online erlauben“ holt der Server die Seite (POST /api/seite, Schutz in seitenabruf.py); sonst bleibt die Adresse als Entwurf im Eingabefeld.
 *   Cloud-Engine   -> nichts wird von allein gesendet: der Text steht im Eingabefeld, der Hinweis sagt, dass er das Gerät verlässt (Beschluss 4 des Auftrags).
 * Die Person gilt nur für diese Teilung: danach (Antwort fertig, Neustart der Seite) kommt die vorige zurück. ES module (docs/MODULE.md). */

import { $, Heinz, PV, Teilen } from './base.js';
import { t } from './i18n.js';
import { entwurfSichern } from './entwurf.js';
import { newChat } from './conversations.js';
import { applyChatConfig, renderSheet } from './model.js';
import { autosize, starte } from './send.js';
import { state } from './state.js';
import { ring, pv } from './status.js';
import { head, hostVon, neueBegruessung, notice, renderLog, setBusy } from './view.js';

const SCHLUESSEL = 'heinz_teilen_person';   // Einrichten: „Teilen geht an“ (Person)
const ZURUECK = 'heinz_teilen_zurueck';     // { prev, dann }: die Person vor dem Teilen, solange „Leser“ gewählt ist

// ---- Person: einstellbar, Standard „Leser“; nur eine, die es gibt ----
export function teilenPerson() {
    const v = Heinz.lsGet(SCHLUESSEL, 'reader');
    return typeof v === 'string' && PV.chatPersonIds().indexOf(v) >= 0 && PV.chatPersonData(v) ? v : 'reader';
}
function personNeuZeichnen() { applyChatConfig(); head(); renderSheet(); if (state.zeichnePerson) state.zeichnePerson(); }
function personWaehlen() {
    const ziel = teilenPerson(), prev = PV.chosenChatPerson() || '';
    if (ziel === prev) return;
    Heinz.lsSet(ZURUECK, { prev: prev, dann: ziel });
    PV.setChatPerson(ziel); neueBegruessung(); personNeuZeichnen();
}
// Die vorige Person zurück, aber nur, wenn der Benutzer in der Zwischenzeit nicht selbst eine andere gewählt hat
export function personZurueck() {
    const z = Heinz.lsGet(ZURUECK, null); if (!z) return;
    try { localStorage.removeItem(ZURUECK); } catch (e) { /* ohne Ablage bleibt die Person gewählt, mehr nicht */ }
    if (PV.chosenChatPerson() === z.dann) { PV.setChatPerson(z.prev || null); neueBegruessung(); personNeuZeichnen(); }
}

// Eingabefeld füllen, ohne einen angefangenen Text zu überschreiben (ein wiederhergestellter Entwurf steht dort schon)
function inEingabe(text) {
    const f = $('q'), alt = f.value.trim();
    f.value = alt ? alt + '\n\n' + text : text; autosize(); entwurfSichern();
}

// ---- Ablauf ----
export function teilenStart() {
    personZurueck();   // eine unterbrochene Teilung (Seite weg, bevor die Antwort fertig war): die vorige Person zurück
    const marke = new URLSearchParams(location.search).get('teilen');
    if (!marke) return Promise.resolve();
    history.replaceState(null, '', location.pathname);   // die Marke aus der Adresse: Neuladen oder Zurück teilt nichts noch einmal
    return fetch('/api/teilen/abholen', { method: 'POST', headers: { 'X-Heinz': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ marke: marke }) })
        .then(function (r) { return r.ok ? r.json() : null; }, function () { return null; })
        .then(function (inhalt) {
            if (!inhalt) { notice('warn', t('teilenWeg')); return; }
            const r = Teilen.trenne({ titel: inhalt.titel, text: inhalt.text, url: inhalt.url });
            if (r.art === 'leer') { notice('warn', t('teilenLeer')); return; }
            if (!state.S.model) { inEingabe(Teilen.nachricht({ titel: r.titel, adresse: r.adresse || r.quelle, text: r.text })); notice('warn', t('noModel')); return; }
            return r.art === 'adresse' ? adresseHolen(r) : textSenden({ titel: r.titel, text: r.text, quelle: r.quelle, adresse: '' });
        });
}

// Text vorbereiten und senden (oder bei Cloud-Engine als Entwurf hinlegen)
function textSenden(o) {
    const rt = PV.chatRuntime(state.S.provider, state.S.model), lokal = pv().local;
    const ctx = lokal ? (rt.options && rt.options.num_ctx) || PV.DEFAULT_CTX : 0;
    const sprache = Teilen.spracheVon(o.text), k = Teilen.kuerze(o.text, Teilen.grenzeFuer(ctx));
    const adresse = o.adresse || o.quelle || '';
    const inhalt = Teilen.nachricht({ titel: o.titel, adresse: adresse, text: k.text });
    newChat(); personWaehlen();
    state.einmal = {
        q: inhalt, zeilen: Teilen.zeilenFuer({ sprache: sprache, gekuerzt: k.gekuerzt }), danach: personZurueck,
        teilen: { titel: o.titel || '', adresse: adresse, zeichen: k.original, gekuerzt: k.gekuerzt, ausgelassen: k.ausgelassen, sprache: sprache }
    };
    if (!lokal) {   // Mauer und Hinweis: ein Cloud-Dienst sieht den Text erst, wenn der Benutzer sendet
        inEingabe(inhalt);
        notice('warn', t('teilenCloud', { e: pv().name }) + (k.gekuerzt ? ' ' + kuerzungText(ctx, k) : ''));
        return;
    }
    const alt = $('q').value;   // ein angefangener Text im Eingabefeld bleibt stehen (starte leert das Feld)
    starte(inhalt, null);
    $('q').value = alt; autosize();
    if (k.gekuerzt) notice('warn', kuerzungText(ctx, k));   // nach starte: es räumt die Hinweise des Chats weg
}
function kuerzungText(ctx, k) { return t('teilenKuerzung', { c: ctx > 0 ? ctx : '–', n: k.ausgelassen }); }

// Seite zur Adresse holen: nur mit „Online erlauben“ (Mauer), sichtbar mit der Adresse, mit dem Stopp-Knopf abbrechbar
function adresseHolen(r) {
    const kopf = Teilen.nachricht({ titel: r.titel, adresse: r.adresse, text: '' });
    if (!PV.onlineAllowed()) { inEingabe(kopf); notice('warn', t('teilenOffline')); return Promise.resolve(); }
    newChat(); personWaehlen();
    const um = { role: 'user', content: kopf, teilen: { titel: r.titel || '', adresse: r.adresse, zeichen: 0, holen: true } };
    state.msgs.push(um); state.msgs.push({ role: 'assistant', content: '', person: PV.chatPerson() || '' });
    state.phase = 'hole'; state.abort = new AbortController(); setBusy(true); renderLog(true);
    const weg = function () { state.msgs.pop(); state.msgs.pop(); state.phase = ''; state.abort = null; setBusy(false); renderLog(false); personZurueck(); };
    return fetch('/api/seite', { method: 'POST', signal: state.abort.signal, headers: { 'X-Heinz': '1', 'X-Heinz-Online': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ url: r.adresse }) })
        .then(function (res) { return res.json().then(function (j) { return { ok: res.ok, j: j }; }, function () { return { ok: false, j: {} }; }); })
        .then(function (a) {
            weg();
            if (!a.ok || !a.j || typeof a.j.text !== 'string') {
                const kind = String((a.j && a.j.kind) || '').replace(/-/g, '_'), key = 'teilenErr_' + kind;
                inEingabe(kopf);
                notice('err', t(t(key) !== key ? key : 'teilenErr', { m: (a.j && a.j.error) || '' }));
                return;
            }
            return textSenden({ titel: a.j.title || r.titel, text: a.j.text, quelle: '', adresse: r.adresse });
        }, function (e) {
            weg(); inEingabe(kopf);
            if (!(e && e.name === 'AbortError')) notice('err', t('teilenErr', { m: (e && e.message) || '' }));
        });
}
