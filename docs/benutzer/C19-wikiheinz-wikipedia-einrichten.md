---
id: C19
typ: aufgabe
titel_de: WikiHeinz: Wikipedia einrichten und stöbern
titel_en: WikiHeinz: set up Wikipedia and browse
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › WikiHeinz › Quellen
voraussetzungen: [A3]
tags: [werkzeug:wikiheinz, wikipedia, offline]
---

# WikiHeinz: Wikipedia einrichten und stöbern

## Ziel

Eine Wikipedia liegt auf dem Gerät und du schlägst Artikel offline nach. Auf Wunsch zeigt WikiHeinz auch ganze Artikel samt Infobox.

## Wozu / wann

Wenn du Nachschlagen ohne Internet und ohne Abo willst und eine Quelle für die KI-Antworten brauchst (C33, C27).

## Voraussetzungen

- Heinz UI läuft über `server.py` (Start mit `bash start.sh`).
- **Einmalig vorbereiten** (Handy oder PC): Aus einer Kiwix-ZIM (zum Beispiel `wikipedia_de_all_mini`, Download bei Kiwix) macht das Skript `zim_zu_woerterbuch.py` eine Datei `wikipedia-de.jsonl.gz` mit den Einleitungen. In Termux: `pip install zstandard`, dann `python tools/docheinz/skripte/zim_zu_woerterbuch.py <ZIM-Datei> wikipedia-de.jsonl.gz --lang de` (zum Probieren zuerst `--limit 100000`). Der Lauf dauerte am Handy etwa 1,5 Stunden; die Datei ist rund 360 MB groß. Das ist eine Entwickler-Aufgabe; ein einfacherer Weg folgt mit Teil B.
- Optional für **ganze Artikel**: die ZIM-Datei selbst in den Ordner `data/wiki/` legen (oder den Server mit `--zim <Datei>` starten) und den Server neu starten. Dafür braucht Termux das Paket `zstandard`.

## Schritte

1. Öffne `Hub › Werkzeuge › WikiHeinz › Quellen`. Du siehst: die Liste der Quellen (anfangs leer), „Ganze Artikel (ZIM-Datei)“ und „Wikipedia-Datei importieren“.
2. Tippe auf „Datei wählen“ und wähle `wikipedia-de.jsonl.gz`. Du siehst: „… Einträge gelesen …“ mit Balken. Mit „Anhalten“ stoppst du; dieselbe Datei wählen setzt fort. Am Ende: „Import fertig: n Einträge.“
3. Die Quelle erscheint mit Einträgen, Stand, Lizenz („CC BY-SA“) und „nur lesen“. Mit „Quelle löschen“ (zweimal tippen) gibst du den Platz wieder frei.
4. Prüfe unter „Ganze Artikel (ZIM-Datei)“: „Verfügbar: <Datei>, n Einträge“ heißt, ganze Artikel sind da. Fehlt die ZIM, bleiben die gespeicherten Einleitungen.
5. Stöbern: Reiter „Stöbern“, Suchfeld „Titel suchen …“. Du siehst: Treffer (auch „im Text“); Weiterleitungen sind vermerkt. Tippe einen Treffer an: Artikelansicht mit Quelle, Stand und Lizenz sowie „Artikel in der Wikipedia öffnen“ (ein Link nach außen). Mit ZIM erscheint der ganze Artikel samt Infobox („Ganzer Artikel aus <Datei>“).

## Woran du erkennst, dass es geklappt hat

Die Suche liefert Artikel, die Artikelansicht nennt Quelle und Lizenz. Nichts davon brauchte Internet.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Diese Quelle ist schon importiert“ | Doppelter Import | erst „Quelle löschen“ |
| „Das sieht nicht nach einer Auszugsdatei aus“ | Falsche Datei | die vom Skript erzeugte `wikipedia-de.jsonl.gz` wählen |
| „Die ZIM-Datei braucht das Paket zstandard“ | Paket fehlt in Termux | `pip install zstandard`, Server neu starten |
| „Der Server hat nicht geantwortet“ | Seite nicht über `server.py` ausgeliefert | mit `bash start.sh` starten (B4) |
| Speicher knapp | Wikipedia ist groß | Angabe unter „Quellen“ prüfen; Speicherschutz „Vor automatischem Aufräumen geschützt“ sollte stehen |

## Auch gesucht als

Wikipedia offline, Nachschlagewerk, ZIM, Quelle, Artikel suchen, stöbern

## Typische Fragen

- Wie bekomme ich die Wikipedia aufs Handy?
- Wie suche ich einen Artikel in WikiHeinz?
- Was ist eine Quelle in WikiHeinz?
- Wie viel Speicher braucht die Wikipedia?

## Siehe auch

C33, C27, C29, C22, B4

## Stand und Status

Aus den Beschriftungen und dem Code der App geschrieben. Das Werkzeug selbst ist am Handy bestätigt (Entwickler, 26.11. bis 01.12.2026); dieser Text wurde am Gerät noch nicht Schritt für Schritt nachvollzogen (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
