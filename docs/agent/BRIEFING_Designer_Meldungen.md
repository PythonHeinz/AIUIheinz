# Briefing für den Designer: Glocke und Meldungsverlauf (Strang AIUIheinz-Meldungen)

**Startsatz für den Designer-Strang:** „AIUIheinz-Design: nach `docs/agent/BRIEFING_Designer_Meldungen.md`, Abschnitt Deine Aufgabe.“

## Deine Aufgabe (der Reihe nach)
1. **Ansehen.** Repo `PythonHeinz/AIUIheinz` klonen oder `git pull`, `bash start.sh`, dann `http://localhost:3000/tools/design/meldungen-vorschau.html` am Handy oder im Browser öffnen. Links Knöpfe drücken (alle sechs), die Glocke antippen, Hell/Dunkel, EN/DE und „Bewegung reduzieren“ umschalten.
2. **Entscheiden.** Die sechs Fragen unten beantworten, jede mit ja/nein oder einem Maß. Wo Root's Vorschlag passt, genügt „so lassen“.
3. **Bauen.** Die Optik in `lib/core.css` bauen (Klassen `.bell` mit `.info .warn .fehler .leer .blinkt`, Zeile und Blatt des Verlaufs). Dazu das Symbol `i-bell` in `lib/icons.svg` und ein Eintrag im Katalog `tools/design/index.html` (EN und DE). Vorher Zeile unter „Aktive Arbeit“ in `docs/agent/STAND.md` eintragen und pushen. Die Vorschau bleibt als Beispiel und nutzt danach die Klassen aus `core.css`.
4. **Nicht bauen.** Die Funktion (Glocke in Kopfzeile von Dashboard und Heinz Chat, Anbindung der Meldungen) macht Root im Strang AIUIheinz-Meldungen. Nicht anfassen: `lib/shared/meldungen.js`, `lib/data/meldungen.json`, Dashboard, Heinz Chat.
5. **Zurückmelden.** Im Strang kurz sagen, was geändert ist, und mit `bash tests/run_all.sh design` prüfen. Danach sagt der Entwickler im Strang AIUIheinz-Meldungen „Design fertig“; dort beginnt Schritt 2.

Wenn dir etwas fehlt: Entwickler fragen, nicht raten.

Stand 30.11.2026. Auftrag und Beschlüsse: `docs/agent/AUFTRAG_Meldungen.md`. Die Tabelle der 22 Anzeigen steht als Daten in `lib/data/meldungen.json`. Designregeln: `docs/DESIGN.md`, Bausteine `lib/core.css`, Katalog `tools/design/index.html`.

## Worum es geht
Oben im Dashboard, im Heinz Chat und in den Werkzeugen stehen viele Hinweisbänder. Sie sind nützlich, nehmen aber dem Chat Platz. Künftig meldet sich fast alles über **eine Glocke** in der Kopfzeile. Ein Tipp öffnet einen kurzen **Verlauf**. Als Band bleiben nur Fragen mit Knopf („Das Bild verlässt das Gerät“, „Online für diese Sitzung?“) und der Fehler „Engine nicht erreichbar“.

## Vorschau zum Ansehen
`tools/design/meldungen-vorschau.html` (am Handy `http://localhost:3000/tools/design/meldungen-vorschau.html`, nicht im Hub). Das Verhalten dort ist die echte Meldungszentrale (`lib/shared/meldungen.js`), nur das Aussehen ist ein Entwurf von Root. Links Knöpfe zum Auslösen der Meldungen, Hell/Dunkel, EN/DE und „Bewegung reduzieren“. Rechts der Telefonrahmen 426 × 803 px.

## Vorgabe des Entwicklers (30.11.2026, mit Markierung im Screenshot)
- **Platz:** als **Pille unter dem Statusring-Logo**, links neben der Statuszeile. Horizontal mittig zum Logo darüber, vertikal mittig zur Statuszeile daneben. Das ist die freie Fläche unter dem Logo. Im Heinz Chat entsprechend neben dem Statusring.
- **Inhalt der Pille:** Glocke und Zähler der ungelesenen Meldungen (Beispiel: orange Pille mit „11“).
- **Blinken:** Die Glocke blinkt, wenn neue Mitteilungen da sind. Eine **orange blinkende** Glocke zeigt, dass der Speicher voll oder nicht verfügbar ist; sie blinkt, bis das Problem behoben oder ausdrücklich bestätigt ist.
- **Verlauf:** Tipp auf die Glocke öffnet ein kleines Blatt mit den **letzten drei**, „Mehr“ zeigt **höchstens zehn** mit Uhrzeit (damit ein Screenshot zeigt, wann etwas passierte). Der Verlauf bleibt nach dem Neuladen **nicht** erhalten.
- Wenige Meldungen, Texte kurz, nichts melden, was der Nutzer selbst ausgelöst hat und sieht.

## Verhalten (gilt, so ist es gebaut und getestet)
| Art | Farbe | Glocke | Im Verlauf |
|---|---|---|---|
| Info | blau (`--blue`) | blinkt einige Sekunden (4 s), beruhigt sich; zählt, bis gelesen | läuft nach einigen Minuten (5 min) ab; Lesen entfernt sie beim Schließen des Blatts. Ausnahme „Entwurf wiederhergestellt“: bleibt mit Knopf „Verwerfen“, bis erledigt |
| Warnung | orange (`--orange`) | blinkt, bis gelesen | bleibt nach dem Lesen nur, wenn sie „bleibt“ trägt |
| Speicher (Warnung, bleibt) | orange | blinkt, **bis behoben oder bestätigt** (Lesen genügt nicht); zählt weiter | Knopf „Bestätigen“ im Verlauf |
| Fehler | rot (`--red`) | blinkt, bis erledigt; lässt sich nicht bestätigen | bleibt, bis behoben |
| keine Meldung | grau | ruhig, ohne Zahl | „Keine Meldungen.“ |

Die Pille zeigt immer die höchste Schwere (Fehler vor Warnung vor Info). Zähler = ungelesene Meldungen plus offene Speicherwarnung oder Fehler.

## Was ich vom Designer brauche (Entscheidungen, Root hat Vorschläge eingebaut)
1. **Form und Größe der Pille.** Vorschlag: 52 × 28 px (Breite = Logo), Rundung 99 px, Rand und Füllung wie die Nachbarpillen (`--ol`, Farbe der Schwere zu etwa 14 bis 18 % in die Füllung). Soll sie die Höhe der Nachbarpille übernehmen (40 px, passt nicht unter das Logo) oder niedrig bleiben?
2. **Symbol Glocke.** Fehlt in `lib/icons.svg`; die Vorschau hat ein Entwurfs-Symbol (24 × 24, Linie 1,8, runde Enden). Bitte ein eigenes `i-bell` liefern. Ist der Zähler neben dem Symbol lesbar genug bei „11“ und „99+“?
3. **Blinken.** Vorschlag: der Hof (4 px, gleiche Farbe, kein Blur) pulsiert, die Glocke schwingt leicht. Bitte prüfen, ob es neben dem Equalizer der Statuszeile zu unruhig wird. Für `prefers-reduced-motion` gilt: kein Blinken, stattdessen ein ruhiger Punkt oben rechts an der Pille.
4. **Blatt.** Vorschlag: Bottom-Sheet wie `.sheet` (26 px Rundung oben), Zeile = Farbpunkt, Text, Uhrzeit rechts in `--mono`, darunter Knöpfe (`.pill`, 30 px). Passt das zu den Zeilen und Bändern im Katalog? Zeilen dürfen die Klasse `.notice` nicht doppeln; ich schlage vor, `.notice` wiederzuverwenden, falls die Optik stimmt.
5. **Hell und Dunkel**, EN und DE (Texte unterschiedlich lang), Pixel 9 Pro 426 × 803 px.
6. **Konflikt zur LED am Personenknopf** („Prompt oder Ton geändert“, Design offen): Blinkt die Glocke orange, darf es nicht wie diese LED aussehen.

## Lieferung (Zusammenfassung von Schritt 3)
- Klassen `.bell` (Pille, Zustände `.info .warn .fehler .leer .blinkt`) und die Zeilen/das Blatt des Verlaufs in `lib/core.css`, Symbol `i-bell` in `lib/icons.svg`, Eintrag im Katalog `tools/design/index.html` (EN und DE; Test `test_design_catalog_*` verlangt das).
- Root baut die Funktion danach in Dashboard (Schritt 2) und Heinz Chat (Schritt 3) ein. `lib/core.css` und `lib/icons.svg` ändert nur der Designer-Strang; Dashboard und Heinz Chat bleiben bei Root.
- Messen nach dem Einbau: Höhe, die der Chat von den Bändern zurückgewinnt (426 × 803 px, Hell und Dunkel, EN und DE).
