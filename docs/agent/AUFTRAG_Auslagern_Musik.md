# AUFTRAG heinzPAD und ReHeinz auslagern (Strang AIUIheinz-Fix-MusikAuslagern)

Angelegt 10.12.2026 im Root-Strang nach Beschluss des Entwicklers (11:10 bis 11:14). Startsatz: „AIUIheinz-Fix-MusikAuslagern: nach `docs/agent/AUFTRAG_Auslagern_Musik.md`.“ **Berührt das Fundament** (Hub-Liste, Testlisten, Sicherung, Handbuch, `lib/providers.js` nur lesend): vorher Rücksprache; starten nach `AUFTRAG_Testaufteilung.md` und nach `AUFTRAG_Auslagern_Tuner.md` (Vorgehen und Fallstricke dort).

## Beschluss
Siehe `AUFTRAG_Auslagern_Tuner.md`: Die Musik-Apps werden eigenständige installierbare Web-Apps in eigenen Repos. Hier zwei Teile, ReHeinz zuerst (einfach), dann heinzPAD.

## Teil 1: ReHeinz
ReHeinz ist eine **native Android-App** mit eigenem Repo `PythonHeinz/ReHeinz338` (Release `latest`). Im Hub liegt nur die Kachel `tools/reheinz/` (Seite mit Download-Knopf, 20 KB). Es gibt nichts auszulagern außer dem Entfernen:
1. Kachel, `tools/reheinz/`, `tests/test_reheinz.py`, Einträge in `index.html`, `tests/test_pages.py`, `tests/test_server.py`, `tests/test_handbuch_ui.py` (prüft die Seite), `tests/run_all.sh`.
2. `docs/benutzer/C37-reheinz-drums-und-sequencer.md`, `C38-reheinz-rh338-verstehen.md` samt `manifest.json` und `INDEX.md`: die Anleitungen ziehen in das Repo `ReHeinz338` um (Entwickler entscheidet, sonst nach `docs/archiv/`). `docs/agent/AUFTRAG_ReHeinz.md` nach `docs/archiv/`. Hilfe-Index neu bauen.
3. Erwähnungen in `README.md`, `NOTICE`, `STAND.md` (Zeile AIUIheinz-ReHeinz „ausgelagert“).

## Teil 2: heinzPAD
heinzPAD (576 KB) hat **eine Verbindung zum Hub**, die die Auslagerung berührt:
- **KI-Klänge** (`tools/heinzpad/mod/erzeugen.js`): Erzeugen über einen Cloud-Anbieter mit Google-Schlüssel, nur mit „Online erlauben“, Preis vorab (`lib/providers.js`, `lib/shared/kosten.js`). Das ist kein lokales Modell. In der eigenen App braucht es eine **eigene, kleine Anbieterschicht** (nur diese Funktion), keinen Import aus diesem Repo. **Entscheidung des Entwicklers:** KI-Klänge in der eigenen App behalten (eigener Schlüssel in der App, Online-Haken dort) oder zunächst weglassen?
- **Sicherung** (`tools/sicherung/`): sichert die Datenbank `heinz_heinzpad` (Klänge, Sets). Die PWA hat einen anderen Ursprung; ihre Daten (Klänge, Aufnahmen, Sets) wandern nicht von selbst. **Export und Import** (Datei) in der Hub-Fassung und in der neuen App vorsehen, **bevor** die Hub-Fassung entfällt, sonst gehen deine Klänge verloren. Hier prüfen, dass `tests/test_sicherung.py` danach ohne heinzPAD grün ist.
- Weitere Verweise: `tests/test_modelle.py` (Seitenliste), `tests/test_heinzpad*.py`, `docs/HEINZPAD_*.md`, `docs/benutzer/C36`, `C42`, `docs/agent/AUFTRAG_Soundboard.md`.

Arbeitsschritte wie `AUFTRAG_Auslagern_Tuner.md` (Vergleich, Lösen vom Hub, PWA, Einstellungen und Daten übernehmen, hier entfernen nach Freigabe, Hilfe-Index, Tests, Doku), dazu: **neues Repo** `PythonHeinz/heinzPAD` anlegen lässt der Entwickler (oder gibt dem Strang Zugriff); Lizenz und Name des Repos legt er fest.

## Handytest (nur der Entwickler)
ReHeinz-Release öffnen (unverändert). heinzPAD: Daten aus der Hub-Fassung exportieren, in der PWA importieren, Klänge abspielen, offline öffnen, Update einspielen; KI-Klang nur mit eigenem Schlüssel und Haken.

## Nicht tun
Nichts entfernen, bevor Export, Import und eigene App laufen und der Entwickler freigibt. `lib/providers.js` nicht ändern. Keine externen Verweise im Hub.
