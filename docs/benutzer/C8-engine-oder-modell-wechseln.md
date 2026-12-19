---
id: C8
typ: aufgabe
titel_de: Engine oder Modell wechseln
titel_en: Switch engine or model
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Dashboard › Menü › Modell & Person
voraussetzungen: [C7]
tags: [werkzeug:dashboard, dashboard, engine, modell]
---

# Engine oder Modell wechseln

## Ziel

Du nutzt eine andere Engine oder ein anderes Modell.

## Wozu / wann

Wenn ein Modell zu langsam ist, nicht antwortet oder du Modelle vergleichen willst.

## Voraussetzungen

- Das gewünschte Modell ist in der Engine installiert (B5, B6).

## Schritte

1. Tippe oben im Dashboard auf den Modellchip („Tippen, um ein Modell zu wählen“). Du siehst: das Modellblatt mit der Modellliste. Oben stehen Suche („Modelle filtern“), zuletzt benutzte und Favoriten; die übrigen Modelle sind unter „Weitere Modelle“ eingeklappt.
2. Tippe ein Modell an. Du siehst: der Ring wird orange (das Modell lädt), dann blau; bei Bereitschaft meldet die App „Modell bereit“.
3. Engine wechseln: Öffne `Verbindung & Datenschutz › Engine` (linke Seitenleiste) und wähle die Engine. Zur Wahl stehen Ollama, LiteRT-LM und, mit „Online erlauben“, die Online-Engines.
4. Gibt es keine Modelle, steht „Keine Modelle gefunden. Modellnamen unten eintippen.“ Tippe den Namen von Hand ein.
5. Der Chat wechselt dabei nicht mit: Er bleibt bei seiner zugewiesenen Konfiguration (A6).

## Woran du erkennst, dass es geklappt hat

Der Chip zeigt Engine und Modell, der Statusring ist blau, und die nächste Antwort kommt vom neuen Modell.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Modellliste nicht ladbar“ / „Verbindung … fehlgeschlagen“ | die Engine läuft nicht oder die Adresse stimmt nicht | Engine starten (B10) |
| Eintrag gesperrt, „braucht Online erlauben“ | Online-Engine bei ausgeschaltetem Haken | „Online erlauben“ einschalten (A3) oder lokales Modell wählen |
| „Diese Engine braucht einen API-Schlüssel“ | Schlüssel fehlt | Schlüssel im Menü bei der Engine eintragen |
| „Modell nicht installiert?“ | Modell fehlt | Modell laden: `Hub › Chat › Modelle` (Weg zu prüfen) › „Verwalten (Ollama)“, Name eintragen, „Laden“ (braucht „Online erlauben“, A3); oder in Termux `ollama pull <Name>` (B5) |

## Auch gesucht als

Anderes Modell, Ollama oder LiteRT-LM, Engine umstellen, Modell tauschen

## Typische Fragen

- Wie wechsle ich von Ollama zu LiteRT-LM?
- Wie wechsle ich das Modell?
- Warum fehlt mein Modell in der Liste?
- Wird beim Wechsel das alte Modell entladen?

## Siehe auch

A2, A7, C7, B5

## Stand und Status

Aus dem Code und den Beschriftungen der App vom 01.12.2026 geschrieben, am Gerät nicht mit diesem Text durchgespielt (Status `beta`). Stellen mit „zu prüfen“ sind Bedienwege, die der Code nicht eindeutig zeigt.
