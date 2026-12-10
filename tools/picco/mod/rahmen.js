/* tools/picco/mod/rahmen.js – Datenformat zum Picco (reine Funktionen, keine Oberfläche, kein Netz).
 * Der Picco (CrossPoint-Fork, Branch heinz-dashboard) bietet einen GATT-Dienst „Heinz Dashboard“ an:
 *   Dienst  7b3e1000-6c1a-4e4b-9f6d-2a5c8e1d4b01
 *   Text    7b3e1001-…  schreiben; jeder Rahmen = 1 Flag-Byte + UTF-8-Bytes
 *   Status  7b3e1002-…  lesen/notify (UTF-8, z. B. „bereit“)
 * Flags: 0x03 einzelner Rahmen, 0x01 erster, 0x00 mittlerer, 0x02 letzter. Der Picco hängt die Bytes aneinander und dekodiert erst am Ende,
 * deshalb darf ein Umlaut über eine Rahmengrenze laufen.
 * Inhalt: Zeile „# Titel“, Zeile „@ Zeit“, Leerzeile, dann der Text (Zeilenumbrüche bleiben). */
export const DIENST = '7b3e1000-6c1a-4e4b-9f6d-2a5c8e1d4b01';
export const TEXT = '7b3e1001-6c1a-4e4b-9f6d-2a5c8e1d4b01';
export const STATUS = '7b3e1002-6c1a-4e4b-9f6d-2a5c8e1d4b01';
export const HAKEN = '7b3e1003-6c1a-4e4b-9f6d-2a5c8e1d4b01';   // ab Firmware v0.3: am Picco abgehakte Artikel der Seite „Einkauf“, einer pro Zeile (lesen, notify; höchstens 512 Bytes)
export const NUTZLAST = 180;          // Bytes je Rahmen ohne Flag; passt auch ohne vergrößerte MTU sicher in einen Schreibvorgang mit Antwort
export const MAX_BYTES = 16 * 1024;   // Obergrenze je Sendung (Dashboard, kein Buch)
export const FLAG = { MITTE: 0, ERSTER: 1, LETZTER: 2, EINZELN: 3 };

const zwei = (n) => String(n).padStart(2, '0');
export function zeitText(d) { return zwei(d.getDate()) + '.' + zwei(d.getMonth() + 1) + '. ' + zwei(d.getHours()) + ':' + zwei(d.getMinutes()); }

export function baueText({ titel, text, zeit }) {
    const t = String(titel || '').replace(/[\r\n]+/g, ' ').trim();
    const k = String(text || '').replace(/\r\n?/g, '\n').trim();
    return (t ? '# ' + t + '\n' : '') + (zeit ? '@ ' + zeit + '\n' : '') + ((t || zeit) ? '\n' : '') + k;
}

export function zerlege(inhalt, nutzlast = NUTZLAST) {
    const b = new TextEncoder().encode(inhalt);
    if (b.length > MAX_BYTES) throw Object.assign(new Error('zu-lang'), { code: 'zu-lang', bytes: b.length });
    if (b.length <= nutzlast) return [rahmen(FLAG.EINZELN, b)];
    const out = [];
    for (let i = 0; i < b.length; i += nutzlast) {
        const flag = i === 0 ? FLAG.ERSTER : i + nutzlast >= b.length ? FLAG.LETZTER : FLAG.MITTE;
        out.push(rahmen(flag, b.subarray(i, i + nutzlast)));
    }
    return out;
}
function rahmen(flag, teil) { const r = new Uint8Array(teil.length + 1); r[0] = flag; r.set(teil, 1); return r; }

/* Gegenstück (Tests und spätere Prüfung): Rahmen wieder zu Text. */
export function setzeZusammen(rahmenListe) {
    const teile = rahmenListe.map((r) => r.subarray(1)), n = teile.reduce((s, t) => s + t.length, 0), alle = new Uint8Array(n);
    let o = 0; for (const t of teile) { alle.set(t, o); o += t.length; }
    return new TextDecoder().decode(alle);
}

/* Status des Picco lesen: „bereit;akku=87“ -> { zustand: 'bereit', akku: 87 }. Unbekanntes bleibt als Text in zustand. */
export function leseStatus(roh) {
    const teile = String(roh || '').trim().split(';'), out = { zustand: teile[0] || '', akku: null };
    for (const t of teile.slice(1)) { const m = /^akku=(\d{1,3})$/.exec(t.trim()); if (m) out.akku = Math.min(100, +m[1]); }
    return out;
}
