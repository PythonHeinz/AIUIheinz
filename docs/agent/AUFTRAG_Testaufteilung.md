# AUFTRAG Testaufteilung (Strang AIUIheinz-Tests)

Angelegt 10.12.2026 im Root-Strang nach Wunsch des Entwicklers (11:12). Startsatz: „AIUIheinz-Tests: nach `docs/agent/AUFTRAG_Testaufteilung.md`.“ **Berührt das Fundament** (`tests/run_all.sh`, Regeln in `UEBERGABE.md`): läuft allein, kein anderer Strang gleichzeitig am Fundament; **nach** `AUFTRAG_Musik_Entfernen.md` starten (die Musik-Apps sind dann schon aus den Tests).

## Anlass
Wer an Modellen oder Konfigurationen arbeitet, lässt mit `bash tests/run_all.sh` auch die Tests aller Werkzeuge laufen (zum Beispiel INCIheinz, docHeinz, Studio; bis 10.12.2026 auch heinzPAD, ReHeinz, tunaHeinz). Das kostet Zeit und prüft nichts, was die Änderung berühren kann.

## Ziel
Drei Läufe:
1. **Kern** (Standard ohne Argument): `lib/`, Hub, Server, Chat, Dashboard, Modelle, Konfigurationen, Personen, Sicherung, Handbuch, Hilfe, Regeln (`test_rules`), dazu die Listen der Werkzeuge (Hub zeigt alle, `tool.json` gültig), aber **nicht** die Funktionstests der einzelnen Werkzeuge.
2. **Werkzeug:** `bash tests/run_all.sh tool <id>` (zum Beispiel `inciheinz`, `picco`, `docheinz`, `convert2`, `wikiheinz`, `studio`, `avprompt`) startet nur dessen Tests (Python und Node, falls vorhanden).
3. **Alles:** `bash tests/run_all.sh all` wie bisher; Pflicht vor Meilensteinen und nach Änderungen am Fundament.

Die Zuordnung steht an **einer** Stelle (eine Tabelle in `tests/run_all.sh` oder `tests/gruppen.json`), nicht verstreut. Ein neues Werkzeug trägt dort seine Testdateien ein; `test_rules` meldet Testdateien, die in keiner Gruppe stehen.

## Arbeitsschritte
1. **Messen:** Dauer des vollen Laufs (Sekunden je Testdatei, die Seitentests je Shard) in `docs/agent/TECHNIK.md` vermerken.
2. **Zuordnen:** Jede Testdatei, jeden Ordner unter `tests/` und jede Testklasse in `test_pages.py` einer Gruppe (Kern oder Werkzeug-id) zuordnen. `test_pages.py` enthält Seitentests mehrerer Werkzeuge: per Klassenname oder Marker trennbar machen (Shards bleiben).
3. **Skript:** `run_all.sh` kennt `tool <id>`, `all`, das bisherige `<wort>` bleibt. Standard ohne Argument = Kern.
4. **Regeln anpassen:** `UEBERGABE.md` und `PROJEKTANWEISUNG.md` (Routine Schritt 2): vor dem Push Kern **und** die Tests der berührten Werkzeuge; Fundament berührt: alles.
5. **Messen:** neue Dauer des Kerns eintragen (Ziel: höchstens die Hälfte des vollen Laufs).
6. **Doku:** `TECHNIK.md` (Abschnitt Tests), `ENTWICKLUNGSVERLAUF.md`, `STAND.md`.

## Nicht tun
Keine Tests löschen oder abschwächen, keine Werkzeug-Ordner verschieben oder entfernen. Rote Altlasten (zum Beispiel `__pycache__`-Fall in `test_rules`) nicht still beheben, sondern melden.

## Fertig, wenn
Kern, jede Werkzeuggruppe und „alles“ laufen grün (oder mit denselben Altlasten wie vorher), die Zahl der Tests ist gleich wie vorher, die neue Dauer des Kerns steht dokumentiert.
