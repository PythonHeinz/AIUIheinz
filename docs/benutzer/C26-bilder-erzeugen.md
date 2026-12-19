---
id: C26
typ: aufgabe
titel_de: Bilder erzeugen
titel_en: Create images
stand: 2026-12-16 (Version 1.0)
status: beta
pfad: Chat › Eingabefeld › Plus › Bild erzeugen
voraussetzungen: [C9, C21]
tags: [werkzeug:chat, bilder, online, erzeugen]
---

# Bilder erzeugen

## Ziel

Du hast ein Bild aus einem Auftrag erzeugen lassen.

## Wozu / wann

Wenn du ein Bild brauchst statt einer Textantwort. Erzeugen läuft über einen Online-Dienst und kann Geld kosten.

## Voraussetzungen

- „Online erlauben“ ist an und für Google, OpenRouter oder WaveSpeed ist ein API-Schlüssel eingetragen (C9; WaveSpeed: siehe unten). Mit „Online erlauben“ aus ist die Funktion grau mit Angabe des Grundes.
- Fürs Dashboard: unter `Bilder` (oder über „Bildeinstellungen“ im Plus-Menü) eine Bild-Engine und ein Modell wählen.
- Für den Chat: ein Bildmodell zuordnen (siehe „Zuordnung“).

## Schritte

1. Tippe auf das **Plus** neben dem Eingabefeld und wähle „Bild erzeugen“. Du siehst: die Farbe der Eingabe wechselt (violett), das Plus wird zum **X**, die Funktion ist im Bildmodus. Tippen auf das X führt zurück zum normalen Gespräch.
2. Plus › „Bildeinstellungen“ öffnet die Einstellungen: Format (Seitenverhältnis), Anzahl und bei Google-Modellen die Auflösung; im Dashboard auch ein eigener Preis je Bild. Im Chat erscheint dafür ein Fenster (mit × schließt du nur das Fenster), im Dashboard die Menüseite „Bilder“. Das lange Drücken auf den früheren Funken-Knopf gibt es nicht mehr.
3. Schreibe deinen Auftrag und sende. Du siehst: eine Kostenschätzung vorher, dann das Bild in der Unterhaltung mit der Kennzeichnung „KI-erzeugt“ und dem Modell. Danach zeigt die Zeile die tatsächlichen Kosten oder „geschätzt“.
4. Tippe auf das Bild. Du siehst: Vollbild mit Herunterladen und Teilen.
5. **Bild bearbeiten:** Hänge über das Plus (Kamera oder Galerie) ein Foto an und schreibe zum Beispiel „mach es schwarzweiß“. Das Bild geht an den Dienst (Hinweis bestätigen). Mit OpenRouter als Bild-Engine geht Bearbeiten nicht; die App meldet das.
6. Zurück zum normalen Gespräch: das X antippen. Danach bekommt das Chatmodell weder Auftrag noch Bild; fragst du es, was erzeugt wurde, nennt es nur den Auftrag.

## Zuordnung: wer welches Bildmodell nimmt

Die Auswahl oben auf der Seite „Bilder“ ist zum Ausprobieren und ändert sonst nichts. Darunter steht die Karte **Zuordnung**:

1. Wähle oben Engine und Modell.
2. **Chat: Bildmodell** › „Übernehmen“. Nur dieses Modell nimmt der Chat, mit Format, Anzahl und Auflösung.
3. „Entfernen“ löst eine Zuordnung.

Companions werden nicht hier eingestellt, sondern je Figur im Admin-Board, Reiter „Bilder“. Bei einer WaveSpeed-Figur steht dort auch das OpenRouter-Ersatzmodell. Scheitert bei einer Figur ein Bild über WaveSpeed, bietet Companions den Knopf „Mit OpenRouter erzeugen (ohne LoRA)“ an. Von selbst geschieht das nicht.

## WaveSpeed einrichten

1. Öffne im Dashboard die Menüseite „Bilder“ und wähle unter „Engine“ **WaveSpeed**.
2. Trage den Schlüssel in das Feld darunter ein und verlasse das Feld. Er bleibt in diesem Browser.
3. Wähle das Modell `moss` oder `flux`. Für MOSS nennt die App den Listenpreis je Auflösung, für FLUX ist der Preis unbekannt.

Lies den Hinweis unter dem Schlüsselfeld: Prompt und Bild gehen an WaveSpeed und bleiben dort gespeichert (laut WaveSpeed-Dashboard 7 Tage), Löschung nur auf Anfrage. Es gelten die Nutzungsregeln von WaveSpeed. An WaveSpeed geht nur dein Auftrag, kein Gesprächsverlauf. Bearbeiten von Fotos geht damit nicht. Ein LoRA lässt sich hier nicht eintragen; das gehört zur Figur im Werkzeug Companions.

## Woran du erkennst, dass es geklappt hat

Ein Bild mit der Kennzeichnung „KI-erzeugt“ steht in der Unterhaltung und bleibt nach dem Neuladen erhalten.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Bild erzeugen“ im Plus-Menü grau | „Online erlauben“ aus oder kein Bildmodell zugeordnet | A3, C9, Einstellungen unter `Bilder` |
| „Schlüssel fehlt. Antippen zum Eintragen.“ | Schlüssel für die Engine fehlt | Antippen führt zur Engine-Seite |
| Fehler wegen Browsersperre (CORS) | Dienst erlaubt den Aufruf aus dem Browser nicht | Meldung notieren (zu prüfen); anderen Dienst wählen |
| Kosten höher als gedacht | Schätzung vorab, echte Kosten vom Anbieter | Anzahl und Auflösung klein halten |

## Auch gesucht als

Bild generieren, Bild malen, Bildgenerierung, Text zu Bild, Grafik erzeugen

## Typische Fragen

- Wie erzeuge ich ein Bild?
- Welche Anbieter erzeugen Bilder?
- Was kostet das Erzeugen eines Bildes?
- Wie beende ich den Bildmodus?

## Siehe auch

A3, C9, C21

## Stand und Status

Aus den Beschriftungen der App und den Handytest-Schritten geschrieben. Die zugrunde liegende Funktion ist am Handy bestätigt (Entwickler, 30.11. und 01.12.2026); der Text selbst wurde am Gerät noch nicht nachvollzogen (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
