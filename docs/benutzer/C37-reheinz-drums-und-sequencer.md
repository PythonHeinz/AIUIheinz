---
id: C37
typ: aufgabe
titel_de: ReHeinz: Beat mit dem 16-Step-Sequencer bauen
titel_en: ReHeinz: build a beat with the 16-step sequencer
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › ReHeinz
voraussetzungen: [A3]
tags: [werkzeug:reheinz, klang, drums, sequencer]
---

# ReHeinz: Beat mit dem 16-Step-Sequencer bauen

## Ziel

Du baust einen Drum-Beat aus sechs Spuren und spielst ihn im gewünschten Tempo. Alle Klänge entstehen im Gerät, es gibt keine Klangdateien und keine Anfrage nach außen.

## Wozu / wann

Für einen Rhythmus zum Üben, Skizzieren oder als Grundlage für ein späteres Stück. ReHeinz ist die Klangquelle für Sequenzen; Aufnehmen und Mischen übernimmt später heinzPAD. Der Acid-Bass, Effekte, 32 Muster, der Song-Modus und der Export folgen in den nächsten Stufen und sind in dieser Fassung noch nicht dabei.

## Voraussetzungen

- Keine. ReHeinz arbeitet ohne Netz und ohne Modell.

## Schritte

1. Öffne `Hub › Werkzeuge › ReHeinz`. Oben steht das Deck mit PLAY, dem Tempo (BPM), `−` und `+`, TAP, vier Schlag-Lampen, der Kit-Wahl und LEEREN. Darunter liegen sechs Spuren: KICK, SNARE, HAT (zu), OPEN HAT (offen), CLAP und RIM, jede mit 16 Schritten.
2. Tippe auf einen Spurnamen. Du hörst den Klang; beim ersten Tippen startet auch der Ton, vorher bleibt das Gerät stumm.
3. Tippe Schritte an: ein leuchtender Schritt spielt, ein dunkler schweigt. Vier Schritte ergeben einen Schlag.
4. Tippe PLAY. Ein grüner Rahmen läuft mit dem Ton über die Schritte, die Lampen zeigen die vier Schläge. Du kannst Schritte während des Spielens ändern.
5. **Tempo:** Ziehe auf der Tempoanzeige nach oben (schneller) oder unten (langsamer). Langsames Ziehen stellt fein ein, schnelles grob. Doppeltippen setzt 120 zurück. `−` und `+` ändern um 0,1. TAP viermal im Takt stellt das Tempo nach deinem Gefühl ein. Der Bereich ist 60,0 bis 180,0.
6. **Kit:** Wähle „808-Stil“ oder „909-Stil“. Der Klang wechselt sofort beim nächsten Schritt.
7. **Lautstärke und Stumm:** Jede Spur hat rechts einen Regler (nach oben ziehen = lauter, Doppeltippen = Standard), `M` für Stumm und `S` für Solo. Solo gewinnt gegen Stumm.
8. Unten links neben der Taktanzeige führt „Prüfstand“ zu einer Messseite für Entwickler (Takt, Audioformate). Für den Beat brauchst du sie nicht.
9. LEEREN fragt nach: ein zweites Tippen innerhalb von drei Sekunden löscht alle Schritte, die Kit-Wahl und das Tempo bleiben.

## Woran du erkennst, dass es geklappt hat

- Der grüne Rahmen und die Zahl über den Schritten laufen im Takt des Tons.
- Nach dem Neuladen der Seite sind Schritte, Tempo, Kit und Pegel noch da.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| Hinweis „PLAY oder einen Spurnamen antippen“ und kein Ton | Das Gerät weckt den Ton erst bei einer Berührung | PLAY oder einen Spurnamen antippen |
| Wiedergabe stoppt, Hinweis „im Hintergrund“ | Die App war nicht sichtbar (anderes Programm, Bildschirm gesperrt) | PLAY tippen; ReHeinz spielt bewusst nicht von allein weiter |
| Eine Spur bleibt stumm | `M` ist an oder bei einer anderen Spur ist `S` an | `M` oder `S` prüfen |
| Die Seite scrollt auf einem kleinen Gerät | Weniger als etwa 690 Pixel Höhe | Gerät hochkant halten; bei weniger Höhe darf die Seite scrollen |
| Hinweis „kein Web Audio“ | Der Browser kann keinen Ton erzeugen | Aktuellen Chrome verwenden |

## Auch gesucht als

Drumcomputer, Beat bauen, Schlagzeug, Acid, Groovebox, Step-Sequencer

## Typische Fragen

- Wie baue ich einen Beat in ReHeinz?
- Was ist ein 16-Step-Sequencer?
- Wie ändere ich das Tempo?

## Siehe auch

- A3
- C36 (heinzPAD: Tasten mit Klängen)

## Stand und Status

Stufe 1 von vier, nur simuliert getestet (Container, Chromium ohne Lautsprecher), nicht am Gerät (Status `beta`). Ungeprüft am Pixel 9 Pro: Klang der Drums, Gleichmäßigkeit des Takts, Bedienung der Regler mit dem Finger (Handytest RH1 in docs/HANDYTEST.md). Die Klangnamen „808-Stil“ und „909-Stil“ bezeichnen nur die Klangrichtung.
