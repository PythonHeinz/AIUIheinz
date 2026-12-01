/* tools/heinzpad/ui/buendel.js – Song-Bündel im Song-Studio: „Bündel sichern“ (.heinzsong.zip mit project.json, audio/, mixdown.wav), „Bündel laden“ und „Bereinigen“ (Clips ohne Block samt Klangdaten entfernen, MB-Anzeige). */
import { S, K, SP, t, msg, sichern } from './state.js';
import { projektBauen, projektPruefen, idsAbbilden, gebrauchteKlaenge, ungenutzteClips, mixdown, mixdownWav, BUENDEL } from '../mod/buendel.js';
import { writeZip, readZip } from '../mod/zip.js';
import { zeichnen } from './song.js';

const $ = (id) => document.getElementById(id);
let frage = 0, beschaeftigt = false;
const dateiBase = () => (S.set.name.replace(/[^\w\-]+/g, '_') || 'song');

async function dekodieren(bytes) { await K.starten(); return K.kontext().decodeAudioData(bytes.slice(0).buffer); }
/** Klang-Ids, die das Raster klingen lässt: Audio-Blöcke und die Pads der eingesetzten Pattern. */
function rasterKlaenge(set) {
    const ids = new Set();
    set.arr.spuren.forEach((sp) => sp.bloecke.forEach((b) => { if (b.klang) ids.add(b.klang); else if (b.p !== undefined && set.patterns[b.p]) set.patterns[b.p].spuren.forEach((x) => { const p = set.pads[String(x.pad)]; if (p && p.klang) ids.add(p.klang); }); }));
    return ids;
}
async function sichernZip() {
    if (beschaeftigt) return; beschaeftigt = true; $('so-zip').disabled = true; msg(t('soZipLaeuft'), '');
    try {
        const ids = Array.from(gebrauchteKlaenge(S.set)), recs = [];
        for (const id of ids) { const r = await SP.klangHolen(id); if (r && r.blob) recs.push(r); }
        const { projekt } = projektBauen(S.set, recs), eintraege = [{ name: 'project.json', data: JSON.stringify(projekt, null, 1) }];
        for (const k of projekt.klaenge) { const r = recs.find((x) => x.id === k.id); eintraege.push({ name: k.datei, data: new Uint8Array(await r.blob.arrayBuffer()), store: true }); }
        let mix = false;
        try {
            const puffer = new Map(), noetig = rasterKlaenge(S.set);
            for (const r of recs) if (noetig.has(r.id)) puffer.set(r.id, await dekodieren(new Uint8Array(await r.blob.arrayBuffer())));
            const m = puffer.size ? await mixdown(S.set, puffer) : null; if (m) { eintraege.push({ name: 'mixdown.wav', data: mixdownWav(m), store: true }); mix = true; }
        } catch (e) { /* Mixdown ist Beigabe: ohne ihn bleibt das Bündel vollständig */ }
        const zip = await writeZip(eintraege), a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([zip], { type: 'application/zip' })); a.download = dateiBase() + BUENDEL.endung; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        msg(t(mix ? 'soZipOk' : 'soZipOhneMix', { n: recs.length, mb: Math.round(zip.length / 104857.6) / 10 }), '');
    } catch (e) { msg(t('soZipFehler'), 'warn'); } finally { beschaeftigt = false; $('so-zip').disabled = false; }
}
async function laden(datei, nachImport) {
    if (!datei || beschaeftigt) return; beschaeftigt = true; msg(t('soZipLaeuft'), '');
    try {
        const z = await readZip(new Uint8Array(await datei.arrayBuffer())), r = projektPruefen(JSON.parse(await z.text('project.json')));
        if (!r.ok) { msg(t('soZipUngueltig'), 'warn'); return; }
        const karte = {};
        for (const k of r.klaenge) {
            if (!z.has(k.datei)) continue; const bytes = await z.read(k.datei); let b; try { b = await dekodieren(bytes); } catch (e) { continue; }
            karte[k.id] = await SP.klangLegen(new Blob([bytes], { type: k.mime }), { name: k.name, art: k.art, ki: k.ki, modell: k.modell, prompt: k.prompt, dauer: b.duration, rate: b.sampleRate, kanaele: b.numberOfChannels });
        }
        idsAbbilden(r.set, karte); await nachImport(r.set); msg(t('soZipGeladen', { n: r.set.name, k: Object.keys(karte).length }), '');
    } catch (e) { msg(t('soZipUngueltig'), 'warn'); } finally { beschaeftigt = false; $('so-zip-datei').value = ''; }
}
function bereinigenZeigen() {
    if (!S.set || $('song').hidden) return; const u = ungenutzteClips(S.set), b = $('so-bereinigen');
    b.textContent = t('soBereinigen', { n: u.clips.length, mb: u.mb }); b.disabled = !u.clips.length;
}
async function bereinigen() {
    const u = ungenutzteClips(S.set); if (!u.clips.length) return;
    if (Date.now() - frage > 4000) { frage = Date.now(); msg(t('soBereinigenFrage', { n: u.clips.length, mb: u.mb }), 'warn'); return; }
    frage = 0; msg('', ''); const weg = new Set(u.clips.map((c) => c.klang)); S.set.clips = S.set.clips.filter((c) => !weg.has(c.klang));
    const noch = new Set(); [S.set, ...S.sets.filter((s) => s.id !== S.set.id)].forEach((s) => { gebrauchteKlaenge(s).forEach((id) => noch.add(id)); });
    for (const id of weg) if (!noch.has(id)) { await SP.klangLoeschen(id); S.klaenge.delete(id); }
    sichern(); zeichnen(); msg(t('soBereinigtOk', { n: u.clips.length, mb: u.mb }), '');
}

export function init(nachImport) {
    $('so-zip').addEventListener('click', sichernZip);
    $('so-zip-laden').addEventListener('click', () => $('so-zip-datei').click());
    $('so-zip-datei').addEventListener('change', () => laden($('so-zip-datei').files[0], nachImport));
    $('so-bereinigen').addEventListener('click', bereinigen);
    document.addEventListener('hp-song-gezeichnet', bereinigenZeigen);
}
