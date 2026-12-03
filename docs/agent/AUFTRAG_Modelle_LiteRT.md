# AUFTRAG Modelle, Folge 2: LiteRT-LM als Standard-Engine prüfen (Strang AIUIheinz-Modelle)

Angelegt 03.12.2026 im Root-Strang, Entscheidung des Entwicklers (21:14: „Jetzt erstmal diese gesamte Konzeption an den Strang Modelle“). Startsatz: „AIUIheinz-Modelle: nach `docs/agent/AUFTRAG_Modelle_LiteRT.md`.“ Grundlage: `docs/KONZEPT.md` Abschnitt 24 (diese Konzeption), der Entwurf aus einem allgemeinen Chat (Stand 03.12.2026, Messwerte darin stammen vom Entwickler, nicht im Repo geprüft), `docs/SCHNITTSTELLEN.md` (2.1 bis 2.3, 3, Messungen 03.12.2026), `docs/MODELLQUELLEN.md` A2, `docs/LOKALE_MODELLE.md`, `docs/agent/AUFTRAG_Anbieter.md`.

Folgeauftrag 04.12.2026: Modellauswahl, Stufen-Tests und Aufräumen der Ollama-Modelle in `docs/agent/AUFTRAG_Modelle_LiteRT_Auswahl.md`.

## Ziel
Klären und belegen, ob **LiteRT-LM** die **Offline-Basis** für alle Werkzeuge werden soll (Frag Heinz, Filter, Einbettung, Bild lesen, später Studio und andere), während **Ollama** das **Labor** bleibt (große Modellauswahl, Regler, Experimente, Heinz mit Ton). Das Dashboard behält alle Engines. Erst nach der Messung entscheidet der Entwickler über die Standard-Engine.

## Befunde bis jetzt (Root, 03.12.2026)
- LiteRT-LM ist in `lib/providers.js` angebunden (Chat, Bildeingabe `gemma4-e2b` am Handy bestätigt 30.11., Einbettung am Handy gemessen 02.12.). Standard der Werkzeuge ist heute Ollama (`DEFAULT_CHAT_MODEL` = `qwen2.5:3b`, Filter Vorgabe Qwen 2.5 3B).
- Personas sind Daten (`lib/personas.js`), nicht Teil des Modells; der Charakter von Heinz hängt **nicht** am abliterierten Qwen (Entwickler: das Modell war nur zum Ausprobieren drin). Heinz mit einem Gemma-Modell zu fahren ist damit eine Konfigurationsfrage.
- Der Entwickler kann die Umstellung für Heinz selbst machen (Dashboard: Engine LiteRT-LM, Modell, Person Heinz, „Im Heinz Chat verwenden“).
- **Modellfeld belegt (Serverdoku):** `model_id[,backend][,max_tokens]`, also Backend und Kontext je Anfrage (`MODELLQUELLEN.md` A2).
- **Sonde 03.12.2026 am Handy (Pixel 9 Pro, `gemma4-e2b`, siehe `SCHNITTSTELLEN.md` 2.2):** `temperature` 0 und 1,5 sowie `temperature` 2 mit den Seeds 1, 2, 3 in der Anfrage lieferten stets dieselbe Antwort; mit einer selbst angelegten `config.json` (`default.temperature` 1,5) ebenfalls (Neustart des Servers dabei nicht sicher belegt). **Der Server übernimmt Temperatur und Seed aus der Anfrage offenbar nicht; ob die Datei wirkt, ist offen.** Die Datei `~/.litert-lm/config.json` gab es vorher nicht.
- Offene Frage des Entwicklers: Warum sollte man bei einem Modell die Temperatur nicht einstellen können, und ein Regler muss sofort wirken. Antwort: Engine kann es (Gallery, Prompt Lab), der Server reicht es offenbar nicht durch.

## Phase 0: Messen und belegen (nur lesen, messen, Doku; kein Eingriff ins Fundament)
Wo der Container nicht hinkommt, bereitest du die Schritte für den Entwickler vor (Befehle, Checkliste in `docs/HANDYTEST.md`) und trägst seine Ausgaben ein. Nichts als „am Gerät bestätigt“ ohne seine Ausgabe.
1. **Konfigurationsdatei sauber testen:** `config.json` anlegen, `litert-lm serve` sicher neu starten (zuerst den alten Prozess mit `pkill -f litert-lm` beenden und mit `curl localhost:9379/v1/models` prüfen, dass er weg ist), Wirkung von `temperature`, `top_k`, `top_p`, `seed` prüfen; Wirkung **ohne** Neustart prüfen (Doku: der Server liest die Datei je Anfrage, nicht bestätigt); Wirkung von `models.<id>` gegen `default`; Alias (dasselbe Modell unter zwei Namen importieren) mit verschiedenen Profilen; **Kosten eines Wechsels** zwischen Aliasen (lädt das Modell neu? Zeit, Speicher).
**Stand der Messungen vom 03.12.2026 (Entwickler, Pixel 9 Pro, `gemma4-e2b`; Details in `SCHNITTSTELLEN.md` 2.2):** `temperature` und `seed` im Request hatten bisher **nie** eine Wirkung. Zuletzt mit `gemma4-e2b,cpu`, `temperature` 2, Seeds 1, 2, 3, Prompt „Erfinde einen ungewöhnlichen Namen für ein Café und begründe ihn in zwei Sätzen.“, `max_tokens` 80: drei wortgleiche Texte (rund 50 Wörter). Ob `,cpu` im Modellfeld das Backend wirklich umschaltet, ist nicht belegt. Die `config.json` ist **nicht entschieden** (der Test mit Datei ist unsicher, weil der Neustart nicht gesichert war). Bekannt ist ein Google-Ticket, nach dem GPU/NPU Sampler-Parameter ignorieren, der CPU-Pfad nicht: https://github.com/google-ai-edge/LiteRT-LM/issues/2080 (rund 220 Tage alt, aktueller Status unbekannt). Es erklärt die CPU-Messung nicht; wahrscheinlicher ist, dass `serve` die Request-Felder nicht weiterreicht. Die Engine selbst kennt Sampler-Parameter je Sitzung (Rust- und Flutter-Bindings). **Der Entwickler will hier keine weiteren Testreihen aufstellen: der Test mit der Datei (Punkt 1) ist dein Einstieg.** Sinnvoll: Datei mit `temperature` 2 und `top_k` 100, Server sauber neu starten, Café-Prompt ohne Request-Temperatur, danach Datei mit `temperature` 0. Bleibt auch das identisch, ist die Temperatur bei LiteRT-LM nicht einstellbar: Regler „wirkt nicht“ und Rückfrage an Google vorbereiten (Ticket verlinken, Messung beilegen).

2. **Weitere Anfragefelder:** Wirken `system`-Rolle, `max_tokens`, `stop`, `response_format` (JSON), `stream` (Delta) bei `serve`? Dazu die Sonden S1 bis S8 aus dem Dashboard nutzen und ergänzen. Ergebnis als Tabelle in `SCHNITTSTELLEN.md` 2.2 („Unbekannt“ auflösen).
3. **Tempo und Betrieb:** Token/s und Zeit bis zum ersten Zeichen, Ladezeit, Speicher (`ps`/Vitals), Verhalten bei zwei geladenen Modellen, Akku und Wärme, Signal 9 bei Dauerbetrieb; Gemma 4 E2B gegen E4B; mit `backend` cpu, gpu, npu (Modellfeld). Gleiche Aufgabe auf Ollama (Qwen 2.5 3B, Gemma 2 2B) zum Vergleich, Einzelwerte in `OLLAMA_UND_MODELLE.md`. Der Tempo-Test der App läuft heute nur für Ollama; für LiteRT-LM zuerst von Hand messen.
4. **Modellverfügbarkeit:** `MODELLQUELLEN.md` A2 prüfen und ergänzen: Größen von Gemma 4 12B, Qwen 3 4B, DeepSeek R1 Distill 1.5B; Dateinamen für `litert-lm import --from-huggingface-repo …`; Qwen 2.5 3B als LiteRT-Fertigmodell gibt es laut Quellen nicht, nächste Entsprechungen Qwen 3 4B, Qwen 2.5 1.5B, Gemma 4 E2B und E4B; Machbarkeit eigener Umwandlung (`litert-torch export_hf`, auf dem Handy oder nur am PC).
5. **Qualitätsvergleich mit echten Aufgaben** (Entwickler am Gerät, Handyliste): dieselben Prompts und Testlisten auf beiden Engines, jeweils Deutsch und Englisch: Fragenliste und Antworten von Frag Heinz (Handbuch), Filter-Rubrik (Temperatur 0, JSON), Bild lesen, Heinz, Wilson, Prüfpersonen (Ton, Länge, Befolgen der Rollenanweisung). Der Entwickler bewertet; du wertest Zahlen aus (Tempo, Länge, JSON gültig, Trefferquote).
6. **Funktionsumfang:** Streaming, JSON-Ausgabe, Bild, Audio, Denken, Funktionsaufruf über `serve`: welche funktionieren, welche nur in der Kommandozeile.
7. **Bericht** `docs/LITERT_STANDARD_PHASE0.md`: Tabellen je Frage, Empfehlung (LiteRT-LM Standard für welche Werkzeuge, welche Modelle, welche Regler bei LiteRT-LM „wirken nicht“), offene Punkte. Danach Rückfrage im Root; **die Entscheidung über die Standard-Engine trifft der Entwickler**.

## Phase 1: Umsetzung (nur mit Freigabe des Root nach Phase 0; berührt das Fundament)
Reihenfolge nach Bedarf, jede Stufe einzeln, `bash tests/run_all.sh` grün, Handytest, Doku:
1. **Fähigkeiten je Engine und Modell** in `lib/capabilities.json` (welche Regler und Funktionen wirken); die Parametermaske im Dashboard blendet nicht wirkende Regler aus oder kennzeichnet sie („wirkt bei LiteRT-LM nicht“). Keine Annahmen im Code.
2. **Standard und Rückfall:** Einstellung „Standard-Engine“ (Vorschlag LiteRT-LM, global mit Überschreibung je Funktionsplatz, `docs/MODELLQUELLEN.md` Abschnitt I: Plätze statt Modellnamen). Fällt die Engine aus oder fehlt das Modell, meldet die Oberfläche das und bietet die andere an, **nie ein stiller Wechsel** (Regel in `BEDIENKONZEPT_DASHBOARD.md` 6). Ohne „Online erlauben“ nichts nach außen.
3. **Konfiguration über `server.py` (KONZEPT 19.4, falls Phase 0 zeigt, dass die Datei wirkt):** Endpunkt, der `~/.litert-lm/config.json` für ein Modell oder einen Alias liest und schreibt (Backend, Threads, Kontext, Denken, Temperatur, Top-P, Top-K, Seed), Neustart von `serve` nur bei Bedarf; Aliase mit Profilen für Heinz, Filter und andere. Berührt `server.py`: vorher Rückfrage.
4. **Modellkatalog** (`OLLAMA_UND_MODELLE.md`) um die LiteRT-Modelle erweitern, getrennt nach Engine; Einbettungsmodelle weiter gesondert.
5. **Dashboard:** Engine-Umschalter pro Lauf, gleiche Anfrage auf zwei Engines nebeneinander (Vergleichsansicht); Tempo-Test auch für LiteRT-LM.
6. **Werkzeuge** auf die Standard-Engine stellen, **ohne ihre Logik zu ändern** (Modell übersetzt oder klassifiziert nur, Zählen und Rechnen macht der Code).
7. **Anfrage an Google** (GitHub `google-ai-edge/LiteRT-LM`): `temperature`, `top_p`, `top_k`, `seed` und `stop` aus der OpenAI-Anfrage übernehmen. Du bereitest den Text vor (Beobachtung, Version von `litert-lm`, Messung); der Entwickler stellt ihn ein.

## Abgrenzung und Fundament
- **Phase 0 ändert nichts am Fundament** und darf sofort starten. Phase 1 berührt `lib/providers.js` (Anbieter-Schicht, Auftrag `AUFTRAG_Anbieter.md` läuft allein am Fundament: erst abwarten, bis dessen Zeile unter „Aktive Arbeit“ verschwunden ist oder der Root freigibt), `lib/capabilities.json`, `server.py`, das Dashboard (Strang Dashboard) und die Werkzeuge: vorher Rückfrage, Fundament nur ein Strang zur Zeit.
- Eine native Android-App als Hülle (Dateizugriff, Wegfall von Termux) ist ein eigenes, späteres Thema und keine Voraussetzung. Beide Engines laufen weiter als Prozesse in Termux (`start.sh`).
- Heinz-Ton und Persona bleiben Daten in `lib/personas.js`; nichts im Modell speichern.

## Nachtrag 03.12.2026, 21:35 (Entwickler im Root-Chat, Freigabe zum Eintragen 21:36)
Quelle für den Thread: Issue `google-ai-edge/LiteRT-LM` #2080 (vom Entwickler im Wortlaut eingefügt). Der Container erreicht das Handy nicht: alle Schritte am Gerät führt der Entwickler aus, du bereitest Befehle und Auswertung vor. Dieser Nachtrag ergänzt Phase 0 (Punkt 1 und 7 von Phase 1) und ersetzt die Aussage oben, der CPU-Pfad sei von dem Google-Ticket nicht betroffen: nach den späteren Berichten im Thread ist er es bei den älteren Versionen auch.

### A Version prüfen, aktualisieren, Sampler neu messen (gehört zu Phase 0, Punkt 1 und 7)

**Befund aus dem Thread (Issue #2080):**
- Der Entwickler läuft mit **litert-lm 0.19.1** (Pixel 9 Pro, Termux). Die bisherigen Messungen in `SCHNITTSTELLEN.md` 2.2 (03.12., 19:48 und 21:10) haben **keine Versionsangabe**: nachtragen, ab jetzt jede Messung mit Version.
- Die Maintainerin (nithyak0204, vor etwa einer Woche) nennt **v0.20.0** als Stand, in dem Sampler-Parameter einer Sitzung wirken: Sie werden beim Sitzungswechsel übernommen. Getestet hat sie mit der C-Bibliothek (macOS, CPU und GPU) und der Android-Bibliothek (Galaxy S24 Ultra, CPU und OpenCL-GPU), **nicht mit `litert-lm serve`**.
- Ältere Versionen (0.14 bis 0.16) hielten den ersten Sampler fest, spätere Werte wurden ignoriert. Das erklärt unsere Messungen möglicherweise ganz (die erste Anfrage war Temperatur 0, also greedy).
- Ein Fix für die NPU-Variante (#4563) ist im Thread erwähnt, sein Stand ist nicht bekannt.
- Der Entwickler hat unter dem Account PythonHeinz einen Kommentar im Issue #2080 gepostet, **ohne Versionsangabe**. Er ergänzt 0.19.1 und meldet den Retest.

**Schritte (Entwickler am Gerät, du lieferst die Befehle):**
1. `litert-lm --version` (erwartet 0.19.1). Installationsweg klären: `pip show litert-lm`.
2. Aktualisieren auf 0.20.0 oder neuer (pip: `pip install -U litert-lm`, uv: `uv tool upgrade litert-lm`; welcher Weg gilt, ist offen). Ob 0.20.0 für Termux (arm64) als Paket vorliegt, ist **nicht geprüft**.
3. `pkill -f litert-lm`, mit `curl localhost:9379/v1/models` prüfen, dass der Server weg ist, dann `litert-lm serve --cors-origin http://localhost:3000` neu starten.
4. Retest: **erste Anfrage nach dem Start** mit Temperatur 1,5, dann Seeds 1, 2, 3; danach eine Anfrage mit Temperatur 0 (greedy) und wieder Temperatur 1,5. Variieren die Antworten, wirken die Anfrage-Parameter über `serve`. Bleiben sie identisch, ist das ein neuer Befund zu `serve` (an Google zu melden, Text im Auftrag Punkt 7).
5. Ergebnis mit Version und Datum in `SCHNITTSTELLEN.md` 2.2 und `lib/capabilities.json` nachtragen. Die Kennzeichnung „wirkt bei LiteRT-LM nicht“ erst nach dem Retest festlegen.

**Modelle beim Update:**
- Die Modelle liegen als Dateien im Cache (`~/.litert-lm/cache/huggingface/…`, siehe `TECHNIK.md`). Das Update ersetzt nur das Programm, **Gemma wird nicht neu installiert** (nicht selbst getestet: nach dem Update `curl localhost:9379/v1/models` prüfen; fehlt `gemma4-e2b`, neu importieren, `os.link`-Umgehung in `HANDYTEST.md` EM7).
- Sicherung nur der kleinen `config.json` (Speicher ist knapp), nicht des Modellordners.

### B Speicher ausmisten (neu, gilt nach der Entscheidung zur Standard-Engine)

**Anlass:** Dem Entwickler wird der Speicherplatz am Handy knapp. Wenn die Standard-Engine wechselt, sollen nicht mehr benötigte Modelle deinstalliert werden.

**Phase 0 (nur lesen, darf sofort starten):** Bestandsaufnahme als Befehle für den Entwickler:
- freier Speicher (`df -h`), Größe von `~/.litert-lm` und des Ollama-Modellordners (`du -sh`);
- `ollama list` (Name, Größe) und die Liste der LiteRT-LM-Modelle (`litert-lm list`, bitte in `litert-lm --help` bestätigen).

**Auswertung (du, aus dem Repo):** Tabelle `Modell | Engine | Größe | genutzt von | Behalten oder Löschen`. Spalte „genutzt von“ aus dem Repo ermitteln: Standardkonfiguration und Zuordnung Modell zu Konfiguration (`STAND.md` 2r), Werkzeuge (Filter, Frag Heinz, Embedding, Bild lesen), Personas. Nichts davon aus dem Gedächtnis ergänzen.

**Regeln:**
- **Nichts löschen ohne ausdrückliche Freigabe des Entwicklers**, und nicht vor der Entscheidung zur Standard-Engine: Ollama bleibt das Labor.
- Du lieferst nur die Löschbefehle (`ollama rm <modell>`; für LiteRT-LM den Befehl aus `litert-lm --help` belegen, sonst die Datei im Cache benennen). Der Entwickler führt sie am Handy aus.
- Kandidaten prüfen, nicht annehmen: Ollama-Modelle mit Persona im Modelfile (`heinz-wilson`, `heinz-fakt`, laut `LOKALE_MODELLE.md` zu löschen), Einbettungsmodell `nomic-embed-text` (für Deutsch laut Messung ungeeignet), doppelte oder alte Quantisierungen, Modelle ohne Zuordnung.
- Nach dem Löschen: Zuordnungen und Konfigurationen, die auf gelöschte Modelle zeigen, bereinigen (der Hinweis „Modell nicht installiert“ ist gebaut); Modellkatalog in `OLLAMA_UND_MODELLE.md` anpassen.
- Berührt kein Fundament, solange nur Dokumente und Daten geändert werden.

## Offene Entscheidungen des Entwicklers (nach Phase 0)
1. Soll LiteRT-LM Standard-Engine der Werkzeuge werden (global, oder je Werkzeug frei)?
2. Reicht die LiteRT-Modellauswahl, oder bleibt Ollama für bestimmte Modelle Pflicht?
3. Wie viele Modelle sollen fest installiert sein (Speicherplatz; siehe Nachtrag B, Ausmisten)?
4. Wie wichtig sind wirkende Regler bei LiteRT-LM (Heinz, Kreatives) gegenüber Tempo?

## Regeln
Nichts am Gerät Gemessenes ohne Ausgabe des Entwicklers behaupten; Messwerte mit Datum, Modell, Backend, Einstellungen in `OLLAMA_UND_MODELLE.md` oder `SCHNITTSTELLEN.md`. Keine Pfade mit Benutzernamen. Zeile unter „Aktive Arbeit“, am Ende `ENTWICKLUNGSVERLAUF.md` und `STAND.md`.
