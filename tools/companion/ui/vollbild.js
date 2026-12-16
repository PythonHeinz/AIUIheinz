/* tools/companion/ui/vollbild.js – Vollbild für Bilder in der Unterhaltung: Antippen öffnet das Bild groß, Symbole zum Speichern und Teilen.
 * Gleiches Aussehen wie im Heinz Chat (Klassen `.vb` in lib/core.css); die Bilder der Companions liegen aber in der eigenen IndexedDB (mod/bilder.js),
 * darum eine eigene kleine Fassung statt lib/shared/vollbild.js. */
import * as B from '../mod/bilder.js';
import { t } from './i18n.js';

const sym = (id) => '<svg class="ic" aria-hidden="true"><use href="/lib/icons.svg#' + id + '"/></svg>';
const endung = (mime) => (/png/.test(mime) ? 'png' : /webp/.test(mime) ? 'webp' : /gif/.test(mime) ? 'gif' : 'jpg');
let wurzel = null, aktuell = null, url = '', textFuer = () => '';

function zu() { if (wurzel) wurzel.hidden = true; if (url) URL.revokeObjectURL(url); url = ''; aktuell = null; document.body.classList.remove('vb-offen'); }
const datei = () => (aktuell ? new File([aktuell.blob], 'companion-bild-' + aktuell.id.slice(-6) + '.' + endung(aktuell.blob.type), { type: aktuell.blob.type }) : null);
function speichern() {
    const f = datei(); if (!f) return;
    const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
}
async function teilen() {
    const f = datei(); if (!f) return;
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] }); else speichern(); } catch (e) { /* abgebrochen */ }
}
function bauen() {
    if (wurzel) wurzel.remove();
    wurzel = document.createElement('div'); wurzel.className = 'vb'; wurzel.hidden = true; wurzel.setAttribute('role', 'dialog'); wurzel.setAttribute('aria-modal', 'true');
    wurzel.innerHTML = '<img class="vb-bild" alt="">' + '<div class="vb-prompt" hidden></div>' +
        '<button type="button" class="round vb-x" data-vb="zu" aria-label="' + t('schliessen') + '">' + sym('i-x') + '</button>' +
        '<div class="vb-leiste"><button type="button" class="round" data-vb="kopieren" aria-label="' + t('promptKopieren') + '" hidden>' + sym('i-copy') + '</button><button type="button" class="round" data-vb="speichern" aria-label="' + t('bildSpeichern') + '">' + sym('i-download') + '</button>' +
        '<button type="button" class="round" data-vb="teilen" aria-label="' + t('bildTeilen') + '">' + sym('i-share') + '</button></div>';
    document.body.appendChild(wurzel);
    wurzel.addEventListener('click', (ev) => {
        const b = ev.target.closest && ev.target.closest('[data-vb]');
        if (!b) { if (ev.target.classList.contains('vb-prompt')) { ev.target.classList.toggle('auf'); return; } if (ev.target === wurzel || ev.target.classList.contains('vb-bild')) zu(); return; }
        const was = b.getAttribute('data-vb');
        if (was === 'zu') zu(); else if (was === 'kopieren') { if (aktuell && aktuell.text) Heinz.copy(aktuell.text); }
        else if (was === 'speichern') speichern(); else if (was === 'teilen') teilen();
    });
}
export function installiere(holeText) {
    if (typeof holeText === 'function') textFuer = holeText;
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && wurzel && !wurzel.hidden) zu(); });
    document.addEventListener('click', async (ev) => {
        const im = ev.target.closest && ev.target.closest('img.cp-bild[data-bild]'); if (!im) return;
        const id = im.getAttribute('data-bild'), blob = await B.holen(id); if (!blob) return;
        bauen(); aktuell = { id, blob, text: textFuer(id) }; url = URL.createObjectURL(blob);
        wurzel.querySelector('.vb-bild').src = url;
        const pr = wurzel.querySelector('.vb-prompt'); pr.textContent = aktuell.text; pr.classList.remove('auf'); pr.hidden = !aktuell.text; wurzel.querySelector('[data-vb=kopieren]').hidden = !aktuell.text;
        wurzel.querySelector('[data-vb=teilen]').hidden = !(navigator.canShare && navigator.share);
        wurzel.hidden = false; document.body.classList.add('vb-offen');
    });
}
