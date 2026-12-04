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
 *   setzeTakt({ bpm, quant, raster, klick })   Takt-Einrasten: neue Stimmen starten auf dem nächsten Rasterpunkt (raster in Schlägen); Raster beginnt beim Takt-Geber oder bei der ersten laufenden Stimme
 *   dehnPuffer(buf, ton)            gedehnter Puffer für „Länge behalten“ (zwischengespeichert)
 *   setzeMuster(holen, quelle), musterStart(), musterStopp(), musterLaeuft(), beiSchritt(fn)   Step-Sequencer auf dem Takt-Geber (Sechzehntel, fn(schritt 0..31, -1 = aus))
 *   taktStart(), taktStopp(), taktLaeuft(), beiSchlag(fn)   Takt-Geber mit Klick; fn(schlag 0..3, an) bei jedem Schlag, fn(-1, false) beim Stopp */
import { plan, naechsterSchlag, velFaktor } from './set.js';
import { dehnen } from './dehnen.js';

let ctx = null, master = null, bpm = 120, quant = false, raster = 1, klickAn = true, anker = null, tr = null;
const stimmen = new Map(), cache = new Map(), hoerer = [];

const meld = (nr, an) => hoerer.forEach((f) => { try { f(nr, an); } catch (e) { /* ein fehlerhafter Hörer stört die Klangmaschine nicht */ } });
export const beiZustand = (fn) => { hoerer.push(fn); };
export function setzeTakt(o) {
    const neu = o.bpm || 120; raster = o.raster || 1; klickAn = o.klick !== false;
    if (tr) { tr.klick = klickAn; if (neu !== bpm) { bpm = neu; tr.anker = ctx.currentTime + 0.06; tr.n = 0; anker = tr.anker; } }   // anderes Tempo: Raster neu ab jetzt
    bpm = neu; quant = o.quant === true;
}

/* Takt-Geber: läuft unabhängig von den Tasten, spielt auf Wunsch einen Klick (Schlag 1 betont) und meldet den Schlag (0..3) an die Oberfläche; die Tasten rasten auf sein Raster ein. */
const beatHoerer = [];
export const beiSchlag = (fn) => { beatHoerer.push(fn); };
export const taktLaeuft = () => !!tr;
function klickAt(t, akzent) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = akzent ? 1500 : 1000; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(akzent ? 0.5 : 0.3, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.06);
}
let musterFn = null, quelleFn = null;
const schrittHoerer = [];
export const beiSchritt = (fn) => { schrittHoerer.push(fn); };
/** Muster: `holen()` liefert { schritte, spuren: [{ pad, stumm, an[] }] }, `quelle(nr)` liefert { pad, buf } oder null. */
export function setzeMuster(holen, quelle) { musterFn = holen; quelleFn = quelle; }
let songFn = null;
/** Song: `fn(rel)` liefert { liste: [{ muster, idx, vol }], pos } (mehrere Spuren gleichzeitig; alt: { muster, idx, pos }) für den Schritt rel ab Songanfang oder null hinter dem Ende (dann endet der Song). `pos` geht an die Schritthörer. */
export function setzeSong(fn) { songFn = fn; }
export const songLaeuft = () => !!(tr && tr.muster && tr.song);
function musterSchritt(s, t) {
    if (!tr || !tr.muster || s < tr.musterAb) return;
    let liste, idx = 0, pos = -1;
    if (tr.song && songFn) {
        const r = songFn(s - tr.musterAb), mine0 = tr;
        if (!r) { setTimeout(() => { if (tr === mine0 && tr.song) musterStopp(); }, Math.max(0, (t - ctx.currentTime) * 1000)); return; }
        liste = r.liste || [{ muster: r.muster, idx: r.idx, vol: 1 }]; idx = liste.length ? liste[0].idx : 0; pos = r.pos;
    } else { const m = musterFn && musterFn(s - tr.musterAb); if (!m) return; if (m.neuAb) tr.musterAb = s; idx = (s - tr.musterAb) % m.schritte; liste = [{ muster: m, idx, vol: 1 }]; }   // neuAb: anderes Pattern beginnt hier bei Schritt 1
    const mine = tr;
    liste.forEach(({ muster: m, idx: ix, spur }) => {
        if (m.spuren.length) m.spuren.forEach((sp) => {
            if (sp.stumm || !sp.an[ix]) return;
            const q = quelleFn && quelleFn(sp.pad); if (!q || !q.buf || q.pad.stumm) return;
            const h = m.humanize, pd = Object.assign({}, q.pad, { modus: 'einmal' }), sv = typeof sp.vol === 'number' ? sp.vol : 1;   // sv: Spurpegel des Sequencers, vol: Pegel der Song-Spur
            if (sp.ton && (sp.melodie || sp.ton[ix])) { pd.ton = Math.max(-24, Math.min(24, (q.pad.ton || 0) + (sp.ton[ix] || 0))); pd.tempo = false; }   // Melodie-Spur: Tonhöhe je Schritt über die Abspielrate
            pd.vol = (q.pad.vol === undefined ? 1 : q.pad.vol) * sv * velFaktor(sp, ix) * (h ? 0.7 + Math.random() * 0.3 : 1);
            abspielen(sp.pad, pd, q.buf, { wann: h ? Math.max(ctx.currentTime + 0.002, t + (Math.random() - 0.5) * 0.024) : t, bus: true, ziel: spur === undefined ? undefined : spurKette(spur).eingang });   // Humanize: Zeitversatz bis ±12 ms
        });
    });
    setTimeout(() => { if (tr === mine) schrittHoerer.forEach((f) => { try { f(idx, pos); } catch (e) { /* Hörer stört nicht */ } }); }, Math.max(0, (t - ctx.currentTime) * 1000));
}
function tick() {
    if (!tr) return;
    const sd = 15 / bpm;   // Sechzehntel
    while (tr.anker + tr.n * sd < ctx.currentTime + 0.12) {
        const s = tr.n, t = tr.anker + s * sd, mine = tr;
        if (s % 4 === 0) {
            const b = (s >> 2) % 4;
            if (tr.klick) klickAt(t, b === 0);
            setTimeout(() => { if (tr === mine) beatHoerer.forEach((f) => { try { f(b, true); } catch (e) { /* Hörer stört nicht */ } }); }, Math.max(0, (t - ctx.currentTime) * 1000));
        }
        if (tr.klickNach !== undefined && s >= tr.musterAb) { tr.klick = tr.klickNach; tr.klickNach = undefined; }   // Klick nur im Vorlauf erzwungen
        if (tr.muster) musterSchritt(s, t);
        tr.n++;
    }
}
export function taktStart() {
    if (!ctx || tr) return;
    tr = { anker: ctx.currentTime + 0.06, n: 0, klick: klickAn }; anker = tr.anker; tr.timer = setInterval(tick, 25); tick();
}
/** Takt-Raster neu auf `ab` setzen, aber nur wenn nichts läuft (keine Stimme, kein Muster): so beginnt der erste Takt genau dort. Gibt zurück, ob verschoben wurde. */
export function taktNeuWennFrei(ab) {
    if (!ctx || !tr || stimmen.size || tr.muster) return false;
    tr.anker = ab; tr.n = 0; anker = ab; return true;
}
/** Anfang und Länge (s) des ältesten laufenden Loops von mindestens einem Takt, sonst null: Neue Aufnahmen richten sich nach seinem Durchlauf. */
export function schleifenZyklus() {
    let b = null; stimmen.forEach((st) => { if (st.schleife && st.uhr >= 3.8 * 60 / bpm && (!b || st.wann < b.wann)) b = { wann: st.wann, uhr: st.uhr }; });
    return b;
}
export const musterLaeuft = () => !!(tr && tr.muster);
/** Uhrzeit, ab der das laufende Muster auf Schritt 1 steht (null, wenn keines läuft); für RESAMPLE. */
export const musterZeit = () => (tr && tr.muster ? tr.anker + tr.musterAb * 15 / bpm : null);
/** Muster ab dem nächsten Taktanfang spielen; startet den Takt-Geber, falls er nicht läuft (dann stoppt `musterStopp` ihn wieder). */
export function musterStart(song) {
    if (!ctx) return;
    const eigen = !tr; if (!tr) taktStart();
    tr.eigen = eigen; tr.muster = true; tr.song = !!song; tr.musterAb = Math.ceil(tr.n / 16) * 16;
    tr.klick = eigen ? false : tr.klick;
}
export function musterStopp() {
    if (!tr) return;
    if (tr.eigen) { taktStopp(); return; }
    tr.muster = false; schrittHoerer.forEach((f) => { try { f(-1); } catch (e) { /* weg */ } });
}
/** Song ab dem nächsten Taktanfang plus `vorlauf` Takte starten (Einzählen mit Klick); liefert { zeit, ab } (Uhrzeit des Songanfangs). Der Takt-Geber startet, falls er nicht läuft. */
export function songStarten(vorlauf) {
    if (!ctx) return null;
    const eigen = !tr; if (!tr) taktStart();
    const sd = 15 / bpm, v = Math.max(0, Math.round(vorlauf || 0));
    let ab = Math.ceil((ctx.currentTime + 0.5 - tr.anker) / sd / 16 - 1e-9) * 16 + v * 16; ab = Math.max(ab, Math.ceil((tr.n + 8) / 16) * 16);
    tr.eigen = eigen; tr.muster = true; tr.song = true; tr.musterAb = ab;
    const vorher = tr.klick; if (v > 0) { tr.klickNach = eigen ? klickAn : vorher; tr.klick = true; } else if (eigen) tr.klick = false;
    return { zeit: tr.anker + ab * sd, ab };
}
/** Muster ab dem nächsten Taktanfang plus `vorlauf` Takte (Einzählen mit Klick) starten, ohne Song; zum Einspielen auf den Pads. */
export function musterStartVorlauf(vorlauf) {
    if (!ctx) return null;
    const eigen = !tr; if (!tr) taktStart();
    const sd = 15 / bpm, v = Math.max(0, Math.round(vorlauf || 0));
    let ab = Math.ceil((ctx.currentTime + 0.5 - tr.anker) / sd / 16 - 1e-9) * 16 + v * 16; ab = Math.max(ab, Math.ceil((tr.n + 8) / 16) * 16);
    tr.eigen = eigen; tr.muster = true; tr.song = false; tr.musterAb = ab;
    const vorher = tr.klick; if (v > 0) { tr.klickNach = eigen ? klickAn : vorher; tr.klick = true; } else if (eigen) tr.klick = false;
    return { zeit: tr.anker + ab * sd, ab };
}
export const songZeit = () => (tr && tr.muster ? tr.anker + tr.musterAb * (15 / bpm) : null);
export function taktStopp() {
    if (!tr) return;
    clearInterval(tr.timer); const war = tr.muster; tr = null; if (war) schrittHoerer.forEach((f) => { try { f(-1); } catch (e) { /* weg */ } }); if (!stimmen.size) anker = null;
    beatHoerer.forEach((f) => { try { f(-1, false); } catch (e) { /* weg */ } });
}
export const kontext = () => ctx;
export const ausgang = () => master;
/** Position des Takt-Gebers in Sechzehnteln (Bruchzahl, ab Start); null, wenn er nicht läuft. */
export const position = () => (tr && ctx ? (ctx.currentTime - tr.anker) / (15 / bpm) : null);
/** Sechzehntel-Zahl, ab der das Muster spielt (für die Taktanzeige im Looper); null ohne laufendes Muster. */
export const musterBeginn = () => (tr && tr.muster ? tr.musterAb : null);
/** Uhrzeit (Kontextzeit) des ersten Taktanfangs ab `minAb`; null, wenn der Takt-Geber nicht läuft. */
export function naechsterTaktbeginn(minAb) {
    if (!tr) return null; const sd = 15 / bpm, n = Math.ceil((minAb - tr.anker) / sd / 16 - 1e-9) * 16;
    return tr.anker + Math.max(0, n) * sd;
}
let bus = null;
function musterBus() { if (!bus) { bus = ctx.createGain(); bus.connect(master); } return bus; }
/** Kanalzug je Song-Spur (Pegel → Tiefpass → Pan → Pegelmesser → Ausgang); Pattern- und Audio-Spuren laufen darüber, Stumm/Solo/Pegel/Pan/Filter wirken live. */
const ketten = [];
export function spurKette(i) {
    if (ketten[i] && ketten[i].ctx === ctx) return ketten[i];
    const eingang = ctx.createGain(), filter = ctx.createBiquadFilter(), pan = ctx.createStereoPanner(), mess = ctx.createAnalyser();
    filter.type = 'lowpass'; filter.frequency.value = 20000; filter.Q.value = 0.7; mess.fftSize = 256;
    eingang.connect(filter); filter.connect(pan); pan.connect(mess); mess.connect(master);
    return (ketten[i] = { ctx, eingang, filter, pan, mess, puf: new Uint8Array(mess.fftSize) });
}
/** Werte eines Kanalzugs setzen: pegel 0..1 (0 = stumm), pan −1..1, filter 0..1 (1 = offen, sonst 200 Hz bis 20 kHz exponentiell). */
export function spurKetteSetzen(i, { pegel = 1, pan = 0, filter = 1 } = {}) {
    if (!ctx) return; const k = spurKette(i), jetzt = ctx.currentTime;
    k.eingang.gain.setTargetAtTime(Math.max(0, Math.min(1, pegel)), jetzt, 0.01); k.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), jetzt, 0.01);
    k.filter.frequency.setTargetAtTime(200 * Math.pow(100, Math.max(0, Math.min(1, filter))), jetzt, 0.01);
}
/** Pegelanzeige 0..1 (Spitze der letzten Signalstücke); 0 ohne Kanalzug. */
export function spurPegel(i) {
    const k = ketten[i]; if (!k || k.ctx !== ctx) return 0; k.mess.getByteTimeDomainData(k.puf); let m = 0; for (let j = 0; j < k.puf.length; j++) m = Math.max(m, Math.abs(k.puf[j] - 128));
    return Math.min(1, m / 128);
}
/** Pegel des Muster-Beats (0 = stumm) für den Looper. */
export function musterPegel(v) { if (ctx) musterBus().gain.value = Math.max(0, Math.min(1, v)); }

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
/** Fortschritt 0..1 der laufenden Stimme (Schleife: Position im Durchlauf); null, wenn nichts läuft oder noch wartet. */
export function fortschritt(nr) {
    const s = stimmen.get(nr); if (!s || !ctx || !(s.uhr > 0)) return null;
    const d = ctx.currentTime - s.wann; if (d < 0) return null;
    return s.schleife ? (d % s.uhr) / s.uhr : Math.min(1, d / s.uhr);
}
export const anzahl = () => stimmen.size;

function beende(nr, mitFade, bei) {
    const s = stimmen.get(nr);
    if (!s) return;
    if (bei) { try { s.gain.gain.cancelScheduledValues(bei); s.gain.gain.setTargetAtTime(0, bei, 0.004); s.quelle.stop(bei + 0.03); } catch (e) { /* schon beendet */ } return; }   // Neuanschlag im Muster: alte Stimme genau zum neuen Zeitpunkt abklingen lassen
    const t = ctx.currentTime, f = mitFade === false ? 0.01 : Math.max(0.015, s.fadeOut);
    try { s.gain.gain.cancelScheduledValues(t); s.gain.gain.setValueAtTime(s.gain.gain.value, t); s.gain.gain.linearRampToValueAtTime(0, t + f); s.quelle.stop(t + f + 0.005); } catch (e) { /* schon beendet */ }
}
/** Erneutes Tippen auf eine Schleifen- oder Ein/Aus-Taste: sofort als „aus“ melden und die Stimme zügig ausblenden (höchstens 0,3 s, auch bei langem Fade-out), unabhängig davon, ob sie schon begonnen hat. */
function ausschalten(nr) {
    const s = stimmen.get(nr); if (!s) return;
    stimmen.delete(nr); meld(nr, false); if (!stimmen.size && !tr) anker = null;
    const t = ctx.currentTime, f = Math.min(0.3, Math.max(0.015, s.fadeOut));
    try { s.gain.gain.cancelScheduledValues(t); s.gain.gain.setValueAtTime(s.gain.gain.value, t); s.gain.gain.linearRampToValueAtTime(0, t + f); s.quelle.stop(t + f + 0.005); } catch (e) { /* schon beendet */ }
}
export const stoppPad = (nr) => beende(nr, true);
export function stoppAlles() { Array.from(stimmen.keys()).forEach((nr) => beende(nr, false)); }

const dehnCache = new WeakMap();   // Puffer -> (Halbtöne -> gedehnter Puffer)
/** Gedehnter Puffer für „Länge behalten“; wird je Puffer und Tonhöhe einmal gerechnet (Vorwärmen im Editor und beim Laden des Sets). */
export function dehnPuffer(buf, ton) {
    let m = dehnCache.get(buf); if (!m) { m = new Map(); dehnCache.set(buf, m); }
    if (!m.has(ton)) {
        const f = Math.pow(2, ton / 12), ch = []; for (let c = 0; c < buf.numberOfChannels; c++) ch.push(buf.getChannelData(c));
        const aus = dehnen(ch, buf.sampleRate, f), nb = ctx.createBuffer(aus.length, aus[0].length, buf.sampleRate);
        aus.forEach((d, c) => nb.copyToChannel(d, c)); m.set(ton, nb);
    }
    return m.get(ton);
}

function abspielen(nr, pad, buf, opt) {
    const p = plan(pad, buf.duration, bpm), t0 = ctx.currentTime, schleife = pad.modus === 'schleife';
    let wann = t0 + 0.005;
    if (opt && opt.wann) wann = opt.wann;
    else if (schleife && !(opt && opt.bus) && p.uhr >= 3.8 * 60 / bpm) {   // Schleifen ab etwa einem Takt Länge starten auf dem Taktanfang des Takt-Gebers, damit mehrere Loops und neue Aufnahmen im Takt liegen
        if (!tr) taktStart();
        const b = naechsterTaktbeginn(t0 + 0.02); if (b !== null) wann = Math.max(wann, b);
    } else if (opt && opt.einrasten && quant) {
        if (anker === null) anker = t0;
        wann = Math.max(wann, naechsterSchlag(t0 + 0.005, anker, bpm, raster));
    }
    if (stimmen.has(nr)) beende(nr, false, opt && opt.wann ? opt.wann : 0);
    const q = ctx.createBufferSource(), g = ctx.createGain();
    q.buffer = p.gedehnt ? dehnPuffer(buf, pad.ton) : buf; q.playbackRate.value = p.rate; q.connect(g); g.connect(opt && opt.ziel ? opt.ziel : opt && opt.bus ? musterBus() : master);
    if (schleife) { q.loop = true; q.loopStart = p.start; q.loopEnd = p.ende; }
    g.gain.setValueAtTime(p.fadeIn > 0 ? 0 : pad.vol, wann);
    if (p.fadeIn > 0) g.gain.linearRampToValueAtTime(pad.vol, wann + p.fadeIn);
    const st = { quelle: q, gain: g, fadeOut: p.fadeOut || 0.02, art: pad.modus, wann, uhr: p.uhr, schleife };
    if (schleife) q.start(wann, p.start); else {
        q.start(wann, p.start); q.stop(wann + p.uhr + 0.002);   // Ende auf der Uhr statt über den Dauer-Parameter (dessen Zeitbezug bei geänderter Tonhöhe uneinheitlich gelesen wird)
        if (p.fadeOut > 0) { g.gain.setValueAtTime(pad.vol, Math.max(wann + p.fadeIn, wann + p.uhr - p.fadeOut)); g.gain.linearRampToValueAtTime(0, wann + p.uhr); }
    }
    q.onended = () => { if (stimmen.get(nr) === st) { stimmen.delete(nr); if (!stimmen.size && !tr) anker = null; meld(nr, false); } try { g.disconnect(); } catch (e) { /* weg */ } };
    stimmen.set(nr, st); meld(nr, true);
}

export function druecken(nr, pad, buf, opt) {
    if (!ctx || !buf || pad.stumm) return;
    if (pad.modus === 'ein-aus' || pad.modus === 'schleife') {
        if (stimmen.has(nr)) { ausschalten(nr); return; }   // erneut gedrückt: aus (mit kurzem Fade-out)
    }
    abspielen(nr, pad, buf, Object.assign({ einrasten: true }, opt));
}
export function loslassen(nr) { const s = stimmen.get(nr); if (s && s.art === 'halten') beende(nr, true); }
export function vorhoeren(buf, pad) { if (ctx && buf) abspielen(-1, Object.assign({}, pad, { modus: pad.modus === 'schleife' ? 'einmal' : pad.modus }), buf, { einrasten: false }); }
