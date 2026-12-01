# SPEICHERSCHICHT – Entwurf (Phase 3b-2, Strang INCIheinz-Fundament)

Status: Entwurf, nichts gebaut. Grundlage: DATENMODELL.md, Entscheidungen 7–9 aus KONZEPT_FUNDAMENT.md.
Freigabe von dir: Orte und Lieferanten bekommen Ids (Chat 2026-11-30).

## 1 Ziel
Statt einem Datensatz `S` (komplett neu geschrieben bei jedem `save()`) eine Schicht mit eigenen Speichern je Art und einem Medienspeicher. Das Verhalten der App bleibt gleich; Backend ist IndexedDB, austauschbar (SQLite später).

## 2 API (asynchron, ES-Modul `lib/speicher.js`)
- `oeffnen()` → Verbindung, führt Migration aus (siehe 5)
- `lesen(art, id)`, `alle(art, filter?)`, `schreiben(art, obj)`, `loeschen(art, id)`, `viele([{op,art,obj}])` (eine Transaktion)
- `einstellung(key[, wert])` für Kleinzeug (ui, lang, cols, …)
- Medien: `medienSpeichern(blob,{art,breite,hoehe,original?})` → id; `medienLesen(id, groesse)` mit `groesse` = `liste`(480) | `detail`(1600) | `original`; `medienLoeschen(id)`
- Export/Import: `exportAlt()` baut das heutige `S` (Rückwärts-Backup), `importAlt(S)` zerlegt es; `exportNeu()` / `importNeu()` für das neue Format.

## 3 Speicher (Object Stores)
`items`, `vessels` (Index item_id), `bezug` (item_id), `rezepte`, `versionen` (rezept_id), `zutaten` (version_id, item_id), `chargen`, `einkauf`, `lieferanten`, `orte`, `alts`, `tm`, `einstellungen`, `inv`, `medien` (Metadaten) und `medien_daten` (Blobs: id+groesse).
Ids bleiben die heutigen; neue Ids für Orte (`o_…`) und Lieferanten (`l_…`).

## 4 Verweise
- Zutat: `item_id` (Id) bleibt; `name` bleibt als **Kopie** (Rezept lesbar nach Löschen des Rohstoffs). Vorschlag, ist deine Entscheidung.
- `vessel.ort` → `ort_id`; `bezug.lief`, `shop.lief` → `lief_id`. Anzeigename wird per Id aufgelöst.
- `item.foto` / `d.photo` → `foto_id` auf `medien`.
- `items.chg` (String) und `chg` (Liste) bleiben vorerst getrennt; Zusammenführung ist ein eigener Schritt.

## 5 Migration (keine stille Änderung)
1. Beim ersten Start mit neuer Schicht: altes `S` **unverändert** in Store `alt_sicherung` kopieren (bleibt, bis du es löschst).
2. Zerlegen in neue Stores; Orte/Lieferanten aus Namen Ids erzeugen (gleiche Namen → gleiche Id).
3. Prüfung: Zählung je Art, Summe `total` je Rohstoff, alle Zutaten-Verweise gültig; bei Abweichung Abbruch, App läuft mit altem `S` weiter.
4. Fotos: Base64 → zwei Größen (480 aus dem vorhandenen; 1600 nur wenn Original größer vorlag, sonst gleich) → `medien`. Original kann nicht nachträglich entstehen.
5. Anzeige: Hinweis „Daten auf neues Format umgestellt“ mit Rückweg (Backup einspielen).

## 6 Tests
- Playwright mit echtem IndexedDB: Rundlauf `importAlt(S)` → `exportAlt()` ergibt identisches `S` (Testbestand Heinz/Sonja, Golden).
- Migration mit Bestand inkl. Fotos (synthetisch, 50 Fotos), Abbruchfall, Wiederholung (idempotent).
- Bestehende Regression t83–t136 unverändert grün (Brücke `window.S` bleibt in 3c, dort Zugriff über Adapter).

## 7 Reihenfolge
3b-2a Schicht + Tests **neben** der App (keine Verwendung) → 3b-2b Medienverwaltung → 3b-3 Anbindung: App liest/schreibt über Adapter, `S` bleibt als Arbeitskopie im Speicher → 3c Module.
Erst 3b-3 verändert das Verhalten auf dem Gerät und braucht deinen Test auf dem Handy (mit Backup vorher).

## 8 Offen
- Zutat.name-Kopie behalten? (Vorschlag: ja)
- Größenlimit/Speicherplatzanzeige für Medien (Anzeige in Einstellungen)?

## 9 Anbindung (Phase 3b-3) – Plan in drei kleinen Schritten
Ist: `save()` (chk.js/Grundgerüst) schreibt `S` per `put(S,'state')` in IndexedDB `inciheinz-proto`; `load()` liest es zurück. Fotos liegen als Base64 in `S`. Die App ist eine einzige HTML-Datei ohne Module; Bibliotheken kommen als Dateien dazu (`./lib/*.js`, per `import()` geladen, vom Service Worker mitgecacht).

**3b-3a Schattenmodus (kein Risiko für deine Daten):** `save()` schreibt weiter wie bisher. Zusätzlich wird nach 2 s Ruhe der ganze Zustand in die neue Schicht gespiegelt und mit `S` verglichen (Anzahl, Summe `total`, Zutaten-Verweise, Rundlauf). Fehler werden nur gezählt, nie angezeigt, nie wird das Alte verändert. In Mehr → Einstellungen eine Zeile „Neuer Speicher: ok / Abweichung (n) / aus“. Das Laden bleibt alt. Berührt: `save()`, Build (lib-Dateien in die Ausgabe kopieren, Service Worker-Liste), eine Zeile in den Einstellungen.
**3b-3b Umschalten:** `load()` liest aus dem neuen Speicher, wenn die letzte Spiegelung „ok“ war, sonst wie bisher. Der alte Datensatz wird weiter mitgeschrieben (zwei Wochen Rückweg), danach dein Entscheid.
**3b-3c Fotos raus aus S:** `foto`/`photo` werden zu `foto_id`, Anzeige holt das Bild asynchron (Liste 480, Detail 1600). Das berührt alle Stellen, die `i.foto` lesen, und gehört deshalb in 3c (Modulumbau).

Test pro Schritt: Regression + neuer Test; auf dem Handy: Backup erstellen, App öffnen, einige Rohstoffe/Rezepte ändern, in den Einstellungen Status prüfen.
