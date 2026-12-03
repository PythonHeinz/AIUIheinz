# AUFTRAG tunaHeinz (Strang AIUIheinz-Tuner)

Angelegt 03.12.2026 im Root-Strang nach Wunsch des Entwicklers (17:08 und 17:10). Startsatz: „AIUIheinz-Tuner: nach `docs/agent/AUFTRAG_Tuner.md`.“ Das Werkzeug heißt **tunaHeinz** (Beschluss des Entwicklers), id `tunaheinz`, Ordner `tools/tunaheinz/`. Regeln für Werkzeuge: `docs/agent/NEUES_WERKZEUG.md` (Insel, keine Importe aus anderen Werkzeugen, eigene Daten).

## Ausgangslage
Der Entwickler hat den Gitarrentuner als eigene App gebaut (Repo `PythonHeinz/Gitarrentuner`, Anzeige „Gitarren Heinz“, Stand 17.11.2026, Branch main, öffentlich, GitHub Pages). Er funktioniert und wird oft benutzt. **Er soll zusätzlich als Werkzeug im Hub liegen, weil er weiterentwickelt wird (Ukulele ist Teil dieses Auftrags, weitere Instrumente später).** Das alte Repo und die einzelne App auf dem Handy **bleiben bestehen** (Beschluss: eine eigenständige App behalten, kein Server nötig). Dieser Strang **liest** das Repo (Schreibzugriff darauf hat er nicht und braucht ihn nicht) und übernimmt den Code als neue Dateien.

Inhalt des Repos (gelesen): `lib/` (`core.js` Speicher und Sprache, `instruments.js`, `audio.js` Mikrofon und Tonhöhe, `display.js` Anzeige als SVG, `app.js`), `instruments/` (`index.json`, `gitarre-klassisch.json`), `i18n/de.json` und `en.json`, `css/base.css`, `fonts/` (Archivo Narrow, Lizenz liegt bei), `img/walnut-panel.jpg`, `icons/`, Tests (`test_audio.js`, `test_audio_browser.py`, `test_app.py`, `test_design.py`, `check_files.py`), Doku (`docs/AUDIO.md`, `DESIGN.md`, `SCHNITTSTELLEN.md`, `HANDYTEST.md`).

## Ziel
tunaHeinz im Hub unter Werkzeuge, **mit unveränderter Funktion und Optik** (Nussbaum, LED, Rackschrift, Hell und Warm), gleiche Tonerkennung, gleiche Bedienung. Danach Weiterentwicklung **nur noch hier** (Hub-Fassung ist die Hauptfassung). Das alte Repo wird nicht mehr gepflegt, außer der Entwickler ändert das; ein späterer Strang Portierung kann aus dem Hub-Werkzeug wieder eine eigenständige App erzeugen (Weg wie bei INCIheinz, `tools/portierung/`).

## Arbeitsschritte
1. **Übernehmen:** Repo klonen (lesend, `GIT_LFS_SKIP_SMUDGE=1`), Dateien nach `tools/tunaheinz/` kopieren, Pfade relativ lassen. Die Audio- und Anzeigelogik **nicht umschreiben**; nur anpassen, was die Regeln verlangen.
2. **Anpassungen an die Plattform** (Checkliste `NEUES_WERKZEUG.md`):
   - Klassische Skripte (`<script src>`) in **ES-Module** (Einstiegsmodul, Importe mit `.js`, kein Inline-Skript, keine Kreise); Testbarkeit der Audiologik (Node-Test) erhalten.
   - **Kopfzeile, Sprache und Theme** des Hubs (`lib/core.js`) statt des eigenen Kopfes und Umschalters; Texte weiter EN und DE (die vorhandenen `i18n`-Dateien nutzen oder in das Verfahren des Hubs überführen, Verfahren des Fundaments hat Vorrang).
   - **Eigener Service Worker und `manifest` entfallen** im Werkzeug (der Hub liefert beides).
   - **Einstellungen** (Bezugston, Modus, Instrument, Anzeige): `HeinzStore` mit Präfix `heinz_tunaheinz_`. Beim ersten Start **vorhandene `gh.`-Werte übernehmen, falls im selben Ursprung vorhanden** (am Hub-Ursprung `localhost:3000` sind sie es nicht; dann ist das nur ein Hinweis in der Doku, kein Bau).
   - **Optik behalten:** eigene Gestaltung des Werkzeugs (Entwickler: bleibt). Farben über Variablen des Werkzeugs, Ränder und Zielgrößen nach `docs/DESIGN.md` soweit sie die eigene Optik nicht zerstören; Abweichungen in `docs/TUNAHEINZ.md` begründen.
   - **Mikrofon:** am Hub-Ursprung `localhost` ist Mikrofonzugriff erlaubt; Berechtigung und Fehlermeldung prüfen (kein Zugriff, Gerät belegt). Der Tuner darf Audio **nie aufnehmen oder senden**, nur analysieren (bleibt so); in der Doku festhalten.
3. **Anmeldung im Hub:** `tool.json` (id `tunaheinz`, Name EN/DE „tunaHeinz“, Beschreibung EN/DE, Symbol, Status `beta`, `area` `tools`, `order` nach `reheinz`); Eintrag `'tunaheinz'` in `AREAS` (`index.html`, Bereich tools/grid) **nach Rückfrage beim Root nicht nötig: der Entwickler hat den Eintrag ausdrücklich gewünscht**, Mini-Commit mit `git pull --rebase`; Tests, die die Kachelliste prüfen (`tests/test_pages.py`, `tests/test_server.py`), anpassen.
4. **Tests:** Audiotest (Node) und Browsertests aus dem Repo in `tests/` übernehmen, auf `tools/tunaheinz/` umstellen; Test, dass `tool.json` gültig ist und das Werkzeug im Hub erscheint; `bash tests/run_all.sh` grün. Prüfen bei 426 × 803 und 426 × 400, Hell und Warm, EN und DE.
5. **Doku:** `docs/TUNAHEINZ.md` (Herkunft, was geändert wurde, Schnittstellen, Weiterentwicklung), Abschnitt in `docs/HANDYTEST.md`, `ENTWICKLUNGSVERLAUF.md`, `STAND.md` (Modulzeile), `docs/MODULE.md`. Das Wissen aus den Dokumenten des alten Repos (`AUDIO.md`, `DESIGN.md`) wird übernommen, nicht verworfen.
6. **Handytest für den Entwickler:** Hub → Werkzeuge → tunaHeinz: Start, Mikrofon erlauben, Gitarre stimmen (Automatik und Manuell), Bezugston ändern, Hell/Warm, EN/DE, Verhalten im Hintergrund und Rückkehr. **Nur simuliert getestet ist keine Tonerkennung am Instrument**; echte Töne prüft der Entwickler am Gerät und vergleicht mit der alten App.

## Ukulele (Teil dieses Auftrags, Entwickler 03.12.2026, 17:14: „anlegen und implementieren, das werde ich benötigen“)
Nach der Übernahme (Schritte 1 bis 4) und **erst wenn die Gitarre im Hub gleich arbeitet wie in der alten App**:
- Neue Instrumentendatei(en) in `instruments/` (Schema der Gitarre, `index.json` ergänzen): **Ukulele Standard (Sopran, Konzert, Tenor) G4–C4–E4–A4** (die G-Saite liegt höher als die C-Saite, „reentrant“; die Anzeige darf die Saiten nicht nach Tonhöhe sortieren, sondern nach Spielreihenfolge), dazu **Ukulele mit tiefem G (Low G) G3–C4–E4–A4** als Variante und **Bariton D3–G3–B3–E4**. Weitere Stimmungen nur auf Wunsch.
- Die Tonerkennung (Frequenzbereich, Fenster, Schwellen) für die höheren Töne **prüfen und, wo nötig, am Instrument-Eintrag statt im Code einstellen**; Messung mit erzeugten Testtönen (Node-Test) für alle Saiten und Abweichungen in Cent; Bezugston gilt für alle Instrumente.
- Instrumentenwahl im Werkzeug (Auswahlfeld ist im Original schon vorhanden und versteckt, `instrument-row`): sichtbar machen, Auswahl merken, Anzeige zeigt Saitennamen und Nummern passend zur Auswahl (Ukulele hat vier Saiten; Anzeige und Automatikmodus prüfen).
- Tests: Erkennung je Saite, Saitenanzeige mit vier Saiten, Wechsel Gitarre ↔ Ukulele, Hell/Warm, EN/DE, Größe 426 × 803 und 426 × 400.
- Handytest für den Entwickler: Ukulele wählen, jede Saite anspielen, Automatik und Manuell, Low-G-Variante; **echte Töne nur am Gerät prüfbar**.

## Hauptfassung (Entwickler 03.12.2026, 17:14)
**Die Fassung im Hub ist die Hauptfassung.** Das alte Repo wird nicht mit Neuerungen versorgt (Ukulele und alles Weitere entsteht nur im Hub); die alte App bleibt als unveränderter Stand auf dem Handy. Will der Entwickler die neue Fassung wieder als eigenständige App, geht das über den Strang Portierung.

## Weiterentwicklung (nicht Teil dieses Auftrags)
Weitere Instrumente (Bass, Violine, Mandoline, andere Stimmungen) über `instruments/*.json`, Stimmung wählbar, Metronom, Stimmgabelton: nur auf Wunsch des Entwicklers und einzeln beauftragt. Die Datenform der Instrumentendateien bleibt kompatibel, damit die alte App sie bei Bedarf weiter lesen kann.

## Berührung / Regeln
Neu: `tools/tunaheinz/`, `tests/test_tunaheinz*`, Dokumente. Fundament: nur der Eintrag in `AREAS` und die Kachellisten der Tests (freigegeben). Kein Eingriff in `server.py`, `sw.js`, `lib/` (außer lesend). Sagt der Strang etwas „am Gerät bestätigt“, muss der Entwickler es bestätigt haben. Zeile unter „Aktive Arbeit“ vor der ersten Änderung, sofort pushen, am Ende entfernen.
