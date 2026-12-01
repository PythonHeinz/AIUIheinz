/* tools/heinzpad/mod/band.js – Portastudio-Bandspuren: lineare Aufnahme (Int16, RAM-sparend) und Wiedergabe ab dem Songanfang. Ebene 1 (importiert ./klang.js), kein DOM.
 * Aufnahme: wie im Looper ein digitaler Impuls (Kanal 2) zur Uhrzeit des Songanfangs; Ausschnitt = [Impuls + Versatz, Impuls + Dauer + Versatz]. Die Dauer ist offen (bis Stopp oder Höchstlänge).
 * Wiedergabe: Spuren werden erst beim Start dekodiert und beim Stopp wieder freigegeben (Arbeitsspeicher). */
import * as K from './klang.js';

/** Wellenform: `n` Maxima (0..100) aus Int16 oder Float32 (Float32: Werte −1..1). */
export function spitzen(daten, n) {
    const aus = new Array(n).fill(0), len = daten.length; if (!len) return aus;
    const f = daten instanceof Int16Array ? 1 / 32768 : 1, per = len / n;
    for (let k = 0; k < n; k++) {
        let m = 0; const a = Math.floor(k * per), e = Math.min(len, Math.max(a + 1, Math.floor((k + 1) * per))), schritt = Math.max(1, Math.floor((e - a) / 64));
        for (let i = a; i < e; i += schritt) { const v = Math.abs(daten[i]) * f; if (v > m) m = v; }
        aus[k] = Math.min(100, Math.round(Math.sqrt(m) * 100));
    }
    return aus;
}

/** Schneidet die Aufnahme: `imp` Index des Impulses, `ende` Index (exklusiv) – beides bereits um den Versatz verschoben. Gibt ein Int16Array zurück. */
export function zuschneiden(bloecke, impuls, latenzSamples, dauerSamples) {
    const von = impuls + Math.max(0, latenzSamples), bis = von + Math.max(0, dauerSamples), aus = new Int16Array(Math.max(0, dauerSamples));
    let pos = 0;
    for (const b of bloecke) {
        const a = pos, e = pos + b.length; pos = e;
        if (e <= von) continue; if (a >= bis) break;
        const s0 = Math.max(a, von), s1 = Math.min(e, bis); aus.set(b.subarray(s0 - a, s1 - a), s0 - von);
    }
    return aus;
}

/** Mikrofon öffnen (vor dem Songstart, damit ein Berechtigungsdialog die Uhrzeit nicht verpasst). */
export async function mikro() {
    try { return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { throw new Error('MIC'); }
}
/** Offene Aufnahme ab Uhrzeit `zeit` (Songanfang) vom geöffneten `strom`. `bei({ sek })` etwa alle 50 ms. stopp() beendet; fertig → { daten: Int16Array, rate, dauer } oder Fehler 'LEISE' | 'KURZ' | 'TAKT' | 'ABBRUCH'. */
export function aufnehmen({ strom, zeit, latenzMs = 0, maxSek = 480, bei } = {}) {
    const ctx = K.kontext(); if (!ctx || !strom || !(zeit > ctx.currentTime + 0.02)) { if (strom) strom.getTracks().forEach((x) => x.stop()); throw new Error('TAKT'); }
    const rate = ctx.sampleRate, lat = Math.round(Math.max(0, latenzMs) * rate / 1000);
    const quelle = ctx.createMediaStreamSource(strom), merger = ctx.createChannelMerger(2), sp = ctx.createScriptProcessor(4096, 2, 1), still = ctx.createGain();
    still.gain.value = 0; quelle.connect(merger, 0, 0); merger.connect(sp); sp.connect(still); still.connect(ctx.destination);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 2000; g.gain.setValueAtTime(0.0001, zeit); g.gain.exponentialRampToValueAtTime(0.95, zeit + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, zeit + 0.04);
    o.connect(g); g.connect(merger, 0, 1); o.start(zeit); o.stop(zeit + 0.05);
    const bloecke = []; let gesamt = 0, impuls = -1, stoppT = null, fertigFn, nein, aus = false, timer = null;
    sp.onaudioprocess = (e) => {
        const m = e.inputBuffer.getChannelData(0), d = e.inputBuffer.getChannelData(1), i16 = new Int16Array(m.length);
        if (impuls < 0) for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > 0.1) { impuls = gesamt + i; break; }
        for (let i = 0; i < m.length; i++) { const x = m[i] < -1 ? -1 : m[i] > 1 ? 1 : m[i]; i16[i] = x < 0 ? x * 32768 : x * 32767; }
        bloecke.push(i16); gesamt += m.length;
    };
    const aufraeumen = () => { clearInterval(timer); sp.onaudioprocess = null; try { quelle.disconnect(); sp.disconnect(); o.disconnect(); g.disconnect(); } catch (e) { /* schon getrennt */ } strom.getTracks().forEach((x) => x.stop()); };
    const fertig = new Promise((ok, fehl) => {
        nein = fehl;
        timer = setInterval(() => {
            const t = ctx.currentTime, sek = Math.max(0, t - zeit);
            if (bei) bei({ sek: stoppT === null ? sek : Math.max(0, stoppT - zeit) });
            if (stoppT === null && sek >= maxSek) stoppT = zeit + maxSek;
            if (stoppT === null) return;
            const dauerS = Math.max(0, Math.round((stoppT - zeit) * rate)), ende = impuls + lat + dauerS;
            if (impuls < 0 && t < zeit + 1) return;                                   // Impuls noch nicht gesehen
            if (impuls >= 0 && gesamt < ende + 2048) return;                           // Der Strom hinkt um den Versatz hinterher
            aufraeumen();
            if (impuls < 0 || dauerS < rate * 0.2) { fehl(new Error(dauerS < rate * 0.2 ? 'KURZ' : 'TAKT')); return; }
            const daten = zuschneiden(bloecke, impuls, lat, dauerS);
            let sp2 = 0; for (let i = 0; i < daten.length; i += 32) { const v = Math.abs(daten[i]); if (v > sp2) sp2 = v; }
            if (sp2 < 330) { fehl(new Error('LEISE')); return; }                       // unter 0,01 Vollaussteuerung
            ok({ daten, rate, dauer: daten.length / rate });
        }, 50);
    });
    return {
        stopp() { if (stoppT === null && !aus) stoppT = Math.max(zeit, ctx.currentTime); },
        abbrechen() { if (aus) return; aus = true; aufraeumen(); nein(new Error('ABBRUCH')); },
        fertig
    };
}

let quellen = [], gains = [], puffer = new Map();
/** Dekodiert die genannten Klänge (Ids → AudioBuffer); `holen(id)` liefert den Datensatz { blob } der Ablage. Nur belegte Blöcke, nie die ganze Bibliothek. */
export async function laden(ids, holen) {
    const ctx = K.kontext(); puffer = new Map();
    for (const id of new Set(ids)) { const r = await holen(id); if (!r || !r.blob) continue; puffer.set(id, await ctx.decodeAudioData(await r.blob.arrayBuffer())); }
    return puffer;
}
/** Startet alle Audio-Blöcke des Rasters passend zur Uhrzeit `zeit` (= Takt `startTakt`); `ohne`: Spurindex, der gerade aufgenommen wird (bleibt stumm). Blöcke, die schon laufen müssten, starten mitten im Clip. */
export function abspielen(arr, clips, bpm, startTakt, zeit, ohne) {
    const ctx = K.kontext(); stopp(false); const takt = 240 / bpm;
    arr.spuren.forEach((sp, i) => {
        if (i === ohne) return;
        let g = null;
        sp.bloecke.forEach((b) => {
            const buf = b.klang && puffer.get(b.klang); if (!buf) return;
            const an = zeit + (b.ab - startTakt) * takt, versatz = Math.max(0, zeit - an); if (versatz >= buf.duration) return;
            if (!g) { g = ctx.createGain(); g.connect(K.ausgang()); gains[i] = g; }
            const q = ctx.createBufferSource(); q.buffer = buf; q.connect(g); q.start(Math.max(zeit, an, ctx.currentTime + 0.01), versatz); quellen.push(q);
        });
    });
    mischen(arr);
}
/** Pegel, Stumm und Solo der Audio-Spuren anwenden (auch während der Wiedergabe). */
export function mischen(arr) {
    const solo = arr.spuren.some((sp) => sp.solo);
    gains.forEach((g, i) => { if (!g || !arr.spuren[i]) return; const sp = arr.spuren[i]; g.gain.value = !sp.stumm && (!solo || sp.solo) ? sp.vol : 0; });
}
export function stopp(freigeben = true) {
    quellen.forEach((q) => { try { q.stop(); } catch (e) { /* schon beendet */ } try { q.disconnect(); } catch (e) { /* weg */ } });
    gains.forEach((g) => { try { g.disconnect(); } catch (e) { /* weg */ } });
    quellen = []; gains = []; if (freigeben) puffer = new Map();
}
export const geladen = () => puffer.size;
