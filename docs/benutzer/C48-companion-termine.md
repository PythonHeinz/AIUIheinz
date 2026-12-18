---
id: C48
typ: aufgabe
titel_de: Companion: Termine vereinbaren, verschieben und als Kalenderdatei ausgeben
titel_en: Companion: arrange, move and export dates
stand: 2026-12-18 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › Companions › Kalender
voraussetzungen: [C45, C46]
tags: [werkzeug:companion, companion, termin, kalender, ics, terminkarte]
---

# Companion: Termine vereinbaren, verschieben und als Kalenderdatei ausgeben

## Ziel

Ein im Gespräch verabredeter Termin steht als bestätigte Karte im Chat und im Kalender, und du kannst ihn verschieben, absagen oder als Kalenderdatei ausgeben.

## Wozu / wann

Wenn du mit einer Person ein Treffen verabredest und nichts verlorengehen soll. Die Person erfährt 7 Tage lang von Absagen und Verschiebungen. Das Datum rechnet immer der Code, nicht das Modell.

## Voraussetzungen

- Eine eingerichtete Person (C46); „Termine erkennen“ ist nur für die automatische Erkennung nötig.
- Der Kalender gilt nur für die gerade gewählte Person der Personenleiste; „Me“ hat keinen.

## Schritte

1. Lege eine Karte von Hand an: Tippe an der Nachricht auf das Timer-Symbol („Terminkarte anlegen“). Du siehst eine Karte mit „Terminvorschlag“ und Feldern für Was, Datum, Uhr, Bis und Ort.
2. Oder lass erkennen: Schalte im Admin-Board, Reiter „Verhalten“, „Termine erkennen“ ein (Standard aus). Nennt eine Antwort ein Datum oder eine Uhrzeit, prüft eine zusätzliche kleine Anfrage (mit den letzten 4 Nachrichten), ob ihr beide zugesagt habt. Du siehst unter der Antwort eine Vorschlagskarte.
3. Prüfe die Karte und tippe auf „Bestätigen“ (oder „Verwerfen“). Du siehst die Karte mit der Überschrift „Termin“ und darunter Datum, Uhrzeit und Ort. Erst nach dem Bestätigen ist es ein Termin. Nur ein Vorschlag lässt sich in den Feldern ändern.
4. Verschiebe oder sage ab: Tippe an der bestätigten Karte im Chat auf „Verschieben“ oder „Termin absagen“. Beim Verschieben siehst du eine neue Karte „Neuer Zeitpunkt“ mit dem alten Datum als Hinweis; die alte Karte steht danach als „Verschoben“, beim Absagen als „Abgesagt“.
5. Öffne den Kalender: Tippe oben auf das Kalendersymbol. Du siehst „Bevorstehend“ und „Vergangen“ mit den Terminen der gewählten Person.
6. Korrigiere im Kalender: „Korrigieren“ öffnet die Felder, „Speichern“ übernimmt sie. „Rückgängig“ (zweimal tippen) macht einen bestätigten Termin wieder zum Vorschlag. Verschieben und Absagen geschehen im Chat; „Verschieben oder absagen“ im Kalender zeigt dir die Karte dort.
7. Lösche Vergangenes: Bei vergangenen Terminen löscht „Endgültig löschen“ (zweimal tippen) die Karte ganz.
8. Beantworte „Wie war’s?“: Nach einem gehaltenen Termin fragt die Seite beim Öffnen „Du und … habt euch getroffen … Wie war’s?“. Beschreibe kurz und tippe auf „Speichern“, oder „Überspringen“. Was du schreibst, wird zu einer Erinnerung der Person (C47).
9. Gib eine Kalenderdatei aus: Tippe im Kalender an einem Termin auf „Kalenderdatei“ oder oben auf „Alle bevorstehenden als Kalenderdatei“. Du siehst ein Blatt: Die Datei ist Klartext, eine Kalender-App kann sie in eine Cloud synchronisieren. Standardmäßig steht nur „Treffen“ und die Zeit darin. Hake an, was sie enthalten darf (Beschreibung, Ort, Name der Person), und tippe auf „Datei erstellen“.

## Woran du erkennst, dass es geklappt hat

Die Karte trägt die Überschrift „Termin“, der Termin steht im Kalender unter „Bevorstehend“, und die Datei liegt nach „Datei erstellen“ in deinen Downloads.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „Noch keine Termine. Lege im Chat an einer Nachricht eine Karte an und bestätige sie.“ | Es gibt keinen bestätigten Termin für diese Person | Karte anlegen (Schritt 1) und bestätigen |
| Es kommt keine Vorschlagskarte | „Termine erkennen“ ist aus oder nur einer hat zugesagt | Schalter einschalten oder die Karte von Hand anlegen |
| „Nicht gespeichert: das Datum muss gültig sein und in der Zukunft liegen.“ | Falsches oder vergangenes Datum im Feld | Ein gültiges, zukünftiges Datum eintragen |
| Der Termin einer anderen Person fehlt im Kalender | Der Kalender zeigt nur die gewählte Person | Die Person in der Leiste wählen |
| Die Kalender-App zeigt zu viel | Die Datei enthält Beschreibung, Ort oder Name | Beim Erstellen die Haken weglassen |

## Auch gesucht als

Treffen verabreden, Termin absagen, Kalender, ICS, Erinnerung an Treffen, Wie war's

## Typische Fragen

- Wie vereinbare ich mit einem Companion einen Termin?
- Wie verschiebe oder sage ich einen Termin ab?
- Wie bekomme ich den Termin in meinen Handy-Kalender?
- Warum erscheint keine Terminkarte?
- Was ist „Wie war’s?“?

## Siehe auch

- C45 Mit einer Person chatten
- C46 Companion einrichten
- C47 Gedächtnis, Aufräumen und Selbstmelden

## Stand und Status

Termine mit „Wie war’s?“, Erkennung, Verschieben, Absagen und Löschen am Gerät bestätigt (16.12.2026); „Kalender nur für die gewählte Person“ (18.12.2026) nur simuliert getestet (Status `beta`).
