# AUFTRAG ReHeinz: Acid- und Drum-Groovebox (Strang AIUIheinz-ReHeinz)

Angelegt 01.12.2026 im Root-Strang nach Vorgabe des Entwicklers (Entwurf „4-Stufen-Plan“, 20:55). Startsatz: „AIUIheinz-ReHeinz: nach `docs/agent/AUFTRAG_ReHeinz.md`.“ Werkzeug **ReHeinz**, id `reheinz`, Ordner `tools/reheinz/` (Platzhalter und Hub-Kachel stehen; `status: placeholder`). Regeln für Werkzeuge: `docs/agent/NEUES_WERKZEUG.md` (Insel, eigene IndexedDB `heinz_reheinz`, keine Importe aus anderen Werkzeugen, Texte EN und DE, Dokumentation und Handbuchkapitel mit jedem Bau).

## Ziel
Eine **Groovebox**, die vollständig im Browser synthetisiert, ohne Samples und ohne Netz: Drumcomputer (zwei Kits), zwei Acid-Bass-Synthesizer, 16-Step-Sequencer, Effekte, Pattern-Bank, Song-Modus, Export. Optional erzeugt ein lokales Modell Basslinien-Vorschläge. Zur Abgrenzung: **heinzPAD** spielt aufgenommene oder erzeugte Klänge (Sampler); **ReHeinz** erzeugt alle Klänge im Code.

## Arbeitsweise und Zusammenspiel mit heinzPAD (Entwickler, 01.12.2026, 21:05)
So hat der Entwickler früher mit Hardware gearbeitet und so soll es hier gehen: **ReHeinz ist ein rein digitaler Sequencer.** Die „Instrumente“ sind nur Kurven und Parameter, deshalb braucht er fast keinen Speicher. Ein Song wird in ReHeinz gebaut (Techno-Sequenzen) und **als Audiodatei exportiert**; **heinzPAD** übernimmt ihn als **Spur** und ergänzt ihn um Gitarre, Gesang und Geräusche (Aufnahme per Mikrofon, importierte Klänge). Folge: **heinzPAD ist das Studio (Audiospuren, Aufnehmen, Mischen), ReHeinz die Klangquelle für Sequenzen.** ReHeinz bekommt keine Aufnahmefunktion und kein Mehrspur-Mischen.
Daraus folgt für den **Export** (Stufe 4, siehe dort): Gesamtmix **und Einzelspuren (Stems: Drums, Bass A, Bass B)**, Tempo mit der Datei mitgeben (im Dateinamen, zum Beispiel `song_128bpm.wav`, und in der `.reheinz.json`), Längengrenze für das Rendern (Anmerkung 6). Übergabe an heinzPAD zunächst **über eine Datei** (Export in den Download-Ordner, Import in heinzPAD); eine Direktübergabe zwischen den Werkzeugen wäre ein Fundamentthema (Inseln importieren sich nicht, das Postfach trägt nur Text) und wird später entschieden.

## Leitplanken (Vorgabe des Entwicklers, für alle Stufen verbindlich)
- **100 % Offline-Web-Audio-DSP:** `AudioContext`, `OscillatorNode`, `BiquadFilterNode`, `WaveShaperNode`, `DelayNode`; keine Samples, keine Cloud, keine Anfrage nach außen.
- **Tactile Hardware Studio UI:** dunkles Gehäuse `#0D0F12`, flache Taster mit `4px` bis `6px` Radius, keine `rounded-full`-Pillen, **kein Scrollen in der Hauptansicht** im Hochformat (360 bis 412 px Breite; Prüfmaß Pixel 9 Pro 426 × 803).
- **Drehregler (Knobs):** reagieren auf **vertikales Ziehen** (`pointermove`, Y-Differenz, `touch-action: none`), nie auf Kreisbewegung; Feineinstellung (langsames Ziehen, Doppeltipp setzt Standardwert).
- **Lokale KI optional, Mensch entscheidet:** Basslinien und Drum-Fills als JSON-Vorschlag über die vorhandenen Modellzugänge (`HeinzProviders`, nur lesend), der Benutzer übernimmt oder verwirft.
- **Die Kopfzeile des Hubs bleibt:** Das runde Logo „Heinz UI“ führt zurück zum Hub (`Heinz.header`, `back: '/'`), wie bei jedem Werkzeug.

## Anmerkungen des Root-Strangs (bitte beachten)
1. **Design-Ausnahme innerhalb des Werkzeugs:** `docs/DESIGN.md` verlangt Pillen und Farbvariablen für Hell und Dunkel. ReHeinz bekommt bewusst ein **festes dunkles Hardware-Aussehen** (Entscheidung des Entwicklers). Das gilt nur im Werkzeugbereich unterhalb der Kopfzeile; Farben als **eigene Variablen** (`--rh-…`) in `tools/reheinz/`, **keine Änderung an `lib/core.css`**. Kopfzeile, Meldungen und Dialoge des Hubs behalten ihr Aussehen.
2. **Zeitgeber:** Ein `setInterval` im Hauptthread wird von Android gedrosselt, sobald die Seite nicht sichtbar ist, und leidet bei Last der Oberfläche. Vor dem Bau die Messwerte aus `docs/HEINZPAD_PHASE0.md` (Handytest HP0, App-Wechsel, Stimmen) lesen. Prüfen, ob der Scheduler-Takt in einem **Web Worker** stabiler läuft; Vorlauf (100 ms) und Takt (25 ms) bleiben einstellbar. Bei App-Wechsel: stoppen und beim Zurückkehren **nicht** automatisch weiterspielen.
3. **Die UI-Zeichnung vom Audio trennen:** Der Playhead folgt der Audiozeit (`requestAnimationFrame` liest `currentTime`), nicht dem Takt der Zeichnung.
4. **Namen:** „ReBirth“, „TB-303“, „TR-808/909“ sind Marken. Im Werkzeug und im Handbuch als Stilbezeichnung zulässig („im Stil von“), aber nicht als Produktname, Logo oder Nachbau der Bedienoberfläche eines Geräts. Vorschlag für Oberfläche und Handbuch: „Acid-Bass A/B“, „Kit 808-Stil“, „Kit 909-Stil“.
5. **KI-Vorschläge absichern:** Kleine lokale Modelle liefern oft musikalisch Unbrauchbares. Der **Code** prüft das JSON gegen das Schema, **quantisiert auf die gewählte Tonart**, begrenzt Notenzahl, Slides und Accents und weist Ungültiges ab. Zusätzlich gibt es einen **Würfel-Knopf ohne Modell** (Zufall mit Regeln nach Tonart); die KI ist die zweite Möglichkeit, nicht die einzige.
6. **WAV-Export:** `OfflineAudioContext` hält das ganze Ergebnis im Speicher (zwei Kanäle, 44,1 kHz). Ein langer Song (bis zu 128 Blöcke) kann auf dem Handy zu groß werden. Obergrenze für die Länge festlegen und messen, bei Bedarf in Abschnitten rendern und als 16-Bit-WAV schreiben.
9. **Exportformate:** **WAV** (16 Bit, verlustfrei) braucht keine Bibliothek und ist die Hauptform für die Weiterarbeit in heinzPAD. **MP3** kann der Browser nicht von Haus aus schreiben: entweder eine kleine lokale Bibliothek (nur nach Rückfrage, mit Lizenz und Version im Werkzeugordner) oder ein Format, das der Browser selbst kodiert (Opus oder AAC über `MediaRecorder` beziehungsweise `AudioEncoder`; Unterstützung auf dem Pixel 9 Pro im Prüfstand klären). Vorschlag: WAV zuerst, danach ein komprimiertes Format nach Messung; MP3 nur auf ausdrücklichen Wunsch.
7. **Hub:** Die Route ist `tools/reheinz/index.html` (nicht `reheinz.html`); die Kachel steht bereits unter Hub › Werkzeuge. **Ein eigener Git-Branch entfällt:** Ein Strang ist ein Chat; gearbeitet wird auf `main` nach den Regeln in `UEBERGABE.md`.
8. **Überschneidung mit heinzPAD:** Der Beat-Sequencer (Phase 1c im Auftrag Soundboard) und der 16-Step-Sequencer von ReHeinz sind verwandt. Werkzeuge sind Inseln und dürfen sich nicht importieren: gemeinsamer Code (Zeitgeber, Schrittplan) liegt zunächst doppelt vor. **Entscheidung des Entwicklers nötig** (Frage 1).

## Phasen (Stufen des Entwicklers)
Nach jeder Stufe Zwischenstand, Tests, Handytest, ein Abschnitt in `ENTWICKLUNGSVERLAUF.md`, `STAND.md` und `docs/HANDYTEST.md`, ein Kapitel in `docs/benutzer/`. Nichts als am Gerät geprüft melden, was nur simuliert lief.

### Stufe 0: Vorbereitung (kurz, kein Bau am Werkzeug)
Aufträge und Messwerte lesen (`HEINZPAD_PHASE0.md`, `NEUES_WERKZEUG.md`, `DESIGN.md`, `TECHNIK.md`); Inventur, was wiederverwendbar ist (Kopfzeile, `HeinzStore`, `HeinzProviders` für die KI); Entwurf der Datenstruktur eines Patterns und des Zeitgebers; Antwort auf Anmerkung 2 (Worker ja oder nein, mit kleinem Prüfstand wie `heinzpad/pruefstand.html`).

### Stufe 1: Takt, Drum-Synthese, 16-Step-Sequencer
- Lookahead-Scheduler (Takt 25 ms, Vorlauf 100 ms), Master-BPM 60,0 bis 180,0, `TAP`-Tempo, vier Metronom-LEDs.
- Reine Web-Audio-Drumsynthese, umschaltbar **Kit 808-Stil / 909-Stil**: Kick mit Tonhöhenhüllkurve, Snare aus Rauschen und Dreieck, Hi-Hat geschlossen und offen, Clap und Rimshot.
- 16-Step-Matrix mit laufendem Playhead (1 bis 16), Mute/Solo und Lautstärke je Drum-Spur.

### Stufe 2: Zwei Acid-Bass-Synthesizer (A und B)
- Zwei monophone Synthesizer, Sägezahn/Rechteck, Tiefpass mit Resonanz; Regler `Cutoff`, `Resonance`, `Env Mod`, `Decay`, `Accent`.
- Pro Step: Tonhöhe (C1 bis C3), Oktave hoch/runter, **Slide** (gleitender Übergang per `exponentialRampToValueAtTime`) und **Accent** (Cutoff- und Lautstärke-Anhebung); Tonart wählbar.
- **KI-Knopf `Acid-Linie`** (lokales Modell, JSON-Vorschlag mit Slides und Accents in der Tonart, abgesichert nach Anmerkung 5) und der Würfel-Knopf ohne Modell; „Lücken füllen“ ergänzt nur leere Steps.

### Stufe 3: Effekte und Pattern-Controlled Filter (PCF)
- Mischpult: Fader und `MUTE` für Synth A, Synth B, Drums.
- Verzerrung (`WaveShaperNode`) je Bass-Kanal; temposynchrones Stereo-Delay (punktierte Achtel, Feedback, Mix).
- **PCF:** eigener 16-Step-Filter-Sequencer (Tiefpass/Bandpass mit Resonanz), der die Summe rhythmisch moduliert.

### Stufe 4: 32-Pattern-Bank, Song-Modus, Export
- 32 Patterns (`A1` bis `D8`) mit allen Step-Daten von Synth A, B, Drums und PCF; `Copy PTN`, `Clear PTN`.
- **Song-Modus:** Pattern-Kette bis 128 Blöcke, Umschalter `PATTERN` / `SONG`.
- Autosave des Arbeitssatzes in `heinz_reheinz` (IndexedDB), Export und Import als `.reheinz.json` (klein, nur Parameter), `WAV-Mixdown` über `OfflineAudioContext` (Anmerkung 6), **Einzelspuren (Stems)** als eigene Dateien, Tempo im Dateinamen; **MP3 und andere Formate** siehe Anmerkung 9.

## Handytest-Checkliste (Pixel 9 Pro, Chrome und installierte App)
**Allgemein (jede Stufe):**
- [ ] Seite öffnet aus dem Hub (Werkzeuge › ReHeinz); das runde Logo oben links führt zurück zum Hub.
- [ ] Erste Berührung startet den Ton (kein Ton vor der Berührung, Hinweis solange der Audiokontext schläft).
- [ ] Hauptansicht im Hochformat **ohne Scrollen**, alle Bedienelemente erreichbar; Drehen auf Querformat bricht nichts.
- [ ] Alle Regler lassen sich mit einem Finger **vertikal** ziehen, die Seite scrollt dabei nicht; Doppeltipp stellt den Standardwert ein.
- [ ] Kein Antippen löst Textauswahl oder Zoom aus; Tasten haben flache Hardware-Optik mit 4 bis 6 px Radius, keine Pillen.
- [ ] App-Wechsel und Bildschirm sperren: Wiedergabe stoppt, beim Zurückkehren startet sie nicht von allein; keine Aussetzer danach.
- [ ] EN und DE umschalten: alle Beschriftungen vorhanden.

**Stufe 1:**
- [ ] BPM 60, 120 und 180 je zwei Minuten: Takt gleichmäßig, kein Stolpern; Playhead läuft zum Ton.
- [ ] `TAP`-Tempo setzt ein plausibles Tempo nach vier Tipps; Metronom-LEDs laufen im Takt.
- [ ] Alle Drum-Klänge hörbar; Kit-Umschaltung ändert den Klang hörbar; Mute und Solo wirken sofort.
- [ ] Beim Setzen von Steps während des Spielens kein Knacken und keine Taktverschiebung.

**Stufe 2:**
- [ ] Beide Synthesizer klingen; Sägezahn/Rechteck unterscheidbar; `Cutoff` und `Resonance` bei laufender Linie ohne Knacken regelbar.
- [ ] Slide gleitet hörbar, Accent betont hörbar; Oktavwechsel passt.
- [ ] Würfel-Knopf liefert eine spielbare Linie in der gewählten Tonart; `Acid-Linie` (Modell) liefert einen Vorschlag oder eine verständliche Meldung, nie einen Absturz.

**Stufe 3:**
- [ ] Verzerrung und Delay (punktierte Achtel) klingen im Tempo; kein Übersteuern der Summe; `MUTE` je Kanal.
- [ ] PCF moduliert hörbar im Rhythmus; ausgeschaltet kein Einfluss.

**Stufe 4:**
- [ ] 32 Patterns speichern, wechseln, kopieren, leeren; Wechsel im Takt ohne Lücke.
- [ ] Song-Modus spielt die Kette in der Reihenfolge; Länge bis 128 Blöcke bedienbar.
- [ ] Neu laden und App schließen: Arbeitssatz ist wieder da. `.reheinz.json` exportieren, löschen, importieren: identisch.
- [ ] WAV-Mixdown eines kurzen und eines langen Songs: Datei entsteht, spielt ab, keine Speicherfehler; Grenze nach Anmerkung 6.

## Nicht anfassen / Berührung
Neu: `tools/reheinz/` (außer den vom Root angelegten `tool.json` und Platzhalter-`index.html`, die ersetzt werden), `tests/test_reheinz.py`, Handbuchkapitel in `docs/benutzer/`. **Kein Eingriff in `lib/` (auch nicht `core.css`), `server.py`, `sw.js`, `index.html` und gemeinsame Schlüssel.** `HeinzProviders` wird nur gelesen. Braucht eine Stufe etwas davon, meldet der Strang es und fragt.

## Beschlüsse des Entwicklers (01.12.2026, 21:07)
1. **Eigene Optik:** Die Hardware-Optik gilt **nur für ReHeinz**, nicht für die anderen Musikwerkzeuge.
2. **Skalen:** Die Liste darf **groß** sein (Dur, Moll, Kirchentonarten, Pentatoniken, Blues, Harmonisch/Melodisch Moll, Ganzton, verminderte Skalen, Exoten wie phrygisch dominant oder harmonisch Moll phrygisch, dazu chromatisch). Als Daten (JSON mit Intervallen), erweiterbar; Auswahl mit Suche oder Gruppen, damit sie auf dem Handy bedienbar bleibt.
3. **Start sofort**, ohne auf den Handytest HP1 von heinzPAD zu warten. ReHeinz ist **für sich eine eigene App**: Der Strang baut es so, dass es später als eigenständige App portierbar ist (`NEUES_WERKZEUG.md`, Abschnitt Portierung; Abhängigkeiten von `lib/` klein halten und in `tool.json` nennen).

4. **Exportformate (21:08):** **Kein MP3.** Export als **WAV** (verlustfrei, für die Weiterarbeit) und als **komprimiertes Format, das der Browser selbst kodiert (Opus oder AAC)**, um Platz zu sparen, wenn ein Song oder seine Stems als Audiospur exportiert werden. Welches der beiden Formate auf dem Pixel 9 Pro zuverlässig kodiert (`MediaRecorder` oder `AudioEncoder`) und von heinzPAD wieder dekodiert wird, klärt der Strang in Stufe 0 mit einem kleinen Prüfstand (Kodierzeit, Dateigröße, Rückdekodierung in heinzPAD). Bevorzugt das, was Chrome sicher kodiert und heinzPAD sicher dekodiert; die Wahl steht dann im Auftrag. Keine Bibliothek ohne Rückfrage.

## Noch offen
Nichts. (Anmerkung 9 und die Exportzeile von Stufe 4 gelten mit Beschluss 4.)

## Stand (01.12.2026, Strang AIUIheinz-ReHeinz)
- **Stufe 0:** Entscheidungen im Code: Zeitgeber im Web Worker, Rückfall Hauptthread (`mod/takt.js`, Takt 25 ms, Vorlauf 100 ms); Datenstruktur eines Musters in `mod/muster.js` (`{ v, bpm, kit, spuren: { kick, snare, hatc, hato, clap, rim: { an[16], vol, stumm, solo } } }`, klein genug für `.reheinz.json`). Prüfstand `tools/reheinz/pruefstand.html` für Takt und Kodierer; **Messwerte vom Handy stehen aus** (Handytest RH0 in `docs/HANDYTEST.md`). Das Exportformat (Opus oder AAC) wird erst danach festgelegt.
- **Stufe 1:** gebaut und nur simuliert getestet (Takt, Drums in zwei Kits, 16-Step-Matrix, Tempo 60,0 bis 180,0 mit Ziehen, Feineinstellung, Doppeltipp, TAP, Metronom-Lampen, Mute/Solo/Pegel je Spur, Arbeitsstand in localStorage). Handytest RH1 offen.
