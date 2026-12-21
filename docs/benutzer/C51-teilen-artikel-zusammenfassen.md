---
id: C51
typ: aufgabe
titel_de: Artikel aus dem Browser teilen und zusammenfassen lassen (Leser)
titel_en: Share an article from the browser and have it summarised (Reader)
stand: 2026-12-21 (Version 1.0)
status: beta
pfad: Browser › Teilen › Heinz UI; Hub › Einrichten › Teilen geht an
voraussetzungen: [A2, A3, B9]
tags: [werkzeug:chat, teilen, artikel, zusammenfassung, leser, share, android, online]
---

# Artikel aus dem Browser teilen und zusammenfassen lassen (Leser)

## Ziel

Du tippst beim Lesen einer Zeitungsseite auf „Teilen › Heinz UI“ und bekommst im Chat eine kurze Zusammenfassung ohne Werbung und Menütext, bei Fremdsprachen auf Deutsch.

## Wozu / wann

Für Artikel, die du schnell erfassen willst. Der Chat bekommt dafür keinen neuen Knopf: Geteiltes landet in einer neuen Unterhaltung bei der Person „Leser“. Das Teilen steht auf dem Handy nur zur Wahl, wenn die Heinz UI als App installiert ist (Chrome › Menü › „App installieren“). Nach einem Update der App kann Android den Eintrag erst anbieten, wenn du die App einmal neu installierst.

## Voraussetzungen

- Die Heinz UI läuft (B4) und ein lokales Modell antwortet (B9).
- Zum Teilen einer Seitenadresse: „Online erlauben“ ist an (A3). Zum Teilen von markiertem Text braucht es das nicht.

## Schritte

1. Markiere auf der Seite den Artikeltext (lange drücken, ziehen) und tippe auf „Teilen › Heinz UI“. Du siehst den Chat mit einer neuen Unterhaltung; die Nachricht zeigt Titel, Länge und die ersten Zeilen, ein Tipp klappt den ganzen Text auf.
2. Teile alternativ ohne Markieren die Seite selbst („Teilen“ im Browsermenü). Du siehst „Hole die Seite …“; der Server holt die Seite, entfernt Menüs, Werbung und Skripte und gibt den Artikeltext an das Modell. Das geht nur mit „Online erlauben“.
3. Lies die Zusammenfassung. Du siehst fünf bis acht Stichpunkte, vorn die Überschrift des Themas. Ist der Text nicht deutsch, schreibt das Modell die Zusammenfassung auf Deutsch.
4. Stelle Nachfragen wie in jeder Unterhaltung. Du siehst den Artikel und die Zusammenfassung als Verlauf. Danach ist wieder deine bisherige Person gewählt.
5. Willst du statt „Leser“ eine andere Person, wähle sie unter `Hub › Einrichten › Teilen geht an: Person`.

Achtung: Ist ein Cloud-Dienst eingestellt, sendet die Heinz UI nichts von allein. Der Text steht in der Eingabe, ein Hinweis nennt den Dienst; erst dein Tippen auf Senden schickt ihn aus dem Gerät.

Achtung: Bezahlschranken und Sperren werden nicht umgangen. Scheitert das Holen, markiere den Text auf der Seite und teile ihn.

## Woran du erkennst, dass es geklappt hat

Eine neue Unterhaltung mit dem Artikel als erster Nachricht und der Zusammenfassung darunter. War der Text länger als das Kontextfenster, steht in der Glocke ein Hinweis „Gekürzt“ (Anfang und Ende bleiben, die Mitte fehlt) und die Nachricht trägt „gekürzt“.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „Heinz UI“ fehlt in der Teilen-Liste | App nicht installiert oder nach dem Update nicht neu installiert | App neu installieren (Chrome › „App installieren“) |
| „Adresse erkannt, aber ‚Online erlauben‘ ist aus“ | Die Seite würde vom Server geholt | „Online erlauben“ einschalten oder den Text markieren und teilen |
| „Auf der Seite wurde kein Artikeltext gefunden“ | Nur Menüs, eine Anmeldung oder eine Bezahlschranke | Text markieren und teilen |
| „Die Adresse zeigt in ein privates Netz“ | Adressen im Heimnetz oder auf diesem Gerät werden nie geholt | Text markieren und teilen |
| „Die Seite hat nicht geantwortet oder abgelehnt“ | Sperre oder Bezahlschranke der Seite | Text markieren und teilen |
| „Der geteilte Inhalt ist nicht mehr da“ | Der Inhalt wartet nur fünf Minuten und wird einmal abgeholt | Noch einmal teilen |
| Nachricht steht in der Eingabe, nichts geschieht | Cloud-Engine: nichts geht von allein hinaus | Senden tippen, wenn es in Ordnung ist |

## Auch gesucht als

Teilen, Share, Artikel zusammenfassen, Zeitungsseite kurz, Zusammenfassung auf Deutsch, Seite vorlesen lassen, Leser

## Typische Fragen

- Wie lasse ich einen Zeitungsartikel zusammenfassen?
- Warum fehlt „Heinz UI“ im Teilen-Menü?
- Geht beim Teilen etwas ins Internet?
- Wie bekomme ich die Zusammenfassung auf Deutsch?
- Kann ich statt „Leser“ eine andere Person nehmen?

## Siehe auch

- A3 Offline und Datenschutz
- C1 Erstes Gespräch
- C9 Online-Modelle

## Stand und Status

Gebaut 21.12.2026, nur simuliert getestet (simulierter Browser, simulierte Modelle und Seiten). Am Handy mit echter Android-Teilen-Liste und echten Seiten noch nicht erprobt.
