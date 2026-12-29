# Auftrag Gleisnetz, Feinschliff: Zwei-Tipp-Weiche (Option B) und kompaktes Spur-Layout

Nachtrag zu `AUFTRAG_Gleisnetz.md` (Basis e9a2222, Beschlüsse des Entwicklers vom 29.12.2026). Strang AIUIheinz-Szenenwerkstatt. Kein Fundament.

## 1. Option B: Zwei-Tipp-Weiche (`ui/szenen.js`)
- Inaktiver gespielter Knoten: 1. Tipp öffnet nichts, sondern aktiviert den Weg bis dahin (`F.merkeWeg`, `st.wahl`), Stück-Seite neu zeichnen. Neu aktivierte Kanten bekommen einmalig die Klasse `.neu` (Keyframes ca. 320 ms, bei `prefers-reduced-motion` aus); die zuvor aktiven Kanten je Stück in einer Modulvariablen, beim Verlassen geleert. `scrollLeft` von `.sz-netz-wrap` vor `ui.nachziehen()` sichern und danach wiederherstellen.
- Aktiver gespielter Knoten: öffnet `#dialog/<id>` (leer: `#szene/<id>`).
- Gestrichelter Knoten: unverändert `spieleWeg()`.
- A11y: inaktiv `netzWegAktivieren {nr},{t}`, aktiv `aria-current="true"` und `netzOeffnen {nr},{t}`.

## 2. Spur-Layout (`mod/gleisnetz.js`), unabhängig von `st.wahl`
- `row = kap - 1`. Position darf nicht von `wahl`/`fassung()` abhängen (nur `aktiv` wechselt).
- Spalten mit Wiederverwendung (`belegt`: row → Set<col>). Pass 1 nur gespielte Szenen, DFS in Reihenfolge von `fortsetzungen`: erstes Kind `c = parent.col`, weitere kleinste freie `c >= parent.col`; Anfänge: I ab 0, II ab kleinster freier Spalte >= 1 in Reihe 0. Pass 2 offene Knoten: `row = s.row + 1`, kleinste freie `c >= s.col`.
- Zyklusschutz bleibt. Zeichenreihenfolge der Drähte: inaktiv, offen, aktiv. Linien dürfen nicht durch Kästchen laufen.
- Maße: `w=162, gapX=20, pad=12`; gespielt `h=52`, offen `h=44` (vertikal mittig in der Reihe), `gapY=28`. Zwei Spalten = 368 px. Ab 3 Spalten scrollt nur `.sz-netz-wrap`.

## 3. Texte
`netzLegende` neu (EN: Bright line: active way · 1st tap: select way, 2nd tap: open · dashed: create branch; DE: Helle Linie: aktiver Weg · 1. Tipp: Weg wählen, 2. Tipp: öffnen · gestrichelt: Zweig anlegen); neue Schlüssel `netzWegAktivieren` (Select branch {nr}: {t} / Weg {nr} wählen: {t}) und `netzOeffnen` (Open {nr}: {t} / {nr} öffnen: {t}).

## 4. Tests
Unit: Hauptkette 1 → 2A → 3A → 4A mit je einem offenen Ast = 2 Spalten, Breite <= 390; gleiche Struktur mit anderem `wahl` = identische Koordinaten; Nebenast 2B → 3B plus offener Ast von 2A überlappen nicht; Zyklus. Playwright 426×803: 1. Tipp inaktiv bleibt auf `#stueck/<id>`, `wahl` und Pfadleiste aktualisiert, Position und `scrollLeft` stabil; 2. Tipp öffnet; aktiver Knoten öffnet sofort; 4 Szenen + 3 offene Äste ohne horizontalen Überlauf. Bestehende Tests auf Zwei-Tipp anpassen.

## 5. Doku
C43 (beta), `ui/hilfe.js`, `HANDYTEST.md` SW12, ENTWICKLUNGSVERLAUF, STAND (Zeile entfernen).
