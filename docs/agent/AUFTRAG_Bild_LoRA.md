# AUFTRAG Bild-LoRA (Strang AIUIheinz-BildLoRA)

Angelegt 16.12.2026 im Root-Strang. Grundlage: `docs/agent/ANFRAGE_Companion_Bild.md` (Abschnitte 5, 5a und 6; Root stimmt dem Vorschlag dort zu, Entscheidungen des Entwicklers vom 16.12.2026). Startsatz: „AIUIheinz-BildLoRA: nach `docs/agent/AUFTRAG_Bild_LoRA.md`.“ Ergänzt `AUFTRAG_Bild.md` (Beschluss 1: je Anbieter ein Adapter hinter derselben Funktion; Beschluss 3: Kostenhinweis Pflicht). Inhalt und Motive der LoRAs und der Figuren gehören **nicht** ins Repo; hier und in Tests steht nur Technik, Testprompts sind neutral (Obst, Landschaft).

**Fundament-Strang:** berührt `lib/providers.js`, ggf. `server.py`, `lib/capabilities.json`, Dashboard (Schlüsselfeld, Anbieterauswahl). Läuft allein am Fundament. Vor Beginn „Aktive Arbeit“ in `STAND.md` lesen und eigene Zeile eintragen. Der Strang Companion arbeitet parallel nur in `tools/companion/` (kein `lib/providers.js`); der Strang Companion baut den Knopf mit LoRA **erst nach** Abschluss von Schritt 2 hier.

## Ziel
Bilder mit LoRA über **einen Bildanbieter mit einem Schlüssel**: zuerst **WaveSpeed** (`wavespeed-ai/moss-image/text-to-image-lora`, bis zu 3 LoRAs, je `path` und `scale`), später fal.ai oder Replicate als weitere Adapter. Text bleibt über OpenRouter (ZDR). Bildanbieter ist getrennt davon. Das LoRA gehört an die **Figur** (`bild.lora`, `bild.staerke` gibt es im Admin-Board schon), der Anbieter führt nur aus.

## Beschlüsse
1. **Adapter statt Sonderweg:** `P.generate(id, req)` bekommt `wavespeed` als weiteren Anbieter und nimmt `req.loras: [{ path, scale }]` an (andere Anbieter ignorieren oder melden `LORA_UNSUPPORTED`). Rückgabe wie bisher `{ images, cost }`.
2. **Asynchron:** POST liefert eine Vorhersage-ID, danach alle ~2 s `GET …/predictions/<id>/result`, bis `completed`; Fehlerzustände `failed|cancelled|timeout|deleted` als Fehlerart `kind`; Abbruch durch `signal`. Ein erneutes POST nach Verbindungsabbruch kann doppelt berechnet werden, nur GET wiederholen.
3. **Mauer und Kosten:** nur mit „Online erlauben“ und Schlüssel in `heinz_keys`; Kostenschätzung vorher (Festpreis aus der Preisliste, Stand und Quelle dabei, sonst „Preis unbekannt“), Kosten nachher aus der Antwort, soweit vorhanden; Kennzeichnung „KI-erzeugt“ wie bisher.
4. **Inhaltsregeln des Anbieters gelten, keine Umgehung:** WaveSpeed verbietet pornografische Inhalte einschließlich Nacktheit (auch fiktiv). Der Strang baut **keinen** Weg drumherum und sucht keinen Parameter, der den Filter abschaltet. Für Alltagsfotos reicht der Anbieter (Praxistest des Entwicklers 16.12.).
5. **Datenschutz:** WaveSpeed hat keine Zero-Data-Retention-Zusage. Im Einstellungstext des Anbieters EN und DE sagen: Prompt und Bild gehen an WaveSpeed; Löschung nur auf Anfrage. Zeigt die Oberfläche das nicht, kommt der Haken nicht.
6. **Civitai-Token nie in Adressen speichern**, die in der Figur-Sicherung oder im Export landen. Ohne Token zugängliche Adressen sind ok; sonst Token getrennt in `heinz_keys`.

## Schritte (nach jedem Schritt Zwischenstand an den Entwickler)
### Schritt 1: Technische Prüfung zuerst
- **CORS:** Läuft der Aufruf aus dem Browser (`fetch` mit `Authorization`)? Lassen sich die Ausgabe-URLs laden (Bild als Blob)? Zuerst ein kleiner Test mit einer Seite oder einem Skript, das der Entwickler am Handy öffnet (nur seine Geräte rufen den Anbieter wirklich auf; im Container nur simulierter Server).
- Gehen Aufruf oder Bildabruf nicht, braucht es einen **Durchreicher in `server.py`** (Fundament): feste Liste erlaubter Hosts (nur `api.wavespeed.ai` und die Bildadressen aus dessen Antwort), nur mit `X-Heinz: 1` und passendem Origin, der Schlüssel kommt pro Anfrage aus dem Browser und wird nicht gespeichert oder protokolliert, Tablet-Sperre prüfen (`phoneproxy.py`, neue schreibende Endpunkte sind dort automatisch gesperrt). **Vor dem Bau eines Durchreichers beim Root und beim Entwickler nachfragen.**

### Schritt 2: Adapter `wavespeed`
- `lib/providers.js`: Eintrag in `P.imageProviders` o. ä. (so, wie `openrouter` und `google` schon stehen), Eingabe `prompt`, `aspect_ratio`, `resolution` (`1k`|`1.5k`|`2k`), `loras[]` (max. 3, `scale` 0 bis 4, ohne LoRA oder Stärke 0 wird kein `loras` gesendet), `seed`; Ausgabe `data.outputs` (URL-Liste, Bild laden, in den Medienspeicher wie bisher).
- `P.imageModels('wavespeed')`: feste kleine Liste (`moss`, `flux`) mit Hinweis, dass ein LoRA nur zum Basismodell passt, mit dem es trainiert wurde.
- `lib/capabilities.json`: Eintrag für `image.make` mit LoRA-Unterstützung.
- Tests mit simuliertem Server (`FakeOpenAI`-Muster in `tests/test_pages.py`): POST, Abfrageschleife, Fehlerzustände, Abbruch, Mauer, Kostenfeld, kein Schlüssel im Bild- oder Chat-Verlauf, Schlüssel nie in Adressen.

### Schritt 3: Einrichten im Heinz Dashboard
- Schlüsselfeld und Anbieterauswahl für Bild (Anbieter `wavespeed` neben OpenRouter und Google), mit Datenschutzhinweis (Beschluss 5). Hauptchat und Bildstudio können danach dieselbe Schicht nutzen; deren Oberflächen bleiben **nicht** Teil dieses Auftrags, außer ein LoRA-Feld ist trivial anzuhängen (dann vorher fragen).

### Schritt 4: Übergabe an den Strang Companion
- Schnittstelle als Absatz in `docs/agent/TECHNIK.md` dokumentieren (`P.generate` mit `loras`, Fehlerarten, Kostenfelder). Der Strang Companion setzt danach `bild.bildmodell` (`moss`|`flux`), die LoRA-Adresse und Stärke je Figur um und ergänzt den Satz „Person immer im Bild“ in `regieFoto`. Das ist nicht dein Teil.

## Nicht in diesem Auftrag
Eigene Umgebung (RunPod o. Ä.), mehrere LoRAs je Figur in der Oberfläche, Referenzbild für ein festes Gesicht, Bildstudio und Hauptchat mit LoRA, Training eigener LoRAs, jede Umgehung von Inhaltsfiltern in der App (App-Logik, Standardwerte, Schalter in der Oberfläche; Klarstellung des Entwicklers 21.12.2026: Die sachliche Beschreibung eines im öffentlichen API-Schema des Anbieters dokumentierten Felds auf der Lernseite „Werte erklärt“ im Modellkompass gehört nicht dazu, die App setzt es nie).

## Abschluss
Tests grün (`bash tests/run_all.sh`), `ENTWICKLUNGSVERLAUF.md` und `STAND.md` ergänzen, Zeile unter „Aktive Arbeit“ entfernen. Sag dem Entwickler, was auf dem Handy zu prüfen ist (Test: ein Bild ohne LoRA, eines mit LoRA, Abbruch, Kostenanzeige) und dass bis dahin alles nur simuliert getestet ist.
