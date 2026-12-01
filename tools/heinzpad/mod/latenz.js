/* tools/heinzpad/mod/latenz.js – misst den Versatz zwischen Ausgabe und Aufnahme (Ebene 1, braucht den Audio-Kontext der Klangmaschine).
 * Prinzip: Ein Klick läuft über den Lautsprecher und wird zugleich digital in Kanal 2 desselben Aufnahmestroms gelegt; das Mikro liegt in Kanal 1.
 * Der Abstand der beiden Klick-Anfänge in Abtastwerten ist genau die Strecke Ausgabe, Luft und Eingabe, unabhängig von Blockgrößen und Zeitstempeln.
 * Dieser Wert (ms) ist die Zeit, um die eine Aufnahme gegenüber dem gehörten Takt zu spät liegt; die Aufnahme wird später um ihn nach vorn geschoben. */

/** Reine Auswertung: `mic` und `dig` (Float32Array), Klickzeiten `klicks` in Abtastwerten von `dig`; liefert { ms, n, streuung } oder null. */
export function auswerten(mic, dig, rate, klicks, fensterMs) {
    const fenster = Math.round((fensterMs || 400) * rate / 1000), werte = [];
    let rauschen = 0, nr = 0; const bis = Math.max(1, Math.min(mic.length, klicks[0] - 1));
    for (let i = 0; i < bis; i++) { rauschen += mic[i] * mic[i]; nr++; }
    const schwelle = Math.max(0.02, 6 * Math.sqrt(rauschen / Math.max(1, nr)));
    klicks.forEach((k) => {
        let d = -1, m = -1;
        for (let i = Math.max(0, k - Math.round(rate * 0.02)); i < Math.min(dig.length, k + fenster); i++) if (Math.abs(dig[i]) > 0.1) { d = i; break; }
        if (d < 0) return;
        for (let i = d; i < Math.min(mic.length, d + fenster); i++) if (Math.abs(mic[i]) > schwelle) { m = i; break; }
        if (m < 0) return;
        werte.push((m - d) * 1000 / rate);
    });
    if (werte.length < 2) return null;
    werte.sort((a, b) => a - b);
    const med = werte[Math.floor(werte.length / 2)], streu = werte[werte.length - 1] - werte[0];
    return { ms: Math.round(med), n: werte.length, streuung: Math.round(streu) };
}

/** Misst im Gerät: 4 Klicks über den Lautsprecher. Wirft 'MIC' ohne Mikrofon, 'LEISE' wenn das Mikro die Klicks nicht hört. */
export async function messen(ctx) {
    let strom;
    try { strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { throw new Error('MIC'); }
    const rate = ctx.sampleRate, quelle = ctx.createMediaStreamSource(strom), merger = ctx.createChannelMerger(2), sp = ctx.createScriptProcessor(1024, 2, 1), still = ctx.createGain();
    still.gain.value = 0; quelle.connect(merger, 0, 0); merger.connect(sp); sp.connect(still); still.connect(ctx.destination);
    const mic = [], dig = []; sp.onaudioprocess = (e) => { mic.push(new Float32Array(e.inputBuffer.getChannelData(0))); dig.push(new Float32Array(e.inputBuffer.getChannelData(1))); };
    const start = ctx.currentTime + 0.6, klickZeiten = [0, 0.6, 1.2, 1.8].map((x) => start + x);
    klickZeiten.forEach((t) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 2000; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.95, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
        o.connect(g); g.connect(ctx.destination); g.connect(merger, 0, 1); o.start(t); o.stop(t + 0.05);
    });
    const t0 = ctx.currentTime;
    await new Promise((ok) => setTimeout(ok, 3300));
    sp.onaudioprocess = null; try { quelle.disconnect(); sp.disconnect(); } catch (e) { /* schon getrennt */ }
    strom.getTracks().forEach((x) => x.stop());
    const flach = (l) => { const n = l.reduce((a, b) => a + b.length, 0), o = new Float32Array(n); let p = 0; l.forEach((b) => { o.set(b, p); p += b.length; }); return o; };
    const M = flach(mic), D = flach(dig);
    // Erster digitaler Klick im Strom suchen, die weiteren liegen 0,6 s danach
    let d0 = -1; for (let i = 0; i < D.length; i++) if (Math.abs(D[i]) > 0.1) { d0 = i; break; }
    if (d0 < 0) throw new Error('LEISE');
    const klicks = [0, 1, 2, 3].map((i) => d0 + Math.round(i * 0.6 * rate));
    const r = auswerten(M, D, rate, klicks, 500);
    if (!r) throw new Error('LEISE');
    r.basis = ctx.baseLatency || 0; r.ausgabe = ctx.outputLatency || 0; void t0;
    return r;
}
