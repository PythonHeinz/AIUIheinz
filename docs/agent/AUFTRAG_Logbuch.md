# AUFTRAG Logbuch (Strang AIUIheinz-Logbuch)

Angelegt 31.12.2026 im Root-Strang, Basis Commit `fe78f19`. Startsatz: „AIUIheinz-Logbuch: nach `docs/agent/AUFTRAG_Logbuch.md`.“ Lies zuerst `docs/agent/UEBERGABE.md`, `docs/agent/NEUES_WERKZEUG.md`, `TECHNIK.md`, `docs/DESIGN.md`, `lib/shared/postfach.js` und `lib/shared/entwurf.js`.

**Werkzeug:** **Feld-Logbuch** (`tools/logbuch/`), multimodales Offline-Instrument: Notiz, Kamera- und Bild-Import, Sprach- und Datei-Import, optionale Vision- oder KI-Analyse über `HeinzProviders`, Ablage ins Postfach für WikiHeinz, Export als EPUB und Markdown.
**Regel:** **Offline-first und keine automatische Fremdschreibung.** Einträge bleiben lokal; `HeinzPostfach` wird erst nach ausdrücklichem Klick benutzt. Andere Module (WikiHeinz, docHeinz, `lib/`) nur lesen; jede Änderung daran nur nach Rückfrage beim Entwickler.

## 1. Ordner und Dateien
- `tools/logbuch/tool.json` (`id: "logbuch"`, `area: "tools"`, `status: "beta"`, `symbol: "i-book"`; `i-book` ist in `lib/icons.svg` vorhanden)
- `tools/logbuch/index.html` (lädt `/lib/core.css`, `/lib/core.js`, `logbuch.css`, `<script type="module" src="ui/main.js">`)
- `tools/logbuch/logbuch.css` (Tokens aus `/lib/core.css`, OLED-Outline-Stil, 426 × 803 px ohne seitliches Scrollen)
- `tools/logbuch/mod/eintrag.js` (rein, kein DOM, mit Node testbar):
  - Normalisiert Feld-Einträge (Titel, Ort oder Kontext, Tags, Text, Bild-Metadaten, Zeitstempel).
  - Baut deterministisch Markdown- und EPUB-3-Inhalte (`mimetype`, `container.xml`, `content.opf`, `nav.xhtml`, Kapitel).
  - Formatiert Nutzlasten für `HeinzPostfach` (`art: 'merke' | 'zitat'`, Grenzen aus `lib/shared/postfach.js`).
- `tools/logbuch/ui/i18n.js` (EN und DE)
- `tools/logbuch/ui/main.js` (Einstieg; Entwurf über `HeinzEntwurf` mit Schlüssel `heinz_entwurf_logbuch`; Kamera- und Datei-Bildimport mit Vorschau und Verkleinerung; Audio- und Text-Import; optionale KI- oder Vision-Analyse über `HeinzProviders` mit Stream-Abbruch; Einträge speichern, filtern, löschen; Export `.md` und `.epub`; „Ins Postfach“ für `wikiheinz` mit ehrlichem Hinweis bei fehlendem Empfänger)

## 2. Modell-, Speicher- und Datenschutzregeln
- Alle KI- und Vision-Aufrufe nur über `HeinzProviders` (`runtime`, `prepare`, `chat`, `configRef`/`configChat`, `onlineAllowed`, `getKey`). Ohne Haken „Online erlauben“ keine Anfrage nach außen; vor Cloud-Aufrufen steht, was das Gerät verlässt (die Bilder), plus Kostenhinweis ohne harte Sperre. Modell ohne Bildverständnis (`NO_VISION`) sauber abfangen.
- Eigener `HeinzStore`-Schlüssel `heinz_logbuch_*` (nicht still in Sicherungen oder fremde Werkzeuge mischen).
- `HeinzPostfach.legen(...)` erst bei Klick auf „Ins Postfach“; Zustand (`abgelegt`, `voll`, `zu-lang`, `ungueltig`) sichtbar melden.
- **Ergänzung Root (Querprüfung):** Ins Postfach geht **nur Text** (Titel, Text, Tags, Herkunft), **nie das Foto**: ein Bild als Base64 sprengt die 20 000 Zeichen je Eintrag sofort (`zu-lang`). Fotos bleiben im Logbuch und im EPUB-Export.
- **Ergänzung Root:** Klären, ob WikiHeinz Postfach-Einträge von `logbuch` heute annimmt (Empfänger-Seite ist Sache von WikiHeinz und ein fremdes Modul): Wenn nicht, den Hinweis ehrlich zeigen und **nach Rückfrage** entscheiden, nicht selbst in WikiHeinz bauen.
- **Ergänzung Root:** Der Entwurf verfällt nach 12 Stunden (`ENTWURF_STUNDEN`); Fotos im Entwurf nur als verkleinerte Vorschau, die endgültige Ablage geschieht beim Speichern des Eintrags.

## 3. Registrierung (Stand nach `fe78f19`, inkl. `satzkasten`)
- `index.html`: Kachel `logbuch` in `AREAS` (`area: 'tools'`) nur nach den Regeln in `NEUES_WERKZEUG.md`.
- `tests/gruppen.json`: `test_logbuch` unter `werkzeuge.logbuch` (genau eine Gruppe, sonst schlägt `test_rules.py` an).
- `tests/test_server.py`: Werkzeuglisten-Test um `logbuch` ergänzen.
- `tests/test_pages.py`: `PAGES` und Hub-Werkzeugliste um `logbuch` ergänzen; Seitenzahl und Kachelverteilung auf den Hub-Seiten passend anheben.
- Handbuch-Kapitel in `docs/benutzer/` (Status `beta`), `docs/HANDYTEST.md`, `ENTWICKLUNGSVERLAUF.md`, `STAND.md`, bei neuen Fallstricken `TECHNIK.md`.

## 4. Tests (`tests/test_logbuch.py`)
- Node-Unit-Tests für `mod/eintrag.js`: Normalisierung, Markdown- und EPUB-Struktur, Postfach-Nutzlast und Grenzen.
- Playwright (426 × 803 px, keine externen Requests): Seite lädt (`data-lb="bereit"`), EN/DE-Umschaltung, kein seitliches Scrollen; Entwurf (`heinz_entwurf_logbuch`) überlebt `reload()`; Einträge anlegen und filtern; Export-Aktionen und Postfach-Ablage ohne automatische Fremdschreibung; Vision-Aufruf mit **simuliertem Server** und **erfundenen Bildern**.
- Tests nur mit erfundenen Inhalten, keine echten Fotos oder Aufnahmen ins Repo.

## Nicht in diesem Auftrag
Änderungen an WikiHeinz, docHeinz, `lib/providers.js` oder `lib/shared/postfach.js`; automatisches Schreiben in fremde Werkzeuge; Cloud-Sicherung der Einträge; Bilder im Postfach.

## Abschluss
`PYTHONDONTWRITEBYTECODE=1 bash tests/run_all.sh` und `... tests/run_all.sh tool logbuch` grün; `ENTWICKLUNGSVERLAUF.md`, `STAND.md` (Zeile unter „Aktive Arbeit“ entfernen), Handbuch und `HANDYTEST.md` ergänzen. Sag dem Entwickler, was am Handy zu prüfen ist und dass bis dahin alles nur simuliert getestet ist.
