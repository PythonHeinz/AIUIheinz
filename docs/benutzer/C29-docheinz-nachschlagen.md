---
id: C29
typ: aufgabe
titel_de: docHeinz: Wörter nachschlagen (Wörterbuch, WikiHeinz, Wikipedia)
titel_en: docHeinz: look up words
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › docHeinz › Wörterbücher
voraussetzungen: [C18]
tags: [werkzeug:docheinz, woerterbuch, nachschlagen]
---

# docHeinz: Wörter nachschlagen (Wörterbuch, WikiHeinz, Wikipedia)

## Ziel

Du markierst ein Wort im Buch und siehst die Erklärung offline, ohne dass etwas das Gerät verlässt.

## Wozu / wann

Wenn du beim Lesen Fremdwörter, Begriffe oder Namen nachschlagen willst.

## Voraussetzungen

- Ein Buch in docHeinz (C18).
- Mindestens eine Quelle: ein **Wörterbuch** (Datei, siehe unten) oder **WikiHeinz mit importierter Wikipedia** (C19).

## Schritte

1. Wörterbuch hinzufügen: Reiter „Wörterbücher“ › „Wörterbuch-Datei hinzufügen“. Erlaubt sind Text mit Tabulator oder Semikolon (Wort, Erklärung), JSON oder JSONL, etwa ein Wiktionary-Auszug von kaikki.org (auch als .gz; nur deutsche und englische Einträge bleiben). Du siehst: „… Einträge hinzugefügt.“ Mit „Umbenennen“ gibst du dem Wörterbuch einen Namen, mit „Löschen“ entfernst du es.
2. Öffne ein Buch, markiere ein Wort und tippe auf „Wörterbuch“. Du siehst: ein Blatt „Wörterbuch: <Wort>“ mit dem Eintrag. Findet sich das Wort nicht, versucht docHeinz die Grundform („… ist eine Form von …“).
3. Ist in WikiHeinz eine Wissensquelle bereit (C19), zeigt das Blatt zusätzlich den Block „WikiHeinz (offline)“ mit Treffern; dazu steht die Suchzeit. Ohne bereite Quelle fehlt der Block.
4. Optional online: `Menü › KI & Wissen` hat den Schalter „In Wikipedia nachschlagen (online)“. Er braucht zuerst „Online erlauben“ (Heinz Dashboard, Verbindung & Datenschutz). Es geht nur das markierte Wort nach außen; Treffer werden auf dem Gerät gemerkt.

## Woran du erkennst, dass es geklappt hat

Das Blatt zeigt einen Eintrag oder Treffer aus WikiHeinz. Die Meldung „Kein Eintrag gefunden, auch nicht zur Grundform“ heißt nur, dass keine Quelle das Wort kennt.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Noch kein Wörterbuch“ | Keine Datei importiert | Wörterbuch-Datei hinzufügen |
| „… nicht als Wörterbuch lesbar“ | Falsches Dateiformat | erwartet wird Wort und Erklärung je Zeile |
| Der Online-Schalter hilft nicht | „Online erlauben“ ist aus | im Dashboard einschalten (A3) |
| „WikiHeinz hat schon eine Wikipedia. Dort importieren, nicht hier.“ | Die Wikipedia gehört jetzt WikiHeinz | Datei in WikiHeinz › Quellen importieren (C19) |

## Auch gesucht als

Wort nachschlagen, Wörterbuch, Lexikon, Bedeutung, Definition, Wikipedia

## Typische Fragen

- Wie schlage ich ein Wort nach?
- Wie installiere ich ein Wörterbuch?
- Wie springe ich vom Buch zu WikiHeinz?
- Funktioniert das Nachschlagen offline?

## Siehe auch

C19, C18, A3

## Stand und Status

Aus den Beschriftungen und dem Code der App geschrieben. Das Werkzeug selbst ist am Handy bestätigt (Entwickler, 26.11. bis 01.12.2026); dieser Text wurde am Gerät noch nicht Schritt für Schritt nachvollzogen (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
