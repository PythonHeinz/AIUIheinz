---
id: C33
typ: aufgabe
titel_de: WikiHeinz: Fragen stellen und Antworten mit Quellen
titel_en: WikiHeinz: ask questions and get answers with sources
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › WikiHeinz › Fragen
voraussetzungen: [C19, C1]
tags: [werkzeug:wikiheinz, fragen, quellen]
---

# WikiHeinz: Fragen stellen und Antworten mit Quellen

## Ziel

Das Modell beantwortet deine Frage ausschließlich aus Auszügen deiner Quellen und zeigt, welche Auszüge es benutzt hat.

## Wozu / wann

Wenn du Fakten nachschlagen willst, ohne dass das Modell sie erfindet (A7). Findet sich nichts, sagt WikiHeinz „nicht gefunden“, statt zu raten.

## Voraussetzungen

- Eine Quelle in WikiHeinz (C19) oder eigene Seiten (C34).
- Eine laufende lokale Engine mit Modell. Vorgabe ist Qwen 2.5 3B; die Liste kommt von der Engine.

## Schritte

1. Öffne `WikiHeinz › Fragen` und schreibe die Frage in eigenen Worten („Wer war Sokrates?“).
2. Optional öffnest du „Parameter“: „Konfiguration“ (im Dashboard gespeichert; Modell, Engine, Ton und Laufzeit werden übernommen), „Engine“, „Modell“, „Temperatur“, „Antwortgrenze (Token)“ und „Suchen in“ (alle Quellen oder eine).
3. Tippe auf „Fragen“. Du siehst nacheinander: „Das Modell nennt Suchbegriffe …“, „Suche im Wiki …“, „Lese die Artikel …“, „Das Modell schreibt die Antwort …“. Mit „Anhalten“ brichst du ab.
4. Die Antwort steht mit Quellenverweisen; darunter „Verwendete Auszüge“ mit Nummern, Artikeltitel, Link und Lizenz. Eine Zeile nennt Engine, Modell und die Suchbegriffe („vom Modell“ oder „vom Programm (Rückfall)“).
5. Das Modell macht aus der Frage nur Suchbegriffe; Suchen und Auswählen erledigt die App. Steht die Antwort nicht in den Auszügen, erscheint „In deinen Quellen nicht gefunden“.
6. Mit einer Online-Engine fragt WikiHeinz vorher „Frage und Auszüge an <Anbieter> senden?“. Ohne „Online erlauben“ wird nichts gesendet (A3).

## Woran du erkennst, dass es geklappt hat

Die Antwort trägt Auszugsnummern, und die Auszüge darunter belegen sie. Trägt sie keine Nummern, steht ein Warnhinweis.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Die Engine ist nicht erreichbar“ | Ollama oder LiteRT-LM läuft nicht | Engine starten (B12) |
| „Modell oder Adresse nicht gefunden“ | Modell nicht installiert | Modell wählen oder laden (C8) |
| „Nicht gefunden“, obwohl das Thema existiert | Suchbegriffe passen nicht | Frage umformulieren, Dashboard-Konfiguration mit anderem Modell nutzen |
| „Diese Engine ist online und Online erlauben ist aus“ | Freigabe fehlt | lokale Engine wählen oder C9 |

## Auch gesucht als

Frage an Wikipedia, Antwort mit Quelle, Fakten prüfen, Nachschlagen mit KI

## Typische Fragen

- Wie stelle ich WikiHeinz eine Frage?
- Woran erkenne ich die Quelle einer Antwort?
- Warum steht in der Antwort, dass nichts gefunden wurde?
- Welches Modell beantwortet die Fragen?

## Siehe auch

C19, C27, C34, C1, A7

## Stand und Status

Aus den Beschriftungen und dem Code der App geschrieben. Das Werkzeug selbst ist am Handy bestätigt (Entwickler, 26.11. bis 01.12.2026); dieser Text wurde am Gerät noch nicht Schritt für Schritt nachvollzogen (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
