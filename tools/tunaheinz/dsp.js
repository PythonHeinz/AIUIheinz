/* tools/tunaheinz/dsp.js – Rechenteil der Tonerkennung (YIN, Pegel, Cent, Detector). Kein Browser, keine Importe: unter Node testbar
   (tests/tunaheinz/test_dsp.mjs). Übernommen aus Gitarren Heinz lib/audio.js (Strang Audio), Rechnung unverändert; Verfahren und Parameter: docs/TUNAHEINZ.md.
   Keine externen Bibliotheken, kein Netz. */

// ---------- Konstanten (Änderungen nur mit Entwickler abstimmen, siehe docs/AUDIO.md) ----------
export const P = {
  frame: 4096,          // Fensterlänge in Samples (ca. 85 ms bei 48 kHz)
  hopMs: 40,            // Abstand der Auswertungen → ca. 25 Messungen/s
  yinThreshold: 0.15,   // YIN: absolute Schwelle der normierten Differenzfunktion
  gateDb: -50,          // Mindestpegel (RMS, dBFS); darunter: kein Ton
  onsetSkip: 3,         // Auswertungen nach Öffnen des Gates, die verworfen werden (Anschlag)
  medianLen: 5,         // Median über die letzten n Messungen gegen Springen
  medianMin: 3,         // mindestens so viele gültige Werte im Median, sonst kein Ton
  manualSpan: 2,        // Suchbereich manuell: ± Halbtöne um die Zielsaite
  autoSpan: 3           // Suchbereich Automatik: Halbtöne unter tiefster / über höchster Saite
};
// Nadelzonen in Cent (Betrag): 0 bis ZONES.ok, -/+ bis ZONES.near, darüber --/++
export const ZONES = { ok: 5, near: 20 };

export function zone(cents) {
  if (cents === null || cents === undefined || !isFinite(cents)) return null;
  var a = Math.abs(cents);
  if (a <= ZONES.ok) return '0';
  var s = cents < 0 ? '-' : '+';
  return a <= ZONES.near ? s : s + s;
}

// ---------- Rechenteil ----------
export function rms(buf) {
  var s = 0, n = buf.length;
  for (var i = 0; i < n; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / n);
}
function toDb(x) { return x > 1e-9 ? 20 * Math.log10(x) : -180; }
export function cents(f, ref) { return 1200 * Math.log(f / ref) / Math.LN2; }

export function median(a) {
  var b = a.slice().sort(function (x, y) { return x - y; }), m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
}

// YIN (de Cheveigné/Kawahara 2002): Differenzfunktion, kumulierte Mittelwertnormierung,
// erste Senke unter der Schwelle, parabolische Interpolation. Liefert { freq, clarity } oder null.
export function yin(buf, fs, fmin, fmax, thr) {
  var N = buf.length, W = N >> 1;
  var tauMax = Math.min(Math.floor(fs / fmin), W - 2);
  var tauMin = Math.max(2, Math.floor(fs / fmax));
  if (tauMax <= tauMin + 2) return null;
  var c = new Float32Array(tauMax + 2), tau, j, d, x, run = 0;
  c[0] = 1;
  for (tau = 1; tau <= tauMax + 1; tau++) {
    d = 0;
    for (j = 0; j < W; j++) { x = buf[j] - buf[j + tau]; d += x * x; }
    run += d;
    c[tau] = run > 0 ? d * tau / run : 1;
  }
  var best = -1;
  for (tau = tauMin; tau < tauMax; tau++) {
    if (c[tau] < thr) {
      while (tau + 1 < tauMax && c[tau + 1] < c[tau]) tau++;
      best = tau; break;
    }
  }
  if (best < 0) return null;
  var x0 = c[best - 1], x1 = c[best], x2 = c[best + 1], den = x0 - 2 * x1 + x2;
  var shift = den !== 0 ? 0.5 * (x0 - x2) / den : 0;
  if (!isFinite(shift) || Math.abs(shift) > 1) shift = 0;
  return { freq: fs / (best + shift), clarity: 1 - x1 };
}

// Detector: nimmt Fenster (Float32Array, Länge P.frame) entgegen und liefert `reading`-Objekte.
export function Detector(opts) {
  opts = opts || {};
  this.fs = opts.fs || 48000;
  this.p = {};
  for (var k in P) this.p[k] = opts[k] !== undefined ? opts[k] : P[k];
  this.cfg = null;
  this.reset();
}
Detector.prototype.reset = function () { this.hist = []; this.loud = 0; };
Detector.prototype.configure = function (cfg) { this.cfg = cfg || null; this.reset(); };

Detector.prototype.range = function () {
  var p = this.p, cfg = this.cfg, ss = cfg && cfg.strings || [];
  var dt = cfg && cfg.detect || {};   // Suchbereiche je Instrument (instruments/<id>.json › detect), sonst Vorgaben P
  var mSpan = dt.manualSpan > 0 ? dt.manualSpan : p.manualSpan, aSpan = dt.autoSpan > 0 ? dt.autoSpan : p.autoSpan;
  if (!ss.length) return { fmin: 60, fmax: 500, target: null };
  var target = null, i;
  if (cfg.mode === 'manual' && cfg.targetId) {
    for (i = 0; i < ss.length; i++) if (ss[i].id === cfg.targetId) target = ss[i];
  }
  if (target) {
    return { fmin: target.freq * Math.pow(2, -mSpan / 12), fmax: target.freq * Math.pow(2, mSpan / 12), target: target };
  }
  var lo = Infinity, hi = 0;
  ss.forEach(function (s) { lo = Math.min(lo, s.freq); hi = Math.max(hi, s.freq); });
  return { fmin: lo * Math.pow(2, -aSpan / 12), fmax: hi * Math.pow(2, aSpan / 12), target: null };
};

Detector.prototype.process = function (buf) {
  var p = this.p, level = rms(buf), db = toDb(level);
  var lv = Math.max(0, Math.min(1, (db + 60) / 50));
  var raw = null;
  if (db >= p.gateDb) this.loud++; else this.loud = 0;
  var rg = this.range();
  if (this.loud > p.onsetSkip) {
    var r = yin(buf, this.fs, rg.fmin, rg.fmax, p.yinThreshold);
    if (r) raw = r.freq;
  }
  this.hist.push(raw);
  if (this.hist.length > p.medianLen) this.hist.shift();
  var valid = this.hist.filter(function (v) { return v !== null; });
  var out = { freq: null, cents: null, note: null, stringId: null, level: lv };
  if (valid.length < p.medianMin) return out;
  var f = median(valid), ss = this.cfg && this.cfg.strings || [], target = rg.target;
  out.freq = f;
  if (!target && this.cfg && this.cfg.mode !== 'manual') {   // Automatik: nächste Saite (Abstand in Cent)
    var bd = Infinity;
    ss.forEach(function (s) { var d = Math.abs(cents(f, s.freq)); if (d < bd) { bd = d; target = s; } });
  }
  if (target) { out.stringId = target.id; out.note = target.note; out.cents = cents(f, target.freq); }
  return out;
};
