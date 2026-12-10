# AUFTRAG heinzPAD und ReHeinz auslagern (Strang AIUIheinz-Fix-MusikAuslagern)

Angelegt 10.12.2026 im Root-Strang nach Beschluss des Entwicklers (11:10 bis 11:14). Startsatz: „AIUIheinz-Fix-MusikAuslagern: nach `docs/agent/AUFTRAG_Auslagern_Musik.md`.“ **Berührt das Fundament** (Hub-Liste, Testlisten, Sicherung, Handbuch, `lib/providers.js` nur lesend): vorher Rücksprache; starten nach `AUFTRAG_Testaufteilung.md` und nach `AUFTRAG_Auslagern_Tuner.md` (Vorgehen und Fallstricke dort).

## Beschluss
Siehe `AUFTRAG_Auslagern_Tuner.md`: Die Musik-Apps werden eigenständige installierbare Web-Apps in eigenen Repos. Hier zwei Teile, ReHeinz zuerst (einfach), dann heinzPAD.

**Schon erledigt (Root, 10.12.2026, 11:19, auf Wunsch des Entwicklers):** Die Kachel ist im Hub **ausgeblendet** (`index.html`, Liste `AREAS`, und `tests/test_pages.py` angepasst), die Dateien bleiben bis zur Auslagerung unverändert und sind über die Adresse noch erreichbar. Beim Entfernen bleibt noch: `tool.json`, Testlisten, Sicherung, Doku, Verweise (siehe Schritte).

## Teil 1: ReHeinz
ReHeinz ist eine **native Android-App** mit eigenem Repo `PythonHeinz/ReHeinz338` (Release `latest`). Im Hub liegt nur die Kachel `tools/reheinz/` (Seite mit Download-Knopf, 20 KB). Es gibt nichts auszulagern außer dem Entfernen:
1. Kachel, `tools/reheinz/`, `tests/test_reheinz.py`, Einträge in `index.html`, `tests/test_pages.py`, `tests/test_server.py`, `tests/test_handbuch_ui.py` (prüft die Seite), `tests/run_all.sh`.
2. `docs/benutzer/C37-reheinz-drums-und-sequencer.md`, `C38-reheinz-rh338-verstehen.md` samt `manifest.json` und `INDEX.md`: die Anleitungen ziehen in das Repo `ReHeinz338` um (Entwickler entscheidet, sonst nach `docs/archiv/`). `docs/agent/AUFTRAG_ReHeinz.md` nach `docs/archiv/`. Hilfe-Index neu bauen.
3. Erwähnungen in `README.md`, `NOTICE`, `STAND.md` (Zeile AIUIheinz-ReHeinz „ausgelagert“).

## Teil 2: heinzPAD
Entscheidungen des Entwicklers (10.12.2026, 11:18): **Erst auslagern, dann weiter.** In der ausgelagerten App gibt es vorerst **keine KI-Klänge**; Klänge und Sets in der Hub-Fassung sind Testdaten und dürfen verloren gehen (**kein Export und Import nötig**). Die App funktioniert nach seinen Worten noch nicht gut; die Auslagerung ändert die Funktion nicht, sie verschiebt sie nur.
- **KI-Klänge entfernen** (`tools/heinzpad/mod/erzeugen.js` und die Stellen in `ui/muster.js`, `ui/editor.js`, die `lib/providers.js` und `lib/shared/kosten.js` einbinden): in der neuen App den Knopf und den Code dafür **weglassen**, nicht umbauen. Kein Import aus diesem Repo; die App hat keine Anbieterschicht und macht keine Netzanfrage. Das Nachrüsten steht als eigene Aufgabe unten.
- **Sicherung** (`tools/sicherung/`): sichert die Datenbank `heinz_heinzpad`; nach dem Entfernen die Einträge dafür aus Sicherung und `tests/test_sicherung.py` nehmen (Test bleibt grün ohne heinzPAD).
- Weitere Verweise: `tests/test_modelle.py` (Seitenliste), `tests/test_heinzpad*.py`, `docs/HEINZPAD_*.md`, `docs/benutzer/C36`, `C42`, `docs/agent/AUFTRAG_Soundboard.md`, `docs/SCHNITTSTELLEN.md` (Abschnitt zu Klang-Anbietern, falls vorhanden: nach `docs/archiv/` oder in das neue Repo).

Arbeitsschritte wie `AUFTRAG_Auslagern_Tuner.md` (Vergleich, Lösen vom Hub, PWA, hier entfernen nach Freigabe, Hilfe-Index, Tests, Doku). **Neues Repo** `PythonHeinz/heinzPAD` legt der Entwickler an (oder gibt dem Strang Zugriff); Lizenz und Name legt er fest.

## Später: eigene Aufgabe „KI-Klänge in heinzPAD wieder anbinden“ (nicht Teil dieses Auftrags)
Wunsch des Entwicklers (10.12.2026): In der **eigenständigen** heinzPAD-App ein Menüpunkt, in dem man den **API-Schlüssel eines Cloud-Modells** eingibt, damit KI-Klänge wieder erzeugt werden können. Eckpunkte für den späteren Auftrag, im neuen Repo und mit eigener kleiner Anbieterschicht:
- Schlüssel nur auf dem Gerät speichern (nie ins Repo, nie in eine Sicherung), Eingabe und Löschen im Menü.
- Vor jeder Erzeugung Preis oder Kostenrahmen anzeigen und bestätigen lassen; ohne Schlüssel kein Knopf „KI-Klang“.
- Der bisherige Ablauf (`mod/erzeugen.js`, Google-Anbieter, Kostenanzeige) in `AUFTRAG_Soundboard.md` und `docs/HEINZPAD_PHASE0.md` als Vorlage lesen; Anbieterdoku vorher prüfen (Preise, Formate).
- Wird in der Strangtabelle von `STAND.md` als offene Aufgabe geführt, Start erst nach der Auslagerung.

## Handytest (nur der Entwickler)
ReHeinz-Release öffnen (unverändert). heinzPAD: PWA installieren, eigene Klänge importieren und abspielen, offline öffnen, Update einspielen. Kein KI-Knopf mehr (bewusst).

## Nicht tun
Nichts entfernen, bevor die eigene App läuft und der Entwickler freigibt. `lib/providers.js` nicht ändern. Keine externen Verweise im Hub.
