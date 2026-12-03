---
id: C41
typ: aufgabe
titel_de: "tunaHeinz: Gitarre und Ukulele stimmen"
titel_en: "tunaHeinz: tune your guitar or ukulele"
stand: 2026-12-03 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › tunaHeinz
voraussetzungen: [A3]
tags: [werkzeug:tunaheinz, gitarre, stimmen, tuner, mikrofon, bezugston]
---

# tunaHeinz: Gitarre und Ukulele stimmen

## Ziel

Du stimmst eine Gitarre oder Ukulele mit dem Handy. tunaHeinz hört über das Mikrofon zu, zeigt auf einer Nadelskala mit LED, ob die Saite zu tief, zu hoch oder gestimmt ist, und markiert auf der Kopfplatte die passende Mechanik.

## Wozu / wann

Vor dem Spielen, beim Aufziehen neuer Saiten oder unterwegs ohne Netz. Das Werkzeug braucht weder Netz noch Modell. Es nimmt nichts auf und sendet nichts: der Ton wird nur im Moment des Hörens ausgewertet und sofort verworfen.

## Voraussetzungen

- Ein Mikrofon am Handy und die Erlaubnis dafür (der Browser fragt beim ersten Start).
- Eine ruhige Umgebung; Saite einzeln anschlagen.

## Schritte

1. Öffne `Hub › Werkzeuge › tunaHeinz` und tippe **START**. Erlaube beim ersten Mal das Mikrofon.
2. Modus **AUTOMATIK**: Schlage eine Saite an. Die App erkennt die nächste Saite selbst; die Mechanik auf der Kopfplatte leuchtet, die Nadel zeigt die Abweichung in Cent.
3. Drehe an der Wirbelmechanik, bis die LED grün leuchtet und „Gestimmt“ steht (Abweichung bis 5 Cent). Gelb heißt bis 20 Cent daneben, rot mehr.
4. Modus **MANUELL**: Tippe zuerst die Mechanik der Saite an, die du stimmen willst; dann hört die App nur auf diese Saite.
5. **INSTRUMENT** (unten): Gitarre, Ukulele (G C E A), Ukulele Low G oder Bariton-Ukulele (D G H E) wählen. Die Kopfplatte zeigt dann vier Mechaniken; die Auswahl bleibt gespeichert. Bei der Ukulele ist das G höher als das C (wiederkehrende Stimmung); die Anzeige folgt der Spielreihenfolge G C E A.
6. **BEZUGSTON** (Standard 440 Hz): mit − und + von 400 bis 480 Hz in 1-Hz-Schritten ändern, zum Beispiel für 432 Hz oder 442 Hz.
7. Die Taste **HOLZ / HELL** wechselt das Aussehen (Nussbaum oder hell). Die Sprache folgt dem Schalter EN / DE oben rechts.
8. Tippe **STOPP**, wenn du fertig bist. Das Mikrofon wird dann freigegeben; das geschieht auch, wenn du die App in den Hintergrund legst.

## Woran du erkennst, dass es geklappt hat

- Nach dem Anschlagen steht der Notenname groß in der Mitte und die Nadel bewegt sich.
- Bei gestimmter Saite leuchtet die LED grün und „Gestimmt“ erscheint.
- Bezugston, Modus und Aussehen sind beim nächsten Öffnen noch so eingestellt.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Mikrofonzugriff verweigert“ | Die Erlaubnis wurde abgelehnt | In den Browser-Einstellungen für die Seite das Mikrofon erlauben, dann noch einmal START |
| „Mikrofon wird von einer anderen App benutzt“ | Eine andere App hält das Mikrofon | Andere App schließen, START erneut tippen |
| „Mikrofon braucht eine sichere Seite“ | Die Seite wird nicht über localhost oder https geöffnet | Über `http://localhost:3000` auf dem Handy öffnen |
| Nadel springt oder nichts passiert | Zu leise oder zu viel Umgebungslärm | Näher ans Mikrofon, Saite kräftiger anschlagen, andere Saiten abdämpfen |
| Falsche Saite erkannt | Im Automatikmodus wird die nächstliegende Saite gewählt | Auf MANUELL wechseln und die Mechanik antippen |

## Auch gesucht als

Gitarrentuner, Stimmgerät, Gitarre stimmen, Stimmen, Kammerton, 440 Hz, 432 Hz, Gitarren Heinz

## Typische Fragen

- Wie stimme ich meine Gitarre mit dem Handy?
- Wie ändere ich den Bezugston?
- Warum zeigt die App „H“ statt „B“?
- Nimmt die App mein Spiel auf?

## Siehe auch

- A3 (offline und Datenschutz)

## Stand und Status

Seit 03.12.2026 Werkzeug im Hub (Status `beta`), übernommen aus der eigenständigen App „Gitarren Heinz“ (die weiter bestehen bleibt). Alles nur simuliert getestet (synthetische Töne, Fake-Mikrofon im Browser); die Tonerkennung an der echten Gitarre am Handy ist noch nicht bestätigt (Handytest TU1). Die deutsche Beschriftung der Saite B lautet H.
