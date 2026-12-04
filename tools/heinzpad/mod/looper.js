/* tools/heinzpad/mod/looper.js – Looper von heinzPAD: takt-genaue Mikrofonaufnahme mit Latenzausgleich und Schleifen-Wiedergabe auf dem Takt-Geber.
 * Ebene 1 (braucht den Kontext der Klangmaschine, importiert ./klang.js). Kein DOM.
 * Prinzip der Aufnahme: Das Mikro läuft ab dem Scharfstellen mit. Zum nächsten Taktanfang (Uhrzeit des Takt-Gebers) wird ein kurzer digitaler Impuls in Kanal 2 desselben Stroms gelegt.
 * Dessen Position im Strom ist der Taktanfang in Abtastwerten; die Spielerin hat zum gehörten Klick gespielt, ihr Signal liegt deshalb um den gemessenen Versatz (ms) später im Strom.
 * Ausschnitt = [Impuls + Versatz, + Länge der Takte]. So bleiben Blockgrößen und Zeitstempel des Geräts ohne Einfluss.
 *   schneiden(mic, dig, rate, latenzMs, dauerS)   rein: Float32Array des Ausschnitts oder null
 *   aufnehmen({ takte, bpm, latenzMs, vorlauf, genau, bei }) -> { abbrechen(), fertig: Promise<{ daten, rate, dauer, takte, bpm }> }; Fehler: 'MIC', 'LEISE', 'TAKT' (Takt-Geber läuft nicht), 'ABBRUCH'
 *   mitschneiden({ takte, bpm, wann, bei }) -> { abbrechen(), fertig: Promise<{ daten, rate, dauer, takte, bpm }> }   RESAMPLE: nimmt den Ausgang der Klangmaschine ab Uhrzeit `wann` für `takte` Takte auf (Impuls-Marke wie bei der Mikrofonaufnahme); Fehler 'TAKT', 'LEISE', 'ABBRUCH'
 *   schleife(buf, { wann, dauer, pegel })          -> { stopp(), pegel(v), start }   Wiedergabe in Schleife über genau `dauer` Sekunden, ab Uhrzeit `wann` */
import * as K from './klang.js';

export function schneiden(mic, dig, rate, latenzMs, dauerS, durchlauf = 0) {   // durchlauf: 0 = erster Durchlauf, 1 = zweiter ... (bei wiederholter Aufnahme)
    let d = -1; for (let i = 0; i < dig.length; i++) if (Math.abs(dig[i]) > 0.1) { d = i; break; }
    if (d < 0) return null;
    const n = Math.round(dauerS * rate), von = d + Math.round(Math.max(0, latenzMs || 0) * rate / 1000) + durchlauf * n;
    if (von >= mic.length) return null;
    const aus = new Float32Array(n); aus.set(mic.subarray(von, Math.min(mic.length, von + n)));   // fehlender Rest bleibt still
    return aus;
}

export async function aufnehmen({ takte = 4, bpm = 120, latenzMs = 0, vorlauf = 0, genau = false, wiederholen = false, bei } = {}) {   // wiederholen: nimmt Durchlauf für Durchlauf auf (wie eine Loop-Maschine), stoppen() behält den letzten fertigen   // vorlauf: Takte Einzählen nach dem nächsten Taktanfang, bevor die Aufnahme zählt
    const ctx = K.kontext(); if (!ctx) throw new Error('TAKT');
    let strom;
    try { strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { throw new Error('MIC'); }
    const bar = 240 / bpm, zyk = wiederholen && genau ? K.schleifenZyklus() : null;
    let tStart;
    if (zyk) { const jetzt = ctx.currentTime + 0.3; tStart = zyk.wann + Math.max(0, Math.ceil((jetzt - zyk.wann) / zyk.uhr - 1e-9)) * zyk.uhr; }   // läuft ein Loop, beginnt die Aufnahme mit seinem nächsten Durchlauf (ohne eigenen Einzähler)
    else {
        if (genau) K.taktNeuWennFrei(ctx.currentTime + 0.3);   // nichts läuft: Takt 1 beginnt genau jetzt, der Einzähler dauert dann genau `vorlauf` Takte (läuft schon ein Muster, wartet er bis zum nächsten Taktanfang)
        const t0 = K.naechsterTaktbeginn(genau ? ctx.currentTime + 0.29 + Math.max(0, vorlauf) * bar : ctx.currentTime + 0.6);
        tStart = t0 === null ? null : genau ? t0 : t0 + Math.max(0, vorlauf) * bar;
    }
    if (tStart === null) { strom.getTracks().forEach((x) => x.stop()); throw new Error('TAKT'); }
    const dauer = takte * 240 / bpm, rate = ctx.sampleRate, ende = tStart + dauer + (latenzMs || 0) / 1000 + 0.25, grenze = Math.max(2, Math.floor(180 / dauer));   // wiederholen: höchstens etwa 3 Minuten, dann endet die Aufnahme mit dem letzten fertigen Durchlauf
    const quelle = ctx.createMediaStreamSource(strom), merger = ctx.createChannelMerger(2), sp = ctx.createScriptProcessor(2048, 2, 1), still = ctx.createGain();
    still.gain.value = 0; quelle.connect(merger, 0, 0); merger.connect(sp); sp.connect(still); still.connect(ctx.destination);
    const mic = [], dig = []; sp.onaudioprocess = (e) => { mic.push(new Float32Array(e.inputBuffer.getChannelData(0))); dig.push(new Float32Array(e.inputBuffer.getChannelData(1))); };
    const o = ctx.createOscillator(), g = ctx.createGain();   // digitaler Taktanfang, nur im Aufnahmestrom (nicht zu den Lautsprechern)
    o.frequency.value = 2000; g.gain.setValueAtTime(0.0001, tStart); g.gain.exponentialRampToValueAtTime(0.95, tStart + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, tStart + 0.04);
    o.connect(g); g.connect(merger, 0, 1); o.start(tStart); o.stop(tStart + 0.05);
    let aus = false, timer = null, neinFn, stopp = false;
    const aufraeumen = () => { clearInterval(timer); sp.onaudioprocess = null; try { quelle.disconnect(); sp.disconnect(); o.disconnect(); g.disconnect(); } catch (e) { /* schon getrennt */ } strom.getTracks().forEach((x) => x.stop()); };
    const fertig = new Promise((ok, nein) => {
        neinFn = nein;
        timer = setInterval(() => {
            const t = ctx.currentTime;
            const fertige = t < ende ? 0 : wiederholen ? Math.min(grenze, Math.floor((t - tStart - (latenzMs || 0) / 1000 - 0.25) / dauer)) : 1, lauf = Math.max(0, Math.floor((t - tStart) / dauer));
            if (bei) bei({ phase: t < tStart ? 'wartet' : 'laeuft', rest: Math.max(0, tStart - t), pos: wiederholen ? Math.max(0, ((t - tStart) / dauer) % 1) : Math.max(0, Math.min(1, (t - tStart) / dauer)), durchlauf: lauf + 1, fertige });
            if (wiederholen ? fertige < 1 || !(stopp || fertige >= grenze) : t < ende) return;
            aufraeumen();
            const flach = (l) => { const n = l.reduce((a, b) => a + b.length, 0), r = new Float32Array(n); let p = 0; l.forEach((b) => { r.set(b, p); p += b.length; }); return r; };
            const daten = schneiden(flach(mic), flach(dig), rate, latenzMs, dauer, wiederholen ? fertige - 1 : 0);
            let spitze = 0; if (daten) for (let i = 0; i < daten.length; i += 16) spitze = Math.max(spitze, Math.abs(daten[i]));
            if (!daten || spitze < 0.01) { nein(new Error('LEISE')); return; }
            ok({ daten, rate, dauer, takte, bpm });
        }, 50);
    });
    return { abbrechen() { if (aus) return; aus = true; aufraeumen(); neinFn(new Error('ABBRUCH')); }, stoppen() { stopp = true; }, fertig, startZeit: tStart, dauer };
}

export function kanten(d, rate, ausMs = 15, einMs = 2) {   // kurzes Ausblenden am Ende, kurzes Einblenden am Anfang (Kosinus), verändert d direkt
    const a = Math.min(d.length >> 1, Math.round(ausMs * rate / 1000)), e = Math.min(d.length >> 1, Math.round(einMs * rate / 1000));
    for (let i = 0; i < a; i++) d[d.length - 1 - i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / a);
    for (let i = 0; i < e; i++) d[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / e);
    return d;
}

export function mitschneiden({ takte = 4, bpm = 120, wann, bei } = {}) {
    const ctx = K.kontext(), ein = K.ausgang(); if (!ctx || !ein || wann === null || wann === undefined) throw new Error('TAKT');
    const dauer = takte * 240 / bpm, rate = ctx.sampleRate, ende = wann + dauer + 0.3;
    const merger = ctx.createChannelMerger(2), sp = ctx.createScriptProcessor(2048, 2, 1), still = ctx.createGain();
    still.gain.value = 0; ein.connect(merger, 0, 0); merger.connect(sp); sp.connect(still); still.connect(ctx.destination);
    const mic = [], dig = []; sp.onaudioprocess = (e) => { mic.push(new Float32Array(e.inputBuffer.getChannelData(0))); dig.push(new Float32Array(e.inputBuffer.getChannelData(1))); };
    const o = ctx.createOscillator(), g = ctx.createGain();   // digitaler Taktanfang nur im Aufnahmestrom
    o.frequency.value = 2000; g.gain.setValueAtTime(0.0001, wann); g.gain.exponentialRampToValueAtTime(0.95, wann + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, wann + 0.04);
    o.connect(g); g.connect(merger, 0, 1); o.start(wann); o.stop(wann + 0.05);
    let aus = false, timer = null, neinFn;
    const aufraeumen = () => { clearInterval(timer); sp.onaudioprocess = null; try { ein.disconnect(merger); merger.disconnect(); sp.disconnect(); o.disconnect(); g.disconnect(); } catch (e) { /* schon getrennt */ } };
    const fertig = new Promise((ok, nein) => {
        neinFn = nein;
        timer = setInterval(() => {
            const t = ctx.currentTime;
            if (bei) bei({ phase: t < wann ? 'wartet' : 'laeuft', rest: Math.max(0, wann - t), pos: Math.max(0, Math.min(1, (t - wann) / dauer)) });
            if (t < ende) return;
            aufraeumen();
            const flach = (l) => { const n = l.reduce((a, b) => a + b.length, 0), r = new Float32Array(n); let p = 0; l.forEach((b) => { r.set(b, p); p += b.length; }); return r; };
            const daten = schneiden(flach(mic), flach(dig), rate, 0, dauer);
            if (daten) kanten(daten, rate);   // Schleifenkanten ausblenden: ein beim Schnitt abgerissener Klang (Hi-Hat) knackt sonst bei jedem Durchlauf
            let spitze = 0; if (daten) for (let i = 0; i < daten.length; i += 16) spitze = Math.max(spitze, Math.abs(daten[i]));
            if (!daten || spitze < 0.005) { nein(new Error('LEISE')); return; }
            ok({ daten, rate, dauer, takte, bpm });
        }, 50);
    });
    return { abbrechen() { if (aus) return; aus = true; aufraeumen(); neinFn(new Error('ABBRUCH')); }, fertig, startZeit: wann, dauer };
}

export function schleife(buf, { wann, dauer, pegel = 1 } = {}) {
    const ctx = K.kontext(), q = ctx.createBufferSource(), g = ctx.createGain();
    q.buffer = buf; q.loop = true; q.loopStart = 0; q.loopEnd = Math.min(buf.duration, dauer || buf.duration);
    g.gain.value = pegel; q.connect(g); g.connect(K.ausgang());
    const t = Math.max(wann || 0, ctx.currentTime + 0.01); q.start(t, 0);
    let laeuft = true;
    return {
        start: t, dauer: q.loopEnd, gain: g,
        stopp() { if (!laeuft) return; laeuft = false; try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.01); q.stop(ctx.currentTime + 0.06); } catch (e) { /* schon beendet */ } },
        pegel(v) { g.gain.value = Math.max(0, Math.min(1.5, v)); },
        laeuft: () => laeuft
    };
}
