/* tools/heinzpad/ui/editor.js – Editor einer Taste. Reihenfolge nach dem Arbeitsablauf (Vorbilder: Koala Sampler, Ableton Live, MPC, Roland SP):
 * Klang holen (Datei, Aufnahme, KI) → zuschneiden (Marken in der Wellenform ziehen, Stille automatisch abschneiden) → Länge in Schlägen (4/4) → Wiedergabeart → „Mehr“. */
import { $, Heinz } from './base.js';
import { S, t, msg, pad, padSetzen, sichern, emit, beiAenderung, K, SP, GRENZEN, laden, usd } from './state.js';
import { MODI, FARBEN, LAENGEN, bpmAus, stilleGrenzen } from '../mod/set.js';
import { VORLAGEN, KAT, TONARTEN, vorlageText, bpmEinfuegen } from '../mod/vorlagen.js';
import * as AUF from '../mod/aufnahme.js';
import * as ER from '../mod/erzeugen.js';

let nr = null, rec = null, abbruch = null, wavePuf = null, letzte = '', ziehen = null;
const lang = () => Heinz.lang === 'de' ? 'de' : 'en';
const laengenName = (b) => b === null ? t('l_frei') : b < 4 ? '1/' + Math.round(4 / b) : b === 4 ? t('l_takt') : t('l_takte', { n: b / 4 });

export const offen = () => nr !== null;
function hoerLabel() {
    const an = K.laeuft(-1), txt = t(an ? 'stoppen' : 'hoeren');
    $('ed-hoeren').textContent = '▶ ' + txt; if (an) $('ed-hoeren').textContent = '■ ' + txt;
    $('wave-play').textContent = (an ? '■ ' : '▶ ') + txt;
    $('ed-hoeren').classList.toggle('danger', an); $('wave-play').classList.toggle('danger', an);
}
async function hoerUmschalten() { if (K.laeuft(-1)) { K.stoppPad(-1); return; } await K.starten(); const p = pad(nr), b = await laden(p.klang); K.vorhoeren(b, p); }
export function oeffnen(n) {
    nr = n; S.sel = n; $('editor').hidden = false; document.body.classList.add('hp-ed-offen'); $('editor').querySelector('.hp-edkoerper').scrollTop = 0;
    $('ed-quelle').open = !pad(n).klang; letzte = ''; zeichnen(); emit('sel');
}
export function schliessen() { if (rec) rec.stoppen(); K.stoppPad(-1); nr = null; S.sel = null; $('editor').hidden = true; document.body.classList.remove('hp-ed-offen'); emit('sel'); }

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
        const b = document.createElement('button'); b.type = 'button'; b.className = 'pill hp-libitem'; b.dataset.id = r.id;
        b.textContent = (r.ki ? 'KI · ' : r.art === 'aufnahme' ? '\u25CF ' : '') + (r.name || t('klangAufnahme')) + ' · ' + t('sek', { s: (r.dauer || 0).toFixed(1) }) + (benutzt.has(r.id) ? '' : ' · ' + t('libFrei'));
        b.addEventListener('click', async () => {
            const buf = await laden(r.id); if (!buf) { msg(t('dateiFehler'), 'warn'); return; }
            padSetzen(nr, Object.assign(katAus(r, nr), { klang: r.id, name: pad(nr).name || (r.name || '').slice(0, 24) }, r.art === 'import' ? { start: 0, ende: null } : autoZuschnitt(buf)));
            $('ed-quelle').open = false; zeichnen();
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
}

/** Kategorie (Farbe) beim ersten Klang einer Taste: KI violett, Aufnahme gelb; sonst bleibt die Wahl des Nutzers. */
function katAus(meta, n) { return pad(n).klang ? {} : (meta.ki ? { farbe: Number.isInteger(meta.kat) ? meta.kat : 3 } : meta.art === 'aufnahme' ? { farbe: 2 } : {}); }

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
    $('ed-titel').textContent = t('padNr', { n: nr + 1 }) + (p.name ? ' · ' + p.name : '');
    if (document.activeElement !== $('ed-name')) $('ed-name').value = p.name;
    document.querySelectorAll('#ed-farben button').forEach((b) => b.classList.toggle('on', +b.dataset.f === p.farbe));
    document.querySelectorAll('#ed-modus button').forEach((b) => b.classList.toggle('on', b.dataset.m === p.modus));
    document.querySelectorAll('#ed-laenge button').forEach((b) => b.classList.toggle('on', (b.dataset.l === '' ? null : +b.dataset.l) === p.laenge));
    $('ed-modus-h').textContent = t('h_' + p.modus);
    $('ed-laenge-h').textContent = p.laenge ? t('laengeHilfe', { bpm: S.set.bpm, sek: (p.laenge * 60 / S.set.bpm).toFixed(2) }) : t('laengeFrei');
    wavePuf = p.klang ? K.gepuffert(p.klang) : null;
    const dur = wavePuf ? wavePuf.duration : 0;
    ['ed-start', 'ed-ende'].forEach((id) => { $(id).max = String(dur || 1); $(id).disabled = !wavePuf; });
    const setze = (id, v) => { if (document.activeElement !== $(id)) $(id).value = String(v); };
    setze('ed-start', p.start); setze('ed-ende', p.ende === null ? dur : p.ende); setze('ed-vol', Math.round(p.vol * 100)); setze('ed-ton', p.ton); $('ed-tempo').checked = p.tempo; setze('ed-fin', p.fadeIn); setze('ed-fout', p.fadeOut);
    ['ed-hoeren', 'wave-play', 'ed-stille'].forEach((id) => { $(id).disabled = !wavePuf; });
    document.querySelectorAll('.hp-bpmaus .pill').forEach((b) => { b.disabled = !wavePuf; });
    $('ed-weg').disabled = !p.klang; hoerLabel();
    $('ed-klang').textContent = !meta ? t('keinKlang')
        : (meta.ki ? t('klangKI', { modell: meta.modell }) : meta.art === 'aufnahme' ? t('klangAufnahme') : t('klangDatei', { name: meta.name || '' })) + ' · ' + t('sek', { s: (meta.dauer || 0).toFixed(1) });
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
    padSetzen(nr, Object.assign(katAus(meta, nr), { klang: id, name: pad(nr).name || (meta.name || '').slice(0, 24) }, meta.art === 'import' ? { start: 0, ende: null } : autoZuschnitt(buf)));
    $('ed-quelle').open = false;
    if (buf.duration > GRENZEN.padSekunden) msg(t('dateiLang', { s: Math.round(buf.duration) }), 'warn'); else msg(t('gespeichert'), '');
    zeichnen();
    return id;
}

async function dateiWahl(f) {
    if (!f) return;
    try { await klangSpeichern(f, { name: f.name.replace(/\.[^.]+$/, ''), art: 'import', ki: false }); }
    catch (e) { msg(e && e.lang ? t('dateiZuLang', { s: Math.round(e.lang), m: GRENZEN.loopSekunden }) : t('dateiFehler'), 'warn'); }
}

async function mikro() {
    if (rec) { rec.stoppen(); return; }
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
    [['drums', 'generate'], ['loop', 'generate'], ['transform', null]].forEach(([k, m]) => {
        const g = document.createElement('optgroup'); g.label = t('vl_' + (m ? k : 'transform'));
        VORLAGEN.filter((x) => (m ? x.modus === 'generate' && x.kat === k : x.modus === 'transform')).forEach((x) => {
            const o = document.createElement('option'); o.value = x.id; o.textContent = de ? x.de : x.en; if (!m) o.disabled = true; g.appendChild(o);
        });
        v.appendChild(g);
    });
    v.value = alt; if (v.value !== alt) v.value = '';
    const ton = $('cl-tonart'), tAlt = ton.value; ton.textContent = '';
    TONARTEN.forEach((n) => ['dur', 'moll'].forEach((a) => { const o = document.createElement('option'); o.value = n + ' ' + (a === 'dur' ? 'major' : 'minor'); o.textContent = n + ' ' + t(a); ton.appendChild(o); }));
    ton.value = tAlt || 'C major'; if (!ton.value) ton.selectedIndex = 0;
}
function vorlageWahl() {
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
        letzte = t('erzeugtOk', { modell: m }); $('ed-quelle').open = false; zeichnen();
    } catch (e) {
        letzte = '';
        if (e && (e.name === 'AbortError')) letzte = '';
        else if (e && e.lang) letzte = t('dateiZuLang', { s: Math.round(e.lang), m: GRENZEN.loopSekunden });
        else { const c = e && e.code; letzte = ['ONLINE_BLOCKED', 'NO_KEY', 'NO_AUDIO', 'SOUND_UNSUPPORTED', 'BAD_REQUEST'].includes(c) ? t('fehler_' + c) : t('fehler_x', { m: (e && e.message) || '?' }); }
    }
    abbruch = null; $('cl-stop').hidden = true; cloudStatus();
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
    $('cl-tonart').addEventListener('change', () => { if (vorlage) vorlageWahl(); });
    quelleWahl('datei');
    document.querySelectorAll('#ed-q button').forEach((b) => b.addEventListener('click', () => quelleWahl(b.dataset.q)));
    $('ed-zu').addEventListener('click', schliessen);
    $('ed-name').addEventListener('input', () => { S.set.pads[String(nr)] = Object.assign({}, pad(nr), { name: $('ed-name').value.slice(0, 24) }); sichern(); emit('pad'); });
    $('ed-datei-btn').addEventListener('click', () => $('ed-datei').click());
    $('ed-datei').addEventListener('change', () => { const f = $('ed-datei').files[0]; $('ed-datei').value = ''; dateiWahl(f); });
    $('ed-mik').addEventListener('click', mikro);
    let wegZeit = 0;
    $('ed-weg').addEventListener('click', () => {   // zweimal tippen: ein Fehltipp löscht nichts (der Klang bliebe sonst nur noch in der Ablage)
        if (Date.now() - wegZeit > 4000) { wegZeit = Date.now(); $('ed-weg').textContent = t('entfernenFrage'); setTimeout(() => { $('ed-weg').textContent = t('entfernen'); }, 4000); return; }
        wegZeit = 0; $('ed-weg').textContent = t('entfernen'); padSetzen(nr, { klang: null, start: 0, ende: null }); $('ed-quelle').open = true; msg(t('entferntInfo'), ''); zeichnen();
    });
    $('ed-leeren').addEventListener('click', () => { delete S.set.pads[String(nr)]; sichern(); emit('pad'); $('ed-quelle').open = true; zeichnen(); });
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
    const dur = () => (wavePuf ? wavePuf.duration : 0);
    reg('ed-start', (v) => { const e = pad(nr).ende === null ? dur() : pad(nr).ende; padSetzen(nr, { start: Math.min(v, Math.max(0, e - 0.02)) }); });
    reg('ed-ende', (v) => { const s = pad(nr).start, e = Math.max(v, s + 0.02); padSetzen(nr, { ende: e >= dur() - 0.005 ? null : e }); });
    reg('ed-vol', (v) => padSetzen(nr, { vol: v / 100 }));
    reg('ed-ton', (v) => padSetzen(nr, { ton: v }));
    $('ed-tempo').addEventListener('change', () => padSetzen(nr, { tempo: $('ed-tempo').checked }));
    reg('ed-fin', (v) => padSetzen(nr, { fadeIn: v }));
    reg('ed-fout', (v) => padSetzen(nr, { fadeOut: v }));
    ziehenInit();
    $('ed-hoeren').addEventListener('click', hoerUmschalten); $('wave-play').addEventListener('click', hoerUmschalten);
    K.beiZustand((n) => { if (n === -1 && nr !== null) hoerLabel(); });
    beiAenderung((was) => { if (nr !== null && (was === 'pad' || was === 'set')) zeichnen(); });
    $('cl-modell').addEventListener('change', cloudStatus);
    $('cl-go').addEventListener('click', erzeugen);
    $('cl-stop').addEventListener('click', () => { if (abbruch) abbruch.abort(); });
}
