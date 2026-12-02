/* lib/embed/index.js – HeinzEmbed: die Einbettungssuche für die Seite (Strang Embedding). ES-Modul; `window.HeinzEmbed` für Tests und Konsole.
 * Schalter: localStorage `heinz_embed_on` (Standard aus: Einbettung ist optional, ohne sie läuft die Wortsuche allein). Ablage: eigene IndexedDB `heinz_embed`.
 * Schnittstelle siehe kern.js (plane, baue, suche, status, verwirf, fuerQuelle). Zusätzlich: HeinzEmbed.an() / setzeAn(bool). Kein Eingriff in lib/hilfe/ oder lib/wissen/. */
import { neuerEmbed } from './kern.js';
import { neuerAnbieter } from './anbieter.js';
import { oeffneSpeicher, neuerSpeicher } from './speicher.js';

const SCHLUESSEL = 'heinz_embed_on';
const an = () => { try { return JSON.parse(localStorage.getItem(SCHLUESSEL)) === true; } catch (e) { return false; } };
const setzeAn = (b) => { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(!!b)); } catch (e) { /* Speicher nicht verfügbar */ } };

let instanz = null;
const speicherVerzoegert = (() => {   // Datenbank erst beim ersten Gebrauch öffnen
    let p = null; const hole = () => p || (p = oeffneSpeicher().catch(() => neuerSpeicher()));
    return new Proxy({}, { get: (_, k) => k === 'art' ? 'indexeddb' : async (...a) => (await hole())[k](...a) });
})();

function holeInstanz() { return instanz || (instanz = neuerEmbed({ anbieter: neuerAnbieter(), speicher: speicherVerzoegert, an })); }

export const HeinzEmbed = {
    an, setzeAn,
    plane: (...a) => holeInstanz().plane(...a), baue: (...a) => holeInstanz().baue(...a), suche: (...a) => holeInstanz().suche(...a),
    status: (...a) => holeInstanz().status(...a), verwirf: (...a) => holeInstanz().verwirf(...a), fuerQuelle: (...a) => holeInstanz().fuerQuelle(...a)
};
if (typeof window !== 'undefined') window.HeinzEmbed = HeinzEmbed;
