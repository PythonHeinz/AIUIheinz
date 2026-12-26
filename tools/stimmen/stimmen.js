/* tools/stimmen/stimmen.js – Seite „Stimmen“: Testsatz, Standardstimme, eigene Stimmen (ansehen, löschen). Gesprochen wird nur über HeinzProviders.speak. */
import { HeinzProviders as PV } from '../../lib/providers.js';
import { HeinzStimmen as ST } from '../../lib/shared/stimmen.js';
import * as AUF from './aufnahme.js';
import * as KI from './ki.js';

const H = window.Heinz;
const D = {
    en: { sub: 'voices', test: 'Test sentence', sample: 'This is a test. Can you hear me well? Then this voice works.', rate: 'Speed', say: 'Speak', stop: 'Stop',
        std: 'Default voice', auto: 'Automatic', autoD: 'an offline voice in the app language', all: 'Show all languages', off: 'on this device', net: 'network voice, needs “Allow online”',
        own: 'My voices', none: 'No own voice yet.', play: 'Listen', del: 'Delete', del2: 'Really delete?', soon: 'AI voice via OpenRouter', ai: 'AI voice', fallback: 'The own voice was not available (key, “Allow online” or service): browser voice used.', soonNo: 'cannot speak yet',
        ownHelp: 'Own voices are stored only in this browser and are not part of backups. Clearing the browser data removes them.',
        store: 'Storage used: {mb} MB.', fest: ' The browser will not clear it on its own.', locker: ' The browser may clear it when space runs low.',
        noTts: 'This browser has no speech output.', noVoices: 'The browser reports no voices. “Speak” uses its default.',
        eOnline: 'This voice needs the network. “Allow online” is off.', eLocal: 'No offline voice for this language on this device.', eMissing: 'This voice is not on this device.',
        eEmpty: 'Enter a sentence first.', eFail: 'Speech output failed.', eStore: 'The voice storage is not available.' },
    de: { sub: 'Stimmen', test: 'Testsatz', sample: 'Das ist ein Test. Kannst du mich gut verstehen? Dann passt diese Stimme.', rate: 'Tempo', say: 'Sprechen', stop: 'Stopp',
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
function row(id, name, info, checked) {
    const radio = el('input', { type: 'radio', name: 'std', value: id, checked });
    radio.addEventListener('change', () => { PV.setDefaultVoice(id); say(''); drawVoices(); });
    return el('div', { className: 'st-voice' + (checked ? ' on' : '') }, el('label', {}, radio, el('span', {}, name, el('small', { textContent: info }))));
}
function drawVoices() {
    const std = PV.defaultVoice(), browser = S.voices.filter((v) => !v.own);
    const fit = browser.filter((v) => $('all').checked || v.lang.slice(0, 2).toLowerCase() === H.lang || v.id === std);
    $('voices').replaceChildren(row('', t('auto'), t('autoD'), !S.voices.some((v) => v.id === std)),
        ...S.voices.filter((v) => v.own && v.service === 'openrouter').map((v) => row(v.id, v.name, v.lang + ' · ' + t('soon'), v.id === std)),
        ...fit.map((v) => row(v.id, v.name, v.lang + ' · ' + t(v.local ? 'off' : 'net'), v.id === std)));
}
function drawOwn() {
    $('own-h').textContent = t('own') + ' (' + S.own.length + '/' + ST.MAX + ')';
    $('own').replaceChildren(...(S.own.length ? S.own.map((v) => {
        const b = el('button', { type: 'button', className: 'pill st-del' + (S.arm === v.id ? ' danger' : ''), textContent: t(S.arm === v.id ? 'del2' : 'del') });
        b.addEventListener('click', async () => {
            if (S.arm !== v.id) { S.arm = v.id; drawOwn(); return; }
            S.arm = ''; AUF.stumm();
            try { await ST.loeschen(v.id); await KI.vergiss(v.id); if (PV.defaultVoice() === 'own:' + v.id) PV.setDefaultVoice(''); } catch { say('eStore'); }
            load();
        });
        const p = el('button', { type: 'button', className: 'pill st-play', textContent: t('play') });
        p.dataset.play = v.id; p.dataset.label = t('play');
        p.addEventListener('click', async () => { try { PV.stopSpeaking(); const rec = await ST.holen(v.id); if (rec) AUF.spiele(rec.clips[0].blob, v.id); } catch { say('eStore'); } });
        return el('div', { className: 'st-voice' }, el('label', {}, el('span', {}, v.name, el('small', { textContent: v.sprache + ' · ' + v.clips + '× · ' + t(v.dienst === 'openrouter' ? 'soon' : 'soonNo') }))), p, b);
    }) : [el('p', { className: 'help', textContent: t('none') })]));
    const i = S.info;
    $('store').textContent = i && i.anzahl ? t('store', { mb: (i.bytes / 1048576).toFixed(1) }) + (i.dauerhaft === true ? t('fest') : i.dauerhaft === false ? t('locker') : '') : '';
}
function draw() {
    document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = t(e.dataset.i); });
    if (!S.edited) $('text').value = t('sample');
    $('rate').value = PV.speechRate(); $('rate-v').textContent = PV.speechRate().toFixed(1) + '×';
    drawVoices(); drawOwn(); say(S.msg);
}
async function load() {
    S.voices = await PV.voices();
    try { S.own = await ST.liste(); S.info = await ST.speicher(); } catch { S.own = []; S.info = null; say('eStore'); }
    draw();
    AUF.setzeStand(S.own.length);
    KI.setzeStimmen(S.own);
    AUF.markiere();
    if (!window.speechSynthesis) say('noTts'); else if (!S.voices.some((v) => !v.own)) say('noVoices');
}

H.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
$('text').addEventListener('input', () => { S.edited = true; });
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
H.onLang(() => { draw(); AUF.sprachwechsel(); KI.sprachwechsel(); });
AUF.start(load);
load();
