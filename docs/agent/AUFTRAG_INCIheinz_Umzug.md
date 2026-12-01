# Auftrag an Strang INCIheinz: Umbau auf ES-Module und Umzug der Quelle in die Plattform

Stand: 01.12.2026, Auftraggeber Entwickler, geschrieben im Strang AIUIheinz-Portierung.
Ziel: INCIheinz wird in der Plattform (`tools/inciheinz/`) weiterentwickelt und von dort als flaches Paket nach `PythonHeinz/INCIheinz-app` (`main`, Pages) ausgeliefert. Der Entwickler kann die App derzeit nicht selbst weiterentwickeln, deshalb möglichst zügig und in kleinen, prüfbaren Schritten.

## Ausgangslage
- `main` von INCIheinz-app steht seit 01.12.2026 auf Stand `ed80729` (Build 20261201-165604). Das ist zugleich der Inhalt von `tools/inciheinz/` in der Plattform (byte-gleich, Test `tests/test_portierung.py`). Sicherung des alten Stands: Branch `sicherung/main-vor-portierung-2026-12-01`.
- Die Quelle liegt weiter in `src/` (Build setzt zusammen). `tools/inciheinz/` ist heute nur eine Kopie und darf nicht von Hand geändert werden.
- Die App ist ein Sonderfall (Legacy): klassische Skripte, Handler in Textvorlagen. Dafür gilt eine Ausnahme in `tests/test_rules.py` (`LEGACY_TOOL_PAGES`).
- Die Regression (`t83` bis `t144`, Golden-Ausgaben) liegt in der Plattform unter `tests/inciheinz/` (Aufruf über `tests/test_inciheinz.py`).

## Unverrückbar (sonst verlieren installierte Apps Daten oder Update)
- Adresse der App, Service-Worker-Bereich und Name der Datenbank `inciheinz-v2` bleiben unverändert. Schlüsselpräfix und Sicherungsformat bleiben.
- Verhalten gleich: die Golden-Ausgaben der Regression ändern sich durch den Umbau nicht (Abweichungen nur mit Begründung und mit Freigabe des Entwicklers).
- Ohne Verbindung muss alles weiter laufen (Flugmodus-Test des Entwicklers).

## Schritt 1: Umbau (im INCIheinz-Repo, Build und Regression bleiben grün)
1. Regeln lesen: `docs/MODULE.md`, `docs/agent/TECHNIK.md` (Abschnitt `data-click`), `tests/test_rules.py`.
2. Handler aus den Textvorlagen entfernen: jedes Bedienelement nennt seine Aktion als `data-click`, `data-input` oder `data-change`; eine Tabelle `ACTIONS` ordnet Namen den Funktionen zu. Kein `onclick=`, `oninput=`, `onchange=` mehr.
3. Die 61 klassischen Skripte werden ES-Module: genau ein Einstiegsmodul, Importe mit relativem Pfad und Endung `.js`, kein `export let` (Zustandsobjekt verwenden), kein Inline-Skript in `index.html`, keine Zyklen im Importgraphen.
4. Die Umhüllungsketten (`NAME_Ln`) aus Phase 3c-3 sind die Naht: sie werden zu normalen Importen und Aufrufen, ohne dass sich das Verhalten ändert. Vorher `funktionsvergleich.js` und `ansichtsvergleich.js` als Nachweis laufen lassen.
5. Ergebnis: ein Branch `release/inciheinz-<datum>` mit lauffähiger App. Die Legacy-Ausnahme in `tests/test_rules.py` entfällt in Schritt 3.

### Zusatz in Schritt 1: Rückweg zum Hub (gemeldet vom Entwickler, 01.12.2026)
Die App im Hub hat keine Kopfzeile der Plattform; wer sie öffnet, kommt nicht zur Startseite zurück (ohne Browserleiste, z. B. in einer installierten Hub-App, gar nicht). Fix in der App selbst, nicht in `lib/`: Läuft die Seite unter dem Pfad `/tools/inciheinz/` (also im Hub, nicht als eigenständige App an der Pages-Adresse), zeigt das Menü „Mehr“ oben einen Eintrag „Heinz UI“ (EN: „Heinz UI“, Untertitel „Zurück zur Startseite“ / „Back to the start page“) mit Link auf `/`. Als eigenständige App erscheint er nicht. Test: Seite unter `/tools/inciheinz/` zeigt den Eintrag und der Link ist `/`; unter der Wurzel eines Pakets fehlt er. Neue Texte EN und DE.

## Schritt 2: Quelle ziehen um (Entscheidung: die Quelle ist danach `tools/inciheinz/`)
Mit ES-Modulen ohne Build ist die Quelle die ausgelieferte App. Es bleiben nur zwei Erzeugungsschritte:
- `js/katalog-daten.js` und `katalog.json` aus `src/katalog_master.json` (Phase 3d, Test t143),
- `sw.js` mit Dateiliste und Build-Stempel (die flache Paketform im Strang Portierung erzeugt ihn künftig deterministisch aus Dateiliste und Inhalt).
Ablauf: Der Strang INCIheinz hängt PythonHeinz/AIUIheinz mit Schreibzugriff an (add_repo, push), trägt eine Zeile unter „Aktive Arbeit“ in `docs/agent/STAND.md` ein und legt die Modulquelle unter `tools/inciheinz/` ab. `src/` mit Katalog-Master, Werkzeugen, Golden und Dokumenten kommt nach `tools/inciheinz/src/` oder `docs/inciheinz/`; welcher Ort, entscheidet der Strang und trägt es in `docs/MODULE.md` ein. Das Paket nimmt `src/` nicht mit (`paket.json`, `ausschluss`; die Option baut der Strang Portierung).

## Schritt 3: Regeln und Tests in der Plattform
- `LEGACY_TOOL_PAGES` und der zugehörige Test in `tests/test_rules.py` entfernen; die Regeltests laufen für `tools/inciheinz/` wie für die anderen Werkzeuge.
- `bash tests/run_all.sh` grün, Regression `tests/inciheinz/` ohne Auffälligkeit.
- Handytest des Entwicklers: Installation weiter nutzbar, Bestand da, Flugmodus.

## Schritt 4: Auslieferung (Strang Portierung)
Der Strang Portierung erzeugt mit `python3 tools/portierung/paket.py inciheinz` das flache Paket, legt es nach Freigabe des Entwicklers auf `main` von INCIheinz-app (Sicherungsbranch vorher, Fast-Forward oder ein Commit, der nur App-Dateien ersetzt) und trägt den Stand in `docs/agent/STAND.md` ein. Danach ist die Plattform die einzige Quelle; `src/` und der Build im INCIheinz-Repo entfallen (Archivbranch `einfrieren/<datum>`).

## Nicht Teil dieses Auftrags
Fotos und neuer Speicher als Lesequelle (3b-3c) bleiben im Strang INCIheinz; Reihenfolge: erst Schritt 1 bis 3, dann 3b-3c in der Plattform.
Fundament (`lib/`, Hub, `server.py`) bleibt unberührt; trifft der Umbau etwas davon, vorher fragen.
