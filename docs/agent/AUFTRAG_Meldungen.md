# AUFTRAG Meldungen (Strang AIUIheinz-Meldungen)

Angelegt 30.11.2026 im Root-Strang. Anlass: Der Entwickler findet die vielen Hinweisbänder oben in Dashboard, Heinz Chat und Werkzeugen informativ, aber sie verdrängen Platz für den Chat; dauerhaft angezeigt werden sollen nur wenige. Grundlage: die Tabelle „Heinz UI: Anzeigen und Meldungen“ (Sheet im Projekt, 22 Zeilen, Spalte „Vorschlag Root“); der Entwickler hat die Vorschläge zur **Glocke**, zu ihrem Verhalten bei Meldungen und Warnungen und zum **Meldungsverlauf** am 30.11.2026 bestätigt. Startsatz: „AIUIheinz-Meldungen: nach `docs/agent/AUFTRAG_Meldungen.md`.“

**Fundament-Strang** (`lib/core.js`, `lib/core.css`, Dashboard, Heinz Chat, später Werkzeuge): läuft allein, Zeile unter „Aktive Arbeit“, vorher dort nachsehen. Gestaltung (Glocke, Verlauf) mit dem Designer abstimmen, Vorschau vor dem Bau wie bei „Konfigurationen“; Designregeln `docs/DESIGN.md`, Bausteine `lib/core.css`.

## Beschlüsse (Entwickler, 30.11.2026)
1. Eine **Glocke** in der Kopfzeile ersetzt die meisten Hinweisbänder. Sie **blinkt, wenn neue Mitteilungen da sind**; ein Tipp öffnet den **Verlauf** (die letzten drei, dazu „Mehr“ für die Liste der Sitzung).
2. **Orange Glocke, die blinkt**, wenn der Speicher voll oder nicht verfügbar ist (Zeile 8 der Tabelle); sie blinkt, **bis das Problem behoben oder ausdrücklich bestätigt ist**.
3. Dauerhaft bleiben nur: Statusring, Engine-/Modell-LCD, Statuszeile, Frequenzanzeige, Leistungs-Chips, LED am Personenknopf, Kostenzeile (klein, nur bei Cloud). Fragen mit Knopf und der Fehler „Engine nicht erreichbar“ bleiben als Band stehen, bis sie beantwortet oder behoben sind.
4. Welche Meldung wohin: **Spalte „Dein Wunsch“ der Tabelle** gilt, wo der Entwickler sie ausgefüllt hat; wo sie leer ist, gilt „Vorschlag Root“. Die Zuordnung steht als Daten in einer Datei (Schritt 1), nicht im Code verstreut.

## Zielbild
- **Meldungszentrale** (`lib/shared/meldungen.js`, ES-Modul, kein Zugriff auf Seitenglobale, Parameter wie bei `lib/shared/bild.js`): `melde({ id, art: 'info' | 'warn' | 'fehler', text: {en, de}, knopf?, bleibt?: false | 'bisErledigt', dauerSek? })`, `erledige(id)`, `verlauf()`. Ersetzt `note()`/`showAuto()`/`notice()`/`bildHinweis()`/`storeNote()` als Ausgabeweg; die Seiten rufen nur noch die Zentrale.
- **Glocke** (Baustein in `lib/core.js`/`core.css`, in der Kopfzeile jeder Seite, auch Hub und Werkzeuge): Punkt/Zähler für ungelesene Meldungen. Verhalten je Art: **Info** blinkt blau kurz (einige Sekunden) und beruhigt sich; **Warnung** blinkt orange, bis gelesen oder erledigt; **Fehler** rot, bis behoben; **Speicher** (`bleibt: 'bisErledigt'`) orange blinkend, bis das Problem weg ist oder der Nutzer es im Verlauf ausdrücklich bestätigt. Kein Dauerblinken ohne Anlass; `prefers-reduced-motion`: statt Blinken ruhiger Punkt mit Zähler.
- **Verlauf:** Tipp auf die Glocke öffnet ein kleines Blatt mit den letzten drei, „Mehr“ zeigt die Liste der Sitzung (Zeit, Farbe, Text, Knopf wie „Verwerfen“, falls die Meldung einen hat). Beim Öffnen gelten die Meldungen als gelesen. Verlauf nur im Arbeitsspeicher oder `sessionStorage` (nichts Persönliches, nie im Export); Größe begrenzt (zum Beispiel 50).
- **Aufräumen oben:** Die Bänder `cfg-auto`, `draft-note`, `bild-note`, Heinz-Chat-`#note` (Info und Warnung) und die Meldungsbänder der Werkzeuge (`#msg`) entfallen als Bänder und gehen in die Glocke. **Bleiben als Band:** `bild-ask` (Das Bild verlässt das Gerät), `online-ask` (Online für diese Sitzung?), `eng-note` im Fehlerfall und die Warnungen, die der Nutzer beantworten muss. Die Statuszeile und die Frequenzanzeige mit ihrem Statusprotokoll (letzte drei, Antippen der Frequenzanzeige) bleiben unverändert; die Glocke ersetzt sie nicht, sondern ergänzt sie um die Bänder.
- **Texte** bleiben in den bestehenden `*.i18n.json` (EN und DE), nichts wird neu geschrieben, nur umgeleitet.

## Schritte
1. **Daten und Zentrale:** Zuordnungstabelle (id → Art, Dauer, wohin) als JSON in `lib/data/`; `lib/shared/meldungen.js` mit Tests; Modulgraph (`docs/MODULE.md`).
2. **Glocke und Verlauf im Dashboard** (Vorschau mit Designer, dann Bau): Kopfzeile, Blatt, Meldungen von `cfg-auto`, `draft-note`, `bild-note`, Speicher umstellen; `persist.js` (`storeNote`) auf die Zentrale. Platz oben messen: Der Chat gewinnt die Höhe der Bänder zurück (Pixel 9 Pro 426 × 803 px, Hell und Dunkel, EN und DE).
3. **Heinz Chat:** gleiche Glocke, `#note`, `eng-note`, `store-note`, `draft-note` umstellen; Fragen und rote Fehler bleiben Band.
4. **Hub und Werkzeuge** (convert2, docHeinz, Filter, WikiHeinz, Setup): `#msg` und `onl`/Wiki-Warnung auf die Zentrale; erst nach Rückmeldung vom Handy zu Schritt 2 und 3 (nur kleine Ergänzung je Werkzeug, kein Umbau; gleiche Regel wie bei „Entwurf“).
5. **Handytest** in `docs/HANDYTEST.md`: Konfiguration laden, Entwurf wiederherstellen, Modell ohne Bildfähigkeit, Speicher nicht verfügbar (nur mit simuliertem Zustand prüfbar; am Gerät schwer auslösbar: so benennen), Glocke blinkt und beruhigt sich, Verlauf, Flugmodus, Hell/Dunkel.

## Grenzen
Kein Eingriff in `lib/providers.js`, `lib/store.js` (Logik), `server.py`; die Auslöser der Meldungen bleiben, wo sie sind, nur die Ausgabe wechselt. Keine neue Bibliothek. Nichts als am Gerät geprüft melden, was nur simuliert lief. Tests (Playwright): Meldung erscheint in der Glocke statt als Band, Zähler und Verlauf, Warnung blinkt bis erledigt, Fragen bleiben Band, `prefers-reduced-motion`, Speicherfall; `bash tests/run_all.sh` grün (bekannte flackernde Tests `test_pages`, `test_docheinz` einzeln prüfen). Am Ende `STAND.md`, `ENTWICKLUNGSVERLAUF.md`, `TECHNIK.md` (Meldungszentrale), Handbuch-Kapitel D7 (Anzeigen und Symbole) später.

## Offen (Entwickler fragen, nicht raten)
- Ob der Verlauf über das Neuladen hinaus bleiben soll (Standard: nein, nur Sitzung).
- Wo genau die Glocke sitzt (Kopfzeile neben Sprachschalter/Menü oder neben dem Statusring) und wie sie im Heinz Chat aussieht: Vorschlag des Designers.
- Ob Info-Meldungen nach Ablauf aus dem Zähler verschwinden oder bis zum Öffnen gezählt werden.
