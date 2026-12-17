/* tools/szenenwerkstatt/mod/gruppen.js – Figurengruppen (ohne DOM): jede Figur hat höchstens eine, sie bestimmt die Farbe. Die Namen sind umbenennbar
 * (einstellungen.gruppen). Dazu die Frage an ein Modell, das Gruppe und Unterzeile vorschlägt; es klassifiziert nur, übernommen wird erst nach Kontrolle. */
export const OHNE_GRUPPE = '@ohne';
export const GRAU = '#9e9e9e';
export const GRUPPEN = [
    { id: 'taeter', farbe: '#ef5350', de: 'Psychopathen & Mörder', en: 'Psychopaths & killers' },
    { id: 'narzisst', farbe: '#ec407a', de: 'Narzissten & Verführer', en: 'Narcissists & seducers' },
    { id: 'denker', farbe: '#29b6f6', de: 'Denker & Grübler', en: 'Thinkers & brooders' },
    { id: 'rebell', farbe: '#ff9800', de: 'Rebellen & Freigeister', en: 'Rebels & free spirits' },
    { id: 'held', farbe: '#66bb6a', de: 'Helden & Gute', en: 'Heroes & good souls' },
    { id: 'schurke', farbe: '#ab7df0', de: 'Intriganten & Schurken', en: 'Schemers & villains' },
    { id: 'komisch', farbe: '#d4c14a', de: 'Komische & Schräge', en: 'Comic & odd ones' },
    { id: 'frei', farbe: '#26c6b0', de: 'Frei', en: 'Free' }      // zum selbst Benennen
];
export const GESCHLECHTER = [{ id: 'w', zeichen: '♀', de: 'weiblich', en: 'female' }, { id: 'm', zeichen: '♂', de: 'männlich', en: 'male' }, { id: 'x', zeichen: '⚲', de: 'anderes', en: 'other' }];
export function findeGeschlecht(wert) {
    const w = String(wert || '').trim().toLowerCase(), auch = { f: 'w', female: 'w', male: 'm', other: 'x', divers: 'x' };
    const g = GESCHLECHTER.find((x) => x.id === w || x.de === w || x.id === auch[w]);
    return g ? g.id : '';
}
const sprache = (l) => (l === 'en' ? 'en' : 'de');
export const gruppeVon = (f) => GRUPPEN.find((g) => g.id === (f || {}).gruppe);
export const gruppenName = (d, id, l) => ((d.einstellungen || {}).gruppen || {})[id] || (GRUPPEN.find((g) => g.id === id) || {})[sprache(l)] || '';
/* Kennung zu dem, was ein Modell geschrieben hat: Kennung, Vorgabename oder eigener Name */
export function findeGruppe(d, wert) {
    const w = String(wert || '').trim().toLowerCase();
    const g = w && GRUPPEN.find((x) => [x.id, x.de, x.en, ((d && d.einstellungen && d.einstellungen.gruppen) || {})[x.id]].some((n) => n && n.toLowerCase() === w));
    return g ? g.id : '';
}

const AUFTRAG = {
    de: 'Du ordnest Romanfiguren. Wähle für jede Figur genau eine Gruppe, nenne ihr Geschlecht (w, m oder x für anderes; unklar: leer) und schreibe eine Unterzeile von wenigen Wörtern zur Orientierung (Werk oder Herkunft, dann Typ, z. B. „Schuld und Sühne · Mörder mit Gewissen“). Nennst du kein Werk sicher, lass es weg. Antworte mit genau einem JSON-Codeblock: {"figuren":[{"nr":1,"gruppe":"kennung","geschlecht":"w","unterzeile":""}]}\nGruppen (Kennung = Bedeutung):\n',
    en: 'You sort characters of novels. Choose exactly one group for each, give the gender (w = female, m = male, x = other; empty if unclear) and write a subline of a few words for orientation (work or origin, then type, e.g. "Crime and Punishment · murderer with a conscience"). If you are not sure of a work, leave it out. Answer with exactly one JSON code block: {"figuren":[{"nr":1,"gruppe":"id","geschlecht":"w","unterzeile":""}]}\nGroups (id = meaning):\n'
};
export function nachrichten(d, figuren, l) {
    return [{ role: 'system', content: AUFTRAG[sprache(l)] + GRUPPEN.filter((g) => g.id !== 'frei' || ((d.einstellungen || {}).gruppen || {}).frei).map((g) => g.id + ' = ' + gruppenName(d, g.id, l)).join('\n') },
        { role: 'user', content: figuren.map((f, i) => (i + 1) + '. ' + f.name + (f.unterzeile ? ' (' + f.unterzeile + ')' : '') + ': ' + String(f.felder.kern || '').replace(/\s+/g, ' ').slice(0, 300)).join('\n') }];
}
/* je gefragter Figur ein Vorschlag; eine vorhandene Unterzeile bleibt */
export function lese(d, j, figuren) {
    const liste = j && Array.isArray(j.figuren) ? j.figuren : [];
    return figuren.map((f, i) => {
        const x = liste.find((y) => y && Number(y.nr) === i + 1) || {};
        return { id: f.id, name: f.name, gruppe: (gruppeVon(f) || {}).id || findeGruppe(d, x.gruppe), geschlecht: f.geschlecht || findeGeschlecht(x.geschlecht), unterzeile: f.unterzeile || String(x.unterzeile || '').replace(/\s+/g, ' ').trim().slice(0, 120) };
    });
}
