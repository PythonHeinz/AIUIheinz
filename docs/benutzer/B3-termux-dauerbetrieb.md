---
id: B3
typ: aufgabe
titel_de: Termux für den Dauerbetrieb
titel_en: Keep Termux running
stand: 2026-11-30 (Version 1.0)
status: in-arbeit
pfad: außerhalb der App
voraussetzungen: [B2]
tags: [inbetriebnahme]
---

# Termux für den Dauerbetrieb

## Ziel

Android beendet Termux nicht mehr im Hintergrund.

## Wozu / wann

Damit Engine und Server im Alltag weiterlaufen.

## Voraussetzungen

- B2 erledigt.

## Schritte

1. Wake-Lock: `start.sh` hält das Handy wach (laut README). Du siehst: eine Benachrichtigung von Termux (zu prüfen).
2. Akku-Optimierung für Termux ausschalten (Pfad in den Android-Einstellungen: zu prüfen, Probe).

## Woran du erkennst, dass es geklappt hat

Termux läuft auch nach längerer Zeit im Hintergrund weiter (zu prüfen).

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| Termux wurde beendet | Android spart Speicher oder Akku | Optimierung ausschalten, nur ein Modell laden (zu prüfen) |

## Auch gesucht als

Termux läuft nicht weiter, Absturz, Hintergrund, Akku, Dauerbetrieb, wird beendet

## Typische Fragen

- Warum wird Termux im Hintergrund beendet?
- Wie halte ich Termux dauerhaft am Laufen?
- Welche Android-Einstellung hilft gegen das Beenden von Termux?
- Was bedeutet Signal 9 in Termux?

## Siehe auch

A2, B10

## Stand und Status

Gerüst nach dem Auftrag Handbuch (Phase 1). **Status in-arbeit:** Der Text wird erst aus dem Protokoll der frischen Probe auf einem leeren oder zweiten Gerät geschrieben. Angaben mit „zu prüfen“ sind aus den Projektdokumenten übernommen und am Gerät nicht mit diesem Text nachvollzogen.
