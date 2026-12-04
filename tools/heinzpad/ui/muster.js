/* tools/heinzpad/ui/muster.js – Ansicht „Sequencer“ (16 Schritte je Takt). Spuren entstehen automatisch aus den Pads der aktiven Bank, die einen Klang haben; keine Auswahllisten.
 * Das Muster liegt im Set (`S.set.muster`, je Pad eine Spur, die beim ersten Antippen eines Schritts angelegt wird); Änderungen wirken sofort, auch während es spielt. */
import { S, K, t, sichern, pad, padNr, laden, msg } from './state.js';
import { musterBereinigen, beatFuellen, GRENZEN, PATTERNS, patternBelegt } from '../mod/set.js';
import { HeinzProviders as PV } from '../../../lib/providers.js';
import { rolleVon, luckenAuftrag, ghostPruefen, variieren, akzenteAus } from '../mod/kimuster.js';

const $ = (id) => document.getElementById(id);
let wartend = null, ablageTakt = null, seite = 0, alle = false, variante = 0, clearZeit = 0;
let letzter = {}, beatFrageZeit = 0;   // zuletzt erzeugter Beat je Pattern/Pad (Schutz vor Überschreiben eigener Schritte)
let ghost = null, ac = null;   // ghost: { art: 'var'|'luecken', seed, spuren: { pad: bool[32] } }
const SICHTBAR = 5;
const padName = (nr) => pad(nr).name || t('padNr', { n: nr + 1 });

function muster() {
    const k = S.set;
    if (!Array.isArray(k.patterns) || k.patterns.length !== PATTERNS) { const alt = k.muster; k.patterns = Array.from({ length: PATTERNS }, (_, i) => musterBereinigen(i === 0 ? alt : null)); k.aktiv = 0; }
    if (!Number.isInteger(k.aktiv) || k.aktiv < 0 || k.aktiv >= PATTERNS) k.aktiv = 0;
    k.patterns[k.aktiv] = musterBereinigen(k.patterns[k.aktiv]); k.muster = k.patterns[k.aktiv]; return k.muster;
}
export const patternName = (i) => 'P' + String(i + 1).padStart(2, '0');
/** Pattern `i` zum Bearbeiten (Sequencer) wählen. */
export function patternWaehlen(i) {
    if (!(i >= 0 && i < PATTERNS)) return;
    muster(); S.set.aktiv = i; ghost = null; muster(); sichern(); document.dispatchEvent(new Event('hp-pattern-gewechselt'));
}
function patternListe() {
    const sel = $('mu-pat'); muster();
    sel.textContent = ''; S.set.patterns.forEach((m, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = patternName(i) + (patternBelegt(m) ? ' \u25CF' : ''); sel.appendChild(o); });
    sel.value = String(wartend !== null ? wartend : S.set.aktiv);
}
function patternDuplizieren() {
    muster(); const frei = S.set.patterns.findIndex((m, i) => i !== S.set.aktiv && !patternBelegt(m));
    if (frei < 0) { msg(t('muPatVoll'), 'warn'); return; }
    S.set.patterns[frei] = musterBereinigen(JSON.parse(JSON.stringify(S.set.patterns[S.set.aktiv])));
    patternWaehlen(frei); msg(t('muPatKopiert', { p: patternName(frei) }), '');
}
/** Was der Takt-Geber spielt: das Muster, bei offener Vorschau mit den Ghost-Schritten (sie klingen live mit). */
/** Pattern live wechseln: mit SNAP am Taktende (der Wunsch blinkt bis dahin), ohne SNAP sofort; läuft nichts, wird gleich umgeschaltet. */
export function patternLive(i) {
    if (!(i >= 0 && i < PATTERNS)) return;
    if (!K.musterLaeuft() || K.songLaeuft() || i === S.set.aktiv) { wartend = null; patternWaehlen(i); return; }
    wartend = i; liveAnzeige();
}
function liveAnzeige() { const sel = $('mu-pat'); if (sel) { sel.classList.toggle('wartet', wartend !== null); if (wartend !== null) $('mu-status').textContent = t('muLiveWartet', { p: patternName(wartend), w: S.set.quant ? t('muLiveTakt') : t('muLiveJetzt') }); } }
function liveUmschalten() { const i = wartend; wartend = null; S.set.aktiv = i; ghost = null; muster(); sichern(); document.dispatchEvent(new Event('hp-pattern-gewechselt')); setTimeout(() => { if (!$('muster').hidden) zeichnen(); }, 0); }
function spielMuster(rel) {
    let neu = false;
    if (wartend !== null && rel !== undefined && (!S.set.quant || rel % 16 === 0)) { liveUmschalten(); neu = true; }
    const m = muster(); if (!ghost) return neu ? Object.assign({}, m, { neuAb: true }) : m;
    const spuren = m.spuren.map((s) => (ghost.spuren[s.pad] ? Object.assign({}, s, { an: ghost.spuren[s.pad] }) : s));
    Object.keys(ghost.spuren).forEach((k) => { if (!spuren.some((s) => s.pad === +k)) spuren.push({ pad: +k, stumm: false, an: ghost.spuren[k] }); });
    return Object.assign({}, m, { spuren }, neu ? { neuAb: true } : {});
}
function aendern(fn) { fn(muster()); sichern(); }
let velWahl = 3, malen = null, gemaltZeit = -1e9;   // velWahl: Anschlagstärke für neu gesetzte Schritte (1 leise · 2 mittel · 3 laut)
/** Setzt oder löscht einen Schritt (Drum-Spur) samt Anschlagstärke; wird vom Antippen und vom Wischen benutzt. */
function schrittSetzen(b, wert) {
    const nr = +b.dataset.nr, idx = +b.dataset.i;
    aendern(() => { const s2 = spur(nr, true); s2.an[idx] = wert; if (wert && (velWahl < 3 || s2.vel)) { if (!s2.vel) s2.vel = new Array(64).fill(3); s2.vel[idx] = velWahl; } });
    if (ghost && ghost.spuren[nr]) ghost.spuren[nr][idx] = wert;
    b.classList.remove('geist', 'weg'); b.classList.toggle('on', wert); b.setAttribute('aria-pressed', wert ? 'true' : 'false'); b.dataset.v = wert ? String(velWahl) : '3';
}
function velZeichnen() { document.querySelectorAll('#mu-vel [data-v]').forEach((e) => { const an = +e.dataset.v === velWahl; e.classList.toggle('on', an); e.setAttribute('aria-pressed', an ? 'true' : 'false'); }); }
let kiOffen = false, ein = false, malenModus = false, wahl = false, wahlBer = null, anker = null, schrittAblage = null;   // Auswahlrahmen: Spuren (pad-Nummern) und Schrittbereich
const zeilenNr = () => Array.from(document.querySelectorAll('#mu-spuren .mu-spur')).map((z) => { const b = z.querySelector('.mu-s'); return b ? +b.dataset.nr : -1; });
function wahlStart(b) { const r = zeilenNr().indexOf(+b.dataset.nr); anker = { r, i: +b.dataset.i }; wahlBer = { r0: r, r1: r, i0: anker.i, i1: anker.i }; wahlMarken(); }
function wahlZiehen(b) { const r = zeilenNr().indexOf(+b.dataset.nr), i = +b.dataset.i; wahlBer = { r0: Math.min(anker.r, r), r1: Math.max(anker.r, r), i0: Math.min(anker.i, i), i1: Math.max(anker.i, i) }; wahlMarken(); }
function wahlNrs() { if (!wahlBer) return []; return zeilenNr().slice(wahlBer.r0, wahlBer.r1 + 1).filter((n) => n >= 0); }
function wahlMarken() {
    document.querySelectorAll('#mu-spuren .mu-s').forEach((b) => b.classList.remove('wahl'));
    if (wahl && wahlBer) { const rows = Array.from(document.querySelectorAll('#mu-spuren .mu-spur')); rows.slice(wahlBer.r0, wahlBer.r1 + 1).forEach((z) => z.querySelectorAll('.mu-s').forEach((b) => { const i = +b.dataset.i; if (i >= wahlBer.i0 && i <= wahlBer.i1) b.classList.add('wahl'); })); }
    $('mu-wahlzeile').hidden = !wahl; $('mu-wahl').classList.toggle('on', wahl); $('mu-wahl').setAttribute('aria-pressed', wahl ? 'true' : 'false'); $('mu-w-einfuegen').disabled = !schrittAblage;
    const info = $('mu-w-info'); if (!wahl) { info.textContent = ''; return; } if (!wahlBer) { info.textContent = t('muWHinweis'); return; }
    const n = (wahlBer.r1 - wahlBer.r0 + 1) * (wahlBer.i1 - wahlBer.i0 + 1);
    if (n === 1) { const nr = wahlNrs()[0], s0 = spur(nr, false), ton = s0 && s0.ton && s0.an[wahlBer.i0] ? s0.ton[wahlBer.i0] : 0; info.textContent = t('muWEin', { s: padName(nr), i: wahlBer.i0 + 1, t: s0 && s0.an[wahlBer.i0] ? ' \u00B7 ' + (s0.melodie ? notenName(ton) : (ton > 0 ? '+' : '') + ton) : '' }); } else info.textContent = t('muWN', { n });
}
function wahlLesen() {   // Inhalt des gewählten Bereichs: je Spur an/vel/ton
    const w = wahlBer; return { w: w.i1 - w.i0 + 1, zeilen: wahlNrs().map((nr) => { const s0 = spur(nr, false), z = { an: [], vel: [], ton: [] }; for (let i = w.i0; i <= w.i1; i++) { z.an.push(!!(s0 && s0.an[i])); z.vel.push(s0 && s0.vel ? s0.vel[i] || 3 : 3); z.ton.push(s0 && s0.ton ? s0.ton[i] || 0 : 0); } return z; }) };
}
function wahlSchreiben(nrs, ab, inhalt) {   // Inhalt ab Schritt `ab` auf die Spuren schreiben (innerhalb von aendern)
    nrs.forEach((nr, k) => {
        const z = inhalt.zeilen[k]; if (!z || nr < 0) return; const s = spur(nr, true);
        z.an.forEach((a, j) => { const i = ab + j; if (i < 0 || i > 63) return; s.an[i] = a; if (a && (z.vel[j] < 3 || s.vel)) { if (!s.vel) s.vel = new Array(64).fill(3); s.vel[i] = z.vel[j]; } else if (!a && s.vel) s.vel[i] = 3; if (s.melodie || z.ton[j] || s.ton) { if (!s.ton) s.ton = new Array(64).fill(0); s.ton[i] = a ? z.ton[j] : 0; } });
    });
}
function wahlAktion(art, d) {
    if (!wahl || !wahlBer) return; const nrs = wahlNrs(), m0 = muster(), w = wahlBer;
    if (art === 'kopieren') { schrittAblage = wahlLesen(); msg(t('muWKopiert', { n: schrittAblage.zeilen.length * schrittAblage.w }), ''); wahlMarken(); return; }
    if (art === 'einfuegen') {
        if (!schrittAblage) return; const alle = zeilenNr(), ziele = alle.slice(w.r0, w.r0 + schrittAblage.zeilen.length); if (w.i0 + schrittAblage.w > m0.schritte) { msg(t('muWRand'), 'warn'); return; }
        aendern(() => wahlSchreiben(ziele, w.i0, schrittAblage)); wahlBer = { r0: w.r0, r1: w.r0 + ziele.length - 1, i0: w.i0, i1: w.i0 + schrittAblage.w - 1 }; zeichnen(); msg(t('muWEingefuegt', { n: ziele.length * schrittAblage.w }), ''); return;
    }
    if (art === 'weg') { const leer = { w: 0, zeilen: nrs.map(() => ({ an: new Array(w.i1 - w.i0 + 1).fill(false), vel: [], ton: new Array(w.i1 - w.i0 + 1).fill(0) })) }; aendern(() => wahlSchreiben(nrs, w.i0, leer)); zeichnen(); return; }
    if (art === 'schieben') {
        if (w.i0 + d < 0 || w.i1 + d >= m0.schritte) { msg(t('muWRand'), 'warn'); return; } const inh = wahlLesen(), leer = { zeilen: nrs.map(() => ({ an: new Array(inh.w).fill(false), vel: [], ton: new Array(inh.w).fill(0) })) };
        aendern(() => { wahlSchreiben(nrs, w.i0, leer); wahlSchreiben(nrs, w.i0 + d, inh); }); wahlBer = Object.assign({}, w, { i0: w.i0 + d, i1: w.i1 + d }); zeichnen(); return;
    }
    if (art === 'ton') {
        aendern(() => { nrs.forEach((nr) => { const s = spur(nr, false); if (!s) return; for (let i = w.i0; i <= w.i1; i++) { if (!s.an[i]) continue; if (!s.ton) s.ton = new Array(64).fill(0); s.ton[i] = Math.max(-24, Math.min(24, (s.ton[i] || 0) + d)); } }); });
        zeichnen();
    }
}
function wischenAnbinden() {
    const box = $('mu-spuren');
    box.addEventListener('pointerdown', (e) => {
        const b = e.target.closest && e.target.closest('.mu-s'); if (!b || (e.pointerType === 'mouse' && e.button > 0)) return;
        if (wahl) { wahlStart(b); return; } const s0 = spur(+b.dataset.nr, false); const t0 = performance.now();
        if (s0 && s0.melodie) { malen = { nurWisch: true, start: b, zuletzt: b, bewegt: false, t0, x0: e.clientX, y0: e.clientY }; return; }
        const v0 = s0 && s0.vel ? s0.vel[+b.dataset.i] || 3 : 3; malen = { wert: !(b.classList.contains('on') && v0 === velWahl), start: b, zuletzt: b, bewegt: false, t0, x0: e.clientX, y0: e.clientY };
    });
    box.addEventListener('pointermove', (e) => {
        if (wahl) { if (anker) { const el = document.elementFromPoint(e.clientX, e.clientY), b = el && el.closest && el.closest('.mu-s'); if (b) wahlZiehen(b); } return; }
        if (!malen || malen.nurWisch || !malenModus) return;   // ohne MALEN-Taste malt Ziehen nicht, sondern blättert (siehe unten)
        const el = document.elementFromPoint(e.clientX, e.clientY), b = el && el.closest && el.closest('.mu-s'); if (!b || b === malen.zuletzt) return;
        const s0 = spur(+b.dataset.nr, false); if (s0 && s0.melodie) return;
        if (!malen.bewegt) { malen.bewegt = true; schrittSetzen(malen.start, malen.wert); } malen.zuletzt = b; schrittSetzen(b, malen.wert);
    });
    // Lange drücken auf einen gesetzten Schritt: Anschlagstärke dieses Schritts weiterschalten (leise → mittel → laut)
    let lang = null, langGemacht = false;
    box.addEventListener('pointerdown', (e) => {
        clearTimeout(lang); langGemacht = false; if (wahl) return; const b = e.target.closest && e.target.closest('.mu-s'); if (!b || !b.classList.contains('on')) return; const nr = +b.dataset.nr, idx = +b.dataset.i;
        lang = setTimeout(() => {
            if (!malen || malen.bewegt || malen.start !== b) return; const s0 = spur(nr, false); if (!s0 || s0.melodie) return;
            const alt = s0.vel ? s0.vel[idx] || 3 : 3, neu = alt >= 3 ? 1 : alt + 1;
            aendern(() => { const s2 = spur(nr, true); if (!s2.vel) s2.vel = new Array(64).fill(3); s2.vel[idx] = neu; }); gemaltZeit = performance.now(); langGemacht = true; malen = null; b.dataset.v = String(neu); zeichnen(); msg(t('muSchrittVel', { n: idx + 1, v: t('muVel' + neu) }), '');
        }, 500);
    });
    ['pointerup', 'pointercancel'].forEach((n) => document.addEventListener(n, () => clearTimeout(lang)));
    box.addEventListener('pointermove', () => { if (malen && malen.bewegt) clearTimeout(lang); });
    const ende = () => { anker = null; if (malen && malen.bewegt) gemaltZeit = performance.now(); malen = null; };
    document.addEventListener('pointerup', (e) => {   // waagerechtes Wischen ohne Halten: Takt-Seite wechseln (Hochformat zeigt 16 Schritte)
        if (malen && !malen.bewegt && !wahl && e.pointerType === 'mouse' && !window.matchMedia('(orientation: landscape)').matches) {
            const dx = e.clientX - malen.x0, dy = e.clientY - malen.y0, n = Math.ceil(muster().schritte / 16);
            if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy) && n > 1) { const neu = Math.max(0, Math.min(n - 1, seite + (dx < 0 ? 1 : -1))); gemaltZeit = performance.now(); if (neu !== seite) { seite = neu; zeichnen(); } }
        }
        ende();
    });
    document.addEventListener('pointercancel', ende);
    // Berührung: waagerechtes Wischen blättert die Takte; die Richtung wird früh festgelegt, damit der Browser nicht senkrecht scrollt oder tippt
    let tb = null; const hochformat = () => !window.matchMedia('(orientation: landscape)').matches && !wahl && !malenModus;
    box.addEventListener('touchstart', (e) => { tb = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, h: false } : null; }, { passive: true });
    box.addEventListener('touchmove', (e) => { if (!tb || !hochformat()) return; const dx = e.touches[0].clientX - tb.x, dy = e.touches[0].clientY - tb.y; if (!tb.h && Math.abs(dx) > 12 && Math.abs(dx) > 1.2 * Math.abs(dy)) tb.h = true; if (tb.h && e.cancelable) e.preventDefault(); }, { passive: false });
    box.addEventListener('touchend', (e) => {
        if (!tb) return; const t0 = tb; tb = null; if (!t0.h || !hochformat()) return; const dx = (e.changedTouches[0] || {}).clientX - t0.x, n = Math.ceil(muster().schritte / 16);
        gemaltZeit = performance.now(); if (Math.abs(dx) > 40 && n > 1) { const neu = Math.max(0, Math.min(n - 1, seite + (dx < 0 ? 1 : -1))); if (neu !== seite) { seite = neu; zeichnen(); } }
    });
    box.addEventListener('click', (e) => { if (wahl) { e.stopPropagation(); e.preventDefault(); return; } if (langGemacht || performance.now() - gemaltZeit < 400) { e.stopPropagation(); e.preventDefault(); gemaltZeit = -1e9; langGemacht = false; } }, true);   // das Klick-Ereignis nach dem Wischen nicht noch mal umschalten
    document.querySelectorAll('#mu-vel [data-v]').forEach((e) => e.addEventListener('click', () => { velWahl = +e.dataset.v; velZeichnen(); }));
    $('mu-wahl').addEventListener('click', () => { wahl = !wahl; if (wahl) malenModus = false; if (!wahl) wahlBer = null; wahlMarken(); $('mu-malen').classList.toggle('on', malenModus); $('mu-malen').setAttribute('aria-pressed', malenModus ? 'true' : 'false'); });
    $('mu-malen').addEventListener('click', () => { malenModus = !malenModus; if (malenModus && wahl) { wahl = false; wahlBer = null; wahlMarken(); } $('mu-malen').classList.toggle('on', malenModus); $('mu-malen').setAttribute('aria-pressed', malenModus ? 'true' : 'false'); msg(t(malenModus ? 'muMalenAn' : 'muMalenAus'), ''); });
    [['kopieren', 'mu-w-kopieren', 0], ['einfuegen', 'mu-w-einfuegen', 0], ['weg', 'mu-w-weg', 0], ['schieben', 'mu-w-links', -1], ['schieben', 'mu-w-rechts', 1], ['ton', 'mu-w-ton-minus', -1], ['ton', 'mu-w-ton-plus', 1], ['ton', 'mu-w-okt-minus', -12], ['ton', 'mu-w-okt-plus', 12]].forEach(([a, id, d]) => $(id).addEventListener('click', () => wahlAktion(a, d)));
}
function bankPads() { const aus = []; for (let i = 0; i < GRENZEN.bank; i++) { const nr = padNr(i); if (pad(nr).klang) aus.push(nr); } return aus; }
const NOTEN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
let tonWahl = 0;   // gewählter Halbton (-12..+23): Taste + 12 · Oktave
const notenName = (n) => NOTEN[((n % 12) + 12) % 12] + (n >= 12 ? '\u207A' : n < 0 ? '\u207B' : '');
function klavierZeichnen() {
    const k = $('mu-klavier'); const hat = muster().spuren.some((s) => s.melodie); k.hidden = !hat; if (!hat) return;
    const tasten = $('mu-tasten'); tasten.textContent = '';
    NOTEN.forEach((nm, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mu-key' + (nm.includes('#') ? ' schwarz' : '') + (((tonWahl % 12) + 12) % 12 === i ? ' on' : ''); b.dataset.k = String(i); b.textContent = nm; b.setAttribute('aria-pressed', ((tonWahl % 12) + 12) % 12 === i ? 'true' : 'false');
        b.addEventListener('click', () => { tonWahl = i + 12 * Math.floor(tonWahl / 12); klavierZeichnen(); }); tasten.appendChild(b); });
    $('mu-okt').textContent = t('muOkt', { n: Math.floor(tonWahl / 12) });
}
function spur(nr, anlegen) {
    const m = muster(); let sp = m.spuren.find((s) => s.pad === nr);
    if (!sp && anlegen) { sp = { pad: nr, stumm: false, vol: 1, an: new Array(64).fill(false) }; m.spuren.push(sp); }
    return sp || null;
}
function statusText(idx) {
    if (ghost) return;
    const m = muster();
    $('mu-status').textContent = t('muStatus', { n: idx >= 0 ? idx + 1 : '\u2013', s: K.musterLaeuft() ? t('muSync') : t('muSteht') });
}
function playLabel() {
    const an = K.musterLaeuft(); $('mu-play').classList.toggle('lauf', an); $('mu-play').textContent = (an ? '\u25A0 ' : '\u25B6 ') + t('muStartStopp');
}

let zoom = 1;
function zoomAnwenden() {
    const mx = $('mu-matrix'); $('mu-innen').style.width = (zoom * 100) + '%';
    document.querySelectorAll('#mu-zoom button').forEach((b) => b.classList.toggle('on', +b.dataset.z === zoom));
    $('mu-scroll').hidden = zoom === 1; if (zoom === 1) mx.scrollLeft = 0; scrollBalken();
}
function scrollBalken() { const mx = $('mu-matrix'), r = mx.scrollWidth - mx.clientWidth; $('mu-scroll').value = r > 0 ? Math.round(mx.scrollLeft / r * 1000) : 0; }
function imBild(idx) {
    if (zoom === 1 || idx < 0) return; const mx = $('mu-matrix'), e = document.querySelector('#mu-nummern i[data-i="' + idx + '"]'); if (!e) return;
    const mr = mx.getBoundingClientRect(), er = e.getBoundingClientRect(), x = er.left - mr.left;
    if (x < 76 || x + er.width > mr.width) { mx.scrollLeft += x - 80; scrollBalken(); }
}

export function zeichnen() {
    const m = muster(), box = $('mu-spuren'); box.textContent = '';
    const takte = m.schritte / 16, quer = takte > 1 && window.matchMedia('(orientation: landscape)').matches, anzahl = quer ? m.schritte : 16;   // Querformat: alle Schritte nebeneinander, Hochformat: ein Takt mit Reitern
    if (seite >= takte) seite = 0; const von = quer ? 0 : seite * 16;
    $('muster').classList.toggle('mu-zwei', quer); $('muster').classList.toggle('mu-quer', quer);
    document.querySelectorAll('#mu-laenge button').forEach((b) => b.classList.toggle('on', +b.dataset.s === m.schritte));
    $('mu-bar').hidden = takte === 1 || quer; $('mu-kopie').hidden = takte === 1;
    document.querySelectorAll('#mu-bar button').forEach((b) => { b.hidden = +b.dataset.b >= takte; b.classList.toggle('on', +b.dataset.b === seite); });
    $('mu-einfuegen').disabled = !ablageTakt;
    const nums = $('mu-nummern'); nums.textContent = ''; nums.style.gridTemplateColumns = 'repeat(' + anzahl + ', 1fr)';
    for (let i = 0; i < anzahl; i++) { const e = document.createElement('i'); e.textContent = String(von + i + 1); e.dataset.i = von + i; if (i % 4 === 0) e.className = 'g'; if (i % 16 === 0 && quer) e.classList.add('t'); nums.appendChild(e); }
    const pads = bankPads(), zeigen = alle ? pads : pads.slice(0, SICHTBAR);
    $('mu-mehr').hidden = pads.length <= SICHTBAR; $('mu-mehr').textContent = t(alle ? 'muWeniger' : 'muMehr', { n: pads.length });
    $('mu-leer').hidden = !!pads.length; nums.hidden = !pads.length;
    $('mu-beat').disabled = !pads.length; $('mu-var').disabled = $('mu-fuellen').disabled = !pads.length;
    patternListe(); playLabel(); statusText(-1); ghostLeiste(); klavierZeichnen();
    zeigen.forEach((nr, z) => {
        const p = pad(nr), sp = spur(nr, false), meta = p.klang && S.klaenge.get(p.klang);
        const zeile = document.createElement('div'); zeile.className = 'mu-spur hp-c' + p.farbe;
        const nm = document.createElement('button'); nm.type = 'button'; nm.className = 'mu-name'; nm.title = t('muHoer');
        const l1 = document.createElement('small'); l1.textContent = t('muSpur', { n: String(z + 1).padStart(2, '0') });
        const l2 = document.createElement('b'); l2.textContent = padName(nr);
        nm.append(l1, l2); if (meta && meta.ki) { const k = document.createElement('small'); k.textContent = '[AI]'; nm.appendChild(k); }
        nm.addEventListener('click', async () => { await K.starten(); const q = pad(nr), b = q.klang && (K.gepuffert(q.klang) || await laden(q.klang)); if (b) K.druecken(nr, Object.assign({}, q, { modus: 'einmal' }), b, { einrasten: false }); });
        const nk = document.createElement('div'); nk.className = 'mu-nk'; nk.appendChild(nm);
        const lk = document.createElement('button'); lk.type = 'button'; lk.className = 'mu-lock'; const gesperrt = !!(sp && sp.lock);
        lk.textContent = gesperrt ? '\u{1F512}' : '\u{1F513}'; lk.setAttribute('aria-pressed', gesperrt ? 'true' : 'false'); lk.setAttribute('aria-label', t('muLock')); lk.title = t('muLock');
        lk.addEventListener('click', () => { let s2; aendern(() => { s2 = spur(nr, true); s2.lock = !s2.lock; }); lk.textContent = s2.lock ? '\u{1F512}' : '\u{1F513}'; lk.setAttribute('aria-pressed', s2.lock ? 'true' : 'false'); zeile.classList.toggle('gesperrt', !!s2.lock); });
        const stumm0 = !!(sp && sp.stumm), mu = document.createElement('button'); mu.type = 'button'; mu.className = 'mu-mute'; mu.textContent = 'M'; mu.setAttribute('aria-pressed', stumm0 ? 'true' : 'false'); mu.setAttribute('aria-label', t('muMute')); mu.title = t('muMute');
        mu.addEventListener('click', () => { let s2; aendern(() => { s2 = spur(nr, true); s2.stumm = !s2.stumm; }); mu.setAttribute('aria-pressed', s2.stumm ? 'true' : 'false'); zeile.classList.toggle('stumm', !!s2.stumm); });
        const vo = document.createElement('input'); vo.type = 'range'; vo.min = '0'; vo.max = '100'; vo.step = '1'; vo.className = 'mu-pegel'; vo.value = String(Math.round(((sp && typeof sp.vol === 'number') ? sp.vol : 1) * 100)); vo.setAttribute('aria-label', t('muPegel')); vo.title = t('muPegel');
        vo.addEventListener('input', () => { const s2 = spur(nr, true); s2.vol = +vo.value / 100; });
        vo.addEventListener('change', () => { aendern(() => { spur(nr, true).vol = +vo.value / 100; }); });
        const me = document.createElement('button'); me.type = 'button'; me.className = 'mu-mel'; me.textContent = '\u266A'; me.setAttribute('aria-pressed', sp && sp.melodie ? 'true' : 'false'); me.setAttribute('aria-label', t('muMel')); me.title = t('muMel');
        me.addEventListener('click', () => { aendern(() => { const s2 = spur(nr, true); s2.melodie = !s2.melodie; if (s2.melodie && !s2.ton) s2.ton = new Array(64).fill(0); }); zeichnen(); });
        const kn = document.createElement('div'); kn.className = 'mu-knoepfe'; kn.append(lk, mu, me);
        nk.append(kn, vo); zeile.classList.toggle('gesperrt', gesperrt); zeile.classList.toggle('stumm', stumm0); zeile.appendChild(nk);
        const gh = ghost && ghost.spuren[nr];
        const r = document.createElement('div'); r.className = 'mu-schritte'; r.style.gridTemplateColumns = 'repeat(' + anzahl + ', 1fr)';
        for (let i = 0; i < anzahl; i++) {
            const idx = von + i, an = !!(sp && sp.an[idx]), b = document.createElement('button'); b.type = 'button';
            b.className = 'mu-s' + (an ? ' on' : '') + (gh && gh[idx] && !an ? ' geist' : '') + (gh && an && !gh[idx] ? ' weg' : '') + (i % 4 === 3 && i < anzahl - 1 ? (i % 16 === 15 ? ' gap2' : ' gap') : ''); b.dataset.i = idx; b.dataset.nr = nr; b.dataset.v = String(an && sp.vel ? sp.vel[idx] : 3);
            b.setAttribute('aria-label', t('muSchritt', { n: idx + 1 })); b.setAttribute('aria-pressed', an ? 'true' : 'false');
            if (sp && sp.melodie && an) b.textContent = notenName(sp.ton[idx] || 0);
            else if (sp && sp.ton && an && sp.ton[idx]) b.textContent = (sp.ton[idx] > 0 ? '+' : '') + sp.ton[idx];
            b.addEventListener('click', () => {
                const s0 = spur(nr, false);
                if (s0 && s0.melodie) {   // Melodie-Spur: Schritt aus → an mit gewähltem Ton; an mit anderem Ton → Ton ändern; derselbe Ton → aus
                    const gleich = s0.an[idx] && (s0.ton[idx] || 0) === tonWahl; aendern(() => { const s2 = spur(nr, true); s2.an[idx] = !gleich; s2.ton[idx] = tonWahl; });   // muster() bereinigt bei jedem Aufruf neu: Spur erst hier holen
                    b.classList.toggle('on', !gleich); b.setAttribute('aria-pressed', gleich ? 'false' : 'true'); b.textContent = gleich ? '' : notenName(tonWahl);
                    if (!gleich) { const q = pad(nr); (async () => { await K.starten(); const bf = q.klang && (K.gepuffert(q.klang) || await laden(q.klang)); if (bf) K.druecken(nr, Object.assign({}, q, { modus: 'einmal', tempo: false, ton: Math.max(-24, Math.min(24, (q.ton || 0) + tonWahl)) }), bf, { einrasten: false }); })(); }
                    return;
                }
                const v0 = s0 && s0.vel ? s0.vel[idx] || 3 : 3; schrittSetzen(b, !(b.classList.contains('on') && v0 === velWahl));   // an mit anderer Stärke: Stärke ändern; sonst umschalten
            });
            r.appendChild(b);
        }
        zeile.appendChild(r); box.appendChild(zeile);
    });
    wahlMarken();
}

function ghostLeiste() {
    const an = !!ghost; $('mu-ghostbar').hidden = !an; $('mu-ki').hidden = an || !kiOffen;
    if (an) { let n = 0; Object.keys(ghost.spuren).forEach((k) => { const sp = spur(+k, false); for (let i = 0; i < muster().schritte; i++) if (!!ghost.spuren[k][i] !== !!(sp && sp.an[i])) n++; }); $('mu-status').textContent = t('muGhostInfo', { n }); }
    $('mu-hum').setAttribute('aria-pressed', muster().humanize ? 'true' : 'false'); $('mu-hum').classList.toggle('on', !!muster().humanize);
}
function ghostWeg() { ghost = null; zeichnen(); }
function ghostUebernehmen() {
    if (!ghost) return; const g = ghost; ghost = null;
    aendern(() => { Object.keys(g.spuren).forEach((k) => { const s = spur(+k, true); s.an = g.spuren[k].slice(0, 64).concat(new Array(64).fill(false)).slice(0, 64).map(Boolean); }); }); zeichnen();
}
function offeneSpuren() {   // alle Tasten der Bank mit Klang als Spur-Beschreibung für Variation und Modell
    const n = muster().schritte;
    return bankPads().map((nr) => { const sp = spur(nr, false), p = pad(nr); return { pad: nr, name: padName(nr), rolle: rolleVon(p.name, p.farbe), lock: !!(sp && sp.lock), an: sp ? sp.an.slice(0, 64) : new Array(64).fill(false), n }; });
}
function variationBauen(seed) {
    const n = muster().schritte, sp = offeneSpuren().filter((s) => !s.lock && s.an.slice(0, n).some(Boolean)); if (!sp.length) { msg(t('muVarKeine'), 'warn'); return; }
    ghost = { art: 'var', seed, spuren: {} };
    sp.forEach((s) => { ghost.spuren[s.pad] = variieren(s.an, n, seed * 31 + s.pad, 0.25); });
    zeichnen();
}
async function lueckenBauen() {
    const n = muster().schritte, sp = offeneSpuren(); if (!sp.some((s) => !s.lock)) { msg(t('muNichtGesperrt'), 'warn'); return; }
    const d = PV.chatDefault(); if (!d.model) { msg(t('muKeinModell'), 'warn'); return; }
    const pv = PV.get(d.provider); if (!pv || !pv.local) { msg(t('muNurLokal'), 'warn'); return; }   // nie nach außen: nur Modelle auf diesem Gerät
    const au = S.aufnahme, akz = au && Math.abs(au.bpm - S.set.bpm) < 0.5 ? akzenteAus(au.daten.subarray(0, Math.round(au.rate * 15 / au.bpm * n)), au.rate, n) : null;   // Gitarrenakzente nur, wenn die Aufnahme zum Tempo passt
    const a = luckenAuftrag({ bpm: S.set.bpm, schritte: n, spuren: sp, akzente: akz });
    ac = new AbortController(); $('mu-fuellen').textContent = t('muStop'); msg(t('muDenkt'), '');
    $('mu-fuellen').dataset.laeuft = '1';
    try {
        try { await PV.prepare(d.provider, d.model); } catch (e) { /* die Anfrage meldet ein echtes Problem */ }
        const rt = PV.runtime(d.provider, d.model) || {};
        const r = await PV.chat(d.provider, { model: d.model, system: a.system, messages: [{ role: 'user', content: a.user }], schema: a.schema, signal: ac.signal, timeoutMs: 90000,
            options: Object.assign({}, rt.options || {}, { temperature: 0.4, num_predict: 256 + 24 * sp.length }), keepAlive: rt.keepAlive });
        const v = ghostPruefen(r.text, sp, n);
        if (v.fehler) { msg(t('muModellFehler'), 'warn'); return; }
        if (!v.ghost.length) { msg(t('muKeineLuecken'), 'warn'); return; }
        ghost = { art: 'luecken', seed: 0, spuren: {} }; v.ghost.forEach((g) => { ghost.spuren[g.pad] = g.an.concat(new Array(64).fill(false)).slice(0, 64); });
        msg('', ''); zeichnen();
    } catch (e) { if (!(e && e.name === 'AbortError')) msg(t('muModellFehler'), 'warn'); }
    finally { ac = null; delete $('mu-fuellen').dataset.laeuft; $('mu-fuellen').textContent = t('muLuecken'); }
}

export function init() {
    wischenAnbinden(); velZeichnen();
    $('mu-okt-minus').addEventListener('click', () => { tonWahl = Math.max(-12, tonWahl - 12); klavierZeichnen(); });
    $('mu-okt-plus').addEventListener('click', () => { tonWahl = Math.min(12, tonWahl + 12); klavierZeichnen(); });
    $('mu-pat').addEventListener('change', () => { patternLive(+$('mu-pat').value); zeichnen(); });
    $('mu-dup').addEventListener('click', () => { patternDuplizieren(); zeichnen(); });
    K.setzeMuster((rel) => (S.set ? spielMuster(rel) : null), (nr) => { const p = pad(nr), b = p.klang ? K.gepuffert(p.klang) : null; return b ? { pad: p, buf: b } : null; });
    // Einspielen: REC PADS zeigt die Pads der Bank; Antippen klingt sofort und setzt (bei laufendem Muster) den nächsten Schritt
    function padsZeichnen() {
        const g = $('mu-pads'); g.textContent = ''; g.hidden = !ein; if (!ein) return;
        for (let i = 0; i < GRENZEN.bank; i++) {
            const nr = padNr(i), p = pad(nr), b = document.createElement('button'); b.type = 'button'; b.className = 'mu-pd hp-c' + (p.farbe || 0) + (p.klang ? '' : ' leer'); b.dataset.nr = String(nr); b.textContent = p.klang ? padName(nr) : '';
            g.appendChild(b);
        }
    }
    function padEin(nr) {
        const p = pad(nr); if (!p.klang) return; K.starten();
        const buf = K.gepuffert(p.klang), los = (bb) => { if (bb) K.druecken(nr, p, bb, { einrasten: false }); };
        if (buf) los(buf); else laden(p.klang).then(los);
        const pos = K.position(), ab = K.musterBeginn();
        if (!ein || pos === null || ab === null || K.songLaeuft()) return;
        const rel = pos - ab; if (rel < -0.6) return;   // im Einzähler nichts setzen (kurz davor zählt als Schritt 1)
        const m = muster(), idx = ((Math.round(Math.max(0, rel)) % m.schritte) + m.schritte) % m.schritte;
        aendern(() => { const s2 = spur(nr, true); s2.an[idx] = true; if (velWahl < 3 || s2.vel) { if (!s2.vel) s2.vel = new Array(64).fill(3); s2.vel[idx] = velWahl; } });
        const b = document.querySelector('#mu-spuren .mu-s[data-nr="' + nr + '"][data-i="' + idx + '"]');
        if (b) { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); } else if (!$('muster').hidden) zeichnen();
    }
    const einUmschalten = (an) => { ein = an === undefined ? !ein : an; $('mu-ein').classList.toggle('on', ein); $('mu-ein').setAttribute('aria-pressed', ein ? 'true' : 'false'); padsZeichnen(); msg(t(ein ? 'muEinAn' : 'muEinAus'), ''); };
    $('mu-ein').addEventListener('click', () => einUmschalten());
    $('mu-menue-knopf').addEventListener('click', () => { const h = $('mu-menue').hidden; $('mu-menue').hidden = !h; $('mu-menue-knopf').classList.toggle('on', h); $('mu-menue-knopf').setAttribute('aria-expanded', h ? 'true' : 'false'); });
    $('mu-ki-knopf').addEventListener('click', () => { kiOffen = !kiOffen; $('mu-ki-knopf').classList.toggle('on', kiOffen); $('mu-ki-knopf').setAttribute('aria-pressed', kiOffen ? 'true' : 'false'); $('mu-ki').hidden = !kiOffen || !!ghost; });
    document.addEventListener('hp-seq-rec', () => einUmschalten());
    $('mu-pads').addEventListener('pointerdown', (e) => { const b = e.target.closest('.mu-pd'); if (!b) return; e.preventDefault(); b.classList.add('an'); padEin(+b.dataset.nr); });
    const padAus = (e) => { const b = e.target.closest && e.target.closest('.mu-pd'); if (b) b.classList.remove('an'); };
    $('mu-pads').addEventListener('pointerup', padAus); $('mu-pads').addEventListener('pointercancel', padAus); $('mu-pads').addEventListener('pointerleave', padAus, true);
    $('mu-play').addEventListener('click', () => {
        if (K.musterLaeuft() && !K.songLaeuft()) { K.musterStopp(); zeichnen(); return; }   // läuft nur der Song, startet der Knopf das Pattern (Song hält an)
        K.starten(); document.dispatchEvent(new Event('hp-quelle-start'));   // Song aus: es klingt immer nur eine Quelle
        K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: S.set.klick }); if (ein) K.musterStartVorlauf(1); else K.musterStart(); zeichnen();
    });
    document.querySelectorAll('#mu-laenge button').forEach((b) => b.addEventListener('click', () => { aendern((mm) => { mm.schritte = +b.dataset.s; }); zeichnen(); }));
    document.querySelectorAll('#mu-bar button').forEach((b) => b.addEventListener('click', () => { seite = +b.dataset.b; zeichnen(); }));
    $('mu-mehr').addEventListener('click', () => { alle = !alle; zeichnen(); });
    $('mu-kopie').addEventListener('click', () => {   // Takt 1 auf die übrigen Takte kopieren (alle Spuren)
        aendern((mm) => { mm.spuren.forEach((sp) => { for (let k = 1; k < mm.schritte / 16; k++) for (let i = 0; i < 16; i++) { sp.an[k * 16 + i] = !!sp.an[i]; if (sp.melodie && sp.ton) sp.ton[k * 16 + i] = sp.ton[i] || 0; if (sp.vel) sp.vel[k * 16 + i] = sp.vel[i] || 3; } }); ghost = null; }); zeichnen(); msg(t('muKopiert', { n: muster().schritte / 16 }), '');
    });
    $('mu-kopieren').addEventListener('click', () => {   // der gezeigte Takt (alle Spuren) in die Ablage, wie KOPIEREN im Song
        const m = muster(), von = seite * 16;
        ablageTakt = m.spuren.map((sp) => ({ pad: sp.pad, an: sp.an.slice(von, von + 16).map(Boolean), ton: sp.ton ? sp.ton.slice(von, von + 16) : null, vel: sp.vel ? sp.vel.slice(von, von + 16) : null }));
        $('mu-einfuegen').disabled = false; msg(t('muTaktKopiert', { n: seite + 1 }), '');
    });
    $('mu-einfuegen').addEventListener('click', () => {   // in den gerade gezeigten Takt einfügen (anderen Takt vorher wählen)
        if (!ablageTakt) return; const von = seite * 16;
        aendern((mm) => { ablageTakt.forEach((a) => { const sp = mm.spuren.find((x) => x.pad === a.pad); if (!sp) return; for (let i = 0; i < 16; i++) { sp.an[von + i] = a.an[i]; if (a.ton && sp.ton) sp.ton[von + i] = a.ton[i] || 0; if (a.vel && sp.vel) sp.vel[von + i] = a.vel[i] || 3; } }); ghost = null; });
        zeichnen(); msg(t('muTaktEingefuegt', { n: seite + 1 }), '');
    });
    window.matchMedia('(orientation: landscape)').addEventListener('change', () => { if (!$('muster').hidden) zeichnen(); });
    $('mu-aus').addEventListener('click', () => {   // zweimal tippen: ein Fehltipp löscht kein Muster
        if (Date.now() - clearZeit > 4000) { clearZeit = Date.now(); msg(t('muClearFrage'), 'warn'); return; }
        clearZeit = 0; ghost = null; msg('', ''); aendern((mm) => { mm.spuren.forEach((sp) => sp.an.fill(false)); }); zeichnen();
    });
    $('mu-beat').addEventListener('click', () => {
        const m = muster(), r = beatFuellen(bankPads().map((nr) => ({ nr, name: pad(nr).name, farbe: pad(nr).farbe })), m.schritte, variante);
        if (!Object.keys(r).length) { msg(t('muFuellenKeine'), 'warn'); return; }
        const eigene = Object.keys(r).some((nr) => { const sp = spur(+nr, false), alt = letzter[S.set.aktiv + ':' + nr]; return sp && sp.an.some(Boolean) && JSON.stringify(sp.an.slice(0, m.schritte)) !== alt; });   // Schritte, die nicht vom letzten Beat stammen
        if (eigene && Date.now() - beatFrageZeit > 4000) { beatFrageZeit = Date.now(); msg(t('muBeatFrage'), 'warn'); return; }   // nichts Eigenes ohne Rückfrage überschreiben
        beatFrageZeit = 0; variante++; ghost = null;
        aendern(() => { Object.keys(r).forEach((nr) => { spur(+nr, true).an = r[nr]; letzter[S.set.aktiv + ':' + nr] = JSON.stringify(r[nr].slice(0, m.schritte)); }); }); zeichnen(); msg(t('muFuellenOk', { bpm: S.set.bpm }), '');
    });
    $('mu-var').addEventListener('click', () => variationBauen(++variante));
    $('mu-hum').addEventListener('click', () => { aendern((mm) => { mm.humanize = !mm.humanize; }); ghostLeiste(); msg(t(muster().humanize ? 'muHumAn' : 'muHumAus'), ''); });
    $('mu-fuellen').addEventListener('click', () => { if (ac) { ac.abort(); return; } lueckenBauen(); });
    $('mu-g-ok').addEventListener('click', ghostUebernehmen); $('mu-g-nein').addEventListener('click', ghostWeg);
    $('mu-g-neu').addEventListener('click', () => { if (ghost && ghost.art === 'var') { const s = ghost.seed + 1; ghost = null; variationBauen(s); } else { ghost = null; zeichnen(); lueckenBauen(); } });
    document.querySelectorAll('#mu-zoom button').forEach((b) => b.addEventListener('click', () => { zoom = +b.dataset.z; zoomAnwenden(); }));
    $('mu-scroll').addEventListener('input', () => { const mx = $('mu-matrix'); mx.scrollLeft = (+$('mu-scroll').value / 1000) * (mx.scrollWidth - mx.clientWidth); });
    $('mu-matrix').addEventListener('scroll', scrollBalken, { passive: true });
    K.beiSchritt((idx) => {
        document.querySelectorAll('#mu-spuren .mu-s.cur, #mu-nummern i.cur').forEach((e) => e.classList.remove('cur'));
        if (idx >= 0) document.querySelectorAll('#mu-spuren .mu-s[data-i="' + idx + '"], #mu-nummern i[data-i="' + idx + '"]').forEach((e) => e.classList.add('cur'));
        imBild(idx); playLabel(); statusText(idx);
    });
}
