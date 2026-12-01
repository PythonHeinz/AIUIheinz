/* tools/reheinz/mod/takt.js – Zeitgeber und Lookahead-Scheduler von ReHeinz.
 * ES module, Ebene 1 (importiert ./muster.js). Kein DOM, kein eigener Klang: `spiele(schritt, zeit)` und `kontext()` kommen von außen.
 * Verfahren (AUFTRAG_ReHeinz Anmerkung 2 und 3): Ein Zeitgeber (Web Worker, sonst `setInterval`) ruft alle 25 ms `tick`; `tick` plant alle Schritte,
 * die in den nächsten 100 ms (Vorlauf) liegen, mit der Audiozeit. Die Oberfläche liest nur `aktuell(jetzt)`, sie zeichnet nicht im Takt des Zeitgebers.
 *   neuerTakt({ kontext, muster, spiele, timer? }) -> { start(), stopp(), laeuft(), aktuell(jetzt), art(), setzeTimer(art) }
 *   TAKT_MS = 25, VORLAUF_S = 0.1 (einstellbar mit `opt.takt` und `opt.vorlauf`)
 *   neuerTimer(art) -> { start(fn, ms), stopp(), art } ; art: 'auto' (Worker, sonst Hauptthread) | 'worker' | 'haupt' */
import { schrittSekunden, SCHRITTE } from './muster.js';

export const TAKT_MS = 25;
export const VORLAUF_S = 0.1;

export function neuerTimer(art = 'auto') {
    let w = null, id = null, fn = null, wirklich = 'haupt';
    const wirdWorker = art !== 'haupt' && typeof Worker === 'function';
    return {
        get art() { return wirklich; },
        start(f, ms) {
            fn = f;
            if (wirdWorker) {
                try {
                    w = new Worker(new URL('./tick-worker.js', import.meta.url));
                    w.onmessage = () => { if (fn) fn(); };
                    w.onerror = () => { w = null; wirklich = 'haupt'; id = setInterval(() => fn && fn(), ms); };   // Worker nicht ladbar: Hauptthread
                    w.postMessage({ cmd: 'start', ms });
                    wirklich = 'worker';
                    return;
                } catch (e) { w = null; }
            }
            wirklich = 'haupt';
            id = setInterval(() => fn && fn(), ms);
        },
        stopp() {
            fn = null;
            if (w) { try { w.postMessage({ cmd: 'stop' }); w.terminate(); } catch (e) { /* schon beendet */ } w = null; }
            if (id) { clearInterval(id); id = null; }
        }
    };
}

export function neuerTakt(opt) {
    const takt = opt.takt || TAKT_MS, vorlauf = opt.vorlauf || VORLAUF_S;
    let timerArt = opt.timerArt || 'auto', timer = null, an = false, naechste = 0, schritt = 0;
    let fenster = [];   // geplante Schritte { schritt, zeit } für die Anzeige
    function tick() {
        if (!an) return;
        const ctx = opt.kontext();
        if (!ctx) return;
        while (naechste < ctx.currentTime + vorlauf) {
            const m = opt.muster();
            opt.spiele(schritt, naechste);
            fenster.push({ schritt, zeit: naechste });
            naechste += schrittSekunden(m.bpm);
            schritt = (schritt + 1) % SCHRITTE;
        }
    }
    return {
        start() {
            const ctx = opt.kontext();
            if (!ctx || an) return false;
            an = true; schritt = 0; fenster = []; naechste = ctx.currentTime + 0.06;
            timer = neuerTimer(timerArt);
            timer.start(tick, takt);
            tick();
            return true;
        },
        stopp() {
            an = false; fenster = [];
            if (timer) { timer.stopp(); timer = null; }
        },
        laeuft: () => an,
        art: () => (timer ? timer.art : timerArt),
        setzeTimer(a) { timerArt = a; },
        /** Welcher Schritt klingt zum Zeitpunkt `jetzt` (Audiozeit)? -1, wenn keiner geplant ist oder noch keiner begonnen hat. */
        aktuell(jetzt) {
            let r = -1, n = 0;
            while (n < fenster.length && fenster[n].zeit <= jetzt) { r = fenster[n].schritt; n++; }
            if (n > 1) fenster = fenster.slice(n - 1);   // nur den laufenden Schritt und die kommenden behalten
            return r;
        }
    };
}
