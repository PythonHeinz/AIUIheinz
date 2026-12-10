/* tools/picco/mod/funk.js – Web Bluetooth zum Picco. Nur Chrome (Android, Desktop) in sicherem Kontext (localhost zählt).
 * Kein Netz: Bluetooth geht direkt vom Handy zum Picco. Die Geräteauswahl öffnet Chrome; sie braucht einen Tipp des Nutzers.
 *   verfuegbar()                 -> 'ok' | 'kein-bluetooth' | 'unsicher'
 *   verbinde(beiStatus, beiTrennung, beiHaken, beiAktion) -> Promise<{ name, abgleich }>   beiHaken(text) ab Firmware v0.3 (am Picco abgehakte Artikel),
 *                                beiAktion(text) ab v0.5 (Tipp am Picco); abgleich = true, wenn der Picco Inhalt und Steuerung kennt (v0.5)
 *   sende(rahmenListe, beiFortschritt) -> Promise
 *   inhalt() -> Promise<string|null>   Inhaltsliste des Picco (v0.5), null bei älterer Firmware
 *   steuere(bytes) -> Promise<boolean> Befehl schreiben (v0.5), false bei älterer Firmware
 *   trenne() */
import { DIENST, TEXT, STATUS, HAKEN, STEUER, INHALT, AKTION } from './rahmen.js';

let geraet = null, textChar = null, steuerChar = null, inhaltChar = null;

export function verfuegbar() {
    if (!globalThis.isSecureContext) return 'unsicher';
    return navigator.bluetooth && navigator.bluetooth.requestDevice ? 'ok' : 'kein-bluetooth';
}
export function verbunden() { return !!(geraet && geraet.gatt && geraet.gatt.connected && textChar); }

export async function verbinde(beiStatus, beiTrennung, beiHaken, beiAktion) {
    if (!geraet) {
        geraet = await navigator.bluetooth.requestDevice({ filters: [{ services: [DIENST] }, { namePrefix: 'Picco' }], optionalServices: [DIENST] });
        geraet.addEventListener('gattserverdisconnected', () => { textChar = steuerChar = inhaltChar = null; if (beiTrennung) beiTrennung(); });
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
    try { steuerChar = await dienst.getCharacteristic(STEUER); inhaltChar = await dienst.getCharacteristic(INHALT); }
    catch (e) { steuerChar = inhaltChar = null; /* Firmware vor v0.5: kein Abgleich */ }
    if (beiAktion) {
        try {
            const a = await dienst.getCharacteristic(AKTION);
            await a.startNotifications();
            a.addEventListener('characteristicvaluechanged', (e) => beiAktion(new TextDecoder().decode(e.target.value)));
        } catch (e) { /* Firmware vor v0.5 */ }
    }
    return { name: geraet.name || 'Picco', abgleich: !!(steuerChar && inhaltChar) };
}

export async function sende(rahmenListe, beiFortschritt) {
    if (!verbunden()) throw Object.assign(new Error('nicht-verbunden'), { code: 'nicht-verbunden' });
    for (let i = 0; i < rahmenListe.length; i++) {
        await textChar.writeValueWithResponse(rahmenListe[i]);
        if (beiFortschritt) beiFortschritt(i + 1, rahmenListe.length);
    }
}

export async function inhalt() {
    if (!verbunden() || !inhaltChar) return null;
    return new TextDecoder().decode(await inhaltChar.readValue());
}
export async function steuere(bytes) {
    if (!verbunden() || !steuerChar) return false;
    await steuerChar.writeValueWithResponse(bytes);
    return true;
}

export function trenne() { if (geraet && geraet.gatt && geraet.gatt.connected) geraet.gatt.disconnect(); textChar = steuerChar = inhaltChar = null; }
export function vergiss() { trenne(); geraet = null; }
