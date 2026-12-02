---
id: B12
typ: aufgabe
titel_de: Fehlersuche nach Symptom
titel_en: Troubleshooting by symptom
stand: 2026-11-30 (Version 1.0)
status: in-arbeit
pfad: außerhalb der App
voraussetzungen: [B4]
tags: [inbetriebnahme]
---

# Fehlersuche nach Symptom

## Ziel

Du findest zu einem Symptom die Ursache.

## Wozu / wann

Wenn etwas nicht läuft.

## Voraussetzungen

- B4 erledigt.

## Schritte

1. Suche dein Symptom in der Tabelle unten. Du siehst: eine mögliche Ursache und die Lösung.

## Woran du erkennst, dass es geklappt hat

Das Symptom verschwindet.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| Antwort kommt sehr langsam | Termux im Hintergrund, zweites Modell geladen, langer Verlauf | Termux in den Vordergrund, ein Modell, neue Unterhaltung (aus den Projektdokumenten) |
| Seite lädt nicht | Server aus | In Termux `heinz` eingeben (B4, B10) |
| Modell antwortet nicht mehr oder die Engine ist „nicht erreichbar“ | Modellserver abgestürzt oder vom System beendet | In Termux `heinz` eingeben: startet Ollama und LiteRT-LM neu, falls sie nicht laufen, und den Seitenserver; danach die Seite neu laden |
| Einstellungen fehlen | App und Browsertab haben getrennten Speicher | A2 |

## Auch gesucht als

Fehler, Problem, geht nicht, Fehlermeldung, Störung, kein Modell, keine Antwort

## Typische Fragen

- Warum antwortet das Modell nicht?
- Warum erreicht die App Ollama nicht?
- Was tue ich, wenn localhost:3000 nicht lädt?
- Was tue ich, wenn Termux die Server beendet hat?

## Siehe auch

A2, B10

## Stand und Status

Gerüst nach dem Auftrag Handbuch (Phase 1). **Status in-arbeit:** Der Text wird erst aus dem Protokoll der frischen Probe auf einem leeren oder zweiten Gerät geschrieben. Angaben mit „zu prüfen“ sind aus den Projektdokumenten übernommen und am Gerät nicht mit diesem Text nachvollzogen.
