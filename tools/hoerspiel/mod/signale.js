/* tools/hoerspiel/mod/signale.js – Sprechfassung: Signalwörter in eckigen Klammern (Fish S2.x, docs.fish.audio/developer-guide/core-features/emotions).
 * Beim Vorschlagen wählt das Sprachmodell nur ein Wort aus der Liste, der Code setzt es davor: am Wortlaut kann es nichts ändern. */
export const SIGNALE = ['whispering', 'soft', 'calm', 'serious', 'hesitant', 'nervous', 'sad', 'angry', 'excited', 'shouting', 'laughs', 'sighs'];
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
