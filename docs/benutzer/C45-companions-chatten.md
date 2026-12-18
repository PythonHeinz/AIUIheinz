---
id: C45
typ: aufgabe
titel_de: Companions: mit einer selbst eingerichteten Person chatten
titel_en: Companions: chat with a person you set up yourself
stand: 2026-12-18 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › Companions
voraussetzungen: [C9, C46]
tags: [werkzeug:companion, companion, chat, person, openrouter, zdr]
---

# Companions: mit einer selbst eingerichteten Person chatten

## Ziel

Du schreibst mit einer Person, die du selbst eingerichtet hast, und weißt, wohin deine Nachrichten gehen.

## Wozu / wann

Companions sind Gesprächspartner mit eigenem Wesen, Wissen und Gedächtnis, zum Beispiel zum Üben schwieriger Gespräche, zum Durchspielen eines Gesprächs vorab oder zum freien Schreiben mit einer erfundenen Figur. Für Romanszenen mit zwei Figuren ist die Szenenwerkstatt besser (C41).

Companions nutzen nur Cloud-Modelle über OpenRouter, keine lokalen. Deine Nachrichten verlassen also das Gerät. Das Gedächtnis, die Personen und die Unterhaltung bleiben auf deinem Gerät; ans Modell gehen nur das Gedächtnis und die letzten rund 20 Nachrichten.

## Voraussetzungen

- „Online erlauben“ ist eingeschaltet, ein OpenRouter-Schlüssel ist hinterlegt (C9).
- Mindestens eine Person ist im Admin-Board angelegt und im Chat eingeblendet (C46).

## Schritte

1. Öffne `Hub › Werkzeuge › Companions`. Du siehst oben die Personenleiste mit bis zu fünf Tasten, jede mit LED in der Farbe der Person.
2. Prüfe die Freigabe: Steht „Companions nutzen nur Cloud-Modelle. „Online erlauben“ ist aus, es wird nichts gesendet.“, tippe auf „Online erlauben“. Du siehst die Meldung verschwinden. Der Schalter gilt für die ganze App.
3. Öffne das Menü „Einstellungen“ (oben) und trage den OpenRouter-Schlüssel ein; tippe auf „Schlüssel speichern“. Du siehst „API-Schlüssel ist hinterlegt.“ Es ist derselbe Schlüssel wie im Dashboard.
4. Wähle im Menü das Modell: „Modell wählen“, bei Bedarf „Modellliste laden“, oder trage die Modell-ID selbst ein. Du siehst das Modell unter der Antwort. Einstellbar ist es auch im Admin-Board, Reiter „Textmodell“ (C46).
5. Tippe auf die Taste einer Person. Du siehst ihren Verlauf und die LED leuchtet an.
6. Schreibe unten eine Nachricht und tippe auf „Senden“. Du siehst die Antwort und darunter Uhrzeit, Modell, Anbieter und „ZDR“ oder „ohne ZDR“.
7. Kopiere Text: Der Kopierknopf an einer Nachricht kopiert sie, das Kopiersymbol oben „Ganze Unterhaltung kopieren“ den ganzen Verlauf. Du siehst eine kurze Bestätigung.
8. Hänge ein Bild an: Tippe auf „+“ neben dem Eingabefeld. Du siehst das Bild als Vorschau über der Eingabe.
9. Sieh nach, was gesendet wurde: Tippe im Menü auf „Spickzettel ansehen“. Du siehst die letzte Anfrage, wie sie ans Modell ging (nur im Arbeitsspeicher, seit dem Öffnen der Seite).
10. Beginne neu: Tippe im Menü auf „Neu beginnen“ und noch einmal zur Bestätigung. Du siehst einen leeren Verlauf; Gedächtnis und Einstellungen bleiben.
11. Springe nach unten: Hast du hochgescrollt, erscheint mittig über der Eingabe ein Pfeil nach unten. Unter jeder Nachricht steht die Uhrzeit, Tage sind durch „Heute“, „Gestern“ oder das Datum getrennt.

## Datenschutz beim Senden

Vor dem Senden werden Namen aus den Personenlisten, Telefonnummern, E-Mail-Adressen und Anschriften ersetzt; Passwörter, PINs und Kontonummern werden gestrichen. Namen, die in keiner Liste stehen, werden nicht erkannt.

ZDR (Zero Data Retention) wird mit jeder Anfrage verlangt, solange es für die Person an ist: Dann dürfen nur Anbieter antworten, die nichts speichern. Gibt es keinen, fragt die Seite nach und wechselt nie still.

Achtung: Der Schalter „ZDR“ im Admin-Board hebt eine ZDR-Vorgabe in deinem OpenRouter-Konto nicht auf.

## Woran du erkennst, dass es geklappt hat

Unter deiner Nachricht erscheint die Antwort der Person mit Uhrzeit, Modell und Anbieter, und die Unterhaltung ist nach dem Neuladen noch da.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „Schalte zuerst „Online erlauben“ ein.“ | Der Schalter ist aus | Auf der Companion-Seite „Online erlauben“ antippen (oder im Dashboard unter „Verbindung & Datenschutz“, C9) |
| „Der API-Schlüssel fehlt oder wurde abgelehnt. Siehe Menü.“ | Kein oder falscher OpenRouter-Schlüssel | Im Menü den Schlüssel neu eintragen und speichern |
| „Wähle zuerst im Menü ein Modell.“ | Noch kein Textmodell gewählt | Menü › „Modell wählen“ |
| „Kein Anbieter hat dieses Modell mit ZDR. An einen Anbieter ohne ZDR ging nichts.“ | Für dieses Modell gibt es keinen ZDR-Anbieter | Ein anderes Modell wählen oder „Einmal ohne ZDR senden“ |
| „Das Modell hat keinen Text geliefert.“ | Die Antwort war leer | „Erneut senden“ oder anderes Modell |
| „Nicht gesendet: …“ | Der Dienst hat die Anfrage abgelehnt | Meldung lesen (zum Beispiel Guthaben leer) und beheben |
| „Keine Verbindung zu OpenRouter.“ | Kein Netz | Verbindung prüfen |
| Die Personenleiste ist leer | Keine Person im Chat eingeblendet | Im Admin-Board „Im Chat zeigen“ einschalten |

## Auch gesucht als

KI-Freund, Gesprächspartner, Rollenspiel, Persona, Chat mit Figur, Gespräch üben

## Typische Fragen

- Wie chatte ich mit einem Companion?
- Warum schreibt der Companion nicht zurück?
- Gehen meine Nachrichten ins Internet?
- Was bedeutet ZDR unter einer Antwort?
- Wie beginne ich eine Unterhaltung neu?

## Siehe auch

- C46 Companion einrichten
- C47 Gedächtnis, Aufräumen und Selbstmelden
- C48 Termine und Kalender
- C49 Bilder von Companions
- C9 Online-Modelle

## Stand und Status

Chat, Modellwahl, ZDR, Kopieren und Aufräumen am Gerät bestätigt (16.12.2026); Personenleiste mit festen Tasten, Pult-Design, Tagestrenner und Pfeil nach unten (18.12.2026) nur simuliert getestet (Status `beta`).
