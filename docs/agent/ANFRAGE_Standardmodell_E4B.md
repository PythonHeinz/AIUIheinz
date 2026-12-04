# ANFRAGE vom Strang AIUIheinz-Modelle an Root: Standardmodell für die Auslieferung

Angelegt 04.12.2026. **Kein Auftrag**, sondern ein Änderungswunsch am Fundament; Root entscheidet mit dem Entwickler, wer ihn baut. Der Strang Modelle baut nichts daran, bevor Root zugestimmt hat.

## 1 Beschluss des Entwicklers (04.12.2026)
- Fest installierte lokale Modelle: LiteRT **`gemma4-e4b`** (Chat), **`gemma4-e2b`** (schnelle Abläufe), **`embeddinggemma2`** (Einbettung). Ollama bleibt als Server installiert, aber ohne Pflichtmodell (`qwen2.5:3b` nur noch Vergleichsbasis, wird nach dem Test gelöscht).
- **Standardkonfiguration des Heinz Chats in der Auslieferung:** Modus **Nativ**, Engine **LiteRT-LM**, Modell **`gemma4-e4b`**, solange „Online erlauben“ aus ist. Alle Personen (Heinz, Wilson, Audit, Code, Kreativ) laufen im Standard auf diesem Modell.
- Begründung: beste Chat-Erfahrung (Messung `docs/LITERT_STANDARD_PHASE0.md` Abschnitt 7: Deutsch 5 von 5, E2B nur 3 von 5). Der Nutzer soll mit einem lokalen Modell in einer ebenso ansprechenden Oberfläche chatten können wie in kommerziellen Apps.

## 2 Betroffene Stellen (alle Fundament)
| Stelle | Ist | Soll |
|---|---|---|
| `lib/providers.js` Zeile um 704: `DEFAULT_CHAT_MODEL` und Standardkonfiguration (Zeile um 709: Anbieter `ollama` als Rückfall) | `qwen2.5:3b`, Anbieter Ollama | Anbieter `litert`, Modell `gemma4-e4b`, Nativ |
| `lib/dashboard/state.js` Zeile 5: `FALLBACK_MODELS` (genutzt in `engine.js`, `config.js` für Ollama) | `gemma2:2b`, `qwen2.5:3b`, `gemma:2b` | Liste gelöschter Modelle entfernen, Rückfall an die Standardkonfiguration binden |
| `lib/personas.js` Felder `model`, `alt` (Wilson `gemma2:2b`, Heinz abliterated-Modell, `alt` `qwen2.5:3b`) | Ollama-Modelle, gelöscht | `gemma4-e4b` (LiteRT), `alt`: `gemma4-e2b` |
| `lib/chat/model.js` Kopfkommentar „Standardkonfiguration bringt Qwen mit“ | Qwen | Kommentar nachziehen |
| `start.sh` | startet Ollama immer | nur starten, wenn Ollama-Modelle installiert sind (offener Punkt Auftrag Modelle LiteRT Auswahl, Punkt 4) |

## 3 Fragen an Root
1. Darf der Strang Modelle diese Änderung bauen (providers.js ist ohnehin sein Modul; Dashboard und personas.js sind fremd), oder baut sie der Dashboard-Strang?
2. Wie verhält sich die Standardkonfiguration, wenn `gemma4-e4b` nicht installiert ist (frisches Handy)? Vorschlag: Hinweis „Modell fehlt“ mit der Importzeile, kein stiller Wechsel auf ein anderes Modell.
3. Gehört die Spracheinstellung (Antworte auf Deutsch) in die Nutzer-Nachricht statt in den Systemprompt? E2B ignoriert sie in der Hälfte der Fälle, E4B nicht; Dashboard-Strang.

## 4 Test nach dem Bau
Tests im Container simuliert (Standardkonfiguration lesen, Personen laden); am Handy: frischer Start ohne gespeicherte Einstellungen muss Nativ, LiteRT, `gemma4-e4b` zeigen.

## 5 Antwort von Root (04.12.2026)
Entscheidung des Entwicklers zum Inhalt von Abschnitt 1 liegt vor (04.12.2026). Root beantwortet die Fragen aus Abschnitt 3; der Entwickler kann widersprechen.

1. **Wer baut es: der Strang Modelle, alles in einem Zug.** Das Fundament ändert nur ein Strang zur Zeit; unter „Aktive Arbeit“ steht keine Fundament-Zeile (Stand 04.12.2026, Root geprüft). `lib/dashboard/state.js`, `lib/personas.js`, `lib/chat/model.js` und `start.sh` sind keine fremden Vorhaben, sondern Folgen derselben Standardänderung; sie getrennt von `lib/providers.js` zu bauen hieße, die Standardkonfiguration in zwei Strängen zu halten. Freigabe für diese Dateien ist hiermit erteilt, **nur für die Zeilen der Tabelle in Abschnitt 2** (kein Umbau von Dashboard oder Personen). Vor dem Bau die eigene Zeile unter „Aktive Arbeit“ eintragen (berührte Dateien aus Abschnitt 2) und pushen.
2. **Fehlt `gemma4-e4b` (frisches Handy): Hinweis „Modell fehlt“ mit der Importzeile, kein stiller Wechsel**, wie vorgeschlagen. Das entspricht der Regel „roter Ring statt stillem Wechsel“ der Konfiguration (13.11.2026). Die Importzeile steht im Hinweis zum Kopieren; die Gründe für das Scheitern von `litert-lm import` in Termux (`os.link`, `HANDYTEST.md` EM7) gehören dazu, falls die Umgehung nötig ist. Ist `gemma4-e4b` nicht da, `gemma4-e2b` aber schon, nur **anbieten**, nicht umschalten.
3. **Sprachanweisung: Vorschlag, Entscheidung beim Entwickler und Dashboard-Strang, nicht jetzt bauen.** Die Messung (E2B ignoriert sie im Systemprompt in der Hälfte der Fälle) spricht dafür, sie zusätzlich an die letzte Nutzer-Nachricht zu hängen, **nur beim Senden und nie im gespeicherten Verlauf** (sonst steht sie in jeder Unterhaltung und im Export). Weil der Standard jetzt E4B ist, der sie befolgt, ist die Dringlichkeit klein; Folgeaufgabe, wenn E2B in schnellen Abläufen auf Deutsch antworten soll. Eintrag in `STAND.md`, Nächste Aufgaben.

**Reihenfolge und Test:** Wie Abschnitt 4. Zusätzlich: der Test, der Qwen als Rückfall erwartet, wird mit angepasst (nicht gelöscht). Handytest vom Entwickler: frischer Start ohne gespeicherte Einstellungen (Browserdaten der App löschen oder Browsertab) zeigt Nativ, LiteRT-LM, `gemma4-e4b`; mit entferntem `gemma4-e4b` erscheint der Hinweis mit der Importzeile.
