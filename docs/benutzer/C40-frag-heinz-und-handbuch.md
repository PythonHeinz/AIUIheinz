---
id: C40
typ: aufgabe
titel_de: Hilfe in der App finden: fragen und das Handbuch lesen
titel_en: Ask Heinz and the manual: find help in the app
stand: 2026-12-03 (Version 1.0)
status: beta
pfad: Hub › Einrichten › Frag Heinz
voraussetzungen: [A5]
tags: [werkzeug:hilfe, hilfe, handbuch, suche, frage]
---

# Hilfe in der App finden: fragen und das Handbuch lesen

## Ziel

Du hast zu deiner Frage das passende Handbuchkapitel gefunden und gelesen.

## Wozu / wann

Wenn du nicht weißt, wo etwas steht. Du fragst in eigenen Worten, die App zeigt Kapitel dazu. Die Suche läuft auf dem Gerät und braucht kein Modell.

## Voraussetzungen

- Keine. Das Handbuch liegt bisher nur auf Deutsch vor.

## Schritte

1. Öffne `Hub › Einrichten › Frag Heinz`. Du siehst: ein Eingabefeld und Beispielfragen zum Antippen.
2. Schreibe deine Frage, zum Beispiel „Wie hänge ich ein Foto an?“, und tippe auf „Suchen“. Du siehst: Kapitelkarten mit Nummer, Titel, Pfad und Auszug. Die beste Karte steht oben.
3. Tippe auf eine Karte. Du siehst: das Kapitel im Handbuch.
4. Findet die Suche nichts Passendes, tippe auf „Nicht gefunden?“ oder öffne „Handbuch öffnen“. Dort stehen alle Kapitel in Reihenfolge. „Weiter“ am Ende führt zum nächsten Kapitel.
5. Optional: Schalte „Suche nach Bedeutung“ ein, wenn Treffer auch bei anderen Wörtern gefunden werden sollen. Der Index wird dann einmalig auf dem Gerät gebaut und braucht ein Einbettungsmodell (rund 274 MB bis 1,3 GB) und Speicher. Es geht nichts nach außen.
6. Optional: Mit „Antwort formulieren“ entsteht aus den gefundenen Abschnitten ein kurzer Text. Er kann Fehler enthalten; prüfe das Kapitel.
7. Im Handbuch kannst du Kapitel nach dem Lesen als geprüft markieren (Hinweise für den Entwickler). Aus einem Werkzeug öffnet der Hilfe-Knopf Frag Heinz mit dem Werkzeug als Bezug.

## Woran du erkennst, dass es geklappt hat

Du hast das richtige Kapitel offen und kannst die Schritte dort nachvollziehen.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „Dazu steht nichts im Handbuch.“ | Das Thema ist nicht beschrieben oder anders benannt | Andere Wörter versuchen oder „Nicht gefunden?“ antippen; die Frage wird als vermisst gemerkt |
| „Das Kapitel dazu ist noch nicht geschrieben“ | Das Kapitel steht noch aus | Siehe Aufgabenindex im Handbuch |
| „Das Handbuch konnte nicht geladen werden“ | Der Server liefert die Kapitel nicht | Server neu starten (B10) |
| „Kein Modell erreichbar“ bei „Antwort formulieren“ | Keine Engine läuft | Ollama oder LiteRT-LM starten (B10) |

## Auch gesucht als

Hilfe, Anleitung, Handbuch lesen, Suche, Frag Heinz, Assistent, Wo steht das, Dokumentation

## Typische Fragen

- Wo finde ich das Handbuch?
- Wie finde ich eine Anleitung?
- Brauche ich dafür ein Modell?
- Was macht „Suche nach Bedeutung“?
- Warum steht zu meiner Frage nichts im Handbuch?

## Siehe auch

A5, C27

## Stand und Status

Die Suche ist am Gerät bestätigt (Entwickler, 02.12.2026: findet sehr zuverlässig). „Suche nach Bedeutung“ und „Antwort formulieren“ sind nur simuliert getestet. Zu prüfen: Beschriftungen und der Ort des Hilfe-Knopfs in den Werkzeugen.
