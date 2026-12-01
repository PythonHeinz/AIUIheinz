/* tools/heinzpad/pruefstand.js – Web-Audio-Prüfstand für heinzPAD (Phase 0, Strang AIUIheinz-Soundboard; Auftrag docs/agent/AUFTRAG_Soundboard.md, Bericht docs/HEINZPAD_PHASE0.md).
 * Eine Probe-Seite für das Handy (wie tools/models/json-probe.html): sie misst, was auf dem Pixel 9 Pro für ein Pad-Werkzeug zählt, und erzeugt einen Text zum Einfügen in den Strang.
 * Nichts davon geht ins Netz. Der Audiokontext startet erst nach einer Berührung (Autoplay-Regel von Android/Chrome).
 * Gemessen wird: Antipp-Latenz (Schätzung aus Ereigniszeit plus base- und outputLatency), echter Rundlauf Lautsprecher → Mikrofon (AudioWorklet), Stimmen gleichzeitig
 * (renderCapacity, wo es das gibt), Verhalten beim App-Wechsel (Verlauf bleibt in localStorage), Tonhöhe per Abspielgeschwindigkeit, Dekodierzeit, Mikrofon-Berechtigung. */
import { statistik, rund, logHinzu, bericht } from './messung.js';

const LOGKEY = 'heinzpad_pruefstand_log';
const T = {
    en: {
        titel: 'heinzPAD test bench', intro: 'Measures what a pad tool needs on this phone. Nothing leaves the device. Start the audio first, then work through the blocks and copy the report at the end.',
        start: 'Start audio', tipp: '1 Tap latency', tippH: 'Tap the pad 20 times, with different fingers and speed. Shows event delay and an estimate of tap to sound.', tippReset: 'Reset taps',
        rund: '2 Round trip speaker to microphone (optional)', rundH: 'Needs the microphone and the phone speaker (no headphones). Plays 5 clicks and measures until the microphone hears them. Includes output and input latency.', rundGo: 'Measure round trip',
        stimmen: '3 Voices at the same time', stimmenH: 'Starts N looping voices for 4 seconds. Listen for crackle and tell the result below.', stimmenStop: 'Stop all voices',
        hg: '4 App switch and background', hgH: 'Start the tone, switch to another app for a minute, come back, also lock the screen once. The log below shows what Android did; it stays after a page reload.', ton: 'Tone on / off', hgLeer: 'Clear log',
        skala: '5 Scale by playback speed', skalaH: 'Plays one sound over eight steps (major scale). Listen whether the pitch is clean.', skalaGo: 'Play scale',
        dek: '6 Decoding', dekH: 'Time to decode a 5 s sound made in code and your own file (MP3, WAV, OGG, M4A).', dekErzeugt: 'Decode generated WAV', datei: 'Choose file',
        mik: '7 Microphone permission', mikH: 'Asks for the microphone once (as the recording in phase 1 will), then releases it.', mikGo: 'Ask for microphone',
        ber: 'Report', kopieren: 'Copy report', kopiert: 'Copied', nicht: 'Start the audio first.', geraeusch: 'How did it sound?', sauber: 'clean', knackst: 'crackles', aus: 'dropouts',
    },
    de: {
        titel: 'heinzPAD Prüfstand', intro: 'Misst, was ein Pad-Werkzeug auf diesem Handy braucht. Nichts verlässt das Gerät. Zuerst Audio starten, dann die Blöcke durchgehen und am Ende den Bericht kopieren.',
        start: 'Audio starten', tipp: '1 Antipp-Latenz', tippH: 'Das Pad 20-mal antippen, mit verschiedenen Fingern und Tempo. Zeigt Ereignisverzug und eine Schätzung von Tippen bis Klang.', tippReset: 'Tippen zurücksetzen',
        rund: '2 Rundlauf Lautsprecher zu Mikrofon (optional)', rundH: 'Braucht Mikrofon und Handylautsprecher (keine Kopfhörer). Spielt 5 Klicks und misst, bis das Mikrofon sie hört. Enthält Ausgabe- und Eingabelatenz.', rundGo: 'Rundlauf messen',
        stimmen: '3 Stimmen gleichzeitig', stimmenH: 'Startet N Schleifen-Stimmen für 4 Sekunden. Auf Knistern achten und das Ergebnis unten eintragen.', stimmenStop: 'Alle Stimmen stoppen',
        hg: '4 App-Wechsel und Hintergrund', hgH: 'Ton starten, eine Minute in eine andere App wechseln, zurückkehren, einmal auch den Bildschirm sperren. Der Verlauf unten zeigt, was Android getan hat; er bleibt nach einem Neuladen erhalten.', ton: 'Ton an / aus', hgLeer: 'Verlauf leeren',
        skala: '5 Tonleiter über die Abspielgeschwindigkeit', skalaH: 'Spielt einen Klang über acht Stufen (Dur). Hören, ob die Tonhöhe sauber ist.', skalaGo: 'Tonleiter spielen',
        dek: '6 Dekodieren', dekH: 'Zeit zum Dekodieren eines im Code erzeugten 5-Sekunden-Klangs und einer eigenen Datei (MP3, WAV, OGG, M4A).', dekErzeugt: 'Erzeugte WAV dekodieren', datei: 'Datei wählen',
        mik: '7 Mikrofon-Berechtigung', mikH: 'Fragt einmal nach dem Mikrofon (wie später die Aufnahme in Phase 1) und gibt es wieder frei.', mikGo: 'Mikrofon anfragen',
        ber: 'Bericht', kopieren: 'Bericht kopieren', kopiert: 'Kopiert', nicht: 'Zuerst Audio starten.', geraeusch: 'Wie klang es?', sauber: 'sauber', knackst: 'knackst', aus: 'Aussetzer',
    },
};
let lang = 'en';
try { const s = JSON.parse(localStorage.getItem('heinz_settings') || '{}'); if (s && s.lang === 'de') lang = 'de'; } catch (e) { /* Standard Englisch */ }
const t = (k) => T[lang][k];
const $ = (id) => document.getElementById(id);

const daten = { geraet: navigator.userAgent, kontext: null, tipp: { ereignis: [], gesamt: [] }, rundlauf: [], stimmen: [], dekodiert: [], hintergrund: [], mikrofon: '' };
let ctx = null, workletOk = false, klickPuffer = null, tonKnoten = null, stimmenKnoten = [];

// ---- Verlauf (überlebt Neuladen und das Beenden der Seite durch Android) ----
const jetzt = () => new Date().toTimeString().slice(0, 8);
function logLaden() { try { const l = JSON.parse(localStorage.getItem(LOGKEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function logSchreiben(art, detail) {
    daten.hintergrund = logHinzu(daten.hintergrund, { zeit: jetzt(), art, detail: detail || '' }, 60);
    try { localStorage.setItem(LOGKEY, JSON.stringify(daten.hintergrund)); } catch (e) { /* voll oder gesperrt: der Verlauf gilt dann nur bis zum Neuladen */ }
    anzeigen();
}

// ---- Audiokontext ----
async function kontext() {
    if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC({ latencyHint: 'interactive' });
        ctx.addEventListener('statechange', () => logSchreiben('Kontext', ctx.state));
        try { await ctx.audioWorklet.addModule('loopback-worklet.js'); workletOk = true; } catch (e) { workletOk = false; }
        logSchreiben('Kontext erzeugt', `${ctx.state}, ${ctx.sampleRate} Hz`);
    }
    if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) { /* ohne Berührung bleibt er suspended; der Verlauf zeigt es */ } }
    return ctx;
}

function klick(c, wann, pegel = 0.8) {
    if (!klickPuffer || klickPuffer.sampleRate !== c.sampleRate) {
        klickPuffer = c.createBuffer(1, Math.round(c.sampleRate * 0.03), c.sampleRate);
        const d = klickPuffer.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length / 6));
    }
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = klickPuffer; g.gain.value = pegel; s.connect(g); g.connect(c.destination); s.start(wann);
}

// ---- 1 Antippen ----
let ersterTipp = true;
async function tippen(ev) {
    const verzug = performance.now() - ev.timeStamp;   // Zeit vom Berühren bis der Handler läuft
    const neu = !ctx;
    const c = await kontext();
    klick(c, c.currentTime);
    if (neu || ersterTipp) { ersterTipp = false; anzeigen(); return; }   // der erste Tipp erzeugt den Kontext und zählt nicht
    const ausgabe = (c.baseLatency || 0) + (c.outputLatency || 0);
    daten.tipp.ereignis.push(rund(verzug, 2));
    daten.tipp.gesamt.push(rund(verzug + ausgabe * 1000, 2));
    anzeigen();
}

// ---- 2 Rundlauf ----
async function rundlauf() {
    const aus = $('rund-aus');
    if (!ctx) { aus.textContent = t('nicht'); return; }
    if (!workletOk) { aus.textContent = 'AudioWorklet fehlt / not available'; return; }
    let strom = null;
    try {
        strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        const quelle = ctx.createMediaStreamSource(strom);
        const w = new AudioWorkletNode(ctx, 'heinzpad-schwelle', { processorOptions: { schwelle: 0.2 } });
        const stumm = ctx.createGain(); stumm.gain.value = 0;
        quelle.connect(w); w.connect(stumm); stumm.connect(ctx.destination);   // ohne Weg zum Ausgang verarbeitet Chrome den Knoten nicht
        for (let i = 0; i < 5; i++) {
            aus.textContent = `${i + 1} / 5 …`;
            const antwort = new Promise((ok) => { const tm = setTimeout(() => ok(null), 1500); w.port.onmessage = (e) => { clearTimeout(tm); ok(e.data); }; });
            w.port.postMessage('scharf');
            const t0 = ctx.currentTime + 0.2;
            klick(ctx, t0, 1);
            const m = await antwort;
            if (m && m.zeit >= t0) daten.rundlauf.push(rund((m.zeit - t0) * 1000, 1));
            await new Promise((r) => setTimeout(r, 700));
        }
        w.disconnect(); quelle.disconnect();
        if (!daten.rundlauf.length) aus.textContent = lang === 'de' ? 'Nichts gehört (Lautstärke, Kopfhörer?)' : 'Nothing heard (volume, headphones?)';
    } catch (e) {
        aus.textContent = (e && e.name) + ': ' + (e && e.message);
    } finally {
        if (strom) strom.getTracks().forEach((s) => s.stop());
        anzeigen();
    }
}

// ---- 3 Stimmen ----
function stimmenStop() { stimmenKnoten.forEach((k) => { try { k.stop(); } catch (e) { /* schon gestoppt */ } k.disconnect(); }); stimmenKnoten = []; }
async function stimmen(n) {
    const aus = $('stimmen-aus');
    if (!ctx) { aus.textContent = t('nicht'); return; }
    stimmenStop();
    const c = ctx, t0 = performance.now();
    $('gehoert').value = '';   // das Hörurteil gilt immer für die letzte Probe
    const puffer = c.createBuffer(1, c.sampleRate, c.sampleRate), d = puffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.sin(2 * Math.PI * 220 * i / c.sampleRate);
    const master = c.createGain(); master.gain.value = 0.3 / Math.sqrt(n); master.connect(c.destination);
    for (let i = 0; i < n; i++) {
        const s = c.createBufferSource(); s.buffer = puffer; s.loop = true; s.playbackRate.value = 0.5 + (i % 12) / 12; s.connect(master); s.start(); stimmenKnoten.push(s);
    }
    const startMs = rund(performance.now() - t0, 1);
    const eintrag = { anzahl: n, startMs, renderCapacity: false, spitzenlast: null, aussetzer: null, gehoert: null };
    const rc = c.renderCapacity;
    if (rc && rc.start) {
        eintrag.renderCapacity = true; eintrag.spitzenlast = 0; eintrag.aussetzer = 0;
        rc.addEventListener('update', (e) => { eintrag.spitzenlast = rund(Math.max(eintrag.spitzenlast, e.peakLoad || 0), 2); eintrag.aussetzer = rund(Math.max(eintrag.aussetzer, e.underrunRatio || 0), 3); });
        rc.start({ updateInterval: 0.25 });
    }
    daten.stimmen.push(eintrag);
    aus.textContent = `${n} …`;
    await new Promise((r) => setTimeout(r, 4000));
    if (rc && rc.stop) rc.stop();
    stimmenStop(); master.disconnect();
    aus.textContent = `${n}: ${eintrag.renderCapacity ? `Last ${eintrag.spitzenlast}, Aussetzer ${eintrag.aussetzer}` : '–'}, Start ${startMs} ms`;
    anzeigen();
}

// ---- 4 Hintergrund ----
function tonUmschalten() {
    if (!ctx) { $('hg-aus').textContent = t('nicht'); return; }
    if (tonKnoten) { tonKnoten.stop(); tonKnoten.disconnect(); tonKnoten = null; logSchreiben('Ton', 'aus'); return; }
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 220; g.gain.value = 0.05; o.connect(g); g.connect(ctx.destination); o.start(); tonKnoten = o;
    logSchreiben('Ton', 'an');
}

// ---- 5 Tonleiter ----
function tonleiter() {
    if (!ctx) { $('skala').textContent = t('nicht'); return; }
    const c = ctx, n = Math.round(c.sampleRate * 0.5), p = c.createBuffer(1, n, c.sampleRate), d = p.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.sin(2 * Math.PI * 261.63 * i / c.sampleRate) * Math.exp(-i / (n / 4));
    [0, 2, 4, 5, 7, 9, 11, 12].forEach((halbton, i) => {
        const s = c.createBufferSource(); s.buffer = p; s.playbackRate.value = Math.pow(2, halbton / 12);
        const g = c.createGain(); g.gain.value = 0.4; s.connect(g); g.connect(c.destination); s.start(c.currentTime + 0.05 + i * 0.4);
    });
}

// ---- 6 Dekodieren ----
function wavBytes(sek, hz = 44100) {
    const n = sek * hz, buf = new ArrayBuffer(44 + n * 4), v = new DataView(buf);
    const s = (o, x) => { for (let i = 0; i < x.length; i++) v.setUint8(o + i, x.charCodeAt(i)); };
    s(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
    v.setUint32(24, hz, true); v.setUint32(28, hz * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { const x = Math.round(Math.sin(2 * Math.PI * 330 * i / hz) * 12000); v.setInt16(44 + i * 4, x, true); v.setInt16(46 + i * 4, x, true); }
    return buf;
}
async function dekodieren(name, bytes) {
    const aus = $('dek-aus');
    if (!ctx) { aus.textContent = t('nicht'); return; }
    const t0 = performance.now();
    try {
        const b = await ctx.decodeAudioData(bytes);
        daten.dekodiert.push({ name, ms: rund(performance.now() - t0, 1), sekunden: rund(b.duration, 1), kanaele: b.numberOfChannels });
    } catch (e) { aus.textContent = `${name}: ${e && e.name}`; }
    anzeigen();
}

// ---- 7 Mikrofon ----
async function mikrofon() {
    let vorher = '?';
    try { vorher = (await navigator.permissions.query({ name: 'microphone' })).state; } catch (e) { /* nicht überall verfügbar */ }
    const t0 = performance.now();
    try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true });
        s.getTracks().forEach((x) => x.stop());
        daten.mikrofon = `vorher ${vorher}, erteilt nach ${rund(performance.now() - t0, 0)} ms`;
    } catch (e) { daten.mikrofon = `vorher ${vorher}, ${e && e.name}`; }
    anzeigen();
}

// ---- Anzeige ----
function anzeigen() {
    if (ctx) {
        daten.kontext = { sampleRate: ctx.sampleRate, baseLatency: rund(ctx.baseLatency, 4), outputLatency: rund(ctx.outputLatency, 4), state: ctx.state, renderCapacity: !!ctx.renderCapacity, worklet: workletOk };
        $('info').textContent = JSON.stringify(daten.kontext, null, 1);
    }
    const s1 = statistik(daten.tipp.ereignis), s2 = statistik(daten.tipp.gesamt);
    $('tipp-aus').textContent = s1 ? `n=${s1.n}\nEvent: ${s1.median} / p95 ${s1.p95} / max ${s1.max} ms\nEvent + Ausgabe: ${s2.median} / p95 ${s2.p95} / max ${s2.max} ms` : '–';
    const sr = statistik(daten.rundlauf);
    if (sr) $('rund-aus').textContent = `n=${sr.n}: ${sr.median} ms (min ${sr.min}, max ${sr.max})`;
    $('dek-aus').textContent = daten.dekodiert.map((x) => `${x.name}: ${x.ms} ms, ${x.sekunden} s, ${x.kanaele} ch`).join('\n') || '–';
    $('hg-aus').textContent = daten.hintergrund.map((e) => `${e.zeit} ${e.art}${e.detail ? ' – ' + e.detail : ''}`).join('\n') || '–';
    $('mik-aus').textContent = daten.mikrofon || '–';
    $('ber-aus').textContent = bericht(Object.assign({}, daten, { tipp: { ereignis: s1, gesamt: s2 }, rundlauf: sr }));   // der Bericht erwartet fertige Statistiken, keine Rohlisten
}

function texte() {
    const map = { 't-titel': 'titel', 't-intro': 'intro', start: 'start', 't-tipp': 'tipp', 't-tipp-h': 'tippH', 'tipp-reset': 'tippReset', 't-rund': 'rund', 't-rund-h': 'rundH', 'rund-go': 'rundGo',
        't-stimmen': 'stimmen', 't-stimmen-h': 'stimmenH', 'stimmen-stop': 'stimmenStop', 't-hg': 'hg', 't-hg-h': 'hgH', ton: 'ton', 'hg-leer': 'hgLeer', 't-skala': 'skala', 't-skala-h': 'skalaH',
        skala: 'skalaGo', 't-dek': 'dek', 't-dek-h': 'dekH', 'dek-erzeugt': 'dekErzeugt', 't-mik': 'mik', 't-mik-h': 'mikH', mik: 'mikGo', 't-ber': 'ber', 'ber-kopieren': 'kopieren' };
    Object.keys(map).forEach((id) => { $(id).textContent = t(map[id]); });
    document.documentElement.lang = lang;
}

function verdrahten() {
    $('start').addEventListener('click', async () => { await kontext(); anzeigen(); });
    $('pad').addEventListener('pointerdown', (e) => { e.preventDefault(); tippen(e); });
    $('tipp-reset').addEventListener('click', () => { daten.tipp = { ereignis: [], gesamt: [] }; anzeigen(); });
    $('rund-go').addEventListener('click', rundlauf);
    document.querySelectorAll('[data-stimmen]').forEach((b) => b.addEventListener('click', () => stimmen(parseInt(b.dataset.stimmen, 10))));
    $('stimmen-stop').addEventListener('click', stimmenStop);
    $('gehoert').addEventListener('change', (e) => { const l = daten.stimmen[daten.stimmen.length - 1]; if (l) { l.gehoert = e.target.value || null; anzeigen(); } });
    $('ton').addEventListener('click', tonUmschalten);
    $('hg-leer').addEventListener('click', () => { daten.hintergrund = []; try { localStorage.removeItem(LOGKEY); } catch (e) { /* egal */ } anzeigen(); });
    $('skala').addEventListener('click', tonleiter);
    $('dek-erzeugt').addEventListener('click', () => dekodieren('WAV 5 s erzeugt', wavBytes(5)));
    $('dek-datei').addEventListener('change', async (e) => { const f = e.target.files && e.target.files[0]; if (f) await dekodieren(f.name, await f.arrayBuffer()); });
    $('mik').addEventListener('click', mikrofon);
    $('ber-kopieren').addEventListener('click', async () => {
        const txt = $('ber-aus').textContent;
        try { await navigator.clipboard.writeText(txt); $('ber-kopieren').textContent = t('kopiert'); setTimeout(() => { $('ber-kopieren').textContent = t('kopieren'); }, 1500); }
        catch (e) { const r = document.createRange(); r.selectNodeContents($('ber-aus')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }   // Rückfall: Text markieren, von Hand kopieren
    });
    document.addEventListener('visibilitychange', () => logSchreiben('Sichtbarkeit', document.visibilityState + (ctx ? ', Kontext ' + ctx.state : '')));
    window.addEventListener('pagehide', () => logSchreiben('pagehide'));
    window.addEventListener('pageshow', (e) => logSchreiben('pageshow', e.persisted ? 'aus dem Zwischenspeicher' : ''));
    document.addEventListener('freeze', () => logSchreiben('freeze'));
    document.addEventListener('resume', () => logSchreiben('resume'));
}

texte();
daten.hintergrund = logLaden();
{ const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0]; logSchreiben('Seite geladen', nav ? nav.type : ''); }
verdrahten();
anzeigen();
window.__heinzpadReady = true;
