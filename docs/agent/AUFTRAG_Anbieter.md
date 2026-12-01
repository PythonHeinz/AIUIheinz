# AUFTRAG Anbieter-Schicht (Strang AIUIheinz-Modelle, „Phase 1“ der Portierung)

Angelegt 01.12.2026 vom Root-Strang, Entscheidung des Entwicklers (13:25). Strangname: **AIUIheinz-Modelle** (besitzt `lib/providers.js`, `lib/capabilities.json`, `docs/SCHNITTSTELLEN.md`). Grundlage: `ANFRAGE_INCIheinz_Fundament.md` (Antwort des Root-Strangs vom 01.12.2026, Abschnitte D und E 4) und `AUFTRAG_Portierung.md` („Nicht in Phase 0“). **Berührt das Fundament (`lib/providers.js`): läuft allein, kein anderer Strang gleichzeitig.**

## Ziel
`HeinzProviders.chat` bekommt drei Dinge, die Studio, Sheet, Scanner und später INCIheinz brauchen, ohne dass sich bestehende Aufrufer ändern:
1. **JSON-Modus mit Schema** (strukturierte Antwort) für **alle drei Wire-Formate**: Ollama (`format`, schon da), Google nativ (`gemini`) und OpenAI-Art (`openai`: OpenRouter, Groq, Mistral, LiteRT-LM, eigene Adresse).
2. **Zeitgrenze** (Abbruch nach n Sekunden mit eigenem Fehler, unterscheidbar vom Abbruch durch den Nutzer).
3. **Einheitliche Fehlerart** (`e.kind`) neben dem bestehenden `e.code`.

## Schnittstelle (Vorschlag, Strang darf begründet abweichen und trägt es hier ein)
- **Aufruf:** `HeinzProviders.chat(id, req)` wie heute. Neue optionale Felder in `req`: `schema` (JSON-Schema als Objekt; setzt den JSON-Modus), `timeoutMs` (Gesamtzeit, Standard keine Grenze = Verhalten wie heute). **`req.format` (Ollama) bleibt gültig und unverändert**; `schema` hat Vorrang, wenn beides gesetzt ist, und wird für Ollama in `format` übersetzt.
- **Abbildung je Format:** Ollama `body.format = schema`; Google nativ `generationConfig` mit JSON-Ausgabe und Schema (genaues Feld und Einschränkungen des Schemas aus `docs/SCHNITTSTELLEN.md`/Google-Dokumentation belegen; Unterschiede zu Ollama dokumentieren); OpenAI-Art `response_format` mit `json_schema` (wo der Anbieter es kann), sonst `json_object` mit Hinweis im Prompt oder Fehler `format` (je Anbieter in `capabilities.json` als Fähigkeit führen, nicht raten).
- **Ergebnis:** Der Aufrufer bekommt wie heute den Text; der JSON-Text wird **nicht** still geändert. Eine Hilfsfunktion `HeinzProviders.parseJson(text)` (reiner Parser, wirft `kind: 'format'` bei ungültigem JSON) ist erlaubt, wenn INCIheinz sie braucht.
- **Zeitgrenze:** `AbortController` mit Zeitgeber; bei Ablauf `e.kind = 'zeit'` (und `e.code = 'TIMEOUT'`), bei Abbruch durch den Nutzer (`req.signal`) bleibt es der bisherige Abbruch ohne Fehlerart. Bei Streaming zählt die Gesamtzeit; Teilergebnis darf in `e.partial` stehen.
- **Fehlerart:** `e.code` bleibt **unverändert** (viele Aufrufer und Tests hängen daran). Neu `e.kind` aus der Liste `aus, key, modell, limit, dienst, leer, zeit, netz, zu-lang, format`. Abbildung (Vorschlag, gegen INCIheinz-Liste abgleichen): `ONLINE_BLOCKED`→`aus`; `NO_KEY` und HTTP 401/403→`key`; `UNKNOWN_PROVIDER`, `NO_VISION`, HTTP 404 Modell→`modell`; HTTP 429→`limit`; HTTP 5xx, `ENGINE`→`dienst`; leere Antwort→`leer`; Zeitgrenze→`zeit`; `fetch` scheitert (kein Netz, CORS)→`netz`; Antwort abgeschnitten wegen Längengrenze→`zu-lang`; ungültiges JSON oder Schema nicht unterstützt→`format`. Was in `docs/SCHNITTSTELLEN.md` schon unter CORS und Fehlern gemessen ist, hat Vorrang vor Annahmen.

## Aufgaben
0. **Vorlage von INCIheinz holen.** Die Fehlerliste, die zehn Aufrufstellen und die sieben Testfälle aus `js33.js` stehen in `src/KI_SCHNITTSTELLE.md` im Repo `PythonHeinz/INCIheinz-app` (Branch `fundament/module`). Der Strang hängt das Repo mit `add_repo` (Zugriff „read“) an oder bittet den Entwickler, die Datei als `docs/agent/KI_SCHNITTSTELLE_INCI.md` abzulegen. **Nichts davon in `main` von INCIheinz ändern.**
1. **Inventur** (kurz, in den Verlauf): Wo `providers.js` heute Fehler wirft, wie `chatGemini`/`chatOpenAI` Anfragen bauen, wo `req.format` verwendet wird (`tools/filter`).
2. **JSON-Modus** für `gemini` und `openai`, Ollama über `schema`; Fähigkeit je Anbieter und Modell in `lib/capabilities.json` (Version erhöhen, Entwurfsstatus wie bei `thinkingDraft`, wenn nicht gemessen).
3. **Zeitgrenze** (`timeoutMs`) in `P.chat`.
4. **Fehlerart** (`e.kind`) an einer Stelle zentral setzen (zum Beispiel in `fail()` und einer Abbildungsfunktion `kindOf(err)`), nicht an jeder Wurfstelle einzeln.
5. **Tests** (`tests/test_modelle.py` oder neue Datei; Playwright mit simulierten Anbietern über `page.route`, je Wire-Format): Schema kommt im Body an (Ollama, Google, OpenAI-Art); `format`-Fehler bei ungültigem JSON; Zeitgrenze löst `zeit` aus, Abbruch durch den Nutzer nicht; jeder Fehler der Abbildung bekommt die richtige `kind`; **alle bisherigen Tests bleiben ohne Änderung grün** (Beleg, dass Aufrufer unberührt sind); die sieben Testfälle von INCIheinz laufen als eigene Gruppe. Mutationsprobe für jede neue Regel.
6. **Dokumentation:** `docs/SCHNITTSTELLEN.md` (neuer Abschnitt: JSON-Modus je Format, Zeitgrenze, Fehlerart), `docs/MODULE.md` falls Dateien entstehen, Chronik „Berührt Fundament“ in `STAND.md`, `ENTWICKLUNGSVERLAUF.md`, bei neuem Fallstrick `TECHNIK.md`. Der Strang Portierung und INCIheinz lesen `SCHNITTSTELLEN.md`; Antwort an INCIheinz als Absatz in `ANFRAGE_INCIheinz_Fundament.md`.
7. **Handytest** (`docs/HANDYTEST.md`): mit echtem Modell nur dort prüfbar: ein JSON-Auszug (zum Beispiel Rohstoff aus Text) je erreichbarem Anbieter (Ollama lokal, bei Schlüssel Google oder OpenRouter), Zeitgrenze mit absichtlich kleinem Wert, Fehlerart bei falschem Schlüssel und im Flugmodus. Keine Messung am Gerät behaupten, die nur simuliert lief.

## Grenzen
- **Schnittstellen bleiben unverändert:** `HeinzProviders` (bestehende Funktionen und Felder), `heinz_active`, `heinz_chat_system`, `heinz_chat_options`, `heinz_slim_chats`, `e.code`. Nur Neues kommt dazu; Standardverhalten ohne neue Felder ist byte-gleich zu heute.
- Ohne Haken „Online erlauben“ keine Anfrage nach außen (`guard`), auch nicht im neuen Pfad.
- Kein Umbau von `lib/capabilities.json` über die genannten Fähigkeiten hinaus; keine Änderung an `server.py`, `lib/store.js`, `lib/core.js`.
- Kein neues Framework: Verallgemeinert wird nur, was INCIheinz oder ein vorhandenes Werkzeug (Filter, Studio, Sheet) heute braucht.
- Vorher: `git pull --rebase`, „Aktive Arbeit“ lesen (Zeile eines anderen Strangs: fragen), eigene Zeile mit berührten Dateien (`lib/providers.js`, `lib/capabilities.json`, `tests/`, Dokumente) eintragen und pushen. Am Ende: Zeile entfernen, `bash tests/run_all.sh` grün.

## Startsatz
„AIUIheinz-Modelle: nach docs/agent/AUFTRAG_Anbieter.md.“
