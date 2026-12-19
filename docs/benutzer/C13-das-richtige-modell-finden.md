---
id: C13
typ: aufgabe
titel_de: Das richtige Modell finden
titel_en: Find the right model
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Dashboard › Menü › Modell & Person
voraussetzungen: [A7, C8, C10, C11]
tags: [werkzeug:dashboard, modelle, vergleich, auswahl]
---

# Das richtige Modell finden

## Ziel

Du hast ein Modell gefunden, das für deine Aufgabe schnell und gut genug antwortet.

## Wozu / wann

Wenn du nicht weißt, welches der installierten oder verfügbaren Modelle du nutzen sollst.

## Voraussetzungen

- Mindestens zwei Modelle sind installiert (B5).

## Schritte

1. Lege eine feste Aufgabe fest, zum Beispiel drei typische Fragen, die du wirklich stellst.
2. Wähle ein Modell (C8) und die Person, mit der du arbeiten willst (C7). Stelle die drei Fragen. Du siehst: die Antworten und die Kennzahlen (Token pro Sekunde, Zeit bis zur ersten Antwort).
3. Ermittle die beste Thread-Zahl dieses Modells (C10).
4. Wiederhole mit dem nächsten Modell unter gleichen Bedingungen (gleiche Person, Termux im Vordergrund, nur ein Modell im Speicher).
5. Willst du es genauer, lass dieselben Fragen als Testreihe laufen (C11) und vergleiche die Exporte.
6. Willst du vorher nachlesen, was ein Modell kann: `Hub › Chat › Modelle` (Weg zu prüfen) zeigt je Modell ein Blatt (was es aufnimmt und liefert, welche Regler wirken, Preis), dazu „Vergleich X gegen Y“ und „Meine Notizen“ für eigene Messwerte. Es ist eine Anzeige; die Notizen bleiben nur auf dem Gerät und sind nicht im Backup (C22).
7. Halte dich an das, was bisher gemessen wurde: Am Pixel 9 Pro laufen Modelle mit 2 bis 3 Milliarden Parametern (zum Beispiel `qwen2.5:3b` und `gemma2:2b`) flüssig; Modelle mit 7 bis 8 Milliarden Parametern liefen dort nicht flüssig. Für Bilder zeigt die Modellliste auf Wunsch nur Modelle, die Bilder lesen.
8. Hast du dich entschieden: Speichere die Einstellung als Konfiguration (C3), ordne sie dem Modell zu und weise sie dem Chat zu (C4).

## Woran du erkennst, dass es geklappt hat

Du hast ein Modell mit passender Antwortqualität und einer Geschwindigkeit, mit der du arbeiten magst, und es ist als Konfiguration gespeichert.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| Alle Modelle wirken langsam | Termux im Hintergrund, zu viele Threads, mehrere Modelle geladen | C10, B12 |
| Antworten falsch oder erfunden | Grenzen kleiner Modelle | A7, Wissen-Schalter oder Quelltext nutzen |
| Messwerte unterschiedlich | andere Bedingungen | Alles gleich halten, Tempo-Test zweimal laufen lassen |

## Auch gesucht als

Bestes Modell, Modellwahl, Empfehlung, welches Modell, passendes Modell

## Typische Fragen

- Welches Modell passt zu meinem Handy?
- Wie finde ich das richtige Modell für meine Aufgabe?
- Wie vergleiche ich Modelle miteinander?

## Siehe auch

A7, C7, C10, C11

## Stand und Status

Aus dem Code und den Beschriftungen der App vom 01.12.2026 geschrieben, am Gerät nicht mit diesem Text durchgespielt (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
