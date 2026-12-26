---
id: C53
typ: aufgabe
titel_de: Stimmen: Standardstimme wählen und eigene Stimme aufnehmen
titel_en: Voices: choose the default voice and record your own
stand: 2026-12-26 (Version 1.2)
status: beta
pfad: Hub › Einrichten › Stimmen
voraussetzungen: [A3]
tags: [werkzeug:stimmen, stimme, sprachausgabe, vorlesen]
---

# Stimmen: Standardstimme wählen und eigene Stimme aufnehmen

## Ziel

Du legst fest, mit welcher Stimme die Heinz UI spricht, und hörst sie an einem Testsatz. Außerdem nimmst du eigene Stimmen auf und speicherst sie auf dem Handy.

## Wozu / wann

Wenn die automatisch gewählte Stimme nicht gefällt oder zu schnell spricht. Eigene Stimmen kannst du aufnehmen und anhören; mit ihnen sprechen kann die Heinz UI noch nicht, das kommt in einem späteren Schritt. docHeinz hat beim Vorlesen derzeit noch seine eigene Stimmenwahl.

## Voraussetzungen

- Ein Browser mit Sprachausgabe und mindestens eine installierte Stimme (Android: Einstellungen für die Text-in-Sprache-Ausgabe).

## Schritte

1. Öffne `Hub › Einrichten › Stimmen`.
2. Passe bei Bedarf den Testsatz an und stelle das Tempo mit dem Regler ein.
3. Wähle unter „Standardstimme“ eine Stimme oder „Automatisch“. „Alle Sprachen zeigen“ blendet auch Stimmen anderer Sprachen ein.
4. Tippe „Sprechen“. „Stopp“ bricht ab.

### Eigene Stimme aufnehmen

1. Tippe „Neue Stimme aufnehmen“, gib einen Namen ein und wähle die Sprache.
2. Such dir einen ruhigen Raum. Tippe „Aufnehmen“, erlaube das Mikrofon, sei eine Sekunde still und lies den angezeigten Text vor (oder sprich frei). Tippe „Fertig“. Je Aufnahme 10 bis 30 Sekunden.
3. Hör die Aufnahme an; der Knopf wird dabei zu „Stopp“ und hält die Wiedergabe an. Passt sie nicht, verwirf sie und nimm neu auf. Bis zu drei Aufnahmen sind möglich, eine reicht.
4. Gib an, wessen Stimme es ist, bestätige die Zustimmung und tippe „Stimme speichern“.

Nimm nur deine eigene Stimme auf oder die einer Person, die zugestimmt hat. Die Aufnahmen bleiben auf dem Handy. Wird später über einen Online-Dienst mit dieser Stimme gesprochen, gehen sie bei jeder Anfrage mit. Es passen bis zu fünf Stimmen hinein. Sie sind nicht Teil der Sicherungen.

## Woran du erkennst, dass es geklappt hat

- Du hörst den Testsatz mit der gewählten Stimme und dem gewählten Tempo.
- Eine neue Stimme steht unter „Meine Stimmen“, und „Anhören“ spielt ihre Aufnahme ab („Stopp“ hält an).

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „braucht das Netz“ | gewählte Stimme ist eine Netzstimme und „Online erlauben“ ist aus | Stimme mit „auf diesem Gerät“ wählen |
| „keine Offline-Stimme“ | für die Sprache ist keine Stimme installiert | Stimmpaket in Android laden |
| „Kein Zugriff aufs Mikrofon“ | Erlaubnis abgelehnt | in den Website-Einstellungen des Browsers das Mikrofon erlauben |
| „Zu kurz“ | Aufnahme unter 10 Sekunden | länger sprechen |
| „Störgeräusche“ oder „Sehr leise“ | lauter Raum oder zu weit weg | ruhiger Raum, näher ans Mikrofon; notfalls den Rauschfilter einschalten |
| Nichts zu hören | Medienlautstärke aus | Lautstärke prüfen |

Netzstimmen des Browsers schicken den Text an ihren Anbieter. Ohne „Online erlauben“ verwendet die Heinz UI sie nicht.

## Auch gesucht als

Sprachausgabe, Stimme aufnehmen, Stimme klonen, Vorlesestimme, TTS, Stimme ändern, Sprechtempo

## Typische Fragen

- Wie ändere ich die Stimme?
- Kann ich offline vorlesen lassen?
- Wie stelle ich das Sprechtempo ein?
- Kann ich meine eigene Stimme aufnehmen?

## Siehe auch

A3, C18

## Stand und Status

Status `beta`. Die Auswahl und Ausgabe der Browser-Stimmen hat der Entwickler am 26.12.2026 am Handy bestätigt. Auch das Aufnehmen hat er am 26.12.2026 am Handy bestätigt. Das Anhalten der Wiedergabe ist nur simuliert getestet.
