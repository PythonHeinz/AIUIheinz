/* tools/stimmen/aufnahme.js – Aufnahmeassistent: bis zu 3 Aufnahmen nach Vorlage, anhören, wiederholen, mit Zustimmung speichern. Nichts verlässt das Gerät. */
import { HeinzStimmen as ST } from '../../lib/shared/stimmen.js';
import { dekodiere, wav, pruefe, MIN_S, MAX_S } from './ton.js';

const H = window.Heinz;
/* Erfundene Vorlesetexte, je Aufnahme ein anderer Schwerpunkt: 1 Melodie und Vokale, 2 Zisch- und Reibelaute, 3 harte Laute und Zahlen. */
const VORLAGEN = {
    'de-DE': [
        'Heute Morgen lag Nebel über dem Fluss, und die Brücke war kaum zu sehen. Ich habe mir einen Tee gekocht und gewartet. Kommst du nachher noch vorbei? Dann bring bitte die Zeitung mit. Um halb zehn riss der Himmel auf, ganz plötzlich, und alles glänzte.',
        'Zwischen den Sträuchern sitzt ein schwarzer Spatz und zwitschert. Schön, dass du da bist! Ich wünsche mir frische Kirschen, süße Zwetschgen und ein Stück Käsekuchen. Weißt du vielleicht, ob die Geschäfte sonntags geschlossen sind? Wahrscheinlich schon, aber sicher ist das nicht.',
        'Peter packt drei große Pakete in den Kofferraum: Bücher, Töpfe und eine Pfanne. Kurz darauf klingelt das Telefon. Kannst du bis Viertel nach vier da sein, fragt Gabi. Na klar! Die Brötchen kosten zusammen sieben Euro achtzig, der Kaffee kommt obendrauf.',
    ],
    'en-US': [
        'This morning a thick fog lay over the river, and you could hardly see the bridge. I made a cup of tea and waited. Are you coming over later? Then please bring the newspaper. At half past nine the sky cleared, quite suddenly, and everything shone.',
        'She sells fresh cheese and juicy cherries at the station. Such a sunny Saturday! Which shoes should I choose, these or those? The children usually watch the ships, though nobody knows exactly where the fish have gone. Thank you for thinking of us.',
        'Peter packed three big boxes into the back of the truck: books, pots and a frying pan. Then the telephone rang. Could you get here by a quarter past four, asked Gabriella. Of course! The bread rolls cost seven euros eighty, and the coffee is extra.',
    ],
};
const D = {
    en: { neu: 'Record a new voice', zu: 'Cancel', voll: 'Limit reached ({max}/{max}) – delete a voice first', name: 'Name', sprache: 'Language of the recording', filter: 'Browser noise filter (only if the room is noisy)',
        lies: 'Recording {n} of 3: stay silent for one second, then read aloud.', andere: 'Speak freely (dialect too), no reading text', eigener: 'You can change or replace the text. Write it exactly as you say it.', freilies: 'Recording {n} of 3: stay silent for one second, then speak.', frei: 'free', start: 'Record', stopp: 'Done', weg: 'Remove', play: 'Listen', halt: 'Stop', nochmal: 'Each recording: {min} to {max} seconds.',
        kurz: 'Too short (under {min} s), not kept.', leise: 'Very quiet: move closer to the microphone.', laut: 'Distorted: speak more softly or move away.', rauschen: 'Background noise: find a quieter room.', gut: 'Sounds usable.',
        wer: 'Whose voice is this?', eigene: 'My own voice', fremde: 'Another person who has agreed to this', ok: 'I confirm that this recording may be used to generate speech.',
        hin: 'The recordings stay on this phone. Later, when speaking with this voice through an online service, they are sent along with every request.', save: 'Save voice', saved: 'Voice saved.',
        eMic: 'No microphone access. Allow it in the browser settings for this page.', eRec: 'Recording failed.', eName: 'Enter a name.', eClip: 'Record at least once.', eOk: 'Please confirm the consent.', s1: 'Melody', s2: 'Hissing', s3: 'Hard sounds', neuauf: 'Record again (replaces)', ersetzen: 'Recording {n} is already there. Recording again replaces it.', drei: 'Tap a field to choose its text. One recording is enough to save. Up to three, each with its own text, may sound better. You can add them now or later.', aendern: 'Improve voice “{name}”', saveAlt: 'Save changes', eSave: 'Saving failed.' },
    de: { neu: 'Neue Stimme aufnehmen', zu: 'Abbrechen', voll: 'Limit erreicht ({max}/{max}) – erst eine Stimme löschen', name: 'Name', sprache: 'Sprache der Aufnahme', filter: 'Rauschfilter des Browsers (nur bei lauter Umgebung)',
        lies: 'Aufnahme {n} von 3: eine Sekunde still sein, dann vorlesen.', andere: 'Frei sprechen (auch Dialekt), ohne Vorlesetext', eigener: 'Du kannst den Text ändern oder ersetzen. Schreib ihn so, wie du ihn sprichst.', freilies: 'Aufnahme {n} von 3: eine Sekunde still sein, dann sprechen.', frei: 'frei', start: 'Aufnehmen', stopp: 'Fertig', weg: 'Verwerfen', play: 'Anhören', halt: 'Stopp', nochmal: 'Je Aufnahme {min} bis {max} Sekunden.',
        kurz: 'Zu kurz (unter {min} s), nicht übernommen.', leise: 'Sehr leise: näher ans Mikrofon.', laut: 'Übersteuert: leiser sprechen oder Abstand halten.', rauschen: 'Störgeräusche: ein ruhigerer Raum hilft.', gut: 'Klingt brauchbar.',
        wer: 'Wessen Stimme ist das?', eigene: 'Meine eigene Stimme', fremde: 'Eine andere Person, die zugestimmt hat', ok: 'Ich bestätige, dass diese Aufnahme zur Sprachausgabe verwendet werden darf.',
        hin: 'Die Aufnahmen bleiben auf diesem Handy. Wird diese Stimme später über einen Online-Dienst gesprochen, gehen sie bei jeder Anfrage mit.', save: 'Stimme speichern', saved: 'Stimme gespeichert.',
        eMic: 'Kein Zugriff aufs Mikrofon. Erlaube ihn in den Browsereinstellungen für diese Seite.', eRec: 'Die Aufnahme ist gescheitert.', eName: 'Gib einen Namen ein.', eClip: 'Nimm mindestens einmal auf.', eOk: 'Bitte die Zustimmung bestätigen.', s1: 'Melodie', s2: 'Zischlaute', s3: 'Harte Laute', neuauf: 'Neu aufnehmen (ersetzt)', ersetzen: 'Aufnahme {n} ist schon da. Neu aufnehmen ersetzt sie.', drei: 'Tipp ein Feld an, um seinen Text zu wählen. Zum Speichern reicht eine Aufnahme. Bis zu drei, jede mit eigenem Text, können besser klingen. Du kannst sie jetzt oder später ergänzen.', aendern: 'Stimme „{name}“ verbessern', saveAlt: 'Änderungen speichern', eSave: 'Speichern ist gescheitert.' },
};
const $ = (id) => document.getElementById(id);
const t = (k, v) => H.t(D, k, v);
const A = { wahl: null, texte: {}, alt: null, offen: false, clips: [], rec: null, msg: [], voll: false, belegt: false, audio: null, url: '', key: '', gen: 0 };                  // gen: zählt Abbrüche, damit eine späte Aufnahme nicht in den nächsten Versuch rutscht
let fertig = () => {};
const naechste = () => [0, 1, 2].find((i) => !A.clips.some((c) => c.nr === i));     // erster freier Platz
const platz = () => A.wahl ?? naechste();                                                        // angetippt, sonst der nächste freie
const uhr = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const zeit = (s) => uhr(s) + ' / ' + uhr(MAX_S);

function meldung(...keys) {                                      // die Meldung steht bei dem, was sie betrifft: Aufnehmen, Speichern oder oben
    A.msg = keys; $('a-msg').textContent = keys.map((k) => t(k, { min: MIN_S })).join(' ');
    const bei = ['kurz', 'eMic', 'eRec'].includes(keys[0]) ? (A.offen ? 'a-pegel' : 'a-open') : ['eName', 'eClip', 'eOk', 'eSave'].includes(keys[0]) ? 'a-save' : 'a-open';
    $(bei).after($('a-msg'));
}
/* Wiedergabe einer Aufnahme. Jeder „Anhören“-Knopf trägt data-play=<Schlüssel>; derselbe Knopf hält wieder an. */
export function spiele(blob, key) {
    const gleich = A.key === key;
    stumm();
    if (gleich) return;
    A.url = URL.createObjectURL(blob); A.audio = new Audio(A.url); A.key = key;
    A.audio.addEventListener('ended', stumm);
    A.audio.play().catch((e) => { if (e.name !== 'AbortError') { stumm(); meldung('eRec'); } });
    markiere();
}
export function stumm() {
    if (A.audio) { A.audio.removeEventListener('ended', stumm); A.audio.pause(); }
    if (A.url) URL.revokeObjectURL(A.url);
    A.audio = null; A.url = ''; A.key = ''; markiere();
}
export function markiere() {
    document.querySelectorAll('[data-play]').forEach((b) => {
        const laeuft = b.dataset.play === A.key, label = laeuft ? t('halt') : b.dataset.label;
        b.title = label; b.setAttribute('aria-label', label); b.setAttribute('aria-pressed', String(laeuft));
        const use = b.querySelector('use');
        if (use) use.setAttribute('href', '/lib/icons.svg#' + (laeuft ? 'i-stop' : 'i-volume')); else b.textContent = laeuft ? t('halt') : t('play');
    });
}

function zeichne() {
    document.querySelectorAll('[data-a]').forEach((e) => { e.textContent = t(e.dataset.a, { min: MIN_S, max: MAX_S }); });
    $('a-open').textContent = A.offen ? t('zu') : A.voll ? t('voll', { max: ST.MAX }) : t('neu');
    $('a-open').disabled = A.voll && !A.offen;
    $('a-open').classList.toggle('acc', !A.offen);
    $('a-open').classList.toggle('st-wide', !A.offen);              // im Formular: kleiner Zurück-Knopf
    $('wizard').hidden = !A.offen;
    $('own-view').hidden = A.offen;
    const n = A.clips.length, lang = $('a-lang').value, nr = platz(), belegt = A.clips.find((c) => c.nr === nr);
    $('a-titel').hidden = !A.alt;
    $('a-titel').textContent = A.alt ? t('aendern', { name: A.alt.name }) : '';
    if (A.alt) $('a-save').textContent = t('saveAlt');
    $('a-take').hidden = nr === undefined;
    const frei = $('a-frei').checked;
    $('a-lies').textContent = t(belegt ? 'ersetzen' : frei ? 'freilies' : 'lies', { n: nr + 1 });
    $('a-text').hidden = frei;
    $('a-frei').disabled = !!A.rec || A.belegt;
    const feld = $('a-text'), stelle = lang + nr;                      // Vorschlag nur beim Wechsel der Aufnahme oder Sprache einsetzen: eigener Text bleibt sonst stehen
    if (feld.dataset.stelle !== stelle) { feld.dataset.stelle = stelle; feld.value = A.texte[stelle] ?? ((belegt && belegt.vorlage) || VORLAGEN[lang][nr] || ''); }
    feld.disabled = !!A.rec;
    $('a-eigener').hidden = frei;
    [...$('a-steps').children].forEach((knopf, i) => {
        const da = A.clips.some((c) => c.nr === i);
        knopf.className = [da ? 'done' : '', i === nr ? 'on' : ''].join(' ').trim();
        knopf.setAttribute('aria-pressed', String(i === nr));
        knopf.disabled = !!A.rec || A.belegt;
        knopf.textContent = (da ? '✓ ' : (i + 1) + ' · ') + t('s' + (i + 1));
    });
    $('a-rec').querySelector('span').textContent = t(A.rec ? 'stopp' : belegt ? 'neuauf' : 'start');
    $('a-rec').classList.toggle('danger', !!A.rec); $('a-rec').classList.toggle('acc', !A.rec);
    if (!A.rec) $('a-time').textContent = zeit(0);
    $('a-lang').disabled = n > 0 || !!A.rec;
    $('a-save').disabled = !!A.rec || A.belegt || !n || !$('a-ok').checked;
    $('a-clips').replaceChildren(...A.clips.map((c, i) => {
        const zeile = Object.assign(document.createElement('div'), { className: 'st-voice' });
        const info = Object.assign(document.createElement('span'), { className: 'st-grow', textContent: [(c.nr + 1) + ' · ' + t('s' + (c.nr + 1)), Math.round(c.sekunden) + ' s', c.vorlage ? '' : t('frei'),
            c.warnungen ? (c.warnungen.length ? c.warnungen.map((w) => t(w)).join(' ') : t('gut')) : ''].filter(Boolean).join(' · ') });
        const knopf = (cls, icon, label, fn) => {
            const b = Object.assign(document.createElement('button'), { type: 'button', className: 'ibtn ' + cls, title: label });
            b.setAttribute('aria-label', label);
            b.innerHTML = '<svg class="i"><use href="/lib/icons.svg#' + icon + '"/></svg>';
            b.disabled = !!A.rec; b.addEventListener('click', fn); return b;
        };
        const p = knopf('a-play', 'i-volume', t('play') + ' ' + (i + 1), () => spiele(c.blob, 'clip' + i));
        p.dataset.play = 'clip' + i; p.dataset.label = p.title;
        zeile.append(info, p, knopf('a-del', 'i-trash', t('weg'), () => { stumm(); A.clips.splice(i, 1); zeichne(); }));
        return zeile;
    }));
    markiere();
}

async function starte() {
    stumm(); meldung();
    A.belegt = true; $('a-rec').disabled = true;
    let strom = null;
    try {
        const f = $('a-filter').checked;
        strom = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: f, noiseSuppression: f, autoGainControl: f } });
        if (!A.offen) return;                                   // während der Rückfrage des Browsers abgebrochen
        const mr = new MediaRecorder(strom), teile = [], ac = new AudioContext(), an = ac.createAnalyser();
        an.fftSize = 2048; ac.createMediaStreamSource(strom).connect(an);
        const x = new Float32Array(an.fftSize), t0 = performance.now(), eigener = strom;
        const vorlage = $('a-frei').checked ? '' : $('a-text').value.trim();   // frei gesprochen: kein Text, er passte nicht zum Ton
        const rec = { mr, verwerfen: false }, gen = A.gen, nr = platz();
        const takt = setInterval(() => {
            an.getFloatTimeDomainData(x);
            const s = (performance.now() - t0) / 1000, spitze = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
            $('a-level').value = Math.max(0, 1 + 20 * Math.log10(Math.max(spitze, 1e-6)) / 60);
            $('a-time').textContent = zeit(s);
            if (s >= MAX_S && mr.state === 'recording') mr.stop();
        }, 80);
        mr.ondataavailable = (e) => { if (e.data.size) teile.push(e.data); };
        mr.onstop = async () => {
            clearInterval(takt); eigener.getTracks().forEach((s) => s.stop()); ac.close();
            $('a-level').value = 0; $('a-time').textContent = zeit(0);
            if (A.rec === rec) A.rec = null;
            if (rec.verwerfen) { zeichne(); return; }
            try {
                const pcm = await dekodiere(new Blob(teile, { type: mr.mimeType })), g = pruefe(pcm);
                if (gen !== A.gen) return;
                if (g.warnungen.includes('kurz')) meldung('kurz');
                else { A.clips = A.clips.filter((c) => c.nr !== nr); A.wahl = null; A.clips.push({ blob: wav(pcm), vorlage, sekunden: g.sekunden, warnungen: g.warnungen, nr }); A.clips.sort((a, b) => a.nr - b.nr); }
            } catch { meldung('eRec'); }
            A.belegt = false; zeichne();
        };
        mr.start(); A.rec = rec; strom = null;
    } catch (e) {
        meldung(e && /NotAllowed|NotFound|Security/.test(e.name) ? 'eMic' : 'eRec');
    } finally {
        if (strom) strom.getTracks().forEach((s) => s.stop());
        if (!A.rec) A.belegt = false;
        $('a-rec').disabled = false; zeichne();
    }
}
function stoppe(verwerfen) {
    if (!A.rec) return;
    A.rec.verwerfen = !!verwerfen;
    if (A.rec.mr.state === 'recording') A.rec.mr.stop();
    if (verwerfen) A.belegt = false;
}
function leere() {
    A.gen++; stoppe(true); stumm(); A.clips = []; A.alt = null; A.wahl = null; A.texte = {}; A.offen = false; A.belegt = false;
    $('a-name').value = ''; $('a-ok').checked = false; $('a-own').checked = true; $('a-frei').checked = false; delete $('a-text').dataset.stelle; meldung();
}
async function speichere() {
    if (!$('a-name').value.trim()) return meldung('eName');
    if (!A.clips.length) return meldung('eClip');
    if (!$('a-ok').checked) return meldung('eOk');
    $('a-save').disabled = true;
    let id = '';
    const war = !!A.alt;
    try {
        id = await ST.legen({ ...(A.alt || {}), name: $('a-name').value, sprache: $('a-lang').value, dienst: 'openrouter',
            clips: A.clips.map(({ blob, vorlage, sekunden, nr }) => ({ blob, vorlage, sekunden, nr })),
            zustimmung: { eigene: $('a-own').checked, bestaetigt: true, datum: new Date().toLocaleDateString('sv') } });
    } catch { zeichne(); return meldung('eSave'); }
    await ST.dauerhaft();
    leere(); meldung('saved'); await fertig(war ? id : ''); zeichne();
}

/** Gespeicherte Stimme im selben Formular öffnen: Aufnahmen ergänzen, ersetzen, umbenennen. */
export async function bearbeite(id) {
    if (A.offen) return;
    const gen = A.gen, v = await ST.holen(id);
    if (!v || A.offen || gen !== A.gen) return;
    stumm(); meldung();
    A.alt = v; A.offen = true; A.clips = v.clips.map((c, i) => ({ ...c, nr: c.nr ?? i, warnungen: null }));
    $('a-name').value = v.name; $('a-lang').value = v.sprache;
    $(v.zustimmung && v.zustimmung.eigene === false ? 'a-other' : 'a-own').checked = true;
    zeichne(); window.scrollTo(0, 0);
}
export const pause = () => stoppe(false);           // Tabwechsel: laufende Aufnahme beenden
export function setzeStand(anzahl) { A.voll = anzahl >= ST.MAX; zeichne(); }
export function sprachwechsel() { zeichne(); meldung(...A.msg); }
export function start(nachSpeichern) {
    fertig = nachSpeichern;
    $('a-lang').value = H.lang === 'de' ? 'de-DE' : 'en-US';
    $('a-open').addEventListener('click', () => { if (A.offen) leere(); else { A.offen = true; meldung(); $('a-lang').value = H.lang === 'de' ? 'de-DE' : 'en-US'; } zeichne(); });
    $('a-rec').addEventListener('click', () => { if (A.rec) stoppe(false); else if (!A.belegt) starte(); });
    $('a-lang').addEventListener('change', zeichne);
    $('a-frei').addEventListener('change', zeichne);
    $('a-ok').addEventListener('change', zeichne);
    [...$('a-steps').children].forEach((knopf, i) => knopf.addEventListener('click', () => { stumm(); meldung(); A.wahl = i; zeichne(); }));
    $('a-text').addEventListener('input', () => { A.texte[$('a-text').dataset.stelle] = $('a-text').value; });
    $('a-save').addEventListener('click', speichere);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stoppe(false); });
    window.addEventListener('pagehide', () => { stoppe(true); stumm(); });
}
