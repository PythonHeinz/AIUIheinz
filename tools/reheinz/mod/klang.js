/* tools/reheinz/mod/klang.js – Klangmaschine von ReHeinz: AudioContext, Spurpegel, Stimmen starten, Stopp für alles.
 * ES module, Ebene 1 (importiert ./muster.js und ./drums.js). Kein DOM. Der Kontext entsteht erst bei der ersten Berührung (`starten()` synchron im
 * Handler aufrufen) und bleibt dann offen.
 *   starten()                  -> AudioContext | null (null: Browser ohne Web Audio); setzt einen schlafenden Kontext fort
 *   kontext(), zustand()       -> der Kontext (oder null) und 'aus' | 'suspended' | 'running' | 'closed'
 *   beiZustand(fn)             -> fn(zustand) bei jeder Änderung
 *   setzePegel(spur, vol, an)  -> Spurpegel 0..100 und hörbar ja/nein (Stumm/Solo), wirkt sofort und ohne Knacken
 *   spiele(spur, t, vel, kit)  -> startet eine Stimme zur Audiozeit t; eine geschlossene Hat würgt die offene ab
 *   stoppAlles()               -> blendet alles Laufende und schon Vorgeplante in Millisekunden aus (neue Spurbusse für den nächsten Lauf)
 *   protokoll                  -> die letzten 256 gestarteten Stimmen { spur, t, vel, kit } (für Tests) */
import { SPUREN } from './muster.js';
import { spiele as drum, abwuergen } from './drums.js';

let ctx = null, master = null, lauf = null, bus = {}, offeneHat = null;
const pegel = {}, hoerer = [];
export const protokoll = [];
SPUREN.forEach((n) => { pegel[n] = { vol: 80, an: true }; });

const gain = (p) => (p.an ? Math.pow(Math.max(0, Math.min(100, p.vol)) / 100, 1.5) : 0);
function neuerLauf() {
    lauf = ctx.createGain();
    lauf.connect(master);
    bus = {};
    SPUREN.forEach((n) => { const g = ctx.createGain(); g.gain.value = gain(pegel[n]); g.connect(lauf); bus[n] = g; });
}
const melden = () => hoerer.forEach((f) => { try { f(zustand()); } catch (e) { /* ein fehlerhafter Hörer stört den Klang nicht */ } });
export const beiZustand = (fn) => { hoerer.push(fn); };
export const kontext = () => ctx;
export const zustand = () => (ctx ? ctx.state : 'aus');

export function starten() {
    if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC({ latencyHint: 'interactive' });
        const komp = ctx.createDynamicsCompressor();
        komp.threshold.value = -8; komp.knee.value = 12; komp.ratio.value = 4; komp.attack.value = 0.003; komp.release.value = 0.12;
        master = ctx.createGain(); master.gain.value = 0.8;
        master.connect(komp); komp.connect(ctx.destination);
        neuerLauf();
        ctx.onstatechange = melden;
    }
    if (ctx.state !== 'running') ctx.resume().then(melden, () => {});
    melden();
    return ctx;
}

export function setzePegel(spur, vol, an) {
    if (!pegel[spur]) return;
    pegel[spur] = { vol, an: an !== false };
    if (ctx && bus[spur]) bus[spur].gain.setTargetAtTime(gain(pegel[spur]), ctx.currentTime, 0.01);
}

export function spiele(spur, t, vel, kit) {
    if (!ctx || !bus[spur]) return;
    const h = drum(ctx, bus[spur], kit, spur, t, vel);
    if (spur === 'hato') offeneHat = h;
    else if (spur === 'hatc') abwuergen(ctx, offeneHat, t);
    protokoll.push({ spur, t, vel, kit });
    if (protokoll.length > 256) protokoll.shift();
}

export function stoppAlles() {
    if (!ctx) return;
    const alt = lauf, jetzt = ctx.currentTime;
    alt.gain.cancelScheduledValues(jetzt);
    alt.gain.setTargetAtTime(0, jetzt, 0.006);
    setTimeout(() => { try { alt.disconnect(); } catch (e) { /* schon getrennt */ } }, 400);
    offeneHat = null;
    neuerLauf();
}
