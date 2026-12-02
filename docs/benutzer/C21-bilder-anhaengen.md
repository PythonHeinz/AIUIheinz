---
id: C21
typ: aufgabe
titel_de: Bilder anhängen und auswerten lassen
titel_en: Attach and analyse images
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Heinz Chat › Eingabefeld › Plus
voraussetzungen: [C1, C7]
tags: [bilder, heinz-chat, dashboard]
---

# Bilder anhängen und auswerten lassen

## Ziel

Du hast dem Modell ein Foto gezeigt und eine Antwort dazu bekommen.

## Wozu / wann

Wenn du etwas fragen willst, das auf einem Foto zu sehen ist (Text abfotografieren, ein Gerät erkennen lassen).

## Voraussetzungen

- Ein Modell, das Bilder lesen kann (zum Beispiel Gemma über LiteRT-LM oder ein bildfähiges Ollama-Modell), oder ein „Bild lesen“-Platz in der Konfiguration (Schritt 6).

## Schritte

1. Tippe links neben dem Eingabefeld auf das **Plus**. Du siehst: ein Menü mit „Kamera“, „Galerie“, „Bild erzeugen“ und „Bildeinstellungen“. Für ein vorhandenes Foto sind „Kamera“ und „Galerie“ gemeint (die beiden anderen Einträge gehören zu C26). Das Plus gibt es im Heinz Chat und im Dashboard; es hieß früher Büroklammer.
2. Wähle ein Foto. Du siehst: eine Vorschau über dem Eingabefeld; das Entfernen-Symbol löscht sie wieder.
3. Schreibe deine Frage zum Foto und sende. Du siehst: die Antwort des Modells auf das Bild.
4. Hat das Modell keine Bildfähigkeit, kommt der Hinweis „kann keine Bilder lesen“ (ohne „Bild lesen“-Platz, Schritt 6).
5. In der Modellliste des Dashboards zeigt ein Symbol rechts jeder Zeile, ob das Modell Bilder liest: blau = ja, durchgestrichen = nein, gestrichelt = unbekannt.
6. **Chatmodell ohne Bildfähigkeit trotzdem nutzen:** Öffne im Dashboard `Konfigurationen` und wähle bei „Bild lesen (wenn das Chatmodell es nicht kann)“ ein Modell, das Bilder liest; optional ein „Ersatzmodell“. Speichere die Konfiguration (C3) und weise sie dem Heinz Chat zu (C4). Du siehst: bei Bildfragen die Zeile „Bild gelesen von …“; das Chatmodell antwortet aus der Beschreibung. Ein Tipp auf das Bild in der Nachricht zeigt den gelesenen Text. Eine zweite Frage zum selben Bild liest es nicht noch einmal.
7. Die Einstellungen zu Bildern findest du im Dashboard unter `Bilder` (Seitenleiste); der Eintrag „Bildeinstellungen“ im Plus-Menü führt dorthin.

## Woran du erkennst, dass es geklappt hat

Eine Antwort bezieht sich sichtbar auf den Bildinhalt. Nach dem Neuladen der Unterhaltung ist das Bild wieder da.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| Hinweis „Das Bild verlässt das Gerät“ | Online-Engine gewählt | Bestätigen oder ein lokales Modell wählen (A3); „nicht mehr fragen“ ist möglich |
| Antwort geht am Bild vorbei | Modell zu klein oder nicht bildfähig | Bildfähiges Modell wählen (Symbol in der Modellliste) oder „Bild lesen“-Platz setzen |
| Speicher wird voll | Fotos liegen im Medienspeicher | `App › Info, Sicherung, Update`: „Unbenutzte Bilder entfernen“ (C22) |
| Standort im Foto | Fotos werden vor dem Senden verkleinert und ohne Ortsdaten gesendet | nichts zu tun |

## Auch gesucht als

Foto, Kamera, Galerie, Bild hochladen, Bild beschreiben, Vision

## Typische Fragen

- Wie hänge ich ein Foto an?
- Welche Modelle können Bilder lesen?
- Warum erkennt das Modell mein Bild nicht?
- Wie nutze ich die Kamera im Heinz Chat?

## Siehe auch

A3, C3, C4, C22, C26

## Stand und Status

Aus den Beschriftungen der App und den Handytest-Schritten geschrieben. Die zugrunde liegende Funktion ist am Handy bestätigt (Entwickler, 30.11. und 01.12.2026); der Text selbst wurde am Gerät noch nicht nachvollzogen (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
