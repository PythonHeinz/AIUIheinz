/* tools/heinzpad/ui/editor.js – Editor einer Taste. Reihenfolge nach dem Arbeitsablauf (Vorbilder: Koala Sampler, Ableton Live, MPC, Roland SP):
 * Klang holen (Datei, Aufnahme, KI) → zuschneiden (Marken in der Wellenform ziehen, Stille automatisch abschneiden) → Länge in Schlägen (4/4) → Wiedergabeart → „Mehr“. */
import { $, Heinz } from './base.js';
import { S, t, msg, pad, padLeer, padSetzen, sichern, emit, beiAenderung, K, SP, GRENZEN, laden, usd, latenzMs } from './state.js';
import { MODI, FARBEN, LAENGEN, bpmAus, stilleGrenzen, sliceGrenzen } from '../mod/set.js';
import { VORLAGEN, KAT, TONARTEN, vorlageText, bpmEinfuegen } from '../mod/vorlagen.js';
import * as AUF from '../mod/aufnahme.js';
import * as LP from '../mod/looper.js';
import * as ER from '../mod/erzeugen.js';
import * as SY from '../mod/synth.js';
import { wavKodieren } from '../mod/wav.js';
import { HeinzProviders as PV } from '../../../lib/providers.js';
import { begleitungAuftrag, begleitungBereinigen } from '../mod/kimuster.js';

let nr = null, rec = null, abbruch = null, wavePuf = null, letzte = '', ziehen = null;
const lang = () => Heinz.lang === 'de' ? 'de' : 'en';
const laengenName = (b) => b === null ? t('l_frei') : b < 4 ? '1/' + Math.round(4 / b) : b === 4 ? t('l_takt') : t('l_takte', { n: b / 4 });

export const offen = () => nr !== null;
function hoerLabel() {
    const an = K.laeuft(-1);
    $('wave-play').textContent = (an ? '\u25A0 ' : '\u25B6 ') + t(an ? 'stoppen' : 'hoeren'); $('wave-play').classList.toggle('danger', an);
}
async function hoerUmschalten() { if (K.laeuft(-1)) { K.stoppPad(-1); return; } await K.starten(); const p = pad(nr), b = await laden(p.klang); K.vorhoeren(b, p); }
export function reiter(n) {
    document.querySelectorAll('#ed-tabs button').forEach((b) => { const an = +b.dataset.t === n; b.classList.toggle('on', an); b.setAttribute('aria-selected', an ? 'true' : 'false'); });
    document.querySelectorAll('.hp-tab').forEach((x) => x.classList.toggle('on', +x.dataset.t === n));
    if (n === 2) waveZeichnen();
}
export function oeffnen(n, tab) {
    nr = n; S.sel = n; $('editor').hidden = false; $('haupt').hidden = true; document.body.classList.add('hp-ed-offen');
    letzte = ''; reiter(tab || (pad(n).klang ? 2 : 1)); if (!pad(n).klang) quelleWahl('datei');
    zeichnen(); emit('sel');
}
export function schliessen() { if (rec) rec.stoppen(); K.stoppPad(-1); const war = nr !== null; nr = null; S.sel = null; $('editor').hidden = true; $('haupt').hidden = false; document.body.classList.remove('hp-ed-offen'); badge(null); if (war) { if (S.modus === 'bearbeiten') S.modus = 'spielen'; emit('sel'); } }   // Bearbeiten gilt nur für einen Editor-Besuch: nach „Fertig“ ist wieder SPIELEN aktiv

function quelleWahl(q) {
    document.querySelectorAll('#ed-q button').forEach((b) => b.classList.toggle('on', b.dataset.q === q));
    document.querySelectorAll('.hp-qp').forEach((p) => p.classList.toggle('on', p.dataset.p === q));
    if (q === 'ki') cloudStatus();
    if (q === 'lib') libFuellen();
}

/** Ablage: alle auf diesem Gerät gespeicherten Klänge (auch solche, die von keiner Taste mehr benutzt werden) einer Taste zuweisen. */
async function libFuellen() {
    const box = $('ed-lib'); box.textContent = '';
    const liste = (await SP.klangListe()).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    liste.forEach((r) => S.klaenge.set(r.id, r));
    if (!liste.length) { const p = document.createElement('p'); p.className = 'help'; p.textContent = t('libLeer'); box.appendChild(p); return; }
    const benutzt = new Set(Object.values(S.set.pads).map((p) => p.klang));
    liste.forEach((r) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'hp-libitem hp-c' + (r.ki ? (Number.isInteger(r.kat) ? r.kat : 3) : r.art === 'aufnahme' ? 2 : 1); b.dataset.id = r.id;
        const pk = document.createElement('i'); pk.className = 'hp-libpunkt';
        const ti = document.createElement('span'); ti.className = 'hp-libtitel'; ti.textContent = (r.ki ? 'KI \u00B7 ' : r.art === 'aufnahme' ? '\u25CF ' : '') + (r.name || t('klangAufnahme')) + (benutzt.has(r.id) ? '' : ' \u00B7 ' + t('libFrei'));
        const du = document.createElement('em'); du.className = 'hp-libdauer'; du.textContent = t('sek', { s: (r.dauer || 0).toFixed(1) });
        const pl = document.createElement('u'); pl.className = 'hp-libplay'; pl.textContent = '\u25B6';
        b.append(pk, ti, du, pl);
        b.addEventListener('click', async () => {
            const buf = await laden(r.id); if (!buf) { msg(t('dateiFehler'), 'warn'); return; }
            padSetzen(nr, Object.assign(katAus(r, nr), { klang: r.id, name: pad(nr).name || (r.name || '').slice(0, 24) }, r.art === 'import' ? { start: 0, ende: null } : autoZuschnitt(buf)));
            reiter(2); zeichnen();
        });
        box.appendChild(b);
    });
}

function waveZeichnen() {
    const c = $('ed-wave'), g = c.getContext('2d'), w = c.width, h = c.height;
    g.clearRect(0, 0, w, h);
    if (!wavePuf || nr === null) return;
    const css = getComputedStyle(document.documentElement), d = wavePuf.getChannelData(0), n = d.length, schritt = Math.max(1, Math.floor(n / w));
    g.fillStyle = css.getPropertyValue('--sub') || '#999';
    for (let x = 0; x < w; x++) {
        let mx = 0;
        for (let i = x * schritt, e = Math.min(n, i + schritt); i < e; i += Math.max(1, Math.floor(schritt / 8))) mx = Math.max(mx, Math.abs(d[i]));
        const bh = Math.max(1, mx * h * 0.95); g.fillRect(x, (h - bh) / 2, 1, bh);
    }
    const p = pad(nr), dur = wavePuf.duration, x0 = p.start / dur * w, x1 = (p.ende === null ? dur : p.ende) / dur * w;
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, x0, h); g.fillRect(x1, 0, w - x1, h);
    g.fillStyle = css.getPropertyValue('--acc') || '#8ab4f8'; g.fillRect(x0, 0, 4, h); g.fillRect(x1 - 4, 0, 4, h);
    const fx = (ms) => Math.min(x1 - x0, ms / 1000 / dur * w);   // Fades als Dreiecke auf der Auswahl
    g.fillStyle = 'rgba(255,255,255,.22)';
    if (p.fadeIn > 0) { const f = fx(p.fadeIn); g.beginPath(); g.moveTo(x0, h); g.lineTo(x0 + f, 0); g.lineTo(x0, 0); g.closePath(); g.fill(); }
    if (p.fadeOut > 0) { const f = fx(p.fadeOut); g.beginPath(); g.moveTo(x1, h); g.lineTo(x1 - f, 0); g.lineTo(x1, 0); g.closePath(); g.fill(); }
}

/** Kategorie (Farbe) beim ersten Klang einer Taste: KI violett, Aufnahme gelb; sonst bleibt die Wahl des Nutzers. */
function katAus(meta, n) { return pad(n).klang ? {} : (meta.ki ? { farbe: Number.isInteger(meta.kat) ? meta.kat : 3 } : meta.art === 'aufnahme' ? { farbe: 2 } : {}); }

/** Pad-Nummer und Kategoriefarbe im Master Deck (sichtbar, solange der Editor offen ist). */
export function badge(n) { const b = $('pad-badge'); if (n === null || n === undefined) { b.hidden = true; return; } b.hidden = false; b.textContent = String(n + 1); b.className = 'hp-padbadge hp-c' + pad(n).farbe; }

function werte() {
    const p = pad(nr), dur = wavePuf ? wavePuf.duration : 0, e = p.ende === null ? dur : p.ende, rate = p.tempo ? 1 : Math.pow(2, p.ton / 12);
    $('o-start').textContent = t('sek', { s: p.start.toFixed(2) });
    $('o-ende').textContent = t('sek', { s: e.toFixed(2) });
    $('o-vol').textContent = Math.round(p.vol * 100) + ' %';
    $('o-ton').textContent = t('halb', { n: (p.ton > 0 ? '+' : '') + p.ton });
    $('o-fin').textContent = t('ms', { ms: p.fadeIn }); $('o-fout').textContent = t('ms', { ms: p.fadeOut });
    const sek = Math.max(0, e - p.start) / rate, schlaege = sek * S.set.bpm / 60;
    const takteIst = schlaege / 4;
    document.querySelectorAll('.hp-bpmaus [data-takte]').forEach((b) => b.classList.toggle('on', !!wavePuf && Math.abs(takteIst - +b.dataset.takte) < 0.02 * +b.dataset.takte));   // zeigt, welche Länge das Set-Tempo gerade trifft
    $('ed-bpm-stand').textContent = wavePuf ? t('bpmStand', { bpm: S.set.bpm, takte: (Math.round(takteIst * 100) / 100).toString() }) : '';
    $('ed-zeit').textContent = wavePuf ? t('zeitInfo', { a: p.start.toFixed(2), b: e.toFixed(2), s: sek.toFixed(2), n: (Math.round(schlaege * 100) / 100), bpm: S.set.bpm }) : '';
}

export async function zeichnen() {
    if (nr === null) return;
    const p = pad(nr), meta = p.klang ? S.klaenge.get(p.klang) || null : null;
    $('ed-titel').textContent = t('padNr', { n: nr + 1 }) + (p.name ? ' \u00B7 ' + p.name : ''); badge(nr);
    $('ed-quellinfo').textContent = $('ed-klang').textContent;
    if (document.activeElement !== $('ed-name')) $('ed-name').value = p.name;
    document.querySelectorAll('#ed-farben button').forEach((b) => b.classList.toggle('on', +b.dataset.f === p.farbe));
    document.querySelectorAll('#ed-modus button').forEach((b) => b.classList.toggle('on', b.dataset.m === p.modus));
    document.querySelectorAll('#ed-laenge button').forEach((b) => b.classList.toggle('on', (b.dataset.l === '' ? null : +b.dataset.l) === p.laenge));
    $('ed-modus-h').textContent = t('h_' + p.modus);
    $('ed-laenge-h').textContent = p.laenge ? t('laengeHilfe', { bpm: S.set.bpm, sek: (p.laenge * 60 / S.set.bpm).toFixed(2) }) : t('laengeFrei');
    wavePuf = p.klang ? K.gepuffert(p.klang) : null;
    const dur = wavePuf ? wavePuf.duration : 0;
    const setze = (id, v) => { if (document.activeElement !== $(id)) $(id).value = String(v); };
    setze('ed-vol', Math.round(p.vol * 100)); setze('ed-ton', p.ton); $('ed-tempo').checked = p.tempo; setze('ed-fin', p.fadeIn); setze('ed-fout', p.fadeOut);
    ['wave-play', 'ed-stille', 'ed-slice'].forEach((id) => { $(id).disabled = !wavePuf; });
    document.querySelectorAll('.hp-bpmaus .pill').forEach((b) => { b.disabled = !wavePuf; });
    hoerLabel(); $('ed-slice-n').disabled = !wavePuf;
    $('ed-klang').textContent = !meta ? t('keinKlang')
        : (meta.ki ? t('klangKI', { modell: meta.modell }) : meta.art === 'aufnahme' ? t('klangAufnahme') : t('klangDatei', { name: meta.name || '' })) + ' · ' + t('sek', { s: (meta.dauer || 0).toFixed(1) });
    $('ed-quellinfo').textContent = $('ed-klang').textContent; $('ed-slice').textContent = t('slice', { n: $('ed-slice-n').value });
    werte(); waveZeichnen();
}

/** Neuer Klang: Stille an Anfang und Ende wird als Zuschnitt vorbelegt (Rohdatei bleibt unverändert). */
function autoZuschnitt(buf) { const g = stilleGrenzen(buf.getChannelData(0), buf.sampleRate, 0.03, 0.01); return g ? { start: g.start, ende: g.ende >= buf.duration - 0.01 ? null : g.ende } : { start: 0, ende: null }; }

async function klangSpeichern(blob, meta) {
    const ab = await blob.arrayBuffer();
    await K.starten();
    const buf = await K.dekodieren(ab);   // wirft bei Nicht-Audio
    if (buf.duration > GRENZEN.loopSekunden) { const e = new Error('lang'); e.lang = buf.duration; throw e; }
    const id = await SP.klangLegen(blob, Object.assign({ dauer: buf.duration, rate: buf.sampleRate, kanaele: buf.numberOfChannels }, meta));
    K.merke(id, buf);
    S.klaenge.set(id, Object.assign({ id, dauer: buf.duration, rate: buf.sampleRate, kanaele: buf.numberOfChannels, kosten: null }, meta));
    const beats = (meta.takte || 0) * 4, zu = meta.takte ? { start: 0, ende: null, modus: 'schleife', laenge: LAENGEN.includes(beats) ? beats : null } : meta.art === 'import' ? { start: 0, ende: null } : autoZuschnitt(buf);   // Takt-Aufnahme: nicht zuschneiden, genau n Takte als Schleife
    padSetzen(nr, Object.assign(katAus(meta, nr), { klang: id, name: pad(nr).name || (meta.name || '').slice(0, 24) }, zu));
    reiter(2);
    if (buf.duration > GRENZEN.padSekunden) msg(t('dateiLang', { s: Math.round(buf.duration) }), 'warn'); else msg(t('gespeichert'), '');
    zeichnen();
    return id;
}

async function dateiWahl(f) {
    if (!f) return;
    try { await klangSpeichern(f, { name: f.name.replace(/\.[^.]+$/, ''), art: 'import', ki: false }); }
    catch (e) { msg(e && e.lang ? t('dateiZuLang', { s: Math.round(e.lang), m: GRENZEN.loopSekunden }) : t('dateiFehler'), 'warn'); }
}

let mikTakte = (() => { try { const v = localStorage.getItem('hp-mik-takte'); return v !== null && [0, 4, 8, 16].includes(+v) ? +v : 4; } catch (e) { return 4; } })();
let mikVor = (() => { try { const v = localStorage.getItem('hp-vorlauf'); return v !== null && [0, 1, 2].includes(+v) ? +v : 1; } catch (e) { return 1; } })();
function mikTakteMarken() { document.querySelectorAll('#ed-mik-vor button').forEach((b) => b.classList.toggle('on', +b.dataset.v === mikVor)); document.querySelectorAll('#ed-mik-takte button').forEach((b) => b.classList.toggle('on', +b.dataset.n === mikTakte)); }
let mikPhase = 'wartet', stoppAngefragt = false;
async function mikroTakt() {   // Looper-Aufnahme: startet auf dem nächsten Taktanfang, endet nach genau n Takten, danach spielt der Loop im Takt
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { msg(t('aufnahmeNein'), 'warn'); return; }
    const takte = mikTakte, vor = mikVor, nr0 = nr, klickAlt = S.set.klick, beatS = 60 / S.set.bpm, takt = () => K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: klickAlt });
    const aus = () => { $('ed-mik').classList.remove('danger'); $('ed-mik').textContent = t('aufnehmen'); takt(); };
    let phase = null; stoppAngefragt = false; mikPhase = 'wartet';
    try {
        await K.starten(); takt(); K.taktStart();
        if (vor > 0) K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: true });   // beim Einzählen immer hörbarer Klick
        const mitLoop = !!K.schleifenZyklus();
        rec = await LP.aufnehmen({ takte, bpm: S.set.bpm, latenzMs: latenzMs(), vorlauf: vor, genau: true, wiederholen: true, bei: (p) => {
            if (phase !== p.phase) { phase = p.phase; mikPhase = p.phase; if (p.phase === 'laeuft') takt(); }   // Klick nur zum Einzählen erzwungen, danach wie eingestellt
            const b = Math.min(takte, Math.floor(p.pos * takte) + 1);
            $('ed-mik').textContent = p.phase === 'wartet' ? '\u25A0 ' + (mitLoop ? t('mikWartLoop') : t('mikWartet', { n: Math.max(1, Math.ceil(p.rest / beatS - 0.02)) })) : stoppAngefragt ? t('mikFertig') : '\u25CF ' + (p.fertige >= 1 ? t('mikTake', { k: p.durchlauf, b, n: takte, g: p.fertige }) : t('mikTake0', { b, n: takte }));
        } });
        $('ed-mik').classList.add('danger');
        const r = await rec.fertig; rec = null; aus();
        await klangSpeichern(new Blob([wavKodieren([r.daten], r.rate)], { type: 'audio/wav' }), { name: t('klangAufnahme'), art: 'aufnahme', ki: false, takte });
        const pd = pad(nr0), buf = K.gepuffert(pd.klang); if (buf && pd.modus === 'schleife') K.druecken(nr0, pd, buf, { einrasten: true });   // Loop-Gefühl: läuft gleich im Takt weiter
    } catch (e) {
        rec = null; aus(); const c = e && e.message; if (c === 'ABBRUCH') return;
        msg(['MIC', 'LEISE', 'TAKT'].includes(c) ? t('loFehler_' + c) : t('aufnahmeFehler', { e: (e && e.name) || c || 'error' }), 'warn');
    }
}

async function mikro() {
    if (rec) { if (rec.stoppen && rec.startZeit !== undefined && mikPhase === 'laeuft') { stoppAngefragt = true; rec.stoppen(); } else if (rec.abbrechen) rec.abbrechen(); else rec.stoppen(); return; }
    if (mikTakte > 0) { mikroTakt(); return; }
    if (!AUF.unterstuetzt()) { msg(t('aufnahmeNein'), 'warn'); return; }
    try {
        K.starten();
        rec = await AUF.aufnehmen({ maxS: GRENZEN.aufnahmeSekunden, bei: (s) => { $('ed-mik').textContent = '■ ' + t('aufnahmeStop', { s: Math.floor(s) }); } });
        $('ed-mik').textContent = '■ ' + t('aufnahmeStop', { s: 0 }); $('ed-mik').classList.add('danger');
        const blob = await rec.fertig; rec = null;
        $('ed-mik').classList.remove('danger'); $('ed-mik').textContent = t('aufnehmen');
        await klangSpeichern(blob, { name: t('klangAufnahme'), art: 'aufnahme', ki: false });
    } catch (e) {
        rec = null; $('ed-mik').classList.remove('danger'); $('ed-mik').textContent = t('aufnehmen');
        msg(e && e.lang ? t('dateiZuLang', { s: Math.round(e.lang), m: GRENZEN.loopSekunden }) : t('aufnahmeFehler', { e: (e && e.name) || 'error' }), 'warn');
    }
}

async function cloudStatus() {
    const z = ER.zustand(), m = $('cl-modell').value || ER.MODELLE[0].id, p = await ER.preis(m);
    $('cl-preis').textContent = p.usd === null ? t('preisUnbekannt') : t('preisBekannt', { usd: usd(p.usd) });
    $('cl-go').textContent = p.usd === null ? t('erzeugen') : t('erzeugenPreis', { usd: usd(p.usd) });
    const hin = !z.online ? t('hinOnline') : !z.schluessel ? t('hinKey') : '';
    if (!abbruch) $('cl-status').textContent = hin || letzte;
    $('cl-go').disabled = !!abbruch || !z.online || !z.schluessel;
}

let vorlage = null;   // gewählte Vorlage (Name und Farbe der Taste)
const tonart = () => $('cl-tonart').value;
function vorlagenFuellen() {
    const v = $('cl-vorlage'), de = Heinz.lang === 'de', alt = v.value; v.textContent = '';
    const o0 = document.createElement('option'); o0.value = ''; o0.textContent = t('vorlageKeine'); v.appendChild(o0);
    ['drums', 'loop', 'vocal'].forEach((k) => {
        const g = document.createElement('optgroup'); g.label = t('vl_' + k);
        VORLAGEN.filter((x) => x.kat === k).forEach((x) => {
            const o = document.createElement('option'); o.value = x.id; o.textContent = de ? x.de : x.en; g.appendChild(o);
        });
        v.appendChild(g);
    });
    v.value = alt; if (v.value !== alt) v.value = '';
    chipsFuellen();
    const ton = $('cl-tonart'), tAlt = ton.value; ton.textContent = '';
    TONARTEN.forEach((n) => ['dur', 'moll'].forEach((a) => { const o = document.createElement('option'); o.value = n + ' ' + (a === 'dur' ? 'major' : 'minor'); o.textContent = n + ' ' + t(a); ton.appendChild(o); }));
    ton.value = tAlt || 'C major'; if (!ton.value) ton.selectedIndex = 0;
    [['sy-kit', SY.KIT_STILE], ['sy-bass', SY.BASS_TYPEN]].forEach(([id, l]) => { const s = $(id), alt2 = s.value; s.textContent = ''; l.forEach((x) => { const o = document.createElement('option'); o.value = x.id; o.textContent = de ? x.de : x.en; s.appendChild(o); }); if (alt2) s.value = alt2; });
}
function chipsFuellen() {
    const box = $('ki-chips'); if (!box) return; box.textContent = ''; const de = Heinz.lang === 'de';
    VORLAGEN.filter((x) => x.modus === 'generate').forEach((x) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'hp-chip hp-c' + KAT[x.kat] + ($('cl-vorlage').value === x.id ? ' on' : ''); b.dataset.id = x.id; b.setAttribute('role', 'option'); b.textContent = de ? x.de : x.en;
        b.addEventListener('click', () => { $('cl-vorlage').value = $('cl-vorlage').value === x.id ? '' : x.id; vorlageWahl(); });
        box.appendChild(b);
    });
}
function vorlageWahl() {
    chipsFuellen();
    vorlage = VORLAGEN.find((x) => x.id === $('cl-vorlage').value) || null;
    if (!vorlage) return;
    $('cl-text').value = vorlageText(vorlage, S.set.bpm, tonart()); $('cl-ohne').checked = vorlage.ohneGesang;
    cloudStatus();
}
async function erzeugen() {
    const text = vorlage ? $('cl-text').value.trim() : bpmEinfuegen($('cl-text').value.trim(), S.set.bpm);
    if (!text) { letzte = t('fehler_BAD_REQUEST'); cloudStatus(); return; }
    letzte = '';
    abbruch = new AbortController(); $('cl-stop').hidden = false; $('cl-go').disabled = true; $('cl-status').textContent = t('laeuft');
    const m = $('cl-modell').value, n = nr;
    try {
        const r = await ER.erzeugen({ modell: m, text, ohneGesang: $('cl-ohne').checked, signal: abbruch.signal });
        const ab = await r.blob.arrayBuffer(); await K.starten(); const buf = await K.dekodieren(ab.slice(0));
        if (buf.duration > GRENZEN.loopSekunden) throw Object.assign(new Error('lang'), { lang: buf.duration });
        const id = await SP.klangLegen(r.blob, { name: (vorlage ? (Heinz.lang === 'de' ? vorlage.de : vorlage.en) : text).slice(0, 40), art: 'erzeugt', ki: true, modell: m, prompt: r.prompt, kosten: r.usd === null ? null : r.usd, dauer: buf.duration, rate: buf.sampleRate, kanaele: buf.numberOfChannels });
        K.merke(id, buf);
        S.klaenge.set(id, { id, name: (vorlage ? (Heinz.lang === 'de' ? vorlage.de : vorlage.en) : text).slice(0, 40), art: 'erzeugt', ki: true, modell: m, prompt: r.prompt, kosten: r.usd, dauer: buf.duration, rate: buf.sampleRate, kanaele: buf.numberOfChannels });
        nr = n; padSetzen(n, Object.assign(katAus({ ki: true, kat: vorlage ? KAT[vorlage.kat] : null }, n), { klang: id, name: pad(n).name || (vorlage ? (Heinz.lang === 'de' ? vorlage.de : vorlage.en) : text).slice(0, 24) }, autoZuschnitt(buf)));
        letzte = t('erzeugtOk', { modell: m }); reiter(2); zeichnen();
    } catch (e) {
        letzte = '';
        if (e && (e.name === 'AbortError')) letzte = '';
        else if (e && e.lang) letzte = t('dateiZuLang', { s: Math.round(e.lang), m: GRENZEN.loopSekunden });
        else { const c = e && /recit/i.test(String((e && e.message) || '')) ? 'RECITATION' : e && e.code; letzte = ['RECITATION', 'ONLINE_BLOCKED', 'NO_KEY', 'NO_AUDIO', 'SOUND_UNSUPPORTED', 'BAD_REQUEST'].includes(c) ? t('fehler_' + c) : t('fehler_x', { m: (e && e.message) || '?' }); }
    }
    abbruch = null; $('cl-stop').hidden = true; cloudStatus();
}

/** Auto-Slice: teilt den Ausschnitt in N gleiche Teile; Teil 1 bleibt auf diesem Pad, die übrigen belegen die nächsten leeren Pads dieser Bank. */
function slicen() {
    if (!wavePuf) return;
    const n = parseInt($('ed-slice-n').value, 10), p = pad(nr), ende = p.ende === null ? wavePuf.duration : p.ende, teile = sliceGrenzen(p.start, ende, n);
    const bankEnde = (Math.floor(nr / GRENZEN.bank) + 1) * GRENZEN.bank, frei = [];
    for (let i = nr + 1; i < bankEnde && frei.length < n - 1; i++) if (padLeer(i)) frei.push(i);
    if (frei.length < n - 1) { msg(t('sliceZuWenig', { n: n - 1, f: frei.length }), 'warn'); return; }
    const basis = (p.name || t('klangAufnahme')).slice(0, 20);
    padSetzen(nr, { start: teile[0].start, ende: teile[0].ende, modus: 'einmal', name: basis + ' 1' });
    frei.forEach((i, k) => padSetzen(i, { klang: p.klang, farbe: p.farbe, modus: 'einmal', start: teile[k + 1].start, ende: teile[k + 1].ende, name: basis + ' ' + (k + 2) }));
    msg(t('sliceOk', { n }), '');
}

function ziehenInit() {
    const c = $('ed-wave'), dur = () => (wavePuf ? wavePuf.duration : 0);
    const pos = (e) => { const r = c.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * dur(); };
    c.addEventListener('pointerdown', (e) => {
        if (!wavePuf) return;
        const p = pad(nr), v = pos(e), a = p.start, b = p.ende === null ? dur() : p.ende;
        ziehen = Math.abs(v - a) <= Math.abs(v - b) ? 'start' : 'ende';
        c.setPointerCapture(e.pointerId); e.preventDefault();
        bewegen(e);
    });
    function bewegen(e) {
        if (!ziehen) return;
        const p = pad(nr), v = pos(e), a = p.start, b = p.ende === null ? dur() : p.ende;
        if (ziehen === 'start') padSetzen(nr, { start: Math.min(v, b - 0.02) });
        else padSetzen(nr, { ende: Math.max(v, a + 0.02) >= dur() - 0.005 ? null : Math.max(v, a + 0.02) });
    }
    c.addEventListener('pointermove', bewegen);
    const aus = () => { ziehen = null; }; c.addEventListener('pointerup', aus); c.addEventListener('pointercancel', aus);
}

export function init() {
    const farben = $('ed-farben');
    for (let i = 0; i < FARBEN; i++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'hp-f hp-c' + i; b.dataset.f = i; b.setAttribute('aria-label', t('kat' + i)); b.title = t('kat' + i); b.addEventListener('click', () => padSetzen(nr, { farbe: i })); farben.appendChild(b); }
    MODI.forEach((m) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.m = m; b.addEventListener('click', () => padSetzen(nr, { modus: m })); $('ed-modus').appendChild(b); });
    LAENGEN.forEach((l) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.l = l === null ? '' : String(l); b.addEventListener('click', () => padSetzen(nr, { laenge: l })); $('ed-laenge').appendChild(b); });
    ER.MODELLE.forEach((m) => { const o = document.createElement('option'); o.value = m.id; $('cl-modell').appendChild(o); });
    const texte = () => {
        Array.from($('cl-modell').options).forEach((o, i) => { o.textContent = ER.MODELLE[i].label[lang()]; });
        document.querySelectorAll('#ed-modus button').forEach((b) => { b.textContent = t('m_' + b.dataset.m); });
        document.querySelectorAll('#ed-laenge button').forEach((b) => { b.textContent = laengenName(b.dataset.l === '' ? null : +b.dataset.l); });
        $('cl-text').placeholder = t('beschrPh'); if (!rec) $('ed-mik').textContent = t('aufnehmen');
        document.querySelectorAll('.hp-bpmaus [data-takte]').forEach((b) => { b.textContent = b.dataset.takte === '1' ? t('l_takt') : t('l_takte', { n: b.dataset.takte }); });
    };
    texte(); vorlagenFuellen(); Heinz.onLang(() => { texte(); vorlagenFuellen(); zeichnen(); });
    $('cl-vorlage').addEventListener('change', vorlageWahl);
    // Synth: Kit oder Bass rendern, als Klänge ablegen, auf freie Tasten der aktuellen Bank legen
    const fuellen = (el, art) => async () => {
        const bedarf = art === 'kit' ? 8 : 12; let frei = [], bank = S.bank;
        for (let k = 0; k < 4; k++) {   // aktuelle Bank zuerst, sonst die nächste mit genug freien Tasten
            const b = (S.bank + k) % 4, von = b * GRENZEN.bank, f = []; for (let i = 0; i < GRENZEN.bank; i++) if (padLeer(von + i)) f.push(von + i);
            if (f.length >= bedarf) { frei = f; bank = b; break; }
        }
        if (frei.length < bedarf) { msg(t('syZuWenig', { n: bedarf }), 'warn'); return; }
        el.disabled = true; msg(t('syLaeuft'), '');
        try {
            await K.starten(); const ctx = K.kontext();
            const liste = art === 'kit' ? await SY.drumKit($('sy-kit').value) : await SY.bassBank($('sy-bass').value, parseInt($('sy-wurzel').value, 10));
            for (let i = 0; i < liste.length; i++) {
                const k = liste[i], buf = ctx.createBuffer(1, k.daten.length, k.rate); buf.copyToChannel(k.daten, 0);
                const blob = new Blob([wavKodieren([k.daten], k.rate)], { type: 'audio/wav' }), meta = { name: k.name, art: 'synth', dauer: buf.duration, rate: k.rate, kanaele: 1 };
                const id = await SP.klangLegen(blob, meta); K.merke(id, buf); S.klaenge.set(id, Object.assign({ id }, meta));
                padSetzen(frei[i], { klang: id, name: k.name, farbe: k.farbe, modus: 'einmal', start: 0, ende: null, laenge: null, vol: 0.85 });
            }
            msg(t('syFertig', { n: liste.length, a: frei[0] + 1, b: frei[liste.length - 1] + 1 }), ''); schliessen();
            if (bank !== S.bank) { S.bank = bank; sichern(); document.dispatchEvent(new Event('hp-bank-gewechselt')); }
        } catch (e) { msg(t('fehler_x', { m: (e && e.message) || '?' }), 'warn'); } finally { el.disabled = false; }
    };
    $('sy-kit-go').addEventListener('click', fuellen($('sy-kit-go'), 'kit')); $('sy-bass-go').addEventListener('click', fuellen($('sy-bass-go'), 'bass'));
    $('ki-passend').addEventListener('click', async () => {   // das lokale Modell baut den Prompt aus Tempo, Tonart und den Namen der Tasten (nie ein Online-Modell)
        const d = PV.chatDefault(), pv = d.model ? PV.get(d.provider) : null;
        if (!d.model) { msg(t('muKeinModell'), 'warn'); return; } if (!pv || !pv.local) { msg(t('muNurLokal'), 'warn'); return; }
        const namen = Object.keys(S.set.pads).map((k) => S.set.pads[k]).filter((p) => p.klang && p.name).map((p) => p.name).slice(0, 12);
        const a = begleitungAuftrag({ bpm: S.set.bpm, tonart: tonart(), pads: namen }), b = $('ki-passend'); b.disabled = true; msg(t('kiPassendLaeuft'), '');
        try {
            try { await PV.prepare(d.provider, d.model); } catch (e) { /* die Anfrage meldet es */ }
            const rt = PV.runtime(d.provider, d.model) || {};
            const r = await PV.chat(d.provider, { model: d.model, system: a.system, messages: [{ role: 'user', content: a.user }], timeoutMs: 60000, options: Object.assign({}, rt.options || {}, { temperature: 0.6, num_predict: 120 }), keepAlive: rt.keepAlive });
            const text = begleitungBereinigen(r.text); if (!text) { msg(t('muModellFehler'), 'warn'); return; }
            vorlage = null; $('cl-text').value = text; msg('', '');
        } catch (e) { msg(t('muModellFehler'), 'warn'); } finally { b.disabled = false; }
    });
    $('cl-tonart').addEventListener('change', () => { if (vorlage) vorlageWahl(); });
    quelleWahl('datei');
    document.querySelectorAll('#ed-q button').forEach((b) => b.addEventListener('click', () => quelleWahl(b.dataset.q)));
    $('ed-zu').addEventListener('click', schliessen);
    $('ed-name').addEventListener('input', () => { S.set.pads[String(nr)] = Object.assign({}, pad(nr), { name: $('ed-name').value.slice(0, 24) }); sichern(); emit('pad'); });
    $('ed-datei-btn').addEventListener('click', () => $('ed-datei').click());
    $('ed-datei').addEventListener('change', () => { const f = $('ed-datei').files[0]; $('ed-datei').value = ''; dateiWahl(f); });
    $('ed-mik').addEventListener('click', mikro);
    document.querySelectorAll('#ed-mik-takte button').forEach((b) => b.addEventListener('click', () => { if (rec) return; mikTakte = +b.dataset.n; try { localStorage.setItem('hp-mik-takte', String(mikTakte)); } catch (e) { /* ohne Speicher */ } mikTakteMarken(); }));
    document.querySelectorAll('#ed-mik-vor button').forEach((b) => b.addEventListener('click', () => { if (rec) return; mikVor = +b.dataset.v; try { localStorage.setItem('hp-vorlauf', String(mikVor)); } catch (e) { /* ohne Speicher */ } mikTakteMarken(); }));
    mikTakteMarken();
    $('ed-leeren').addEventListener('click', () => { K.stoppPad(-1); delete S.set.pads[String(nr)]; sichern(); emit('pad'); reiter(1); quelleWahl('datei'); zeichnen(); msg(t('entferntInfo'), ''); });
    document.querySelectorAll('#ed-tabs button').forEach((b) => b.addEventListener('click', () => reiter(+b.dataset.t)));
    $('ed-slice-n').addEventListener('change', () => { $('ed-slice').textContent = t('slice', { n: $('ed-slice-n').value }); });
    $('ed-slice').addEventListener('click', slicen);
    $('ed-stille').addEventListener('click', () => {
        if (!wavePuf) return;
        const g = stilleGrenzen(wavePuf.getChannelData(0), wavePuf.sampleRate, 0.03, 0.01);
        if (!g) { msg(t('stilleKeine'), 'warn'); return; }
        padSetzen(nr, { start: g.start, ende: g.ende >= wavePuf.duration - 0.01 ? null : g.ende });
    });
    document.querySelectorAll('.hp-bpmaus [data-takte]').forEach((b) => b.addEventListener('click', () => {
        if (!wavePuf) return;
        const p = pad(nr), e = p.ende === null ? wavePuf.duration : p.ende, sek = (e - p.start) / (p.tempo ? 1 : Math.pow(2, p.ton / 12)), bpm = bpmAus(sek, +b.dataset.takte);
        if (bpm === null) { msg(t('bpmAusserhalb', { bpm: Math.round(+b.dataset.takte * 240 / sek) }), 'warn'); return; }
        S.set.bpm = Math.round(bpm); sichern(); emit('pad'); msg(t('bpmGesetzt', { bpm: S.set.bpm }), '');
    }));
    const reg = (id, fn) => $(id).addEventListener('input', () => { fn(parseFloat($(id).value)); });
    reg('ed-vol', (v) => padSetzen(nr, { vol: v / 100 }));
    reg('ed-ton', (v) => padSetzen(nr, { ton: v }));
    $('ed-tempo').addEventListener('change', () => padSetzen(nr, { tempo: $('ed-tempo').checked }));
    reg('ed-fin', (v) => padSetzen(nr, { fadeIn: v }));
    reg('ed-fout', (v) => padSetzen(nr, { fadeOut: v }));
    ziehenInit();
    $('wave-play').addEventListener('click', hoerUmschalten);
    K.beiZustand((n) => { if (n === -1 && nr !== null) hoerLabel(); });
    beiAenderung((was) => { if (nr !== null && (was === 'pad' || was === 'set')) zeichnen(); });
    $('cl-modell').addEventListener('change', cloudStatus);
    $('cl-go').addEventListener('click', erzeugen);
    $('cl-stop').addEventListener('click', () => { if (abbruch) abbruch.abort(); });
}
