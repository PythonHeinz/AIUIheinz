/* tools/reheinz/mod/drums.js – Drum-Synthese von ReHeinz: reine Web-Audio-Kurven, keine Klangdateien, kein Netz.
 * ES module, Ebene 0 (importiert nichts). Zwei Kits im Stil klassischer Drumcomputer („808-Stil“, „909-Stil“); die Gerätenamen sind Marken
 * und dienen hier nur als Stilbezeichnung (AUFTRAG_ReHeinz Anmerkung 4).
 *   spiele(ctx, ziel, kit, spur, t, vel) -> für hato: der Gain-Knoten der offenen Hat (damit die geschlossene sie abwürgen kann), sonst null
 *   abwuergen(ctx, gainKnoten, t)        -> schneidet eine offene Hat bei t kurz aus
 *   SPUR_DAUER                           -> Länge je Spur in Sekunden (für Tests und das Aufräumen)
 * `t` ist die Zeit im AudioContext, `vel` 0..1. Jede Stimme legt ihre Knoten an und lässt sie nach `stop` vom Browser einsammeln. */
const rauschen = new WeakMap();
function rauschPuffer(ctx) {
    let b = rauschen.get(ctx);
    if (!b) {
        b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = b.getChannelData(0);
        let z = 22222;   // fester Startwert: gleiche Hits klingen gleich (kein Math.random im Klang)
        for (let i = 0; i < d.length; i++) { z = (z * 1664525 + 1013904223) >>> 0; d[i] = z / 2147483648 - 1; }
        rauschen.set(ctx, b);
    }
    return b;
}
const hue = (g, t, spitze, dauer) => {   // schnelle Anstiegs-/Abfallhüllkurve
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, spitze), t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
};
function osz(ctx, ziel, typ, f0, f1, fzeit, t, spitze, dauer) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = typ; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + fzeit);
    hue(g, t, spitze, dauer);
    o.connect(g); g.connect(ziel); o.start(t); o.stop(t + dauer + 0.02);
    return g;
}
function rausch(ctx, ziel, filterTyp, f, q, t, spitze, dauer) {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = rauschPuffer(ctx); fl.type = filterTyp; fl.frequency.value = f; fl.Q.value = q;
    hue(g, t, spitze, dauer);
    s.connect(fl); fl.connect(g); g.connect(ziel); s.start(t); s.stop(t + dauer + 0.02);
    return g;
}
const METALL = [205.3, 304.4, 369.6, 522.7, 540, 800];   // sechs Rechtecke, klassische Hat-Mischung
function hat(ctx, ziel, kit, t, vel, dauer) {
    const g = ctx.createGain(), hp = ctx.createBiquadFilter(), bp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = kit === '909' ? 8000 : 7000;
    bp.type = 'bandpass'; bp.frequency.value = 10000; bp.Q.value = 0.8;
    hue(g, t, vel * (kit === '909' ? 0.5 : 0.35), dauer);
    if (kit === '909') {
        const s = ctx.createBufferSource(); s.buffer = rauschPuffer(ctx); s.connect(hp); s.start(t); s.stop(t + dauer + 0.02);
    } else {
        METALL.forEach((f) => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(hp); o.start(t); o.stop(t + dauer + 0.02); });
    }
    hp.connect(bp); bp.connect(g); g.connect(ziel);
    return g;
}
const STIMMEN = {
    kick(ctx, ziel, kit, t, v) {
        if (kit === '909') {
            osz(ctx, ziel, 'sine', 230, 52, 0.045, t, v * 1.0, 0.38);
            rausch(ctx, ziel, 'highpass', 3000, 0.7, t, v * 0.25, 0.012);   // Anschlag
        } else {
            osz(ctx, ziel, 'sine', 150, 45, 0.11, t, v * 1.0, 0.7);
        }
    },
    snare(ctx, ziel, kit, t, v) {
        if (kit === '909') {
            osz(ctx, ziel, 'triangle', 185, 160, 0.05, t, v * 0.5, 0.12);
            rausch(ctx, ziel, 'bandpass', 3200, 0.6, t, v * 0.9, 0.2);
        } else {
            osz(ctx, ziel, 'triangle', 180, 150, 0.06, t, v * 0.5, 0.14);
            osz(ctx, ziel, 'triangle', 330, 300, 0.06, t, v * 0.3, 0.1);
            rausch(ctx, ziel, 'highpass', 1800, 0.7, t, v * 0.6, 0.22);
        }
    },
    hatc(ctx, ziel, kit, t, v) { hat(ctx, ziel, kit, t, v, kit === '909' ? 0.045 : 0.06); },
    hato(ctx, ziel, kit, t, v) { return hat(ctx, ziel, kit, t, v, kit === '909' ? 0.32 : 0.4); },
    clap(ctx, ziel, kit, t, v) {
        const f = kit === '909' ? 1500 : 1100;
        [0, 0.011, 0.022].forEach((d) => rausch(ctx, ziel, 'bandpass', f, 1.2, t + d, v * 0.6, 0.012));
        rausch(ctx, ziel, 'bandpass', f, 1.0, t + 0.033, v * 0.7, kit === '909' ? 0.2 : 0.16);
    },
    rim(ctx, ziel, kit, t, v) {
        if (kit === '909') {
            osz(ctx, ziel, 'square', 480, 480, 0, t, v * 0.35, 0.03);
            rausch(ctx, ziel, 'highpass', 4000, 0.7, t, v * 0.3, 0.02);
        } else {
            osz(ctx, ziel, 'sine', 1667, 1667, 0, t, v * 0.4, 0.035);
            osz(ctx, ziel, 'sine', 455, 455, 0, t, v * 0.5, 0.045);
        }
    }
};
export const SPUR_DAUER = { kick: 0.72, snare: 0.24, hatc: 0.08, hato: 0.42, clap: 0.25, rim: 0.06 };

export function spiele(ctx, ziel, kit, spur, t, vel) {
    const f = STIMMEN[spur];
    if (!f) return null;
    return f(ctx, ziel, kit === '909' ? '909' : '808', t, Math.min(1, Math.max(0, vel))) || null;
}
export function abwuergen(ctx, knoten, t) {
    if (!knoten) return;
    try { knoten.gain.cancelScheduledValues(t); knoten.gain.setValueAtTime(knoten.gain.value, t); knoten.gain.exponentialRampToValueAtTime(0.0001, t + 0.015); } catch (e) { /* Knoten ist schon fertig */ }
}
