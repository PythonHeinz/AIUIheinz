---
id: C17
typ: aufgabe
titel_de: Convert2: Text, Tabellen und Bücher umwandeln
titel_en: Convert2: convert text, tables and books
stand: 2026-12-03 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › Convert2
voraussetzungen: [A3]
tags: [werkzeug:convert2, konvertieren, tabelle, epub, markdown]
---

# Convert2: Text, Tabellen und Bücher umwandeln

## Ziel

Du hast einen Text oder eine Tabelle in ein anderes Format umgewandelt und kopiert, geteilt oder gespeichert.

## Wozu / wann

Wenn eine Tabelle beim Kopieren als Müll ankommt, wenn du aus einem Text ein EPUB-Buch machen willst oder Markdown, CSV, JSON, HTML und andere Formate ineinander umwandeln willst. Alles läuft auf dem Handy, nichts geht ins Internet.

## Voraussetzungen

- Keine Engine nötig. Convert2 braucht kein Modell.

## Schritte

1. Öffne `Hub › Werkzeuge › Convert2`. Du siehst: „1 · Eingabe“, „2 · Zielformat“ und „3 · Ausgabe“.
2. Tippe unter „1 · Eingabe“ auf „Einfügen“ und füge Markdown, Tabellenzellen, CSV, JSON, HTML oder normalen Text ein. Oder tippe auf „Datei öffnen“. Du siehst: unter dem Feld „Erkannt: …“ (zum Beispiel „Erkannt: Tabellenzellen (Tabs)“) und die Zeichenzahl.
3. Willst du kopierte Webseiten oder Dokumente zuerst bereinigen, schalte „Eingefügte Formatierung in Markdown umwandeln“ ein.
4. Wähle unter „2 · Zielformat“ eine Gruppe und das Format: Tabellen und Daten (zum Beispiel TSV für Sheets und Excel, CSV, JSON, YAML, ASCII-Box-Tabelle), Dokumente und Bücher (Klartext, PDF, EPUB, HTML zum Einfügen, HTML-Datei, BBCode für Foren) oder Satz und Dokumentation (bereinigtes Markdown, LaTeX, Typst, AsciiDoc, DITA-XML).
5. Beim Format EPUB trägst du „Buchtitel“ und optional „Autor“ ein.
6. Unter „3 · Ausgabe“ schaltest du zwischen „Blatt“ (Vorschau wie ein Papier) und „Code“ (der reine Text) um. Du siehst: das fertige Ergebnis.
7. Tippe auf „Kopieren“, „Herunterladen“ oder „Teilen“. Bei einem EPUB zeigt „Lesen“ das Ergebnis als Buch mit „Inhalt“, „Weiter“ und „Zurück“. Ein PDF entsteht über „Drucken / PDF“: wähle im Druckdialog „Als PDF speichern“.

## Woran du erkennst, dass es geklappt hat

Du siehst unten „Kopiert.“ oder „Datei „name“ erstellt.“. In der Zielanwendung (zum Beispiel Sheets) steht die Tabelle in Zellen.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „Kopieren wurde blockiert.“ | Der Browser sperrt die Zwischenablage | In der Code-Ansicht den Text lange drücken und von Hand kopieren |
| „Einfügen wurde blockiert.“ | Browser verlangt eine Geste | Ins Feld tippen und dort einfügen |
| „Diese Datei ließ sich nicht lesen“ | Format nicht unterstützt oder zu groß | Format prüfen; unterstützt sind unter anderem CSV, TSV, JSON, HTML, EPUB, Markdown und Text |
| „Ein EPUB lässt sich nicht als Text kopieren.“ | EPUB ist eine Datei | „Herunterladen“ oder „Teilen“ nehmen |

## Auch gesucht als

Konverter, Umwandeln, Tabelle kopieren, Müll beim Einfügen, EPUB erstellen, Markdown in HTML, CSV in JSON, PDF erzeugen

## Typische Fragen

- Wie wandle ich Text in ein EPUB um?
- Wie kopiere ich eine Tabelle sauber in Sheets oder Excel?
- Welche Formate kann Convert2?
- Wie bekomme ich ein PDF?
- Läuft Convert2 offline?

## Siehe auch

C18, C32, A3

## Stand und Status

Nach STAND am Handy abgenommen (Handytest U, 17.11.2026). Dieses Kapitel wurde danach geschrieben und ist noch nicht gegen das Gerät geprüft, deshalb Status `beta`. Zu prüfen: Namen der Knöpfe und Formate.
