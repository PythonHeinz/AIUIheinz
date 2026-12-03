/* tools/tunaheinz/display.js – Anzeige: Skalenfenster mit Nadel und LED, Messwerte, Kopfplatte mit Mechaniken, Designtaste.
   Übernommen aus Gitarren Heinz lib/display.js (Strang Design), Zeichnung unverändert; angepasst: ES-Modul, Texte über i18n.js, Klassen mit Präfix tn-,
   Thema (warm = Nussbaum, hell) am <body> (data-tn) statt am <html>, damit das Theme des Hubs unberührt bleibt. Speichern und Auswahl laufen über Rückrufe (main.js). */
import { Heinz } from './base.js';
import { t } from './i18n.js';
import { ZONES } from './dsp.js';
import { label } from './instruments.js';

const Z = ZONES;   // Schwellen nur an einer Stelle (dsp.js)
const MAXC = 50, MAXA = 62, R = 155, PX = 180, PY = 196;       // Skala: ±50 Cent = ±62 Grad
const HOLD_MS = 1200;                                          // Nadel bleibt nach Tonende kurz stehen
const THEMES = ['warm', 'hell'];
const THEME_COLOR = { warm: '#3b2417', hell: '#e6e3dc' };
const MINUS = '−';

let root = null, inst = null, mode = 'auto', selected = null, running = false;
let el = {}, theme = 'warm', last = null, holdTimer = null, refHz = 440, onTheme = null, onSelect = null;
let pegEls = {};

// ---------- Hilfen ----------
function ang(c) { let v = Math.max(-MAXC, Math.min(MAXC, c)); return v / MAXC * MAXA; }
function pt(r, a) { const rad = a * Math.PI / 180; return [PX + r * Math.sin(rad), PY - r * Math.cos(rad)]; }
function arcPath(c0, c1) {
  let a = pt(R, ang(c0)), b = pt(R, ang(c1));
  return 'M' + a[0].toFixed(2) + ' ' + a[1].toFixed(2) + ' A' + R + ' ' + R + ' 0 0 1 ' + b[0].toFixed(2) + ' ' + b[1].toFixed(2);
}
function zoneOf(c) {          // -2 .. 2 (0 = gestimmt)
  let a = Math.abs(c), z = a <= Z.ok ? 0 : (a <= Z.near ? 1 : 2);
  return c < 0 ? -z : z;
}
function ledOf(c) { let a = Math.abs(c); return a <= Z.ok ? 'green' : (a <= Z.near ? 'yellow' : 'red'); }
function noteName(n) { return n && Heinz.lang === 'de' && n.charAt(0) === 'B' ? 'H' + n.slice(1) : (n || ''); }
function fmtHz(f) { let s = f.toFixed(1); return Heinz.lang === 'de' ? s.replace('.', ',') : s; }
function stringById(id) {
  if (!inst) return null;
  for (let i = 0; i < inst.strings.length; i++) if (inst.strings[i].id === id) return inst.strings[i];
  return null;
}
function svgEl(tag, attrs) {
  let e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (let k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}

// ---------- Nadel (Feder-Dämpfer, ruhige Bewegung mit leichtem Überschwingen) ----------
let needle = { a: -MAXA, v: 0, target: -MAXA, raf: 0, t0: 0 };
function setNeedleAttr() { if (el.needle) el.needle.setAttribute('transform', 'rotate(' + needle.a.toFixed(2) + ' ' + PX + ' ' + PY + ')'); }
function step(now) {
  let dt = Math.min(0.05, (now - needle.t0) / 1000); needle.t0 = now;
  let k = 150, c = 19;                                     // Dämpfung ca. 0,78
  needle.v += (k * (needle.target - needle.a) - c * needle.v) * dt;
  needle.a += needle.v * dt;
  setNeedleAttr();
  if (Math.abs(needle.target - needle.a) < 0.04 && Math.abs(needle.v) < 0.04) {
    needle.a = needle.target; needle.v = 0; needle.raf = 0; setNeedleAttr(); return;
  }
  needle.raf = requestAnimationFrame(step);
}
function moveNeedle(deg) {
  needle.target = deg;
  if (!needle.raf) { needle.t0 = performance.now(); needle.raf = requestAnimationFrame(step); }
}

// ---------- Aufbau ----------
function buildDial() {
  let s = svgEl('svg', { viewBox: '0 34 360 182', role: 'img', 'aria-label': t('display.scale'), 'class': 'tn-scale' });
  s.appendChild(svgEl('path', { 'class': 'tn-arc', d: arcPath(-MAXC, MAXC), 'stroke-width': 1.5, fill: 'none' }));
  [[-MAXC, -Z.near, 'bad'], [Z.near, MAXC, 'bad'], [-Z.near, -Z.ok, 'mid'], [Z.ok, Z.near, 'mid'], [-Z.ok, Z.ok, 'ok']].forEach(function (b) {
    s.appendChild(svgEl('path', { 'class': 'tn-band tn-' + b[2], d: arcPath(b[0], b[1]), fill: 'none', 'stroke-width': 8 }));
  });
  for (let c = -MAXC; c <= MAXC; c += 5) {
    let major = c === 0 || Math.abs(c) === Z.ok || Math.abs(c) === Z.near || Math.abs(c) === MAXC;
    let len = c === 0 ? 30 : (major ? 20 : 11);
    let p = pt(R, ang(c)), q = pt(R - len, ang(c));
    s.appendChild(svgEl('line', { 'class': 'tn-tick', x1: p[0].toFixed(2), y1: p[1].toFixed(2), x2: q[0].toFixed(2), y2: q[1].toFixed(2), 'stroke-width': c === 0 ? 3 : (major ? 2 : 1) }));
  }
  el.zl = {};
  [['--', -37.5, -2], [MINUS, -12.5, -1], ['0', 0, 0], ['+', 12.5, 1], ['++', 37.5, 2]].forEach(function (z) {
    let p = pt(106, ang(z[1]));
    let zt = svgEl('text', { 'class': 'tn-zl', x: p[0].toFixed(2), y: (p[1] + 8).toFixed(2) });
    zt.textContent = z[0]; s.appendChild(zt); el.zl[z[2]] = zt;
  });
  let cl = svgEl('text', { 'class': 'tn-scaletxt', x: 20, y: 208 }); cl.textContent = 'CENT'; s.appendChild(cl);
  el.refTxt = svgEl('text', { 'class': 'tn-scaletxt', x: 340, y: 208, 'text-anchor': 'end' }); s.appendChild(el.refTxt);
  el.needle = svgEl('g', { 'class': 'tn-needle', 'stroke-width': 3, 'stroke-linecap': 'round' });
  el.needle.appendChild(svgEl('line', { x1: PX, y1: PY, x2: PX, y2: 50 }));
  el.needle.appendChild(svgEl('line', { x1: PX, y1: PY, x2: PX, y2: 214 }));
  s.appendChild(el.needle);
  s.appendChild(svgEl('circle', { 'class': 'tn-hub', cx: PX, cy: PY, r: 11 }));
  s.appendChild(svgEl('circle', { 'class': 'tn-hubdot', cx: PX, cy: PY, r: 3.5 }));
  return s;
}

function sides() {
  let hs = inst && inst.headstock, ids = inst ? inst.strings.map(function (s) { return s.id; }) : [];
  if (hs && hs.left && hs.right) return [hs.left, hs.right];
  let h = Math.ceil(ids.length / 2);
  return [ids.slice(0, h), ids.slice(h)];
}

function buildHead() {
  let s = svgEl('svg', { viewBox: '0 0 360 250', preserveAspectRatio: 'xMidYMid meet', role: 'group', 'aria-label': t('display.head') });
  let warm = theme === 'warm';
  let defs = svgEl('defs', {});
  defs.innerHTML =
    '<radialGradient id="tn-metal" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#d4cfc4"/><stop offset="1" stop-color="#8d877b"/></radialGradient>' +
    '<pattern id="tn-wood" patternUnits="userSpaceOnUse" x="0" y="0" width="360" height="250"><image href="img/walnut-panel.jpg" x="-300" y="-500" width="1000" height="1885" preserveAspectRatio="none"/></pattern>';
  s.appendChild(defs);
  let sd = sides(), L = sd[0], Rr = sd[1], n = Math.max(L.length, Rr.length, 1);
  let ys = []; for (let i = 0; i < n; i++) ys.push(n === 1 ? 125 : 38 + i * (174 / (n - 1)));
  let lx = 50, rx = 310;
  ys.forEach(function (y, i) {
    if (i < L.length) s.appendChild(svgEl('line', { 'class': 'tn-shaft', x1: lx, y1: y, x2: 118, y2: y, 'stroke-width': 7, 'stroke-linecap': 'round' }));
    if (i < Rr.length) s.appendChild(svgEl('line', { 'class': 'tn-shaft', x1: rx, y1: y, x2: 242, y2: y, 'stroke-width': 7, 'stroke-linecap': 'round' }));
  });
  let hbPath = 'M126 6 H234 Q246 6 246 20 V150 L232 244 H128 L114 150 V20 Q114 6 126 6 Z';
  s.appendChild(svgEl('path', { 'class': 'tn-headbody', fill: warm ? 'url(#tn-wood)' : '', d: hbPath }));
  if (warm) s.appendChild(svgEl('path', { 'class': 'tn-headlight', d: hbPath }));
  s.appendChild(svgEl('rect', { 'class': 'tn-nut', x: 128, y: 238, width: 104, height: 5, rx: 2 }));
  let sp = Math.min(16, 40 / Math.max(1, Math.max(L.length, Rr.length) - 1));
  L.forEach(function (id, i) { s.appendChild(svgEl('line', { 'class': 'tn-str', x1: 120, y1: ys[i], x2: 138 + i * sp, y2: 241, 'stroke-width': 1.3 })); });
  Rr.forEach(function (id, i) { s.appendChild(svgEl('line', { 'class': 'tn-str', x1: 240, y1: ys[i], x2: 190 + i * sp, y2: 241, 'stroke-width': 1.3 })); });
  pegEls = {};
  function peg(id, x, y) {
    let str = stringById(id); if (!str) return;
    let g = svgEl('g', { 'class': 'tn-peg', role: 'button', tabindex: 0, 'data-id': id, 'aria-label': t('display.peg', { n: label(str) }) });
    g.appendChild(svgEl('circle', { 'class': 'tn-hit', cx: x, cy: y, r: 35 }));
    g.appendChild(svgEl('circle', { 'class': 'tn-k', cx: x, cy: y, r: 29, fill: warm ? 'url(#tn-metal)' : '' }));
    let tx = svgEl('text', { x: x, y: y + 1 }); tx.textContent = label(str);
    g.appendChild(tx); s.appendChild(g); pegEls[id] = g;
  }
  L.forEach(function (id, i) { peg(id, lx, ys[i]); });
  Rr.forEach(function (id, i) { peg(id, rx, ys[i]); });
  return s;
}

function draw() {
  if (!root) return;
  root.innerHTML = '';
  let tuner = document.createElement('div'); tuner.className = 'tn-tuner';
  let dial = document.createElement('div'); dial.className = 'tn-dial';
  let glass = document.createElement('div'); glass.className = 'tn-glass';
  glass.appendChild(buildDial());
  let led = document.createElement('div'); led.className = 'tn-led'; led.setAttribute('data-led', 'off'); led.setAttribute('aria-hidden', 'true');
  led.appendChild(document.createElement('i'));
  dial.appendChild(glass); dial.appendChild(led);
  let ro = document.createElement('div'); ro.className = 'tn-readout';
  ro.innerHTML = '<div class="tn-big"></div><div class="tn-small"></div><div class="tn-state"></div>';
  let tb = document.createElement('button'); tb.type = 'button'; tb.className = 'tn-themekey';
  tb.addEventListener('click', function () { setTheme(theme === 'warm' ? 'hell' : 'warm', true); });
  ro.appendChild(tb);
  let head = document.createElement('div'); head.className = 'tn-head'; head.appendChild(buildHead());
  tuner.appendChild(dial); tuner.appendChild(ro); tuner.appendChild(head);
  root.appendChild(tuner);
  el.led = led; el.big = ro.firstChild; el.small = ro.children[1]; el.state = ro.children[2]; el.theme = tb; el.head = head;
  needle.a = needle.target; setNeedleAttr();
  paintStatic(); paint();
}

// ---------- Darstellung der Zustände ----------
function paintStatic() {
  if (el.refTxt) el.refTxt.textContent = refHz + ' HZ';
  if (el.theme) {
    el.theme.textContent = t('display.theme.' + theme);
    el.theme.setAttribute('aria-label', t('display.theme.switch') + ': ' + t('display.theme.' + theme));
  }
  Object.keys(pegEls).forEach(function (id) {
    let manual = mode === 'manual';
    pegEls[id].setAttribute('aria-pressed', String(manual && selected === id));
    pegEls[id].setAttribute('aria-disabled', String(!manual));
  });
}

function paint() {
  if (!el.big) return;
  let have = running && last && last.freq != null;
  let c = have && last.cents != null ? last.cents : null;
  let str = last && last.stringId ? stringById(last.stringId) : null;
  // LED und Zonen
  el.led.setAttribute('data-led', c === null ? 'off' : ledOf(c));
  let z = c === null ? null : zoneOf(c);
  Object.keys(el.zl).forEach(function (k) { el.zl[k].setAttribute('class', 'tn-zl' + (z !== null && Number(k) === z ? (z === 0 ? ' tn-ok' : ' tn-hit') : '')); });
  // Nadel
  moveNeedle(c === null ? -MAXA : ang(c));
  el.needle.setAttribute('class', 'tn-needle' + (c === null ? ' tn-idle' : ''));
  // Text
  let big = '–', small = '', state = '', sc = '';
  if (!running) small = t('tuner.idle');
  else if (!have) small = mode === 'manual' && !selected ? t('display.pick') : t('display.strike');
  else {
    big = str ? label(str) : noteName(last.note).charAt(0) || '–';
    small = (last.note ? noteName(last.note) + ' · ' : '') + fmtHz(last.freq);
    small += ' Hz';
    if (c !== null) {
      small += ' · ' + (c > 0 ? '+' : (c < 0 ? MINUS : '')) + Math.abs(Math.round(c)) + ' ' + t('display.cent');
      let a = Math.abs(c);
      if (a <= Z.ok) { state = t('display.ok'); sc = ' tn-ok'; }
      else { state = t(c < 0 ? 'display.low' : 'display.high'); sc = a <= Z.near ? ' tn-mid' : ' tn-bad'; }
    }
  }
  el.big.textContent = big; el.big.className = 'tn-big' + (have ? '' : ' tn-dim');
  el.small.textContent = small; el.state.textContent = state; el.state.className = 'tn-state' + sc;
  // Mechaniken: Zielsaite (Automatik) und Auswahl (Manuell)
  Object.keys(pegEls).forEach(function (id) {
    let cl = 'tn-peg';
    if (mode === 'manual' && selected === id) cl += ' tn-sel';
    else if (mode === 'auto' && have && last.stringId === id) cl += ' tn-target';
    if (mode !== 'manual') cl += ' tn-off';
    pegEls[id].setAttribute('class', cl);
  });
}

// ---------- Thema ----------
function applyTheme() {
  document.body.setAttribute('data-tn', theme);
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', THEME_COLOR[theme]);
}
function setTheme(name, user) {
  if (THEMES.indexOf(name) < 0) return;
  theme = name; applyTheme();
  if (user && onTheme) onTheme(name);
  if (root) { const keep = last; draw(); last = keep; paint(); }
}

// ---------- Demo (nur Entwicklung und Tests: Seite mit ?demo=1) ----------
function demo() {
  const box = document.createElement('div'); box.className = 'tn-demo';
  box.innerHTML = '<label>Cent <output>0</output><input type="range" min="-60" max="60" value="0" step="1"></label>' +
    '<select></select><button type="button">Ton aus</button>';
  const rng = box.querySelector('input'), out = box.querySelector('output'), sel = box.querySelector('select'), off = box.querySelector('button');
  inst.strings.forEach(function (s) { const o = document.createElement('option'); o.value = s.id; o.textContent = s.note; sel.appendChild(o); });
  let on = true;
  function send() {
    out.textContent = rng.value;
    if (!on) { Display.update({ freq: null, cents: null, note: null, stringId: null, level: 0 }); return; }
    const s = stringById(sel.value), c = Number(rng.value);
    Display.update({ freq: s.freq * Math.pow(2, c / 1200), cents: c, note: s.note, stringId: s.id, level: .5 });
  }
  rng.oninput = send; sel.onchange = send;
  off.onclick = function () { on = !on; off.textContent = on ? 'Ton aus' : 'Ton an'; send(); };
  document.body.appendChild(box);
  Display.setRunning(true); send(); setInterval(send, 400);
}
const wantDemo = () => /[?&]demo=1\b/.test(location.search);

// ---------- Schnittstelle ----------
export const Display = {
  // opts: { theme, onTheme(name), onSelect(id) }
  mount: function (e, opts) {
    opts = opts || {};
    root = e; onTheme = opts.onTheme || null; onSelect = opts.onSelect || null;
    theme = THEMES.indexOf(opts.theme) >= 0 ? opts.theme : 'warm';
    applyTheme();
    root.addEventListener('click', function (ev) {
      const g = ev.target.closest && ev.target.closest('.tn-peg');
      if (g && mode === 'manual' && onSelect) onSelect(g.getAttribute('data-id'));
    });
    root.addEventListener('keydown', function (ev) {
      const g = ev.target.closest && ev.target.closest('.tn-peg');
      if (g && mode === 'manual' && (ev.key === 'Enter' || ev.key === ' ') && onSelect) { ev.preventDefault(); onSelect(g.getAttribute('data-id')); }
    });
    draw();
    if (wantDemo() && inst) demo();
  },
  setInstrument: function (i) { const first = !inst; inst = i; draw(); if (first && root && wantDemo()) demo(); },
  setMode: function (m) { mode = m; paintStatic(); paint(); },
  setSelected: function (id) { selected = id; paintStatic(); paint(); },
  setRef: function (hz) { refHz = hz; paintStatic(); },
  update: function (r) {
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    if (r && r.freq != null) { last = r; paint(); return; }
    if (!last) { paint(); return; }
    holdTimer = setTimeout(function () { holdTimer = null; last = null; paint(); }, HOLD_MS);
  },
  setRunning: function (r) {
    running = !!r; document.body.setAttribute('data-running', running ? '1' : '0');
    if (!running) { last = null; if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } }
    paint();
  },
  relabel: function () { const keep = last; draw(); last = keep; paint(); },
  setTheme: function (name) { setTheme(name, false); },
  getTheme: function () { return theme; }
};
