# Auftrag: Tonband (`tools/tonband/`)

Datum: 30.12.2026 · Basis: `0a70968` · Strang: `AIUIheinz-Tonband`
Regel: **Offline-first & keine automatische Fremdschreibung** – Transkript/Entwurf lokal halten, `HeinzPostfach` erst nach explizitem Klick nutzen.

## 1. Ordner & Dateien

- `tools/tonband/tool.json` (`id: "tonband"`, `area: "tools"`, `status: "beta"`, `symbol: "i-mic"`)
- `tools/tonband/index.html` (lädt `/lib/core.css`, `/lib/core.js`, `tonband.css`, `<script type="module" src="ui/main.js">`)
- `tools/tonband/tonband.css` (Tokens aus `/lib/core.css`, OLED-Outline-Stil, 426 × 803 px ohne seitliches Scrollen)
- `tools/tonband/mod/destille.js` (rein, kein DOM, Node-testbar):
  - Bereinigt Rohtext/Transkript (Füllwörter/Zeilenumbrüche glätten, ohne Sinn zu verfälschen).
  - Extrahiert deterministisch Abschnitte/Kernaussagen und baut den Prompt für die optionale Modell-Nachbearbeitung.
  - Formatiert Nutzlasten für `HeinzPostfach` (`art: 'merke'` bzw. `'zitat'`, Grenzen aus `lib/shared/postfach.js` beachten).
- `tools/tonband/ui/i18n.js` (EN + DE)
- `tools/tonband/ui/main.js` (Einstieg, Aufnahme/Abbruch über `MediaRecorder` mit sauberem Fallback für Text-/Datei-Import, Entwurf über `heinz_entwurf_tonband`, Modell-/Konfigurationswahl inkl. `config:<id>`, Stream-Abbruch, Kopieren, Export `.md`, Zielwahl `wikiheinz` / `szenenwerkstatt` / `picco` für „Ins Postfach“)

## 2. Modell-, Speicher- & Datenschutzregeln

- Alle KI-Aufrufe nur über `HeinzProviders` (`runtime`, `prepare`, `chat`, `configRef`/`configChat`, `onlineAllowed`, `getKey`).
- Eigener `HeinzStore`-Schlüssel `heinz_tonband_*` (nicht still in Sicherungen/Fremd-Tools mischen).
- `HeinzPostfach.legen(...)`: erst bei Klick auf „Ins Postfach“, Zustand (`abgelegt`, `voll`, `zu-lang`, `ungueltig`) sichtbar melden.

## 3. Tests (`tests/test_tonband.py`)

- Node-Unit-Tests für `mod/destille.js` (Bereinigung, Kernaussagen, Postfach-Payload & Grenzen).
- Playwright (426 × 803 px, keine externen Requests):
  - Seite lädt (`data-tb="bereit"`), EN/DE-Umschaltung, kein seitliches Scrollen.
  - Text-/Datei-Import und Entwurf überleben `reload()`.
  - Gezielte Ablage ins Postfach erzeugt den erwarteten Eintrag ohne automatische Fremdschreibung.
