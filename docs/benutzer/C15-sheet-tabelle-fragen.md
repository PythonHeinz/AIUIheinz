---
id: C15
typ: aufgabe
titel_de: Sheet: Eine Tabelle führen und mit ihr sprechen
titel_en: Sheet: keep a table and talk to it
stand: 2026-12-03 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › Sheet
voraussetzungen: [A3, C1]
tags: [werkzeug:sheet, tabelle, bestand, csv]
---

# Sheet: Eine Tabelle führen und mit ihr sprechen

## Ziel

Du hast eine Tabelle in Sheet, stellst Fragen („Wie viele blaue Artikel gibt es?“) und bekommst gezählte Antworten.

## Wozu / wann

Wenn du eine Liste (zum Beispiel einen Bestand) auf dem Handy führst und sie in eigenen Worten abfragen oder ändern willst. Das Modell übersetzt deine Frage nur in einen Befehl. Zählen und Ändern macht das Programm; das Modell sieht deine Zeilen nie.

## Voraussetzungen

- Eine laufende Ollama-Engine mit einem Modell (B5). Sheet ruft Ollama noch direkt auf.
- Eine Tabelle als CSV-Datei oder aus einer Tabellenkalkulation kopiert.

## Schritte

1. Öffne `Hub › Werkzeuge › Sheet`. Du siehst: die Bereiche „Tabelle“ und „Fragen“ und oben den Server-Status.
2. Tippe auf „CSV laden“ und wähle deine Datei. Zum Ausprobieren nimmst du „Beispiel“. Alternativ klappst du „…oder eine Tabelle einfügen“ auf, fügst die kopierten Zellen ein und tippst auf „Eingefügte Tabelle verwenden“. Du siehst: die Tabelle und darunter „{n} Zeilen, {m} Spalten. In diesem Browser gespeichert.“
3. Wähle bei „Mengenspalte (Bestand pro Zeile)“ die Spalte mit den Stückzahlen. Ohne Auswahl zählt jede Zeile als 1.
4. Schreibe im Feld bei „Fragen“ deine Frage, zum Beispiel „Wie viele blaue Artikel gibt es?“, und bestätige mit der Eingabetaste. Du siehst: „übersetze…“, dann „Verstanden als:“ mit dem Befehl (Zählen, Auflisten, Summe, Entnehmen, Zurücklegen oder Setzen) und dem Filter.
5. Bei Fragen gibt die App das Ergebnis aus, bei Auflisten markiert sie die Zeilen in der Tabelle. Willst du den Befehl von Hand anpassen, öffne „Befehl (JSON, bearbeitbar)“ und tippe auf „Bearbeiteten Befehl ausführen“.
6. Bei Änderungen (zum Beispiel „Entnimm 3 blaue Artikel“) zeigt die App zuerst, was sich ändern würde. Tippe auf „Ausführen“ oder „Abbrechen“. Das Nachfragen kannst du mit dem Schalter „Vor Änderungen an der Tabelle nachfragen (empfohlen)“ abschalten.
7. Mit „Rückgängig“ nimmst du die letzte Änderung zurück (gilt nur bis zum Neuladen der Seite). Der „Änderungsverlauf“ listet alle Änderungen.
8. Mit „CSV“ lädst du die Tabelle herunter. Unter „Dateien auf diesem Handy“ kannst du eine Datei öffnen oder speichern und „Nach jeder Änderung in diese Datei speichern“ einschalten.

## Woran du erkennst, dass es geklappt hat

Die Antwort steht unter der Frage, die Zeilenzahl stimmt mit dem überein, was du in der Tabelle siehst, und eine Änderung steht danach im Änderungsverlauf.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| Ollama nicht erreichbar. Läuft der Server? | Ollama läuft nicht | Starte Ollama in Termux (B10) |
| Modell nicht installiert? Prüfe mit: ollama list | Das gewählte Modell ist nicht geladen | Anderes Modell wählen oder installieren (B5) |
| Das Modell hat keinen brauchbaren Befehl geliefert. | Die Frage war unklar oder das Modell zu klein | Frage kürzer und genauer stellen, anderes Modell versuchen (C13) |
| Unbekannte Spalte | Die Spalte heißt anders in der Tabelle | Spaltenname aus der Tabelle verwenden |
| Nur {x} vorhanden, gewünscht {y}. Nichts geändert. | Die Menge reicht nicht | Weniger entnehmen |

## Auch gesucht als

Tabelle, Bestand, Inventar, Liste, CSV, Excel, Rohstoffliste, Lager, Stückzahl

## Typische Fragen

- Wie lade ich eine Tabelle in Sheet?
- Wie frage ich nach der Menge einer Sorte?
- Wie buche ich Stückzahlen aus dem Bestand aus?
- Wie mache ich eine Änderung rückgängig?
- Wo wird meine Tabelle gespeichert?

## Siehe auch

A3, A7, C8, C13

## Stand und Status

Nur simuliert getestet, nicht am Gerät. Sheet läuft mit einem simulierten Modell; mit einem echten kleinen Modell auf einer Bestandsliste ist es noch nicht erprobt (STAND: „echtes 3B-Modell auf Rohstoffliste erproben“, Status der Kachel „Test“). Die Seite spricht Ollama direkt an und noch nicht über die gemeinsamen Anbieter. Zu prüfen: ob die Schrittfolge zur App passt.
