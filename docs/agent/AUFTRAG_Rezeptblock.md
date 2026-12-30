# AUFTRAG Rezeptblock (Strang AIUIheinz-Rezeptblock)

Angelegt 29.12.2026 im Root-Strang, Wunsch und Freigabe des Entwicklers (29.12.2026, Name „Rezeptblock“). Startsatz: „AIUIheinz-Rezeptblock: nach `docs/agent/AUFTRAG_Rezeptblock.md`.“ Lies zuerst `docs/agent/UEBERGABE.md`, `TECHNIK.md`, `docs/agent/NEUES_WERKZEUG.md` (falls vorhanden; Regeln für neue Werkzeuge), `docs/DESIGN.md`, `docs/LOKALE_MODELLE.md` und `docs/OLLAMA_UND_MODELLE.md`.

**Zuschnitt:** neues Werkzeug `tools/rezeptblock/`. INCIheinz (`tools/inciheinz/`, besonders `js/ki.js`, `src/KI_SCHNITTSTELLE.md` und die Foto-Einlesung „Rezept aus Foto“), `lib/providers.js` (Bildeingabe `images`, `vision()`), `lib/shared/kosten.js` und `lib/embed/` werden **nur gelesen und benutzt**. Jede Änderung daran, auch ein Eintrag in deren Menüs, **nur nach Rückfrage** beim Entwickler. Berührt das Vorhaben das Fundament, vor Beginn „Aktive Arbeit“ lesen, eigene Zeile eintragen, pushen.

## Ziel (Entwickler 29.12.2026)
Ein **einfacher, schneller Assistent**, der **handschriftliche Notizzettel per Foto** einliest (ein Zettel oder mehrere), den Inhalt mit KI **in Module gliedert** und mit **Titel** versieht, und alles in einem **Gedächtnis** (lokaler Speicher) ablegt, damit die Notizen **wiedergefunden** werden. Vorrangig für **Naturkosmetik-Rezepte**, ebenso für **Kochrezepte**. Fällt ein Zettel anders aus (z. B. Bedienungsanleitung), gliedert die KI ihn trotzdem sinnvoll und kennzeichnet die Art. **Kein Abgleich mit Rohstoffen, kein Rechnen.** Eine Übergabe an INCIheinz als rechenbares Rezept ist **später und optional**, nicht Teil dieses Auftrags.

## Beschlüsse
1. **Eingabe nur Foto:** Kamera oder Auswahl aus der Galerie, **mehrere Fotos werden zu einer Notiz** (Reihenfolge änderbar, einzelne Fotos entfernbar). Verkleinern vor dem Senden wie bei INCIheinz (`kiShrink`, höchstens 1600 px), Wiederverwendung nur, wenn sauber trennbar; sonst schlank neu bauen. Kein Texteingabe-Import in diesem Auftrag.
2. **Original zuerst:** Das **Foto bleibt gespeichert** (auf dem Gerät) und daneben der **vom Modell gelesene Rohtext**. Die gegliederte Fassung entsteht daraus. Alle **Zahlen und Mengen übernimmt der Code unverändert** aus dem gelesenen Text, das Modell rechnet, rundet und ergänzt nichts. Unleserliches wird als „?“ markiert, nie geraten.
3. **Gliederung (Modell klassifiziert, Code prüft):** JSON-Ausgabe mit `titel`, `art` (`kosmetik` | `koch` | `anleitung` | `sonst`) und `module[]` (je `name`, `zutaten[]` mit `menge`, `einheit`, `name` als Text wie gelesen, `schritte[]`, `notiz`). Üblich: Fettphase, Wasserphase, Wirkstoffe, Zubereitung; bei Kochrezepten Zutaten, Zubereitung; bei anderen Zetteln freie Abschnitte. Der Code prüft das Schema, verwirft Ungültiges mit klarer Meldung und zeigt den Rohtext als Rückfall, wenn die Gliederung misslingt.
4. **Prüfen und korrigieren:** Nach dem Einlesen sieht der Entwickler **Foto und Ergebnis nebeneinander bzw. untereinander** (Handy), kann Titel, Art, Module, Zutaten und Schritte **von Hand ändern, verschieben, löschen oder neu zusammenfügen** und dann speichern. Nichts wird ohne Bestätigung gespeichert; Verwerfen ist jederzeit möglich.
5. **Gedächtnis:** eigener Speicher (IndexedDB, Schlüssel nur dieses Werkzeugs, Fotos als Blob), **nur auf dem Gerät**, nie im Repo; in der Sicherung nur auf ausdrückliche Wahl. Suchen: **Wortsuche** über Titel, Zutaten, Schritte, Rohtext (ohne Modell, Muster `lib/hilfe/rank.js`), Filter nach Art und nach Schlagwörtern (die KI schlägt 2 bis 5 vor, Entwickler ändert). **Suche nach Bedeutung** über `lib/embed/` ist ein **späterer, zuschaltbarer** Schritt, kein Muss.
6. **Kein Schreiben in andere Module:** keine Verbindung zu `inciheinz`-Daten, Rohstofflager oder INCI-Listen. Ein späterer Knopf „An INCIheinz übergeben“ ist **nicht Teil dieses Auftrags**; dafür vorab nur ein sauber dokumentiertes Austauschformat (`docs/agent/AUFTRAG_Austausch.md` lesen), wenn der Entwickler es verlangt.
7. **Modell und Mauer:** Bildverständnis über `lib/providers.js` (`vision()`, `images`). Ohne Haken „Online erlauben“ **keine Anfrage nach außen**; Cloud nur nach Haken, mit Hinweis **was das Gerät verlässt** (die Fotos) und **Kostenschätzung**, danach tatsächliche Kosten (aus Anbieterangaben, sonst „Preis unbekannt“), **keine harte Sperre**. Ein lokales Modell ohne Bildverständnis wird nicht angeboten (`NO_VISION` sauber abfangen). Ob lokal gute Handschrifterkennung am Pixel möglich ist, ist **offen**: in Schritt 0 klären, Messung am Gerät durch den Entwickler.
8. **Datenschutz:** Fotos von Handschrift können Persönliches enthalten. Vor dem ersten Cloud-Aufruf steht ein kurzer Satz; die ZDR-Option des Anbieters (`provider.zdr`) wird angeboten, wenn der Anbieter sie kennt.
9. **Das Modell liest und gliedert, der Code zählt, prüft und speichert.** Alle Parameter bleiben von Hand regelbar (Modell, Temperatur, Bildgröße).
10. **Oberfläche:** mobile-first (Pixel 9 Pro rund 426 × 803 px), EN und DE, Designregeln `docs/DESIGN.md`. Hauptansicht: **Liste der Notizen** (Suche oben, Filter, großer Knopf „Zettel fotografieren“). Ablauf **Foto, Einlesen, Prüfen, Speichern** in wenigen Schritten, kein Assistent mit vielen Seiten. Destruktive Aktionen (Löschen) zurücknehmbar oder mit Bestätigung. Export einer Notiz als Markdown und Foto-Anzeige im Vollbild.
11. **Name:** „Rezeptblock“ (Entwickler), Ordner `tools/rezeptblock/`, Werkzeug-Id `rezeptblock`. Hub-Eintrag nur nach Rückfrage.

12. **Ordner (Entwickler 29.12.2026):** Notizen liegen in einer Ordnerstruktur (z. B. „Sonja Rezepte“, Unterordner mit „/“). Schritt 1: Feld je Notiz und gruppierte Liste (gebaut); Schritt 2: Ordner umbenennen und Notizen verschieben.
13. **Gliederung über Zeilennummern (29.12.2026, Entwickler einverstanden):** zwei Aufrufe (abschreiben, dann zuordnen); das Schema aus Beschluss 3 beschreibt die gespeicherte Form.

14. **Buchseiten (Entwickler 29.12.2026, 21:10):** auch gedruckte Seiten aus Büchern und Heften; der ganze Text samt Anleitung wird automatisch übernommen und gegliedert.

15. **Oberfläche und Austausch (Entwickler 29.12.2026, 23:11):** schlanke Arbeitsfläche mit direkt editierbaren Zeilen statt Karten; nur im Rezeptblock eigene Kopfzeile ohne EN/DE (Sprache in den Einstellungen) und kein Pillen-Stil für Listen; Gemini-Schlüssel dort eintragbar (gemeinsames `heinz_keys`); JSON-Export/-Import. Offen: Mengen skalieren, Installation auf einem zweiten Gerät.

16. **Mengen skalieren (Entwickler 30.12.2026, 09:49):** hebt „kein Rechnen/Skalieren“ auf. Der Code rechnet nur für die Anzeige, der Zettel bleibt unverändert; zweite Mengenspalte wird mit erfasst. Kein Umrechnen zwischen Einheiten. Portierung auf andere Geräte erst, wenn das Werkzeug fertig ist.

17. **Zwei Rezepte je Zettel und neue Mengen (Entwickler 30.12.2026, 10:06):** Teilen wird angeboten, nie von selbst ausgeführt; umgerechnete Mengen lassen sich speichern, ohne eine vorhandene Spalte zu überschreiben.
18. **Text oder Link als Quelle (Entwickler 30.12.2026, 15:19):** neben Kamera und Galerie. Text aus der Zwischenablage oder eine Adresse; die Seite holt der vorhandene `POST /api/seite` (nur mit „Online erlauben“), ihr Text steht zum Kürzen im Feld, erst „Gliedern“ schickt ihn an das Modell. Notiz ohne Foto, Feld `quelle`.
19. **Schnellerfassung und Warteschlange (Entwickler 30.12.2026, 16:01):** Schalter auf der Startseite, anfangs aus. Jedes Foto = eine Notiz (bzw. Text nach „Gliedern“), Warteschlange in der IndexedDB (`_q…`), gelesen nacheinander, solange die Seite offen ist; gespeichert mit `ungeprueft`. Fehler halten die Schlange an, Eintrag bleibt.

## Schritte (nach jedem Schritt Zwischenstand an den Entwickler)
### Schritt 0: Prüfen und vorlegen
- Was liefert INCIheinz bei „Rezept aus Foto“ heute (Aufbau, Prompt, JSON, Fehlerfälle) und was davon ist ohne Umbau wiederverwendbar? **Zuschnitt vorlegen, bevor gebaut wird.**
- Welche Modelle des Entwicklers können Handschrift (Bildverständnis laut `vision()`, Kosten je Foto)? Lokale Kandidaten laut `docs/OLLAMA_UND_MODELLE.md` nennen, ohne etwas Gemessenes zu behaupten.
- Speichergröße: Fotos in welcher Größe und Qualität, wie viele Notizen passen (IndexedDB-Grenzen am Handy).

### Schritt 1: Foto, Einlesen, Prüfen, Speichern
- Werkzeug und `tool.json`, Foto(s) aufnehmen, verkleinern, Einlesen (Rohtext plus Gliederung als JSON), Schemaprüfung, Prüfansicht mit Bearbeitung, Speichern. Tests mit **simuliertem Server** (Google/OpenRouter/Ollama simuliert) und **erfundenen Zetteln**: Erfolg, ungültiges JSON, Modell ohne Bildverständnis, Fehler beim Senden, mehrere Fotos, „Online erlauben“ aus.

### Schritt 2: Gedächtnis und Suche
- Liste, Wortsuche, Filter nach Art und Schlagwort, Detailansicht mit Foto, Bearbeiten, Löschen, Export einer Notiz als Markdown, Wiederaufnahme nach Neustart.

### Schritt 3: Qualität und Kosten
- Entwickler liest echte Zettel (Naturkosmetik, Kochen, ein Fremdfall) mit verschiedenen Modellen; Ergebnis (Lesefehler, Kosten, Dauer) trägt er ein, Root überträgt es in die Doku. Kostenanzeige und Hinweis nachschärfen.

### Schritt 4: Handbuch und Handytest
- Handbuch-Seite (Was geht in die Cloud, Kosten, Original zuerst), Handytest vorbereiten (ein Zettel, mehrere Fotos, unleserliche Stelle, ohne „Online erlauben“, Modell ohne Bildverständnis, Suche, Löschen).

## Nicht in diesem Auftrag
Abgleich mit Rohstoffen oder INCI-Listen; Rechnen, Skalieren oder Umrechnen von Mengen; Übergabe oder Import in INCIheinz; Texteingabe oder Datei-Import als Quelle; Bedeutungssuche (Embedding) als Pflicht; Cloud-Sicherung der Notizen; Teilen oder Veröffentlichen; Umbau von INCIheinz, `lib/providers.js` oder `lib/embed/`.

## Abschluss
Tests grün (`bash tests/run_all.sh`), `ENTWICKLUNGSVERLAUF.md`, `STAND.md`, `TECHNIK.md` (Ablage der Fotos, Schema der Gliederung, Bildverkleinerung, Kosten) und Handbuch ergänzen, Zeile unter „Aktive Arbeit“ entfernen. Sag dem Entwickler, was am Handy zu prüfen ist, und dass bis dahin alles nur simuliert getestet ist.
