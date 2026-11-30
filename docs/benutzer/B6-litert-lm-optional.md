---
id: B6
typ: aufgabe
titel_de: Optional: LiteRT-LM mit CORS starten
titel_en: Optional: start LiteRT-LM with CORS
stand: 2026-11-30 (Version 1.0)
status: in-arbeit
pfad: außerhalb der App
voraussetzungen: [B4]
tags: [inbetriebnahme]
---

# Optional: LiteRT-LM mit CORS starten

## Ziel

LiteRT-LM läuft als zweite Engine.

## Wozu / wann

Wenn du neben Ollama eine zweite Engine nutzen willst.

## Voraussetzungen

- B4 erledigt, LiteRT-LM installiert (zu prüfen).

## Schritte

1. `start.sh` startet LiteRT-LM, falls installiert, mit `litert-lm serve --cors-origin http://localhost:3000` (laut README, zu prüfen).

## Woran du erkennst, dass es geklappt hat

Im Heinz Dashboard erscheint LiteRT-LM als Engine.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| (noch aus der Probe zu füllen) | | |

## Siehe auch

A2

## Stand und Status

Gerüst nach dem Auftrag Handbuch (Phase 1). **Status in-arbeit:** Der Text wird erst aus dem Protokoll der frischen Probe auf einem leeren oder zweiten Gerät geschrieben. Angaben mit „zu prüfen“ sind aus den Projektdokumenten übernommen und am Gerät nicht mit diesem Text nachvollzogen.
