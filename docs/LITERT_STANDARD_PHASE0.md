# LiteRT-LM als Standard-Engine: Phase 0 (Zwischenstand)

Strang AIUIheinz-Modelle, Auftrag `agent/AUFTRAG_Modelle_LiteRT.md`. Messwerte stammen vom Entwickler am Pixel 9 Pro (Termux); Einzelheiten und Wortlaut in `SCHNITTSTELLEN.md` 2.2. Nichts hier ist mehr als die dort belegte Messung.

## 1 Sampler (Temperatur, Seed, Top-K) bei `litert-lm serve`

| Frage | Ergebnis (03.12.2026) |
|---|---|
| Wirken `temperature` und `seed` aus der Anfrage? | Nein, weder in 0.19.1 noch in 0.20.1 (je mehrere Anfragen, identische Texte). |
| Wirken sie aus `~/.litert-lm/config.json` (`default`)? | Bisher nein (Temperatur 2, `top_k` 100, auch mit `backend` `cpu`; 0.20.1). |
| Liest `serve` die Datei überhaupt? | Ja, beim Laden der Engine: `max_num_tokens` 60 führt zu HTTP 500 „Failed to allocate tensors“. |
| Liest `serve` die Datei je Anfrage neu? | Nein; Änderung ohne Neustart blieb ohne Wirkung (die Engine ist nach der ersten Anfrage geladen). |

Offen: `seed` und `top_p` in der Datei, Eintrag `models.<id>`, ob `backend` `cpu` wirklich greift, Gegenprobe in der Gallery.

## 2 Entwurf für die Rückfrage an Google (vom Entwickler einzustellen)

Ziel: `google-ai-edge/LiteRT-LM`, im Ticket #2080 oder als neues Issue.

> `litert-lm serve` (0.20.1, Android arm64 / Termux, Pixel 9 Pro, Modell gemma4-e2b): Sampler-Parameter haben keine Wirkung. Fünf Anfragen an `/v1/chat/completions` mit `temperature` 1,5 und 0 sowie `seed` 1 bis 4 liefern denselben Text. Auch mit `~/.litert-lm/config.json` (`{"default":{"backend":"cpu","temperature":2,"top_k":100}}`, Server neu gestartet) bleibt der Text gleich, obwohl die Datei gelesen wird (`max_num_tokens` 60 lässt das Laden der Engine scheitern). Erwartet: `temperature`, `top_p`, `top_k`, `seed` und `stop` aus der Anfrage oder wenigstens aus der Datei wirken. Frage: Werden die Werte an die Engine weitergereicht, und gilt der Fix aus 0.20.0 auch für `serve`?

(Text vor dem Einstellen mit dem Entwickler prüfen.)

## 3 Speicher: Bestandsaufnahme (Nachtrag B, Entwickler 03.12.2026, 22:02)

Gerät: Pixel 9 Pro, `/data` 109 GB, belegt 102 GB, **frei 7,8 GB (93 %)**. `du`: `~/.litert-lm` 8,0 GB, `~/.ollama` 7,7 GB. Nichts wurde gelöscht; Entscheidung des Entwicklers steht aus, auch die Entscheidung zur Standard-Engine (Ollama bleibt Labor).

**Auffälligkeit:** `~/.litert-lm` belegt 8,0 GB, die Modelle laut `litert-lm list` zusammen nur 2,9 GB (2,4 GB `gemma4-e2b` plus 462 MB `embeddinggemma2`). Rund 5 GB liegen offenbar in `cache` und `downloading` (nicht ausgewertet; nächster Schritt: `du` je Unterordner).

| Modell | Engine | Größe | Genutzt von (aus dem Repo) | Vorschlag |
|---|---|---|---|---|
| `gemma4-e2b` | LiteRT-LM | 2,4 GB | `lib/providers.js`, `capabilities.json`; Bild lesen (am Handy bestätigt 30.11.) | behalten |
| `embeddinggemma2` | LiteRT-LM | 462 MB | Einbettung (`lib/embed/anbieter.js`, bevorzugt) | behalten |
| `embeddinggemma:latest` | Ollama | 621 MB | `lib/embed/anbieter.js` (zweite Wahl nach `embeddinggemma2`) | Kandidat, doppelt zu `embeddinggemma2`; erst nach Entscheidung zur Engine |
| `nomic-embed-text:latest` | Ollama | 274 MB | nur Schema in `lib/embed/schema.js`, Eintrag letzter in der Rangfolge | Kandidat; laut `AUFTRAG_Modelle_LiteRT.md` für Deutsch ungeeignet (Messung dort genannt, hier nicht nachgeprüft) |
| `hf.co/…Qwen2.5-3B-Instruct-abliterated-GGUF:Q4_K_M` | Ollama | 2,1 GB | `lib/personas.js` (Modell der Person Heinz, Rückfall `qwen2.5:3b`) | Kandidat (Entwickler: nur zum Ausprobieren); Person Heinz zeigt dann auf ein anderes Modell, `personas.js` anzupassen (Fundament, Rückfrage) |
| `gemma:2b` | Ollama | 1,7 GB | nur Rückfallliste `FALLBACK_MODELS` in `lib/dashboard/state.js` | Kandidat (alte Gemma-1-Fassung) |
| `gemma2:2b` | Ollama | 1,6 GB | `lib/personas.js`, `lib/data/modes.json`, `lib/dashboard/state.js`, `tools/design/index.html` | behalten, bis die Engine entschieden ist |
| `qwen2.5:3b` | Ollama | 1,9 GB | Standardmodell `DEFAULT_CHAT_MODEL` (`lib/providers.js`), Modi, Personen, Dashboard | behalten |

Summe der drei stärksten Kandidaten (Qwen abliterated, `gemma:2b`, `nomic-embed-text`): rund 4,1 GB. Löschbefehl je Modell: `ollama rm <Name>`; für LiteRT-LM ist der Befehl noch nicht belegt (`litert-lm --help`).
