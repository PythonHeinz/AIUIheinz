/* tools/companion/mod/zeit.js – Zeitgefühl (ohne DOM): Der Code rechnet Pausen und Termine aus, das Modell bekommt nur das Ergebnis. */
export const PAUSE = 6 * 3600e3;      // ab dieser Lücke steht vor der Nachricht, wann sie kam
export const NACHFRAGEN = 14;         // Tage, die ein vergangenes Vorhaben noch zum Nachfragen mitgeht

const zwei = (n) => String(n).padStart(2, '0');
export const tagIso = (zeit) => { const d = new Date(zeit); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); };
export const wochentag = (zeit, de) => new Date(zeit).toLocaleDateString(de ? 'de-DE' : 'en-GB', { weekday: 'long' });
const kurz = (zeit, de) => new Date(zeit).toLocaleString(de ? 'de-DE' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function dauer(ms, de) {
    const tage = Math.floor(ms / 86400e3);
    if (tage >= 1) return tage + (de ? (tage === 1 ? ' Tag' : ' Tagen') : (tage === 1 ? ' day' : ' days'));
    const std = Math.floor(ms / 3600e3);
    return std + (de ? ' Stunden' : ' hours');
}

/* Je Nachricht der Vorsatz für das Modell: nur vor eigenen Nachrichten nach einer Pause, sonst leer. */
export function marken(liste, jetzt, de) {
    return liste.map((m, i) => {
        if (m.rolle !== 'user' || !m.zeit) return '';
        const vorher = i ? liste[i - 1].zeit : 0;
        const pause = vorher ? m.zeit - vorher : 0;
        if (pause >= PAUSE) return '⟨' + kurz(m.zeit, de) + (de ? ' – nach ' + dauer(pause, de) + ' Pause' : ' – after a break of ' + dauer(pause, de)) + '⟩ ';
        return !i && jetzt - m.zeit >= PAUSE ? '⟨' + kurz(m.zeit, de) + '⟩ ' : '';
    });
}

const abstand = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86400e3);
const datumOk = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(Date.parse(s));
export { datumOk };

/* Eine Zeile zu einem Vorhaben, oder null: erledigt, ohne Datum oder schon zu lange vorbei. */
export function vorhaben(e, jetzt, de) {
    if (e.erledigt || !datumOk(e.datum)) return null;
    const heute = tagIso(jetzt), bis = datumOk(e.bis) && e.bis >= e.datum ? e.bis : e.datum;
    const tage = (n) => n + (de ? (n === 1 ? ' Tag' : ' Tagen') : (n === 1 ? ' day' : ' days'));
    let lage;
    if (heute < e.datum) { const n = abstand(e.datum, heute); lage = de ? 'steht bevor, in ' + tage(n) : 'coming up in ' + tage(n); }
    else if (heute <= bis) lage = de ? 'läuft gerade' : 'happening now';
    else {
        const n = abstand(heute, bis);
        if (n > NACHFRAGEN) return null;
        lage = de ? 'vorbei seit ' + tage(n) + '; frag bei Gelegenheit einmal, wie es war' : 'over since ' + tage(n) + ' ago; ask once how it went when it fits';
    }
    const von = wochentag(Date.parse(e.datum), de) + ' ' + e.datum;
    return '- ' + e.text + ' (' + (bis === e.datum ? von : von + (de ? ' bis ' : ' to ') + wochentag(Date.parse(bis), de) + ' ' + bis) + ': ' + lage + ')';
}
