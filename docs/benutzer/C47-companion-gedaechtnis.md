---
id: C47
typ: aufgabe
titel_de: Companion: Gedächtnis, Aufräumen und Selbstmelden
titel_en: Companion: memory, tidying up and writing first
stand: 2026-12-18 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › Companions › Einstellungen
voraussetzungen: [C45, C46]
tags: [werkzeug:companion, companion, gedächtnis, erinnerung, aufräumen, nachholen]
---

# Companion: Gedächtnis, Aufräumen und Selbstmelden

## Ziel

Du weißt, was sich eine Person merkt, kontrollierst ihr Gedächtnis, räumst lange Unterhaltungen auf und stellst ein, ob sie sich von selbst meldet.

## Wozu / wann

Lange Gespräche passen nicht ganz ans Modell. Darum fasst ein Gedächtnis-Lauf das Bisherige zusammen und hält Erinnerungen fest; ans Modell gehen nur Gedächtnis und die letzten rund 20 Nachrichten. Du entscheidest, was bleibt. Das Gedächtnis liegt auf deinem Gerät.

## Voraussetzungen

- Eine eingerichtete Person (C46) und „Online erlauben“ mit OpenRouter-Schlüssel (C45). Der Gedächtnis-Lauf ist eine zusätzliche Anfrage an das Modell der Person.

## Schritte

1. Lass die Person selbst merken: Im Admin-Board, Reiter „Verhalten“, steht der Schalter „Merkt sich selbst“. Etwa alle 20 Nachrichten fasst das Modell zusammen und schlägt Erinnerungen vor (eine zusätzliche Anfrage). Du siehst nach dem Lauf „Gemerkt, neue Einträge: …“.
2. Löse den Lauf von Hand aus: Tippe im Menü „Einstellungen“ der Chatseite auf „Jetzt merken“. Du siehst „Merkt sich …“ und danach das Ergebnis; steht „Das Gedächtnis ist auf dem Stand.“, gibt es nichts Neues.
3. Prüfe das Gedächtnis: Öffne im Admin-Board den Reiter „Gedächtnis“. Du siehst „Aktueller Stand“ (wo wer ist und was gerade läuft; geht immer mit), „Zusammenfassung“, „Chronik“ und „Erinnerungen“ als lesbare Karten.
4. Gib Erinnerungen frei: Darf die Person nichts erfinden („Darf erfinden“ aus), warten neue Vorschläge auf deine Freigabe („Neue Vorschläge: …“). Setze an der Karte den Haken „Freigegeben“. Nur Freigegebenes wird genutzt.
5. Korrigiere von Hand: Ändere Art (Fakt oder Album), Datum, Stichwörter und Gewicht (1 bis 5) einer Erinnerung, oder entferne sie. Mit „Erinnerung hinzufügen“ legst du eigene an. Die Chronik hält wichtige Stationen eurer Geschichte; der Lauf ergänzt sie nur, schreibt sie nie um.
6. Suche im Gedächtnis: Tippe auf das Suchfeld („Gedächtnis durchsuchen“). Du siehst die Treffer, „Alle Treffer entfernen“ löscht sie.
7. Räume die Unterhaltung auf: Tippe im Menü auf „Unterhaltung durchsuchen und aufräumen“. Du siehst ein Blatt mit Suche; einzelne Nachrichten löschst du mit „Löschen“ und einem zweiten Tipp.
8. Lösche Ältere: Wähle „Älter als … Tage“ und tippe auf „… Nachrichten löschen“ (zweimal tippen). Die neuesten 10 Nachrichten bleiben immer, das Gedächtnis bleibt, wie es ist.
9. Baue das Gedächtnis neu auf: Tippe auf „Gedächtnis neu aufbauen“ und noch einmal zur Bestätigung. Das Modell liest die ganze Unterhaltung noch einmal (mehrere Anfragen, mit Kosten); Zusammenfassung und Stand werden neu geschrieben, vorhandene Erinnerungen bleiben, Ähnliches kommt nicht doppelt hinein. Du siehst „Liest … 1 von n“ und am Ende „Neu aufgebaut: … neue Einträge“.
10. Lass die Person sich melden: Schalte im Reiter „Verhalten“ „Meldet sich von selbst“ ein. Warst du 6 Stunden oder länger weg, hat die Person beim Öffnen des Chats ein paar Nachrichten geschrieben (je länger du weg warst, desto mehr, nie nachts, höchstens so viele, wie der Regler „von selbst“ erlaubt; nach 3 unbeantworteten Nachrichten schweigt sie). Das kostet eine zusätzliche Anfrage beim Öffnen.
11. Vergiss alles Gelernte, ohne die Person zu verlieren: Tippe im Steuerblock des Admin-Boards auf „Vergessen“ (zweimal tippen). Das löscht Verlauf, Zusammenfassung und alle Erinnerungen; Persönlichkeit, Wissen, Personen und Regler bleiben.

## Woran du erkennst, dass es geklappt hat

Nach dem Lauf stehen im Reiter „Gedächtnis“ neue Karten, die Zusammenfassung ist aktualisiert, und die Person erinnert sich im Chat an Früheres. Nach dem Aufräumen ist der Verlauf kürzer.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „Nicht gemerkt: …“ | Die Anfrage ist gescheitert (kein Netz, Schlüssel, Guthaben) | Meldung lesen, beheben, „Jetzt merken“ noch einmal |
| „… Nachrichten noch nicht im Gedächtnis.“ | Der Lauf ist nach einem Fehler offen geblieben | „Jetzt merken“ antippen |
| Die Person kennt eine Erinnerung nicht | Sie ist nicht freigegeben oder als überholt markiert | An der Karte „Freigegeben“ setzen; „Überholt“ wird nicht mitgeschickt |
| „Braucht das Modell der Person, die Online-Freigabe und den OpenRouter-Schlüssel.“ | „Gedächtnis neu aufbauen“ ohne Netzfreigabe | „Online erlauben“ einschalten und Schlüssel hinterlegen |
| Die Person meldet sich nicht | Schalter aus, unter 6 Stunden weg, Nacht oder schon 3 unbeantwortete | Schalter „Meldet sich von selbst“ prüfen und antworten |

## Auch gesucht als

Erinnerung, vergessen, Zusammenfassung, Chronik, Verlauf löschen, Unterhaltung aufräumen, meldet sich von selbst, Nachrichten nachholen

## Typische Fragen

- Wie merkt sich ein Companion etwas?
- Wie sehe und ändere ich, was die Person über mich weiß?
- Wie lösche ich alte Nachrichten?
- Wie lasse ich die Person von selbst schreiben?
- Wie lösche ich das Gedächtnis, ohne die Person zu löschen?

## Siehe auch

- C45 Mit einer Person chatten
- C46 Companion einrichten
- C50 Person sichern, archivieren und löschen

## Stand und Status

Gedächtnis-Lauf, Aufräumen, Nachholnachrichten, Beispieldialoge und Steckbrief am Gerät bestätigt (16.12.2026); das neue Aussehen der Reiter (18.12.2026) nur simuliert getestet (Status `beta`).
