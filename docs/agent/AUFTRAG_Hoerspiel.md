# AUFTRAG Hörspiel (Strang AIUIheinz-Hoerspiel)

Angelegt 26.12.2026 im Root-Strang, Idee und Beschlüsse des Entwicklers vom selben Tag (Konzept im Gespräch besprochen, Entwickler 12:16 und 12:22: Sprache-Strang fertig). Startsatz: „AIUIheinz-Hoerspiel: nach `docs/agent/AUFTRAG_Hoerspiel.md`.“ Lies zuerst `docs/agent/AUFTRAG_Sprache.md` und den Stand des Strangs Sprache in `STAND.md` und `ENTWICKLUNGSVERLAUF.md`, `lib/shared/tts.js` (`anfrage`, `schaetze`, `gemerkt`, Tagesgrenze, `MAX_ZEICHEN`), `lib/shared/stimmen.js`, `tools/szenenwerkstatt/mod/aufbereiten.js` (Zerlegung in Erzähler, Regie, Dialog), `docs/agent/AUFTRAG_Szenenwerkstatt.md`, `TECHNIK.md` (Mauer „Online erlauben“, Speicher, Sicherung).

**Zuschnitt:** neues Werkzeug `tools/hoerspiel/` (nur dort bauen). Berührt zusätzlich **eine kleine Option in `lib/shared/tts.js`** (Fundament-Datei, nur ein Strang zur Zeit: vor Beginn „Aktive Arbeit“ lesen, eigene Zeile eintragen, pushen). Die **Szenenwerkstatt wird nur gelesen** (Import von `aufbereiten.js` und den gespeicherten Stücken); jede Änderung an ihr, auch ein Eintrag „Als Hörspiel“ in ihrer Ausgabe, **nur nach Rückfrage** beim Entwickler.

## Ziel (Entwickler 26.12.2026)
Ein Stück der Szenenwerkstatt mit **eigenen KI-Stimmen** vertonen (Erzähler und Figuren, optional Regie) und als **MP3** (mono) herunterladen, am Handy, ohne PC. Ein Stück darf beliebig lang sein, **höchstens etwa 60 Minuten**, bei Bedarf in mehreren Teilen. **Immer Hinweis auf Kosten, aber möglichst ohne Einschränkung für den Autor.**

## Beschlüsse
1. **Geschrieben wird weiter nur in der Szenenwerkstatt**; das Hörspiel ist ein reiner Audio-Export. **Auswahl:** eine einzelne Szene, mehrere gewählte Szenen oder das ganze Stück (alle Szenen der gewählten Linie in Lesereihenfolge, wie `aufbereiten(d, szenen, o)` sie erwartet). Besetzung und erzeugte Takes gelten je Stück und werden bei jeder Auswahl wiederverwendet. Eigenes Werkzeug, kein Tab der Szenenwerkstatt. Es liest Stücke und Szenen lesend und legt nichts in deren Daten ab; eigene Daten (Besetzung, Takes, Einstellungen) unter eigenen Schlüsseln (`heinz_hoerspiel_*`, Audio in IndexedDB).
2. **Rollen:** Erzähler, jede Figur, **Regie** als eigener Rollenplatz. Regie je Stück: **stumm**, **vom Erzähler gesprochen** oder **mit eigener Stimme**. Standard stumm.
3. **Besetzung:** je Rolle eine **eigene aufgenommene Stimme** (Seite „Stimmen“, bis zu 20), ein Modell aus `MODELLE` in `tts.js` und optional ein Tempo (nur wenn die Anfrage es nachweislich unterstützt, sonst weglassen, Schritt 0). Mehrere Rollen dürfen dieselbe Stimme mit verschiedenen Modellen nutzen. Besetzung wird **je Stück gespeichert**.
4. **Nur Stimmen, die eine Audiodatei liefern.** Browser- und Geräte-Stimmen (`speechSynthesis`) lassen sich nicht in eine Datei aufnehmen und kommen im Export **nicht** vor; sie sind für das Probehören einzelner Takes zulässig, nie für den Export. Das steht in der Besetzung klar da (Rolle ohne eigene Stimme = nicht exportierbar).
5. **Takes:** aus den Blöcken von `aufbereiten.js` in Lesereihenfolge. Benachbarte Zeilen **derselben Rolle** werden zu einem Take zusammengefasst, **höchstens etwa 600 Zeichen**, nie über `MAX_ZEICHEN` (2000), geschnitten an Satzenden. Text in **runden Klammern** (Regieanweisung wie `(leise)`) wird standardmäßig nicht gesprochen (Schalter); `[pause:1.5]` wird zu Stille. Der Wortlaut des Autors bleibt sonst, wie er ist.
6. **Zwischenspeicher je Take** (Schlüssel aus Text, Stimme, Modell, wie in `tts.js`), jeder Take **einzeln abspielbar, neu erzeugbar und mit Wiederholen-Knopf bei Fehler**. Ein Netzwerkfehler verwirft nie den bisherigen Fortschritt. Abbrechen und später **fortsetzen** (auch nach App-Neustart) ist Pflicht. Der Zwischenspeicher gehört **nicht in die Sicherung**.
7. **Kosten:** Vor dem Rendern eine **Schätzung** nur für noch nicht gespeicherte Takes (`schaetze()`, Zeichen, ggf. je Teil), nach dem Rendern der **tatsächliche Wert**. Der Hinweis steht immer da, **blockiert aber nicht**. Die **Tagesgrenze** ist die eigene Einstellung des Entwicklers: wird sie überschritten, fragt die App **einmal je Stück** „Für dieses Stück fortfahren?“ (statt zu stoppen); dazu bekommt `anfrage` in `tts.js` eine Option (z. B. `ueberGrenze: true`), die weiter mitzählt. Ohne „Online erlauben“ kein Rendern.
8. **Datenschutz:** Bei Weg B (OpenRouter) geht die Referenzaufnahme mit **jedem** Take in die Cloud (1 bis 3 MB je Anfrage). Das steht vor dem ersten Rendern und im Handbuch; die Referenz wird so kurz gehalten, wie das Modell es zulässt.
9. **Kennzeichnung:** MP3-Tag mit Hinweis „KI-Stimmen“ (Kommentarfeld); optional eine gesprochene Vorspann-Zeile (Schalter, Standard aus). Keine Stimmen ohne Zustimmung der Person, wie in `AUFTRAG_Sprache.md` Beschluss 4.
10. **Mischen:** Stille zwischen den Takes (Standard etwa 400 ms bei Sprecherwechsel, etwa 800 ms vor und nach dem Erzähler und bei Szenenwechsel; global einstellbar). **Normalisierung** jedes Takes auf eine gemeinsame Ziellautstärke (RMS mit Begrenzer), damit es keine Lautstärkesprünge zwischen Stimmen und Modellen gibt.
11. **Export als MP3, mono, clientseitig und Take für Take** (dekodieren, normalisieren, kodieren, Stück anhängen, Speicher freigeben); das ganze Stück liegt nie als Float32 im Speicher. Länge bis etwa 60 Minuten, Datei grob 30 bis 45 MB. **Teile** optional an **Kapitelgrenzen** (nie mitten in einer Szene); bei längeren Stücken schlägt das Werkzeug Teile vor, Standard eine Datei. Fortschritt „Take X von Y“ und „Exportiere MP3 …“, Abbrechen-Knopf.
12. **Bildschirm bleibt an** (Wake Lock) während des Renderns, sonst stoppt der Browser die Arbeit; Hinweis, wenn der Browser den Wake Lock nicht gewährt.
13. **Oberfläche:** mobile-first, drei Karten: **1. Stück und Besetzung**, **2. Takes** (Einzel-Play, Neu erzeugen, Wiederholen), **3. Export** (Einstellungen, Kosten, Teile, Download). Dunkles Design und Designregeln wie die anderen Werkzeuge (`docs/DESIGN.md`), EN und DE. Zerstörende Aktionen („Alle erzeugten Takes verwerfen“) mit sichtbarer Rücknahme (Rückgängig-Leiste) oder Bestätigung.

## Schritte (nach jedem Schritt Zwischenstand an den Entwickler)
### Schritt 0: Prüfen und vorlegen
- Was bietet `tts.js` wirklich (Zwischenspeicher-Schlüssel, `gemerkt`, Fehlercodes, Rückgabe), und wie wird die Option `ueberGrenze` eingebaut, ohne die Tagesgrenze der anderen Verbraucher zu ändern?
- **MP3-Kodierer:** `lamejs` ins Repo legen (offline, ohne Build; **Lizenz LGPL gegen die Projektlizenz prüfen**) oder eine Alternative über WebCodecs (AAC/M4A) nur, wenn MP3 so nicht geht. Entwickler wünscht **MP3**. Läuft er auf dem Pixel schnell genug (60 Minuten in vertretbarer Zeit)?
- Unterstützt die Anfrage `speed`? Dekodieren großer MP3 mit `decodeAudioData`/`OfflineAudioContext` am Handy: Speicher und Zeit messen (simuliert, dann am Gerät).
- Wie werden Stücke der Szenenwerkstatt gelesen (Datenschlüssel, Austauschschnittstelle `AUFTRAG_Austausch.md`), ohne deren Module zu ändern?
- Zuschnitt der drei Karten und der Besetzung **dem Entwickler vorlegen, bevor gebaut wird**.

### Schritt 1: Werkzeug, Stück wählen, Besetzung, Take-Liste
- `tools/hoerspiel/` mit `tool.json` (Hub-Eintrag nach Beschluss des Entwicklers, Bereich Werkzeuge), Auswahl (Szene, mehrere Szenen oder ganzes Stück), Rollenerkennung, Besetzung je Stück, Zerlegung in Takes nach Beschluss 5, Schätzung der Zeichen und Kosten. Noch kein Rendern.

### Schritt 2: Rendern, Zwischenspeicher, Einzelsteuerung
- Takes nacheinander erzeugen, einzeln abspielen, neu erzeugen, wiederholen; Fortschritt, Abbrechen, Fortsetzen, Wake Lock, Tagesgrenze mit Rückfrage und Option in `tts.js`. Tests mit **simuliertem Server** (Route auf `openrouter.ai/api/v1/audio/speech`): Fehler bei einem Take, Abbruch und Fortsetzen, Grenze überschritten.

### Schritt 3: Mischen und MP3-Export
- Pausen, Normalisierung, Take-weises Kodieren, Teile an Kapitelgrenzen, MP3-Tag, Download. Test mit erzeugten Sinus- und Rauschdateien (Länge, Lautstärke, keine Lücken, Dateigröße); Hörprüfung nur am Handy.

### Schritt 4: Handytest und Handbuch
- Handytest vorbereiten (Besetzung mit mindestens zwei Stimmen, Stück mit Erzähler, einzelnes Neu-Erzeugen, Abbruch und Fortsetzen, Export, MP3 im Player, langes Stück). Handbuch-Seite; Hinweis auf Cloud-Weg der Referenzaufnahme.

## Nicht in diesem Auftrag
Musik, Geräusche, Mehrspur und Mixer; Stimmen ohne Audiodatei (Browser) im Export; Einbau eines Knopfs in die Szenenwerkstatt (nur nach Rückfrage); Weg A (Google); Veröffentlichung oder Teilen der MP3 über andere Wege als den Download; Videos.

## Abschluss
Tests grün (`bash tests/run_all.sh`), `ENTWICKLUNGSVERLAUF.md`, `STAND.md`, `TECHNIK.md` (Speicher der Takes, Wake Lock, Kodierer und Lizenz, Option in `tts.js`) und Handbuch ergänzen, Zeile unter „Aktive Arbeit“ entfernen. Sag dem Entwickler, was am Handy zu prüfen ist, und dass bis dahin alles nur simuliert getestet ist.
