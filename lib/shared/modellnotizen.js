/* lib/shared/modellnotizen.js – eigene Angaben zu einem Modell (Merken, Note 1–5, Notiz, Messungen), gemeinsam für die Seiten
 * „Modelle“ und „Modellkompass“, für Text- und Bildmodelle. Nur auf diesem Gerät (localStorage), nichts geht ins Netz.
 *
 *   modellKey(v, id)          -> 'engine|modell' (ohne „models/“ vor der Modellkennung)
 *   alleMeine()               -> { key: { gemerkt, note, text, meas:[{text,date}] } }  (einmalige Übernahme der alten Speicher beim ersten Aufruf)
 *   meine(v, id)              -> Eintrag oder {}
 *   setzeMeine(v, id, patch)  -> mischt patch in den Eintrag und speichert; die übrigen Felder bleiben erhalten
 *
 * Alte Speicher (heinz_modellkompass_meine, heinz_model_notes) bleiben unverändert liegen; sie werden nur gelesen.
 */
const SPEICHER = 'heinz_modell_meine';
const ALT_KOMPASS = 'heinz_modellkompass_meine', ALT_MODELLE = 'heinz_model_notes', MIG = 'heinz_modell_meine_uebernommen';

const TRENNER = '|';
export const modellKey = (v, id) => v + TRENNER + String(id || '').replace(/^models\//, '');
const lies = (k) => { try { const x = JSON.parse(localStorage.getItem(k) || 'null'); return x && typeof x === 'object' ? x : null; } catch (e) { return null; } };
const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };   // Speicher voll oder gesperrt: die Seite läuft ohne weiter

function uebernehmen(ziel) {
    const a = lies(ALT_KOMPASS) || {}, b = lies(ALT_MODELLE) || {};
    Object.keys(a).forEach((raw) => {
        const i = raw.indexOf('|'), k = i < 0 ? raw : modellKey(raw.slice(0, i), raw.slice(i + 1)), x = a[raw] || {};
        ziel[k] = Object.assign({}, ziel[k], x);
    });
    Object.keys(b).forEach((raw) => {
        const i = raw.indexOf('|'), k = i < 0 ? raw : modellKey(raw.slice(0, i), raw.slice(i + 1)), x = b[raw] || {}, z = ziel[k] || {};
        const text = [z.text, x.note].filter((s) => s && String(s).trim()).filter((s, j, l) => l.indexOf(s) === j).join('\n');
        ziel[k] = Object.assign({}, z, text ? { text } : {}, (x.meas && x.meas.length) || z.meas ? { meas: (z.meas || []).concat(x.meas || []) } : {});
    });
    return ziel;
}

export function alleMeine() {
    let all = lies(SPEICHER);
    if (!all) {
        all = {};
        let schonUebernommen = false;
        try { schonUebernommen = localStorage.getItem(MIG) === '1'; } catch (e) { /* ignorieren */ }
        if (!schonUebernommen) { uebernehmen(all); if (schreib(SPEICHER, all)) { try { localStorage.setItem(MIG, '1'); } catch (e) { /* ignorieren */ } } }
    }
    return all;
}
export function meine(v, id) { return alleMeine()[modellKey(v, id)] || {}; }
export function setzeMeine(v, id, patch) {
    const all = alleMeine(), k = modellKey(v, id);
    all[k] = Object.assign({}, all[k], patch);
    schreib(SPEICHER, all);
    return all[k];
}
