/* tools/picco/mod/funk.js – Web Bluetooth zum Picco. Nur Chrome (Android, Desktop) in sicherem Kontext (localhost zählt).
 * Kein Netz: Bluetooth geht direkt vom Handy zum Picco. Die Geräteauswahl öffnet Chrome; sie braucht einen Tipp des Nutzers.
 *   verfuegbar()                 -> 'ok' | 'kein-bluetooth' | 'unsicher'
 *   verbinde(beiStatus, beiTrennung, beiHaken) -> Promise<{ name }>   beiHaken(text) ab Firmware v0.3 (am Picco abgehakte Artikel)
 *   sende(rahmenListe, beiFortschritt) -> Promise
 *   trenne() */
import { DIENST, TEXT, STATUS, HAKEN } from './rahmen.js';

let geraet = null, textChar = null;

export function verfuegbar() {
    if (!globalThis.isSecureContext) return 'unsicher';
    return navigator.bluetooth && navigator.bluetooth.requestDevice ? 'ok' : 'kein-bluetooth';
}
export function verbunden() { return !!(geraet && geraet.gatt && geraet.gatt.connected && textChar); }

export async function verbinde(beiStatus, beiTrennung, beiHaken) {
    if (!geraet) {
        geraet = await navigator.bluetooth.requestDevice({ filters: [{ services: [DIENST] }, { namePrefix: 'Picco' }], optionalServices: [DIENST] });
        geraet.addEventListener('gattserverdisconnected', () => { textChar = null; if (beiTrennung) beiTrennung(); });
    }
    const server = await geraet.gatt.connect();
    const dienst = await server.getPrimaryService(DIENST);
    textChar = await dienst.getCharacteristic(TEXT);
    try {
        const st = await dienst.getCharacteristic(STATUS);
        const lies = (v) => beiStatus && beiStatus(new TextDecoder().decode(v));
        lies(await st.readValue());
        await st.startNotifications();
        st.addEventListener('characteristicvaluechanged', (e) => lies(e.target.value));
    } catch (e) { /* Status ist eine Zugabe */ }
    if (beiHaken) {
        try {
            const h = await dienst.getCharacteristic(HAKEN);
            // Notify trägt nur MTU-3 Bytes: bei jeder Meldung den ganzen Wert neu lesen
            const lies = async () => beiHaken(new TextDecoder().decode(await h.readValue()));
            await lies();
            await h.startNotifications();
            h.addEventListener('characteristicvaluechanged', () => { lies().catch(() => {}); });
        } catch (e) { /* ältere Firmware ohne Haken */ }
    }
    return { name: geraet.name || 'Picco' };
}

export async function sende(rahmenListe, beiFortschritt) {
    if (!verbunden()) throw Object.assign(new Error('nicht-verbunden'), { code: 'nicht-verbunden' });
    for (let i = 0; i < rahmenListe.length; i++) {
        await textChar.writeValueWithResponse(rahmenListe[i]);
        if (beiFortschritt) beiFortschritt(i + 1, rahmenListe.length);
    }
}

export function trenne() { if (geraet && geraet.gatt && geraet.gatt.connected) geraet.gatt.disconnect(); textChar = null; }
export function vergiss() { trenne(); geraet = null; }
