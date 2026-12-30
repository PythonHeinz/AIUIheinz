---
id: C56
typ: aufgabe
titel_de: Rezeptblock: Notizen suchen, ordnen und exportieren
titel_en: Recipe pad: search, organise and export notes
stand: 2026-12-29 (Version 1.3)
status: beta
pfad: Hub › Werkzeuge › Rezeptblock
voraussetzungen: [C55]
tags: [werkzeug:rezeptblock, suche, ordner, export, markdown]
---

# Rezeptblock: Notizen suchen, ordnen und exportieren

## Ziel

Eine abgelegte Notiz schnell finden, lesen, in einen anderen Ordner bringen oder als Text weiterverwenden.

## Wozu / wann

Sobald mehrere Notizen gespeichert sind. Suche und Ordnen laufen nur auf dem Gerät, ohne KI.

## Voraussetzungen

- Mindestens eine gespeicherte Notiz.

## Schritte

1. Öffne `Hub › Werkzeuge › Rezeptblock`. Tippe in „Notizen durchsuchen“ ein oder mehrere Wörter; auch Wortteile gelten („wachs“ findet „Bienenwachs“).
2. Grenze bei Bedarf mit „Alle Arten“ und „Alle Schlagwörter“ ein.
3. Tippe auf eine Notiz: Die Leseansicht zeigt Fotos, Module und den gelesenen Text. „Bearbeiten“ ändert sie.
   „Mengen umrechnen“: „Rezept ist für“ (z. B. 100) und „Ich will“ (z. B. 250) in derselben Einheit, Gramm oder Portionen. „Rezept ist für“ ist vorbelegt, wenn die Gesamtmenge in der Notiz steht (Spaltenkopf, „Menge 100 g“, „für 4 Personen“), sonst bei Prozenten mit 100 oder mit der Summe der Gramm; bitte prüfen. „Neue Mengen ins Rezept speichern“ legt das Ergebnis fest als zweite Spalte ab (Kopf „für 250“); ist sie schon belegt, entsteht eine neue Notiz. Die Spalte „Neu“ rechnet der Code; die Werte vom Zettel bleiben. Bei zwei Spalten wählst du, aus welcher gerechnet wird. „%“ gilt als Anteil von „Ich will“ in Gramm. Mengen wie „etwas“ oder „?“ bleiben „–“. Tropfen werden auf ganze gerundet.
   Bearbeiten oder löschen geht auch direkt aus der Liste über „⋯“ rechts neben der Notiz (Löschen zweimal tippen).
4. „⋯“ unten: Markdown speichern (ohne Fotos), Kopieren, JSON (diese Notiz mit Fotos).
5. Ordner: Das Ebenen-Symbol neben der Suche öffnet „Ordner verwalten“: anlegen (Unterordner mit „/“), umbenennen (Name ändern, „✓“), auflösen („×“ zweimal; die Notizen bleiben). Verschieben: über der Liste „Auswählen“, Notizen antippen („Alle“ nimmt alle Treffer der Suche), „Verschieben“, Ordner wählen oder neuen Namen eintippen. Eine einzelne Notiz auch über „⋯“. Die Liste zeigt immer alle Notizen; nur einen Ordner siehst du über den Filter „Alle Ordner“ (samt Unterordnern).
6. Anderes Gerät: Einstellungen › „Alles exportieren (JSON)“, die Datei dort mit „Importieren (JSON)“ laden. Fotos sind dabei, der Schlüssel nicht. Gleiche Notizen: die neuere Fassung bleibt.

## Woran du erkennst, dass es geklappt hat

Die Liste zeigt die Notizen unter dem neuen Ordner, oder die Trefferzahl der Suche.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Nichts gefunden“ | Alle Suchwörter müssen vorkommen, Filter gelten zusätzlich | Weniger Wörter, Filter auf „Alle“ |
| „Kopieren geht hier nicht“ | Der Browser erlaubt keinen Zugriff auf die Zwischenablage | „Als Markdown speichern“ unter „⋯“ nehmen |
| „Ungespeicherte Notiz weiterbearbeiten“ | Die Seite wurde vor dem Speichern verlassen | Antippen, dann speichern oder verwerfen |

## Auch gesucht als

Rezept finden, Ordner umbenennen, Notiz exportieren, Entwurf.

## Typische Fragen

- Wie finde ich ein Rezept wieder?
- Wie benenne ich einen Ordner um?
- Wie bekomme ich eine Notiz als Text heraus?
- Was passiert mit einer Notiz, die ich noch nicht gespeichert habe?

## Siehe auch

- C55

## Stand und Status

Status `beta`, neu und nur simuliert getestet. Notizen liegen nur in diesem Browser und sind nicht in der Sicherung.
