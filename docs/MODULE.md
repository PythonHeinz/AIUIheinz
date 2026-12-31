# AIUIheinz – Module (ES-Module ohne Build)

Angelegt am 12.11.2026 im Strang AIUIheinz-Fundament (`docs/agent/AUFTRAG_Fundament.md`). Beschreibt, wie der Code der Web-App in Dateien gegliedert ist, welche Regeln für Module gelten und wer wen importiert. Fachliches steht in `docs/agent/TECHNIK.md` (Abschnitt „ES-Module“), das Verfahren in `docs/agent/UEBERGABE.md`.

**Stand 12.11.2026:** Umgestellt sind das Dashboard (`dashboard.html` plus `lib/dashboard/*.js`) und Chat (`chat.html` plus `lib/chat/*.js`). Hub (`index.html`, `hub.html`) und Tool-Seiten (`tools/*/*.html`) haben ihr kleines Skript weiter inline, aber als `type="module"`; die Bibliotheken unter `lib/` sind Module (Schritt 4), nur `lib/core.js` bleibt als klassischer Kopf-Block.

## Regeln

1. **Ein Einstiegsmodul je Seite.** Die Seite lädt genau ein Modul (`<script type="module" src="lib/dashboard/main.js">`). Verdrahtung und Start stehen nur dort. Kein Inline-Skript in der Seite.
2. **Importpfade** relativ zur importierenden Datei, mit Endung `.js` (`import { t } from './i18n.js'`). Keine Ordner-Importe, keine Importmap, kein Build.
3. **Zustand in einem Objekt.** Veränderliche Werte, die mehrere Dateien lesen oder setzen, stehen im Objekt `state` (`lib/dashboard/state.js`) und werden als `state.feld = wert` gesetzt, nie als einzelne `export let` (Importe sind schreibgeschützt, eine Zuweisung in einer anderen Datei ändert nur eine lokale Kopie oder wirft einen Fehler). Objekte, die nie ersetzt, nur geändert werden (`settings`, Tabellen), dürfen `export const` sein. Werte, die nur eine Datei braucht, bleiben dort lokal (`let` in der Datei, nicht exportiert).
4. **Keine Kreise.** Die Dateien eines Ordners liegen in Ebenen; eine Datei importiert nur Dateien tiefer liegender Ebenen. Braucht eine untere Datei etwas von oben, gibt es der Reihe nach: (a) das Gemeinsame in eine tiefere Datei legen, (b) einen Rückruf über `hooks.js` („neu zeichnen“, „Zustand geändert“), (c) einen Wert in `state` ablegen. Keine dynamischen `import()` als Umgehung. Der Test `test_the_import_graph_of_the_module_folders_has_no_cycle` prüft `lib/dashboard/` und `lib/chat/`; `test_every_module_file_loads_as_the_first_module_of_a_page` lädt jede Datei einzeln als erstes Modul.
5. **Bibliotheken nur über `base.js`.** `lib/<bereich>/base.js` importiert die Bibliotheken (`import { HeinzStore } from '../store.js'`) und reicht sie weiter (Dashboard: `PV`, `HeinzStore`, `Heinz`, `HeinzCaps`, `HeinzSeries`, `HeinzPersonas`, `HeinzDashboardData`, `esc`, `parseOfflineMarkdown`, `$`). Nur `base.js` darf `../`-Importe haben und `window.Heinz` (die Kernbibliothek) lesen; kein anderes `window.Heinz*` (Test). Die Bibliotheken importieren nichts und setzen weiter `window.X` für Tests und Konsole.
6. **Kopf-Block und Sicherheitsnetz bleiben klassisch.** Thema und Sprache im `<head>` (`lib/core.js`, gegen Aufblitzen; als Modul liefe es erst nach dem ersten Zeichnen) und `lib/dashboard/failsafe.js` (zeigt das rote Band mit Update/Neu laden, wenn ein Modul nicht lädt oder der Start nach 6 s nicht fertig ist) sind klassische Skripte ohne Importe, damit sie auch dann laufen, wenn der Modulgraph versagt.
7. **Module sind strikt** (`"use strict"` gilt automatisch): Zuweisung an nicht deklarierte Namen, `with`, Oktalzahlen und doppelte Parameternamen werfen Fehler. Funktionen auf oberster Ebene sind **keine** `window`-Eigenschaften mehr; was Tests oder die Konsole brauchen, steht in der Fassade `window.HeinzDashboard` (`main.js`). Tests ersetzen keine Funktionen der Seite (`window.copyText = …` geht nicht mehr); sie ersetzen Browser-Schnittstellen (`navigator.clipboard`, `window.confirm`).
8. **Seiteneffekte beim Laden** (Ereignis-Listener, Aufbau von Bedienelementen) stehen in der Datei, zu der sie gehören, und laufen, wenn die Datei ausgewertet wird. Die Tabelle `ACTIONS` (`actions.js`) wird als reiner Seiteneffekt-Import in `main.js` eingebunden (`import './actions.js'`).

## Ordnerplan

| Ort | Inhalt | Art |
|---|---|---|
| `lib/*.js` | Bibliotheken (`providers` mit `HeinzCaps`, `store`, `markdown`, `pixel`, `dashboarddata`, `testreihe`, `personas`, `sprache`, `begruessung`) | Module, Blätter (importieren nichts), exportieren ihr Objekt und setzen weiter `window.X` |
| `lib/core.js` | Thema, Sprache, Kopfzeile, Blätter, Hilfen | klassisches Skript im `<head>` (Kopf-Block), `window.Heinz` |
| `lib/dashboard/*.js` | Dashboard (`dashboard.html`) | Module; `main.js` ist der Einstieg, `failsafe.js` klassisch |
| `lib/chat/*.js` | Chat (`chat.html`) | Module; `main.js` ist der Einstieg |
| `lib/shared/haptik.js` | Rückmeldung am Antwortende: `tipp()` (ein kurzer Tipp per `navigator.vibrate`), `haltWach()` (Bildschirm an, bis `frei()`), Schalter `vibrationAn`/`setzeVibration` (localStorage `heinz_vibration`, Standard an); importiert nichts; genutzt von `lib/chat/send.js`, der Schalter steht im Dashboard (Menü › App › Darstellung) |
| `lib/shared/wissen-schalter.js` | Wissensabfrage zuschaltbar: Zustand `heinz_wissen` (localStorage, Standard aus; Voreinstellung aus dem Feld `wissen` der Konfiguration), Schalterzeile „Wissen ▾“, Zusatz für den Systemtext, Chip-Auswahl; Chat und Dashboard nutzen sie |
| `lib/shared/meldungen.js` | `neueMeldungen`: Meldungszentrale (Glocke, Verlauf im Arbeitsspeicher, Zähler, Blinken); die Zuordnung steht als Daten in `lib/data/meldungen.json`; importiert nichts | Modul (Ordner `lib/shared/`, reine Logik ohne Seitenzugriff; Auftrag `docs/agent/AUFTRAG_Meldungen.md`) |
| `lib/shared/postfach.js` | `HeinzPostfach`: Briefkasten zwischen Werkzeugen (Merkzettel), Ablage in `HeinzStore` (`heinz_postfach`), BroadcastChannel für neue Einträge; importiert nur `../store.js` | Modul (Ordner `lib/shared/`, kennt weder Dashboard noch Chat); Werkzeuge holen es über ihre `base.js` |
| `lib/shared/sicherung.js` | `HeinzSicherung`: Gesamtsicherung der IndexedDB-Datenbanken `heinz*` und `docheinz` in eine Datei (Format `HEINZ-SICHERUNG 1`) und Einspielen; Seite `tools/sicherung/`; importiert nur `../store.js` | Modul (Ordner `lib/shared/`, kennt weder Dashboard noch Chat; Strang AIUIheinz-Sicherung) |
| `lib/shared/stimmen.js` | `HeinzStimmen`: eigene Stimmen (IndexedDB `heinz_stimmen`, höchstens 5, nie in der Gesamtsicherung); Seite `tools/stimmen/`; importiert nichts. `lib/providers.js` lädt es erst bei Bedarf (`import()` in `voices()`) | Modul (Ordner `lib/shared/`; Strang AIUIheinz-Sprache) |
| `lib/shared/antwort_vorlesen.js` | Eine Antwort vorlesen (eigene Standardstimme als KI-Stimme, sonst Browser-Stimme), Kostenfrage, Anhalten; genutzt von `lib/chat/vorlesen.js` und `lib/dashboard/speech.js` | Modul (Ordner `lib/shared/`; Strang AIUIheinz-Sprache) |
| `lib/shared/tts.js` | Sprechen mit eigener Stimme über OpenRouter: Modellliste, Anfrage, Zwischenspeicher `heinz_tts`, Tagesgrenze; nur von `lib/providers.js` (bei Bedarf, `import()`) und der Seite `tools/stimmen/`; importiert nichts | Modul (Ordner `lib/shared/`; Strang AIUIheinz-Sprache) |
| `lib/shared/austausch.js` | `HeinzAustausch`-Logik ohne DOM: Pakete zwischen Handy und Tablet bereitstellen, auflisten, holen (`/api/austausch`, zwei Fächer `vom-handy` und `vom-tablet`); importiert nichts; die Werkzeuge rufen sie auf (Szenenwerkstatt zuerst) | Modul (Ordner `lib/shared/`; Strang AIUIheinz-Austausch, `docs/agent/TECHNIK.md` „Text-Austausch“) |
| `lib/shared/xypad.js` | `baueXYPad(opts)`: XY-Pad mit Griff (x, y von 0 bis 1, y = 0 unten), Raster `snap`, gesperrte Achse, Tastatur; `onInput` beim Ziehen, `onChange` beim Loslassen; importiert nichts. Aussehen `.xypad` in `lib/core.css`; benutzt vom Dashboard (`lib/dashboard/pad.js`), von Szenenwerkstatt und Companion (frech/eigensinnig) und im Design-Katalog |
| `lib/shared/teilen.js` | Logik für „Teilen › Heinz UI“ ohne DOM: Adresse oder Text trennen, Sprache (deutsch ja/nein), Grenze und Kürzung, Zeilen für das Modell; importiert nichts (`tests/test_teilen.py`) | Chat (`lib/chat/teilen.js`) |
| `lib/wissen/*.js` | Wissensbaustein `HeinzWissen` (Wikipedia aus IndexedDB und ZIM, „Mein Wiki“); Einstieg `index.js`, die übrigen Dateien (`db`, `eigene`, `erfassen`, `karte`, `frage`, `import`, `quelle`, `schluessel`, `speicher`, `suche`, `volltext`, `zip`) sind die reinen Module, die bis 26.11.2026 unter `tools/wikiheinz/mod/` lagen | Module; importieren nur Dateien ihres Ordners (`./name.js`), nie ein Werkzeug, nie `lib/providers.js`; kein Modellaufruf, kein fremdes Netz (Test `tests/test_wissen.py`) |
| `lib/hilfe/*.js` (auch `antwort.js`: Antwort mit Modell, `chat` von außen) | Handbuchsuche „Frag Heinz“ `HeinzHilfe` (Einstieg `index.js`; `parse.js` zerlegt Kapitel, `rank.js` Wortstämme und Wertung); Index im Arbeitsspeicher aus `docs/benutzer/`, ohne Modell | Module; importieren nur Dateien ihres Ordners und `lib/wissen/schluessel.js`, nie ein Werkzeug; nur Lesen der eigenen Adresse (Test `tests/test_hilfe.py`) |
| `lib/data/*.json` | Daten (Texte, Modi, Prüfsätze, Fähigkeiten) | Daten, keine Module |
| `tools/<id>/` | Tool-Seiten, `index.html`, `hub.html` | Inline-Modul (`<script type="module">`), kein Inline-Handler (Test) |

## Dateien des Dashboards und was sie importieren

Seit Phase 2 (13.11.2026) gibt es **keine Kreise** mehr: Die Dateien liegen in Ebenen, Importe gehen nur nach unten (Regel 4, Test `test_the_import_graph_of_the_module_folders_has_no_cycle`). Was eine untere Datei von einer oberen braucht („neu zeichnen“, „neu planen“), geht über die Rückrufe in `hooks.js` (Abschnitt „Hooks“). Den Graphen erzeugt `tests/modulegraph.py`; `test_the_module_graph_in_this_document_is_current` meldet, wenn er veraltet ist.

| Datei | Inhalt |
|---|---|
| `base.js` | Brücke zu den Bibliotheken unter `lib/` und `$` |
| `state.js` | Zustand (`settings`, `state`, `FALLBACK_MODELS`, `selIds`) |
| `hooks.js` | Rückrufe nach oben (Liste der Namen und Begründungen) |
| `clipboard.js` | `copyText` |
| `sliders.js` | Regler lesen und setzen |
| `persist.js` | Hinweisband bei Speicherproblemen, Info-Zeile, Einstellungen und aktuelle Unterhaltung sichern, `getSaved` |
| `i18n.js` | Texte `t()`, `applyI18n()` (danach Hook `repaintLang`) |
| `params.js` | Person, Ton, „geändert“ (LED), Reset, „Letzter Stand“, `onSlider` |
| `configs.js` | Konfigurationen im Dashboard: aktuellen Stand benannt speichern, gespeicherte laden (Ablage: `lib/providers.js`, Verwaltung: `tools/configs`) |
| `build.js` | Anfrage bauen: Systemprompt, Nachrichten, Optionen, `sysSrc` |
| `protocol.js` | Texte für „Parameter kopieren“ und das Testprotokoll einer Antwort |
| `status.js` | Statusring |
| `wissen.js` | Wissensabfrage im Dashboard: Schalterzeile, Auszüge vor dem Senden (`holeWissen`, `mitWissen`), Nachfragen mit der vorigen Frage |
| `update.js` | Update, Version |
| `pixelbar.js` | Pixelanzeigen, Equalizer, Modellchip |
| `menu.js` | Menü, Seiten, Sicherung, Export |
| `caps.js` | Fähigkeitszellen, Regler-Zustände, Modellblatt |
| `pad.js` | XY-Pad im Reiter Ton (Top-P waagerecht, Temperatur senkrecht): `initPad`, `syncPad`, `padLock`, `repaintPad`; Blatt unter `sliders.js`, `params.js`, `caps.js` (nutzt `lib/shared/xypad.js` über `base.js`) |
| `config.js` | Modellliste, Modell laden |
| `engine.js` | Engine-Wahl, Online, Verbindungsdaten |
| `settings.js` | Threads, Systemprompt, „In den Chat übernehmen“, Schnelleinstellungen |
| `speech.js` | Vorlesen |
| `quick.js` | Schnellblatt: Engine-Karten, Online freischalten, Modellblatt aus dem Panel |
| `messages.js` | Nachrichten zeichnen, Kennzahlen, Kopieren |
| `conversations.js` | Unterhaltungen, Liste, Auswahl |
| `preload.js` | Vorladen, Modusleiste, Sprachknopf |
| `send.js` | Senden, Abbruch, Auszüge der Wissensabfrage vor dem Senden |
| `wissen.js` | Schalterzeile „Wissen ▾“ über dem Eingabefeld (nutzt `lib/shared/wissen-schalter.js`) |
| `series.js` | Testreihen |
| `speedtest.js` | Tempo-Test |
| `init.js` | Start; registriert die Hooks |
| `actions.js` | Aktionstabelle `ACTIONS`, Listener |
| `main.js` | Einstieg, Fassade `HeinzDashboard` |
| `failsafe.js` | Sicherheitsnetz (klassisch) |

<!-- graph:begin -->
Von einem Skript erzeugt (`python3 tests/modulegraph.py --write`), nicht von Hand ändern. Ebene 0 importiert keine Datei des Ordners; jede Datei liegt eine Ebene über ihrer höchsten Abhängigkeit, Importe gehen nur nach unten.

**Dashboard** (`lib/dashboard/`, 37 Dateien)

| Ebene | Datei | importiert |
|---|---|---|
| 0 | `base.js` | – |
| 0 | `clipboard.js` | – |
| 0 | `failsafe.js` | – |
| 0 | `hooks.js` | – |
| 0 | `state.js` | – |
| 1 | `i18n.js` | `base`, `hooks`, `state` |
| 2 | `meldungen.js` | `base`, `i18n`, `state` |
| 2 | `pad.js` | `base`, `i18n` |
| 2 | `pixelbar.js` | `base`, `i18n`, `state` |
| 2 | `update.js` | `base`, `i18n`, `state` |
| 3 | `persist.js` | `base`, `hooks`, `i18n`, `meldungen`, `state` |
| 3 | `sliders.js` | `base`, `pad` |
| 4 | `menu.js` | `base`, `hooks`, `i18n`, `persist`, `state`, `update` |
| 4 | `params.js` | `base`, `hooks`, `pad`, `persist`, `sliders`, `state` |
| 5 | `caps.js` | `base`, `hooks`, `i18n`, `menu`, `pad`, `params`, `persist`, `pixelbar`, `state` |
| 5 | `wissen.js` | `base`, `i18n`, `menu`, `state` |
| 6 | `build.js` | `base`, `caps`, `params`, `state` |
| 6 | `protocol.js` | `base`, `caps`, `clipboard`, `sliders`, `state` |
| 6 | `status.js` | `base`, `caps`, `i18n`, `pixelbar`, `state` |
| 7 | `requestjson.js` | `base`, `build`, `caps`, `hooks`, `params`, `persist`, `state` |
| 7 | `settings.js` | `base`, `build`, `clipboard`, `hooks`, `i18n`, `params`, `persist`, `state` |
| 8 | `config.js` | `base`, `caps`, `hooks`, `i18n`, `params`, `persist`, `settings`, `state`, `status` |
| 9 | `engine.js` | `base`, `caps`, `config`, `hooks`, `i18n`, `menu`, `params`, `persist`, `settings`, `state`, `status` |
| 9 | `speedtest.js` | `base`, `clipboard`, `config`, `i18n`, `persist`, `settings`, `state` |
| 10 | `bild.js` | `base`, `caps`, `engine`, `i18n`, `meldungen`, `menu`, `persist`, `state` |
| 10 | `quick.js` | `base`, `caps`, `engine`, `menu`, `state` |
| 10 | `speech.js` | `base`, `caps`, `engine`, `i18n`, `state` |
| 11 | `configs.js` | `base`, `bild`, `build`, `hooks`, `i18n`, `meldungen`, `params`, `persist`, `settings`, `sliders`, `state` |
| 11 | `messages.js` | `base`, `caps`, `clipboard`, `i18n`, `menu`, `pixelbar`, `speech`, `state` |
| 12 | `conversations.js` | `base`, `caps`, `clipboard`, `config`, `hooks`, `i18n`, `menu`, `messages`, `params`, `persist`, `state` |
| 13 | `preload.js` | `base`, `build`, `caps`, `config`, `conversations`, `engine`, `hooks`, `i18n`, `menu`, `params`, `persist`, `settings`, `speech`, `state`, `status` |
| 14 | `entwurf.js` | `base`, `caps`, `hooks`, `meldungen`, `messages`, `params`, `persist`, `preload`, `sliders`, `state` |
| 14 | `send.js` | `base`, `build`, `caps`, `i18n`, `meldungen`, `messages`, `persist`, `pixelbar`, `preload`, `protocol`, `requestjson`, `speech`, `state`, `status`, `wissen` |
| 15 | `series.js` | `base`, `caps`, `clipboard`, `i18n`, `preload`, `protocol`, `requestjson`, `send`, `state` |
| 16 | `actions.js` | `base`, `caps`, `config`, `configs`, `conversations`, `engine`, `menu`, `messages`, `params`, `persist`, `preload`, `protocol`, `quick`, `send`, `series`, `settings`, `speech`, `speedtest`, `state`, `update` |
| 16 | `init.js` | `base`, `bild`, `caps`, `config`, `configs`, `conversations`, `engine`, `entwurf`, `hooks`, `i18n`, `meldungen`, `menu`, `messages`, `pad`, `params`, `persist`, `preload`, `quick`, `requestjson`, `send`, `series`, `settings`, `sliders`, `speedtest`, `state`, `status`, `update`, `wissen` |
| 17 | `main.js` | `actions`, `base`, `build`, `caps`, `config`, `conversations`, `engine`, `i18n`, `init`, `menu`, `messages`, `params`, `persist`, `pixelbar`, `preload`, `protocol`, `quick`, `send`, `series`, `settings`, `speech`, `state`, `status` |

**Chat** (`lib/chat/`, 16 Dateien)

| Ebene | Datei | importiert |
|---|---|---|
| 0 | `base.js` | – |
| 0 | `state.js` | – |
| 1 | `actions.js` | `base` |
| 1 | `i18n.js` | `base` |
| 1 | `vorlesen.js` | `base`, `state` |
| 2 | `meldungen.js` | `base`, `i18n` |
| 2 | `status.js` | `base`, `i18n`, `state` |
| 2 | `wissen.js` | `base`, `i18n`, `state` |
| 3 | `view.js` | `base`, `i18n`, `meldungen`, `state`, `status`, `vorlesen` |
| 4 | `conversations.js` | `base`, `i18n`, `state`, `view` |
| 5 | `model.js` | `base`, `conversations`, `i18n`, `state`, `view` |
| 6 | `person.js` | `base`, `conversations`, `i18n`, `model`, `state`, `view` |
| 6 | `send.js` | `base`, `conversations`, `i18n`, `model`, `state`, `status`, `view` |
| 7 | `entwurf.js` | `base`, `meldungen`, `send`, `state` |
| 8 | `teilen.js` | `base`, `conversations`, `entwurf`, `i18n`, `model`, `send`, `state`, `status`, `view` |
| 9 | `main.js` | `actions`, `base`, `conversations`, `entwurf`, `i18n`, `meldungen`, `model`, `person`, `send`, `state`, `status`, `teilen`, `view`, `vorlesen`, `wissen` |

**INCIheinz** (`tools/inciheinz/js/`, 15 Dateien)

| Ebene | Datei | importiert |
|---|---|---|
| 0 | `haken.js` | – |
| 0 | `katalog.js` | – |
| 0 | `sprache.js` | – |
| 0 | `symbole.js` | – |
| 0 | `zustand.js` | – |
| 1 | `basis.js` | `haken`, `katalog`, `sprache`, `symbole`, `zustand` |
| 2 | `fach.js` | `basis`, `katalog`, `zustand` |
| 3 | `io.js` | `basis`, `fach`, `katalog`, `zustand` |
| 4 | `test.js` | `basis`, `fach`, `io`, `zustand` |
| 5 | `rez.js` | `basis`, `fach`, `haken`, `io`, `katalog`, `test`, `zustand` |
| 6 | `ui.js` | `basis`, `fach`, `io`, `katalog`, `rez`, `zustand` |
| 7 | `ki.js` | `basis`, `fach`, `io`, `katalog`, `rez`, `sprache`, `test`, `ui`, `zustand` |
| 7 | `lager.js` | `basis`, `fach`, `io`, `katalog`, `rez`, `ui`, `zustand` |
| 8 | `kern.js` | `basis`, `fach`, `io`, `lager`, `test`, `ui`, `zustand` |
| 9 | `main.js` | `basis`, `fach`, `io`, `katalog`, `kern`, `ki`, `lager`, `rez`, `sprache`, `symbole`, `test`, `ui`, `zustand` |

<!-- graph:end -->

## Hooks (`lib/dashboard/hooks.js`)

Ein Hook ist ein benannter Rückruf: `hooks.call('renderQuick')` in einer unteren Datei, `hooks.on('renderQuick', renderQuick)` in `init.js`. Es gibt genau eine Umsetzung je Name, der Rückgabewert wird durchgereicht. Hooks sind **versteckte Abhängigkeiten**; deshalb nur für „neu zeichnen“ und „Zustand hat sich geändert“, nie für Fachlogik, und jeder Name steht mit Begründung in `HOOKS` (Test: genannt, in `init.js` registriert, aufgerufen). Vor einem neuen Hook prüfen: lässt sich das Gemeinsame in eine tiefere Datei legen (so geschehen mit `clipboard`, `sliders`, `params`, `build`, `getSaved`, `selIds`)? Die Hooks werden in `init.js` beim Laden der Datei registriert, vor jedem Aufruf (Aufrufe geschehen erst nach dem Start).

## Zustandsfelder (`state`)

`PROMPTS`, `MODELS`, `modelsFor`, `MODE_PRESETS`, `I18N` (Daten, die `init.js` nach dem Laden setzt), `chatHistory`, `currentAbortController`, `generating`, `currentSavedId`, `currentName`, `activeAdopted`, `preloadAbort`, `preloadKey`, `preloadReady`, `loadedNames`, `speaking`, `lastStats`, `selMode`, `updState`, `speedTesting`, `stRows`, `stMeta`, `ST_SHORT`, `ST_LONG`, `seriesRunning`, `srRuns`, `srMeta`, `SR_AXES`, `chipPx`, `eqPx`, `gotToken`, `qStatus`, `qLockEng`, `modelFromPanel`. Ein neues Feld kommt nur dazu, wenn mindestens zwei Dateien es brauchen und es neu zugewiesen wird; sonst bleibt der Wert lokal.

## Neues Modul anlegen und testen

1. Datei unter `lib/<bereich>/name.js`, Kopfkommentar mit Zweck und Hinweis auf dieses Dokument; `import` was gebraucht wird (Pfad mit `./` und `.js`), `export` nur, was andere Dateien nutzen.
2. Zustand, den auch andere Dateien brauchen, als Feld in `state.js` anlegen (Anfangswert dort, nur Literale; kein Import in `state.js`).
3. Nichts Importiertes auf oberster Ebene benutzen (Ausnahme: `init.js` und `main.js` als oberste Dateien). Browser-Zugriffe wie `document.getElementById` auf oberster Ebene sind erlaubt: Module laufen nach dem Seitenaufbau.
4. Bedienelemente über `data-click`/`data-input`/`data-change` und einen Eintrag in `ACTIONS` (`actions.js`) anbinden (Regel in `TECHNIK.md`).
5. Tests: `bash tests/run_all.sh rules` (statische Regeln) und `bash tests/run_all.sh first_module` (jede Datei einzeln als erstes Modul laden); Verhalten über die Fassade `HeinzDashboard`.

## Dateien von Chat

Der Graph ist azyklisch. Blätter: `base.js` (Brücke zu `core.js`, `providers.js`, `store.js`, `$`), `state.js` (Objekt `state`: `S`, `chats`, `cur`, `msgs`, `gen`, `abort`, `modelsList`, `modelsFor`, `stLast`, `gotTok`, `preAbort`, `preKey`). Darüber: `i18n`, `markdown`, `status`, `view`, `conversations`, `model`, `send`. `actions.js` enthält die Tabelle `ACTIONS` (bisher: `sheetClose`) und einen Listener für `data-click`. Einstieg `main.js`: `initState()` füllt `state` nach `HeinzStore.open()`, `heinzChatMain()` verdrahtet die Seite wie vorher.

## Gemeinsames von Chat und Dashboard (Inventur 13.11.2026, Phase 2 Schritt 2)

Gemessen mit denselben Daten in beiden Seiten (Playwright, simuliert): Markup und berechnete Stile. „Gleich“ heißt gleiche Ausgabe bei gleicher Eingabe.

| Teil | Chat | Dashboard | Urteil |
|---|---|---|---|
| Markdown | `lib/chat/markdown.js` (`md`, 22 Zeilen): Absätze, `-`/`1.`-Listen, `**fett**`, `` `code` ``, Codeblock ohne Färbung; Zeilenumbruch `<br>`; erzeugt `<p><pre>` (ungültig) | `lib/markdown.js` (`parse`, 173 Zeilen): zusätzlich `#`-Überschriften, Tabellen, Zitate, `*kursiv*`, Codeblock mit Sprachetikett, Syntaxfärbung und Kopierknopf, Absätze ohne `<br>` zwischen Blöcken | **verschieden, sichtbar** (gleich bei fett, Inline-Code, einfachen Listen, Umbrüchen) |
| `esc` (HTML maskieren) | `Heinz.esc` (`lib/core.js`): maskiert auch `"` und `'` | `HeinzMarkdown.esc`: nur `& < >` | **verschieden, nicht sichtbar**; der Dashboard-Fall `esc` in Attributwerten maskiert Anführungszeichen nicht (Befund, siehe unten) |
| In Zwischenablage kopieren | `Heinz.copy` | `copyText` (`clipboard.js`): zusätzlich Prüfung `isSecureContext` | **fast gleich** (Rückfall über Textfeld in beiden) |
| Nachrichten | `view.js` `renderLog`: ganzer Verlauf als HTML-Text; Klassen `.msg.u`/`.msg.a`; Nutzer ohne Blase (Schrift 16 px, kein Hintergrund), Antwort Georgia 16,96 px, Absatzabstand 13,6 px, Code Rand 6 px; unter der Antwort nur Kopierknopf; blinkender Cursor beim Streamen | `messages.js`: DOM wird je Nachricht angehängt; Klassen `.msg.msg-user`/`.msg-assistant`; Nutzer in Blase (Hintergrund, Rand 18/18/4, höchstens 88 % Breite, 15,68 px), Antwort 16,64 px, Absatzabstand 6 px, Code Rand 4 px; Knöpfe Kopieren, Herunterladen, Vorlesen, Testprotokoll; Kennzahlen und Statuszeile | **verschieden, sichtbar** (Aussehen und Bedienung) |
| Unterhaltungsliste | `conversations.js` `renderHist`: HTML-Text, Zeile `.saved-item` mit `.sr`/`.load`/`.ttl-in`/`small`/`.more`/`.acts2`, fünf Pillen **nur Symbol**; Sortierung Neueste/A–Z, Anpinnen bis 5, Umbenennen; Datenform `ts` als Zahl, Schlüssel `heinz_slim_chats` | `conversations.js` `renderSavedList`: DOM, gleiche Klassen, fünf Pillen **Symbol plus Beschriftung**, Moduspunkt (`--mc`, `data-mode`), Suche, „Alle/Modus“, Mehrfachauswahl (langes Drücken), Trennlinie nach Angepinnten; Datenform `ts` als Text, Schlüssel `heinz_chats` | **Klassen und Ablauf gleich, Markup verschieden, sichtbar** (Beschriftung der Pillen, Moduspunkt) und **Datenform verschieden** (Schlüssel bleiben, siehe Auftrag) |
| Sortieren nach Titel, Chat als Text, Export als Markdown | `chatText`, Export in `chatAct` (feste Texte „You“/„Heinz“) | `sortByTitle`, `exportChat`, Kopieren (Texte über `t('roleUser')`/`t('roleBot')`) | **fast gleich**; sichtbar nur in der Beschriftung der Rollen im kopierten Text |
| Modellblatt | `model.js`: unteres Blatt (`.bsheet`), Engine-Pillen, Zeilen `.row` mit Haken, freies Feld, Online-Schalter, Systemprompt, Sampling, Laufzeitzeile | `caps.js` `renderModelSheet`: Blatt von rechts (`.sheet`), Zeilen `.mrow` mit geteiltem Namen (Name fett, Größe klein), Filterfeld, Laden-Knopf, Fähigkeiten | **verschieden, sichtbar** (anderes Blatt, andere Zeilen, andere Inhalte) |

**Befunde:** (1) Das Dashboard maskiert Anführungszeichen in `esc` nicht; wo `esc` in Attributwerte geht (zum Beispiel `title="…"`), wäre ein Name mit `"` ein Fehler (nicht behoben, nicht Teil des Auftrags). (2) Der Chat erzeugt `<p><pre>…</pre></p>` (ungültig, Browser korrigiert still).

**Beschlüsse (Entwickler, 13.11.2026) und Umsetzung in Schritt 2:**
- Markdown: das Dashboard-Verfahren gilt für beide Seiten (`lib/shared/markdown.js`, CSS in `lib/core.css`). Der Chat zeigt jetzt Überschriften, Tabellen, Zitate, Codeblöcke mit Färbung und Kopierknopf; `lib/chat/markdown.js` entfällt.
- Unterhaltungsliste: gemeinsame Zeile `savedRow` (`lib/shared/conversations.js`); der Chat zeigt weiterhin nur Symbole auf den fünf Pillen (Entwickler 13.11.: spart Platz und Übersetzung; die Beschriftung steckt im Markup, `lib/core.css` blendet sie dort aus, sie dient als `title`), das Dashboard zeigt Symbol plus Text; das Mehr-Symbol des Chats ist jetzt `i sm`. Der Moduspunkt bleibt nur im Dashboard. Datenschlüssel und Datenform bleiben getrennt.
- Schritt 2b (Entwickler nach Handytest, 13.11.): beide Listen gleich. Keine Punkte und keine drei Punkte; Tipp auf Titel oder Zeile darunter lädt den Chat; am rechten Rand liegt eine unsichtbare quadratische Tippfläche in Zeilenhöhe (`.more`, `data-more`) mit einem zarten, leicht plastischen Kreis dahinter (Durchmesser halbe Zeilenhöhe, `.sr::before`, hinter dem Text); sie zeigt oder versteckt die fünf Symbol-Pillen, die so breit wie der Eintrag sind. Markierung links, 6 px breit, ohne Platzbedarf: Dashboard = Balken in der Modusfarbe, angepinnt = gleicher Balken als Punktreihe ohne Füllung (im Dashboard in der Modusfarbe). Langes Drücken wählt mehrere (unten nur Löschen und X), auch im Chat (`lib/shared/selection.js`). Nur das Dashboard hat Suche, „Alle/Modus“, Neueste/A–Z; der Chat sortiert immer neueste zuerst (Sortierleiste entfernt).
- Nachrichten zeichnen und Modellblatt: bleiben getrennt; nach dem MVP neu bewerten.
- Offen beobachten: Beim Streamen rendert der Chat nun das reichere Markdown je Token neu (Geschwindigkeit auf dem Handy prüfen). `esc` bleibt in zwei Varianten (Befund 1).

## Testlücken (Stand Phase 2)

Im Container simuliert getestet: Senden mit Stream, Abbruch, Serien (Stopp, Fortsetzen), Update-Knopf, gespeicherte Unterhaltungen laden (je Modus), Vorladen, Themenwechsel, Online-Schalter, Markdown und Listenzeile in beiden Seiten. Lücken: kein Test mit echtem Modell, Gerät, Hintergrundbetrieb und Zwischenablage-Rechten (siehe `docs/HANDYTEST.md`); Streaming-Geschwindigkeit des Chat-Markdowns nicht gemessen; Hub-Kacheln und die Tool-Seiten (scan, filter, studio, models, setup) nur auf Ladefehler und Offline-Verhalten geprüft. Kernpfade (senden, abbrechen, speichern, laden, aktualisieren) sind im Container abgedeckt; neue Funktionen bekommen weiterhin Tests.

## Hub und Tool-Seiten

Inline-Module sind erlaubt, weil die Seiten klein sind und keine Funktionen an `window` erwarten. Folgen der Strenge: Funktionen und `var` auf oberster Ebene sind keine `window`-Eigenschaften. Der Design-Katalog (`tools/design/index.html`) setzt deshalb `window.CATALOG` und `window.FUNCS` ausdrücklich, weil Tests sie lesen. Der Beispielknopf des Schnellblatts im Katalog hat keinen Inline-Handler mehr (`id="open-bsheet"` plus Listener, wie beim Blatt); das kopierbare Markup zeigt dadurch nur den Knopf.

## Werkzeug convert2: Formatbausteine (`tools/convert2/mod/`, seit 17.11.2026)

Eigene, in sich geschlossene Module, damit der eBook-Reader sie später übernehmen kann (`docs/agent/AUFTRAG_convert2.md`). Jedes Modul hat eine Einstiegsdatei, **kennt die Oberfläche nicht** (kein `document`, kein `window`; `DOMParser` und `CompressionStream` sind Browser-Schnittstellen, keine Oberfläche) und braucht kein Netz. Sie importieren nur andere Module dieses Ordners, nie `lib/*` und nie Dateien fremder Werkzeuge (Insel-Regel). Die Oberfläche (`tools/convert2/index.html`, `tools/convert2/ui/`) ruft sie nur auf. Ob die Bausteine später hier bleiben, kopiert werden oder nach `lib/shared/` ziehen, entscheidet der Entwickler im Reader-Auftrag.

| Modul | Schnittstelle | Braucht | Tests |
|---|---|---|---|
| `zip.js` | `crc32`, `writeZip(entries, {date})`, `readZip(bytes)` (STORE und DEFLATE, kein ZIP64, keine Verschlüsselung) | `CompressionStream`, `DecompressionStream` | Node (`tests/convert2/zip.test.mjs`), Gegenprüfung mit Python `zipfile` (`tests/test_convert2.py`) |
| `text.js` | `escHtml`, `escXml`, `escLatex`, `escYaml`, `escTypst`, `clean`, `fileName` | – | Node |
| `markdown.js` | `mdToHtml` (wohlgeformtes XHTML), `mdToPlain`, `sections`, `headings`, `inline`, `isTableSeparator`, `splitTableRow` | `text.js` | Node (XML-Prüfung mit Python `minidom`) |
| `html.js` | `looksLikeHtml`, `htmlToMarkdown` | `DOMParser` | Browser (`tests/test_convert2_dom.py`) |
| `tabellen.js` | `parseDelimited`, `detectDelimited`, `rowsToMd`, `jsonToMd`, `extractTables`, `FORMATS` (tsv, csv, asciiBox, json, yaml, latex, typst, asciidoc, ditaxml, bbcode) | `text.js`, `markdown.js` | Node |
| `epub-schreiben.js` | `markdownToEpub(md, opts)` (EPUB 3 mit `nav.xhtml` und `toc.ncx`, Kapitel je Überschrift, Bilder aus `data:`-URLs) | `zip.js`, `markdown.js`, `text.js` | Node (Struktur, XML, gleiche Bytes bei gleicher Eingabe) |
| `epub-lesen.js` | `readEpub(bytes)` (Metadaten, Inhaltsverzeichnis aus nav oder NCX, Spine, Kapitel, Bilder), `epubToMarkdown` | `DOMParser`, `zip.js`, `html.js` | Browser (Rundlauf, EPUB 2 mit NCX, Skripte werden entfernt) |
| `erkennen.js` | `detect(input)` → `{type, md, failed}` | `text.js`, `html.js`, `markdown.js`, `tabellen.js` | Browser |
| `umwandeln.js` | `FORMAT_LIST` (16 Zielformate, Gruppen data/office/doc), `convertMarkdown(md, id, opts)` → `{text, html, bytes?, ext, mime, kind}`; PDF ist `kind: 'print'` (nur Druckdialog) | `tabellen.js`, `markdown.js`, `epub-schreiben.js`, `text.js` | Node (`tests/convert2/umwandeln.test.mjs`) |

Importgraph (nur abwärts, keine Kreise): `text`, `zip` → `markdown` → `tabellen`, `html` → `erkennen`, `epub-lesen`; `epub-schreiben` importiert `zip`, `markdown`, `text`; `umwandeln` importiert `tabellen`, `markdown`, `epub-schreiben`, `text`. Oberfläche: `tools/convert2/ui/` (`main.js` Einstieg, `auswahl.js` Markierungsleiste und Blatt (nutzt `lib/providers.js` nur lesend: `activeModel`, `get`, `onlineAllowed`, `runtime`, `prepare`, `chat`), `bild.js` Titelbild verkleinern (Canvas, JPEG, lange Seite 720 px), `base.js` Brücke zu `window.Heinz` und `HeinzStore`, `reader.js` Vollbild-EPUB-Leser, `i18n.js` EN/DE); eigene Daten nur `heinz_convert2_…`. Tests: `bash tests/run_all.sh convert2` (Node-Skripte über `tests/test_convert2.py`, Browsertests in `tests/test_convert2_dom.py`, Oberfläche in `tests/test_convert2_ui.py`, Pixel-Viewport, keine Anfragen nach außen). Nicht mit `epubcheck` geprüft (im Container nicht verfügbar): EPUB nur über den eigenen Leser und die XML-Prüfung.

## Werkzeug docHeinz (`tools/docheinz/`, seit 17.11.2026)

Eigene Insel (Entscheidung A, 17.11.2026): Die Formatbausteine `zip.js`, `text.js`, `markdown.js`, `html.js`, `epub-lesen.js`, `epub-schreiben.js` sind **Kopien** aus `tools/convert2/mod/` (erste Zeile nennt das; ein Test prüft, dass sie bis auf diese Zeile gleich sind, Änderungen also an beiden Stellen). Die Module kennen die Oberfläche nicht und importieren nur Module ihres Ordners. Neu und nur hier:

| Modul | Schnittstelle | Braucht | Tests |
|---|---|---|---|
| `sauber.js` | `sauber(html, {base})` (Positivliste: keine Skripte, kein `class`/`style`, Bilder nur als `data:image`, Links nach außen nur als Text, innere Verweise als `data-go`), `plain`, `resolvePath` | `DOMParser` | Browser (`tests/test_docheinz.py`) |
| `buch.js` | `formatOf`, `openSource(bytes, format, name)` → Source (Metadaten, Inhaltsverzeichnis, Kapitel, `html(i)`, `resolve`) für EPUB, Markdown, Text, HTML und PDF (Umfluss, lädt `pdf-lesen.js` erst bei Bedarf); `describe` (Textlänge je Kapitel); `BuchFehler` mit Code `scanned`, `unsupported`, `drm`, `unreadable`, `empty` | `epub-lesen.js`, `markdown.js`, `text.js`, `sauber.js` | Browser |
| `db.js` | `openDb()` (IndexedDB `docheinz`, Stores `books` und `files`), `storage`, `persist`; `put` meldet ein volles Gerät als Fehler `full` | `indexedDB` | Browser |
| `suche.js` | `findAll(text, query, {max, ctx, offset})` (Treffer mit Position und Umgebung), `normalizeQuery` | – | Node (`tests/docheinz/auswahl.test.mjs`) |
| `wahl.js` | `wordBounds(text, offset)` (Wort um eine Stelle), `isWordChar`; Grundlage der eigenen Auswahl (native Auswahl im Lesetext aus) | – | Node (`tests/docheinz/wahl.test.mjs`) |
| `satz.js` | `DEFAULTS`, `LIMITS`, `clean(obj, ctx)`, `full(global, book)`, `sameAsDefaults`: Satzspiegel und Aussehen als Daten (Zeilen-/Absatzabstand, Einzug, Ränder, Textbreite, Blocksatz, Silbentrennung, Wort-/Buchstabenabstand, Schriftstärke, Hurenkinder, Spalten 1/2, eigene Farben, Helligkeit) | – | Node (`tests/docheinz/satz.test.mjs`) |
| `markierung.js` | `makeMark`, `cleanMarks`, `addMark/updateMark/removeMark`, `markAt`, `relocate` (Zitat im Kapitel wiederfinden), `sortMarks`, `toMarkdown(rec, list, chTitle, L)`: Markierungen (4 Farben), Notizen und Notizen zur Seite (`pn`) eines Buchs als Daten, Export als Markdown | – | Node (`tests/docheinz/markierung.test.mjs`) |
| `docx-schreiben.js` | `markdownToDocx(md, opts)` → Word-Datei (.docx) aus Markdown: Überschriften, Listen, Zitate, Code, Tabellen, Bilder (PNG/JPEG/GIF als `data:`), Links; `imageSize` | `zip.js`, `markdown.js`, `text.js`, `DOMParser` | Browser (`tests/test_docheinz.py`, Gegenprüfung mit LibreOffice) |
| `pdf-text.js` | Reine Funktionen: Textstücke einer PDF-Seite zu Zeilen, Spalten, Absätzen, Überschriften (nach Schriftgröße), Aufzählungen; Kopf-/Fußzeilen und Seitenzahlen entfernen; Silbentrennung und Seitenumbrüche zusammenführen; `blocksToHtml` | – | Browser, Node-Tests |
| `pdf-lesen.js` | `openPdf(bytes, name, BuchFehler)` → Source; lädt pdf.js aus `vendor/` (Apache-2.0, lokal), Kapitel nach PDF-Gliederung oder je 10 Seiten, Fehler `scanned` ohne Textebene (kein OCR) | `pdf-text.js`, `sauber.js`, `vendor/pdf.min.js` | Browser |
| `ocr.js` | `makeRecognizer(lang)` (tesseract.js aus `vendor/ocr/`, lazy, lokal), `ocrTextToHtml(text)` (rein), `LANGS`. Scan-PDFs: Datensatz hat `ocr` (Text je Seite) und `ocrTotal`; `openSource(..., { ocr })` baut daraus die Kapitel. |
| `bilder-pdf.js` | `imagesToPdf(pages, dpi)`: JPEG-Seitenbilder zu einem PDF (DCTDecode, ohne Textebene); Grundlage für Fotos von Buchseiten. Oberfläche: `ui/bild.js` (`photoToPage` mit EXIF-Drehung, `enhanceForOcr` Graustufen und Kontrast). |
| `ui/kamera.js` | Eigene Kamera-Ansicht: mehrere Fotos nacheinander (getUserMedia, Auslöser, Miniaturen, Rückgängig), liefert JPEG-Seiten an `main.js`. |
| `mod/volltext.js` | Volltextsuche über mehrere Bücher: Treffer, Rangfolge, Cache-Schlüssel (rein). |
| `ui/volltext.js` | Kapiteltexte aller Bücher für die Volltextsuche aus dem Store `texts` oder frisch gelesen. |
| `mod/vorlesen.js` | Vorlesen: Text in Sätze teilen (Kürzel, Zahlen, Länge), Stimmenwahl (rein). |
| `ui/vorlesen.js` | Vorlesen mit der Sprachausgabe des Browsers: Mitlauf-Markierung, Steuerleiste, Kapitelwechsel. |
| `mod/woerterbuch.js` | Wörterbuchdateien lesen (TSV, CSV, JSON, JSONL) und Grundform-Versuche für das Nachschlagen (rein). |
| `ui/woerterbuch.js` | Wörterbücher: Import und Verwaltung in der Bibliothek, Nachschlagen für den Leser (IndexedDB `dict`, `dictmeta`). |
| `mod/wikipedia.js` | Wikipedia-Anfrage (Suche, Einleitung als Klartext) bauen und Antwort lesen (rein). |
| `mod/statistik.js` | Lesezeit-Uhr, Tagesprotokoll, Restzeit, „Weiterlesen“-Auswahl, Übersicht (rein). |
| `mod/sammlung.js` | Markierungen und Notizen aller Bücher sammeln, filtern, gruppieren, als Markdown ausgeben (rein). |
| `mod/schlagwort.js` | Gemeinsame Schlagwörter für Bücher und Notizen: Statistik, vorab angelegte Liste, Umbenennen/Zusammenlegen/Entfernen über alle Bücher (rein). |
| `ui/notizen.js` | Übersicht „Notizen“ der Bibliothek über alle Bücher. |
| `ui/statistik.js` | Karte „Weiterlesen“ und Statistik-Panel der Bibliothek. |
| `ui/schlagwort.js` | Verwaltung der Schlagwörter (Feld `#tagman`, Menüpunkt „Schlagwörter verwalten“, Pille „Alle …“ in den Editoren). |
| `ui/wikipedia.js` | Wikipedia-Kurztext online: Schalter, Sperre über „Online erlauben“, Zwischenspeicher der letzten 60 Treffer. |
| `skripte/filter_wiktionary.py` | PC-Skript: verkleinert den großen Wiktionary-Auszug zu einem Wörterbuch fürs Handy (kein Teil der App). |
| `skripte/zim_zu_woerterbuch.py` | PC-Skript: macht aus einer Kiwix-Wikipedia (ZIM, mini) ein Nachschlagewerk im Wörterbuch-Importformat (kein Teil der App). |
| `mod/cloud-ocr.js` | Cloud-Erkennung: Anweisung an das Modell, Nachrichten mit Seitenbild, Antwort säubern, Modell vorwählen (rein). |
| `ui/cloud.js` | Cloud-Erkennung über `lib/providers.js` (Anbieter google), nur mit „Online erlauben“ und Schlüssel. |
| `ui/seite.js` | Foto-Seite für OCR: Drehung, Falz bei Doppelseiten, Schräglage, Säuberung (Hintergrund/Schatten). |
| `ui/pdfansicht.js` | PDF-Originalansicht (Oberfläche): Seiten als Canvas aus `src.pdf.render`, Zoom per Pinch, Doppeltipp, Knöpfe, Strg+Mausrad; Seiten nur in Sicht gezeichnet (IntersectionObserver), Rückkehr in den Text an die Seite. |
| `exportieren.js` | `FORMATS` (epub, docx, md, txt, html, pdf), `bookToMarkdown(source, rec, opts)`, `htmlDocument`, `exportBook(source, rec, id, opts)`: Buch in andere Formate, optional mit angehängten Markierungen und Notizen; PDF nur als Druckdokument (`html`) | `html.js`, `markdown.js`, `epub-schreiben.js`, `docx-schreiben.js`, `markierung.js`, `text.js` | Browser (Oberfläche) |
| `ki.js` | `buildRequest(kind, passage, {lang, title, author, page})` (Systemprompt EN/DE, Auftrag `explain`/`summary`, optional Seitentext bis 3000 Zeichen), `trimHistory` (Verlauf für Nachfragen, 8000 Zeichen), `clip` (6000 Zeichen), `KINDS` | – | Node (`auswahl.test.mjs`) |
| `cover.js` | `findCover(bytes)` (EPUB: `cover-image`, Meta „cover“, Guide „cover“, Dateiname, sonst erstes Bild ab 5 KB auf der Titelseite (erstes Kapitel mit „Titel/Cover/Umschlag“); nur png/jpeg/gif/webp; Fehler → null), `COVER_TYPES` | `DOMParser`, `zip` | Browser (`tests/test_docheinz.py`) |
| `seiten.js` | `pageCount`, `clampPage`, `fracOfPage`, `fracEnd`, `pageOfFrac`, `pageOfOffset`, `zoneOf` (Tippzonen `ZONE`), `turn` (Seite/Kapitel vor und zurück) | – | Node (`tests/docheinz/seiten.test.mjs`) |
| `schriften.js` | `FONTS` (7 Lesefonts: 4 lokale OFL-woff2 in `fonts/`, 3 Systemschriften), `fontOf`, `isFont`, `DEFAULT_FONT` | – | Node (`seiten.test.mjs`) |
| `bibliothek.js` | `makeRecord`, `signature`, `percent` (nach Textlänge gewichtet), `filterSort`, `initial`, `hue` | – | Node (`tests/docheinz/bibliothek.test.mjs`) |

Importgraph (nur abwärts, keine Kreise): `text`, `zip` → `markdown`, `html` → `epub-lesen`; `sauber` (allein); `cover` → `zip`; `buch` importiert `epub-lesen`, `markdown`, `text`, `sauber`; `db` und `bibliothek` (allein). Oberfläche: `tools/docheinz/ui/` (`main.js` Einstieg: Bibliothek, `leser.js` Leseansicht im Seitenmodus (Tippzonen, Overlay-Steuerung), `base.js` Brücke zu `window.Heinz` und `HeinzStore`, `i18n.js` EN/DE). Eigene Daten: IndexedDB `docheinz` (große Daten, **nicht** im Backup) und kleine Einstellungen `heinz_docheinz_…` (`size`, `theme`, `font`, `btns`, `sort`; im Backup). Tests: `bash tests/run_all.sh docheinz` (Node-Skripte, Browsertests der Module und der Oberfläche in `tests/test_docheinz.py`, Pixel-Viewport, keine Anfragen nach außen).

## Werkzeug Bildstudio (`tools/studio/`, seit 03.12.2026)

Eigene Insel (Auftrag `docs/agent/AUFTRAG_Studio.md`, Inventur `docs/agent/STUDIO_INVENTUR.md`). Eigene IndexedDB `heinz_studio`; der gemeinsame Medienspeicher (`heinz`/`media`) wird nur gelesen (`ui/base.js`, „Aus Chat“ kopiert). Die Module in `mod/` kennen die Oberfläche nicht.

| Modul | Schnittstelle | Braucht | Tests |
|---|---|---|---|
| `formate.js` | `erkenneFormat` (Magic Bytes), `EXPORT_FORMATE`, `zielGroesse` (Original, lange Seite, Prozent, Megapixelgrenze), `exportName`, `mb`, `speicherMB` | nichts (Node und Browser) | Node (`tests/studio/formate.test.mjs`) |
| `db.js` | `speichereBild`, `holeBild`, `listeMeta`, `loescheBild`, `loescheAlles`, `groesse`, `dbInfo` (Stores `bilder`, `meta`, `kv`; Rückfall Arbeitsspeicher) | `indexedDB` | Browser |
| `bildio.js` | `dekodiere`, `vorschau`, `exportiere` (Canvas, Format, Qualität, Größe), `exportiereDokument` (Zuschnitt, Farbe und Objekte in voller Auflösung des Originals), `exportProbe` | `formate.js`, `render.js`, Canvas | Browser |
| `objekte.js` | Dokumentmodell `{ v, bild, w, h, crop, objekte, naechsteId }` (Pixel des nach EXIF gedrehten Originals), `neuesObjekt` (rect, ellipse, line, arrow, path für Stift und Markierstift, text), `bbox`, `trifft`, `verschiebe`, `setzeBox`, `kopie`, `mitCrop`, `cropAendern` (Griffe, Seitenverhältnis) | nichts (Node und Browser) | Node (`tests/studio/objekte.test.mjs`) |
| `farbe.js` | `FARBE_STANDARD`, `farbeMit`, `istNeutral`, `wendeAn` (Helligkeit, Kontrast, Sättigung, Wärme je -100 bis 100; wirkt nur auf das Foto) | nichts | Node (`tests/studio/farbe.test.mjs`) |
| `ki.js` | `pruefeKosten` (blockiert über der Grenze, Grenze 0 sperrt alles, unbekannter Preis = zweiter Tipp), `schaetzung`, `aufrufDaten`, `bearbeitenMoeglich` (nur Google), `inBlob`, `dateiname`, `herkunft` (KI-Kennzeichnung) | `lib/shared/kosten.js` (rechnet nur) | Node (`tests/studio/ki.test.mjs`) |
| `stapel.js` | `baueAnfrage` (Aufgaben describe, keywords, classify, text, count mit JSON-Schema; Regel „keine Personen benennen“), `liesAntwort`, `auswertung` (Verteilung, Häufigkeit, Summe: zählt der Code), `neuerLauf`/`naechste`/`fortschritt` (fortsetzbar), `csv`/`markdown`/`jsonText`, `schaetzeLauf` | `lib/shared/kosten.js` (rechnet nur) | Node (`tests/studio/stapel.test.mjs`) |
| `lage.js` | Drehen und Spiegeln des Fotos im Dokument (`dok.lage`, Matrix vom Original in den Dokumentraum): `dreheDok`, `spiegleDok` rechnen Zuschnitt und Objekte mit um (Text bleibt aufrecht), `zeichneFoto`, `quellGroesse` | nichts | Node (`tests/studio/lage.test.mjs`) |
| `exifschreiben.js` | `baueExif` (EXIF-Block aus Feldern: Texte, Zeit, Belichtung, Ort), `setzeExif` (hinter SOI einsetzen, alten Block ersetzen), `felderAusMeta` | nichts | Node (`tests/studio/exifschreiben.test.mjs`) |
| `meta.js` | `liesMeta` (EXIF: Kamera, Zeit, Belichtung, Ort; Farbprofil aus JPEG/PNG/WebP; nur lesen), `metaJson`, `metaCsv` | nichts | Node (`tests/studio/meta.test.mjs`) |
| `zip.js` | `schreibeZip` (nur Speichern, eigene Kopie), `crc32` | nichts | Node (`tests/studio/zip.test.mjs`) |
| `verlauf.js` | `neuerVerlauf(dok, max)`: `push`, `undo`, `redo`, `kannUndo`, `kannRedo` (Schnappschüsse, höchstens 60) | nichts | Node |
| `render.js` | `zeichneDokument`, `zeichneObjekte`, `messeText` (Vorschau und Export benutzen dieselbe Funktion) | Canvas | Browser |

Das Foto bleibt unverändert; das Dokument ist eine Liste von Schritten darüber. Der Arbeitsstand je Bild liegt im Store `kv` (`doc:<bildId>`) und überlebt ein Neuladen; der Schrittverlauf (Rückgängig) nicht.

Oberfläche (eine Bühne, keine Reiter): `ui/main.js` (Einstieg, Sprache) → `buehne.js` (Zeichenfläche, Zeigereingaben, Dokument, Verlauf), `ki.js` (Blatt „KI“: Bild erzeugen oder das offene Bild per Anweisung ändern über `HeinzProviders.generate`, nur lesend; Kosten vorab, Grenze blockiert, Ergebnis als neues Bild mit KI-Kennzeichnung), `stapel.js` (Blatt „Stapel mit KI“, erreichbar über die Bibliothek: Fotos wählen, Aufgabe, Gerät oder Cloud, ein Foto je Anfrage über `HeinzProviders.chat`, Lauf in `kv` `stapel:letzter`, Pause und Fortsetzen, Tabelle und Export), `dock.js` (Kopfleiste, Werkzeugleiste, Optionszeile, Blätter öffnen/schließen), `elemente.js` (Blatt Elemente), `bearbeiten.js` (Blatt Export), `bibliothek.js` (Blatt Bibliothek), `einstellungen.js` (Blatt Einstellungen) → `state.js`, `base.js` (Brücke zu `Heinz`, `HeinzStore`, `HeinzMedien`), `i18n.js`, `symbole.js` (Werkzeugsymbole als Inline-SVG). `dock.js` importiert `buehne.js`; `elemente.js` und `bearbeiten.js` importieren `buehne.js` und `dock.js`; keine Kreise.

## Werkzeug Filter (`tools/filter/`, seit 20.11.2026)

Eigene Insel (Nachfolger des Data Lab, `docs/agent/AUFTRAG_Filter.md`). Die Module in `mod/` kennen die Oberfläche nicht und importieren nur Module ihres Ordners; Modellzugriff geschieht ausschließlich in `ui/ergebnis.js` über `HeinzProviders` (`prepare`, `runtime`, `chat` mit `format`), die Logik ruft eine übergebene Funktion `senden` auf.

| Modul | Schnittstelle | Braucht | Tests |
|---|---|---|---|
| `einlesen.js` | `einlesen(text, name, {absatz})` → `{kind, format, headers, rows}` (CSV/TSV, JSON, RSS/Atom, Klartext), `eintraege(data, cols)`, `parseCSV`, `detectDelim` | nichts (Node und Browser) | Node (`tests/filter/einlesen.test.mjs`) |
| `bewerten.js` | `baueSchema`, `baueAnfrage`, `pruefeAntwort` (nicht erlaubtes Etikett = unklar), `lauf` (Schleife, Abbruch, Wiederaufnahme, fatale Fehler) | nichts | Node |
| `auswerten.js` | `mitKontrolle`, `zaehlen`, `trefferquote`, `verwechslung`, `stichprobe` (fester Startwert), `filtern`, `sortieren` | nichts | Node |
| `ausgabe.js` | `tabelle`, `zuCSV`, `zuTSV`, `zuMarkdown`, `zuJSON`, `exportiere` | nichts | Node |
| `presets.js` | `PRESETS` (Stimmung, Dringlichkeit, Nachrichtenart, Thema; EN/DE) | nichts | über Seitentest |
| `db.js` | `dbGet`, `dbPut`, `dbDel` (IndexedDB `heinz_filter`, Rückfall Speicher der Seite) | `indexedDB` | Browser (Seitentest, Neuladen) |

Importgraph: Module untereinander ohne Verweise (keine Kreise). Oberfläche: `ui/main.js` (Einstieg) → `eingabe.js`, `regel.js`, `ergebnis.js` → `state.js` (Zustand, Ereignisse, Speichern), `base.js` (Brücke zu `Heinz`, `HeinzStore`, `HeinzProviders`), `i18n.js`. `regel.js` wird von `ergebnis.js` importiert (Etiketten, Online-Stand). Eigene Daten: `heinz_filter_settings` (HeinzStore) und IndexedDB `heinz_filter` (nicht im Backup). Tests: `bash tests/run_all.sh filter` (Node-Tests über `tests/test_filter.py`, Seitentests mit simuliertem Ollama, keine Anfragen nach außen).

## Werkzeug WikiHeinz (`tools/wikiheinz/`, seit 25.11.2026)

Eigene Insel (Auftrag `docs/agent/AUFTRAG_WikiHeinz.md`, Entwurf `docs/agent/WIKIHEINZ_ENTWURF.md`). Die Module in `mod/` kennen die Oberfläche nicht und importieren nur Module ihres Ordners; Modellzugriff geschieht ausschließlich in `ui/fragen.js` über `HeinzProviders` (`prepare`, `runtime`, `chat` mit `format`), die Logik ruft eine übergebene Funktion `senden` auf.

| Modul | Schnittstelle | Braucht | Tests |
|---|---|---|---|
| `schluessel.js` | `keyOf` (Suchschlüssel: ohne Akzente, ß→ss, klein), `woerter` (Wörter einer Frage ohne Füllwörter) | nichts | Node |
| `quelle.js` | `ART`, `EIGEN_ID`, `neueQuelle`, `ausDatei`, `istSchreibbar`, `angabe`, `linkZu` (Quelle: Name, Sprache, Lizenz, Stand, Art `import`/`eigen`) | nichts | Node |
| `speicher.js` | Speicher im Arbeitsspeicher mit derselben Schnittstelle wie `db.js` | nichts | Node |
| `db.js` | `oeffne()` (IndexedDB `heinz_wikiheinz`, Rückfall Speicher) | `indexedDB` | Browser |
| `import.js` | `zeilenAus`, `parseZeile`, `importiere` (jsonl.gz als Strom, Pakete, Fortsetzen über `gelesen`, Abbruch) | `schluessel.js`, `quelle.js` | Node, Browser |
| `suche.js` | `suche` (Anfang des Schlüssels, Weiterleitungen bis 3 Stufen), `volltext`, `suchbegriffe` | `schluessel.js` | Node |
| `eigene.js` | Mein Wiki: `speichere`, `haengeAn`, `loescheSeite`, `seiten`, `verweise` (`[[Titel|Anzeige]]`), `tags`, `rueckverweise`, `zitatBlock`, `exportJSON`, `wiederherstellen`, `exportDateien` | `schluessel.js`, `quelle.js`, `zip.js` | Node |
| `zip.js` | `crc32`, `zip` (ZIP ohne Kompression, nur für den Markdown-Export) | nichts | Node |
| `volltext.js` | `volltextQuelle(holen)` (`status()`, `artikel(titel)` vom eigenen Server, kurz gemerkt), `waehleAbschnitte(artikel, begriffe, {maxZeichen})` (Einleitung, passende Infobox-Zeilen, Abschnitte mit den meisten Treffern) | `schluessel.js` | Node |
| `frage.js` | `beantworte`, `baueBegriffeAnfrage`, `pruefeBegriffe`, `baueKontext`, `baueAntwortAnfrage`, `pruefeAntwort` (Modell liefert nur Suchbegriffe, Code sucht, Antwort nur aus nummerierten Auszügen, sonst `NOT_FOUND`; mit `artikel` ersetzt der Code die Einleitung durch passende Abschnitte des ganzen Artikels) | `suche.js`, `schluessel.js`, `volltext.js` | Node |

Importgraph: keine Kreise; Module anderer Werkzeuge werden nicht importiert (Inselregel). Oberfläche: `ui/main.js` (Einstieg, Reiter Stöbern, Fragen, Mein Wiki, Quellen) → `stoebern.js`, `fragen.js`, `wiki.js`, `quellen.js` → `state.js` (Zustand, Ereignisse), `base.js` (Brücke zu `Heinz`, `HeinzStore`, `HeinzProviders`, `HeinzMarkdown`), `i18n.js`. Eigene Daten: `heinz_wikiheinz_settings` (HeinzStore) und IndexedDB `heinz_wikiheinz` (nicht im Backup; Mein Wiki hat dafür Export JSON und Markdown-ZIP). Tests: `bash tests/run_all.sh wikiheinz` (Node-Tests über `tests/test_wikiheinz.py`, Seitentests mit simuliertem Ollama, Mini-ZIM für `skripte/zim_roh.py`, keine Anfragen nach außen).

**Server-Seite von WikiHeinz (Variante B, seit 26.11.2026):** `wikizim.py` (Projektstamm, nur Standardbibliothek, bei zstd-ZIM zusätzlich `zstandard`) liest die ZIM-Datei nur lesend (mmap): `Zim` (Kopf, Binärsuche nach Adresse, Weiterleitungen, Cluster unkomprimiert/xz/zstd, kleiner Cluster-Zwischenspeicher), `zerlege(titel, html)` und `artikel(zim, titel)` → `{titel, intro, abschnitte: [{h, text}], infobox: [[Name, Wert]], zeichen}`, `finde_zim`. `server.py` nutzt es lazy: `GET /api/wiki/status` und `GET /api/wiki/artikel?titel=…` (Titel höchstens 200 Zeichen, kein Pfad vom Client; Datei: `--zim`, `HEINZ_ZIM` oder die erste `*.zim` in `data/wiki/`); `/wikizim.py` wird nicht ausgeliefert. Tests: `tests/test_wikizim.py` (Zerlegen, Leser, Endpunkte mit Mini-ZIM aus `tests/zimbau.py`).


## Werkzeug AVprompt (`tools/avprompt/`, seit 01.12.2026)

Eigene Insel (Auftrag `docs/agent/AUFTRAG_AVprompt.md`, Bericht `docs/AVPROMPT_QUELLEN.md`). `mod/bauen.js` kennt die Oberfläche nicht, `ui/` importiert nur Dateien des eigenen Ordners. Daten in `data/` (Katalog, Quellen, Profile), geprüft von `pruefen.py`. Kein Netz, kein Sprachmodell. Speicher: HeinzStore `heinz_avprompt_zustand`, `_looks`, `_eigene`.

| Modul | Schnittstelle | Braucht | Tests |
|---|---|---|---|
| `mod/bauen.js` | `bauen(katalog, profil, zustand)` → `{prompt, einstellungen, hinweise, teile, woerter}`, `eintraegeFuer`, `profileFuer`, `vorbelegen` | nichts | Node (`tests/avprompt/bauen.test.mjs`) |
| `ui/` (`state`, `karten`, `vorschau`, `i18n`, `main`) | Seite, Karten, feste Vorschau | `mod/bauen.js`, `data/*.json`, HeinzStore | Playwright (`tests/test_avprompt_ui.py`) |
| `data/*.json` | Katalog, Quellen, Profile (EN/DE) | nichts | `tests/test_avprompt.py`, `pruefen.py` |

## Portierung (`tools/portierung/`, seit 01.12.2026, kein Werkzeug des Hubs)
Kein `tool.json`, erscheint nicht in `/api/tools` (Test). `paket.py <id>` erzeugt aus `tools/<id>/paket.json` ein statisches Paket. `paket.json` nennt Einstieg, Name, Farben, Datenbankname (nie `heinz`), `icons` und die benötigten `lib/`-Dateien; das Skript prüft die Liste gegen die tatsächlichen Importe.
| Baustein | Schnittstelle | Braucht | Tests |
|---|---|---|---|
| `paket.py` | `build(tool_id, out_base)` → Ergebnis mit Dateiliste, Fehler `PaketError`; Kommandozeile `paket.py <id> [--out paket]` | nur Standardbibliothek | `tests/test_portierung.py` |
| `HeinzStore.configure({ db })` in `lib/store.js` | optionaler Datenbankname vor dem ersten `open()` | nichts | `tests/test_store.py` |

- Flache Form (Phase 2, 01.12.2026): `paket.json` mit `"form": "flach"` macht aus `tools/<id>/` ein Paket in der Wurzel (byte-gleich, ohne `tool.json` und `paket.json`); nur für Werkzeuge, die schon eigenständige Apps sind und nichts aus `lib/` der Plattform brauchen (INCIheinz, Legacy-Seite, `tools/inciheinz/`).
- INCIheinz (Quelle ab 01.12.2026 in der Plattform, Strang INCIheinz): `tools/inciheinz/` ist die ausgelieferte App und zugleich die Modulquelle (ES-Module ab `js/main.js`, Handler als `data-click` mit Tabelle `ACTIONS`, kein `onclick`). Erzeugt werden nur `js/katalog-daten.js`, `js/sprache.js`, `js/symbole.js`, `katalog.json` und `sw.js` mit `tools/inciheinz/src/build.sh` (Quelle: `src/proto/`, Katalog `src/katalog_master.json`); alles andere in `js/` entsteht dabei ebenfalls aus `src/proto/` und darf nicht von Hand geaendert werden. Dokumente: `tools/inciheinz/src/*.md` (Entwicklungsverlauf, App-Landkarte) und `docs/inciheinz/` (Uebergabe, Ideen). Regression `tests/inciheinz/` (t83 bis t146, Aufruf ueber `tests/test_inciheinz.py`). Seit Entflechtung Stufe 2 (02.12.2026) sind die Module in `js/` Ergebnis von `src/proto/werkzeuge/umverteilen.js` (Konfiguration `src/module.json`); Zustand liegt in `Z` (`zustand.js`), Zyklen werden über `HK` (`haken.js`) gebrochen. Das Paket fuer `INCIheinz-app` darf `src/` nicht enthalten (Schritt 4, Strang Portierung).

- Flache Paketform: `paket.json` kann unter `ausschluss` Ordner oder Dateien nennen, die nicht ins Paket kommen (INCIheinz: `src`, die Quelle und die Werkzeuge der App).

## Modellkompass (Strang AIUIheinz-Modellkompass, 21.12.2026, nur simuliert getestet)
- `tools/modellkompass/logik.js` (rein, ohne DOM, Speicher und Netz; importiert `tools/models/blatt.js`), `kompass.js` (Seite, einziges Einstiegsmodul, liest `HeinzProviders`, schaltet weder Schlüssel noch „Online erlauben“), `daten.json` (Vermittler, Zwecke, geprüfte Liste, Erklärtexte, Request-JSON-Felder; jede Angabe mit Quelle und Stand), `kompass.css`, `index.html`. Speicher: `heinz_modellkompass_cache`, `heinz_modellkompass_meine`. Tests: `tests/modellkompass/`, `tests/test_modellkompass.py`.

## Werkzeug Rezeptblock (`tools/rezeptblock/`, seit 29.12.2026, nur simuliert getestet)

| Datei | Inhalt |
|---|---|
| `mod/lesen.js` | Prompts, Schema, Zeilen, Zutatenzerlegung, Zusammensetzen aus Zeilennummern, Ordnerpfad (rein, Node-Test) |
| `mod/suche.js` | Suche, Filter, Ordner umbenennen, Markdown (rein, Node-Test; nutzt `lib/hilfe/rank.js` und `lib/wissen/schluessel.js` nur lesend) |
| `mod/db.js` | IndexedDB `heinz_rezeptblock` (Notizen mit Fotos als Blob, ein Entwurf unter `_entwurf`) |
| `ui/main.js` | Seite; nutzt `lib/providers.js`, `lib/shared/bild.js` (`verkleinern`), `lib/shared/kosten.js` nur lesend |

## Werkzeug Buchfrage (`tools/buchfrage/`, seit 27.12.2026)

| Datei | Inhalt |
|---|---|
| `mod/rechnen.js` | Auswahl, Token, Kontextfenster, Nachrichten an das Modell (rein, Node-Test) |
| `mod/fundstellen.js` | Stücke, Wortsuche BM25 (rein, Node-Test) |
| `mod/beleg.js` | Zitate im Buch suchen, Status belegt/nicht belegt/nicht gefunden (rein, Node-Test) |
| `mod/db.js` | IndexedDB `buchfrage` (importierte Bücher als Text) |
| `mod/quelle.js` | Text aus Datei oder docHeinz (nur lesend; nutzt `docheinz/mod/db.js`, `buch.js`, `lib/embed/pdf.js`) |
| `ui/main.js` | Seite |

## Werkzeug Mischpult (`tools/mischpult/`, seit 30.12.2026, nur simuliert getestet)

| Datei | Inhalt |
|---|---|
| `mod/rezepte.js` | Fader, Ziele, Prompt-Bau, Sampling, Diff (rein, Node-testbar) |
| `ui/base.js` | Brücke zu `lib/` |
| `ui/i18n.js` | Texte EN und DE |
| `ui/state.js` | Regler, Voreinstellungen, Verlauf (`heinz_mischpult_*`) |
| `ui/main.js` | Seite: Fader, XY-Pad, Modellwahl, Stream, Diff, Export, Postfach |

## Werkzeug Tonband (`tools/tonband/`, seit 30.12.2026, nur simuliert getestet)

| Datei | Inhalt |
|---|---|
| `mod/destille.js` | Bereinigung, Abschnitte, Kernaussagen, Prompt, Postfach-Nutzlast (rein, Node-testbar) |
| `ui/base.js` | Brücke zu `lib/` |
| `ui/i18n.js` | Texte EN und DE |
| `ui/aufnahme.js` | MediaRecorder; letzte Aufnahme in IndexedDB `tonband_audio` (ohne Präfix `heinz`, damit nicht in der Sicherung) |
| `ui/main.js` | Seite; Entwurf `heinz_entwurf_tonband`, Modell- und Zielwahl `heinz_tonband_stand` |

## Werkzeug Satzkasten (`tools/satzkasten/`, seit 30.12.2026, nur simuliert getestet)

| Datei | Inhalt |
|---|---|
| `mod/satz.js` | Formate, Layout aus dem XY-Feld, Dithering (rein, Node-Test) |
| `mod/export.js` | SVG aus dem Layout, PDF um ein Rasterbild (rein, Node-Test) |
| `ui/base.js` | Brücke zu `lib/` |
| `ui/i18n.js` | Texte EN und DE |
| `ui/main.js` | Seite; Entwurf `heinz_entwurf_satzkasten`, Einstellungen `heinz_satzkasten_stand` |

## Werkzeug Feld-Logbuch (`tools/logbuch/`, seit 31.12.2026, nur simuliert getestet)

| Datei | Aufgabe |
|---|---|
| `mod/eintrag.js` | rein: Normalisierung, Filter, Markdown, EPUB 3, Postfach-Nutzlast, Modellauftrag |
| `mod/zip.js` | rein: ZIP ohne Kompression (für das EPUB) |
| `ui/base.js` | Brücke zu `lib/` (nur lesend) |
| `ui/db.js` | IndexedDB `heinz_logbuch` (Einträge, Fotos) und `logbuch_audio` (Ton, nicht in der Sicherung) |
| `ui/i18n.js`, `ui/main.js` | Texte; Seite, Entwurf `heinz_entwurf_logbuch`, Modellwahl `heinz_logbuch_stand` |
