/* tools/wikiheinz/ui/main.js – Einstieg von WikiHeinz: Speicher öffnen, Reiter, Sprache. Nur Oberfläche; Logik in ../../../lib/wissen/. */
import { Heinz, HeinzStore, $ } from './base.js';
import { D } from './i18n.js';
import { S, t, on, emit, msg, ladeQuellen } from './state.js';
import { oeffne } from '../../../lib/wissen/db.js';
import { initStoebern } from './stoebern.js';
import { initWiki } from './wiki.js';
import { initErfassen } from './erfassen.js';
import { initModellwahl } from './modellwahl.js';
import { initQuellen } from './quellen.js';
import { initBedeutung } from './bedeutung.js';
import { initServerImport } from './serverimport.js';
import { initFragen } from './fragen.js';
import { initEntwurf } from './entwurf.js';

function applyI18n() {
    document.documentElement.lang = Heinz.lang;
    document.querySelectorAll('[data-i]').forEach(e => { e.textContent = t(e.getAttribute('data-i')); });
    document.querySelectorAll('[data-ph]').forEach(e => { e.placeholder = t(e.getAttribute('data-ph')); });
    document.title = 'AIUIheinz · ' + t('title');
}
function tab(name) {
    S.tab = name;
    for (const b of document.querySelectorAll('#tabs button')) b.classList.toggle('on', b.dataset.tab === name);
    for (const id of ['stoebern', 'fragen', 'wiki', 'erfassen', 'quellen']) $('p-' + id).hidden = id !== name;
    emit('tabwechsel', name);
}

(async function init() {
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    await HeinzStore.open();
    S.sp = await oeffne();
    applyI18n();
    on('msg', msg); on('tab', tab);
    document.getElementById('tabs').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-tab]'); if (b) tab(b.dataset.tab); });
    await ladeQuellen();
    initStoebern(); initFragen(); initWiki(); initModellwahl(); initErfassen(); initQuellen(); initBedeutung(); initServerImport();
    initEntwurf();   // Frage, Filter, offener Eintrag und Reiter überleben App-Wechsel (lib/shared/entwurf.js)
    if (S.sp.info().art === 'memory') msg(t('storeMem'), 'warn');
    Heinz.onLang(() => { applyI18n(); emit('lang'); });
    window.__wikiReady = true;
})();
