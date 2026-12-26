---
id: C54
typ: aufgabe
titel_de: Hörspiel: ein Stück besetzen, erzeugen und als MP3 speichern
titel_en: Radio play: cast, generate and export a piece as MP3
stand: 2026-12-26 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › Hörspiel
voraussetzungen: [C41, C53]
tags: [werkzeug:hoerspiel, hoerspiel, stimme, szenenwerkstatt]
---

# Hörspiel: ein Stück besetzen, erzeugen und als MP3 speichern

## Ziel

Du wählst ein Stück der Szenenwerkstatt, gibst jeder Rolle eine eigene Stimme, siehst, was es etwa kostet, und lässt die Takes sprechen.

## Wozu / wann

Zum Erzeugen eines Hörspiels, Take für Take, und zum Speichern als MP3 (mono).

## Voraussetzungen

- Ein Stück mit mindestens einer Szene (C41).
- Mindestens eine eigene Stimme (C53).
- Zum Erzeugen: „Online erlauben“ und ein OpenRouter-Schlüssel. Deine Stimmaufnahme geht mit jedem Take in die Cloud, und jeder Take kostet Geld.

## Schritte

1. Öffne `Hub › Werkzeuge › Hörspiel` (Kassettensymbol). Du siehst drei Karten: Stück und Besetzung, Takes, Export.
2. Wähle unter „Stück“ dein Stück. Du siehst darunter seine Szenen. Gezeigt wird die Fassung, die in der Szenenwerkstatt gewählt ist.
3. Lass „Ganzes Stück“ angehakt oder hake einzelne Szenen an.
4. Wähle unter „Besetzung“ je Rolle eine Stimme und ein Modell. Der Punkt vor dem Namen wird grün.
5. Wähle unter „Regie“: stumm, vom Erzähler gesprochen oder eigene Stimme.
6. Handlungen und Text in (Klammern) werden nur gesprochen, wenn du den Haken darunter setzt.
7. Tippe auf „Takes anzeigen“. Du siehst, wer was nacheinander spricht. Ein Take ist ein Stück Text, das in einem Zug erzeugt wird.
8. Unter „Export“ siehst du Länge, Kosten und Datenmenge. Alle Angaben sind grobe Schätzungen.
9. Tippe unter „Takes anzeigen“ auf ▶ bei einem Take. Er wird erzeugt und sofort abgespielt. Beim ersten Mal fragt die App, ob sie erzeugen darf.
10. Oder tippe unter „Export“ auf „Alle erzeugen“. Du siehst „Take 3 von 17“ und kannst abbrechen. Fertige Takes bleiben gespeichert, auch nach dem Schließen; „Rest erzeugen“ macht weiter.
11. Gefällt dir ein Take nicht, tippe daneben auf die zwei Pfeile. Er wird neu erzeugt und kostet erneut.
12. Sprechfassung: Tippe beim Take auf den Stift, ändere den Text oder tippe ein Signalwort an und dann auf „Speichern“. Die Chips sind nach Laute (z. B. räuspern → `[clear throat]`), Ton und Pausen sowie Gefühle sortiert; die Gefühle klappst du auf. Ohne gesetzten Cursor landet das Signalwort am Anfang. Eigene Hinweise kannst du selbst in eckige Klammern schreiben. „Originaltext“ stellt ihn wieder her. Dein Stück in der Szenenwerkstatt bleibt unverändert.
13. „Signalwörter vorschlagen“ lässt das im Dashboard gewählte Sprachmodell je Take höchstens ein Signalwort wählen. Takes mit eigener Sprechfassung bleiben, wie sie sind. „Vorschläge zurücknehmen“ macht es rückgängig. Ist es ein Cloud-Modell, geht der Text der Takes dorthin.
14. Unter „MP3“ stellst du die Pausen ein, wählst bei Bedarf die gesprochene Ansage oder „Je Szene eine Datei“ und tippst auf „MP3 exportieren“. Dazu müssen alle Takes erzeugt sein.
15. Hör dir das Ergebnis im Abspieler an und tippe auf „… speichern“. Die Datei liegt dann bei deinen Downloads.

## Woran du erkennst, dass es geklappt hat

„Rollen besetzt“ zeigt zum Beispiel „3 von 3“. Nach dem Neuladen steht die Besetzung noch da.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Noch kein Stück da“ | Die Szenenwerkstatt ist leer | Dort ein Stück mit Szene anlegen |
| Keine Stimme wählbar | Noch keine eigene Stimme | Unter Einrichten › Stimmen aufnehmen |
| Eine Szene fehlt | Sie liegt in einer anderen Fassung | In der Szenenwerkstatt den anderen Weg wählen |
| „„Online erlauben“ ist aus“ | Der Haken fehlt | Dashboard › Verbindung & Datenschutz |
| „Die Tagesgrenze … ist erreicht“ | Sehr viel Text an einem Tag | „Für dieses Stück fortfahren“ tippen oder morgen weitermachen |
| Punkt rot | Der Take ist gescheitert | ▶ erneut tippen |
| „Es fehlen noch Takes“ | Nicht alles erzeugt oder eine Rolle ohne Stimme | Rollen besetzen, „Rest erzeugen“ |
| Stimme klingt anders, Dialekt fehlt | Nur 20 Sekunden Stimmprobe ohne Vorlesetext | „Stimmprobe“ auf „ganze Aufnahme“ stellen |
| Das Modell spricht die Klammern mit | Kein Fish-S2-Modell | Anderes Modell wählen oder Originaltext |

## Auch gesucht als

Hörbuch, vertonen, vorlesen lassen, MP3, Kassette.

## Typische Fragen

- Wie besetze ich eine Figur?
- Wird die Regie mitgesprochen?
- Was kostet das Hörspiel?
- Wie speichere ich das Hörspiel als MP3?
- Wie steuere ich, wie ein Satz gesprochen wird?

## Siehe auch

C41, C53

## Stand und Status

Status `beta`. Sprechfassung, Vorschläge und MP3 nur simuliert getestet.
