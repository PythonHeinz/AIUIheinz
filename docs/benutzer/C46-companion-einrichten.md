---
id: C46
typ: aufgabe
titel_de: Companion einrichten im Admin-Board
titel_en: Set up a companion in the admin board
stand: 2026-12-29 (Version 1.1)
status: beta
pfad: Hub › Einrichten › Companion Admin-Board
voraussetzungen: [C9]
tags: [werkzeug:companion, companion, admin-board, persönlichkeit, regler, smart-assistent]
---

# Companion einrichten im Admin-Board

## Ziel

Du hast eine neue Person angelegt, ihr Wesen, Wissen und Verhalten eingestellt und sie im Chat eingeblendet.

## Wozu / wann

Im Admin-Board pflegst du jede Person: wer sie ist, was sie weiß, wie sie schreibt und welches Modell sie nutzt. Alles ist Text, Schalter und Regler, kein Programmieren nötig. Die Daten bleiben auf deinem Gerät.

## Voraussetzungen

- Das Admin-Board braucht kein Netz. Zum Chatten brauchst du „Online erlauben“ und einen OpenRouter-Schlüssel (C45, C9).

## Schritte

1. Öffne `Hub › Einrichten › Companion Admin-Board`. Du siehst oben das Pult mit den Personen als Tasten und einen Steuerblock der gewählten Person.
2. Tippe links auf „Neu“. Du siehst „Sicher?“ in Rot; tippe ein zweites Mal innerhalb von vier Sekunden. Du siehst eine neue Person mit den Standardwerten; im Chat ist sie noch nicht eingeblendet (Schritt 13).
3. Wähle eine Person durch Antippen ihrer Taste. Du siehst die Reiter in einem Raster: Persönlichkeit, Leben, Wissen, Personen, Gedächtnis, Verhalten, Textmodell und Bilder.
4. Lege im Reiter „Persönlichkeit“ den Namen fest. Wähle „Figur (darf erfinden)“ oder „Ich selbst (antwortet wie ich)“. Du siehst die Felder Kern, Vorgeschichte, Das Gegenüber, Wesen, Sprechweise, Beispiele, Wissensgrenzen, Beziehung, Regeln, Wünsche, Tabus, Erste Nachricht und Stoppwort. „Erste Nachricht“ eröffnet eine neue Unterhaltung; leer heißt: du fängst an.
5. Tippe ein Feld an und schreibe. Du siehst ein Blatt von unten mit Textfeld, „Abbrechen“ und „Speichern“. Gespeichert wird auf dem Gerät („Gespeichert ✓“).
6. Lass dir von einem anderen Modell helfen: Tippe im Reiter „Persönlichkeit“ in der Karte „Person als Text (JSON)“ auf „Smart-Assistent kopieren“ und gib den Text einem KI-Chat deiner Wahl. Du erzählst ihm von der Person, es führt ein kurzes Interview mit Fragen nach typischen Szenen und Widersprüchen statt nach Eigenschaften und schickt dir am Ende einen Codeblock. „Anweisung kopieren“ gibt die kürzere Fassung ohne Interview. Ohne Umweg geht es direkt in der App: Die Karte beginnt mit „Mit Modell erstellen“. Wähle „Cloud (Standardmodell)“ oder „Auf diesem Gerät (LiteRT-LM)“, beschreibe die Person in wenigen Sätzen und tippe auf „Mit Modell ausfüllen“. Du siehst den Entwurf im Feld darunter; gespeichert wird erst mit „Übernehmen“. Cloud nutzt das Modell aus „Standard für neue Personen“ (sonst das der Person) mit seiner ZDR-Einstellung; lokal läuft in vier kurzen Schritten und braucht `litert-lm serve --cors-origin http://localhost:3000` in Termux.
7. Füge die Antwort ein: Tippe auf „Aus Zwischenablage einfügen“ (oder füge in das Feld „Antwort mit JSON einfügen“ ein) und dann auf „Übernehmen“. Du siehst „Übernommen.“ Gefüllte Angaben ersetzen die vorhandenen; bei einer schon ausgefüllten Person musst du zur Bestätigung noch einmal tippen („Nochmal tippen: … überschreiben“).
8. Stelle den Ton über Regler ein: Im Reiter „Verhalten“ stehen unter „Wesen“ und „Verhalten“ Regler, zum Beispiel zurückhaltend ↔ anhimmelnd, sanft ↔ frech, ernst ↔ albern, kurze ↔ lange Nachrichten, keine ↔ viele Emojis. Jede Stufe (1 bis 5) hat einen Satz, den du ändern kannst; dieser Satz geht ans Modell. „Eigenen Regler hinzufügen“ legt weitere an. Über den Reglern des Blocks „Wesen“ steht ein Pad für „sanft ↔ frech“ (waagerecht) und „nachgiebig ↔ eigensinnig“ (senkrecht): Ziehe den Griff, beide Regler springen auf die fünf Stufen und werden beim Loslassen gespeichert. Bewegst du einen der beiden Regler von Hand, wandert der Griff mit.
9. Setze Schalter im Reiter „Verhalten“: „Darf erfinden“, „Darf vergessen“, „Meldet sich von selbst“, „Darf schmollen“, „Bleibt im Gespräch“, „Merkt sich selbst“ (C47) und „Termine erkennen“ (Standard aus, C48).
10. Trage im Reiter „Wissen“ Themen ein, die die Person kennt; „Immer mitschicken“ geht mit jeder Nachricht mit. Im Reiter „Personen“ stehen Menschen, die sie kennt, mit „Wer ist das“ und Notizen. Im Reiter „Leben“ stehen Wochenplan und Handlungsbögen (Geschichten mit Anfang und Ende; halte fest, was schon erzählt ist).
11. Wähle das Textmodell im Reiter „Textmodell“: Tippe auf die Modellzeile. Du siehst ein Suchblatt mit den Vermittler-Chips oben und der Liste, die beim Öffnen von selbst lädt, wenn „Online erlauben“ an und der Schlüssel da ist. Eine Kennung kannst du auch selbst eintragen. Hier stellst du auch Temperatur und „Nachdenken“ ein sowie ZDR (C45).
12. Setze „Standard für neue Personen“, damit eine neue Person gleich das Standardmodell bekommt.
13. Blende die Person im Chat ein: Schalte im Steuerblock „Im Chat zeigen“ ein. Im Chat sind höchstens fünf Personen; ist die Grenze erreicht, meldet das Board „Im Chat sind schon fünf. Blende zuerst einen aus.“ Du siehst die Taste in der Personenleiste des Chats.
14. Kenne den Eintrag „Me“: Er ist immer da, antwortet wie du, erfindet nichts und lässt sich nicht löschen. Im Reiter „Personen“ stehen bei ihm Menschen aus deinem Leben.

## Woran du erkennst, dass es geklappt hat

Die Person erscheint in der Personenleiste des Chats, und ihre erste Antwort passt zu dem, was du eingestellt hast. Im Admin-Board steht unten der Speicherstand.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „Kein lesbares JSON gefunden. Lass das Modell den ganzen Codeblock erneut ausgeben.“ | Die Antwort enthält keinen vollständigen Codeblock | Das andere Modell den ganzen Codeblock noch einmal schreiben lassen |
| „Übernommen, aber der Text war abgeschnitten …“ | Die Antwort war zu lang | Nur den fehlenden Teil als JSON anfordern und auch einfügen |
| „Kein Zugriff auf die Zwischenablage. Erlaube ihn oder füge ins Feld ein.“ | Das Handy blockiert die Zwischenablage | Den Text ins Feld „Antwort mit JSON einfügen“ einfügen |
| „Im Chat sind schon fünf. Blende zuerst einen aus.“ | Fünf Personen sind schon eingeblendet | Bei einer anderen „Im Chat zeigen“ ausschalten |
| Eine Person fehlt im Chat | Sie ist ausgeblendet oder archiviert | „Im Chat zeigen“ oder aus dem Archiv holen (C50) |
| Eine Auswahl springt zurück | Der Speicher meldet ein Problem | Das Board meldet es unten; neu laden und erneut wählen |

## Auch gesucht als

Person anlegen, Figur erstellen, Persönlichkeit einstellen, Regler, Charakter, Smart-Assistent, Prompt für Companion

## Typische Fragen

- Wie lege ich einen neuen Companion an?
- Wie lasse ich mir von einer KI beim Ausfüllen helfen?
- Wie stelle ich ein, wie frech oder wortkarg die Person ist?
- Wie wähle ich das Modell für eine Person?
- Wie blende ich eine Person im Chat ein oder aus?

## Siehe auch

- C45 Mit einer Person chatten
- C47 Gedächtnis, Aufräumen und Selbstmelden
- C48 Termine und Kalender
- C49 Bilder von Companions
- C50 Person sichern, archivieren und löschen

## Stand und Status

Felder, Regler, Person als Text, Textmodell und Schalter am Gerät bestätigt (16.12.2026); das neue Pult mit Reiterraster, der Smart-Assistent mit Interview, das Suchblatt für Modelle und das Eingabeblatt (18.12.2026) und „Mit Modell ausfüllen“ (20.12.2026) und das Pad für frech und eigensinnig (29.12.2026) nur simuliert getestet (Status `beta`).
