# AUFTRAG Sprache (Strang AIUIheinz-Sprache)

Angelegt 25.12.2026 im Root-Strang, Wunsch des Entwicklers vom selben Tag. Startsatz: „AIUIheinz-Sprache: nach `docs/agent/AUFTRAG_Sprache.md`.“ Lies zuerst `docs/agent/TECHNIK.md` (Mauer „Online erlauben“, Schlüssel, Kostenhinweis), `docs/SCHNITTSTELLEN.md` (Anbieter-Schicht), `docs/agent/AUFTRAG_Anbieter.md`, `lib/shared/medien.js` (Ablage großer Dateien), `lib/providers.js` (`P.sound` als Muster für Audio) und `tools/docheinz/ui/vorlesen.js` (heutige Sprachausgabe).

**Fundament-Strang:** berührt `lib/providers.js`, `lib/capabilities.json` (Platz `tts`), `index.html` (Eintrag unter „Einrichten“) und neu `tools/stimmen/`. Läuft allein am Fundament. Vor Beginn „Aktive Arbeit“ lesen, eigene Zeile eintragen, pushen. Verbraucher (Companions, Szenenwerkstatt, docHeinz, Heinz Chat) sind **fremde Module**: erst Rückfrage beim Entwickler, dann Einbau Schritt für Schritt oder als Folgeauftrag.

## Ziel (Entwickler 25.12.2026)
Die Sprachausgabe der Heinz UI ausbauen: **eigene Stimmen aufnehmen** und als Ausgabestimme verwenden. **Alles am Smartphone, kein PC, keine lokale Modellausbildung.** Cloud-Modelle sind erlaubt (Mauer „Online erlauben“ gilt). Die Stimmaufnahme bleibt **lokal auf dem Handy, bis der Entwickler sie löscht**; sie darf nicht ablaufen.

## Beschlüsse
1. **Neue Grundfunktion „Sprechen“** in der Anbieter-Schicht (`HeinzProviders`, Platz `tts` in `capabilities.json`), mit Adaptern. Verbraucher rufen nur die Grundfunktion auf und wählen eine **Stimme**, nie einen Dienst direkt.
2. **Stimmen liegen nur auf dem Gerät** (Ablage wie `HeinzMedien`, IndexedDB; nicht im Repo, nicht in Sicherungen ohne ausdrückliche Wahl). Eine Stimme = Name, 1 bis 3 Aufnahmen (WAV, 24 kHz, mono, 16 Bit), Textvorlage je Aufnahme, Sprache, Dienst, optional Dienst-Kennung. Löschen entfernt die Aufnahme **und** ein etwaiges Profil beim Dienst. **Es lassen sich bis zu 20 Stimmen gleichzeitig speichern** (seit 26.12. 12:08, vorher 5) (Entwickler 25.12.2026); bei der einundzwanzigsten verlangt die App erst das Löschen einer anderen. Der Speicherbedarf (20 Stimmen × bis zu 3 Clips) steht auf der Seite, Grenze des Browser-Speichers wird in Schritt 0 geprüft. Jede Stimme hat Name und Dienst; die Standardstimme ist eine davon.
3. **Zwei Wege, Adapter getrennt, Dienst je Stimme wählbar:**
   - **Weg B (zuerst): OpenRouter** `POST /api/v1/audio/speech` (OpenAI-kompatibel). Zustandslos: Die Referenzaufnahme geht bei **jeder** Anfrage in `input_references` (`input_audio` als Base64-WAV, optional Text der Aufnahme) mit. Modelle mit Klonen laut Doku: Fish Audio (`fish-audio/s2.1-pro`), HeyGen Voice (`heygen/heygen-voice-1`, wertet bis zu die ersten 3 Minuten aus, `voice` weglassen), Seed Audio 1.0 (`bytedance-seed/seed-audio-1-0`, mehrere Clips; `voice` und `input_references` nicht zusammen). Fähigkeit am Endpunkt prüfen (`supports_voice_cloning` o. Ä.), nicht aus dem Namen raten. Ausgabe `mp3` oder `pcm` (pcm bei HeyGen und Gemini-TTS; MiniMax nur `mp3`). Abrechnung meist je Zeichen, manche je Audiosekunde. Mit `provider.zdr: true` gehen Anfragen nur an Endpunkte ohne Datenspeicherung (andere Routing-Angaben gelten bei Sprache nicht).
   - **Weg A: Google Gemini** (Stimmreplikation `POST /v1beta/voices`, `type: replicated`; Modelle `gemini-3.8-flash-tts`, `gemini-3.8-flash-lite-tts`). Braucht 10 bis 30 s saubere Sprache **einer** echten erwachsenen Person (24 kHz mono 16 Bit WAV) **und** eine Einwilligungsaufnahme derselben Person (fester Satz, `de-DE` unterstützt, Prüfung per Stimmabgleich, beide Aufnahmen am selben Mikro). Zustandsvariante **speichern** (`store=true`, `voice_…`, 1 Jahr, löschbar, höchstens 200 je Projekt) oder **zustandslos** (`store=false`, `voicekey_…`, 7 Tage, Schlüssel liegt im Gerät). Google stuft replizierte Profile als biometrisch ein. **Dauerhaft lokal geht nur so:** die App behält beide Aufnahmen und erzeugt bei Ablauf selbstständig einen neuen `voicekey`. Ob Google dieselben Clips erneut annimmt, ist **nicht geprüft** und Teil von Schritt 0.
4. **Nur eigene Stimme oder Stimme mit Zustimmung.** Die App legt Stimmen anderer nur an, wenn der Entwickler bestätigt, dass die Person zugestimmt hat (Kontrollkästchen mit Datum, bleibt an der Stimme). Beim Weg A erzwingt Google das ohnehin. Ausgabe wird als **„KI-Stimme“** gekennzeichnet (Hinweis an der Wiedergabe). Keine Rechtsberatung in der Oberfläche.
5. **Mauer und Kosten:** Ohne „Online erlauben“ nur die Browser-Stimmen (`speechSynthesis`), keine Anfrage nach außen. Vor dem ersten Sprechen je Sitzung der gewohnte Kostenhinweis; **Ergebnisse werden zwischengespeichert** (Text + Stimme + Modell als Schlüssel), damit derselbe Satz nicht doppelt berechnet wird; Tagesgrenze wie bei Bildern. Die Stimmaufnahme verlässt das Gerät bei Weg B mit jeder Anfrage: **das steht vor der ersten Nutzung deutlich da** und im Handbuch.
6. **Browser-Stimmen bleiben der Standard** und der Rückfall (heutige Sprachausgabe von docHeinz). Nichts bricht, wenn kein Schlüssel da ist.
7. **Keine neuen Knöpfe im Heinz Chat.** „Antworten vorlesen“ ist höchstens eine Einstellung, kein Knopf (nur nach Rückfrage, Schritt 4).

## Schritte (nach jedem Schritt Zwischenstand an den Entwickler)
### Schritt 0: Prüfen, vorlegen, Hörprobe vorbereiten
- Unbelegte Punkte klären und in `docs/SCHNITTSTELLEN.md` (Abschnitt Sprache) festhalten: Deutsch-Qualität je Modell, Preis je Anfrage, **CORS** vom Browser (OpenRouter, Google), ob die Sprach-Endpunkte `provider.zdr` einhalten und ob dann noch ein Klonmodell übrig ist, Streaming bei OpenRouter, Google: Preise, Gebiete, Bedingungen der Replikation, erneutes Verwenden derselben Clips nach Ablauf eines `voicekey`.
- Ablage der Stimmen vorlegen (Anlehnung an `lib/shared/medien.js`, Grenzen des Speichers am Handy), Zuschnitt der Seite „Stimmen“ und der Grundfunktion. **Dem Entwickler vorlegen, bevor gebaut wird.**
- Ist ein Dienst per Browser nicht erreichbar (CORS), braucht er einen Server-Durchreicher (`server.py`, per POST, Tablet sperrt ihn automatisch): erst fragen.

### Schritt 1: Grundfunktion „Sprechen“ und Seite „Stimmen“ (Browser-Stimmen)
- `HeinzProviders.speak(voice, text, opts)` und `HeinzProviders.voices()`; Platz `tts` in `capabilities.json` mit Beleg statt „vermutet“; Adapter „Browser“.
- Neues Werkzeug `tools/stimmen/` (`tool.json`, Bereich „Einrichten“, Hub-Eintrag nur als Mini-Commit nach Rückfrage): Liste der Stimmen, Test mit Beispielsatz, Löschen, Auswahl der Standardstimme. EN und DE.
- docHeinz auf `speak()` umstellen **nur nach Rückfrage** (fremdes Modul), sonst Schnittstelle dokumentieren.

### Schritt 2: Aufnahmeassistent
- Aufnahme im Browser (`getUserMedia`, `MediaRecorder`; läuft auf `localhost` als sicherer Kontext), Umwandlung in 24 kHz mono 16 Bit WAV, Pegelanzeige, Rauschwarnung, Länge je Clip (10 bis 30 s), bis zu 3 Clips, **Textvorlagen zum Vorlesen** (erfundene Sätze, abwechslungsreich: Aussage, Frage, Pausen), Abhören, Wiederholen. Ablage nach Beschluss 2.
- Mit Mikrofon nur am Handy prüfbar: Handytest vorbereiten, nicht als geprüft ausgeben.

### Schritt 3: Adapter OpenRouter (Weg B) mit Hörprobe
- Adapter nach Beschluss 3, Endpunktprüfung auf Klonfähigkeit, Zwischenspeicher, Kostenhinweis, Tagesgrenze, Kennzeichnung „KI-Stimme“. Tests mit **simuliertem Server** (Route auf `openrouter.ai/api/v1/audio/speech`); Wiedergabe von `pcm` und `mp3`.
- **Hörprobe auf der Seite:** derselbe Satz mit derselben Aufnahme in mehreren Modellen nacheinander, dazu **20 s gegen mehr Aufnahme (bis 2 Minuten)**; der Entwickler hört am Handy und wählt. Ergebnis (Modell, Dauer, Eindruck, Preis) trägt der Entwickler ein; Root überträgt es in `docs/OLLAMA_UND_MODELLE.md` oder `SCHNITTSTELLEN.md`.

### Schritt 4: Adapter Google (Weg A) und Verbraucher
- Adapter Gemini nach Beschluss 3 mit Einwilligungsaufnahme (fester Satz, Anzeige im Assistenten), speichern oder zustandslos mit automatischer Erneuerung, Löschen auch beim Dienst.
- Verbraucher anbinden **nach Rückfrage und einzeln**: Companions und Szenenwerkstatt (Stimme je Figur), docHeinz, Heinz Chat als Einstellung.

## Nicht in diesem Auftrag
Lokales Training (Piper o. Ä.) und alles, was einen PC braucht; dauerhafte Stimmen beim Dienst als Ersatz für die lokale Aufnahme; Sprecherkennung; Spracheingabe; Stimmen anderer ohne Zustimmung; Filterumgehung; Nachahmen bekannter Personen.

## Abschluss
Tests grün (`bash tests/run_all.sh`), `ENTWICKLUNGSVERLAUF.md`, `STAND.md`, `TECHNIK.md` (Stimmen-Ablage, Mauer, Kostenhinweis, Fallstricke der Aufnahme) und Handbuch (Seite Stimmen; Hinweis, dass die Aufnahme bei Weg B mit jeder Anfrage das Gerät verlässt) ergänzen, Zeile unter „Aktive Arbeit“ entfernen. Sag dem Entwickler, was am Handy zu prüfen ist (Mikrofonerlaubnis, Aufnahme, Hörprobe, Löschen, ohne „Online erlauben“, Kostenhinweis) und dass bis dahin alles nur simuliert getestet ist.
