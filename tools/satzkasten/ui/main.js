/* tools/satzkasten/ui/main.js – Seite Satzkasten (Auftrag docs/agent/AUFTRAG_Satzkasten.md). Alles rechnet auf dem Gerät, kein Netzaufruf.
 * Einstellungen: heinz_satzkasten_stand; Texte und Bild: Entwurf heinz_entwurf_satzkasten (12 Stunden). */
import { H, $, HeinzStore, baueXYPad, entwurfLesen, entwurfWaechter } from './base.js';
import { t, D } from './i18n.js';
import { PRESETS, MODI, berechneLayout, ditherePixels } from '../mod/satz.js';
import { SCHRIFTEN, svgAusLayout, pdfAusBild } from '../mod/export.js';

const STAND = 'heinz_satzkasten_stand', FELDER = ['titel', 'untertitel', 'text'];
const S = { preset: 'boox', modus: 'none', xy: { x: 0.25, y: 0.25 }, spalten: 0, raster: true };
let pad = null, waechter = null, motiv = null, geplant = 0, layout = null;

const msg = (text, art) => { const m = $('msg'); m.hidden = !text; m.textContent = text || ''; m.className = 'notice' + (art ? ' ' + art : ''); };
const merke = () => HeinzStore.set(STAND, { preset: S.preset, modus: S.modus, xy: S.xy, spalten: S.spalten, raster: S.raster });
const neueFlaeche = (b, h) => { const c = document.createElement('canvas'); c.width = b; c.height = h; return c; };

function laden() {
    const s = HeinzStore.get(STAND, null) || {};
    if (PRESETS[s.preset]) S.preset = s.preset;
    if (MODI.includes(s.modus)) S.modus = s.modus;
    if (s.xy && Number.isFinite(s.xy.x) && Number.isFinite(s.xy.y)) S.xy = { x: s.xy.x, y: s.xy.y };
    if ([0, 1, 2, 3].includes(s.spalten)) S.spalten = s.spalten;
    if (typeof s.raster === 'boolean') S.raster = s.raster;
}

// ---------- Zeichnen ----------
const fontCss = (f) => `${f.weight} ${f.size}px ${SCHRIFTEN[f.familie]}`;
function zeichne() {
    cancelAnimationFrame(geplant); geplant = 0;
    const c = $('blatt'), g = neueFlaeche(1, 1).getContext('2d');
    layout = berechneLayout({
        preset: S.preset, xy: S.xy, spalten: S.spalten, titel: $('titel').value, untertitel: $('untertitel').value, text: $('text').value,
        motiv: motiv ? { b: motiv.width, h: motiv.height } : null,
        messen: (text, f) => { g.font = fontCss(f); return g.measureText(text).width; },
    });
    c.width = layout.b; c.height = layout.h;
    const k = c.getContext('2d', { willReadFrequently: true });
    k.fillStyle = layout.kontrast.papier; k.fillRect(0, 0, c.width, c.height);
    for (const e of layout.elemente) {
        if (e.typ === 'rect') { k.fillStyle = e.farbe; k.fillRect(e.x, e.y, e.b, e.h); }
        else if (e.typ === 'motiv') k.drawImage(motiv, e.x, e.y, e.b, e.h);
        else { k.font = fontCss(e); k.fillStyle = e.farbe; k.textAlign = e.anker === 'middle' ? 'center' : 'left'; k.fillText(e.text, e.x, e.y); }
    }
    if (S.modus !== 'none') {
        const d = ditherePixels(k.getImageData(0, 0, c.width, c.height), { modus: S.modus });
        k.putImageData(new ImageData(d.data, d.width, d.height), 0, 0);
    }
    c.dataset.preset = layout.preset; c.dataset.modus = S.modus; c.dataset.stand = `${S.xy.x},${S.xy.y},${layout.spalten},${layout.schrift.titel}`;
    $('zuviel').hidden = !layout.zuviel;
    $('zuviel').textContent = layout.zuviel === 1 ? t('zuviel1') : t('zuviel', { n: layout.zuviel });
}
const plane = () => { if (!geplant) geplant = requestAnimationFrame(zeichne); };

// ---------- Bedienung ----------
function wahl(box, werte, aktiv, name, setze) {
    $(box).replaceChildren(...werte.map((w) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'pill'; b.dataset.wert = w; b.textContent = name(w);
        b.setAttribute('aria-pressed', String(w === aktiv));
        b.addEventListener('click', () => { setze(w); merke(); $(box).querySelectorAll('button').forEach((e) => e.setAttribute('aria-pressed', String(e === b))); plane(); });
        return b;
    }));
}
function padBauen() {
    if (pad) pad.destroy();
    pad = baueXYPad({
        x: S.xy.x, y: S.xy.y, snap: S.raster ? 5 : 0, ariaLabel: t('xyAria'), labels: { left: t('xyL'), right: t('xyR'), top: t('xyT'), bottom: t('xyB') },
        onInput: (p) => { S.xy = { x: p.x, y: p.y }; plane(); },
        onChange: merke,
    });
    $('xy').append(pad.el);
}
function texte() {
    H.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = t(e.dataset.i); });
    FELDER.forEach((id) => { $(id).placeholder = t(id); $(id).setAttribute('aria-label', t(id)); });
    $('blatt').setAttribute('aria-label', t('blatt'));
    wahl('presets', Object.keys(PRESETS), S.preset, (w) => t('p_' + w), (w) => { S.preset = w; });
    wahl('modi', MODI, S.modus, (w) => t('m_' + w), (w) => { S.modus = w; });
    $('spalten').replaceChildren(...[0, 1, 2, 3].map((n) => { const o = document.createElement('option'); o.value = n; o.textContent = n || t('auto'); return o; }));
    $('spalten').value = S.spalten;
    padBauen();
}

// ---------- Bild ----------
/* verkleinert auf höchstens 1200 px, damit der Entwurf klein bleibt */
function motivSetzen(quelle) {
    const f = Math.min(1, 1200 / Math.max(quelle.width, quelle.height));
    motiv = neueFlaeche(Math.max(1, Math.round(quelle.width * f)), Math.max(1, Math.round(quelle.height * f)));
    const k = motiv.getContext('2d');
    k.fillStyle = '#fff'; k.fillRect(0, 0, motiv.width, motiv.height);
    k.drawImage(quelle, 0, 0, motiv.width, motiv.height);
    motiv.url = motiv.toDataURL('image/jpeg', 0.9);
    $('motivweg').hidden = false;
}
async function motivLaden(blob) {
    try { motivSetzen(await createImageBitmap(blob)); msg(''); }
    catch (e) { msg(t('motivFehler'), 'err'); return; }
    zeichne(); waechter.jetzt();
}

// ---------- Export ----------
const dateiname = (endung) => 'satzkasten-' + S.preset + '-' + new Date().toISOString().slice(0, 10) + '.' + endung;
function speichern(blob, endung) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = dateiname(endung);
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    msg(t('exportiert', { n: a.download }), 'ok');
}
/* Bild in SVG: in der Größe, in der es auf dem Blatt steht, mit demselben Dithering */
function motivUrl() {
    const e = layout.elemente.find((x) => x.typ === 'motiv');
    if (!e) return '';
    const c = neueFlaeche(e.b, e.h), k = c.getContext('2d');
    k.drawImage(motiv, 0, 0, e.b, e.h);
    const d = ditherePixels(k.getImageData(0, 0, e.b, e.h), { modus: S.modus });
    k.putImageData(new ImageData(d.data, d.width, d.height), 0, 0);
    return c.toDataURL('image/png');
}
async function pdf() {
    const c = $('blatt'), px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const grau = S.modus !== 'none' || !motiv, n = grau ? 1 : 3, roh = new Uint8Array(c.width * c.height * n);
    for (let i = 0, j = 0; i < px.length; i += 4) for (let f = 0; f < n; f++) roh[j++] = px[i + f];
    const daten = new Uint8Array(await new Response(new Blob([roh]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
    return new Blob([pdfAusBild({ breite: c.width, hoehe: c.height, daten, grau, mmB: layout.mmB, mmH: layout.mmH })], { type: 'application/pdf' });
}
async function exportieren(art) {
    zeichne();
    try {
        if (art === 'svg') return speichern(new Blob([svgAusLayout(layout, motivUrl())], { type: 'image/svg+xml' }), 'svg');
        if (art === 'pdf') return speichern(await pdf(), 'pdf');
        const blob = await new Promise((ok, no) => $('blatt').toBlob((b) => (b ? ok(b) : no(new Error('PNG'))), 'image/png'));
        speichern(blob, 'png');
    } catch (e) { msg(t('exportFehler', { e: e.message }), 'err'); }
}
function kopieren() {
    const text = FELDER.map((id) => $(id).value.trim()).filter(Boolean).join('\n\n');
    if (!text) return msg(t('leer'), 'warn');
    H.copy(text).then(() => msg(t('kopiert'), 'ok'), () => msg(t('kopierFehler'), 'err'));
}

async function start() {
    await HeinzStore.open();
    laden();
    const e = entwurfLesen('satzkasten');
    if (e) FELDER.forEach((id) => { $(id).value = String(e[id] || ''); });
    $('raster').checked = S.raster;
    texte();
    if (e && typeof e.motiv === 'string' && e.motiv.startsWith('data:image/')) {
        try { motivSetzen(await createImageBitmap(await (await fetch(e.motiv)).blob())); } catch (err) { /* ohne Bild weiter */ }
    }
    zeichne();
    waechter = entwurfWaechter({
        seite: 'satzkasten',
        sammle: () => (FELDER.some((id) => $(id).value) || motiv ? { titel: $('titel').value, untertitel: $('untertitel').value, text: $('text').value, motiv: motiv ? motiv.url : '' } : null),
    });
    H.onLang(() => { texte(); msg(''); zeichne(); });
    FELDER.forEach((id) => $(id).addEventListener('input', () => { msg(''); plane(); }));
    $('spalten').addEventListener('change', () => { S.spalten = Number($('spalten').value); merke(); plane(); });
    $('raster').addEventListener('change', () => { S.raster = $('raster').checked; padBauen(); S.xy = pad.get(); merke(); plane(); });
    $('motivwahl').addEventListener('click', () => $('datei').click());
    $('datei').addEventListener('change', () => { const f = $('datei').files[0]; $('datei').value = ''; if (f) motivLaden(f); });
    $('motivweg').addEventListener('click', () => { motiv = null; $('motivweg').hidden = true; zeichne(); waechter.jetzt(); });
    $('kopieren').addEventListener('click', kopieren);
    ['png', 'svg', 'pdf'].forEach((art) => $(art).addEventListener('click', () => exportieren(art)));
    document.documentElement.dataset.sk = 'bereit';
}
start();
