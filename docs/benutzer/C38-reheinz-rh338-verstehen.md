---
id: C38
typ: aufgabe
titel_de: RH-338 verstehen: Aufbau, Signalweg und Bedienung
titel_en: Understanding the RH-338: layout, signal path and controls
stand: 2026-12-02 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › ReHeinz
voraussetzungen: [C37]
tags: [werkzeug:reheinz, klang, bass, drums, effekte, sequencer, song]
---

# RH-338 verstehen: Aufbau, Signalweg und Bedienung

## Ziel

Du verstehst, was die Groovebox RH-338 in der App ReHeinz tut: woher der Klang kommt, wie ein Muster aufgebaut ist, wohin der Ton fließt und welcher Knopf was verändert. Danach drehst du gezielt statt auf Verdacht.

## Wozu / wann

Zum Nachlesen, wenn du die Knöpfe schon kennst, aber nicht weißt, was dahintersteckt, oder wenn ein Klang anders wird, als du erwartest. Dieses Kapitel beschreibt, was die App wirklich tut; Dinge, die es nicht gibt, sind ausdrücklich genannt.

## Voraussetzungen

- Die App ReHeinz ist installiert (C37).

## Grundbegriffe

- **Rack:** Ein Klangerzeuger mit eigenem Muster. Es gibt vier: BASS A, BASS B, DRUM 1 und DRUM 2. Jedes Rack hat einen eigenen Kanal im Mixer.
- **Schritt (Step):** Ein Sechzehntel. 16 Schritte ergeben einen Takt; vier Schritte sind ein Schlag. Der Takt der App ist sample-genau, er schwankt also nicht.
- **Pattern:** Ein gespeichertes Muster aus 16 Schritten. Jedes Rack hat 32 Patterns, geordnet in vier Bänke A bis D mit je acht Plätzen (A1 bis D8).
- **Song:** Eine Liste von Takten (bis 64). Jeder Takt sagt für jedes Rack, welches Pattern dort spielt.

## So entsteht der Klang

Es gibt keine Klangdateien (Samples). Alles wird beim Spielen aus Schwingungen berechnet.

- **BASS A und BASS B** sind Bass-Synthesizer im Stil einer 303: ein Oszillator (Sägezahn oder Rechteck, Schalter WAVEFORM) läuft in ein Filter mit vier Stufen und Rückkopplung (Resonanz) und danach in die Lautstärke. Regler: TUNE (Stimmung), CUTOFF (wie hell der Klang ist), RESO (Resonanz, das „Quäken“), ENV MOD (wie stark das Filter mit jedem Ton aufgeht), DECAY (wie schnell es wieder zufällt), ACCENT (wie stark betonte Töne herausspringen).
- **DRUM 1** ist ein Drumcomputer im 808-Stil mit elf Stimmen: BD (Bassdrum), SD (Snare), LT/MT/HT (Toms), RS (Rimshot), CP (Clap), CB (Cowbell), CY (Becken), OH und CH (offene und geschlossene Hi-Hat). Ein geschlossener Hi-Hat würgt den offenen ab. Bei LT, MT, HT, RS und CP schaltet ein kleiner Schieber auf eine zweite Klangart um: Conga (LC, MC, HC), Claves (CL) und Maracas (MA).
- **DRUM 2** ist ein Drumcomputer im 909-Stil. Der Cowbell-Platz ist hier ein Ride-Becken (RC); dazu gibt es CC (Crash) und FLAM, das einen Schlag kurz vorher noch einmal andeutet.
- **ACCENT bei den Drums:** Die oberste Spur AC markiert betonte Schritte. Wie viel lauter sie sind, stellst du mit dem Regler am AC-Block ein.

## So fließt der Ton

1. Jedes Rack erzeugt seinen Klang und läuft in seinen **Kanal** im Mixer (rechts neben dem Pattern, bei der Wandansicht daneben): Lautstärke-Fader, PAN (links bis rechts), `M` (Stumm) und `S` (Solo).
2. Pro Kanal wählst du, durch welche Effekte er läuft: die Tasten **DIST**, **PCF** und **COMP** schalten den Kanal in den jeweiligen Effekt. Der Regler **DELAY** (0 bis 10) bestimmt, wie viel vom Kanal an das Echo geschickt wird.
3. Alle Kanäle laufen zusammen in den **MASTER**: ein Kompressor (Taste COMP, bei Start an und mild eingestellt), der Master-Fader (die Gesamtlautstärke) und eine weiche Begrenzung. Die beiden LED-Ketten zeigen den Pegel links und rechts (-36, -24, -12, -6 dB und CLIP).

Damit ein Effekt hörbar ist, braucht er zwei Dinge: Er muss im Reiter **FX** eingeschaltet sein (rotes Feld im Titelbalken) und der Kanal muss ihn nutzen (Taste im Mixer; beim Delay der Send-Regler).

## Die Effekte im Reiter FX

- **PCF (Pattern-gesteuerter Filter):** Ein Tiefpass (LP) oder Bandpass (BP), dessen Grenzfrequenz einem Muster folgt. Es gibt 24 feste Filtermuster; **PATTERN** mit `-` und `+` wählt eines. Die Muster lassen sich in der App nicht selbst bearbeiten. **FREQ** ist die Grundlage, **Q** die Resonanz, **AMT** die Tiefe des Musters, **MIX** die Mischung aus trockenem und gefiltertem Ton. Hinweis: Der vierte Fader heißt MIX und nicht DEC, weil es keinen Abklingregler gibt.
- **DELAY:** Echo im Takt. **STEPS** (1 bis 16) legt die Verzögerung in Schritten fest, **MODE** wechselt zwischen normalen Schritten (♪) und Triolen (3, zwei Drittel der Zeit). **PAN** setzt die Lage des Echos, **F.BACK** die Anzahl der Wiederholungen. Das Echo wird mit jeder Wiederholung etwas dunkler.
- **DIST (Verzerrung):** **AMOUNT** ist die Stärke, **SHAPE** die Art der Verzerrung.
- **COMP (Kompressor):** **RATIO** ist das Verhältnis, **THRES** die Schwelle. Die Punktreihe darunter zeigt, wie viel der Kompressor gerade absenkt (Skala −40 bis +40 dB). Es gibt nur eine Anzeige für Absenkung: Die Punkte leuchten von der Mitte nach links; die rechte Hälfte bleibt immer aus, weil die App keine Verstärkung meldet.

## Schritte

1. **Takt und Tempo:** Oben stellst du TEMPO (60 bis 180 BPM) mit `-` und `+` ein. **SHUFFLE** (Schwung) verschiebt jeden zweiten Sechzehntel nach hinten; ganz links ist es gerade, nach rechts „swingt“ es stärker. SHUFFLE gilt für alle Racks gemeinsam. Die Transporttasten sind Play, Anfang (zurück zu Takt 1), Stopp, nächster Takt und Aufnahme.
2. **Pattern wählen und bearbeiten (alle Racks):** Die Spalte links zeigt die vier Bänke A bis D und die Plätze 1 bis 8. Ein Tipp wählt das Pattern. **CLR** leert es. **COPY** tippen und dann den Ziel-Platz: das gewählte Pattern wird dorthin kopiert. Mit **STEPS** `-` und `+` kürzt du ein Rack auf 1 bis 16 Schritte. Haben zwei Racks verschiedene Längen, laufen sie gegeneinander (Polymetrik) und treffen sich erst nach einer gemeinsamen Länge wieder.
3. **Bass-Muster:** Wähle mit dem Schrittfeld oben (EDIT STEP, 01 bis 16) den Schritt und tippe auf der Klaviatur eine Note. Danach rückt der Cursor einen Schritt weiter; **BACK** und **STEP** bewegen ihn von Hand. **DOWN** und **UP** verschieben die Oktave. **ACCENT** betont den Schritt (lauter, Filter geht stärker auf). **SLIDE** hält die Note bis in den nächsten Schritt; der nächste Ton setzt nicht neu an, sondern gleitet vom gehaltenen Ton dorthin. Bei **PITCH MODE** aus schalten die Tasten den Schritt nur an oder aus (Note oder Pause). **CLEAR** leert das Pattern.
4. **Drum-Muster:** Die Schrittleiste zeigt die 16 Schritte der gewählten Stimme. Wähle die Stimme über ihren Block (DRUM 1: Namensschild und Wahlknopf, DRUM 2: Auswahlfeld unter dem Block). Leuchtende Schritte spielen. AC wählt die Betonungsspur.
5. **Mixer:** Pro Kanal Lautstärke, PAN, Stumm, Solo, Effekt-Tasten und Delay-Send einstellen.
6. **Song bauen:** Die Taste `≡` rechts neben dem Typenschild klappt die Systemzeile auf. **SONG EDIT** öffnet **TAKT** und die Song-Länge. Wähle zuerst für jedes Rack das gewünschte Pattern, wähle mit **BAR** `-` und `+` einen Takt und tippe **TAKT**: die Auswahl wird für diesen Takt gespeichert. Mit dem Kippschalter **PATTERN / SONG MODE** spielt die App den Song statt des einzelnen Patterns. **LOOP** wiederholt einen Bereich: **START** ist der erste Takt, **LENGTH** die Anzahl der Takte. Ohne Loop stoppt der Song am Ende der Song-Länge.
7. **Springen:** Wählst du während des Spielens einen Takt, wechselt die App erst am nächsten Taktanfang, damit nichts holpert.
8. **Aufnehmen (WAV):** Die Taste ● öffnet den Export. Wähle 1, 2, 4 oder 8 Takte. Die Aufnahme beginnt am nächsten Taktanfang und legt eine WAV-Datei mit dem Tempo im Namen unter `Music/ReHeinz338` ab.
9. **Speichern und Laden:** `≡`, dann **SET / MODS**: Songs speichern und laden (Ordner `Music/ReHeinz338/Songs`, bleiben bei Updates erhalten), „Start mit“ LEER oder DEMO, INIT SONG und DEMO LADEN setzen alles zurück. Frage vor dem Überschreiben beachten.
10. **WAND und UPD:** **WAND** schaltet zwischen der Einzelansicht eines Racks und einer Wand um, die alle Racks, Mixer und Effekte zugleich zeigt. **UPD** sucht ein Update der App.

## Woran du erkennst, dass es geklappt hat

- Ein Bass-Schritt mit Note leuchtet an der Klaviatur, und beim Abspielen hörst du die Note.
- Eine Änderung am Mixer oder an einem Effekt klingt sofort anders; ein Effekt ohne Wirkung ist meist nicht eingeschaltet oder vom Kanal nicht gewählt (siehe „So fließt der Ton“).

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| Ein Effekt macht nichts | Er ist im Reiter FX aus (dunkelrotes Feld) oder der Kanal nutzt ihn nicht | Rotes Feld einschalten und im Mixer die Taste des Kanals prüfen; beim Delay den Send-Regler hochdrehen |
| Ein Rack bleibt stumm | `M` ist an oder bei einem anderen Rack ist `S` an | `M` und `S` im Mixer prüfen |
| Im Song-Modus spielt das falsche Pattern | Dem Takt wurde kein Pattern zugewiesen | Rack-Patterns wählen, Takt wählen, **TAKT** tippen |
| Das Pattern ist kürzer als 16 Schritte | STEPS wurde verkleinert | STEPS wieder auf 16 stellen |
| Ein Pattern wurde versehentlich überschrieben | COPY war noch aktiv | COPY vor dem Tippen auf ein Pattern aus- und wieder einschalten (COPY leuchtet, solange es aktiv ist) |

## Auch gesucht als

RH-338, Beat bauen, 16-Step-Sequencer, Step-Sequencer, Drumcomputer, 303, 808, 909, Acid, Groovebox, Bassline, Pattern, Song, Slide, Accent, Shuffle, Swing, Delay, Distortion, Kompressor, Filter, Wie funktioniert ReHeinz

## Typische Fragen

- Wie funktioniert ReHeinz?
- Was bewirken Accent und Slide beim Bass?
- Wie baue ich einen Beat mit dem Sequencer?
- Wie baue ich einen Song aus Patterns?
- Warum höre ich keinen Effekt?

## Siehe auch

- C37 (App installieren und öffnen)
- C36 (heinzPAD: Tasten mit Klängen)

## Stand und Status

Beschreibt den Stand der App vom 02.12.2026 nach dem Code der App (Engine und Oberfläche). Nicht am Gerät gegengeprüft: der Speicherort der Songs und der Exporte (Music/ oder Documents/ als Ausweichordner). Status `beta`.
