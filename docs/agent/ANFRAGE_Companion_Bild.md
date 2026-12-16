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

## 5 Stand 16.12.2026 abends: wieder dringend, LoRA vorhanden und getestet
- Das Training des Entwicklers ist weiter gestoppt, aber er hat **fertige LoRAs von Civitai** getestet. Ergebnis: Die beste (Einbeinamputation, Basis **MOSS Image**, Lizenz Apache 2.0) liefert auf Civitai **und** bei WaveSpeed ein gutes Bild (Probe im WaveSpeed-Playground: 0,025 USD je Bild, Civitai-Download-Adresse im LoRA-Feld wurde ohne Token angenommen, Stärke 0,95).
- Eine Flux.1-D-LoRA kam nicht in Frage (Civitai verlangt Buzz für den Download). Weg über Anbieter, nicht über Civitai-Generator (Buzz-Farben, Krypto).
- **Befund Anbieter (Recherche, nicht alles geprüft):** WaveSpeed hat `wavespeed-ai/moss-image/text-to-image-lora` (bis zu 3 LoRAs mit je Stärke, REST, asynchron: POST liefert Vorhersage-ID, Ergebnis per Abfrage von `.../predictions/<id>/result`, Ausgabe in `data.outputs`) und LoRA-Endpunkte für FLUX.1 dev. fal.ai hat `fal-ai/flux-lora`, aber für MOSS Image keinen LoRA-Endpunkt gefunden.
- **Wunsch des Entwicklers:** ein Anbieter, ein Schlüssel für Bild plus LoRA; Text bleibt über OpenRouter (ZDR). Bildanbieter getrennt davon, nur für die Companions und später die anderen Bildwerkzeuge.
- **Offen vor dem Bau:** (a) Datenschutz- und Nutzungsbedingungen von WaveSpeed (Eingaben, Bilder, erwachsene Inhalte), (b) Name und Wirkung des API-Parameters für den Inhaltsfilter (Playground zeigt: Filter dort nicht abschaltbar, nur per API), (c) Zahlweise/Guthaben, (d) Umgang mit dem Civitai-Token (nicht in Adressen speichern, die in der Figur-Sicherung landen).
- **Vorschlag Umfang:** Adapter `wavespeed` in `lib/providers.js` (`image.make` mit `lora: [{path, scale}]`, Abfrageschleife, Kostenanzeige), Schlüssel in `heinz_keys`, im Companion-Admin ein Feld „Bildanbieter“ und die LoRA-Adresse je Figur (Felder `bild.lora`/`bild.staerke` gibt es schon, `bild.modell` bleibt für OpenRouter). **Der Strang Companion baut nichts, bevor Root zustimmt.**

### 5a Nachtrag: API-Schema und Bedingungen WaveSpeed (16.12.2026, Seite des Entwicklers eingelesen, Bedingungen abgerufen)
- **Ablauf:** `POST https://api.wavespeed.ai/api/v3/wavespeed-ai/moss-image/text-to-image-lora` mit `Authorization: Bearer <Schlüssel>`; Antwort `{code, message, data:{id, status, urls.get}}`; danach `GET https://api.wavespeed.ai/api/v3/predictions/<id>/result` etwa alle 2 s, bis `status` = `completed` (Fehler: `failed|cancelled|timeout|deleted`); Ergebnis in `data.outputs` als **URL-Liste** (Bild muss erst heruntergeladen werden). Ein erneutes POST bei Verbindungsabbruch kann doppelt berechnet werden; GET darf wiederholt werden.
- **Eingabe:** `prompt` (Pflicht), `aspect_ratio` (u. a. 3:4, 9:16), `resolution` (`1k`|`1.5k`|`2k`), `output_format`, `loras[]` (max. 3, je `path` = URL oder Pfad, `scale` 0 bis 4, Vorgabe 1), `seed`. Kein Feld für Negativ-Prompt und **kein Parameter für den Inhaltsfilter im Schema**. Der Playground zeigt „Enable Content Filter“ nur als Hinweis; ob die API einen Parameter kennt, ist **nicht belegt**.
- **Offen technisch:** (1) Lässt WaveSpeed Aufrufe aus dem Browser zu (CORS)? Die Dokumentation sagt: Schlüssel nie im Browsercode. Sonst bräuchte es einen Durchreicher im Server (`server.py`, Fundament). (2) Die Ausgabe-URLs müssen sich per `fetch` laden lassen (CORS des Bildspeichers), sonst ebenfalls über den Server. Beides zuerst mit einem Test prüfen.
- **Bedingungen (Richtlinie zur akzeptablen Nutzung, abgerufen):** Verboten sind „pornographic or sexually explicit content“ einschließlich Nacktheit und Darstellung sexueller Handlungen, **ausdrücklich auch bei fiktiven Personen**; automatische Erkennung und manuelle Prüfung, Anfragen und Ergebnisse können blockiert oder entfernt werden. Folge: Für **nicht explizite** Fotos (Alltag, Selfies, Kleidung) geeignet, für Nacktheit oder Sexszenen **nicht**; der Strang baut keine Umgehung.
- **Datenschutzerklärung (abgerufen):** keine Aussage zu Aufbewahrungsdauer oder Training für Prompts und erzeugte Bilder (nur hochgeladene „Training Data“ werden zum Training genutzt); Weitergabe an Dienstleister; Löschung auf Anfrage (support@wavespeed.ai). Keine Zero-Data-Retention-Zusage wie bei OpenRouter.

## 6 Nachtrag 16.12.2026 spät: Praxistest WaveSpeed und Zuschnitt der LoRA-Verbindung
- **Filtertest (Playground, MOSS mit und ohne LoRA, erfundene erwachsene Figuren):** Badeanzug, Bikini, knapper Bikini mit voller Bedeckung und Nahaufnahmen der Füße wurden **nicht blockiert**; Bildqualität gut. Für Alltagsfotos reicht WaveSpeed damit, Nacktheit bleibt ausgeschlossen (siehe 5a). Eine eigene Umgebung (z. B. RunPod Serverless mit eigenem Modell) wurde besprochen, ist **nicht** Teil dieser Anfrage und später möglich, weil der Adapter je Anbieter getrennt ist.
- **LoRA bleibt an der Figur** (`bild.lora` = Adresse, `bild.staerke`). Der Anbieter führt nur aus: Die App schickt je Bild `loras: [{path, scale}]` mit. Das LoRA passt nur zum Basismodell, mit dem es trainiert wurde (MOSS-LoRA nur mit MOSS, FLUX-LoRA nur mit FLUX).
- **Neues Feld je Figur:** `bild.bildmodell` (Anbietermodell, z. B. `moss` oder `flux`; das bisherige `bild.modell` bleibt für OpenRouter). Ohne LoRA oder mit Stärke 0 wird kein `loras` gesendet. Mehrere LoRAs je Figur (max. 3 bei WaveSpeed) sind später möglich, nicht Teil des ersten Bauabschnitts.
- **Praxis:** Ein Amputations-LoRA wirkt auch auf andere Motive (bei einer Rollstuhlfahrerin fehlten damit Arme und ein Bein). Deshalb je Figur einstellbar und bei Figuren ohne passende Besonderheit leer lassen.
- **Kleine Änderung im Strang Companion (kein Fundament, folgt nach dem Adapter):** `regieFoto` ergänzt einen Satz, dass die Person immer im Bild sein soll (ganze Gestalt, weiter Ausschnitt), weil Bildmodelle bei Körperteil-Motiven sonst zur Nahaufnahme ohne Person neigen.
- **Reihenfolge der Prüfung vor dem Bau:** (1) CORS-Test Aufruf aus dem Browser und Laden der Ausgabe-URL, sonst Durchreicher in `server.py`; (2) Adapter `wavespeed` mit Abfrageschleife, Kosten aus der Antwort oder Festpreis aus einer Preisliste; (3) Schlüsselfeld und Anbieterauswahl im Heinz Dashboard; (4) Felder im Admin der Companions; (5) Tests mit simuliertem Server. Echte Aufrufe laufen nur vom Gerät des Entwicklers.

## 7 Entscheidung Root 16.12.2026 (Entwickler)
Zugestimmt. Der Vorschlag aus 3, 5 und 6 wird als Auftrag gebaut: `docs/agent/AUFTRAG_Bild_LoRA.md` (Strang AIUIheinz-BildLoRA, Fundament-Strang, zuerst CORS-Prüfung). Der Strang Companion baut bis zum Abschluss von dessen Schritt 2 nichts am Adapter und setzt danach `bildmodell`, LoRA je Figur und den Chat-Knopf um.
