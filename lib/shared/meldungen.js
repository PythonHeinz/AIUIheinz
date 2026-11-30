/* lib/shared/meldungen.js – Meldungszentrale (Strang AIUIheinz-Meldungen, Auftrag docs/agent/AUFTRAG_Meldungen.md).
 * Ersetzt die vielen Hinweisbänder oben durch eine Glocke mit kurzem Verlauf. Dieses Modul kennt keine Seite: Es verwaltet nur die Meldungen im Arbeitsspeicher
 * der laufenden Seite (kein Browserspeicher, kein Export, nach dem Neuladen leer; Entscheidung des Entwicklers 30.11.2026) und liefert den Zustand für die Glocke.
 * Welche Meldung wohin gehört, steht als Daten in `lib/data/meldungen.json` (Tabelle „Anzeigen und Meldungen“); die Texte bleiben in den *.i18n.json der Seiten.
 *
 *   const z = neueMeldungen({ tabelle, jetzt, timer })       tabelle = Inhalt von meldungen.json; jetzt() -> ms (Test); timer = { set, clear } (Test)
 *   z.melde({ id, instanz?, art?, text: {en, de}, knopf?, bleibt?, dauerSek? })  -> { ziel, id, eintrag }
 *        ziel 'glocke': Eintrag im Verlauf (gleiche id und instanz ersetzt den alten Eintrag, gilt wieder als ungelesen; `instanz` trennt mehrere Meldungen einer id,
 *        zum Beispiel verschiedene Fehler des Heinz Chat);
 *        ziel 'band' | 'dauerhaft' | 'menue': nichts wird gespeichert, die Seite zeigt es selbst (eintrag null).
 *        Unbekannte id: Fehler (die Zuordnung steht nur in der Datei).
 *   z.erledige(id, instanz?)   Problem behoben oder Frage beantwortet: Eintrag weg (ohne instanz alle Einträge der id).
 *   z.bestaetige(id, instanz?)     der Nutzer bestätigt eine bleibende Warnung ausdrücklich: Blinken endet, der Eintrag bleibt als gelesen im Verlauf.
 *   z.oeffnen()          Blatt geöffnet: alles gilt als gelesen.   z.schliessen()   Blatt zu: gelesene Meldungen ohne „bleibt“ fallen weg.
 *   z.verlauf({ alle })  neueste zuerst, standardmäßig die letzten drei, mit alle:true bis zehn.   z.zustand()   { zaehler, farbe, blinkt, mehr }
 *   z.beiAenderung(fn)   meldet Änderungen (auch ablaufende Zeiten); gibt die Abmeldefunktion zurück.   textVon(eintrag, sprache)
 * Regeln: Info läuft nach einigen Minuten ab (Standard 300 s) und fällt nach dem Lesen weg; Warnung bleibt, bis gelesen, und mit bleibt 'bisErledigt' (zum Beispiel Speicher),
 * bis erledigt oder bestätigt; Fehler bleiben immer, bis erledigt. Blinken: Warnung und Fehler, solange sie zählen; Info nur kurz nach dem Eintreffen (Standard 4 s). */

const SCHWERE = { info: 1, warn: 2, fehler: 3 };
const ARTEN = Object.keys(SCHWERE);

export function textVon(eintrag, sprache) {
    const t = eintrag && eintrag.text;
    if (!t) return '';
    if (typeof t === 'string') return t;
    return t[sprache] || t.en || t.de || '';
}

export function neueMeldungen(opt) {
    const o = opt || {}, tab = o.tabelle || { standard: {}, meldungen: {} };
    const std = Object.assign({ infoSek: 300, infoBlinkSek: 4, verlaufKurz: 3, verlaufMax: 10 }, tab.standard);
    const jetzt = o.jetzt || (() => Date.now());
    const timer = o.timer || { set: (f, ms) => globalThis.setTimeout(f, ms), clear: (id) => globalThis.clearTimeout(id) };
    let liste = [];                       // älteste zuerst
    const hoerer = new Set();
    let termin = null;

    const bleibtAlles = (e) => e.bleibt === 'bisErledigt' || e.art === 'fehler';
    const ablaufVon = (e) => {
        if (bleibtAlles(e)) return null;
        if (e.art === 'info') return e.zeit + (e.dauerSek || std.infoSek) * 1000;
        return e.dauerSek ? e.zeit + e.dauerSek * 1000 : null;   // Warnung ohne Dauer bleibt, bis sie gelesen ist
    };
    const zaehlt = (e) => !e.gelesen || (e.art !== 'info' && bleibtAlles(e) && !e.bestaetigt);

    function aufraeumen() {
        const t = jetzt(), vorher = liste.length;
        liste = liste.filter((e) => { const a = ablaufVon(e); return a === null || a > t; });
        return liste.length !== vorher;
    }
    function planen() {
        if (termin !== null) { timer.clear(termin); termin = null; }
        const t = jetzt(); let naechster = null;
        for (const e of liste) {
            const kandidaten = [ablaufVon(e)];
            if (!e.gelesen && e.art === 'info') kandidaten.push(e.zeit + std.infoBlinkSek * 1000);
            for (const k of kandidaten) if (k !== null && k > t && (naechster === null || k < naechster)) naechster = k;
        }
        if (naechster !== null && hoerer.size) termin = timer.set(() => { termin = null; aufraeumen(); melden(); }, Math.max(1, naechster - t));
    }
    function melden() { planen(); for (const f of Array.from(hoerer)) { try { f(); } catch (_) { /* ein Hörer stört die anderen nicht */ } } }

    function melde(m) {
        if (!m || typeof m.id !== 'string') throw new Error('Meldung ohne id');
        const z = tab.meldungen[m.id];
        if (!z) throw new Error('Meldung nicht in lib/data/meldungen.json: ' + m.id);
        if (z.ziel !== 'glocke') return { ziel: z.ziel, id: m.id, eintrag: null };
        const art = m.art || (z.art !== 'variabel' ? z.art : undefined);
        if (ARTEN.indexOf(art) < 0) throw new Error('Meldung ' + m.id + ': art info, warn oder fehler nötig');
        aufraeumen();
        const e = {
            id: m.id, instanz: m.instanz || '', art, text: m.text, knopf: m.knopf || z.knopf || null,
            bleibt: m.bleibt !== undefined ? m.bleibt : (z.bleibt || false),
            dauerSek: m.dauerSek !== undefined ? m.dauerSek : (z.dauerSek || null),
            zeit: jetzt(), gelesen: false, bestaetigt: false,
        };
        liste = liste.filter((x) => !(x.id === e.id && x.instanz === e.instanz));
        liste.push(e);
        while (liste.length > std.verlaufMax) {
            const i = liste.findIndex((x) => !bleibtAlles(x));
            liste.splice(i < 0 ? 0 : i, 1);
        }
        melden();
        return { ziel: 'glocke', id: e.id, eintrag: Object.assign({}, e) };
    }
    const passt = (e, id, instanz) => e.id === id && (instanz === undefined || e.instanz === instanz);
    function erledige(id, instanz) {
        const vorher = liste.length;
        liste = liste.filter((e) => !passt(e, id, instanz));
        if (liste.length !== vorher) melden();
        return liste.length !== vorher;
    }
    function bestaetige(id, instanz) {
        const e = liste.find((x) => passt(x, id, instanz));
        if (!e || e.art === 'fehler') return false;   // ein Fehler wird behoben, nicht bestätigt
        e.bestaetigt = true; e.gelesen = true; melden();
        return true;
    }
    function oeffnen() { aufraeumen(); let neu = false; for (const e of liste) if (!e.gelesen) { e.gelesen = true; neu = true; } if (neu) melden(); }
    function schliessen() {
        const vorher = liste.length;
        liste = liste.filter((e) => !(e.gelesen && !e.bleibt && e.art !== 'fehler'));
        aufraeumen();
        if (liste.length !== vorher) melden();
    }
    function verlauf(v) {
        aufraeumen();
        const neueste = liste.slice().reverse().map((e) => Object.assign({}, e));
        return v && v.alle ? neueste.slice(0, std.verlaufMax) : neueste.slice(0, std.verlaufKurz);
    }
    function zustand() {
        aufraeumen();
        const t = jetzt(), z = liste.filter(zaehlt);
        let farbe = null, blinkt = false;
        for (const e of z) {
            if (!farbe || SCHWERE[e.art] > SCHWERE[farbe]) farbe = e.art;
            if (e.art !== 'info' || (!e.gelesen && t - e.zeit < std.infoBlinkSek * 1000)) blinkt = true;
        }
        return { zaehler: z.length, farbe, blinkt, mehr: liste.length > std.verlaufKurz };
    }
    function beiAenderung(f) { hoerer.add(f); planen(); return () => { hoerer.delete(f); planen(); }; }

    return { melde, erledige, bestaetige, oeffnen, schliessen, verlauf, zustand, beiAenderung };
}
