# KERN_ANBINDUNG → Plattform-Anbindung (Strang INCIheinz-Fundament)

Stand 01.12.2026. Gegenstück zur Antwort des Root-Strangs AIUIheinz in `docs/agent/ANFRAGE_INCIheinz_Fundament.md` (Repo PythonHeinz/AIUIheinz, Abschnitt „Antworten“). **Entscheidung des Entwicklers:** kein eigener Kern, keine Untermodule; die Plattform AIUIheinz ist der Kern. INCIheinz wird ein Werkzeug der Plattform (`tools/inciheinz/`, eigene IndexedDB) und über einen Portierungsweg als eigenständige App ausgeliefert (gleiche Adresse `pythonheinz.github.io/INCIheinz-app/`, Repo INCIheinz-app bleibt Auslieferungsziel).

## Was sich für diesen Strang ändert
- Beschlüsse 6a, 6b, 6c entfallen, 9 und Phase 4 werden umgedeutet (`KONZEPT_FUNDAMENT.md`, Abschnitt 11).
- Arbeit bleibt zunächst wie geplant im Repo INCIheinz-app auf `fundament/module`: 3c Modulumbau, 3d Katalog als Datei und Service Worker. Der Umzug in die Plattform geschieht **erst nach grünem Abschluss von 3c/3d**, einmal, mit eigener Regression (t83 ff.) in `tests/` der Plattform.
- Speicherschicht (`src/lib/speicher.js`) und Medien (`src/lib/medien.js`) bleiben in der Insel. Medien wandern nur bei einem zweiten Bedarf nach `lib/shared/medien.js` (mit Speicher-Adapter).
- Meine KI-Aufrufe richte ich an der schmalen Schnittstelle aus (`src/KI_SCHNITTSTELLE.md`); `kiCall`/`kiRaw` bleiben bis dahin der Adapter.
- Der Umzug berührt die Plattform (Fundament, ein Strang zur Zeit): Strang `AIUIheinz-Portierung` legt der Root an, nach Bild Schritt 4 und nach einem Trockenlauf an einem kleinen Werkzeug.

## Offen für den Entwickler
- Das leere Repo `PythonHeinz/heinz-kern` löschen oder archivieren.
- Reihenfolge und Trockenlauf bestätigen (Root-Strang).
- Handytest: wie bisher nach der Veröffentlichung; der Hub-Zugang folgt erst mit der Portierung.
