# Auftrag: XY-Pad (`lib/shared/xypad.js`)

Datum: 29.12.2026 · Basis: `3a7d8a8` · Strang: `AIUIheinz-Design` (Fundament)
Berührt Fundament: `lib/shared/xypad.js` (neu), `lib/core.css`, `tools/design/index.html`, `lib/dashboard/base.js` (+ `lib/dashboard/settings.js` / `caps.js`).
Berührt Werkzeuge: `tools/szenenwerkstatt/` (`ui/figuren.js`, `ui/i18n.js`), `tools/companion/` (`ui/admin.js`, `ui/i18n.js`).

## 1. Gemeinsamer Baustein (`lib/shared/xypad.js`)

Reines ES-Modul ohne Abhängigkeiten (Blatt: importiert nichts, kein `window.Heinz`, kein `document.getElementById`).
Regel für `test_shared_files_know_neither_the_dashboard_nor_the_chat`: bei `export`-Zeilen keine Anführungszeichen in derselben Zeile verwenden.

- **Schnittstelle:**
  `export function baueXYPad(opts)` → `{ el, get(), set(x, y), setLocked({ x, y }), destroy() }`
  - `opts`:
    - `x`: Anfangswert `0..1`
    - `y`: Anfangswert `0..1`
    - `snap`: `0` (stufenlos) oder Ganzzahl `> 1` (z. B. `5` für Stufen `1..5` → Werte `0, 0.25, 0.5, 0.75, 1`)
    - `labels`: `{ left, right, top, bottom }` (Texte in aktueller Sprache)
    - `ariaLabel`: String für Tastatur-/Screenreader-Steuerung
    - `onInput({ x, y })`: feuert während des Ziehens / Pfeiltasten (flüssige Live-Anzeige)
    - `onChange({ x, y })`: feuert beim Loslassen (`pointerup`/`pointercancel`) bzw. nach Tastatur-Schritt (Speichern!)
    - `onTick()`: optional für kurzes Haptik-Feedback beim Stufenwechsel im Snap-Modus
- **DOM & Klassen (in `lib/core.css`):**
  - `.xypad` (Container, `position: relative; width: 100%; max-width: 240px; aspect-ratio: 1 / 1; touch-action: none; user-select: none; border-radius: 16px; border: 1px solid var(--edge); background: var(--card); margin: 8px auto;`)
  - `.xypad-grid` (feines Kreuz / Fadenkreuz in `var(--line)`, bei `snap > 1` dezente Rasterpunkte)
  - `.xypad-lbl` (`.l`, `.r`, `.t`, `.b` in `.caps` / `var(--sub)`)
  - `.xypad-puck` (`22px` rund, `border: 2px solid var(--acc); background: var(--bg); box-shadow: 0 0 10px color-mix(in srgb, var(--acc) 45%, transparent);`, zentriert auf `(x, y)` – `y = 0` ist unten, `y = 1` ist oben!)
  - `.xypad.lock-x` / `.xypad.lock-y` (gesperrte Achse: Linie/Label gedimmt, Zeiger auf dieser Achse eingefroren)
- **Interaktion:**
  - `pointerdown` + `setPointerCapture` → `pointermove` → `pointerup`/`pointercancel` (funktioniert mit Daumen und Maus, kein Scrollen beim Ziehen wegen `touch-action: none`).
  - Tastatur: `tabindex="0"`, `role="group"`, Pfeiltasten bewegen `x`/`y` (`step = snap > 1 ? 1 / (snap - 1) : 0.05`).

## 2. Design-Katalog (`tools/design/index.html`)

- In `CATALOG` einen neuen Eintrag `id: 'xypad'` ergänzen mit `cls: ['xypad', 'xypad-grid', 'xypad-lbl', 'xypad-puck']`, `where: 'Dashboard, Szenenwerkstatt, Companion'`, EN/DE-Texten und Beispiel-Markup.
- Im Render-Block von `tools/design/index.html` eine kurze Live-Demo binden (nur über `import { baueXYPad } from '../../lib/shared/xypad.js'`).
- Alle in `cls` genannten Klassen müssen in `lib/core.css` existieren.

## 3. Integration in die drei Ziel-Tools

### A. Dashboard (`lib/dashboard/base.js`, `lib/dashboard/caps.js` oder `settings.js`)
- `baueXYPad` in `lib/dashboard/base.js` importieren und weiterreichen (Pflichtregel: nur `base.js` greift auf `lib/shared/` zu).
- Im Reiter **Ton** (`#pw-params`, über `.pw-sl`) ein kompaktes XY-Pad einhängen:
  - **X-Achse:** `Top-P` (`param-topp`, `0..1`)
  - **Y-Achse:** `Temperature` (`param-temp`, `0..max` aus `param-temp.max`, Standard `1` lokal / `2` Cloud)
- `snap: 0` (stufenlos).
- `onInput`: aktualisiert `param-topp` / `param-temp` und die `<output>`-Werte.
- `onChange`: ruft `onSlider()` auf (speichert, setzt `toneOn` bei Nativ, aktualisiert LEDs und `schedulePreload`).
- In `syncSliders()` / `renderCaps()`: Position des Pucks synchron halten und `setLocked({ x: !capSendable('top_p'), y: !capSendable('temperature') })` setzen (gesperrte Engine-Parameter werden am Pad automatisch eingefroren).

### B. Szenenwerkstatt (`tools/szenenwerkstatt/ui/figuren.js`, `ui/i18n.js`)
- Im Figurenblatt, Reiter **Regler** (`tRegler`), über den 7 Sliderkarten ein XY-Pad mit `snap: 5` (Stufen `1..5`):
  - **X-Achse:** `frech` (`sanft ↔ frech`, `regler`-Index suchen über `r.key === 'frech'`)
  - **Y-Achse:** `eigen` (`nachgiebig ↔ eigensinnig`, suchen über `r.key === 'eigen'`)
- `onInput`: aktualisiert die zwei `<input type="range">` und deren `<output>` live (ohne Speichern bei jedem Pixel).
- `onChange`: speichert beide Stufen über `schreiben((d) => ...)` und aktualisiert die angezeigte Stufensatz-Lesekarte.
- Bewegt der Nutzer einen der beiden Einzelregler manuell, wandert der Puck im Pad synchron mit.

### C. Companion (`tools/companion/ui/admin.js`, `ui/i18n.js`)
- Im Admin-Board, Reiter **Verhalten** (`tVerh`), im Block `wesen` über den einzelnen Sliderkarten dasselbe XY-Pad mit `snap: 5` (Stufen `1..5`):
  - **X-Achse:** `frech` (`r.key === 'frech'`)
  - **Y-Achse:** `eigen` (`r.key === 'eigen'`)
- `onInput`: aktualisiert die zwei Range-Inputs und `<output>` live im DOM.
- `onChange`: speichert beide Stufen in einem einzigen `M.aendern((d) => ...)`-Aufruf (analog `admin.js` Zeile 463), liest mit `M.neuLesen()` zurück und zieht beide betroffenen Sliderkarten (`.cp-lese` und `.cp-stufe`, analog Zeilen 471–475) nach.
- Bewegt der Nutzer einen der beiden Einzelregler manuell (in `speichern` Zeile 471), wandert der Puck synchron mit.

## 4. Tests

1. **Regeln:** `test_shared_files_know_neither_the_dashboard_nor_the_chat`, `test_module_pages_have_one_entry_module_and_every_file_declares_what_it_needs`, `test_the_module_graph_in_this_document_is_current`, `test_design_catalog_*` müssen grün sein.
2. **Neuer Test (z. B. `tests/test_xypad.py`, in `tests/gruppen.json` unter `kern` eintragen!):**
   - `baueXYPad` setzt `(x, y)` und snapt bei `snap: 5` exakt auf `0, 0.25, 0.5, 0.75, 1`.
   - `setLocked({ x: true })` friert X ein, Y bleibt beweglich.
   - Tastatur-Pfeiltasten ändern den Wert und feuern `onInput`/`onChange`.
   - Design-Katalog zeigt das XY-Pad ohne Fehler in Dunkel- und Hellmodus (426 × 803 px, kein seitliches Scrollen).
3. **Integrationstests:**
   - Dashboard: Ziehen auf dem Pad ändert `param-temp` und `param-topp`; `syncSliders` bewegt den Puck zurück.
   - Szenenwerkstatt: Ziehen ändert `frech` & `eigen` in `heinz_szenenwerkstatt` und überlebt `reload()`.
   - Companion: Ziehen ändert `frech` & `eigen` in `heinz_companion` und aktualisiert die Stufensatz-Anzeige.

## 5. Ablauf (Vorgabe des Entwicklers)

1. `git pull --rebase`, Pflichtdateien laut `UEBERGABE.md`; Sperre durch `AIUIheinz-Szenenwerkstatt` beachten (`ui/figuren.js`).
2. Auftrag ablegen, Zeile unter „Aktive Arbeit“, sofort pushen.
3. Baustein, Katalog, drei Integrationen; `python3 tests/modulegraph.py --write`.
4. Handbuch-Kapitel (Dashboard, Szenenwerkstatt, Companion; `beta`), `HANDYTEST.md`, `ENTWICKLUNGSVERLAUF.md`, `STAND.md` (Zeile raus, „Berührt Fundament“ ergänzen).
5. Pflichtlauf: `PYTHONDONTWRITEBYTECODE=1 bash tests/run_all.sh all` (auf 2 Kernen: `HEINZ_JOBS=3 ...`).
6. Commit als `PythonHeinz <PythonHeinz@users.noreply.github.com>` plus `Co-Authored-By: Claude ...`, Push nach `main`.
