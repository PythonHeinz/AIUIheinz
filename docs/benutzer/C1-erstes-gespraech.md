---
id: C1
typ: aufgabe
titel_de: Erstes Gespräch im Heinz Chat
titel_en: First conversation in Heinz Chat
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Hub › Chat › Heinz Chat
voraussetzungen: [B4, A6]
tags: [einstieg, heinz-chat]
---

# Erstes Gespräch im Heinz Chat

## Ziel

Du hast dem Modell eine Nachricht geschickt und die Antwort gelesen.

## Wozu / wann

Zum ersten Mal oder wenn du kurz etwas fragen willst. Für Einstellungen ist das Dashboard da (C7).

## Voraussetzungen

- Die App läuft (B4) und mindestens ein Modell ist installiert (B5).
- Die Engine (zum Beispiel Ollama) läuft in Termux.

## Schritte

1. Öffne `Hub › Chat` und tippe auf den Heinz Chat (genaue Bezeichnung des Eintrags: zu prüfen). Du siehst: die Begrüßung „Was beschäftigt dich?“ und unten das Feld „Nachricht schreiben“.
2. Nur beim allerersten Start: Du siehst den Satz „Wähle das Modell für den Heinz Chat“ mit dem Knopf „Modell wählen“. Tippe darauf und wähle ein Modell. Du siehst: das Modell steht danach oben. Diese Wahl machst du nur einmal; sie wird in der Standardkonfiguration des Heinz Chat gespeichert.
3. Tippe in das Feld „Nachricht schreiben“, tippe deine Frage und sende sie ab. Du siehst: eine kurze Wartezeit (beim ersten Mal länger, weil das Modell geladen wird), dann läuft die Antwort Wort für Wort ein.
4. Willst du abbrechen, tippe auf den Stopp-Knopf (Aussehen: zu prüfen). Du siehst: der bisherige Text bleibt stehen, dahinter „(gestoppt)“.
5. Willst du ein anderes Thema beginnen, wähle „Neuer Chat“ (siehe C2).

## Woran du erkennst, dass es geklappt hat

Eine Antwort steht unter deiner Nachricht. Die erste Antwort kommt bei geladenem Modell nach etwa 4 bis 6 Sekunden (am Pixel 9 Pro gemessen).

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Die Engine … ist nicht erreichbar. Starte sie und versuche es erneut“ | Ollama oder LiteRT-LM läuft nicht | In Termux die Engine starten (B10), dann noch einmal senden. Es wird nichts anderswohin gesendet. |
| „Diese Konfiguration nutzt einen Online-Dienst, aber Online ist nicht erlaubt“ | dem Heinz Chat ist eine Online-Konfiguration zugewiesen | Online erlauben (A3) oder eine lokale Konfiguration zuweisen (C4) |
| „Diese Konfiguration braucht einen API-Schlüssel“ | Online-Engine ohne Schlüssel | Schlüssel im Dashboard unter Engine eintragen (C8) |
| Antwort kommt sehr langsam | langes Gespräch, Termux im Hintergrund, zweites Modell geladen | neuen Chat beginnen, Termux in den Vordergrund (B12) |

## Auch gesucht als

Chatten, Frage stellen, mit dem Modell reden, erste Nachricht, Antwort

## Typische Fragen

- Wie stelle ich dem Modell eine Frage?
- Wie starte ich eine neue Unterhaltung?
- Warum kommt keine Antwort im Heinz Chat?
- Wie wähle ich ein Modell im Heinz Chat?

## Siehe auch

A6 (wer steuert was), C2, C7, B12

## Stand und Status

Aus dem Code und den Beschriftungen der App vom 01.12.2026 geschrieben, am Gerät nicht mit diesem Text durchgespielt (Status `beta`). Stellen mit „zu prüfen“ sind Bedienwege, die der Code nicht eindeutig zeigt.
