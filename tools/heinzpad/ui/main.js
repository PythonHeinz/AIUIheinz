/* tools/heinzpad/ui/main.js – heinzPAD: Tastenfeld (4 Bänke × 16), Sets, Stopp für alles, Spiel-/Bearbeitungsmodus. */
import { Heinz, HeinzStore, $ } from './base.js';
import { D } from './i18n.js';
import { S, KEY, t, msg, beiAenderung, emit, sichern, sofort, pad, padSetzen, padNr, padLeer, K, SP, GRENZEN, setVorladen, speicherInfo, usd, laden, latenzMs } from './state.js';
import { neuesSet, setBereinigen, exportBauen, importPruefen, RASTER } from '../mod/set.js';
import * as Muster from './muster.js';
import * as Looper from './looper.js';
import * as Song from './song.js';
import * as Kopf from './kopf.js';
import * as Werk from './werk.js';
import * as Buendel from './buendel.js';
import * as LAT from '../mod/latenz.js';
import * as Editor from './editor.js';

function applyI18n() {
    document.documentElement.lang = Heinz.lang;
    document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = t(e.getAttribute('data-i')); });
    document.querySelectorAll('[data-ia]').forEach((e) => { e.setAttribute('aria-label', t(e.getAttribute('data-ia'))); });
    document.querySelectorAll('[data-ph]').forEach((e) => { e.placeholder = t(e.getAttribute('data-ph')); });
    document.title = 'AIUIheinz · ' + t('title');
}

const MODIKON = { einmal: '\u25B6', halten: '\u270B', schleife: '\u21BB', 'ein-aus': '\u23FB' };
function raster() {
    const g = $('grid'); g.textContent = '';
    for (let i = 0; i < GRENZEN.bank; i++) {
        const nr = padNr(i), p = pad(nr), b = document.createElement('button');
        b.type = 'button'; b.className = 'hp-pad hp-c' + p.farbe + (p.klang ? '' : ' leer') + (S.sel === nr || (S.kontext === nr && S.modus === 'spielen') ? ' sel' : '') + (p.stumm ? ' stumm' : '') + (K.laeuft(nr) ? ' an' : '');
        b.dataset.nr = nr; b.setAttribute('aria-label', t('padNr', { n: nr + 1 }) + (p.name ? ': ' + p.name : ''));
        const n = document.createElement('i'); n.textContent = String(i + 1);
        const l = document.createElement('span'); l.textContent = p.klang ? (p.name || '') : '+';
        const ic = document.createElement('em'); ic.className = 'hp-m'; ic.textContent = p.klang ? MODIKON[p.modus] : ''; ic.title = p.klang ? t('m_' + p.modus) : '';
        b.append(n, l, ic);
        if (p.klang) { const f = document.createElement('u'); f.className = 'hp-fort'; f.setAttribute('aria-hidden', 'true'); b.appendChild(f); }
        const meta = p.klang && S.klaenge.get(p.klang);
        if (meta && meta.ki) { const k = document.createElement('em'); k.className = 'hp-ki'; k.textContent = 'KI'; b.appendChild(k); }
        g.appendChild(b);
    }
}
function banken() {
    const h = $('banken'); h.textContent = '';
    for (let b = 0; b < 4; b++) {
        const x = document.createElement('button'); x.type = 'button'; x.textContent = 'ABCD'[b]; x.setAttribute('aria-label', t('bank', { b: 'ABCD'[b] }));
        x.className = S.bank === b ? 'on' : ''; x.addEventListener('click', () => { S.bank = b; Editor.schliessen(); sichern(); raster(); banken(); if (S.ansicht === 'seq') Muster.zeichnen(); kontext(); });
        h.appendChild(x);
    }
}
function modus() {
    document.querySelectorAll('#modus button').forEach((b) => b.classList.toggle('on', b.dataset.m === S.modus));
    document.querySelectorAll('#ansicht button').forEach((b) => b.classList.toggle('on', b.dataset.a === S.ansicht));
    const seq = S.ansicht === 'seq';
    document.body.dataset.modus = S.modus; document.body.dataset.ansicht = S.ansicht;
    const lo = S.ansicht === 'looper', so = S.ansicht === 'song';
    $('muster').hidden = !seq; $('grid').hidden = seq || lo || so; $('mu-play').hidden = !seq; $('looper').hidden = !lo; $('song').hidden = !so;
    if (lo) Looper.zeichnen();
    if (so) Song.zeichnen();
    if (seq) Muster.zeichnen();
    kontext();
}
/** Kontextleiste (Pads-Ansicht, immer sichtbar): zuletzt angetippte Taste; Lautstärke, Stumm und EDIT PAD. */
function kontext() {
    const nr = S.kontext, p = Number.isInteger(nr) ? pad(nr) : null, an = !!(p && p.klang), box = $('kontext');
    box.hidden = S.ansicht !== 'pads'; box.classList.toggle('leer', !an);
    box.className = box.className.replace(/\bhp-c\d\b/g, '').trim() + (an ? ' hp-c' + p.farbe : '');
    $('k-name').textContent = an ? t('kName', { n: nr + 1 }) + (p.name ? ' \u00B7 ' + p.name : '') : t('kLeer');
    $('k-voltext').textContent = t('kLaut'); ['k-vol', 'k-mute', 'k-edit'].forEach((id) => { $(id).disabled = !an; });
    if (!an) return;
    if (document.activeElement !== $('k-vol')) $('k-vol').value = String(Math.round(p.vol * 100));
    $('k-mute').classList.toggle('on', p.stumm); $('k-mute').setAttribute('aria-pressed', p.stumm ? 'true' : 'false');
}
function bpmSetzen(v) {
    S.set.bpm = Math.min(GRENZEN.bpmMax, Math.max(GRENZEN.bpmMin, Math.round((isFinite(v) ? v : 120) * 10) / 10)); setLeiste(); sichern();
}
const taps = [];
function tapTempo() {
    const jetzt = performance.now();
    if (taps.length && jetzt - taps[taps.length - 1] > 2000) taps.length = 0;
    taps.push(jetzt); if (taps.length > 7) taps.shift();
    if (taps.length >= 3) bpmSetzen(60000 / ((taps[taps.length - 1] - taps[0]) / (taps.length - 1)));
}
function setLeiste() {
    $('set-titel').textContent = S.set.name;
    const w = $('set-wahl'); w.textContent = '';
    S.sets.forEach((s) => { const o = document.createElement('option'); o.value = s.id; o.textContent = s.name; if (s.id === S.set.id) o.selected = true; w.appendChild(o); });
    if (document.activeElement !== $('set-name')) $('set-name').value = S.set.name;
    $('set-bpm').value = String(S.set.bpm); if (document.activeElement !== $('bpm-wert')) $('bpm-wert').value = String(S.set.bpm); $('set-quant').checked = S.set.quant;
    $('snap').classList.toggle('on', S.set.quant); $('snap').setAttribute('aria-pressed', S.set.quant ? 'true' : 'false');
    const i = speicherInfo();
    $('set-info').textContent = t('info', { p: i.pads, k: i.klaenge, mb: i.mb }) + (i.mb > GRENZEN.speicherWarnMB ? ' · ' + t('warnRAM', { mb: i.mb }) : '');
    $('kosten-summe').textContent = i.kosten > 0 ? t('kosten', { usd: usd(i.kosten) }) : '';
    $('set-raster').value = String(S.set.raster); $('set-klick').checked = S.set.klick;
    K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: S.set.klick });
}

async function setWechseln(s) {
    await sofort();
    K.stoppAlles(); Editor.schliessen(); S.set = s; S.bank = Math.min(S.bank, 3);
    sichern(); setLeiste(); raster(); banken();
    await setVorladen(); raster(); setLeiste();
}
async function listeLaden() { S.sets = (await SP.setListe()).map(setBereinigen).sort((a, b) => a.name.localeCompare(b.name)); }
async function klaengeLaden() { S.klaenge = new Map((await SP.klangListe()).map((r) => [r.id, r])); }
async function neuesSetAnlegen(teil) {
    await sofort();
    const s = Object.assign(neuesSet(t('setNeuName', { n: S.sets.length + 1 })), teil || {});
    await SP.setLegen(s); await listeLaden(); await setWechseln(S.sets.find((x) => x.id === s.id));
}

function padEreignisse() {
    const g = $('grid'), halten = new Map();
    g.addEventListener('contextmenu', (e) => e.preventDefault());
    g.addEventListener('pointerdown', (e) => {   // nur gefüllte Tasten im Spielen lösen sofort aus; Bearbeiten und leere Tasten öffnen erst beim Loslassen (click), damit Scrollen nichts öffnet
        const b = e.target.closest('.hp-pad'); if (!b) return;
        const nr = +b.dataset.nr, p = pad(nr);
        K.starten();   // Kontext bei der ersten Berührung erzeugen/wecken, ohne zu warten
        if (S.modus === 'bearbeiten' || !p.klang) return;
        e.preventDefault();
        if (S.kontext !== nr) { S.kontext = nr; raster(); kontext(); }   // zuletzt angetippte Taste steht in der Kontextleiste
        const buf = K.gepuffert(p.klang);
        if (buf) { K.druecken(nr, p, buf); if (p.modus === 'halten') halten.set(e.pointerId, nr); }
        else laden(p.klang).then((bb) => { if (bb) K.druecken(nr, p, bb); });
    });
    g.addEventListener('click', (e) => {
        const b = e.target.closest('.hp-pad'); if (!b) return;
        const nr = +b.dataset.nr;
        if (S.modus === 'bearbeiten' || !pad(nr).klang) { Editor.oeffnen(nr); raster(); kontext(); }
    });
    const los = (e) => { if (halten.has(e.pointerId)) { K.loslassen(halten.get(e.pointerId)); halten.delete(e.pointerId); } };
    g.addEventListener('pointerup', los); g.addEventListener('pointercancel', los); g.addEventListener('pointerleave', los);
}

function exportieren() {
    (async () => {
        const ids = Array.from(new Set(Object.values(S.set.pads).map((p) => p.klang).filter(Boolean))), klaenge = [];
        for (const id of ids) {
            const r = await SP.klangHolen(id); if (!r) continue;
            const data = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1] || ''); f.onerror = no; f.readAsDataURL(r.blob); });
            klaenge.push({ id, name: r.name, art: r.art, ki: r.ki, modell: r.modell, prompt: r.prompt, mime: r.mime, data });
        }
        const blob = new Blob([JSON.stringify(exportBauen(S.set, klaenge))], { type: 'application/json' }), a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = (S.set.name.replace(/[^\w\-]+/g, '_') || 'set') + '.heinzpad.json'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000); msg(t('exportOk'), '');
    })().catch(() => msg(t('importFehler'), 'warn'));
}
async function importieren(datei) {
    if (!datei) return;
    let r;
    try { r = importPruefen(JSON.parse(await datei.text())); } catch (e) { r = { ok: false }; }
    if (!r.ok) { msg(t('importFehler'), 'warn'); return; }
    const karte = {};
    for (const k of r.klaenge) {
        const bin = atob(k.data.replace(/\s/g, '')), u = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        const blob = new Blob([u], { type: k.mime });
        let dauer = 0, rate = 0, kan = 0;
        try { await K.starten(); const b = await K.dekodieren(u.buffer.slice(0)); dauer = b.duration; rate = b.sampleRate; kan = b.numberOfChannels; } catch (e) { continue; }
        karte[k.id] = await SP.klangLegen(blob, { name: k.name, art: k.art, ki: k.ki, modell: k.modell, prompt: k.prompt, dauer, rate, kanaele: kan });
    }
    Object.keys(r.set.pads).forEach((i) => { const p = r.set.pads[i]; p.klang = p.klang && karte[p.klang] ? karte[p.klang] : null; });
    r.set.id = neuesSet().id;
    await klaengeLaden(); await SP.setLegen(r.set); await listeLaden(); await setWechseln(S.sets.find((x) => x.id === r.set.id));
    msg(t('importOk', { n: r.set.name, k: Object.keys(karte).length }), '');
}

let loeschen = 0, oeffneMenue = () => {};
function leiste() {
    $('set-wahl').addEventListener('change', () => setWechseln(S.sets.find((s) => s.id === $('set-wahl').value)));
    $('set-neu').addEventListener('click', () => neuesSetAnlegen());
    $('set-dup').addEventListener('click', () => neuesSetAnlegen({ name: t('setKopie', { n: S.set.name }).slice(0, 32), bpm: S.set.bpm, quant: S.set.quant, pads: JSON.parse(JSON.stringify(S.set.pads)) }));
    $('set-del').addEventListener('click', async () => {
        if (Date.now() - loeschen > 4000) { loeschen = Date.now(); msg(t('setLoeschFrage'), 'warn'); return; }
        loeschen = 0; msg('', ''); const id = S.set.id; await SP.setLoeschen(id); await listeLaden();
        if (!S.sets.length) { await neuesSetAnlegen(); } else await setWechseln(S.sets[0]);
        await SP.aufraeumen(new Set(S.sets.flatMap((s) => Object.values(s.pads).map((p) => p.klang).concat((s.clips || []).map((c) => c.klang)).filter(Boolean))));   // Clips der übrigen Sets zählen mit await klaengeLaden(); setLeiste();
    });
    $('set-name').addEventListener('input', () => { S.set.name = $('set-name').value.slice(0, 32) || 'Set'; const e = S.sets.find((s) => s.id === S.set.id); if (e) e.name = S.set.name; $('set-titel').textContent = S.set.name; const o = Array.from($('set-wahl').options).find((x) => x.value === S.set.id); if (o) o.textContent = S.set.name; sichern(); });
    $('set-bpm').addEventListener('change', () => { bpmSetzen(parseFloat($('set-bpm').value)); });
    $('set-quant').addEventListener('change', () => { S.set.quant = $('set-quant').checked; setLeiste(); sichern(); });
    RASTER.forEach((r) => { const o = document.createElement('option'); o.value = String(r); $('set-raster').appendChild(o); });
    const rasterTexte = () => Array.from($('set-raster').options).forEach((o) => { o.textContent = t('r_' + o.value.replace('.', '')); });
    rasterTexte(); Heinz.onLang(rasterTexte); $('set-raster').value = String(S.set.raster);
    $('set-raster').addEventListener('change', () => { S.set.raster = parseFloat($('set-raster').value); setLeiste(); sichern(); });
    $('set-klick').addEventListener('change', () => { S.set.klick = $('set-klick').checked; setLeiste(); sichern(); });
    $('takt').addEventListener('click', () => {
        if (K.taktLaeuft()) { K.taktStopp(); return; }
        K.starten();
        K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: S.set.klick });
        K.taktStart();
    });
    K.beiSchlag((b, an) => {
        const lauf = an || b >= 0;
        $('takt').classList.toggle('lauf', lauf); $('takt').setAttribute('aria-pressed', lauf ? 'true' : 'false');
        document.querySelectorAll('#takt .hp-dots i').forEach((d, i) => d.classList.toggle('on', lauf && i === b));
    });
    $('lat-ms').value = String(latenzMs());
    $('lat-ms').addEventListener('change', () => { const v = Math.min(1000, Math.max(0, parseInt($('lat-ms').value, 10) || 0)); $('lat-ms').value = String(v); HeinzStore.set(KEY.latenz, v); });
    let tippLauf = null;   // läuft die Tipp-Messung, ist das hier die Funktion, die einen Tipp einträgt
    $('lat-messen').addEventListener('pointerdown', (e) => { if (tippLauf) tippLauf(e.timeStamp); });
    $('lat-messen').addEventListener('click', async () => {
        if (tippLauf) return;
        $('lat-messen').disabled = true; $('lat-status').textContent = t('latLaeuft');
        let ergebnis = null;
        try {
            await K.starten(); K.stoppAlles();
            ergebnis = await LAT.messen(K.kontext());
        } catch (e) {
            if (e && (e.message === 'LEISE' || e.message === 'MIC')) ergebnis = await tippMessen();   // Mikrofon hört den Lautsprecher nicht (z. B. Bluetooth-Kopfhörer): im Takt mittippen
            else $('lat-status').textContent = t('latLeise');
        }
        if (ergebnis && ergebnis.tippen) { HeinzStore.set(KEY.latenz, ergebnis.ms); $('lat-ms').value = String(ergebnis.ms); $('lat-status').textContent = t('latTippErgebnis', { ms: ergebnis.ms, s: ergebnis.streuung }); }
        else if (ergebnis) { HeinzStore.set(KEY.latenz, ergebnis.ms); $('lat-ms').value = String(ergebnis.ms); $('lat-status').textContent = t('latErgebnis', { ms: ergebnis.ms, s: ergebnis.streuung }); }
        $('lat-messen').disabled = false;
    });
    async function tippMessen() {
        $('lat-status').textContent = t('latTippen'); $('lat-messen').textContent = t('latTippKnopf'); $('lat-messen').disabled = false;
        try {
            await K.starten(); K.stoppAlles();
            const m = LAT.tippen(K.kontext(), (f) => { tippLauf = f; });
            const r = await m.fertig;
            if (!r) $('lat-status').textContent = t('latTippUnruhig');
            return r || null;
        } finally { tippLauf = null; $('lat-messen').textContent = t('latMessen'); }
    }
    $('set-exp').addEventListener('click', exportieren);
    $('set-imp').addEventListener('click', () => $('set-imp-datei').click());
    $('set-imp-datei').addEventListener('change', () => { const f = $('set-imp-datei').files[0]; $('set-imp-datei').value = ''; importieren(f); });
    $('menue-lang').addEventListener('click', () => Heinz.toggleLang());
    document.addEventListener('hp-quelle-start', () => { if (K.songLaeuft()) { Song.stoppAlles(); K.musterStopp(); if (S.ansicht === 'song') Song.zeichnen(); } });   // Sequencer oder Looper starten: Song hält an
    document.addEventListener('hp-song-start', () => { K.stoppAlles(); Looper.stoppAlles(); });   // Song spielt allein: nichts Altes klingt weiter
    $('stop').addEventListener('click', () => { K.stoppAlles(); Looper.stoppAlles(); Song.stoppAlles(); K.taktStopp(); if (S.ansicht === 'seq') Muster.zeichnen(); if (S.ansicht === 'song') Song.zeichnen(); });
    document.querySelectorAll('#modus button').forEach((b) => b.addEventListener('click', () => { S.modus = b.dataset.m; if (S.modus !== 'bearbeiten') Editor.schliessen(); modus(); raster(); }));
    document.querySelectorAll('#ansicht button').forEach((b) => b.addEventListener('click', () => { S.ansicht = b.dataset.a; Editor.schliessen(); modus(); }));
    // Gedrückt halten wiederholt (nach 0,4 s, dann schneller); ein einzelnes Antippen ändert um 1. Tastatur (click ohne Zeiger) geht weiter.
    const wiederholen = (id, richtung) => {
        let warte = null, takt = null;
        const stopp = () => { clearTimeout(warte); clearInterval(takt); warte = takt = null; };
        $(id).addEventListener('pointerdown', (e) => {
            e.preventDefault(); stopp(); bpmSetzen(S.set.bpm + richtung);
            warte = setTimeout(() => { let n = 0; takt = setInterval(() => { n++; bpmSetzen(S.set.bpm + richtung * (n > 15 ? 5 : 1)); }, 80); }, 400);
        });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => $(id).addEventListener(ev, stopp));
        $(id).addEventListener('click', (e) => { if (e.detail === 0) bpmSetzen(S.set.bpm + richtung); });
    };
    wiederholen('bpm-minus', -1); wiederholen('bpm-plus', 1);
    $('bpm-wert').addEventListener('change', () => bpmSetzen(parseFloat($('bpm-wert').value)));
    $('tap').addEventListener('pointerdown', (e) => { e.preventDefault(); tapTempo(); });
    $('k-vol').addEventListener('input', () => { if (Number.isInteger(S.kontext)) padSetzen(S.kontext, { vol: parseFloat($('k-vol').value) / 100 }); });
    $('snap').addEventListener('click', () => { S.set.quant = !S.set.quant; setLeiste(); sichern(); });
    const menue = (auf) => { $('menue').hidden = !auf; };
    oeffneMenue = () => menue(true);
    $('menue-btn').addEventListener('click', () => menue(true)); $('set-pill').addEventListener('click', () => menue(true)); $('menue-zu').addEventListener('click', () => menue(false));
    $('k-edit').addEventListener('click', () => { if (Number.isInteger(S.kontext) && pad(S.kontext).klang) { Editor.oeffnen(S.kontext); raster(); } });
    $('k-mute').addEventListener('click', () => { if (Number.isInteger(S.kontext)) padSetzen(S.kontext, { stumm: !pad(S.kontext).stumm }); });
}

/* Zurück-Geste / Zurück-Taste: schließt zuerst Menü, dann Editor, dann Sequencer/Looper; erst danach geht es zum Hub. */
function zurueckEbenen() {
    const offen = () => [!$('menue').hidden, !$('editor').hidden, S.ansicht !== 'pads'].filter(Boolean).length;
    let gedrueckt = 0, still = 0;
    const abgleich = () => { while (gedrueckt < offen()) { history.pushState({ hp: gedrueckt + 1 }, ''); gedrueckt++; } };
    window.addEventListener('popstate', () => {
        if (still > 0) { still--; return; }
        if (gedrueckt <= 0) return;
        gedrueckt--;
        if (!$('menue').hidden) $('menue').hidden = true;
        else if (!$('editor').hidden) Editor.schliessen();
        else if (S.ansicht !== 'pads') { S.ansicht = 'pads'; modus(); }
    });
    const nachlauf = () => { abgleich(); while (gedrueckt > offen()) { gedrueckt--; still++; history.back(); } };
    const mo = new MutationObserver(nachlauf);
    mo.observe($('menue'), { attributes: true, attributeFilter: ['hidden'] }); mo.observe($('editor'), { attributes: true, attributeFilter: ['hidden'] });
    document.querySelectorAll('#ansicht button').forEach((b) => b.addEventListener('click', () => setTimeout(nachlauf, 0)));
    document.addEventListener('hp-pattern-oeffnen', (e) => { Muster.patternWaehlen(e.detail.p); Editor.schliessen(); S.ansicht = 'seq'; modus(); Muster.zeichnen(); });
    document.addEventListener('hp-looper-zeigen', () => setTimeout(nachlauf, 0));
}

/* Echte Höhen von Kopfzeile und Fußleiste messen (Gestenleiste, zweizeilige Tasten): sonst verdeckt die feste Leiste die unterste Zeile. */
function hoehenMessen() {
    const r = document.documentElement.style, k = $('app-header'), f = $('fuss');
    const hk = k ? Math.ceil(k.getBoundingClientRect().height) : 0;
    const hf = f && f.offsetParent !== null ? Math.ceil(f.getBoundingClientRect().height) : 0;
    if (hk > 20) r.setProperty('--hp-kopf', hk + 'px');
    if (hf > 20) r.setProperty('--hp-fuss', hf + 'px');
}
function hoehenBeobachten() {
    hoehenMessen();
    if (window.ResizeObserver) { const ro = new ResizeObserver(hoehenMessen); [$('app-header'), $('fuss')].forEach((e) => e && ro.observe(e)); }
    window.addEventListener('resize', hoehenMessen);
}

(async function init() {
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    hoehenBeobachten();
    $('msg').addEventListener('click', () => msg('', ''));
    await HeinzStore.open();
    applyI18n();
    const m = await SP.open();
    if (m === 'memory') msg(t('storeMem'), 'warn');
    await listeLaden(); await klaengeLaden();
    const z = HeinzStore.get(KEY.zustand, null) || {};
    if (!S.sets.length) { const s = neuesSet(t('setNeuName', { n: 1 })); await SP.setLegen(s); S.sets = [s]; }
    S.set = S.sets.find((s) => s.id === z.set) || S.sets[0];
    S.bank = Number.isInteger(z.bank) && z.bank >= 0 && z.bank < 4 ? z.bank : 0;
    Editor.init(); Muster.init(); padEreignisse(); leiste(); Looper.init(() => oeffneMenue()); Song.init(); Werk.init(); Kopf.init(); Buendel.init(async (set) => { set.id = neuesSet().id; await klaengeLaden(); await SP.setLegen(set); await listeLaden(); await setWechseln(S.sets.find((x) => x.id === set.id)); }); zurueckEbenen();
    document.addEventListener('hp-looper-zeigen', () => { Editor.schliessen(); S.ansicht = 'looper'; modus(); });
    K.beiZustand((nr, an) => { const el = $('grid').querySelector('[data-nr="' + nr + '"]'); if (el) el.classList.toggle('an', an); });
    beiAenderung(() => { document.querySelectorAll('#modus button').forEach((b) => b.classList.toggle('on', b.dataset.m === S.modus)); document.body.dataset.modus = S.modus; raster(); setLeiste(); kontext(); if (S.ansicht === 'looper') Looper.zeichnen(); if (S.ansicht === 'song') Song.zeichnen(); });
    document.addEventListener('hp-bank-gewechselt', () => { banken(); raster(); kontext(); });
    banken(); modus(); raster(); setLeiste();
    (function fortschrittSchleife() {
        document.querySelectorAll('#grid .hp-pad.an').forEach((el) => { const f = el.querySelector('.hp-fort'), v = K.fortschritt(+el.dataset.nr); if (f) f.style.width = v === null ? '0' : (v * 100).toFixed(1) + '%'; });
        requestAnimationFrame(fortschrittSchleife);
    })();
    Heinz.onLang(() => { applyI18n(); banken(); modus(); raster(); setLeiste(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sofort(); });
    window.addEventListener('pagehide', sofort);
    window.__heinzpadReady = true;
    await setVorladen(); raster(); setLeiste();
    window.__heinzpadGeladen = true;
})();
