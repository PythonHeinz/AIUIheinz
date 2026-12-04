# heinzPAD – Bedienkonzept aus MPC, SP-404MK2 und Digitakt (Entwurf)

Stand: 03.12.2026, Strang AIUIheinz-Soundboard. Entwurf zur Abstimmung, noch kein Code.
Quellen: Akai MPC Standalone OS 3.10.1 (Track View S. 265, Song Mode S. 327), Roland SP-404MK2 Reference (Pattern Chain S. 74, Resampling, Banks/Projects S. 12), Elektron Digitakt (Kap. 5.2.2 Pattern, 5.3 Spuren). Das Novation-Manual lag nicht vor und wird nicht gebraucht.

## 1. Was heinzPAD heute hat (Inventur)
- 64 Pads = 4 Bänke (A–D) à 16; Modi einmal / halten / Schleife / ein-aus.
- 16 Patterns (P01–P16): je Pad eine Spur, 16/32/64 Schritte, Anschlagstärke, Melodie-Spuren.
- Looper: Spur 1 = Beat (spielt das aktive Pattern), Spur 2 = Aufnahme, Spur 3 = KI-Begleitung.
- Clip-Bibliothek (40 Audio-Clips), Song-Raster 8 Spuren × 160 Takte (Spur 1 Patterns, Spur 2–8 Clips), Mischpult, Bündel-Export.

## 2. Was die drei Geräte unter derselben Aufgabe verstehen
| Aufgabe | MPC | SP-404MK2 | Digitakt | heinzPAD heute |
|---|---|---|---|---|
| Baustein | Sequence (Tracks MIDI + Audio, bis 128) | Pattern je Bank (10 Bänke) | Pattern (8 Audio-Spuren), 16 je Bank | Pattern P01–P16 |
| Arrangement | Song = Liste von Schritten (Sequence + Wiederholungen), kein Zeitstrahl | Pattern Chain (16 Patterns, 16 Ketten), per Pad gewählt | Pattern-Kette/Song | Zeitstrahl, 8 Spuren |
| Audio | Audio-Spuren innerhalb der Sequence | Sample + Resample (Pattern wird zum Sample) | Sample je Spur | Clips auf eigenen Song-Spuren |
| Live | Pads wählen Sequences (Next/Sudden) | Pads wählen Pattern | Pattern-Wechsel am Taktende | Wechsel nur im Raster |

Lehre: Alle drei trennen strikt **Sound → Pattern → Reihenfolge**. Audio kommt entweder als Spur im Pattern oder als Sample per Resample dazu, nie als zweiter Weg an einer anderen Stelle.

## 3. Vorschlag: ein Fluss statt vier Einzelwerkzeuge
**Sound (PADS) → Pattern (SEQ) → Aufnahme (LOOPER) → Song (SONG)**, ein gemeinsamer Transport.

1. **Ein Transport, ein Ton:** PLAY/STOP/REC gehören dem ganzen Gerät, immer nur eine Quelle klingt (Pattern, Looper-Spur oder Song). Der Ansichtswechsel stoppt nicht, aber „was spielt“ steht im LCD (PAT P03 / SONG / LOOP). Beseitigt den Geisterton.
2. **Pattern = Baustein** (wie Digitakt/MPC): 16 Patterns, Wechsel per Pad-Reihe in der SEQ-Ansicht, Wechsel am Taktende (MPC „Next“).
3. **Looper = nur Audio** (wie SP-404 Resample): REC auf eine Audio-Spur, taktsynchron mit Vorzähler. Neu: **RESAMPLE** – das aktive Pattern (oder Song-Ausschnitt) wird als Clip gerendert. Die Looper-Beat-Spur entfällt (doppelt zum SEQ).
4. **Song = Kette + Audio-Spuren:**
   - Spur 1 „BEAT“ ist eine **Pattern-Kette** (Schritte: Pattern + Wiederholungen, bis 16 wie SP-404, später mehr). Auf dem Handy per Antippen der Pattern-Pads, kein Millimeter-Zielen.
   - Spur 2–8 sind Audio-Spuren mit Clips (Raster wie heute, Querformat).
   - Pattern/Clip-Trennung bleibt (Spurtyp entscheidet).
5. **Auswahl und Kopieren überall gleich:** Antippen wählt, MEHRFACH, KOPIEREN, EINFÜGEN, DUPLIZIEREN (MPC „Duplicate“) – dieselben vier Tasten in SEQ und SONG.
6. **Weniger Tasten:** BEAT FÜLLEN, VARIATION, LÜCKEN FÜLLEN → ein „KI“-Menü. 4× KLONEN / BIS ENDE FÜLLEN → Dupliziere-Dialog. IN SONG (1T) → entfällt (Beat ist automatisch Spur 1). Pro Ansicht 4–6 Handgriffe.

## 4. Neu bauen oder umbauen?
**Umbauen.** Das Datenmodell (Pads, Patterns, Clips, Song-Spuren, Bündel) entspricht schon den Referenzen. Neu sind: globaler Transport/Quellenwahl, Pattern-Kette als Song-Spur 1, Resample, gemeinsame Auswahl-/Kopierleiste, Aufräumen der Tasten. Das Chassis (Kopf-Panel, Fader, Tasten, Pult) bleibt.

## 5. Etappen
A. Transport & Quelle (global, eine Quelle klingt) – klein, behebt Geisterton.
B. Gemeinsame Auswahl-/Kopierleiste SEQ + SONG, Tasten aufräumen.
C. Looper nur Audio + RESAMPLE; Beat-Spur raus.
D. Song Spur 1 als Pattern-Kette (Datenmigration alter Blöcke → Kette).
E. Pattern-Wechsel live (Pad-Reihe, Taktende).

## 6. Offene Entscheidungen
- Song Spur 1: reine Kette (MPC/SP) oder Kette **und** Timeline-Ansicht daneben?
- Pattern-Wechsel live: sofort, am Taktende oder beides?
- Looper-Beat-Spur entfernen (empfohlen) oder behalten?

## Nachtrag 03.12.2026: Gesten und Bearbeitung aus den Manuals (Prüfung)

**Gefunden in den Manuals (und bisher nicht übernommen):**
- MPC (Touchscreen): Antippen wählt, Doppeltippen öffnet Einstellungen oder die Detailansicht; Ziehen über Noten wählt mehrere (Auswahlrahmen); gewählte Noten lassen sich mit NUDGE verschieben (mit/ohne Raster), TRANSPOSE, Start/Ende ändern; Radierer-Werkzeug; Zwei-Finger-Zoom; Marken in der Wellenform ziehen; Funktionen Duplicate, Double Length, Trim, Delete Bars, Erase (nach Spur/Pad).
- Digitakt (Taster): kurz auf einen Trig = löschen, länger halten = Trig zum Bearbeiten wählen (Lange-Drücken-Geste); mehrere Trigs halten + RECORD = kopieren, anderen Trig halten + STOP = einfügen (relative Lage bleibt); Halten + Drehregler = Parameter-Lock pro Schritt; Halten + Pfeil = Mikro-Timing.
- SP-404: Lange drücken nur für Systemfunktionen (REMAIN); Muster werden über Kopieren/Einfügen-Tasten bearbeitet.

**Bei uns vorhanden:** Antippen setzt/wählt, Wischen malt Schritte, MEHRFACH/KOPIEREN/EINFÜGEN (Song), Takt kopieren/einfügen (SEQ), Marken ziehen (Editor, KI-Trimmer), DUPLIZIEREN-Dialog.

**Bei uns fehlt (Vorschlag Etappe F):**
1. Lange drücken auf einen Song-Block: kleines Menü VERSCHIEBEN · KOPIEREN · ENTFERNEN · DUPLIZIEREN.
2. Block verschieben (ziehen oder NUDGE ◀ ▶ in Takten); bisher nur Kopieren, Einfügen, Entfernen.
3. Lange drücken auf einen Sequencer-Schritt: Einzelschritt bearbeiten (Anschlag, Tonhöhe; später Wahrscheinlichkeit/Mikro-Timing).
4. Auswahlrahmen im Sequencer (Schritte/Takte wählen, verschieben, kopieren).
5. Doppeltippen auf Block: öffnet Pattern im SEQ bzw. Clip im Werk-Editor.
6. Zwei-Finger-Zoom im Song-Raster.
7. **Zoomen muss immer möglich bleiben** (Festlegung des Entwicklers, 03.12.2026): Song-Raster mit Tasten − / + und Zwei-Finger-Zoom, SEQ mit den vorhandenen Zoomtasten; kein Bedienelement darf Zoomen sperren.

**Stand:** Punkte 1, 2, 3 (Anschlagstärke), 5, 6 und 7 umgesetzt (Etappe F); Punkt 4 (Auswahlrahmen) und Tonhöhe je Schritt in Etappe G umgesetzt; damit ist das Bedienkonzept vollständig.

## Neuordnung 04.12.2026 (Beschluss des Entwicklers, nach Vergleich mit MPC, SP-404mk2, Digitakt, Circuit Tracks)
Reihenfolge nacheinander, jede Phase für sich nutzbar:
1. **SEQ und Pads (Phase H):** Pads fehlerfrei als Quelle (Pad-Bearbeiten endet mit dem Editor – erledigt). Neu: **Einspielen auf den Pads** – REC im SEQ, Pads antippen (Schlagzeug, Bass), Einrasten aufs Raster (SNAP), Vorzähler vor Takt 1. Ergebnis: ein fehlerfreies Pattern/Loop (kein Tick am Loop-Ende, Resample bleibt).
2. **LOOPER als eigenständige Loop-Maschine (Phase I):** ohne Studio nutzbar. Vorbild MPC-Looper und SP-404: Länge in Takten vorab, **ein** REC, Vorzähler vor Takt 1, Overdub/Ersetzen/Rückwärts/Löschen, Pad-Reihe als Loop-Slots (Herkunft und Länge auf dem Pad), Zusammenlegen mehrerer Pads, Metronom als ein Schalter, Count-in einstellbar (aus, 1, 2, warten auf Pegel).
3. **SONG / Studio (Phase J, zuletzt):** Timeline arrangiert alles (Patterns, Loop-Pads, KI-Blöcke), Effekte, Fade-out. Bedienung nach MPC Arrange: Gesten (Tippen, Halten und Ziehen, Griff verlängert, Doppeltipp öffnet, Pinch zoomt) plus **eine** Aktionsleiste (Kopieren, Duplizieren, Einfügen, Löschen); die vielen Einzeltasten entfallen. KI-Lücke: Takte markieren, KI-Block erzeugen.

