/* tools/studio/ui/main.js – Einstieg des Bildstudios: Einstellungen laden, Bühne, Dock, Blätter, Sprache. Nur Oberfläche; Logik in ../mod/. */
import { Heinz, $ } from './base.js';
import { D } from './i18n.js';
import { S, t, on, emit, ladeEinstellungen } from './state.js';
import { initBibliothek, ladeListe } from './bibliothek.js';
import { initBearbeiten } from './bearbeiten.js';
import { initEinstellungen, zeichneEinstellungen } from './einstellungen.js';
import { initBuehne, oeffne } from './buehne.js';
import { initDock, oeffneBlatt, schliesseBlaetter, beschrifte } from './dock.js';
import { initElemente } from './elemente.js';
import { initKi } from './ki.js';
import { initStapel } from './stapel.js';

function applyI18n() {
    document.documentElement.lang = Heinz.lang;
    document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = t(e.getAttribute('data-i')); });
    beschrifte();
    document.title = 'AIUIheinz · ' + t('title');
}

(async function init() {
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    await ladeEinstellungen();
    initBuehne(); initDock(); initBibliothek(); initBearbeiten(); initEinstellungen(); initElemente(); initKi(); initStapel();
    applyI18n();
    $('f-first').addEventListener('change', async (ev) => {
        const f = ev.target.files, { importiereDateien } = await import('./bibliothek.js');
        await importiereDateien(f); ev.target.value = ''; oeffneBlatt('lib');
    });
    on('open', async (id) => { try { await oeffne(id); try { history.pushState({ st: 1 }, ''); } catch (e) { /* ohne Verlauf weiter */ } } catch (e) { emit('fehler', e); } });
    // Zurück-Geste: erst ein offenes Blatt schließen, sonst vom Bild zurück in die Bibliothek
    window.addEventListener('popstate', () => { if (document.querySelector('.sheet.open')) schliesseBlaetter(); else if (document.querySelector('#empty') && document.querySelector('#empty').hidden) oeffneBlatt('lib'); });
    on('blatt', (n) => { if (n === 'set') zeichneEinstellungen(); });
    on('geleert', () => { import('./buehne.js').then((m) => m.schliesse()); });
    Heinz.onLang(() => { applyI18n(); emit('lang'); emit('liste'); });
    await ladeListe();
    document.body.dataset.ready = '1';
})();
