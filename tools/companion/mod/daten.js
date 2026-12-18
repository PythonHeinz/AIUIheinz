/* tools/companion/mod/daten.js – Datenmodell der Companions (ohne DOM). Alles liegt nur auf dem Gerät: HeinzStore-Schlüssel heinz_companion
 * (mit server.py gespiegelt nach data/speicher/). Die Seiten lesen vor jeder Änderung neu, damit sich Chatseite und Admin-Board nicht überschreiben. */
import { HeinzStore } from '../../../lib/store.js';
import { ohneToken } from './bildplan.js';
import { loeschen as bilderLoeschen } from './bilder.js';
import { gedaechtnisAusschreiben } from './kuerzel.js';
import * as TE from './termine.js';

export const KEY = 'heinz_companion';
export const FARBEN = ['#e91e63', '#00acc1', '#d2b56a', '#b184ec', '#b4d630'];
export const PERSOENLICHKEIT = ['kern', 'vorgeschichte', 'gegenueber', 'wesen', 'sprechweise', 'beispiele', 'grenzen', 'beziehung', 'regeln', 'wuensche', 'tabus', 'erste', 'stopp'];
export const SCHALTER = ['erfinden', 'vergisst', 'meldet', 'schmollt', 'bleibt', 'merkt', 'termine'];
export const TAGE = ['mo', 'di', 'mi', 'do', 'fr', 'sa', 'so'];
export const ICH = 'ich';          // der eigene Companion: fest, nicht löschbar, erfindet nie
export const MAX_IM_CHAT = 5;
// Vorgegebene Regler (nur Namen und Endpunkte); die Sätze je Stufe schreibt der Benutzer im Admin-Board.
const REGLER = [
    ['wesen', 'zurueck'], ['wesen', 'frech'], ['wesen', 'albern'], ['wesen', 'eigen'], ['wesen', 'schmollen'],
    ['verhalten', 'laenge'], ['verhalten', 'haeufig'], ['verhalten', 'vergesslich'], ['verhalten', 'emojis'], ['verhalten', 'dialekt']
];

const neueId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function neu(typ, name) {
    const selbst = typ === 'selbst';
    return {
        id: neueId(), typ: selbst ? 'selbst' : 'figur', name: name,
        felder: {}, sprache: 'native', imChat: false, woche: { mo: '', di: '', mi: '', do: '', fr: '', sa: '', so: '' }, wochenplan: '', boegen: [], wissen: [{ titel: '', text: '', immer: true }], personen: [],
        gedaechtnis: { zusammenfassung: '', chronik: [], eintraege: [] }, termine: [],
        bild: { an: false, anbieter: 'openrouter', bildmodell: 'moss', lora: '', staerke: '0.8', ausloeser: '', aussehen: '', hinweise: '', seed: '', modell: '', limit: '10' },
        regler: REGLER.map(([gruppe, key]) => ({ gruppe, key, stufe: 3, saetze: ['', '', '', '', ''] })),
        schalter: { erfinden: !selbst, vergisst: !selbst, meldet: !selbst, schmollt: false, bleibt: true, merkt: true, termine: false },
        modell: '', anbieterWahl: '', zdr: true, temperatur: '', nachdenken: '', stimme: ''
    };
}

/* Standard für neue Personen (d.standard = { modell, zdr, bild: { anbieter, bildmodell, modell } }): eine neue Person ohne eigenes Modell startet damit und ist sofort sendefähig.
 * Ein Modell, das die Person schon hat, bleibt unberührt. Ohne gespeicherten Standard ändert sich nichts. */
export function standardAnwenden(d, c) {
    const st = d && d.standard;
    if (!st) return c;
    if (st.modell && !c.modell) { c.modell = st.modell; c.zdr = st.zdr !== false; }
    // Bild: nur Anbieter und Modell; „Bilder erlaubt“, LoRA, Seed und Aussehen sind je Person und bleiben leer
    if (st.bild && st.bild.modell && c.bild && !c.bild.modell) { c.bild.anbieter = st.bild.anbieter || 'openrouter'; c.bild.bildmodell = st.bild.bildmodell || c.bild.bildmodell; c.bild.modell = st.bild.modell; }
    return c;
}

/* PIN fürs Archiv im Admin-Board: nur ein Sichtschutz. Gespeichert wird ein Prüfwert mit Salz (d.archivPin), nie die Ziffern; ohne Webcrypto,
 * damit es auch über http im Heimnetz geht. Vier Ziffern lassen sich mit Werkzeugen immer erraten: es hält Gäste aus dem Archiv, verschlüsselt nichts. */
export const pinGueltig = (p) => /^\d{4}$/.test(String(p));
export function pinWert(pin, salz) {
    let h1 = 0xdeadbeef ^ 0, h2 = 0x41c6ce57 ^ 0;
    const s = salz + ':' + pin;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
}
export const pinNeu = (pin) => { const salz = Math.random().toString(36).slice(2, 10); return { salz, wert: pinWert(pin, salz) }; };
export const pinStimmt = (d, pin) => !!(d.archivPin && pinWert(String(pin), d.archivPin.salz) === d.archivPin.wert);

/* Temperatur als Text aus dem Feld (Komma erlaubt): Zahl von 0 bis 2, sonst null = nicht mitschicken. */
export function temperatur(wert) {
    const s = String(wert === undefined ? '' : wert).trim().replace(',', '.');
    const n = Number(s);
    return s && n >= 0 && n <= 2 ? n : null;
}

/* Modellteil einer Anfrage an OpenRouter. ZDR wird je Anfrage gesetzt (provider.zdr). Es gibt genau ein Modell und keine Ersatzliste:
 * passt kein Anbieter, schlägt die Anfrage fehl; nie ohne ZDR oder mit anderem Modell erneut senden. */
export function anfrage(c) {
    const a = { model: c.modell };
    if (c.zdr !== false) a.provider = { zdr: true };
    // Vorliebe, keine Bindung: fällt der Anbieter aus, antwortet ein anderer (wird unter der Antwort angezeigt)
    if (c.anbieterWahl) a.provider = Object.assign({}, a.provider, { order: [c.anbieterWahl] });
    const temp = temperatur(c.temperatur);
    if (temp !== null) a.temperature = temp;
    a.max_tokens = 1200;      // Obergrenze gegen endlose Ausgaben (Chat-Antworten sind kurz)
    if (c.nachdenken === 'aus') a.reasoning = { effort: 'none' };
    return a;
}

/* Ältere Stände ergänzen; „Ich“ ist immer genau der Eintrag mit der Kennung ich. Gibt true zurück, wenn sich etwas geändert hat. */
export function angleichen(d) {
    const vorher = JSON.stringify(d);
    if (!d.liste.some((c) => c.id === ICH)) { const b = neu('selbst', 'Me'); b.id = ICH; d.liste.push(b); }
    const offen = d.liste.every((c) => c.imChat === undefined);
    let frei = MAX_IM_CHAT - (offen ? 1 : 0);
    d.liste.forEach((c) => {
        const ich = c.id === ICH;
        if (!Array.isArray(c.gedaechtnis.chronik)) c.gedaechtnis.chronik = [];
        gedaechtnisAusschreiben(c);
        if (!Array.isArray(c.termine)) c.termine = [];
        c.bild = Object.assign({ an: false, anbieter: 'openrouter', bildmodell: 'moss', lora: '', staerke: '0.8', ausloeser: '', aussehen: '', hinweise: '', seed: '', modell: '', limit: '10' }, c.bild || {});
        c.bild.lora = ohneToken(c.bild.lora);      // auch beim Einspielen einer älteren Sicherung: kein Token in der Figur
        TE.uebernehmen(c, Date.now());      // datierte Vorhaben werden einmalig zu Terminvorschlägen
        c.typ = ich ? 'selbst' : 'figur';
        if (ich) c.schalter.erfinden = false;
        if (c.schalter.bleibt === undefined) c.schalter.bleibt = true;
        if (c.schalter.merkt === undefined) c.schalter.merkt = true;
        if (c.schalter.termine === undefined) c.schalter.termine = false;
        if (c.imChat === undefined) c.imChat = offen ? ich || frei-- > 0 : false;
        if (!c.woche) c.woche = Object.fromEntries(TAGE.map((t) => [t, '']));
        if (!c.sprache) c.sprache = 'native';
        if (c.temperatur === undefined) c.temperatur = '';
        if (c.nachdenken === undefined) c.nachdenken = '';
        if (c.anbieterWahl === undefined) c.anbieterWahl = '';
    });
    return JSON.stringify(d) !== vorher;
}
/* Archiv: c.archiv nimmt die Person aus der Personenleiste des Admin-Boards. d.verbergen (Schalter im Menü der Chatseite) blendet archivierte
 * Personen auch im Chat aus, ohne ihre Einstellung „Im Chat zeigen“ zu ändern. Nur ein Sichtschutz, keine Verschlüsselung. */
export const imChat = (d) => d.liste.filter((c) => c.imChat && !(d.verbergen && c.archiv));
export const belegt = (d) => d.liste.filter((c) => c.imChat).length;      // Plätze zählen auch, solange verborgen

/* Verlauf: je Companion eine fortlaufende Unterhaltung unter eigenem Schlüssel. */
const verlaufKey = (id) => KEY + '_chat_' + id;
export const verlauf = (id) => HeinzStore.get(verlaufKey(id), []);
export const verlaufSetzen = (id, liste) => HeinzStore.set(verlaufKey(id), liste);
export async function verlaufLoeschen(id) {
    await bilderLoeschen(verlauf(id).flatMap((m) => m.bilder || []));
    await HeinzStore.remove(verlaufKey(id));
}
/* Alles vergessen: Verlauf, Zusammenfassung, Erinnerungen. Persönlichkeit, Wissen, Personen und Regler bleiben. */
export async function vergessen(id) {
    await verlaufLoeschen(id);
    await aendern((d) => { finde(d, id).gedaechtnis = { zusammenfassung: '', chronik: [], eintraege: [] }; });
}

/* Die Daten dieser Seite neu aus dem Speicher holen: das Admin-Board (andere Seite) kann sie inzwischen geändert haben. */
export const neuLesen = () => HeinzStore.reload(KEY);

export function lesen() {
    const d = HeinzStore.get(KEY, null);
    if (d && Array.isArray(d.liste) && d.liste.length) return d;
    return null;
}

/* Erster Start: eine Figur und das eigene Ich, beide leer. */
export async function start() {
    await HeinzStore.open();
    let d = lesen();
    if (!d) {
        const a = neu('figur', 'Companion'), b = neu('selbst', 'Me');
        a.id = 'figur1'; b.id = ICH; a.imChat = b.imChat = true;
        d = { v: 1, aktiv: a.id, liste: [b, a] };
        await HeinzStore.set(KEY, d);
    } else if (angleichen(d)) await HeinzStore.set(KEY, d);
    return d;
}

/* aendern(fn): Änderung sofort auf den Stand dieser Seite anwenden und schreiben (so beginnt das Schreiben noch im selben Augenblick, auch wenn die Seite gleich verlassen wird).
 * Andere Seiten (Chat, Admin-Board) erfahren über einen Kanal von der Änderung und lesen neu, damit keine mit altem Stand zurückschreibt. */
let kanal = null;
try { kanal = typeof BroadcastChannel === 'function' ? new BroadcastChannel('heinz_companion_daten') : null; } catch (e) { kanal = null; }
if (kanal) kanal.onmessage = () => { neuLesen(); };
export function aendern(fn) {
    const d = lesen();
    if (!d) return Promise.resolve();
    fn(d);
    const p = HeinzStore.set(KEY, d);
    if (kanal) p.then(() => { try { kanal.postMessage(1); } catch (e) { /* Kanal zu */ } });
    return p;
}
export const finde = (d, id) => d.liste.find((c) => c.id === id) || d.liste[0];
export const farbe = (d, c) => c.id === ICH ? 'var(--pri)' : FARBEN[Math.max(0, d.liste.filter((x) => x.id !== ICH).indexOf(c)) % FARBEN.length];
