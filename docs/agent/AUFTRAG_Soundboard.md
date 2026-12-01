# AUFTRAG Soundboard (Strang AIUIheinz-Soundboard)

Angelegt 01.12.2026 im Root-Strang nach Idee des Entwicklers (04:32, Auftrag 05:13). Startsatz: „AIUIheinz-Soundboard: nach `docs/agent/AUFTRAG_Soundboard.md`.“ Das Werkzeug heißt **Soundboard** (Name offen, Frage 1), id `soundboard`, Ordner `tools/soundboard/`. Regeln für Werkzeuge: `docs/agent/NEUES_WERKZEUG.md` (Insel, eigene IndexedDB `heinz_soundboard`, keine Importe aus anderen Werkzeugen).

## Ziel (Entwickler)
Eine Seite für **Hobbymusiker**: Tasten (Pads), auf die jeweils ein **Klang** gelegt wird, der beim Drücken spielt. Der Klang kann **alles** sein und wird über ein Klangmodell beschrieben: Welcher Ton, wie lange. Dazu **eigene Hintergrund-Loops**. KI-Musik ist für den Entwickler nur dann interessant, wenn sie Material liefert, das er selbst benutzt, nicht als Liedtext-Spielerei.
1. **Pads:** Taste wählen, Klang zuordnen (beschreiben und erzeugen, eigene Audiodatei importieren oder lokal synthetisieren), Eigenschaften je Pad: Beschriftung, Farbe, Dauer, Lautstärke, Wiedergabeart (einmal, solange gedrückt, Schleife, Ein/Aus), Fade, Tonhöhe.
2. **Loops:** Hintergrundschleife erzeugen oder importieren, nahtlos wiederholen, mit Tempo (BPM) und Lautstärke; mehrere Pads und Loop laufen gleichzeitig.
3. **Sets (Bänke):** Belegungen speichern, laden, exportieren, importieren.
4. **Offline nutzbar:** Einmal erzeugte oder importierte Klänge liegen lokal und spielen ohne Netz. Das Netz wird nur zum **Erzeugen** gebraucht.

## Leitregeln
- **Das Modell beschreibt oder erzeugt; Dauer, Zuschnitt, Fade, Lautstärke, Tonhöhe, Schleifenpunkt, Mischung und Kosten macht der Code.** Wichtig: Cloud-Klangmodelle liefern feste Längen (Lyria 3 Clip immer 30 Sekunden, Lyria 3.5 einige Minuten). „Wie lange der Ton spielt“ stellt deshalb der **Code** ein (Zuschnitt, Fade-out, Schleife), nicht das Modell.
- **Offline zuerst:** Erzeugen in der Cloud nur mit „Online erlauben“, Hinweis „Die Beschreibung verlässt das Gerät“, Preisanzeige vor dem Erzeugen und Summe danach (`lib/shared/kosten.js`, Mauer in `lib/providers.js`). Ohne Haken keine Anfrage nach außen.
- **Kennzeichnung:** Erzeugte Klänge tragen „KI-erzeugt · Modell“ (und die SynthID des Anbieters bleibt unverändert in der Datei, nichts entfernen).
- **Originale bleiben unverändert:** Zuschnitt und Effekte sind Einstellungen am Pad, die Rohdatei bleibt erhalten; Export rechnet sie ein.
- **Kein Eingriff ins Fundament durch diesen Strang.** `lib/providers.js`, `server.py`, `sw.js`, Hub-Kopfzeile, gemeinsame Schlüssel: nicht anfassen; braucht eine Phase etwas davon, meldet der Strang es und fragt.
- Bibliotheken nur nach Rückfrage, lokal im Werkzeugordner mit Lizenz und Version (kein CDN). Vorrang hat die Web-Audio-API des Browsers ohne Zusatzbibliothek.
- Oberfläche EN und DE; Designregeln `docs/DESIGN.md`, `TECHNIK.md`; Viewport Pixel 9 Pro 426 × 803 px. Nach jeder Phase Zwischenstand und Handytest; nichts als am Gerät geprüft melden, was nur simuliert lief.

## Voraussetzung im Fundament (nicht dieser Strang)
Klänge aus der Cloud brauchen einen neuen Funktionsplatz (Arbeitsname `music.make`, Aufruf zum Beispiel `P.sound`) in `lib/providers.js`/`capabilities.json`: Anbieter Google (Lyria 3 Clip und 3.5, Antwort als Base64-MP3 oder WAV), Preis, Zeitgrenze, einheitliche Fehlercodes. Das ist ein Eingriff ins Fundament und gehört in den **kleinen Auftrag „Anbieter-Schicht“** (`GEPLANT.md`, „Medien über die Gemini-API“), der noch nicht angelegt ist. **Die Phasen 0 bis 2 und 4 hängen nicht davon ab; Phase 3 wartet darauf.**

## Phasen
Nach jeder Phase Zwischenstand und Handytest.

### Phase 0: Inventur und Machbarkeit (kein Bau am Werkzeug)
- Vorhandenes lesen: `lib/shared/kosten.js`, `medien.js`, `postfach.js`, `HeinzProviders`/`capabilities.json` (was gibt es für Audio?), Muster der Werkzeug-Inseln. Liste „wiederverwendbar / fehlt“.
- **Web-Audio auf dem Pixel 9 Pro** klären: Antipp-Latenz, gleichzeitige Klänge, Verhalten beim App-Wechsel und im Hintergrund (Android pausiert Audio und lädt Seiten), Start des Audiokontexts erst nach einer Berührung. Ein kleiner Prüfstand zum Ausprobieren am Handy (Latenz messbar), Ergebnis in `docs/` festhalten.
- **Was taugt Lyria für Einzelklänge?** Lyria ist ein Musikmodell; ob es Effekte (Knall, Klick, Wind, Tropfen) und kurze Töne brauchbar liefert, ist **ungeprüft**. Der Strang bereitet einen kleinen Testplan vor (zehn Beschreibungen, vom Entwickler in AI Studio mit Kosten auszuführen) und trägt die Ergebnisse ein, bevor Phase 3 geplant wird. Andere Anbieter erst auf Wunsch.
- Entscheidungsvorlage: Speicher (Klänge als Blobs in `heinz_soundboard` oder gemeinsamer Medienspeicher; Fundamentgrenze beachten), Format (Dekodieren per Web-Audio, intern als Puffer), Obergrenzen (Länge, Anzahl, Größe). Zwischenbericht an den Entwickler.

### Phase 1: Offline-Kern ohne KI
Pad-Raster, Wiedergabe über Web-Audio, eigene Audiodateien importieren (MP3, WAV, OGG, was der Browser dekodiert), Eigenschaften je Pad (Dauer/Zuschnitt, Lautstärke, Fade, Wiedergabeart, Tonhöhe), mehrere Klänge gleichzeitig, Loop-Spur mit BPM, Sets speichern/laden/exportieren/importieren. Tests (Playwright mit simuliertem Audiokontext), Handytest.

### Phase 2: Lokale Klangerzeugung
Klangbausteine im Code ohne Netz: Oszillatoren (Sinus, Rechteck, Säge, Dreieck), Rauschen, Hüllkurve (ADSR), Filter, einfache Effekte. Ein Klang ist ein **Rezept als JSON**. Optional schreibt ein **lokales Modell aus einer Beschreibung ein Rezept** („kurzer tiefer Pfeifton, fällt ab“); der Code spielt es, der Benutzer bestätigt. So gibt es auch ohne Cloud erzeugte Klänge.

### Phase 3: Klänge aus der Cloud (wartet auf das Fundament)
Beschreibung → Klang über `music.make`, mit Haken, Preisanzeige vorab, Fortschritt und Abbruch; Zuschnitt auf die gewünschte Dauer im Code; Kennzeichnung; Ergebnis als Rohdatei im Pad. Mehrere Varianten zum Hören, der Benutzer wählt.

### Phase 4: Loops und Nachbearbeitung
Nahtlose Schleifen (Schnittpunkt am Takt, Überblendung), Normalisieren, Ein- und Ausblenden, Export als WAV (eigener Schreiber im Code ohne Bibliothek), Mischen der Spuren zu einer Datei.

### Phase 5: Weitergabe
Klänge und Sets über das Postfach an andere Werkzeuge; später (nicht jetzt) MIDI-Ansteuerung der Pads und eine Tastaturansicht, falls gewünscht.

## Nicht anfassen / Berührung
Neu: `tools/soundboard/`, Tests, Dokument zur Web-Audio-Prüfung. Berührt: `tools/soundboard/tool.json` und die Hub-Kachel nach dem Muster anderer Werkzeuge. Das Postfach wird nur benutzt, nicht geändert. Kein Eingriff in `lib/` (siehe Voraussetzung).

## Offene Fragen an den Entwickler
1. **Name:** „Soundboard“ so lassen oder anders (zum Beispiel „Klangtasten“)?
2. **Pad-Raster oder Klaviatur:** Nur freie Pads (jede Taste eigener Klang) oder zusätzlich ein **Sampler-Modus**, in dem ein Klang über eine Tastenreihe als Tonleiter gespielt wird (Tonhöhe je Taste)? Für Hobbymusiker naheliegend; ich würde ihn nach Phase 1 als Phase einplanen.
3. **Aufnahme per Mikrofon** als weitere Klangquelle (zuerst eigene Geräusche aufnehmen und auf Tasten legen)? Vorschlag: ja, in Phase 1 oder 2.
4. **Weitere Anbieter** für Klänge außer Google (Phase 3): jetzt nicht, erst nach dem Test der Lyria-Einzelklänge?
5. **Lyrics und Gesang:** Lyria kann Gesang; soll das Werkzeug das erlauben oder nur Instrumental/Klang (Vorschlag: erst nur Klang und Loop)?
