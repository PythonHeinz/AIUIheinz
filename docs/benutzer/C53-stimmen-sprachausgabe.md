---
id: C53
typ: aufgabe
titel_de: Stimmen: Standardstimme wählen und ausprobieren
titel_en: Voices: choose and try the default voice
stand: 2026-12-25 (Version 1.0)
status: beta
pfad: Hub › Einrichten › Stimmen
voraussetzungen: [A3]
tags: [werkzeug:stimmen, stimme, sprachausgabe, vorlesen]
---

# Stimmen: Standardstimme wählen und ausprobieren

## Ziel

Du legst fest, mit welcher Stimme die Heinz UI spricht, und hörst sie an einem Testsatz.

## Wozu / wann

Wenn die automatisch gewählte Stimme nicht gefällt oder zu schnell spricht. Eigene Stimmen aufnehmen geht noch nicht; das kommt in einem späteren Schritt. docHeinz hat beim Vorlesen derzeit noch seine eigene Stimmenwahl.

## Voraussetzungen

- Ein Browser mit Sprachausgabe und mindestens eine installierte Stimme (Android: Einstellungen für die Text-in-Sprache-Ausgabe).

## Schritte

1. Öffne `Hub › Einrichten › Stimmen`.
2. Passe bei Bedarf den Testsatz an und stelle das Tempo mit dem Regler ein.
3. Wähle unter „Standardstimme“ eine Stimme oder „Automatisch“. „Alle Sprachen zeigen“ blendet auch Stimmen anderer Sprachen ein.
4. Tippe „Sprechen“. „Stopp“ bricht ab.

## Woran du erkennst, dass es geklappt hat

- Du hörst den Testsatz mit der gewählten Stimme und dem gewählten Tempo.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „braucht das Netz“ | gewählte Stimme ist eine Netzstimme und „Online erlauben“ ist aus | Stimme mit „auf diesem Gerät“ wählen |
| „keine Offline-Stimme“ | für die Sprache ist keine Stimme installiert | Stimmpaket in Android laden |
| Nichts zu hören | Medienlautstärke aus | Lautstärke prüfen |

Netzstimmen des Browsers schicken den Text an ihren Anbieter. Ohne „Online erlauben“ verwendet die Heinz UI sie nicht.

## Auch gesucht als

Sprachausgabe, Vorlesestimme, TTS, Stimme ändern, Sprechtempo

## Typische Fragen

- Wie ändere ich die Stimme?
- Kann ich offline vorlesen lassen?
- Wie stelle ich das Sprechtempo ein?
- Kann ich meine eigene Stimme aufnehmen?

## Siehe auch

A3, C18

## Stand und Status

Nur simuliert getestet, nicht am Gerät (Status `beta`). Welche Stimmen Android meldet und als lokal kennzeichnet, ist offen.
