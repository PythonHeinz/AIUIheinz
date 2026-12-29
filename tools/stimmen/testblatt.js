/* tools/stimmen/testblatt.js – Testblatt: Laut-Hinweise einzeln erzeugen und nach Gehör bewerten, je Stimme und Modell gespeichert. Gesendet wird nur über HeinzProviders.speak. */
import { HeinzProviders as PV } from '../../lib/providers.js';
import * as TTS from '../../lib/shared/tts.js';
import * as KI from './ki.js';

const H = window.Heinz;
const D = {
    en: { help: 'Each tap creates one short sentence. Listen, then rate. Results are stored per voice and model; replaying costs nothing.', who: 'Voice', model: 'Model', none: 'Record a voice first.',
        play: 'Listen', wait: 'creating …', ja: 'works', halb: 'partly', nein: 'no', count: '{n} of {max} rated', res: 'Usable so far', resNone: 'Nothing rated “works” yet.', copy: 'Copy', copied: 'Copied',
        pause: 'In the radio play, [pause: 2] always works: the app inserts the silence itself.' },
    de: { help: 'Jedes Antippen erzeugt einen kurzen Satz. Anhören, dann bewerten. Die Ergebnisse werden je Stimme und Modell gespeichert; erneutes Anhören kostet nichts.', who: 'Stimme', model: 'Modell', none: 'Nimm zuerst eine Stimme auf.',
        play: 'Anhören', wait: 'wird erzeugt …', ja: 'klappt', halb: 'halb', nein: 'nein', count: '{n} von {max} bewertet', res: 'Bisher brauchbar', resNone: 'Noch nichts mit „klappt“ bewertet.', copy: 'Kopieren', copied: 'Kopiert',
        pause: 'Im Hörspiel klappt [pause: 2] immer: die Stille setzt die App selbst ein.' },
};
/* Gruppe: [Name en, Name de, [Hinweis, Zusatzlaut de, Zusatzlaut en]]. Je Gruppe entstehen Varianten: Hinweis allein, Hinweis mit ausgeschriebenem Laut, gegebenenfalls zweiter Hinweis. */
export const HINWEISE = [
    ['laugh', 'Laughing', 'Lachen', ['[laughing]'], ['[laughing] Hahaha!', '[laughing] Hahaha!'], ['[chuckle]']],
    ['inhale', 'Breathing in', 'Einatmen', ['[inhale]'], ['[inhale] Hhhh…', '[inhale] Hhhh…']],
    ['exhale', 'Breathing out', 'Ausatmen', ['[exhale]'], ['[exhale] Puuuh.', '[exhale] Phew.']],
    ['sigh', 'Sighing', 'Seufzen', ['[sigh]'], ['[sigh] Haaach…', '[sigh] Haaah…']],
    ['throat', 'Clearing throat', 'Räuspern', ['[clears throat]'], ['[clears throat] Ähem.', '[clears throat] Ahem.'], ['[clearing throat]']],
    ['cough', 'Coughing', 'Husten', ['[cough]'], ['[cough] Öhö, öhö.', '[cough] Kh, kh.'], ['[coughing]']],
    ['moan', 'Moaning', 'Stöhnen', ['[moaning]'], ['[moaning] Ohhh…', '[moaning] Ohhh…'], ['[groan]']],
    ['pant', 'Panting', 'Keuchen', ['[panting]'], ['[panting] Hah, hah, hah.', '[panting] Hah, hah, hah.']],
    ['whisper', 'Whispering', 'Flüstern', ['[whispering]'], null, ['[whisper in small voice]']],
    ['excited', 'Excited', 'Aufgeregt', ['[excited]']],
    ['sad', 'Sad', 'Traurig', ['[sad]']],
    ['pause', 'Pause', 'Pause', ['[short pause]'], ['…', '…'], ['[long pause]']],
];
const SATZ = { de: ['Also, pass auf.', 'Jetzt geht es weiter.'], en: ['Now listen.', 'Here we go.'] };
/** Die Varianten einer Gruppe als fertige Testsätze in der Sprache der Stimme ('de' | 'en'). */
export function varianten(g, sprache) {
    const i = sprache === 'de' ? 0 : 1, [davor, danach] = SATZ[sprache === 'de' ? 'de' : 'en'];
    const roh = [g[3] && g[3][0], g[4] && g[4][i], g[5] && g[5][0]].filter(Boolean);
    return roh.map((h) => ({ hinweis: h, text: davor + ' ' + h + ' ' + danach }));
}

const KEY = 'heinz_stimmen_testblatt';
const $ = (id) => document.getElementById(id);
const t = (k, v) => H.t(D, k, v);
const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props || {}); e.append(...kids); return e; };
const S = { own: [], laeuft: '', fehler: {} };
const lies = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const stimme = () => S.own.find((v) => v.id === $('p-who').value);
const fach = () => $('p-who').value + '|' + PV.speechModel();
function bewerte(hinweis, wert) {
    const alle = lies(), f = alle[fach()] || (alle[fach()] = {});
    if (f[hinweis] === wert) delete f[hinweis]; else f[hinweis] = wert;      // zweites Tippen nimmt die Wertung zurück
    try { localStorage.setItem(KEY, JSON.stringify(alle)); } catch { $('p-msg').textContent = 'localStorage'; }
    zeichne();
}
async function sprich(v) {
    const s = stimme(); if (!s) return;
    PV.stopSpeaking(); KI.stoppe();
    const marke = S.laeuft = fach() + '|' + v.hinweis;
    delete S.fehler[marke]; zeichne();
    const los = () => PV.speak('own:' + s.id, v.text, { model: PV.speechModel() });
    try {
        try { await los(); }
        catch (e) {
            if (e.code !== 'CONFIRM_NEEDED') throw e;
            if (await KI.frage(KI.preis(e.model, e.chars), e.chars, { vor: $('p-list') })) await los();
        }
    } catch (e) { S.fehler[marke] = KI.fehlertext(e); }
    if (S.laeuft === marke) S.laeuft = '';
    zeichne();
}
export function zeichne() {
    document.querySelectorAll('[data-p]').forEach((e) => { e.textContent = t(e.dataset.p); });
    const alt = $('p-who').value;
    $('p-who').replaceChildren(...S.own.map((v) => el('option', { value: v.id, textContent: v.name })));
    if (S.own.some((v) => v.id === alt)) $('p-who').value = alt;
    $('p-model').value = PV.speechModel();
    const s = stimme(), werte = lies()[fach()] || {};
    if (!s) { $('p-list').replaceChildren(el('p', { className: 'help', textContent: t('none') })); $('p-res').textContent = ''; $('p-count').textContent = ''; $('p-copy').hidden = true; return; }
    const sprache = String(s.sprache).slice(0, 2), alleV = HINWEISE.flatMap((g) => varianten(g, sprache));
    $('p-count').textContent = t('count', { n: alleV.filter((v) => werte[v.hinweis]).length, max: alleV.length });
    $('p-list').replaceChildren(...HINWEISE.map((g) => el('div', { className: 'st-probe' }, el('b', { textContent: H.lang === 'de' ? g[2] : g[1] }),
        ...varianten(g, sprache).map((v) => {
            const marke = fach() + '|' + v.hinweis;
            const p = el('button', { type: 'button', className: 'ibtn st-play', title: t('play'), innerHTML: '<svg class="i"><use href="/lib/icons.svg#i-volume"/></svg>' });
            p.setAttribute('aria-label', t('play') + ' ' + v.hinweis);
            p.addEventListener('click', () => sprich(v));
            const noten = ['ja', 'halb', 'nein'].map((w) => { const b = el('button', { type: 'button', className: 'st-note', textContent: t(w) }); b.dataset.note = w; b.setAttribute('aria-pressed', String(werte[v.hinweis] === w)); b.addEventListener('click', () => bewerte(v.hinweis, w)); return b; });
            const zeile = el('div', { className: 'st-var' }, p, el('code', { textContent: v.hinweis }), el('span', { className: 'st-noten' }, ...noten));
            zeile.dataset.hinweis = v.hinweis;
            const status = S.laeuft === marke ? t('wait') : S.fehler[marke] || '';
            if (status) zeile.append(el('small', { textContent: status }));
            return zeile;
        }))));
    const gut = alleV.filter((v) => werte[v.hinweis] === 'ja').map((v) => v.hinweis);
    $('p-res').textContent = gut.length ? gut.join('\n') : t('resNone');
    $('p-copy').hidden = !gut.length;
}
export function setzeStimmen(own) { S.own = own.filter((v) => v.dienst === 'openrouter'); zeichne(); }

$('p-model').append(...TTS.MODELLE.map((m) => el('option', { value: m.id, textContent: m.name })));
$('p-model').addEventListener('change', () => { PV.setSpeechModel($('p-model').value); zeichne(); });
$('p-who').addEventListener('change', zeichne);
$('p-copy').addEventListener('click', () => { H.copy($('p-res').textContent).then(() => { $('p-copy').textContent = t('copied'); }); });
