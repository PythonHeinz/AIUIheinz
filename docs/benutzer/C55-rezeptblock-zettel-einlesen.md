---
id: C55
typ: aufgabe
titel_de: Rezeptblock: handschriftliche Zettel fotografieren und ablegen
titel_en: Recipe pad: photograph handwritten notes and keep them
stand: 2026-12-29 (Version 1.1)
status: beta
pfad: Hub › Werkzeuge › Rezeptblock
voraussetzungen: []
tags: [werkzeug:rezeptblock, rezept, handschrift, foto, ordner]
---

# Rezeptblock: handschriftliche Zettel fotografieren und ablegen

## Ziel

Aus einem Zettel wird eine Notiz mit Titel, Modulen, Foto und gelesenem Text, abgelegt in einem Ordner auf deinem Gerät.

## Wozu / wann

Für Naturkosmetik- und Kochrezepte auf Papier, als Zettel oder gedruckte Buch- und Heftseite, auch für andere Zettel. Gelesen werden soll der ganze Text mit Anleitung. Die App rechnet nichts um und gleicht nichts mit einem Lager ab.

## Voraussetzungen

- Ein Modell, das Bilder liest: ein Cloud-Modell („Online erlauben“ und Schlüssel im Dashboard) oder ein Modell auf dem Gerät mit Bildverständnis.

## Schritte

1. Öffne `Hub › Werkzeuge › Rezeptblock` und tippe auf „Zettel fotografieren“ oder „Aus der Galerie“.
2. Gehören mehrere Fotos zu einer Notiz, füge sie mit „Weiteres Foto“ an. Mit den Pfeilen änderst du die Reihenfolge, mit × entfernst du eines.
3. Wähle Anbieter und Modell. Unter den Feldern steht, was das Gerät verlässt und was es etwa kostet. Unter „Regler“ kannst du fürs Gliedern ein anderes Modell, die Temperatur und die Bildgröße einstellen.
4. Tippe auf „Einlesen“. Erst schreibt das Modell die Seite ab, dann wird er in Module gegliedert.
5. Vergleiche mit dem Foto, besonders Zahlen und „?“ (unleserlich). Foto antippen zeigt es groß. Alle Felder sind änderbar; Zeilen und Module lassen sich verschieben, entfernen und zusammenführen, „Rückgängig“ nimmt das zurück.
6. Stimmt der gelesene Text nicht, öffne „Gelesener Text“, verbessere ihn und tippe auf „Aus diesem Text neu gliedern“.
Fehlt ein Teil der Seite, tippe auf „Fotos neu einlesen“ und wähle ein anderes Modell, oder fotografiere die Seite in zwei Teilen. „Speichern“ ersetzt dann die alte Fassung.

7. Trage bei Bedarf einen Ordner ein, zum Beispiel „Sonja Rezepte“ oder mit Unterordner „Sonja Rezepte/Seifen“.
8. Tippe auf „Speichern“. Erst dann steht die Notiz in der Liste. Verlässt du die Seite vorher, hält das Gerät sie als eine ungespeicherte Notiz zum Weiterbearbeiten fest (nur eine; eine neue ersetzt sie).

## Woran du erkennst, dass es geklappt hat

Die Notiz steht in der Liste unter ihrem Ordner. Antippen öffnet sie zum Lesen (siehe C56).

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Online erlauben“ ist aus | Cloud-Modell gewählt | Im Dashboard einschalten oder ein Modell auf dem Gerät wählen |
| Kein Modell, das Bilder liest | Auf dem Gerät fehlt ein solches Modell | Anderen Anbieter wählen |
| Anleitung oder Spalte fehlt | Das Modell hat nicht die ganze Seite gelesen | „Fotos neu einlesen“ mit stärkerem Modell oder Seite in zwei Fotos |
| „Gliedern misslungen“ | Das Modell hat nicht wie verlangt geantwortet | Neu gliedern oder ein anderes Gliederungsmodell wählen |
| Wörter oder Zahlen falsch | Handschrift falsch gelesen | Im Feld ändern, oder ein anderes Modell versuchen |

## Auch gesucht als

Notizzettel, Rezept abfotografieren, Handschrift lesen, Rezeptordner.

## Typische Fragen

- Wie lese ich einen handschriftlichen Zettel ein?
- Was geht dabei in die Cloud?
- Wie lege ich Notizen in Ordnern ab?
- Wo werden meine Notizen gespeichert?

## Siehe auch

- C56
- C21

## Stand und Status

Status `beta`. Nur simuliert getestet, noch mit keinem echten Modell und keinem echten Zettel. Notizen und Fotos liegen nur im Speicher dieses Browsers und sind **nicht** in der Sicherung: Wer die Websitedaten löscht, verliert sie.
