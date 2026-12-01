# Auftrag an Strang INCIheinz: Entflechtung der Module (Folge des Umzugs)

Stand: 01.12.2026, Auftraggeber Entwickler: „Der Gewinn aus der Aktion soll sein, dass wir modular schlanker unterwegs sind.“ Voraussetzung: Umzug Schritt 1 bis 4 abgeschlossen, Paket ausgeliefert (siehe `AUFTRAG_INCIheinz_Umzug.md`).

## Ausgangslage (Zwischenstufe aus Umzug Schritt 1b)
- Alle Dateien in `tools/inciheinz/js/` sind Module, aber sie sprechen sich über den gemeinsamen Namensraum `NS` an (`NS.name`), und `main.js` macht jeden Namen als `window.<Name>` zugänglich. Funktionen und alle Variablen der obersten Ebene leben in `NS`.
- 50 von 54 Dateien liegen in einer einzigen Zyklengruppe; die 284 Umhüllungsketten (`NAME_L<n>`) sind benannte Funktionen, die sich über Schichten aufrufen. Rund 1,9 MB Skripte, 65 Dateien.
- Folge: Eine Datei zeigt nicht, was sie braucht; nichts lässt sich einzeln testen oder austauschen; neue Funktionen hängen am Namensraum.

## Ziel
Eine App, die die Regeln der Plattform erfüllt wie die anderen Werkzeuge (`docs/MODULE.md`, `tests/test_rules.py`): jede Datei nennt mit `import` genau, was sie braucht, der Importgraph hat keinen Zyklus, gemeinsamer Zustand liegt in einem Zustandsobjekt (kein `export let`), Rückrufe nach oben gehen über benannte Haken (Vorbild `lib/dashboard/hooks.js`). Messbar: Zyklengruppe aufgelöst, weniger und kleinere Dateien, `NS` und die `window`-Anbindung entfallen.

## Vorgehen (in kleinen Schritten, jeder für sich grün und ausgeliefert werden kann)
1. **Inventur:** Importgraph aus den Verweisen erzeugen (`werkzeuge/inventur.py` weiterverwenden), Schichten benennen (Daten und Speicher, Fachlogik, Ansichten, Menüs und Blätter, KI, Werkzeuge), Rückverweise nach oben als Liste. Ergebnis als Tabelle in `docs/inciheinz/` und Plan mit Reihenfolge, der Entwickler gibt ihn frei.
2. **Untere Schichten zuerst:** Daten, Speicher, Hilfsfunktionen, Rechnen und Einheiten, Katalog: echte Einzelimporte, ohne Rückverweise. Jede aufgelöste Schicht verlässt `NS`; Tests auf diese Schicht schreiben, die ohne Oberfläche laufen (Node).
3. **Zyklen brechen:** Verweise von unten nach oben werden zu Haken (`hooks.call` / `hooks.on`) oder zu Parametern; genau eine Umsetzung je Name, Anmeldung im Einstieg.
4. **Ansichten und Blätter:** je Bereich ein Modul mit Einstieg und Tabelle der Aktionen (`ACTIONS`) in der eigenen Datei; `data-click`-Namen bleiben stabil (Tests und Golden hängen daran).
5. **Umhüllungsketten:** je Name zusammenführen, wenn die Verkettung nachweislich nur durchreicht; Nachweis pro Gruppe mit `funktionsvergleich.js` und den Golden-Ausgaben, nie mehrere Gruppen ohne Nachweis auf einmal. Ketten, die Verhalten ändern (Rückgängig, Speichern), einzeln und mit eigenem Test.
6. **Aufräumen:** `NS`, `ns.js` und die `window`-Anbindung entfernen, sobald nichts mehr darauf zeigt; `test_rules` um die Regeln für `tools/inciheinz/js/` erweitern (kein `NS`, keine Zyklen, keine Zugriffe auf `window.*` ausser Bibliotheken über eine Basisdatei).

## Unverrückbar
- Verhalten gleich: Golden t83 bis t146 und `handlervergleich.js` ändern sich nicht, Abweichungen nur mit Begründung und Freigabe.
- Datenbank `inciheinz-v2`, Schlüsselpräfix, Sicherungsformat, Adresse und Service-Worker-Bereich bleiben. Ohne Verbindung läuft alles.
- Jede Stufe geht erst nach Handytest des Entwicklers (Hub, dann installierte App) als Paket auf `main` von INCIheinz-app; Auslieferung macht der Strang Portierung.
- Neue Funktionen während der Entflechtung entstehen sofort als saubere Module mit echten Importen, nicht am Namensraum.
- Fundament (`lib/`, Hub, `server.py`) bleibt unberührt; Zeile unter „Aktive Arbeit“ in `docs/agent/STAND.md`.

## Nebenbei
`setImp(0)` und `setImp(1)` (Einheitenwahl im Einstellungsblatt) rufen eine Funktion auf, die es nicht gibt (Befund aus dem Umzug). Beim Entflechten klären: entfernen oder die Funktion anlegen, mit Test.
