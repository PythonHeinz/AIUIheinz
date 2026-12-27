# AUFTRAG Buchfrage (Strang AIUIheinz-Buchfrage)

Angelegt 27.12.2026 im Root-Strang, Wunsch und Freigabe des Entwicklers (26.12. und 27.12.2026, „Ja starte“). Startsatz: „AIUIheinz-Buchfrage: nach `docs/agent/AUFTRAG_Buchfrage.md`.“ **Arbeitsname „Buchfrage“**, der endgültige Name kommt vom Entwickler. Lies zuerst `docs/EMBEDDING_KONZEPT_RAG.md` und `docs/EMBEDDING_PHASE0.md` (Pipeline, Glasbox, Regeln), den Stand des Strangs Embedding in `STAND.md` und `ENTWICKLUNGSVERLAUF.md`, `lib/embed/` (Teilen, Index, `pdf.js`, Anbieter), `lib/wissen/` (Fragen mit Quellen, `NICHT_GEFUNDEN`), `lib/shared/wissen-schalter.js`, `lib/shared/kosten.js`, `tools/docheinz/mod/` (`bibliothek.js`, `epub-lesen.js`, `pdf-text.js`), `tools/wikiheinz/` (PDF-Import, Mein Wiki), `TECHNIK.md` (Mauer „Online erlauben“, Speicher, Sicherung).

**Zuschnitt:** neues Werkzeug `tools/buchfrage/`. docHeinz, WikiHeinz, `lib/embed/`, `lib/wissen/`, `lib/providers.js` und `lib/shared/kosten.js` werden **nur gelesen und benutzt**. Jede Änderung daran, auch ein Eintrag in deren Menüs, **nur nach Rückfrage** beim Entwickler. Berührt das Vorhaben das Fundament, vor Beginn „Aktive Arbeit“ lesen, eigene Zeile eintragen, pushen.

## Ziel (Entwickler 26.12.2026)
Ein **privates eigenes RAG** als Werkzeug: ein **ganzes eBook (oder PDF)** als Quelle anhängen und mit **großen Cloud-Modellen** darüber sprechen, am Handy, ohne PC. **Alle Bücher sind zugelassen** (nur private Nutzung, Entscheidung des Entwicklers; der Hinweis zur Cloud bleibt ein kurzer Satz). Er nutzt NotebookLM bereits mit Fachbüchern: Der Mehrwert dieses Werkzeugs liegt in **freier Modellwahl und Kostenkontrolle**, im **lokalen Weg** (nur Fundstellen verlassen das Gerät) und im **Anschluss an Personen** (z. B. Wilson mit einem Survival-Buch).

## Beschlüsse
1. **Quellen:** eBooks aus der docHeinz-Bibliothek (lesend), PDF (`lib/embed/pdf.js`, pdf.js im Repo), Text und Markdown. Scans und Fotos später (docHeinz hat Texterkennung; nicht Teil dieses Auftrags). Bücher und Indizes liegen **nur auf dem Gerät** (IndexedDB), nie im Repo; in der Sicherung nur auf ausdrückliche Wahl. **Tests nur mit erfundenen Texten**, nichts Fremdes ins Repo.
2. **Zwei Wege, je Quelle und je Frage wählbar:**
   - **Weg A „Ganzes Buch“:** der Volltext geht mit der Frage an ein Cloud-Modell mit großem Kontextfenster. Braucht keinen Index. Der **Code** prüft vorher, ob der Text ins Kontextfenster des gewählten Modells passt (Angaben aus den Modelldaten des Anbieters, nicht raten); passt er nicht, kommt ein klarer Hinweis mit den Auswegen (Kapitel wählen, Weg B). Bei Nachfragen geht das Buch **jedes Mal wieder** mit; das steht im Kostenhinweis.
   - **Weg B „Fundstellen“:** das Buch wird einmal auf dem Gerät zerlegt und durchsucht, **pro Frage gehen nur die passenden Stücke** an das Modell (lokales oder Cloud-Modell). Suche zuerst mit Wortsuche (ohne Modell, wie `lib/hilfe/rank.js`), Bedeutungssuche über `lib/embed/` als **zuschaltbare** Ergänzung, weil Embedding am Handy für ganze Bücher langsam sein kann (Messung in Schritt 0). **Kein Cloud-Embedding privater Quellen** (Beschluss vom 02.12.2026 bleibt). Vor dem Senden sind die Stücke im Klartext einsehbar („Das bekommt die KI zu sehen“).
3. **Mauer und Kosten:** Cloud nur mit „Online erlauben“. Vor jeder Cloud-Frage steht **was das Gerät verlässt** (Weg A: das ganze Buch mit Zeichen- und Tokenzahl; Weg B: die Stücke) und eine **Kostenschätzung**, danach die tatsächlichen Kosten (aus Anbieterangaben, sonst „Preis unbekannt“, nie raten). **Keine Sperre und keine harte Grenze**, der Hinweis ist immer da. Bei OpenRouter bleibt die Zero-Data-Retention-Voreinstellung an (wie in den anderen Werkzeugen), abschaltbar. Ob Anbieter wiederholten Buchtext zwischenspeichern (Prompt-Caching) und die Kosten damit sinken, ist **nicht geprüft** und Teil von Schritt 0.
4. **Antworten mit Beleg:** Jede Antwort nennt Kapitel oder Seite. **Der Code prüft:** zitierter Wortlaut muss im Buch vorkommen; fehlt der Beleg oder stimmt er nicht, wird die Antwort als **nicht belegt** gekennzeichnet (Muster `NICHT_GEFUNDEN` in `lib/wissen/frage.js`). Tippen auf eine Quelle öffnet die Stelle.
5. **Das Modell antwortet, der Code zählt und prüft** (Zeichen, Token, Kontextfenster, Kosten, Zitate, Seitenzahlen). Alle Parameter bleiben von Hand regelbar.
6. **Mehrere Bücher:** Weg B darf mehrere Quellen gleichzeitig durchsuchen; Weg A nimmt ein Buch (oder mehrere, solange der Kontext reicht).
7. **Unterhaltung:** Fragen und Antworten zum Buch bleiben als Unterhaltung erhalten (bestehende Ablage, nicht neu erfinden), mit Hinweis auf Quelle und Weg.
8. **Anschluss an Personen** (Wissen-Schalter, Wilson): erst nach Weg B und **nach Rückfrage**, weil Chat und Personen fremde Module sind.
9. **Oberfläche:** mobile-first, EN und DE, Designregeln `docs/DESIGN.md`. Karten: **1. Quelle** (Buch wählen oder importieren, Größe, Seiten, Zeichen), **2. Weg und Modell** (Kostenhinweis), **3. Frage und Antwort** mit Belegen. Wer nur fragen will, klappt die Glasbox-Stufen nie auf.

## Schritte (nach jedem Schritt Zwischenstand an den Entwickler)
### Schritt 0: Prüfen und vorlegen
- **Überschneidung:** Was können WikiHeinz (PDF-Import, Mein Wiki, Fragen mit Quellen) und docHeinz (Bibliothek, Volltextsuche `suche.js`/`volltext.js`) schon? Reicht ein Modus in einem davon, oder bleibt ein eigenes Werkzeug sinnvoll? **Zuschnitt dem Entwickler vorlegen, bevor gebaut wird.**
- Wie liest das Werkzeug Bücher aus der docHeinz-Bibliothek, ohne deren Module zu ändern (Datenschlüssel, Schnittstelle, `AUFTRAG_Austausch.md`)?
- Kontextfenster und Preise je Modell: woher kommen die Zahlen (Anbieterliste, `capabilities.json`, Modellkompass-Daten), wie wird die Tokenzahl vorab gezählt (Schätzung, wenn der Anbieter nicht zählt)?
- Prompt-Caching bei den Anbietern des Entwicklers (OpenRouter, Google): belegt oder nicht, wie ändert es die Kosten?
- Messwerte des Embeddings für ein ganzes Buch am Handy (Zeit, Indexgröße, `lib/embed/`); Entwickler ist skeptisch (04.12.2026). Ergebnis bestimmt, wie Weg B startet.

### Schritt 1: Quelle und Weg A
- Werkzeug, `tool.json` (Hub-Eintrag nur nach Rückfrage), Buch wählen oder importieren, Text holen, Zählung, Kontextprüfung, Kostenhinweis, Frage an ein Cloud-Modell, Antwort mit Beleg und Zitatprüfung. Tests mit **simuliertem Server** und erfundenem Buch (Kontext zu klein, Beleg fehlt, Zitat falsch, Fehler beim Senden).

### Schritt 2: Weg B
- Zerlegen, Wortsuche, Anzeige der Stücke vor dem Senden, Antwort mit Beleg; Bedeutungssuche als Zuschalter nach Messung. Index in IndexedDB, Wiederaufnahme beim Aufbau.

### Schritt 3: Vergleich und Qualität
- **Dieselbe Frage mit Weg A und Weg B nebeneinander** (Antwort, Belege, Kosten, Dauer), damit der Entwickler am Gerät beurteilt, wann sich welcher Weg lohnt. Ergebnis trägt der Entwickler ein, Root überträgt es in die Doku.

### Schritt 4: Anschluss und Handbuch
- Anschluss an Personen nach Rückfrage; Handbuch-Seite (Was geht in die Cloud, Kosten, Wege); Handytest vorbereiten (kleines Buch, großes Buch, Kontext zu klein, ohne „Online erlauben“, lokales Modell mit Weg B, Zitat prüfen).

## Nicht in diesem Auftrag
Scans und Fotos als Quelle; Cloud-Embedding privater Quellen; Teilen oder Veröffentlichen von Buchtexten; Download von Büchern aus dem Netz; automatisches Zuschalten ohne Schalter; Umbau von docHeinz, WikiHeinz oder `lib/embed/`.

## Abschluss
Tests grün (`bash tests/run_all.sh`), `ENTWICKLUNGSVERLAUF.md`, `STAND.md`, `TECHNIK.md` (Ablage der Bücher, Kontextprüfung, Kosten, Belegprüfung) und Handbuch ergänzen, Zeile unter „Aktive Arbeit“ entfernen. Sag dem Entwickler, was am Handy zu prüfen ist, und dass bis dahin alles nur simuliert getestet ist.
