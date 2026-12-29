/* tools/stimmen/stimmen.js – Seite „Stimmen“: Testsatz, Standardstimme, eigene Stimmen (ansehen, löschen). Gesprochen wird nur über HeinzProviders.speak. */
import { HeinzProviders as PV } from '../../lib/providers.js';
import { HeinzStimmen as ST } from '../../lib/shared/stimmen.js';
import * as AUF from './aufnahme.js';
import * as KI from './ki.js';
import * as PB from './testblatt.js';

const H = window.Heinz;
const D = {
    en: { sub: 'voices', tabRead: 'Read aloud', tabAi: 'AI & test', tabProbe: 'Test sheet', local: 'On device', geraet: 'Device voices: {s}', nclips: '{n}/3 recordings', mehr: 'Add recording to improve', edit: 'Edit recordings', netz: 'Network', test: 'Test sentence', sample: 'This is a test. Can you hear me well? Then this voice works.', rate: 'Speed', say: 'Speak', stop: 'Stop',
        std: 'Default voice', auto: 'Automatic', autoD: 'an offline voice in the app language', all: 'Show all languages', off: 'on this device', net: 'network voice, needs “Allow online”',
        own: 'My voices', none: 'No own voice yet.', play: 'Listen', del: 'Delete', del2: 'Really delete?', soon: 'AI voice via OpenRouter', ai: 'AI voice', fallback: 'The own voice was not available (key, “Allow online” or service): browser voice used.', soonNo: 'cannot speak yet',
        ownHelp: 'Own voices are stored only in this browser and are not part of backups. Clearing the browser data removes them.',
        store: 'Storage used: {mb} MB.', fest: ' The browser will not clear it on its own.', locker: ' The browser may clear it when space runs low.',
        noTts: 'This browser has no speech output.', noVoices: 'The browser reports no voices. “Speak” uses its default.',
        eOnline: 'This voice needs the network. “Allow online” is off.', eLocal: 'No offline voice for this language on this device.', eMissing: 'This voice is not on this device.',
        eEmpty: 'Enter a sentence first.', eFail: 'Speech output failed.', eStore: 'The voice storage is not available.' },
    de: { sub: 'Stimmen', tabRead: 'Vorlesen', tabAi: 'KI & Hörprobe', tabProbe: 'Testblatt', local: 'Lokal', geraet: 'Gerätestimmen: {s}', nclips: '{n}/3 Aufnahmen', mehr: 'Verbessern: Aufnahme hinzufügen', edit: 'Aufnahmen bearbeiten', netz: 'Netz', test: 'Testsatz', sample: 'Das ist ein Test. Kannst du mich gut verstehen? Dann passt diese Stimme.', rate: 'Tempo', say: 'Sprechen', stop: 'Stopp',
        std: 'Standardstimme', auto: 'Automatisch', autoD: 'eine Offline-Stimme in der App-Sprache', all: 'Alle Sprachen zeigen', off: 'auf diesem Gerät', net: 'Netzstimme, braucht „Online erlauben“',
        own: 'Meine Stimmen', none: 'Noch keine eigene Stimme.', play: 'Anhören', del: 'Löschen', del2: 'Wirklich löschen?', soon: 'KI-Stimme über OpenRouter', ai: 'KI-Stimme', fallback: 'Die eigene Stimme ging nicht (Schlüssel, „Online erlauben“ oder Dienst): Browser-Stimme benutzt.', soonNo: 'kann noch nicht sprechen',
        ownHelp: 'Eigene Stimmen liegen nur in diesem Browser und sind nicht Teil der Sicherungen. Wer die Browserdaten löscht, löscht auch sie.',
        store: 'Belegt: {mb} MB.', fest: ' Der Browser räumt das nicht von selbst weg.', locker: ' Der Browser darf das bei Platzmangel wegräumen.',
        noTts: 'Dieser Browser hat keine Sprachausgabe.', noVoices: 'Der Browser meldet keine Stimmen. „Sprechen“ nimmt seine Vorgabe.',
        eOnline: 'Diese Stimme braucht das Netz. „Online erlauben“ ist aus.', eLocal: 'Für diese Sprache gibt es auf diesem Gerät keine Offline-Stimme.', eMissing: 'Diese Stimme ist auf diesem Gerät nicht vorhanden.',
        eEmpty: 'Erst einen Satz eingeben.', eFail: 'Die Sprachausgabe ist gescheitert.', eStore: 'Der Speicher für Stimmen ist nicht verfügbar.' },
};
const ERR = { ONLINE_BLOCKED: 'eOnline', NO_LOCAL_VOICE: 'eLocal', VOICE_MISSING: 'eMissing', EMPTY_TEXT: 'eEmpty', NO_TTS: 'noTts' };
const $ = (id) => document.getElementById(id);
const t = (k, v) => H.t(D, k, v);
const S = { voices: [], own: [], info: null, arm: '', msg: '', edited: false };
const say = (k) => { S.msg = k || ''; $('msg').textContent = k ? t(k) : ''; };

function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props || {}); e.append(...kids); return e; }
const kurz = (l) => String(l).slice(0, 2).toUpperCase();
const badges = (...b) => el('span', { className: 'st-badges' }, ...b.map((x) => el('span', { className: 'st-badge', textContent: x })));
function row(id, name, info, checked) {
    const radio = el('input', { type: 'radio', name: 'std', value: id, checked });
    radio.addEventListener('change', () => { PV.setDefaultVoice(id); say(''); drawVoices(); });
    return el('div', { className: 'st-voice' + (checked ? ' on' : '') }, el('label', {}, radio, el('span', {}, name, Array.isArray(info) ? badges(...info) : el('small', { textContent: info }))));
}
const offen = new Set();                                          // aufgeklappte Sprachen bleiben beim Neuzeichnen offen
const basis = (l) => String(l).slice(0, 2).toLowerCase();
function sprachName(code) { try { return new Intl.DisplayNames([H.lang], { type: 'language' }).of(code) || code; } catch { return code; } }
function drawVoices() {
    const std = PV.defaultVoice(), browser = S.voices.filter((v) => !v.own), own = S.voices.filter((v) => v.own && v.service === 'openrouter');
    const geraet = (v) => row(v.id, v.name, [v.lang, t(v.local ? 'local' : 'netz')], v.id === std);
    const titel = (text) => el('div', { className: 'st-sprache', textContent: text });
    const gruppen = new Map();
    browser.forEach((v) => { const c = basis(v.lang) || '?'; if (!gruppen.has(c)) gruppen.set(c, []); gruppen.get(c).push(v); });
    const hier = gruppen.get(H.lang) || [];
    gruppen.delete(H.lang);
    // ohne „Alle Sprachen zeigen“ steht eine gewählte fremde Stimme trotzdem da
    const fremd = $('all').checked ? [] : browser.filter((v) => v.id === std && basis(v.lang) !== H.lang);
    const weitere = $('all').checked ? [...gruppen].sort(([x], [y]) => ['de', 'en'].includes(y) - ['de', 'en'].includes(x) || sprachName(x).localeCompare(sprachName(y))) : [];
    $('voices').replaceChildren(row('', t('auto'), t('autoD'), !S.voices.some((v) => v.id === std)),
        ...(own.length ? [titel(t('own')), ...own.map((v) => row(v.id, v.name, [kurz(v.lang), 'OpenRouter'], v.id === std))] : []),
        ...(hier.length || fremd.length ? [titel(t('geraet', { s: sprachName(H.lang) })), ...hier.map(geraet), ...fremd.map(geraet)] : []),
        ...weitere.map(([code, liste]) => {
            const d = el('details', { className: 'st-lang', open: offen.has(code) || liste.some((v) => v.id === std) },
                el('summary', { textContent: sprachName(code) + ' (' + liste.length + ')' }), el('div', { className: 'st-list' }, ...liste.map(geraet)));
            d.dataset.sprache = code;
            d.addEventListener('toggle', () => { if (d.open) offen.add(code); else offen.delete(code); });
            return d;
        }));
}
const symbol = (b, icon, label) => { b.title = label; b.setAttribute('aria-label', label); b.innerHTML = '<svg class="i"><use href="/lib/icons.svg#' + icon + '"/></svg>'; return b; };
function drawOwn() {
    $('own-h').textContent = t('own') + ' (' + S.own.length + '/' + ST.MAX + ')';
    $('own-bar').max = ST.MAX; $('own-bar').value = S.own.length; $('own-n').textContent = S.own.length + '/' + ST.MAX;
    $('own').replaceChildren(...(S.own.length ? S.own.map((v) => {
        const scharf = S.arm === v.id;                             // Löschen erst beim zweiten Tippen; dann steht die Rückfrage im Klartext da
        const b = el('button', { type: 'button', className: scharf ? 'pill st-del danger' : 'ibtn st-del' });
        if (scharf) b.textContent = t('del2'); else symbol(b, 'i-trash', t('del'));
        b.addEventListener('click', async () => {
            if (S.arm !== v.id) { S.arm = v.id; drawOwn(); return; }
            S.arm = ''; AUF.stumm();
            try { await ST.loeschen(v.id); await KI.vergiss(v.id); if (PV.defaultVoice() === 'own:' + v.id) PV.setDefaultVoice(''); } catch { say('eStore'); }
            load();
        });
        const p = symbol(el('button', { type: 'button', className: 'ibtn st-play' }), 'i-volume', t('play'));
        p.dataset.play = v.id; p.dataset.label = t('play');
        p.addEventListener('click', async () => { try { PV.stopSpeaking(); const rec = await ST.holen(v.id); if (rec) AUF.spiele(rec.clips[0].blob, v.id); } catch { say('eStore'); } });
        const m = el('button', { type: 'button', className: 'pill st-mehr', textContent: t(v.clips < ST.MAX_CLIPS ? 'mehr' : 'edit') });
        m.addEventListener('click', async () => { try { PV.stopSpeaking(); await AUF.bearbeite(v.id); } catch { say('eStore'); } });
        return el('div', { className: 'st-voice' }, el('span', { className: 'st-grow' }, v.name, badges(kurz(v.sprache), t('nclips', { n: v.clips }), v.dienst === 'openrouter' ? 'OpenRouter' : t('soonNo'))), p, b, m);
    }) : [el('p', { className: 'help', textContent: t('none') })]));
    AUF.markiere();
    const i = S.info;
    $('store').textContent = i && i.anzahl ? t('store', { mb: (i.bytes / 1048576).toFixed(1) }) + (i.dauerhaft === true ? t('fest') : i.dauerhaft === false ? t('locker') : '') : '';
}
function draw() {
    document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = t(e.dataset.i); });
    if (!S.edited) $('text').value = t('sample');
    $('k-satz').value = $('text').value;
    $('rate').value = PV.speechRate(); $('rate-v').textContent = PV.speechRate().toFixed(1) + '×';
    drawVoices(); drawOwn(); say(S.msg);
}
async function load() {
    S.voices = await PV.voices();
    try { S.own = await ST.liste(); S.info = await ST.speicher(); } catch { S.own = []; S.info = null; say('eStore'); }
    draw();
    AUF.setzeStand(S.own.length);
    KI.setzeStimmen(S.own);
    PB.setzeStimmen(S.own);
    AUF.markiere();
    if (!window.speechSynthesis) say('noTts'); else if (!S.voices.some((v) => !v.own)) say('noVoices');
}

H.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
// Testsatz steht in „Vorlesen“ und bei der Hörprobe: ein Wert, zwei Felder
$('text').addEventListener('input', () => { S.edited = true; $('k-satz').value = $('text').value; });
$('k-satz').addEventListener('input', () => { S.edited = true; $('text').value = $('k-satz').value; });
function zeigeTab(name) {
    AUF.pause(); AUF.stumm();
    document.querySelectorAll('[data-tab]').forEach((b) => { const an = b.dataset.tab === name; b.setAttribute('aria-selected', String(an)); $('t-' + b.dataset.tab).hidden = !an; });
    if (name === 'ai') KI.zeichne();                                // Verbrauch und Kostenhinweis-Stand auffrischen
    if (name === 'probe') PB.zeichne();                             // Modell kann in „KI & Hörprobe“ gewechselt worden sein
}
document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => zeigeTab(b.dataset.tab)));
$('rate').addEventListener('input', () => { PV.setSpeechRate($('rate').value); $('rate-v').textContent = PV.speechRate().toFixed(1) + '×'; });
$('all').addEventListener('change', drawVoices);
$('say').addEventListener('click', async () => {
    AUF.stumm(); KI.stoppe();
    say('');
    const text = $('text').value;
    const sprich = () => PV.speak(null, text, { onAudio: () => say('ai') });
    try {
        let r;
        try { r = await sprich(); } catch (e) {
            if (e.code !== 'CONFIRM_NEEDED') throw e;
            if (!(await KI.frage(KI.preis(e.model, e.chars), e.chars))) return;
            r = await sprich();
        }
        KI.zeichne();
        if (r.fallback) say('fallback');
    } catch (e) {
        if (PV.defaultVoice().startsWith('own:') && !ERR[e.code]) { S.msg = ''; $('msg').textContent = KI.fehlertext(e); } else say(ERR[e.code] || 'eFail');
    }
});
$('stop').addEventListener('click', () => { KI.stoppe(); PV.stopSpeaking(); AUF.stumm(); });
window.addEventListener('pagehide', () => PV.stopSpeaking());
try { window.speechSynthesis.addEventListener('voiceschanged', load); } catch { /* ohne Ereignis */ }
H.onLang(() => { draw(); AUF.sprachwechsel(); KI.sprachwechsel(); PB.zeichne(); });
AUF.start(async (geaendert) => { if (geaendert) await KI.vergiss(geaendert); await load(); });   // geänderte Stimme: alte Ergebnisse gelten nicht mehr
load();
