---
id: C36
typ: aufgabe
titel_de: heinzPAD: Tasten mit eigenen Klängen, Aufnahmen und KI-Klängen belegen
titel_en: heinzPAD: fill pads with your own sounds, recordings and AI sounds
stand: 2026-12-01 (Version 1.0)
status: in-arbeit
pfad: Hub › Werkzeuge › heinzPAD
voraussetzungen: [A3]
tags: [werkzeug:heinzpad, klang, pad, lyria]
---

# heinzPAD: Tasten mit eigenen Klängen, Aufnahmen und KI-Klängen belegen

## Ziel

Du belegst Tasten mit Klängen und spielst sie auf dem Handy: einmal, solange du hältst, als Schleife oder als Ein/Aus-Taste. Du speicherst die Belegung als Set und gibst sie weiter.

## Wozu / wann

Für Geräusche, kurze Musikschnipsel, Rhythmen oder einen Klangteppich, den du von Hand abrufst. Alles bleibt auf dem Gerät. Nur die Funktion „KI-Klang“ sendet eine Anfrage, und nur wenn du „Online erlauben“ eingeschaltet hast.

## Voraussetzungen

- Für eigene Dateien und Aufnahmen: keine.
- Für KI-Klänge: „Online erlauben“ ist an und ein Google-Schlüssel ist gespeichert (Einstellungen → Schlüssel). Ein Klang kostet etwa 0,04 bis 0,08 US-Dollar je Anfrage; der Preis steht vor dem Erzeugen auf dem Knopf.

## Schritte

1. Öffne `Hub › Werkzeuge › heinzPAD`. Oben steht das Master Deck: Set (tippen öffnet das Menü), SNAP, Menü ☰, darunter BPM mit − und + (gedrückt halten wiederholt; Zehntel möglich), TAP und Metro. Darunter die Reiter „Pads | Sequencer“, die Bänke A bis D und 16 Tasten. Die Seite scrollt nicht. Unten stehen „Alles stoppen“ und der Schalter „Spielen / Bearbeiten“.
2. Tippe eine leere Taste (mit „+“) oder im Modus „Bearbeiten“ irgendeine. Unter dem Master Deck öffnet sich der Editor mit drei Reitern: „Quelle & KI“ (Name, Farbe, Datei, Aufnahme, KI, Ablage), „Wellenform“ (Zuschnitt durch Ziehen, Anhören, Stille abschneiden, Auto-Slice, Länge, Wiedergabeart) und „Mix & Pitch“ (Lautstärke, Tonhöhe, Ein- und Ausblenden). „Taste leeren“ und „Fertig“ stehen unten. Unter den Tasten zeigt die Kontextleiste die zuletzt angetippte Taste mit Lautstärke, STUMM und EDIT PAD.
3. **Auto-Slice:** schneidet den Zuschnitt in 4, 8 oder 16 gleiche Teile; Teil 1 bleibt auf der Taste, die übrigen belegen die nächsten leeren Tasten der Bank.
3. **Klang holen:** Unter „Neuen Klang holen“ wählst du „Datei“ (bis 180 Sekunden), „Aufnehmen“ (Mikrofon erlauben, „Stopp“, höchstens 30 Sekunden) oder „KI (online)“ (Modell wählen, Klang beschreiben, „Erzeugen“). Unter „Ablage“ findest du alle auf diesem Gerät gespeicherten Klänge und kannst sie einer Taste zuweisen, auch einen, den du von einer Taste entfernt hast. „Klang entfernen“ fragt beim ersten Tippen nur nach. Aufnahmen und KI-Klänge werden von Stille am Anfang und Ende befreit; die Originaldatei bleibt unverändert.
4. **Zuschneiden:** Ziehe die beiden Marken in der Wellenform. „Stille abschneiden“ setzt sie auf den hörbaren Teil. „Anhören“ spielt den Ausschnitt und wird zu „Stopp“.
5. **Länge (Viervierteltakt):** Wähle 1/16, 1/8, 1/4, 1/2, 1 Takt, 2 oder 4 Takte oder „Frei“. Die Taste spielt dann genau so lange, bezogen auf das BPM des Sets; Längeres wird mit kurzem Ausblenden abgeschnitten. Ist ein Klang genau 1, 2 oder 4 Takte lang, tippe darunter die passende Zahl: das BPM des Sets wird daraus berechnet.
6. **Wiedergabe:** One-shot (spielt einmal aus), Gate (spielt nur, solange du hältst), Loop (wiederholt bis zum nächsten Antippen), Toggle (Antippen startet, erneut Antippen stoppt, ohne Wiederholung). Auf der Taste zeigt ein Symbol die Art.
7. Unter „Mehr“ stehen Lautstärke, Tonhöhe (Halbtöne), Ein- und Ausblenden, Feinzuschnitt und „Taste leeren“. Tippe „Fertig“.
8. Im Modus „Spielen“ tippst du die Tasten; mehrere Klänge laufen gleichzeitig. Unter „Set“ stellst du BPM ein und schaltest „Auf Takt einrasten“ an, damit neue Klänge auf dem nächsten Schlag starten. Dort legst du Sets an, kopierst, löschst, exportierst und importierst sie.

## Woran du erkennst, dass es geklappt hat

- Die Taste leuchtet, solange ihr Klang läuft.
- Nach dem Neuladen der Seite sind Namen, Einstellungen und Klänge noch da.
- Ein KI-Klang trägt unter „Klang“ den Vermerk „KI-erzeugt · Modellname“.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| Kein Ton beim ersten Tippen | Das Gerät weckt den Ton erst bei einer Berührung | Taste ein zweites Mal tippen |
| „Online ist aus“ | „Online erlauben“ ist aus | Auf der Startseite einschalten |
| „Kein Google-Schlüssel gespeichert“ | Schlüssel fehlt | Unter Einstellungen → Schlüssel eintragen |
| „Das Modell hat kein Audio geliefert“ | Beschreibung wurde abgelehnt oder war unklar | Anders beschreiben |
| „Aufnahme fehlgeschlagen“ | Mikrofon nicht erlaubt | Mikrofon für diese Seite erlauben und erneut aufnehmen |
| „Diese Datei ist … lang“ | Die Datei ist länger als 180 Sekunden | Vorher zuschneiden |
| Hinweis „Speicher nicht verfügbar“ | Der Browser sperrt die Ablage | Sets halten nur bis zum Schließen; Set exportieren |

## Auch gesucht als

Soundboard, Pads, Klänge aufnehmen, Looper, Gitarre aufnehmen, KI-Klang, Sample

## Typische Fragen

- Wie belege ich eine Pad-Taste mit einem Klang?
- Wie nehme ich mit dem Looper auf?
- Wie erzeuge ich einen KI-Klang?

## Siehe auch

A3

## Stand und Status

**Achtung, Nachführung offen (Handbuch-Strang, 03.12.2026):** Die Oberfläche von heinzPAD hat sich seit der Fassung dieses Kapitels (01.12.2026) in den Etappen A bis E geändert (gemeinsamer Transport, Taktkopie im Sequencer, Looper-Spur 1 als Mitschnitt, Ketten-Modus, Pattern live wechseln, Mehrfachauswahl im Song). Schritte und Beschriftungen unten können abweichen. Das Kapitel wird nach Abschluss der Etappen neu geschrieben; bis dahin steht es auf `in-arbeit`.

Nur simuliert getestet, nicht am Gerät (Status `beta`). Ungeprüft am Pixel 9 Pro: wie klingen Wiedergabe und Schleifen, funktioniert die Aufnahme, was liefert Lyria und was kostet es wirklich (Handytest HP1 in docs/HANDYTEST.md). Der Ton läuft bewusst im Hintergrund und bei gesperrtem Bildschirm weiter; „Alles stoppen“ beendet ihn.

## Takt-Geber und Einrastraster

Unten neben „Alles stoppen“ startet der Knopf „Takt“ einen Klick im BPM des Sets; vier Punkte zeigen den Schlag (der erste, orange, ist die Eins). In den Set-Einstellungen legt das Einrastraster (1/16 bis 1 Takt) fest, wann eine angetippte Taste startet, wenn „Auf Takt einrasten“ an ist. Der Klick lässt sich dort abschalten.

## Länge beim Umstimmen behalten

Normalerweise macht eine tiefere Tonhöhe den Klang auch länger. Unter „Mehr“ beim Regler Tonhöhe schaltet „Länge beim Umstimmen behalten“ die Zeitdehnung ein: Der Klang wird einmal umgerechnet, danach ändert sich nur die Tonhöhe, die Dauer bleibt. Bei großen Sprüngen (mehr als ±7 Halbtöne) können leichte Klangartefakte hörbar werden.

## Sequencer: einen Beat bauen

Oben auf „Sequencer“ tippen. Jede Taste mit Klang aus der gewählten Bank (A bis D) erscheint automatisch als Zeile mit 16 Schritten (ein Takt, jeder Schritt ein Sechzehntel); der Spurname hört die Taste an. Schritt antippen schaltet den Schlag an oder aus. „1 Takt | 2 Takte“ stellt 16 oder 32 Schritte ein, bei 2 Takten wechseln „Takt 1 | Takt 2“ die Seite. Der Papierkorb löscht auf zweites Tippen alle Schritte, die Klänge bleiben. „Beat füllen“ legt ohne Cloud einen Beat für Kick, Snare, Hi-Hat und Percussion (nach Namen oder Farbe Drums); erneut tippen ergibt eine Variation. „Pattern Start / Stop“ unten startet beim nächsten Takt im BPM des Sets, Änderungen wirken sofort. Die Länge jeder Taste (z. B. ein Viertel) gilt auch im Sequencer.

## Vorlagen für KI-Klänge

Im Reiter „KI“ gibt es unter „Vorlage“ fertige Beschreibungen für Schlagzeug-Grooves, Begleitung und Gesang (Walking Bass, Funk-Bass, E-Gitarren-Riff, Drawbar-Orgel, Synth, Streicher, Chor-Pad, Percussion). Die KI bekommt nur Text, keine Audio-Aufnahme: Tempo und Tonart wirken, deine Melodie nicht. Der Knopf „Passende Begleitung für dieses Set“ lässt ein lokales Modell einen Prompt aus Tempo, Tonart und deinen Tastennamen schreiben. Das Tempo kommt aus dem Set, die Tonart wählst du daneben aus. Der Text lässt sich vor dem Erzeugen noch ändern. Die Taste bekommt den Namen der Vorlage und ihre Farbe.

## Looper: Gitarre aufnehmen und begleiten lassen

Oben auf „Looper“ tippen (oder auf den roten REC-Knopf im Deck). Es gibt drei Spuren: Spur 1 für einen vorhandenen Klang, Spur 2 für deine Aufnahme, Spur 3 für eine KI-Begleitung. 

## Looper: Vorlauf, Aufnahme und Begleitung

Im Looper von heinzPAD wählst du bei Spur 2 die Länge (2, 4 oder 8 Takte) und tippe auf Aufnehmen. Vor der Länge stellst du den Vorlauf ein (0, 1, 2 oder 4 Takte, Standard 2): So lange zählt die App ein, der Klick ist dabei immer zu hören, und eine große Zahl zeigt, in wie vielen Schlägen die Aufnahme beginnt. Danach steht dort „LOS“ mit dem laufenden Takt. Du kannst vorher den Beat in Spur 1 starten, dann spielst du zum Beat ein. Die Aufnahme zählt ab dem Taktanfang nach dem Vorlauf und wird um die gemessene Latenz korrigiert (Menü, Latenzmessung), damit die Schleife genau auf der Eins liegt. Danach läuft sie als Schleife, die Tonart wird geschätzt und angezeigt. Das Schloss an einer Spur schützt sie vor späteren KI-Änderungen. „Begleitung erzeugen“ (Spur 3) braucht „Online erlauben“ und einen Schlüssel; der Vorschlagstext nimmt Tonart und Tempo auf. Übernehmen legt den Klang auf eine freie Taste, Verwerfen löscht ihn.

## Synth: Drumkit und Bass sofort, ohne Internet

Im Pad-Editor, Reiter „Quelle & KI“, gibt es die Quelle „Synth“. „Kit auf freie Tasten“ legt acht Schlagzeug-Klänge (Kick, Snare, Hat, Open, Clap, Tom, Stick, Crash) auf freie Tasten der aktuellen Bank, in einem von drei Stilen. „12 Töne auf freie Tasten“ legt einen Bass (Sub, gezupft oder Analog-Synth) als Tonleiter auf zwölf Tasten, eine Taste je Halbton ab C1, C2 oder C3. Das läuft auf dem Gerät, kostet nichts und dauert wenige Sekunden. Vorhandene Tasten werden nicht überschrieben; ist in der Bank nicht genug Platz, nimmt die App die nächste freie Bank. Mit dem Kit funktioniert „Beat füllen“ im Sequencer sofort.
