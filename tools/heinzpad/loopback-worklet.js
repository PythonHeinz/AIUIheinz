/* tools/heinzpad/loopback-worklet.js – AudioWorklet des Prüfstands (Rundlauf-Messung): meldet den ersten Block, dessen Pegel die Schwelle überschreitet.
 * Läuft im Audio-Thread; Nachricht: { zeit: currentTime in Sekunden beim Start des Blocks, pegel }. Kein ES-Import möglich oder nötig. */
class Schwelle extends AudioWorkletProcessor {
    constructor(opts) { super(); this.schwelle = (opts.processorOptions && opts.processorOptions.schwelle) || 0.2; this.scharf = false; this.fertig = false; this.port.onmessage = (e) => { if (e.data === 'scharf') { this.scharf = true; this.fertig = false; } }; }
    process(eingaben) {
        const k = eingaben[0] && eingaben[0][0];
        if (!k || !this.scharf || this.fertig) return true;
        let m = 0;
        for (let i = 0; i < k.length; i++) { const a = Math.abs(k[i]); if (a > m) m = a; }
        if (m >= this.schwelle) { this.fertig = true; this.port.postMessage({ zeit: currentTime, pegel: m }); }
        return true;
    }
}
registerProcessor('heinzpad-schwelle', Schwelle);
