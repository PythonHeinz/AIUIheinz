/* tools/hoerspiel/ui/main.js – Stück und Umfang wählen, Rollen besetzen, Sprechfassung, Takes erzeugen und anhören, MP3 exportieren.
 * Anfragen nach außen nur über P.synthesize und erst nach „Online erlauben“ und dem Kostenhinweis. */
import { HeinzStore } from '../../../lib/store.js';
import { HeinzStimmen } from '../../../lib/shared/stimmen.js';
import { MODELLE, STANDARD, schaetze } from '../../../lib/shared/tts.js';
import { HeinzProviders as P } from '../../../lib/providers.js';
import { haltWach } from '../mod/wach.js';
import * as M from '../mod/daten.js';
import * as L from '../mod/lager.js';
import { mitFassung } from '../mod/takes.js';
import { CHIPS, GRUPPE, schluesselVon, mitSignal, vorschlaege } from '../mod/signale.js';
import { folge, alsMp3, dateiname } from '../mod/mix.js';

const H = window.Heinz;
const D = {
    en: { sub: 'Radio play', tCast: 'Cast', tTakes: 'Takes ({n})', tExport: 'Export', gewaehlt: '{a} of {b} selected', besetzt: 'Cast', nichtBesetzt: 'No voice', zuExport: 'To export', leiste: '{a}/{b} generated · {k}', fAlle: 'All', fOffen: 'Open', fErzeugt: 'Generated', fOhne: 'No voice', filterLeer: 'No take matches this filter.', stBereit: 'Ready', stOffen: 'Open', stOhne: 'No voice', stLaedt: 'Generating', stFehler: 'Failed', mehr: 'Show more or less of take {n}', stueck: 'Piece', szenen: 'Scenes', ganz: 'Whole piece', rollen: 'Cast', regie: 'Stage directions (Regie)', rStumm: 'silent', rErz: 'read by the narrator', rEigen: 'own voice', klammern: 'Also speak actions and (brackets)',
        leer: 'No pieces yet. Write one in the scene workshop first.', ohneSzene: 'This piece has no scene yet.', erz: 'Narrator', regieName: 'Stage directions', stumm: 'silent here', stimme: 'Voice', modell: 'Model', ohne: '– no voice –', keine: 'You have no own voice yet. Record one under Set up › Voices.',
        summe: '{n} takes, {z} characters', nichts: 'Nothing to speak with this selection.', pause: 'Pause {s} s', ref: 'Voice sample sent with each take', ref20: 'first 20 seconds (less data)', refAlles: 'whole recording (more data)',
        dauer: 'Length, roughly', min: '{n} min', kosten: 'Cost, estimated', unbekannt: 'unknown', wenig: 'under US$ 0.01', ungefaehr: '~US$ {x}', daten: 'Upload, up to', mb: '{n} MB', bereit: 'Roles ready', von: '{a} of {b}',
        hinweis: 'Generating costs money at OpenRouter. Your voice recording is sent to the cloud with every take.', sfCloud: 'This model is in the cloud: the text of the takes is sent there.', sfHilfe: 'The pencil opens the spoken version of a take. Cues in [square brackets] steer the delivery (Fish S2 models).', vorschlagen: 'Suggest cues', dashboard: 'Dashboard: {m}', keinDashboard: 'Dashboard model (none chosen)', zurueck: 'Undo suggestions',
        keinModell: 'Choose a model first.', sfLaeuft: 'Asking the model, {a} of {b} …', sfFertig: 'Cues added: {n}. Takes with a new cue must be generated again.', sfFehler: 'The model did not give a usable answer. Choose another one.', f404: 'The provider no longer has this model. Choose another one.', f401: 'The provider rejects the key. Check it in the Dashboard.', f402: 'No credit left at the provider.', f429: 'Too many requests. Wait a moment or choose another model.', fHttp: 'The service reports error {n}. Try again or choose another model.',
        g_geprueft: 'Tested with your voice', g_laute: 'Sounds', g_ton: 'Tone and pauses', g_gefuehl: 'Feelings', g_mehr: 'More feelings', eigenes: 'You can also write your own cue, e.g. [whispering nervously].', bearbeiten: 'Edit spoken version of take {n}', speichern: 'Save', original: 'Original text', nurFish: 'This model may read the brackets aloud.',
        pauseW: 'Pause between speakers', pauseE: 'Pause at narrator and new scene', ansage: 'Spoken intro “AI voices” (narrator)', teile: 'One file per scene', ansageText: '{t}. A radio play with AI voices.', kiStimmen: 'AI voices',
        mp3: 'Export MP3', mp3Fehlt: 'Takes still missing: {n}', mp3Laeuft: 'Exporting MP3, take {a} of {b} …', mp3Datei: 'Save {n} ({mb} MB)', mp3Fehler: 'Export failed: ', mp3Ab: 'Export cancelled.',
        standZeile: '{a} of {b} generated', offenZahl: '{n} open', uebersprungen: '{n} without voice (skipped)', alle: 'Generate all', weiter: 'Generate the rest ({n})', nichtsOffen: 'Everything is generated', abbrechen: 'Cancel', laeuft: 'Take {a} of {b}', 
        spielen: 'Play take {n}', halten: 'Stop', neu: 'Generate take {n} again', ok: 'I understand, generate', nein: 'Not now', limit: 'The daily limit of {n} characters is reached.', limitJa: 'Continue for this piece',
        gesendet: 'Sent: {z} characters, by the price list {k}', fehler: 'Failed takes: {n}. Tap ▶ to try again.', abgebrochen: 'Cancelled. Finished takes are kept.', durch: 'Done.', wach: 'The screen could not be kept awake. Leave the page open and the screen on.',
        eOnline: '“Allow online” is off. Switch it on in the Dashboard under Connection & privacy.', eKey: 'No OpenRouter key. Enter it in the Dashboard under Models.', eDaily: 'Daily limit reached.', eClone: 'This model cannot copy a voice.',
        eNet: 'No connection to the service.', eTime: 'No answer within 90 seconds. It may still be billed.', eFull: 'No space left to keep the recording.', eFail: 'Failed: ' },
    de: { sub: 'Hörspiel', tCast: 'Besetzung', tTakes: 'Takes ({n})', tExport: 'Export', gewaehlt: '{a} von {b} gewählt', besetzt: 'Besetzt', nichtBesetzt: 'Keine Stimme', zuExport: 'Zu Export', leiste: '{a}/{b} erzeugt · {k}', fAlle: 'Alle', fOffen: 'Offen', fErzeugt: 'Erzeugt', fOhne: 'Ohne Stimme', filterLeer: 'Kein Take passt zu diesem Filter.', stBereit: 'Bereit', stOffen: 'Offen', stOhne: 'Keine Stimme', stLaedt: 'Wird erzeugt', stFehler: 'Fehler', mehr: 'Take {n} auf- oder zuklappen', stueck: 'Stück', szenen: 'Szenen', ganz: 'Ganzes Stück', rollen: 'Besetzung', regie: 'Regie', rStumm: 'stumm', rErz: 'vom Erzähler gesprochen', rEigen: 'eigene Stimme', klammern: 'Handlungen und (Klammern) mitsprechen',
        leer: 'Noch kein Stück da. Schreib zuerst eines in der Szenenwerkstatt.', ohneSzene: 'Dieses Stück hat noch keine Szene.', erz: 'Erzähler', regieName: 'Regie', stumm: 'hier stumm', stimme: 'Stimme', modell: 'Modell', ohne: '– keine Stimme –', keine: 'Du hast noch keine eigene Stimme. Nimm eine auf unter Einrichten › Stimmen.',
        summe: '{n} Takes, {z} Zeichen', nichts: 'Bei dieser Auswahl gibt es nichts zu sprechen.', pause: 'Pause {s} s', ref: 'Stimmprobe, die mit jedem Take mitgeht', ref20: 'die ersten 20 Sekunden (weniger Daten)', refAlles: 'ganze Aufnahme (mehr Daten)',
        dauer: 'Länge, grob', min: '{n} Min.', kosten: 'Kosten, geschätzt', unbekannt: 'unbekannt', wenig: 'unter 0,01 US$', ungefaehr: '~{x} US$', daten: 'Upload, bis zu', mb: '{n} MB', bereit: 'Rollen besetzt', von: '{a} von {b}',
        hinweis: 'Das Erzeugen kostet bei OpenRouter Geld. Deine Stimmaufnahme geht mit jedem Take in die Cloud.', sfCloud: 'Dieses Modell läuft in der Cloud: Der Text der Takes geht dorthin.', sfHilfe: 'Der Stift öffnet die Sprechfassung eines Takes. Signalwörter in [eckigen Klammern] steuern den Vortrag (Fish-S2-Modelle).', vorschlagen: 'Signalwörter vorschlagen', dashboard: 'Dashboard: {m}', keinDashboard: 'Dashboard-Modell (keines gewählt)', zurueck: 'Vorschläge zurücknehmen',
        keinModell: 'Wähle zuerst ein Modell.', sfLaeuft: 'Das Modell wird gefragt, {a} von {b} …', sfFertig: 'Signalwörter gesetzt: {n}. Takes mit neuem Signalwort müssen neu erzeugt werden.', sfFehler: 'Das Modell hat nichts Brauchbares geliefert. Wähle ein anderes.', f404: 'Dieses Modell gibt es beim Anbieter nicht mehr. Wähle ein anderes.', f401: 'Der Anbieter lehnt den Schlüssel ab. Prüfe ihn im Dashboard.', f402: 'Beim Anbieter ist kein Guthaben mehr.', f429: 'Zu viele Anfragen. Warte kurz oder wähle ein anderes Modell.', fHttp: 'Der Dienst meldet Fehler {n}. Versuch es noch einmal oder wähle ein anderes Modell.',
        g_geprueft: 'Mit deiner Stimme geprüft', g_laute: 'Laute', g_ton: 'Ton und Pausen', g_gefuehl: 'Gefühle', g_mehr: 'Weitere Gefühle', eigenes: 'Eigene Hinweise gehen auch, am besten auf Englisch, z. B. [whispering nervously].', bearbeiten: 'Sprechfassung von Take {n} bearbeiten', speichern: 'Speichern', original: 'Originaltext', nurFish: 'Dieses Modell liest die Klammern vielleicht mit vor.',
        pauseW: 'Pause beim Sprecherwechsel', pauseE: 'Pause bei Erzähler und Szene', ansage: 'Gesprochene Ansage „KI-Stimmen“ (Erzähler)', teile: 'Je Szene eine Datei', ansageText: '{t}. Ein Hörspiel mit KI-Stimmen.', kiStimmen: 'KI-Stimmen',
        mp3: 'MP3 exportieren', mp3Fehlt: 'Es fehlen noch Takes: {n}', mp3Laeuft: 'Exportiere MP3, Take {a} von {b} …', mp3Datei: '{n} speichern ({mb} MB)', mp3Fehler: 'Export gescheitert: ', mp3Ab: 'Export abgebrochen.',
        standZeile: '{a} von {b} erzeugt', offenZahl: '{n} offen', uebersprungen: '{n} ohne Stimme (wird übersprungen)', alle: 'Alle erzeugen', weiter: 'Rest erzeugen ({n})', nichtsOffen: 'Alles ist erzeugt', abbrechen: 'Abbrechen', laeuft: 'Take {a} von {b}', 
        spielen: 'Take {n} abspielen', halten: 'Anhalten', neu: 'Take {n} neu erzeugen', ok: 'Verstanden, erzeugen', nein: 'Jetzt nicht', limit: 'Die Tagesgrenze von {n} Zeichen ist erreicht.', limitJa: 'Für dieses Stück fortfahren',
        gesendet: 'Gesendet: {z} Zeichen, laut Preisliste {k}', fehler: 'Gescheiterte Takes: {n}. Tipp auf ▶ für einen neuen Versuch.', abgebrochen: 'Abgebrochen. Fertige Takes bleiben erhalten.', durch: 'Fertig.', wach: 'Der Bildschirm ließ sich nicht wach halten. Lass die Seite offen und den Bildschirm an.',
        eOnline: '„Online erlauben“ ist aus. Schalte es im Dashboard unter Verbindung & Datenschutz ein.', eKey: 'Kein OpenRouter-Schlüssel. Trag ihn im Dashboard unter Modelle ein.', eDaily: 'Tagesgrenze erreicht.', eClone: 'Dieses Modell kann keine Stimme nachbilden.',
        eNet: 'Keine Verbindung zum Dienst.', eTime: 'Keine Antwort in 90 Sekunden. Berechnet werden kann es trotzdem.', eFull: 'Kein Platz mehr, um die Aufnahme zu behalten.', eFail: 'Gescheitert: ' },
};
const t = (k, v) => H.t(D, k, v);
const $ = (id) => document.getElementById(id);
const el = (tag, props, ...kinder) => { const e = Object.assign(document.createElement(tag), props); e.append(...kinder); return e; };
const zahl = (n) => n.toLocaleString(H.lang);
let stimmen = [], stand = null, stueck = null, d = null;
let jobs = [], da = new Set(), lauf = null, ton = null;          // jobs[i] gehört zu stand.takes[i]; da = gespeicherte Schlüssel
const fehler = new Map();
let kosten = '';                                        // Schlüssel -> Meldung
let rueckgaengig = null, dateien = [];                          // letzte Vorschläge, fertige MP3
let tab = 'wahl', filter = 'alle';
const offenTexte = new Set();                                    // aufgeklappte Takes
let modelle = null;                                              // Auswahl für die Vorschläge, beim ersten Öffnen von Takes geholt
const fehlerDienst = (e) => ([401, 402, 404, 429].includes(e.http) ? t('f' + e.http) : e.http ? t('fHttp', { n: e.http }) : '');
const usdText = (usd, offen) => (offen ? t('unbekannt') : usd > 0 && usd < 0.01 ? t('wenig') : t('ungefaehr', { x: usd.toLocaleString(H.lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }));
const modellVon = (ein, id) => { const m = (ein.rollen[id] || {}).modell; return MODELLE.some((x) => x.id === m) ? m : STANDARD; };

const rollenName = (r) => (r.id === 'erz' ? t('erz') : r.id === 'regie' ? t('regieName') : r.name);
const besetzt = (ein, id) => stimmen.find((v) => v.id === (ein.rollen[id] || {}).stimme);

function rolle(r, ein) {
    const w = ein.rollen[r.id] || {};
    const auswahl = (label, wert, optionen, feld) => {
        const s = el('select', { className: 'sel' }, ...optionen.map(([v, n]) => el('option', { value: v, textContent: n })));
        s.value = wert; s.setAttribute('aria-label', rollenName(r) + ': ' + label); s.dataset.feld = feld; s.dataset.rolle = r.id;
        return s;
    };
    const ok = !!besetzt(ein, r.id);
    return el('div', { className: 'hs-rolle' }, el('div', { className: 'hs-kopf' }, el('span', { className: 'hs-name', textContent: rollenName(r) }),
        el('small', { textContent: r.spricht ? '' : t('stumm') }), el('span', { className: 'hs-status' + (ok ? ' an' : ''), textContent: t(ok ? 'besetzt' : 'nichtBesetzt') })),
    el('div', { className: 'hs-paar' },
        auswahl(t('stimme'), ok ? w.stimme : '', [['', t('ohne')], ...stimmen.map((v) => [v.id, v.name])], 'stimme'),
        auswahl(t('modell'), MODELLE.some((m) => m.id === w.modell) ? w.modell : STANDARD, MODELLE.map((m) => [m.id, m.name]), 'modell')));
}

let zug = 0;
async function zeichne() {
    const meins = ++zug;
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
    if (stueck && ein.ansage && stand.takes.length) {
        const erste = stand.takes[0].szene;
        stand.takes = [{ typ: 'take', rolle: 'erz', text: t('ansageText', { t: stueck.name }), szene: erste }, ...stand.takes];
        const erz = stand.rollen.find((r) => r.id === 'erz');
        if (erz) erz.spricht = true;
    }
    stand.takes = mitFassung(stand.takes, (x) => ein.fassung[schluesselVon(x.rolle, x.text)]);
    if (stueck) $('stueck').value = stueck.id;
    const linie = stueck ? stueck.linie : [], an = linie.filter((sz) => !ein.umfang || ein.umfang.includes(sz.id)).length;
    $('szenen-zahl').textContent = t('gewaehlt', { a: an, b: linie.length });
    $('alle').disabled = an === linie.length;
    $('szenen').replaceChildren(...(stueck ? stueck.linie : []).map((sz, i) => {
        const haken = el('input', { type: 'checkbox', checked: !ein.umfang || ein.umfang.includes(sz.id) });
        haken.dataset.szene = sz.id;
        return el('label', { className: 'chkrow' }, haken, el('span', { textContent: (i + 1) + ' · ' + (sz.titel || sz.ort || '…') }));
    }));
    $('rollen').replaceChildren(...stand.rollen.filter((r) => r.id !== 'regie').map((r) => rolle(r, ein)));
    $('regie-rolle').replaceChildren(...stand.rollen.filter((r) => r.id === 'regie' && ein.regie === 'eigen').map((r) => rolle(r, ein)));
    $('keine').hidden = stimmen.length > 0;
    $('keine').textContent = t('keine');
    $('regie').value = ein.regie;
    $('klammern').checked = ein.klammern;
    $('referenz').value = E.referenz;
    ['pauseW', 'pauseE'].forEach((id) => {
        $(id).replaceChildren(...[0.2, 0.4, 0.6, 0.8, 1, 1.5, 2].map((s) => el('option', { value: String(s), textContent: zahl(s) + ' s' })));
        $(id).value = String(E[id]);
    });
    $('ansage').checked = ein.ansage;
    $('teile').checked = ein.teile;
    const zdr = P.speechZdr();
    const neu = await Promise.all(stand.takes.map(async (x) => {
        const v = x.typ === 'take' ? besetzt(ein, x.rolle) : null;
        if (!v) return null;
        const job = { text: x.text, stimme: v, modell: modellVon(ein, x.rolle), ref: E.referenz, zdr, stueck: stueck.id };
        job.key = await L.taktSchluessel(job);
        return job;
    }));
    const gespeichert = await L.alleSchluessel();
    if (meins !== zug) return;                                   // inzwischen neu gezeichnet
    jobs = neu; da = gespeichert;
    zeichneTakes();
    zeichneSchaetzung(ein, E.referenz);
    zeichneLauf();
}

function editor(x, nr) {
    const feld = el('textarea', { className: 'sel', value: x.voll || x.text, maxLength: 1200 });
    feld.setAttribute('aria-label', t('bearbeiten', { n: nr }));
    let gesetzt = false;                                          // ohne gesetzten Cursor kommt das erste Signalwort an den Anfang
    ['pointerup', 'keyup', 'input'].forEach((n) => feld.addEventListener(n, () => { gesetzt = true; }));
    const chip = ([wort, deutsch]) => {
        const b = el('button', { type: 'button', className: 'pill', textContent: H.lang === 'de' ? deutsch : wort, title: '[' + wort + ']' });
        b.dataset.wort = wort;
        b.onclick = () => {
            if (!gesetzt) { feld.setSelectionRange(0, 0); gesetzt = true; }
            const davor = feld.value.slice(0, feld.selectionStart);
            feld.setRangeText((/\S$/.test(davor) ? ' ' : '') + '[' + wort + '] ', feld.selectionStart, feld.selectionEnd, 'end');
        };
        return b;
    };
    const chips = Object.entries(CHIPS).map(([gruppe, liste]) => el('details', { className: 'hs-gruppe', open: gruppe === 'geprueft' },
        el('summary', { textContent: t('g_' + gruppe) }), el('div', { className: 'hs-chips' }, ...liste.map(chip))));
    const inhalt = el('div', { className: 'hs-editor' }, feld, ...chips, el('p', { className: 'help', textContent: t('eigenes') }));
    if (!modellVon(M.jeStueck(stueck.id), x.rolle).startsWith('fish-audio/')) inhalt.append(el('p', { className: 'help', textContent: t('nurFish') }));
    const tat = (name, klasse, fn) => { const b = el('button', { type: 'button', className: klasse, textContent: t(name) }); b.onclick = fn; return b; };
    const fertig = (wert) => { setzeFassung(x, wert); H.sheetClose(); zeichne(); };
    $('blatt-titel').textContent = 'Take ' + nr + ' · ' + rollenName(stand.rollen.find((r) => r.id === x.rolle) || { id: x.rolle, name: x.rolle });
    $('blatt-inhalt').replaceChildren(inhalt);
    $('blatt-fuss').replaceChildren(tat('speichern', 'pill acc', () => fertig(feld.value)), tat('abbrechen', 'pill', H.sheetClose), tat('original', 'pill hs-leise', () => fertig('')));
    $('blatt-x').setAttribute('aria-label', t('abbrechen'));
    H.sheetOpen('blatt');
    $('blatt-inhalt').scrollTop = 0;
}
/* leer oder gleich dem Original: Sprechfassung entfernen */
function setzeFassung(x, neu) {
    const text = String(neu).replace(/([^\s\[])\[/g, '$1 [').replace(/\](?=[\p{L}\p{N}])/gu, '] ').replace(/\s+/g, ' ').trim();
    M.setzeStueck(stueck.id, (s) => {
        const k = schluesselVon(x.rolle, x.orig);
        if (text && text !== x.orig) s.fassung[k] = text; else delete s.fassung[k];
    });
    rueckgaengig = null; leereDateien();
}

/* -> an (gespeichert) | holt | rot (gescheitert) | offen | ohne (keine Stimme) */
function zustand(i) {
    const j = jobs[i];
    if (!j) return 'ohne';
    if (lauf && lauf.i === i) return 'holt';
    return fehler.get(j.key) ? 'rot' : da.has(j.key) ? 'an' : 'offen';
}
const STATUS = { an: 'stBereit', holt: 'stLaedt', rot: 'stFehler', offen: 'stOffen', ohne: 'stOhne' };
const FILTER = { alle: () => true, offen: (z) => z === 'offen' || z === 'rot' || z === 'holt', an: (z) => z === 'an', ohne: (z) => z === 'ohne' };
function zahlen() {
    const alle = stand.takes.map((x, i) => (x.typ === 'take' ? zustand(i) : null)).filter(Boolean);
    const n = (f) => alle.filter(FILTER[f]).length;
    return { alle: alle.length, offen: n('offen'), an: n('an'), ohne: n('ohne') };
}
function zeichneTakes() {
    const takes = stand.takes.filter((x) => x.typ === 'take'), z = zahlen();
    $('t-takes').textContent = t('tTakes', { n: takes.length });
    $('takes-sum').textContent = takes.length ? t('summe', { n: zahl(takes.length), z: zahl(takes.reduce((n, x) => n + x.text.length, 0)) }) : t('nichts');
    $('filter').replaceChildren(...[['alle', 'fAlle'], ['offen', 'fOffen'], ['an', 'fErzeugt'], ['ohne', 'fOhne']].map(([f, name]) => {
        const b = el('button', { type: 'button', className: 'pill' + (filter === f ? ' acc' : ''), textContent: t(name) + ' ' + z[f] });
        b.dataset.filter = f; b.setAttribute('aria-pressed', filter === f);
        return b;
    }));
    zeichneModelle();
    $('vorschlagen').disabled = !!lauf;
    $('vorschlag-zurueck').hidden = !rueckgaengig || !!lauf;
    let nr = 0;
    const liste = [];
    stand.takes.forEach((x, i) => {
        if (x.typ === 'pause') { if (filter === 'alle') liste.push(el('li', { className: 'hs-pause', textContent: t('pause', { s: x.sekunden }) })); return; }
        nr += 1;
        const zu = zustand(i);
        if (!FILTER[filter](zu)) return;
        const r = stand.rollen.find((y) => y.id === x.rolle), j = jobs[i], k = j && j.key;
        const spielt = !!(ton && ton.i === i), meldung = k && fehler.get(k), n = nr;
        const knopf = (tat, symbol, name, aus) => {
            const b = el('button', { type: 'button', className: 'hs-knopf', disabled: aus });
            b.innerHTML = '<svg class="hz-ico" aria-hidden="true"><use href="/lib/icons.svg#' + symbol + '"></use></svg>';
            b.dataset.tat = tat; b.dataset.nr = i; b.dataset.take = n; b.setAttribute('aria-label', name); b.title = name;
            return b;
        };
        const text = el('p', { className: 'hs-text' + (offenTexte.has(i) ? ' offen' : ''), textContent: x.text, title: t('mehr', { n }) });
        text.onclick = () => { if (offenTexte.delete(i) === false) offenTexte.add(i); text.classList.toggle('offen'); };
        const knoepfe = el('div', { className: 'hs-knoepfe' }, knopf('stift', 'i-pencil', t('bearbeiten', { n }), !!lauf),
            knopf('spielen', spielt ? 'i-stop' : 'i-play', spielt ? t('halten') : t('spielen', { n }), !j || (!!lauf && !(k && da.has(k)))));
        if (k && da.has(k)) knoepfe.append(knopf('neu', 'i-refresh', t('neu', { n }), !!lauf));
        const li = el('li', {}, el('div', { className: 'hs-kopf' }, el('b', { textContent: r ? rollenName(r) : x.rolle }), el('span', { className: 'hs-status ' + zu, textContent: t(STATUS[zu]) })), text);
        if (meldung) li.append(el('em', { textContent: meldung }));
        li.append(knoepfe);
        liste.push(li);
    });
    $('takes').replaceChildren(...liste);
    $('filter-leer').hidden = !takes.length || liste.length > 0;
}

/* ---- Modell für die Vorschläge: Dashboard-Modell (Standard), lokale Modelle, günstige OpenRouter-Modelle ---- */
const kurz = (m) => m.split('/').pop();
function gewaehlt() {
    const w = M.einstellungen().sfModell;
    if (!w) return P.activeModel();
    const i = w.indexOf('|');
    return { provider: w.slice(0, i), model: w.slice(i + 1) };
}
/* nur OpenRouter: strukturierte Antwort möglich und höchstens 1 US$ je Million Ausgabe-Token */
function guenstig(id) {
    const r = P.modelRecord('openrouter', id), preis = r && r.pricing ? Number(r.pricing.completion) : NaN;
    return preis > 0 && preis <= 1e-6 && (r.supported_parameters || []).includes('structured_outputs');
}
async function holeModelle() {
    if (modelle) return;
    modelle = [];
    for (const id of ['ollama', 'litert', 'openrouter']) {
        try {
            let namen = await P.models(id);                       // wirft ohne „Online erlauben“ oder Schlüssel, ohne Anfrage
            if (id === 'openrouter') namen = namen.filter(guenstig).sort();
            if (namen.length) modelle.push([id, namen]);
        } catch { /* dieser Anbieter steht gerade nicht zur Wahl */ }
    }
    zeichneModelle();
}
function zeichneModelle() {
    const a = P.activeModel(), s = $('sf-modell'), wahl = M.einstellungen().sfModell || '';
    const opt = (v, n) => el('option', { value: v, textContent: n });
    const gruppen = (modelle || []).map(([id, namen]) => el('optgroup', { label: P.get(id).name }, ...namen.map((m) => opt(id + '|' + m, kurz(m)))));
    s.replaceChildren(opt('', a ? t('dashboard', { m: kurz(a.model) }) : t('keinDashboard')), ...gruppen);
    if (wahl && ![...s.options].some((o) => o.value === wahl)) s.append(opt(wahl, kurz(wahl.split('|')[1] || wahl)));
    s.value = wahl;
    s.disabled = !!lauf;
    const g = gewaehlt(), p = g && P.get(g.provider);
    $('sf-cloud').hidden = !p || p.local;
}

/* Stimmprobe als Base64 je Anfrage: WAV 24 kHz mono 16 Bit = 48 000 Byte je Sekunde */
const probe = (v, ref) => ((ref === '20' ? Math.min(v.bytes, 20 * 48000) : v.bytes) * 4) / 3;
function zeichneSchaetzung(ein, ref) {
    const takes = stand.takes.filter((x) => x.typ === 'take'), zeichen = takes.reduce((n, x) => n + x.text.length, 0);
    let usd = 0, offen = false, bytes = 0;
    stand.takes.forEach((x, i) => {
        if (x.typ !== 'take') return;
        const j = jobs[i];
        if (j && da.has(j.key)) return;                          // kostet nichts mehr
        const k = schaetze(modellVon(ein, x.rolle), x.text.length);
        if (k === null) offen = true; else usd += k;
        if (j) bytes += probe(j.stimme, ref);
    });
    kosten = usdText(usd, offen);
    const sprechen = stand.rollen.filter((r) => r.spricht);
    const zeilen = [
        ['bereit', t('von', { a: sprechen.filter((r) => besetzt(ein, r.id)).length, b: sprechen.length })],
        ['dauer', t('min', { n: zahl(Math.ceil(zeichen / 900)) })],
        ['kosten', kosten],
        ['daten', jobs.some(Boolean) ? t('mb', { n: zahl(Math.ceil(bytes / 1e6)) }) : '–'],
    ];
    $('schaetzung').replaceChildren(...zeilen.map(([k, v]) => { const dd = el('dd', { textContent: v }); dd.dataset.wert = k; return el('div', {}, el('dt', { textContent: t(k) }), dd); }));
}

/* ---- Tabs und Leiste ---- */
function zeigeTab(name) {
    tab = name;
    ['wahl', 'takes', 'export'].forEach((n) => { $('k-' + n).hidden = n !== name; $('t-' + n).setAttribute('aria-selected', n === name); });
    zeichneLeiste();
    if (name === 'takes') holeModelle();
    window.scrollTo(0, 0);
}
function zeichneLeiste() {
    const z = stand ? zahlen() : { alle: 0 };
    $('leiste').hidden = tab === 'export' || !z.alle;
    if (z.alle) $('leiste-text').textContent = lauf && lauf.alle ? t('laeuft', { a: lauf.nr, b: lauf.von }) : t('leiste', { a: z.an, b: z.alle, k: kosten });
}

/* ---- Erzeugen und Abspielen ---- */
const offene = () => jobs.map((j, i) => (j && !da.has(j.key) ? i : -1)).filter((i) => i >= 0);
function zeichneLauf() {
    const offen = offene(), z = zahlen(), b = $('alle-erzeugen');
    $('t-wahl').textContent = t('tCast'); $('t-export').textContent = t('tExport');
    $('balken').style.width = z.alle ? (100 * z.an / z.alle) + '%' : '0';
    $('stand').textContent = z.alle ? [t('standZeile', { a: z.an, b: z.alle }), z.offen && t('offenZahl', { n: z.offen }), z.ohne && t('uebersprungen', { n: z.ohne })].filter(Boolean).join(' · ') : '';
    $('stand').dataset.wert = 'fertig';
    zeichneLeiste();
    b.hidden = !!lauf || !jobs.some(Boolean);
    b.disabled = !offen.length;
    b.textContent = !offen.length ? t('nichtsOffen') : offen.length < jobs.filter(Boolean).length ? t('weiter', { n: offen.length }) : t('alle');
    $('abbruch').hidden = !(lauf && lauf.alle);
    $('fortschritt').textContent = lauf && lauf.alle ? t('laeuft', { a: lauf.nr, b: lauf.von }) : '';
    $('k-wahl').inert = !!lauf;
    ['referenz', 'pauseW', 'pauseE', 'ansage', 'teile'].forEach((id) => { $(id).disabled = !!lauf; });
    const fehlt = offen.length;                                  // Takes ohne Stimme werden ausgelassen
    $('mp3').hidden = !z.alle || !!lauf;
    $('mp3').disabled = fehlt > 0 || !z.an;
    $('mp3').textContent = fehlt ? t('mp3Fehlt', { n: fehlt }) : t('mp3');
    $('mp3-abbruch').hidden = !(lauf && lauf.mp3);
}
const melde = (text) => { $('meldung').textContent = text; };
function halt() { if (!ton) return; ton.audio.pause(); URL.revokeObjectURL(ton.url); ton = null; }
async function spiele(i) {
    halt();
    const blob = await L.holen(jobs[i].key);
    if (!blob) return;
    const url = URL.createObjectURL(blob), audio = new Audio(url);
    ton = { i, url, audio };
    audio.onended = audio.onerror = () => { if (ton && ton.audio === audio) { halt(); zeichneTakes(); } };
    audio.play().catch(() => { /* der Browser hat die Wiedergabe abgelehnt: ▶ noch einmal */ });
    zeichneTakes();
}
/* Rückfrage in der Export-Karte bzw. unter den Takes -> true/false */
function frage(text, ja) {
    const k = $('frage');
    $('frage-text').textContent = text; $('frage-ja').textContent = ja; $('frage-nein').textContent = t('nein');
    k.hidden = false; k.scrollIntoView({ block: 'center' });
    return new Promise((ok) => { const zu = (w) => { k.hidden = true; ok(w); }; $('frage-ja').onclick = () => zu(true); $('frage-nein').onclick = () => zu(false); });
}
const fehlerText = (e) => ({ ONLINE_BLOCKED: t('eOnline'), NO_KEY: t('eKey'), DAILY_LIMIT: t('eDaily'), NO_CLONING: t('eClone'), NETWORK: t('eNet'), TIMEOUT: t('eTime'), QuotaExceededError: t('eFull') }[e.code || e.name] || fehlerDienst(e) || t('eFail') + e.message);
const allesStoppt = (e) => ['ONLINE_BLOCKED', 'NO_KEY', 'NETWORK', 'DAILY_LIMIT'].includes(e.code) || [401, 402, 403].includes(e.http) || e.name === 'QuotaExceededError';
const heute = () => new Date().toLocaleDateString('sv');
/* Ein Take: vom Dienst holen und speichern. Fragt bei Kostenhinweis und Tagesgrenze nach. false = Nutzer will nicht. */
async function erzeuge(job, signal) {
    const sende = async () => {
        const blob = await P.synthesize('own:' + job.stimme.id, job.text, { model: job.modell, seconds: job.ref === '20' ? 20 : 0, signal, overLimit: M.jeStueck(job.stueck).weiter === heute() });
        await L.legen(job.key, blob, job.stueck);
        da.add(job.key);
    };
    for (;;) {
        try { await sende(); return true; }
        catch (e) {
            if (e.code === 'CONFIRM_NEEDED') { if (!(await frage(t('hinweis'), t('ok')))) return false; P.confirmSpeechCost(); }
            else if (e.code === 'DAILY_LIMIT') { if (!(await frage(t('limit', { n: zahl(e.grenze) }), t('limitJa')))) return false; M.setzeStueck(job.stueck, (s) => { s.weiter = heute(); }); }
            else throw e;
        }
    }
}
async function erzeugeListe(indizes, alle) {
    if (lauf) return;
    const liste = indizes.map((i) => ({ i, job: jobs[i] })), ac = new AbortController();
    lauf = { ac, alle, i: -1, nr: 0, von: liste.length };
    melde(''); leereDateien(); $('wach').textContent = '';
    halt();
    const frei = alle ? haltWach(() => { $('wach').textContent = t('wach'); }) : null;
    let gescheitert = 0, zeichen = 0, usd = 0, offen = false, ende = '', reihe = 0;
    for (const { i, job } of liste) {
        if (ac.signal.aborted) break;
        lauf.i = i; lauf.nr += 1;
        fehler.delete(job.key);
        zeichneLauf(); zeichneTakes();
        try {
            if (!(await erzeuge(job, ac.signal))) break;
            reihe = 0;
            zeichen += job.text.length;
            const k = schaetze(job.modell, job.text.length);
            if (k === null) offen = true; else usd += k;
        } catch (e) {
            if (e.name === 'AbortError') break;
            fehler.set(job.key, fehlerText(e));
            gescheitert += 1; reihe += 1;
            if (allesStoppt(e) || reihe >= 3) { ende = fehlerText(e); break; }
        }
    }
    if (frei) frei();
    lauf = null;
    const teile = [];
    if (ende) teile.push(ende);
    else if (ac.signal.aborted) teile.push(t('abgebrochen'));
    else if (gescheitert) teile.push(t('fehler', { n: gescheitert }));
    else if (alle && !offene().length) teile.push(t('durch'));
    if (zeichen && alle) teile.push(t('gesendet', { z: zahl(zeichen), k: usdText(usd, offen) }));
    await zeichne();
    melde(teile.join(' '));
    if (!alle && !gescheitert && zeichen) await spiele(liste[0].i);     // ein einzelner Take: sofort hören
}
/* ---- Signalwörter vorschlagen: nur für Takes ohne eigene Sprechfassung ---- */
async function schlageVor() {
    const a = gewaehlt(), sag = (s) => { $('vorschlag-meldung').textContent = s; };
    if (lauf) return;
    if (!a) { sag(t('keinModell')); return; }
    const offen = stand.takes.filter((x) => x.typ === 'take' && x.voll === x.orig);
    const ac = new AbortController(), neu = [];
    lauf = { ac, sf: true, i: -1 };
    halt(); zeichneLauf(); zeichneTakes();
    let ende = '';
    try {
        const rt = P.runtime(a.provider, a.model) || {};
        await P.prepare(a.provider, a.model);
        const frage = async (messages, schema) => (await P.chat(a.provider, { model: a.model, messages, schema, options: Object.assign({}, rt.options, { temperature: 0 }),
            keepAlive: rt.keepAlive, signal: ac.signal, timeoutMs: 180000, onDelta: () => { } })).text;
        for (let i = 0; i < offen.length; i += GRUPPE) {
            sag(t('sfLaeuft', { a: Math.floor(i / GRUPPE) + 1, b: Math.ceil(offen.length / GRUPPE) }));
            const gruppe = offen.slice(i, i + GRUPPE);
            const zeilen = gruppe.map((x) => ({ wer: rollenName(stand.rollen.find((r) => r.id === x.rolle) || { id: x.rolle, name: x.rolle }), text: x.text }));
            (await vorschlaege(zeilen, frage)).forEach((signal, k) => neu.push({ k: schluesselVon(gruppe[k].rolle, gruppe[k].orig), text: mitSignal(signal, gruppe[k].orig) }));
        }
    } catch (e) {
        if (e.name !== 'AbortError') ende = { ONLINE_BLOCKED: t('eOnline'), NO_KEY: t('eKey'), NETWORK: t('eNet'), TIMEOUT: t('eTime') }[e.code] || fehlerDienst(e) || t('sfFehler');
    }
    lauf = null;
    const id = stueck.id;
    if (neu.length) {
        M.setzeStueck(id, (s) => { neu.forEach((x) => { s.fassung[x.k] = x.text; }); });
        rueckgaengig = { id, schluessel: neu.map((x) => x.k) };
        leereDateien();
    }
    await zeichne();
    sag([ende, neu.length || !ende ? t('sfFertig', { n: neu.length }) : ''].filter(Boolean).join(' '));
}
$('vorschlagen').addEventListener('click', schlageVor);
$('vorschlag-zurueck').addEventListener('click', () => {
    if (!rueckgaengig) return;
    M.setzeStueck(rueckgaengig.id, (s) => { rueckgaengig.schluessel.forEach((k) => { delete s.fassung[k]; }); });
    rueckgaengig = null; leereDateien(); $('vorschlag-meldung').textContent = '';
    zeichne();
});

/* ---- MP3 ---- */
function leereDateien() {
    dateien.forEach((u) => URL.revokeObjectURL(u));
    dateien = [];
    $('mp3-liste').replaceChildren();
    $('mp3-status').textContent = '';
}
async function exportiere() {
    if (lauf) return;
    const E = M.einstellungen(), ein = M.jeStueck(stueck.id), ac = new AbortController();
    const schluessel = new Map(stand.takes.map((x, i) => [x, jobs[i] && jobs[i].key]));
    const mitStimme = stand.takes.filter((x) => x.typ !== 'take' || schluessel.get(x));
    const gruppen = !ein.teile ? [mitStimme] : [...new Set(mitStimme.map((x) => x.szene))].map((s) => mitStimme.filter((x) => x.szene === s));
    lauf = { ac, mp3: true, i: -1 };
    halt(); leereDateien(); $('wach').textContent = ''; zeichneLauf(); zeichneTakes();
    const frei = haltWach(() => { $('wach').textContent = t('wach'); });
    const gesamt = mitStimme.filter((x) => x.typ === 'take').length, fertig = [];
    let davor = 0, ende = '';
    try {
        for (let g = 0; g < gruppen.length; g++) {
            const schritte = folge(gruppen[g], { wechsel: +E.pauseW, erzaehler: +E.pauseE });
            if (!schritte.length) continue;
            const name = dateiname(stueck.name, gruppen.length > 1 ? String(g + 1).padStart(2, '0') : '');
            const blob = await alsMp3(schritte, { hole: (x) => L.holen(schluessel.get(x)), titel: name.slice(0, -4), kommentar: t('kiStimmen'), signal: ac.signal,
                schritt: (a) => { $('mp3-status').textContent = t('mp3Laeuft', { a: davor + a, b: gesamt }); } });
            davor += schritte.length;
            fertig.push({ name, blob });
        }
    } catch (e) { ende = e.name === 'AbortError' ? t('mp3Ab') : t('mp3Fehler') + e.message; }
    frei();
    lauf = null;
    zeichneLauf(); zeichneTakes();
    $('mp3-status').textContent = ende;
    if (ende) return;
    fertig.forEach((f) => {
        const url = URL.createObjectURL(f.blob);
        dateien.push(url);
        $('mp3-liste').append(el('audio', { controls: true, src: url, preload: 'metadata' }),
            el('a', { className: 'pill acc', href: url, download: f.name, textContent: t('mp3Datei', { n: f.name, mb: (f.blob.size / 1e6).toLocaleString(H.lang, { maximumFractionDigits: 1 }) }) }));
    });
}
$('mp3').addEventListener('click', exportiere);
$('mp3-abbruch').addEventListener('click', () => { if (lauf) lauf.ac.abort(); });

document.querySelector('main').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.id === 'alle-erzeugen') erzeugeListe(offene(), true);
    else if (b.id === 'abbruch') { if (lauf) { lauf.ac.abort(); $('frage-nein').click(); } }
    else if (b.id === 'alle') { M.setzeStueck(stueck.id, (s) => { s.umfang = null; }); rueckgaengig = null; leereDateien(); zeichne(); }
    else if (b.dataset.filter) { filter = b.dataset.filter; zeichneTakes(); }
    else if (b.dataset.tat) {
        const i = +b.dataset.nr;
        if (b.dataset.tat === 'stift') editor(stand.takes[i], +b.dataset.take);
        else if (b.dataset.tat === 'neu') erzeugeListe([i], false);
        else if (ton && ton.i === i) { halt(); zeichneTakes(); }
        else if (da.has(jobs[i].key)) spiele(i);
        else erzeugeListe([i], false);
    }
});

document.querySelector('main').addEventListener('change', (ev) => {
    const e = ev.target;
    if (e.id === 'stueck') M.setze((x) => { x.stueck = e.value; });
    else if (e.id === 'referenz') M.setze((x) => { x.referenz = e.value; });
    else if (e.id === 'pauseW' || e.id === 'pauseE') M.setze((x) => { x[e.id] = +e.value; });
    else if (e.id === 'ansage' || e.id === 'teile') M.setzeStueck(stueck.id, (s) => { s[e.id] = e.checked; });
    else if (e.id === 'sf-modell') { M.setze((x) => { x.sfModell = e.value; }); $('vorschlag-meldung').textContent = ''; zeichneModelle(); return; }
    else if (e.dataset.szene) M.setzeStueck(stueck.id, (s) => {
        const an = [...$('szenen').querySelectorAll('input:checked')].map((i) => i.dataset.szene);
        s.umfang = an.length === stueck.linie.length ? null : an;
    });
    else if (e.id === 'regie') M.setzeStueck(stueck.id, (s) => { s.regie = e.value; });
    else if (e.id === 'klammern') M.setzeStueck(stueck.id, (s) => { s.klammern = e.checked; });
    else if (e.dataset.rolle) M.setzeStueck(stueck.id, (s) => { s.rollen[e.dataset.rolle] = Object.assign({}, s.rollen[e.dataset.rolle], { [e.dataset.feld]: e.value }); });
    else return;
    if (e.id === 'stueck') { offenTexte.clear(); filter = 'alle'; }
    rueckgaengig = null; leereDateien();
    zeichne();
});
$('tabs').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) zeigeTab(b.dataset.tab); });
$('zu-export').addEventListener('click', () => zeigeTab('export'));
$('blatt-x').addEventListener('click', H.sheetClose);

H.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
H.onLang(zeichne);
await HeinzStore.open();
try { stimmen = (await HeinzStimmen.liste()).filter((v) => v.dienst === 'openrouter'); } catch { /* ohne IndexedDB keine eigenen Stimmen */ }
await zeichne();
window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
