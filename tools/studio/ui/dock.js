/* tools/studio/ui/dock.js – Kopfleiste (Bibliothek, Rückgängig, Wiederholen, Export, Einstellungen), Werkzeugleiste unten und die Optionszeile zum gewählten Werkzeug. Blätter (Sheets) öffnen und schließen. */
import { Heinz, $ } from './base.js';
import { S, t, on, emit } from './state.js';
import { symbol } from './symbole.js';
import { FARBEN } from '../mod/objekte.js';
import { E, farbeAendern, farbeFest, farbeZuruecksetzen, auswahl, farbKey, setTool, undo, redo, aendere, commit, dupliziere, loescheAuswahl, setRatio, cropZuruecksetzen, lageAendern, swPx, tsPx, swUnit, tsUnit } from './buehne.js';

const BLAETTER = ['lib', 'elem', 'ai', 'batch', 'exp', 'set'];
export function oeffneBlatt(n) {
    BLAETTER.forEach((b) => $('sh-' + b).classList.toggle('open', b === n));
    $('scrim').classList.toggle('open', !!n);
    if (n) emit('blatt', n);
}
export const schliesseBlaetter = () => oeffneBlatt(null);

// Blatt nach unten wischen schließt es (am Griff oder in der Kopfzeile; der Inhalt scrollt ganz normal)
function wischSchliessen() {
    BLAETTER.forEach((b) => {
        const sh = $('sh-' + b); let y0 = null, dy = 0, t0 = 0;
        const ende = (ev) => {
            if (y0 === null) return; const schnell = dy / Math.max(1, Date.now() - t0) > 0.5;
            y0 = null; sh.classList.remove('drag'); sh.style.transform = '';
            if (dy > 90 || (dy > 30 && schnell)) schliesseBlaetter();
            dy = 0; try { sh.releasePointerCapture(ev.pointerId); } catch (e) { /* schon frei */ }
        };
        sh.addEventListener('pointerdown', (ev) => {
            if (!ev.target.closest('.grab, .sh-head') || ev.target.closest('button')) return;
            y0 = ev.clientY; dy = 0; t0 = Date.now(); sh.classList.add('drag'); try { sh.setPointerCapture(ev.pointerId); } catch (e) { /* ohne Capture weiter */ }
        });
        sh.addEventListener('pointermove', (ev) => { if (y0 === null) return; dy = Math.max(0, ev.clientY - y0); sh.style.transform = 'translateY(' + dy + 'px)'; });
        sh.addEventListener('pointerup', ende); sh.addEventListener('pointercancel', ende);
    });
}

const RATIOS = [[0, 'ratioFree'], [-1, 'ratioOrig'], [1, '1:1'], [4 / 3, '4:3'], [3 / 4, '3:4'], [16 / 9, '16:9'], [9 / 16, '9:16']];
const FORMEN = [['rect', 'shRect'], ['ellipse', 'shEllipse'], ['line', 'shLine'], ['arrow', 'shArrow']];
const farben = (cur) => '<div class="grp1">' + FARBEN.map((c) => '<button type="button" class="st-sw' + (c === cur ? ' on' : '') + '" data-farbe="' + c + '" style="background:' + c + '" aria-label="' + c + '"></button>').join('') + '</div>';
const regler = (id, label, wert, min, max) => '<label class="grp1"><span class="help">' + Heinz.esc(label) + '</span><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="1" value="' + wert + '"></label>';
const chip = (attr, wert, text, on_, ic) => '<button type="button" class="st-chip' + (on_ ? ' on' : '') + '" ' + attr + '="' + Heinz.esc(String(wert)) + '">' + (ic ? symbol(ic) : '') + Heinz.esc(text) + '</button>';
const aktion = (a, ic, label) => '<button type="button" class="st-chip" data-act="' + a + '">' + symbol(ic) + Heinz.esc(label) + '</button>';

function optionen() {
    const el = $('opts'), d = E.dok, o = auswahl(), tool = E.tool;
    if (!d) { el.hidden = true; el.innerHTML = ''; return; }
    let h = '';
    if (tool === 'crop') {
        h = '<div class="grp1">' + RATIOS.map((r) => chip('data-ratio', r[0], /^[a-z]/i.test(r[1]) && r[1].length > 4 ? t(r[1]) : r[1], Math.abs(E.ratio - r[0]) < 1e-6)).join('') + '</div>'
            + aktion('cropreset', 'undo', t('cropReset')) + '<div class="grp1">' + aktion('rot-l', 'rotl', t('rotL')) + aktion('rot-r', 'rotr', t('rotR')) + aktion('flip-h', 'fliph', t('flipH')) + aktion('flip-v', 'flipv', t('flipV')) + '</div>' + '<div class="help" id="crop-info"></div>';
    } else if (tool === 'farbe') {
        const f = d.farbe || {};
        h = [['h', 'fBright'], ['k', 'fContrast'], ['s', 'fSat'], ['w', 'fWarm']].map((x) => '<label class="grp1 st-fr"><span class="help">' + Heinz.esc(t(x[1])) + ': <b id="fv-' + x[0] + '">' + (f[x[0]] || 0) + '</b></span><input type="range" data-f="' + x[0] + '" min="-100" max="100" step="1" value="' + (f[x[0]] || 0) + '"></label>').join('')
            + aktion('farbereset', 'undo', t('fReset'));
    } else if (tool === 'pen' || tool === 'marker') {
        h = farben(E.opt.farbe[tool]) + regler('o-sw', t('width'), E.opt.sw, 1, 20);
    } else if (tool === 'shape') {
        h = '<div class="grp1">' + FORMEN.map((f) => chip('data-shape', f[0], t(f[1]), E.opt.shape === f[0], f[0])).join('') + '</div>' + farben(E.opt.farbe.shape) + regler('o-sw', t('width'), E.opt.sw, 1, 20)
            + (E.opt.shape === 'rect' || E.opt.shape === 'ellipse' ? chip('data-fillopt', 1, t('fill'), E.opt.fill) : '');
    } else if (tool === 'text') {
        h = farben(E.opt.farbe.text) + regler('o-ts', t('size'), E.opt.ts, 1, 20) + chip('data-boldopt', 1, t('bold'), E.opt.bold) + '<div class="help">' + Heinz.esc(t('hintText')) + '</div>';
    } else if (o) {
        const farbe = o.typ === 'text' ? o.color : o.stroke;
        if (o.typ === 'text') h = '<input id="o-text" class="inp" type="text" autocomplete="off" value="' + Heinz.esc(o.text || '') + '" aria-label="' + Heinz.esc(t('textLabel')) + '">' + farben(farbe) + regler('o-tsel', t('size'), tsUnit(o.size), 1, 20) + chip('data-boldsel', 1, t('bold'), o.bold);
        else h = farben(farbe) + regler('o-swsel', t('width'), swUnit(o.sw / (o.marker ? 3 : 1)), 1, 20) + (o.typ === 'rect' || o.typ === 'ellipse' ? chip('data-fillsel', 1, t('fill'), !!o.fill) : '');
        h += aktion('dup', 'copy', t('dup')) + aktion('del', 'trash', t('del'));
    } else h = '<div class="help">' + Heinz.esc(t('hintSelect')) + '</div>';
    el.innerHTML = h; el.hidden = !h; cropInfo();
}
function cropInfo() { const e = $('crop-info'); if (e && E.dok) e.textContent = t('cropInfo', { w: Math.round(E.dok.crop.w), h: Math.round(E.dok.crop.h) }); }

function leiste() {
    const d = E.dok;
    $('b-undo').disabled = !(E.v && E.v.kannUndo()); $('b-redo').disabled = !(E.v && E.v.kannRedo()); $('b-exp').disabled = !d;
    $('empty').hidden = !!d;
    document.querySelectorAll('.st-tool[data-tool]').forEach((b) => { b.disabled = !d; b.classList.toggle('on', !!d && b.getAttribute('data-tool') === E.tool); });
    $('st-name').textContent = E.bild ? E.bild.meta.name : '';
}

function symbole() {
    document.querySelectorAll('[data-ic]').forEach((b) => {
        if (b.querySelector('svg')) return;
        const key = b.getAttribute('data-i') || b.getAttribute('data-key'), ic = symbol(b.getAttribute('data-ic'));
        if (key) { b.setAttribute('data-key', key); b.removeAttribute('data-i'); }
        b.innerHTML = ic + (key ? '<span data-i="' + key + '"></span>' : '');
    });
}
export function beschrifte() {
    document.querySelectorAll('[data-al]').forEach((e) => { const s = t(e.getAttribute('data-al')); e.setAttribute('aria-label', s); e.title = s; });
    optionen();
}

export function initDock() {
    symbole(); wischSchliessen();
    $('b-lib').addEventListener('click', () => oeffneBlatt('lib'));
    $('b-exp').addEventListener('click', () => oeffneBlatt('exp'));
    $('b-set').addEventListener('click', () => oeffneBlatt('set'));
    $('b-undo').addEventListener('click', undo); $('b-redo').addEventListener('click', redo);
    $('b-empty-ai').addEventListener('click', () => oeffneBlatt('ai'));
    $('scrim').addEventListener('click', schliesseBlaetter);
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', schliesseBlaetter));
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') schliesseBlaetter(); });
    $('dock').addEventListener('click', (ev) => {
        const b = ev.target.closest('.st-tool'); if (!b) return;
        if (b.dataset.sheet) oeffneBlatt(b.dataset.sheet); else if (!b.disabled) setTool(b.dataset.tool);
    });
    const el = $('opts');
    el.addEventListener('click', (ev) => {
        const q = (s) => ev.target.closest(s); let b;
        if ((b = q('[data-farbe]'))) {
            const c = b.dataset.farbe, key = farbKey();
            if (key) E.opt.farbe[key] = c;
            else aendere((o) => { if (o.typ === 'text') o.color = c; else { if (o.fill) o.fill = c; o.stroke = c; } }, true);
            optionen();
        } else if ((b = q('[data-ratio]'))) setRatio(parseFloat(b.dataset.ratio));
        else if ((b = q('[data-shape]'))) { E.opt.shape = b.dataset.shape; optionen(); }
        else if (q('[data-fillopt]')) { E.opt.fill = !E.opt.fill; optionen(); }
        else if (q('[data-boldopt]')) { E.opt.bold = !E.opt.bold; optionen(); }
        else if (q('[data-fillsel]')) { aendere((o) => { o.fill = o.fill ? null : o.stroke; }, true); optionen(); }
        else if (q('[data-boldsel]')) { aendere((o) => { o.bold = !o.bold; }, true); optionen(); }
        else if ((b = q('[data-act]'))) { const a = b.dataset.act; if (a === 'cropreset') cropZuruecksetzen(); else if (a === 'rot-l') lageAendern('links'); else if (a === 'rot-r') lageAendern('rechts'); else if (a === 'flip-h') lageAendern('h'); else if (a === 'flip-v') lageAendern('v'); else if (a === 'farbereset') { farbeZuruecksetzen(); optionen(); } else if (a === 'dup') dupliziere(); else if (a === 'del') loescheAuswahl(); }
    });
    el.addEventListener('input', (ev) => {
        const id = ev.target.id, v = +ev.target.value;
        if (ev.target.dataset.f) { farbeAendern(ev.target.dataset.f, v); const b = $('fv-' + ev.target.dataset.f); if (b) b.textContent = v; return; }
        if (id === 'o-sw') E.opt.sw = v; else if (id === 'o-ts') E.opt.ts = v;
        else if (id === 'o-swsel') aendere((o) => { o.sw = swPx(v) * (o.marker ? 3 : 1); }, false);
        else if (id === 'o-tsel') aendere((o) => { o.size = tsPx(v); }, false);
        else if (id === 'o-text') { E.opt.text = ev.target.value; aendere((o) => { o.text = ev.target.value || ' '; }, false); }
    });
    el.addEventListener('change', (ev) => { if (ev.target.dataset.f) { farbeFest(); return; } if (/^o-(swsel|tsel|text)$/.test(ev.target.id)) commit(); });
    on('opts', () => { optionen(); leiste(); });
    on('verlauf', leiste);
    on('crop', cropInfo);
    on('textfokus', () => { const i = $('o-text'); if (i) { i.focus(); i.select(); } });
    on('geoeffnet', () => schliesseBlaetter());
    on('lang', () => { beschrifte(); leiste(); });
    leiste(); optionen();
}
