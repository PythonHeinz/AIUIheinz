# INCIheinz – Fundament: Bestandsaufnahme (Phase 1)

Strang `INCIheinz-Fundament`, Phase 1, 30.11.2026. Ausgangsstand: Commit `9ec01c7` (App eingefroren bei `b000b0c`). Reine Lese-Analyse, **kein App-Code geändert**. Alle Zahlen stammen aus Skripten über `src/proto/` und sind Heuristiken (Textsuche, keine Syntaxanalyse); Abweichungen im Einzelfall sind möglich. Nichts davon wurde am Gerät geprüft.

## 0 Kurzfassung

- **Eine Datei, 52 Quelltexte, ein Namensraum.** `index.html` (1,83 MB, 3 950 Zeilen) entsteht aus einer eingefrorenen Vorlage `tpl5_pre6.html` (80 KB) plus 49 `js*.js`, 3 Testdaten-Dateien, 2 CSS-Dateien, Symbolen, QR-Code, dem Katalog (rund 0,6 MB) und den Übersetzungen (rund 0,26 MB). Alles landet in **einem** `<script>` als klassisches Skript ohne `import`/`export`.
- **Die Patch-Kette arbeitet auf Text.** `patch7.py` ersetzt rund 30 Textstellen der Vorlage, `p7b.py` (in `patch7.py` per `exec` geladen) weitere rund 87. Danach folgen `patch6.py` (Symbole, 10 Ersetzungen) und `patch4.py` (Sprachschicht, 2). Wer eine Funktion ändern will, muss die Vorlage, bis zu drei Patchstufen und die Reihenfolge der `js*.js` kennen.
- **Umhüllungen sind begrenzt, aber real:** 75 Namen sind mehrfach deklariert oder zur Laufzeit neu belegt (12 mehrfach deklariert, 66 umhüllt, Überschneidung enthalten). Die Spitzen nach Zahl der Dateien, die den Namen neu belegen: `artikel` (7 Dateien), `sheetMehr` (7), `sheetProduct` (5), `draw` (4), `lager` und `sheetSettings` (je 3).
- **Zustand:** Ein globales Objekt `S` (519 Vorkommen, 32 Eigenschaften), dazu `Q` (Listenfilter, 8), `R` (Route, 140 Vorkommen), `RZIM` (Import-Zustand), `LANG`/`LOC`, `CAT`/`CM` (Katalog) und rund 80 weitere veränderliche Globale mit Präfixen (`RZ…`, `KI_…`, `LB`, `XS` usw.).
- **Tests:** 88 Dateien in `src/tests` (t83 bis t136, plus Hilfsdateien), 81 rufen globale Funktionen direkt über `page.evaluate` auf (etwa 70 verschiedene Namen, 441 Aufrufe). Das ist die größte Bindung an den Namensraum.
- **KI-Schicht:** `kiRaw`/`kiCall` in `js33.js` (ein Aufruf, Gemini nativ, JSON-Modus, Bilder, Zeitlimit, eigene Fehlercodes). AIUIheinz hat mit `lib/providers.js` (51 KB) eine breitere Schicht (sechs Anbieter, Streaming, Fähigkeiten), aber **ohne Bilder-Eingabe und ohne JSON-Modus**. **Bildgenerierung ist in AIUIheinz nur als Daten beschrieben** (`lib/capabilities.json`, Einträge `imagen_predict`, `gemini-*-image`), Aufrufcode habe ich nicht gefunden.

## 1 Build-Kette

Aufruf `src/build.sh` (läuft nur im Chat-Container, harte Pfade `/mnt/user-data/…` und `/home/claude/work`):

| Stufe | Skript | liest | schreibt | Inhalt |
|---|---|---|---|---|
| 0 | (Archiv) `patch.py`, `patch2.py`, `patch3.py`, `patch5.py` | `tpl2…tpl5.html` | `tpl3…tpl5.html` | **Nicht mehr im Build.** Haben die Vorlage bis `tpl5_pre6.html` erzeugt, die Zwischenvorlagen fehlen im Repo. Tote Dateien, rund 56 KB. |
| 1 | `patch7.py` (+ `p7b.py` per `exec`) | `tpl5_pre6.html`, alle `js*.js`, `testdaten*.js`, `css18.css`, `css23.css`, `uploads_lager-app/qr.js` | `tpl5_pre7.html` | Verkettet 52 JS-Dateien in fester Reihenfolge und fügt sie vor `(async()=>{await load();…` ein; ersetzt Textstellen der Vorlage (`R(alt,neu)` mit Zähl-`assert`); hängt CSS vor `</style>`. |
| 2 | `patch6.py` | `tpl5_pre7.html`, `/mnt/user-data/outputs/symbole/*.svg` | `tpl5.html` | Bettet die Symbole als `SY` ein, ersetzt `ic`/`vic` durch Umhüller (`ic0`/`vic0` bleiben als alte Fassung), kleine Änderungen an `scan`, `viewCols`, `setSort`. |
| 3 | `patch4.py` | `tpl5.html`, `i18n_es.py` (importiert `i18n_en.py`, `i18n7.py`) | `tpl6.html` | Bettet Wörterbücher EN/ES (`LANGS`) und die Sprachschicht ein (`trStr`, `trWalk`, `MutationObserver` auf `#app`), setzt `LANG`/`LOC`. |
| 4 | `build_netlify.py` | `tpl6.html`, `katalog_master.json` | `built.html`, `chk.js`, `/mnt/user-data/outputs/netlify/index.html`, `sw.js`, `katalog.json` | Ersetzt `__CAT__` durch den Katalog, fügt Manifest, `inci-build`-Meta (Zeitstempel) und Service-Worker-Registrierung ein, schreibt den Service Worker neu (Cache-Name fest `inciheinz-v1.0`). |
| 5 | `build.sh` | – | `wissen/app-landkarte.md` | Kopiert die Landkarte. Danach manuell: `index.html` in die Repo-Wurzel (Fallstrick, siehe UEBERGABE). |

Beobachtungen:
- `build_netlify.py` ruft `patch6.py` und `patch4.py` **ein zweites Mal** auf (nach `build.sh` bereits gelaufen). Die Stufen sind idempotent, weil sie jeweils von `tpl5_pre7.html` bzw. `tpl5.html` neu ausgehen; der Doppellauf kostet nur Zeit.
- `patch7.py` wählt die Dateien **fest per Namensliste** (`js7` … `js55`, dazwischen `testdaten`, `testdaten_ki`, `testdaten_kaeser`). Eine neue Datei braucht eine Zeile dort; die Reihenfolge ist die Ausführungsreihenfolge und damit die Umhüllungsreihenfolge.
- Die Übersetzungen (`i18n7.py`, 237 KB Python) sind ein eigenes Gefüge: `N7` (Wörterbuch) und `P7` (Muster). Sie laufen zur Laufzeit als Textersetzung über den DOM (`trWalk`), nicht als Schlüssel im Code. Das bindet sichtbare Texte an Wortlaut statt an IDs; in einer Modul-Fassung ist das ein eigenes Thema (Phase 2).
- Der Build läuft **nur im Chat-Container** (Pfade, `/mnt/user-data`). Vom PC aus ist er nicht ohne Anpassung reproduzierbar. Das ist ein Argument für einen build-freien oder wenigstens ortsunabhängigen Aufbau.
- `tpl5_pre6.html` ist eine **Momentaufnahme** und der letzte Rest der Handarbeit; ein Teil der App-Logik steht nur dort (Zustand `S`, `load`, `save`, `draw`, `tab`, `lager`, `artikel`, Kataloglogik u. a.).

## 2 Mehrfach definierte und umhüllte Funktionen

Methode: Skript über die 52 JS-Dateien in Patch-Reihenfolge. Gezählt wurden (a) `function name(` am Zeilenanfang in mehr als einer Datei, (b) Zuweisungen `name=function…` oder `name=(…)=>` an einen bereits deklarierten Namen ohne vorangestelltes `const/let/var/function`. Nicht erfasst: Umhüllungen über `window.name=`, über Objekteigenschaften, und Änderungen durch `R(…)` in den Patchskripten (siehe 2.3). Die wahre Zahl ist daher eher höher.

### 2.1 Doppelt deklariert (12): die **spätere Deklaration gewinnt vollständig**

Bei klassischen Skripten überschreibt eine spätere `function x(){}` die frühere ohne jeden Hinweis; die ältere ist toter Code.

| Name | Dateien (Reihenfolge) | Anmerkung |
|---|---|---|
| `dlBlob` | js8, js22 | |
| `doBackup` | js7, js8 | |
| `rzBau` | js25, js27 | zusätzlich umhüllt in js29 |
| `rzPrintBook` | js19, js23 | |
| `rzRefRows` | js26, js47 | |
| `rzRowHtml` | js19, js47 | |
| `rzTake` | js19, js21 | |
| `rzZMenu` | js19, js47 | zusätzlich umhüllt in js53 |
| `sheetExport` | js7, js8 | zusätzlich umhüllt in js16, js23 |
| `showUndo`, `undoOffer`, `undoWrap` | js15, js16 | |

### 2.2 Umhüllt (Zuweisung an eine bestehende Funktion), nach Länge der Kette

Die Schreibweise der Umhüllung ist durchgehend `const o=name;name=function(){…o.apply(this,arguments)…}` (z. B. `js55`: `sheetMehr`). Das Ergebnis hängt von der Ladereihenfolge ab.

| Name | Deklaration | Umhüllt in (Reihenfolge) |
|---|---|---|
| `artikel` | Vorlage (`tpl5_pre6.html`) | js18, js22, js28, js29, js31, js49, js54 |
| `sheetMehr` | Vorlage | js16, js23, js34, js37, js39, js43, js55 |
| `sheetProduct` | js9 | js13, js23, js37, js41, js41 |
| `sheetSettings` | Vorlage | js16, js20, js23 |
| `sheetRzImport` | js23 | js36, js36, js42, js46 |
| `rzEd` | js19 | js46, js47, js52 |
| `rzImportOpen` | js23 | js42, js47, js52 |
| `rzView` | js18 | js26, js43, js48 |
| `draw` | Vorlage | js17, js18, js22, js25 |
| `lager` | Vorlage | js15, js17, js51 |
| `sheetImport` | js16 | js44, js46 |
| `sheetExport` | js7, js8 | js16, js23 |
| `demoBlockHtml` | js20 | js33, js49 |
| `lbRender`, `sheetLabels`, `sheetAppSet` | js7 / js23 | js23, js30 |
| `loadCatX` | js7 | js28 (zweimal) |
| `outFile` | js8 | js16, js22 |
| `prodApply` | js9 | js15, js41 |
| `restoreMerge` | js7 | js18, js54 |
| `rzImportPrev` | js23 | js36, js42 |
| `rzParse` | js23 | js23, js31 |
| `rzTextOf` | js23 | js44 (zweimal) |
| `sheetBackup` | js8 | js15, js16 |

Weitere 40 Namen haben genau eine Umhüllung (u. a. `rzSave`, `rzSetZ`, `rzClean`, `rzPickZ`, `rzPickList`, `rzPhCard`, `rzCalcRow`, `rzList`, `rzChg`, `rzChgs`, `rzDoSave`, `rzCardHtml`, `rzPdf`, `rzPrintDoc`, `rzPubGo`, `rzShareGo`, `sheetRzPub`, `sheetRzShare`, `sheetAus`, `sheetKI`, `scan2`, `stat`, `tbsLoad`, `tbsRm`, `snHtml`, `parseProduct`, `prodPrev`, `prodRead`, `csvPlan`, `impGo`, `sheetImpPrev`, `cropOk`, `fmtRadios`, `lbPrint`, `lbRender2`, `accSet`, `rchOpen`, `rchRes`, `pdfWrap`, `demoRm`). Die Namen mit Kettenlänge liefert das Skript aus Abschnitt 7 (noch nicht im Repo).

**Auswirkung auf den Umbau:** Eine Umhüllung ist ein stilles Zusammenspiel: Die endgültige Funktion ist die Verkettung aller Fassungen in Ladereihenfolge. In ES-Modulen geht das nicht (Importe sind schreibgeschützt), also muss je Funktion erst **eine endgültige Fassung** geschrieben werden (Verfahren: Kette lesen, Wirkung ausrechnen, in eine Funktion mit Erweiterungspunkten umsetzen, Regression laufen lassen). Das ist der Kern von Phase 3 und die größte Aufwandsposition.

### 2.3 Änderungen am Text der Vorlage durch Patchskripte

`patch7.py`: 30 Ersetzungen (`R(alt,neu)`, harte Zählprüfung), `p7b.py`: rund 87, `patch6.py`: 10, `patch4.py`: 2. Beispiele: `function doExport()` → `doExportOld()`, `function sheetBezug(` → `sheetBezug0(`, Navigation `navb('scan'),scan()` → `scan2()`, Menüeinträge `soonT` → echte Funktionen, `viewCols`, `setSort`. Diese Änderungen verschieben Namen und Funktionskörper **vor** der Laufzeit. Eine Phase-3-Zusammenführung muss sie in die Quelle zurückholen (Vorlage aufteilen), nicht nachbauen.

### 2.4 Jüngste Umhüller: `js55`

`sheetMehr` bekommt zuletzt die Zeile „App › Nach Update suchen“ (30.11.). Es ist ein Beispiel dafür, dass auch neue Funktionen mit demselben Verfahren angehängt werden (Regel in `UEBERGABE.md`).

## 3 Globale Zustände und Datenmodell

Quellen: Vorlage `tpl5_pre6.html` plus alle `js*.js`. Zahlen: Vorkommen als eigenständiger Name; Eigenschaften nach Lesen (r) und Schreiben (w) in so vielen **Dateien**.

### 3.1 `S` – App-Zustand (519 Vorkommen)

Definition: `let S={items:[],shop:[],lief:{},seeded:false};` (Vorlage). Persistenz: `save()`/`load()`, IndexedDB `inciheinz-proto` (Version 1), außerdem `localStorage`-Schlüssel `inciheinz` (Rückfall/Stand), `inciheinz-draft-…` (Entwürfe), `inciheinz-fresh` (Testschalter). Eigenschaften (r/w = Anzahl Dateien):

`items` (28/5), `rez` (9/4), `shop` (7/5), `expert` (7/3), `lief` (5/3), `cols` (4/4), `chg` (4/4), `orte` (4/3), `seeded` (2/3), `catmeta` (3/1), `lastBackup` (3/1), `rezStep`, `rzAbl`, `rzModOff`, `lagerDec`, `kiRegeln`, `mut`, `tm`, `alts`, `catadd`, `catfix`, `watch`, `wmode`, `backupNag`, `migSteps`, `tags`, `ausTol`, `inv`, `altSeeded`, `ui`, `lang`, `imp`.

`doBackup` schreibt das ganze `S`: **jedes neue Feld von `S` ist damit automatisch Teil der Sicherung.** Die KI-Schlüssel stehen bewusst **nicht** in `S` (eigene `localStorage`-Schlüssel `inciheinz-ki-key`, `inciheinz-ki-cfg`).

### 3.2 Weitere Zustandsobjekte

| Name | Zweck | Dateien (Auswahl) |
|---|---|---|
| `Q` (108) | Listenfilter/-sortierung: `gap`, `sort`, `dir`, `view`, `cat`, `seg`, `xcol`, `q` | Vorlage, js11, js14, js17, js31, js51 |
| `R` (140) | Route (`name`, `id`, `edit`), Stapel `stack` | überall |
| `LANG`/`LOC` (38) | Sprache und Zahlenformat | patch4 (Vorlage), js44 |
| `CAT`/`CM` (32) | Katalog (Array und Id-Index), `S.catadd`/`S.catfix` überlagern | Vorlage, js7, js28 |
| `TBS` (8) | Testbestand Sonja, nur lesend: `sn`, `rows`, `stand` | js49, js54 |
| `RZIM`, `RE`, `RC`, `RM`, `RZ*` | Rezeptbuch-Zustand (Import, Editor, Rechner, Phasen) | js18–js53 |
| `KI_*`, `CH`, `INV` | KI-Zustand, Rezept-Chat, Rechnungsimport | js33–js43 |
| `LB`, `XS`, `XF`, `XG`, `IMP`, `CAM`, `PH`, `FI` | Etiketten, Export, Import, Kamera | js7, js8 |
| `UNDO` | ein Rückgängig-Schritt (Gesamt-Snapshot) | js15 |

Rund 80 veränderliche Globale (`let`/`var` auf oberster Ebene, mit Mehrfachdeklaration in einer Zeile gezählt) sind über die Dateien verstreut; keine Datei besitzt „ihren“ Zustand abgeschlossen. Dazu kommen die Zustandsflüsse über das **DOM** (Ids wie `#sb22`, `#upd55b`, `#app`-Klassen `rez`, `artpg`), über `window.KI_MOCK` (Tests) und über `localStorage`-Entwürfe.

### 3.3 Folgerung für Module

Ein Zustandsobjekt je Bereich (wie `state.js` in AIUIheinz, Regel 3 in `docs/MODULE.md`) setzt voraus, dass jede Zuweisung `RZAS=…` in andere Dateien als Feldzuweisung `state.rz.as=…` umgeschrieben wird. Bei rund 80 Globalen und 519 Zugriffen auf `S` ist das mechanisch machbar; riskant sind **`let`-Variablen, die mehrere Dateien beschreiben** (Importe sind schreibgeschützt). Ein Prüfskript dafür (Name → Dateien mit Schreibzugriff) gehört an den Anfang von Phase 3.

## 4 Service Worker, Update-Wege, Katalog, OCR

### 4.1 Service Worker (`sw.js`, im Build neu erzeugt)

- Cache `inciheinz-v1.0` (**fester Name**), Schale: `./`, `index.html`, Manifest, zwei Icons. Install cached die Schale, `skipWaiting`, Activate löscht fremde Caches außer `inciheinz-ocr`.
- Fetch: GET außer `katalog.json`; `/ocr/` aus eigenem Cache (zuerst Cache, sonst Netz und ablegen); alles andere **Cache zuerst, parallel Netz** und Cache nachführen (stale-while-revalidate).
- **Risiko bei vielen Dateien:** Der Cache-Name ändert sich nicht, die Schale kennt nur `index.html`. Ein Mehr-Dateien-Aufbau (Module) würde Modul-Dateien per `fetch`-Handler **einzeln** nachcachen. Dadurch kann ein Mischstand aus alten und neuen Modulen entstehen (Modul A neu, Modul B noch aus dem Cache). AIUIheinz löst das mit „Netz zuerst“ und prüft es in seinem Schritt 5.
- Der Service Worker im Repo-Wurzelordner und der vom Build erzeugte unterscheiden sich, weil `build_netlify.py` die Datei neu schreibt (`SW2`). Der Build kopiert den Repo-`sw.js` nur, wenn es noch keinen gibt (`[ -f … ] ||`).

### 4.2 Update-Wege

1. **Auto-Balken** `chkUpd`/`showUpd` (js14): vergleicht die Meta `inci-build` von `index.html?u=<Zeit>` (no-store) mit der laufenden; bei Unterschied Balken „Neue Version verfügbar“. „Aktualisieren“ schreibt die neue Seite in alle Caches `inciheinz-v*` und lädt neu. Lauf: 3 s nach dem Start und bei `visibilitychange`.
2. **Knopf „Nach Update suchen“** (js55, 30.11.): gleiche Prüfung auf Tipp.
3. **Katalog-Update** (`sheetCatUpd`, js7): lädt `katalog.json?t=…` (no-store, vom Service Worker ausgenommen), vergleicht, legt neue Einträge in `S.catadd`, Korrekturen in `S.catfix` und setzt `S.catmeta`.

Der Update-Mechanismus **kennt nur eine Datei**. In einer Modul-Fassung muss die Prüfung ein Manifest oder eine Versionsnummer lesen und alle Dateien konsistent austauschen (siehe 4.1).

### 4.3 Katalog

Der Katalog (1 053 Stoffe) steckt **doppelt** im System: eingebettet als `const CAT=…` in `index.html` und als Datei `katalog.json` (im Repo-Wurzelordner, 640 KB) für Updates. `src/katalog_master.json` ist die einzige Pflegequelle (Strang Katalog). Der Build liest sie (`/home/claude/work/katalog_master.json`, von `build.sh` kopiert). Eine Modul-Fassung kann den Katalog als Datei laden statt einzubetten; das berührt Start (asynchron), Offline-Betrieb und `file://`-Vorschau und gehört in die Entscheidung von Phase 2.

### 4.4 OCR

Tesseract.js lokal unter `ocr/` (`tesseract.min.js`, `worker.min.js`, `tesseract-core-simd-lstm.wasm.js`, drei `traineddata.gz`), geladen bei Bedarf in `js13.js` (`ocrUrl` relativ zur Seite). Vom Service Worker über `/ocr/` zuerst aus dem eigenen Cache bedient. Berührungspunkt bei Modulen: Pfade sind relativ zu `location.href`, nicht zur Moduldatei. Beim Verschieben von Dateien in Unterordner bleiben sie richtig, solange `index.html` an der Wurzel bleibt.

### 4.5 Weitere Bindungen an „eine Datei“

- 273 Zeilen mit `onclick=`, 245 verschiedene Handlernamen als Textattribute (`onclick="sheetMehr()"`) → alle diese Funktionen müssen **globale Namen** bleiben oder die Handler werden auf `data-click` mit Aktionstabelle umgestellt (Weg von AIUIheinz, `ACTIONS`). Das ist eine Entscheidung für Phase 2, denn sie ändert den erzeugten HTML-Text an hunderten Stellen.
- `window.KI_MOCK`, `KI_MOCKCHAT`, `KI_PHOTO`, `__it`, `__own` usw. werden von Tests gesetzt (25 + 9 + … Vorkommen). Mit Modulen funktioniert das weiter, wenn der Zugriff über eine Fassade läuft.
- `chk.js` (1,39 MB) ist ein Nebenprodukt des Builds für `node --check`; es liegt im Repo-Ordner `src/proto/` und ist kein Quelltext.
- Module laufen nur über `http`, die Vorschau per `file://` entfällt (die eingefrorene Kopie hat `START_Windows.bat`).

## 5 Vergleich der KI-Schichten

### 5.1 INCIheinz (`js33.js`)

- Einziger Weg: `kiCall(system, user, opts)` → `kiRaw(key, model, system, user, opts)`; Aufrufer: js34, 36 (2), 37 (2), 38, 39, 41, 42, 43 (10 Aufrufstellen; die Definition steht in js33).
- Anbieter fest: Google Gemini **nativ** (`models/<modell>:generateContent`, Kopf `x-goog-api-key`), Modelle `gemini-3.8-flash` (Standard), `3.6-flash`, `3.5-flash-lite` als feste Liste `KI_MODELS`.
- Eingabe: `system` (Text), `user` (Text), `opts` mit `json` (setzt `responseMimeType: application/json`), `images`/`image` (Base64, `inlineData`), `max`/`timeout`. Grenzen: `KI_MAXIN` 60 000 Zeichen, Bilder 18 MB.
- Zeitlimit fest berechnet (45 s + Text- und Bildanteil, höchstens 170 s), kein Streaming, **nur eine Nutzernachricht** (kein Verlauf; der Rezept-Chat `js39.js` hält den Verlauf selbst und baut ihn in `user`).
- Rückgabe: Text (String). `kiJson(t)` bereinigt Codezäune und parst.
- Fehler: `kiErr(code, status)`; Codes `aus`, `key`, `modell`, `limit`, `dienst`, `leer`, `zeit`, `netz`, `zu-lang`, `format`, `pruef` mit deutschen Texten (`kiErrText`).
- Schlüssel/Status: `localStorage` `inciheinz-ki-key`, `inciheinz-ki-cfg` (`{model, ok, checked}`); KI ist nur „an“, wenn der Schlüssel **geprüft** ist (`kiOn()`).
- Test-Haken: `window.KI_MOCK(system,user,model,opts)` ersetzt den Netzaufruf.

### 5.2 AIUIheinz (`lib/providers.js`, `lib/capabilities.json`, 51 KB + Daten)

- Anbieter als Daten (`DEFAULTS`): `ollama`, `litert`, `openrouter`, `groq`, `mistral`, `google` (nativ, Format `gemini`), `custom`; Formate `ollama`, `openai`, `gemini`.
- Einstieg `P.chat(id, req)` mit `req = {model, messages[{role,content}], options, thinking, signal, onDelta}` → `{text, stats}`; **Streaming** (`:streamGenerateContent?alt=sse`), Denk-Parameter (`thinkingLevel`/`thinkingBudget`), Statistik (Token, Tempo), `lastExchange` für Testexport.
- Modellliste `P.models(id)` (Google nativ mit Limits), Fähigkeitenmatrix `HeinzCaps` aus `capabilities.json` (welcher Regler wirkt bei welchem Modell).
- Schlüssel: `heinz_keys` (je Anbieter), Online-Schalter `heinz_online` (global) bzw. Sitzungsfreigabe nur im Chat; Aktivmodell `heinz_active`.
- Fehler: `fail(code, text, {http})` mit `HTTP`, `ENGINE` usw., Fehlertext enthält bis 200 Zeichen der Antwort.
- Geladen als ES-Modul (`export const HeinzProviders`, `export const HeinzCaps`), setzt zusätzlich `window.HeinzProviders` für Tests.

### 5.3 Unterschiede (was „gemeinsam“ nicht ohne Weiteres geht)

| Thema | INCIheinz | AIUIheinz |
|---|---|---|
| Eingabe | ein Systemtext, ein Nutzertext | Nachrichtenliste mit Rollen |
| Bilder | ja (Base64, bis 5 Stück, 18 MB) | nein im `chatGemini`; **kein Bild-Pfad gefunden** |
| JSON-Modus | ja (`responseMimeType`) | nein (Fähigkeiten nennen `responseMimeType` in den Daten, kein Parameter im Aufruf) |
| Streaming | nein | ja |
| Zeitlimit | fest berechnet im Aufruf | über `signal` des Aufrufers |
| Fehlerklassen | 10 fachliche Codes (nutzerfreundliche Texte) | `HTTP`/`ENGINE` mit Rohtext |
| Anbieter | nur Google | sechs plus eigene |
| Schlüsselablage | ein Schlüssel, eigener Schlüssel `inciheinz-ki-key` | je Anbieter in `heinz_keys` |
| Freigabe | Schlüssel geprüft (`kiOn`) | globaler Online-Schalter, pro Sitzung im Chat |
| Datenschutzregel | Schlüssel nie in `S`/Sicherung; KI schreibt nichts in Daten | Anfragen nur online nach Freigabe |
| Test-Haken | `window.KI_MOCK` | simuliertes Ollama, Playwright |

**Bildgenerierung:** In AIUIheinz ist sie nur **als Datenzeilen** beschrieben (`capabilities.json`: `imagen_predict`, Modelle `imagen-4.0-*`, `gemini-3.1-flash-image` u. a., jeweils mit „basis“-Vermerk der Doku). Ich habe in `lib/`, `tools/` und den Dokumenten keinen Code gefunden, der einen Bildaufruf absendet. Die Aussage im Auftrag („gemeinsame KI-Schicht und Bildgenerierung wie in AIUIheinz“) setzt daher voraus, dass die Bildgenerierung **in einem der beiden Projekte erst entsteht**. Das ist ein Punkt für die Entscheidung in Phase 2 (nicht in AIUIheinz nachsehen lassen, sondern fragen, ob es dort einen offenen Strang dafür gibt).

### 5.4 Vorschlag einer gemeinsamen Schnittstelle (Entwurf, nicht beschlossen)

Kleiner Kern `lib/ki/` (ES-Module, keine Abhängigkeit zur App):

```
callModel({ provider, model, key, system, messages, images, json, signal, timeoutMs, onDelta })
  → { text, usage, finish }        // wirft KiError { code, status, detail }
listModels({ provider, key, signal }) → [{ id, limits, thinking, kinds }]
generateImage({ provider, model, key, prompt, size, signal }) → { mime, data }   // noch nirgends gebaut
```

- `messages` ist eine Liste `{role, content}` wie in AIUIheinz; INCIheinz ruft mit `[{role:'user', content:user}]` und `system` auf. `images` (Base64 mit MIME) und `json` kommen aus INCIheinz in den Kern, `onDelta` (Streaming) und `thinking` aus AIUIheinz.
- **Fehlercodes** des Kerns = die zehn Codes aus INCIheinz (nutzerfreundlich, bereits im Einsatz), AIUIheinz mappt `HTTP`/`ENGINE` darauf (HTTP 400/403 → `key`, 404 → `modell`, 429 → `limit`, sonst `dienst`; Abbruch `zeit`/`netz`).
- **Freigabe/Schlüssel gehören nicht in den Kern:** Die App reicht Schlüssel und Entscheidung „darf online“ herein (`callModel` prüft nichts selbst). INCIheinz behält `kiOn()` und `inciheinz-ki-key`, AIUIheinz `heinz_keys`.
- **Test-Haken** als injizierbarer Transport (`setTransport(fn)`) statt `window.KI_MOCK`.
- **Richtung (Entwickler, 30.11.2026):** Der Kern ist die gemeinsame Lösung und kommt von der Seite, die ihn pflegt (nach bisherigem Stand AIUIheinz). INCIheinz **übernimmt** ihn und ist nicht direkt an einen Anbieter angebunden: Die App ruft nur `callModel`/`listModels`/`generateImage` des Kerns auf, kein eigenes `fetch` an Google mehr. Eine direkte Anbindung (heutiges `kiRaw` gegen Gemini) darf nur **für Testzwecke** bleiben, etwa als Adapter oder Transport für Tests. Folgen: `kiRaw` in `js33.js` wird in Phase 4 zu einem dünnen Aufruf des Kerns; die zehn Aufrufstellen von `kiCall` und `kiErrText` bleiben unverändert; Bilder, JSON-Modus und Zeitlimit, die nur INCIheinz kann, müssen **im Kern** ergänzt werden (also Änderung an der AIUIheinz-Seite, nicht in INCIheinz).
- Offen (Entscheidung Phase 2): Wo liegt der Kern (Kopie in beiden Repos, Git-Untermodul, drittes Repo), wer ändert ihn, wie wird Abweichung verhindert.

## 6 Risiken und Aufwand (Einschätzung, nicht entschieden)

1. **Umhüllungsketten auflösen** (Abschnitt 2): größter Posten, je Kette Lesen, Zusammenführen, Regression. Reihenfolge nach Kettenlänge: `artikel`, `sheetMehr`, `sheetProduct`, `sheetSettings`, `draw`, `lager`.
2. **Handler im Text** (`onclick="name()"`, 245 Namen): entweder alle Funktionen bleiben global (Brücke `window.name=name` je Modul) oder Umstellung auf `data-click`. Erste Variante ist günstiger, zweite sauberer.
3. **Tests** (81 Dateien mit `page.evaluate` auf globale Namen): ohne Fassade oder Brücke bricht jede einzelne. Vorschlag für Phase 3: Brücke `window.X` für alle Namen, die Tests brauchen (Liste aus den Tests ableitbar), Fassade später.
4. **Vorlage mit Altlast** (`tpl5_pre6.html`, 80 KB, ohne Quellmodule): enthält Kern wie `load/save/draw`; Teil von Phase 3 (in Module schneiden).
5. **Service-Worker-Mischstand** (4.1) und **Katalog doppelt** (4.3).
6. **Übersetzungsschicht arbeitet über DOM-Textersetzung** (`trWalk`) und ist an sichtbare Wortlaute gebunden; sie muss nach dem Umbau gleich arbeiten (Test `t92`, `t136` u. a.).
7. **Build nur im Container** (Pfade `/mnt/user-data`); Phase 2 muss sagen, ob ein Build bleibt (z. B. nur als Bündelschritt für den Store).

## 7 Wiederholung der Auswertung

Alle Zahlen lassen sich mit den Skripten reproduzieren, die im Chat liefen (reine Python-Textsuche über `src/proto/js*.js`). Sie liegen noch nicht im Repo; wenn gewünscht, lege ich sie als `src/proto/werkzeuge/inventur_ketten.py` ab (zählt Doppeldeklarationen, Umhüllungen, Zustandszugriffe, Handlernamen). Für Phase 3 sind sie ohnehin nötig, um nach jedem Schritt zu prüfen, dass die Kettenzahl sinkt und nichts Neues entsteht.

## 8 Fragen für Phase 2 (Entscheidungen des Entwicklers)

1. **Build:** bleibt ein Build (einzelne `index.html`) oder reine ES-Module ohne Build (wie AIUIheinz), eventuell mit optionalem Bündelschritt für den Store?
2. **Handler:** Funktionen bleiben global (Brücke) oder Umstellung auf `data-click` mit Aktionstabelle?
3. **Katalog:** weiter eingebettet oder als geladene Datei?
4. **Übersetzung:** DOM-Textersetzung beibehalten oder auf Schlüssel umstellen (eigener Strang, nicht Teil des Umbaus)?
5. **Aufteilung Kern/Fachlogik:** zwei Ordner im selben Repo oder getrennte Repos?
6. **KI-Kern:** Richtung steht (INCIheinz übernimmt, keine direkte Anbindung außer für Tests). Offen: Kopie, Untermodul oder gemeinsames Repo? Wer baut `generateImage` zuerst? Soll die Direktanbindung für Tests ein Adapter im Kern oder eine Testdatei in INCIheinz sein?
7. **Arbeitsbranch:** Soll `fundament/phase1` der dauerhafte Arbeitsbranch bleiben oder wechselt Phase 3 auf einen neuen (z. B. `fundament/module`)?
