---
id: C36
typ: aufgabe
titel_de: heinzPAD: Tasten mit eigenen Klängen, Aufnahmen und KI-Klängen belegen
titel_en: heinzPAD: fill pads with your own sounds, recordings and AI sounds
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › heinzPAD
voraussetzungen: [A3]
tags: [werkzeug:heinzpad, klang, pad, lyria]
---

# heinzPAD: Tasten mit eigenen Klängen, Aufnahmen und KI-Klängen belegen

## Ziel

Du belegst Tasten mit Klängen und spielst sie auf dem Handy: einmal, solange du hältst, als Schleife oder als Ein/Aus-Taste. Du speicherst die Belegung als Set und gibst sie weiter.

## Wozu / wann

Für Geräusche, kurze Musikschnipsel, Rhythmen oder einen Klangteppich, den du von Hand abrufst. Alles bleibt auf dem Gerät. Nur die Funktion „KI-Klang“ sendet eine Anfrage, und nur wenn du „Online erlauben“ eingeschaltet hast.

## Voraussetzungen

- Für eigene Dateien und Aufnahmen: keine.
- Für KI-Klänge: „Online erlauben“ ist an und ein Google-Schlüssel ist gespeichert (Einstellungen → Schlüssel). Ein Klang kostet etwa 0,04 bis 0,08 US-Dollar je Anfrage; der Preis steht vor dem Erzeugen auf dem Knopf.

## Schritte

1. Öffne `Hub › Werkzeuge › heinzPAD`. Du siehst 16 Tasten (eine Bank), vier Bänke A bis D und unten „Alles stoppen“ sowie „Spielen / Bearbeiten“.
2. Tippe eine leere Taste. Der Editor öffnet sich.
3. Wähle die Quelle:
   - „Datei …“: wähle eine Audiodatei (bis 180 Sekunden).
   - „Aufnehmen“: erlaube das Mikrofon, sprich oder spiele, tippe „Stopp“ (höchstens 30 Sekunden).
   - „KI-Klang (online)“: Modell wählen, den Klang beschreiben, „Ohne Gesang“ nach Wunsch, dann „Erzeugen“.
4. Stelle ein: „Wiedergabe“ (Einmal, Halten, Schleife, Ein/Aus), „Zuschnitt“ (Start und Ende), Lautstärke, Tonhöhe in Halbtönen, Ein- und Ausblenden. „Anhören“ spielt die Taste mit diesen Werten.
5. Tippe „Fertig“. Der Name und die Farbe stehen auf der Taste; KI-Klänge tragen das Zeichen „KI“.
6. Im Modus „Spielen“ tippst du die Tasten. Eine Schleife läuft, bis du die Taste erneut tippst. „Alles stoppen“ beendet jeden Klang sofort.
7. Unter „Set“ stellst du BPM ein und schaltest „Auf Takt einrasten“ an, damit neue Klänge auf dem nächsten Schlag starten. Hier legst du auch neue Sets an, kopierst, löschst, exportierst und importierst sie.

## Woran du erkennst, dass es geklappt hat

- Die Taste leuchtet, solange ihr Klang läuft.
- Nach dem Neuladen der Seite sind Namen, Einstellungen und Klänge noch da.
- Ein KI-Klang trägt unter „Klang“ den Vermerk „KI-erzeugt · Modellname“.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| Kein Ton beim ersten Tippen | Das Gerät weckt den Ton erst bei einer Berührung | Taste ein zweites Mal tippen |
| „Online ist aus“ | „Online erlauben“ ist aus | Auf der Startseite einschalten |
| „Kein Google-Schlüssel gespeichert“ | Schlüssel fehlt | Unter Einstellungen → Schlüssel eintragen |
| „Das Modell hat kein Audio geliefert“ | Beschreibung wurde abgelehnt oder war unklar | Anders beschreiben |
| „Aufnahme fehlgeschlagen“ | Mikrofon nicht erlaubt | Mikrofon für diese Seite erlauben und erneut aufnehmen |
| „Diese Datei ist … lang“ | Die Datei ist länger als 180 Sekunden | Vorher zuschneiden |
| Hinweis „Speicher nicht verfügbar“ | Der Browser sperrt die Ablage | Sets halten nur bis zum Schließen; Set exportieren |

## Siehe auch

A3

## Stand und Status

Nur simuliert getestet, nicht am Gerät (Status `beta`). Ungeprüft am Pixel 9 Pro: wie klingen Wiedergabe und Schleifen, funktioniert die Aufnahme, was liefert Lyria und was kostet es wirklich (Handytest HP1 in docs/HANDYTEST.md). Der Ton läuft bewusst im Hintergrund und bei gesperrtem Bildschirm weiter; „Alles stoppen“ beendet ihn.
