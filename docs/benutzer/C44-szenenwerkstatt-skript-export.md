---
id: C44
typ: aufgabe
titel_de: Szenenwerkstatt: Skript kopieren, als Datei ausgeben, Namen tauschen, sichern und mit dem Tablet austauschen
titel_en: Scene workshop: copy the script, export, swap names, back up and exchange with the tablet
stand: 2026-12-20 (Version 1.3)
status: beta
pfad: Hub › Werkzeuge › Szenenwerkstatt › Stücke
voraussetzungen: [C42]
tags: [werkzeug:szenenwerkstatt, roman, skript, export, epub, word, sicherung, tablet, austausch]
---

# Szenenwerkstatt: Skript kopieren, als Datei ausgeben, Namen tauschen und sichern

## Ziel

Du holst deine Szenen als Text oder Datei aus der Werkstatt, schützt bekannte Namen vor dem Senden und sicherst deine Arbeit.

## Wozu / wann

Wenn der Dialog steht und du ihn weiterverarbeiten willst: ins Manuskript, auf den E-Reader oder nach Word. Die Sätze der Figuren bleiben dabei wortgleich; der Code setzt nur Namen, Absätze und Anführungszeichen.

## Voraussetzungen

- Eine Szene mit Beiträgen (C42).
- Für „Namen tauschen“ ein Stück mit Figuren und Orten (C41).

## Schritte

1. Tippe in der Szene auf „Skript der Szene kopieren“. Du siehst eine kurze Bestätigung. Das Skript beginnt mit einem Kopf (Titel, Ort, Zeit, Modell je Figur), setzt Namen und Absätze vor die Sätze und Handlungen in Klammern.
2. Nimm deine Regie mit: Setze den Haken „mit Regie“. Du siehst deine Einwürfe an ihrer Stelle in eckigen Klammern.
3. Kopiere das Stück: Tippe im Dialog einer Fortsetzung auf „Skript des Stücks bis hier kopieren“. Du siehst alle Szenen von der ersten bis zu dieser nacheinander, ohne die anderen Zweige.
4. Gib eine Datei aus: Tippe oben auf „Export“. Du siehst ein Blatt. Wähle „Stück bis hier“ oder „Nur diese Szene“.
5. Wähle den Stil: „Buch, modern“ oder „Drehbuch, klassisch“ (Schreibmaschinenschrift).
6. Wähle das Format: EPUB für den E-Reader, Word zum Bearbeiten (mit eigenen Formatvorlagen, lässt sich auch in Google Docs öffnen), PDF über den Druckdialog (A4, mit Seitenzahlen) oder Markdown. Jede Szene wird ein Kapitel. Der Name steht über dem Text, Handlungen kursiv in Klammern, Ausgangslage und Erzähler im grauen Kasten, Regie gestrichelt.
7. Setze bei Bedarf die Haken: Erzähler, Modelle nennen sowie oben Anführungszeichen und Regie. Doppelte Leerzeichen und leere Klammern fallen weg, Anführungszeichen werden vereinheitlicht und ergänzt.
8. Schütze bekannte Namen: Schalte im Stück unten „Namen vor dem Senden tauschen“ ein. Bei bekannten Namen erzählt ein Modell sonst gern das Buch nach. Du siehst rechts Felder für Ersatznamen.
9. Trage Ersatznamen ein oder tippe auf „♂ Vorschlag“, „♀ Vorschlag“ oder „Ort“. Mit „+ Name oder Ort“ ergänzt du Orte und Kurznamen. Das Modell bekommt nur die Ersatznamen und den Hinweis, dass es eine neue Geschichte ist; du siehst und kopierst weiter die echten Namen. Zeilen ohne Ersatzname bleiben, wie sie sind. Handlung aus dem Buch, die in den Figurenbögen steht, bleibt erhalten.
10. Sichere deine Arbeit: Öffne das Register „Einstellungen“ und wähle „Alles“ oder „Ausgewählte Stücke“. Du bekommst eine JSON-Datei mit Stücken, Szenen und Figuren. API-Schlüssel und Modelleinstellungen sind nicht dabei.
11. Spiele eine Sicherung ein: Wähle die Datei. Du siehst zuerst, was neu und was schon vorhanden ist. Behalte deine Fassung oder ersetze sie durch die aus der Datei (zweimal tippen). Gelöscht wird nichts.
12. Tausche mit dem anderen Gerät: Im Register „Einstellungen“ steht die Karte „Austausch mit dem anderen Gerät“. Am Handy tippst du „Für das andere Gerät bereitstellen“ (je nach Wahl bei „Sichern“ alles oder nur ausgewählte Stücke) oder im Hub unter „Einrichten“ bei „Austausch mit dem anderen Gerät“ auf „Bereitstellen“ (dort hakst du an, welche Werkzeuge mitgehen). Am Tablet tippst du „Vom anderen Gerät holen“, siehst die Vorschau mit Neuem und Vorhandenem und behältst deine Fassung oder ersetzt sie (zweimal tippen). Was du am Tablet änderst, stellst du dort mit demselben Knopf bereit und holst es am Handy. Es geht nur Text: keine Bücher, Bilder, Schlüssel oder Modelleinstellungen. Das Tablet muss dafür das Handy erreichen (Heimnetz oder Hotspot).

## Woran du erkennst, dass es geklappt hat

Das Skript steht in der Zwischenablage oder die Datei liegt in deinen Downloads. Beim Einspielen zeigt die Vorschau neue und vorhandene Einträge.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| Das Modell erzählt das bekannte Buch nach | Echte Namen gehen mit | „Namen vor dem Senden tauschen“ einschalten und Ersatznamen eintragen |
| Der Export enthält keine Regie | Der Haken fehlt | „Regie“ im Export-Blatt anhaken |
| Anführungszeichen sehen uneinheitlich aus | Das Modell hat sie gemischt | Der Export vereinheitlicht sie; Haken „Anführungszeichen“ prüfen |
| Die Sicherungsdatei lässt sich nicht einspielen | Falsche Datei | Eine Sicherung der Szenenwerkstatt (JSON) wählen |
| „Das Handy ist nicht erreichbar“ beim Austausch | Das Tablet findet das Handy nicht | Server am Handy mit `heinzfreunde` starten und im Hub „Modelle freigeben“ prüfen; Notweg: Sicherungsdatei |
| „Das andere Gerät hat noch nichts bereitgestellt“ | Am anderen Gerät fehlt der Knopf „bereitstellen“ | Dort „Für das andere Gerät bereitstellen“ tippen |
| Der Schlüssel fehlt nach dem Einspielen | Schlüssel stehen nie in der Sicherung | Den Schlüssel neu hinterlegen (C9) |

## Auch gesucht als

Dialog als Text kopieren, Skript kopieren, als EPUB exportieren, Word-Datei, PDF, Drehbuch, Namen ersetzen, anonymisieren, Szene sichern, Backup, Tablet, Handy, Austausch, weiterarbeiten am Tablet

## Typische Fragen

- Wie bekomme ich den Dialog als Text?
- Wie exportiere ich mein Stück als EPUB oder Word-Datei?
- Wie verhindere ich, dass das Modell ein bekanntes Buch nacherzählt?
- Wie sichere ich meine Stücke und Figuren oder bearbeite sie am Tablet weiter?

## Siehe auch

- C42 Dialog führen und Regie geben
- C43 Szene beenden, Folgen und Wege
- C32 Ein Buch exportieren

## Stand und Status

Kopieren am Gerät bestätigt (17.12.2026); Export als EPUB, Word, PDF und Markdown, „Namen vor dem Senden tauschen“, Sicherung und der Austausch Handy/Tablet (19.12.2026) nur simuliert getestet (Status `beta`). Eine Romanfassung mit Begleitsätzen gibt es noch nicht.
