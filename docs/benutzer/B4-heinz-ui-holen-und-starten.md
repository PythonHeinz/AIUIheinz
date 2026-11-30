---
id: B4
typ: aufgabe
titel_de: Heinz UI holen und starten
titel_en: Get Heinz UI and start it
stand: 2026-11-30 (Version 1.0)
status: in-arbeit
pfad: außerhalb der App
voraussetzungen: [B2]
tags: [inbetriebnahme]
---

# Heinz UI holen und starten

## Ziel

Die Oberfläche läuft unter `http://localhost:3000`.

## Wozu / wann

Nach der Installation von Termux.

## Voraussetzungen

- B2 erledigt.

## Schritte

1. Hole das Projekt einmalig mit `git clone https://github.com/PythonHeinz/AIUIheinz.git ~/AIUIheinz` (laut README, zu prüfen). Du siehst: einen Ordner `AIUIheinz`.
2. Starte mit `cd ~/AIUIheinz && bash start.sh`. Du siehst: Meldungen zu Ollama und dem Server (zu prüfen).
3. Öffne `http://localhost:3000` im Browser. Du siehst: den Hub.
4. Optional: Abkürzung `heinz` einrichten (Alias laut README, zu prüfen).

## Woran du erkennst, dass es geklappt hat

Der Hub öffnet sich mit den Reitern Chat, Werkzeuge und Einrichten.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| Seite lädt nicht | Server läuft nicht | `bash start.sh` erneut ausführen (zu prüfen) |

## Siehe auch

B5, B10, B12

## Stand und Status

Gerüst nach dem Auftrag Handbuch (Phase 1). **Status in-arbeit:** Der Text wird erst aus dem Protokoll der frischen Probe auf einem leeren oder zweiten Gerät geschrieben. Angaben mit „zu prüfen“ sind aus den Projektdokumenten übernommen und am Gerät nicht mit diesem Text nachvollzogen.
