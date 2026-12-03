# AUFTRAG Modelle, Folge 3: LiteRT-Modelle auswählen, laden und prüfen (Strang AIUIheinz-Modelle)

Angelegt 04.12.2026 im Root-Chat auf Wunsch des Entwicklers (00:13). Ergänzt `AUFTRAG_Modelle_LiteRT.md` (Phase 0 Punkt 4 und 5, Nachtrag B) und `docs/LITERT_STANDARD_PHASE0.md`. Startsatz: „AIUIheinz-Modelle: nach `docs/agent/AUFTRAG_Modelle_LiteRT_Auswahl.md`.“ Die Quellenangaben unten sind von Root am 04.12.2026 gelesen, **nichts davon am Gerät geprüft**; alles mit „Hochrechnung“ ist eine Rechnung, keine Messung.

## Haltung des Entwicklers (04.12.2026, 00:13)
- Die Ollama-Modelle **weitgehend löschen**, auch um Speicher frei zu bekommen; LiteRT-LM wird die Basis.
- Ein Modell mit 4B läuft auf dem Pixel. Größer heißt mehr Trainingswissen, deshalb will er auch ein rund **7 GB großes Modell** für den eigenen Einsatz ausprobieren („darauf pokern“).
- Die **Erstinbetriebnahme für unbekannte Dritte** soll einfacher werden; LiteRT-LM gilt ihm als leichter zu installieren als Ollama.
- Im Dashboard sollen **alle sinnvollen LiteRT-Modelle auswählbar** sein, damit ein Nutzer sie alle testen kann.

## Einordnung (Root)

**Kandidaten (Quellen: Google-Übersicht, Gemma-4-Seite, Hugging-Face-Karten; `litert-community`):**
| Modell | Datei | Mindestversion `litert-lm` | Anmerkung |
|---|---|---|---|
| Gemma 4 E2B | 2,6 GB | läuft bei uns | `gemma4-e2b`, GPU 13,2 T/s am Pixel (Phase 0, Abschnitt 4) |
| Gemma 4 E4B | 3,7 GB | läuft laut Doku | Doku-Benchmark: Tempo etwa 0,4 mal E2B |
| Gemma 4 12B | rund 6,9 GB (Hauptdatei, mit Bild und Audio) | 0.17 | Hugging-Face-Karte nennt nur Desktop-GPUs und Macs als getestet; die Google-Seite „Gemma 4“ führt 12B nicht auf (dort stehen E2B und E4B, Größeres „bald“): **Widerspruch der Quellen, in A2 vermerken** |
| Qwen 3.5 4B | 4,1 GB (int8) | 0.15 | Umwandlung der Community; Karte nennt zwei 4B-spezifische Korrekturen |
| Qwen 3.5 0.8B | 0,98 GB | 0.15 | sehr klein |
| Phi-4 mini | 3,9 GB | – | Google-Übersicht |
| Gemma 3n E2B / E4B | 3,0 / 4,2 GB | – | Vorgänger |
| Gemma 3 1B | 1,0 GB | – | Rückfall für schwache Geräte Dritter |
| Qwen 2.5 1.5B / 0.5B, Qwen 3 0.6B | 1,6 / 0,5 / 0,6 GB | – | klein |
| FunctionGemma 270M | 0,3 GB | – | Funktionsaufrufe |
| DeepSeek R1 Distill Qwen 1.5B | nicht gelesen | – | Denkmodell |
| LFM 2.5 (Liquid, 230M bis 2,6B), Ornith 9B | je nach Datei | – | Community, Qualität auf Deutsch unbekannt, nachrangig |
| EmbeddingGemma 2 | 0,27 bis 0,74 GB | – | im Einsatz |
Auf `huggingface.co/litert-community` liegen über 500 Einträge; **nicht jede Datei ist `.litertlm`** (ältere Einträge gehören zu anderen Laufzeiten): immer die Dateiendung prüfen. Eigene Umwandlung: `litert-torch export_hf`.

**Speicher (Rechnung aus den Messwerten des Entwicklers, `LITERT_STANDARD_PHASE0.md` Abschnitt 3):** Frei sind derzeit rund 11 bis 12 GB. Neben dem Modell legt die Engine Zwischenspeicher an: bei `gemma4-e2b` rund 1,8 GB zu 2,6 GB Modell (etwa 70 %). **Hochrechnung** für Gemma 4 12B: 6,9 GB Modell plus rund 4,8 GB Zwischenspeicher, zusammen etwa 11,7 GB. Das ist mit dem jetzigen freien Platz **nicht machbar**, ohne vorher weiter auszumisten. Für E4B etwa 3,7 plus 2,6, also rund 6,3 GB.

**Tempo (Hochrechnung):** Google misst auf einem Galaxy S26 Ultra (GPU) für E2B etwa 52 und für E4B etwa 22 Token/s beim Erzeugen. Am Pixel gemessen sind 13,2 T/s für E2B. Für E4B ist daraus rund das 0,4-fache zu erwarten (also etwa 5 bis 6 T/s), für 12B gibt es **keine Handymessung** von Google; mit weiter sinkendem Tempo ist zu rechnen. Das ist eine Schätzung und muss gemessen werden.

**Betrieb:** Ein Modell zurzeit im Speicher. Beim Dauerbetrieb trat Signal 9 auf (Auftrag Phase 0 Punkt 3); je größer das Modell, desto früher wird Termux von Android beendet.

**„Größer ist besser“:** Verständnis, Deutsch und Fehlerrate steigen mit der Größe, Tempo und Speicherbedarf aber auch. Ob 12B für die Werkzeuge einen spürbaren Gewinn bringt, entscheidet der Vergleich am Gerät, nicht die Annahme.

**Erstinbetriebnahme Dritter:** Der Vorteil von LiteRT-LM ist plausibel (ein Paket, ein Importbefehl), aber heute **nicht ohne Haken**: `litert-lm import` bricht in Termux mit `os.link` ab (Umgehung in `HANDYTEST.md` EM7), und ob jede neue Version als Paket für Termux vorliegt, ist nicht belegt. Download je Modell 2,6 bis 4 GB.

## Auftrag

1. **Kandidatenliste prüfen und ergänzen:** `MODELLQUELLEN.md` A2 mit den Zeilen oben aktualisieren (Qwen 3.5, Gemma 4 12B mit Größe und Mindestversion, Widerspruch vermerken), je Modell Quelle, Dateiname für `litert-lm import --from-huggingface-repo …`, Lizenz, Mindestversion.
2. **Teststufen, ein Modell nach dem anderen** (nach jedem Test das Verlierer-Modell samt Zwischenspeicher löschen, Freigabe des Entwicklers; Speicher vorher mit `df -h` prüfen):
   - **Stufe 1:** Gemma 4 E4B und Qwen 3.5 4B gegen `gemma4-e2b`.
   - **Stufe 2:** Gemma 4 12B, **nur wenn** die Speicherrechnung aufgeht (Vorabprüfung: freier Platz mindestens Modell plus 70 %, dazu Reserve); Kontext klein halten (Modellfeld `,gpu,4096`); Abbruch bei Signal 9 oder Tempo unter etwa 2 T/s.
   - **Stufe 3 (klein oder speziell):** Qwen 3.5 0.8B, Gemma 3 1B (Rückfall für Dritte), FunctionGemma 270M, DeepSeek R1 Distill 1.5B, Phi-4 mini. LFM 2.5 nur nachrangig.
   - **Messblatt je Modell** (Entwickler am Gerät, Befehle liefert der Strang): Import (mit `os.link`-Umgehung), Größe samt Zwischenspeicher, Ladezeit, Start, T/s je Backend (cpu, gpu, npu), Arbeitsspeicher, Signal 9, Deutsch, JSON, Bild, Ton von Heinz, Wilson und den Prüfpersonen (Aufgaben aus Phase 0 Punkt 5). Mit `top_k` > 1 in der Anfrage messen.
3. **Auswahl im Dashboard (berührt Fundament und Dashboard: vorher Rückfrage beim Root):**
   - Alles, was `/v1/models` meldet, ist wählbar (das Dashboard ist der Prüfstand).
   - Zusätzlich ein **Modellkatalog als Daten, nicht als Code**: Name, Repository, Größe, Mindestversion, Zweck, Importbefehl zum Kopieren, Kennzeichnung „Handy“ oder „nur Desktop“ (Gemma 4 12B vorerst „zu prüfen“). So kann ein Nutzer alles testen, ohne den Befehl zu suchen. Der Import selbst bleibt ein Befehl im Terminal (über `serve` gibt es keinen).
4. **Ollama ausmisten (Beschluss Entwickler 04.12.2026, 00:17):** Ollama selbst wird **nicht** deinstalliert; ein kleines Ollama-Modell bleibt vielleicht. `start.sh` soll Ollama nur starten, wenn Modelle darauf installiert sind (heute startet es immer; Änderung am Startskript, vorher Rückfrage). **Beobachtung des Entwicklers (04.12.2026, 00:18):** Die Startseite zeigt beide Modelle als „im Speicher“; beim Wechsel zwischen Ollama- und LiteRT-Modell wird das jeweils andere hinausgeworfen und das neue geladen, **ohne Fehler**. Offen: ob die Anzeige zu optimistisch ist oder LiteRT-LM sein Modell länger hält als gedacht. Messen (Speicher der Prozesse `ollama` und `litert-lm` per `ps` kurz nach dem Wechsel, Entwickler am Gerät); bei Abweichung die Anzeige anpassen. `OLLAMA_MAX_LOADED_MODELS=1` gilt schon. Ausmisten erst nach Phase 0 Punkt 5 (Qualitätsvergleich) und der Entscheidung zur Standard-Engine, mit Freigabe des Entwicklers. Ollama bleibt als Labor installierbar, aber ohne Pflichtmodelle; als Rückfall bleibt mindestens ein LiteRT-Modell. Verweise anpassen (`lib/personas.js`, `lib/providers.js` `DEFAULT_CHAT_MODEL`, `lib/dashboard/state.js`): Fundament, Rückfrage.
5. **Erstinbetriebnahme prüfen** (für den Strang Assistent): Was ist beim Dritten wirklich einfacher (Installation von `litert-lm` in Termux, `os.link`, Paketstand, Importbefehl, Größe)? Ergebnis als kurzer Abschnitt in `LITERT_STANDARD_PHASE0.md`.
6. **Empfehlung am Ende** (Entscheidung beim Entwickler): Standardmodell für die Werkzeuge, ein größeres Zusatzmodell für den Eigengebrauch, Kandidaten zum Löschen, Katalogumfang.

## Regeln
Nichts als „am Gerät bestätigt“ ohne Ausgabe des Entwicklers; Hochrechnungen als solche kennzeichnen. Löschen nur mit seiner Freigabe. Fundament nur ein Strang zur Zeit. Keine Pfade mit Benutzernamen. Zeile unter „Aktive Arbeit“, am Ende `ENTWICKLUNGSVERLAUF.md` und `STAND.md`.
