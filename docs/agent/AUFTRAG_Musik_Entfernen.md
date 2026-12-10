# AUFTRAG Musik-Apps entfernen (Strang AIUIheinz-Fix-MusikEntfernen)

Angelegt 10.12.2026 im Root-Strang, Beschluss des Entwicklers (11:10 bis 11:37). Startsatz: „AIUIheinz-Fix-MusikEntfernen: nach `docs/agent/AUFTRAG_Musik_Entfernen.md`.“ Ersetzt die früheren Entwürfe `AUFTRAG_Auslagern_Tuner.md` und `AUFTRAG_Auslagern_Musik.md` (gelöscht, im Git-Verlauf). **Berührt das Fundament** (Testlisten, Sicherung, Handbuch, Hilfe-Index): vorher `STAND.md` „Aktive Arbeit“ lesen, eigene Zeile eintragen; nicht gleichzeitig mit `AUFTRAG_Testaufteilung.md` (beide ändern Testlisten): erst dieser Auftrag, dann die Testaufteilung.

## Beschluss
Die drei Musik-Apps tunaHeinz, heinzPAD und ReHeinz passen thematisch nicht zu Heinz UI (lokale Sprachmodelle, eigene Daten, Texte, Geräte) und verlängern die Testläufe. Sie werden **aus `main` entfernt**; ihr Code bleibt auf dem Branch **`sicherung/musik-apps`** (angelegt 10.12.2026, 11:40, Stand Commit `5fbe499`) erhalten. Eigene Repos und installierbare Fassungen (PWA) legt der Entwickler später an, wenn er an einer App weiterarbeiten will; dann holt er den Code aus dem Branch. Die Kacheln sind im Hub schon ausgeblendet (`index.html`, seit 10.12.2026).

Hintergrund je App:
- **tunaHeinz:** Die Hub-Fassung hat mehr Instrumente als das alte Repo `PythonHeinz/Gitarrentuner` (Gitarre, Ukulele Standard, Low G, Bariton). Dieser Stand liegt im Branch; das alte Repo bleibt unverändert.
- **ReHeinz:** native Android-App mit eigenem Repo `PythonHeinz/ReHeinz338` (Release `latest`); im Hub lag nur die Kachel mit Download-Knopf.
- **heinzPAD:** Die KI-Klänge liefen über `lib/providers.js` (Cloud-Anbieter, Google-Schlüssel); Testdaten in IndexedDB (`heinz_heinzpad`) dürfen verloren gehen (Entwickler). Eigene Aufgabe für später, im neuen Repo: Menü zur Eingabe eines API-Schlüssels für KI-Klänge (Schlüssel nur auf dem Gerät, Preis vor jeder Erzeugung bestätigen, ohne Schlüssel kein KI-Knopf).

## Arbeitsschritte
1. **Branch prüfen:** `git ls-remote --heads origin sicherung/musik-apps` muss existieren und den Code enthalten (`tools/tunaheinz`, `tools/heinzpad`, `tools/reheinz`). Sonst vom Stand vor der Änderung neu anlegen.
2. **Entfernen aus `main`:**
   - `tools/tunaheinz/`, `tools/heinzpad/`, `tools/reheinz/`
   - Tests: `tests/test_tunaheinz.py`, `tests/test_tunaheinz_dsp.py`, `tests/tunaheinz/`, `tests/test_heinzpad.py`, `tests/test_heinzpad_klang.py`, `tests/test_heinzpad_phase1.py`, `tests/test_reheinz.py`; Einträge in `tests/run_all.sh`, `tests/test_pages.py`, `tests/test_server.py` (Werkzeugliste), `tests/test_modelle.py` (Seitenliste), `tests/test_handbuch_ui.py` (prüft die ReHeinz-Seite), `tests/test_sicherung.py` (Daten von heinzPAD) und `tools/sicherung/sicherung.js` (Eintrag `heinz_heinzpad`)
   - Doku: `docs/TUNAHEINZ.md`, `docs/tunaheinz/`, `docs/HEINZPAD_PHASE0.md`, `docs/HEINZPAD_BEDIENKONZEPT.md`, Anleitungen in `docs/benutzer/` (C36, C37, C38, C41, C42) samt `manifest.json` und `INDEX.md`, Abschnitte in `docs/SCHNITTSTELLEN.md` und `docs/HANDYTEST.md`, die nur diese Apps betreffen; die drei Aufträge `AUFTRAG_Tuner.md`, `AUFTRAG_Soundboard.md`, `AUFTRAG_ReHeinz.md` nach `docs/archiv/`
   - `NOTICE`: Schrift Archivo Narrow (`tools/tunaheinz/fonts`) entfernen; Schriften Inter, Lora, Literata, Atkinson Hyperlegible gehören zu docHeinz und bleiben
   - `tools/*/tool.json` ist mit den Ordnern weg; `sw.js`, `manifest.webmanifest`, Hub-Liste auf Verweise prüfen
3. **Hilfe-Index und Handbuch:** Das Handbuch ist Quelle von „Frag Heinz“ (Einbettung). Nach dem Entfernen von C36 bis C42 den Index neu bauen, soweit der Ablauf es verlangt (`docs/agent/AUFTRAG_KIHilfe.md`), und die Tests für Handbuch und Hilfe laufen lassen.
4. **Kontrolle:** `grep -rniE "tunaheinz|heinzpad|reheinz|gitarrentuner" .` ohne Treffer außer `docs/archiv/`, `ENTWICKLUNGSVERLAUF.md`, `STAND.md` (Strangtabelle) und diesem Auftrag. `bash tests/run_all.sh` grün (bekannte Altlast: roter Fall `test_no_file_of_the_app_is_hidden_from_git` wegen `__pycache__`, unverändert melden, nicht still beheben).
5. **Doku:** `STAND.md` (Strangtabelle: Zeilen AIUIheinz-Tuner, -Soundboard, -ReHeinz auf „entfernt 10.12.2026, Code im Branch `sicherung/musik-apps`“; Module-Tabelle), `ENTWICKLUNGSVERLAUF.md`, `docs/MODULE.md` (Importgraph der Werkzeuge), `README.md` bleibt (nennt die Apps nicht).

## Nicht tun
Nichts am Branch `sicherung/musik-apps` ändern. Keine neuen Repos anlegen, keine PWA bauen, keine Änderung an `lib/providers.js`. Die Beschreibung im Repo (README, About) bleibt, wie sie ist; der Entwickler passt sie an, wenn die Apps ein eigenes Repo haben.

## Fertig, wenn
Die drei Ordner und alle Verweise aus `main` verschwunden sind, `run_all.sh` ohne neue rote Fälle läuft, der Hub und die Werkzeugliste die Apps nicht mehr kennen und der Entwickler nach `git pull` am Handy einen Hub ohne Musik-Apps sieht (Handytest: Hub öffnet, Tools zeigen acht Kacheln, Sicherung und Hilfe laufen).

## Später (Entwickler, nicht Teil dieses Auftrags)
Eigene Repos aus dem Branch anlegen, jeweils mit eigener Lizenz und PWA-Umbau; danach Beschreibung und README der Heinz UI nachführen; heinzPAD: Menü für den API-Schlüssel (siehe oben).
