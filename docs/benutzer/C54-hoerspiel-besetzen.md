---
id: C54
typ: aufgabe
titel_de: Hörspiel: ein Stück besetzen, erzeugen und als MP3 speichern
titel_en: Radio play: cast, generate and export a piece as MP3
stand: 2026-12-29 (Version 1.1)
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

1. Öffne `Hub › Werkzeuge › Hörspiel` (Kassettensymbol). Oben sind drei Reiter: Besetzung, Takes und Export. Ein Take ist ein Stück Text, das in einem Zug erzeugt wird.
2. Wähle unter „Besetzung“ dein „Stück“. Gezeigt wird die Fassung, die in der Szenenwerkstatt gewählt ist.
3. „Szenen“ zeigt, wie viele gewählt sind. Tippe darauf und hake einzelne an oder ab. „Ganzes Stück“ wählt wieder alle.
4. Wähle je Rolle eine Stimme und ein Modell. Rechts steht dann „Besetzt“ statt „Keine Stimme“.
5. Wähle unter „Regie“: stumm, vom Erzähler gesprochen oder eigene Stimme. Bei eigener Stimme erscheint darunter die Auswahl. Handlungen und Text in (Klammern) werden nur mit dem Haken gesprochen.
6. Die Leiste unten zeigt, wie viele Takes erzeugt sind und was der Rest etwa kostet. „Zu Export“ springt zum dritten Reiter.
7. Unter „Takes“ siehst du, wer was nacheinander spricht. Lange Texte klappst du durch Antippen auf. Die Filter oben zeigen alle, offene, erzeugte oder Takes ohne Stimme.
8. Tippe bei einem Take auf ▶. Er wird erzeugt und sofort abgespielt; beim ersten Mal fragt die App. Die zwei Pfeile erzeugen ihn neu und kosten erneut.
9. Sprechfassung: Der Stift öffnet ein Blatt von unten. Ändere den Text oder tippe Signalwörter an. Oben steht die Gruppe „Mit deiner Stimme geprüft“ (z. B. räuspern → `[clears throat]`), darunter weitere. „Pause 1 s“ und „Pause 2 s“ setzen echte Stille: der Take wird dort geteilt, die Klammer geht nicht an das Modell. Ohne gesetzten Cursor landet das Signalwort am Anfang. „Speichern“ übernimmt, „Abbrechen“ verwirft, „Originaltext“ stellt den Text wieder her. Dein Stück in der Szenenwerkstatt bleibt unverändert.
10. „Signalwörter vorschlagen“ (aufklappen): Wähle das Sprachmodell. Voreingestellt ist das aus dem Dashboard, dazu kommen deine lokalen Modelle und bei „Online erlauben“ günstige OpenRouter-Modelle. Es wählt je Take höchstens ein Signalwort. „Vorschläge zurücknehmen“ macht es rückgängig. Bei einem Cloud-Modell geht der Text der Takes dorthin.
11. Unter „Export“ stehen vier Kacheln: besetzte Rollen, Länge, Kosten und Upload. Alle Angaben sind grobe Schätzungen.
12. Tippe auf „Alle erzeugen“. Der Balken zeigt den Stand, du kannst abbrechen. Fertige Takes bleiben gespeichert, auch nach dem Schließen; „Rest erzeugen“ macht weiter.
13. Im Kasten „MP3“ stellst du Stimmprobe und Pausen ein, wählst bei Bedarf die gesprochene Ansage oder „Je Szene eine Datei“ und tippst auf „MP3 exportieren“. Dazu müssen alle Takes mit Stimme erzeugt sein. Takes ohne Stimme werden ausgelassen.
14. Hör dir das Ergebnis im Abspieler an und tippe auf „… speichern“. Die Datei liegt dann bei deinen Downloads.

## Woran du erkennst, dass es geklappt hat

Unter „Export“ zeigt „Rollen besetzt“ zum Beispiel „3 von 3“. Nach dem Neuladen steht die Besetzung noch da.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Noch kein Stück da“ | Die Szenenwerkstatt ist leer | Dort ein Stück mit Szene anlegen |
| Keine Stimme wählbar | Noch keine eigene Stimme | Unter Einrichten › Stimmen aufnehmen |
| Eine Szene fehlt | Sie liegt in einer anderen Fassung | In der Szenenwerkstatt den anderen Weg wählen |
| „„Online erlauben“ ist aus“ | Der Haken fehlt | Dashboard › Verbindung & Datenschutz |
| „Die Tagesgrenze … ist erreicht“ | Sehr viel Text an einem Tag | „Für dieses Stück fortfahren“ tippen oder morgen weitermachen |
| „Fehler“ am Take | Der Take ist gescheitert | ▶ erneut tippen |
| Im MP3 fehlen Sätze | Eine Rolle hat keine Stimme, ihre Takes wurden übersprungen | Unter „Takes“ den Filter „Ohne Stimme“ prüfen, Rolle besetzen |
| „Dieses Modell gibt es … nicht mehr“ | Der Anbieter hat das Modell entfernt | Bei „Signalwörter vorschlagen“ ein anderes wählen |
| „Es fehlen noch Takes“ | Nicht alles erzeugt | „Rest erzeugen“ |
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

Status `beta`. Erzeugen, Abspielen und Sprechfassung am Handy bestätigt (26.12.2026). MP3 und die Ansicht mit drei Reitern nur simuliert getestet.
