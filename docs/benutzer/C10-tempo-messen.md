---
id: C10
typ: aufgabe
titel_de: Tempo messen (Tempo-Test)
titel_en: Measure speed
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Dashboard › Leistung › Tempo-Test
voraussetzungen: [C8]
tags: [werkzeug:dashboard, tempo, threads, leistung]
---

# Tempo messen (Tempo-Test)

## Ziel

Du kennst die beste Thread-Zahl für dein Modell und hast sie gespeichert.

## Wozu / wann

Wenn ein Modell langsam wirkt oder du ein neues Modell einrichtest. Am Pixel 9 Pro waren 2 Threads meist am schnellsten.

## Voraussetzungen

- Engine Ollama (der Tempo-Test geht nur mit Ollama), ein Modell ist gewählt.
- Termux im Vordergrund oder bewusst im Hintergrund (das ändert die Werte).

## Schritte

1. Öffne `Leistung › Tempo-Test` („Beste Thread-Zahl finden“). Du siehst: Optionen zu Prompt, Termux und Entladen.
2. Wähle den Prompt („Kurzer Prompt (~20 Token)“ oder „Langer Prompt (~300 Token)“) und die Thread-Werte, die du vergleichen willst (mindestens einen).
3. Wähle, ob Termux gerade „im Hintergrund“ oder „sichtbar (Splitscreen)“ läuft. Das wird nur zur Einordnung vermerkt. Mit „Modell vorher entladen“ misst du die echte Ladezeit.
4. Tippe „Test starten“. Du siehst: für jede Thread-Zahl „Threads {n}, Lauf {r}/2 …“. Lauf 1 ist nach Entladen oder Änderung, Lauf 2 warm. Mit „Stopp“ brichst du ab.
5. Am Ende steht „Fertig.“ mit einer Tabelle und „Beste: {n} Threads ({v} Token/s)“.
6. Tippe „{n} Threads für dieses Modell übernehmen“. Du siehst: „Gespeichert: {n} Threads für {Modell}.“ Der Wert gilt für dieses Modell und jede Person, auch für Nativ.
7. „Ergebnis kopieren“ legt die Messung in die Zwischenablage.

## Woran du erkennst, dass es geklappt hat

Die gespeicherte Thread-Zahl steht im Menü bei „Threads · dieses Modell“, und Antworten kommen mit besserer Token-Rate.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Der Tempo-Test geht nur mit Ollama.“ | andere Engine gewählt | Ollama wählen (C8) |
| „Mindestens einen Thread-Wert wählen.“ | keine Zahl angehakt | Werte wählen |
| „Warte, bis die Antwort fertig ist.“ | eine Antwort läuft noch | abwarten |
| Werte schwanken stark | Termux im Hintergrund, anderes Modell geladen | Termux sichtbar lassen, Test wiederholen |

## Auch gesucht als

Geschwindigkeit, Token pro Sekunde, Messung, langsam, Benchmark

## Typische Fragen

- Wie schnell ist mein Modell?
- Wie messe ich die Geschwindigkeit?
- Warum antwortet das Modell so langsam?
- Was bedeuten Token pro Sekunde?

## Siehe auch

A7, C7, B12

## Stand und Status

Aus dem Code und den Beschriftungen der App vom 01.12.2026 geschrieben, am Gerät nicht mit diesem Text durchgespielt (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
