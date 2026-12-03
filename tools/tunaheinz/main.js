/* tools/tunaheinz/main.js – Einstiegsmodul von tunaHeinz: verdrahtet Einstellungen, Instrumente, Tonerkennung und Anzeige.
   Kopfzeile, Sprache (EN/DE) und Theme-Schalter des Hubs kommen aus lib/core.js; die Optik (Nussbaum/Hell) gehört dem Werkzeug.
   Einstellungen: HeinzStore, Schlüssel heinz_tunaheinz_<name> (Bezugston, Modus, Instrument, Anzeigethema). Nichts davon verlässt das Gerät. */
import { Heinz, HeinzStore, $ } from './base.js';
import { D, t, pick } from './i18n.js';
import * as Inst from './instruments.js';
import { Audio } from './audio.js';
import { Display } from './display.js';

const REF = { def: 440, min: 400, max: 480, step: 1 };   // Bezugston A4 in Hz
const MODES = ['auto', 'manual'];
const KEY = 'heinz_tunaheinz_';
const st = { refHz: REF.def, mode: 'auto', selected: null, running: false, error: null, instId: null, instList: [], inst: null, strings: [] };

const get = (k, f) => HeinzStore.get(KEY + k, f);
const put = (k, v) => HeinzStore.set(KEY + k, v);

const clampRef = (v) => {
    v = Math.round(Number(v));
    return isFinite(v) ? Math.min(REF.max, Math.max(REF.min, v)) : REF.def;
};

// Einmalig: Werte der eigenständigen App Gitarren Heinz (localStorage gh.*) übernehmen, falls im selben Ursprung vorhanden
// (am Hub-Ursprung localhost:3000 sind sie es normalerweise nicht; dann passiert nichts).
function adoptOld() {
    if (get('adopted', false)) return;
    try {
        [['refHz', 'refHz'], ['mode', 'mode'], ['instrument', 'instrument'], ['theme', 'theme']].forEach(([old, nu]) => {
            const raw = localStorage.getItem('gh.' + old);
            if (raw !== null && get(nu, null) === null) { try { put(nu, JSON.parse(raw)); } catch (e) {} }
        });
    } catch (e) {}
    put('adopted', true);
}

// ---------- Texte ----------
function applyTexts() {
    document.querySelectorAll('[data-i]').forEach((el) => { el.textContent = t(el.getAttribute('data-i')); });
    document.querySelectorAll('[data-ia]').forEach((el) => { el.setAttribute('aria-label', t(el.getAttribute('data-ia'))); });
    $('tn-run').textContent = t(st.running ? 'tuner.stop' : 'tuner.start');
    document.title = 'AIUIheinz · tunaHeinz';
    if (st.instList.length > 1) Array.from($('tn-inst').options).forEach((o) => { o.textContent = pick(o._name); });
    renderStatus();
}

const ERRORS = { NotAllowedError: 'error.mic.denied', NotReadableError: 'error.mic.busy', SecurityError: 'error.mic.insecure', NotFoundError: 'error.mic.unavailable' };
function renderStatus() {
    const el = $('tn-status');
    let msg, err = false;
    if (st.error) { msg = t(ERRORS[st.error] || 'error.mic.unavailable'); err = true; }
    else msg = t(st.running ? 'tuner.listening' : 'tuner.idle');
    el.textContent = msg;
    el.classList.toggle('tn-err', err);
}

// ---------- Zustand an Module ----------
function pushAudio() {
    Audio.configure({
        refHz: st.refHz, mode: st.mode,
        strings: st.strings.map((s) => ({ id: s.id, note: s.note, freq: s.freq })),
        targetId: st.mode === 'manual' ? st.selected : null,
        detect: st.inst.detect || null
    });
}
const resolveStrings = () => { st.strings = Inst.resolve(st.inst, st.refHz); };
function renderControls() {
    $('tn-ref-value').textContent = st.refHz + ' ' + t('ref.unit');
    $('tn-ref-down').disabled = st.refHz <= REF.min;
    $('tn-ref-up').disabled = st.refHz >= REF.max;
    $('tn-mode').querySelectorAll('button[data-mode]').forEach((b) => { b.setAttribute('aria-checked', String(b.getAttribute('data-mode') === st.mode)); });
}
function pushDisplay() {
    Display.setInstrument({ id: st.inst.id, name: st.inst.name, strings: st.strings, headstock: st.inst.headstock || null });
    Display.setMode(st.mode);
    Display.setSelected(st.selected);
    Display.setRef(st.refHz);
}

function setRef(v) {
    st.refHz = clampRef(v);
    put('refHz', st.refHz);
    resolveStrings(); renderControls(); pushDisplay(); pushAudio();
}
function setMode(m) {
    if (MODES.indexOf(m) < 0) return;
    st.mode = m;
    if (m === 'auto') st.selected = null;
    put('mode', m);
    renderControls(); pushDisplay(); pushAudio();
}
function setInstrument(id) {
    return Inst.load(id).then((inst) => {
        st.inst = inst; st.instId = id; st.selected = null;
        put('instrument', id);
        if ($('tn-inst').options.length) $('tn-inst').value = id;
        resolveStrings(); renderControls(); pushDisplay(); pushAudio();
    });
}
function selectString(id) {
    if (st.mode !== 'manual' || !st.inst.strings.some((s) => s.id === id)) return;
    st.selected = id; Display.setSelected(id); pushAudio();
}

// ---------- Ereignisse ----------
function wire() {
    $('tn-ref-down').addEventListener('click', () => setRef(st.refHz - REF.step));
    $('tn-ref-up').addEventListener('click', () => setRef(st.refHz + REF.step));
    $('tn-mode').querySelectorAll('button[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.getAttribute('data-mode'))));
    $('tn-run').addEventListener('click', () => {
        if (st.running) { Audio.stop(); return; }
        st.error = null;
        Audio.start().catch((e) => { st.error = e && e.name || 'NotFoundError'; st.running = false; applyTexts(); });
    });
    $('tn-inst').addEventListener('change', (ev) => setInstrument(ev.target.value));

    Heinz.onLang(() => { applyTexts(); Display.relabel(); });
    Audio.onReading((r) => Display.update(r));
    Audio.onState((s) => {
        st.running = !!s.running; st.error = s.error || null;
        Display.setRunning(st.running); applyTexts();
    });
}

function fail(e) {
    console.error(e);
    const el = $('tn-status'); el.classList.add('tn-err');
    el.textContent = t('error.data');
}

// ---------- Start ----------
async function start() {
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    document.documentElement.lang = Heinz.lang;
    await HeinzStore.open();
    adoptOld();
    const idx = await Inst.list();
    st.instList = idx.instruments;
    let wanted = get('instrument', idx['default']);
    if (st.instList.indexOf(wanted) < 0) wanted = idx['default'];
    st.refHz = clampRef(get('refHz', REF.def));
    const m = get('mode', 'auto'); st.mode = MODES.indexOf(m) >= 0 ? m : 'auto';
    st.inst = await Inst.load(wanted); st.instId = wanted; resolveStrings();
    if (st.instList.length > 1) {
        const all = await Promise.all(st.instList.map((id) => Inst.load(id)));
        const sel = $('tn-inst');
        all.forEach((i) => { const o = document.createElement('option'); o.value = i.id; o._name = i.name; sel.appendChild(o); });
        sel.value = wanted; $('tn-instrow').hidden = false;
    }
    Display.mount($('tn-display'), {
        theme: get('theme', 'warm'),
        onTheme: (name) => put('theme', name),
        onSelect: selectString
    });
    wire(); renderControls(); pushDisplay(); pushAudio(); applyTexts();
    document.body.setAttribute('data-ready', '1');
}
start().catch(fail);

// Für Tests und Konsole
window.TunaHeinz = { state: st, setRef, setMode, setInstrument, audio: Audio, display: Display };
