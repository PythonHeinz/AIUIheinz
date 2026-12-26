/* tools/stimmen/ki.js – KI-Stimme: Kostenhinweis, Einstellungen (Modell, ZDR, Tagesgrenze) und Hörprobe. Gesendet wird nur über HeinzProviders.speak. */
import { HeinzProviders as PV } from '../../lib/providers.js';
import * as TTS from '../../lib/shared/tts.js';

const H = window.Heinz;
const D = {
    en: { head: 'AI voice (OpenRouter)', leaves: 'When one of your own voices speaks, its recording and the text are sent to OpenRouter and the model provider with every new request. Saved results play without network.',
        noKey: 'No OpenRouter key yet. Enter it in the Dashboard under Models; “Allow online” is under Connection & privacy.', noOnline: '“Allow online” is off: own voices cannot create new speech.', model: 'Model', zdr: 'Only providers without data retention (may leave no model)',
        limit: 'Daily limit (characters)', used: 'Used today: {n} / {max}', satz: 'Test sentence', probe: 'Listening test', probeHelp: 'One model after another.', who: 'Voice', len: 'Recording sent', len0: 'first recording only', len20: 'first 20 seconds', lenAll: 'all recordings',
        text: 'Also send the reading text (off if you spoke freely)', run: 'Start test', stop: 'Stop', none: 'Record a voice first.', pick: 'Choose at least one model.', wait: 'creating …', play: 'playing', cached: 'from memory', confirm: 'waiting for your confirmation', again: 'Listen', done: 'done', use: 'Use this model', used1: 'in use',
        costT: 'This costs money', cost: 'Recording and text ({n} characters) go to OpenRouter. Estimated: {usd}. Asked once per session.', send: 'Send', cancel: 'Cancel', unknown: 'price unknown', free: 'free',
        eKey: 'No OpenRouter key.', eOnline: '“Allow online” is off.', eDaily: 'Daily limit reached.', eClone: 'This model cannot copy a voice.', eLong: 'Text too long (at most 2000 characters).', eEmpty: 'Enter a text first.', eNet: 'No connection to the service.', eTime: 'No answer within 90 seconds. It may still be billed.', eFail: 'Failed: ' },
    de: { head: 'KI-Stimme (OpenRouter)', leaves: 'Spricht eine eigene Stimme, gehen ihre Aufnahme und der Text bei jeder neuen Anfrage an OpenRouter und den Modellanbieter. Gespeicherte Ergebnisse laufen ohne Netz.',
        noKey: 'Noch kein OpenRouter-Schlüssel. Trag ihn im Dashboard unter Modelle ein; „Online erlauben“ steht unter Verbindung & Datenschutz.', noOnline: '„Online erlauben“ ist aus: Eigene Stimmen können nichts Neues erzeugen.', model: 'Modell', zdr: 'Nur Anbieter ohne Datenspeicherung (vielleicht bleibt kein Modell)',
        limit: 'Tagesgrenze (Zeichen)', used: 'Heute verbraucht: {n} / {max}', satz: 'Testsatz', probe: 'Hörprobe', probeHelp: 'Ein Modell nach dem anderen.', who: 'Stimme', len: 'Mitgeschickte Aufnahme', len0: 'nur erste Aufnahme', len20: 'erste 20 Sekunden', lenAll: 'alle Aufnahmen',
        text: 'Vorlesetext mitschicken (aus, wenn du frei gesprochen hast)', run: 'Hörprobe starten', stop: 'Stopp', none: 'Nimm zuerst eine Stimme auf.', pick: 'Wähle mindestens ein Modell.', wait: 'wird erzeugt …', play: 'läuft', cached: 'aus dem Speicher', confirm: 'wartet auf Bestätigung', again: 'Anhören', done: 'fertig', use: 'Dieses Modell nehmen', used1: 'gewählt',
        costT: 'Das kostet Geld', cost: 'Aufnahme und Text ({n} Zeichen) gehen an OpenRouter. Geschätzt: {usd}. Wird je Sitzung einmal gefragt.', send: 'Senden', cancel: 'Abbrechen', unknown: 'Preis unbekannt', free: 'kostenlos',
        eKey: 'Kein OpenRouter-Schlüssel.', eOnline: '„Online erlauben“ ist aus.', eDaily: 'Tagesgrenze erreicht.', eClone: 'Dieses Modell kann keine Stimme nachbilden.', eLong: 'Text zu lang (höchstens 2000 Zeichen).', eEmpty: 'Gib zuerst einen Text ein.', eNet: 'Keine Verbindung zum Dienst.', eTime: 'Keine Antwort in 90 Sekunden. Berechnet werden kann es trotzdem.', eFail: 'Gescheitert: ' },
};
const $ = (id) => document.getElementById(id);
const t = (k, v) => H.t(D, k, v);
const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props || {}); e.append(...kids); return e; };
const K = { own: [], lauf: 0, zeilen: [], frage: null };

export const vergiss = TTS.vergiss;
export function preis(model, zeichen) {
    const usd = TTS.schaetze(model, zeichen);
    if (usd === null) return t('unknown');
    if (usd === 0) return t('free');
    return (usd < 0.01 ? '< 0.01' : usd.toFixed(2)) + ' $';
}
export function fehlertext(e) {
    const k = { NO_KEY: 'eKey', ONLINE_BLOCKED: 'eOnline', DAILY_LIMIT: 'eDaily', NO_CLONING: 'eClone', TOO_LONG: 'eLong', EMPTY_TEXT: 'eEmpty', TIMEOUT: 'eTime' }[e.code];
    if (k) return t(k);
    if (e.name === 'TypeError') return t('eNet');
    return t('eFail') + String(e.message || e.code).slice(0, 180);
}
/** Kostenhinweis -> Promise<boolean>; bei Ja gilt er für die Sitzung. Er erscheint direkt bei dem, was ihn auslöst: hinter `anker` oder vor `vor`. */
export function frage(usdText, zeichen, { anker, vor } = {}) {
    if (PV.speechCostConfirmed()) return Promise.resolve(true);
    if (K.frage) K.frage(false);
    $('k-cost-t').textContent = t('costT'); $('k-cost-p').textContent = t('cost', { n: zeichen, usd: usdText });
    $('k-send').textContent = t('send'); $('k-cancel').textContent = t('cancel');
    if (vor) vor.before($('k-cost')); else (anker || $('msg')).after($('k-cost'));
    $('k-cost').hidden = false; $('k-cost').scrollIntoView({ block: 'nearest' });
    return new Promise((ok) => { K.frage = (ja) => { K.frage = null; $('k-cost').hidden = true; if (ja) PV.confirmSpeechCost(); ok(ja); }; });
}

export function zeichne() {
    document.querySelectorAll('[data-k]').forEach((e) => { e.textContent = t(e.dataset.k); });
    $('k-warn').textContent = !PV.getKey('openrouter') ? t('noKey') : !PV.onlineAllowed() ? t('noOnline') : '';
    $('k-model').value = PV.speechModel();
    $('k-zdr').checked = PV.speechZdr();
    $('k-limit').value = TTS.grenze();
    $('k-used').textContent = t('used', { n: TTS.verbraucht(), max: TTS.grenze() });
    $('k-bar').max = TTS.grenze() || 1; $('k-bar').value = TTS.grenze() ? Math.min(TTS.verbraucht(), TTS.grenze()) : 1;
    const alt = $('k-who').value;
    $('k-who').replaceChildren(...K.own.map((v) => el('option', { value: v.id, textContent: v.name })));
    if (K.own.some((v) => v.id === alt)) $('k-who').value = alt;
    [...$('k-len').options].forEach((o) => { o.textContent = t(o.dataset.n); });
    $('k-run').disabled = !K.own.length;
    $('k-none').textContent = K.own.length ? '' : t('none');
    zeichneZeilen();
}
function zeichneZeilen() {
    $('k-rows').replaceChildren(...K.zeilen.map((z) => {
        const gewaehlt = PV.speechModel() === z.modell;
        const knopf = (cls, text, fn, aus) => { const b = el('button', { type: 'button', className: 'pill ' + cls, textContent: text, disabled: !!aus }); b.addEventListener('click', fn); return b; };
        const knoepfe = z.stand === 'done' && !z.fehler ? [knopf('k-again', t('again'), () => nochmal(z))] : [];
        if (!z.fehler) knoepfe.push(knopf('k-use', t(gewaehlt ? 'used1' : 'use'), () => { PV.setSpeechModel(z.modell); zeichne(); }, gewaehlt));
        return el('div', { className: 'st-voice st-row' }, el('span', { className: 'st-grow' }, el('b', { textContent: TTS.info(z.modell).name }),
            el('small', { textContent: (z.fehler ? fehlertext(z.fehler) : t(z.stand) + (z.cached ? ' (' + t('cached') + ')' : '')) + ' · ' + preis(z.modell, z.zeichen) })), ...knoepfe);
    }));
}
async function nochmal(z) {                                    // aus dem Speicher, ohne neue Kosten
    stoppe();
    try { await PV.speak(z.stimme, z.text, z.opts); } catch (e) { $('k-msg').textContent = fehlertext(e); }
}
export function stoppe() { K.lauf++; if (K.frage) K.frage(false); }
async function hoerprobe() {
    const modelle = [...document.querySelectorAll('#k-models input:checked')].map((i) => i.value), text = $('text').value.trim(), id = $('k-who').value;
    PV.stopSpeaking(); stoppe();
    const lauf = K.lauf, zeilen = K.zeilen = [];                // eigene Liste je Lauf: ein abgebrochener Lauf darf den neuen nicht anfassen
    $('k-msg').textContent = !modelle.length ? t('pick') : !text ? t('eEmpty') : '';
    if (!modelle.length || !text || !id) return zeichneZeilen();
    for (const modell of modelle) {
        if (lauf !== K.lauf) break;
        const z = { modell, stand: 'wait', zeichen: text.length, cached: false, fehler: null, stimme: 'own:' + id, text };
        zeilen.push(z); zeichneZeilen();
        z.opts = { model: modell, withText: $('k-text').checked, seconds: $('k-len').value === 'erste' ? 'erste' : +$('k-len').value };
        const sprich = () => PV.speak(z.stimme, text, { ...z.opts, onAudio: (a) => { z.cached = a.cached; z.stand = 'play'; zeichneZeilen(); } });
        try {
            try { await sprich(); }
            catch (e) {
                if (e.code !== 'CONFIRM_NEEDED') throw e;
                z.stand = 'confirm'; zeichneZeilen();
                const summe = modelle.map((m) => TTS.schaetze(m, text.length));
                const gesamt = summe.some((x) => x === null) ? t('unknown') : summe.reduce((a, b) => a + b, 0).toFixed(3) + ' $';
                if (!(await frage(gesamt, text.length, { vor: $('k-rows') })) || lauf !== K.lauf) { zeilen.pop(); break; }
                z.stand = 'wait'; zeichneZeilen();
                await sprich();
            }
            z.stand = 'done';
        } catch (e) { z.fehler = e; }
        zeichne();
    }
    zeichne();
}
export function setzeStimmen(own) { K.own = own.filter((v) => v.dienst === 'openrouter'); zeichne(); }
export const sprachwechsel = zeichne;

$('k-model').append(...TTS.MODELLE.map((m) => el('option', { value: m.id, textContent: m.name })));
$('k-models').append(...TTS.MODELLE.map((m, i) => el('label', { className: 'st-check' }, el('input', { type: 'checkbox', value: m.id, checked: i === 0 || i === 3 || i === 4 }), el('span', { textContent: m.name }))));
$('k-model').addEventListener('change', () => { PV.setSpeechModel($('k-model').value); zeichne(); });
$('k-zdr').addEventListener('change', () => PV.setSpeechZdr($('k-zdr').checked));
$('k-limit').addEventListener('change', () => { TTS.setzeGrenze($('k-limit').value); zeichne(); });
$('k-run').addEventListener('click', hoerprobe);
$('k-stop').addEventListener('click', () => { stoppe(); PV.stopSpeaking(); });
$('k-send').addEventListener('click', () => { if (K.frage) K.frage(true); });
$('k-cancel').addEventListener('click', () => { if (K.frage) K.frage(false); });
