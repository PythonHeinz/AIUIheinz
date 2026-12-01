# MODULUMBAU – Plan Phase 3c/3d (Strang INCIheinz-Fundament)

Stand 01.12.2026, Entwurf, nichts gebaut. Grundlage: `FUNDAMENT_INVENTUR.md`, `KONZEPT_FUNDAMENT.md` (Beschlüsse 2, 3, 4, 5), Antwort des Root-Strangs AIUIheinz (INCIheinz wird Werkzeug der Plattform).

## Ausgangslage (gemessen)
- Quelle: 52 JS-Dateien + Vorlage `tpl5_pre6.html` (80 KB: HTML, CSS, Anfang des Skripts). Der Build verkettet sie und wendet danach **118 Textersetzungen** an (`patch7.py` 31, `p7b.py` 87), dazu Symbole (`patch6.py`), Übersetzungen EN/ES (`patch4.py`) und Einbetten von Katalog, Manifest, Service Worker (`build_netlify.py`).
- Die Dateien teilen einen gemeinsamen globalen Raum: 133 globale `let`/`var`, 18 mehrfach deklarierte Funktionen (die letzte gilt), 94 umhüllte Namen (`const o=f; f=function…`), 271 Inline-Handlernamen im HTML, 42 globale Namen, die Tests aufrufen.
- **Folge:** Ein ES-Modul kann keine Funktion eines anderen Moduls überschreiben. Ketten müssen vor der Modulgrenze aufgelöst sein. Und: Die Plattform AIUIheinz verbietet Inline-Handler in Werkzeugen (Test). **`data-click` ist darum vor dem Umzug Pflicht**, nicht „später“.

## Schritte (jeder einzeln baubar, ohne Verhaltensänderung, Golden-Vergleich der Regression nach jedem Schritt)
1. **3c-1 Quelle gleich Wahrheit.** Die 118 Ersetzungen werden in die Quelldateien eingearbeitet (Skript ordnet jede Ersetzung der Datei zu, die den alten Text genau einmal enthält; Rest von Hand). Prüfung: die erzeugte `index.html` ist **byte-gleich** zur heutigen (bis auf Zeitstempel). Danach ist `patch7`/`p7b` nur noch Verkettung.
2. **3c-2 Einzeldateien statt Bündel.** Die Dateien werden als klassische Skripte in fester Reihenfolge geladen (`<script src="js/…">`, gleicher globaler Raum, deshalb unverändertes Verhalten). Der Service Worker bekommt die Dateiliste und bindet den Cache an die Version (3d). Symbole und Übersetzungstabellen werden Dateien statt Einbettung. Prüfung: Regression grün, Offline-Start nach Erstinstallation.
3. **3c-3 Ketten auflösen** in Gruppen (zuerst die 18 Doppeldeklarationen: die überschriebenen Fassungen fallen weg; dann die 94 Umhüllungen: je Name eine endgültige Funktion). Jede Gruppe ein Commit mit Golden-Vergleich und Inventur (Ziel: Umhüllungen 156 → 0).
4. **3c-4 ES-Module je Fachbereich** (Katalog, Lager, Rezept, Rechner, KI, Druck, Übersetzung …) in der Reihenfolge des Abhängigkeitsgraphen; `window.X`-Brücke für Handler und Tests (Beschluss 3). Importgraph ohne Kreise (Test wie in AIUIheinz).
5. **3c-5 Inline-Handler → `data-click`** (271 Namen, 245 Stellen) mit einem Verteiler; Voraussetzung für die Plattform. Tests rufen weiter die Funktionen über die Brücke.
6. **3d (fertig 01.12.2026, siehe ENTWICKLUNGSVERLAUF) Katalog als Datei** (`katalog.json`, eine Quelle), Service Worker mit Version im Cachenamen (statt festem `inciheinz-v1.0`).

## Risiken
- Schritt 3 (Ketten) ist der heikelste: Reihenfolge der Umhüllungen bestimmt das Verhalten. Gegenmittel: je Name vorher/nachher durch Golden-Vergleich und gezielte Tests; kein Sammelschritt.
- Schritt 5 berührt alle Bildschirme. Gegenmittel: pro Datei, Regression nach jeder Datei.
- Übersetzung (`patch4`) ersetzt zur Laufzeit Text im DOM. Sie bleibt bis zur Termdatenbank (Beschluss 5), wird aber eine Datei.

## Aufwand und Sicht auf dem Handy
Schritte 1 und 2 ändern nichts am Aussehen. Sichtbar werden erst Änderungen, die ein Risiko tragen (Offline-Start mit vielen Dateien, Service-Worker-Wechsel): dafür später ein gemeinsamer Handytest zusammen mit dem Speicher-Schatten (Backup vorher).

## Bitte freigeben
Beginnen mit 3c-1 (Quelle gleich Wahrheit, ohne Verhaltensänderung)?
