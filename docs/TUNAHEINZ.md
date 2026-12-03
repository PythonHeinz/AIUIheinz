# tunaHeinz – Gitarrentuner als Werkzeug im Hub

Strang AIUIheinz-Tuner, angelegt 03.12.2026 nach `docs/agent/AUFTRAG_Tuner.md`. Ordner `tools/tunaheinz/`, id `tunaheinz`, Hub › Werkzeuge, Status `beta`, Handbuch-Kapitel C41. **Alles nur simuliert getestet** (synthetische Töne, Fake-Mikrofon in Chromium); keine Tonerkennung am Instrument bestätigt, Handytest `TU` steht aus (`docs/HANDYTEST.md`).

## Herkunft
Übernommen aus dem eigenständigen Repo `PythonHeinz/Gitarrentuner` (Anzeige „Gitarren Heinz“, Stand 17.11.2026, Version 0.2.0). Das alte Repo und die einzelne App auf dem Handy **bleiben bestehen** und werden von diesem Strang nicht angefasst. Ab jetzt ist die **Hub-Fassung die Hauptfassung** für die Weiterentwicklung (weitere Instrumente); ein späterer Strang Portierung kann daraus wieder eine eigenständige App bauen (Weg wie bei INCIheinz).

Aus dem alten Repo übernommen und hier abgelegt: `docs/tunaheinz/AUDIO.md` (Verfahren, Parameter, Genauigkeit) und `docs/tunaheinz/DESIGN.md` (Gestaltung). Skizzen und Bildschirmfotos (`docs/design/`) und die Strang-Dokumente des alten Repos liegen nur dort.

## Was unverändert blieb
- **Rechnung der Tonerkennung** (YIN, Fenster 4096, Takt 40 ms, Gate −50 dBFS, Median über 5, Zonen 5 und 20 Cent): Zeile für Zeile aus `lib/audio.js`, jetzt `dsp.js`. Der übernommene Node-Test liefert dieselben Zahlen (größte Abweichung 0,05 Cent, kein Oktavfehler, Rauschen ohne Fehltreffer).
- **Zeichnung der Anzeige** (Skalenfenster, Nadel mit Feder, LED, Kopfplatte, Mechaniken) und **Optik** (Nussbaum „Holz“ und „Hell“, Rackschrift Archivo Narrow mit Lizenz, Holzfoto). Entscheidung des Entwicklers: bleibt.
- **Instrumentenformat** (`instruments/*.json`, `index.json`): kompatibel mit der alten App, damit sie weitere Instrumente bei Bedarf weiter lesen könnte. Neues Instrument = Datei anlegen und in `index.json` eintragen, keine Codeänderung.
- **Instrumente (03.12.2026, Auftrag Ukulele):** `gitarre-klassisch` (E2 A2 D3 G3 H3 E4), `ukulele-standard` (G4 C4 E4 A4, wiederkehrend: G4 liegt über C4, Anzeige in Spielreihenfolge G C E A, nicht nach Tonhöhe sortiert), `ukulele-low-g` (G3 C4 E4 A4), `bariton` (D3 G3 H3 E4, auf Englisch B). Auswahl über die sichtbare Zeile „Instrument“ unter dem Bezugston (erscheint, sobald mehr als ein Instrument in `index.json` steht), gespeichert in `heinz_tunaheinz_instrument`. Vier Saiten: Kopfplatte 2+2 (`headstock.left`/`right`; links oben nach rechts unten G C E A).
- **Erkennungsbereiche je Instrument:** optionales Feld `detect` in der Instrumentendatei, `{ "manualSpan": 2, "autoSpan": 3 }` (Halbtöne; erlaubt > 0 bis 6). Fehlt es, gelten die Vorgaben aus `dsp.js` (`P.manualSpan`, `P.autoSpan`). Der Suchbereich der Tonerkennung folgt der tiefsten und höchsten Saite des Instruments (Automatik) beziehungsweise der gewählten Saite (manuell); ein neues Instrument braucht dafür keine Codeänderung. Für alle vier Instrumente reichen 2 und 3 Halbtöne.
- Bedienung: Start/Stopp, Modus Automatik/Manuell, Bezugston 400 bis 480 Hz (Schritt 1, Standard 440), Mechanik antippen (nur manuell), Designtaste.

## Was für die Plattform geändert wurde
| Alt (Gitarren Heinz) | Neu (tunaHeinz) |
|---|---|
| klassische Skripte, globales `window.Tuner`, Ereignisbus | ES-Module nach `docs/MODULE.md`: `main.js` (Einstieg), `base.js` (Brücke zum Fundament), `dsp.js`, `audio.js`, `display.js`, `instruments.js`, `i18n.js`; Rückrufe statt Bus (`Audio.onReading`, `Audio.onState`, `Display.mount(el, {theme, onTheme, onSelect})`) |
| eigener Kopf mit Sprachumschalter, `i18n/*.json`, `gh.lang` | Kopfzeile, Sprache (EN/DE) und `Heinz.onLang` des Hubs (`lib/core.js`); Texte als Daten in `i18n.js` im Format `D[lang][key]` (Schlüssel in EN und DE gleich, Test) |
| `localStorage` `gh.refHz`, `gh.mode`, `gh.instrument`, `gh.theme` | `HeinzStore` mit Präfix `heinz_tunaheinz_` (`refHz`, `mode`, `instrument`, `theme`, `adopted`); Werte bleiben in `localStorage` (kleine Schalter), werden von der Datensicherung des Hubs mitgenommen |
| eigener Service Worker, `manifest.webmanifest`, Symbole, `version.js` | entfallen: der Hub liefert Service Worker und Manifest (Netz zuerst, Cache als Rückfall) |
| Thema am `<html data-theme>` | Thema am `<body data-tn>`; das Theme des Hubs (Hell/Dunkel) bleibt unberührt, die Optik gehört dem Werkzeug |
| CSS `css/base.css`, allgemeine Klassen | `tunaheinz.css`, **alle Klassen mit Präfix `tn-`**, damit `lib/core.css` nicht hineinwirkt; Schriften und Bild relativ im Werkzeugordner |
| Mikrofonfehler: verweigert / nicht verfügbar | zusätzlich getrennt: „Mikrofon wird von einer anderen App benutzt“ (`NotReadableError`) und „braucht eine sichere Seite“ (`SecurityError`, `isSecureContext`) |

Namensabbildung für `docs/tunaheinz/DESIGN.md` und `AUDIO.md`: `Tuner.Audio` → `audio.js`/`dsp.js`, `Tuner.Display` → `display.js` (`Display`), `css/base.css` → `tunaheinz.css`, `.peg`/`.led`/… → `.tn-peg`/`.tn-led`/…, `gh.*` → `heinz_tunaheinz_*`, `data-theme` → `data-tn`.

**Übernahme alter Werte:** Beim ersten Start übernimmt `main.js` vorhandene `gh.`-Werte (Bezugston, Modus, Instrument, Thema), **falls sie im selben Ursprung liegen**. Am Hub-Ursprung `localhost:3000` ist das normalerweise nicht der Fall (die alte App läuft unter GitHub Pages); dann passiert nichts und die Standardwerte gelten. Die Übernahme läuft nur einmal (`heinz_tunaheinz_adopted`), eigene Werte gewinnen danach. Getestet im selben Ursprung.

## Mikrofon und Datenschutz
- Mikrofon nur nach START, vollständige Freigabe nach STOPP, bei `visibilitychange` (Hintergrund) und `pagehide`. Browser-Aufbereitung (Echo, Rauschunterdrückung, Pegelautomatik) ist aus.
- **Der Tuner nimmt nie auf und sendet nie.** Die Fenster werden im Arbeitsspeicher ausgewertet und verworfen; kein `MediaRecorder`, kein `fetch`, kein Netz in `audio.js`. Ein Test prüft das (`test_nothing_is_recorded_or_sent`: kein MediaRecorder, nur GET an den eigenen Server, Quelltext ohne `fetch`/`MediaRecorder`/`WebSocket`).
- Am Hub-Ursprung `localhost` ist der Mikrofonzugriff erlaubt (sicherer Kontext). Wird die Seite über eine reine `http://`-Adresse im Netz geöffnet, gibt es kein `mediaDevices`; die App meldet es („braucht eine sichere Seite“).
- Keine Verbindung zu Modellen, `lib/providers.js` wird nicht benutzt.

## Abweichungen von `docs/DESIGN.md` des Hubs (begründet)
Das Werkzeug behält seine eigene Gestaltung (Beschluss des Entwicklers). Abweichend vom Hub-Katalog: eigene Farbvariablen (Nussbaum/Hell), eigene Schaltflächen (`.tn button`), Rackschrift statt der Hub-Schrift, Tippflächen mindestens 48 px (Test), `overscroll-behavior-y: none` gesetzt, Symbole der Oberfläche sind Text (Kopfplatte als SVG). Die Hub-Kopfzeile (`Heinz.header`) steht oben im Stil des Hubs.

## Tests
- `tests/tunaheinz/test_dsp.mjs` (Node, über `tests/test_tunaheinz_dsp.py` in `run_all.sh`): Tonerkennung mit synthetischen Signalen, Genauigkeitstabelle.
- `tests/tunaheinz/test_dsp.mjs` prüft zusätzlich alle Instrumente: jede Saite von Gitarre, Ukulele, Low G und Bariton bei Bezug 440/432/415 Hz und Verstimmung 0/−30/+18 Cent, Automatik und manuell, Ergebnis richtig und höchstens 1 Cent daneben (größte Abweichung 0,07 Cent), dazu Frequenzen und Reihenfolge der Ukulele-Saiten und dass `detect` benutzt wird.
- `tests/test_tunaheinz.py` (Playwright, Server aus `tests/helpers.py`): Struktur (`tool.json`, Inselregeln, keine PWA-Dateien, keine Importe aus anderen Werkzeugen, kein Netz), Kachel im Hub, EN/DE und H/B, Einstellungen und Übernahme von `gh.`-Werten, Modus und Zielsaite, Zustände der Anzeige in beiden Themen, Themenwechsel ohne Eingriff in das Hub-Theme, Layout bei 426 × 803 und 426 × 400, Demo (`?demo=1`), Instrumente, Mikrofonfehler, Fake-Mikrofon (A2 +20 Cent gemessen, Messrate, Stopp gibt das Mikrofon frei, Hintergrund), nichts wird aufgenommen oder gesendet; dazu Instrumentenwahl (sichtbar, Wechsel Gitarre ↔ Ukulele ↔ Low G, bleibt nach Neuladen, Saitenzahl und Reihenfolge, `detect` kommt bei der Tonerkennung an), Beschriftung Bariton H/B nach Sprache, Anzeige mit vier Saiten in Holz und Hell bei 426 × 803 und 426 × 400, Fake-Mikrofon mit G4 (Ukulele, Automatik und manuell).
- Für Bildschirmfotos: `TUNA_SHOTS=<Ordner> python3 tests/test_tunaheinz.py` (nicht im Repo).

## Weiterentwicklung (nicht Teil des Auftrags, nur auf Wunsch einzeln)
Weitere Instrumente (Bass, Violine, Mandoline, andere Stimmungen; Ukulele ist seit 03.12.2026 drin) über `instruments/*.json`, Stimmung wählbar, Metronom, Stimmgabelton. Die Kopfplatten-Zeichnung liest `headstock` aus der Instrumentendatei (Layout 3+3; andere Anordnungen brauchen eine Anpassung in `display.js`).

## Offen
- Layout: die sichtbare Instrumentenzeile kostet 56 px; damit die Seite bei 426 × 803 nicht überläuft, sind Tasten 48 statt 52 px hoch und Abstände etwas enger (Tippflächen der Mechaniken bleiben ≥ 48 px).
- Handytest `TU` (echte Töne an der Gitarre, Vergleich mit der alten App; Mikrofonfreigabe im Hintergrund; Hell/Warm und EN/DE am Gerät).
- Die Tonhöhenerkennung an einem echten Instrument ist nicht bestätigt; die Genauigkeitswerte stammen aus synthetischen Signalen.
