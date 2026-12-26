/* tools/hoerspiel/ui/main.js – Schritt 1: Stück und Umfang wählen, Rollen besetzen, Takes und Schätzung zeigen. Noch kein Erzeugen, keine Anfrage. */
import { HeinzStore } from '../../../lib/store.js';
import { HeinzStimmen } from '../../../lib/shared/stimmen.js';
import { MODELLE, STANDARD, schaetze } from '../../../lib/shared/tts.js';
import * as M from '../mod/daten.js';

const H = window.Heinz;
const D = {
    en: { sub: 'Radio play', k1: '1 · Piece and cast', k2: '2 · Takes', k3: '3 · Export', stueck: 'Piece', szenen: 'Scenes', ganz: 'Whole piece', rollen: 'Cast', regie: 'Stage directions (Regie)', rStumm: 'silent', rErz: 'read by the narrator', rEigen: 'own voice', klammern: 'Also speak actions and (brackets)',
        leer: 'No pieces yet. Write one in the scene workshop first.', ohneSzene: 'This piece has no scene yet.', erz: 'Narrator', regieName: 'Stage directions', stumm: 'silent here', stimme: 'Voice', modell: 'Model', ohne: '– no voice –', keine: 'You have no own voice yet. Record one under Set up › Voices.',
        summe: '{n} takes, {z} characters', nichts: 'Nothing to speak with this selection.', zeigen: 'Show takes', pause: 'Pause {s} s', ref: 'Voice sample sent with each take', ref20: 'first 20 seconds (less data)', refAlles: 'whole recording (more data)',
        dauer: 'Length, roughly', min: '{n} min', kosten: 'Cost, estimated', unbekannt: 'unknown', wenig: 'under US$ 0.01', ungefaehr: 'about US$ {x}', daten: 'Upload, up to', mb: '{n} MB', bereit: 'Roles ready', von: '{a} of {b}',
        hinweis: 'Generating costs money at OpenRouter. Your voice recording is sent to the cloud with every take.', folgt: 'Generating and the MP3 download are not built yet.' },
    de: { sub: 'Hörspiel', k1: '1 · Stück und Besetzung', k2: '2 · Takes', k3: '3 · Export', stueck: 'Stück', szenen: 'Szenen', ganz: 'Ganzes Stück', rollen: 'Besetzung', regie: 'Regie', rStumm: 'stumm', rErz: 'vom Erzähler gesprochen', rEigen: 'eigene Stimme', klammern: 'Handlungen und (Klammern) mitsprechen',
        leer: 'Noch kein Stück da. Schreib zuerst eines in der Szenenwerkstatt.', ohneSzene: 'Dieses Stück hat noch keine Szene.', erz: 'Erzähler', regieName: 'Regie', stumm: 'hier stumm', stimme: 'Stimme', modell: 'Modell', ohne: '– keine Stimme –', keine: 'Du hast noch keine eigene Stimme. Nimm eine auf unter Einrichten › Stimmen.',
        summe: '{n} Takes, {z} Zeichen', nichts: 'Bei dieser Auswahl gibt es nichts zu sprechen.', zeigen: 'Takes anzeigen', pause: 'Pause {s} s', ref: 'Stimmprobe, die mit jedem Take mitgeht', ref20: 'die ersten 20 Sekunden (weniger Daten)', refAlles: 'ganze Aufnahme (mehr Daten)',
        dauer: 'Länge, grob', min: '{n} Min.', kosten: 'Kosten, geschätzt', unbekannt: 'unbekannt', wenig: 'unter 0,01 US$', ungefaehr: 'rund {x} US$', daten: 'Upload, bis zu', mb: '{n} MB', bereit: 'Rollen besetzt', von: '{a} von {b}',
        hinweis: 'Das Erzeugen kostet bei OpenRouter Geld. Deine Stimmaufnahme geht mit jedem Take in die Cloud.', folgt: 'Erzeugen und MP3-Download sind noch nicht gebaut.' },
};
const t = (k, v) => H.t(D, k, v);
const $ = (id) => document.getElementById(id);
const el = (tag, props, ...kinder) => { const e = Object.assign(document.createElement(tag), props); e.append(...kinder); return e; };
const zahl = (n) => n.toLocaleString(H.lang);
let stimmen = [], stand = null, stueck = null, d = null;

const rollenName = (r) => (r.id === 'erz' ? t('erz') : r.id === 'regie' ? t('regieName') : r.name);
const besetzt = (ein, id) => stimmen.find((v) => v.id === (ein.rollen[id] || {}).stimme);

function rolle(r, ein) {
    const w = ein.rollen[r.id] || {};
    const auswahl = (label, wert, optionen, feld) => {
        const s = el('select', { className: 'sel' }, ...optionen.map(([v, n]) => el('option', { value: v, textContent: n })));
        s.value = wert; s.setAttribute('aria-label', rollenName(r) + ': ' + label); s.dataset.feld = feld; s.dataset.rolle = r.id;
        return s;
    };
    const led = el('span', { className: 'hs-led' + (besetzt(ein, r.id) ? ' an' : '') });
    return el('div', { className: 'hs-rolle' }, el('div', { className: 'hs-kopf' }, led, el('span', { textContent: rollenName(r) }), el('small', { textContent: r.spricht ? '' : t('stumm') })),
        auswahl(t('stimme'), besetzt(ein, r.id) ? w.stimme : '', [['', t('ohne')], ...stimmen.map((v) => [v.id, v.name])], 'stimme'),
        auswahl(t('modell'), MODELLE.some((m) => m.id === w.modell) ? w.modell : STANDARD, MODELLE.map((m) => [m.id, m.name]), 'modell'));
}

function zeichne() {
    document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = t(e.dataset.i); });
    const s = M.stuecke(), E = M.einstellungen();
    d = s.d;
    stueck = s.liste.find((x) => x.id === E.stueck) || s.liste.find((x) => x.linie.length) || s.liste[0] || null;
    $('leer').hidden = !!(stueck && stueck.linie.length);
    $('leer').textContent = t(stueck ? 'ohneSzene' : 'leer');
    $('wahl').hidden = !stueck;
    $('stueck').replaceChildren(...s.liste.map((x) => el('option', { value: x.id, textContent: x.name })));
    const ein = stueck ? M.jeStueck(stueck.id) : M.jeStueck('');
    stand = stueck ? M.bereite(d, stueck, ein) : { szenen: [], rollen: [], takes: [] };
    if (stueck) $('stueck').value = stueck.id;
    $('alle').checked = !ein.umfang;
    $('szenen').replaceChildren(...(stueck ? stueck.linie : []).map((sz, i) => {
        const haken = el('input', { type: 'checkbox', checked: !ein.umfang || ein.umfang.includes(sz.id) });
        haken.dataset.szene = sz.id;
        return el('label', { className: 'chkrow' }, haken, el('span', { textContent: (i + 1) + ' · ' + (sz.titel || sz.ort || '…') }));
    }));
    $('rollen').replaceChildren(...stand.rollen.filter((r) => r.id !== 'regie' || ein.regie === 'eigen').map((r) => rolle(r, ein)));
    $('keine').hidden = stimmen.length > 0;
    $('keine').textContent = t('keine');
    $('regie').value = ein.regie;
    $('klammern').checked = ein.klammern;
    $('referenz').value = E.referenz;
    zeichneTakes(ein);
    zeichneSchaetzung(ein, E.referenz);
}

function zeichneTakes(ein) {
    const takes = stand.takes.filter((x) => x.typ === 'take');
    $('takes-sum').textContent = takes.length ? t('summe', { n: zahl(takes.length), z: zahl(takes.reduce((n, x) => n + x.text.length, 0)) }) : t('nichts');
    $('takes-auf').hidden = !takes.length;
    if (!$('takes-auf').open) { $('takes').replaceChildren(); return; }
    $('takes').replaceChildren(...stand.takes.map((x) => {
        if (x.typ === 'pause') return el('li', { className: 'hs-pause', textContent: t('pause', { s: x.sekunden }) });
        const r = stand.rollen.find((y) => y.id === x.rolle);
        return el('li', {}, el('span', { className: 'hs-led' }), el('span', {}, el('b', { textContent: r ? rollenName(r) : x.rolle }), x.text));
    }));
}

/* Stimmprobe als Base64 je Anfrage: WAV 24 kHz mono 16 Bit = 48 000 Byte je Sekunde */
const probe = (v, ref) => ((ref === '20' ? Math.min(v.bytes, 20 * 48000) : v.bytes) * 4) / 3;
function zeichneSchaetzung(ein, ref) {
    const takes = stand.takes.filter((x) => x.typ === 'take'), zeichen = takes.reduce((n, x) => n + x.text.length, 0);
    let usd = 0, offen = false, bytes = 0;
    takes.forEach((x) => {
        const w = ein.rollen[x.rolle] || {}, k = schaetze(MODELLE.some((m) => m.id === w.modell) ? w.modell : STANDARD, x.text.length), v = besetzt(ein, x.rolle);
        if (k === null) offen = true; else usd += k;
        if (v) bytes += probe(v, ref);
    });
    const sprechen = stand.rollen.filter((r) => r.spricht), alleBesetzt = sprechen.every((r) => besetzt(ein, r.id));
    const zeilen = [
        ['bereit', t('von', { a: sprechen.filter((r) => besetzt(ein, r.id)).length, b: sprechen.length })],
        ['dauer', t('min', { n: zahl(Math.ceil(zeichen / 900)) })],
        ['kosten', offen ? t('unbekannt') : usd > 0 && usd < 0.01 ? t('wenig') : t('ungefaehr', { x: usd.toLocaleString(H.lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) })],
        ['daten', alleBesetzt && takes.length ? t('mb', { n: zahl(Math.ceil(bytes / 1e6)) }) : '–'],
    ];
    $('schaetzung').replaceChildren(...zeilen.flatMap(([k, v]) => { const dd = el('dd', { textContent: v }); dd.dataset.wert = k; return [el('dt', { textContent: t(k) }), dd]; }));
}

document.querySelector('main').addEventListener('change', (ev) => {
    const e = ev.target;
    if (e.id === 'stueck') M.setze((x) => { x.stueck = e.value; });
    else if (e.id === 'referenz') M.setze((x) => { x.referenz = e.value; });
    else if (e.id === 'alle') M.setzeStueck(stueck.id, (s) => { s.umfang = e.checked ? null : []; });
    else if (e.dataset.szene) M.setzeStueck(stueck.id, (s) => {
        const an = [...$('szenen').querySelectorAll('input:checked')].map((i) => i.dataset.szene);
        s.umfang = an.length === stueck.linie.length ? null : an;
    });
    else if (e.id === 'regie') M.setzeStueck(stueck.id, (s) => { s.regie = e.value; });
    else if (e.id === 'klammern') M.setzeStueck(stueck.id, (s) => { s.klammern = e.checked; });
    else if (e.dataset.rolle) M.setzeStueck(stueck.id, (s) => { s.rollen[e.dataset.rolle] = Object.assign({}, s.rollen[e.dataset.rolle], { [e.dataset.feld]: e.value }); });
    else return;
    zeichne();
});
$('takes-auf').addEventListener('toggle', () => zeichneTakes(M.jeStueck(stueck ? stueck.id : '')));

H.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
H.onLang(zeichne);
await HeinzStore.open();
try { stimmen = (await HeinzStimmen.liste()).filter((v) => v.dienst === 'openrouter'); } catch { /* ohne IndexedDB keine eigenen Stimmen */ }
zeichne();
window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
