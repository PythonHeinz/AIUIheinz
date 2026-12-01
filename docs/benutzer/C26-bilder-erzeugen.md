---
id: C26
typ: aufgabe
titel_de: Bilder erzeugen
titel_en: Create images
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Heinz Chat › Eingabefeld › Funken-Knopf
voraussetzungen: [C9, C21]
tags: [bilder, online, erzeugen]
---

# Bilder erzeugen

## Ziel

Du hast ein Bild aus einem Auftrag erzeugen lassen.

## Wozu / wann

Wenn du ein Bild brauchst statt einer Textantwort. Erzeugen läuft über einen Online-Dienst und kann Geld kosten.

## Voraussetzungen

- „Online erlauben“ ist an und für Google oder OpenRouter ist ein API-Schlüssel eingetragen (C9). Mit „Online erlauben“ aus ist die Funktion grau mit Angabe des Grundes.
- Im Dashboard ist unter `Bilder` (oder im Funken-Fenster) eine Bild-Engine und ein Modell gewählt; das gilt zugleich für den Heinz Chat.

## Schritte

1. Tippe auf den **Funken-Knopf** am Eingabefeld. Du siehst: die Farbe der Eingabe wechselt, die Funktion ist im Bildmodus. Erneut tippen führt zurück zum normalen Chat.
2. Langes Drücken auf den Funken-Knopf öffnet die Einstellungen: Format (Seitenverhältnis), Anzahl und bei Google-Modellen die Auflösung; im Dashboard auch ein eigener Preis je Bild. Mit × schließt du nur das Fenster.
3. Schreibe deinen Auftrag und sende. Du siehst: eine Kostenschätzung vorher, dann das Bild in der Unterhaltung mit der Kennzeichnung „KI-erzeugt“ und dem Modell. Danach zeigt die Zeile die tatsächlichen Kosten oder „geschätzt“.
4. Tippe auf das Bild. Du siehst: Vollbild mit Herunterladen und Teilen.
5. **Bild bearbeiten:** Hänge mit der Büroklammer ein Foto an und schreibe zum Beispiel „mach es schwarzweiß“. Das Bild geht an den Dienst (Hinweis bestätigen). Mit OpenRouter als Bild-Engine geht Bearbeiten nicht; die App meldet das.
6. Zurück zum Chat: Funken-Knopf antippen. Danach bekommt das Chatmodell weder Auftrag noch Bild; fragst du es, was erzeugt wurde, nennt es nur den Auftrag.

## Woran du erkennst, dass es geklappt hat

Ein Bild mit der Kennzeichnung „KI-erzeugt“ steht in der Unterhaltung und bleibt nach dem Neuladen erhalten.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| Funken-Knopf grau | „Online erlauben“ aus oder keine Bild-Engine gesetzt | A3, C9, Einstellungen unter `Bilder` |
| „Schlüssel fehlt. Antippen zum Eintragen.“ | Schlüssel für die Engine fehlt | Antippen führt zur Engine-Seite |
| Fehler wegen Browsersperre (CORS) | Dienst erlaubt den Aufruf aus dem Browser nicht | Meldung notieren (zu prüfen); anderen Dienst wählen |
| Kosten höher als gedacht | Schätzung vorab, echte Kosten vom Anbieter | Anzahl und Auflösung klein halten |

## Siehe auch

A3, C9, C21

## Stand und Status

Aus den Beschriftungen der App und den Handytest-Schritten geschrieben. Die zugrunde liegende Funktion ist am Handy bestätigt (Entwickler, 30.11. und 01.12.2026); der Text selbst wurde am Gerät noch nicht nachvollzogen (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
