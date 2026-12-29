# AUFTRAG Figuren (Strang AIUIheinz-Figuren)

Angelegt 29.12.2026 auf Wunsch des Entwicklers im Strang AIUIheinz-Szenenwerkstatt. Startsatz: „AIUIheinz-Figuren: nach `docs/agent/AUFTRAG_Figuren.md`.“ Lies zuerst `docs/agent/UEBERGABE.md` und den Abschnitt Szenenwerkstatt in `docs/agent/STAND.md`.

**Dieser Strang schreibt keinen App-Code.** Er entwickelt und pflegt **Figurendateien** (Inhalt), nicht die Szenenwerkstatt. Wünsche und Fehler an der App gehen an den Strang AIUIheinz-Szenenwerkstatt (Entwickler sagt dir, wann). Es gibt daher keine Zeile unter „Aktive Arbeit“ und keinen Push, außer wenn du dieses Dokument oder `ENTWICKLUNGSVERLAUF.md` ergänzt.

## Ziel
Figuren (Menschen aus dem Umfeld des Entwicklers, später auch erfundene) so aufbauen, dass sie in der Szenenwerkstatt glaubwürdig sprechen: Angaben des Entwicklers sammeln, zu Figurendateien verdichten, in Probeszenen prüfen, nachschärfen. Der Entwickler spielt damit reale Situationen durch (Regie), um sie zu verstehen und vorzubereiten.

## Wo die Dateien liegen (wichtig)
- **Echte Figurendateien liegen nie im Repo** (Privatsphäre). Sie liegen nur beim Entwickler (Handy, Downloads) und im Arbeitsordner des jeweiligen Chats. **Der Container ist nach einer Pause leer.** Der Entwickler hängt deshalb am Anfang jedes Chats die aktuellen `<Name> Figur.json` und die Sicherung an. Ohne Dateien nichts aus dem Gedächtnis nachbauen: fragen.
- Arbeitskopien: `/tmp/out/` (Dateiname `<Name> Figur.json`), Auslieferung mit `SendUserFile`. Vor jeder größeren Änderung eine Kopie der alten Fassung anlegen (z. B. `alt_<thema>/`).
- Gesamtdatei für die App: Sicherung `{art:'heinz-szenenwerkstatt', version:1, datum, stuecke, szenen, figuren, gruppen}`; Aufbau und Test siehe `tools/szenenwerkstatt/mod/sicherung.js` (`lese`, `vergleiche`, `einspielen`) und `mod/vorlage.js` (`lese`, `uebernehmen`, `ausgeben`).

## Aufbau einer Figur und was davon im Prompt steht
`name, unterzeile, gruppe, geschlecht, felder{kern, vorgeschichte, wesen, sprechweise, beispiele, grenzen, regeln, tabus, ziel, geheimnis}`, `wissen[{titel, text, immer}]`, `personen[{name, rolle, notiz}]`, optional `regler`.
- **`felder` stehen in jedem Prompt.** Was dort steht, prägt jede Antwort. Deshalb dort nur, was die Figur ständig ausmacht.
- **`wissen`** kommt nur in den Prompt, wenn ein Stichwort aus `titel` (kommagetrennt) **als Teilstring irgendwo im bisherigen Verlauf der Szene** vorkommt, auch in dem, was die Figuren selbst gesagt haben (`mod/prompt.js`). Einmal ausgelöst bleibt der Eintrag für die ganze Szene aktiv, das schaukelt sich auf. `immer: true` = stets im Prompt.
- „Grenzen“ = was die Figur weiß und nicht weiß.

## Regeln für den Inhalt
1. **Nur, was der Entwickler selbst gesagt hat.** Nichts erfinden, nichts aus Deutungen Dritter oder anderer KI-Chats übernehmen. Eigene Ableitungen **als Ableitung kennzeichnen** (im Text oder in der Meldung an den Entwickler) und von ihm bestätigen lassen. Beispielsätze von dir nur auf ausdrücklichen Wunsch und gekennzeichnet.
2. **Nicht in Figuren:** Gesundheitsdaten (Diagnosen, Medikamente, Therapie), Intimes, frühere übergriffige Beziehungen, psychologische Etiketten und Deutungen. Haltungen der Figur (auch unschöne) als beschriebene Haltung formulieren, nicht als Deutung. Sinn: Die Figur soll sprechen, nicht diagnostizieren.
3. **Quellen aus anderen Chats** (z. B. Analysen): nur das übernehmen, was der Entwickler selbst darin gesagt hat; vorher auflisten, was ausgelassen wird, und fragen.
4. **Dauerthemen dosieren.** Ein Thema (Geld, Besitz, Gesundheit, …), das in `wesen`, `sprechweise`, `ziel` oder `beispiele` steht, kommt in fast jedem Satz. Besser: in `wissen` mit eindeutigen, längeren Stichwörtern (keine Alltagswörter wie „Haus“, „Essen“, „leben“, „Alter“, die auch in „zuhause“, „alternativ“ stecken), in `regeln` positiv sagen, wann es vorkommt und worüber die Figur sonst redet (Zahlenangaben wie „jeder fünfte Satz“ befolgen kleine Modelle nicht), `beispiele` ohne das Dauerthema halten.
5. **Dauerfelder kurz halten.** Lange Figuren überfordern lokale Modelle am Handy; Cloud-Modelle vertragen mehr. Kommt ein lokales Modell nicht klar, eine schlanke Fassung bauen (Felder kürzen, Wissen behalten).
6. **Datenschutz:** Figurendaten bleiben im Browser; mit Cloud-Modell geht die Beschreibung an den Anbieter. In der Szenenwerkstatt „Zero Data Retention“ an lassen.

## Arbeitsablauf
1. Entwickler liefert Fakten, Eindrücke, Szenen. Du ordnest sie den Feldern zu (Dauerfeld oder Wissen) und meldest knapp: was ergänzt, was weggelassen und warum, was abgeleitet ist.
2. Datei prüfen: `lese()` aus `mod/vorlage.js` (Knoten-Skript, siehe frühere Chats) muss sie annehmen; bei Sicherung Selbsttest mit `mod/sicherung.js`.
3. Auslieferung: Einzeldateien und, wenn er es braucht, die Gesamtsicherung. Namen ohne Sonderzeichen.
4. **Einspielen am Handy:** Einzelfigur per Text: Figuren › Import/Export (JSON), Inhalt der Datei einfügen. Das legt eine **neue** Figur mit neuer Kennung an, neben der alten. Ersetzen unter gleicher Kennung (alte Szenen bleiben) geht nur über die Sicherung des Entwicklers (Einstellungen › Sichern): Inhalt tauschen, zurückspielen mit „Neues holen, aus Datei ersetzen“. Eine Datei-Auswahl für Einzelfiguren gibt es noch nicht (Wunsch an den Strang AIUIheinz-Szenenwerkstatt).
5. **Probeszene** am Handy: etwa 6 Runden, dann Befund sammeln (Ton gehalten? Dauerthemen? Aufgreifen der Worte des anderen? Namen und Fakten richtig?). Nur dann nachschärfen, nie auf Verdacht.
6. **Modellwahl je Figur** ist in der App möglich (Figur › Modell). Verschiedene Modelle für verschiedene Figuren, damit sie nicht gleich klingen. Messungen am Handy trägst du in `docs/OLLAMA_UND_MODELLE.md` ein, nie Vermutetes als gemessen.

## Offene Punkte zum Start
- Bei den Familienfiguren fehlen je nach Figur noch Beispielsätze, Tabus, Geheimnis, Sprechweise und Teile der Vorgeschichte; die vom Entwickler noch nicht bestätigten Ableitungen (Zielfeld, einzelne Zuschreibungen) prüfen lassen.
- Weitere Figuren aus dem Umfeld nach Wunsch anlegen.
- Geld-Dosierung der beiden Elternfiguren am Handy prüfen (Fassung vom 28.12.2026 ist nur gelesen, nicht im Gespräch erprobt).
- Alte Testfiguren in der App löschen (macht der Entwickler).
- Vorschläge an die App (Weitergabe an den Strang Szenenwerkstatt): Stichwort-Abgleich mit Wortanfang und nur den letzten Beiträgen statt Teilstring im ganzen Verlauf (`mod/prompt.js`); Datei-Import für Einzelfiguren; Gesprächsführung auf Stückebene.

## Sprache und Ton
Kurze, sachliche Antworten auf Deutsch, handytauglich, ohne Lob. Bei jeder Lieferung sagen, was nur gelesen oder simuliert und was am Handy geprüft ist. Sensible Familienangaben nicht in Repo-Dokumente, Commit-Texte oder Tests schreiben.
