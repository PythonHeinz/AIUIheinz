/* tools/tunaheinz/audio.js – Mikrofon und Takt der Tonerkennung (Browserteil; die Rechnung steht in dsp.js).
   Das Mikrofon wird nur nach Start geöffnet und nach Stopp vollständig freigegeben. Es wird nichts aufgenommen, gespeichert oder gesendet:
   die Fenster werden im Speicher analysiert und verworfen. Kein Netz. Im Hintergrund (Tab/App) wird das Mikrofon freigegeben. */
import { P, Detector } from './dsp.js';

let cfg = null, det = null, ctx = null, stream = null, analyser = null, timer = null, buf = null;
let running = false, starting = null;
const handlers = { reading: () => {}, state: () => {} };
const EMPTY = { freq: null, cents: null, note: null, stringId: null, level: 0 };

const emitState = (err) => handlers.state({ running, error: err || null });

function tick() {
    if (!running || !analyser) return;
    analyser.getFloatTimeDomainData(buf);
    handlers.reading(det.process(buf));
}

function release() {
    if (timer) { clearInterval(timer); timer = null; }
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    if (analyser) { try { analyser.disconnect(); } catch (e) {} analyser = null; }
    if (ctx) { try { ctx.close(); } catch (e) {} ctx = null; }
}

// Fehlername für die Oberfläche: NotAllowedError (verweigert), NotReadableError (Gerät belegt), SecurityError (keine sichere Seite), sonst NotFoundError
function errName(e) {
    const n = e && e.name;
    if (n === 'NotAllowedError') return 'NotAllowedError';
    if (n === 'SecurityError') return 'SecurityError';
    if (n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError') return 'NotReadableError';
    return 'NotFoundError';
}
function fail(e) {
    const err = new Error(e && e.message || 'audio');
    err.name = errName(e);
    release(); running = false; emitState(err.name);
    return Promise.reject(err);
}

export function stop() {
    const was = running;
    release(); running = false;
    if (det) det.reset();
    if (was) handlers.reading(Object.assign({}, EMPTY));
    emitState(null);
}

export function start() {
    if (running) return Promise.resolve();
    if (starting) return starting;
    const md = navigator.mediaDevices;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!md || !md.getUserMedia || !AC) return fail({ name: window.isSecureContext === false ? 'SecurityError' : 'NotFoundError', message: 'no audio input' });
    starting = md.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }, video: false })
        .then((s) => {
            stream = s;
            ctx = new AC();
            return Promise.resolve(ctx.resume ? ctx.resume() : null).then(() => {
                analyser = ctx.createAnalyser();
                analyser.fftSize = P.frame;
                analyser.smoothingTimeConstant = 0;
                ctx.createMediaStreamSource(stream).connect(analyser);
                buf = new Float32Array(analyser.fftSize);
                det = new Detector({ fs: ctx.sampleRate });
                det.configure(cfg);
                running = true;
                timer = setInterval(tick, P.hopMs);
                emitState(null);
            });
        })
        .catch(fail)
        .then((x) => { starting = null; return x; }, (e) => { starting = null; throw e; });
    return starting;
}

// Tab oder App im Hintergrund: Mikrofon freigeben (der Browser drosselt Timer, das Mikrofon soll nicht offen bleiben)
document.addEventListener('visibilitychange', () => { if (running && document.hidden) stop(); });
window.addEventListener('pagehide', () => { if (running) stop(); });

export const Audio = {
    // { refHz, mode: 'auto'|'manual', strings: [{id,note,freq}], targetId: string|null }
    configure: (c) => { cfg = c; if (det) det.configure(c); },
    start,
    stop,
    isRunning: () => running,
    onReading: (f) => { handlers.reading = f; },
    onState: (f) => { handlers.state = f; }
};
