/* lib/embed/teilen.js – Quelltext in Stücke für die Einbettung teilen (Strang Embedding). Reiner Code, kein Netz, kein Modell.
 *   teile(einheiten, { max = 1200, min = 300 }) -> Stücke
 *     einheit: { gruppe, abschnitt, text, ref? }   gruppe = Kapitel-ID (Zusammenfassen nur innerhalb einer Gruppe), ref = freie Herkunft (z. B. { seite: 42 })
 *     Stück:   { id (= gruppe), abschnitt (erster Abschnitt), ref, refBis (Herkunft der letzten Einheit), text, hash }
 *   Kleine Einheiten derselben Gruppe werden bis `max` Zeichen zusammengefasst, lange an Absatz-, dann Satzgrenzen geteilt, notfalls hart. Der Hash gilt für Abschnitt plus Text
 *   (Schlüssel der Vektoren: gleiche Hash = gleicher Vektor, geänderte Stücke werden einzeln neu berechnet). */
export const MAX_ZEICHEN = 1200, MIN_ZEICHEN = 300;

export function hash(s) {   // FNV-1a, 32 Bit, 8 Hexstellen (kein Sicherheitsmerkmal, nur Erkennung von Änderungen)
    let h = 0x811c9dc5; s = String(s);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, '0');
}

function teileText(text, max) {
    text = String(text || '').trim();
    if (text.length <= max) return text ? [text] : [];
    const out = []; let cur = '';
    const flush = () => { if (cur.trim()) out.push(cur.trim()); cur = ''; };
    const fuege = (stueck, trenn) => { if (cur && (cur + trenn + stueck).length > max) flush(); cur = cur ? cur + trenn + stueck : stueck; };
    for (const p of text.split(/\n{2,}/)) {
        if (p.length <= max) { fuege(p, '\n\n'); continue; }
        for (const s of p.split(/(?<=[.!?])\s+/)) {
            if (s.length <= max) { fuege(s, ' '); continue; }
            flush();
            for (let i = 0; i < s.length; i += max) out.push(s.slice(i, i + max).trim());
        }
    }
    flush();
    return out;
}

export function teile(einheiten, { max = MAX_ZEICHEN, min = MIN_ZEICHEN } = {}) {
    const stuecke = []; let akt = null;
    const schliesse = () => {
        if (!akt) return;
        const text = akt.teile.join('\n\n');
        stuecke.push({ id: akt.id, abschnitt: akt.abschnitt, ref: akt.ref, refBis: akt.refBis, text, hash: hash(akt.abschnitt + '\n' + text) });
        akt = null;
    };
    for (const e of einheiten) {
        const teile_ = teileText(e.text, max);
        if (!teile_.length) continue;
        teile_.forEach((t0, i) => {
            let t = t0;
            if (akt && (akt.id !== e.gruppe || akt.laenge >= min || akt.laenge + t.length > max)) schliesse();
            if (!akt) akt = { id: e.gruppe, abschnitt: e.abschnitt || '', ref: e.ref, refBis: e.ref, teile: [], laenge: 0 };
            else if (i === 0 && e.abschnitt && e.abschnitt !== akt.abschnitt) t = e.abschnitt + '\n' + t;   // zusammengefasst: Überschrift bleibt im Text
            akt.teile.push(t); akt.laenge += t.length + 2; akt.refBis = e.ref;
        });
    }
    schliesse();
    return stuecke;
}
