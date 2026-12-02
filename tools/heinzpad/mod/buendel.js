/* tools/heinzpad/mod/buendel.js – Song-Bündel (`.heinzsong.zip`): Aufbau, Prüfung, Id-Abbildung beim Laden, Mixdown und „Bereinigen“. Reine Funktionen (Mixdown braucht einen OfflineAudioContext, sonst kein Browserbezug).
 * Inhalt des ZIP: project.json (Set, Clips, Raster + Klangliste), audio/<id>.<ext> (Originaldateien der Pads und Clips), mixdown.wav (Stereo, 16 Bit, ab Startmarke). */
import { setBereinigen, arrBereinigen, arrLaenge, arrZyklus, arrSchritt, arrHoerbar, velFaktor, plan, padBereinigen, taktSekunden } from './set.js';
import { dehnen } from './dehnen.js';
import { wavKodieren } from './wav.js';

export const BUENDEL = { format: 'heinzsong', version: 1, endung: '.heinzsong.zip' };
const ENDUNG = { 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/webm': 'webm' };
const dateiName = (id, mime) => 'audio/' + String(id).replace(/[^\w\-]/g, '_') + '.' + (ENDUNG[mime] || 'bin');

/** Alle Klang-Ids, die das Set braucht (Pads und Clip-Bibliothek). */
export function gebrauchteKlaenge(set) {
    const s = new Set(Object.values(set.pads || {}).map((p) => p && p.klang).filter(Boolean)); (set.clips || []).forEach((c) => { if (c && c.klang) s.add(c.klang); }); return s;
}
/** project.json für das Bündel; `klaenge`: Metadaten [{ id, name, art, ki, modell, prompt, mime, dauer, rate, kanaele }] (ohne Daten). Liefert { projekt, dateien: [{ id, datei }] }. */
export function projektBauen(set, klaenge) {
    const da = gebrauchteKlaenge(set), liste = klaenge.filter((k) => da.has(k.id)).map((k) => ({ id: k.id, datei: dateiName(k.id, k.mime), name: String(k.name || ''), art: k.art, ki: k.ki === true, modell: String(k.modell || ''), prompt: String(k.prompt || ''), mime: String(k.mime || 'audio/wav'), dauer: k.dauer || 0 }));
    return { projekt: { format: BUENDEL.format, version: BUENDEL.version, set: setBereinigen(set), klaenge: liste }, dateien: liste.map((k) => ({ id: k.id, datei: k.datei })) };
}
/** Prüft project.json; nie etwas Ungeprüftes. Liefert { ok, set, klaenge, fehler }. Klänge ohne Dateiname oder mit Pfadtricks (.., absolut) fallen heraus. */
export function projektPruefen(obj) {
    if (!obj || typeof obj !== 'object' || obj.format !== BUENDEL.format) return { ok: false, fehler: 'format' };
    if (obj.version !== BUENDEL.version) return { ok: false, fehler: 'version' };
    const klaenge = (Array.isArray(obj.klaenge) ? obj.klaenge : []).filter((k) => k && typeof k.id === 'string' && typeof k.datei === 'string' && /^audio\/[\w\-]+\.\w+$/.test(k.datei)).slice(0, 400)
        .map((k) => ({ id: k.id.slice(0, 80), datei: k.datei, name: String(k.name || '').slice(0, 60), art: ['import', 'aufnahme', 'erzeugt'].includes(k.art) ? k.art : 'import', ki: k.ki === true, modell: String(k.modell || '').slice(0, 60), prompt: String(k.prompt || '').slice(0, 2000), mime: String(k.mime || 'audio/wav').slice(0, 40) }));
    return { ok: true, set: setBereinigen(obj.set), klaenge, fehler: null };
}
/** Ersetzt alte Klang-Ids durch neue (`karte`: alt → neu) in Pads, Clips und Raster; was keine neue Id hat, verschwindet (Pad-Klang → null, Clip samt Blöcken weg). */
export function idsAbbilden(set, karte) {
    Object.keys(set.pads).forEach((k) => { const p = set.pads[k]; p.klang = p.klang && karte[p.klang] ? karte[p.klang] : null; });
    set.clips = (set.clips || []).filter((c) => karte[c.klang]).map((c) => Object.assign({}, c, { klang: karte[c.klang] }));
    const arr = set.arr || {}; (arr.spuren || []).forEach((sp) => (sp.bloecke || []).forEach((b) => { if (b.klang) b.klang = karte[b.klang] || ''; }));
    set.arr = arrBereinigen(arr, set.clips); return set;
}
/** Clips, die in keinem Block liegen: { clips, mb } (MB aus Dauer, 16-Bit-Mono bei 44,1 kHz). */
export function ungenutzteClips(set) {
    const belegt = new Set(); ((set.arr && set.arr.spuren) || []).forEach((sp) => sp.bloecke.forEach((b) => { if (b.klang) belegt.add(b.klang); }));
    const clips = (set.clips || []).filter((c) => !belegt.has(c.klang)); return { clips, mb: Math.round(clips.reduce((s, c) => s + c.dauer * 44100 * 2 / 1048576, 0) * 10) / 10 };
}

/** Mixdown des Rasters ab Startmarke: Pattern-Spuren (Pad-Plan, Spurpegel, Melodie-Töne) und Audio-Blöcke, je Song-Spur Pegel → Tiefpass → Pan wie im Mischpult. `puffer`: Map Klang-Id → AudioBuffer. Liefert [links, rechts, rate] oder null (leeres Raster). */
export async function mixdown(set, puffer, rate = 44100) {
    const arr = set.arr, bpm = set.bpm, clips = set.clips || [], ende = arrLaenge(arr, bpm, clips) - arr.start; if (!(ende > 0)) return null;
    const bar = taktSekunden(bpm), sd = 15 / bpm, Off = globalThis.OfflineAudioContext, sek = ende * bar + 2, ctx = new Off(2, Math.ceil(sek * rate), rate);
    const ketten = arr.spuren.map((sp) => { const g = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner(); f.type = 'lowpass'; f.Q.value = 0.7; f.frequency.value = 200 * Math.pow(100, Math.max(0, Math.min(1, sp.filter === undefined ? 1 : sp.filter)));
        g.gain.value = Math.max(0, Math.min(1, sp.vol)); p.pan.value = Math.max(-1, Math.min(1, sp.pan || 0)); g.connect(f); f.connect(p); p.connect(ctx.destination); return g; });
    const gedehnt = new Map();
    const holen = (id, pad) => { const b = puffer.get(id); if (!b) return null; const pl = plan(pad, b.duration, bpm); if (!pl.gedehnt) return { b, pl };
        const key = id + ':' + pad.ton; if (!gedehnt.has(key)) { const ch = []; for (let c = 0; c < b.numberOfChannels; c++) ch.push(b.getChannelData(c)); const aus = dehnen(ch, b.sampleRate, Math.pow(2, pad.ton / 12)), nb = ctx.createBuffer(aus.length, aus[0].length, b.sampleRate); aus.forEach((d, c) => nb.copyToChannel(d, c)); gedehnt.set(key, nb); }
        return { b: gedehnt.get(key), pl }; };
    const schritte = Math.ceil(ende * 16);
    for (let s = 0; s < schritte; s++) {
        const t = s * sd;
        arrSchritt(arr, set.patterns, s + arr.start * 16, bpm, clips).forEach(({ muster: m, idx, spur }) => {
            if (!m || spur === undefined) return;
            m.spuren.forEach((sp) => {
                if (sp.stumm || !sp.an[idx]) return; const basis = padBereinigen(set.pads[String(sp.pad)]); if (!basis.klang || basis.stumm) return;
                const pd = Object.assign({}, basis, { modus: 'einmal' }); if (sp.melodie && sp.ton) { pd.ton = Math.max(-24, Math.min(24, basis.ton + (sp.ton[idx] || 0))); pd.tempo = false; }
                const h = holen(basis.klang, pd); if (!h) return; const { b, pl } = h, q = ctx.createBufferSource(), g = ctx.createGain(), vol = basis.vol * (typeof sp.vol === 'number' ? sp.vol : 1) * velFaktor(sp, idx);
                q.buffer = b; q.playbackRate.value = pl.rate; q.connect(g); g.connect(ketten[spur]);
                g.gain.setValueAtTime(pl.fadeIn > 0 ? 0 : vol, t); if (pl.fadeIn > 0) g.gain.linearRampToValueAtTime(vol, t + pl.fadeIn);
                const aus = t + pl.uhr; g.gain.setValueAtTime(vol, Math.max(t, aus - pl.fadeOut)); g.gain.linearRampToValueAtTime(0, aus + 0.005);
                q.start(t, pl.start); q.stop(aus + 0.01);
            });
        });
    }
    arr.spuren.forEach((sp, i) => {
        if (!arrHoerbar(arr, sp) || !sp.bloecke.length) return;
        const z = sp.schleife ? arrZyklus(sp, bpm, clips) : null, kopien = z && ende + arr.start > z.bis ? Math.ceil((ende + arr.start - z.von) / (z.bis - z.von)) : 1;
        for (let k = 0; k < kopien; k++) sp.bloecke.forEach((b) => {
            const buf = b.klang && puffer.get(b.klang); if (!buf) return; const ab = b.ab + (z ? k * (z.bis - z.von) : 0) - arr.start; if (ab < 0 || ab >= ende) return;
            const q = ctx.createBufferSource(); q.buffer = buf; q.connect(ketten[i]); q.start(ab * bar);
        });
    });
    const r = await ctx.startRendering(), l = Float32Array.from(r.getChannelData(0)), rr = Float32Array.from(r.getChannelData(1)); let sp = 0;
    for (let i = 0; i < l.length; i++) sp = Math.max(sp, Math.abs(l[i]), Math.abs(rr[i]));
    if (sp > 0.98) { const g = 0.98 / sp; for (let i = 0; i < l.length; i++) { l[i] *= g; rr[i] *= g; } }
    let n = l.length; while (n > 1 && Math.abs(l[n - 1]) < 1e-4 && Math.abs(rr[n - 1]) < 1e-4) n--;   // Stille am Ende abschneiden
    return [l.subarray(0, n), rr.subarray(0, n), rate];
}
export const mixdownWav = (m) => wavKodieren([m[0], m[1]], m[2]);
