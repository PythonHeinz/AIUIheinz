/* tools/szenenwerkstatt/mod/gesten.js – wiederholte Gesten streichen (ohne DOM). Die Bitte im Prompt befolgt nicht jedes Modell, deshalb vergleicht der
 * Code jede neue *Handlung* mit den früheren derselben Figur: gleiche Wortstämme zählen, die Reihenfolge nicht. */
const stamm = (text) => new Set(String(text).toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length > 3).map((w) => w.slice(0, 5)));
const rein = (text) => String(text).toLowerCase().replace(/[^\p{L}]+/gu, ' ').trim();

export function aehnlich(a, b) {
    if (rein(a) === rein(b)) return true;
    const x = stamm(a), y = stamm(b), klein = Math.min(x.size, y.size);
    return klein >= 3 && [...x].filter((w) => y.has(w)).length / klein >= 0.7;      // ab drei Wörtern, sonst träfe jedes „nickt“ zu vieles
}

/* `text` ohne die Handlungen, die schon in `frueher` vorkamen (auch doppelt im selben Beitrag). Sternchen mitten im Satz sind Betonung und bleiben;
 * bliebe nichts Gesprochenes übrig, bleibt der Beitrag, wie er ist. */
export function ohneWiederholung(text, frueher) {
    const bisher = frueher.slice(), s = String(text);
    const neu = s.replace(/\*([^*]+)\*/g, (ganz, tat, i) => {
        const davor = s.slice(0, i).trimEnd(), danach = s.slice(i + ganz.length).trimStart();
        if (/[\p{L},]$/u.test(davor) && /^\p{Ll}/u.test(danach)) return ganz;
        if (bisher.some((f) => aehnlich(f, tat))) return '';
        bisher.push(tat);
        return ganz;
    }).replace(/[^\S\n]{2,}/g, ' ').replace(/^[^\S\n]+|[^\S\n]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
    return neu.replace(/\*[^*]*\*/g, '').trim() ? neu : s;
}
