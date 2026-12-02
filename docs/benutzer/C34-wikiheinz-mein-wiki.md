---
id: C34
typ: aufgabe
titel_de: WikiHeinz: Das eigene Wiki „Mein Wiki“ führen
titel_en: WikiHeinz: keep your own wiki
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › WikiHeinz › Mein Wiki
voraussetzungen: [A3]
tags: [werkzeug:wikiheinz, mein-wiki, notizen]
---

# WikiHeinz: Das eigene Wiki „Mein Wiki“ führen

## Ziel

Du schreibst eigene Seiten, verlinkst sie untereinander, übernimmst Merkzettel aus docHeinz und sicherst alles als Datei.

## Wozu / wann

Wenn du eigenes Wissen (Rezepte, Anleitungen, Notizen) offline sammeln und der KI als Quelle geben willst (C27, C33).

## Voraussetzungen

- WikiHeinz geöffnet. Eine importierte Wikipedia ist nicht nötig.

## Schritte

1. Öffne `WikiHeinz › Mein Wiki` und tippe auf „Neue Seite“. Du siehst: Felder „Titel“ und „Text (Markdown, Verweise als [[Titel]], Schlagwörter als #wort)“.
2. Schreibe Titel und Text. Mit `[[Anderer Titel]]` verlinkst du Seiten, mit `#wort` setzt du ein Schlagwort. Tippe auf „Speichern“. Ein Verweis auf eine noch fehlende Seite legt sie per Tipp an.
3. In der Liste findest du Seiten über das Feld „In meinen Seiten suchen …“. In der Seitenansicht stehen Herkunft, Schlagwörter, Verweise und „Verlinkt von“. „Bearbeiten“ und „Löschen“ erreichst du dort.
4. **Merkzettel aus docHeinz** (C28) liegen als Hinweis „Merkzettel … warten auf deine Entscheidung“ oben. „Aufnehmen“ fügt sie ein, „Verwerfen“ (zweimal tippen) löscht sie. Es gibt höchstens 50 wartende Zettel.
5. **Sichern:** „Export (Markdown)“ und „Export (JSON)“ erzeugen eine Datei; „Wiederherstellen“ liest sie wieder ein. Mein Wiki liegt nur auf diesem Gerät und ist **nicht** im Backup der App; WikiHeinz erinnert daran („Seit dem letzten Export geändert“).

## Woran du erkennst, dass es geklappt hat

Die Seite steht in der Liste, die Verweise führen weiter, und eine Frage unter „Fragen“ (C33) kann sie als Quelle nutzen.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Bitte Titel eintragen“ | Titel fehlt | Titel ausfüllen |
| „Der Briefkasten zu WikiHeinz ist voll (50)“ in docHeinz | Zu viele wartende Zettel | Zettel in Mein Wiki aufnehmen oder verwerfen |
| Seiten nach Gerätewechsel weg | Mein Wiki ist nicht im App-Backup | regelmäßig exportieren, siehe C22 |
| „Diese Datei ließ sich nicht wiederherstellen“ | Falsche oder beschädigte Datei | die eigene Exportdatei (JSON oder Markdown-Zip) wählen |

## Auch gesucht als

Eigene Seiten, Notizen sammeln, Wiki selbst schreiben, Import, Export, Anleitung erfassen

## Typische Fragen

- Wie lege ich eine eigene Wiki-Seite an?
- Wie erfasse ich eine Anleitung aus einem Foto?
- Wie exportiere ich Mein Wiki?
- Wie importiere ich eine Wiki-Datei?

## Siehe auch

C28, C33, C27, C22

## Stand und Status

Aus den Beschriftungen und dem Code der App geschrieben. Das Werkzeug selbst ist am Handy bestätigt (Entwickler, 26.11. bis 01.12.2026); dieser Text wurde am Gerät noch nicht Schritt für Schritt nachvollzogen (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
