/* tools/heinzpad/mod/synth.js – eingebauter Drum- und Bass-Synthesizer (Web Audio, offline, kostenlos, sofort). Rendert fertige Klänge mit OfflineAudioContext;
 * die Oberfläche legt sie als normale Klänge der Bibliothek auf Tasten. Ebene 0 (braucht nur OfflineAudioContext, kein DOM).
 *   KIT_STILE, BASS_TYPEN                         Auswahllisten { id, en, de }
 *   drumKit(stilId)  -> Promise<[{ name, farbe, daten: Float32Array, rate }]>      8 Klänge: Kick, Snare, Hat, Open, Clap, Tom, Stick, Crash
 *   bassBank(typId, wurzel) -> Promise<[{ name, farbe, daten, rate }]>              12 Töne ab MIDI-Note `wurzel` (36 = C2)
 *   notenName(midi)                                                                   z. B. 'C#2'
 * Namen folgen den Erkennungsregeln des Sequencers (Kick, Snare, Hat), damit „Beat füllen“ sofort passt. */
const RATE = 44100;
export const KIT_STILE = [{ id: '808', en: '808 Hip-Hop', de: '808 Hip-Hop' }, { id: 'tight', en: 'Tight Pop', de: 'Tight Pop' }, { id: 'rock', en: 'Acoustic-style Rock', de: 'Akustik-Rock' }];
export const BASS_TYPEN = [{ id: 'sub', en: 'Sub bass', de: 'Sub-Bass' }, { id: 'pluck', en: 'Finger pluck bass', de: 'Finger-Bass (gezupft)' }, { id: 'saw', en: 'Analog synth bass', de: 'Analog-Synth-Bass' }];
const NOTEN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const notenName = (m) => NOTEN[m % 12] + (Math.floor(m / 12) - 1);
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

async function rendern(dauer, bauen) {
    const OC = typeof OfflineAudioContext !== 'undefined' ? OfflineAudioContext : window.webkitOfflineAudioContext;
    const c = new OC(1, Math.ceil(dauer * RATE), RATE); bauen(c); const buf = await c.startRendering();
    const d = new Float32Array(buf.getChannelData(0)); let m = 0; for (let i = 0; i < d.length; i += 4) m = Math.max(m, Math.abs(d[i]));
    if (m > 0) { const g = 0.89 / m; for (let i = 0; i < d.length; i++) d[i] *= g; }   // auf gleichen Pegel bringen
    const f = Math.min(d.length, 200); for (let i = 0; i < f; i++) d[d.length - 1 - i] *= i / f;   // kurzes Ausblenden gegen Knacken
    return d;
}
function rauschen(c, dauer) { const b = c.createBuffer(1, Math.ceil(dauer * RATE), RATE), d = b.getChannelData(0); let s = 12345; for (let i = 0; i < d.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = (s / 4294967296) * 2 - 1; } const q = c.createBufferSource(); q.buffer = b; return q; }
function huell(c, g, t0, spitze, decay) { g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(spitze, t0 + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay); }
function filt(c, typ, f, q) { const x = c.createBiquadFilter(); x.type = typ; x.frequency.value = f; if (q) x.Q.value = q; return x; }

const STIL = {
    '808': { kick: { von: 140, bis: 42, sweep: 0.09, decay: 0.75, klick: 0.2 }, snare: { ton: 190, rausch: 2200, decay: 0.2, mix: 0.55 }, hat: 0.04, open: 0.3, tom: [120, 70, 0.45] },
    'tight': { kick: { von: 180, bis: 52, sweep: 0.05, decay: 0.28, klick: 0.5 }, snare: { ton: 220, rausch: 3000, decay: 0.13, mix: 0.7 }, hat: 0.03, open: 0.22, tom: [170, 105, 0.25] },
    'rock': { kick: { von: 120, bis: 58, sweep: 0.04, decay: 0.32, klick: 0.35 }, snare: { ton: 200, rausch: 1700, decay: 0.26, mix: 0.8 }, hat: 0.05, open: 0.4, tom: [150, 90, 0.35] }
};

export async function drumKit(id) {
    const s = STIL[id] || STIL['808'], aus = [], neu = async (name, farbe, dauer, bauen) => aus.push({ name, farbe, daten: await rendern(dauer, bauen), rate: RATE });
    await neu('Kick', 0, s.kick.decay + 0.1, (c) => {
        const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(s.kick.von, 0); o.frequency.exponentialRampToValueAtTime(s.kick.bis, s.kick.sweep); huell(c, g, 0, 1, s.kick.decay); o.connect(g); g.connect(c.destination); o.start(0); o.stop(s.kick.decay + 0.1);
        const k = rauschen(c, 0.01), kg = c.createGain(); kg.gain.value = s.kick.klick * 0.6; k.connect(filt(c, 'highpass', 1500)).connect(kg); kg.connect(c.destination); k.start(0);
    });
    await neu('Snare', 0, s.snare.decay + 0.1, (c) => {
        const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(s.snare.ton * 1.4, 0); o.frequency.exponentialRampToValueAtTime(s.snare.ton, 0.04); huell(c, g, 0, 1 - s.snare.mix * 0.6, s.snare.decay * 0.6); o.connect(g); g.connect(c.destination); o.start(0); o.stop(s.snare.decay + 0.1);
        const n = rauschen(c, s.snare.decay + 0.1), ng = c.createGain(); huell(c, ng, 0, s.snare.mix, s.snare.decay); n.connect(filt(c, 'bandpass', s.snare.rausch, 0.7)).connect(ng); ng.connect(c.destination); n.start(0);
    });
    const hat = (dauer) => (c) => { const n = rauschen(c, dauer + 0.05), g = c.createGain(); huell(c, g, 0, 1, dauer); n.connect(filt(c, 'highpass', 7000)).connect(filt(c, 'bandpass', 10000, 0.6)).connect(g); g.connect(c.destination); n.start(0); };
    await neu('Hat', 0, s.hat + 0.05, hat(s.hat)); await neu('Open', 0, s.open + 0.05, hat(s.open));
    await neu('Clap', 0, 0.35, (c) => {
        [0, 0.011, 0.022].forEach((t0) => { const n = rauschen(c, 0.05), g = c.createGain(); huell(c, g, t0, 0.8, t0 + 0.02); n.connect(filt(c, 'bandpass', 1300, 1.2)).connect(g); g.connect(c.destination); n.start(t0); });
        const n = rauschen(c, 0.3), g = c.createGain(); huell(c, g, 0.03, 0.7, 0.28); n.connect(filt(c, 'bandpass', 1100, 1)).connect(g); g.connect(c.destination); n.start(0.03);
    });
    await neu('Tom', 0, s.tom[2] + 0.1, (c) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(s.tom[0], 0); o.frequency.exponentialRampToValueAtTime(s.tom[1], 0.15); huell(c, g, 0, 1, s.tom[2]); o.connect(g); g.connect(c.destination); o.start(0); o.stop(s.tom[2] + 0.1); });
    await neu('Stick', 0, 0.1, (c) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 820; huell(c, g, 0, 0.9, 0.04); o.connect(g); g.connect(c.destination); o.start(0); o.stop(0.1);
        const n = rauschen(c, 0.05), ng = c.createGain(); huell(c, ng, 0, 0.5, 0.03); n.connect(filt(c, 'highpass', 2500)).connect(ng); ng.connect(c.destination); n.start(0); });
    await neu('Crash', 0, 1.6, (c) => { const n = rauschen(c, 1.7), g = c.createGain(); huell(c, g, 0, 1, 1.5); n.connect(filt(c, 'highpass', 5500)).connect(g); g.connect(c.destination); n.start(0); });
    return aus;
}

function bassTon(typ, f, c) {
    const dauer = 1.3, aus = c.createGain(); aus.connect(c.destination);
    if (typ === 'sub') {
        const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain(); o.frequency.value = f; o2.frequency.value = f * 2; g2.gain.value = 0.18;
        huell(c, g, 0, 1, dauer - 0.2); o.connect(g); o2.connect(g2); g2.connect(g); g.connect(aus); o.start(0); o2.start(0); o.stop(dauer); o2.stop(dauer);
    } else if (typ === 'pluck') {
        const o = c.createOscillator(), o2 = c.createOscillator(), fl = filt(c, 'lowpass', 1800, 1), g = c.createGain(), sg = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f; sg.gain.value = 0.7;
        fl.frequency.setValueAtTime(Math.min(4500, f * 28), 0); fl.frequency.exponentialRampToValueAtTime(Math.max(180, f * 2.2), 0.25); huell(c, g, 0, 0.9, dauer - 0.2);
        o.connect(fl); fl.connect(g); o2.connect(sg); sg.connect(g); g.connect(aus); o.start(0); o2.start(0); o.stop(dauer); o2.stop(dauer);
    } else {
        const a = c.createOscillator(), b = c.createOscillator(), fl = filt(c, 'lowpass', 900, 4), g = c.createGain(); a.type = 'sawtooth'; b.type = 'square'; a.frequency.value = f; b.frequency.value = f * 1.004;
        fl.frequency.setValueAtTime(Math.min(3500, f * 24), 0); fl.frequency.exponentialRampToValueAtTime(Math.max(220, f * 4), 0.3);
        g.gain.setValueAtTime(0.0001, 0); g.gain.linearRampToValueAtTime(0.9, 0.006); g.gain.setValueAtTime(0.9, 0.7); g.gain.exponentialRampToValueAtTime(0.0001, dauer - 0.05);
        a.connect(fl); b.connect(fl); fl.connect(g); g.connect(aus); a.start(0); b.start(0); a.stop(dauer); b.stop(dauer);
    }
}
export async function bassBank(typ, wurzel) {
    const w = Number.isFinite(wurzel) ? wurzel : 36, aus = [];
    for (let i = 0; i < 12; i++) aus.push({ name: notenName(w + i), farbe: 1, daten: await rendern(1.3, (c) => bassTon(typ, hz(w + i), c)), rate: RATE, midi: w + i });
    return aus;
}
