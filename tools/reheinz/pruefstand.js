/* tools/reheinz/pruefstand.js – Prüfstand von ReHeinz (Stufe 0): zwei Fragen, die nur das Gerät beantwortet.
 * 1. Zeitgeber: läuft der Takt im Web Worker gleichmäßiger als im Hauptthread (ruhig und unter Last)?  (AUFTRAG_ReHeinz Anmerkung 2)
 * 2. Export: welche Formate kodiert der Browser selbst (MediaRecorder, WebCodecs), wie groß werden sie, lassen sie sich wieder dekodieren?  (Beschluss 4)
 * Ergebnisse kommen als Text zum Kopieren; Messwerte vom Handy trägt der Strang in docs/agent/AUFTRAG_ReHeinz.md ein.
 * ES module; nutzt den echten Zeitgeber (mod/takt.js) und die echte Synthese (mod/drums.js). Keine Anfrage nach außen. */
import { Heinz, $ } from './ui/base.js';
import { neuerTimer } from './mod/takt.js';
import { spiele } from './mod/drums.js';

const D = {
    en: { sub: 'test bench', hilfe: 'Two measurements for the phone. Clock: 4 runs of 5 s (main thread and worker, quiet and under load). Codecs: renders 8 s of drums, records it in real time per format (about 8 s each) and decodes the file again. Then copy the report and paste it in the ReHeinz chat.', takt: 'Measure clock', kodek: 'Test codecs', kopie: 'Copy report', laeuft: 'running …', kopiert: 'Copied.' },
    de: { sub: 'Prüfstand', hilfe: 'Zwei Messungen für das Handy. Takt: 4 Läufe zu je 5 s (Hauptthread und Worker, ruhig und unter Last). Kodierer: rendert 8 s Drums, nimmt sie je Format in Echtzeit auf (etwa 8 s je Format) und dekodiert die Datei wieder. Danach den Bericht kopieren und im ReHeinz-Chat einfügen.', takt: 'Takt messen', kodek: 'Kodierer testen', kopie: 'Bericht kopieren', laeuft: 'läuft …', kopiert: 'Kopiert.' }
};
const t = (k) => Heinz.t(D, k);
const zeilen = [];
const log = (s) => { zeilen.push(s); $('ps-bericht').textContent = zeilen.join('\n'); };
const rund = (x, n = 2) => (Number.isFinite(x) ? Math.round(x * 10 ** n) / 10 ** n : null);

export function statistik(a) {
    const z = a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y);
    if (!z.length) return null;
    const p = (q) => z[Math.min(z.length - 1, Math.ceil(q * z.length) - 1)];
    return { n: z.length, median: rund(p(0.5)), p95: rund(p(0.95)), max: rund(z[z.length - 1]), ueber50: z.filter((x) => x > 50).length };
}

/** Misst die Abstände zwischen den Ticks des Zeitgebers (Sollwert 25 ms). `last`: der Hauptthread arbeitet nebenher (je 20 ms etwa 12 ms Rechnen). */
export function messeTakt(art, ms, last) {
    return new Promise((fertig) => {
        const timer = neuerTimer(art), abst = []; let vor = null, stop = false;
        const arbeit = () => { if (stop) return; const bis = performance.now() + 12; while (performance.now() < bis) { /* Last */ } setTimeout(arbeit, 8); };
        if (last) arbeit();
        timer.start(() => { const j = performance.now(); if (vor !== null) abst.push(j - vor); vor = j; }, 25);
        setTimeout(() => { stop = true; const wirklich = timer.art; timer.stopp(); fertig({ art: wirklich, last, ...statistik(abst) }); }, ms);
    });
}

async function renderDrums(sekunden) {
    const sr = 48000, c = new OfflineAudioContext(2, sr * sekunden, sr), g = c.createGain(); g.connect(c.destination);
    const bps = 2;   // 120 BPM
    for (let i = 0; i < sekunden * bps * 2; i++) {   // Achtel
        const tt = 0.02 + i * 0.25;
        if (i % 4 === 0) spiele(c, g, '808', 'kick', tt, 0.9);
        if (i % 4 === 2) spiele(c, g, '808', 'snare', tt, 0.8);
        spiele(c, g, '808', i % 2 ? 'hato' : 'hatc', tt, 0.6);
    }
    return c.startRendering();
}

async function nimmAuf(puffer, mime) {
    const ac = new AudioContext(), ziel = ac.createMediaStreamDestination(), q = ac.createBufferSource();
    q.buffer = puffer; q.connect(ziel);
    const rec = new MediaRecorder(ziel.stream, { mimeType: mime }), teile = [];
    rec.ondataavailable = (e) => { if (e.data.size) teile.push(e.data); };
    const aus = new Promise((ok) => { rec.onstop = ok; });
    const t0 = performance.now();
    await ac.resume(); rec.start(); q.start(); q.onended = () => rec.stop();
    await aus;
    const blob = new Blob(teile, { type: mime }), dauerMs = performance.now() - t0;
    let dekodiert = null;
    try { const d = await new AudioContext().decodeAudioData(await blob.arrayBuffer()); dekodiert = rund(d.duration); } catch (e) { dekodiert = 'FEHLER ' + (e.message || e); }
    ac.close();
    return { mime, bytes: blob.size, dauerMs: Math.round(dauerMs), dekodiertS: dekodiert };
}

export async function pruefeKodierer(sekunden) {
    const bericht = [];
    const mimes = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm'];
    const geht = mimes.filter((m) => typeof MediaRecorder === 'function' && MediaRecorder.isTypeSupported(m));
    bericht.push('MediaRecorder: ' + (typeof MediaRecorder === 'function' ? mimes.map((m) => m + '=' + (geht.includes(m) ? 'ja' : 'nein')).join(', ') : 'fehlt'));
    const wc = [];
    for (const [name, cfg] of [['AudioEncoder opus', { codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 96000 }], ['AudioEncoder aac', { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 }]]) {
        try { wc.push(name + '=' + (typeof AudioEncoder === 'function' && (await AudioEncoder.isConfigSupported(cfg)).supported ? 'ja' : 'nein')); } catch (e) { wc.push(name + '=Fehler'); }
    }
    bericht.push('WebCodecs: ' + wc.join(', '));
    const puffer = await renderDrums(sekunden);
    bericht.push('Quelle: ' + sekunden + ' s Stereo 48 kHz = ' + Math.round(puffer.length * 2 * 2 / 1024) + ' KiB als 16-Bit-WAV');
    const aufnahmen = [];
    for (const m of geht.slice(0, 3)) {
        try { aufnahmen.push(await nimmAuf(puffer, m)); } catch (e) { aufnahmen.push({ mime: m, fehler: String(e && e.message || e) }); }
    }
    return { bericht, aufnahmen };
}

async function takt() {
    log('— Takt (Sollwert 25 ms) —');
    const ms = Number(new URLSearchParams(location.search).get('ms')) || 5000;
    for (const [art, last] of [['haupt', false], ['worker', false], ['haupt', true], ['worker', true]]) {
        const r = await messeTakt(art, ms, last);
        log((r.art === 'worker' ? 'Worker ' : 'Hauptthread ') + (last ? 'unter Last' : 'ruhig') + ': n ' + r.n + ', Median ' + r.median + ' ms, p95 ' + r.p95 + ' ms, max ' + r.max + ' ms, Abstände über 50 ms: ' + r.ueber50);
    }
}
async function kodierer() {
    log('— Kodierer —');
    const s = Number(new URLSearchParams(location.search).get('s')) || 8;
    const r = await pruefeKodierer(s);
    r.bericht.forEach(log);
    r.aufnahmen.forEach((a) => log(a.fehler ? a.mime + ': FEHLER ' + a.fehler : a.mime + ': ' + Math.round(a.bytes / 1024) + ' KiB, Aufnahme ' + a.dauerMs + ' ms, dekodiert ' + a.dekodiertS + ' s'));
}

function aufbau() {
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/tools/reheinz/index.html' });
    const text = () => { $('ps-hilfe').textContent = t('hilfe'); $('ps-takt').textContent = t('takt'); $('ps-kodek').textContent = t('kodek'); $('ps-kopie').textContent = t('kopie'); };
    text(); Heinz.onLang(text);
    zeilen.push((navigator.userAgent || '').replace(/\s+/g, ' ')); $('ps-bericht').textContent = zeilen.join('\n');
    const lauf = async (id, f) => { const b = $(id); b.disabled = true; const alt = b.textContent; b.textContent = t('laeuft'); try { await f(); } catch (e) { log('FEHLER ' + (e.message || e)); } b.disabled = false; b.textContent = alt; };
    $('ps-takt').addEventListener('click', () => lauf('ps-takt', takt));
    $('ps-kodek').addEventListener('click', () => lauf('ps-kodek', kodierer));
    $('ps-kopie').addEventListener('click', async () => { try { await navigator.clipboard.writeText(zeilen.join('\n')); log(t('kopiert')); } catch (e) { log('Kopieren nicht möglich: ' + (e.message || e)); } });
    window.HeinzReheinzPruefstand = { messeTakt, pruefeKodierer, statistik, ready: true };
    document.documentElement.setAttribute('data-ps', 'ready');
}
aufbau();
