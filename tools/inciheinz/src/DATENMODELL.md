# DATENMODELL – Ist-Zustand und relationale Sicht (Strang INCIheinz-Fundament, Phase 3b-1)

Quelle: Messung mit `src/proto/werkzeuge/datenmodell_messen.js` (Testbestand Heinz + Sonja: 197 Rohstoffe, 27 Rezepte, 202 Zutaten; Zustand ≈ 198 000 Zeichen, **ohne Fotos**) plus Lesen des Codes. Stand 2026-11-30. Es wird nichts geändert; dies ist die Grundlage für die Speicherschicht (3b-2).

## 1 Ist: ein einziges Objekt `S`
Gespeichert als ein Datensatz (IndexedDB `inciheinz-proto`, Store `kv`, Schlüssel `state`; Rückfall localStorage `inciheinz`), bei jedem `save()` komplett neu geschrieben. Backup = ganzes `S`. KI-Schlüssel liegen **nicht** in `S`.

Größenanteile: items 159 k, rez 34 k, alts 5 k, Rest < 1 k. Mit Fotos (Base64 in `S`) wächst `items` je Foto um ein Vielfaches; deshalb Medien auslagern.

## 2 Sammlungen und Felder
**items** (Rohstoff; Schlüssel `id`, zufällig, z. B. `hmzcdaa`)
- Stamm: `id, cid` (Verweis auf Katalog `K0071`, null/leer = eigen), `name, inci, ist, kat, kind` (`w` Gewicht / `v` Volumen), `hint, h` (Hash), `ean, form, dens, dmin, dmax, tb` (Textbaustein-Quelle, z. B. `sonja`), `eig, demo, neu, unk`
- Text: `beschr, notiz, quelle, verw`
- Bestand: `total` (**einzige Wahrheit der Gesamtmenge**), `min, mhd, ordered, chg` (Chargennr. als String), `vessels[]`
- Mehrfach: `bezug[]`, `alt[]` (Alternativen), `sn[]` (Snapshots/Texte je Sprache), `fc{beschr,form,dens}` (Quellenmarker je Feld)
- Medien: `foto` (Base64-JPEG 480×480, leer wenn keins), `gedr` (Datum Etikettendruck, kein Foto)

**vessels[]** (eingebettet in item): `id, typ (glas…), nr, cap, amount, ort` – `ort` ist ein **Name** (String) aus `S.orte`, kein Verweis.
**bezug[]** (Einkaufshistorie, eingebettet): `id, datum, kind, lief` (Name), `menge, nr, preis`.
**rez** (Rezept): `id, created, demo` + `vers[]` (Versionen, eingebettet): `n, date, note, st, from, diff[], d{}`; Inhalt in `d`: `name, zweck, grad, ph, zeit, ergibt, phasen[], mod[]` (+ `photo`, `lang`, `foto`-Flag laut js19/js36, im Testbestand leer).
- **phasen[]**: `id, name, typ (A/B/C…), z[]`
- **Zutat z**: `id, g` (Gramm), `item` (**Verweis auf items.id**), `cid` (Katalog-Verweis), `name` (**Kopie** des Namens)
- **mod[]** (Module/Schritte): `id, t (Typ, z. B. schritt), titel, text`
**chg** (Chargen, getrennt von `items.chg`): im Testbestand leer, 2 Einträge im Zustand.
**shop** (Einkaufsliste): `id, item (Verweis), lief (Name), menge`.
**lief** (Lieferanten): Objekt `{Name:{frei, versand}}` – **Name ist Schlüssel**, kein Id.
**alts** (Alternativen-Katalog): `{Schlüssel:{von, zu[], tb}}`; Schlüssel = Text.
**orte**: Liste von Namen (Strings). **catadd/catfix**: eigene Katalogergänzungen/-korrekturen. **tm**: Übersetzungsspeicher `{Originaltext:{src,de,en,es,st}}`. **inv**: gebuchte Rechnungen. **mut**: Muttersprache. **tags, kiRegeln, ausTol, watch/wmode, cols, ui, lang, expert, seeded, altSeeded, lastBackup, backupNag, migSteps, imp, lagerDec, rezStep, rzAbl, rzModOff**: Einstellungen/Anzeigezustand.

## 3 Verweise (relational betrachtet)
| Von | Auf | Art heute | Befund |
|---|---|---|---|
| Zutat.item | items.id | Id | 192 gültig, 0 kaputt, 10 leer (Zutat ohne Lagerbezug, z. B. Wasser) |
| Zutat.name | – | Kopie | 10 Fälle; Anzeigename sollte aus item/Katalog kommen |
| item.cid | Katalog.id | Id | 195 von 197 gesetzt |
| shop.item | items.id | Id | ok |
| vessel.ort | orte | **Name** | bei Umbenennen brüchig → Id |
| bezug.lief, shop.lief | lief | **Name** | bei Umbenennen brüchig → Id |
| alts.zu | Katalog/Name | Text | Textschlüssel |
Fazit: Kerne (item, rez, Zutat) sind schon Id-basiert; Orte und Lieferanten laufen über Namen.

## 4 Zielbild (nur Entwurf, noch nichts umgesetzt)
Eigene Speicher je Art: `items`, `vessels` (item_id), `bezug` (item_id), `rezepte`, `rezept_versionen` (rezept_id), `zutaten` (version_id, item_id), `chargen`, `einkauf`, `lieferanten` (id), `orte` (id), `alts`, `tm`, `einstellungen`, `medien` (id, art, bytes, breite, hoehe) mit Verweisen `item.foto_id`, `rezept.foto_id`.
Medien: Liste 480 px, Detail 1600 px, Original optional pro Foto (Entscheidung 7). Heutiges `item.foto` (480×480) und `d.photo` werden beim Umstieg ins Medien-Store verschoben.
Backup bleibt lesbar im alten Format (ganzes `S`); neues Format zusätzlich, alt → neu per Import, nicht still.

## 5 Offene Punkte für 3b-2
1. Orte/Lieferanten auf Ids umstellen (Schnitt in Daten, braucht deine Freigabe).
2. Zutat.name-Kopie behalten (Rezept bleibt lesbar, wenn Rohstoff gelöscht) oder streichen?
3. `items.chg` (String) vs. `chg` (Liste): Zusammenführung klären.
4. Reale Fotos im echten Bestand messen (Testbestand hat keine).
