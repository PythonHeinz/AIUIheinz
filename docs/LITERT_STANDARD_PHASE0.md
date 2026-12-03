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

**Auffälligkeit und Aufklärung (Entwickler, 22:04 bis 22:05):** `~/.litert-lm` belegt 8,0 GB, die Modelle laut `litert-lm list` nur 2,9 GB. `du` je Ordner: `models` 5,1 GB, `cache` 2,9 GB (alles unter `cache/huggingface`), `downloading` 3,5 KB. Aufschlüsselung (Ausgabe von `du -ah` und `ls -li`):
- **Modelle** in `models/<id>/model.litertlm`: `gemma4-e2b` 2,59 GB, `embeddinggemma2` 485 MB.
- **Zwischenspeicher neben den Modellen** (`*.xnnpack_cache`, `*_mldrift_weight_cache.bin`), von der Engine beim Laden angelegt: bei `gemma4-e2b` rund 1,8 GB (u. a. 748 MB `mldrift_weight_cache.bin`, 753 MB `xnnpack_cache`, 208 MB Vision, 88 MB Audio), bei `embeddinggemma2` rund 0,44 GB. Zusammen rund 2,2 GB. Vermutung (nicht geprüft): beschleunigen den nächsten Start; ohne sie wäre der erste Start danach langsamer. Konfigurationsschlüssel `cache` (`disk`, `memory`, `no`) steuert das laut Doku.
- **Download-Originale** in `cache/huggingface/litert-community/…`: `gemma-4-E2B-it.litertlm` (2,59 GB, 09.11.) und `embeddinggemma-2-740m.litertlm` (485 MB, 02.12.). **Echte zweite Kopien**: andere Inode-Nummern, Verweiszähler 1, gleiche Größe wie die importierten Modelle. Rund **2,9 GB**, vom Betrieb vermutlich nicht gebraucht (nicht geprüft: ob ein späteres `litert-lm import` oder ein Update sie wieder braucht; ein Neuimport würde sie neu laden).
- Die Gallery-App ist nicht die Ursache (Android trennt die Appspeicher; der Ordner gehört `litert-lm`).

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

Summe der drei stärksten Ollama-Kandidaten (Qwen abliterated, `gemma:2b`, `nomic-embed-text`): rund 4,1 GB. Die **Download-Originale** in `~/.litert-lm/cache/huggingface` (2,9 GB) sind der größte und risikoärmste Posten, weil sie nicht zu einem Modell gehören, das wir betreiben. Löschbefehl je Modell: `ollama rm <Name>`; für LiteRT-LM ist der Befehl noch nicht belegt (`litert-lm --help`).

**Ausgeführt 03.12.2026, 22:07 (Freigabe des Entwicklers, Ausgabe von ihm):** `rm -r ~/.litert-lm/cache/huggingface`. Danach `df`: 99 GB belegt, **11 GB frei** (vorher 7,8 GB); `~/.litert-lm` 5,1 GB (vorher 8,0 GB). Anfrage „Sag Hallo.“ an `gemma4-e2b` über `serve` antwortet („Hallo! Wie kann ich dir heute helfen?“). Einbettung `embeddinggemma2` nach dem Löschen geprüft (22:08, Entwickler): `/v1/embeddings` liefert 768 Werte. Weiter offen: Ollama-Kandidaten (Tabelle oben), keine Freigabe.

**Ausgeführt 03.12.2026, 22:09 (Freigabe des Entwicklers, Ausgabe von ihm):** `ollama rm gemma:2b`, `ollama rm nomic-embed-text`. Danach 12 GB frei (89 % belegt), `ollama list`: `embeddinggemma:latest`, `…Qwen2.5-3B-Instruct-abliterated…`, `qwen2.5:3b`, `gemma2:2b`. Die Qwen-Abliterated-Fassung bleibt vorerst (Person Heinz zeigt in `lib/personas.js` darauf). Nicht geändert: Rückfallliste `FALLBACK_MODELS` in `lib/dashboard/state.js` (nennt `gemma:2b`) und Schema `nomic` in `lib/embed/schema.js` (Fundament, bei Gelegenheit bereinigen; die App zeigt den Hinweis „Modell nicht installiert“).

## 4 Tempo und Qualität, erste Vergleichsmessung (Entwickler, Dashboard, 03.12.2026, 22:13 bis 22:18)

Aufbau: Dashboard, Person Heinz, ein Satz („Erkläre in fünf Sätzen, wie ein Kühlschrank funktioniert“), Werte aus der Anzeige unter der Antwort (In, Out, T/s, Start). Einzelmessungen, jeweils nach geladenem Modell (Gemma: zweiter Lauf, Angabe des Entwicklers).

| Engine / Modell | Eingabe | Ausgabe | Tempo | Start |
|---|---|---|---|---|
| LiteRT-LM `gemma4-e2b` (Satz mit „Antwort auf Deutsch“) | 361 | 96 | 13,2 T/s | 3,6 s |
| Ollama `qwen2.5:3b`, erster Lauf (lädt das Modell, Satz ohne „Antwort auf Deutsch“) | 364 | 112 | 3,3 T/s | 28,1 s |
| Ollama `qwen2.5:3b`, zweiter Lauf (503 Eingabetoken: der erste Austausch steht im Verlauf) | 503 | 72 | 3,0 T/s | 10,5 s |

- **Tempo:** Gemma auf LiteRT-LM rund das Vierfache von Qwen auf Ollama; der Start ist bei Gemma auch ohne Verlauf kürzer. Vergleichbarkeit eingeschränkt: zwei verschiedene Modelle, Einzelmessung, bei Qwen anderer Satz und im zweiten Lauf längerer Prompt. **Backend bei der Gemma-Messung: GPU** (Einstellung „Backend (LiteRT-LM)“ unter Menü → Verbindung → Engine, Angabe des Entwicklers 22:22; das Dashboard sendet dann `gemma4-e2b,gpu`). Die Curl-Tests zu Temperatur und Seed (Abschnitt 1) liefen ohne Suffix, also mit der Vorgabe des Servers (`start.sh`, keine `config.json`); ob das GPU oder CPU war, ist nicht belegt. Offen: dieselbe Messung mit CPU.
- **Qualität (Urteil des Entwicklers: „hammermäßig gut“ für Gemma; Sichtung der Texte):** Gemma erklärt kurz den Kreislauf mit Kompressor, Kondensator und Verdampfer sachlich richtig und im Ton der Person Heinz, hält aber „fünf Sätze“ nicht ein (sieben). Qwen enthält sachliche Fehler („Magnetrohrkühlung für den Herd“, „Luft zu wärmen“). Ein Satz, ein Thema: noch kein Qualitätsvergleich im Sinne des Auftrags (Punkt 5, Handyliste), sondern ein erster Eindruck.
- **Folgerung (vorläufig, nur aus dieser Messung):** Für kurze Erklärungen auf Deutsch ist `gemma4-e2b` über LiteRT-LM bei Tempo und Inhalt vorn; die Entscheidung zur Standard-Engine trifft der Entwickler nach Phase 0.

**Backend-Vergleich (Entwickler, 22:23 bis 22:29):** Dashboard mit Backend CPU (einfacher Modellname): 12,3 T/s (erster Lauf nach Umstellung, Start 9,9 s, Modell lädt) und **13,0 T/s, Start 1,1 s** (zweiter Lauf, 451 Eingabetoken, Antwort wortgleich mit dem ersten Lauf), gegenüber GPU 13,2 T/s, Start 3,6 s. Die Antwortsprache (Systemprompt „Antworte auf Deutsch.“ hinter englischem Persona-Text) hat `gemma4-e2b` bei einer deutschen Frage zweimal ignoriert („Dude, …“, Englisch); mit „Antwort auf Deutsch“ in der Nutzernachricht kam Deutsch („Digger, …“). Qwen 2.5 3B und Gemma 2 2B halten sich laut Entwickler an die Oberflächensprache (nicht gemessen). Direktmessung am Server mit den Namen `gemma4-e2b`, `,cpu`, `,gpu`: Einzelheiten und Befunde (u. a. `max_tokens` wirkt nicht, die GPU ist nicht schneller) in `SCHNITTSTELLEN.md` 2.2.

## 5 Zwischenempfehlung und offene Punkte (Stand 03.12.2026, 22:31)

Aus den Messungen dieses Abends (alle Einzelmessungen, Pixel 9 Pro) und dem Praxiseindruck des Entwicklers (er arbeitet seit Wochen mit dem Dashboard; sein Urteil: Gemma über LiteRT-LM „revolutionär“ gegenüber Ollama, deckt sich mit den Zahlen):

- **Spricht für LiteRT-LM als Offline-Basis der Werkzeuge:** rund viermal so hohes Tempo wie Qwen 2.5 3B auf Ollama (13 gegen 3 T/s), kürzerer Start, bessere Antworten im Test (Abschnitt 4), kleiner Speicherbedarf (2,4 GB plus Einbettung 462 MB), Einbettung läuft (768 Werte), Bild lesen bestätigt (30.11.).
- **Spricht dagegen oder braucht eine Lösung:** `temperature`, `seed` und `max_tokens` wirken bei `serve` nicht (Anfrage und, soweit gemessen, Datei); Regler müssen bei LiteRT-LM als „wirkt nicht“ gekennzeichnet werden (Phase 1, Fundament). Sprachvorgabe im Systemprompt wird von Gemma 4 E2B weniger beachtet (Maßnahme im Dashboard-Strang: Vorgabe in die Nutzernachricht). Ollama bleibt Labor (Regler, Modellauswahl).
- **Entscheidung beim Entwickler:** Standard-Engine der Werkzeuge (global oder je Werkzeug), Reihenfolge Phase 1. Die vier Fragen stehen in `agent/AUFTRAG_Modelle_LiteRT.md`.
- **Noch nicht erledigt aus Phase 0:** Punkt 2 (weitere Anfragefelder `system`, `stop`, `response_format`, `stream` bei `serve`; `max_tokens` ist geklärt), Punkt 3 (Zeit bis zum ersten Zeichen, Speicher bei zwei Modellen, Wärme, Gemma E4B), Punkt 4 (Modellverfügbarkeit, Quellen prüfen), Punkt 5 als Handyliste (Frag Heinz, Filter, Bild lesen), Punkt 6 (Funktionsumfang: JSON, Bild, Audio, Denken, Funktionsaufruf). Vergleich mit `gemma2:2b` ausgelassen (Entscheidung des Entwickler 22:31, Praxiseindruck reicht).
- **Zu erledigen vom Entwickler:** Rückfrage an Google (Entwurf in Abschnitt 2) einstellen, falls er will.
