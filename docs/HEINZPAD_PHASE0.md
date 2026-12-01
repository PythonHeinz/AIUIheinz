# heinzPAD – Phase 0: Inventur und Machbarkeit

Strang AIUIheinz-Soundboard, 01.12.2026. Werkzeug **heinzPAD** (Name vom Entwickler beschlossen 01.12.2026, 13:52; id `heinzpad`, Ordner `tools/heinzpad/`). Auftrag: `docs/agent/AUFTRAG_Soundboard.md`. Es gibt noch kein Werkzeug (keine `tool.json`, keine Hub-Kachel); gebaut ist nur der Prüfstand `tools/heinzpad/pruefstand.html`.

**Stand:** Inventur und Recherche gelesen; der Prüfstand läuft im Container nur simuliert (kein Lautsprecher, kein Mikrofon, `tests/test_heinzpad.py`). **Kein einziger Messwert vom Pixel 9 Pro liegt vor.** Alles unter „Erwartung“ ist Vorwissen und gilt als ungeprüft, bis der Handytest HP0 gelaufen ist.

## 1 Inventur: wiederverwendbar oder fehlt

| Baustein | Stand | Für heinzPAD |
|---|---|---|
| `lib/shared/kosten.js` | rechnet Bild lesen und erzeugen; `preisFuer` findet auch `kind: "music"` in `mediaPrices` (Lyria steht mit `usd.perSong` darin, belegt), liefert dafür aber nur `{ item, quelle }` | **Fehlt:** eine Funktion `schaetzeKlang(preis, { anzahl })` (Preis je Klang oder Lied, Summe danach). Wenige Zeilen, aber in `lib/shared/` (Fundament): vorher fragen |
| `lib/shared/medien.js` | Medienspeicher in der Datenbank `heinz`, Blobs mit `art: 'foto' \| 'erzeugt'`, Export als Base64 | **Nicht nehmen** (Empfehlung Abschnitt 6): Audio gehört in die eigene Datenbank des Werkzeugs, Regel Insel |
| `lib/shared/postfach.js` | Briefkasten zwischen Werkzeugen, Arten `merke` und `zitat`, höchstens 20 000 Zeichen je Eintrag | Für Klänge ungeeignet (Text, klein). Phase 5 braucht eine neue Art oder einen anderen Weg: **Fundament, später fragen** |
| `lib/shared/erzeugen.js`, `bild.js`, `vollbild.js` | Bildfenster, Erzeugen, Kostenhinweis für Bilder | Muster für die Bedienung (Preis vorab, Summe danach, Kennzeichnung); Code bildspezifisch, nicht übernehmbar |
| `lib/providers.js`, `capabilities.json` | Google-Regel `google-lyria` (`call: null`, Status `vermutet`), Regel `google-tts`, `google-live`; **kein Funktionsplatz `music.make`** (nur `image.make` und Verwandte); Anbieter-Schicht (JSON-Modus, Zeitgrenze, `e.kind`) seit 01.12.2026 gebaut | **Fehlt für Phase 3:** `music.make` anbieterneutral. `AUFTRAG_Anbieter.md` nennt ihn nicht; ein eigener kleiner Auftrag ist nötig |
| `lib/core.css`, `core.js`, `store.js`, `icons.svg` | Kopfzeile, Theme, EN/DE, Bausteine, `HeinzStore` | Lesend nutzen (`NEUES_WERKZEUG.md`). Pads, Raster und Spuren sind neue Bausteine: erst den Design-Katalog ansehen, Neues in `lib/core.css` nur nach Rückfrage |
| Werkzeug-Inseln (`tools/docheinz`, `wikiheinz`, `avprompt`) | Muster: `tool.json`, ES-Module, eigene IndexedDB, Handbuch-Kapitel, Tests | Vorlage für Phase 1. Dokumentationspflicht: Kapitel in `docs/benutzer/` (Teil C) mit jedem Bau |
| Mikrofon, Web Audio | `AudioContext` und Mikrofon (`getUserMedia({ audio })`) kommen im Projekt nicht vor; vorhanden sind nur Kamera (`tools/docheinz/ui/kamera.js`, `audio: false`) und Sprachausgabe (`speechSynthesis`, `tools/docheinz/ui/vorlesen.js`, `lib/dashboard/speech.js`) | Neu; Berechtigung erst bei Bedarf (Abschnitt 3, Block 7) |

Hub: Die id muss in `AREAS` in `index.html` stehen (ein Mini-Commit, Fundament, nach Rückfrage), dazu `tool.json` mit `symbol` aus `lib/icons.svg`; ein passendes Symbol (Pad, Welle) ist vorhanden oder wird im Werkzeugordner mitgeliefert.

## 2 Entscheidungen, die ich brauche

1. **Kostenfunktion** für Klänge in `lib/shared/kosten.js` (Abschnitt 1): ja oder nein? Ohne sie rechnet heinzPAD den Preis im eigenen Ordner.
2. **Auftrag „Klangplatz“ (`music.make`)** im Fundament für Phase 3: Der Root-Strang legt ihn an, wenn Phase 0 abgenommen ist. Bis dahin baue ich Phasen 1 bis 2 und 4 ohne ihn.
3. **Speicher und Obergrenzen** (Abschnitt 6).
4. **Handytest HP0** (Abschnitt 3): ohne die Messwerte plane ich Phase 1 nach Vorwissen, was ich lieber vermeide.

## 3 Der Prüfstand (`tools/heinzpad/pruefstand.html`)

Eine Probe-Seite wie `tools/models/json-probe.html`: schwarz, Monospace, ohne Hub-Kopf. Sie ist **nicht** im Hub, nur über die Adresse erreichbar: `http://localhost:3000/tools/heinzpad/pruefstand.html`. Sie sendet nichts nach außen. Der Audiokontext startet erst nach „Audio starten“ oder dem ersten Tipp auf das Pad. Der Verlauf in Block 4 bleibt in `localStorage` (`heinzpad_pruefstand_log`).

| Block | Was | Was daraus folgt |
|---|---|---|
| 1 Antippen | 20-mal das Pad tippen; zeigt Ereignisverzug (Berühren bis Handler) und die Schätzung „Ereignis + `baseLatency` + `outputLatency`“. Der erste Tipp erzeugt den Kontext und zählt nicht | Obergrenze, ab der sich ein Pad „träge“ anfühlt (Faustregel ungeprüft: unter etwa 50 ms ok) |
| 2 Rundlauf | optional: 5 Klicks über den Lautsprecher, das Mikrofon (ohne Echo- und Rauschunterdrückung) hört sie über ein AudioWorklet; gemessen wird die Zeit bis zur Schwelle | die einzige echte Gesamtlatenz (Ausgabe + Eingabe); gilt für Mikrofonaufnahme in Phase 1 |
| 3 Stimmen | 8, 16, 32, 64 Schleifen-Stimmen 4 Sekunden lang; `renderCapacity` (Spitzenlast, Aussetzer-Anteil), wo der Browser sie kennt; sonst Hörurteil | Grenze für gleichzeitige Pads, Loops und Spuren |
| 4 App-Wechsel | Dauerton, App wechseln, Bildschirm sperren; Verlauf aus `visibilitychange`, `pagehide`, `pageshow`, `freeze`, `resume` und Zustand des Kontexts | ob Android den Klang pausiert, den Kontext schließt oder die Seite verwirft; Folge: Wiederaufnahme nach „Zurück“ |
| 5 Tonleiter | ein Klang über acht Halbtonschritte per Abspielgeschwindigkeit | Reinheit der Tonhöhe (Phase 1b); wo sie nicht reicht, braucht es eine Tonhöhenverschiebung ohne Tempoänderung (Phase 1b, später) |
| 6 Dekodieren | ein im Code erzeugtes 5-s-WAV und eine eigene Datei (MP3, WAV, OGG, M4A) | Dekodierzeit je Format; Grundlage für Importgrenzen |
| 7 Mikrofon | einmal anfragen und freigeben; Zustand vorher und Dauer | Ablauf der Berechtigung für die Aufnahme (Phase 1) |
| Bericht | „Bericht kopieren“ erzeugt Text zum Einfügen in diesen Strang | |

**Handytest HP0 (Entwickler, Pixel 9 Pro, `docs/HANDYTEST.md`):** nach `git pull` und `bash start.sh` die Adresse oben öffnen. Reihenfolge: Audio starten; Block 1 (20 Tipps); Block 3 mit 8, 16, 32, 64, je mit dem Hörurteil; Block 4 (Ton an, eine Minute andere App, zurück, Bildschirm sperren, zurück, Verlauf lesen; einmal die App aus der Übersicht wischen und neu öffnen); Block 5; Block 6 mit je einer MP3, WAV und OGG, die du ohnehin hast; Block 7; Block 2 nur ohne Kopfhörer und in ruhiger Umgebung. Dann „Bericht kopieren“ und hier einfügen. **Nur simuliert getestet:** Logik von Statistik, Verlauf, Bericht, Dekodieren und Stimmenstart im Container; keine Latenz, kein Ton, kein Mikrofon.

## 4 Erwartungen (Vorwissen, ungeprüft)

- Chrome auf Android erzeugt den Audiokontext im Zustand `suspended`, bis eine Berührung `resume()` aufruft; heinzPAD startet ihn deshalb mit dem ersten Tipp und zeigt einen Hinweis, solange er schläft.
- Beim Wechsel der App oder beim Sperren pausiert Android die Seite; ob Ton weiterläuft, hängt vom Zustand der Seite ab. Block 4 klärt es am Gerät; bis dahin plant Phase 1 „Loops stoppen und beim Zurückkehren nicht automatisch starten“.
- `AudioContext.renderCapacity` gibt es in Chromium seit 2024; ohne sie bleibt das Hörurteil.
- Der Pixel 9 Pro hat einen schnellen Pfad für Audio; ob Chrome ihn für Web Audio nutzt, zeigt `outputLatency` im Prüfstand.

## 5 Was taugt Lyria für Einzelklänge? Testplan

**Fakten (Google, gelesen 01.12.2026):** `lyria-3-clip-preview` liefert 30 Sekunden als MP3, `lyria-3-pro-preview` und `lyria-3.5` Lieder von einigen Minuten, bei Pro auch WAV über `response_format`. Die Dauer ist laut Google über die Beschreibung steuerbar (zum Beispiel „2-minute song“). Preis je Anfrage: Clip 0,04 $, Pro und 3.5 je 0,08 $ (in `capabilities.json` unter `mediaPrices` als belegt eingetragen). Jede Datei trägt ein SynthID-Wasserzeichen. Lyria ist ein **Musikmodell**: Ob es kurze Effekte und Einzeltöne brauchbar liefert, ist **ungeprüft**.

**Testplan für den Entwickler (AI Studio, Modell `lyria-3-clip-preview`, 10 Anfragen, rund 0,40 $):** je Anfrage die Datei speichern und dazuschreiben: Dauer der Stille am Anfang und am Ende, ob der Klang rein ist (ohne Musik), ob er endet oder ausläuft, ob er sich als Schleife eignet (Ende fügt sich an den Anfang), Gesamtnote 1 bis 5.

| Nr. | Beschreibung (englisch, so soll der Prompt später aussehen) | Prüffrage |
|---|---|---|
| 1 | „A single deep kick drum hit, dry, no music, no reverb.“ | Einzelklang möglich? |
| 2 | „A short snappy snare drum hit, dry, isolated, nothing else.“ | ebenso |
| 3 | „One sustained synth bass note, A1, no melody, no drums.“ | Einzelton mit Tonhöhe |
| 4 | „A single glass bottle being tapped once, close microphone.“ | Effekt |
| 5 | „Gentle wind blowing through trees, ambient loop without music.“ | Atmosphäre, Schleife |
| 6 | „Rain on a tin roof, steady, loopable, no music.“ | gleichmäßig, Schleife |
| 7 | „A 4-bar drum loop at 100 BPM, no other instruments, seamless loop.“ | Takt und Tempo stimmen? |
| 8 | „A laser zap sound effect, sci-fi, 1 second.“ | kurze Länge gehalten? |
| 9 | „Piano chord C major, one hit, let it ring out.“ | Akkord mit Ausklang |
| 10 | „Vinyl crackle texture, low level, loopable, no music.“ | Rauschen ohne Musik |

Ergebnis hier eintragen (Tabelle unten), bevor Phase 3 geplant wird:

| Nr. | Stille vorn / hinten | rein (ohne Musik) | Ende | Schleife | Note |
|---|---|---|---|---|---|
| 1 bis 10 | noch nicht ausgeführt | | | | |

Fällt Lyria bei den Einzelklängen (1 bis 4, 8, 9) durch, ist ein SFX-Modell (Abschnitt 5a) der richtige erste Anbieter für Pads und Lyria bleibt für Loops und Hintergrundmusik (7, 5, 6, 10). Der Code schneidet ohnehin zu (Dauer, Fade, Schleifenpunkt).

### 5a Weitere Klang- und Effektmodelle mit API-Zugang (Entscheidungsvorlage, Beschluss 4)

Quellen: Seiten der Anbieter, wo gelesen (ElevenLabs, Google), sonst Preisvergleichsseiten und Modellseiten der Plattformen fal, Replicate, Venice und Picsart (Stand 01.12.2026, **nichts am Gerät oder mit eigenem Schlüssel geprüft**). Preise ändern sich; vor dem Einbau auf der Anbieterseite prüfen. Status: **belegt** = Anbieterseite gelesen, **Drittquelle** = nur Plattform- oder Vergleichsseite.

| Anbieter / Modell | Art | Länge | Format | Preis | Status |
|---|---|---|---|---|---|
| Google Lyria 3 Clip | Musik, auch Atmosphäre | 30 s fest | MP3 | 0,04 $ je Clip | belegt |
| Google Lyria 3 Pro / 3.5 | Musik, Lied | etwa 3 min (über Prompt steuerbar) | MP3, WAV | 0,08 $ je Lied | belegt |
| ElevenLabs Sound Effects | Effekte, Atmosphäre, Schleifen | bis 30 s je Anfrage (v3; ältere Fassung 22 s) | MP3; WAV 48 kHz nur für Nicht-Schleifen | API-Seite nennt 0,12 $ je Minute; über fal 0,002 $ je Sekunde; in Credits 40 je Sekunde; Angaben weichen ab | belegt (Länge, Format), Preis uneinheitlich |
| Stability Stable Audio 2.5 | Musik und Effekte | bis 3 min | über die Plattformen WAV/MP3 (nicht gelesen) | über fal 0,20 $ je Audio | Drittquelle |
| Stability Stable Audio 3 Small SFX | Effekte | laut Vergleichsseite bis 120 s | nicht gelesen | über fal rund 0,02 $ je Audio | Drittquelle |
| MMAudio V2 (über fal) | Effekte, auch zu Video | laut Vergleichsseite bis 30 s | nicht gelesen | 0,001 $ je Sekunde | Drittquelle |
| Beatoven (über fal) | Effekte | 1 bis 35 s | WAV, 44,1 kHz Stereo | nicht gelesen | Drittquelle |
| Mirelo SFX 1.6 (über fal, WaveSpeed) | Effekte | bis 60 s | nicht gelesen | etwa 0,01 $ je Sekunde (WaveSpeed) | Drittquelle |
| Meta AudioGen (offen, auf Replicate gehostet) | Effekte | kurz | nicht gelesen | nicht gelesen | Drittquelle |

Beobachtungen: (1) **Effektmodelle liefern 0,5 bis 30 Sekunden**; ein Pad-Klang ist meist 0,2 bis 3 Sekunden, der Zuschnitt bleibt Sache des Codes. (2) ElevenLabs bietet **Schleifen-Effekte** an; das deckt Loops und Atmosphäre. (3) fal.ai ist ein **Sammelzugang** zu mehreren dieser Modelle mit einem Schlüssel und einer Warteschlangen-Schnittstelle (Auftrag, Status, Datei laden); ob die Anbieter-Schicht das als eigene Engine aufnimmt, entscheidet der Fundament-Strang. (4) Aus den Bildmodellen kennt die App Zugänge über OpenRouter; ob dort Audiomodelle laufen, ist ungelesen.

**Vorschlag:** Phase 3 gebaut für Google (Beschluss 4); der Platz `music.make` beschreibt Eingabe (Text, Wunschlänge, Art `effect` oder `music`, Schleife ja/nein), Ausgabe (Datei mit Typ, Länge, Kennzeichnung) und Preis so, dass ElevenLabs und fal als zweiter Anbieter ohne Umbau passen.

## 6 Entscheidungsvorlage: Speicher, Format, Obergrenzen

**Speicher (Vorschlag A, empfohlen):** eigene IndexedDB `heinz_heinzpad` mit zwei Speichern: `klaenge` (Rohdatei als Blob wie geliefert oder importiert, dazu Metadaten: Name, Art `import | aufnahme | erzeugt | synthese`, Modell, Prompt, Kosten, Länge, Kanäle, `ki`-Kennzeichen) und `sets` (Belegung der Pads, Spuren, Muster als JSON, verweist auf Klang-IDs). Gründe: Regel Insel (`NEUES_WERKZEUG.md` Abschnitt 3), portierbar (Plan der Portierung), `HeinzMedien` kennt nur Bilder und exportiert Base64 (bei Audio zu groß). **Alternative B:** `HeinzMedien` um Audio erweitern: Fundament, größerer Eingriff, kein Vorteil für ein Einzelwerkzeug. Kleine Einstellungen (zuletzt geladenes Set, Lautstärke) über `HeinzStore` mit Präfix `heinz_heinzpad_`. Die Klang-Blobs gehören nicht in die Sicherung der App (wie bei den Werkzeugen üblich); ein Set lässt sich als Datei exportieren.

**Format:** Rohdatei bleibt unverändert (Regel „Originale bleiben“). Beim Laden eines Sets dekodiert `decodeAudioData` die Klänge der belegten Pads in `AudioBuffer`, die im Arbeitsspeicher bleiben; Zuschnitt, Fade, Lautstärke, Tonhöhe sind Einstellungen am Pad. Ein WAV-Schreiber im Code (Phase 4) rechnet sie ein.

**Arbeitsspeicher je Puffer** (Gleitkomma, 4 Byte je Wert): 44,1 kHz stereo etwa 0,35 MB je Sekunde; ein 30-s-Clip etwa 10,6 MB; 3 Minuten etwa 64 MB. Mono halbiert es.

**Obergrenzen (Vorschlag, nach HP0 bestätigen):**

| Größe | Wert | Grund |
|---|---|---|
| Länge eines Pad-Klangs | 60 s (längere Dateien nur als Loop-Spur) | Speicher, Dekodierzeit |
| Länge eines Loops | 3 min | entspricht Lyria Pro und Stable Audio |
| Pads je Set | 64 (Raster bis 8 × 8) | Bedienung am Handy; Stimmen gleichzeitig: nach Block 3 |
| Sets | ohne feste Grenze, Anzeige der Größe | |
| Arbeitsspeicher der geladenen Puffer | Warnung ab 150 MB, Pads mit langen Klängen laden erst beim ersten Drücken (Vorschlag) | Android beendet speicherhungrige Seiten |
| Mikrofonaufnahme | 30 s je Aufnahme, Mono | Phase 1 |

## 7 Nächste Schritte

1. HP0 am Handy; Bericht hier einfügen; Obergrenzen abstimmen.
2. Lyria-Testplan in AI Studio (zehn Anfragen); Ergebnis eintragen.
3. Entscheidungen aus Abschnitt 2 (Kostenfunktion, Auftrag Klangplatz).
4. Danach Phase 1 (Offline-Kern) mit `tool.json`, Hub-Kachel, Handbuch-Kapitel.
