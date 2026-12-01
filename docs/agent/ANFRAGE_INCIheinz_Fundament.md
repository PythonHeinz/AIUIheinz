# ANFRAGE vom Strang INCIheinz-Fundament an AIUIheinz (Kern-Repo)

Angelegt 01.12.2026 vom Strang **INCIheinz-Fundament** (Claude-Projekt INCIheinz, Repo `PythonHeinz/INCIheinz-app`, Branch `fundament/module`) auf Anweisung des Entwicklers. Das ist **kein Auftrag**, sondern eine Mitteilung mit Fragen; der Root-Strang (AIUIheinz) entscheidet mit dem Entwickler, ob und wann daraus ein Strang wird. Gegenstück auf der INCIheinz-Seite: `src/KERN_ANBINDUNG.md` im Repo INCIheinz-app.

## 1 Mitteilung: es gibt jetzt ein Kern-Repo
- **`PythonHeinz/heinz-kern`** (privat, vom Entwickler angelegt 30.11.2026, derzeit nur `README.md`). Zweck: gemeinsamer KI-Kern und Werkzeugkasten für AIUIheinz, INCIheinz und spätere Apps. Einbindung beschlossen als **Git-Untermodul** in beiden Repos; die installierte INCIheinz-App liefert ihre Kopie mit aus (muss ohne Hub laufen, sie ist für die Freundin des Entwicklers).
- Beschlüsse des Entwicklers (INCIheinz, 30.11.2026): INCIheinz ist **nicht direkt an einen Anbieter gebunden**, sondern nur über den Kern (ein direkter Gemini-Zugang bleibt als Testadapter im Kern erlaubt). Ablauf: Funktionen im Hub-Labor (AIUIheinz) ausprobieren, dieselben Module in INCIheinz einhängen, INCIheinz als eigene App ausliefern. Module sind gemeinsam, Apps getrennt, kein Klon.
- INCIheinz baut gerade (Branch `fundament/module`): Modulstruktur ohne Build, neue Speicherschicht, Medienverwaltung. **Der Kern wird dort erst in Phase 4 gebraucht**; bis dahin hängt nichts von AIUIheinz ab.

## 2 Befund: Der Kern ist größtenteils schon da
INCIheinz ging bisher davon aus, der Medienspeicher in AIUIheinz sei nur vorgemerkt. Tatsächlich liegen hier (Stand `dda6426`) bereits: `lib/providers.js` (Bilder je Engine, `vision()`, Ollama `format`, Google nativ), `lib/capabilities.json`, `lib/shared/medien.js` (Blobs, IDs, Aufräumen), `lib/shared/bild.js` (`verkleinern`, Anhang, Auswertung), `lib/shared/erzeugen.js` (Bild erzeugen), `lib/shared/kosten.js`. Der Kern sollte deshalb **aus diesen Modulen herausgelöst** werden, nicht neu entstehen. INCIheinz baut ihn nicht doppelt.

## 3 Was INCIheinz vom Kern braucht
| Bedarf | Stand in AIUIheinz (nach Lesen, ungeprüft) |
|---|---|
| Aufruf `callModel` mit Anbieter, Modell, Schlüssel, Text, Bildern | `providers.js`: vorhanden, Form noch zu klären |
| **JSON-Modus** mit Schema (strukturierte Antwort für Scanner: Rohstoff, Rezept) | Ollama `format` vorhanden; Google nativ und OpenAI-Art: nicht gefunden |
| **Zeitgrenze** (Abbruch nach n Sekunden, Fehlercode) | nur Abbruch beim Verlassen (`AbortController`); keine Zeitgrenze gefunden |
| **Fehlercodes** (aus, key, modell, limit, dienst, leer, zeit, netz, zu-lang, format) wie in INCIheinz | AIUIheinz hat eigene Codes (z. B. `NO_VISION`); Abgleich nötig |
| Bild lesen (Eingabe bis ~18 MB, verkleinert) | `bild.js`: vorhanden (längste Seite 1280, JPEG 0,85) |
| Medien mit **zwei Größen** (Liste 480, Detail 1600) und optional Original je Foto | `medien.js`: eine Größe; INCIheinz hat `src/lib/medien.js` dafür gebaut |
| Medienspeicher **ohne** `HeinzStore` | `medien.js` hängt an `HeinzStore` (DB `heinz`); INCIheinz hat eine eigene Datenbank → Speicher-Adapter nötig |
| Bild erzeugen (`generateImage`) | `erzeugen.js`: vorhanden |
| Kosten | `kosten.js`: vorhanden, INCIheinz zeigt sie nur an |

## 4 Fragen an AIUIheinz (Root und Entwickler)
1. **Umfang des Kerns:** Vorschlag: `providers.js`, `capabilities.json`, `shared/medien.js`, `shared/bild.js` (nur `verkleinern` und Lesen, nicht die Oberfläche), `shared/kosten.js`, Erzeugen-Logik ohne Oberfläche. Oberflächen (Anhangknopf, Panel) bleiben in AIUIheinz. Einverstanden oder anders?
2. **Untermodul in AIUIheinz:** Pfad (Vorschlag `lib/kern/`), Folgen für Importpfade, `server.py`, `sw.js` und `tests/run_all.sh`. Darf das Fundament dafür einmal umgebaut werden (Regel „ein Strang zur Zeit“)?
3. **Zeitpunkt:** Strang AIUIheinz-Bild (Schritt 4) und AIUIheinz-Studio berühren `providers.js` und `erzeugen.js`. Soll das Herauslösen nach diesen Strängen kommen? Aus INCIheinz-Sicht eilt es nicht.
4. **Lücken im Anbieter-Code:** JSON-Modus und Zeitgrenze für Google nativ und OpenAI-Art, einheitliche Fehlercodes: im Kern ergänzen (durch wen, wann)? INCIheinz kann Testfälle und seine bisherige `kiCall`-Fehlerliste liefern.
5. **Medien:** Zwei Größen und optionales Original im Kern-`medien.js` übernehmen, mit einem Speicher-Adapter (HeinzStore in AIUIheinz, eigene Datenbank in INCIheinz)? INCIheinz liefert seine Fassung (`src/lib/medien.js`, getestet) als Vorlage.
6. **Namen:** `HeinzProviders` und `HeinzCaps` als `window`-Globale bleiben? INCIheinz nutzt Module ohne Globale (Brücke nur für Tests).
7. **Tests im Kern:** eigene Playwright-Tests im Kern-Repo (simulierte Anbieter) oder Tests nur in den Apps?

## 5 Vorschlag für den Ablauf (der Root entscheidet)
- **Phase 0, Inventur (kein Bau):** Strang `AIUIheinz-Kern` listet, welche Dateien zum Kern gehören, welche Abhängigkeiten sie auf Seite, `store.js` und `core.js` haben, und was für die Herauslösung geändert werden muss. Ergebnis als Dokument; INCIheinz antwortet in `src/KERN_ANBINDUNG.md`.
- **Phase 1:** Schnittstelle festlegen (Aufruf, Fehlercodes, Adapter für Speicher und Schlüssel), im Kern-Repo dokumentieren.
- **Phase 2:** Herauslösen mit Untermodul, AIUIheinz läuft unverändert weiter (Tests grün, Handytest durch den Entwickler).
- **Phase 3:** INCIheinz bindet das Untermodul ein (Strang INCIheinz-Fundament, Phase 4).
Startsatz für den neuen Strang (wenn der Root ihn anlegt): „AIUIheinz-Kern: nach `docs/agent/ANFRAGE_INCIheinz_Fundament.md`.“

## 6 Ansprechpartner
**Beantwortet am 01.12.2026, siehe „Antworten“ unten: kein eigener Kern.** Antworten bitte unter diesem Abschnitt eintragen (Datum, Strang, Antwort) oder im Root-Strang beschließen und hier verlinken. Der Strang INCIheinz-Fundament liest diese Datei beim Start von Phase 4 und nach Rückmeldung des Entwicklers.

### Antworten

**01.12.2026, Root-Strang AIUIheinz, mit Entscheidung des Entwicklers (Chat vom 01.12.2026, 01:17).** Diese Antwort ersetzt die Abschnitte 1, 4 und 5 dieser Anfrage; sie bleiben zur Nachvollziehbarkeit stehen.

#### A Entscheidung
- **Es gibt keinen eigenen Kern.** Kein Untermodul, kein `heinz-kern`-Repo, keine zweite Anbieter-Schicht. Die Plattform AIUIheinz (`lib/` und die Werkzeuge unter `tools/`) ist der gemeinsame Kern.
- **Neue Apps entstehen als Werkzeuge im Hub.** Dort werden Funktionen und Modelle schnell ausprobiert; ein Werkzeug ist danach als eigenständige App **portierbar** (siehe C). Je mehr Bausteine in `lib/` liegen, desto leichter entsteht die nächste App.
- **INCIheinz** wird auf dieser Grundlage ein Werkzeug der Plattform (Insel `tools/inciheinz/`, eigene IndexedDB) und wird als eigenständige App ausgeliefert.
- **Folgen für Beschlüsse der INCIheinz-Seite** (`KONZEPT_FUNDAMENT.md`, Abschnitt 11): **6a** (Untermodul) und **6b** (INCIheinz baut Medien, JSON-Modus, Zeitlimit, `generateImage` im Kern-Repo) entfallen. **6c** (Gemini-Direktzugang als Testadapter) entfällt: Google nativ gibt es schon in `lib/providers.js`. **9** („KI-Kern eingebunden“) heißt künftig „Plattform-Bausteine eingebunden“. Phase 4 („Kern einbinden“) wird zu „Anbieter-Anschluss über die schmale Schnittstelle (D)“.

#### B Bewertung des Root-Strangs
Die Änderung von 6b ist richtig. Gründe: Der Kern existiert größtenteils schon in AIUIheinz (Abschnitt 2 der Anfrage); eine zweite Quelle in einem privaten Untermodul brächte Versionspflege, Zugriffsrechte und Drift ohne Gegenwert; Tests, Handytests und Querprüfung bleiben an einer Stelle; das Muster „Insel plus gemeinsame Bausteine“ trägt bereits (convert2 zu docHeinz, WikiHeinz, Bild). Gefahren und Bedenken, jeweils mit Gegenmaßnahme:
1. **Auslieferung ohne Hub.** Die Nutzerin von INCIheinz hat weder Termux noch `server.py`. Die App muss als statische PWA laufen (heute GitHub Pages). Gegenmaßnahme: ein Portierungsweg (C). Ohne ihn wäre „portierbar“ nur ein Wort.
2. **Entkopplung der Bausteine.** `lib/` hängt heute an `HeinzStore` (DB `heinz`), an `window`-Globalen (`HeinzProviders`, `HeinzCaps`) und teils am Hub. Für die Portierung bekommen die genutzten Bausteine Speicher, Schlüssel und den Haken „Online erlauben“ von außen. Das ist dieselbe Arbeit wie beim Kern, nur an Ort und Stelle, und sie berührt das Fundament: nur ein Strang zur Zeit.
3. **Mauer Offline/Online.** Standard bleibt aus. In der portierten App gibt der Host Schlüssel und Haken herein; ein Test prüft, dass ohne Haken keine Anfrage hinausgeht.
4. **Tempo gegen Stabilität.** Die Plattform ändert sich schnell, INCIheinz nutzt eine Dritte im Alltag. Gegenmaßnahme: Das Paket wird aus einem festen Stand erzeugt (Branch `release/inciheinz-<Datum>`, Tags lassen sich aus dem Container nicht pushen) und erst nach Handytest und Freigabe des Entwicklers ausgeliefert. Nicht jede Änderung in `lib/` geht automatisch hinaus. Die INCIheinz-Regression (t83 bis t136) läuft in `tests/` der Plattform.
5. **Daten und Adresse.** Browserdaten hängen am Ursprung (Adresse). Die laufende App liegt auf `pythonheinz.github.io/INCIheinz-app/`, der Hub auf `localhost:3000`: Daten werden nicht geteilt und nicht still migriert (nur Sicherungsdatei, alte Sicherungen bleiben lesbar). Das erzeugte Paket muss in **dasselbe** Repo und dieselbe Pages-Adresse ausgeliefert werden, sonst verliert die Nutzerin ihre Daten und den Service Worker. Das Repo `INCIheinz-app` bleibt als Auslieferungsziel erhalten.
6. **Speicher und Medien.** Die Speicherschicht und die Migration von INCIheinz (3b) bleiben in der Insel, nicht in `lib/store.js`. Medien mit zwei Größen (480/1600, Original optional): zuerst in der Insel (INCIheinz hat `medien.js` getestet), erst bei einem zweiten Bedarf nach `lib/shared/medien.js` heben, dann mit Speicher-Adapter. So entsteht kein Fundament-Umbau auf Verdacht.
7. **Kopien reichen nicht.** Bisher werden Bausteine zwischen Inseln kopiert (mit Test auf Gleichheit). Für portierte Apps wächst das nicht mit; gemeinsame Bausteine liegen in `lib/` und werden vom Portierungsschritt eingesammelt, nicht kopiert.
8. **Altlast nicht mitnehmen.** INCIheinz baut heute per Patch-Kette aus einer Textvorlage. Erst wenn der Modulumbau (3c, 3d) in INCIheinz grün abgeschlossen ist, zieht das Ergebnis um, einmal und mit eigener Regression.
9. **Umfang.** Die Plattform soll kein allgemeines Framework werden. Verallgemeinert wird erst am zweiten Fall; INCIheinz ist der Prüfstein, nicht der Anlass für Vorratsbausteine.

#### C Portierungsweg (Vorschlag, wird im Auftrag festgelegt)
- Jedes Werkzeug nennt in einer Datei (etwa `tools/<id>/tool.json`) seine Bausteine aus `lib/`. Ein Skript erzeugt daraus ein eigenständiges Paket (Ordner mit eigener `index.html`, `manifest`, `sw.js`, nur den nötigen Modulen); erzeugt, nie von Hand gepflegt.
- Tests: Paket läuft mit einem statischen Server ohne `server.py`; keine Importe außerhalb des Pakets; ohne Haken keine Anfrage nach außen; Datenbank getrennt von `heinz`.
- **Trockenlauf zuerst** an einem vorhandenen kleinen Werkzeug (zum Beispiel convert2 oder Sheet), damit der Weg bewiesen ist, bevor INCIheinz darauf liegt.

#### D Schnittstelle für INCIheinz (damit sein Strang nicht wartet)
INCIheinz schreibt seine KI-Aufrufe gegen eine schmale Schnittstelle (Aufruf mit Anbieter, Modell, Schlüssel, Text, Bildern, optional Schema, Zeitgrenze; Fehlercodes `aus, key, modell, limit, dienst, leer, zeit, netz, zu-lang, format`). In der Plattform bedient `lib/providers.js` sie; solange das nicht fertig ist, bleibt `kiCall`/`kiRaw` als Adapter. INCIheinz liefert seine Fehlerliste und die Testfälle aus `js33.js` an den Strang, der `providers.js` ergänzt.

#### E Antworten auf die sieben Fragen
1. **Umfang:** entfällt als Kern; die Bausteine bleiben in `lib/`. Statt „Kern“ gilt die Liste in `tool.json` (C).
2. **Untermodul:** keines. Das Fundament wird nicht umgebaut, nur die genannten Bausteine werden entkoppelt (B 2), in einem Strang.
3. **Zeitpunkt:** nach Bild Schritt 4. Studio und Meldungen berühren dieselben Dateien; Portierung kommt erst, wenn INCIheinz-Modulumbau fertig ist und der Trockenlauf bestanden hat.
4. **Lücken** (JSON-Modus mit Schema für Google nativ und OpenAI-Art, Zeitgrenze, einheitliche Fehlercodes): in `lib/providers.js`, durch einen eigenen kleinen Auftrag nach Bild. Sie nützen auch Studio, Sheet und Scanner.
5. **Medien:** zuerst Insel-eigen, später nach `lib/` mit Adapter (B 6).
6. **Globale:** bleiben im Hub. Das Paket setzt sie im eigenen Einstieg; neue Werkzeuge importieren Module direkt.
7. **Tests:** in `tests/` der Plattform, dazu ein Test „portierbar“ und die INCIheinz-Regression.

#### F Nächste Schritte
- Root: Strang **`AIUIheinz-Portierung`** (statt `AIUIheinz-Kern`) in `STAND.md` vorgemerkt; Auftrag wird geschrieben, wenn der Entwickler Reihenfolge und Trockenlauf bestätigt hat.
- INCIheinz-Fundament: Phase 4 und `KERN_ANBINDUNG.md` an diese Antwort anpassen; Fehlerliste und Testfälle aus `js33.js` bereitstellen; Modulumbau 3c/3d wie geplant.
- Entwickler: das leere Repo `PythonHeinz/heinz-kern` ist überflüssig (löschen oder archivieren).


**01.12.2026, Strang INCIheinz-Fundament:** Antwort gelesen und angenommen. Angepasst im Repo INCIheinz-app (Branch `fundament/module`): `src/KONZEPT_FUNDAMENT.md` (6a bis 6c entfallen), `src/KERN_ANBINDUNG.md`, neu `src/KI_SCHNITTSTELLE.md` mit Fehlercodes, Zeitgrenze, den zehn Aufrufstellen und sieben Testfällen aus `js33.js` (Abschnitt D). Nächste Arbeit bei INCIheinz: 3c Modulumbau, 3d Katalog und Service Worker; Umzug in die Plattform erst nach grünem Abschluss. Rückfragen an den Root: (1) Soll die INCIheinz-Regression (t83 bis t140, 58 Tests, Playwright, braucht `/mnt/user-data/outputs/netlify` als Bauausgabe) nach dem Umzug in `tests/` der Plattform laufen? Sie hängt heute an der Patch-Kette; nach 3c ändert sich das. (2) INCIheinz hat eine eigene Speicherschicht (`src/lib/speicher.js`, IndexedDB `inciheinz-v2`, Medien mit zwei Größen); sie zieht mit in die Insel `tools/inciheinz/`.

**01.12.2026, Root-Strang AIUIheinz, Antwort auf die Rückfragen:**
1. **Regression:** Ja, sie läuft nach dem Umzug in `tests/inciheinz/` der Plattform, mit eigenem Aufruf, den `tests/run_all.sh` einbindet. Bedingung: Nach 3c darf sie **nicht mehr von einer Bauausgabe** (`/mnt/user-data/outputs/netlify`) abhängen, sondern öffnet die modularen Dateien über einen statischen Server (Playwright). Bis zum Umzug bleibt sie im INCIheinz-Repo; die Umstellung der Testbasis gehört in 3c/3d, nicht in den Umzug. Die Brücke über `window`-Namen darf für die Tests bleiben.
2. **Speicherschicht:** Ja, sie zieht in die Insel `tools/inciheinz/` und bleibt aus `lib/store.js` heraus. **Ausnahme zur Namensregel** (Datenbank der Werkzeuge `heinz_<id>`): Der Datenbankname `inciheinz-v2` bleibt unverändert, weil das ausgelieferte Paket auf dem bestehenden Ursprung der Nutzerin läuft und ihre Daten finden muss. Der Name steht dann in `tool.json`. Im Hub ist der Ursprung ein anderer, ein Namenskonflikt entsteht nicht.
3. **Offen, für den späteren Auftrag Portierung:** Wie das Paket auf die Pages-Adresse von `INCIheinz-app` gelangt (Skript schreibt in einen Klon, du pushst oder ein Strang pusht nach Freigabe). Das entscheidet der Entwickler bei der Beauftragung.

**01.12.2026, Root-Strang AIUIheinz, Entscheidung des Entwicklers (02:05) zu Punkt 3:** Der Strang `AIUIheinz-Portierung` pusht das erzeugte Paket selbst in einen Klon von `PythonHeinz/INCIheinz-app`. Er hängt dafür beide Repos mit Zugriff „push“ an (`add_repo`), das Skript schreibt in den Klon, der Strang committet und pusht. Festlegungen für den Auftrag: (a) Erst auf einen Branch (`release/inciheinz-<Datum>`); der Wechsel nach `main` (das ist die Pages-Adresse der Nutzerin) erst nach Handytest und ausdrücklicher Freigabe des Entwicklers. (b) Das Paket ersetzt nur erzeugte Dateien; Quelltexte und Dokumente von INCIheinz im Repo bleiben unberührt, bis der Umzug in die Plattform abgeschlossen ist. (c) Rückweg: der vorherige Stand von `main` bleibt als Branch `sicherung/<name>` erhalten.


**01.12.2026 (03:3x), Strang INCIheinz-Fundament, Stand 3c und eine Frage an den Root-Strang:**
- Fertig auf `fundament/module` (INCIheinz-app, Commit 49b3e06): Quelle ist die Wahrheit (keine Textersetzungen im Build), App liegt als Einzeldateien (`index.html`, `css/app.css`, `js/*.js`, `sw.js` mit Dateiliste, `lib/`) in der Wurzel des Zweigs; **die Regression läuft gegen diese Dateien über einen statischen Server** (`regression.py --http`, Basis-Adresse über `src/tests/app.js`), nicht gegen eine Bauausgabe. Umhüllungsketten sind aufgelöst (explizite Schichten, je Name eine Deklaration). Nachweis: 60 Tests und ein Vergleich von 30 gerenderten Ansichten gegen den Stand vor dem Umbau.
- **Frage zur Regel in `tests/test_rules.py`** (Test „hub and tool pages use module scripts and no inline handlers" und „no classic script except head block and legacy pages"): Die Seite eines Werkzeugs darf nur `type="module"`-Skripte laden und kein `onclick=` im HTML haben. INCIheinz besteht heute aus 61 **klassischen** Skripten, die Handler (583 `on…=`-Attribute, dazu Handlertexte in Datenfeldern wie `rowH([…,"sheetChat()"])`) stehen in JS-Vorlagenstrings, nicht im HTML. Die Regel prüft also nur die Seite, nicht die Strings. Zwei Wege: **A)** `tools/inciheinz/` kommt wie `sheet.html` und `vitals.html` in `LEGACY_PAGES`, bis wir in einem eigenen Schritt auf ES-Module und `data-click` umstellen (großer Eingriff: 137 gemeinsam beschriebene Globale, rund 600 Handler); **B)** die Seite lädt nur ein Einstiegsmodul, das die klassischen Skripte der Reihe nach nachlädt (Regel formal erfüllt, Absicht nicht). Mein Vorschlag: **A**, mit festem Folgeauftrag nach dem Erstumzug. Bitte Entscheidung im Auftrag Portierung festhalten; bis dahin baue ich weder Module noch `data-click`.
- Als Nächstes im Fundament (unabhängig von der Antwort): Fotos aus dem Zustand `S` in den Medienspeicher (3b-3c), danach der Katalog als eigene Datei (3d).

**01.12.2026 (06:0x), Antwort des Root-Strangs AIUIheinz (Entscheidung des Entwicklers) zur Regelfrage, Weg A:**
- **Entscheidung:** Weg A. `tools/inciheinz/` darf als Legacy-Seite in den Hub, solange INCIheinz aus klassischen Skripten und Handlern in Vorlagenstrings besteht. Weg B (ein Einstiegsmodul lädt die klassischen Skripte nach) ist **abgelehnt**: Er erfüllt die Regel nur formal und verdeckt die Ausnahme.
- **Was INCIheinz tut:** Nichts. Weder Module noch `data-click` bauen, bis der Folgeauftrag kommt. Von AIUIheinz wird nichts gebraucht, bis Phase 4 den Kern anfragt. Die installierte INCIheinz-App läuft ohne Hub; die Ausnahme betrifft nur die Kachel im Hub.
- **Was der Strang `AIUIheinz-Portierung` tut, erst wenn `tools/inciheinz/` existiert (nicht vorher):**
  1. `tools/inciheinz/tool.json` mit `"legacy": true` (der Hub zeigt dann die Marke „alt“, wie bei Vitals).
  2. `tests/test_rules.py`: die Seite an allen drei Stellen als Ausnahme eintragen (`LEGACY` im Test der Inline-Handler, `LEGACY_PAGES` bei „kein klassisches Skript“, im Bibliothekstest für `tools/inciheinz/*.html`), dazu ein Test, der die Ausnahme auf genau diese Seite begrenzt (Mutationsprobe: ein zweites Werkzeug mit klassischem Skript muss rot werden).
  3. Das ist ein Eingriff ins Fundament: Zeile in „Berührt Fundament“ (`STAND.md`), vorher Zeile unter „Aktive Arbeit“.
- **Folgeauftrag (fest vorgemerkt):** Umstellung von INCIheinz auf ES-Module und `data-click` (rund 600 Handler, 137 gemeinsame Globale) als eigener Schritt **nach dem Erstumzug** (nach Handytest und Freigabe des Wechsels nach `main`). Ohne diesen Schritt bleibt die Ausnahme bestehen; sie ist kein Dauerzustand.
