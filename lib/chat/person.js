/* lib/chat/person.js – Personenwahl des Heinz Chat: zweiter Punkt „Person“ in der Seitenleiste unter „Wissen“.
 * Tippen klappt darunter runde Knöpfe mit Bild und Name auf: Neutral (Standard), Heinz, Wilson, Nativ (Person des Modells); eigene Personen des Benutzers kommen später dazu.
 * Die Wahl (PV.setChatPerson) tauscht nur Prompt, Ton und Stoppwörter und gilt ab der nächsten Nachricht, auch in einer laufenden Unterhaltung; Engine, Modell und Laufzeit
 * bleiben die der Konfiguration (lib/providers.js, chatConfig). Das Bild ist ein Symbol, bis die Porträts der Personen vorliegen (Feld `bild` unten).
 * ES module (docs/MODULE.md): imports what it uses, exports what other files use. */

import { Heinz, PV } from './base.js';
import { t, personName } from './i18n.js';
import { applyChatConfig, renderSheet } from './model.js';
import { save } from './conversations.js';
import { head } from './view.js';

const BILD = { neutral: { symbol: 'i-chats' }, heinz: { symbol: 'i-m-heinz' }, wilson: { symbol: 'i-m-wilson' }, native: { symbol: 'i-m-native' } };
const NS = 'http://www.w3.org/2000/svg';
function symbol(id) { const svg = document.createElementNS(NS, 'svg'), use = document.createElementNS(NS, 'use'); svg.setAttribute('class', 'i'); use.setAttribute('href', '/lib/icons.svg#' + id); svg.appendChild(use); return svg; }
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }

export function initPerson(leiste) {
    const host = leiste.punkt({ id: 'person' }).el;
    host.classList.add('psw');
    const kopf = el('button', 'sl-zeile psw-zeile'); kopf.type = 'button'; kopf.setAttribute('aria-expanded', 'false');
    const tile = el('span', 'sl-tile'), tx = el('span', 'sl-tx'), t1 = el('b'), t2 = el('small');
    tx.append(t1, t2); kopf.append(tile, tx);
    const pfeil = symbol('i-chev-d'); pfeil.setAttribute('class', 'i sm psw-pfeil'); kopf.appendChild(pfeil);
    const liste = el('div', 'psw-liste'); liste.hidden = true;
    const hint = el('p', 'psw-hint'); hint.hidden = true;
    host.append(kopf, liste, hint);

    function aktuell() { return PV.chatPerson(); }
    function zeichne() {
        const id = aktuell();
        t1.textContent = t('perTitle'); t2.textContent = id ? personName(id) : t('perCfg');
        tile.textContent = ''; tile.appendChild(symbol((BILD[id] || { symbol: 'i-sliders' }).symbol));
        host.classList.toggle('on', !!id && id !== 'neutral');
        liste.textContent = '';
        PV.CHAT_PERSONS.forEach(function (p) {
            const b = el('button', 'psw-item' + (p === id ? ' on' : '')); b.type = 'button'; b.dataset.person = p; b.setAttribute('aria-pressed', p === id ? 'true' : 'false');
            const kachel = el('span', 'sl-tile'); kachel.appendChild(symbol(BILD[p].symbol));
            b.append(kachel, el('b', '', personName(p)));
            liste.appendChild(b);
        });
        hint.textContent = t('perHint');
    }
    function auf(b) { liste.hidden = !b; hint.hidden = !b; kopf.classList.toggle('open', b); kopf.setAttribute('aria-expanded', b ? 'true' : 'false'); }
    kopf.addEventListener('click', function () { auf(liste.hidden); });
    liste.addEventListener('click', function (e) {
        const b = e.target.closest('[data-person]'); if (!b) return;
        PV.setChatPerson(b.dataset.person);
        applyChatConfig(); save(); zeichne(); head(); renderSheet();
        auf(false); leiste.schliesse();
    });
    Heinz.onLang(zeichne);
    zeichne();
}
