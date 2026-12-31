---
id: C60
typ: aufgabe
titel_de: Feld-Logbuch: Einträge unterwegs festhalten
titel_en: Field log: keep entries on the go
status: beta
stand: 2026-12-31 (Version 1.8)
pfad: Hub › Werkzeuge › Feld-Logbuch
voraussetzungen: []
tags: [werkzeug:logbuch, notiz, feldbuch, epub]
---

# Feld-Logbuch: Einträge unterwegs festhalten

## Ziel

Du kommst von einem Rundgang zurück und hast nicht lauter lose Dateien, sondern fertige Einträge: Text, Bild und Ton beieinander, mit Ort und Zeit, und daraus auf Wunsch ein kleines Buch.

## Wozu / wann

Eine Notiz-App ist gut für „Milch kaufen“. Das Logbuch ist für das, was du später **wiederfinden, belegen oder weitergeben** willst: eine Begehung, eine Bestandsaufnahme, ein Schaden, eine Reise, ein Fotoprojekt.

| Was du brauchst | Feld-Logbuch |
|---|---|
| Zusammengehöriges bleibt zusammen | Titel, Ort, Tags, Zeit, bis zu 8 Bilder und eine Tonaufnahme in einem Eintrag |
| Privat bleiben | Alles liegt auf dem Gerät. Ohne „Online erlauben“ geht nichts nach außen |
| Etwas herausbekommen | Gefilterte Einträge als E-Book (.epub) oder Textdatei (.md), ohne Konto |
| Weiterverwenden | Ein Satz oder der ganze Text geht über das Postfach ins eigene Wiki |
| Bilder auswerten | Auf Wunsch beschreibt ein Modell auf dem Gerät, was zu sehen ist; deine Notiz bleibt unangetastet |

**Nimm lieber deine Notiz-App,** wenn du nur eine kurze Liste brauchst, mehrere Geräte abgleichen, mit anderen gemeinsam schreiben, an etwas erinnert werden oder mit dem Stift schreiben willst. Das kann das Logbuch nicht. Es tippt auch keine Sprache ab.

## Voraussetzungen

- Heinz UI läuft auf dem Gerät (`bash start.sh`). Internet brauchst du nicht.
- Nur für die KI-Analyse: eine Engine auf dem Gerät oder „Online erlauben“ mit Schlüssel. Zum Auswerten von Bildern braucht es ein Modell, das sie liest.

## Schritte

Das Beispiel ist eine Bestandsaufnahme in der eigenen Wohnung, etwa für die Versicherung oder vor einem Umzug. Ein Gegenstand ist ein Eintrag.

1. Öffne `Hub › Werkzeuge › Feld-Logbuch`.
2. **Titel:** was es ist, zum Beispiel „Waschmaschine“.
3. **Ort oder Kontext:** wo es steht, zum Beispiel „Bad“.
4. **Tags:** womit du später filterst, mit Komma getrennt, zum Beispiel `inventar, elektro`. Schreibe Tags immer gleich.
5. **Notiz:** was man auf dem Bild nicht sieht: Kaufjahr, Preis, Zustand, wo der Beleg liegt.
6. „Kamera“: erst das ganze Gerät, dann das Typenschild. „Galerie“ holt ein vorhandenes Bild, etwa vom Kassenbon. Ein × an der kleinen Vorschau entfernt es wieder.
7. Wahlweise „Ton laden“: eine vorher aufgenommene Sprachmemo, etwa über ein Geräusch. „Textdatei laden“ hängt vorhandenen Text an die Notiz.
8. Wahlweise „KI-Analyse“ aufklappen, Modell wählen, „Analysieren“. Vergleiche Zahlen und Typenbezeichnungen mit dem Schild, Modelle verlesen sich.
9. „Eintrag speichern“. Das Formular ist leer für den nächsten Gegenstand.
10. Wiederfinden: unter „Einträge“ suchen oder einen Tag wählen. „Öffnen“ und erneut speichern ändert denselben Eintrag.
11. Weitergeben: Tag `inventar` wählen, „.epub exportieren“. Das Buch enthält genau die angezeigten Einträge mit Bildern, die älteste zuerst. „.md exportieren“ liefert nur Text und die Namen der Bilddateien.
12. Merken: „Ins Postfach (WikiHeinz)“ geht vor oder nach dem Speichern, solange der Eintrag im Formular steht (sonst „Öffnen“). WikiHeinz fragt, bevor es den Text übernimmt. Markierst du in der Notiz einen Satz, geht nur dieser als Zitat.
13. Sichern: Lege nach wichtigen Einträgen eine Sicherung an (Kapitel C22). Die Daten liegen im Browser; wer dessen Websitedaten löscht, löscht auch das Logbuch.

## Woran du erkennst, dass es geklappt hat

„Eintrag gespeichert“, der Eintrag steht in der Liste, und im exportierten Buch findest du Titel, Ort, Text und Bilder.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| Export-Knöpfe sind grau | Kein Eintrag angezeigt | Erst speichern, Suche oder Tag zurücksetzen |
| „Dieses Modell kann keine Bilder lesen“ | Reines Textmodell | Anderes Modell wählen |
| „Zu lang fürs Postfach“ | Mehr als rund 20 000 Zeichen | Kürzere Stelle markieren |
| Ton wird nicht zu Text | Das Logbuch tippt nicht ab | Notiz selbst schreiben oder diktieren |
| Halb ausgefüllter Eintrag ist weg | Ungespeichert hält er nur 12 Stunden | Gleich speichern, später ergänzen |

Einträge und Bilder gehen in die Sicherung mit. **Tondateien nicht,** und sie sind auch in keinem Export: Bewahre wichtige Aufnahmen zusätzlich selbst auf.

## Auch gesucht als

Feldbuch, Tagebuch, Fundnotiz, Protokoll.

## Typische Fragen

- Warum nicht einfach eine Notiz-App?
- Was landet im Wiki?
- Sind die Tonaufnahmen in der Sicherung?
- Wie mache ich daraus ein E-Book?

## Siehe auch

- C22
- C58
- C34

## Stand und Status

Status `beta`. Nur simuliert getestet, nicht am Handy, mit keinem echten Modell oder Foto.
