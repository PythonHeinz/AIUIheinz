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
Werkzeug `tools/hilfe/` (Insel, id `hilfe`, `tool.json`), erreichbar unter `Hub › Einrichten`. Eingabefeld, Treffer als Kapitelkarten mit Auszug, Status, Öffnen im Handbuch; Vorschläge „Ich möchte …“ aus `INDEX.md`. **Trefferqualität als Test:** Liste von rund 30 typischen Fragen mit erwartetem Kapitel in `tests/`; die Trefferquote wird gemessen und im Bericht genannt, nicht behauptet.

### Phase 2: Antwort mit Modell
„Frag das Handbuch“: Auszüge → kurze Antwort mit Kapitelverweisen; Modellwahl wie im Dashboard (Funktionsplatz), Standard das gerade geladene Modell; Abbruch, Fehlermeldungen verständlich; Rückfall auf Phase 1, wenn kein Modell antwortet. Auch ein kleines Modell (zum Beispiel 3B) muss damit brauchbare Antworten geben; am Gerät prüfen, nicht annehmen.

### Phase 3: Hilfe mit Zustand (später, nur mit Freigabe)
Der **Code prüft den Zustand** (läuft Ollama, ist ein Modell geladen, ist „Online erlauben“ an, wie viel Speicher ist frei) und gibt ihn der Hilfe mit; die Antwort verbindet Handbuch und Zustand („Ollama antwortet nicht, siehe B12“). Auch ein Knopf „Hilfe zu dieser Seite“ aus den Seiten heraus. Berührt das Fundament: vorher fragen.

## Nicht anfassen / Berührung
Neu: `tools/hilfe/`, `tests/test_hilfe.py`, Handbuchkapitel. Lesend: `lib/wissen/`, `docs/benutzer/`, `HeinzProviders`. **Berührt das Fundament, deshalb vor dem Bau fragen:** Hub-Eintrag (`AREAS` in `index.html`, Bereich Einrichten), Änderungen an `lib/wissen/`. Kein Eingriff in `tools/handbuch/` (anderer Strang), `tools/setup/` (Assistent), `server.py`, `sw.js`.

## Abhängigkeiten
- **Handbuch:** Die Hilfe ist nur so gut wie die Kapitel. Teil A und C (C1 bis C13 und Werkzeugkapitel) existieren; Teil B (Inbetriebnahme) wartet auf das Protokoll der frischen Probe. Phase 0 und 1 können mit dem Vorhandenen beginnen.
- **WikiHeinz/Wissensbaustein:** Der Strang WikiHeinz arbeitet noch an `lib/wissen/` (Aktive Arbeit, Etappe 3). Berührt die KI-Hilfe `lib/wissen/`, wartet sie, bis diese Zeile aus „Aktive Arbeit“ verschwunden ist.

## Offene Fragen an den Entwickler
1. **Platz und Name:** eigenes Werkzeug `tools/hilfe/` unter `Hub › Einrichten` (Vorschlag, eigene Insel, kein Konflikt mit dem Strang Handbuch) oder als Reiter „Fragen“ im Handbuch-Werkzeug? Name „Hilfe“ oder „Frag Heinz“?
2. **Zugang aus den Seiten:** Soll es später in Heinz Chat und Dashboard einen Hilfe-Knopf geben (Phase 3), oder bleibt die Hilfe nur im Hub?
3. **Englisch:** Handbuch zuerst nur Deutsch; soll die Hilfe bei englischer Oberfläche trotzdem auf Deutsch antworten, oder wartet sie auf die englische Fassung?
4. **Cloud-Modell:** Soll die Hilfe bei gesetztem Haken auch ein Cloud-Modell nutzen dürfen (besser bei schwachem Gerät), oder bleibt sie immer lokal?
