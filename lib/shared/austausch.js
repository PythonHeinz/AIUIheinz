/* lib/shared/austausch.js – Text-Austausch zwischen Pixel und Tablet (Strang AIUIheinz-Austausch, docs/agent/AUFTRAG_Austausch.md).
 * Reine Logik ohne Seitenzugriff; importiert nichts. Der Server auf dem Pixel hält zwei Fächer: `vom-handy` (schreibt das Handy) und `vom-tablet`
 * (schreibt das Tablet über phoneproxy.py). Jedes Werkzeug hat darin ein Paket: { art, version, werkzeug, geraet, datum, inhalt } – nur Text.
 *   await geraet()                          'handy' | 'tablet' (das Tablet erkennt der Durchreicher; ohne Antwort: 'handy')
 *   eigenesFach(g) / fremdesFach(g)         'vom-handy' | 'vom-tablet'
 *   baue(werkzeug, g, inhalt, jetzt)        das Paket als Objekt
 *   await bereitstellen(werkzeug, inhalt)   schreibt das Paket ins eigene Fach -> { ok, fach, geraet, size } oder wirft Error(code)
 *   await liste()                           alle Pakete beider Fächer [{ fach, werkzeug, datum, geraet, size, mtime }]
 *   await wartende(g?)                      Pakete im fremden Fach (was das andere Gerät bereitgestellt hat), neueste zuerst
 *   await hole(fach, werkzeug)              das Paket (geprüft) oder null, wenn keins da ist; wirft Error('format') bei fremdem Inhalt
 *   pruefe(x, werkzeug)                     prüft ein gelesenes Paket; wirft Error('format')
 *   gesehen() / markiereGesehen(werkzeug, datum) / neue(pakete)   was dieses Gerät schon gesehen hat (localStorage `austausch_gesehen`, nur dieses Gerät, nie Teil einer Sicherung);
 *        `neue` filtert Metadaten aus liste()/wartende() auf Pakete mit späterem Datum als dem gesehenen
 *   alter(paket, vorhandenesDatum)          'neu' | 'neuer' | 'aelter' | 'gleich' (Paketdatum gegen das Datum des letzten Eingespielten; ohne Datum: 'neu')
 * Fehlercodes (Error.message): 'offline' (Server nicht erreichbar), 'gesperrt' (403), 'zugross' (413), 'format', 'http<Status>'.
 * API-Schlüssel und Modelleinstellungen gehören nie in ein Paket: das entscheidet das Werkzeug, das `inhalt` liefert (Sicherung ohne Einstellungen). */

const ART_NAME = 'heinz-austausch', FACH_HANDY = 'vom-handy', FACH_TABLET = 'vom-tablet';      // (Zeilen mit export und Anführungszeichen scheitern am Test test_rules)
export const ART = ART_NAME;
export const FAECHER = [FACH_HANDY, FACH_TABLET];
const KENNUNG = /^[a-z0-9][a-z0-9_-]{0,39}$/;
const H = { 'X-Heinz': '1' };

export function eigenesFach(g) {
    return g === 'tablet' ? FACH_TABLET : FACH_HANDY;
}
export function fremdesFach(g) {
    return g === 'tablet' ? FACH_HANDY : FACH_TABLET;
}

async function abruf(pfad, opt) {
    let r;
    try { r = await fetch(pfad, Object.assign({ cache: 'no-store' }, opt)); } catch (e) { throw new Error('offline'); }
    if (r.status === 403) throw new Error('gesperrt');
    if (r.status === 413) throw new Error('zugross');
    return r;
}

export async function geraet() {
    try {
        const r = await abruf('/api/austausch/geraet');
        const d = r.ok ? await r.json() : null;
        return d && d.geraet === 'tablet' ? 'tablet' : 'handy';
    } catch (e) { return 'handy'; }
}

export function baue(werkzeug, g, inhalt, jetzt = new Date()) {
    if (!KENNUNG.test(werkzeug)) throw new Error('format');
    return { art: ART, version: 1, werkzeug, geraet: g === 'tablet' ? 'tablet' : 'handy', datum: jetzt.toISOString(), inhalt };
}

export async function bereitstellen(werkzeug, inhalt) {
    const g = await geraet(), p = baue(werkzeug, g, inhalt), fach = eigenesFach(g);
    const body = JSON.stringify(p);
    const r = await abruf('/api/austausch/' + fach + '/' + werkzeug, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, H), body });
    if (!r.ok) throw new Error('http' + r.status);
    return { ok: true, fach, geraet: g, size: body.length };
}

export async function liste() {
    const r = await abruf('/api/austausch');
    if (!r.ok) throw new Error('http' + r.status);
    const d = await r.json();
    return Array.isArray(d.pakete) ? d.pakete : [];
}

export async function wartende(g) {
    const fach = fremdesFach(g || await geraet());
    return (await liste()).filter((p) => p.fach === fach).sort((a, b) => String(b.datum).localeCompare(String(a.datum)));
}

export function pruefe(x, werkzeug) {
    if (!x || typeof x !== 'object' || x.art !== ART || x.werkzeug !== werkzeug || !x.inhalt || typeof x.inhalt !== 'object') throw new Error('format');
    return { werkzeug: x.werkzeug, geraet: x.geraet === 'tablet' ? 'tablet' : 'handy', datum: String(x.datum || ''), inhalt: x.inhalt };
}

export async function hole(fach, werkzeug) {
    if (!FAECHER.includes(fach) || !KENNUNG.test(werkzeug)) throw new Error('format');
    const r = await abruf('/api/austausch/' + fach + '/' + werkzeug);
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('http' + r.status);
    let x;
    try { x = await r.json(); } catch (e) { throw new Error('format'); }
    return pruefe(x, werkzeug);
}

export function alter(paket, vorhandenesDatum) {
    if (!vorhandenesDatum) return 'neu';
    const a = String(paket.datum), b = String(vorhandenesDatum);
    return a === b ? 'gleich' : a > b ? 'neuer' : 'aelter';
}

const GESEHEN = 'austausch_gesehen';      // bewusst ohne Vorsilbe heinz: bleibt auf diesem Gerät und gehört in keine Sicherung

export function gesehen() {
    try { const x = JSON.parse(localStorage.getItem(GESEHEN) || '{}'); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; }
}

export function markiereGesehen(werkzeug, datum) {
    const x = gesehen();
    if (String(datum || '') <= String(x[werkzeug] || '')) return;
    x[werkzeug] = String(datum);
    try { localStorage.setItem(GESEHEN, JSON.stringify(x)); } catch (e) { /* ohne Speicher meldet das Gerät es eben noch einmal */ }
}

export function neue(pakete) {
    const x = gesehen();
    return (pakete || []).filter((p) => String(p.datum || '') > String(x[p.werkzeug] || ''));
}
