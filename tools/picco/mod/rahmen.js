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
export const STEUER = '7b3e1004-6c1a-4e4b-9f6d-2a5c8e1d4b01';  // ab Firmware v0.5: Befehle schreiben, z. B. „uhr=<UTC-Sekunden>“
export const INHALT = '7b3e1005-6c1a-4e4b-9f6d-2a5c8e1d4b01';  // ab v0.5: lesen, je Seite „<Hash der ID><Hash des Inhalts>“ (je 8 Hex-Ziffern), neueste zuerst
export const AKTION = '7b3e1006-6c1a-4e4b-9f6d-2a5c8e1d4b01';  // ab v0.5: lesen/notify, „<Zähler>;<Aktion>“, z. B. „3;abgleich“ (Tipp am Picco)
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

/* ---- Abgleich (ab Firmware v0.5) ----
 * Der Picco nennt je Seite den FNV-1a-Hash ihrer ID und den Hash ihres Inhalts. Die App rechnet beides genauso und schickt nur,
 * was fehlt oder anders ist. Die ID entsteht am Picco aus dem Titel (dashboard_pages::idForTitle), hier dieselbe Regel. */

/* Seiten-ID wie am Picco: Kleinbuchstaben a–z und Ziffern, ä/ö/ü/ß ausgeschrieben, alles andere wird ein einzelnes „-“, höchstens 40 Zeichen. */
export function idFuerTitel(titel) {
    const b = new TextEncoder().encode(String(titel || ''));
    let id = '', strich = false;
    const setze = (s) => { if (strich && id) id += '-'; strich = false; id += s; };
    for (let i = 0; i < b.length && id.length < 40; i++) {
        const c = b[i];
        if ((c >= 97 && c <= 122) || (c >= 48 && c <= 57)) setze(String.fromCharCode(c));
        else if (c >= 65 && c <= 90) setze(String.fromCharCode(c + 32));
        else if (c === 0xC3 && i + 1 < b.length) {
            const n = b[++i];
            if (n === 0xA4 || n === 0x84) setze('ae'); else if (n === 0xB6 || n === 0x96) setze('oe');
            else if (n === 0xBC || n === 0x9C) setze('ue'); else if (n === 0x9F) setze('ss'); else strich = true;
        } else strich = true;
    }
    id = id.slice(0, 40).replace(/-+$/, '');
    return id || 'ohne-titel';
}

/* FNV-1a, 32 Bit, über Bytes (wie dashboard_pages::fnv1a). */
export function fnv1a(bytes, h = 0x811c9dc5) {
    for (let i = 0; i < bytes.length; i++) { h ^= bytes[i]; h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
}
const hex8 = (n) => (n >>> 0).toString(16).padStart(8, '0');
const utf8 = (s) => new TextEncoder().encode(s);

/* Hash einer Nachricht ohne ihre „@ Zeit“-Zeilen im Kopf: die Zeit ändert sich bei jedem Senden (wie dashboard_pages::contentHash). */
export function inhaltsHash(nachricht) {
    const zeilen = String(nachricht).split('\n'), behalten = [];
    let i = 0;
    // Kopf: „# Titel“ (nur als erste Zeile), dann „@ …“- und „! …“-Zeilen.
    for (; i < zeilen.length; i++) {
        const z = zeilen[i];
        if ((i === 0 && z.startsWith('#')) || z.startsWith('@') || z.startsWith('!')) { if (!z.startsWith('@')) behalten.push(z); continue; }
        break;
    }
    return fnv1a(utf8(behalten.concat(zeilen.slice(i)).join('\n')));
}

/* Inhaltsliste des Picco lesen: „aaaaaaaabbbbbbbb“ je Zeile -> Map(ID-Hash -> Inhalts-Hash). */
export function leseInhalt(roh) {
    const m = new Map();
    for (const z of String(roh || '').split('\n')) { const t = z.trim(); if (/^[0-9a-f]{16}$/.test(t)) m.set(t.slice(0, 8), t.slice(8)); }
    return m;
}

const idHash = (titel) => hex8(fnv1a(utf8(idFuerTitel(titel))));
export const titelVon = (nachricht) => (String(nachricht).startsWith('#') ? String(nachricht).split('\n')[0].replace(/^#\s*/, '') : '');

/* Was zu tun ist: nachrichten = fertige Seiten (baueText), amPicco = leseInhalt(...), frueher = Titel, die die App schon einmal gesendet hat.
 * -> { senden: [Nachricht], loeschen: [Titel] }. Gelöscht wird nur, was die App selbst einmal geschickt hat und jetzt nicht mehr hat. */
export function abgleich(nachrichten, amPicco, frueher = []) {
    const senden = [], jetzt = new Set(), loeschen = [];
    for (const n of nachrichten) {
        const id = idHash(titelVon(n));
        jetzt.add(id);
        if (amPicco.get(id) !== hex8(inhaltsHash(n))) senden.push(n);
    }
    for (const t of frueher) {
        const id = idHash(t);
        if (!jetzt.has(id) && amPicco.has(id) && !loeschen.some((x) => idHash(x) === id)) loeschen.push(t);
    }
    return { senden, loeschen };
}

/* Befehl „Uhr stellen“: Sekunden seit 1970 in UTC. */
export function uhrBefehl(d = new Date()) { return utf8('uhr=' + Math.floor(d.getTime() / 1000)); }

/* Aktion vom Picco: „3;abgleich“ -> { nr: 3, aktion: 'abgleich' }. */
export function leseAktion(roh) {
    const m = /^(\d+);(.*)$/.exec(String(roh || '').trim());
    return m ? { nr: +m[1], aktion: m[2] } : { nr: 0, aktion: '' };
}
