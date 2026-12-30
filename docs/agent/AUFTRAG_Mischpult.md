# Auftrag: Mischpult (`tools/mischpult/`)

Datum: 30.12.2026 · Basis: `8bb8cdd` · Strang: `AIUIheinz-Mischpult`
Regel: **Das Modell rechnet/mischt nicht selbst** – Fader-Gewichte, Ziel-Modus, Prompt-Bau, Diff-Zählung und Postfach-Ablage laufen deterministisch im Code.

## 1. Ordner & Dateien

- `tools/mischpult/tool.json` (`id: "mischpult"`, `area: "tools"`, `status: "beta"`, `symbol: "i-sliders"`)
- `tools/mischpult/index.html` (lädt `/lib/core.css`, `/lib/core.js`, `mischpult.css`, `<script type="module" src="ui/main.js">`)
- `tools/mischpult/mischpult.css` (Tokens aus `/lib/core.css`, 426 × 803 px ohne seitliches Scrollen)
- `tools/mischpult/mod/rezepte.js` (rein, kein DOM, Node-testbar):
  - Fader-Definitionen (0–4, Standard 0): `skeptiker` (Einwände/Risiken), `kuerzer` (straffen), `stilist` (Ton/Rhythmus), `fakten` (Belege/Trennung), `praezise` (klare Begriffe).
  - Ziel-Modi: `straffen`, `schaerfen`, `neutralisieren`, `laien`.
  - `bauePrompt({ text, ziel, fader, xy, lang })`: baut deterministisch System- und User-Nachricht aus Fader-Stufen + XY-Koordinaten (`x`: Fokus ↔ Streuung, `y`: sachlich ↔ pointiert).
  - `werteDiff(alt, neu)`: nutzt `HeinzDiff.vergleiche(alt, neu)` aus `../../../lib/diffwort.js` (inkl. Fallback `null` bei Überlänge).
- `tools/mischpult/ui/base.js` (Brücke zu `/lib/core.js`, `/lib/providers.js`, `/lib/store.js`, `/lib/diffwort.js`, `/lib/shared/xypad.js`, `/lib/shared/postfach.js`, `/lib/shared/entwurf.js`)
- `tools/mischpult/ui/i18n.js` (EN + DE)
- `tools/mischpult/ui/state.js` (lokaler Zustand, Entwurf über `heinz_entwurf_mischpult`, Historie/Presets über `heinz_mischpult_*` im `HeinzStore`)
- `tools/mischpult/ui/main.js` (Einstieg, Fader-Leiste, `baueXYPad()`, Modell-/Konfigurationswahl inkl. `config:<id>`, Stream-Antwort mit Abbruch, Diff-Ansicht, Kopieren, Export `.md`, optionales Senden ins Postfach)

## 2. Modell- & Datenschutzregeln

- Alle Aufrufe nur über `HeinzProviders` (`runtime`, `prepare`, `chat`, `configRef`/`configChat`, `onlineAllowed`, `getKey`).
- Lokale Engines (LiteRT-LM, Ollama) funktionieren ohne „Online erlauben“; Cloud nur mit „Online erlauben“ und Schlüssel.
- Bei Modellwahl `config:<id>` immer `P.isConfigRef` / `P.configLabel` / `P.configReady` prüfen.
- Postfach (`HeinzPostfach.legen`): erst nach Klick auf „Ins Postfach“ (`art: 'merke'`), nie automatisch.

## 3. Tests (`tests/test_mischpult.py`)

- Node-Unit-Tests für `mod/rezepte.js` (Fader-Reihenfolge, `xy`-Einfluss auf Prompt, `werteDiff` mit `HeinzDiff`).
- Playwright (426 × 803 px, keine externen Requests):
  - Seite lädt (`data-mp="bereit"`), EN/DE-Umschaltung, kein seitliches Scrollen.
  - Entwurf (`heinz_entwurf_mischpult`) überlebt `reload()`.
  - Fader + `baueXYPad()` synchronisieren sich gegenseitig; gesperrte Engine-Parameter frieren die passende Achse ein.
  - Simulierter Stream rendert Diff-Ansicht, Kopieren und Postfach-Ablage.
