---
id: C30
typ: aufgabe
titel_de: docHeinz: Erklären, Zusammenfassen und Fragen mit dem Modell
titel_en: docHeinz: explain, summarize and ask the model
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › docHeinz › Menü › KI & Wissen
voraussetzungen: [C18, C1]
tags: [werkzeug:docheinz, ki, modell]
---

# docHeinz: Erklären, Zusammenfassen und Fragen mit dem Modell

## Ziel

Das lokale Modell erklärt eine markierte Stelle, fasst sie oder ein ganzes Kapitel zusammen oder beantwortet deine Frage dazu.

## Wozu / wann

Wenn du eine schwere Stelle verstehen oder ein langes Kapitel kurz erfassen willst. Beachte A7: ein kleines Modell kann sich irren.

## Voraussetzungen

- Ein Buch in docHeinz (C18).
- Eine laufende Engine mit einem Modell (Ollama oder LiteRT-LM) und ein im Heinz Dashboard gewähltes Modell oder eine Konfiguration.

## Schritte

1. Wähle das Modell: `docHeinz › Menü (drei Balken) › KI & Wissen`, Feld „Konfiguration“. Dort stehen „Dashboard-Modell (Standard)“ und die im Dashboard gespeicherten Konfigurationen (C3). Zuerst im Dashboard einrichten und testen.
2. Optional: Schalter „Vorab-Frage stellen“. Dann kannst du nach „Erklären“ oder „Zusammenfassen“ eine eigene Frage ergänzen; leer ergibt die Standardantwort.
3. Im Buch eine Stelle markieren und „Erklären“ oder „Zusammenfassen“ antippen. Du siehst: „Arbeitet …“, dann die Antwort. Mit „Stopp“ brichst du ab, mit „Kopieren“ übernimmst du den Text, mit „Weiter fragen“ stellst du Folgefragen. Du wählst: „Nur die Markierung“ oder „Mit Seitentext“ (dann geht auch der sichtbare Seitentext mit).
4. Für das ganze Kapitel gibt es „Kapitel zusammenfassen“, „Kapitel erklären“ und „Frage zum Kapitel“ (Ort in der App: zu prüfen, vermutlich im Inhaltsreiter).
5. „Suchen“ in der Markierungsleiste sucht nur im Buch (kein Modell nötig). „In allen Büchern suchen“ in der Bibliothek durchsucht alle Bücher; die erste Suche liest jedes Buch einmal ein.

## Woran du erkennst, dass es geklappt hat

Es erscheint eine Antwort in einem Blatt; bei einem Online-Modell steht darüber, dass nur die markierte Stelle gesendet wurde.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Kein Modell gewählt“ | Im Dashboard ist nichts aktiv | im Heinz Dashboard ein Modell wählen (C8) |
| „Dieses Modell ist online und Online ist ausgeschaltet“ | Online-Modell ohne Freigabe | lokales Modell wählen oder „Online erlauben“ (C9) |
| „Das Modell hat nicht geantwortet“ | Engine läuft nicht | Ollama oder LiteRT-LM starten (B12) |
| „Der Abschnitt war lang; nur der erste Teil wurde verwendet“ | Stelle zu lang für den Kontext | kürzere Stelle markieren |

## Auch gesucht als

Zusammenfassung, erklären lassen, KI im Buch, Frage zum Kapitel, Vorlesen

## Typische Fragen

- Wie lasse ich mir eine Textstelle erklären?
- Wie fasse ich ein Kapitel zusammen?
- Wie stelle ich dem Modell eine Frage zum Buch?
- Welches Modell nutzt docHeinz?

## Siehe auch

C1, C3, C8, C9, A7

## Stand und Status

Aus den Beschriftungen und dem Code der App geschrieben. Das Werkzeug selbst ist am Handy bestätigt (Entwickler, 26.11. bis 01.12.2026); dieser Text wurde am Gerät noch nicht Schritt für Schritt nachvollzogen (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
