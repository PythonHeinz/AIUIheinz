# INCIheinz – Übergabe für neue Chats

## Was das ist
Privates Rohstofflager für Naturkosmetik (PWA, eine HTML-Datei, Vanilla-JS). Deutsch als Quellsprache, EN/ES per Übersetzungstabelle. Daten nur auf dem Gerät (IndexedDB). Streng Lager: keine Rezepte, keine Wirk- oder Gesundheitsversprechen. Erste App einer geplanten „Heinz“-Familie. Erste Nutzerin: Freundin des Entwicklers. Tests auf Pixel 9 Pro.

- Live: https://pythonheinz.github.io/INCIheinz-app/ (Repo PythonHeinz/INCIheinz-app, Branch main)
- Neue Versionen erreichen das Handy per Update-Hinweis bzw. beim zweiten App-Start.

## Stand
Eine App mit zwei Seiten (Lager und Rezeptbuch, Register im Kopf). Aktueller Stand, Commit und offene Punkte: `STAND.md` (zusammengeführt, 06.11.2026). Mengenmodell: Gesamtmenge `i.total` ist die einzige Wahrheit, Gefäße beschreiben nur Verpackung, Nenninhalt und Lagerort. Lagerort liegt am Artikel (`i.ort`). INCI wird nur vom Nutzer als „geprüft“ bestätigt.

## Quellen & Build
**Seit Entflechtung Stufe 2 (02.12.2026) gilt in der Plattform:** Quelle und App liegen in `tools/inciheinz/` (`src/` = Quelle, `js/` = erzeugte Module, nie von Hand ändern), Bau mit `bash tools/inciheinz/src/build.sh` (braucht Node und einmalig Netz für `npm install` von acorn und eslint-scope nach `/home/claude/work/werkzeug-deps`), Tests in `tests/inciheinz/` (`python3 -I tests/inciheinz/regression.py --http --vergleich tests/inciheinz/golden`). Die Quellen unter `src/proto/` sind noch die Zwischenstufe mit Namensraum `NS`; `build_netlify.py` ruft danach `src/proto/werkzeuge/umverteilen.js` auf, das mit `src/module.json` (Gruppen, Schichtenreihenfolge, Haken, Zustandsnamen) die Namen auf 15 Module mit echten Importen verteilt (`js/katalog.js`, `sprache.js`, `symbole.js`, `basis.js`, `fach.js`, `io.js`, `test.js`, `rez.js`, `ui.js`, `ki.js`, `lager.js`, `kern.js`, dazu `zustand.js` (`Z`), `haken.js` (`HK`), `main.js`). Neue Funktionen: weiter in der Quelle unter `src/proto/` mit `NS.name` (wird mit umgesetzt); die Gruppe steht in `module.json` (`gruppen`, Ausnahmen in `zuordnung`). Änderungen am Verhalten immer mit Regression und `ansichtsvergleich.js`/`funktionsvergleich.js` (NORM=1) gegen den Stand davor prüfen.

(Ältere Beschreibung der INCIheinz-App-Repo-Zeit:)
Alles liegt im Repo unter `src/`. Neuer Chat:
1. Repo klonen (add_repo PythonHeinz/INCIheinz-app), `cd src && ./build.sh`
2. Ergebnis (seit Phase 3c-2b als Einzeldateien): `/mnt/user-data/outputs/netlify/{index.html, css/app.css, js/*.js (65 Module + main.js/ns.js), sw.js, katalog.json, lib/}`
3. Test: Playwright gegen die App in der Repo-Wurzel (`src/tests/app.js`: `APP`, `BASE`; `src/build.sh` befüllt die Wurzel). Regression: `python3 -I src/proto/werkzeuge/regression.py --vergleich src/proto/werkzeuge/golden_2026-11-30` (Standard seit Umzug Schritt 1: über einen statischen Server, weil ES-Module nicht über file:// laden; `--file` nur zum Gegenprüfen)
4. Veröffentlichen: den ganzen Satz (index.html, css/, js/, sw.js, katalog.json, lib/) – `build.sh` legt ihn selbst in die Repo-Wurzel, nie nur einzelne Dateien – committen, `git push origin HEAD:main`.

Pipeline (seit 01.12.2026, Phase 3c-1): `tpl7_quelle.html` + `js_reihenfolge.txt` + `jsN.js` + `css_zusatz.css`/`css18.css`/`css23.css` + `qr.js` → `patch7.py` (setzt zusammen, keine Textersetzungen; erzeugt Symboltabelle SY aus `src/symbole` und Sprachtabellen LANGS aus `i18n_es.py`/`i18n7.py`; schreibt `tpl6.html` und `teile.json`) → `build_netlify.py` (Einzeldateien `js/<teil>.js`, `css/app.css`, `index.html` mit Skript-Liste, `sw.js` mit Dateiliste und Cache-Name `inciheinz-v<Version>-<Build>`). `patch6.py`/`patch4.py` gibt es seit 3c-2a nicht mehr. Änderungen am Code gehören direkt in die Quelldateien (kein `R(alt,neu)` mehr). Prüfung `node --check chk.js`.

## Fallstricke
- ES-Module seit Umzug Schritt 1 (01.12.2026): Jede Quelle beginnt mit `import {NS} from './ns.js';`. Verweise über Dateigrenzen und alle Top-Level-`let`/`var` laufen über `NS.name`. Neue Funktion in einer Datei: Name oben mit `NS.name=name;` veröffentlichen; neue Konstante: direkt nach der Deklaration. Nicht `NS` als Namen einer lokalen Variable verwenden. `window.<Name>` gibt es nur für Tests/Konsole (von `main.js` gesetzt).
- Handler: nie `onclick="…"` in Vorlagen. `data-click="schluessel"` (+ `data-click-a0=…` für Werte) und der Eintrag `"schluessel":function(event,a){…}` in `Object.assign(ACTIONS,{…})` am Dateiende. Werte aus Daten (z. B. `rowH`-Zeilen): Schlüssel oder `["schluessel",arg…]`, eingesetzt mit `${CA(x)}`. Zahlen/JSON aus Attributen: `V(a[0])`. Wer das DOM nach Handlern durchsucht, liest `data-click`. t145 prüft das.
- Die App startet nicht über `file://` (Module). Zum Prüfen immer über einen Server (`regression.py` macht das selbst).
- Erweiterungen bestehender Funktionen (seit 3c-3, kein `const o=name; name=function…` mehr): Jede Erweiterung ist eine eigene Funktionsdeklaration `NAME_L<n>` in der Datei des Erweiterers; sie ruft `NAME_L<n-1>` auf. `NAME` selbst ist eine einzige Deklaration (`function NAME(){return NAME_L<k>.apply(this,arguments)}`) an der Stelle der Grundfunktion `NAME_L1` und zeigt auf die oberste Schicht; bei einer neuen Schicht dort `k` anpassen. Reihenfolge der Schichten = Ladereihenfolge der Dateien. Neue Fabrik-Schichten (`const NAME_L<n>=undoWrap(NAME_L<n-1>,…)`) sind erlaubt. Danach `funktionsvergleich.js`/`ansichtsvergleich.js` laufen lassen.
- Zwischenschichten festhalten: `const x=NAME_L<n>` (nicht `const x=NAME`), sonst ruft eine Schicht über `x` wieder sich selbst auf (Endlosschleife).
- Offen: `js41.js` setzt `closeSheet` zur Laufzeit kurz um (und stellt es wieder her); das ist noch eine echte Neuzuweisung.
- Doppelt deklarierte Funktionen: Im Einzelskript galt die letzte, bei getrennten Skripten gilt sie nur ab ihrer Datei. Deshalb nie dieselbe Funktion in zwei Dateien deklarieren; nach Umbauten der Auslieferung `src/proto/werkzeuge/funktionsvergleich.js` laufen lassen (Einzeldatei `built.html` gegen aufgeteilte App; erwartet nur `sheetInfo` verschieden).
- Service Worker (seit 3c-2b): Alle Dateien einer Version liegen in einem eigenen Cache, Dateien kommen immer daraus (kein Mischstand). Neue Version = neuer `sw.js` (Build-Kennung steckt drin) → er lädt alles vor und übernimmt dann. Der Knopf „Aktualisieren“ (`updApply` in js14) stößt das an und lädt erst nach der Übernahme neu. Nie nur `index.html` oder einzelne `js/`-Dateien austauschen. Skripte laden relativ zum Dokument; dynamische Importe daher mit `new URL('lib/…',document.baseURI)` (js56).
- Nach dem Bauen den ganzen Satz aus `/mnt/user-data/outputs/netlify/` in die Repo-Wurzel kopieren, sonst liefert die App den alten Stand aus (08.11.2026 passiert). Die laufende App meldet eine neue Version per Banner „Neue Version verfügbar“ (js14, Meta `inci-build` wird bei jedem Build neu gesetzt); Schließen und zweimal Öffnen genügt ebenfalls (Service Worker lädt im Hintergrund nach).
- Build aus sauberem Klon: `src/proto/es_vals.txt` (spanische Texte in Reihenfolge der EN-Schlüssel) ist Teil des Repos; `build.sh` legt die nötigen Ordner und Startdateien selbst an.
- R()-Patches treffen auch Text in neuen js-Dateien: gepatchte Strings nicht in js16/js17 wiederholen; Zählfehler = AssertionError.
- (entfällt seit 3c-1: `p7b.py` gibt es nicht mehr; Quelltext direkt in den Dateien ändern.)
- Literales `</body></html>` in JS-Strings bricht den Build → `'</bo'+'dy></ht'+'ml>'`.
- Funktionsdeklarationen werden gehoistet; spätere Neudefinitionen (js16/js17) überschreiben frühere.
- Neue sichtbare Texte immer in `i18n7.py` (N7/P7) übersetzen (EN/ES).
- Pfade im Build sind absolut (`/mnt/user-data/...`); `build.sh` legt sie an.
- `src/proto/build_netlify.py` liest den Katalog aus `/home/claude/work/katalog_master.json`: nach jeder Katalogänderung `src/katalog_master.json` dorthin kopieren, sonst wird ein alter Katalog gebaut.
- `viewCols` ist `let` (patch6.py), damit js31.js es umhüllen kann; Listenfunktionen (`pickGap`, `pickSort`, `sheetCols`, `lbody`) werden in js31.js überschrieben, nicht in chk.js.
- Neue Spalten/Sortierungen: `COLS`, `SORTS`, `SKEY`, `CWID`, `COLX`, `SXP` ergänzen (Beispiel `VW` in js31.js); Lückenfilter in `GAPS`, Ausschlussregeln in `APPL`.
- Testbestände (Mehr › Einstellungen › Testbetrieb, nur Expertenmodus): „Heinz“ = bisherige Testdaten (js20, js33), „Sonja“ = Rohstoffliste aus ihrem Lagerreport (`js49.js`, Daten `TBS`, Einträge mit `i.tb='sonja'`, Mengen offen; `TBS.sn` = Sonjas Notizen/Alternativen je Artikelname, beim Laden in `i.sn`/`i.alt` kopiert, Anzeige als Block „Sonjas Notizen“ im Artikel, nur Testbestand, nie im Katalog; Regal-Check: Testbestand-Artikel ohne eigene Eingaben lassen sich abwählen, `toggleCat`-Wrapper in js49). Quelle ist Sonjas „Rohstoffe Liste.xlsx“: nur das Blatt „Lager Jakobswiese“ ist Bestand, „olio natura“ ist reine Wissensliste (nicht in den Bestand). Die Daten werden außerhalb des Repos aus dem Lagerreport erzeugt (Toolsbyclaude › INCI-App-Projekt › Vorlagen Lager Sonja › `werkzeuge/README.md`); alte Reports wandern dort nach `archive/`. `csvPlan` (js7.js) erkennt Katalogartikel nur über den exakten Katalognamen (nicht über Alias), und die Einheit bestimmt g/ml auch bei offener Menge.

## Wichtige Strukturen
Zustand `S` (IndexedDB), Ansichtszustand `Q`, `viewCols()`, `COLS/CWID/cellSt`, `statusIcons(i)`/`ampel(i)`, `toast()`, Undo: `UNDO`, `undoWrap`, `UNDO_BAR` (nur zerstörende Aktionen). Mehr-Menü in js16 (`sheetMehr`). Katalog `katalog.json` (Pflege siehe README, Regeln in `src/regeln.md`).

## Designregeln des Entwicklers
- App soll ruhig sein: keine selbst wechselnden Texte, kein Tabellen-Eindruck, wo Symbole reichen.
- Artikelname klar lesbar, nie kleiner; Zeilen mit festen Spaltenbreiten (kein Springen beim Sortieren).
- Leere Werte als leere Zellen, nicht „–“/„?“. Wenig „…“.
- Feedback bei Routineänderungen als Toast oben; Undo-Leiste nur bei zerstörenden Aktionen (6 s).
- Statussymbole stehen immer unter dem Namen; Statusspalten (INCI) nicht als Spalte, Haltbarkeitsdatum bleibt optionale Spalte; Export enthält alle Spalten.
- Nur auf dem Lagerbestand arbeiten, keine Heil-/Wirkaussagen.

## Offene Punkte
Siehe `src/PORTIERUNG.md` (Store-Portierung, Google Play zuerst, kein reiner Web-Wrapper; Apple später), `src/STORE_VORBEREITUNG.md`, `IDEEN_SPAETER.md` (konfigurierbares Dashboard).
Außerdem: INCI-Katalog überwiegend noch „ungeprüft“; Übersetzungen EN/ES nicht muttersprachlich geprüft; Barrierefreiheit nicht geprüft; Dichte nicht in Statistik/Gefäßen; Fotos im selben Zustandssatz, nur manuelle Sicherung; eigene Domain; „vor Version 1.0“-Hinweis entfernen; Migration der Netlify-Daten der Freundin; dunkles Design; Symbolsatz überprüfen.

## Rezeptbuch (v1 + Korrekturrunde 06.11.: Zutaten-Sammelphase, Entwurf, Import/Export, Menüs; siehe ENTWICKLUNGSVERLAUF, Quellen `src/proto/js18.js`, `js19.js`, `css18.css`)
- **Navigation:** Kopf aller Seiten: Logo mittig, darunter Register „Lager | Rezeptbuch“ (`rzWorld`). Rezeptbuch hat eigenes warmes Theme (`#app.rez` überschreibt die CSS-Variablen) und eigene Tab-Leiste (Rezepte, Mischbar, Neu, Chargen, Mehr). Wechsel mit ungespeicherter Arbeit (Editor, Werkbank) fragt nach (`rzDirty`, `rzAsk`).
- **Seiten (`R.name`):** `rez` Liste, `rezv` Rezept mit Rechner, `reze` Editor, `verl` Versionen, `misch` Werkbank, `mbar` Mischbar, `chgs` Chargenbuch, `chg` Charge.
- **Daten:** `S.rez[]` = `{id, created, vers:[{n, date, note, diff[], from, st:''|'fav'|'bad', d}]}`; `d` = `{name, zweck, ph, ergibt, zeit, grad, phasen:[{id, typ:'A'|'B'|'C'|'D'|'', name, z:[{id, item, cid, name, g}]}], mod:[{id, t:'schritt'|'hinweis'|'abfuell'|'halt'|'notiz', titel, text}]}`. Mengen sind Gramm; Anteile (%) werden berechnet. `S.chg[]` = Chargen `{id, rez, ver, date, total, note, stars, abz, lines:[{n,item,soll,ist}]}`. Beides ist automatisch in Sicherung/Wiederherstellung (ganzes `S`); `restoreMerge` ist erweitert.
- **Lagerbezug:** `rzItem(z)` löst über Artikel-ID, Katalog-ID (`cid`) oder Namen auf. Ohne Lagerbezug (z. B. Wasser) zählt eine Zutat nicht als fehlend; Katalogzutat ohne Lagerartikel zählt als fehlend. ml-Artikel brauchen `dens` (Dichte), sonst „Menge unbekannt“.
- **Rechner:** jedes Mengenfeld ist ein Anker (`rzAnch`), Gesamtmenge ebenso (`rzTot`). Rundung `S.rezStep` (Standard 0,1 g, noch ohne Einstellung in der Oberfläche).
- **Versionen:** jedes Speichern erzeugt eine neue Version (`rzSave`/`rzDoSave`) mit Notiz und automatischer Differenz (`rzDiff`, in Gramm). Bearbeiten einer alten Version legt eine neue Version obenauf (`from`).
- **Werkbank:** `rmFinish`/`rmDone`. Lagerabzug nur nach Bestätigung (Auswahl „abziehen“ / „nur Charge speichern“), mit Undo-Leiste (`undoOffer`). Abzug über `rzTake` (ändert nur die Gesamtmenge `i.total`; Gefäße sind rein beschreibend); nicht abgezogen wird bei `unk` oder fehlender Dichte.
- **INCI-Entwurf:** `rzInci` sortiert nach Anteil; Warnung bei ungeprüfter oder fehlender INCI.
- **Druck:** `rzPrint` (Rezeptkarte). Rohstoff-Sicherheitshinweise werden gedruckt, sobald der Katalog das Feld `sh` (oder ein Artikel `sh`) enthält.
- **Eingriffe ins Grundgerüst:** `header()`, `draw()`, `back()` überschrieben bzw. umhüllt; `artikel()` hängt „Verwendet in Rezepten“ an; `restoreMerge()` umhüllt.
- **Noch nicht in v1:** Einheiten außer g, Alternativzutaten, Foto je Charge, Rezepte in Statistik und Export, INCI-Etikett aus dem Rezept, Phasenvorschlag aus Katalogfeldern, Einstellung der Rundung.
- **Gewünschte Katalogfelder für Rezeptfunktionen:** `dens` (Dichte), Phase/Löslichkeit (wasser-, öllöslich, dispergierbar), Funktionsklasse (z. B. Emulgator, Konservierer), Aktivgehalt bei Lösungen (z. B. Milchsäure 80 %), pH der Lösung, Schmelzpunkt, Allergenkennzeichnung, `sh` (Sicherheitshinweis, eigene Formulierung), Ersatzstoffe. Hinweis: `regeln.md` Nr. 8 schließt Dosierungen im Katalog aus.

## Katalogpflege in eigenen Chats
`katalog.json` (Repo-Wurzel) ist die Pflegequelle (identisch mit `src/katalog_master.json`); `src/katalog_naturkosmetik.csv` ist veraltet (Stand 0.4) und wird nicht mehr gepflegt; einzige Pflegequelle ist die JSON-Datei. Ab Katalog 1.1.2 hat jeder Eintrag zusätzlich die Vorschlagsfelder `f` (Form), `b` (Beschreibung/Funktion), `v` (Verwendung), `d` (Dichte), `e0`/`e1` (Einsatz %), `eq`/`bq` (Herkunft); ab Katalog 1.3.0 außerdem `sap_koh`, `sap_naoh`, `jodzahl`, `schmelzpunkt`, `sap_quelle` (Fettkennzahlen, als Text) und `w` (rechtlicher Hinweis, in der App roter Kasten); ab 1.4.0 Seifenwerte `rzf`, `haerte`, `seifenfarbe`, `schaum`, `seifeneinsatz`, `sq` (nach Neumann); die App kopiert sie in leere Rohstofffelder (`it.fc` merkt den kopierten Wert, der Nutzerwert hat Vorrang), siehe `src/KATALOG_ERWEITERUNG.md`. Regeln: `src/regeln.md`. Nach Änderungen `version`/`date` erhöhen, neu bauen (`src/build.sh`; `build_netlify.py` übernimmt `katalog_master.json`), pushen. Vorher beide Katalogdateien synchron halten. Eine anderswo geführte Tabelle (Rechner/Google Sheets) muss dem Chat angehängt oder verbunden werden.

## Ordner auf dem Rechner (filesbyclaude / Toolsbyclaude)
Jeder neue Chat im Projekt bekommt die Desktop-Verbindung zu `C:\Users\Andreas\Toolsbyclaude`.
- Zuerst `INDEX.md` im Wurzelordner lesen (eine Zeile pro Projekt, Zweck, Ort, Stand), danach `INCI-App-Projekt/STAND.md`.
- Maßgebliche Version = GitHub-Repo (PythonHeinz/INCIheinz-app, main). `INCI-App-Projekt/repo/` ist die Offline-Kopie; vor der Arbeit `git pull`.
- Ältere Ordner: `lager-app/` ist die erste Version (v0.1.0, abgelöst); `INCI-App-Projekt/netlify/` ist ein alter Build-Stand (nicht ausliefern).
- **Abschlussregel:** Am Ende jedes Chats `INCI-App-Projekt/STAND.md` (fertig / offen / nächster Schritt, letzter Commit, Datum) und die Zeile in `INDEX.md` aktualisieren, `UEBERGABE.md` im Ordner mit der Repo-Fassung abgleichen.
- Chatname = Strangname (siehe Abschnitt „Stränge“). Chats werden vom Entwickler benannt; sie nennen in Einträgen den Strangnamen und benennen nichts um.

## Stränge (Chats) – seit 10.11.2026
**Seit 30.11.2026:** Die App ist eingefroren (Branch `einfrieren/v0-2026-11-30`, Kopie `archiv/einfrieren-2026-11-30/` im Ordner), Designphase bis Release v0.1. Der Umbau auf eine modulare Struktur läuft nur im Strang `INCIheinz-Fundament` (`AUFTRAG_FUNDAMENT.md`); andere Stränge bauen bis dahin nichts Neues auf dem alten Aufbau ohne Absprache.
Das Projekt wird in Strängen entwickelt, jeder Strang hat einen eigenen Chat. Chat-Namen: `INCIheinz` (Root: Grundgerüst, Datenmodell, Querprüfung), `INCIheinz-<Strang>` (zum Beispiel `INCIheinz-Rezeptbuch`, `INCIheinz-Katalog`), `INCIheinz-Fix-<Thema>` (Korrekturen).
- **Register:** Die Tabelle „Stränge (Chats)“ in `INCI-App-Projekt/STAND.md` (nur im Ordner) listet jeden Strang mit Chat-Name, Inhalt, Stand. Daneben liegt je Strang eine Datei `INCI-App-Projekt/AUFTRAG_<STRANG>.md` (Rolle, Zuständigkeit, Dateien, nächste Aufgaben, was nicht anzufassen ist). Nennt der Entwickler im neuen Chat nur den Strangnamen, liest der Chat diese Zeile und den Auftrag und weiß damit seine Rolle.
- Standard: nacheinander. Erst baut ein Chat, dokumentiert und pusht, dann der nächste. Gleichzeitig nur, wenn die berührten Dateien verschieden sind und jeder Chat seine Zeile unter „Aktive Arbeit“ hat.
- Das Grundgerüst (Datenmodell `S`, `header()`, `draw()`, `back()`, Sicherung, Build, `i18n7.py`-Verfahren) ändert nur der Root-Chat oder ein Chat mit ausdrücklicher Freigabe des Entwicklers. Berührt ein Vorhaben das Grundgerüst oder einen fremden Strang, meldet der Chat das und fragt, bevor er baut.
- Katalogdateien ändert nur der Strang `INCIheinz-Katalog` (oder ein Chat mit ausdrücklicher Freigabe, dann in STAND.md vermerken).
- Korrektur-Chats (`INCIheinz-Fix-<Thema>`) beheben nur das gemeldete Problem, ergänzen einen Eintrag in `ENTWICKLUNGSVERLAUF.md` und ändern keine Struktur.
- Entsteht ein neuer Strang, trägt der Chat ihn in die Tabelle ein und legt `AUFTRAG_<STRANG>.md` an.

## Arbeitsweise für Modul-Chats (verbindlich)
**Start:**
1. `INDEX.md` (Wurzelordner Toolsbyclaude) lesen, dann `INCI-App-Projekt/STAND.md` (Aktive Arbeit, Stränge, Nächste Aufgaben), dann `INCI-App-Projekt/ENTWICKLUNGSVERLAUF.md` und, falls vorhanden, `AUFTRAG_<STRANG>.md`.
2. Repo `PythonHeinz/INCIheinz-app` per `add_repo` mit Zugriff „push“ anhängen, klonen, `git pull` und `git log`. Die PC-Kopie `INCI-App-Projekt/repo/` wird nur gelesen und per `git pull` aktualisiert, nie von Hand geändert (sonst Konflikte); sie hat keinen Push-Zugang.
3. Im angehängten Repo bauen mit `src/build.sh`; testen (Playwright, Beispiele in `src/tests/`); `index.html` in die Repo-Wurzel kopieren (siehe Fallstricke); am Ende selbst nach `main` pushen. Danach am PC in `INCI-App-Projekt/repo/` `git pull` (einmal `device_request_delete_permission` für den Ordner, sonst bleiben Sperrdateien in `.git`).

**Während der Arbeit:**
- Genau ein Chat baut zur selben Zeit (Absprache des Entwicklers).
- Ein Modul ändert bestehende Seiten nur über deklarierte Stellen: neuer Tab, neuer Menüeintrag, neue Datenfelder. Alles andere ist ein Eingriff ins Grundgerüst und wird in `STAND.md` unter „Berührt Grundgerüst“ gemeldet.
- Neue Daten eines Moduls müssen in Sicherung/Wiederherstellung, Import/Export (falls sinnvoll) und Statistik berücksichtigt werden; neue Texte in `i18n7.py` (EN/ES).
- Designprinzipien aus `ENTWICKLUNGSVERLAUF.md` einhalten; keine Wirk-/Gesundheitsversprechen.
- **Landkarte pflegen (verbindlich, beschlossen 07.11.2026):** Wer eine Ansicht, ein Menü oder ein Datenfeld ändert, dokumentiert das im selben Commit in `src/APP_LANDKARTE.md` (Pfad, Zweck, Elemente, Datenfelder; implementierungsneutral). Die Landkarte ist die Grundlage für den späteren KI-Guide (`src/KI_KONZEPT.md`).

**Ende:**
1. `INCI-App-Projekt/STAND.md`: Modulstatus (fertig / offen / nächster Schritt), letzter Commit, Datum, Abschnitt „Berührt Grundgerüst“.
2. Neue Entscheidungen in `ENTWICKLUNGSVERLAUF.md` (Ordner und Repo `src/`) ergänzen.
3. Zeile in `INDEX.md` aktualisieren; `UEBERGABE.md` im Ordner und im Repo gleich halten.
4. Stand des eigenen Strangs in der Tabelle „Stränge (Chats)“ in `STAND.md` aktualisieren. `STAND.md` und `AUFTRAG_*.md` liegen nur im Ordner (über die Desktop-Verbindung schreiben), `UEBERGABE.md` und `ENTWICKLUNGSVERLAUF.md` zuerst im Repo ändern und pushen, dann per `git pull` in die Kopie holen und mit `cmp` auf Gleichheit prüfen.
5. Der Entwickler meldet „Strang X fertig“ im Root-Chat „INCIheinz“; dort erfolgt die Querprüfung (Navigation, i18n, Sicherung, Statistik).

## Testdaten (Rezeptbuch) und Katalog 1.1.0 – 2026-11-05
- Katalog 1.1.0: +14 Rohstoffe (K1032–K1045; z. B. Joghurtpulver, Reismehl, Inulin, Maltodextrin, Calciumchlorid, Erythrit, Lactobionsäure, Magnesiumascorbylphosphat, Hydrolysiertes Erbsenprotein, Phytosphingosin, Wiesenschaumblumenöl, Crambeöl, Buritiöl, Kokoswasser), alle „ungeprüft“, INCI aus Fachwissen, nicht belegt. Quelle: Abgleich der Rohstoffe aus Buch (Käser) und humblebee-Enzyklopädie mit dem Katalog; er deckte fast alles schon ab. Aus den Quellen wurden nur Rohstoffnamen genutzt, keine Rezepte und Texte.
- Neuer Build-Schritt: build_netlify.py bettet die CAT-Liste jetzt aus src/katalog_master.json ein (vorher aus der alten index.html).
- Testdaten: 27 eigene Beispielrezepte (src/testdaten/gen.py → src/proto/testdaten.js, js20.js). Mehr › Einstellungen (nur Expertenmodus) › „Testdaten laden“ / „Testdaten entfernen“. Lädt Rezepte (Version 1, Hinweis „nicht geprüft, nicht zum Nachmischen“) und die nötigen Rohstoffe in üblichen Packungsgrößen (Markierung demo:true bei Rohstoff, demo:Schlüssel beim Rezept); vorhandene Rohstoffe bleiben, nur fehlende Dichte wird ergänzt. Rückgängig-Leiste vorhanden. Test: src/tests/t60.js (alle Rezepte mischbar, INCI vollständig, Entfernen, Rückgängig).
- Nie automatisch für normale Nutzer geladen.

## QA-Auswertung Rezeptbuch (06.11.2026)
Aus einem externen Bericht (Video-Auswertung) übernommen: Mischbar-Logik (Menge eingetragen = verfügbar, solange sie reicht; fehlende Dichte zählt nicht als „nicht vorhanden“, Hinweis mit Eintrag per Tipp in Rezeptansicht, Werkbank und Abschluss; Zustand „Menge offen“ nur wenn gar keine Menge eingetragen ist; Wasser frei), Filter-Chip „Mischbar“ entfernt (Tab bleibt), Ziffern mit tabular-nums, Hinweis-Modul startet mit „Achtung“ (Chips Achtung/Tipp/Sicherheit), Modulkarte mit Icon-Leiste ▲ ▼ 🗑 (44 px) und „+“ zum Einfügen an Ort und Stelle, Auto-Häkchen und Enter-Weiterschalten in der Werkbank, Lagerabzug standardmäßig aus wenn nichts abziehbar, Mehr-Menü im Rezeptbereich (Rezeptbuch drucken, Rezepte sichern), kompakte Versionsliste mit Aufklappen, Speichern-Dialog mit einklappbarer Notiz.
Verworfen: „In aktueller Version überschreiben“ (widerspricht der Versionierung: jedes Speichern = neue Version), Bottom-Bar auf 3 Tabs, Anker-Schloss (Anker-Rechner existiert, Mengenfelder nur sichtbarer gemacht). Die Charge-Notiz war entgegen dem Bericht schon editierbar; eingewogene Mengen bleiben bewusst gesperrt. Test: src/tests/t62.js.

## Regeln für Änderungen (Mehrere Chats)
Vor der ersten Änderung: `git pull`, `git log`, STAND.md Abschnitt „Aktive Arbeit“ lesen; bei Eintrag unter 24 Stunden oder berührtem Fremdmodul den Nutzer fragen. Eigene Zeile in „Aktive Arbeit“ eintragen und sofort committen. Nach der Änderung: `src/APP_LANDKARTE.md` (bei geänderter Ansicht, Menü oder Datenfeld), ENTWICKLUNGSVERLAUF.md, STAND.md (Zeile entfernen, Nächste Aufgaben anpassen), UEBERGABE.md, INDEX.md pflegen, pushen, im Projektordner `git pull`. Nur ein Chat baut gleichzeitig; Katalogdateien nie parallel ändern.


- Charge: optionale Felder `c.k` (Kriterien 1 bis 5: kons, duft, aus, haut) und `c.bew[]` (Nachbewertungen {id,date,stars,k,note}), angelegt in js32.js. Liste zeigt die Sterne der jüngsten Nachbewertung.


- KI: Aufrufe nur über `kiCall()` (js33.js), das ohne geprüften Schlüssel 'aus' wirft. Schlüssel/Modell nie in S. Wissensdateien liegen in `wissen/` (aus dem Build erzeugt, nicht von Hand ändern). Testsatz-Chargen tragen `demo:'ki'`, Testpreise `demo:1`; beim Entfernen werden sie wieder gelöscht.


- Auffälligkeiten: `ausData()` in js35.js ist rein lesend und die Grundlage, die die KI später nur erklärt. Neue Regeln dort ergänzen und in t103 absichern. Optionales Feld `S.ausTol` (Toleranz Einwaage in g).


- Rechnungen: Preise gehen als `bezug` mit `datum` = Rechnungsdatum und `src` in den Preisverlauf, der Bestand bleibt unberührt. Erfasste Rechnungen stehen in `S.inv` (Doppelerkennung). Vor jedem Senden an die KI läuft `kiFilter` (js37.js); neue Sendewege müssen ihn benutzen und dem Nutzer den Text zeigen.

- Rezept-Chat (js39): Werkzeuge der KI lesen und rechnen nur, Schreiben nur über Karten-Buttons nach Tippen. Seifenmengen kommen immer aus chSoapCalc (Port von seiCalc); ändert sich seiCalc, chSoapCalc angleichen. Nutzerregeln S.kiRegeln stehen im Systemprompt nur unter den Master-Regeln; neue Prüfmuster in KR_BAD (js40).
- Bilder an die KI nur über opts.images (verkleinert per kiShrink, höchstens 5), nie speichern. Nav braucht z-index 10 über den Sticky-Spalten der Lagerliste.
- Datenblatt-Werte (prodExt): neue Artikelfelder nur über PX in js41.js und prodExt in js37.js ergänzen; Werte nie ohne Haken in der Vorschau übernehmen.
- Übersetzungsspeicher S.tm: Fremdsprachige KI-Importe liegen im Original in den Rezeptdaten, Anzeige in der App-Sprache über tmGet in der Sprachschicht (patch4.py). Neue Anzeigewege müssen Text als Textknoten rendern, sonst greift die Übersetzung nicht (zum Beispiel Druckfenster).
- Übersetzungen: freie Rezepttexte bleiben im Original, Anzeige in anderen Sprachen kommt aus S.tm. Neue Anzeigen/Exporte müssen Texte aus d.* über den Textknoten-Weg (tmGet) oder direkt über tmGet(text) ausgeben. d.lang = Originalsprache, S.mut = Zielsprache.

- Dokumentsprache (js44.js): DOCL + withLang; PDF-Texte laufen über TT in T/pdfWrap, HTML-Druck über DOMParser+trWalk. Im Script nie das Literal '</body>' schreiben. Artikel-KI: kiProdSys() statt KI_PROD_SYS verwenden (Ausgabesprache = S.mut), name_original → Notiz.

- Auslieferzustand (js46): `seed()` liefert in echten Browsern ein leeres Lager mit 27 Beispielrezepten (`bsp`, keine Käser-Rezepte, ungeprüft). Playwright (navigator.webdriver) bekommt das alte Beispiellager, damit die Tests t83–t119 laufen; localStorage `inciheinz-fresh` erzwingt den Auslieferzustand (t120). KI-Fenster im Rezeptbuch nur über `sheetRzKi()`; `sheetRzImport()` ohne Argument ist das klassische Fenster.

- Import-Bestätigung (js47): Marker `z.imp/p.imp/m.imp` leben nur im Editor-Entwurf (`RE.d`) und werden in `rzClean` entfernt; neue Wege, die Entwürfe aus Importen öffnen, rufen `rzMarkImp(d)` vor dem Öffnen auf. Zutatenzeilen (Phase und Kopfliste) öffnen dasselbe Menü `rzZMenu`; Schnellanlage `rzRawMake` (nur Name, `unk=true`). Neue sichtbare Texte stehen am Ende von `i18n7.py`.
- Regal-Check (js50.js): „offen“ = Rohstoff ohne `i.cid` und ohne `i.eig` (als eigener bestätigt). Startseite zeigt Karte mit Zahl bzw. „Alles zugeordnet“, Kategorien „n offen“; in der Kategorie stehen offene Rohstoffe oben (antippen → `ckLinkSheet`: Katalogtreffer wählen, „Bleibt eigener Rohstoff“, Rohstoff öffnen); jeder Lagerartikel hat „Öffnen“. `ckLinkDo` verhindert doppelte Katalogzuordnung.
- Lagerliste (js51.js, nur Listenansicht `.tr`): Tag „ohne Katalog“ (kein `i.cid`, nicht `i.eig`) bzw. „eigen“; verknüpfte Rohstoffe ohne Tag. Link „Symbole erklärt“ unter dem Lager öffnet die Legende (`lgLegend`: leer, knapp, Einkaufsliste, läuft ab, Menge offen, Katalog-Tags). Das gestrichelte Kreissymbol heißt „leer“ (Bestand 0), nicht „nur Text“.
- Import-Entwurf: unbestätigte Einträge sind orange (`#C2570C` in js47.js, Klassen `.imp`), Banner „n Einträge noch nicht bestätigt“. Zutatenkopf (`rzRefRows`) zeigt `rzKatOf(z)`; `z.kat` ist ein KI-Vorschlag aus `rzKiLok` (js42, Kategorie wörtlich aus der Katalogliste, ungeprüft). Wassernamen-Regex enthält jetzt auch h2o.
- Entflechtung Stufe 2: Namen, die an mehreren Stellen gesetzt werden oder die Tests überschreiben (`dlFile`, `mk`, `scan`, `closeSheet`, `sheetClear`, rund 90 Zustandsnamen), leben in `Z` (`Z.name`), nicht als Import; die Fassade `window.<Name>` ist für Zustandsnamen les- und schreibbar, für alle anderen nur lesbar (Tests dürfen Funktionen nicht mehr überschreiben, außer die in `zustand_zusatz` der `module.json`). Wird ein Zustandsname in zwei Dateien definiert, setzt nur die spätere (Ladereihenfolge der Zwischenstufe) den Wert (z. B. `sheetClear` = `freshAsk` aus js46). Zyklen werden mit Haken (`HK.name`, Eintrag `haken` in `module.json`, Anmeldung `HK.name=name` im unteren Modul) gebrochen: heute `draw` → `rzView`, `rzVerl`, `rzMisch`, `rzChg`.
