/* tools/studio/ui/main.js – Einstieg des Bildstudios: Einstellungen laden, Reiter, Sprache. Nur Oberfläche; Logik in ../mod/. */
import { Heinz, $ } from './base.js';
import { D } from './i18n.js';
import { S, t, on, emit, ladeEinstellungen } from './state.js';
import { initBibliothek, ladeListe } from './bibliothek.js';
import { initBearbeiten, zeichne as zeichneBearbeiten } from './bearbeiten.js';
import { initEinstellungen, zeichneEinstellungen } from './einstellungen.js';

function applyI18n() {
    document.documentElement.lang = Heinz.lang;
    document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = t(e.getAttribute('data-i')); });
    document.title = 'AIUIheinz · ' + t('title');
}
function zeigeTab(name) {
    S.tab = name;
    document.querySelectorAll('[data-sec]').forEach((s) => { s.hidden = s.getAttribute('data-sec') !== name; });
    document.querySelectorAll('#tabs [data-tab]').forEach((b) => { const on_ = b.getAttribute('data-tab') === name; b.classList.toggle('on', on_); b.setAttribute('aria-selected', on_); });
    if (name === 'ein') zeichneEinstellungen();
    if (name === 'bea') zeichneBearbeiten();
}

(async function init() {
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    await ladeEinstellungen();
    applyI18n();
    initBibliothek(); initBearbeiten(); initEinstellungen();
    $('tabs').addEventListener('click', (ev) => { const b = ev.target.closest('[data-tab]'); if (b) zeigeTab(b.getAttribute('data-tab')); });
    on('open', () => zeigeTab('bea'));
    on('tab', zeigeTab);
    on('cfg', zeichneBearbeiten);
    Heinz.onLang(() => { applyI18n(); emit('lang'); emit('liste'); });
    zeigeTab('bib');
    await ladeListe();
    document.body.dataset.ready = '1';
})();
