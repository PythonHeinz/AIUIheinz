/* lib/shared/entwurf.js – Entwurf einer Seite sichern und wiederherstellen (Strang AIUIheinz-Fix-Zustand, Auftrag docs/agent/AUFTRAG_Fix_Zustand.md).
 * Anlass: Android entlädt Seiten im Hintergrund (auch installierte Web-Apps), und jeder Wechsel zwischen den Seiten von Heinz UI lädt neu. Was nur im Seitenelement
 * steht (Eingabe, eingefügter Quelltext), ginge verloren. Jede Seite sichert beim Verlassen ihren Entwurf und stellt ihn beim Betreten wieder her.
 * Ablage: HeinzStore, Schlüssel `heinz_entwurf_<seite>` (IndexedDB, Speicher „results“); nie in Sicherungen oder Export (auch nicht mit API-Schlüsseln), bleibt auf dem Gerät.
 * Ein Entwurf ist ein einfaches Objekt; `ts` (Millisekunden) setzt diese Datei. Älter als 12 Stunden gilt er als verfallen und wird beim Lesen gelöscht.
 *   entwurfLesen(seite, { jetzt })    -> Entwurf oder null (verfallene oder fremdartige Einträge werden gelöscht); synchron, nach `HeinzStore.open()`
 *   entwurfSchreiben(seite, daten)    -> Promise; daten = null löscht
 *   entwurfLoeschen(seite)            -> Promise
 *   entwurfWaechter({ seite, sammle, verzoegerung, ziel })  -> { jetzt(), stop() }
 *       `sammle()` liefert den Entwurf der Seite oder null, wenn es nichts zu sichern gibt (dann wird der Eintrag gelöscht: Absenden leert ihn).
 *       Geschrieben wird entprellt (400 ms) nach `input`, `change` und `click` auf der Seite (nur wenn sich etwas geändert hat) und ohne Entprellung bei `visibilitychange`
 *       (hidden) und `pagehide`; nicht bei jedem Tastendruck. `jetzt()` schreibt sofort, `stop()` beendet die Beobachtung (zum Beispiel nach „Verwerfen“).
 * Der Wächter stört die Eingabe nicht: Er liest nur und schreibt in den Speicher; Fehler beim Sammeln oder Schreiben werden verschluckt (der Entwurf ist eine Zugabe). */
import { HeinzStore } from '../store.js';

const STUNDE = 60 * 60 * 1000, PRAEFIX = 'heinz_entwurf_';
export const ENTWURF_STUNDEN = 12;

const schluessel = (seite) => PRAEFIX + seite;

export function entwurfLesen(seite, opt) {
    const jetzt = (opt && opt.jetzt) || Date.now(), d = HeinzStore.get(schluessel(seite), null);
    if (d === null) return null;
    if (!d || typeof d !== 'object' || Array.isArray(d) || typeof d.ts !== 'number' || jetzt - d.ts > ENTWURF_STUNDEN * STUNDE || d.ts > jetzt + STUNDE) {
        HeinzStore.remove(schluessel(seite));   // verfallen oder nicht von uns: weg
        return null;
    }
    return d;
}
export function entwurfSchreiben(seite, daten) {
    if (!daten) return HeinzStore.remove(schluessel(seite));
    return HeinzStore.set(schluessel(seite), Object.assign({}, daten, { ts: Date.now() }));
}
export function entwurfLoeschen(seite) { return HeinzStore.remove(schluessel(seite)); }

export function entwurfWaechter(opt) {
    const seite = opt.seite, sammle = opt.sammle, wait = opt.verzoegerung === undefined ? 400 : opt.verzoegerung, ziel = opt.ziel || document;
    let timer = 0, letzte = null, aktiv = true;
    function schreibe(erzwingen) {
        clearTimeout(timer); timer = 0;
        if (!aktiv) return;
        let d = null;
        try { d = sammle(); } catch (e) { return; }
        const s = d ? JSON.stringify(d) : '';
        if (!erzwingen && s === letzte) return;   // nichts Neues: kein Schreiben
        letzte = s;
        try { entwurfSchreiben(seite, d); } catch (e) { /* der Entwurf ist eine Zugabe */ }
    }
    function plane() { if (!aktiv) return; clearTimeout(timer); timer = setTimeout(function () { schreibe(false); }, wait); }
    function verlassen() { schreibe(true); }
    function sichtbarkeit() { if (document.visibilityState === 'hidden') schreibe(true); }
    const arten = ['input', 'change', 'click'];
    arten.forEach(function (a) { ziel.addEventListener(a, plane, true); });
    document.addEventListener('visibilitychange', sichtbarkeit);
    window.addEventListener('pagehide', verlassen);
    return {
        jetzt: function () { schreibe(true); },
        stop: function () {
            aktiv = false; clearTimeout(timer); timer = 0;
            arten.forEach(function (a) { ziel.removeEventListener(a, plane, true); });
            document.removeEventListener('visibilitychange', sichtbarkeit);
            window.removeEventListener('pagehide', verlassen);
        }
    };
}
