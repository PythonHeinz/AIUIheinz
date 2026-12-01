# AUFTRAG Portierung (Strang AIUIheinz-Portierung)

Angelegt 01.12.2026 vom Root-Strang auf Wunsch des Entwicklers (06:14). Strangname: **AIUIheinz-Portierung**. Grundlage: `ANFRAGE_INCIheinz_Fundament.md`, Antwort des Root-Strangs vom 01.12.2026 (Abschnitte A bis F). Dieser Auftrag deckt **Phase 0 (Trockenlauf)** ab; spätere Phasen sind nur vorgemerkt und brauchen je eine eigene Freigabe.

## Ziel
Ein Werkzeug der Plattform lässt sich als **eigenständige statische App** ausliefern (ohne Hub, ohne `server.py`), erzeugt aus festem Stand, nie von Hand gepflegt. Phase 0 beweist den Weg an einem kleinen Werkzeug, bevor INCIheinz darauf liegt.

## Entscheidungen des Entwicklers (01.12.2026, 12:55), sie ändern die Punkte unten
- **Datenbankname:** `lib/store.js` bekommt eine kleine Änderung: `HeinzStore` nimmt vor dem Öffnen einen **optionalen Datenbanknamen** an (zum Beispiel `HeinzStore.configure({ db: 'name' })` oder Option in `open()`); **ohne Angabe bleibt alles wie heute (`heinz`)**. Das ist ein **Eingriff ins Fundament mit Freigabe**: vorher Zeile unter „Aktive Arbeit“, Zeile in „Berührt Fundament“ (`STAND.md`), eigene Tests in `tests/test_store.py` (Standard unverändert, eigener Name öffnet eine andere Datenbank, Sicherung/Wiederherstellung und Schlüsselpräfix `heinz` unverändert) mit Mutationsprobe. Die Hub-Seiten rufen es nicht auf. Das Paket setzt den Namen aus `paket.json` in seinem Einstieg, **vor** dem ersten `HeinzStore.open()`.
- **Zwei erlaubte Abweichungen im Paket:** (a) eine **Wurzel-`index.html`**, die auf `tools/convert2/index.html` weiterleitet (die Seite lädt ihre Bausteine über `../../lib/`, das Paket behält deshalb die Ordnerform der Plattform); (b) der **Manifest-Verweis** (`/manifest.webmanifest` ist das Manifest des Hubs) wird durch den Verweis auf das **eigene** Manifest des Pakets ersetzt (`start_url` und `scope` zeigen auf den Paketeinstieg). **Alles andere im Paket ist byte-gleich zur Plattform.** Beides steht in der Ausgabe des Skripts und wird getestet (Vergleich Datei für Datei, Ausnahmen ausdrücklich benannt).
- Berührt wird damit zusätzlich: `lib/store.js`, `tests/test_store.py` (und die Chronik in `STAND.md`). `lib/core.js`, `lib/providers.js`, `server.py`, `index.html`, `sw.js` bleiben tabu (nur nach Rückfrage).

## Phase 0 – Trockenlauf an convert2
**Werkzeug:** `tools/convert2/` (klein, modular, Handytest U bestanden).

1. **Bausteine benennen.** Neue Datei `tools/convert2/paket.json` (nicht `tool.json`: `server.py` lässt nur die Schlüssel in `TOOL_KEYS` durch, und `server.py` ist Fundament): Liste der benötigten Dateien aus `lib/` (Module, `core.css`, `core.js`, `icons.svg`, was convert2 wirklich nutzt), Name, Kurzname, Farbe und Symbol für Manifest und Symbol der App, Datenbankname der App.
2. **Paketskript.** Neues Skript `tools/portierung/paket.py` (nur Standardbibliothek). Es liest `paket.json` und die Importe der Werkzeugmodule, sammelt die nötigen Dateien (keine Kopie von Hand) und schreibt ein Paket: Ordner mit eigener `index.html`, `manifest.webmanifest`, `sw.js` (Netz zuerst, Dateiliste), den Modulen und den Bausteinen unter `lib/`. **Importpfade werden nicht umgeschrieben, sondern bleiben gültig**; Ausnahmen nur die zwei oben benannten (Paket hat dieselbe Ordnerform wie die Plattform; läuft die Seite unter einem Unterpfad, funktionieren die relativen Pfade). Falls das nicht trägt, vor dem Weiterbauen den Entwickler fragen. Ausgabe nach `paket/convert2/` **nur im Branch**, nie in `main`.
3. **Entkopplung nur, wo nötig.** Das Paket setzt in seinem Einstieg selbst, was ihm der Hub sonst gibt: Speicher (eigene IndexedDB über die neue Option in `lib/store.js`, Name aus `paket.json`, nicht `heinz`), Haken „Online erlauben“ (Standard aus), Sprache und Thema. Berührt das Dateien in `lib/` (Fundament), vorher fragen; Ziel ist, `lib/` unverändert zu lassen.
4. **Tests** (`tests/test_portierung.py`, Playwright, simulierte Daten):
   - Das Paket läuft auf einem **statischen Server ohne `server.py`** (`python3 -m http.server`).
   - **Keine Importe außerhalb des Pakets** (Prüfung aller `import`-Pfade und `src`/`href`).
   - Ohne Haken „Online erlauben“ **keine Anfrage nach außen**.
   - Datenbank getrennt von `heinz` (anderer Name; keine Spur von `heinz` in `localStorage`/IndexedDB des Pakets).
   - Das Paket enthält **nur erzeugte Dateien**: ein zweiter Lauf erzeugt dasselbe (byte-gleich).
   - Eine Konvertierung (Text zu Markdown, EPUB) liefert dasselbe Ergebnis wie im Hub.
   - Mutationsproben für jede neue Regel.
5. **Auslieferung für den Handytest.** Der Strang pusht das Paket auf den Branch **`trockenlauf/convert2`** von `PythonHeinz/AIUIheinz` (Tags lassen sich aus dem Container nicht pushen; Branch genügt), nie nach `main`. Der Entwickler holt es getrennt von seinem Klon (kein Branchwechsel im Klon der App): `git fetch`, `git worktree add ~/trockenlauf origin/trockenlauf/convert2`, `python3 -m http.server 3100 -d ~/trockenlauf/paket/convert2`, dann `http://localhost:3100`. Andere Adresse bedeutet getrennten Speicher. Der Strang schreibt diese Befehle genau so in `docs/HANDYTEST.md` (neuer Abschnitt Portierung).
6. **Handytest (Entwickler):** Start ohne Hub und ohne `server.py`; läuft im Flugmodus; Installation als eigene App; eine Konvertierung (Text zu Markdown, EPUB); nach Neustart ist der Zustand da; unter Port 3000 (Hub) ist davon nichts zu sehen (Gegenprobe zur Datenhaltung); keine Anfrage nach außen.

## Nicht in Phase 0
- **INCIheinz** (Phase 2, erst nach Abschluss des Modulumbaus 3c/3d und grünem Trockenlauf): eigener Auftrag. Das Paket ersetzt dort nur erzeugte Dateien; Quelltexte und Dokumente von INCIheinz bleiben unberührt; Ziel erst Branch `release/inciheinz-<Datum>` in `PythonHeinz/INCIheinz-app`, Wechsel nach `main` (Pages-Adresse der Nutzerin) erst nach Handytest und ausdrücklicher Freigabe. Die Legacy-Ausnahme in `tests/test_rules.py` und der Folgeauftrag stehen in der Antwort vom 01.12.2026 (`ANFRAGE_INCIheinz_Fundament.md`, Weg A).
- **Anbieter-Schicht** (Phase 1, eigener kleiner Auftrag, nützt auch Studio, Sheet, Scanner): in `lib/providers.js` JSON-Modus mit Schema für Google nativ und OpenAI-Art, Zeitgrenze, einheitliche Fehlercodes `aus, key, modell, limit, dienst, leer, zeit, netz, zu-lang, format`. Berührt das Fundament; nur ein Strang zur Zeit.
- Kein allgemeines Framework: verallgemeinert wird erst am zweiten Fall.

## Regeln
- Vor der ersten Änderung: `git pull --rebase`, „Aktive Arbeit“ in `STAND.md` lesen (andere Zeile unter 24 Stunden oder berührtes Fremdmodul: erst fragen), eigene Zeile eintragen, pushen.
- Berührt wird nur: `tools/portierung/`, `tools/convert2/paket.json`, `tests/test_portierung.py`, `tests/run_all.sh` (neuer Test), Dokumente. **`lib/store.js` nur für die beschlossene Option des Datenbanknamens; `lib/` sonst, `server.py`, `index.html`, `sw.js` nur nach Rückfrage.** Findet das Skript `tools/portierung/` als Werkzeug im Hub? Nein: es hat keine `tool.json` und erscheint nicht in `/api/tools` (Test).
- Nichts als am Gerät geprüft melden, was nur simuliert lief.
- Am Ende: `STAND.md` (Zeile entfernen, Strangtabelle, Module, Chronik „Berührt Fundament“, falls berührt), `ENTWICKLUNGSVERLAUF.md`, `docs/MODULE.md`, `docs/HANDYTEST.md`, `bash tests/run_all.sh` grün.

## Startsatz
„AIUIheinz-Portierung: nach docs/agent/AUFTRAG_Portierung.md, Phase 0.“
