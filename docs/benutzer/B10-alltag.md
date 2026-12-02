---
id: B10
typ: aufgabe
titel_de: Alltag: starten, beenden, nach Neustart, Ports
titel_en: Everyday use: start, stop, after reboot, ports
stand: 2026-11-30 (Version 1.0)
status: in-arbeit
pfad: außerhalb der App
voraussetzungen: [B4]
tags: [inbetriebnahme]
---

# Alltag: starten, beenden, nach Neustart, Ports

## Ziel

Du startest und beendest Heinz UI sicher.

## Wozu / wann

Täglich.

## Voraussetzungen

- B4 erledigt.

## Schritte

1. Öffne Termux und gib `heinz` ein (Kurzbefehl aus B4). Er startet in einem Schritt Ollama, LiteRT-LM (falls installiert) und den Seitenserver; ein bereits laufender Ollama wird nicht doppelt gestartet. Ohne Kurzbefehl: `cd ~/AIUIheinz && bash start.sh`. Du siehst: Meldungen wie „Starting Ollama …“, dann den Server laufen.
2. Nach einem Neustart des Handys oder einem Absturz des Modellservers: Termux öffnen und wieder nur `heinz` eingeben. Der Befehl startet den Seitenserver neu und holt fehlende Engines nach. Öffne danach die Seite `http://localhost:3000` neu.
3. Ports: Seiten 3000, Ollama 11434, LiteRT-LM 9379 (aus den Projektdokumenten).

## Woran du erkennst, dass es geklappt hat

Der Hub öffnet sich nach dem Start.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| (noch aus der Probe zu füllen) | | |

## Auch gesucht als

Täglich benutzen, Server beenden, nach Neustart, Ports, Termux weg

## Typische Fragen

- Wie starte ich Heinz UI nach einem Neustart?
- Wie beende ich den Server?
- Welche Ports nutzt Heinz UI?
- Was tue ich, wenn die Server in Termux weg sind?

## Siehe auch

B11, B12

## Stand und Status

Gerüst nach dem Auftrag Handbuch (Phase 1). **Status in-arbeit:** Der Text wird erst aus dem Protokoll der frischen Probe auf einem leeren oder zweiten Gerät geschrieben. Angaben mit „zu prüfen“ sind aus den Projektdokumenten übernommen und am Gerät nicht mit diesem Text nachvollzogen.
