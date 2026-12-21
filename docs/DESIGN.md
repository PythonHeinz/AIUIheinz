# Design-Manifest Heinz UI

Stand: 10.11.2026 (Strang „AIUIheinz-Design“, Schritt 1–3 umgesetzt: Variablen und Themes, Symbolsatz, `dashboard.html` neu). Quellen: Wünsche des Entwicklers und seine Screenshots (Heinz UI, INCIheinz, Convert2), Farben und Schriften aus INCIheinz. Was hier steht, ist gebaut oder als „Zielbild“ markiert.

## 1 Grundsätze
- **Reines HTML, CSS und JavaScript, ohne Build, ohne Bibliotheken.** Alles läuft offline. Gemeinsam: `lib/core.css`, `lib/core.js`, `lib/icons.svg`.
- **Wenige Linien.** Hell: Flächen werden durch Füllung getrennt, Bedienelemente haben keinen Rand (`--ol: transparent`), nur dünne Haarlinien (`--line`) trennen Bereiche („Google-clean“). Dunkel: dieselbe Gliederung, aber Pillen, Chips und Felder bekommen einen dünnen grauen Umriss (`--ol: #3c4043`). Neue Elemente bekommen Rand nur über `var(--ol)`, nie fest.
- **Deckende Flächen.** Keine Verläufe, keine Weichzeichner-Schatten. Der Statusring hat einen flachen Hof (3 px, gleiche Farbe, kein Blur).
- **Pillen und Bubbles** statt eckiger Kästen: Pillen 99 px, Karten 14–18 px, Sheets 26 px oben. Eine Form pro Funktion.
- **Listen statt Tabellen.** Menüzeile = Symbolkachel, Titel, grauer Untertitel, rechts Schalter oder Pfeil. Tabellen nur für echte Spalten.
- **Symbole statt Emojis** (eigener Satz, siehe 4). Emojis nur noch in Alt-Seiten, die noch nicht umgebaut sind (Hub, Lab, Sheet, Vitals).
- **Ein Daumen-Bedienkonzept** für den Pixel 9 Pro (rund 426 × 803 px): Eingabe unten, Menü als Bottom-Sheet, Chatliste von links (nur Antippen, kein Randwischen).

## 2 Farben und Themes
Hell, Dunkel, Auto (folgt dem System): `<html data-theme="auto|lt|dk">`, gesetzt von `lib/core.js` (`Heinz.setTheme`, Schlüssel `heinz_settings.theme`) schon im `<head>`, damit nichts flackert. Auswahl im Menü „Darstellung“.

| Variable | Dunkel | Hell |
|---|---|---|
| `--bg` Seite | `#000` | `#f4f6f8` |
| `--surf` Flächen, Sheets | `#121212` | `#fff` |
| `--card` Kacheln, Pillen | `#202124` | `#eceff3` |
| `--line` Haarlinie / `--edge` Umriss | `#2a2a2a` / `#3c4043` | `#e1e4e8` / `#dadce0` |
| `--ol` Rand an Bedienelementen | `#3c4043` | transparent |
| `--txt` / `--sub` / `--muted` | `#e8eaed` / `#9aa0a6` / `#6f757b` | `#202124` / `#5f6368` / `#80868b` |
| `--pri` Links, Häkchen | `#8ab4f8` | `#1a73e8` |
| Status | `--blue #4285f4 --green #34a853 --yellow #fbbc05 --orange #fb8c00 --red #ea4335` | gleich |

- **Eine Akzentfarbe je Modus:** `--acc` (und `--onacc` für Schrift darauf) setzt `applyModeStyling()`. Sie färbt Sendepfeil, Schalter, Eingabefeld-Rand, Zähler, Anzeige des aktiven Modus. Stand 01.12.2026 (`lib/data/modes.json`): Native weiß `#f2f2f5` (dunkel) / Graphit `#2b2f36` (hell, per CSS `light-dark()` im Farbwert), Heinz `#e91e63`, Wilson `#00acc1`, Audit `#d2b56a` (dunkle Schrift), Code Limone `#b4d630` (dunkel) / `#8fb01a` (hell, dunkle Schrift), Creative `#b184ec`. **Regel:** Blau, Grün, Gelb, Orange und Rot gehören der Statuszeile oben (Logo, Meldungen, Equalizer, LEDs) und werden nie Personenfarbe. Gelb nie als Textfarbe auf Hell.
- **Statusring** (Kopfzeile): Rot = Engine nicht erreichbar, Orange = Modell lädt, Blau = bereit, Grün = antwortet. Klassen `s-red/s-orange/s-blue/s-green`.
- Hub und Platzhalterseiten nutzen die Variablen schon (laufen in beiden Themes), sind aber noch nicht im neuen Stil gebaut.

## 3 Schrift
- **Oberfläche:** `Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif` (`--font`). Nur Systemschriften, nichts aus dem Netz. Käme eine besondere Schrift dazu, liegt sie lokal im Repo.
- **Antworttext im Chat und späterer Lesemodus:** Georgia (`--serif`), ohne Kasten. Kühl (serifenlos) = Werkzeuge und Entwickler-Test, warm (Serife) = Assistent und Lesen.
- **Monospace** (`--mono`) für Code und Zahlen (Metrik-Chips, Slider-Werte).
- **Versalien-Überschriften** (`.caps`): 0,69 rem, Sperrung 0,16 em, Nebenfarbe (Menügruppen, „KONTEXT · OPTIONAL“, Modellname des Chips klein darüber).

## 4 Bausteine (`lib/core.css`) und Symbolsatz
- **Symbole `lib/icons.svg`:** eigener Satz, 24 × 24, Linien 1,8, runde Enden, `currentColor`. Einbinden: `<svg class="i"><use href="lib/icons.svg#i-menu"/></svg>` (`.i`, Größen `.sm` 18 px, `.lg` 26 px). Enthalten: Menü, Kopieren, Plus, Chats, Senden, Mikro, Lautsprecher, Stopp, Pfeile, X, Häkchen, Suche, Punkte, Vollbild, Dokument, CPU, Wolke (auch durchgestrichen), Terminal, Blitz, Rakete, Regler, Tacho, Stoppuhr, Schlüssel, Kontrast, Download, Aktualisieren, Papierkorb, Merken, Stift, Globus, Info, Schloss, Ebenen, Sprache, Funke, die fünf Modi (`i-m-wilson/heinz/audit/code/creative`) und das Heinz-Zeichen. Neues Symbol = neues `<symbol id="i-…">` in der Datei, Test `test_every_symbol_used_exists_in_the_sprite` prüft, dass jedes benutzte vorhanden ist.
- **Bausteine:** `.pill` (`.acc`, `.danger`), `.round`, `.ibtn`, `.ring-btn`, `.lang-btn` (EN/DE-Umschalter), `.sw` (Schalter 46 × 28), `.row` mit `.tile`, `.caps`, `.scrim` + `.sheet` (Bottom-Sheet, Seiten mit Zurückpfeil), `.slidercard` (große Regler-Karte).
- **Katalog (seit 12.11.2026):** `tools/design/index.html` zeigt jeden Baustein mit Klassennamen, Verwendung, lebendem Beispiel (Theme und EN/DE wechselbar) und Markup zum Kopieren; dazu die Funktionen aus `lib/core.js`, Farben, Symbole (direkt aus dem Sprite) und eine Liste dessen, was nur auf einer Seite vorkommt, sowie bekannte Lücken. Im Katalog stehen auch die Bausteine, die im Dashboard entstanden und nach `lib/core.css` gezogen wurden: `.grp`/`.scope`, `.sr-only`, `.sep`, `.cnt`, `.spinner`, Felder (`select.sel`, `.inp`, `.fld`, `.help`), `.chkrow` (früher `.chk`), `.status-line`, `.seg2`, `.pw-tabs`, `.grpbox`, Fähigkeitsmarken (`.cap-blocked`, `.cap-tag`, `.cap-text`), `.prog`. Der Test `test_design_catalog_*` prüft, dass jede dort genannte Klasse in `lib/core.css` steht, jedes benutzte Symbol im Sprite ist und jede genannte Funktion in `Heinz` existiert.
- **Chat-Seite (`dashboard.html`):** Kopfzeile 76 px (Ring 52 px mit „Heinz UI“ und Link zum Hub, zweizeiliger Modellchip Engine/Modell, EN/DE, Burger); Modusleiste (Symbol zentriert in 52 × 30-Pille mit Modusfarbe, Name darunter); Chatleiste 44 px (Chatliste mit Zähler links, Titel, Gesamten Chat kopieren, Neuer Chat); Antworten ohne Kasten in Georgia; vier Metrik-Chips in einer Zeile (`P`, `A`, `T/s`, `Start`); Prompt = wachsendes Textfeld bis 40 % der Höhe mit Vollbild-Editor, rundem Mikrofon und rundem Pfeil-nach-oben; darunter Vorlesen (wird zu „Vorlesen stoppen“) und der rote Stopp nur während der Antwort; Kontext als gestrichelte Karte **unter** dem Prompt, nur in Modi mit Kontext („KONTEXT · OPTIONAL/PFLICHT“), mit eigenem Vollbild.
- **Menü (Bottom-Sheet):** oben Schnellschalter (Engine, Online erlauben, eigener Systemprompt, Schnellmodus, Modell vorladen), dann Gruppen in Versalien (Gespräche, Modell und Leistung, Online nur bei „Online erlauben“, App). Untermenüs ersetzen den Inhalt im selben Sheet mit Zurückpfeil: Engine, Parameter (große Regler-Karten), Tempo-Test, Darstellung, Update und Info.
- **Modellwahl:** eigenes Sheet statt Auswahlliste, Name groß, Variante darunter, „im Speicher“ mit grünem Punkt, Häkchen am gewählten, Filterfeld ab 8 Modellen, kein Emoji. Das versteckte `<select id="model-select">` bleibt der Zustandsträger.
- **Online ändert die Oberfläche:** mit „Online erlauben“ erscheint die Gruppe „Online“ im Menü, und eine Online-Engine zeigt am Chip „… · ONLINE“ in Orange. Ohne den Haken kein Online-Eintrag. Welche Werkzeuge ohne Online grau werden, ist offen (kommt mit dem Werkzeug-Bereich).

## 4b Bedienpult des Dashboards (Stand 01.12.2026, nur `dashboard.html`)
Der Kopf bis unter die Personenleiste ist ein altes Bedienpult (`.house`), nur im Dashboard. Alles über Tokens, damit beide Bauarten dieselbe Struktur haben.
- **Panel:** 3 px vom oberen Rand, Breite wie Chatleiste, Kennzahlen und Eingabe (`.app` Seitenrand 8 px; der Einzug 24 px der Seitenleiste gilt nur für `.cwrap`). Obere Ecken 36 px, unten 6 px. Vier Schrauben als Hintergrundebenen (`--screw`): dunkel schwarze Bohrlöcher mit feinem Rand, hell Messing. Gefräste Nut über der Personenleiste (`--groove`).
- **Dunkel:** schwarze Strukturlackplatte (feines Punktraster `--house-tex`), versenkte Kunststofftasten in Schächten (`--well`, `--cap`), gewählte Taste eingedrückt mit Streifen in der Personenfarbe.
- **Hell:** Resopalweiße, gefräste Platte (Fasenkante `--house-bevel`), Messingschrauben; je Person ein Metall-Kippschalter in Sechskantmutter (SVG `.tg`). Gewählt: Hebel oben, farbiger Stein, **farbiger Sechskantring** (3,6 px) und Name in abgedunkelter Personenfarbe. Symbol über dem Schalter, Name darunter, LED ganz unten (Variante „Name oben, Symbol gefräst unten“ wurde verworfen, Commit `b49b4eb`).
- **LED unter dem Namen** (`.led-trough` / `.led-slit`): aus, **gehalten** (`.kept`, ruhiges Bernstein) und **aktiv** (`.chg`, weißglühende Mitte mit Bernstein-Hof). Hell: sattes Bernstein, die Mulde glüht innen bernsteinfarben hinter einer fast schwarzen 1-px-Kante, weil auf hellem Grund nur Sättigung trägt.
- **Glocke** (`.bell`): mittig unter der ersten Taste, 90 % skaliert; Logo, Glocke und erste Taste liegen auf einer senkrechten Achse. Die Statusmeldung klappt als Blase auf, Nachbarn bleiben stehen.
- **Chat-Leiste:** Tönung und Rand in der Personenfarbe, hell kräftiger (`--bar-bg` 17 %, `--bar-bd` 95 %) als dunkel (7 % / 55 %).
- **Eingabe:** schlanke Zeile: Plus links (Kamera, Galerie, Bild erzeugen, Bildeinstellungen; im Bildmodus violettes X), Textfeld, Mikrofon, Senden. **Denken** ist eine Pille mit Popup (Standard / Schnell / Tief, darunter die gesendete Stufe), kein Wort „Denken“, kein eigener Streifen; bei denkenden Modellen schaltet die Eingabe auf zwei Zeilen (Textfeld volle Breite, darunter Plus, Pille, Mikrofon, Senden). Hell: Eingabe und Quelltext-Kasten hellgrau (`#e3e6ea`) mit eingesenktem Rand und LCD-grauem Text; beim Tippen färbt sich der Rand 2 px in der Personenfarbe.
- **Griffmulde** der Unterhaltungsliste (`.saved-item .sr::before`): dunkel heller als der Grund, hell zart eingesenkt (`--finger-sh`).
- **Bezug:** Verlauf in `docs/agent/ENTWICKLUNGSVERLAUF.md` (Einträge 01.12.2026 Strang AIUIheinz-Design), Handytest `docs/HANDYTEST.md` W1 bis W15.

## 4c Bedienpult der Companions (Stand 18.12.2026, nur `tools/companion/`)
Chat und Admin-Board der Companions nutzen das Pult des Dashboards (4b) in schlanker Form: Gehäuse `.cp-gehaeuse` (Strukturlack, Fase, vier Schrauben; hell Resopal), Tasten `.cp-taste` in Schächten mit Kappe, Name und LED (Farbe der Person, an bei der gewählten, pulsiert beim Antworten). Im Chat stehen nur die Personen (höchstens fünf), jede Taste ein Fünftel breit, nie breiter; ohne Person eine inaktive `.cp-frei`. Im Admin-Board scrollt die Leiste, „Neu“ steht fest links. Reiter sind ein Raster aus vier mal zwei mit Auszeichnungsfarbe je Reiter (`--ra`, Feld darunter `--acc`), Karten `.cp-mkarte` mit dünner Linie und „i“-Erklärung, Steuerblock `.cp-steuer` mit den Aktionen der Person oberhalb der Karten. Die Werte der Pultfarben sind dort kopiert (wie in der Szenenwerkstatt); sie in `lib/core.css` zu heben ist ein Fundament-Schritt. Im Admin-Board sind Kopfzeile und Pult fixiert. Texteingaben öffnen als Blatt von unten (`.cp-edblatt`, OLED-Schwarz, Linie und Glow in der Reiterfarbe), nicht als Vollbild.

## 4a Pixeldisplay (`lib/pixel.js`)
- LED-Matrix auf `<canvas>`: Raster 3 px, Punkte 2 px, ausgeschaltete LEDs als schwache Quadrate sichtbar, Feld in **beiden** Themes dunkel (es leuchtet). 5×7-Pixelschrift, nur Großbuchstaben, EN/DE inkl. Ä Ö Ü ß. API: `new Heinz.Pixel(canvas,{rows,pitch})`, `text`, `ticker` (läuft nur, wenn der Text nicht passt), `lamp` (5×5), `bars`, `spark`, `rect`, `run(drawFn)`. Farben = Statusfarben (Rot/Orange/Blau/Grün/Gelb).
- **Entscheidung 10.11.2026 nach dem Handytest:** Pixeldisplays werden **nur dort** eingesetzt, wo sie wirken. Hub, Tempo-Test und Update haben **keine** Anzeige mehr (zu groß, zu unruhig). Der **Modellchip im Chat** bleibt als Pixeldisplay (gefällt), muss aber kleiner und ruhiger werden: nach Möglichkeit ohne Laufschrift. Der Token-Puls bleibt. `lib/pixel.js` und der Katalog `tools/design/index.html` bleiben für spätere, gezielt gestaltete Einzelstellen (Überschriften, einzelne Einträge).
- Die Startseite ist **keine Visitenkarte** im engeren Sinn, bleibt aber dezent; Untertitel („Private KI-Werkzeuge, die offline laufen.“) bleibt vorerst. Die Startseite wird getrennt von Modellen, Chat und Tools betrachtet und bekommt **keine** Modusfarbe.

## 5 Navigation (Zielbild und Stand)
- **Bereiche (Beschluss 10.11.2026):** Umgeschaltet wird auf der Startseite (Hub) mit zwei Reitern: **Chats & Modelle** (Liste: der Chat unter seinem Markennamen „Heinz UI“, Modelle, darunter „Alte Versionen“) und **Tools** (Widgets, Rechner, Converter, alles was von KI profitiert) als **App-Drawer**: Kacheln (3 je Reihe) mit eigenem App-Symbol; `tool.json` kann `appicon` (Bildpfad im Repo) statt `symbol` setzen, z. B. für INCIheinz. Zuordnung über `tool.json` (`area`: `chat` | `tools`); Wahl in `heinz_hub.area`. Der Hub ist die persönliche Visitenkarte: ruhig, dezent, Slogan in Georgia kursiv, Pixeldisplay als Statusfeld direkt unter der Kopfzeile, Fußzeile „OFFLINE FIRST“. Die Rubrik „Einstellungen“ steht in allen Bereichen gleich. Der Konzept-Planer kennt diesen Beschluss noch nicht (KONZEPT 15.3: „zwei Bereiche“).
- **EN/DE bleibt in der Chat-Kopfzeile sichtbar** (schnell dieselbe Frage in der anderen Sprache prüfen, Sprachtest), nicht im Menü versteckt.
- Kein Wischen zwischen Bereichen und kein Wischen zum Aktualisieren (`overscroll-behavior-y: none`).
- Zielbild später: untere Leiste mit runder Mitteltaste, Bereichsumschalter unter der Kopfzeile.

## 6 Splitscreen mit der Konsole und Tastatur
- Die Seite füllt `100dvh` (mindestens 560 px, darunter scrollt sie). Feste Leisten bleiben dünn (Kopfzeile 76, Chatleiste 44, Modusleiste 62).
- **Wenig Platz** (Tastatur offen oder Splitscreen, Höhe unter 560 px) **und Fokus im Prompt:** Modusleiste, Metrik-Chips, Aktionszeile und Kontext werden ausgeblendet, der Chat bekommt den Platz (`body.kbd`). Fokus im Kontext blendet nur Modusleiste, Chips und Aktionen aus (`body.kbd-ctx`). Viewport-Meta mit `interactive-widget=resizes-content`.
- Jede neue Seite bei 426 × 803 und 426 × 400 prüfen.

## 7 Regeln für neue Seiten
- **Zuerst in den Katalog sehen (`tools/design/index.html`).** Gibt es den Baustein, wird er benutzt, ohne eigene Variante auf der Seite. Fehlt er (echte Lücke), wird er in `lib/core.css` angelegt (und, wenn er Verhalten hat, in `lib/core.js`) und **im selben Schritt** im Katalog eingetragen (Eintrag in `CATALOG`, EN und DE, Beispiel, Verwendung), sonst schlägt der Katalogtest fehl. Neue Klassennamen vorher mit `grep` auf allen Seiten prüfen: Seiten, die `lib/core.css` einbinden, teilen alle Klassennamen (Setup hat zum Beispiel ein eigenes `.chk` für Statustext, deshalb heißt die Checkbox-Zeile `.chkrow`).
- `lib/core.css`, `lib/core.js` (im `<head>`, wegen des Themes) und bei Symbolen `lib/icons.svg` einbinden.
- Farben nur über Variablen, Ränder nur über `var(--ol)`, Texte immer EN und DE, Symbole aus `lib/icons.svg`.
- Relative Pfade, Server nur über `/api/...`.
- Vor dem Umbau einer bestehenden Seite kurz fragen; Hub, Kopfzeile und `lib/` gehören zum Fundament (ein Chat zur Zeit).

## 8 Umsetzung
Strang „AIUIheinz-Design“: (1) Manifest geschärft ✔, (2) Variablen, Themes und Symbolsatz in `lib/` ✔, (3) Bausteine als Beispielseite `tools/design/index.html` ✔ (ohne `tool.json`, nicht im Hub; erreichbar unter `/tools/design/index.html`), (4) Hub im neuen Stil ✔ (Bereichsumschalter, Zeilen mit Symbolen), (5) Chat-Seite ✔ (vorgezogen auf ausdrücklichen Wunsch, der Chat-Strang hatte schon gepusht). Offen: Zuschnitt der drei Bereiche, Lesemodus in warmer Serife, Werkzeuge mit Online-Sperre, Sprache der Oberfläche im Menü „Einstellungen“, ob Inter lokal mitgeliefert wird.


## Logo und Metallring (konserviert, 2026-11-10)
Nicht mehr aendern ohne Absprache. Code: `lib/core.css` (`.ring-btn.metal`), `lib/core.js` (`Heinz.ringLogo(svgEl)`); in anderen Menues einfach `<a class="ring-btn metal s-blue"><span class="rt"><svg viewBox="0 0 34 22" width="34" height="22"></svg></span></a>` und `Heinz.ringLogo(svg)`.
- Ring: 52 px, 1 px Rand #26292e, innen `inset 0 0 0 1px #4b5058` (Metallrahmen); `::before` 2 px eingerueckt, 2 px Rand in Statusfarbe `--s`, Fuellung `--s` 16 % auf #0a0b0d, Glow 9 px.
- Logo: zwei SVG-Textzeilen "HEINZ" (x 17,25 / y 11,1) und "UI" (y 20,1); Schrift system-ui/Roboto/Helvetica Neue/Arial, Gewicht 700, Groesse 8, Buchstabenabstand .5, mittig, Farbe #e8eaed.
- Chat-Entscheidung 2026-11-10: Max.-Antwort-Token gilt nur im Schnellmodus (Standard 300); Schnellmodus + Token teilen eine Kachel, "Nur Modus-Vorgaben" hat eine eigene.

## Design-Review 1 (DR1) – abgeschlossen 2026-11-10
Umgesetzt:
- **Auswahllisten:** `Heinz.enhanceSelects('select.sel')` (lib/core.js, Stil `.hz-pop` in lib/core.css) ersetzt die Android-Liste durch ein eigenes Popup in der Breite des Feldes (Farben, Schrift, Modusfarbe für die Auswahl). Ausnahme bleibt die Modellliste (volle Breite, viel Information). Neue Auswahlfelder: Klasse `sel` verwenden, dann greift es automatisch; andere Seiten (lab, sheet, vitals) rufen es noch nicht auf.
- **Tastatur:** Bei geöffneter Tastatur (`body.kbd`, `body.kbd-ctx`) gleitet die Kopfzeile weg, Modusleiste, Telemetrie und Aktionen sind ausgeblendet; beim Schließen oder Senden kommen sie zurück.
- **Kontextfeld:** Im Ruhezustand eine Zeile (24 px, ohne Kopf); bei Fokus oder Vollbild die volle Höhe mit Kopfzeile.
- **Telemetrie:** Labels „In" und „Out" statt P und A (ohne Icons). Farben: T/s grün ab 15, warm (orange) unter 6; Start grün bis 2 s, warm über 8 s (`PERF` in dashboard.html). **Vorläufige Schwellen, mit Handy-Messwerten abgleichen.**
- **Modus-Palette:** eigene Modusfarben (`MODE_PRESETS.color`), Audit Sandgold `#d2b56a`, Creative sanftes Violett `#b184ec`; Statusgelb `#fbbc04` bleibt dem Status vorbehalten (Ring, Equalizer, Statuszeile), damit Modus und Status nicht verwechselt werden.
- **Tempo-Test (live):** Karten für alle gewählten Thread-Zahlen stehen ab dem Start da (je zwei Balken, Lauf 1 und 2); der laufende Balken bewegt sich und zählt Sekunden, fertige Läufe füllen sich (Gen t/s, gemeinsamer Maßstab, beste Karte leuchtet), Gesamtfortschritt als dünner Balken oben, Tabelle klappbar darunter (wächst zeilenweise mit), Button „Threads übernehmen" unten angeheftet (`.st-sticky`).
- **Chat-Liste:** scrollt wieder (kaputte Regel repariert), fünf Pillen mit 20 px Abstand nach oben (bei Bedarf weiter anpassen).

Planung für Design-Review 2 (DR2, nicht v1.0; Modusleiste bleibt bis dahin unverändert):
- **Modus-Schieberegler:** Halbkreis-Kragen am linken Rand in der Mitte; Tippen öffnet eine senkrechte schwarze Leiste mit farbigen Kreisen und Namen der fünf Modi; Riegel von oben nach unten ziehen, der Modus im Kragen gilt sofort, Chat- und Auszeichnungsfarben wechseln mit. Zweck: mehr Platz nach oben, Modus ständig sichtbar. Wischen auf der Eingabeleiste (vor/zurück durch die Modi) ist eine Alternative. Die bisherige Modusleiste bleibt vorerst.
- **Wichtigste Einstellungen im Daumenbereich** (Auditor-Anregung): hängt an einer neuen Gliederung des Einstellungsmenüs, Thema des zweiten Design-Reviews.
- Parameter-Schnellöffner (schmales Overlay) an der Eingabeleiste: erst nach der Gliederung des Menüs prüfen; überschneidet sich mit dem Schnellbereich im Einstellungspanel.
- Verworfen: Drawer bis 85 % Breite, Umbau auf Bottom Sheet.


DR2-Vorbereitung (Bedarf aus Konzept, Chat, Modelle, Tertius; Bausteine, Menügliederung, Ablauf): `docs/DESIGN_DR2.md`.

### Personensymbole (05.12.2026, Entwickler)
Chat-Personenwahl: Neutral `i-p-neutral` (Sonne), Heinz `i-m-heinz` (Brille), Wilson `i-m-wilson` (Volleyball), Sokrates `i-p-socrates` (Säule), Role Play `i-p-roleplay` (Theatermaske), Lecture `i-p-lecture` (Stift), Leser `i-p-reader` (aufgeschlagenes Buch), Nativ `i-m-native` (zwei Kreise). Dashboard-Tasten: Nativ, Heinz, Audit, Code, Kreativ unverändert; Wilson zeigt jetzt ebenfalls den Volleyball (`i-m-wilson`, ersetzt das alte Dreieck). Eigene Personen zeigen den Anfangsbuchstaben.

