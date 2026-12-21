/* lib/chat/state.js – Zustand des Chat (ein Objekt `state`, siehe docs/MODULE.md).
 * ES module. Leaf: imports nothing. `main.js` füllt S, chats, cur und msgs aus dem Speicher, nachdem HeinzStore.open() fertig ist. */

// Veränderlicher Zustand, der von mehreren Dateien gelesen oder gesetzt wird. Wert nie als einzelne `export let`-Bindung (Importe sind schreibgeschützt):
// immer state.feld = wert.
export const state = {
    S: null,   // Seitenzustand: provider, model (immer aus cfg), chat (Schlüssel heinz_slim; nur `chat` wird gelesen)
    cfg: null,   // Konfiguration, mit der der Chat läuft (zugewiesene oder eingebaute Standardkonfiguration)
    askNo: false,     // „Online für diese Sitzung zulassen?“ wurde mit „Nicht jetzt“ beantwortet (bis zum Neuladen)
    engNote: false,   // das Hinweisband zeigt gerade den Hinweis „Engine nicht erreichbar“
    chats: [],   // gespeicherte Unterhaltungen (heinz_slim_chats)
    cur: null,   // aktuelle Unterhaltung (Eintrag aus chats) oder null
    msgs: [],   // Nachrichten der aktuellen Unterhaltung
    gen: false,   // eine Antwort läuft
    abort: null,   // AbortController der laufenden Antwort
    modelsList: [],   // Modelle der gewählten Engine
    modelsFor: '',   // Engine, zu der modelsList gehört ('' = wird geladen)
    stLast: null,   // letztes Ergebnis der Statusabfrage (Farbe, Text) für den Statusring
    gotTok: false,   // erstes Token der Antwort ist da
    preAbort: null,   // AbortController des laufenden Vorladens
    selMode: false,   // Mehrfachauswahl in der Unterhaltungsliste
    selIds: new Set(),   // gewählte Unterhaltungen
    phase: '',   // Wissensphase der laufenden Anfrage: '', suche, begriffe, lese, antworte (Statusring und Blase)
    erzeugen: null,   // Steuerung „Bild erzeugen“ (lib/shared/erzeugen.js), gebaut in main.js
    anhang: null,   // Steuerung des Bildanhangs (lib/shared/bild.js), gebaut in main.js
    einmal: null,   // Teilen (lib/chat/teilen.js): gilt für genau die nächste Nachricht mit diesem Text: { q, teilen, zeilen, danach }
    zeichnePerson: null,   // zeichnet die Personenzeile neu (setzt initPerson), damit eine Wahl von außen (Teilen) sichtbar wird
    preKey: '',   // Schlüssel (Engine, Modell, Optionen) des zuletzt gestarteten Vorladens
};
