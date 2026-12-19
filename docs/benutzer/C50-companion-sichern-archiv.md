---
id: C50
typ: aufgabe
titel_de: Companion: Person sichern, archivieren, mit PIN sperren und löschen
titel_en: Companion: back up, archive, lock with a PIN and delete a person
stand: 2026-12-20 (Version 1.1)
status: beta
pfad: Hub › Einrichten › Companion Admin-Board
voraussetzungen: [C46]
tags: [werkzeug:companion, companion, sichern, archiv, pin, löschen, vergessen, tablet, austausch]
---

# Companion: Person sichern, archivieren, mit PIN sperren und löschen

## Ziel

Du sicherst eine Person in eine Datei, legst sie ins Archiv (auf Wunsch mit PIN-Sperre) oder löschst sie.

## Wozu / wann

Die Daten der Companions liegen im Browserspeicher deines Geräts. Eine Datei je Person schützt vor Verlust und erlaubt den Umzug. Das Archiv nimmt Personen aus dem Chat, ohne sie zu löschen. Die PIN ist ein Sichtschutz gegen Mitleser, keine Verschlüsselung.

## Voraussetzungen

- Eine angelegte Person im Admin-Board (C46). Für den Eintrag „Me“ gibt es kein Löschen.

## Schritte

1. Öffne `Hub › Einrichten › Companion Admin-Board` und wähle die Person. Über den Karten siehst du den Steuerblock mit den Tasten Chat, Sichern, Laden, Archiv, Vergessen und Löschen.
2. Sichere die Person: Tippe auf „Sichern“. Du bekommst eine Datei mit der Person, ihrem Gedächtnis (Zusammenfassung, Chronik, Erinnerungen) und der Unterhaltung, ohne Bilder.
3. Spiele sie wieder ein: Tippe auf „Laden“ und wähle die Datei. Du siehst die Person wieder, so wie sie gesichert wurde.
4. Gib die Person weiter ohne Gespräch: Tippe in der Karte „Person als Text (JSON)“ auf „Person kopieren“ (mit Gedächtnis) oder „Ohne Gedächtnis kopieren“. Du siehst „Kopiert, … Zeichen“.
5. Lege die Person ins Archiv: Tippe auf „Archiv“. Du siehst sie aus der Personenleiste und aus dem Chat verschwinden; im Archiv ist sie erhalten. Mit „Holen“ (im Archiv) kommt sie zurück.
6. Öffne das Archiv: Tippe am Ende des Pults auf „Archiv“. Du siehst die archivierten Personen; „Zurück“ führt zum Pult. Ist es leer, steht dort „Das Archiv ist leer.“
7. Sperre das Archiv mit einer PIN: Tippe im Archiv auf „PIN festlegen“ und gib vier Ziffern ein. Du siehst „PIN gespeichert.“ Beim nächsten Öffnen erscheint „Das Archiv ist gesperrt. Gib die vierstellige PIN ein.“ mit „Entsperren“. „Zurück“, Neuladen und der Aufruf über die Adresse mit `#Person` sperren es wieder. Ändern („PIN ändern“) und Entfernen („PIN entfernen“, zweimal tippen) kannst du sie im entsperrten Archiv.
8. Verberge das Archiv im Chat: Schalte im Menü der Chatseite „Archiv verbergen“ ein. Archivierte Personen verschwinden aus dem Chat; das ist nur ein Sichtschutz, nichts wird verschlüsselt.
9. Lösche alles Gelernte, aber nicht die Person: Tippe auf „Vergessen“ (zweimal tippen). Verlauf, Zusammenfassung und alle Erinnerungen sind weg; Persönlichkeit, Wissen, Personen und Regler bleiben.
10. Lösche die Person ganz: Tippe auf „Löschen“. Du siehst die Taste rot und die Frage „Nochmal tippen: „Name“ mit allem löschen“; tippe in vier Sekunden ein zweites Mal. Die Person ist weg.
11. Nimm deine Companions auf das andere Gerät mit: Tippe im Pult auf „Alle Companions bereitstellen“ (oder im Hub unter „Einrichten“ bei „Austausch mit dem anderen Gerät“ auf „Bereitstellen“). Am anderen Gerät tippst du im Admin-Board auf „Vom anderen Gerät holen“ und dann bei jeder Person auf „Übernehmen“; eine Person, die es dort schon gibt, ersetzt du mit einem zweiten Tipp. Es reist nur Text mit den Gesprächen; Bilder, das Archiv und die PIN bleiben, wo sie sind. Das Tablet muss dafür das Handy erreichen.

Achtung: Eine gesicherte Datei enthält Gespräche im Klartext. Lege sie nie in ein Repository und nie in einen Cloud-Ordner.

Achtung: Löschen und Vergessen lassen sich nicht rückgängig machen. Sichere vorher.

## Woran du erkennst, dass es geklappt hat

Eine Sicherung liegt als Datei in deinen Downloads. Archivierte Personen fehlen im Chat und stehen im Archiv. Nach dem Löschen ist die Taste aus dem Pult verschwunden.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „Sicher?“ in Rot, dann nichts | Das zweite Tippen kam nach vier Sekunden | Noch einmal tippen und innerhalb von vier Sekunden bestätigen |
| „Falsche PIN.“ | Falsche Ziffern eingegeben | Die vierstellige PIN noch einmal eingeben und auf „Entsperren“ tippen |
| „Die PIN braucht genau vier Ziffern.“ | Beim Festlegen zu kurz oder zu lang | Genau vier Ziffern eingeben |
| Eine archivierte Person fehlt im Chat | Das ist so gewollt | Im Archiv „Holen“ antippen |
| Die Sicherung enthält keine Bilder | Bilder bleiben bewusst draußen | Gute Bilder von Hand herunterladen (C49) |

## Auch gesucht als

Backup, Person exportieren, Archiv, PIN, Sperre, Companion löschen, alles vergessen, Person wiederherstellen

## Typische Fragen

- Wie sichere ich einen Companion?
- Wie lege ich eine Person ins Archiv?
- Wie sperre ich das Archiv mit einer PIN?
- Wie lösche ich einen Companion ganz?
- Wie spiele ich eine Sicherung wieder ein oder nehme Companions aufs Tablet mit?

## Siehe auch

- C46 Companion einrichten
- C47 Gedächtnis, Aufräumen und Selbstmelden
- C22 Sichern und umziehen

## Stand und Status

Sicherung je Person (Sichern, Laden) am Gerät bestätigt (16.12.2026); Archiv mit PIN und die neuen Tasten im Steuerblock (18.12.2026) sowie der Austausch Handy/Tablet (20.12.2026) nur simuliert getestet (Status `beta`).
