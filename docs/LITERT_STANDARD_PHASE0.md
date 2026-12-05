# LiteRT-LM als Standard-Engine: Phase 0 (Zwischenstand)

Strang AIUIheinz-Modelle, Auftrag `agent/AUFTRAG_Modelle_LiteRT.md`. Messwerte stammen vom Entwickler am Pixel 9 Pro (Termux); Einzelheiten und Wortlaut in `SCHNITTSTELLEN.md` 2.2. Nichts hier ist mehr als die dort belegte Messung.

## 1 Sampler (Temperatur, Seed, Top-K) bei `litert-lm serve`

**Aufgelöst (03.12.2026, 22:36):** Die Regler wirken. Der Server ergänzt fehlende Sampler-Felder mit `top_k` 1 (greedy); wer `temperature` oder `seed` ohne `top_k` schickt, bekommt immer denselben Text. Mit `top_k` 40 variierten die Texte bei Temperatur 1,5, derselbe Seed gab denselben Text, Temperatur 0 den bekannten Greedy-Text. `max_tokens` wird nicht gelesen, nur `max_completion_tokens` (60 gesendet, 60 erhalten). Die Konfigurationsdatei gilt für `run`, nicht für das Sampling von `serve`. Belege und Quellen: `SCHNITTSTELLEN.md` 2.2 („KORREKTUR und Auflösung“). Die ersten Messungen und die Vermutung „`serve` reicht die Felder nicht weiter“ waren falsch.

| Frage | Ergebnis |
|---|---|
| Wirken `temperature`, `top_p`, `top_k`, `seed` aus der Anfrage? | Ja, mit `top_k` > 1 in der Anfrage; ohne `top_k` ergänzt der Server 1. |
| Gilt `max_tokens`? | Nein; `max_completion_tokens` gilt. |
| Wirken die Sampler-Werte aus `config.json` bei `serve`? | Nein (nur bei `run`); Engine-Werte (Backend, `max_num_tokens`) werden gelesen, beim Laden der Engine. |
| Gilt der Stand auch für 0.19.1? | Ja, gleicher Code; das Update war für diese Frage nicht nötig. |
| Offen | `stop`, `response_format`, `system`-Rolle, Streaming (Quellcode lesen, danach Gegenprobe). |

## 2 Rückfrage an Google: entfällt

Der Entwurf ist zurückgezogen, es liegt kein Fehler bei Google. Der Entwickler hat im Ticket #2080 unter PythonHeinz bereits einen Kommentar gepostet (Angabe der Version fehlte): dort ist eine kurze Richtigstellung sinnvoll („`serve` ergänzt fehlendes `top_k` mit 1; mit `top_k` in der Anfrage wirken Temperatur und Seed“).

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

**Backend-Vergleich (Entwickler, 22:23 bis 22:29):** Dashboard mit Backend CPU (einfacher Modellname): 12,3 T/s (erster Lauf nach Umstellung, Start 9,9 s, Modell lädt) und **13,0 T/s, Start 1,1 s** (zweiter Lauf, 451 Eingabetoken, Antwort wortgleich mit dem ersten Lauf), gegenüber GPU 13,2 T/s, Start 3,6 s. Die Antwortsprache (Systemprompt „Antworte auf Deutsch.“ hinter englischem Persona-Text) hat `gemma4-e2b` bei einer deutschen Frage zweimal ignoriert („Dude, …“, Englisch); mit „Antwort auf Deutsch“ in der Nutzernachricht kam Deutsch („Digger, …“). Qwen 2.5 3B und Gemma 2 2B halten sich laut Entwickler an die Oberflächensprache (nicht gemessen). Direktmessung am Server mit den Namen `gemma4-e2b`, `,cpu`, `,gpu`: Einzelheiten und Befunde (u. a. die GPU ist nicht schneller; „`max_tokens` wirkt nicht“ ist durch die falsche Feldbezeichnung erklärt, richtig ist `max_completion_tokens`, siehe Abschnitt 1) in `SCHNITTSTELLEN.md` 2.2.

## 5 Zwischenempfehlung und offene Punkte (Stand 03.12.2026, 22:31)

Aus den Messungen dieses Abends (alle Einzelmessungen, Pixel 9 Pro) und dem Praxiseindruck des Entwicklers (er arbeitet seit Wochen mit dem Dashboard; sein Urteil: Gemma über LiteRT-LM „revolutionär“ gegenüber Ollama, deckt sich mit den Zahlen):

- **Spricht für LiteRT-LM als Offline-Basis der Werkzeuge:** rund viermal so hohes Tempo wie Qwen 2.5 3B auf Ollama (13 gegen 3 T/s), kürzerer Start, bessere Antworten im Test (Abschnitt 4), kleiner Speicherbedarf (2,4 GB plus Einbettung 462 MB), Einbettung läuft (768 Werte), Bild lesen bestätigt (30.11.).
- **Spricht dagegen oder braucht eine Lösung:** **Korrektur 22:36:** `temperature`, `top_p`, `top_k`, `seed` und `max_completion_tokens` wirken bei `serve` aus der Anfrage (Bedingung: `top_k` mitsenden, `max_completion_tokens` statt `max_tokens`); `providers.js` muss dafür angepasst werden (Phase 1, Fundament, nur mit Freigabe). Regler müssen bei LiteRT-LM nicht als „wirkt nicht“ gekennzeichnet werden; die Konfigurationsdatei dient nicht dem Sampling. Sprachvorgabe im Systemprompt wird von Gemma 4 E2B weniger beachtet (Maßnahme im Dashboard-Strang: Vorgabe in die Nutzernachricht). Ollama bleibt Labor (Regler, Modellauswahl).
- **Entscheidung beim Entwickler:** Standard-Engine der Werkzeuge (global oder je Werkzeug), Reihenfolge Phase 1. Die vier Fragen stehen in `agent/AUFTRAG_Modelle_LiteRT.md`.
- **Noch nicht erledigt aus Phase 0:** Punkt 2 (weitere Anfragefelder `system`, `stop`, `response_format`, `stream` bei `serve`; `max_tokens` ist geklärt), Punkt 3 (Zeit bis zum ersten Zeichen, Speicher bei zwei Modellen, Wärme, Gemma E4B), Punkt 4 (Modellverfügbarkeit, Quellen prüfen), Punkt 5 als Handyliste (Frag Heinz, Filter, Bild lesen), Punkt 6 (Funktionsumfang: JSON, Bild, Audio, Denken, Funktionsaufruf). Vergleich mit `gemma2:2b` ausgelassen (Entscheidung des Entwickler 22:31, Praxiseindruck reicht).
- **Zu erledigen vom Entwickler:** Rückfrage an Google (entfällt, Abschnitt 2) einstellen, falls er will.

## 6 Modellvergleich Gemma und Qwen am Gerät (Entwickler, Dashboard, 04.12.2026, 00:50 bis 02:30)
Alles am Pixel 9 Pro gemessen (Ausgaben und Screenshots des Entwicklers), Frage „Erkläre in fünf Sätzen, wie ein Kühlschrank funktioniert“, Person Heinz, Ton T 0,2, Top-P 0,4, Top-K 20, **Backend CPU**, jeweils zweiter Lauf (der erste baut den Zwischenspeicher):
| Modell (Datei) | Schreiben | Start | Sprache der Antwort | Inhalt (Eindruck des Entwicklers, kein Maß) |
|---|---|---|---|---|
| Gemma 4 E2B (2,4 GB) | 11 bis 13,8 T/s | 0,4 bis 1,3 s | Englisch | gut |
| Qwen 3.5 2B (2,0 GB) | 6,6 T/s | 4,2 s | Englisch | dünn, ohne Kältemittel und Kreislauf |
| Gemma 4 E4B (3,4 GB) | 4,3 bis 5,3 T/s | 12,6 s | Deutsch | gut; Ventil fehlt, „heiße Flüssigkeit“ missverständlich |
| Qwen 3.5 4B int8 (4,1 GB) | 0,4 T/s | 21,5 s (erster Lauf 65,2 s) | Deutsch | sehr gut, fünf Sätze, Expansionsventil und Evaporator genannt |
- **Qwen 3.5 4B auf GPU:** zweimal Absturz von Termux (Signal-9-Muster). Erster Versuch: Denkpause von etwa 3 Minuten bis zum ersten Token, danach Beendigung von Termux, das System meldete „reagiert nicht“, das Gerät war heiß. Zweiter Versuch (02:18 bis 02:26): Termux beendet, Gerät nicht so heiß, keine Systemmeldungen. Freier Platz vor dem zweiten Versuch 11 GB, danach 6,9 GB: **nicht der Plattenplatz**, vermutlich der Arbeitsspeicher (Schluss, nicht direkt gemessen). Zwischenspeicher von Qwen 4B (CPU und GPU) insgesamt rund 9 GB neben 4,1 GB Modell.
- **Speicher je Modell mit Zwischenspeicher (`du`):** Gemma E2B 4,2 GB, Gemma E4B 5,8 GB, Qwen 2B 3,8 GB, Qwen 4B 13 GB.
- **Sprache:** Beide Familien antworten beim kleineren Modell (2B) auf Englisch, beim größeren (4B) auf Deutsch, obwohl der Systemprompt „Antworte auf Deutsch.“ verlangt. Vier Messpunkte, keine gesicherte Regel; passt zur Beobachtung bei Gemma E2B. Lösungsidee (Anweisung in die Nutzer-Nachricht) gehört zum Dashboard, nicht zu diesem Strang.
- **Folgerungen (Entwickler 04.12.2026, 02:30):** Qwen 3.5 4B ist für dieses Gerät zu groß (auf CPU zu langsam, auf GPU Absturz, dazu rund 13 GB Platzbedarf mit Zwischenspeicher). Es werden höchstens zwei lokale Modelle vorgehalten. Vorläufige Aufteilung: **Gemma 4 E2B** schnell für Workflows, **Gemma 4 E4B** für Chat und Deutsch. Ob E4B der Chat-Anforderung (Wilson, Prüfpersonen) genügt, ist nicht gemessen; es gab nur diese eine Frage.
- **Offen:** `cpu_thread_count` (Schlüssel der Konfigurationsdatei von `litert-lm`, ob `serve` ihn nutzt, ungeprüft); `speculative_decoding` für E4B; Gemma 4 12B nicht versucht (Speicherrechnung laut Auftrag nicht gesichert); die Gerätefrage (mehr RAM, NPU-Dateien für Qualcomm und Tensor G5 existieren, für Tensor G4 nicht gesehen) nur als Marktrecherche, nichts gemessen.


## 7 Chat-Vergleich Gemma 4 E2B gegen E4B (Entwickler, Dashboard, 04.12.2026, 14:26 bis 14:36)
Testblatt `docs/MODELLTEST_E4B.md`, Pixel 9 Pro, Sprache oben rechts DE (Aufgaben 1, 3, 4, 6) und EN (Aufgabe 2). Der Backend-Wert (CPU oder GPU) wurde bei diesem Lauf nicht notiert; die Werte sind daher nicht mit Abschnitt 6 vergleichbar. Aufgabe 5 lief bei E2B mit DE und bei E4B mit EN, ist also nicht vergleichbar.
| | E2B | E4B |
|---|---|---|
| Schreiben | 11,0 bis 14,6 T/s (Mittel ca. 12) | 7,5 bis 8,7 T/s (Mittel ca. 8) |
| Start (warm) | 3,4 bis 4,5 s | 5,1 bis 8,1 s |
| Start (erste Anfrage nach Laden) | 10,7 s | 66,1 s |
| Antwort auf Deutsch bei DE (Aufgaben 1, 3, 4, 6; Aufgabe 1 zweimal) | 3 von 5 (Schraube einmal Englisch, Himmel Englisch) | 5 von 5 |
| Englisch bei EN (Aufgabe 2) | ja, zweimal | ja |
| Zwei Sätze (Aufgabe 6) | ja, aber Englisch | ja |
| JSON (Aufgabe 5) | gültig | gültig (Wert „flour“ wegen EN) |
- **Wilson (Aufgaben 3, 4):** beide antworten auf Deutsch, strukturiert, ähnlich lang. Eindruck des Entwicklers: auch E2B ist deutlich besser als das frühere Gemma 2 2B auf Ollama (dort bei Survival und Wildnis kaum brauchbar; Beobachtung des Entwicklers, nicht gemessen, die alten Antworten liegen dem Strang nicht vor).
- **Folgerung (Entwickler 04.12.2026):** E4B bietet die beste Chat-Erfahrung und wird Standard für den Chat, E2B bleibt für Abläufe (JSON, Klassifizieren). Siehe `docs/agent/ANFRAGE_Standardmodell_E4B.md`.
- **Ollama ausgemistet (Entwickler, 04.12.2026, 18:56):** `qwen2.5:3b` über die Hub-Seite „Modelle“ gelöscht; `ollama list` ist leer, Ollama bleibt als Server installiert. Speicher danach 24 GB frei (109 GB gesamt, 85 GB belegt, 78 %). Auf dem Gerät liegen nur noch LiteRT `gemma4-e4b`, `gemma4-e2b`, `embeddinggemma2`.
- **Folge:** Ohne Ollama-Modell zeigen `DEFAULT_CHAT_MODEL` (`qwen2.5:3b`), `FALLBACK_MODELS` und die Felder in `personas.js` ins Leere; das steht in `docs/agent/ANFRAGE_Standardmodell_E4B.md` und wartet auf Root.

## 8 Multi-Token-Prediction (MTP) für E4B auf der CPU (Recherche Modelle, 05.12.2026; aus den Google-Seiten gelesen, am Gerät nicht geprüft)
- **Quelle:** Google AI Edge, Seite „Gemma 4“ (ai.google.dev/edge/litert-lm/models/gemma-4) und CLI-Seite „Usage“. MTP beschleunigt das Erzeugen ohne Qualitätsverlust. Auf CPUs von Handys wird eine Beschleunigung bis etwa 1,5-fach genannt (GPU bis 2,2-fach).
- **Empfehlung von Google:** MTP für alle Aufgaben auf GPU und **für Gemma4-E4B auf der CPU**. Für E2B auf der CPU nur gezielt (Umschreiben, Zusammenfassen, Code), weil freies Formulieren etwas langsamer werden kann.
- **Schalter in der CLI:** `--enable-speculative-decoding=true` bei `litert-lm run`. Ob `litert-lm serve` denselben Schalter oder den Konfigurationsschlüssel `speculative_decoding` (siehe `docs/SCHNITTSTELLEN.md`) kennt, ist ungeprüft (`litert-lm serve --help`).
- **Bedeutung:** Es beschleunigt nur das Erzeugen (derzeit rund 6 bis 8 Token pro Sekunde bei E4B), **nicht** das Einlesen des Prompts (die 17 Sekunden Start bei langem Personen-Prompt, siehe STAND.md).
- **Quelle E4B:** Repository `litert-community/gemma-4-E4B-it-litert-lm` auf Hugging Face existiert (Apache 2.0, Modellgröße laut Google 3,65 GB). Der Dateiname `gemma-4-E4B-it.litertlm` ist aus dem Muster von E2B abgeleitet und die Dateiliste nicht gelesen.
