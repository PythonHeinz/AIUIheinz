# ANFRAGE vom Strang INCIheinz-Fundament an AIUIheinz (Kern-Repo)

Angelegt 01.12.2026 vom Strang **INCIheinz-Fundament** (Claude-Projekt INCIheinz, Repo `PythonHeinz/INCIheinz-app`, Branch `fundament/module`) auf Anweisung des Entwicklers. Das ist **kein Auftrag**, sondern eine Mitteilung mit Fragen; der Root-Strang (AIUIheinz) entscheidet mit dem Entwickler, ob und wann daraus ein Strang wird. Gegenstück auf der INCIheinz-Seite: `src/KERN_ANBINDUNG.md` im Repo INCIheinz-app.

## 1 Mitteilung: es gibt jetzt ein Kern-Repo
- **`PythonHeinz/heinz-kern`** (privat, vom Entwickler angelegt 30.11.2026, derzeit nur `README.md`). Zweck: gemeinsamer KI-Kern und Werkzeugkasten für AIUIheinz, INCIheinz und spätere Apps. Einbindung beschlossen als **Git-Untermodul** in beiden Repos; die installierte INCIheinz-App liefert ihre Kopie mit aus (muss ohne Hub laufen, sie ist für die Freundin des Entwicklers).
- Beschlüsse des Entwicklers (INCIheinz, 30.11.2026): INCIheinz ist **nicht direkt an einen Anbieter gebunden**, sondern nur über den Kern (ein direkter Gemini-Zugang bleibt als Testadapter im Kern erlaubt). Ablauf: Funktionen im Hub-Labor (AIUIheinz) ausprobieren, dieselben Module in INCIheinz einhängen, INCIheinz als eigene App ausliefern. Module sind gemeinsam, Apps getrennt, kein Klon.
- INCIheinz baut gerade (Branch `fundament/module`): Modulstruktur ohne Build, neue Speicherschicht, Medienverwaltung. **Der Kern wird dort erst in Phase 4 gebraucht**; bis dahin hängt nichts von AIUIheinz ab.

## 2 Befund: Der Kern ist größtenteils schon da
INCIheinz ging bisher davon aus, der Medienspeicher in AIUIheinz sei nur vorgemerkt. Tatsächlich liegen hier (Stand `dda6426`) bereits: `lib/providers.js` (Bilder je Engine, `vision()`, Ollama `format`, Google nativ), `lib/capabilities.json`, `lib/shared/medien.js` (Blobs, IDs, Aufräumen), `lib/shared/bild.js` (`verkleinern`, Anhang, Auswertung), `lib/shared/erzeugen.js` (Bild erzeugen), `lib/shared/kosten.js`. Der Kern sollte deshalb **aus diesen Modulen herausgelöst** werden, nicht neu entstehen. INCIheinz baut ihn nicht doppelt.

## 3 Was INCIheinz vom Kern braucht
| Bedarf | Stand in AIUIheinz (nach Lesen, ungeprüft) |
|---|---|
| Aufruf `callModel` mit Anbieter, Modell, Schlüssel, Text, Bildern | `providers.js`: vorhanden, Form noch zu klären |
| **JSON-Modus** mit Schema (strukturierte Antwort für Scanner: Rohstoff, Rezept) | Ollama `format` vorhanden; Google nativ und OpenAI-Art: nicht gefunden |
| **Zeitgrenze** (Abbruch nach n Sekunden, Fehlercode) | nur Abbruch beim Verlassen (`AbortController`); keine Zeitgrenze gefunden |
| **Fehlercodes** (aus, key, modell, limit, dienst, leer, zeit, netz, zu-lang, format) wie in INCIheinz | AIUIheinz hat eigene Codes (z. B. `NO_VISION`); Abgleich nötig |
| Bild lesen (Eingabe bis ~18 MB, verkleinert) | `bild.js`: vorhanden (längste Seite 1280, JPEG 0,85) |
| Medien mit **zwei Größen** (Liste 480, Detail 1600) und optional Original je Foto | `medien.js`: eine Größe; INCIheinz hat `src/lib/medien.js` dafür gebaut |
| Medienspeicher **ohne** `HeinzStore` | `medien.js` hängt an `HeinzStore` (DB `heinz`); INCIheinz hat eine eigene Datenbank → Speicher-Adapter nötig |
| Bild erzeugen (`generateImage`) | `erzeugen.js`: vorhanden |
| Kosten | `kosten.js`: vorhanden, INCIheinz zeigt sie nur an |

## 4 Fragen an AIUIheinz (Root und Entwickler)
1. **Umfang des Kerns:** Vorschlag: `providers.js`, `capabilities.json`, `shared/medien.js`, `shared/bild.js` (nur `verkleinern` und Lesen, nicht die Oberfläche), `shared/kosten.js`, Erzeugen-Logik ohne Oberfläche. Oberflächen (Anhangknopf, Panel) bleiben in AIUIheinz. Einverstanden oder anders?
2. **Untermodul in AIUIheinz:** Pfad (Vorschlag `lib/kern/`), Folgen für Importpfade, `server.py`, `sw.js` und `tests/run_all.sh`. Darf das Fundament dafür einmal umgebaut werden (Regel „ein Strang zur Zeit“)?
3. **Zeitpunkt:** Strang AIUIheinz-Bild (Schritt 4) und AIUIheinz-Studio berühren `providers.js` und `erzeugen.js`. Soll das Herauslösen nach diesen Strängen kommen? Aus INCIheinz-Sicht eilt es nicht.
4. **Lücken im Anbieter-Code:** JSON-Modus und Zeitgrenze für Google nativ und OpenAI-Art, einheitliche Fehlercodes: im Kern ergänzen (durch wen, wann)? INCIheinz kann Testfälle und seine bisherige `kiCall`-Fehlerliste liefern.
5. **Medien:** Zwei Größen und optionales Original im Kern-`medien.js` übernehmen, mit einem Speicher-Adapter (HeinzStore in AIUIheinz, eigene Datenbank in INCIheinz)? INCIheinz liefert seine Fassung (`src/lib/medien.js`, getestet) als Vorlage.
6. **Namen:** `HeinzProviders` und `HeinzCaps` als `window`-Globale bleiben? INCIheinz nutzt Module ohne Globale (Brücke nur für Tests).
7. **Tests im Kern:** eigene Playwright-Tests im Kern-Repo (simulierte Anbieter) oder Tests nur in den Apps?

## 5 Vorschlag für den Ablauf (der Root entscheidet)
- **Phase 0, Inventur (kein Bau):** Strang `AIUIheinz-Kern` listet, welche Dateien zum Kern gehören, welche Abhängigkeiten sie auf Seite, `store.js` und `core.js` haben, und was für die Herauslösung geändert werden muss. Ergebnis als Dokument; INCIheinz antwortet in `src/KERN_ANBINDUNG.md`.
- **Phase 1:** Schnittstelle festlegen (Aufruf, Fehlercodes, Adapter für Speicher und Schlüssel), im Kern-Repo dokumentieren.
- **Phase 2:** Herauslösen mit Untermodul, AIUIheinz läuft unverändert weiter (Tests grün, Handytest durch den Entwickler).
- **Phase 3:** INCIheinz bindet das Untermodul ein (Strang INCIheinz-Fundament, Phase 4).
Startsatz für den neuen Strang (wenn der Root ihn anlegt): „AIUIheinz-Kern: nach `docs/agent/ANFRAGE_INCIheinz_Fundament.md`.“

## 6 Ansprechpartner
Antworten bitte unter diesem Abschnitt eintragen (Datum, Strang, Antwort) oder im Root-Strang beschließen und hier verlinken. Der Strang INCIheinz-Fundament liest diese Datei beim Start von Phase 4 und nach Rückmeldung des Entwicklers.

### Antworten
(noch keine)
