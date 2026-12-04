---
id: C42
typ: aufgabe
titel_de: heinzPAD: vom Beat zum Song (erste Inbetriebnahme, Band-Workflow und Gitarren-Jam)
titel_en: heinzPAD: from beat to song (first start, band workflow and guitar jam)
stand: 2026-12-03 (Version 1.0)
status: in-arbeit
pfad: Hub › Werkzeuge › heinzPAD
voraussetzungen: [C36]
tags: [werkzeug:heinzpad, sequencer, looper, song, gitarre, jam]
---

# heinzPAD: vom Beat zum Song (erste Inbetriebnahme, Band-Workflow und Gitarren-Jam)

## Ziel

Du baust in heinzPAD einen Beat und einen Bass, nimmst Gitarre und Gesang auf, lässt eine KI-Begleitung dazu spielen und legst alles als Spuren in den Song. Oder du schnallst die Gitarre um und jammst direkt im Looper.

## Wozu / wann

Für Ideen, Skizzen und Übungsrunden auf dem Handy. Alles läuft auf dem Gerät. Nur die KI-Begleitung braucht „Online erlauben“ und einen Google-Schlüssel (Einstellungen → Schlüssel); sie kostet je Anfrage wenige Cent, der Preis steht vor dem Erzeugen auf dem Knopf.

## Voraussetzungen

- Heinz UI läuft (C36 kennt die Pads). Ohne weitere Einrichtung klappen Beat, Bass, Aufnahme und Song.
- Mikrofon erlauben, wenn du aufnimmst. Für Gitarre am besten Kopfhörer tragen, damit die Wiedergabe nicht ins Mikrofon läuft.

## Schritte

**Erste Inbetriebnahme (einmal, etwa 3 Minuten)**

1. Öffne `Hub › Werkzeuge › heinzPAD`. Stelle oben das BPM ein (− und +, oder viermal TAP im Rhythmus). Schalte SNAP ein, damit alles auf dem Takt einrastet.
2. Tippe auf eine leere Taste, wähle im Editor die Quelle „Synth“ und tippe „Kit auf freie Tasten“. Danach „12 Töne auf freie Tasten“ für den Bass. Du hast jetzt Schlagzeug und Bass ohne Datei und ohne Internet.

**Workflow A: Band bauen**

3. **Beat:** Oben „Sequencer“ tippen. Jede belegte Taste ist eine Zeile mit 16 Schritten. Tippe Schritte an oder wische über sie (Kick, Snare, Hat). Gedrückt halten schaltet die Anschlagstärke eines Schritts weiter. PLAY spielt den Takt. Im Hochformat blätterst du mit waagerechtem Wischen zwischen Takt 1 und 2. Möchtest du mehrere Schritte in einem Zug setzen, schalte MALEN ein und ziehe über die Schritte.
4. **Bass:** Tippe bei der Bass-Taste auf ♪ (Melodie-Spur), wähle unten eine Note und setze sie auf die Schritte. Eine andere Note auf einem gesetzten Schritt ändert nur den Ton. Tonhöhen kannst du auch nachträglich ändern: „AUSWAHL“, Schritte wählen, dann −12 / −1 / +1 / +12.
5. Mehrere Patterns (P01, P02 …): Auswahlfeld im Sequencer. Während PLAY läuft, wechselt es mit SNAP am Taktende (das Feld blinkt), ohne SNAP sofort.
6. **Looper:** Oben „Looper“ tippen. Stelle „Takte“ (1, 2, 4, 8) und den Vorlauf ein. **Gitarre:** REC bei Spur 2 tippen, nach dem Vorlauf spielen. Die Spur schleift danach. Tippe „→ IN SONG-SPUR“ (oder „→ AUF PAD LEGEN“), das legt die Aufnahme als Clip ab.
7. **Gesang:** Spur 2 hält nur eine Aufnahme. Hast du die Gitarre abgelegt, tippe „Aufnahme löschen“ und nimm den Gesang mit REC auf; dann ebenfalls „→ IN SONG-SPUR“.
8. **KI-Begleitung:** Stelle bei Spur 3 die **Tonart** ein („Auto“ nimmt sie aus deiner Aufnahme, sonst gilt A-Moll) und bei Spur 2 die **Takte**. Wähle das **Instrument** in der Liste neben dem Generieren-Knopf und tippe dann „KI-Vorschlag generieren“. Die Vorschau läuft im Takt des Sequencers. Das ▶ in der Vorschau oder das obere PLAY startet Vorschau und Sequencer gemeinsam. Passt die Länge nicht, tippe bei „Takte anpassen“ 1, 2, 4 oder 8 (die Marken lassen sich auch ziehen, SNAP rastet ein). Passt das Tempo nicht, tippe „AUF TAKT DEHNEN“ (bis ±25 %, die Tonhöhe ändert sich mit). Dann „→ IN SONG-SPUR“ oder „→ AUF PAD LEGEN“.
9. Mit RESAMPLE (Spur 1) frierst du das laufende Sequencer-Pattern als Audio-Loop ein, falls du Beat und Bass als eine Spur brauchst.
10. **Song:** Oben „Song“ tippen. Spur 1 ist die Pattern-Kette: Schalte „KETTE“ ein und tippe Patterns an, sie hängen sich nacheinander an (P01×2 → P02). Clips (Gitarre, Gesang, KI) wählst du unten in der Palette und tippst dann den Takt in Spur 2 bis 8. Halte einen Block gedrückt für ◀ ▶ (verschieben), DUPLIZIEREN und ENTFERNEN; zweimal tippen öffnet das Pattern oder den Clip. Zoom mit − / + oder zwei Fingern.
11. Startmarke setzen (Takt oben antippen) und Play drücken: Du hörst alle Spuren zusammen. Die Infozeile am Block zeigt, wenn ein Pattern keinen Klang hat oder stumm ist.

**Workflow B: Gitarrist, direkt losjammen**

12. Öffne den Looper, stelle „Takte“ auf 4 und den Vorlauf auf 0 oder 1. Tippe bei Spur 2 auf REC, schnall dir die Gitarre um und spiele die erste Runde. Sie läuft sofort als Schleife.
13. Spiele darüber. Möchtest du Rhythmus dazu, tippe bei Spur 3 „✨ Passende Begleitung“ (online) oder schalte den Beat ein (Spur 1 / Sequencer). Gefällt dir die Runde nicht: „Aufnahme löschen“ und neu aufnehmen.

## Woran du erkennst, dass es geklappt hat

- Beat und Bass laufen im Sequencer hörbar im BPM.
- Nach REC schleift die Spur, die Wellenform erscheint, „→ IN SONG-SPUR“ ist antippbar.
- Im Song erscheinen farbige Blöcke; Play spielt alle Spuren zusammen ab.
- Alles ist nach dem Neuladen noch da.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| Pattern-Block im Song bleibt still | Taste im Pattern hat keinen Klang oder Spur ist stumm | Block gedrückt halten: Die Infozeile nennt den Grund. Im Sequencer Klang belegen oder Stumm lösen. |
| Aufnahme leise oder verrauscht | Mikrofon zu weit weg oder Wiedergabe im Mikrofon | Kopfhörer benutzen, Aufnahme wiederholen. |
| KI-Begleitung lässt sich nicht erzeugen | „Online erlauben“ aus oder kein Schlüssel | Einstellungen → Schlüssel, „Online erlauben“ einschalten. |
| Beat und Aufnahme laufen auseinander | Takte oder BPM zwischen den Aufnahmen geändert | BPM festlegen, bevor du aufnimmst; SNAP einschalten. |
| Zwei Spuren aufgenommen, eine fehlt | Spur 2 hält nur eine Aufnahme | Erste Aufnahme mit „→ IN SONG-SPUR“ ablegen, dann neu aufnehmen. |

## Auch gesucht als

Beat bauen, Looper-Jam, Gitarre aufnehmen, Song bauen, Loop-Station, Begleitung, Groovebox am Handy

## Typische Fragen

- Wie baue ich einen Beat und einen Bass in heinzPAD?
- Wie nehme ich Gitarre und Gesang auf und bringe beides in den Song?
- Wie jamme ich direkt mit der Gitarre ohne Vorbereitung?
- Wie bringe ich die KI-Begleitung in den Song?
- Warum höre ich bei einem Block im Song nichts?

## Siehe auch

- C36 (Pads, Klänge, Synth)
- C41 (Gitarre stimmen mit tunaHeinz)

## Stand und Status

Stand 03.12.2026 (Etappen A bis G des Bedienkonzepts). Nur simuliert getestet (Playwright), noch nicht am Pixel 9 Pro bestätigt. Ungeprüft am Gerät: Timing und Schnitt bei RESAMPLE, Latenz der Gitarrenaufnahme, KI-Begleitung mit echter Erzeugung, Zwei-Finger-Zoom im Song.
