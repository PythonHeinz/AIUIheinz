# AUFTRAG Bildstudio (Strang AIUIheinz-Studio)

Angelegt 30.11.2026 im Root-Strang nach Beschreibung des Entwicklers (18:18). Startsatz: „AIUIheinz-Studio: nach `docs/agent/AUFTRAG_Studio.md`.“ Das Werkzeug heißt **Bildstudio**, id `studio`, Ordner `tools/studio/` (heute `status: placeholder`, 29 Zeilen). Regeln für Werkzeuge: `docs/agent/NEUES_WERKZEUG.md` (Insel, eigene IndexedDB `heinz_studio`, keine Importe aus anderen Werkzeugen). Konzept: `docs/KONZEPT.md` 20.3 (Bildstudio folgt, wenn die Unterhaltungsansicht nicht reicht), Auftrag `AUFTRAG_Bild.md` (Adapter, Kosten, Kennzeichnung, Plätze).

## Ziel (Entwickler)
Das Bildstudio ist die **Werkbank für Bilder**, getrennt vom Gespräch: Bild lesen und erzeugen geht im Dashboard und im Heinz Chat schon; das Studio kann mehr und gezielter.
1. **KI über eigene Fotos** vom Handy laufen lassen (Stapel: beschreiben, Schlagwörter, Klassifizieren, auslesen).
2. **Erweiterte Bilderzeugung und -bearbeitung** in einem eigenen Bearbeitungsfenster: Format und Auflösung konkret vorgeben, Varianten, Wiederholen, Bild plus Anweisung.
3. **Bildformate und ihre Verarbeitung:** Import und Export möglichst vieler Formate, Einstellungen zu Farbe, RAW und Ähnlichem.
4. **Metadaten (EXIF)** auslesen, anzeigen, entfernen, verarbeiten, auch mit KI.
5. **Preise** für Verarbeitung und Erzeugung in jedem Schritt sichtbar (wie im Chat, Pflicht).
6. **Später:** kleine Werkzeuge, um **Vektorformen und Texte** über das Bild zu legen.
7. **Rezepte (Workflows) auf einen Knopf:** Ketten aus Schritten, zum Beispiel lokal lesen → lokal beschreiben → Cloud-Modell überarbeitet; „alle Autos freigestellt ausschneiden“.

## Leitregeln
- **Das Modell erkennt, beschreibt und bearbeitet; Maße, Formate, Zählen, Rechnen, Dateien und Kosten macht der Code.** Ein Rezept ist Daten (JSON), kein Programm des Modells.
- **Offline zuerst:** jeder Schritt zeigt, ob er lokal oder in der Cloud läuft; Cloud nur mit „Online erlauben“, Hinweis „Das Bild verlässt das Gerät“, Kostenschätzung **für die ganze Kette vor dem Start**, tatsächliche Kosten danach, Summe je Projekt (`lib/shared/kosten.js`, Mauer in `lib/providers.js`).
- **Kennzeichnung erzeugter und bearbeiteter Bilder** („KI-erzeugt · Modell“, Metadaten des Anbieters nie entfernen), wie in `AUFTRAG_Bild.md`.
- **Originale bleiben unverändert**; jedes Ergebnis ist eine neue Datei mit Verweis auf das Original und das Rezept (Herkunft).
- **Wiederverwenden statt neu bauen:** `lib/shared/bild.js`, `medien.js`, `erzeugen.js`, `kosten.js`, `HeinzProviders` (`P.generate`, `P.imageModels`, `mediaCan`). Was fehlt, steht unten unter „Voraussetzung im Fundament“.
- Bibliotheken nur nach Rückfrage, lokal im Werkzeugordner mit Lizenz und Version (kein CDN, keine Anfrage nach außen).

## Voraussetzung im Fundament (nicht dieser Strang)
**Bild bearbeiten (Bild plus Anweisung) fehlt in `lib/providers.js`** (`AUFTRAG_Bild.md`: „nicht gebaut“). Das ist ein Eingriff ins Fundament und gehört in den **Strang AIUIheinz-Bild als Schritt 3b** (`P.edit` für Google, OpenRouter, OpenAI-kompatibel; Kosten, Kennzeichnung, Mauer wie `P.generate`). Das Studio startet Phase 3 erst, wenn `P.edit` steht. Berührt das Studio sonst `lib/`, `server.py`, Hub, Dashboard oder Heinz Chat, meldet es das, baut nichts und fragt (Hub: nur `AREAS` und `tool.json`, wie bei jedem Werkzeug).

## Phasen
Nach jeder Phase Zwischenstand und Handytest; nichts als am Gerät geprüft melden, was nur simuliert lief.

### Phase 0: Inventur (kein Bau)
Vorhandenes in `lib/shared/bild.js`, `medien.js`, `erzeugen.js`, `kosten.js`, `HeinzProviders`, `capabilities.json` und im Dashboard/Heinz Chat lesen; Liste „wiederverwendbar / fehlt“; Entscheidungsvorlage zum **Speicher** (eigene Datenbank `heinz_studio` für Projekte und Ergebnisse, Bilder des Chats und Dashboards als **Verweis auf den gemeinsamen Medienspeicher** lesen; Fundamentgrenze klären, vorher fragen); Gerätegrenzen am Pixel 9 Pro (Größe der Bilder im Arbeitsspeicher, Canvas-Grenzen). Ergebnis in `docs/agent/STUDIO_INVENTUR.md`, danach Rückfrage an den Entwickler.

### Phase 1: Gerüst, Bibliothek, Formate, Metadaten (ohne KI)
- Hub-Eintrag aktivieren (`tool.json` Status `beta`, `AREAS`), Seitengerüst mit Reitern: **Bibliothek · Bearbeiten · Rezepte · Einstellungen**; EN und DE.
- **Import:** mehrere Fotos aus Galerie oder Kamera, Ziehen entfällt am Handy; Ordner nur, soweit der Browser es erlaubt. Formate, die der Browser selbst dekodiert (JPEG, PNG, WebP, GIF, BMP, SVG, AVIF je nach Gerät) zuerst; **HEIC/HEIF, TIFF, RAW (DNG, CR2, NEF, ARW …)** brauchen lokale Dekoder (WASM-Bibliotheken, zum Beispiel libheif, LibRaw) und werden **als eigener Schritt mit Rückfrage** vorgeschlagen (Größe der Bibliothek, Lizenz, Leistung am Handy), nicht einfach eingebaut. Erst prüfen, was Chrome auf dem Pixel schon kann (Pixel liefert JPEG, HEIC je Einstellung, DNG je Einstellung).
- **Export:** Format (JPEG, PNG, WebP, …), Qualität, **Auflösung und Seitenverhältnis konkret** (Pixel, Prozent, Langkante, Zuschnitt), Dateiname, einzeln oder Stapel (ZIP über die vorhandenen Zip-Module, falls importierbar; sonst Rückfrage), Metadaten behalten oder entfernen.
- **Farbe:** Helligkeit, Kontrast, Sättigung, Weißabgleich, Zuschneiden, Drehen, Skalieren (Canvas, verlustarm, Original unverändert); Farbprofil (sRGB, Display P3) **nur anzeigen und beim Export benennen**, Umrechnung nur nach Rückfrage und Messung.
- **Metadaten:** EXIF/IPTC/XMP lesen und tabellarisch anzeigen (Kamera, Zeit, Brennweite, Belichtung, Ort); **Ortsdaten sichtbar markieren**; entfernen, einzelne Felder löschen oder ändern (nur auf Kopien); Export der Metadaten als JSON/CSV. Bibliothek (eigener kleiner Parser oder lokal gebündelte Bibliothek, Rückfrage).
- Tests mit kleinen Testbildern im Repo (Playwright), Metadaten, Export, Stapel, Größenbegrenzung; Hub zeigt das Werkzeug; `bash tests/run_all.sh` grün.

### Phase 2: KI über eigene Fotos (Stapel)
- Auswahl mehrerer Fotos, Aufgabe wählen: **beschreiben, Schlagwörter, klassifizieren nach eigenen Etiketten, Text lesen (Beleg, Schild), Objekte zählen und benennen**; Ergebnis als **Tabelle** (eine Zeile je Foto: Dateiname, EXIF, Beschreibung, Schlagwörter) mit Export (CSV, JSON, Markdown) und in die Zwischenablage.
- **Lokal zuerst** (Platz „Bild lesen“ aus der Konfiguration, LiteRT-LM/Gemma oder Ollama), Cloud zuschaltbar je Lauf (Gerät/Wolke wie im Chat, `lesenWolke`), Kostenvorschau für den Stapel, **Abbrechen, Pause, Fortsetzen** (Strategie wie im Werkzeug Filter: ein Foto je Anfrage, Fortschritt gespeichert, Fortsetzen nach Neuladen; Entwurf-Baustein `lib/shared/entwurf.js` nutzen).
- **Metadaten mit KI:** EXIF-Werte plus Beschreibung ergeben Titel, Schlagwörter, Ordnungsvorschlag („nach Ort und Datum gruppieren“); Zählen, Sortieren und Gruppieren macht der Code, das Modell liefert nur Beschriftung und Einordnung.
- **Datenschutz:** Fotos mit Personen: keine Gesichtserkennung und keine Identifizierung von Personen ohne ausdrücklichen Beschluss (Konzept 20.7); die Aufgabe „Personen beschreiben“ nur allgemein („zwei Erwachsene, ein Kind“), nie namentlich; Hinweis vor dem Senden in die Cloud.

### Phase 3: Erzeugen und Bearbeiten im Bearbeitungsfenster (braucht `P.edit`)
- Eigenes Fenster: Prompt, optional **Referenzbild(er)**, Modell/Engine (Plätze aus der Konfiguration oder frei), **Format und Auflösung konkret** (soweit das Modell sie kennt; sonst Zielgröße als Nachbearbeitung durch den Code, mit Hinweis), Seitenverhältnis, Anzahl, Startwert (wenn der Anbieter einen kennt), Negativ-Prompt (wenn er ihn kennt).
- **Varianten, Wiederholen mit anderem Startwert, Vergleich nebeneinander**, Verlauf je Projekt (Prompt, Modell, Kosten, Ergebnis), Favoriten, Galerie aller erzeugten Bilder (inklusive derer aus Dashboard und Heinz Chat, soweit Phase 0 es erlaubt).
- **Bearbeiten:** Bild plus Anweisung (Hintergrund ändern, Objekt entfernen, Stil, Ausschnitt erweitern); nur Modelle, die es laut Anbieter können (`mediaCan`); sonst graue Fläche mit Grund.
- **Kosten je Lauf und je Projekt**, Obergrenze einstellbar (blockiert den Aufruf).

### Phase 4: Rezepte (Workflows auf einen Knopf) — **entfällt (Entwickler 03.12.2026: „Ich habe nicht vor, hier Rezepte einzulesen“); Stapel und Abläufe später nur, falls gewünscht**
- Rezept = JSON im Format `heinz-recipe` (Version, Name EN/DE, Schritte, Parameter, Kosten-Hinweise): Schritte wie **lesen (lokal/Cloud) → beschreiben → Text für den Prompt bilden → erzeugen/bearbeiten (Cloud) → Format/Größe/Metadaten (Code) → Export**. Das Ergebnis eines Schritts ist Eingabe des nächsten; der Code reicht Daten durch, das Modell ersetzt keine Schrittsteuerung.
- Vorinstalliert, zum Ausprobieren: (a) „Beschreiben und mit Schlagwörtern beschriften“, (b) „Zuschneiden und exportieren (Format, Größe)“, (c) „Beschreiben lokal, dann überarbeiten mit Cloud-Modell“, (d) „Objekte in einem Bild finden und freigestellt ausgeben“ (Erkennung und Freistellen: erst klären, ob lokal geht (kleines Segmentierungsmodell über WASM/ONNX, Größe und Rechenzeit am Handy messen) oder nur in der Cloud, Modelle mit Boxen/Masken-Ausgabe, **Annahme, zu prüfen**).
- Eigene Rezepte anlegen, speichern, benennen, exportieren, importieren; **Knopf auf der Startseite** je Rezept; Vorschau der Kette mit Kosten und „lokal/Cloud“ je Schritt vor dem Start; jeder Lauf protokolliert (Eingabe, Schritte, Kosten).

### Phase 5: Zusätze (je nach Wunsch einzeln beauftragen)
- **Overlays:** Vektorformen (Linie, Rechteck, Kreis, Pfeil, Freihand) und Text über dem Bild (SVG-Ebene über dem Canvas, beim Export eingebrannt oder als SVG), Positionen auch aus KI-Boxen („Markiere alle Autos“); Code zeichnet, das Modell liefert nur Koordinaten und Beschriftung.
- **RAW und erweiterte Farbe:** nach Messung der Dekoder aus Phase 1.

## Kernidee der Rezepte (Klarstellung des Entwicklers, 30.11.2026)
Eine **Bildbeschreibung der KI wird zum Prompt für die KI**, und dieser Prompt kann Anweisungen zu Objekten, Formen oder Bereichen enthalten. Damit sind Ketten möglich wie: Bild lokal lesen → Beschreibung → Anweisungstext bilden („ersetze das Auto links durch …“, „entferne die Person am Rand“, „stelle alle Autos frei“) → Cloud-Modell bearbeitet → Format, Größe, Metadaten, Export. Das ist ein allgemeiner Mechanismus (Beschreibung → Prompt → Bearbeitung); **keine einzelne Funktion ist der Zweck**, jede Kette ist ein Rezept (Phase 4), das der Nutzer selbst baut oder aus der Vorlage übernimmt. Gesichtstausch wurde nur als **ein Beispiel** genannt und ist **kein eigener Auftrag und keine Sonderregel**.

## Regeln für Rezepte mit Personen (allgemein, ohne Sonderfall)
- Es gelten die allgemeinen Regeln: Cloud nur mit „Online erlauben“, Hinweis „Das Bild verlässt das Gerät“, Kennzeichnung „KI-erzeugt“ bei jedem erzeugten oder bearbeiteten Bild, Anbieter-Metadaten bleiben.
- Lehnt ein Anbieter-Modell eine Bearbeitung ab, **meldet die App die Ablehnung** und umgeht sie nicht.
- **Erkennen und Benennen von Personen** (Gesichtserkennung, Namen) bleibt ohne ausdrücklichen Beschluss ausgeschlossen (Konzept 20.7); Beschreiben („zwei Erwachsene“) und Bearbeiten nach Anweisung sind erlaubt.
- Kein Rezept wird wegen seines Themas vorinstalliert oder gesperrt; die Vorlagen unter Phase 4 sind neutrale Beispiele.

## Zu klären (Entwickler fragen, nicht raten)
1. Reihenfolge: Phase 1 und 2 vor 3 (empfohlen; 3 wartet ohnehin auf `P.edit`).
2. Formate: Reicht JPEG, PNG, WebP, GIF, SVG und HEIC (eine lokale Bibliothek) für den Anfang? RAW, TIFF, Farbmanagement später nach Messung?
3. Speicher: Bilder des Chats in der Galerie des Studios sichtbar (Verweis) oder getrennt?
4. Freistellen und Objekterkennung: Cloud zuerst (einfacher, kostet) oder lokales Modell prüfen (Größe, Dauer am Pixel)?
5. Gestaltung (Reiter, Galerie, Bearbeitungsfenster): Designer-Strang einbinden, bevor die Oberfläche steht.

## Grenzen und Abnahme
Kein Eingriff in Fundament ohne Rückfrage; keine neuen Bibliotheken ohne Rückfrage; keine Anfrage nach außen ohne „Online erlauben“; keine Personenerkennung. Tests: Playwright mit simulierten Anbietern, Testbilder im Repo, Metadaten-Ausgaben, Stapel mit Abbruch und Fortsetzen, Kostenvorschau, Rezeptlauf (alle Schritte simuliert), `bash tests/run_all.sh` grün. Handytest-Blöcke in `docs/HANDYTEST.md` je Phase (echte Fotos vom Pixel, echte Kosten mit eigenem Schlüssel). Am Ende je Phase `STAND.md`, `ENTWICKLUNGSVERLAUF.md`, bei Fallstricken `TECHNIK.md`, `docs/MODULE.md`, Handbuch-Kapitel (`docs/benutzer/`, Teil C, Werkzeug-Tag `werkzeug:studio`) erst nach Bestätigung am Handy.
