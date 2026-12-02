# AUFTRAG KI-Hilfe (Strang AIUIheinz-KIHilfe)

Angelegt 02.12.2026 im Root-Strang nach Wunsch des Entwicklers (14:20). Startsatz: „AIUIheinz-KIHilfe: nach `docs/agent/AUFTRAG_KIHilfe.md`.“ Das ist die **Phase 3 des Auftrags Handbuch** („Hilfe in der App unter `Hub › Einrichten`, Baustein aus `lib/wissen/`, Quellen aus `docs/benutzer/`“), jetzt als eigener Auftrag. **Reihenfolge (Entwickler): WikiHeinz fertig → Handbuch → KI-Hilfe.** Der **Einrichtungsassistent vom frischen Handy** ist ein **eigener Strang** (`AIUIheinz-Assistent`, Konzept 18.3) und nicht Teil dieses Auftrags.

## Ziel
Eine **Hilfe in der App**, bei der der Benutzer in eigenen Worten fragt („Wie bekomme ich ein Bild ins Gespräch?“, „Warum antwortet das Modell so langsam?“) und eine **kurze Antwort aus dem Handbuch** mit **Kapitelverweis** erhält. Die Antwort kommt nur aus dem Handbuch. Steht etwas nicht darin, sagt die Hilfe das, statt zu raten.

## Leitregeln
- **Suche zuerst, Modell zweitens:** Die Hilfe muss **ohne Modell** nützlich sein (der Neuling hat bei der Einrichtung vielleicht noch keines): Suche über `docs/benutzer/` (Titel, Überschriften, Volltext, `INDEX.md` „Ich möchte … → Kapitel“) liefert die passenden Kapitel und Abschnitte. Das Modell formuliert daraus **optional** eine kurze Antwort. Ohne Modell oder ohne Netz zeigt die Hilfe die Treffer mit Auszug.
- **Das Modell fasst nur zusammen, der Code wählt aus:** Auswahl der Abschnitte, Kapitelverweise, Status und Prüfung der Quellenangabe macht der Code (Baustein `HeinzWissen`, `kontext` und `beantworte`). Kleine lokale Modelle bekommen wenige, kurze Auszüge (Obergrenzen wie im Baustein).
- **Ehrlich über den Stand:** Trägt ein Kapitel den Status `beta` oder „zu prüfen“, sagt die Antwort das („Dieser Weg ist noch nicht am Gerät bestätigt“). Antworten sind als **KI-Antwort** gekennzeichnet; jede Antwort nennt ihre Kapitel, die sich öffnen lassen.
- **Offline zuerst:** Standard lokales Modell. Cloud nur mit „Online erlauben“ (Mauer, `HeinzProviders.guard()`); ohne Haken keine Anfrage nach außen. Es gehen nur Frage und kurze Auszüge hinaus, nie Unterhaltungen oder Daten.
- **Sprache:** Das Handbuch ist zuerst nur Deutsch. Bei englischer Oberfläche zeigt die Hilfe das und antwortet auf Deutsch, bis die englische Fassung folgt (Frage 3).
- **Nur lesen:** Die Hilfe ändert nichts an Einstellungen und führt keine Befehle aus.

## Phasen
Nach jeder Phase Zwischenstand, Tests, Handytest, Abschnitt in `ENTWICKLUNGSVERLAUF.md`, `STAND.md`, `docs/HANDYTEST.md`, Kapitel im Handbuch.

### Phase 0: Inventur
Lesen: `AUFTRAG_Handbuch.md`, `AUFTRAG_Wissen.md`, `lib/wissen/` (`index.js`, `frage.js`, `quelle.js`, `suche.js`, `volltext.js`), `tools/handbuch/` (wie die Kapitel zum Gerät kommen, `make_manifest.py`, `make_meinwiki.py`), `docs/benutzer/INDEX.md`. Klären: Kann `HeinzWissen` die Kapitel **fest als Quelle** nutzen, ohne dass der Benutzer die Wiki-Datei erst unter Quellen importiert? Was fehlt an Abschnittsgrenzen, Kapitelverweisen und Status? Ergebnis: kurzer Bericht mit Vorschlag, welche Teile in `lib/wissen/` fehlen (Fundament, fragen) und welche in der eigenen Insel bleiben.

### Phase 1: Suche ohne Modell
Zuerst die Hilfe-Seite (Vollansicht, Insel `tools/hilfe/` oder Baustein, nach Phase 0), später der überall verfügbare Knopf (Beschluss 1). Eingabefeld, Treffer als Kapitelkarten mit Auszug, Status, Öffnen im Handbuch; Vorschläge „Ich möchte …“ aus `INDEX.md`. **Trefferqualität als Test:** Liste von rund 30 typischen Fragen mit erwartetem Kapitel in `tests/`; die Trefferquote wird gemessen und im Bericht genannt, nicht behauptet.

### Phase 2: Antwort mit Modell
„Frag das Handbuch“: Auszüge → kurze Antwort mit Kapitelverweisen; Modellwahl wie im Dashboard (Funktionsplatz), Standard das gerade geladene Modell; Abbruch, Fehlermeldungen verständlich; Rückfall auf Phase 1, wenn kein Modell antwortet. Auch ein kleines Modell (zum Beispiel 3B) muss damit brauchbare Antworten geben; am Gerät prüfen, nicht annehmen.

### Phase 3: Hilfe mit Zustand (später, nur mit Freigabe)
Der **Code prüft den Zustand** (läuft Ollama, ist ein Modell geladen, ist „Online erlauben“ an, wie viel Speicher ist frei) und gibt ihn der Hilfe mit; die Antwort verbindet Handbuch und Zustand („Ollama antwortet nicht, siehe B12“). Der Knopf „Hilfe zu dieser Seite“ in allen Werkzeugen und im Hub (Beschluss 1) kommt früher, sobald Phase 1 steht; er berührt das Fundament, vorher fragen.

### Embedding (Vermerk 02.12.2026)
Phase 1 nutzt **nur Wortsuche** (mit Synonymen und `INDEX.md`). Die Bedeutungssuche (Embedding) untersucht der eigene Strang `AIUIheinz-Embedding` (`docs/agent/AUFTRAG_Embedding.md`). Die Fragenliste und die gemessene Trefferquote aus Phase 1 sind dessen Vergleichsbasis; deshalb die Liste in `tests/` so ablegen, dass der andere Strang sie weiterverwenden kann. Embedding kommt in Frag Heinz nur dazu, wenn die Messung es rechtfertigt.

## Nicht anfassen / Berührung
Neu: `tools/hilfe/`, `tests/test_hilfe.py`, Handbuchkapitel. Lesend: `lib/wissen/`, `docs/benutzer/`, `HeinzProviders`. **Berührt das Fundament, deshalb vor dem Bau fragen:** Hub-Eintrag (`AREAS` in `index.html`, Bereich Einrichten), Änderungen an `lib/wissen/`. Kein Eingriff in `tools/handbuch/` (anderer Strang), `tools/setup/` (Assistent), `server.py`, `sw.js`.

## Abhängigkeiten
- **Handbuch:** Die Hilfe ist nur so gut wie die Kapitel. Teil A und C (C1 bis C13 und Werkzeugkapitel) existieren; Teil B (Inbetriebnahme) wartet auf das Protokoll der frischen Probe. Phase 0 und 1 können mit dem Vorhandenen beginnen.
- **WikiHeinz/Wissensbaustein:** Der Strang WikiHeinz arbeitet noch an `lib/wissen/` (Aktive Arbeit, Etappe 3). Berührt die KI-Hilfe `lib/wissen/`, wartet sie, bis diese Zeile aus „Aktive Arbeit“ verschwunden ist.

## Beschlüsse des Entwicklers (02.12.2026, 14:28)
1. **Überall verfügbar:** Die Hilfe ist in **jedem Werkzeug und im Heinz Hub** erreichbar, nicht nur unter Hub › Einrichten. Vorbild ist die **KI-Hilfe in INCIheinz**, die ebenfalls überall verfügbar ist. Phase 0 liest deren Umsetzung (`tools/inciheinz/`) und übernimmt, was sich bewährt hat. Folge: Die Hilfe wird **Baustein im Fundament** (gemeinsamer Hilfe-Knopf, vermutlich in der Kopfzeile oder als schwebender Knopf, plus Hilfe-Fenster, Ort wahrscheinlich `lib/`), das Hub-Werkzeug `tools/hilfe/` entfällt als einziger Zugang und wird höchstens zur Vollseite. Die Hilfe kennt die **aktuelle Seite** und bevorzugt deren Kapitel. **Das berührt Kopfzeile und alle Seiten: vor dem Bau Rückfrage im Root, nur ein Strang am Fundament zur Zeit, Einbau in die Werkzeuge nacheinander.** Werkzeuge mit eigener Optik (ReHeinz) bekommen den Knopf in ihrer Optik.
2. **Sprache:** Solange das Handbuch nur Deutsch existiert, antwortet die Hilfe **auf Deutsch**. Die Endfassung wird mehrsprachig; deshalb Sprache der Quelle und Sprache der Antwort getrennt halten, Kapitel mit Sprachkennung.
3. **Modell:** Die Hilfe darf **bei Bedarf ein Cloud-Modell** nutzen (nur mit Haken „Online erlauben“, nur Frage und kurze Auszüge). Erwartung des Entwicklers: **LiteRT-LM liefert hier die verlässlichsten Ergebnisse**; Phase 2 vergleicht LiteRT-LM, Ollama und Cloud am Gerät mit derselben Fragenliste, Standard folgt dem Messergebnis.
4. **Name (Entwickler 02.12., 14:30): „Frag Heinz“.** Englische Oberfläche: Name und Übersetzung im Strang festlegen und dem Root melden (EN/DE-Verfahren).

