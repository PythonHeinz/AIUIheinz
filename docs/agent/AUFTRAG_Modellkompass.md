# AUFTRAG Modellkompass (Strang AIUIheinz-Modellkompass)

Angelegt 21.12.2026 im Root-Strang nach Skizze des Entwicklers. Startsatz: „AIUIheinz-Modellkompass: nach `docs/agent/AUFTRAG_Modellkompass.md`.“ Lies zuerst `docs/agent/NEUES_WERKZEUG.md`, `docs/MODULE.md`, `docs/DESIGN.md`, `docs/agent/TECHNIK.md`, `docs/MODELLQUELLEN.md`, `docs/SCHNITTSTELLEN.md`, `lib/capabilities.json`, `tools/models/` (Blatt je Modell, nur lesen) und `docs/agent/AUFTRAG_Modelle.md`.

**Zuschnitt:** eigenes Werkzeug `tools/modellkompass/` in der Rubrik **Einrichten** (neben Einstellungen, Konfigurationen, Modelle). Der Hub-Eintrag (`index.html`, Liste `setup`) ist die einzige Fundament-Änderung: **Mini-Commit am Ende mit Rückfrage**, wie beim Auftrag Filter. `lib/providers.js` nur lesend (Modelllisten gibt es dort schon). Läuft neben anderen Strängen, solange die Dateien verschieden sind; „Aktive Arbeit“ prüfen.

## Ziel (Entwickler 21.12.2026)
Der Nutzer verliert bei Hunderten von Modellen (Text, Bild, später 3D) den Überblick. Der Kompass hilft bei der **Auswahl**, nicht beim Durchprobieren: Er soll sagen, **mit welchen Modellen es sich lohnt zu testen** und welche für einen Zweck von vornherein ausscheiden.

## Aufbau der Seite
1. **Oben die Filterleiste** (Chips, am Handy quer scrollbar, „Mehr Filter“ klappt aus). Anwendungsfeld und Eigenschaften, mehrere kombinierbar. Dazu Suche nach Namen.
2. **Mitte: Modellliste je Vermittler** (ausklappbar, mit Anzahl der Treffer; nur Vermittler, deren Liste geladen ist). Je Zeile: Name, Art, Kurzerklärung, die wichtigsten Eckdaten, Herkunft der Angaben.
3. **Unten die Empfehlung** (feste Leiste oder Fenster am Handy): **die besten 5 Modelle für die gewählten Filter**, mit „Warum“ je Modell (siehe Regeln). Gibt es keine belastbare Rangfolge, steht dort das auch, statt eine Rangfolge zu erfinden.

## Filter (Vorschlag des Roots, mit den Wünschen des Entwicklers)
- **Anwendungsfeld:** Prosa und Geschichten, Gedichte und Lyrik, Rollenspiel und Figuren (Companions), Code, Übersetzen, Zusammenfassen und Lesen langer Texte, Werkzeug- und JSON-Ausgabe (feste Schemas), Denken und Rechnen, Bilder erzeugen, Bild lesen, Sprache (Eingabe und Ausgabe), Einbettung und Suche. Später 3D.
- **Inhaltsfilter:** „Anbieter filtert Inhalte“ ja / nein / unbekannt. Nur als **Angabe mit Herkunft** (Anbieterfeld, Etikett der Gemeinschaft), nie als Zusage; die Seite sagt dazu, dass die Nutzungsbedingungen des Anbieters gelten. Der Kompass hilft nicht, Filter zu umgehen.
- **LoRA-fähig** (Bildmodelle; Anbieter, die `loras` annehmen, siehe `AUFTRAG_Bild_LoRA.md`).
- **Herkunft und Datenschutz:** Lokal / Cloud; EU oder Schweiz / außerhalb; Datenschutzstufe (Beschluss 10.11.2026 in `MODELLQUELLEN.md`), Zero Data Retention ja/nein/unbekannt.
- **Kosten:** kostenlos, Preis je Million Token oder je Bild, Obergrenze.
- **Gerät:** passt auf mein Gerät (nur für Lokale, nach Größe und eigener Messung).
- **Eigenschaften:** Deutsch (laut Anbieter), Denken, Bild als Eingabe, Kontextfenster ab …, Tempo, Lizenz, neu / wird abgekündigt.
- **Meine Liste:** gemerkt, zuletzt benutzt, mit eigener Note.
- **Vermittler** als eigener Filter.

## Beschlüsse und Regeln
1. **Online erlauben:** Das Laden der Listen und aller Live-Angaben läuft nur mit „Online erlauben“ (Mauer in `lib/providers.js`). **Vorschlag zur Entscheidung des Entwicklers:** Die zuletzt geladenen Daten bleiben mit Datum auf dem Gerät und sind auch offline sichtbar, sonst wäre die Seite ohne Netz leer; lokale Modelle erscheinen immer. Ohne Online und ohne Kopie zeigt die Seite den Grund.
2. **Jede Aussage trägt ihre Herkunft** und ihren Stand: *Anbieterangabe*, *Fremdquelle (Name, Datum)*, *eigener Test*, *Vermutung*. Keine Aussage ohne Herkunft.
3. **Ausschlüsse sind belastbar, Eignung nicht automatisch:** Kein Bildeingang, zu kleines Kontextfenster, kein JSON-Modus, nicht für das Gerät geeignet: aus Daten ableiten. „Gut für Lyrik“ lässt sich nicht aus Eckdaten ableiten: nur aus Fremdquellen nach Aufgabe, Herkunft angeben, oder aus eigenen Tests.
4. **Empfehlung (Top 5) nachvollziehbar, keine Blackbox:** erst harte Filter (alles, was nicht passt, fällt heraus), dann die Reihenfolge nach offengelegten Kriterien (Fremdquelle zur Aufgabe, falls vorhanden; eigene Erfahrung; Preis; Tempo). Je Modell steht „Warum“. Fehlt die Datenbasis für das Anwendungsfeld, lautet die Meldung „keine belastbare Rangfolge“ und die Liste wird nach Preis oder Größe sortiert, deutlich so gekennzeichnet. **Keine eigene Gesamtnote.**
5. **Erklärtexte nur aus der Beschreibung des Anbieters** oder einer Fremdquelle; wenn ein Modell sie kürzt, gilt „KI-Zusammenfassung“ als Kennzeichnung, und es wird nichts aus dem Gedächtnis ergänzt (Unwahres wäre hier schlimmer als nichts).
6. **Von Hand geprüfte Liste** (kleiner Satz, etwa 30 Modelle, im Repo, mit Stand und Quelle) für Urteile wie „empfohlen für …“; alles andere ist „ungeprüft“. Preise und Fähigkeiten kommen live aus den Listen der Anbieter, soweit sie sie liefern.
7. **Meine Erfahrung** (Note, Notiz, Merkliste, Messwerte vom Gerät) nur lokal, kein zentrales Bewertungssystem, nichts verlässt das Gerät.
8. Schlüssel nur in `heinz_keys`; für Anbieter, deren Liste einen Schlüssel braucht, wird sie nur mit Schlüssel geladen. Der Schlüssel erscheint nie in Adressen oder Protokollen.

## Schritte (nach jedem Schritt Zwischenstand an den Entwickler)
### Schritt 0: Prüfen und vorlegen
- Welche Felder liefern die Listen der Anbieter, die `lib/providers.js` schon lädt (Name, Beschreibung, Kontext, Preise, Ein- und Ausgabearten, Parameter, Datum)? Was steht schon in `lib/capabilities.json` und im Blatt je Modell (`tools/models/`)? Fehlendes festhalten, **nichts doppelt bauen**.
- **Fremdquellen für Aufgaben-Rangfolgen:** Welche öffentlichen Ranglisten (z. B. Arena-Kategorien, unabhängige Indizes, Beliebtheit bei Anbietern) bieten ihre Daten **maschinenlesbar, mit erlaubter Nutzung und aus dem Browser abrufbar** an? Das nicht raten: lesen, testen (CORS im Browser, Nutzungsbedingungen), Ergebnis mit Quelle und Datum in `docs/MODELLQUELLEN.md` eintragen. Gibt es keine, bleibt Stufe 2 bei „eigener Test“.
- Zuschnitt und Filterliste dem Entwickler **vorlegen, bevor gebaut wird**.

### Stufe 1: Kompass aus den vorhandenen Daten
- Seite nach den Bausteinen von `DESIGN.md` (EN und DE, 426 × 803 und 426 × 400, Hell und Dunkel), Filterleiste, Liste je Vermittler, Empfehlung, Merkliste und Note.
- Aufgabenmarken und Ausschlüsse aus Daten und Regeln (Code), Datenschutz- und Herkunftsangaben je Vermittler aus einer kleinen Tabelle im Repo (Quelle und Stand je Eintrag).
- Die von Hand geprüfte Liste (Beschluss 6) mit dem Entwickler abstimmen, **keine Behauptung ohne Quelle**.
- Tests mit simulierten Listen (OpenRouter-, Google-, OpenAI-Stil); Filter, Ausschlüsse, Reihenfolge der Empfehlung, „keine belastbare Rangfolge“, Offline mit Kopie, ohne „Online erlauben“, Schlüssel nie in Adressen.

### Stufe 2: Fremdquellen und Aktualisierung
- Nur, wenn Schritt 0 brauchbare Quellen ergeben hat: Rangfolgen je Aufgabe als Fremdangabe mit Quelle und Datum, Aktualisierung bei Start der Seite (höchstens einmal je Tag, abschaltbar).
- Eigene Tests als Datenquelle: Ergebnisse der Prüfreihen im Dashboard (Tempo, Trefferquote) mit Modellname anzeigen, wo vorhanden.

## Ergänzung 21.12.2026 (Entwickler): Parameter-Hilfe und Request-JSON
Der Kompass erklärt dem Nutzer, **was er selbst einstellen kann und was fest ist**, und dient zugleich als allgemeine Hilfe „welcher Wert steht wofür“.
- **Abschnitt „Was du einstellen kannst“** am gewählten Modell: jeder Parameter und jeder Wert des **Request-JSON** (das vollständige JSON, das mit dem Prompt gesendet wird und das der Nutzer im Dashboard ansehen und überarbeiten kann; Begriff in `BEGRIFFE.md` aufnehmen). Je Eintrag: Name, was er bewirkt, Wertebereich, Vorgabe, **Zustand** (einstellbar, fest, ignoriert, Servereinstellung, vom Code gesetzt) und **Herkunft** (belegt, Drittquelle, vermutet).
- **Allgemeine Hilfe:** eigene Ansicht „Werte erklärt“ (auch ohne gewähltes Modell) mit einer Kurzerklärung je Parameter, EN und DE, und dem Hinweis, wann sich eine Änderung lohnt. Texte nur aus `docs/SCHNITTSTELLEN.md` und `lib/capabilities.json` abgeleitet, mit Quelle; nichts aus dem Gedächtnis ergänzen (Regel 5).
- **Datenbasis:** `lib/capabilities.json` (`parameters`, Zustand je Engine und Modell) über `tools/models/blatt.js`, nichts doppelt bauen. Felder des Request-JSON, die dort fehlen (z. B. Custom Overrides), **zuerst im Dashboard-Code lesen** (nur lesen, nichts ändern) und dem Entwickler als Lücke melden.
- **Zeitpunkt:** Schritt 0 um das Erfassen der Request-JSON-Felder erweitert; gebaut wird erst nach Freigabe des Entwicklers.

## Nicht in diesem Auftrag
Zentrale Nutzerbewertungen, Konto oder Server des Entwicklers, Modelle laden oder installieren (bleibt im Modellmanager), eigene Gesamtnote, Hilfe beim Umgehen von Inhaltsfiltern, 3D-Modelle (Datenfelder offen halten, aber nicht bauen).

## Abschluss
Tests grün (`bash tests/run_all.sh`), `ENTWICKLUNGSVERLAUF.md`, `STAND.md`, `docs/MODULE.md`, `MODELLQUELLEN.md` und `TECHNIK.md` ergänzen, Zeile unter „Aktive Arbeit“ entfernen. Sag dem Entwickler, was am Handy zu prüfen ist (mit und ohne „Online erlauben“, Filter, Empfehlung) und dass bis dahin alles nur simuliert getestet ist.
