---
id: C27
typ: aufgabe
titel_de: Wissen aus dem Gerät nutzen (Schalter „Wissen“)
titel_en: Use knowledge from the device
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Heinz Chat › Eingabefeld › Wissen
voraussetzungen: [C1, A3]
tags: [wissen, heinz-chat, dashboard]
---

# Wissen aus dem Gerät nutzen (Schalter „Wissen“)

## Ziel

Das Modell antwortet mit Auszügen aus lokalem Wissen (zum Beispiel einer Wikipedia-Kopie auf dem Gerät) und nennt die Quellen.

## Wozu / wann

Wenn ein kleines Modell Fakten nachschlagen soll, statt sie zu erfinden (A7).

## Voraussetzungen

- Eine lokale Engine (nur diese nutzen Wissen; die Auszüge bleiben auf dem Gerät).
- Mindestens eine bereite Wissensquelle (zum Beispiel WikiHeinz mit Wikipedia; Einrichtung: siehe das Werkzeug WikiHeinz).

## Schritte

1. Tippe über dem Eingabefeld auf „Wissen“. Du siehst: den Schalter mit „an“ oder „aus“; Standard ist aus. Das gilt im Heinz Chat und im Dashboard.
2. Schalte auf „an“. Mit „Quellen und Suchbegriffe“ wählst du die Quelle („Alle verfügbaren Quellen“ oder eine) und die **Suchbegriffe**: „App“ ist schnell; bei „Modell“ macht das Modell erst Artikeltitel aus deiner Frage (besser bei Fremdsprachen, ein Modellaufruf mehr).
3. Stelle deine Frage. Du siehst: Statusmeldungen wie „Suche im Wissen …“ und „Lese die Auszüge …“, dann die Antwort mit Quellenchips unter der Antwort.
4. Mit „aus“ antwortet das Modell wieder allein.
5. Die Voreinstellung kann eine Konfiguration mitbringen (Dashboard, Konfigurationen). Der Schalter am Eingabefeld hat Vorrang.

## Woran du erkennst, dass es geklappt hat

Unter der Antwort stehen Quellenchips; die Antwort stützt sich sichtbar auf die Auszüge.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Wissen wird nur mit Engines auf diesem Gerät genutzt“ | Online-Engine gewählt | lokale Engine wählen (C8) |
| „Die Wissenssuche ist fehlgeschlagen; ich antworte ohne sie.“ | Quelle nicht bereit | Quelle im Werkzeug WikiHeinz einrichten |
| Antwort passt nicht zur Quelle | kleines Modell, ungenaue Suchbegriffe | Suchbegriffe „Modell“ probieren, Frage genauer stellen (A7) |

## Auch gesucht als

Wissensquelle, Nachschlagen, Quellen nutzen, Wikipedia im Heinz Chat, Wissen an, im Wiki nachschlagen, Modell soll im Wiki nachschauen, Wissensquelle

## Typische Fragen

- Wie schalte ich „Wissen“ ein?
- Woher kommen die Quellen in der Antwort?
- Warum zeigt „Wissen“ keine Treffer?
- Gilt der Schalter „Wissen“ auch im Dashboard?

## Siehe auch

A3, A7, C8

## Stand und Status

Aus den Beschriftungen der App und den Handytest-Schritten geschrieben. Die zugrunde liegende Funktion ist am Handy bestätigt (Entwickler, 30.11. und 01.12.2026); der Text selbst wurde am Gerät noch nicht nachvollzogen (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
