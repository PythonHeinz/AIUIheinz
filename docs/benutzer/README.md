# Benutzerhandbuch Heinz UI (AIUIheinz)

Dieses Verzeichnis ist die **eine Quelle** für das Handbuch. Jedes Thema ist eine Markdown-Datei. Daraus entstehen später die Hilfe in der App, ein EPUB-Buch und ein PDF. Der Auftrag steht in `docs/agent/AUFTRAG_Handbuch.md`.

Zielgruppe: Neulinge ohne Programmierkenntnisse, aber mit einem Android-Handy. Sprache: zuerst nur Deutsch; die Kopfdaten tragen `titel_en`, damit Englisch später ohne Umbau folgt.

## Aufbau

| Teil | Inhalt | Ids |
|---|---|---|
| A Verstehen | Was die App ist, wie alles zusammenhängt, Datenschutz, Begriffe, Rundgang | A1 bis A7 |
| B Inbetriebnahme | Termux, Ollama, Start, Alltag, Aktualisieren, Fehlersuche | B1 bis B12 |
| C Anwendungsfälle | Aufgaben im Chat und im Dashboard | C1 bis C25 und C26, C27 (ergänzt 01.12.2026: Bilder erzeugen, Wissen-Schalter), C28 bis C34 (Werkzeuge docHeinz und WikiHeinz, mit C18 und C19), C35 (AVprompt), C15 (Sheet), C17 (Convert2), C39 (Bildstudio), C40 (Frag Heinz und Handbuch), C41 bis C44 (Szenenwerkstatt: Figuren und Stücke, Dialog, Folgen und Wege, Skript und Export), C45 bis C50 (Companions: Chat, Einrichten, Gedächtnis, Termine, Bilder, Sichern und Archiv), C51 (Teilen › Heinz UI: Artikel zusammenfassen). Die Musik-Apps sind aus dieser Dokumentation entfernt (10.12.2026; Code im Branch `sicherung/musik-apps`) |
| D Nachschlagen | Referenz (Kacheln, Parameter, Modelle, Glossar) | D1 bis D9 (zuletzt) |
| E Hintergrund | Arbeitsprinzip, Grenzen, FAQ | E1 bis E4 (nach Bedarf) |

Die erste Fassung konzentriert sich auf **Hub, Chat und Dashboard**.

## Drei Themenarten

- **Konzept** (`typ: konzept`): verstehen, warum etwas so ist.
- **Aufgabe** (`typ: aufgabe`): Schritt für Schritt etwas erledigen. Der Neuling beginnt hier, nicht bei Menülisten.
- **Referenz** (`typ: referenz`): nachschlagen.

## Dateien und Kopfdaten

Dateiname: `<id>-<kurzname>.md`, zum Beispiel `A1-was-ist-heinz-ui.md`. Jede Datei beginnt mit einem Kopfdatenblock (YAML) mit diesen Feldern:

| Feld | Bedeutung |
|---|---|
| `id` | eindeutig, gleich dem Präfix des Dateinamens (A1, B2, …) |
| `typ` | `konzept`, `aufgabe` oder `referenz` |
| `titel_de`, `titel_en` | Titel in beiden Sprachen |
| `status` | `stabil`, `beta` oder `in-arbeit` |
| `stand` | Datum und App-Version aus `VERSION.txt`, zum Beispiel `2026-11-30 (Version 1.0)` |
| `pfad` | Ort in der App oder `außerhalb der App` |
| `voraussetzungen` | Liste von ids, die vorher gelesen sein sollten |
| `tags` | Schlagwörter; jedes Kapitel zu einem Werkzeug (auch Chat, Dashboard, Sichern) trägt `werkzeug:<id>`. Die Kennung muss in `TOOLS` in `tools/handbuch/make_manifest.py` stehen; daraus entsteht die zweite Ordnung „Nach Werkzeugen“ im Leser (Liste und `?w=<id>` für ein einzelnes Werkzeug). Teil A und B tragen keines („Allgemein“) |

## Statusbedeutung

- `stabil`: am Gerät bestätigt (Handytest des Entwicklers oder frische Probe) und `stand` gesetzt.
- `beta`: aus den Projektdokumenten geschrieben, am Gerät noch nicht mit dem Text nachvollzogen oder nur simuliert getestet; das Kapitel sagt, was nicht bestätigt ist.
- `in-arbeit`: Gerüst oder unvollständig.

## Schreibregeln

1. **Nur beschreiben, was am Handy bestätigt ist.** Was nur simuliert getestet ist, bekommt Status `beta` und einen Hinweis im Kapitel. Befehle und Abläufe, die kein Strang am Gerät bestätigt hat, stehen als „zu prüfen“.
2. Pfade in der App immer so: `Bereich › Ansicht › Element`, zum Beispiel `Hub › Einrichten › Konfigurationen`. Keine internen Dateinamen im Fließtext (die stehen in Teil D, Technik).
3. Aufgaben haben nummerierte Schritte. Jeder Schritt hat **eine Handlung und das erwartete Ergebnis** („Du siehst …“).
4. Fachwörter beim ersten Auftreten erklären; Glossar siehe D9.
5. Begriffe wie im Projekt: „Chat“, „Dashboard“, „Unterhaltung“, „Chatmenü“. „Chat“ steht nie allein.
6. **Jedes Kapitel ist in sich abgeschlossen.** Keine Sätze, die nur im Zusammenhang des ganzen Handbuchs verständlich sind. Verweise nur über ids und `voraussetzungen`.
7. Nichts Persönliches: keine Pfade mit Benutzernamen, keine Schlüssel, keine Namen Dritter.

## Vorlage

`_vorlage.md` ist das leere Kapitel. Aufgabenkapitel (Teil B und C) enthalten alle Abschnitte der Vorlage; `tests/test_handbuch.py` prüft das.

## Aufgabenindex

`INDEX.md`: „Ich möchte … → Kapitel“.
