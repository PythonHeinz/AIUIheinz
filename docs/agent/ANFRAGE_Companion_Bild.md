# ANFRAGE vom Strang AIUIheinz-Companion an Root, Strang Bild und Strang Modelle: LoRA über einen Bildanbieter

Angelegt 16.12.2026. **Kein Auftrag**, sondern ein Änderungswunsch am Fundament und an fremden Modulen; Root entscheidet mit dem Entwickler, wer was baut. Der Strang Companion baut daran nichts, bevor Root zugestimmt hat. Inhalt und Bildmotiv eines eigenen LoRA gehören **nicht** ins Repo; hier steht nur die Technik.

## 1 Wunsch des Entwicklers (16.12.2026)
- Der Entwickler trainiert ein **eigenes LoRA** (Basis FLUX.1 [dev]) und will es im **Hauptchat**, im **Bildstudio** und im **Companion-Chat** nutzen: Bild erzeugen mit LoRA, wenn ein passender Anbieter und ein LoRA hinterlegt sind.
- Die Einstellung je Figur liegt im **Admin-Board der Companions** (fertig, siehe 4). Anbieter, Schlüssel und LoRA-Liste werden **zentral** eingerichtet.

## 2 Befund (Recherche 16.12.2026, Herstellerangaben)
- **fal.ai:** Endpunkt `fal-ai/flux-lora` (FLUX.1 [dev]) nimmt je Anfrage eine Liste `loras: [{ path: <URL der .safetensors>, scale }]`. Für FLUX.2 gibt es eigene Endpunkte, dafür trainierte LoRAs; ein FLUX.1-LoRA passt dort meines Wissens nicht.
- **Replicate:** `black-forest-labs/flux-dev-lora` mit `lora_weights` (URL, Hugging Face, Replicate-Modell) und `lora_scale`.
- **OpenRouter:** Bild-API mit Modellen von Black Forest Labs u. a.; in der Dokumentation keine Möglichkeit gefunden, ein eigenes LoRA zu übergeben.
- Folge: Für LoRA braucht es einen **weiteren Anbieter-Adapter** (fal.ai oder Replicate) hinter `image.make`, wie in `AUFTRAG_Bild.md` Beschluss 1 vorgesehen („je Anbieter ein Adapter“).

## 3 Vorschlag (Strang Bild / Modelle entscheiden)
1. **Adapter** fal.ai (`flux-lora`) und/oder Replicate in `lib/providers.js`, mit Schlüssel in `heinz_keys`, Mauer „Online erlauben“, Kostenhinweis vor und nach dem Aufruf (Beschluss 3 in `AUFTRAG_Bild.md`).
2. **Gemeinsame LoRA-Liste** (Name, Anbieter, Adresse der Datei, Standardstärke, Auslösewort), zentral gepflegt (Vorschlag: Bildstudio oder Set up). Hauptchat, Studio und Companion wählen daraus **nach Name**.
3. **Aufruf:** z. B. `HeinzProviders.image({ prompt, lora: { name | url, scale }, size })` -> Bild; Fehlerarten wie bei `chat`.
4. **Datenschutz:** Bei fal.ai und Replicate gilt die Zero-Data-Retention-Einstellung von OpenRouter nicht. Vor Einbau die Datenschutz- und Speicherregeln des Anbieters prüfen (Prompt, Bild, hochgeladene LoRA-Datei). Die Datei muss unter einer Adresse erreichbar sein, also einmal hochgeladen werden.
5. Auch ein zweites LoRA oder ein Referenzbild für ein festes Gesicht wäre nützlich; das LoRA selbst hält keine Person über mehrere Bilder gleich.

## 4 Was der Strang Companion schon hat (16.12.2026)
- Admin-Board, Reiter **Bilder** je Figur (`c.bild`): Bilder erlaubt, LoRA (Name aus der gemeinsamen Liste), Stärke, Auslösewort, festes Aussehen. Nur auf dem Gerät, nicht in „Anweisung kopieren“, wohl in der Figur-Sicherung.
- `tools/companion/mod/bildplan.js`: `anfrage(c, szene)` -> `{ prompt, lora: { name, staerke } }` oder `null`. Auslösewort, Aussehen und Szene in dieser Reihenfolge.
- Nicht gebaut: der Knopf „Bild erzeugen“ im Chat und das Senden. Das folgt, sobald es die Bildfunktion mit LoRA gibt.
- **Stand 16.12.2026:** Der Knopf „Bild erzeugen“ im Chat ist gebaut, ohne LoRA über `P.generate` (OpenRouter). Die LoRA-Anfrage oben bleibt offen und ist nicht mehr dringend; das Training des Entwicklers ist gestoppt.
