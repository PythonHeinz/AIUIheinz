# Auftrag: Satzkasten (`tools/satzkasten/`)

Datum: 30.12.2026 · Basis: `0c298ab` · Strang: `AIUIheinz-Satzkasten`
Regel: **Offline-first & deterministisch** – Layout-, Raster- und Dithering-Berechnung laufen lokal ohne externe Frameworks.

## 1. Ordner & Dateien

- `tools/satzkasten/tool.json` (`id: "satzkasten"`, `area: "tools"`, `status: "beta"`, `symbol: "i-layers"`)
- `tools/satzkasten/index.html` (lädt `/lib/core.css`, `/lib/core.js`, `satzkasten.css`, `<script type="module" src="ui/main.js">`)
- `tools/satzkasten/satzkasten.css` (Tokens aus `/lib/core.css`, OLED-Outline-Stil, 426 × 803 px ohne seitliches Scrollen)
- `tools/satzkasten/mod/satz.js` (rein, kein DOM, Node-testbar):
  - Formate/Presets: `boox` (E-Ink-Seite), `cover` (Buchcover), `picco` (Karte/Label).
  - `berechneLayout({ preset, xy, titel, untertitel, text, spalten })`: leitet deterministisch Schriftgrößen, Zeilenabstand, Ränder, Spalten und Kontrast aus `xy` (`x`: ruhig ↔ dramatisch, `y`: klassisch ↔ modern) ab.
  - `ditherePixels(imageData, { modus })`: reines Pixel-Dithering (`none`, `gray4`, `bayer4`, `floyd`) für E-Ink-Ausgabe.
- `tools/satzkasten/ui/i18n.js` (EN + DE)
- `tools/satzkasten/ui/main.js` (Einstieg, Preset-Wahl, Eingabefelder, Entwurf über `HeinzEntwurf` mit Schlüssel `heinz_entwurf_satzkasten`, `baueXYPad()` mit `snap: 5` oder stufenlos, optionaler Bild-/Motiv-Import in `<canvas>` mit Dithering-Vorschau, Kopieren, Export PNG/SVG/PDF)

## 2. Speicher-, Datenschutz- & Architekturregeln

- Eigener `HeinzStore`-Schlüssel `heinz_satzkasten_*` (nicht still in Fremd-Tools mischen).
- Kein Netzaufruf nötig; falls später KI-Textvorschläge genutzt werden, nur über `HeinzProviders`.
- Keine Änderung an `lib/shared/xypad.js` oder `lib/shared/entwurf.js` (bei Bedarf als eigener Strang).

## 3. Tests (`tests/test_satzkasten.py`)

- Node-Unit-Tests für `mod/satz.js` (Preset-Maße, `xy`-Einfluss, `ditherePixels` ohne NaN/Überlauf).
- Playwright (426 × 803 px, keine externen Requests):
  - Seite lädt (`data-sk="bereit"`), EN/DE-Umschaltung, kein seitliches Scrollen.
  - Entwurf (`heinz_entwurf_satzkasten`) überlebt `reload()`.
  - Preset-Wechsel, XY-Pad-Bedienung und Dithering-Modus aktualisieren Vorschau und Export-Aktionen.
