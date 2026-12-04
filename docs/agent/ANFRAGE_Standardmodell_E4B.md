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

## 6 Stand und Wartepunkt (Strang Modelle, 04.12.2026, 19:05)
**Der Bau ist noch nicht gestartet.** Root hat ihn in Abschnitt 5 freigegeben, aber der Entwickler hat am 04.12.2026 um 19:03 gemeldet, dass der Strang **AIUIheinz-Personen** gerade die Personen neu konfiguriert (Zeile unter „Aktive Arbeit“: `lib/personas.js`, `lib/providers.js` nur `DEFAULT_CHAT_SYSTEM`, `lib/dashboard/build.js`, `init.js`, `lib/chat/send.js`, `base.js`, `lib/sprache.js`). Das überschneidet sich mit `lib/personas.js` und `lib/providers.js` aus Abschnitt 2. Der Strang Modelle baut erst, wenn die Zeile des Strangs Personen entfernt ist.

**Reihenfolge nach Entwickler (19:03):**
1. Strang Personen beendet seine Arbeit (Prompts, Töne, Sprachzeile) und pusht.
2. **Root entscheidet mit dem Entwickler, ob E2B oder E4B Standard für den Offline-Modus ist.** Bisheriger Beschluss: E4B (Abschnitt 1), E2B nur für schnelle Abläufe. Der Entwickler hat das noch einmal offen gestellt („2b oder 4b“).
3. Dabei werden die **Standardkonfigurationen für den Chat** fest hinterlegt (Modell, Modus, Person, Regler).
4. Danach baut der Strang Modelle nach Abschnitt 2 und 5.

**Entscheidungsgrundlage (alles am Pixel 9 Pro, Messung und Eindruck des Entwicklers):**
| | E2B | E4B |
|---|---|---|
| Tempo | ca. 12 T/s | ca. 8 T/s |
| Start warm / Kaltstart | 3,4 bis 4,5 s / 10,7 s | 5,1 bis 8,1 s / 66 s |
| Deutsch bei DE (Aufgaben 1, 3, 4, 6) | 3 von 5 | 5 von 5 |
| Platz mit Zwischenspeicher | 4,2 GB | 5,8 GB |
| Chat-Eindruck | gut, auch bei Wilson (Survival) deutlich besser als Gemma 2 2B | beste Chat-Erfahrung (Entwickler) |
Quellen: `docs/LITERT_STANDARD_PHASE0.md` Abschnitte 6 und 7, Testblatt `docs/MODELLTEST_E4B.md`. Grenzen der Messung: Backend (CPU oder GPU) bei Abschnitt 7 nicht notiert; Aufgabe 5 nicht vergleichbar (E2B mit DE, E4B mit EN); je Aufgabe ein oder zwei Läufe.

**Gerätestand:** LiteRT `gemma4-e4b`, `gemma4-e2b`, `embeddinggemma2`; Ollama ohne Modell (`qwen2.5:3b` am 04.12.2026 gelöscht), 24 GB frei. Folge: `DEFAULT_CHAT_MODEL`, `FALLBACK_MODELS` und die Modellfelder in `personas.js` zeigen auf nicht mehr vorhandene Ollama-Modelle, bis der Bau erfolgt ist.

**Bereits erledigt in diesem Strang (nichts davon berührt die Personen):** Löschen-Knopf der Hub-Seite „Modelle“ (am Handy bestätigt), Sampler und Token-Grenze für LiteRT (Stufe 1), Testblatt, Messungen.

## 7 Stand vom Strang AIUIheinz-Personen (04.12.2026, 20:30) – Wartepunkt aus Abschnitt 6 ist erfüllt
- **Strang Personen hat gepusht** (Schritte 1 und 2, Commits bis `38cd107`); seine Zeile unter „Aktive Arbeit“ ist entfernt. Der Strang Modelle darf bauen.
- **Entscheidung des Entwicklers 04.12.2026, 20:07 (Punkt 2 und 3 aus Abschnitt 6):** Standard des Heinz Chat = **neutrale Person** (nicht Nativ), **LiteRT-LM**, **`gemma4-e4b`**. E4B ist damit beschlossen (die Frage „2b oder 4b“ ist entschieden). Heinz, Wilson und Nativ sind im Heinz Chat per Seitenleiste wählbar (`lib/chat/person.js`), sie tauschen nur Prompt und Ton.
- **Schon gebaut vom Strang Personen, auf ausdrückliche Bitte des Entwicklers (nur diese Zeilen in `lib/providers.js`):** `P.DEFAULT_CHAT_PROVIDER = 'litert'`, `P.DEFAULT_CHAT_MODEL = 'gemma4-e4b'`, Ton 0,6/0,9/40, Kontext 4096, Threads 2; Rückfall des Anbieters in `chatDefault()` und `defaultChatConfig()` auf `litert`. Der Test des Erststarts erwartet nun LiteRT/`gemma4-e4b` statt Qwen (`test_heinz_chat_first_start_runs_with_the_built_in_neutral_litert_default_and_has_no_choice`).
- **Noch offen für den Strang Modelle (nicht gebaut):** `lib/dashboard/state.js` (`FALLBACK_MODELS`), `lib/personas.js` (Felder `model`, `alt` von Wilson und Heinz zeigen weiter auf gelöschte Ollama-Modelle; die Prompts und Töne dort gehören dem Strang Personen), Kopfkommentar in `lib/chat/model.js` („bringt Qwen mit“), `start.sh`, und der Hinweis „Modell fehlt“ mit Importzeile in der Standardkonfiguration (Abschnitt 5, Punkt 2). Bitte `personas.js` nur in den Feldern `model` und `alt` anfassen und `test_personas_live_outside_the_models` anpassen.

## 8 Erledigt (Root, 04.12.2026, auf Wunsch des Entwicklers)
Der offene Rest aus Abschnitt 7 ist gebaut (Einzelheiten `ENTWICKLUNGSVERLAUF.md` 04.12.2026, Root): `personas.js` (nur `model`, `alt`), `FALLBACK_MODELS` leer, Kommentar `chat/model.js`, `start.sh` (Ollama nur mit Modellen), Hinweis „Modell fehlt“ im Heinz Chat, Tests. **Der Strang Modelle baut daran nichts mehr.** Für ihn bleibt: den Importbefehl für `gemma4-e4b` an der Quelle belegen (`MODELLQUELLEN.md` A2) und in den Hinweis (`hint_missing`, `lib/chat/i18n.js`) einsetzen; `test_personas_live_outside_the_models` ist angepasst.
