/* lib/shared/vollbild.js – Vollbildansicht für Bilder in Nachrichten (Auftrag Bild): Antippen eines Bildes öffnet es groß, Symbole zum Herunterladen und Teilen.
 * Gilt für alle `img.msg-img[data-medium]` außer gelesenen Fotos (`data-bt`: dort zeigt der Tipp den gelesenen Text). Ohne Beschriftung, nur Symbole.
 * ES module (docs/MODULE.md). Importiert `medien.js`; installiert sich einmal je Seite (`installiereVollbild`). */
import { HeinzMedien } from './medien.js';

const T = { en: { close: 'Close', save: 'Save image', share: 'Share image' }, de: { close: 'Schließen', save: 'Bild speichern', share: 'Bild teilen' } };
let fertig = false, tastHaken = false, wurzel = null, aktuell = null;
const sym = (id) => '<svg class="ic" aria-hidden="true"><use href="lib/icons.svg#' + id + '"/></svg>';
const endung = (mime) => (/png/.test(mime) ? 'png' : /webp/.test(mime) ? 'webp' : /gif/.test(mime) ? 'gif' : 'jpg');

function zu() { if (wurzel) wurzel.hidden = true; aktuell = null; document.body.classList.remove('vb-offen'); }
function bauen(spr) {
    const t = T[spr === 'de' ? 'de' : 'en'];
    wurzel = document.createElement('div'); wurzel.className = 'vb'; wurzel.hidden = true; wurzel.setAttribute('role', 'dialog'); wurzel.setAttribute('aria-modal', 'true');
    wurzel.innerHTML = '<img class="vb-bild" alt="">' +
        '<button type="button" class="round vb-x" data-vb="zu" aria-label="' + t.close + '" title="' + t.close + '">' + sym('i-x') + '</button>' +
        '<div class="vb-leiste"><button type="button" class="round" data-vb="speichern" aria-label="' + t.save + '" title="' + t.save + '">' + sym('i-download') + '</button>' +
        '<button type="button" class="round" data-vb="teilen" aria-label="' + t.share + '" title="' + t.share + '">' + sym('i-share') + '</button></div>';
    document.body.appendChild(wurzel);
    if (!tastHaken) { tastHaken = true; document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && wurzel && !wurzel.hidden) zu(); }); }
    wurzel.addEventListener('click', (ev) => {
        const b = ev.target.closest && ev.target.closest('[data-vb]');
        if (!b) { if (ev.target === wurzel || ev.target.classList.contains('vb-bild')) zu(); return; }
        const was = b.getAttribute('data-vb');
        if (was === 'zu') zu();
        else if (was === 'speichern') speichern();
        else if (was === 'teilen') teilen();
    });
}
function datei() { return aktuell ? new File([aktuell.blob], 'heinz-bild-' + aktuell.id.slice(-6) + '.' + endung(aktuell.mime), { type: aktuell.mime }) : null; }
function speichern() {
    const f = datei(); if (!f) return;
    const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
}
async function teilen() {
    const f = datei(); if (!f) return;
    try {
        if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] });
        else speichern();   // kein Teilen mit Dateien möglich: wenigstens speichern
    } catch (e) { /* abgebrochen */ }
}
export function installiereVollbild(sprache) {
    if (fertig) return; fertig = true;
    document.addEventListener('click', async (ev) => {
        const im = ev.target.closest && ev.target.closest('img.msg-img[data-medium]:not([data-bt])'); if (!im) return;
        const id = im.getAttribute('data-medium'), r = await HeinzMedien.holen(id); if (!r) return;
        if (wurzel) wurzel.remove();
        bauen(sprache ? sprache() : 'en');   // jedes Mal neu: Beschriftungen in der aktuellen Sprache
        aktuell = { id: id, blob: r.blob, mime: r.mime };
        const u = await HeinzMedien.url(id); wurzel.querySelector('.vb-bild').src = u || '';
        wurzel.querySelector('[data-vb=teilen]').hidden = !(navigator.canShare && navigator.share);
        wurzel.hidden = false; document.body.classList.add('vb-offen');
    });
}
