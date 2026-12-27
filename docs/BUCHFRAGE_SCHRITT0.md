# Buchfrage, Schritt 0: Prüfung und Zuschnitt (Strang AIUIheinz-Buchfrage)

Stand: 27.12.2026. Nur gelesen und recherchiert; **kein Code, nichts simuliert, nichts am Gerät**.

## 1. Überschneidung
| Werkzeug | Kann schon | Fehlt für Buchfrage |
|---|---|---|
| docHeinz | Bibliothek, EPUB/PDF/TXT/MD/HTML lesen, Volltextsuche, KI zu Abschnitt oder Kapitel | ganzes Buch als Quelle, Kontextprüfung, Kosten, Belegprüfung |
| WikiHeinz | PDF als Buchquelle (ein Eintrag je Seite), Fragen mit Quellen | ganzes Buch (Kontext dort 3.200 Zeichen), EPUB, Kosten, Prüfung von Zitaten |

**Empfehlung: eigenes Werkzeug `tools/buchfrage/`.** Weg A und der Kostenhinweis passen in keines der beiden ohne Umbau.

## 2. Bücher aus docHeinz lesen
Ohne Änderung an docHeinz möglich (nur importieren): `openDb().list()` und `.file(id)` aus `tools/docheinz/mod/db.js`, danach `openSource()` aus `mod/buch.js` (bei Scans mit `ocr` aus dem Datensatz) und `plain()` aus `mod/sauber.js`. PDF-Seitenzahlen: `lib/embed/pdf.js` `liesPdf()`. EPUB hat keine Seitenzahlen, Beleg ist dort das Kapitel.

## 3. Kontextfenster, Token, Preise
- OpenRouter: Modelldatensatz `P.modelRecord()` (`context_length`, `pricing`).
- Google direkt: `P.modelMeta().inputTokenLimit`; Preise aus `mediaPrices` in `lib/capabilities.json` über `preisFuer()`, sonst „Preis unbekannt“.
- Token vorab: Schätzung Zeichen ÷ 3 (wie `lib/shared/kosten.js`), als Schätzung gekennzeichnet. Rechenbeispiel: 600.000 Zeichen ≈ 200.000 Token; bei 1 $ je Million Eingabetoken rund 0,20 $ **je Frage**.
- Nachher: Token aus der Antwort; OpenRouter `usage.cost`, falls in `P.lastExchange.usage` vorhanden (am echten Dienst nicht geprüft).

## 4. Prompt-Caching (Anbieterdoku, nicht am Gerät gemessen)
- Google: implizites Caching ab Gemini 2.5 automatisch; Rabatt je nach Quelle unterschiedlich angegeben (Google Cloud: 90 %, OpenRouter-Blog: Preisfaktor 0,25). Kein garantierter Treffer.
- OpenRouter: Lesen aus dem Cache kostet je Anbieter das 0,1- bis 0,5-Fache; bei GPT-5.6 und neuer kostet das Schreiben das 1,25-Fache; Anthropic braucht `cache_control`.
- ZDR: OpenRouter wertet implizites Caching nicht als Speicherung (Google sieht das anders). Die ZDR-Voreinstellung sperrt den Rabatt dort also nicht grundsätzlich.
- **Folge:** Die Schätzung rechnet ohne Rabatt (Obergrenze für die Eingabe). Buch zuerst, Frage zuletzt, damit der Anfang gleich bleibt. Nachher zeigen, was tatsächlich berechnet wurde.
- Quellen: openrouter.ai/docs/guides/features/prompt-caching, openrouter.ai/blog/insights/is-implicit-caching-prompt-retention/, docs.cloud.google.com/vertex-ai/generative-ai/docs/context-cache/context-cache-overview

## 5. Embedding für ganze Bücher
Am Handy gemessen (02.12.2026): LiteRT-LM `embeddinggemma2` 0,16 s je 1.200 Zeichen. Gerechnet: 300 Seiten rund 1,5 min. **Ein ganzes Buch ist nicht gemessen.** Weg B startet mit der Wortsuche; Bedeutungssuche kommt als Schalter nach einer Messung (Schritt 2).

## 6. Offen
- Zuschnitt: Entscheidung des Entwicklers.
- Hub-Eintrag: `server.py` liest jede `tools/<id>/tool.json`; die Datei anzulegen **ist** der Hub-Eintrag (laut Auftrag nur nach Rückfrage).

## Nachtrag 27.12.2026: Entscheidung und Schritt 1
Entwickler: eigenes Werkzeug mit eigener Kachel. Schritt 1 ist gebaut (`tools/buchfrage/`), Fallstricke in `docs/agent/TECHNIK.md`, Handytest BF1. Buchtexte sind nicht Teil der Sicherung; wenn er das auf Wunsch will, braucht es eine Änderung am Werkzeug Sicherung (vorher fragen).
