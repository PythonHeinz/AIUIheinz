/* tools/heinzpad/mod/klang.js – Klangmaschine von heinzPAD: Web-Audio-Kontext, Puffer, Stimmen der Pads, Takt-Einrasten, Stopp für alles.
 * ES module, Ebene 1 (importiert ./set.js). Kein DOM; die Oberfläche hört über `beiZustand`.
 * Messwerte vom Pixel 9 Pro (HP0, 01.12.2026): Antippen bis Klang etwa 46 ms (Schätzung), bis 32 Stimmen sauber, Ton läuft im Hintergrund und bei gesperrtem Bildschirm weiter
 * (Beschluss: so bleibt es; deshalb gibt es `stoppAlles`). Der Kontext wird bei der ersten Berührung erzeugt und bleibt offen (sonst springt die Latenz wieder hoch).
 *   starten()                       -> Promise<AudioContext>   nur aus einer Berührung heraus aufrufen
 *   dekodieren(arrayBuffer)         -> Promise<AudioBuffer>
 *   puffer(id, holen)               -> Promise<AudioBuffer|null>   Zwischenspeicher je Klang-ID; `holen(id)` liefert { blob } oder null
 *   vergiss(id), gepuffert(id), merke(id, buf)   Zwischenspeicher: Puffer entfernen, synchron lesen, von außen setzen
 *   druecken(nr, pad, buf, opt)     Pad antippen:   einmal → spielt; halten → spielt bis loslassen; schleife → spielt in Schleife bis erneut gedrückt; ein-aus → Wechsel
 *   loslassen(nr)                   nur für Modus „halten“
 *   vorhoeren(buf, pad)             spielt mit den Einstellungen des Pads ohne Takt-Einrasten, Nummer -1
 *   laeuft(nr), anzahl(), stoppAlles(), stoppPad(nr)
 *   beiZustand(fn)                  fn(nr, läuft) bei Start und Ende einer Stimme
 *   setzeTakt({ bpm, quant })       Takt-Einrasten: neue Stimmen starten auf dem nächsten Schlag, Raster beginnt bei der ersten laufenden Stimme */
import { plan, naechsterSchlag } from './set.js';

let ctx = null, master = null, bpm = 120, quant = false, anker = null;
const stimmen = new Map(), cache = new Map(), hoerer = [];

const meld = (nr, an) => hoerer.forEach((f) => { try { f(nr, an); } catch (e) { /* ein fehlerhafter Hörer stört die Klangmaschine nicht */ } });
export const beiZustand = (fn) => { hoerer.push(fn); };
export const setzeTakt = (o) => { bpm = o.bpm || 120; quant = o.quant === true; };
export const kontext = () => ctx;

export async function starten() {
    if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC({ latencyHint: 'interactive' });
        master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
    }
    if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) { /* ohne Berührung bleibt er schlafen */ } }
    return ctx;
}

export function dekodieren(ab) { if (!ctx) throw new Error('Kontext fehlt'); return ctx.decodeAudioData(ab); }

export async function puffer(id, holen) {
    if (cache.has(id)) return cache.get(id);
    const r = await holen(id);
    if (!r || !r.blob) return null;
    const buf = await dekodieren(await r.blob.arrayBuffer());
    cache.set(id, buf);
    return buf;
}
export const vergiss = (id) => { cache.delete(id); };
export const gepuffert = (id) => cache.get(id) || null;   // synchron, für das Antippen ohne Wartezeit
export const merke = (id, buf) => { cache.set(id, buf); };

export const laeuft = (nr) => stimmen.has(nr);
export const anzahl = () => stimmen.size;

function beende(nr, mitFade) {
    const s = stimmen.get(nr);
    if (!s) return;
    const t = ctx.currentTime, f = mitFade === false ? 0.01 : Math.max(0.015, s.fadeOut);
    try { s.gain.gain.cancelScheduledValues(t); s.gain.gain.setValueAtTime(s.gain.gain.value, t); s.gain.gain.linearRampToValueAtTime(0, t + f); s.quelle.stop(t + f + 0.005); } catch (e) { /* schon beendet */ }
}
export const stoppPad = (nr) => beende(nr, true);
export function stoppAlles() { Array.from(stimmen.keys()).forEach((nr) => beende(nr, false)); }

function abspielen(nr, pad, buf, opt) {
    const p = plan(pad, buf.duration, bpm), t0 = ctx.currentTime, schleife = pad.modus === 'schleife';
    let wann = t0 + 0.005;
    if (opt && opt.einrasten && quant) {
        if (anker === null) anker = t0;
        wann = Math.max(wann, naechsterSchlag(t0 + 0.005, anker, bpm));
    }
    if (stimmen.has(nr)) beende(nr, false);
    const q = ctx.createBufferSource(), g = ctx.createGain();
    q.buffer = buf; q.playbackRate.value = p.rate; q.connect(g); g.connect(master);
    if (schleife) { q.loop = true; q.loopStart = p.start; q.loopEnd = p.ende; }
    g.gain.setValueAtTime(p.fadeIn > 0 ? 0 : pad.vol, wann);
    if (p.fadeIn > 0) g.gain.linearRampToValueAtTime(pad.vol, wann + p.fadeIn);
    const st = { quelle: q, gain: g, fadeOut: p.fadeOut || 0.02, art: pad.modus };
    if (schleife) q.start(wann, p.start); else {
        q.start(wann, p.start); q.stop(wann + p.uhr + 0.002);   // Ende auf der Uhr statt über den Dauer-Parameter (dessen Zeitbezug bei geänderter Tonhöhe uneinheitlich gelesen wird)
        if (p.fadeOut > 0) { g.gain.setValueAtTime(pad.vol, Math.max(wann + p.fadeIn, wann + p.uhr - p.fadeOut)); g.gain.linearRampToValueAtTime(0, wann + p.uhr); }
    }
    q.onended = () => { if (stimmen.get(nr) === st) { stimmen.delete(nr); if (!stimmen.size) anker = null; meld(nr, false); } try { g.disconnect(); } catch (e) { /* weg */ } };
    stimmen.set(nr, st); meld(nr, true);
}

export function druecken(nr, pad, buf, opt) {
    if (!ctx || !buf) return;
    if (pad.modus === 'ein-aus' || pad.modus === 'schleife') {
        if (stimmen.has(nr)) { beende(nr, true); return; }   // erneut gedrückt: aus (mit Fade-out)
    }
    abspielen(nr, pad, buf, Object.assign({ einrasten: true }, opt));
}
export function loslassen(nr) { const s = stimmen.get(nr); if (s && s.art === 'halten') beende(nr, true); }
export function vorhoeren(buf, pad) { if (ctx && buf) abspielen(-1, Object.assign({}, pad, { modus: pad.modus === 'schleife' ? 'einmal' : pad.modus }), buf, { einrasten: false }); }
