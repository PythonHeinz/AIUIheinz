/* tools/hoerspiel/mod/signale.js – Sprechfassung: Signalwörter in eckigen Klammern (Fish S2.x, docs.fish.audio/developer-guide/core-features/emotions).
 * Beim Vorschlagen wählt das Sprachmodell nur ein Wort aus der Liste, der Code setzt es davor: am Wortlaut kann es nichts ändern. */
/* Die Chips: die Liste aus der Fish-Doku (gelesen 26.12.2026), ohne die Publikumsgeräusche. Je Eintrag [Signalwort, deutsche Aufschrift]; eingesetzt wird immer das englische. */
const paare = (s) => s.split(', ').map((x) => x.split('='));
export const CHIPS = {
    laute: paare('clear throat=räuspern, sighing=seufzen, laughing=lachen, chuckling=glucksen, sobbing=schluchzen, crying loudly=laut weinen, groaning=stöhnen, gasping=nach Luft schnappen, panting=keuchen, yawning=gähnen, snoring=schnarchen'),
    ton: paare('whispering=flüstern, soft tone=sanft, shouting=rufen, screaming=schreien, emphasis=betont, in a hurry tone=gehetzt, break=kurze Pause, long-break=lange Pause'),
    gefuehl: paare('happy=fröhlich, sad=traurig, angry=wütend, excited=aufgeregt, calm=ruhig, nervous=nervös, confident=selbstsicher, surprised=überrascht, satisfied=zufrieden, delighted=entzückt, scared=verängstigt, worried=besorgt, upset=aufgewühlt, frustrated=frustriert, depressed=niedergeschlagen, empathetic=einfühlsam, embarrassed=verlegen, disgusted=angewidert, moved=gerührt, proud=stolz, relaxed=entspannt, grateful=dankbar, curious=neugierig, sarcastic=sarkastisch'),
    mehr: paare('disdainful=herablassend, unhappy=unglücklich, anxious=ängstlich, hysterical=hysterisch, indifferent=gleichgültig, uncertain=unsicher, doubtful=zweifelnd, confused=verwirrt, disappointed=enttäuscht, regretful=reumütig, guilty=schuldbewusst, ashamed=beschämt, jealous=eifersüchtig, envious=neidisch, hopeful=hoffnungsvoll, optimistic=zuversichtlich, pessimistic=schwarzseherisch, nostalgic=wehmütig, lonely=einsam, bored=gelangweilt, contemptuous=verächtlich, sympathetic=mitfühlend, compassionate=barmherzig, determined=entschlossen, resigned=resigniert'),
};
/* Auswahl für „Vorschlagen“: kurz, damit auch kleine Modelle treffen */
export const SIGNALE = ['whispering', 'soft tone', 'calm', 'nervous', 'sad', 'angry', 'excited', 'shouting', 'uncertain', 'determined', 'laughing', 'sighing', 'clear throat'];
export const GRUPPE = 12;
export const schluesselVon = (rolle, text) => rolle + '\n' + text;
export const mitSignal = (signal, text) => '[' + signal + '] ' + text;

const SCHEMA = { type: 'object', properties: { takes: { type: 'array', items: { type: 'object',
    properties: { nr: { type: 'integer' }, signal: { type: 'string', enum: ['', ...SIGNALE] } }, required: ['nr', 'signal'] } } }, required: ['takes'] };
const AUFTRAG = 'You direct voice actors in a radio play. For each numbered line choose at most one delivery cue from this list: ' + SIGNALE.join(', ')
    + '. Use an empty string when the line should be spoken normally (most lines). Answer only with JSON: {"takes":[{"nr":1,"signal":""}]}';

/* zeilen: [{ wer, text }] -> Map(Index in zeilen -> Signalwort); frage(messages, schema) liefert den Antworttext */
export async function vorschlaege(zeilen, frage) {
    const aus = new Map();
    const liste = zeilen.map((z, i) => (i + 1) + '. ' + z.wer + ': ' + z.text).join('\n');
    const roh = await frage([{ role: 'system', content: AUFTRAG }, { role: 'user', content: liste }], SCHEMA);
    const json = /\{[\s\S]*\}/.exec(roh || '');
    let antwort = null;
    try { antwort = JSON.parse(json[0]); } catch { throw Object.assign(new Error('not JSON'), { code: 'BAD_ANSWER' }); }
    (Array.isArray(antwort.takes) ? antwort.takes : []).forEach((x) => {
        const i = Number(x && x.nr) - 1;
        if (zeilen[i] && SIGNALE.includes(x.signal)) aus.set(i, x.signal);
    });
    return aus;
}
