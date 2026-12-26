# Schnittstellen der Engines (Fähigkeitenübersicht)

Strang „AIUIheinz-Modelle“, Phase 1. Stand: 10.11.2026. Reine Recherche aus Anbieterdokus, **nichts davon ist auf dem Handy geprüft**. Zweck: Die App soll später je Engine und Modell zeigen, welcher Regler wirkt, ignoriert wird oder nur lokal gilt (KONZEPT 18.2). Quellen, Preise und Gratisstufen stehen in `docs/MODELLQUELLEN.md`; hier nur, was die Schnittstelle betrifft.

**Status je Aussage:** **belegt** = in der Anbieterdoku gelesen (Quelle genannt). **Drittquelle** = Forum, Blog, Fremd-Referenz, nicht vom Anbieter. **vermutet** = Schluss aus Verwandtem. **unbekannt** = nicht gefunden. Alles Vermutete und Unbekannte geht in die Sonde (Abschnitt 4).

Bisher bearbeitet: Google AI Studio (Gemini API) und LiteRT-LM serve. Offen: Ollama (im Code und in `docs/OLLAMA_UND_MODELLE.md` bekannt, hier noch nicht als Matrix), OpenRouter, Groq, Mistral, Ollama Cloud, llama.cpp-Server.

---

## 1 Google AI Studio (Gemini API)

Zwei Wege zum selben Dienst. Schlüssel kommt aus Google AI Studio.

| | OpenAI-kompatibel | nativ |
|---|---|---|
| Basis | `https://generativelanguage.googleapis.com/v1beta/openai/` | `https://generativelanguage.googleapis.com/v1beta/` |
| Chat | `POST …/chat/completions`, Kopf `Authorization: Bearer <Schlüssel>` | `POST …/models/<modell>:generateContent` (und `:streamGenerateContent`), Kopf `x-goog-api-key` |
| Modellliste | `GET …/openai/models` (Felder unbekannt, vermutet nur `id`) | `GET …/models` (siehe 1.2) |
| Parameter | OpenAI-Namen plus `extra_body.google.…` | `generationConfig` mit Gemini-Namen |

Quelle: ai.google.dev/gemini-api/docs/openai, ai.google.dev/api/models (belegt).

Google empfiehlt selbst, den nativen Weg zu nehmen, wenn man keine OpenAI-Bibliothek braucht (belegt, Compat-Seite).

### 1.1 Parameter (Matrix)

| Parameter | OpenAI-kompatibel | nativ (`generationConfig`) | Status / Bemerkung |
|---|---|---|---|
| Temperatur | `temperature` | `temperature` | belegt. Bereich je Modell: 0 bis `maxTemperature` (aus Modellliste). **Gemini 3:** Google rät dringend, bei 1.0 zu bleiben; niedrigere Werte können zu Schleifen und schlechterer Leistung führen (belegt, Gemini-3-Leitfaden). Eine Firebase-Referenz markiert für 3.x `temperature` und `topK` als „wird ignoriert“; Auszug nicht eindeutig lesbar (Drittquelle). **Sonde.** |
| top_p | `top_p` | `topP` | belegt (Feld in der Modellliste), Wirkung bei 3.x wie oben unklar |
| top_k | nicht Teil von OpenAI; vermutet ignoriert | `topK` | Modellliste nennt `topK`-Vorgabe (belegt). Im kompatiblen Weg **unbekannt**: vermutlich ignoriert oder nur über `extra_body`. **Gemessen 11.11.2026 (gemini-3.8-flash, nativ, Temperatur 2): `topK` 1 ergab drei verschiedene Antworten, der Wert wirkt bei Gemini 3 nicht** (wird akzeptiert, HTTP 200). |
| max. Token | `max_tokens`, `max_completion_tokens` (Drittquelle) | `maxOutputTokens` | Obergrenze je Modell `outputTokenLimit` in der Modellliste (belegt). **Bei Denkmodellen zählen Denk-Token vermutlich mit** (Vorwissen, nicht geprüft): zu kleiner Wert kann eine leere Antwort ergeben. Sonde |
| Stoppsequenzen | `stop` (Drittquelle) | `stopSequences` (bis 5, Firebase-Referenz) | belegt für nativ, Drittquelle für kompatibel |
| Seed | vermutet ja | `seed` | nativ belegt (Vertex-Doku: „bestmöglich gleich, nicht garantiert“). Kompatibel unbekannt |
| frequency_/presence_penalty | vermutet ja | `frequencyPenalty`, `presencePenalty` | **Gemini 3.x: Anfrage mit diesen Feldern endet mit Fehler 400** (Firebase-Referenz, Drittquelle). Bei 2.5 möglich. Das ist der wichtigste Stolperstein für unsere Regler. Sonde |
| Anzahl Antworten | `n` | `candidateCount` | 3.x: wird ignoriert, „stattdessen parallele Anfragen“ (Firebase-Referenz) |
| Systemrolle | `role: "system"` (belegt, Beispiel der Doku) | `systemInstruction` | belegt |
| Denkaufwand | `reasoning_effort` | `thinkingConfig.thinkingLevel` / `thinkingBudget` | siehe 1.3 |
| Streaming | `stream: true` | `:streamGenerateContent` | belegt. Token-Zählung: siehe 1.4 |
| JSON-Ausgabe | `response_format` (`json_schema` oder `text`; Drittquelle) | `responseMimeType: "application/json"`, `responseSchema` / `responseJsonSchema` | belegt für nativ |
| Bild-Eingabe | `image_url` (URL oder Base64) | `inlineData` / Datei | vermutet ja bei den meisten Modellen (Modellliste sagt nur `supportedGenerationMethods`, nicht Fähigkeiten) |
| Werkzeuge | `tools`, `tool_choice` | `tools` | belegt (Compat-Seite zeigt Beispiel) |
| Kontextfenster | nicht einstellbar | nicht einstellbar | fest je Modell: `inputTokenLimit` (belegt) |
| Unbekannte Parameter | **offen** (Doku nennt nur für Bilder: unbekannte Felder werden still ignoriert) | meist Fehler 400 bei Feldern, die das Modell nicht kennt (Gemini-3-Penalties als Beleg) | **Das ist der Kern der Sonde** |

### 1.2 Modellliste (nativ) belegt

`GET /v1beta/models` liefert je Modell (belegt, ai.google.dev/api/models):
- `name` (`models/<id>`), `baseModelId`, `version`, `displayName`, `description`
- `inputTokenLimit`, `outputTokenLimit`
- `supportedGenerationMethods` (zum Beispiel `generateContent`, `countTokens`, `embedContent`): damit lassen sich Chatmodelle von Einbettungs- und Bildmodellen trennen
- **`thinking`** (Boolean: Modell kann denken)
- **`temperature`** (Vorgabe), **`maxTemperature`**, `topP`, `topK` (Vorgaben)

Seiten: Standard 50 je Aufruf, höchstens 1000, weiter mit `pageToken` (belegt).

Folgerung für die App: Modellliste **nativ** abrufen, auch wenn der Chat über den kompatiblen Weg läuft. Daraus lassen sich Temperaturschieber (0 bis `maxTemperature`), Token-Obergrenze, „Modell denkt“ und Chat-tauglich ableiten, ohne Modellnamen fest zu verdrahten. Was die Liste **nicht** sagt: Bild- oder Audiofähigkeit, Preise, Gratislimits, welche `generationConfig`-Felder das Modell ablehnt (unbekannt, Sonde).

### 1.3 Denken (Reasoning)

Belegt (ai.google.dev/gemini-api/docs/openai und …/gemini-3):
- **Gemini 3:** `thinking_level` mit `minimal`, `low`, `medium`, `high`. Gemini 3.1 Pro kennt kein `minimal`; Gemini 3 Flash und 3.1 Flash-Lite kennen alle vier. Standard ist `high` (dynamisch), bei Flash-Lite `minimal`. `minimal` heißt „wahrscheinlich kein Denken“, nicht garantiert. **Denken lässt sich bei 3.x nicht ausschalten.**
- **Gemini 2.5:** `thinking_budget` (Token; 0 schaltet ab, -1 dynamisch; bei 2.5 Pro nicht abschaltbar, 2.5 Flash-Lite ab 512).
- **`thinking_level` und `thinking_budget` zusammen in einer Anfrage ergeben Fehler 400.** In der kompatiblen Schnittstelle dürfen auch `reasoning_effort` und `thinking_level`/`thinking_budget` nicht gleichzeitig stehen.
- Zuordnung `reasoning_effort` (kompatibel), nach aktueller englischer Doku: `minimal` → 3.1 Pro `low`, Flash-Lite und 3 Flash `minimal`, 2.5 Budget 1.024; `low` → `low`, 1.024; `medium` → `medium`, 8.192; `high` → `high`, 24.576. `none` nur für 2.5. Ältere Doku-Fassungen kennen nur `low` und `high` bei Gemini 3 (Widerspruch zwischen Fassungen: Stand der Seite prüfen).
- Denkzusammenfassung: nativ `thinkingConfig.includeThoughts`, kompatibel `extra_body.google.thinking_config.include_thoughts` (belegt).
- Gedanken-Signaturen (`thoughtSignature`) bei Gemini 3: bei Mehrschritt-Werkzeugaufrufen zurückschicken (belegt); für reinen Chat nach Doku nicht nötig, **Sonde bestätigen**.

### 1.4 Token-Zählung und Kosten

- Kompatibel: `stream_options: {include_usage: true}` wird laut Google-Forum (Mitarbeiter-Antwort) unterstützt, ist aber **nicht Standard**; ein anderer Nutzer sah die Nutzung ohne den Parameter im letzten Block. Widerspruch, Sonde (Drittquelle).
- Nativ: Antwort enthält `usageMetadata` (Eingabe-, Ausgabe-, Denk-Token). Vorwissen, in dieser Sitzung nicht gelesen: **vermutet**.
- Preise liefert keine der beiden Listen. Preise je Modell nur aus der Preisseite (Handarbeit oder Datei).

### 1.5 Was für die Oberfläche folgt (Vorschlag, noch Phase 2)
- Für Gemini die Regler **Temperatur** (mit Hinweis bei 3.x „Standard 1,0 empfohlen“), **Max. Token**, **Stopp**, **Denkaufwand** (je nach Modell `minimal/low/medium/high` oder Budget) anbieten.
- **top_k** nur nativ; **Penalties** bei Gemini 3 ausgrauen mit Grund „führt zu Fehler 400“ (nach Bestätigung durch die Sonde); **Kontext** nicht einstellbar (fest).
- Die jetzige Anbieterschicht sendet nur `temperature`, `top_p`, `max_tokens`, `stop` (KONZEPT 18.2): das ist für Gemini ungefährlich, aber `top_p` bei 3.x ist ungeklärt.
- Ein dritter Weg ist möglich: nativ sprechen (eigener Block in `lib/providers.js`). Vorteil: `topK`, `seed`, `thinkingConfig`, Modellliste aus einer Quelle. Nachteil: eigenes Format neben dem OpenAI-Format. Entscheidung beim Entwickler.

---

## 2 LiteRT-LM (`litert-lm serve`)

Quelle: ai.google.dev/edge/litert-lm (CLI, OpenAI-Compatible Server, CLI Configuration; belegt, sofern nicht anders vermerkt). Die Dokumentation zum Server ist **sehr knapp**.

### 2.1 Server
- Start: `litert-lm serve`. Lädt alle importierten Modelle der lokalen Registry dynamisch.
- **Optionen laut `litert-lm serve --help` auf dem Handy (Ausgabe des Entwicklers, 10.11.2026, gemessen):** `--config FILE` (eigene `config.json` statt `~/.litert-lm/config.json`), `--host` (Standard **127.0.0.1**), `--port` (Standard 9379), `--cors-origin TEXT` (erlaubte CORS-Ursprünge, mehrfach angebbar; Standard: keine, CORS aus), `--verbose`. Die Doku-Seite nennt dagegen `--host 0.0.0.0` als Standard und kennt weder `--config` noch `--cors-origin`: **die Doku ist älter als die installierte Version, die Messung auf dem Gerät gilt.**
- `--cors-origin` liefert keine Werte, sondern erlaubt dem Browser den Zugriff: Die Seite auf `http://localhost:3000` darf `serve` nur aufrufen, wenn dieser Ursprung angegeben ist. Mit der Thread-Verteilung hat das nichts zu tun (Threads: `cpu_thread_count` in der Konfiguration).
- `--config FILE` erlaubt mehrere getrennte Konfigurationsdateien (Profile), ohne `~/.litert-lm/config.json` anzufassen: nützlich für `server.py` (siehe 2.3).
- Endpunkte: `GET /v1/models`, `POST /v1/chat/completions` (Streaming unterstützt; wie man es einschaltet, zeigt die Seite nicht), **`POST /v1/embeddings`** (nur wenn ein Einbettungsmodell geladen wird; Eingabe Text, Bild, Audio oder gemischt; Beispiel `embedding-gemma-v2.litertlm,gpu`).
- Modellname im Request: Beispiel `gemma4-12b` (Alias beim Import). In Beispielen steht auch `gemma4-12b,gpu` bzw. `embedding-gemma-v2.litertlm,gpu`: ein **Suffix nach dem Komma wählt das Backend**; **belegt 03.12.2026 (Serverdoku): Format `model_id[,backend][,max_tokens]`, also auch die Kontextlänge je Anfrage**, siehe `MODELLQUELLEN.md` A2.

### 2.2 Parameter: Server-Konfiguration statt Anfrage
Die Doku zur Konfiguration (`~/.litert-lm/config.json`, ab Version 0.15.0) sagt: Eine OpenAI-Anfrage enthält keine LiteRT-LM-eigenen Parameter wie das Backend. Deshalb löst `serve` die Einstellungen **aus der Datei** auf, anhand des `model`-Feldes (Eintrag `models.<id>` überschreibt `default`). So lassen sich **Aliase mit verschiedenen Leistungsprofilen** definieren, ohne den Client zu ändern.

Schlüssel (alle optional, belegt): `backend` (`cpu`, `gpu`, `npu`), `audio_backend`, `vision_backend`, `cpu_thread_count`, `gpu_decode_steps_per_sync`, `cache` (`disk`, `memory`, `no`), `max_num_tokens` (Prompt plus Ausgabe), `temperature`, `top_p`, `top_k` (ab 1), `seed`, `speculative_decoding` (Multi-Token-Prediction), `thinking` (Boolean), `thinking_budget` (-1 = unbegrenzt/Standard), `activation_data_type` (`fp32`, `fp16`, `int16`, `int8`). Rangfolge: Laufzeit-Argument vor Modelleintrag vor `default` vor Modell-Metadaten vor Engine-Standard (CPU). Die Doku warnt: Nicht unterstützte Backends können die Initialisierung scheitern lassen.

**Messung 03.12.2026, 19:48 (Entwickler, Pixel 9 Pro, `litert-lm serve`, Modell `gemma4-e2b`, `max_tokens` 30, Prompt „Nenne ein ungewöhnliches Tier.“, Ausgabe mit `head -c 400` gekürzt):** Vier Anfragen mit `temperature` 0, 0, 1,5 und 1,5 lieferten dieselbe Antwort (Axolotl, gleicher Wortlaut im sichtbaren Teil). **Befund (nicht abgeschlossen):** Die Anfrage-Temperatur scheint nicht zu wirken; mögliche Ursachen: `serve` ignoriert sie, oder eine feste Seed in der Konfiguration. Gegenprobe offen (Temperatur 1,5 und ohne Seed in `~/.litert-lm/config.json`, `serve` neu starten, Schleife wiederholen; Datei vorher sichern).

**Messung 03.12.2026, 21:10 (Entwickler, gleicher Aufbau):** (a) Mit einer selbst angelegten `config.json` (`default.temperature` 1,5; ob `serve` danach sicher neu gestartet war, ist nicht belegt, ein erster Neustart scheiterte an dem noch laufenden Server) ergaben drei Anfragen ohne Temperatur dieselbe Antwort. (b) Ohne Datei ergaben drei Anfragen mit `temperature` 2 und den Seeds 1, 2, 3 dieselbe Antwort (sichtbar die ersten rund 20 Token). **Befund:** `litert-lm serve` übernimmt `temperature` und `seed` aus der Anfrage offenbar nicht; ob die Datei wirkt, ist **nicht entschieden** (Test (a) unsicher). Folge für die App: Regler Temperatur, Top-P, Top-K und Seed bei LiteRT-LM als „wirkt nicht“ kennzeichnen, bis ein sauberer Test mit Datei und Neustart anderes zeigt; Aliase mit eigenen Profilen über die Datei bleiben der Weg (KONZEPT 19.4).

**Messung 03.12.2026, 21:20 bis 21:23 (Entwickler, gleicher Aufbau, Modellfeld `gemma4-e2b,cpu`):** (a) „Nenne eine Farbe.“, `temperature` 2, Seeds 1, 2, 3: dreimal „Blau“ (Prompt zu eindeutig, nicht aussagekräftig). (b) „Erfinde einen ungewöhnlichen Namen für ein Café und begründe ihn in zwei Sätzen.“, `temperature` 2, Seeds 1, 2, 3, `max_tokens` 80: **dreimal derselbe Text, Zeichen für Zeichen** („Die Chronometerkaffee …“). **Befund:** Auch mit `,cpu` wirken `temperature` und `seed` aus der Anfrage nicht. Dass das Suffix das Backend wirklich umschaltet, ist nicht belegt (die Antwort spiegelt nur den Modellnamen). Bekanntes Ticket: [google-ai-edge/LiteRT-LM #2080](https://github.com/google-ai-edge/LiteRT-LM/issues/2080), GPU und NPU ignorieren Sampler-Parameter, der CPU-Pfad nicht (Ticket rund 220 Tage alt, Status unbekannt); es erklärt (b) nicht allein. Wahrscheinlichste Ursache: `serve` reicht die Request-Felder nicht an die Engine weiter (Vermutung). Die Engine selbst nimmt Sampler-Parameter je Sitzung an (Rust-Binding `SamplerParams`, Flutter `SamplerConfig`). **Offen:** sauberer Test mit `config.json` und gesichertem Neustart (Auftrag `AUFTRAG_Modelle_LiteRT.md`, Phase 0, Punkt 1).

**Versionshinweis (03.12.2026):** Die Messungen oben von 19:48 bis 21:23 liefen mit `litert-lm` **0.19.1** (Version erst nachträglich festgestellt, Angabe des Entwicklers). Die Maintainerin nennt im Ticket #2080 v0.20.0 als Stand, in dem Sampler-Parameter wirken (getestet mit C- und Android-Bibliothek, nicht mit `serve`).

**Messung 03.12.2026, 21:50 (Entwickler, Pixel 9 Pro, `litert-lm` 0.20.1, `serve` nach `pkill` frisch gestartet über `start.sh`, ohne `config.json`-Eintrag im Test, Modell `gemma4-e2b`, `max_tokens` 80, Café-Prompt):** Fünf Anfragen unmittelbar nach dem Start, `temperature` 1,5 mit Seed 1, 2, 3, dann `temperature` 0, dann 1,5 mit Seed 4: **alle fünf Antworten identisch** (sichtbarer Teil: „Café der Vergessenen Chroniken …“). **Befund:** Auch mit 0.20.1 übernimmt `serve` `temperature` und `seed` aus der Anfrage nicht (Vermutung wie oben: die Felder werden nicht weitergereicht). Installation: `pip install -U litert-lm` scheiterte in Termux an `numpy` (Quellbau ohne Compiler; das Termux-Paket `python-numpy` ist für Python 3.14 gebaut, Termux hat 3.13); Weg: `pip install -U --no-deps litert-lm litert-lm-api litert-lm-builder`, danach `litert-lm --version` 0.20.1, Modelle `gemma4-e2b` und `embeddinggemma2` unverändert vorhanden. Nächster Schritt: Test mit `config.json`.

**Messung 03.12.2026, 21:52 bis 22:00 (Entwickler, Pixel 9 Pro, `litert-lm` 0.19.1 auf 0.20.1 aktualisiert, `serve` jeweils per `pkill` beendet und neu gestartet, `max_tokens` 80, Café-Prompt, Modell `gemma4-e2b`; die Anfragen enthielten kein `temperature` und kein `seed`):**
- (a) `config.json` `{"default":{"temperature":2,"top_k":100}}` vor dem Start: drei Antworten, wortgleich mit den Antworten ohne Datei („Café der Vergessenen Chroniken …“).
- (b) Dieselbe Datei geändert **ohne Neustart**, plus `max_num_tokens` 60: Antwort unverändert vollständig (286 Zeichen, `finish_reason` `stop`). Die Datei wird also nicht je Anfrage neu gelesen.
- (c) Mit `max_num_tokens` 60 und **Neustart**: erste Anfrage HTTP 500 „Failed to load engine: … litert_lm_engine_create failed … Failed to allocate tensors“. **Beleg: `serve` liest die Datei und wendet sie beim Laden der Engine an** (das Modell wird erst bei der ersten Anfrage geladen).
- (d) `{"default":{"backend":"cpu","temperature":2,"top_k":100}}`, Neustart, drei Anfragen: drei wortgleiche Antworten wie in (a), je 67 Ausgabetoken.
**Befund:** In 0.20.1 wirken `temperature` und `seed` weder aus der Anfrage noch (soweit gemessen) aus der Datei (`default.temperature` 2, `top_k` 100, `backend` `cpu`); die Datei selbst wird gelesen und beim Laden angewendet (`max_num_tokens`). Nicht geprüft: Schlüssel `seed`, `top_p` in der Datei, Eintrag `models.<id>` statt `default`, Temperatur 0 als Gegenstück zu 2. Der Test mit einer Datei ohne `backend` ergab ebenfalls dasselbe, ob das Backend wirklich auf CPU umschaltet, ist nicht belegt.

**Messung 03.12.2026, 22:29 (Entwickler, `litert-lm` 0.20.1, `serve` ohne `config.json`, Modell `gemma4-e2b`, nicht streamend, `max_tokens` 60, Prompt „Zähle von eins bis dreißig auf Deutsch.“, Zeit mit `date` gemessen, enthält das Lesen des Prompts; je Modellname zwei Läufe hintereinander):**

| Modellname | Lauf | `completion_tokens` | Zeit |
|---|---|---|---|
| `gemma4-e2b` | 1 | 224 | 13,2 s |
| `gemma4-e2b` | 2 | 224 | 13,2 s |
| `gemma4-e2b,cpu` | 1 | 224 | 19,8 s |
| `gemma4-e2b,cpu` | 2 | 224 | 18,5 s |
| `gemma4-e2b,gpu` | 1 | 233 | 21,5 s |
| `gemma4-e2b,gpu` | 2 | 233 | 16,7 s |

**Befunde (Einzelmessung, Streuung nicht untersucht):**
- **`max_tokens` wirkt bei `serve` nicht:** Bei `max_tokens` 60 kommen 224 beziehungsweise 233 Ausgabetoken zurück (ob verdeckte Denktoken mitzählen, ist nicht geprüft; auch dann wäre die Grenze überschritten).
- **Ohne Suffix und `,cpu` dieselbe Tokenzahl (224), `,gpu` eine andere (233):** Das Suffix `,gpu` schaltet offenbar wirklich um (andere Zahlen), der einfache Name entspricht der CPU (passt zur Doku „Engine-Standard CPU“). Damit ist `,gpu` nicht die Erklärung dafür, dass die Sampler-Werte nicht wirken: Der CPU-Pfad zeigt dasselbe.
- **Tempo:** Die GPU ist hier nicht schneller (Dashboard-Messung 22:13 mit GPU 13,2 T/s, 22:25 mit CPU 13,0 T/s). Bei dieser Messung war der einfache Name schneller (13,2 s) als `,cpu` (18,5 s) und `,gpu` (16,7 s); Ursache unbekannt (mögliche Gründe: je Modellname eigene Engine und andere Voreinstellungen, Wärme, Prompt-Zwischenspeicher; nicht geprüft).

**KORREKTUR und Auflösung (03.12.2026, 22:35; Quellcode gelesen und am Gerät bestätigt):** Alle Messungen oben zu „Sampler wirkt nicht“ und „`max_tokens` wirkt nicht“ sind durch die **Art der Anfrage** erklärt, nicht durch einen Fehler der Engine.
- **Quelle:** Das Python-Paket `litert-lm` 0.20.1 (und 0.19.1, gleicher Code), Dateien `litert_lm_cli/commands/serve/openai_chat_completions.py` und `litert_lm_api/litert_lm/utils.py` (Wheel `litert_lm-0.20.1-py3-none-any.whl`, `litert_lm_api-0.20.1-…android_23_arm64_v8a.whl`, Container-Lektüre, nicht am Gerät gelesen). `serve` liest aus dem Anfragekörper `temperature`, `top_p`, `top_k` (Kommentar im Code: nicht Teil der OpenAI-Spezifikation, hier als eigener Parameter), `seed` und baut daraus eine `SamplerConfig` für die Konversation. **Fehlende Felder ergänzt `_sampler_config_to_params` mit `top_k` 1, `top_p` 0,95, `temperature` 1,0, `seed` 0.** `top_k` 1 wählt immer das wahrscheinlichste Wort: ohne `top_k` in der Anfrage ist die Ausgabe unabhängig von Temperatur und Seed (greedy). Genau das waren alle Tests bis 22:29.
- **Token-Grenze:** `serve` kennt nur `max_completion_tokens`; `max_tokens` wird nicht gelesen (deshalb 224 Token bei „60“).
- **Konfigurationsdatei:** `temperature`, `top_p`, `top_k`, `seed` aus `config.json` werden vom Kommando `run` aufgelöst (`run.py`, `config.py`), **nicht von `serve`** (Quelltext von `serve/module.py` und `serve/util.py` enthält sie nicht). Für `serve` gilt die Datei für die Engine (Backend, `max_num_tokens`, …), nicht fürs Sampling.
- **Messung 22:36 (Entwickler, `gemma4-e2b`, Café-Prompt, `max_completion_tokens` 60, `top_k` 40, `top_p` 0,95):** Temperatur 1,5 mit Seed 1, 2, 3 ergab drei **verschiedene** Texte („Die vergessenen Notizkiste …“, „Der Melancholische Marmor …“, „Die Chronometerkaffee“, der dritte endete nach 9 Token); Temperatur 0 (Seed 0) ergab „Café der Vergessenen Chroniken …“ (wie alle früheren Läufe); der fünfte Lauf (Temperatur 1,5, Seed 1) war **wortgleich mit dem ersten** (Seed wirkt, reproduzierbar). `max_completion_tokens` 60 ergab 60 Token (nur der Lauf mit 9 Token endete früher von selbst).
- **Folgerung:** Temperatur, Top-P, Top-K, Seed und Token-Grenze wirken bei `serve` aus der **Anfrage**, wenn `top_k` mitgeschickt wird (Wert über 1) und die Grenze `max_completion_tokens` heißt. Für `lib/providers.js` (LiteRT, OpenAI-Format) heißt das: `top_k` immer mitsenden, solange Temperatur oder Seed gesendet werden, und `max_completion_tokens` statt `max_tokens` (Phase 1, Fundament, nur mit Freigabe). Die früheren Aussagen „wirkt nicht“ in diesem Abschnitt gelten nur für Anfragen ohne `top_k` beziehungsweise mit `max_tokens`.

**Unbekannt (Sonde):**
- Ob `serve` `temperature`, `top_p`, `top_k`, `seed`, `max_tokens`, `stop` **aus der Anfrage** übernimmt oder nur aus der Konfiguration. Die Doku nennt keinen einzigen Anfrageparameter.
- Systemrolle, `stream_options`/`usage` in der Antwort, Fehlerverhalten bei unbekannten Feldern.
- Bild-, Audio- und Werkzeugeingabe über `/v1/chat/completions` (die Doku zeigt Bilder und Audio nur für Einbettungen und für die Kommandozeile).

### 2.3 Folgerung für die App
- **Nur anzeigen, was wirkt:** Für LiteRT-LM Regler zunächst als „unbekannt“ kennzeichnen, bis die Sonde Klarheit bringt. Die Regler, die per Konfigurationsdatei wirken (Threads, Backend, Denken, Kontext, Seed), wirken **nicht** über die Seite, solange `server.py` die Datei nicht schreibt. Idee (Fundament, Beschluss nötig): ein Endpunkt in `server.py`, der `~/.litert-lm/config.json` lesen und für ein Modell ändern darf, dazu Neustart von `serve`. Der Tempo-Test (Threads) ließe sich so auch für LiteRT-LM bauen.
- **Einbettung:** `/v1/embeddings` mit EmbeddingGemma wäre die lokale Grundlage für die Wikipedia-Suche (siehe MODELLQUELLEN A). Noch nicht geprüft.

---

## 3 Spezialfunktionen der Gallery-Modelle: erreichbar über unsere App?

Aufstellung nach Doku (Gallery-Repo, App-Store-Beschreibung, Drittberichte). „Erreichbar“ bezieht sich auf die HTTP-Schnittstelle `litert-lm serve`, wie unsere Anbieterschicht sie nutzt.

| Funktion in der Gallery | Was dahintersteckt | Über `serve` erreichbar? |
|---|---|---|
| **Thinking Mode** (AI Chat) | Gemma 4 mit Denken | Konfiguration `thinking`, `thinking_budget` belegt; ob die Denkausgabe in der HTTP-Antwort ankommt, **unbekannt** |
| **Ask Image** | Bildeingabe (Gemma 4 E2B/E4B sind multimodal) | **bestätigt am Handy 30.11.2026** (Chat, `gemma4-e2b` über `litert-lm serve` liest den Text eines Screenshots; CLI kann Bilder: `litert-lm run … --attachment bild.jpg --vision-backend gpu`) |
| **Audio Scribe** | Spracheingabe, Transkription und Übersetzung; laut Drittquelle Clips bis etwa 30 s | **unbekannt** (CLI kennt Audio-Anhänge, `--audio-backend`) |
| **Mobile Actions** | Feinabstimmung von FunctionGemma 270M für Gerätebefehle, App-intern | nein als Fertigfunktion. Funktionsaufruf als Technik ist in der CLI über `--preset datei.py` (Python-Werkzeuge, Systemanweisung) belegt, über `serve` **unbekannt** |
| **Agent Skills** | App-seitige Bausteine (Wikipedia, Karten, Erinnerungen, Kalender, MCP experimentell), Skills per URL ladbar, Community auf GitHub | nein: Funktion der App, kein Teil der Engine. Als Vorlage nützlich, nicht erreichbar |
| **Prompt Lab** | Parameter Temperatur und top-k einstellen | ja im Prinzip (siehe 2.2), Anfrageparameter unbekannt |
| **Tiny Garden** | Spielerei mit FunctionGemma | uninteressant |
| **Benchmark** | Messung auf dem Gerät | `litert-lm benchmark <modell>` (CLI belegt); über `serve` nein. Passt zu unserem Tempo-Test, wäre ein Server-Aufruf (Fundament) |
| **Multi-Token-Prediction** | schnelleres Decodieren (Gemma 4), vor allem auf GPU | Konfiguration `speculative_decoding` belegt |
| **Einbettung** | EmbeddingGemma 2 | ja: `/v1/embeddings` (belegt) |

Ehrliches Fazit: Mit den Daten aus der Doku ist über die App bisher **nur Text-Chat und Einbettung** als erreichbar belegt. Bild, Audio, Werkzeuge und Denkausgabe können nur auf dem Handy geprüft werden. Die CLI kann mehr als der Server; ein Weg wäre, dass `server.py` die CLI als Unterprozess aufruft (Fundament, Beschluss nötig).

---

## 4 Sonde (Konzept, noch nichts gebaut; Entwurf als Testreihen jetzt in Abschnitt 18)

Ziel: Der Entwickler prüft mit eigenem Schlüssel auf dem Handy, was die Schnittstelle tut. Ergebnis als Tabelle oder JSON **ohne Schlüssel** zum Kopieren und zum Eintragen in diese Datei.

**Ablauf je Anbieter und Modell:**
1. Modellliste roh speichern (bei Google nativ und kompatibel, damit man den Unterschied sieht).
2. Eine Grundanfrage („Antworte mit OK“, höchstens 5 Ausgabe-Token; bei Denkmodellen mit niedrigem Denkaufwand) als Referenz.
3. Je Parameter eine Anfrage mit genau einem Zusatz: Ergebnis **angenommen** (Wirkung sichtbar?), **ignoriert** (gleiche Antwort, kein Fehler) oder **Fehler** (Text speichern).
4. Wo Wirkung messbar ist: `seed` zweimal gleich, `max_tokens` klein (Abbruch sichtbar?), `stop` (Abbruch beim Zeichen), `temperature` 0 gegen 2 (Streuung bei drei Wiederholungen).

**Offene Fragen, die die Sonde klären soll:**
- Google, kompatibel: `top_k`, `seed`, Penalties, `stop`, `max_tokens` bei Denkmodellen (leere Antwort?), `stream_options`, Verhalten bei `temperature` ≠ 1 und `top_p` unter Gemini 3.
- Google, nativ gegen kompatibel: Unterschied bei denselben Werten; Fehler 400 bei Penalties unter 3.x; `usageMetadata`.
- Google: Felder der kompatiblen Modellliste; Preise gibt es nirgends.
- LiteRT-LM: Anfrageparameter (alle), Systemrolle, `usage`, Bild/Audio/Werkzeuge in `/v1/chat/completions`, `--cors-origin`, Suffix `,gpu`, Streaming-Schalter.
- CORS: Darf der Browser (localhost:3000) den Anbieter direkt aufrufen? Google: unbekannt, sonst Proxy in `server.py`.

**Kosten:** Fünf Ausgabe-Token je Anfrage; bei etwa 30 Anfragen je Modell sind das Cent-Bruchteile. Der Entwickler wird vor dem Bau eine Schätzung bekommen. Bauen erst nach Freigabe (Auftrag Phase 2).

---

## 5 Quellen (abgerufen 10.11.2026)
- OpenAI-Kompatibilität Gemini API: ai.google.dev/gemini-api/docs/openai (Weiterleitung nach aistudio.google.com/docs/openai; nur über Suchausschnitte gelesen)
- Modelle (`models.list`): ai.google.dev/api/models
- Denken: ai.google.dev/gemini-api/docs/thinking und …/gemini-3
- Gemini-3-Leitfaden (Temperatur, Denkstufen, Signaturen): ai.google.dev/gemini-api/docs/gemini-3; Vertex-Prompting-Leitfaden Gemini 3 (Temperatur 1,0)
- GenerationConfig (Gemini 3.x: Penalties Fehler 400, `candidateCount` ignoriert): firebase.google.com/docs/reference/js/ai.generationconfig (Drittquelle für die Gemini-Developer-API, nur als Ausschnitt gelesen)
- Seed: docs.cloud.google.com/vertex-ai/…/content-generation-parameters (Vertex, nicht AI Studio)
- Forum `stream_options`: discuss.ai.google.dev („Gemini OpenAI compatibility … stream_options“)
- LiteRT-LM: ai.google.dev/edge/litert-lm (CLI, OpenAI-Compatible Server, CLI Configuration, Usage), developers.google.cn Spiegelseiten, linuxcommandlibrary.com/man/litert-lm (Drittquelle, CLI-Optionen)
- Gallery: github.com/google-ai-edge/gallery, App-Store-Beschreibung, Drittberichte (pasqualepillitteri.it, taxheal.com)

---

## 6 Beschlüsse und Klarstellungen des Entwicklers (10.11.2026 abends)

1. **Anbindung heute:** Die App spricht Google AI Studio bisher **über die OpenAI-kompatible Schnittstelle** (Engine „Custom“, nur `POST …/chat/completions`, `lib/providers.js`), nicht nativ über `generateContent`. Der Schlüssel aus AI Studio gilt nach Vorwissen (nicht in dieser Sitzung geprüft) für das ganze Google-Cloud-Projekt und damit für beide Wege; ein zweiter Schlüssel ist nicht nötig.
2. **Parameter je Schnittstelle:** Der Chat bleibt in seinen Parameternamen und ist darüber kompatibel. Was die Schnittstelle des gewählten Modells zulässt, ist regelbar; alles andere ist **ausgegraut** (mit Grund).
3. **Modellwissen vorab:** Erkenntnisse wie die zu Gemini 3 (Temperatur 1,0 empfohlen, Penalties führen zu Fehler 400, Denken nicht abschaltbar) werden als **Vorgaben je Modell in der App hinterlegt**, auch wenn die Modellliste sie nicht liefert (Daten, z. B. `lib/capabilities.json`, Erkennung über Modellnamen-Muster plus Felder der Modellliste).
4. **Denken als eigener Schalter:** `thinking_level`, `thinking_budget` und `reasoning_effort` werden als **ein** Schalter „Denken“ gedacht, dessen Stufen vom Modell abhängen. In der Chatzeile entspricht **Schnell** einer niedrigen und **Tief** der hohen Stufe (Strang „AIUIheinz-Modi“, Auftrag Punkt 3; Abstimmung zwischen Modi und Modelle nötig, beide berühren `lib/providers.js`). Über die kompatible Schnittstelle genügt `reasoning_effort`.
5. **Token-Zählung vereinheitlichen:** Die Anbieterschicht liefert schon Eingabe-, Ausgabe- und Denk-Token und ein Zeichen „geschätzt“ (`lib/providers.js`, `include_usage` wird gesendet). Offen ist, ob die Ausgabe-Token die Denk-Token enthalten (bei OpenAI ja, bei Gemini kompatibel unbekannt). Die Dashboards brauchen eine feste Definition: Eingabe, sichtbare Ausgabe, Denken, Gesamt, Quelle (Anbieter oder Schätzung), Tempo getrennt für sichtbare Ausgabe und für Ausgabe plus Denken. Die Sonde klärt je Anbieter die Lage.
6. **LiteRT-LM:** Backend `cpu` und `gpu` sind in der App schon einstellbar, `npu` soll als weiterer Wert dazukommen (in der Konfiguration belegt; ob die NPU des Pixel in Termux nutzbar ist, ist **unbekannt**, nur durch Ausprobieren). Konfiguration der Engine über `server.py` ist **beschlossen als Richtung** (Beschluss und Abstimmung mit den anderen Strängen vor dem Bau, weil Fundament).
7. **Einbettungsmodelle** werden gesondert erfasst, nicht in der Chat-Modellliste, sondern im geplanten Bereich für Wissensquellen (offline Wikipedia, andere Wikis wie ein VW-T4-Wiki). Recherche dazu (Kiwix/ZIM, Wiki-Auszüge, Einbettung und Suche auf dem Handy) steht noch aus.
8. **Ausprobieren:** Ob Bild, Audio oder Funktionsaufrufe über `litert-lm serve` ansprechbar sind, wird später per Versuch geklärt (Teil der Sonde, Abschnitt 4).
9. **Noch nicht testbar:** Eine weitere Google-Schnittstelle (nativ `generateContent`, neue Interactions-API in Beta, Live-API) hat der Entwickler noch nicht angebunden; die Recherche zu `generateContent` bleibt als Grundlage für eine native Anbindung stehen.

---

## 7 Festgelegte Werte (Version 1 von `lib/capabilities.json`, 10.11.2026 nachts)

Aus diesem Bericht ist die Datei `lib/capabilities.json` entstanden (nur Daten, kein Code; geprüft durch `tests/test_capabilities.py`). Sie ist die maschinenlesbare Fassung der Abschnitte 1 und 2. Der Chat-Strang liest sie (Auftrag `docs/agent/AUFTRAG_Chat_Schnittstellen.md`).

**Zustand je Regler, Engine und Modell:**
| Zustand | Bedeutung in der Oberfläche |
|---|---|
| `on` | regelbar, wird gesendet |
| `unknown` | **regelbar und gesendet, aber als „ungeklärt“ gekennzeichnet** (damit man es ausprobieren kann; Ergebnis kommt in die Sonde) |
| `off` | ausgegraut, wird nicht gesendet (Engine hat es nicht oder ignoriert es), mit Grund |
| `error` | ausgegraut, wird nicht gesendet (Anfrage würde abgelehnt), mit Grund |
| `fixed` | ausgegraut, zeigt den festen Wert des Modells |
| `config` | gehört nicht in die Anfrage, sondern in die Serverkonfiguration (LiteRT-LM, `server.py` nötig); bis dahin ausgegraut mit Hinweis |

Jede Zelle trägt den **Status** der Quelle: `belegt` (Anbieterdoku), `drittquelle`, `code` (eigener Code), `vermutet`, `unbekannt`.

**Sicher festgelegt (belegt oder aus eigenem Code):**
- **Ollama:** Temperatur, top_p, top_k, Kontext, Threads, max. Token, Stopp, Seed sind regelbar (Code). Penalties und Denken: ungeklärt.
- **Alle Cloud-Engines (OpenAI-Weg):** Threads sind aus (läuft beim Anbieter); Kontext ist je Modell fest.
- **Google, kompatibel:** Temperatur, top_p, max. Token, Stopp regelbar; Kontext fest (aus `inputTokenLimit`); Threads aus; Denken über `reasoning_effort` (belegt), niemals zusammen mit `thinking_level` oder `thinking_budget`.
- **Gemini 3 (alle Varianten Pro, Flash, Flash-Lite):** Temperatur regelbar, aber **Vorgabe 1,0 mit Hinweis**; Penalties **gesperrt** (Fehler 400, Drittquelle).
- **Denken, Gemini 3:** Stufen `low`/`medium`/`high` (Pro) und `minimal`/`low`/`medium`/`high` (Flash, Flash-Lite); Standard `high` (Flash-Lite: `minimal`); nicht abschaltbar. **Schnell** = niedrigste Stufe (Pro `low`, Flash `minimal`), **Tief** = `high`.
- **Denken, Gemini 2.5:** Token-Budget; Flash und Flash-Lite abschaltbar (0), Pro nicht. Zuordnung `none` 0, `minimal`/`low` 1.024, `medium` 8.192, `high` 24.576. **Schnell** = `low` (Flash-Lite: `none`), **Tief** = `high`. Wertebereich von 2.5 Pro unbekannt.
- **LiteRT-LM:** Kontext (`max_num_tokens`), Threads (`cpu_thread_count`) und Denken (`thinking`, `thinking_budget`) sind `config`; Backends `cpu`, `gpu` (Code), `npu` (in der Konfiguration genannt, auf dem Gerät unbekannt). Die Anfrageparameter sind ungeklärt.

**Bewusst offen gelassen:** top_k und seed bei Google (kompatibel), alle Penalties außerhalb Gemini 3, Parameter von OpenRouter, Groq, Mistral einzeln, Denken bei Ollama und den übrigen Cloud-Anbietern. Die Datei enthält dafür `unknown`, nie eine geratene Sperre.

**Token-Statistik (Vorschlag, Block `stats` der Datei):** Eingabe, Ausgabe (wie die Engine zählt), Denken, sichtbare Ausgabe, Gesamt, Quelle (Anbieter oder Schätzung), Tempo für sichtbare Ausgabe und für Ausgabe plus Denken. Ob die Ausgabezahl die Denk-Token enthält, ist je Engine offen (`outputIncludesReasoning`); das klärt die Sonde, bis dahin zeigt die Anzeige beide Zahlen getrennt und rechnet nicht ab.

## 8 Umsetzung im Chat und offene Messungen (10.11.2026, Strang Chat)

Der Chat liest `lib/capabilities.json` (Regler nach Zustand, Schnell/Tief über `reasoning_effort`, Denk-Token getrennt). **Gemessene Funde gibt es noch keine**: alles lief nur gegen simulierte Server. Auf dem Handy (Google AI Studio, Gemini 3.x) sind zu prüfen und danach hier einzutragen:
- Kommt `reasoning_effort` an und ändert „Schnell“ gegenüber „Tief“ die Denk-Token (`reasoningTokens`)?
- Sind `outputTokens` inklusive oder exklusive Denk-Token (`outputIncludesReasoning`)? Bis dahin zieht die Seite nichts ab.
- Nimmt die kompatible Route `top_k` an oder lehnt sie es ab (Regler steht auf „unverified“)?
- Verhalten bei Temperatur unter 1,0 bei Gemini 3 (Empfehlungsknopf).
Der Export im Parameterfenster („Parameter kopieren“) liefert Zustand je Regler, Denkstufe und die letzten Token-Werte, nie Schlüssel.

### 8.1 Gemessen am Pixel 9 Pro, Google AI Studio, `gemini-3.8-flash` (11.11.2026, Heinz-Modus, Prompt „Antworte nur mit dem Wort OK.“)
- **Modell-IDs:** Die Modellliste der kompatiblen Route liefert Namen mit Präfix (`models/gemini-3.8-flash`). Es gibt kein `gemini-3-flash`, nur `gemini-3-flash-preview`, `gemini-3.5-flash`, `…3.6/3.7/3.8-flash`. Die Liste enthält auch Embedding-, TTS-, Bild-, Live- und Robotik-Modelle, die nicht chatten können.
- **Standard (nichts gesendet):** Antwort „OK.“, In 63, Out 2, Start 2,6 s. **Tief** (`reasoning_effort: high`): Antwort „OK“, In 63, Out 1, Start 2,7 s. In beiden Läufen **kein** `reasoning_tokens` im Stream (der Think-Chip blieb aus). Ob die kompatible Route Denk-Token nicht meldet oder das Modell bei dieser Frage nicht denkt, ist **offen**; `outputIncludesReasoning` bleibt `unknown`.
- **Schnell (`reasoning_effort: minimal`): Fehler 400** „Thinking level MINIMAL is not supported for this model“ (`INVALID_ARGUMENT`). Daher hat `gemini-3.8-flash` in `capabilities.json` eine eigene Regel mit `fast: low`; `gemini-3-flash` und `-flash-preview` behalten `minimal` (dort nicht widerlegt).
- **Token-Grenze:** Mit Schnellmodus (150 Token) und Frage nach drei Primzahlen kam nur „1“ und der Abbruch (`finish_reason: length`). Eine Antwort von drei Zeilen braucht weit weniger als 150 Token, also **zählen Denk-Token zur Grenze** (am Gerät bestätigt), auch wenn sie nicht als `reasoning_tokens` gemeldet wurden.
- **Temperatur:** 1,0 (Empfehlung) lief ohne Auffälligkeit. Der Lauf mit 0,3 ist nicht eindeutig dokumentiert (Export fehlt); drei Antworten zum Allgäu waren sauber, ohne Schleifen.
- **`top_k`:** Wird auf der kompatiblen Route **gar nicht gesendet** (der Adapter schickt nur temperature, top_p, max_tokens, stop, reasoning_effort). Der Regler hat dort also keine Wirkung; erst eine native Anfrage (`generateContent`, `topK`) würde ihn nutzen.
- **Geschwindigkeit:** Bei Antworten unter 5 Token ist T/s nicht aussagekräftig (333 T/s bei 2 Token); die Seite zeigt dann „–“.

### 8.2 Native Modellliste (11.11.2026, simuliert getestet, am Gerät noch offen)
`GET https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000` mit Kopfzeile `x-goog-api-key` (Schlüssel nie in der URL), nur hinter „Online erlauben“. Gefiltert auf `generateContent`; je Modell werden `inputTokenLimit`, `outputTokenLimit`, `thinking`, `topK`, `maxTemperature` gelesen und im Modellblatt und im Export gezeigt. Bei Fehler (z. B. CORS) steht in der Statuszeile „Native Google-Liste nicht lesbar“ und die kompatible Liste wird gezeigt; es gibt keinen Umweg.

### 8.3 Zweiter Handytest (11.11.2026 nachts, gemini-3.8-flash, kompatible Route)
- **Native Liste am Gerät bestätigt:** 48 Einträge, mit Eingabe-/Ausgabegrenze und Denk-Flag; `models/gemini-3.8-flash`: Eingabe 1.048.576, Ausgabe 65.536, `thinking` true, `topK` 64, `maxTemperature` 2. Der Browser darf `generativelanguage.googleapis.com/v1beta/models` also lesen (CORS ist kein Hindernis).
- **Schnell (`low`) funktioniert** (kein 400 mehr; „OK“, 1 Token).
- **Tief (`high`), Primzahlfrage:** In 77, Out 112, `reasoningTokens` 0 (also nicht gemeldet), 10 s Wartezeit bis zum Text, danach kam die Antwort fast auf einmal (313 T/s sind kein echter Wert). Das lange Warten zeigt, dass gedacht wurde; die kompatible Route meldet die Denk-Token aber nicht (oder in einem Feld, das wir nicht lesen). Die rohe Antwort-Nutzung steht ab jetzt im Export („Last response: usage …“).
- **Gemini 3.x flash:** „Schnell“ nutzt für alle Versionen `low` (Beschluss des Entwicklers, `minimal` nur bei 3.8 widerlegt); `flash-lite` unverändert.
- **Verhalten Online aus/an (gewollt, Beschluss 11.11.2026):** Online aus fällt auf die lokale Engine zurück; Online wieder an kehrt **nicht** zur Cloud-Engine zurück (Standard ist offline).

### 8.4 Dritter Handytest (11.11.2026): Temperatur, Denk-Token, Zeiten (gemini-3.8-flash, Tief, Temperatur 0,3, Primzahlfrage)
- **Gesendeter Body:** `temperature 0.3`, `top_p 0.3`, `stop ["As an AI","Als KI"]`, `reasoning_effort high`, kein `top_k`, kein `num_ctx`. Die Anfrage lief mit HTTP 200: die Temperatur 0,3 wird akzeptiert (Auffälligkeiten bei der Antwortqualität sind bei dieser Frage nicht dokumentiert).
- **`usage`:** `{"completion_tokens":165,"prompt_tokens":78,"total_tokens":5563}`: **keine** `completion_tokens_details`. Prompt plus Ausgabe sind 243, die Gesamtsumme ist 5563. Die Differenz von 5320 sind Denk-Token, die nur in der Summe stecken. Die Seite leitet sie daraus ab und markiert sie.
- **Zeiten:** erster Text nach 30 135 ms, gesamt 30 951 ms, 8 Chunks: Denken dauert, der Text kommt dann fast auf einmal. T/s (201) ist daher kein Maß für die Erzeugungsgeschwindigkeit.
- **Folge für `outputIncludesReasoning`:** In diesem Lauf enthält `completion_tokens` die Denk-Token nicht. Ein Lauf; weitere Läufe stehen aus.

### 8.5 Vierter Handytest (11.11.2026): Temperatur 1,0 gegen 0,4, Tief (gemini-3.8-flash, Frage nach Zahlenreihen)
- Beide Anfragen liefen mit HTTP 200; `temperature` stand mit 1 bzw. 0.4 im gesendeten Body. Die Antwort war in beiden Läufen sauber (kein Schleifen-Effekt bei 0,4 beobachtet; ein Lauf je Wert, kein Qualitätsvergleich).
- Lauf 1 (T 1,0): `usage` 73 / 352 / total 1272 → Denk-Token abgeleitet 847; erster Text nach 8,9 s, gesamt 11,4 s.
- Lauf 2 (T 0,4): `usage` 73 / 387 / total 1423 → Denk-Token abgeleitet 963; erster Text nach 9,5 s, gesamt 12,8 s.
- In allen vier bisher gemessenen Läufen (8.3, 8.4, 8.5) ist `total_tokens` größer als `prompt_tokens + completion_tokens`; ein Feld `reasoning_tokens` kam nie. `completion_tokens` enthält die Denk-Token demnach nicht. `capabilities.json` trägt dies für `gemini-compat` jetzt als `outputIncludesReasoning: "no"` mit Messvermerk (vorher `unknown`).
- Die Denk-Menge schwankt stark mit der Frage (5320 bei der Primzahlfrage, rund 850 bis 960 hier).

## 9 Native Google-Anfrage in der App (11.11.2026, nur simuliert getestet, am Gerät offen)

Neue Engine „Google AI Studio (native)“ (`google`, nur mit „Online erlauben“, eigener Schlüssel, Kopf `x-goog-api-key`). `lib/providers.js` `chatGemini`: `POST …/v1beta/models/<id>:streamGenerateContent?alt=sse`. Abbildung: Systemnachricht → `systemInstruction`; user/assistant → `contents` (user/model); `generationConfig`: `temperature`, `topP`, `topK`, `maxOutputTokens` (nur Schnellmodus), `stopSequences` (höchstens 5), `thinkingConfig` aus der Modellregel (`thinkingLevel` bei Stufenmodellen, `thinkingBudget` bei Budgetmodellen, nie beides, nie `reasoning_effort`; ohne Auswahl nichts). Antwort: `candidates[0].content.parts[].text` (Teile mit `thought` werden nicht angezeigt), `finishReason` STOP → stop, MAX_TOKENS → length; `usageMetadata`: `promptTokenCount`, `candidatesTokenCount`, `thoughtsTokenCount` (echt, ohne „~“), `totalTokenCount`.
Daten: Engine `google` in `lib/capabilities.json` (`modelRulesFrom: gemini-compat`, die Modellregeln gelten für beide Wege). `top_k` ist dort `unknown` (gesendet, als ungeklärt markiert; Drittquelle sagt, Gemini 3 ignoriere es). Die kompatible Regel greift nur noch bei Adressen mit `…/v1beta/openai`.
**Am Gerät zu klären:** Wird `thinkingLevel` in Kleinschreibung angenommen? Meldet `thoughtsTokenCount` die Denk-Token (und enthält `candidatesTokenCount` sie nicht)? Wirkt `topK` bei Gemini 3? Läuft CORS auch für `streamGenerateContent`?

## 10 Ein- und Ausgabearten, Aufrufarten, Funktionsplätze (11.11.2026, Version 2 von `lib/capabilities.json`)

Nachtrag 1 des Auftrags Modelle (KONZEPT 20). Neu in der Datei: Block `media` und Block `lifecycle`. Die bisherigen Blöcke (`engines`, `models`) sind unverändert, die Chat-Seite liest sie weiter wie bisher.

**Was `media` enthält**
- `kinds`: text, image, audio, video, vector (Einbettungsvektor).
- `calls`: Aufrufarten mit der Google-Methode dahinter: `chat`, `generate_media` (Bild oder Mischausgabe über `generateContent` mit `responseModalities`), `imagen_predict`, `tts`, `transcribe`, `embed`, `live`, `video_long` (ausgeschlossen).
- `methodMap`: `supportedGenerationMethods` der Modellliste → mögliche Aufrufarten. **Die Liste nennt Methoden, keine Fähigkeiten**: `generateContent` allein belegt weder Bild noch Audio. Belegt sind die Methoden `generateContent`, `streamGenerateContent`, `predict`, `predictLongRunning`, `embedContent`, `bidiGenerateContent`, `countTokens` (API-Referenz; ältere Modellliste in einem Cookbook).
- `rules`: erste passende Regel je Modell-ID (Google), mit `in`, `out`, `call`, `chatList` und Status. Die Namen stammen aus der Abkündigungstabelle von Google (gelesen 11.11.2026): `…-tts`, `…-live`/`native-audio`, `…-transcribe`, `…embedding…`, `…-image`/`nano-banana`, `imagen-…`, `veo-…`, `lyria-…`, `robotics`, `gemini-omni`, sonst `gemini-…` als Chat. **Eingabearten der Chatmodelle (Text, Bild, Audio, Video) sind Vorwissen, Status `vermutet`**, ebenso Bildmodelle mit Text daneben; Größen- und Längengrenzen sind nicht gelesen.
- `engineDefaults`: für Ollama, LiteRT-LM, OpenRouter, Groq, Mistral und den generischen Platz, woraus sich die Medienarten lesen lassen (Ollama `/api/show` mit `capabilities`, OpenRouter `architecture.input_modalities`, Mistral `capabilities`): alles **Vorwissen, vermutet**, Prüfung im nächsten Schritt.
- `functions`: Funktionsplätze mit dem, was ein Modell können muss (`needs`): `chat.main`, `check.second`, `vision.read` (lokal zuerst), `image.make` (Kennzeichnungspflicht), `speech.say`, `speech.hear` (jeweils Browser als Rückfall), `embed.local`.
- `assignmentFormat`: was die App je Platz speichert (Wunsch und Rangfolge, nie nur einen Namen), Auflösungsregel, Ergebnisse `ok`, `replaced`, `unavailable` mit Meldungstexten EN und DE.

**Wichtiger Fund für die Chat-Seite:** Die Denkregeln (`models`) passen nach Namen auch auf `gemini-3.8-flash-tts` und `gemini-3.1-flash-image`. Die Modellliste enthält diese Modelle, `generateContent` kann dort auch erlaubt sein. **Darum zuerst `mediaRule` anwenden; nur Modelle mit `chatList: true` gehören in die Chat-Modellwahl und bekommen den Denkschalter.** (Test `test_thinking_rule_would_match_media_models_so_media_comes_first`.)

**Auflösung eines Funktionsplatzes** (Referenz `resolve_slot` in `tests/test_capabilities.py`, der Chat-Strang baut dasselbe in JavaScript):
1. Bedingung `online` gesetzt und „Online erlauben“ aus → `unavailable` (Grund: Online-Sperre).
2. Rangfolge der Reihe nach. Ein Eintrag mit `model` gilt, wenn das Modell gelistet ist und `needs` des Platzes erfüllt (Aufrufart, Ein- und Ausgabearten, nicht ausgeschlossen). Ein Eintrag mit `family` und `pick: newest` nimmt das neueste passende Modell.
3. „Neuestes“: mit `preferStable` (Standard) zuerst Stabilität (ohne `preview`/`exp` vor `preview` vor `exp`), dann die Versionszahlen der ID als Zahlenfolge; ohne `preferStable` nur die Version.
4. Trifft nicht der erste Eintrag, ist das Ergebnis `replaced`, und die Oberfläche **sagt es**; findet sich nichts, `unavailable` mit Grund.
Beispiel in den Daten (`image.make`): bevorzugt `gemini-3.1-flash-image`; fehlt es, fällt der Platz auf `gemini-2.5-flash-image` (stabil) statt auf ein neueres Vorschaumodell. Das ist eine Setzung, die der Entwickler ändern kann (`preferStable: false`).

**Offen in diesem Abschnitt:** Eingabegrenzen je Modell (Bildgröße, Audiolänge); ob `gemini-embedding-2` Bild und Audio einbettet; Aufrufart der Lyria- und Omni-Modelle; Medienarten der übrigen Engines. Alles `vermutet` oder `unbekannt` markiert und Teil der Sonde.

## 11 Modellwechsel beim Anbieter (Google, recherchiert 11.11.2026, Nachtrag 2)

Anlass: Der Entwickler will nicht suchen müssen, ob ein Modell noch existiert, und den Ersatz sehen (KONZEPT 20.2). Daten im Block `lifecycle` der Datei.

**Quellen für Abkündigungen**
- **Seite `ai.google.dev/gemini-api/docs/deprecations`** (belegt, nur über Suchausschnitte gelesen): Tabelle mit den Spalten Modell, Veröffentlichung, Abschaltdatum, empfohlener Ersatz, gegliedert nach Familien (Gemini 3, 2.5, 2.0, Live, Audio, Embedding, Imagen, Veo, Lyria, Robotics). Nach Google sind die Daten der **früheste mögliche** Abschalttermin; das genaue Datum folgt mit Vorlauf. „Kein Abschaltdatum angekündigt“ kommt vor, auch mit genanntem Ersatz. **Das ist eine Webseite, kein API-Feld**: In der Modellliste fand sich kein maschinenlesbares Abkündigungskennzeichen.
- **Abgeschaltete Modelle verschwinden nicht zuverlässig aus der Liste** (Drittquelle, Forum): `gemini-2.5-flash` stand noch in `models.list`, antwortete aber im Juli 2026 schon mit 404, obwohl die Tabelle den 16.10.2026 nannte. Die Liste allein genügt also nicht.
- **`-latest`-Aliase** (`gemini-flash-latest`): in einer Forenantwort als nutzbar genannt (Drittquelle); `gemini-pro-latest` und `gemini-flash-lite-latest` vermutet. Ein Alias springt von selbst auf ein neues Modell: bequem, aber das Testprotokoll muss das tatsächlich antwortende Modell festhalten.
- **Stilles Umleiten** (Drittquelle, Blog, Oktober 2026): `gemini-3.7-flash` antwortet weiter, kommt aber von `gemini-3.8-flash`. Das Protokoll sollte neben dem angefragten Modell das antwortende erfassen (Antwortfeld `modelVersion` bei `generateContent`, Vorwissen, vermutet).

**Aufruf an ein abgeschaltetes Modell** (Drittquelle, Forum): HTTP 404, Status `NOT_FOUND`, Text etwa „This model models/<id> is no longer available“ (auch „… no longer available to new users“), bisweilen mit Ersatzhinweis („use models/<neu>“). Eine andere 404-Variante („is not found for API version v1beta, or is not supported for generateContent. Call ListModels …“) heißt: unbekannte ID oder falsche Methode. Muster stehen in `lifecycle.google.errorPatterns` und sind getestet; der Ersatzhinweis dient nur der Anzeige, **nie dem stillen Umschalten**.

**Kleine Startliste** (`lifecycle.google.seed`, Stand 11.11.2026, aus Ausschnitten der Tabelle, von Hand zu pflegen): `gemini-2.0-flash` → `gemini-3.6-flash`, `imagen-4.0-generate-001` → `gemini-3.1-flash-image`, `gemini-2.0-flash-live-001` → `gemini-3.1-flash-live-preview`, `text-embedding-004` → `gemini-embedding-2`, `gemini-2.5-flash` → `gemini-3.6-flash` (Drittquelle). Google ändert Daten und Ersatzmodelle mehrfach (ein Bildmodell erhielt nach einem Quellenbericht 23 Tage Vorlauf; die Preisseite und die Tabelle widersprachen sich bei `gemini-2.5-flash-image`): nicht auf Daten verlassen, bei Treffern die Seite ansehen.

**Entwurf für die App (Daten sind fertig, Bau im Chat-Strang)**
1. Bei jedem Start und jedem Abruf der Modellliste jeden Funktionsplatz auflösen (Abschnitt 10).
2. Antwortet ein Aufruf mit 404 „no longer available“, den Platz auf `unavailable` setzen, die nächste Rangfolge versuchen (`replaced`) und die Meldung zeigen; Ersatzhinweis aus dem Fehlertext anzeigen, nicht übernehmen.
3. Startliste und Fehlermuster nur als Hinweis; die Rangfolge im Platz bleibt die Entscheidung des Nutzers.
4. Andere Engines (OpenRouter, Groq, Mistral, Ollama): nicht recherchiert. Vorwissen, nicht geprüft: Ollama-Modelle gehören dem Nutzer lokal und verschwinden nicht; OpenRouter führt Ablösungen in der Liste. Beides in der nächsten Runde belegen.

## 12 Bild und Sprache bei Google (11.11.2026, Nachtrag 3; Zahlen auch maschinenlesbar in `lib/capabilities.json` Block `mediaGoogle`)

Quellen: Anbieterseiten ai.google.dev (Bilderzeugung, Imagen, Sprachausgabe, Audio, Bildverständnis, Preise, Abkündigungen), fast nur über Suchausschnitte gelesen; Ergänzungen aus Firebase-Referenz und Drittseiten sind als Drittquelle markiert. **Nichts davon ist am Gerät geprüft.** Alle Wege laufen über dieselbe Adresse `generativelanguage.googleapis.com`; dass der Browser sie direkt erreicht, ist für `streamGenerateContent` am Gerät bestätigt (Abschnitt 8.3, 9), für `:predict` und die Datei-Schnittstelle **unbekannt** (Sonde).

**Hinweis zur Anbindung:** Googles Abkündigungsseite nennt die neue Interactions-API inzwischen „allgemein verfügbar“ und empfiehlt sie für alle neuen Funktionen (Ausschnitt). Ich habe sie nicht gelesen; für Bild und Sprache gilt hier weiter `generateContent`. Ob die App später auf Interactions umsteigt, ist eine Entscheidung für den Entwickler und eigene Recherche.

### 12.1 Bild lesen (Eingabe, Aufruf `chat`)
- **Wege:** Bild als `inlineData` (Base64) in der Anfrage, oder über die Datei-Schnittstelle hochladen (belegt).
- **Grenze:** Inline gilt **20 MB für die ganze Anfrage** (Prompt, Systemtext und alle Anhänge zusammen; Base64 macht Bilder rund ein Drittel größer, belegt). Darüber nur über die Datei-Schnittstelle (Drittquelle: bis 2 GB je Datei, 48 Stunden Aufbewahrung). **Folgerung:** Handyfotos vor dem Senden verkleinern (Konzept 20.7); die Datei-Schnittstelle brauchen wir nicht.
- **Formate:** PNG, JPEG, WebP (belegt). Andere (GIF, SVG, TIFF) nach Drittquellen nicht. Eine Firebase-Seite nennt, dass größere Bilder auf höchstens 3072 × 3072 verkleinert werden und es keine Pixelgrenze gibt; bis zu 3000 Bilder je Anfrage (Firebase) bzw. 3600 (Drittquelle).
- **Kosten in Token:** Ältere Regel 258 Token je Bild (Drittquelle). Neuere Modelle haben eine Auflösungsstufe (`media_resolution`); **nicht ausrechnen**, die Antwort meldet `usageMetadata`.
- Welche Chatmodelle Bilder lesen: Vorwissen, alle aktuellen Gemini-Chatmodelle (`vermutet`, Abschnitt 10).

### 12.2 Bild erzeugen
**A) Gemini-Bildmodelle (`generateContent`, Aufruf `generate_media`)** – Namen laut Abkündigungstabelle: `gemini-2.5-flash-image`, `gemini-3.1-flash-image`, `gemini-3-pro-image`, `gemini-3.1-flash-lite-image`.
- Anfrage: `generationConfig.responseModalities` (`["TEXT","IMAGE"]`; ältere Seiten verlangten beides, eine neuere Referenz erlaubt `["IMAGE"]` allein, Drittquelle) und `generationConfig.imageConfig` mit `aspectRatio` und `imageSize`.
- Seitenverhältnisse: 1:1, 3:2, 2:3, 3:4, 4:3, 4:5, 5:4, 9:16, 16:9, 21:9 (Drittquelle); bei `gemini-3.1-flash-image` zusätzlich 1:4, 4:1, 1:8, 8:1 (Bericht). `imageSize`: 1K, 2K, 4K nur bei den Gemini-3-Bildmodellen (Drittquelle).
- Antwort: `candidates[0].content.parts[]` mit Textteilen und `inlineData` (`mimeType`, Base64). **Format aus `mimeType` lesen**; eine Drittquelle berichtet JPEG als Vorgabe.
- Bearbeiten: Ausgangsbild als `inlineData` plus Anweisung; URLs gehen nicht (Drittquelle). Mehrere Runden im Gespräch möglich (belegt).
- **Wasserzeichen:** Alle erzeugten Bilder tragen ein unsichtbares **SynthID**-Wasserzeichen (Anbieterwortlaut, belegt).

**B) Imagen (`:predict`, Aufruf `imagen_predict`)**
- `POST …/models/<id>:predict` mit `instances: [{prompt}]` und `parameters` (belegt). Kopf `x-goog-api-key`.
- Parameter: `sampleCount` (1 bis 4, Vorgabe 4), `aspectRatio` (1:1, 3:4, 4:3, 9:16, 16:9), `imageSize` (1K oder 2K, nur Standard und Ultra), `personGeneration` (`dont_allow`, `allow_adult`, `allow_all`). Prompts nur Englisch (älterer Seitenstand). Antwort `predictions[]` mit `bytesBase64Encoded` und `mimeType`; vom Sicherheitsfilter blockierte Bilder fehlen einfach. SynthID standardmäßig.
- **Vorsicht:** Die Abkündigungstabelle führt `imagen-4.0-generate-001` mit Abschaltdatum und `gemini-3.1-flash-image` als Ersatz; der Imagen-Seitenstand rät selbst zum Wechsel auf Gemini-Bildmodelle. **Empfehlung: `image.make` zuerst auf `generateContent` bauen, Imagen nur als Zusatz.**

**Preise (Drittquelle bis auf die Zeile 2.5, die Zahl der Preisseite):** `gemini-2.5-flash-image` etwa 0,039 USD je Bild (rund 1290 Ausgabe-Token), Imagen 4 Fast 0,02 / Standard 0,04 / Ultra 0,06 USD je Bild. **Gratisstufe für Bildmodelle: Quellen widersprechen sich** (Preisseitenausschnitt nennt „Free of charge“ neben dem Bildpreis, ein Preisvergleich nennt für 2.5 Flash Image und 3 Pro Image keine). Klärt die Sonde, ohne Schlüssel mit Guthaben wird es teuer genug, dass die App **vor** dem Lauf den Preis zeigen sollte.

### 12.3 Sprache ausgeben (Aufruf `tts`)
- Modelle: `gemini-2.5-flash-preview-tts`, `gemini-2.5-pro-preview-tts`, `gemini-3.1-flash-tts-preview`, `gemini-3.8-flash-tts`, `gemini-3.8-flash-lite-tts` (Abkündigungstabelle und Drittseiten). Die Modellliste enthält sie; sie gehören nicht in die Chat-Modellwahl.
- Anfrage `generateContent` (belegt): `generationConfig.responseModalities: ["AUDIO"]` und `generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName` (zum Beispiel `Kore`). Mehrere Sprecher: `speechConfig.multiSpeakerVoiceConfig.speakerVoiceConfigs[]`, **höchstens zwei**, Namen wie im Text. Optional `languageCode` (Firebase-Referenz); sonst erkennt das Modell die Sprache selbst.
- **Antwort:** `candidates[0].content.parts[0].inlineData.data` ist Base64 von **rohem PCM, 24 kHz, 16 Bit, mono** (`audio/pcm`). **Das ist keine abspielbare Datei:** die Seite muss einen WAV-Kopf davorsetzen oder über die Web-Audio-Schnittstelle abspielen (belegt: Dokumentation nutzt ffmpeg `-f s16le -ar 24000 -ac 1`).
- Stimmen: 30 vorgefertigte (Kore „fest“, Puck „fröhlich“, Charon, Zephyr, Aoede und weitere); Vorgabestimme Puck (Drittquelle). Stil über Sätze im Prompt („Sag fröhlich: …“) und bei 3.x über Tags wie `[whispers]`; **kein SSML** (Drittquelle). Eine Sitzung fasst 32 000 Token. Sprachenzahl wächst je Modell (24, über 70, 130 laut Drittseiten); Deutsch ist nach Drittquellen dabei, **nicht für unser Modell geprüft**.
- Streaming: `streamGenerateContent` laut Drittquelle seit Juni 2026 für `gemini-3.1-flash-tts-preview`; ein älterer Leitfaden sagte, TTS streame nicht. **Unbekannt, Sonde.**
- Neu bei 3.8 (Drittquelle): Stimmenbibliothek `GET /v1beta/voices`, Stimm-Entwurf und Stimm-Nachbildung mit Einwilligung. **Nicht geplant.**
- **Preis:** 2.5 Flash 0,50 / 10 USD je Million Eingabe-/Ausgabe-Token, 2.5 Pro 1 / 20 USD, ohne Gratisstufe (Preisseite). 3.1 Flash TTS 1 / 20 USD mit Gratisstufe (Drittquelle). Ausgabe rund 25 Token je Sekunde (Drittquelle) ergibt **etwa 0,03 USD je Minute Sprache** bei 20 USD (Rechnung, nicht belegt).

### 12.4 Sprache verstehen und mitschreiben (Aufruf `transcribe` oder `chat`)
- Zwei Wege wie bei Bildern: Datei hochladen oder **inline** (belegt). Inline zählt wieder die ganze Anfrage mit **20 MB**.
- Formate (belegt): **WAV, MP3, AIFF, AAC, OGG (Vorbis), FLAC.** Audio wird auf 16 kbit/s heruntergerechnet und zu Mono gemischt. Länge bis 9,5 Stunden je Anfrage. **Je Sekunde 32 Token** (aktuelle Seite; ältere Fassung 25).
- **Stolperstein für die App:** Chrome auf Android nimmt mit `MediaRecorder` standardmäßig **`audio/webm` (Opus)** auf. WebM steht **nicht** in der Formatliste. Entweder in der Seite zu WAV umrechnen (Web Audio, kostet Datenmenge: 16 kHz mono, 16 Bit sind rund 1,9 MB je Minute) oder die Sonde prüft, ob `audio/webm` angenommen wird (**unbekannt**).
- Transkription ist „Audio plus Anweisung“ („Schreibe dieses Audio auf“), Zeitabschnitte per Prompt („von 02:30 bis 03:29“). Die Abkündigungstabelle nennt ein eigenes Modell `gemini-3.5-transcribe`; seine Schnittstelle habe ich nicht gelesen (**unbekannt**).
- Echtzeit-Dialog (Live-Schnittstelle, `bidiGenerateContent`, WebSocket): nur vermerkt, nicht geplant.

### 12.5 Datenschutz (belegt, älterer Seitenstand der Preisseite)
Die Preisseite kennzeichnet bei den Gratisstufen **„Used to improve our products: Yes“**, bei der bezahlten Stufe „No“. Bilder und Audio gehen also in der Gratisstufe möglicherweise in Googles Verbesserung ein: das ist Datenschutzstufe 3 (KONZEPT 19.5) und gehört vor jedem Cloud-Aufruf mit Medien in die Anzeige (Konzept 20.7). Der aktuelle Seitenstand ist zu prüfen.

### 12.6 Offen (Sonde)
`responseModalities` nur `IMAGE`; MIME-Typ der Bildausgabe; `:predict` aus dem Browser (CORS); `audio/webm` als Eingabe; Streaming bei TTS; Deutsch bei TTS; Preise und Gratisstufe je Bild- und Sprachmodell; ob die Interactions-API für Medien Vorteile bringt; Größe und Dauer-Grenzen je Modell (Abschnitt 10 „offen“).

## 13 Sprache im Browser: Eingabe und Ausgabe (11.11.2026, Nachtrag 5, nur recherchiert, am Gerät offen)

### 13.1 Spracheingabe (`SpeechRecognition` / `webkitSpeechRecognition`)
- **Standard in Chrome: Cloud.** Der Browser schickt das Audio an einen Spracherkennungsdienst (MDN, Chrome-Dokumentation; Seitenaufbau-Analysen von 2018 nennen Google als Dienst). Das gilt auch, wenn in den Entwicklerwerkzeugen nichts zu sehen ist. Für das Versprechen „offline“ ist das **Datenschutzstufe 3** (KONZEPT 19.5), nicht 0.
- **Neu (Drittquelle, Blink „Intent to Ship“, Chrome 139 auf dem Desktop):** `SpeechRecognition.available({langs, processLocally: true})` fragt, ob ein lokales Sprachpaket bereitsteht, `SpeechRecognition.install(...)` lädt es (auf dem Desktop rund 60 MB je Sprache), `recognition.processLocally = true` erzwingt lokale Erkennung. Nach der Quelle hängt das vom Browser und System ab.
- **Android-Chrome: unbekannt, vermutet nicht verfügbar.** Die Drittquelle nennt die Funktion für den Desktop; für Android habe ich keinen Beleg für lokale Erkennung gefunden. Chrome auf Android nutzt den Android-Dienst (`android.speech.RecognitionService`, Drittquelle 2018), dessen Offline-Fähigkeit vom Google-App-Stand und den Sprachpaketen abhängt; Berichte reichen von „geht mit Paket“ bis „Funktion entfernt/unzuverlässig“ (Foren, widersprüchlich).
- **Sprachpakete in den Android-Einstellungen (Gboard, Google-App) beweisen nichts für die Web-API.** Dass Diktieren in der Tastatur offline geht, sagt nicht, dass `webkitSpeechRecognition` im Chrome oder in der installierten PWA offline arbeitet.
- **Installierte PWA:** unbekannt, ob anders als im Tab.
- **Erkennbar in der App?** Nur über `available()` mit `processLocally` (falls vorhanden) und über Fehler `network` / `service-not-allowed` beim Versuch im Flugmodus. Eine sichere Anzeige „läuft lokal“ gibt es nicht, solange `processLocally` fehlt. Die App darf deshalb **nicht** „offline“ zusagen, sondern zeigt: „Spracheingabe: Browser-Dienst (Cloud möglich)“.
- **Alternativen für echte Offline-Eingabe (nur Konzept):** Mikrofon aufnehmen (`MediaRecorder`) und lokal erkennen: Whisper-Modell über `whisper.cpp` in Termux, oder ein Server-Weg in `server.py` (Fundament, Chat-Strang). Das gehört in die Planung der Funktionsplätze (`speech.in`, Abschnitt 10), nicht in diese Runde.
- **Test am Gerät (Entwickler):** Flugmodus an, Seite öffnen, Mikrofon: (1) Tab, (2) installierte PWA; Ergebnis und Fehlercode notieren. Dann mit `available()` in der Konsole abfragen.

### 13.2 Sprachausgabe (`speechSynthesis`)
- `speechSynthesis.getVoices()` liefert Stimmen; jede hat `localService` (`true` = lokal auf dem Gerät, `false` = Netzdienst). Das ist die belegte Möglichkeit, **lokale und Cloud-Stimmen zu unterscheiden**. Die Liste kann beim ersten Aufruf leer sein (Ereignis `voiceschanged` abwarten).
- Auf Android kommen die Stimmen aus dem Text-to-Speech-Dienst des Geräts; welche lokal sind, hängt von den installierten Stimmpaketen ab (vermutet). Die App zeigt nur lokale Stimmen als „offline“ (`localService: true`) und kennzeichnet die übrigen.
- Test am Gerät: Flugmodus, Stimmenliste mit `localService` ausgeben, je Sprache (en, de) einen Satz sprechen.

## 14 Kennzeichnung KI-erzeugter Bilder (11.11.2026, Nachtrag 4, recherchiert; **keine Rechtsberatung**)

Stand der Quellen: Kanzlei-Merkblätter und Fachseiten von Juni/Juli 2026; den Gesetzestext selbst habe ich nicht gelesen. Rechtliche Einordnung sollte der Entwickler vor einer Veröffentlichung in einem Store prüfen lassen.

- **Rechtsgrundlage (Drittquelle, mehrfach übereinstimmend):** EU-KI-Verordnung (AI Act) **Artikel 50**, anwendbar seit **2. August 2026**. Für Systeme, die schon vor diesem Datum auf dem Markt waren, nennen die Quellen eine **Übergangsfrist bis 2. Dezember 2026** für die maschinenlesbare Kennzeichnung (Änderungspaket „Omnibus“). Eine Frist 2. Februar 2027 betrifft die Erkennbarkeit von Wasserzeichen. Daten sind aus Quellen, nicht aus dem Gesetzestext.
- **Zwei getrennte Pflichten:**
  1. **Art. 50(2), Anbieter** von KI-Systemen, die Bild, Ton, Video oder Text erzeugen: Ausgabe **maschinenlesbar markieren** (Metadaten, Wasserzeichen, ggf. beides), damit sie als künstlich erkennbar ist.
  2. **Art. 50(4), Betreiber** („deployer“), die **Deepfakes** veröffentlichen: offenlegen, dass der Inhalt künstlich erzeugt oder verändert wurde. Deepfake heißt nach den Quellen: Bild, Ton oder Video, das reale Personen, Orte, Gegenstände oder Ereignisse darstellt und fälschlich echt wirken würde. KI-Text ist nur betroffen, wenn er zur Information der Öffentlichkeit über Themen von öffentlichem Interesse veröffentlicht wird. Rein künstlerische oder satirische Werke haben nach den Quellen abgeschwächte Pflichten (nicht im Einzelnen geprüft).
- **Praxisleitfäden:** Die EU-Kommission hat am **10. Juni 2026** den **Verhaltenskodex zur Transparenz KI-erzeugter Inhalte** (freiwillig) und Leitlinien zu Artikel 50 veröffentlicht. Technisch nennen die Quellen **C2PA** (Herkunftsnachweis in den Metadaten) und **Wasserzeichen** als übliche Wege; **kein einzelnes Verfahren gilt als allein ausreichend**.
- **Wen trifft es bei Heinz?**
  - Erzeugt ein **Cloud-Anbieter** das Bild (Google, OpenAI usw.), liegt die Markierungspflicht bei ihm (Google nennt SynthID bei allen Bildern, Abschnitt 12.2). Die App sollte diese Markierung **nicht entfernen**: kein Neukodieren, das Metadaten verwirft, ohne dass der Nutzer es weiß; Wasserzeichen im Pixelbild bleiben ohnehin.
  - Ein **lokaler Bildgenerator** (Heimserver, Konzept 20.4) wird von der App angeboten; ob Heinz damit als „Anbieter“ gilt, ist **unklar** und rechtlich zu klären. Auf der sicheren Seite: App speichert beim Erzeugen eine Kennzeichnung mit.
  - **Veröffentlicht** der Nutzer das Bild, ist er als Betreiber im Sinne von 50(4) zuständig, soweit es ein Deepfake ist. Privater Gebrauch auf dem eigenen Gerät fällt nach den Quellen in der Regel nicht darunter (Annahme, zu prüfen).
- **Vorschlag für die App (Entwurf, nichts gebaut):**
  1. Jedes erzeugte Bild bekommt im Mediensatz (KONZEPT 20.6) die Felder `generated: true`, `engine`, `model`, `createdAt`, `promptHash` (kein Klartext).
  2. In der Anzeige ein kleines Zeichen „KI“ am Bild; beim Teilen/Exportieren Hinweistext „Mit KI erzeugt“ als Vorgabe, abschaltbar.
  3. Beim Export als PNG/JPEG: Hinweis in den Metadaten (PNG-Textblock) nur durch die App selbst gesetzt; C2PA-Signierung **nicht** selbst bauen (Schlüssel, Vertrauenskette), außer die Quelle liefert sie schon mit.
  4. Anzeige vor dem Erzeugen, wenn der Anbieter Datenschutzstufe 3 hat (Abschnitt 12.5).
- **Offen:** Wortlaut des Artikels 50 selbst lesen; ob die Pflicht für Nur-Privat-Nutzung entfällt; Behandlung von Bildern, die der Nutzer nur *bearbeiten* lässt (Eingabebild echt, Ausgabe KI).

## 15 Heimserver als Engine (11.11.2026, Nachtrag 6, recherchiert, am Gerät offen)

### 15.1 Ollama im Heimnetz
- Ollama bindet standardmäßig an `127.0.0.1:11434` (belegt, Ollama-FAQ). Erreichbar im Netz wird es mit `OLLAMA_HOST=0.0.0.0:11434` (Neustart nötig; Windows/macOS-App hat laut Drittquellen zusätzlich einen Schalter „Expose Ollama to the network“).
- **Keine Anmeldung.** Ollama kennt weder Schlüssel noch Benutzer (Drittquelle, übereinstimmend). Wer die Adresse im Netz erreicht, kann Modelle nutzen, laden und löschen. Nur im vertrauten Heimnetz; nicht ins Internet weiterleiten. Wer es doch tut, braucht einen Vorschalt-Server mit Anmeldung (Heinz-Seite: Schlüssel-Feld je Engine gibt es schon, Stand `b3dbbfd`, Chat-Strang).
- **CORS:** Ollama erlaubt Browser-Anfragen von `127.0.0.1` und `0.0.0.0` (FAQ); Drittquellen nennen auch `localhost`. Fremde Herkunft: `OLLAMA_ORIGINS` (Liste, `*` Platzhalter möglich). Das ist **kein** Schutz gegen andere Programme (curl ignoriert CORS). Für Heinz: Herkunft der Seite ist `http://localhost:3000`, sie ist also vermutlich schon erlaubt (**vermutet, am Gerät prüfen**); falls nicht: `OLLAMA_ORIGINS=http://localhost:3000` auf dem Heimserver setzen.
- Anzeige in der App: Adresse des Heimservers frei eintragbar (Engine „Ollama (Heimserver)“); Datenschutzstufe 1 („verlässt das Handy, bleibt im eigenen Netz“, Vorschlag zu KONZEPT 19.5).

### 15.2 Browserregeln für Anfragen von `http://localhost:3000` an eine LAN-Adresse
- **Local Network Access (Chrome ab 142, Oktober 2025; WebSocket ab 147):** Die Erlaubnisabfrage betrifft Anfragen von einer **öffentlichen** Seite an lokale oder Loopback-Adressen und von einer **lokalen** Seite an Loopback (Blink „Intent to Ship“, belegt). Die Richtung ist also immer „zu einem privateren Ziel“.
- Heinz-Seite liegt auf **Loopback**, das LAN-Ziel ist **weniger privat**. Nach der Regel dürfte **keine** Abfrage kommen (**Folgerung aus der Beschreibung, nicht gemessen**). Test am Gerät nötig, einmal mit `fetch('http://192.168.x.y:11434/api/tags')` aus der Konsole.
- **Mischinhalt:** Die Seite ist `http://localhost` (vertrauenswürdiger Ursprung, kein HTTPS-Mischinhalt); `http`-Ziel im LAN sollte erlaubt sein (**vermutet**). Würde die Seite je über HTTPS ausgeliefert (Store-App, Tunnel), gilt: private IP-Adresse, `.local`-Namen und `fetch(..., {targetAddressSpace: 'local'})` sind von der Mischinhalt-Sperre ausgenommen, sonst nicht (belegt, Chrome-Blog).
- Eine Seite, die an `.local`-/Adressnamen ohne Annotation ruft, wird als Mischinhalt blockiert, bevor der Name aufgelöst ist (belegt).
- **Chrome 156 (stabil 20. Oktober 2026, Drittquelle)** nimmt die Unternehmens-Ausnahme für LNA weg; für Einzelnutzer ändert sich nichts.

### 15.3 Bilderzeuger auf dem Heimserver (nur Konzept, **nicht recherchiert**)
Die Schnittstellen lokaler Bildprogramme (Stable-Diffusion-Server, ComfyUI, LocalAI, `stable-diffusion.cpp`) habe ich in dieser Runde nicht gelesen. Aus dem Gedächtnis, **unbelegt:** AUTOMATIC1111 hat `POST /sdapi/v1/txt2img`, LocalAI und manche andere sprechen `POST /v1/images/generations` (OpenAI-Form), ComfyUI arbeitet mit Arbeitsablauf-JSON. Das ist vor jedem Bau einzeln zu lesen. Der Funktionsplatz `image.make` (Abschnitt 10) kann einen Heimserver als Eintrag in der Rangfolge führen, wenn er `{engine, model}` liefert.

## 16 Medien speichern im Browser (11.11.2026, Nachtrag 7, recherchiert, am Gerät offen)

- **Speicher je Herkunft (`http://localhost:3000` ist eine Herkunft):** IndexedDB, Cache und OPFS teilen sich **eine** Grenze. Chrome erlaubt dem Browser bis 80 % der Festplatte, einer Herkunft bis **60 %** (web.dev, Stand Seite; Zahl für den Pixel nicht gemessen). Mit `navigator.storage.estimate()` auslesbar (belegt). In Chrome im Inkognito-Modus rund 5 %; bei „Cookies und Daten beim Schließen löschen“ rund 300 MB (belegt).
- **Räumung:** Standard ist „best effort“: bei knappem Gerätespeicher darf der Browser die Daten der **ganzen Herkunft** (LRU) löschen, **ohne Meldung** (belegt, web.dev/Drittquelle). Die App erfährt es erst, wenn ein Lesezugriff nichts findet.
- **`navigator.storage.persist()`** macht den Speicher dauerhaft; in Chrome gibt es **keine Abfrage**, die Entscheidung folgt Heuristiken (belegt, Blink): Seite installiert/zum Startbildschirm hinzugefügt, Lesezeichen, Seitennutzung. Verweigerung wirft keinen Fehler (Drittquelle). Ergebnis daher immer mit `persisted()` prüfen und anzeigen. Ob Heinz in einem normalen Tab (Termux, `localhost`) die Heuristik erfüllt, ist **unbekannt**; als installierte PWA wahrscheinlicher.
- **Storage Buckets** (`navigator.storageBuckets.open(name, {persisted, durability})`, Chromium ab 122, belegt) erlauben getrennte Eimer, die einzeln geräumt werden können: Chats und Listen in einen dauerhaften Eimer, Mediencache in einen räumbaren. Noch nicht gegen Android-Chrome getestet.
- **Mengen als Rechengrundlage (Rechnung, keine Messung):** ein Foto aus der Kamera 2 bis 5 MB; erzeugte Bilder 1K etwa 1 bis 2 MB als PNG; Sprache als WAV 16 kHz mono 16 Bit rund 1,9 MB je Minute (Abschnitt 12.4). 500 Bilder sind also etwa 1 GB.
- **Vorschlag (Entwurf):** Medien als Blob in IndexedDB (Mediensatz KONZEPT 20.6) und nicht in `localStorage` (Grenze rund 5 MB je Herkunft, nur Text); beim Start `persisted()` prüfen, bei `false` einmal `persist()` versuchen und in den Einstellungen anzeigen; Belegung (`estimate`) in den Einstellungen mit Warnung ab 80 %; beim Fehler `QuotaExceededError` Speichern mit klarer Meldung abbrechen; Export der Medien als Datei anbieten (Sicherung), da Räumung stumm erfolgt.
- **Messwert Pixel (installierte App, 12.11.2026, Anzeige unter Info im Dashboard):** `persisted` ja, Quote 10,7 GB, belegt 1,1 MB. Normaler Tab nicht gemessen.
- **Test am Gerät (Entwickler):** `navigator.storage.estimate()` und `persisted()` in der Konsole auf dem Pixel (Tab und installierte PWA) ausgeben und die Zahlen eintragen.

## 17 Weitere Anbieter (11.11.2026, Nachtrag Phase 3; Daten in `lib/capabilities.json`, Engines `openrouter`, `groq`, `mistral`, `ollama-cloud`, `llamacpp`, Zelle `thinking` von `ollama`)

Gelesen wurden Suchauszüge der Herstellerseiten (Seiten selbst sind aus dem Arbeitsbereich nicht abrufbar). `belegt` steht nur dort, wo der Auszug der Herstellerseite (oder deren Schnittstellenbeschreibung) die Aussage trägt, sonst `drittquelle` oder `unbekannt`. Nichts davon ist am Gerät gegen den echten Dienst geprüft.

### 17.1 Ollama, lokal (Zelle `thinking`)
- Feld **`think`** bei `/api/chat` und `/api/generate` (belegt, Ollama-Dokumentation): `true`/`false` bei den meisten Modellen, **`"low"`/`"medium"`/`"high"` bei gpt-oss** (`true`/`false` wird dort ignoriert, **nicht abschaltbar**). Neuere Fassungen der Seite und die OpenAPI-Datei nennen zusätzlich `"max"`; ein Fehlerbericht zeigt, dass ältere Server `"max"` mit „invalid think value“ ablehnen (Drittquelle).
- Antwort: Denkspur in **`message.thinking`**, Antwort in `message.content` (belegt). Bei unterstützten Modellen ist Denken **standardmäßig an** (CLI und API).
- Welche Stufen ein Modell nimmt, steht in **`POST /api/show`** (Feld `capabilities`, neuere Fassungen mit eigenem Block `thinking` samt Standardwert; Drittquelle zu Version 0.34). Damit lässt sich der Schalter je Modell aufbauen, statt Modellnamen zu raten.
- Folge für die App (Vorschlag): `think` nur senden, wenn `/api/show` „thinking“ meldet; bei gpt-oss Stufen anbieten, sonst Ein/Aus. **Noch nicht gebaut.**

### 17.2 OpenRouter
- Schema fast wie OpenAI, **ein Parametersatz für alle Modelle**: `temperature` 0–2 (Standard 1), `top_p` 0–1, `top_k` ab 1 (0 = aus; „nicht für OpenAI-Modelle“), `min_p`, `top_a`, `repetition_penalty` (0–2), `frequency_penalty` und `presence_penalty` (−2 bis 2), `seed` (Ganzzahl, Wiederholbarkeit nicht überall), `max_tokens`, `stop` (belegt, API-Referenz).
- **Unbekannte Parameter werden ignoriert**, die übrigen an das Modell weitergegeben (belegt). Welche ein Modell wirklich nimmt, zeigt die Modellliste (`supported_parameters`; Filter `?supported_parameters=tools` auf der Webseite). Mit `provider.require_parameters` lässt sich erzwingen, dass nur Anbieter gewählt werden, die alles können (Drittquelle).
- **Denken:** ein Objekt `reasoning` mit `effort` (`max`/`xhigh`, `high`, `medium`, `low`, `minimal`, `none`) **oder** `max_tokens` (Budget) **oder** `enabled`; `effort` und `max_tokens` nicht gleichzeitig (Pydantic-Doku, Drittquelle). Prozentwerte: high etwa 80 %, medium 50 %, low 20 %, minimal 10 % von `max_tokens` (belegt). Nicht abschaltbare Modelle tragen `mandatory: true` in der Modellliste.
- **Ausgabe:** `message.reasoning`; `reasoning.exclude: true` lässt den Text weg, die **Token werden trotzdem berechnet und zählen zu `max_tokens`** (belegt). Folge: Denkbudget und `max_tokens` müssen zusammenpassen, sonst endet die Antwort leer (Seite beschreibt das ausdrücklich).
- Offen: ob `usage.completion_tokens` die Denk-Token enthält (`outputIncludesReasoning` bleibt `unknown`); ob `reasoning_effort` (OpenAI-Name) als Abkürzung akzeptiert wird (nicht gelesen).

### 17.3 Groq
- OpenAI-kompatibel (`/openai/v1`). Denken: **`reasoning_effort`**, **`reasoning_format`**, **`include_reasoning`** (belegt, Groq-Dokumentation).
  - gpt-oss-20b/120b: `reasoning_effort` `low`/`medium`/`high` (Standard `medium`); nur dort gilt auch `include_reasoning` (`false` blendet die Denkspur aus).
  - qwen3: `reasoning_effort` nur `none` (aus) oder `default` (an) (Drittquelle, deckt sich mit der Dokumentation).
  - `reasoning_format`: `parsed` (Denkspur in `message.reasoning`), `raw` (`<think>`-Marken im Text), `hidden`. **`include_reasoning` und `reasoning_format` schließen sich aus.** Mit JSON-Modus oder Werkzeugaufrufen ist `raw` nicht erlaubt (Fehler 400).
- Token-Grenze je Modell 8K bis 65K (`max_completion_tokens`; Drittquelle); Kontext 131K bei den gesehenen Modellen. `stop` bis 4 Folgen. `seed`, Penalties, `top_k`: **nicht gelesen**.

### 17.4 Mistral
- Eigene API-Form (`/v1/chat/completions`), nahe an OpenAI, aber **`random_seed`** statt `seed` (belegt). `temperature` 0–2 (Drittquelle: Standard 0,7), `top_p`, `max_tokens`, `stop`, `presence_penalty`, `frequency_penalty` (belegt, Seite der Schnittstelle); `top_k` fehlt in den Feldlisten.
- Denken: Anfragefeld **`reasoning_effort`** und **`prompt_mode`** (`"reasoning"` schaltet den Denk-Systemprompt). Werte `low`/`medium`/`high` nur aus einem Fremd-Wrapper (Magistral). Ob die Denkspur getrennt oder im Text kommt: **nicht gelesen**.
- Datenschutz: laut Projektliste Server in Frankreich, Gratisplan kann Eingaben zum Training nutzen (Hinweis steht schon in `lib/providers.js`; Seite nicht erneut geprüft).

### 17.5 Ollama Cloud
- Gleiche native Form wie lokales Ollama; gehostete Modelle über `ollama.com`. Über ein lokales Ollama laufen sie mit dem Suffix `:cloud` (Drittquelle), die Deaktivierung steht in der FAQ („Ollama cloud disabled“). Direkter Zugriff mit Schlüssel: **nicht gelesen**.
- Datenschutz: Eingaben verlassen das Gerät, auch wenn der Aufruf **über** das lokale Ollama läuft. Anzeige wie bei jedem Cloud-Anbieter (Datenschutzstufe 3 oder höher, KONZEPT 19.5), kein „offline“.
- Ein Testbericht (GitHub-Issue) zeigt für ein Cloud-Modell `options.think` und `reasoning_effort` (`none` bis `max`) über die OpenAI-kompatible Route; die Dokumentation sagt das nicht. In den Daten nur als `drittquelle`.
- Auswahl in der App: Host-Regel `ollama.com` (Daten: `endpointRules`).

### 17.6 llama.cpp (`llama-server`)
- Eigener Server mit **OpenAI-Route** (`/v1/chat/completions`, `/v1/completions`, `/v1/embeddings`) und **nativer Route** (`/completion`); Webseite und Ollama-Nachbildung sind vorhanden (Drittquelle).
- Sampling (Serverstart-Vorgabe, je Anfrage überschreibbar, belegt aus Parameterliste und Servercode): `temperature` (0,8), `top_k` (40, 0 = aus), `top_p` (0,9; 1,0 = aus), `min_p` (0,1), `seed` (−1 = zufällig), `repeat_penalty`, `repeat_last_n`, `presence_penalty`, Typ-P, XTC, DRY, Mirostat. Native Route: `n_predict`, OpenAI-Route: `max_tokens`.
- **Kontextgröße und Threads sind Startoptionen** (`--ctx-size`, `--threads`), keine Anfragefelder: in den Daten Zustand `config` wie bei LiteRT-LM.
- Denken: die OpenAI-Route trennt `<think>`-Blöcke in `message.reasoning_content`; `reasoning_format: "none"` lässt alles im Text (Drittquelle). Schalter je Anfrage: nicht gelesen.
- Anmeldung optional (`--api-key`, `--api-key-file`); lokal Standard offen. Standardport 8080. **Keine Host-Regel**: in der App als eigene OpenAI-kompatible Engine einzutragen; sie verwendet dann die Zellen von `openai`. Der Eintrag `llamacpp` in den Daten greift nur, wenn die Seite einen Anbieter mit dieser Kennung anlegt (Entscheidung Chat-Strang).

### 17.7 Wirkung auf die App und offene Punkte
- Die Seite liest die Zellen über `HeinzCaps`. Geändert hat sich: OpenRouter, Groq, Mistral haben jetzt eigene Zellen statt der allgemeinen; Ollama Cloud wird an `ollama.com` erkannt; sonst nichts. Das Verhalten der Seite wurde nicht geändert; ob die Regler wie gewünscht reagieren, prüft der Chat-Strang am Gerät. Besonders: Mistral-Seed muss `random_seed` heißen (`via`), Groq nutzt `max_completion_tokens`.
- **Offen (Sonde):** Wirkt `top_k` bei OpenRouter für Nicht-OpenAI-Modelle sichtbar; kommt bei Groq/Mistral `reasoning` getrennt an; zählt die Ausgabezahl bei OpenRouter/Groq/Mistral die Denk-Token (`outputIncludesReasoning`); Browser-Zugriff (CORS) auf alle fünf Dienste: **am Handy gemessen 30.11.2026 22:32** (Prüfseite `tools/models/cors-probe.html`, Chrome, `localhost:3000`, ohne Schlüssel, `GET` der Modellliste): OpenRouter HTTP 200, Google HTTP 403, Mistral HTTP 401, Groq HTTP 401 = Antwort kam an, **kein CORS-Block**; Ollama Cloud (`https://ollama.com/api/tags`) **TypeError = blockiert** (CORS oder Netz; offen, ob mit Schlüssel und anderem Pfad wie `/api/chat` anders). Nicht geprüft: `POST`-Aufrufe und Streaming (andere Vorabprüfung). In `lib/providers.js` steht weiter `cors: 'unchecked'`; Anpassung ist Fundament und wartet auf Abstimmung.

## 18 Sonde: Entwurf als Testreihen (11.11.2026; nichts gebaut, nur Plan und Konsolen-Proben; ersetzt das Konzept in Abschnitt 4)

### 18.1 Grundsatz
Eine eigene Sonden-Seite wird **nicht** gebaut. KONZEPT 21 beschließt den Testreihen-Läufer (`lib/testreihe.js`, Läufer in `dashboard.html`) und nennt ihn ausdrücklich zugleich Sonde. Die Sonde besteht deshalb aus
1. **fertigen Testreihen** (Prompt-Zeilen und Achsen im Format des Läufers, 18.3),
2. **Konsolen-Proben** für alles, was kein Chat ist (Modellliste, `/api/show`, Browserzugriff, Speicher, Sprache, Heimnetz; 18.5),
3. einer **Regel, wie Ergebnisse in `lib/capabilities.json` landen** (18.4),
4. einer **Liste dessen, was dem Läufer noch fehlt** (18.2, Auftrag an den Chat-Strang, Fundament).

### 18.2 Stand des Läufers und Lücken (gelesen in `lib/testreihe.js`, Stand 6fb7e13)
- **Kann:** Achsen `num_thread`, `think`, `top_k`, `top_p`, `temperature`, `prompt`; höchstens **30 Läufe**; Wiederholungen; Prüfregeln `contains`, `not`, `regex`, `number`, `json`, `max`, `min` (Zeichen), `stop` (Abbruchgrund); Export als Markdown mit einer JSON-Zeile je Lauf.
- **Fehlt für die Sonde:**
  1. Achsen **`seed`**, **`max_tokens`**, **`stop`** (Folge), **`frequency_penalty`**, **`presence_penalty`**, später `min_p` und `repeat_penalty`.
  2. **Fehlertext als Ergebnis**: Antwortet der Dienst mit 400, muss der Lauf „Fehler“ samt Text festhalten und weiterlaufen (der Export enthält schon Fehler je Lauf; ob die Reihe dann weiterläuft, ist nicht geprüft).
  3. **Prüfregel `same`**: alle Wiederholungen einer Zeile liefern denselben Text (für `seed`, `top_k` = 1, Temperatur 0) und die Gegenregel `differs` über eine Zeilengruppe. Bis dahin wertet der Agent aus dem Export aus.
  4. **Denken bei Ollama**: `think` senden und `message.thinking` lesen (Abschnitt 17.1); heute sendet `chatOllama` kein `think`.
  5. **Roh-Export der Modellliste** und **Import/Export von Testreihen** (KONZEPT 21.4 Schritt 4).
  6. Ein Schalter **„Sondenmodus“**: ausgegraute (`off`, `error`) und ungeklärte Zellen trotzdem senden, damit die Antwort die Zelle bestätigt oder widerlegt. Nur mit Warnhinweis; im normalen Chat bleibt die Sperre.
- Alles davon berührt Anbieterschicht oder Chat-Seite: **Fundament, ein Chat zur Zeit** (Chat-Strang).

### 18.3 Testreihen (jeweils ein Modell, Läuferformat)
Jede Reihe nennt Zeilen: Prompt (mit `=>`-Regeln), Achsen, Wiederholungen. Alle Reihen bleiben unter 30 Läufen. Ausgabegrenze klein (Token-Grenze 64, bei Denkreihen 1500); Denken, wo möglich auf niedrig.

| Reihe | Prompt (Zeile) | Achsen, Wiederholungen | Läufe | Auswertung durch den Agenten |
|---|---|---|---|---|
| **S1 Grundlauf** | `Antworte nur mit dem Wort OK. => contains:OK|max:40` | keine, 1 | 1 | Dienst antwortet, `usage` vorhanden, Zeiten, Modellname im Antwortkopf (Umleitung?, 11) |
| **S2 Temperatur** | `Nenne genau eine zufällige Farbe in einem Wort. => max:30` | temperature [0, 1, 2], 3 | 9 | Anzahl verschiedener Antworten je Stufe: bei 0 sollte eine Antwort stehen; Fehler bei 2 (Bereich?) |
| **S3 top_k** | wie S2 | top_k [1, 40, 100] bei fester Temperatur 1, 3 | 9 | bei 1 gleiche Antworten, bei 100 Streuung; sonst „keine Wirkung erkennbar“ (nicht „ignoriert“: mit 3 Wiederholungen nur ein Hinweis) |
| **S4 top_p** | wie S2 | top_p [0.1, 1.0] bei Temperatur 1, 3 | 6 | wie S3 |
| **S5 Denken** | `Was ist 17 mal 23? Antworte nur mit der Zahl. => number:391` | think [fast, deep], 1 | 2 | `reasoningTokens` je Stufe, Dauer, Zahl richtig; leere Antwort bei kleiner Grenze? |
| **S6 Seed** (nach Ausbau 18.2) | wie S2 | seed [42], 3, Temperatur 1 | 3 | alle drei gleich? (Ollama ja erwartet; Google kompatibel offen; Mistral Feld `random_seed`) |
| **S7 max/stop** (nach Ausbau) | `Zähle von 1 bis 20, durch Kommas getrennt.` | max_tokens [5], stop ["5"] | 2 | Abbruchgrund `length` gegen `stop`; Denkmodelle: leere Antwort? |
| **S8 Penalties** (nach Ausbau) | `Schreibe zehnmal das Wort Hallo.` | frequency_penalty [0, 2], presence_penalty [2] | 3 | Wirkung sichtbar, oder Fehler 400 (Gemini 3) mit Text |

Heute ausführbar: S1 bis S5 (= 27 Läufe). S6 bis S8 nach dem Ausbau.
**Modelle je Anbieter (Vorschlag, je eines):** Ollama ein kleines Denkmodell (zum Beispiel qwen3) und ein Nicht-Denkmodell; Google `gemini-3.8-flash` (nativ und kompatibel); OpenRouter ein Nicht-OpenAI-Modell (für `top_k`) und ein OpenAI-Modell (Gegenprobe, dort „nicht verfügbar“); Groq `openai/gpt-oss-20b` und `qwen/qwen3-32b`; Mistral `mistral-small-latest` und ein Magistral-Modell; llama.cpp, falls der Entwickler einen Server hat.

### 18.4 Von der Messung in die Daten
- Der Strang Modelle wertet den Export aus und ändert **nur** Zellen in `lib/capabilities.json`; die Seite wird dafür nicht angefasst.
- Entscheidungstabelle je Zelle:

| Beobachtung | Zustand | Status |
|---|---|---|
| Wert angenommen und Wirkung messbar (S2 bis S4, S6 bis S8) | `on` | `belegt` (Messung) |
| angenommen, aber keine Wirkung erkennbar (mindestens 3 Wiederholungen, zwei Läufe an verschiedenen Tagen) | `off` mit Hinweis „ohne Wirkung gemessen“ | `belegt` (Messung) |
| nur ein Lauf ohne Wirkung | bleibt `unknown`, Hinweis „ein Lauf ohne Wirkung“ | `vermutet` |
| Dienst antwortet mit Fehler | `error` mit gekürztem Fehlertext im Hinweis | `belegt` (Messung) |
| Wert angenommen, Wirkung nicht prüfbar (zum Beispiel Kontext) | `on` | `vermutet` |

- Jede gemessene Zelle bekommt ein Feld **`measured`**: `{ "date", "device", "series", "model", "runs" }` (Vorschlag), dazu Modell und Dienststand (Seiten ändern sich).
- **Der Antwortkopf nennt das Modell** (`modelVersion` bei Google, `model` bei OpenAI-kompatiblen): Der Export soll es je Lauf enthalten, damit stille Umleitungen (Abschnitt 11) auffallen.

### 18.5 Konsolen-Proben (Entwickler, Chrome auf dem Pixel, Seite `http://localhost:3000` offen, Konsole im Seitenmenü oder per `chrome://inspect`)
Alle fünf sind in der Arbeitsumgebung nur gegen **Attrappen** geprüft (Syntax und Ablauf); echte Ergebnisse liefert das Gerät. A bis D senden **keinen Schlüssel**. C greift aus der Seite nach außen: das macht der Entwickler bewusst, der Schalter „Online erlauben“ gilt nur für die App selbst.

**A – Speicher und Installation (Abschnitt 16)**
```js
(async()=>{const e=await navigator.storage.estimate();console.log(JSON.stringify({quotaMB:Math.round(e.quota/1e6),usageMB:Math.round(e.usage/1e6),persisted:await navigator.storage.persisted(),installed:matchMedia('(display-mode: standalone)').matches}))})()
```
**B – Sprache im Browser (Abschnitt 13)**; Stimmenliste kann beim ersten Aufruf leer sein, dann ein zweites Mal ausführen
```js
(async()=>{const R=window.SpeechRecognition||window.webkitSpeechRecognition;const o={recognition:!!R,hasAvailable:!!(R&&R.available),voices:speechSynthesis.getVoices().map(v=>v.lang+' local='+v.localService)};if(R&&R.available){try{o.localDe=await R.available({langs:['de-DE'],processLocally:true})}catch(e){o.err=String(e)}}console.log(JSON.stringify(o))})()
```
**C – Erreicht der Browser die Anbieter (CORS)?** „reachable, HTTP 401“ heißt: Antwort samt Kopf kam an, also nicht von CORS blockiert (ohne Schlüssel ist 401 zu erwarten); „blocked“ heißt: CORS oder kein Netz.
```js
(async()=>{const u={openrouter:'https://openrouter.ai/api/v1/models',groq:'https://api.groq.com/openai/v1/models',mistral:'https://api.mistral.ai/v1/models',google:'https://generativelanguage.googleapis.com/v1beta/models',ollamaCloud:'https://ollama.com/api/tags'};const r={};for(const k in u){try{r[k]='reachable, HTTP '+(await fetch(u[k])).status}catch(e){r[k]='blocked or offline ('+e.name+')'}}console.log(JSON.stringify(r))})()
```
**D – Heimserver im LAN (Abschnitt 15)**; `192.168.1.50` durch die Adresse ersetzen
```js
(async()=>{const h='192.168.1.50';try{const x=await fetch('http://'+h+':11434/api/tags');console.log('HTTP '+x.status+' '+(await x.text()).slice(0,80))}catch(e){console.log('failed: '+e.name+' '+e.message)}})()
```
**E – Was jedes installierte Ollama-Modell kann (Abschnitt 17.1)**
```js
(async()=>{const m=await (await fetch('http://localhost:11434/api/tags')).json();const o={};for(const x of m.models){const s=await (await fetch('http://localhost:11434/api/show',{method:'POST',body:JSON.stringify({model:x.name})})).json();o[x.name]={caps:s.capabilities,thinking:s.thinking}}console.log(JSON.stringify(o,null,1))})()
```
E beantwortet, ob die Namensregeln in `lib/capabilities.json` (`thinkingDraft`) für die installierten Modelle stimmen.

### 18.6 Aufwand, Kosten, Grenzen
- **Anfragen:** S1 bis S5 sind 27 Läufe je Modell (1 + 9 + 9 + 6 + 2), mit S6 bis S8 35. Zwei Modelle je Anbieter: etwa 55 bis 70 Läufe.
- **Token (Rechnung):** Reihen S1 bis S4 je Lauf höchstens 40 Eingabe und 64 Ausgabe Token, also 25 Läufe × 100 = 2 500 Token; S5 zwei Läufe mit Grenze 1 500 = 3 000 Token. Zusammen **unter 5 600 Token je Modell**. Bei einem Preis von 10 USD je Million Ausgabe-Token (Größenordnung der Google-Flash-Modelle, Abschnitt 12.3) sind das **unter 0,06 USD je Modell** (Höchstwert, Rechnung, nicht belegt); lokale Modelle kosten nichts, nur Zeit.
- **Zeit:** Denken dauert 10 bis 35 s je Lauf (gemessen, Abschnitt 8); S5 braucht damit bis zu 70 s, der Rest je Lauf wenige Sekunden: etwa **3 bis 5 Minuten je Cloud-Modell**. Lokal auf dem Pixel deutlich länger (Termux sichtbar lassen, KONZEPT 21.3).
- **Grenzen:** Gratisstufen haben Anfragegrenzen je Minute und Tag (Google, OpenRouter, Groq, Mistral; Zahlen nicht gelesen): der Läufer macht Pausen, Abbruchgrund `429`.
- **Datenschutz:** Die Prompts enthalten nichts Persönliches. Bei Gratisstufen mit „Training mit Eingaben“ (Google, Mistral) kein Problem für diese Prompts; trotzdem Anzeige der Stufe vor dem Start.

### 18.7 Reihenfolge und offene Entscheidungen
1. **Zuerst (ohne Ausbau, wenige Minuten):** Proben C, E, A, B, D und S1 bis S5 für Ollama und Google (`gemini-3.8-flash` nativ und kompatibel).
2. **Dann** S1 bis S5 für OpenRouter, Groq, Mistral; Ergebnisse in die Daten (18.4).
3. **Nach dem Ausbau des Läufers** (18.2): S6 bis S8.
- **An den Entwickler:** (a) Darf der Chat-Strang den Läufer um die Achsen und die Regel `same` erweitern (18.2 Nr. 1 und 3)? (b) Soll der „Sondenmodus“ (18.2 Nr. 6) kommen oder reichen ungeklärte Zellen im normalen Betrieb? (c) Welche Cloud-Dienste hat er mit Schlüssel (Google ja; OpenRouter, Groq, Mistral?).

## 19 Bild: Stand der Anbieterseiten und Preise (30.11.2026, Strang AIUIheinz-Bild, Schritt 1; Version 3 von `lib/capabilities.json`)

Die Abschnitte 10 und 12 sind gegen die aktuellen Anbieterseiten geprüft (Seiten mit dem Abruf-Werkzeug gelesen, Quellen S10 bis S15 in der Datei). **Nichts davon ist am Gerät geprüft.** Neu in der Datei: Blöcke `mediaOther` (Bildwege außer Google) und `mediaPrices` (Preise mit Stand und Quelle), neue Aufrufarten `google_interactions`, `openrouter_images`, `openai_images`.

**Was sich gegenüber Abschnitt 12 geändert hat**
- **Google:** Die Bildanleitung zeigt in ihren Beispielen nur noch die **Interactions-API** (`POST /v1beta/interactions`, Bildformat über `response_format` mit `aspect_ratio` und `image_size`, Antwort `output_image.data` als Base64, Bild als Eingabe als Base64 mit `mime_type` in der Liste `input`). `generateContent` steht in der API-Referenz weiter, ist nicht als veraltet markiert, die Anleitung zeigt es nicht mehr (der betreffende Teil der langen Seite war im Abruf nicht enthalten). **Welcher Weg gebaut wird, entscheidet die Sonde**, nicht die Doku. Modelle der Anleitung: `gemini-nano-banana-2.1` (für neue Projekte empfohlen), `gemini-3.1-flash-image`, `gemini-3.1-flash-lite-image`, `gemini-3-pro-image`, `gemini-2.5-flash-image`. Größen 1K, 2K, 4K (0,5K nur bei 3.1 Flash Image, großes K). Alle erzeugten Bilder tragen ein SynthID-Wasserzeichen (Anbieterangabe). **Imagen ist nach Googles Bildseite abgeschaltet** („Imagen models are shut down“): Regel `google-imagen` ist jetzt `excluded`, kein Platz auf Imagen.
- **OpenRouter:** Es gibt eine eigene **Images-API** (`POST /api/v1/images`, Modellliste `GET /api/v1/images/models`). Modelle, die nur darüber laufen, scheitern an den Chat-Completions. Felder und Antwort: siehe `mediaOther.openrouter.image_out`. Referenzbilder zum Bearbeiten: `input_references`. **Kosten stehen in der Antwort** (`usage.cost`, soweit verfügbar); Preise je Endpunkt im Feld `pricing[]` des Endpunktdatensatzes, in der Modellliste (`pricing.prompt`, `completion`, `image`, `request`; Wert `-1` = hängt vom gewählten Anbieter ab, `0` = gratis). Die Standardliste `GET /api/v1/models` enthält nur Textmodelle; Bildmodelle mit `output_modalities=image` oder `all`.
- **OpenAI-Stil (`custom`):** `POST <base>/images/generations`, Antwort `data[]` mit `b64_json` (bei GPT-Bildmodellen immer) oder `url`. Die Request-Felder stehen nicht auf dem gelesenen Teil der Seite (Vorwissen: `model`, `prompt`, `n`, `size`). Lokale Bildserver, die diesen Weg nachbauen, sind ungelesen: je Server ausprobieren.

**Preise** (`mediaPrices`, Stand 30.11.2026; die Preisseite von Google trägt kein Datum, das Datum ist der Tag des Lesens)
- Bildausgabe je Bild: `gemini-3.1-flash-image` 0,045 (0,5K), 0,067 (1K), 0,101 (2K), 0,151 USD (4K); `gemini-3-pro-image` 0,134 (1K/2K), 0,24 USD (4K); `gemini-2.5-flash-image` 0,039 USD. Das ist gegenüber Abschnitt 12 (Drittquelle) jetzt **Anbieterangabe**; die Gratisstufe der Bildmodelle bleibt ungeklärt (Sonde).
- Bild lesen je Million Token (Ein/Aus, bezahlte Stufe): `gemini-3.5-flash` 1,50/9,00; `gemini-3-flash-preview` 0,50/3,00; `gemini-3.1-flash-lite` 0,25/1,50; `gemini-2.5-flash` 0,30/2,50; `gemini-2.5-flash-lite` 0,10/0,40. Bild als Eingabe zählt wie Text. **Wie viele Token ein Foto kostet, nennt die Seite für die aktuellen Modelle nicht** (die 258 Token je Kachel sind Drittquelle): Die Schätzung vor dem Aufruf ist deshalb eine Obergrenze aus der Bildgröße und heißt „Schätzung“; die echten Token liefert danach `usageMetadata`.
- Gratisstufe: Jede aufgeführte Gratisstufe ist als „zur Verbesserung der Produkte genutzt: ja“ markiert. Das gehört in den Hinweis „Das Bild verlässt das Gerät“.
- **Fehlt ein Preis, zeigt die App „Preis unbekannt“.** Das gilt für jedes Modell ohne Eintrag, für `custom` und für OpenRouter-Felder mit `-1` oder ohne Wert. OpenRouter-Preise werden nicht gepflegt, sondern vom Anbieter gelesen.

**Entscheidung des Entwicklers (30.11.2026):** Zusätzlich zu Google und OpenRouter kommt zuerst die frei einstellbare OpenAI-kompatible Engine (`custom`): `images/generations` und `image_url`.

**Offen für die Sonde (am Handy, mit Schlüssel und kleinen Beträgen):** Geht der Browseraufruf an `…/interactions` und `…/images` (CORS)? Antwortet `generateContent` mit `responseModalities` für Bildmodelle weiter? Liefert Google bei Bildausgabe `usageMetadata` mit Token je Bild? Welche Eingabegrößen nehmen die Bildmodelle?


## 20 Anbieter-Schicht: JSON-Modus mit Schema, Zeitgrenze, Fehlerart (01.12.2026, Strang AIUIheinz-Modelle, nach `AUFTRAG_Anbieter.md`; Version 4 von `lib/capabilities.json`)
Vorlage von INCIheinz: `KI_SCHNITTSTELLE.md` (Repo `INCIheinz-app`, Branch `fundament/module`). Alles ist **zusätzlich**: ohne die neuen Felder bleibt das Verhalten gleich, `e.code` und alle bisherigen Felder bleiben.

**Aufruf:** `HeinzProviders.chat(id, req)` mit den neuen optionalen Feldern `req.schema` (JSON-Schema als Objekt) und `req.timeoutMs` (Gesamtzeit in ms). `req.format` (Ollama) bleibt gültig; ist `schema` gesetzt, hat es Vorrang. Der Antworttext wird nicht verändert; `HeinzProviders.parseJson(text)` liest ihn (entfernt Codezäune und Text um das äußere `{ }` oder `[ ]`, wirft `kind: 'format'`).

| Format | Abbildung von `schema` | Status |
|---|---|---|
| `ollama` | `body.format = schema` | belegt (wie `tools/filter`) |
| `gemini` (nativ) | `generationConfig.responseMimeType = "application/json"` und `responseJsonSchema = schema` (volles JSON-Schema; `responseSchema` wäre die engere OpenAPI-Teilmenge) | belegt für nativ (Dokumentation), am Gerät nicht gemessen |
| `openai` (OpenRouter, Groq, Mistral, LiteRT-LM, eigene Adresse) | je Engine in `capabilities.json` `engines.<id>.json.mode`: `schema` = `response_format: { type: "json_schema", json_schema: { name: "answer", schema } }`; `object` = `response_format: { type: "json_object" }` und das Schema als Systemtext davor; `none` = Fehler `format` ohne Anfrage | alle außer Ollama und Google **vermutet** (Entwurf, nicht gemessen); ohne geladene Daten gilt `schema` |

Unterschiede zu Ollama: Ollama setzt das Schema in der Dekodierung durch; die OpenAI-Art kennt je nach Modell nur `json_object`, dann prüft nur `parseJson`. Bei `json_schema` ohne `strict` ist die Einhaltung nicht garantiert.

**Zeitgrenze:** `timeoutMs` bricht nach der Gesamtzeit ab (auch beim Streaming). Fehler: `e.code = 'TIMEOUT'`, `e.kind = 'zeit'`, `e.partial` = bis dahin gestreamter Text (nur wenn `timeoutMs` gesetzt ist). Ein Abbruch durch `req.signal` oder durch Verlassen der Seite bleibt ein `AbortError` ohne `kind`.

**Fehlerart `e.kind`** (zentral in `kindOf`, aufgerufen in `P.chat`; gesetzt nur, wenn noch keine da ist):
| kind | Auslöser |
|---|---|
| `aus` | `ONLINE_BLOCKED`, `NO_URL` |
| `key` | `NO_KEY`, HTTP 401/403, HTTP 400 mit „API key“ im Text (Google meldet so) |
| `modell` | `UNKNOWN_PROVIDER`, `NO_VISION`, HTTP 404 |
| `limit` | HTTP 429 |
| `dienst` | HTTP 5xx und andere, `ENGINE`, HTTP 400 ohne Schlüsselhinweis und ohne `schema` |
| `leer` | **nur mit `schema`:** Antwort ohne Text |
| `zu-lang` | **nur mit `schema`:** `finishReason` ist `length` (abgeschnittenes JSON), Teiltext in `e.partial` |
| `zeit` | Zeitgrenze |
| `netz` | `fetch` selbst scheitert (`TypeError`: kein Netz, CORS-Sperre) |
| `format` | `parseJson` scheitert; HTTP 400 **mit** `schema` (Anbieter lehnt das Schema ab); Engine mit `json.mode = none` |

**Abweichung von der INCIheinz-Liste:** HTTP 400 ist dort pauschal `key`; hier nur mit Schlüsselhinweis im Text, weil ein 400 bei einem Schema vor allem „Schema nicht unterstützt“ heißt. Die Eingabegrenze (`zu-lang` vor dem Netzaufruf, `max` Zeichen, Bilder über 18 MB) und der Mock-Haken `KI_MOCK` bleiben im INCIheinz-Adapter (`kiCall`): sie sind seine Regeln, nicht die der Plattform. Die Standard-Zeitgrenze von INCIheinz (`min(170 s, 45 s + 8 ms je Zeichen + 15 s je Bild)`) setzt der Aufrufer als `timeoutMs`.

**Tests:** `tests/test_anbieter.py` (simulierte Anbieter je Wire-Format, jede `kind` der Tabelle, Zeitgrenze und Nutzerabbruch, `parseJson`); INCI-Testfälle 1, 2, 3, 5, 7 sind dort abgedeckt. Mutationsprobe je Regel bestanden. **Handytest:** Seite `tools/models/json-probe.html` (Engine, Modell, Zeitgrenze wählen, Start).

**Am Gerät gemessen (01.12.2026, 13:56, Pixel 9 Pro, Ollama, `qwen2.5:3b`, Seite `tools/models/json-probe.html`):** (1) JSON-Modus mit Schema über `format`: gültiges JSON mit allen drei Feldern, `parseJson` las es; Dauer 60,9 s mit Zeitgrenze 60 s (die Antwort kam im Grenzbereich, kein Fehler; Ladezeit des Modells war vermutlich dabei). (2) Zeitgrenze 5 s: Fehler nach 5003 ms mit `kind=zeit`, `code=TIMEOUT`. Offen am Gerät: falscher Schlüssel (`key`), Flugmodus (`netz`), Online-Engines (Google, OpenRouter) mit Schema.

Gemessen am Gerät (01.12.2026, 13:59): Groq mit falschem Schlüssel, Aufruf `chat` mit Schema: `kind=key`, `code=HTTP`, HTTP 401 nach 112 ms (Groq-Antwort „Invalid API Key“); der Aufruf von außen aus dem Browser ist also nicht durch CORS blockiert (POST).

Gemessen am Gerät (01.12.2026, 14:01): Flugmodus, Groq: `kind=netz` (Angabe des Entwicklers); „Online erlauben“ aus, Groq: `kind=aus`, `code=ONLINE_BLOCKED` nach 3 ms, keine Anfrage nach außen.

Gemessen am Gerät (01.12.2026, 14:03): Engine „Custom“ mit der Adresse der Google-Kompatibilitätsroute (Engine `gemini-compat`), Modell `gemini-3.5-flash-lite`, `response_format` mit `json_schema`: gültiges JSON mit allen drei Feldern, 1099 ms. Damit ist der OpenAI-Pfad des JSON-Modus für diese Route gemessen (Status `gemessen`). Die **native** Route (`responseJsonSchema`) ist am Gerät noch nicht gemessen.

Gemessen am Gerät (01.12.2026, 14:05): Google nativ, `gemini-3.5-flash-lite`, `responseJsonSchema`: gültiges JSON mit allen drei Feldern, 809 ms (Status `gemessen`). Zeitgrenze 5 s bei `gemini-3.8-flash` (denkend, Streaming): `kind=zeit` nach 5006 ms. Offen am Gerät: OpenRouter, Groq und Mistral mit gültigem Schlüssel und Schema.

## 21 Klang: Funktionsplatz `music.make` (01.12.2026, Strang AIUIheinz-Soundboard; Fundament-Eingriff mit Freigabe des Entwicklers 14:15; die Pad-App, die den Platz nutzte, ist seit 10.12.2026 aus `main` entfernt, Code im Branch `sicherung/musik-apps`; der Platz in `lib/capabilities.json` und `lib/providers.js` bleibt)
- **Platz:** `media.functions["music.make"]` in `lib/capabilities.json`: Eingabe Text (und bis zu zehn Bilder), Ausgabe Audio, Aufrufart `google_interactions_audio`, Ausgabe ist als KI-erzeugt zu kennzeichnen. Anbieterneutral beschrieben: weitere Wege (Effektmodelle wie ElevenLabs oder Stable Audio) kommen mit eigener Aufrufart.
- **Aufruf:** `HeinzProviders.sound(id, { model, prompt, wav?, images?, signal })` liefert `{ audio: { data (Base64), mime }, text, cost: null }`. Nur Google AI Studio (native Engine oder eine eigene Engine, die auf Googles Adresse zeigt); andere Engines werfen `SOUND_UNSUPPORTED`. Ohne Haken „Online erlauben“ `ONLINE_BLOCKED`, ohne Schlüssel `NO_KEY`, leere Antwort `NO_AUDIO`.
- **Weg (belegt, Doku ai.google.dev/gemini-api/docs/music-generation, gelesen 01.12.2026):** `POST /v1beta/interactions` mit `{ model, input }`, Antwort `steps[].model_output.content[]` mit Blöcken `audio` (Base64 in `data`) und `text` (Liedtext oder Struktur). Die Antwort nennt keinen MIME-Typ; MP3 ist Standard, deshalb gilt `audio/mpeg`.
- **Modelle:** `lyria-3-clip-preview` liefert immer 30 s, `lyria-3.5` ein Lied von einigen Minuten (Länge über den Prompt, auch mit Zeitmarken), 44,1 kHz Stereo, SynthID. Preis je Anfrage 0,04 $ (Clip) und 0,08 $ (3.5), in `mediaPrices` belegt; `schaetzeKlang` in `lib/shared/kosten.js` gibt ihn aus. Das Modell stellt die Länge eines kurzen Klangs nicht ein: Zuschnitt, Fade und Schleife macht der Aufrufer.
- **Ungeprüft (nur simulierter Google-Server getestet; der Test ist mit der Pad-App entfernt):** echte Antwort, der WAV-Wert von `response_format` (die Doku zeigt nur `{"type": "audio"}`; die App sendet zusätzlich `mime_type: audio/wav` und der Aufrufer wiederholt bei Fehler ohne WAV), Dauer der Anfrage, Eignung für Einzelklänge.

## 22 Modellverwaltung (Ollama): `HeinzProviders.pull` und `.remove` (01.12.2026, Strang AIUIheinz-Modelle)
- `pull(id, name, { signal, onProgress })`: `POST /api/pull` mit `{ model, stream: true }`, Zeilenstrom; `onProgress({ status, total, completed })` je Zeile; erfüllt sich bei Status `success`. Nur Ollama (sonst Fehler `modell`). **Braucht „Online erlauben“**, weil Ollama das Modell aus dem Internet holt: ohne den Haken Fehler `aus`, keine Anfrage. Fehlerzeile im Strom `{ error }` → `ENGINE`/`dienst`; Ende ohne `success` → `dienst`.
- `remove(id, name)`: `DELETE /api/delete` mit `{ model }`; Fehler wie bei `chat` (`modell` bei 404). Beide Funktionen setzen `e.kind` wie in Abschnitt 20.
- Seite: Hub → Modelle, Kachel „Verwalten (Ollama)“ (nur bei Engine Ollama): Eingabe und „Laden“ mit Fortschritt, „Löschen“ mit Zweitipp-Bestätigung. `server.py` ist nicht beteiligt. **Annahme, am Gerät zu prüfen:** Ollama lässt `POST /api/pull` und `DELETE /api/delete` vom Ursprung `localhost:3000` zu (wie `/api/tags` und `/api/chat`).

Gemessen am Gerät (01.12.2026, 14:40): `POST /api/pull` von `localhost:3000` an Ollama funktioniert (CORS erlaubt), Fortschritt „Loading smollm2:135m: 36 %“. Löschen (`DELETE`) noch nicht am Gerät geprüft. Der scharfgestellte Löschknopf fällt nach 4 s von selbst zurück (nach einem Zufallstipp).

Gemessen am Gerät (01.12.2026, 14:44): Laden von `smollm2:135m` über die Modellseite (Modell erscheint in der Liste) und Löschen (`DELETE /api/delete`, Zweitipp) funktionieren; Ollama lässt beide Aufrufe von `localhost:3000` zu. Die Annahme in Abschnitt 22 ist damit bestätigt.

## 23 LiteRT-LM: Sampler und Token-Grenze in der Anfrage (03.12.2026, Strang AIUIheinz-Modelle, Phase 1 Stufe 1, Freigabe des Entwicklers 23:56; Version 5 von `lib/capabilities.json`)
Hintergrund und Belege: Abschnitt 2.2 („KORREKTUR und Auflösung“, Quellcode von `litert-lm` 0.20.1 gelesen, am Gerät bestätigt). `serve` baut aus `temperature`, `top_p`, `top_k`, `seed` eine Sampler-Einstellung und ergänzt fehlende Felder mit `top_k` 1 (greedy); als Token-Grenze liest er nur `max_completion_tokens`.
- **Anbieter-Schicht (`lib/providers.js`, `chatOpenAI`):** Der Eintrag `litert` trägt `tokenField: 'max_completion_tokens'` und `topK: true`. Damit sendet LiteRT-LM die Token-Grenze als `max_completion_tokens`; `top_k` geht mit, sobald Temperatur, Top-P oder Seed gesendet werden (gewählter Wert aus `options.top_k`, sonst der Standard `P.DEFAULT_CHAT_TONE.top_k` = 40); `options.seed` wird als `seed` gesendet. Ohne Sampler-Werte (alle Regler gesperrt) geht nichts davon in die Anfrage: dann gilt der Standard des Modells. Alle anderen OpenAI-Wege (OpenRouter, Groq, Mistral, Custom) bleiben unverändert (`max_tokens`, kein `top_k`, kein `seed`).
- **Fähigkeiten (`lib/capabilities.json`, Engine `litert`):** `temperature`, `top_p`, `top_k`, `seed` und `max_tokens` stehen auf `on` (`via` nennt das Feld, `status` `gemessen` für Temperatur, Top-K, Seed und Token-Grenze, `belegt` für Top-P: Quellcode, am Gerät nicht gesondert gemessen). `stop` bleibt `unknown`. Die Reglerschlüssel `config` sind für diese Felder entfernt, weil die Konfigurationsdatei für `serve` kein Sampling setzt.
- **Dashboard:** keine Änderung nötig: `buildOptions` schickt `top_k` schon mit, wenn die Zelle nicht gesperrt ist; die Anbieter-Schicht reichte es bisher nur nicht weiter.
- **Tests:** `tests/test_anbieter.py` (fünf Tests: Standard-`top_k` mit Temperatur und `max_completion_tokens`, gewählter `top_k` und Seed, keine Sampler-Felder ohne Regler, andere Wege unverändert, Fähigkeitszellen).
- **Nicht am Gerät bestätigt (Stand der Eintragung):** das Dashboard und der Chat mit LiteRT-LM nach diesem Eingriff (Handytest siehe `HANDYTEST.md`).
- **Gleiche Beobachtung bei anderen Nutzern (Hinweis des Entwicklers 04.12.2026, 00:05, Inhalt der Seiten nicht geprüft):** https://github.com/DenisovAV/flutter_edge_ai/issues/572 und https://github.com/google-ai-edge/LiteRT-LM/issues/4781; der Entwickler hat die Ursache (`top_k` fehlt, Standard 1) dort genauer beschrieben.

## 24 WaveSpeed als Chat-Engine (21.12.2026, Strang AIUIheinz-Modelle)
- Quelle (Anbieterseiten, gelesen 21.12.2026): WaveSpeed bietet neben den Medienmodellen (`api.wavespeed.ai/api/v3`, je Modell eigenes Schema) eine OpenAI-kompatible Sprachmodell-Schnittstelle. Basis `https://llm.wavespeed.ai/v1`, Chat `/v1/chat/completions`, Schlüssel = der WaveSpeed-Schlüssel, Modell-IDs mit Anbieterpräfix (zum Beispiel `anthropic/claude-opus-4.7`), laut Anbieter 290+ Modelle, Abrechnung pro Token.
- In der App: Eintrag `wavespeed-llm` („WaveSpeed (Chat)“, Format `openai`) in `lib/providers.js`. Der Schlüssel liegt **einmal** unter `wavespeed` (Bild und Chat teilen ihn: `keyId()` in `getKey`/`setKey`). Fähigkeiten: allgemeine OpenAI-Zelle (`engineFor` fällt auf `openai` zurück), kein eigener Eintrag in `capabilities.json`; Parameter je Modell nicht gelesen.
- **Weiterleitung (21.12.2026, Freigabe des Entwicklers 14:00):** Am Handy schlug der direkte Aufruf mit „Failed to fetch“ fehl (CORS oder Netz; vermutlich CORS). Darum ruft die Seite `/relay/wavespeed-llm/...` am eigenen Server auf (`server.py`, `_relay`), der an genau einen festen Host weiterreicht (`RELAY_UP`: `llm.wavespeed.ai/v1`, außerdem vorgemerkt `api.wavespeed.ai/api/v3` als `wavespeed-api`). Schutz: nur GET und POST, Pfad nur `[A-Za-z0-9_./:~-]` (kein `%`, kein `..`), Kopfzeilen `X-Heinz: 1` und `X-Heinz-Online: 1` (die Seite setzt sie nur nach der Sperre „Online erlauben“), gleicher Ursprung, nur das Gerät selbst; der Schlüssel läuft nur durch (`Authorization`), wird weder gespeichert noch protokolliert. `sw.js` lässt `/relay/` aus dem Cache heraus (sonst läge die Modellliste samt Abruf im Offline-Cache). Test-Haken: Umgebungsvariable `HEINZ_RELAY_TEST_UP` (nur Tests).
- **Am Handy bestätigt 21.12.2026, 14:16:** `GET /v1/models` über die Weiterleitung liefert die Liste (144 Einträge in der Modellauswahl), Chat mit `anthropic/claude-opus-4.7` ausgewählt. Die Anbieterdoku nennt `/v1/models` nicht; es geht trotzdem. Direkt aus dem Browser ging es nicht (Failed to fetch). **Nicht geprüft:** Preise je Modell (die App zeigt Chatpreise nicht). Prüfung am Handy, Hinweis in `docs/HANDYTEST.md`.

## 25 WaveSpeed Bild: freie Modelle, LoRA-Zeilen, Zusatzparameter (21.12.2026, Strang AIUIheinz-Modelle, Freigabe des Entwicklers 14:21)
- **Adapter (`lib/providers.js`):** `req.model` ist `moss`, `flux` oder ein Pfad `anbieter/name[/variante]` (`P.wavespeedPath`, nur `[A-Za-z0-9_.-]` und `/`, kein `..`). `moss` und `flux` behalten ihre festen Felder; bei jedem anderen Modell geht nur `prompt`, `aspect_ratio` (wenn gewählt), `loras`, `seed` und `extra` hinaus (Schema des Modells ist der App nicht bekannt; Auflösung und `output_format` nur für `moss`/`flux`). **`req.extra`**: JSON-Objekt (Text oder Objekt), wird zuletzt eingemischt und gewinnt gegen die Werte der App, außer `prompt`; kein gültiges Objekt gibt `BAD_REQUEST` mit `kind: format`, vor dem Senden. Ein unbekanntes Modell hat „Preis unbekannt“ (oder den eigenen Preis des Entwicklers).
- **LoRA:** bis zu 3 Zeilen (Link, Stärke 0 bis 4; leere Stärke = 1). `P.cleanLoraUrl` entfernt `token`, `api_key`, `key`, `auth` und ähnliche Werte aus dem Link beim Speichern **und** vor dem Senden (Auftrag Bild-LoRA Beschluss 6). Nur WaveSpeed bekommt die Felder; andere Anbieter melden weiter `LORA_UNSUPPORTED`.
- **Modellliste:** `P.wavespeedModelList()` holt `GET /models` von `api.wavespeed.ai/api/v3` **über die Weiterleitung** `/relay/wavespeed-api/` (siehe 24) und behält nur Bildmodelle (Feld `type`, sonst nach dem Namen; Video, Audio, 3D fallen weg). **Die Form der Antwort ist nicht gelesen** (Dokumentation nennt `data` mit `api_schemas`); der Leser ist tolerant, zeigt „Liste nicht lesbar (Felder: …)“, wenn nichts passt, und die feste Liste bleibt. Prüfung am Handy (HANDYTEST WS2).
- **Bild-Blatt (`lib/shared/erzeugen.js`):** nur bei WaveSpeed und nur im Dashboard: Modellliste plus freie Modell-ID, drei LoRA-Zeilen, Feld „Zusatzparameter (JSON)“. Der Stand (`loras`, `extra`) liegt in `heinz_gen`, in Konfigurationen und in der Zuordnung des Chats (`stand()`/`setze()`), der Chat selbst zeigt die Felder nicht, sendet sie aber mit.
- **Inhaltsregeln:** WaveSpeed filtert Nacktheit und Pornografie selbst. Die App baut keinen Weg darum und legt keinen Schalter, keine Voreinstellung und keinen Hinweis dafür an (Auftrag Bild-LoRA Beschluss 4, bekräftigt 21.12.2026). **Klarstellung 21.12.2026 (Entwickler):** gilt für App-Logik, Voreinstellungen und Schalter; die Lernseite „Werte erklärt“ (Modellkompass) beschreibt `enable_safety_checker` sachlich nach dem Schema des Anbieters, die App setzt es nie.

## 26 Request-JSON / Custom Overrides (21.12.2026, Strang AIUIheinz-Dashboard, Auftrag des Entwicklers 14:38)
- **Zweck:** Der Entwickler sieht die vollständige Anfrage (Adresse, alle Parameter und Werte) und kann jeden Wert ändern oder Schlüssel ergänzen. Es gibt **keine Liste erlaubter Schlüssel und keinen Filter** (auch `prompt`, `messages` oder `model` lassen sich ersetzen). Der Merge geht tief (`deepMerge`): Objekte werden Schlüssel für Schlüssel zusammengeführt (`{"options": {"seed": 1}}` ändert nur den Seed), Zahlen, Text, Listen und `null` ersetzen. Eine Liste lässt sich nicht teilweise ändern.
- **`lib/providers.js`:** `P.parseExtra(text|objekt)` → `{ ok, empty, value, error }` (die eine Stelle, die liest). Jede Engine baut ihren Body in einer eigenen Funktion, die der Aufruf und die Vorschau gemeinsam nutzen: `ollamaBody`, `openaiBody`, `geminiBody` (Chat), `wsBody`, `googleImageBody`, `routerImageBody`, `genericImageBody` (Bild). `req.extra` (Rohtext oder Objekt) wird zuletzt eingemischt (`mergeExtra`); ungültiger Text wirft `BAD_REQUEST` (`kind: 'format'`), es wird nichts gesendet. Vorschau ohne Schlüssel und ohne Netz: `P.previewChat(id, req)` und `P.previewGenerate(id, req)` → `{ url, body }` (Verlauf und Bildauftrag sind Platzhalter, ein Systemprompt bleibt sichtbar). `cleanConfig` behält `requestJson` (Text) und `bildErzeugen.extra` (alle Engines) unverändert.
- **Sektion (`lib/shared/requestjson.js`, `baueRequestJson`):** einklappbar, Live-Vorschau (nur lesen), editierbares Feld mit Prüfung und Hinweis, „Vorschau übernehmen“ (kopiert jeden Parameter ins Feld; Verlauf und Auftrag bleiben draußen, bereits Eigenes gewinnt) und „Zurücksetzen“. Texte EN und DE im Baustein.
- **Text (Dashboard, Fenster „Modell & Person“, Reiter PROMPT, unter der Systemprompt-Box):** `lib/dashboard/requestjson.js`, Zustand `settings.reqJson` (Rohtext, leer = keins). `jsonChanged()` (`params.js`) = Text nicht leer, auch ungültig; zählt in `isChanged()`: LED am Reiter PROMPT und LED-Balken am Personenknopf wie bei geändertem Prompt oder Ton. Wechsel von Person oder Modell, Tippen auf die aktive Person und App-Start leeren es (es gehört zu Engine und Modell); `lastStand[..].json` und „Letzten Stand laden“ bringen es zurück; „Reset“ im Reiter PROMPT leert Prompt und JSON. Entwurf (`entwurf.js`) und Konfiguration (`requestJson`) nehmen es mit; Laden einer Konfiguration setzt es (fehlt das Feld: leer). Gesendet wird es von `send.js` und der Testreihe (`series.js`); Vorladen (`preload.js`), Wissensabfrage und Zusammenfassungen schicken es nicht.
- **Bild (Dashboard, Seite „Bilder“, unter Seitenverhältnis / Anzahl / Auflösung):** dieselbe Sektion in `lib/shared/erzeugen.js` für **alle** Bildengines (nicht im `nurLesen`-Modus des Chats); der Wert ist `wahl.extra` (derselbe Schlüssel wie das frühere WaveSpeed-Feld „Zusatzparameter“, das entfällt) und steht in `stand()` / `setze()` jeder Konfiguration (`bildErzeugen.extra`). Ungültiger Text sperrt „Bild erzeugen“ mit Meldung.
- **Heinz Chat (21.12.2026, Freigabe des Entwicklers 15:09):** `P.chatExtra(provider, model)` gibt `requestJson` der zugewiesenen Konfiguration zurück, nur wenn Engine und Modell des Chats zu ihr passen. `lib/chat/send.js` übergibt es als `extra` an den Hauptaufruf und an die Wissensabfrage. Companions nutzen keine zugewiesene Konfiguration (eigene Modellwahl), dort gibt es kein `requestJson`.
- **Offen:** Das Vorladen kennt das JSON nicht (eine Änderung von `options.num_ctx` lädt das Modell erst beim ersten Senden neu).

## 27 Konfigurationen als Modelleintrag in Szenenwerkstatt und Companion (21.12.2026, Strang AIUIheinz-Dashboard, Auftrag des Entwicklers 16:23)
- **Zweck:** Eine im Heinz Dashboard gespeicherte Konfiguration (Engine, Modell, Request-JSON, Prompt) lässt sich dort als Modell wählen, wo sonst ein Modellname steht. Gespeichert wird der Wert `config:<id>` im Modellfeld des Werkzeugs (Szenenwerkstatt: `einstellungen.modell` und Figurenmodelle; Companion: `c.modell`, Standardblock).
- **`lib/providers.js`:** `P.configRef(wert)` (Konfiguration oder `null`), `P.isConfigRef(wert)`, `P.configLabel(c)` → `{name, hint}`, `P.configReady(c)` (lokale Engine, oder „Online erlauben“ an und Schlüssel vorhanden), `P.configChat(c, messages, {onDelta, signal, temperature, maxTokens, zdr})` → `{text, anbieter:''}`.
- **Was gilt:** Engine, Modell und `requestJson` der Konfiguration (tiefer Merge, gewinnt gegen Temperatur des Werkzeugs). Der Prompt der Konfiguration wird dem Systemprompt der Figur vorangestellt, aber nur wenn er vom Basisprompt der Person abweicht; die Rolle des Werkzeugs bleibt. Der Ton der Konfiguration wird nicht angewendet.
- **ZDR (Datenschutzschalter der Werkzeuge):** lokale Engine ohne Pflicht; OpenRouter bekommt `provider.zdr`; jede andere Online-Engine wirft `ZDR_UNAVAILABLE` (Werkzeug meldet Art `zdr`, es wird nichts gesendet). Companion-Anbieterwahl und `reasoning` gelten für Konfigurationen nicht.
- **Auswahl:** Szenenwerkstatt: Reiter „Config“ im Modellblatt; Companion: Gruppe im Auswahlfeld `#cp-modell` und Reiter im Modellblatt der Verwaltung (`mblatt.js` bekam `anzeige(v, m)`). Gelöschte Konfiguration: Anzeige „Konfiguration gelöscht“, Senden scheitert mit Art `modell`.
- **Einzige Sendestelle je Werkzeug:** `senden()` in `tools/szenenwerkstatt/mod/senden.js` und `tools/companion/mod/senden.js` verzweigt bei `config:` in `sendenKonfig`. Bildmodelle sind nicht betroffen.

## 28 Vorlagenbild für Bildmodelle (22.12.2026, Strang AIUIheinz-Dashboard, Auftrag des Entwicklers 12:28 bis 12:34)
- **Zweck:** Ein Bild plus Anweisung ändert das Bild oder dient als Grundlage. `req.images: [{ mime, data }]` an `P.generate` (Dashboard, Bildstudio „Bearbeiten“, Heinz Chat; alle über dieselbe Stelle).
- **Wege:** Google (nativ): `inlineData` vor dem Text (wie bisher). OpenRouter: `POST /images` mit `input_references: [{ type: 'image_url', image_url: { url: 'data:…' } }]` (Doku openrouter.ai, gelesen 22.12.2026; für Nano Banana bis 3 Bilder). WaveSpeed: nur Edit-Modelle (freier Pfad, z. B. `google/nano-banana-2.1/edit`), Feld `images` mit **URLs**; das Bild wird zuerst per `POST /relay/wavespeed-api/media/upload/binary` (multipart, Feld `file`) hochgeladen, Antwort tolerant gelesen (`data.download_url | url | file_url`). `moss`/`flux` sind reine Text-zu-Bild-Modelle: `EDIT_UNSUPPORTED`. Andere Engines: `EDIT_UNSUPPORTED`.
- **`P.editSupport(id, model)`** → `'yes' | 'no' | 'unknown'` (synchron): Anzeige im Panel. **`P.wavespeedEditModels()`**: bekannte Nano-Banana-Pfade für das Bildstudio.
- **Meldung statt stiller Sperre:** `lib/shared/vorlage.js` `vorlageFehler(e, spr, hatBild)` liefert den Text (EN/DE), der sagt: anderes Bildmodell oder anderen Vermittler wählen oder das Bild entfernen. Gilt für `EDIT_UNSUPPORTED`, HTTP 400/404/415/422 und `UPLOAD` mit angehängtem Bild. Jeder Vermittler und jedes Bildmodell bleibt zum Erzeugen wählbar.
- **Datenschutz:** WaveSpeed behält hochgeladene Bilder (keine Null-Speicherung); die Rückfrage „Foto verlässt das Gerät“ gilt jetzt auch für reine Bildanbieter (`lib/shared/bild.js` `fragen`), das Bildstudio nennt es im Hinweis.
- **Offen (am Handy prüfen):** Antwortform des Uploads, ob der Upload über das Relay mit echtem Schlüssel klappt, Anzahl erlaubter Bilder je Modell.

## 26 Gemeinsame Modellquelle `lib/shared/modellquelle.js` (23.12.2026, Strang AIUIheinz-Modelle, Freigabe des Entwicklers 11:42)
Reine Funktionen für die Seiten „Modelle“ und (folgend) „Modellkompass“; kein DOM, Netz nur über `HeinzProviders`.
- `orFelder(record, id)`: Roh-Angaben aus einem OpenRouter-Listeneintrag (Preis je Mio. Token, Kontext, Ein-/Ausgabearten, Denken, gratis, Ablauf).
- `rohText(PV, p, id)`: Roh-Angaben eines Textmodells (OpenRouter-Eintrag, Google-Metadaten).
- `loraInfo(p, id)` → `{ wert: 'ja'|'wahrscheinlich'|'unbekannt'|'nein', quelle: 'endpoint'|'name'|'none'|null }`. Nur die festen Modelle eines Bildanbieters mit `lora:true` sind „ja“.
- `rohBild(p, id)`: Roh-Angaben für `anreichern()` des Modellkompass (`art:'bild'`, `lora`).
- `bildModelle(PV, p, online)` → `{ ids, quelle: 'fest'|'live'|'fehler'|'unlesbar', anzahl, gesamt, fehler, felder }`: feste Liste, mit Schlüssel und „Online erlauben“ plus `P.wavespeedModelList()`.
Die Seite Modelle liest zusätzlich `tools/modellkompass/daten.json` (Erklärtexte, Anbieterangaben, Request-Felder) nur lesend.

## 27 Eigene Angaben zu Modellen `lib/shared/modellnotizen.js` (23.12.2026, Strang AIUIheinz-Modelle)
Gemeinsamer Speicher von „Modelle“ und „Modellkompass“, nur auf dem Gerät. Schlüssel `heinz_modell_meine`: `{ "engine|modell": { gemerkt, note (1–5, 0 = keine), text, meas: [{ text, date }] } }`. API: `modellKey(v, id)`, `alleMeine()`, `meine(v, id)`, `setzeMeine(v, id, patch)` (mischt, übrige Felder bleiben). Beim ersten Aufruf werden `heinz_modellkompass_meine` und `heinz_model_notes` einmal übernommen (Flag `heinz_modell_meine_uebernommen`); die alten Schlüssel werden nie geändert oder gelöscht.

## 29 Anreicherung aus Fremdquellen `lib/shared/anreicherung.js` und `GET /api/anreicherung` (23.12.2026, Strang AIUIheinz-Modelle, Freigabe des Entwicklers 18:4x)
- **Endpunkt:** `GET /api/anreicherung` liefert `data/model_enrichment.json` nur lesend (ohne `_roh`); fehlt die Datei: `{version:1, modelle:{}, aliase:{}}`. `data/` ist über `BLOCKED_STATIC` nicht direkt abrufbar. Geschrieben wird die Datei nur von `scripts/sync_benchmarks.py` (von Hand).
- **Schema:** `modelle[slug] = {namen, or:{preis,ctx,modalitaet,…}, zensur:{wert: offen|moderat|streng, quelle, w10}, eignung:{zweck:{score 0–100, quelle, rang?}}}`.
- **Modul:** `slug(id)`, `basis`, `leer`, `finde(enr, id)` (genauer Slug → Aliastabelle → ohne Größe), `eignung(x, zweck)`, `zensur(x)`, `ladeAnreicherung()` (Rückfall auf localStorage `heinz_anreicherung_stand`, ohne Datei leeres Gerüst, nie ein Fehler). Zweck-IDs: `rollenspiel, kreativ, alltag, code, denken, uebersetzen, lesen_lang, bild_erzeugen`.
- **Regeln:** Es geht nichts nach außen; eigene Bewertung schlägt immer jede Fremdquelle. Kein Schalter und keine Sonderfelder zum Umgehen von Anbieterfiltern.

## 30 Lesende Schnittstelle für „Modell übernehmen“: `HeinzProviders.takeoverTargets` (23.12.2026, Strang AIUIheinz-Modelle, Freigabe des Entwicklers 19:56)
- `P.takeoverTargets(provider, model)` schreibt nichts und liefert `{ usable, default, assigned, configs }`: `usable` = die Engine kann chatten (reiner Bildanbieter: nein); `default` = Standardmodell des Chats `{provider, model, same}`; `assigned` = die dem Chat zugewiesene Konfiguration `{id, name, provider, model, person, same}` oder `null`; `configs` = alle gespeicherten Konfigurationen im selben Format (`same` = nutzt dieses Modell bereits).
- Der Schreib-Knopf („Für Figur / Chat übernehmen“, „Als Standard setzen“) gehört dem Chat-/Dashboard-Strang. Er nutzt die vorhandenen Schreibwege `P.setChatDefaultModel(provider, model)`, `P.saveConfig(c)` und `P.setChatConfig(id)`; die Seite „Modelle“ baut dafür nichts.

## 31 Sprache: Sprachausgabe mit eigenen Stimmen (25.12.2026, Strang AIUIheinz-Sprache, Schritt 0; nur Doku gelesen, keine Anfrage an einen Dienst, nichts am Gerät)

### 31.1 OpenRouter `POST /api/v1/audio/speech` (Weg B)
Quelle: openrouter.ai/docs/guides/overview/multimodal/tts, `GET /api/v1/audio/speech/models` (abgerufen 25.12.2026).
- Antwort: rohe Audiodaten; `response_format` mp3, pcm (Standard), wav, opus, flac, je Anbieter eingeschränkt. Streaming: `stream_format: "sse"`, nur manche Modelle. Asynchrone Aufträge lehnen ZDR ab.
- Klonen: 1 bis 3 `input_references`, höchstens 15 MiB je Referenz. Fähigkeit: `supports_voice_cloning`, `supports_multiple_audio_references` an der Endpunkt-Schnittstelle (im Katalog unter `audio/speech/models` stehen diese Felder nicht; dort Grenzen für `references`).
- Referenzen laut Katalog: `fish-audio/s2.1-pro` und `s2-pro` genau 1; `bytedance-seed/seed-audio-1-0` 1 bis 3. `heygen/heygen-voice-1`: widersprüchlich (Modellseite: Klone nur mit eigenem HeyGen-Schlüssel), am Gerät prüfen. `mistralai/voxtral-mini-tts-3-0`: im Katalog keine Referenzen.
- Preis: Fish s2.1-pro 15 USD je 1 Mio. UTF-8-Bytes (500 Zeichen rund 0,75 US-Cent), `fish-audio/s2.1-pro-free:free` kostenlos ohne Zusage zur Verfügbarkeit; HeyGen 15 USD je 1 Mio. Zeichen; Seed Audio 1.0 je erzeugter Audiosekunde (Katalog 0,0025 USD).
- ZDR: `provider.zdr: true` leitet laut Doku nur an ZDR-Endpunkte. **Ob ein Klonmodell dann übrig bleibt, ist offen** (in den gelesenen Teilen der ZDR-Liste kein Fish-, HeyGen- oder Seed-Endpunkt; Liste nicht vollständig gelesen). Prüfung mit Schlüssel: dieselbe Anfrage mit `zdr: true`.

### 31.2 Google Gemini Stimmreplikation (Weg A)
Quellen: ai.google.dev/gemini-api/docs/voice-replication; Forum discuss.ai.google.dev/t/196380; Presseberichte zur Ankündigung vom 23.09.2026.
- Referenz 10 bis 30 s plus Einwilligungsaufnahme (deutscher Satz vorhanden), 24 kHz mono 16 Bit WAV. `voicekey_` 7 Tage, gespeicherte `voice_` 1 Jahr ab letzter Nutzung.
- Erneuern mit denselben Clips: nicht ausdrücklich beantwortet; jeder `voices.create` prüft beide Aufnahmen neu.
- **Gebiete:** Laut Ankündigung (Drittquellen) ist die Replikation **in AI Studio** im EWR, in UK und der Schweiz nicht verfügbar. Für die API steht auf der Doku-Seite keine Einschränkung; verbindlich nicht geklärt.
- Preis Ausgabe je 1 Mio. Audio-Token: Flash 9 USD, Flash-Lite 6 USD bis 31.12.2026, danach 18 und 12 USD (Drittquellen).

### 31.3 CORS
Nicht prüfbar aus dem Container. Probe ohne Schlüssel in Termux: `curl -si -X OPTIONS` auf den Endpunkt mit `Origin: http://localhost:3000`; erwartet wird `access-control-allow-origin`. Fehlt er: Durchreicher in `server.py` (`/relay/`, erst fragen).

### 31.4 Offen (braucht Schlüssel und Ohr)
Deutsch-Qualität je Modell, ZDR mit Klonmodell, Datennutzung der Referenzaufnahme bei Fish, HeyGen und ByteDance, Google-Replikation aus Deutschland.

### 31.5 CORS OpenRouter (Probe des Entwicklers in Termux, 25.12.2026 23:14)
`OPTIONS /api/v1/audio/speech` mit `Origin: http://localhost:3000`: HTTP 204, `access-control-allow-origin: *`, `Authorization` erlaubt. Kein Durchreicher in `server.py` nötig (die eigentliche Anfrage aus dem Browser ist noch nicht geprüft).

### 31.6 Entscheidungen des Entwicklers (25.12.2026, 23:14)
Google (Weg A) zurückgestellt, nur OpenRouter. Ablage `heinz_stimmen` ohne Sicherung, Seite „Stimmen“, einstellbare Tagesgrenze mit Start 20.000 Zeichen (kommt mit Schritt 3). Hub-Eintrag „Stimmen“ freigegeben.

### 31.8 Verbraucher (26.12.2026)
`HeinzProviders.speak` (lange Texte in Abschnitten) und `.prepareSpeech(voiceId|null, text, opts)`; angeschlossen: Vorlese-Knopf in Heinz Chat und Heinz Dashboard, Vorlesen in docHeinz. Nur simuliert getestet.

### 31.7 Adapter OpenRouter (26.12.2026, `lib/shared/tts.js`; nur simuliert, nie mit Schlüssel)
`GET /api/v1/models/{id}/endpoints` → `data.endpoints[].supports_voice_cloning` (gesperrt nur bei klarem Nein). Anfrage: `{ model, input, response_format, input_references: [{type:'input_audio', input_audio:{data:'data:audio/wav;base64,…'}}, {type:'text', text}], provider?: {zdr:true} }`, ohne `voice`. `response_format` mp3, HeyGen pcm (Abtastrate für HeyGen nicht belegt: 24 kHz angenommen, `rate=` im Content-Type hätte Vorrang). Modelle mit Klonen laut Katalog vom 25./26.12.: Fish s1, s2-pro, s2.1-pro(-free), s3-pro, drama-3; HeyGen voice-1(-turbo); Seed Audio 1.0/1.5; Qwen audio-3.1-tts-next. In der App: s2.1-pro, s2.1-pro-free, s3-pro, heygen-voice-1, seed-audio-1-0. Preis für s3-pro und die übrigen aus der Modellliste; offen, ob die App-Liste später live aus dem Katalog kommen soll.
