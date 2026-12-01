/* tools/heinzpad/ui/editor.js – Editor einer Taste: Name, Farbe, Klangquelle (Datei, Mikrofon, KI), Wiedergabemodus, Zuschnitt, Fade, Tonhöhe. */
import { $, Heinz } from './base.js';
import { S, t, msg, pad, padSetzen, sichern, emit, beiAenderung, K, SP, GRENZEN, laden, usd } from './state.js';
import { MODI, FARBEN } from '../mod/set.js';
import * as AUF from '../mod/aufnahme.js';
import * as ER from '../mod/erzeugen.js';

let nr = null, rec = null, abbruch = null, wavePuf = null, letzte = '';
const lang = () => Heinz.lang === 'de' ? 'de' : 'en';

export const offen = () => nr !== null;
function hoerLabel() { const an = K.laeuft(-1), txt = t(an ? 'stoppen' : 'hoeren'); $('ed-hoeren').textContent = txt; $('wave-play').textContent = (an ? '\u25A0 ' : '\u25B6 ') + txt; $('ed-hoeren').classList.toggle('danger', an); $('wave-play').classList.toggle('danger', an); }
async function hoerUmschalten() { if (K.laeuft(-1)) { K.stoppPad(-1); return; } await K.starten(); const p = pad(nr), b = await laden(p.klang); K.vorhoeren(b, p); }
export function oeffnen(n) { nr = n; S.sel = n; $('editor').hidden = false; document.body.classList.add('hp-ed-offen'); $('editor').querySelector('.hp-edkoerper').scrollTop = 0; zeichnen(); emit('sel'); }
export function schliessen() { if (rec) rec.stoppen(); K.stoppPad(-1); nr = null; S.sel = null; $('editor').hidden = true; document.body.classList.remove('hp-ed-offen'); emit('sel'); }

async function klangMeta() { const p = pad(nr); return p.klang ? S.klaenge.get(p.klang) || null : null; }

function waveZeichnen() {
    const c = $('ed-wave'), g = c.getContext('2d'), w = c.width, h = c.height;
    g.clearRect(0, 0, w, h);
    const css = getComputedStyle(document.documentElement);
    if (!wavePuf) return;
    const d = wavePuf.getChannelData(0), n = d.length, schritt = Math.max(1, Math.floor(n / w));
    g.fillStyle = css.getPropertyValue('--sub') || '#999';
    for (let x = 0; x < w; x++) {
        let mx = 0;
        for (let i = x * schritt, e = Math.min(n, i + schritt); i < e; i += Math.max(1, Math.floor(schritt / 8))) mx = Math.max(mx, Math.abs(d[i]));
        const bh = Math.max(1, mx * h * 0.95); g.fillRect(x, (h - bh) / 2, 1, bh);
    }
    const p = pad(nr), dur = wavePuf.duration, x0 = p.start / dur * w, x1 = (p.ende === null ? dur : p.ende) / dur * w;
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, x0, h); g.fillRect(x1, 0, w - x1, h);
    g.fillStyle = css.getPropertyValue('--acc') || '#8ab4f8'; g.fillRect(x0, 0, 2, h); g.fillRect(x1 - 2, 0, 2, h);
}

function werte() {
    const p = pad(nr), dur = wavePuf ? wavePuf.duration : 0;
    $('o-start').textContent = t('sek', { s: p.start.toFixed(2) });
    $('o-ende').textContent = t('sek', { s: (p.ende === null ? dur : p.ende).toFixed(2) });
    $('o-vol').textContent = Math.round(p.vol * 100) + ' %';
    $('o-ton').textContent = t('halb', { n: (p.ton > 0 ? '+' : '') + p.ton });
    $('o-fin').textContent = t('ms', { ms: p.fadeIn }); $('o-fout').textContent = t('ms', { ms: p.fadeOut });
}

export async function zeichnen() {
    if (nr === null) return;
    const p = pad(nr), meta = await klangMeta();
    $('ed-titel').textContent = t('padNr', { n: nr + 1 }) + (p.name ? ' · ' + p.name : '');
    if (document.activeElement !== $('ed-name')) $('ed-name').value = p.name;
    document.querySelectorAll('#ed-farben button').forEach((b) => b.classList.toggle('on', +b.dataset.f === p.farbe));
    document.querySelectorAll('#ed-modus button').forEach((b) => b.classList.toggle('on', b.dataset.m === p.modus));
    $('ed-modus-h').textContent = t('h_' + p.modus);
    wavePuf = p.klang ? K.gepuffert(p.klang) : null;
    const dur = wavePuf ? wavePuf.duration : 0;
    ['ed-start', 'ed-ende'].forEach((id) => { $(id).max = String(dur || 1); $(id).disabled = !wavePuf; });
    const setze = (id, v) => { if (document.activeElement !== $(id)) $(id).value = String(v); };
    setze('ed-start', p.start); setze('ed-ende', p.ende === null ? dur : p.ende); setze('ed-vol', Math.round(p.vol * 100)); setze('ed-ton', p.ton); setze('ed-fin', p.fadeIn); setze('ed-fout', p.fadeOut);
    $('ed-hoeren').disabled = !wavePuf; $('wave-play').disabled = !wavePuf; $('ed-weg').disabled = !p.klang; hoerLabel();
    $('ed-klang').textContent = !meta ? t('keinKlang')
        : t('klangInfo', { name: meta.name || '', dauer: (meta.dauer || 0).toFixed(1) }) + ' · ' + (meta.ki ? t('klangKI', { modell: meta.modell }) : meta.art === 'aufnahme' ? t('klangAufnahme') : t('klangDatei'));
    werte(); waveZeichnen(); cloudStatus();
}

async function klangSpeichern(blob, meta) {
    const ab = await blob.arrayBuffer();
    await K.starten();
    const buf = await K.dekodieren(ab);   // wirft bei Nicht-Audio
    if (buf.duration > GRENZEN.loopSekunden) { const e = new Error('lang'); e.lang = buf.duration; throw e; }
    const id = await SP.klangLegen(blob, Object.assign({ dauer: buf.duration, rate: buf.sampleRate, kanaele: buf.numberOfChannels }, meta));
    K.merke(id, buf);
    S.klaenge.set(id, Object.assign({ id, dauer: buf.duration, rate: buf.sampleRate, kanaele: buf.numberOfChannels, kosten: null }, meta));
    padSetzen(nr, { klang: id, start: 0, ende: null, name: pad(nr).name || (meta.name || '').slice(0, 24) });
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
        rec = await AUF.aufnehmen({ maxS: GRENZEN.aufnahmeSekunden, bei: (s) => { $('ed-mik').textContent = t('aufnahmeStop', { s: Math.floor(s) }); } });
        $('ed-mik').textContent = t('aufnahmeStop', { s: 0 }); $('ed-mik').classList.add('danger');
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

async function erzeugen() {
    const text = $('cl-text').value.trim();
    if (!text) { letzte = t('fehler_BAD_REQUEST'); cloudStatus(); return; }
    letzte = '';
    abbruch = new AbortController(); $('cl-stop').hidden = false; $('cl-go').disabled = true; $('cl-status').textContent = t('laeuft');
    const m = $('cl-modell').value, n = nr;
    try {
        const r = await ER.erzeugen({ modell: m, text, ohneGesang: $('cl-ohne').checked, signal: abbruch.signal });
        const ab = await r.blob.arrayBuffer(); await K.starten(); const buf = await K.dekodieren(ab.slice(0));
        if (buf.duration > GRENZEN.loopSekunden) throw Object.assign(new Error('lang'), { lang: buf.duration });
        const id = await SP.klangLegen(r.blob, { name: text.slice(0, 40), art: 'erzeugt', ki: true, modell: m, prompt: r.prompt, kosten: r.usd === null ? null : r.usd, dauer: buf.duration, rate: buf.sampleRate, kanaele: buf.numberOfChannels });
        K.merke(id, buf);
        S.klaenge.set(id, { id, name: text.slice(0, 40), art: 'erzeugt', ki: true, modell: m, prompt: r.prompt, kosten: r.usd, dauer: buf.duration, rate: buf.sampleRate, kanaele: buf.numberOfChannels });
        nr = n; padSetzen(n, { klang: id, start: 0, ende: null, name: pad(n).name || text.slice(0, 24) });
        letzte = t('erzeugtOk', { modell: m }); zeichnen();
    } catch (e) {
        letzte = '';
        if (e && (e.name === 'AbortError')) letzte = '';
        else if (e && e.lang) letzte = t('dateiZuLang', { s: Math.round(e.lang), m: GRENZEN.loopSekunden });
        else { const c = e && e.code; letzte = ['ONLINE_BLOCKED', 'NO_KEY', 'NO_AUDIO', 'SOUND_UNSUPPORTED', 'BAD_REQUEST'].includes(c) ? t('fehler_' + c) : t('fehler_x', { m: (e && e.message) || '?' }); }
    }
    abbruch = null; $('cl-stop').hidden = true; cloudStatus();
}

export function init() {
    const farben = $('ed-farben');
    for (let i = 0; i < FARBEN; i++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'hp-f hp-c' + i; b.dataset.f = i; b.setAttribute('aria-label', 'c' + (i + 1)); b.addEventListener('click', () => padSetzen(nr, { farbe: i })); farben.appendChild(b); }
    MODI.forEach((m) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.m = m; b.addEventListener('click', () => padSetzen(nr, { modus: m })); $('ed-modus').appendChild(b); });
    ER.MODELLE.forEach((m) => { const o = document.createElement('option'); o.value = m.id; $('cl-modell').appendChild(o); });
    const modelle = () => { Array.from($('cl-modell').options).forEach((o, i) => { o.textContent = ER.MODELLE[i].label[lang()]; }); document.querySelectorAll('#ed-modus button').forEach((b) => { b.textContent = t('m_' + b.dataset.m); }); $('cl-text').placeholder = t('beschrPh'); if (!rec) $('ed-mik').textContent = t('aufnehmen'); };
    modelle(); Heinz.onLang(() => { modelle(); zeichnen(); });
    $('ed-zu').addEventListener('click', schliessen);
    $('ed-name').addEventListener('input', () => { S.set.pads[String(nr)] = Object.assign({}, pad(nr), { name: $('ed-name').value.slice(0, 24) }); sichern(); emit('pad'); });
    $('ed-datei-btn').addEventListener('click', () => $('ed-datei').click());
    $('ed-datei').addEventListener('change', () => { const f = $('ed-datei').files[0]; $('ed-datei').value = ''; dateiWahl(f); });
    $('ed-mik').addEventListener('click', mikro);
    $('ed-weg').addEventListener('click', () => { padSetzen(nr, { klang: null, start: 0, ende: null }); zeichnen(); });
    $('ed-leeren').addEventListener('click', () => { delete S.set.pads[String(nr)]; sichern(); emit('pad'); zeichnen(); });
    const reg = (id, fn) => $(id).addEventListener('input', () => { fn(parseFloat($(id).value)); });
    const dur = () => (wavePuf ? wavePuf.duration : 0);
    reg('ed-start', (v) => { const e = pad(nr).ende === null ? dur() : pad(nr).ende; padSetzen(nr, { start: Math.min(v, Math.max(0, e - 0.02)) }); werte(); waveZeichnen(); });
    reg('ed-ende', (v) => { const s = pad(nr).start, e = Math.max(v, s + 0.02); padSetzen(nr, { ende: e >= dur() - 0.005 ? null : e }); werte(); waveZeichnen(); });
    reg('ed-vol', (v) => { padSetzen(nr, { vol: v / 100 }); werte(); });
    reg('ed-ton', (v) => { padSetzen(nr, { ton: v }); werte(); });
    reg('ed-fin', (v) => { padSetzen(nr, { fadeIn: v }); werte(); });
    reg('ed-fout', (v) => { padSetzen(nr, { fadeOut: v }); werte(); });
    $('ed-hoeren').addEventListener('click', hoerUmschalten); $('wave-play').addEventListener('click', hoerUmschalten);
    K.beiZustand((n) => { if (n === -1 && nr !== null) hoerLabel(); });
    beiAenderung((was) => { if (nr !== null && was === 'pad') zeichnen(); });
    $('cl-modell').addEventListener('change', cloudStatus);
    $('cl-go').addEventListener('click', erzeugen);
    $('cl-stop').addEventListener('click', () => { if (abbruch) abbruch.abort(); });
    $('ed-cloud').addEventListener('toggle', cloudStatus);
}
