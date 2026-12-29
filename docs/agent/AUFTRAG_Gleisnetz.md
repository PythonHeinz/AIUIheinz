# Auftrag: Gleisnetz & offene Punkte Stück-Seite (Szenenwerkstatt)

Datum: 29.12.2026 · Basis: `f194b1d` · Strang: `AIUIheinz-Szenenwerkstatt`
Berührt **kein** Fundament (`lib/`, `index.html`, `server.py`, `tests/gruppen.json`, `docs/MODULE.md`-Graph).
Hinweis: Ergänzt `docs/agent/AUFTRAG_Szenenwerkstatt.md` (Entschieden Punkt 4) um die optionale Zusatzansicht **Gleisnetz**.

## 1. Verbindliche Beschlüsse (Entwickler, 29.12.2026)

1. **Zusätzliche Visualisierung auf `#stueck/<id>`:** Umschalter `.sz-seg` direkt unter `.sz-szenenkopf` (nur wenn `hier.length > 0`) zwischen `Liste` (Standard, bis am Gerät bestätigt) und `Gleisnetz`. Wahl wird **nur beim Umschalten** in `d.einstellungen.stueckAnsicht` (`'liste' | 'netz'`) gespeichert. **Nicht** als Vorgabe in `angleichen()` (`mod/daten.js`) ergänzen, sonst bricht `test_models_default_narrator_own_and_zdr_without_any_request_outside`.
2. **Direkter Sprung:** Tipp auf einen gespielten Knoten öffnet direkt `#dialog/<id>` (ist `s.beitraege.length === 0`, wie bisher `#szene/<id>`).
3. **Ungespielte Äste direkt anlegen:** Tipp auf einen gestrichelten Vorschlagsknoten (`folgen.vorschlaege[i]`) legt sofort die neue Fortsetzungsszene an (gleiche Logik wie `[data-weg-spielen]`) und öffnet `#szene/<neu.id>`.
4. **Neutraler Draht-Glow:** Der aktive Handlungsweg leuchtet **neutral in `var(--txt)`** (`#e8eaed` auf Dunkel, `#202124` auf Hell) – ausdrücklich **nicht** in `--mc` einer Figur und **nicht** in `--pri`, da Szenen mehrere Personen enthalten.
5. **Offene Punkte aus `docs/agent/STAND.md` mit erledigen:**
   - `fassungH` über der Szenenliste um `I / II` ergänzen und **nur bei Verzweigung** anzeigen.
   - An Gabelungen (`.sz-weiche`) in der Listenansicht **nur die inaktive(n) Alternative(n)** zeigen (`k.wege.filter((w) => !w.an)`). `.sz-einstiege` (`I` / `II`) bleibt unverändert.
   - **„Verwerfen & zurück“** für frisch angelegte, noch leere Fortsetzungsszenen.

## 2. Nicht Teil dieses Auftrags

- Kopfzeile / mitscrollende „Zurück“-Pille (`STAND.md`): Fundament, **nicht** ändern.
- Keine Änderungen an `lib/core.css`, `lib/core.js`, `lib/icons.svg`, `mod/daten.js`, `mod/prompt.js`, `ui/figuren.js` (Klick-Verteiler `klickAlle` fängt native `<button>`-Elemente automatisch über `Z.klick(b, o, e)` ab).
- Kein neuer Ordner `tests/szenenwerkstatt/` (würde `tests/gruppen.json` verlangen). Alle neuen Tests kommen direkt in `tests/test_szenenwerkstatt.py`.

## 3. Betroffene Dateien

| Datei | Änderung |
| --- | --- |
| `tools/szenenwerkstatt/mod/folgen.js` | Lokale Helfer `imStueck(d, stueckId)` und `fortsetzungen(hier, id)` exportieren (keine doppelte Baum-/Buchstabenlogik). |
| `tools/szenenwerkstatt/mod/gleisnetz.js` | **Neu**, rein (kein DOM, kein `window`, importiert nur `./folgen.js`): berechnet Knoten, Kanten, Koordinaten, SVG-Pfaddaten, `viewBox` und Verzweigungs-Flags. |
| `tools/szenenwerkstatt/ui/szenen.js` | Umschalter `.sz-seg` in `stueckSeite()`, Hybrid-Rendering des Gleisnetzes, `spieleWeg()` aus `[data-weg-spielen]` extrahieren, `frisch`-Merker + `#sz-verwerfen` in `vorbereiten()`/`klick()`, Guard in `verlassen()`, `fassungH`- und `.sz-weiche`-Korrektur. |
| `tools/szenenwerkstatt/ui/i18n.js` | Neue EN/DE-Schlüssel (Abschnitt 7). |
| `tools/szenenwerkstatt/ui/hilfe.js` | Kurzhinweis auf die Gleisnetz-Ansicht ergänzen. |
| `tools/szenenwerkstatt/szenenwerkstatt.css` | Stile `.sz-netz*` im bestehenden OLED-Outline-Stil mit `var(--edge)`/`var(--line)` (nicht `var(--ol)`, da im Hellmodus `transparent`) und neutralem Zwei-Schichten-Glow in `var(--txt)`. |
| `docs/benutzer/` (C41–C44) | Im selben Commit anpassen, Status auf `beta`. |
| `tests/test_szenenwerkstatt.py` | Zwei bestehende `.sz-weiche button.an`-Assertions anpassen; neue Unit- und Playwright-Tests ergänzen. |

## 4. Daten & Layout (`tools/szenenwerkstatt/mod/gleisnetz.js`)

Signatur: `export function baue(d, st, opt)` — nutzt `imStueck`, `fortsetzungen`, `fassung`, `nummern` aus `./folgen.js`.

- **Standardmaße (über `opt` überschreibbar, passend für 426 px Breite):**
  `w = 136`, `h = 56`, `gapX = 20`, `gapY = 36`, `pad = 16`.
- **Knotenarten:**
  - `art: 'szene'`: `{ art, id, eltern, zweig, kap, row, col, x, y, w, h, nr, titel, ort, beitraegeN, aktiv, luecke }`
    - `beitraegeN = s.beitraege.filter((b) => b.wer !== 'regie').length`
    - `luecke = beitraegeN && !s.folgen ? 'ohneErinnerung' : s.folgen && s.folgen.stand !== s.beitraege.length ? 'erinnerungAlt' : ''`
    - `aktiv = aktivIds.has(s.id)` (aus `fassung(d, st)`)
  - `art: 'offen'`: Für jede erreichbare Szene `s` mit `s.folgen && Array.isArray(s.folgen.vorschlaege)` und jeden Index `i`, für den kein Kind von `s` `zweig === i` trägt:
    - `{ art: 'offen', id: 'offen:' + s.id + ':' + i, vorId: s.id, zweig: i, b: 'AB'[i] || String(i + 1), row: s.row + 1, col, x, y, w, h, titel: v.titel || '', ort: v.ort || '', aktiv: false }`
- **Zyklusschutz:** `gesehen = new Set()` beim rekursiven Aufbau (analog `folgen.js`).
- **Spalten-Layout (deterministisch, überlappungsfrei):**
  - `row = kap - 1` (Anfänge `I`, `II`, … in Reihe `0`, Kinder jeweils eine Reihe darunter).
  - Blätter (inkl. `offen`-Knoten) belegen Breite `1`; Eltern sitzen mittig über `[ersteSpalteKind .. letzteSpalteKind]`; mehrere Anfänge stehen nebeneinander.
- **Kanten:** `{ von, nach, aktiv, offen, d }`
  - `d`: weiche kubische Bézier-Kurve von `(von.x + von.w / 2, von.y + von.h)` nach `(nach.x + nach.w / 2, nach.y)` mit senkrechten Kontrollpunkten auf halber `gapY`-Höhe.
  - `aktiv = true` nur wenn beide Endpunkte `art === 'szene'` und `aktiv` sind.
- **Rückgabewert:**
  `{ knoten, kanten, breite, hoehe, hatStartWeiche, hatListenWeiche, hatOffeneWege, hatVerzweigung }`
  - `hatStartWeiche`: `fortsetzungen(hier, '').liste.length > 1`
  - `hatListenWeiche`: mindestens ein Eintrag in `fassung(d, st)` erfüllt `k.vor && k.wege.length > 1`
  - `hatOffeneWege`: mindestens ein Knoten hat `art === 'offen'`
  - `hatVerzweigung = hatStartWeiche || hatListenWeiche || hatOffeneWege`

## 5. Oberfläche & Styling (`ui/szenen.js`, `szenenwerkstatt.css`)

- **Hybrid-Aufbau (kein Seiten-Überlauf auf 426 px):**
  - Äußerer Container `.sz-netz-wrap`: `overflow-x: auto; overflow-y: hidden; overscroll-behavior-x: contain; padding: 6px 0 10px; border: 1px solid var(--line); border-radius: 16px; background: var(--bg);`
  - Bühne `.sz-netz-buehne`: `position: relative; width: <breite>px; height: <hoehe>px; min-width: 100%; margin: 0 auto;`
  - Darunter `<svg class="sz-netz-svg" width="<breite>" height="<hoehe>" viewBox="0 0 <breite> <hoehe>" aria-hidden="true">` nur für die Drähte. Zeichenreihenfolge: erst inaktive, dann offene (gestrichelte), zuletzt aktive Kanten.
  - Darüber absolut positionierte `<button type="button" class="sz-netz-knoten ...">` je Knoten (`left/top/width/height`).
- **Draht-Optik (neutraler Glow, ohne `feGaussianBlur`):**
  - Inaktiv (gespielt): `stroke: var(--edge); stroke-width: 1.5; fill: none;`
  - Offen (ungespielt): `stroke: var(--sub); stroke-width: 1.5; stroke-dasharray: 5 4; stroke-opacity: 0.7; fill: none;`
  - Aktiv (Zwei-Schichten-Pfad in `var(--txt)`):
    - Unterpfad `.sz-netz-glow`: `stroke: var(--txt); stroke-width: 8; stroke-opacity: 0.24; stroke-linecap: round; fill: none;`
    - Oberpfad `.sz-netz-kern`: `stroke: var(--txt); stroke-width: 2.5; stroke-linecap: round; fill: none;`
    - Hellmodus (`:root[data-theme="lt"]` und `@media (prefers-color-scheme: light) { :root[data-theme="auto"] ... }`, wie im bestehenden `szenenwerkstatt.css`): `.sz-netz-glow` auf `stroke-opacity: 0.10;` abschwächen.
- **Knoten-Optik (`var(--edge)` statt `var(--ol)` für sichtbare Ränder im Hellmodus):**
  - Gespielt, inaktiv: `background: var(--bg); border: 1px solid var(--edge); color: var(--txt); border-radius: 12px;`
  - Gespielt, aktiv: `border: 1.5px solid var(--txt); box-shadow: 0 0 10px color-mix(in srgb, var(--txt) 22%, transparent);` (im Hellmodus `0.08`).
  - Offen (ungespielt): `background: var(--bg); border: 1px dashed var(--sub); color: var(--sub); border-radius: 12px;`
  - Inhalt Szene: Kurznummer `nr` + ein-/zweizeiliger Titel; bei `luecke` kleiner Punkt in `var(--orange)` + `aria-label`-Zusatz. Inhalt offen: `+ B` + Vorschlagstitel (Fallback `t('wegN', { n: b })`). Mindesthöhe ≥ 44 px (56 px Standard).
- **Klicks (`ui/szenen.js` `klick()`):**
  - `b.dataset.stueckansicht`: `await ui.schreiben((d) => { d.einstellungen.stueckAnsicht = b.dataset.stueckansicht === 'netz' ? 'netz' : 'liste'; }); ui.nachziehen();`
  - `b.dataset.netzSzene`: Szene holen, dann `location.hash = '#' + (s.beitraege.length ? 'dialog' : 'szene') + '/' + s.id`.
  - `b.dataset.netzNeu`: `const [vorId, idxStr] = b.dataset.netzNeu.split('|'); const i = Number(idxStr); if (vorId && Number.isInteger(i) && i >= 0) await spieleWeg(vorId, i, '#stueck/' + id);` (`i === 0` nicht als falsy verwerfen!)
- **Gemeinsame Funktion `spieleWeg(vorId, i, zurueckHash)`:**
  - Doppelklick-Schutz in `ui.schreiben((dd) => ...)`: existiert bereits eine Szene `k` mit `k.eltern === vorId && k.zweig === i`, kein Duplikat anlegen, sondern direkt deren ID öffnen (ohne `frisch` zu setzen).
  - Sonst neue Szene `neu` mit identischen Feldern wie bisher unter `[data-weg-spielen]` anlegen (falls `alt`, `alt.folgen` und `v = alt.folgen.vorschlaege[i]` existieren), `frisch = { id: neu.id, zurueck: zurueckHash, snap: ... }` merken und `location.hash = 'szene/' + neu.id` setzen.
  - `[data-weg-spielen]` ruft `spieleWeg(id, Number(b.dataset.wegSpielen), '#dialog/' + id)` auf.

## 6. Offene Punkte aus `STAND.md`

1. **`fassungH` über der Szenenliste:** Nur in der Listenansicht und nur wenn `netz.hatStartWeiche || netz.hatListenWeiche` wahr ist (`fassungHStart` bei nur Start-Weiche, `fassungH` bei nur Ast-Weiche, `fassungHBeide` bei beidem). Im Gleisnetz stattdessen kompakte Legende `netzLegende`.
2. **`.sz-weiche` in der Listenansicht:** In `kapitel()` nur `k.wege.filter((w) => !w.an)` rendern. Attribute `data-wahl`, `data-nach`, Klasse `offen`, `aria-label` unverändert lassen. Bestehende Tests anpassen:
   - `test_missing_memory_is_shown_and_fetched_on_tap_only`: `.sz-weiche button.an` count `0`, inaktive Alternative (`B`, `.offen`) sichtbar.
   - `test_end_of_scene_narrator_two_ways_and_memory_only_within_the_line`: `.sz-weiche button.an` count `0`, `.sz-weiche button.offen` beginnt mit `'A'`.
3. **„Verwerfen & zurück“ (`#sz-verwerfen`):**
   - **Guard in `verlassen()`:** Da `ui/figuren.js` `Z.verlassen()` bei jedem `hashchange` aufruft, darf `verlassen()` `frisch` **nicht** löschen, wenn `location.hash === '#szene/' + frisch.id` ist; sonst `frisch = null`.
   - Sichtbarkeit in `vorbereiten(d, s)`: `#sz-verwerfen` (`sz-leise` in `.sz-ende`) nur zeigen, wenn `frisch && frisch.id === s.id && s.eltern && s.beitraege.length === 0 && astVon(d, s).length === 1`.
   - Klick `#sz-verwerfen`: Wurden Szenenfelder (`titel`, `ort`, `zeit`, `lage`, `a`, `b`, `heute`, `laenge`, `fremd`, `gespraech`) gegenüber `frisch.snap` geändert, erst zweite Bestätigung via `ui.sicher(b, t('verwerfenSicher'))`. Danach in `ui.schreiben((dd) => ...)`: Szene `s.id` entfernen **und** falls `st && st.wahl && st.wahl[s.eltern] === s.id`, `delete st.wahl[s.eltern]`. Dann `const z = frisch.zurueck; frisch = null; location.hash = z;`.

## 7. i18n-Schlüssel (`tools/szenenwerkstatt/ui/i18n.js`)

| Schlüssel | EN | DE |
| --- | --- | --- |
| `ansichtLabel` | `Scene view` | `Szenenansicht` |
| `ansichtListe` | `List` | `Liste` |
| `ansichtNetz` | `Track map` | `Gleisnetz` |
| `netzLabel` | `Plot branches as a track map` | `Handlungsbaum als Gleisnetz` |
| `netzNeuLabel` | `Create branch {b}: {t}` | `Zweig {b} anlegen: {t}` |
| `netzLegende` | `Bright line: active way · dashed: not played yet (tap to create)` | `Helle Linie: aktiver Weg · gestrichelt: noch nicht gespielt (Antippen legt an)` |
| `fassungHStart` | `Active way – I / II switches the starting scene.` | `Aktiver Handlungsweg – I / II wechselt den Anfang.` |
| `fassungHBeide` | `Active way – I / II switches the start, A / B the branch.` | `Aktiver Handlungsweg – I / II wechselt den Anfang, A / B den Zweig.` |
| `verwerfenZurueck` | `Discard & go back` | `Verwerfen & zurück` |
| `verwerfenSicher` | `Tap again: discard changes` | `Nochmal tippen: Änderungen verwerfen` |

## 8. Tests (`tests/test_szenenwerkstatt.py`)

1. **Unit-Checks `mod/gleisnetz.js`:** leeres Stück, lineare Kette (`hatVerzweigung === false`), mehrere Anfänge (`I`/`II`), gemischte Gabelung (1 gespielt + 1 offen), 3 manuelle Fortsetzungen (`A`/`B`/`C`), Zyklusschutz ohne Endlosschleife, disjunkte Knoten-Rechtecke.
2. **Playwright (426 × 803 px):**
   - Standard `liste`, Umschalten auf `netz` überlebt `reload()`, schreibt `d.einstellungen.stueckAnsicht = 'netz'`.
   - `document.documentElement.scrollWidth <= 426` auch bei 3+ parallelen Ästen; Scrollen bleibt in `.sz-netz-wrap`.
   - Klick auf gespielten Knoten mit Beiträgen öffnet `#dialog/<id>`; Klick auf leeren Knoten öffnet `#szene/<id>`.
   - Klick auf ungespielten Knoten (`zweig = 0` und `zweig = 1`) legt genau eine Szene an und öffnet `#szene/<neu.id>`; Doppel-Auslösen legt kein Duplikat an.
   - `#sz-verwerfen` ist auf frischer Szene sichtbar, löscht sie inkl. `st.wahl`-Eintrag und kehrt zu `#stueck/<id>` (bzw. `#dialog/<vorId>`) zurück; bei geänderten Feldern greift zweite Bestätigung; bei fremd geöffneter Szene verborgen.
   - `fassungH` bei linearem Stück nicht im DOM, bei Start-Weiche mit `I / II`, bei Ast-Weiche mit `A / B`.
   - `.sz-weiche` zeigt nur inaktive Alternative(n) (zwei bestehende Assertions angepasst).
   - Aktiver Draht nutzt `var(--txt)` (kein `--mc`) in `data-theme="dk"` und `data-theme="lt"`.
   - `test_models_default_narrator_own_and_zdr_without_any_request_outside` bleibt unverändert grün.
