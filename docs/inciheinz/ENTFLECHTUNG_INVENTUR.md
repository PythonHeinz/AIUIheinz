# INCIheinz Entflechtung: Inventur und Plan (Schritt 1, 02.12.2026)

Auftrag: `docs/agent/AUFTRAG_INCIheinz_Entflechtung.md`. Messwerkzeuge (nur lesen): `tools/inciheinz/src/proto/werkzeuge/importgraph.py` (Dateiebene, Textsuche) und `namensgraph.js` (Namensebene, mit acorn: `NODE_PATH=<ordner mit acorn> node namensgraph.js --json datei`).

## Messwerte
| Messgröße | Wert |
|---|---|
| Dateien (Quelle `src/proto`) | 60 (53 aus `js_reihenfolge.txt` plus Kern, Aktionen, QR, Testdaten) |
| Namen im Namensraum `NS` (Funktionen, Werte, Zustand) | 1419 |
| Kanten Datei → Datei | 747 |
| Zyklengruppen auf Dateiebene | 1 mit **54 Dateien** (nur `aktionen.js`, `qr.js`, `kern-d.js` und die drei Testdaten-Dateien stehen außerhalb) |
| Kanten Name → Name | 6459 |
| Zyklen auf Namensebene | 1 echter (siehe unten), sonst keine; 2886 von 2934 Knoten ohne Zyklus; längste Aufrufkette 32 Stufen |
| Umhüllungsketten `NAME_L<n>` | 307 Namen auf 115 Basisnamen |
| Namen ohne Aufrufer (Einstiege, meist Aktionen) | 332 |
| meistgenutzte Namen | `S` (219 Dateien-Verwendungen), `esc` 174, `openSheet` 113, `save` 102, `$` 92, `toast` 91, `closeSheet` 74, `ic` 73, `RE` 70, `R` 65 |

## Hauptbefund
Die 54-Dateien-Gruppe entsteht nicht aus echten Abhängigkeitsschleifen der Fachlogik, sondern daraus, dass die Dateien **nach Versionsständen** (v0.8, v0.9, v1.1 …) und nicht nach Schichten geschnitten sind: Eine Datei enthält Namen aus mehreren Schichten, und jede spätere Datei umhüllt Namen früherer. Auf Namensebene ist der Graph fast azyklisch. Deshalb ist die Entflechtung durch **Umverteilen der Namen auf neue, nach Schichten geschnittene Module** machbar, nicht durch Umschreiben der Logik.

Echte Zyklen auf Namensebene (nach Abzug von Scheinzyklen, die nur durch gemeinsame `NS.a=…,NS.b=…`-Anweisungen entstehen, z. B. `KI_MODEL`/`KI_CFG`):
1. **Navigationskern** (25 Namen): `draw` ↔ `tab` ↔ `rzView`/`rzChg`/`rzVerl`/`rzMisch` ↔ `cancelEdit`/`guard22` (Ketten `draw_L1…L6`, `tab_L1…L3`, `rzView_L1…L4`). Hier braucht es Haken (`hooks.on('draw', …)`): die Seitenansichten melden sich an, der Navigationskern ruft nur den Haken.
2. **Fenster** (6 Namen): `openSheet`/`closeSheet` (Ketten `openSheet_L1,_L2`, `closeSheet_L3`).
3. **Rezept-Editor** (3 Namen): `rzEd` ↔ `rzPhModsDo` (js19, js52).
4. Kleine Scheinzyklen (`sp56Run`/`sp56Plan`, `xv`/`xg`, `KI_*`, `CH_*`, `KR_*`): lösen sich beim Aufteilen von selbst.

Beschränkung der Messung: Textsuche und Syntaxbaum sehen nur direkte Verwendungen. Aufrufe über `data-click` laufen über `ACTIONS` (Einstiege, bleiben oben). Aufrufe über `window.<Name>` aus Tests laufen weiter über die Fassade in `main.js` (wird ganz am Ende abgebaut, siehe Schritt 6).

## Vorschlag für die Schichten (Reihenfolge von unten)
| Schicht | Inhalt (heutige Herkunft) | Regel |
|---|---|---|
| 0 Basis | Zustand `S`, Speicher, Hilfen (`esc`, `$`, `FOLD`, `nf`), Symbole, Sprache, Katalogdaten (`kern-a/b/c`, `kern-q` Speicherteil, `symbole.js`, `sprache.js`, `katalog-daten.js`) | importiert nichts aus höheren Schichten |
| 1 Fachlogik | Einheiten, Dichte, Mengenmodell (`i.total`), Rechner, Mischbarkeit, Einsatzkonzentration, Auffälligkeiten ohne KI, Katalogzuordnung (js14, js21, js27–29, js35, Teile js18) | keine Oberfläche |
| 2 Oberflächenbausteine | `toast`, `openSheet`/`closeSheet`, Kopfzeile, Rückweg, Tastatur und Gesten (js15, js16, js23, js25, `kern-q`) | nur Haken nach oben |
| 3 Ansichten | Lager (Liste, Artikel, Statistik, Einkauf), Rezeptbuch (Liste, Rezept, Editor, Chargen, Werkbank) | rufen Schicht 0 bis 2 |
| 4 Menüs und Blätter | Mehr-Menüs, Einstellungen, Etiketten, Druck, PDF (js24, js30, js44, js51, Teile js7) | |
| 5 Import und Export | Sicherung, CSV/XLSX, OCR, Teilen, Wiederherstellen (js7–js13, js22) | |
| 6 KI | Dienstschicht und Funktionen A bis D, Wissensbasis, Übersetzung (js33–js45) | optional, nach Schalter |
| 7 Einstieg | `main.js`, `ACTIONS`-Tabellen je Bereich, Anmeldung der Haken, Testdaten (nur Expertenmodus) | importiert alles |

Die genaue Zuordnung je Name erzeugt ein Werkzeug (Schritt 2), nicht von Hand; Tiefen und Verwendungen liegen in der JSON-Ausgabe von `namensgraph.js`.

## Plan (jede Stufe grün und für sich lieferbar)
1. **Inventur und Plan** (dieses Dokument). Freigabe durch den Entwickler.
2. **Werkzeug zum Umverteilen** (`src/proto/werkzeuge/`): liest eine Zuordnungsdatei `module.json` (Name → Modul), erzeugt aus den Quelldateien neue Module mit echten `import {…} from './x.js'` und `export`; ersetzt `NS.x` durch den Namen; Zustand (95 oberste `let`/`var`) wandert in ein Zustandsobjekt `Z` der Basis, kein `export let`. Nachweis je Lauf: Build, `funktionsvergleich.js`, `ansichtsvergleich.js`, `handlervergleich.js`, Regression t83 bis t146 (Golden unverändert).
3. **Schicht 0 und 1** zuerst umstellen (Blätter des Graphen: 315 Namen ohne Abhängigkeit, 172 mit Tiefe 1), dazu Node-Tests ohne Oberfläche. Der Rest bleibt bis dahin über `NS` erreichbar (Brücke), damit jede Stufe lauffähig ist.
4. **Zyklen brechen**: Navigationskern und Fenster über Haken (`hooks.on`/`hooks.call`, Vorbild `lib/dashboard/hooks.js`); Anmeldung im Einstieg.
5. **Schichten 2 bis 6** der Reihe nach; je Bereich `ACTIONS` in der eigenen Datei (Namen unverändert).
6. **Ketten** (307 Namen, 115 Basisnamen) je Gruppe zusammenführen, nur wo sie nachweislich durchreichen; Ketten mit Wirkung (Rückgängig, Speichern) einzeln mit Test. **Aufräumen**: `NS`, `ns.js`, Fassade entfernen, `test_rules` um Regeln für `tools/inciheinz/js/` erweitern (kein `NS`, kein Zyklus). Dabei `setImp(0/1)` klären.

Liefern: erst nach Handytest des Entwicklers (Hub, dann installierte App) als Paket durch den Strang Portierung. Dazwischen bleibt `main` der INCIheinz-App unverändert. Schätzung: Stufe 2 ist der Kern der Arbeit; danach folgen die Schichten in mehreren kleinen Läufen.

## Offene Entscheidungen für den Entwickler
- Reihenfolge Entflechtung gegen 3b–3c (Fotos, neuer Speicher als Lesequelle): Vorschlag erst Entflechtung der Schichten 0 und 1, weil 3b–3c an Schicht 0 hängt.
- Während der Entflechtung entstehende neue Funktionen kommen sofort als saubere Module mit echten Importen.

## Stand 02.12.2026, Stufe 2 umgesetzt (Branch `entflechtung/stufe2`)
`umverteilen.js` und `src/module.json` sind da; die App besteht aus 15 Modulen mit echten Importen und ohne Zyklus. Beschluss zur Aufteilung: erst die mechanische Umverteilung nach Gruppen (Sinkverfahren: ein Name wandert in die niedrigste Gruppe seiner Nutzer), danach schrittweise feinere Module. Reihenfolge der Gruppen (unten zuerst): `katalog`, `sprache`, `symbole`, `basis`, `fach`, `io`, `test`, `rez`, `ui`, `lager`, `ki`, `kern`. 573 Namen wandern dabei aus ihrer alten Datei nach unten. Messwerte vorher/nachher stehen in `ENTWICKLUNGSVERLAUF.md`. Offen: Ketten (Schritt 6), `NS` in der Quelle abbauen (die Quelle `src/proto/` nutzt den Namensraum weiter als Zwischenform), Aufteilung der großen Module (`basis`, `io`, `rez`).

