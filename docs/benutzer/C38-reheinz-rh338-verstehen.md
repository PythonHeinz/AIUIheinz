---
id: C38
typ: aufgabe
titel_de: RH-338 verstehen: Aufbau, Signalweg und Bedienung
titel_en: Understanding the RH-338: layout, signal path and controls
stand: 2026-12-03 (Version 1.1)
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
- **Song:** Eine Liste von Takten (bis 999). Jeder Takt sagt für jedes Rack, welches Pattern dort spielt.

## So entsteht der Klang

Es gibt keine Klangdateien (Samples). Alles wird beim Spielen aus Schwingungen berechnet.

- **BASS A und BASS B** sind Bass-Synthesizer im Stil einer 303: ein Oszillator (Sägezahn oder Rechteck, Schalter WAVEFORM) läuft in ein Filter mit vier Stufen und Rückkopplung (Resonanz) und danach in die Lautstärke. Regler: TUNE (Stimmung), CUTOFF (wie hell der Klang ist), RESO (Resonanz, das „Quäken“), ENV MOD (wie stark das Filter mit jedem Ton aufgeht), DECAY (wie schnell es wieder zufällt), ACCENT (wie stark betonte Töne herausspringen).
- **DRUM 1** ist ein Drumcomputer im 808-Stil mit elf Stimmen: BD (Bassdrum), SD (Snare), LT/MT/HT (Toms), RS (Rimshot), CP (Clap), CB (Cowbell), CY (Becken), OH und CH (offene und geschlossene Hi-Hat). Ein geschlossener Hi-Hat würgt den offenen ab. Bei LT, MT, HT, RS und CP schaltet ein kleiner Schieber auf eine zweite Klangart um: Conga (LC, MC, HC), Claves (CL) und Maracas (MA).
- **DRUM 2** ist ein Drumcomputer im 909-Stil. Der Cowbell-Platz ist hier ein Ride-Becken (RC); dazu gibt es CC (Crash) und FLAM, das einen Schlag kurz vorher noch einmal andeutet.
- **ACCENT bei den Drums:** Die oberste Spur AC markiert betonte Schritte. Wie viel lauter sie sind, stellst du mit dem Regler am AC-Block ein.

## So fließt der Ton

1. Jedes Rack erzeugt seinen Klang und läuft in seinen **Kanal** im Mixer (rechts neben dem Pattern, bei der Wandansicht daneben): Lautstärke-Fader, PAN (links bis rechts), `M` (Stumm) und `S` (Solo).
2. Pro Kanal wählst du, durch welche Effekte er läuft: die Tasten **DIST**, **PCF** und **COMP** schalten den Kanal in den jeweiligen Effekt. Wie bei der Vorlage (ReBirth) gilt: DIST darf an beliebig vielen Kanälen laufen, **PCF nur an einem** (schaltest du ihn an einem Kanal ein, geht er an den anderen aus) und **COMP nur an einem Kanal oder am Master**. Der Regler **DELAY** (0 bis 10) bestimmt, wie viel vom Kanal an das Echo geschickt wird.
3. Alle Kanäle laufen zusammen in den **MASTER**: ein Kompressor (Taste COMP, bei Start an und mild eingestellt), der Master-Fader (die Gesamtlautstärke) und eine weiche Begrenzung. Die beiden LED-Ketten zeigen den Pegel links und rechts (-36, -24, -12, -6 dB und CLIP).

Damit ein Effekt hörbar ist, braucht er zwei Dinge: Er muss im Reiter **FX** eingeschaltet sein (rotes Feld im Titelbalken) und der Kanal muss ihn nutzen (Taste im Mixer; beim Delay der Send-Regler).

## Die Effekte im Reiter FX

- **PCF (Pattern-gesteuerter Filter):** Ein Tiefpass (LP) oder Bandpass (BP), dessen Grenzfrequenz einem Muster folgt. Es gibt 54 feste Filtermuster mit den Nummern 0 bis 45 und 47 bis 54 (Rhythmen, Sweeps, komplexe und 32tel-Muster); **PATTERN** mit `-` und `+` wählt eines. Die Muster sind nach der Beschreibung des Handbuchs der Vorlage nachgebaut, nicht nach deren Diagrammen, und lassen sich nicht selbst bearbeiten. **FREQ** ist die Grundlage, **Q** die Resonanz, **AMT** die Tiefe des Musters, **DEC** die Abklingzeit der Hüllkurve nach jedem Schlag des Musters. Der Ton läuft vollständig durch das Filter; es gibt keine Mischung mehr.
- **DELAY:** Echo im Takt. **STEPS** (1 bis 32) legt die Verzögerung in Schritten fest, **MODE** wechselt zwischen normalen Schritten (♪) und Triolen (3, zwei Drittel der Zeit). **PAN** setzt die Lage des Echos, **F.BACK** die Anzahl der Wiederholungen. Das Echo wird mit jeder Wiederholung etwas dunkler.
- **DIST (Verzerrung):** **AMOUNT** ist die Stärke, **SHAPE** die Art der Verzerrung.
- **COMP (Kompressor):** Er wirkt auf einen Kanal oder auf den Master (Taste im Kanal bzw. COMP im Master-Feld; es ist immer nur einer aktiv). **RATIO** ist das Verhältnis, **THRES** die Schwelle. Die Punktreihe darunter zeigt, wie viel der Kompressor gerade absenkt (Skala −40 bis +40 dB). Es gibt nur eine Anzeige für Absenkung: Die Punkte leuchten von der Mitte nach links; die rechte Hälfte bleibt immer aus, weil die App keine Verstärkung meldet.

## Schritte

1. **Takt und Tempo:** Oben stellst du TEMPO (20 bis 500 BPM) mit `-` und `+` ein; gedrückt gehalten zählen `-` und `+` (auch bei BAR, START, LENGTH) nach kurzer Pause immer schneller weiter. **SHUFFLE** (Schwung) verschiebt jeden zweiten Sechzehntel nach hinten; ganz links ist es gerade, nach rechts „swingt“ es stärker. SHUFFLE gilt für alle Racks gemeinsam. Die Transporttasten sind Play, Rücklauf, Stopp, Vorlauf und REC. Im Song-Modus springen Rücklauf und Vorlauf um 10 Takte. Stopp: erster Druck hält an, zweiter springt zum Loop-Start, dritter zu Takt 1.
2. **Pattern wählen und bearbeiten (alle Racks):** Die Spalte links zeigt die vier Bänke A bis D und die Plätze 1 bis 8. Ein Tipp wählt das Pattern. **CLR** leert es. **COPY** tippen und dann den Ziel-Platz: das gewählte Pattern wird dorthin kopiert. Mit **STEPS** `-` und `+` kürzt du ein Rack auf 1 bis 16 Schritte. Haben zwei Racks verschiedene Längen, laufen sie gegeneinander (Polymetrik) und treffen sich erst nach einer gemeinsamen Länge wieder.
3. **Bass-Muster:** Wähle mit dem Schrittfeld oben (EDIT STEP, 01 bis 16) den Schritt und tippe auf der Klaviatur eine Note. Danach rückt der Cursor einen Schritt weiter; **BACK** und **STEP** bewegen ihn von Hand. **DOWN** und **UP** verschieben die Oktave. **ACCENT** betont den Schritt (lauter, Filter geht stärker auf). **SLIDE** hält die Note bis in den nächsten Schritt; der nächste Ton setzt nicht neu an, sondern gleitet vom gehaltenen Ton dorthin. **PITCH MODE** steuert nur das Weiterrücken: an, rückt der Cursor nach jeder Klaviertaste einen Schritt weiter, aus bleibt er stehen. Pause oder Note setzt allein die Taste ♪/Pause. Schaltest du PITCH MODE aus und wieder an, springt EDIT STEP auf 01. **CLEAR** leert das Pattern.
4. **Drum-Muster:** Die Schrittleiste zeigt die 16 Schritte der gewählten Stimme. Wähle die Stimme über ihren Block (DRUM 1: Namensschild und Wahlknopf, DRUM 2: Auswahlfeld unter dem Block). Leuchtende Schritte spielen. AC wählt die Betonungsspur.
5. **Mixer:** Pro Kanal Lautstärke, PAN, Stumm, Solo, Effekt-Tasten und Delay-Send einstellen.
6. **Song bauen:** Die Taste `≡` rechts neben dem Typenschild klappt die Systemzeile auf. **SONG EDIT** öffnet **TAKT** und die Song-Länge. Wähle zuerst für jedes Rack das gewünschte Pattern, wähle mit **BAR** `-` und `+` einen Takt und tippe **TAKT**: die Auswahl wird für diesen Takt gespeichert. Mit dem Kippschalter **PATTERN / SONG MODE** spielt die App den Song statt des einzelnen Patterns. **LOOP** wiederholt einen Bereich: **START** ist der erste Takt, **LENGTH** die Anzahl der Takte. Ohne Loop stoppt der Song am Ende der Song-Länge.
7. **Springen:** Wählst du während des Spielens einen Takt, wechselt die App erst am nächsten Taktanfang, damit nichts holpert.
8. **Aufnehmen (WAV):** `≡`, dann **WAV EXP** öffnet den Export. Wähle 1, 2, 4 oder 8 Takte. Die Aufnahme beginnt am nächsten Taktanfang und legt eine WAV-Datei mit dem Tempo im Namen unter `Music/ReHeinz338` ab.
9. **Song aufnehmen (REC):** Schalte auf SONG MODE, tippe REC (die Taste leuchtet rot) und starte mit Play. Wählst du jetzt bei einem Rack ein Pattern, gilt der Wechsel ab dem nächsten Taktanfang und bleibt gehalten; so entsteht die Song-Liste. Bewegst du einen Regler (Bass- und Drum-Regler, Effekte, Fader, PAN, Delay-Send), wird die Bewegung im Raster von 32teln mit aufgenommen. Beim Berühren eines Reglers oder Pattern-Tasters überschreibst du dort die frühere Aufnahme (Einstanzen); die Aufnahme der übrigen Regler bleibt. REC endet mit erneutem Tippen, mit Stopp oder wenn du auf PATTERN MODE schaltest. Beim Abspielen im Song-Modus folgt der Klang den Aufnahmen. Beim Abspielen im Song-Modus wechseln die Pattern-Anzeigen mit dem Song, und die Regler auf dem Bildschirm folgen der Automation (bei der Wiedergabe springen sie dem aufgenommenen Verlauf nach; eine Hand am Regler hat Vorrang). STUMM (`M`) wird nicht aufgenommen; die Alternativschalter der 808-Stimmen (LC/LT, MC/MT, HC/HT, CL/RS, MA/CP) werden dagegen mit aufgenommen. In `≡` › **SONG EDIT** gibt es zwei Hilfen: **INIT SONG** (zweimal tippen, die Taste fragt „SICHER?“) leert den ganzen Song und setzt ihn so auf, wie der PATTERN MODE gerade klingt: in allen Takten die gewählten Patterns, am Anfang alle Reglerstellungen. **INIT LOOP** (nur bei eingeschaltetem LOOP) macht dasselbe nur für die Takte im Loop; nach dem Loop gilt wieder der Wert von vorher. **COPY TOUCHED** (nur bei aktivem REC) schreibt alle Regler und Pattern-Wähler, die du seit dem Einschalten von REC berührt hast, als feste Werte in den Loop-Bereich, ohne Loop in den ganzen Song; nach dem Loop gilt wieder der Wert von vorher. Mit COPY TOUCHED stellst du z. B. DELAY für den ganzen Song auf einen Wert. Berührte Regler zählen auch im Stand (Schrittbetrieb). Gelöscht wird alles über `≡` › **PATTERN EDIT** › **AUTO LÖSCHEN** (zweimal tippen).
10. **Muster bearbeiten (PATTERN EDIT):** `≡`, dann **PATTERN EDIT**. Wähle oben das Rack; die Werkzeuge wirken auf dessen gewähltes Pattern. **SHUFFLE** (rechts neben dem Pattern-Namen) schaltet für das Rack ein, ob es mit dem globalen SHUFFLE-Regler schwingt; aus = gerade Schritte. **SHIFT ◀ ▶** schiebt alle Schritte um einen nach links oder rechts (am Rand im Kreis, innerhalb der Pattern-Länge). **RANDOM** erzeugt ein neues Zufallsmuster, **ALTER** verändert nur zwei bis vier Schritte. **TRANSP.** verschiebt die Noten eines Basses um −12, −1, +1 oder +12 Halbtöne (Drums nicht). **CUT**, **COPY** und **PASTE** arbeiten über eine Zwischenablage (Bass nur mit Bass, Drums nur mit Drums). **UNDO** nimmt den letzten Schritt zurück (eine Stufe). **VINTAGE** verkürzt den Decay der Bass-Hüllkurve wie bei ReBirth 1.5 (aus = Standard, wie ReBirth 2.0); die Einstellung gehört zum Song. RANDOM und ALTER sind eigene Verfahren der App, nicht die der Vorlage.
11. **Rhythmus antippen (TAP REC):** Im PATTERN MODE, bei laufendem Play: öffne das Rack, das du füllen willst (bei den Drums wähle zuerst die Stimme oder die Accent-Spur), und tippe in `≡` immer wieder auf **TAP REC**. Jedes Tippen setzt den nächstgelegenen Sechzehntel: beim Bass wird der Schritt zur Note (Tonhöhe bleibt, wie programmiert), bei den Drums erklingt die gewählte Stimme und der Schritt ist gesetzt. Es werden nur Schritte hinzugefügt, nie gelöscht; zum Löschen tippst du den Schritt im Rack an. Im SONG MODE tut TAP REC nichts.
12. **Stand wird automatisch gesichert:** ReHeinz sichert deinen aktuellen Stand (Patterns, Regler, Song, Automation) beim Verlassen der App und alle 30 Sekunden. Beim nächsten Start, auch nach dem Beenden durch Android, geht es genau dort weiter, wo du aufgehört hast. Die Einstellung „Start mit“ unter `≡` › **SET / MODS** gilt nur, solange es noch keinen gesicherten Stand gibt. Einen Song, den du behalten willst, speicherst du weiter mit Namen über **SET / MODS** › **SPEICHERN**; die automatische Sicherung wird bei jedem Verlassen überschrieben.
13. **Demo-Song „Acid Techno“:** Beim ersten Start lädt ReHeinz einen fertigen Song im SONG MODE (138 BPM, 32 Takte, A-Moll). Er zeigt, was die Maschine kann: Intro mit Kick und Hat, Aufbau mit Acid-Linie auf BASS A und rollendem Unterbass auf BASS B, Hauptteil, ein Breakdown ohne Kick mit dunklem Filter und viel Echo, eine Aufbau-Fahrt, ein zweiter Hauptteil eine Oktave höher und ein Outro. Cutoff, Resonanz, Delay-Send und der Claves-Umschalter (RS/CL) laufen als Song-Automation mit. Beim Abspielen im Song-Modus wechseln die Pattern-Anzeigen mit dem Song, und die Regler auf dem Bildschirm folgen der Automation (bei der Wiedergabe springen sie dem aufgenommenen Verlauf nach; eine Hand am Regler hat Vorrang). Du kannst ihn jederzeit mit `≡` › **SET / MODS** › **DEMO LADEN** neu holen (überschreibt den aktuellen Stand) und zum Lernen umbauen: Pattern öffnen, ändern, im Song-Modus abspielen.
12. **Speichern und Laden:** `≡`, dann **SET / MODS**: Songs speichern und laden (Ordner `Music/ReHeinz338/Songs`, bleiben bei Updates erhalten), „Start mit“ LEER oder DEMO, INIT SONG und DEMO LADEN setzen alles zurück. Frage vor dem Überschreiben beachten.
13. **WAND und UPD:** **WAND** schaltet zwischen der Einzelansicht eines Racks und einer Wand um, die alle Racks, Mixer und Effekte zugleich zeigt. **UPD** sucht ein Update der App.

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
| REC tut nichts, es kommt ein Hinweis | Die App steht im PATTERN MODE | Mit dem Kippschalter auf SONG MODE schalten, dann REC |
| Nach INIT SONG ist die frühere Aufnahme weg | INIT SONG leert den Song vollständig | Vorher Song speichern (SET / MODS); die Aufnahme lässt sich nicht zurückholen |
| Beim Abspielen springt ein Regler zurück | Er wurde im Song aufgenommen | Mit REC neu einstanzen oder `≡` › PATTERN EDIT › AUTO LÖSCHEN |
| Ein Pattern wurde versehentlich überschrieben | COPY war noch aktiv | COPY vor dem Tippen auf ein Pattern aus- und wieder einschalten (COPY leuchtet, solange es aktiv ist) |

## Auch gesucht als

RH-338, REC, Automation, Shift, Random, Alter, Transpose, Beat bauen, 16-Step-Sequencer, Step-Sequencer, Drumcomputer, 303, 808, 909, Acid, Groovebox, Bassline, Pattern, Song, Slide, Accent, Shuffle, Swing, Delay, Distortion, Kompressor, Filter, Wie funktioniert ReHeinz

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

Beschreibt den Stand der App vom 03.12.2026 nach dem Code der App (Engine und Oberfläche). Am Gerät bestätigt (03.12.): Tempo 20 bis 500, Rücklauf/Vorlauf/Stopp, PITCH MODE, Delay 1 bis 32, die 54 PCF-Muster, PCF/COMP nur einmal, WAV EXP. **Noch nicht am Gerät geprüft:** REC mit Aufnahme von Pattern-Wechseln und Reglern, PATTERN EDIT, Auto-Repeat der Zähler sowie der Speicherort der Songs und Exporte (Music/ oder Documents/ als Ausweichordner). Status `beta`.
