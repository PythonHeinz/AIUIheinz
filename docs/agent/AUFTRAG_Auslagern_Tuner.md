# AUFTRAG tunaHeinz auslagern (Strang AIUIheinz-Fix-TunerAuslagern)

Angelegt 10.12.2026 im Root-Strang nach Beschluss des Entwicklers (11:10 bis 11:14). Startsatz: „AIUIheinz-Fix-TunerAuslagern: nach `docs/agent/AUFTRAG_Auslagern_Tuner.md`.“ **Berührt das Fundament** (Hub-Liste in `index.html`, Testlisten, Sicherung, Handbuch): vorher Rücksprache; nach `AUFTRAG_Testaufteilung.md` starten (die Testgruppe `tunaheinz` ist dann schon getrennt).

## Beschluss
Die drei Musik-Apps (tunaHeinz, heinzPAD, ReHeinz) passen thematisch nicht zu Heinz UI (lokale Sprachmodelle, eigene Daten, Texte): sie haben keine Datenverbindung zum übrigen Hub und verlängern die Tests. Sie werden **eigenständige installierbare Web-Apps** (PWA) in eigenen Repos. Beginn mit dem Tuner, weil sein Repo schon existiert.

Das kehrt den Beschluss vom 03.12.2026 um („Hub-Fassung ist die Hauptfassung“, `AUFTRAG_Tuner.md`): Die Hauptfassung wird wieder das eigene Repo `PythonHeinz/Gitarrentuner` (öffentlich, GitHub Pages).

**Schon erledigt (Root, 10.12.2026, 11:19, auf Wunsch des Entwicklers):** Die Kachel ist im Hub **ausgeblendet** (`index.html`, Liste `AREAS`, und `tests/test_pages.py` angepasst), die Dateien bleiben bis zur Auslagerung unverändert und sind über die Adresse noch erreichbar. Beim Entfernen bleibt noch: `tool.json`, Testlisten, Sicherung, Doku, Verweise (siehe Schritte).

## Ziel
1. Das Repo `PythonHeinz/Gitarrentuner` enthält den **heutigen Stand der Hub-Fassung** (Instrumente Gitarre, Ukulele Standard, Low G und Bariton, Anzeige, Tonerkennung), läuft eigenständig, ist installierbar (Manifest, Service Worker, Offline) und aktualisiert sich selbst, wenn es online geöffnet wird.
2. `tools/tunaheinz/` verschwindet aus diesem Repo, samt Hub-Kachel, Tests, Testlisten und Verweisen.
3. Das README von Heinz UI und das Handbuch nennen den Tuner höchstens in einem Satz („weitere Apps des Entwicklers“), ohne Bluetooth-/Hub-Anbindung.

## Arbeitsschritte
1. **Vergleich:** Hub-Fassung (`tools/tunaheinz/`, `docs/TUNAHEINZ.md`, `docs/tunaheinz/`, `tests/tunaheinz/`, `tests/test_tunaheinz*.py`) mit dem alten Repo vergleichen (lesend klonen, `GIT_LFS_SKIP_SMUDGE=1`). Was die Hub-Fassung mehr hat (Instrumente, Korrekturen), ins eigene Repo übertragen.
2. **Lösen vom Hub:** Abhängigkeiten von `lib/core.js`, `lib/core.css`, `lib/store.js` im eigenen Repo durch eigene kleine Dateien ersetzen oder die Originalfassung des alten Repos (`lib/core.js` dort) beibehalten. Kein Import aus diesem Repo.
3. **PWA:** Manifest, Icons, Service Worker mit Offline-Cache und Versionsnummer; Seite auf GitHub Pages prüfen. Lizenz und `NOTICE` des eigenen Repos eigenständig festlegen (Entscheidung des Entwicklers; Schriften unter OFL: `Archivo Narrow`).
4. **Einstellungen übernehmen:** Gespeicherte Einstellungen des Hub-Tuners liegen unter dem Ursprung `localhost:3000`, die der PWA unter einem anderen. Ein Export/Import (Datei oder Text) anbieten, oder vermerken, dass die Einstellungen neu gesetzt werden (kleine Datenmenge). Entscheidung dem Entwickler vorlegen.
5. **Hier entfernen** (nach Freigabe des Entwicklers, dass die eigene App läuft): `tools/tunaheinz/`, Kachel in `index.html` (`AREAS`), `tests/test_tunaheinz*.py`, `tests/tunaheinz/`, Einträge in `tests/test_pages.py`, `tests/test_server.py`, `tests/run_all.sh`, `docs/TUNAHEINZ.md`, `docs/tunaheinz/`, `docs/benutzer/C41-tunaheinz-gitarre-stimmen.md` samt `manifest.json` und `INDEX.md`, `docs/agent/AUFTRAG_Tuner.md` nach `docs/archiv/`, Erwähnungen in `README.md`, `NOTICE` (Schrift Archivo Narrow) und `docs/agent/*.md`. Danach `grep -ri "tunaheinz\|gitarre" .` ohne Treffer außer Archiv und Verlauf.
6. **Hilfe-Index:** Das Handbuch ist Quelle von „Frag Heinz“ (Einbettung): nach Entfernen von C41 den Index neu bauen, soweit der Ablauf es verlangt (`docs/agent/AUFTRAG_KIHilfe.md`).
7. **Tests und Doku:** `bash tests/run_all.sh all` grün (ohne die entfernten Tests), `STAND.md` (Strangtabelle: Zeile AIUIheinz-Tuner auf „ausgelagert“), `ENTWICKLUNGSVERLAUF.md`.

## Handytest (nur der Entwickler)
Neue PWA installieren, offline öffnen (Flugmodus), Stimmen mit Mikrofon, Update einspielen (Version erhöhen, online öffnen, neu öffnen).

## Nicht tun
Die Tonerkennung und die Optik nicht umschreiben. Nichts löschen, bevor die eigene App läuft und der Entwickler es freigibt. Keine Verweise des Hubs auf externe Adressen (Offline-Regel).
