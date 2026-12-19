---
id: C11
typ: aufgabe
titel_de: Testreihen
titel_en: Test series
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Dashboard › Leistung › Testreihe
voraussetzungen: [C8, C10]
tags: [werkzeug:dashboard, testreihe, vergleich, export]
---

# Testreihen

## Ziel

Du hast einen Prompt mit vielen Einstellungen durchlaufen lassen und die Ergebnisse exportiert.

## Wozu / wann

Zum Vergleichen von Einstellungen (zum Beispiel Temperatur, Threads) an festen Fragen, etwa um eine Konfiguration zu begründen.

## Voraussetzungen

- Ein Modell ist gewählt (C8). Bei Online-Engines: „Online erlauben“ an (C9).

## Schritte

1. Öffne `Leistung › Testreihe` („Viele Einstellungen durchlaufen, Export für einen Agenten“). Du siehst: Eingabefelder für Prompt und Werte.
2. Schreibe die Prompts, einen pro Zeile. Optional hängst du Prüfungen mit `=>` an, getrennt durch `|` (zum Beispiel `contains:Text`, `not:Text`, `number:16`, `regex:Muster`, `json`, `min:20`, `max:200`, `stop`). Kein Systemprompt, kein Gesprächsverlauf; ein leeres Feld lässt den Reglerwert stehen.
3. Trage bei „Werte zum Ausprobieren“ die Werte je Einstellung ein (mit Komma getrennt), dazu „Threads“, „Wiederholungen“ und „Max. Antwort-Token“. Mit dem Haken „Antworttexte im Export“ kommen die Antworten in die Datei.
4. Die Zeile „Läufe: {n} (Grenze {max})“ zeigt, wie viele Läufe entstehen und wie lange es etwa dauert. Zu viele Läufe lehnt die App ab („Werte oder Wiederholungen streichen“).
5. Starte die Reihe (Beschriftung des Knopfs: zu prüfen). Du siehst: „Lauf {i} von {n} …“. Bei Online-Engines musst du vorher bestätigen („Bestätigen und starten“): Es gehen {n} Anfragen an den Dienst.
6. Am Ende steht „Fertig: {n} Läufe.“ und, falls Prüfungen angegeben waren, „Prüfungen: {p} von {n} Läufen bestanden.“
7. „Export kopieren“ (bei großen Reihen „Teil {i} von {n} kopieren“) legt die Ergebnisse in die Zwischenablage; füge sie in dein Auswertungswerkzeug ein.
8. Wurde die Reihe unterbrochen (App geschlossen oder Seite neu geladen), bietet die App „Fortsetzen ({n} offen)“ an.

## Woran du erkennst, dass es geklappt hat

„Fertig: {n} Läufe.“ und ein Export in der Zwischenablage.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Erst einen Prompt schreiben.“ / „Erst ein Modell wählen.“ | Pflichtfeld leer | ausfüllen |
| „… liegt außerhalb des erlaubten Bereichs“ | Wert außerhalb des Bereichs | Wert korrigieren |
| „Nach drei Fehlern in Folge gestoppt“ | Engine oder Modell antwortet nicht | Engine prüfen (B10), neu starten |
| „Online ist aus.“ | Online-Engine ohne Haken | C9 |

## Auch gesucht als

Vergleich, mehrere Modelle testen, Test, Auswertung, Serie, Messreihe

## Typische Fragen

- Wie vergleiche ich zwei Modelle?
- Wie starte ich eine Testreihe?
- Wo sehe ich die Ergebnisse einer Testreihe?
- Wie lange dauert eine Testreihe?

## Siehe auch

C10, C13, C7

## Stand und Status

Aus dem Code und den Beschriftungen der App vom 01.12.2026 geschrieben, am Gerät nicht mit diesem Text durchgespielt (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
