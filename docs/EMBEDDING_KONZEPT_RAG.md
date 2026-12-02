# Mini-RAG: Wissen einbinden, zum Lernen und zum Benutzen (Konzeptentwurf, Strang AIUIheinz-Embedding)

Stand: 02.12.2026, Entwurf nach Vorgabe des Entwicklers (17:06). **Nichts gebaut, nichts gemessen.** Ergänzt `EMBEDDING_PHASE0.md` (Zahlen, Modelle, Messplan). Der Schalter „Suche nach Bedeutung“ auf der Seite Frag Heinz gehört **dem Strang KIHilfe**, nicht diesem Strang; hier steht nur, was der Baustein ihm anbieten muss.

## 1. Idee in drei Sätzen

Der Benutzer legt eine **Wissensquelle** an (Handbuch, T4-Wiki, Wikipedia-Auszug, **ein eigenes Lehrbuch als PDF**). Die App teilt sie in Stücke, macht daraus Vektoren und findet zu jeder Frage die passendsten Stücke. Die **lokale oder eine Cloud-KI** antwortet nur aus diesen Stücken und nennt Seite oder Kapitel. Weil jeder Schritt sichtbar ist, lernt der Benutzer nebenbei, wie Wissen an eine KI angebunden wird (RAG: erst suchen, dann antworten).

## 2. Die Pipeline und was der Benutzer jeweils sieht („Glasbox“)

| Stufe | Was passiert | Das sieht der Benutzer (Lernwert) |
|---|---|---|
| 1 Quelle | Datei oder Bestand wählen (PDF, Text, Markdown, Handbuch, Wiki) | Name, Größe, Seitenzahl |
| 2 Text holen | PDF → Text je Seite (nur Text-PDF; Scans über das Lesen per Foto wie docHeinz, später) | Vorschau des erkannten Texts; Warnung bei leerer Seite |
| 3 Teilen | Stücke von rund 1.200 Zeichen an Absatz-/Kapitelgrenzen, Seitenzahl und Überschrift merken | Liste der Stücke, Anzahl; Regler „Stückgröße“ (Erklärung: zu klein = ohne Zusammenhang, zu groß = unscharf) |
| 4 Einbetten | Modell macht aus jedem Stück einen Vektor, **Code speichert nur Zahlen, nicht den Text doppelt** | Fortschrittsbalken, Dauer, Größe des Index; Ein-Satz-Erklärung „Vektor = Ort im Bedeutungsraum“ |
| 5 Suchen | Frage → Vektor → ähnlichste Stücke, **plus Wortsuche**, Listen zusammenführen | Trefferliste mit Punkten je Verfahren („Wortsuche fand A, Bedeutungssuche fand B“) |
| 6 Antworten | Gewählte Stücke + Frage → KI, **vor dem Senden einsehbar** | „Das bekommt die KI zu sehen“ (der Kontext im Klartext) |
| 7 Quellen | Antwort mit Seite/Kapitel, Tippen öffnet die Stelle | Beleg; Antwort ohne Beleg wird abgelehnt (`NICHT_GEFUNDEN`, wie in `lib/wissen/frage.js`) |

Lernmodus statt eigener Seite pro Stufe: **eine** Ansicht, die diese Stufen als aufklappbare Karten zeigt. Wer nur fragen will, sieht Stufe 5 bis 7 und klappt den Rest nie auf.

## 3. Regeln (aus dem Projekt)

- **Modell übersetzt, Code rechnet:** Vektoren macht das Modell, Ähnlichkeit, Rangfolge, Zählen und die Prüfung der Quellenangabe macht der Code.
- **Index lokal, nie im Repo, nie in der Cloud.** Bei einer Cloud-KI gehen **nur die wenigen gewählten Stücke und die Frage** hinaus, nie die Quelle oder der Index, und nur bei „Online erlauben“ (Standard aus). Die Stücke werden vorher angezeigt.
- **Ohne Einbettungsmodell läuft die Wortsuche weiter**; Embedding ist optional und abschaltbar.
- **Vektor und Frage vom selben Modell.** Modellwechsel macht den Index ungültig (Neuaufbau). Darum gibt es kein Cloud-Embedding für private Quellen (Phase 0, Abschnitt 5).
- Kein neuer Pflichtdownload; das Modell wird nach Hinweis auf Größe geholt.

## 4. Ausbaustufen

| Stufe | Inhalt | Zweck | Abhängigkeit |
|---|---|---|---|
| **S0** | Handbuch als Quelle (rund 370 Stücke, unter 1,2 MB) | Testbett, Trefferquote messen (Phase 0, Abschnitt 7) | Frag Heinz Phase 1 steht |
| **S1** | **Eigene Textquelle: PDF-Lehrbuch**, auch .txt/.md; Frage an lokale oder Cloud-KI; Quellenangabe mit Seite | das Mini-RAG zum Lernen und Benutzen | PDF-Text im Browser (Entscheidung A), Embedding-Messung EM1 bis EM6 |
| **S2** | „Mein Wiki“, T4-Wiki, Bestände (INCIheinz): gleiche Pipeline, Aktualisierung einzelner Einträge über Hash | eigene Wissensbestände | Absprache WikiHeinz (`lib/wissen/` ist deren Baustein) |
| **S3** | Wikipedia | nur wenn die Messung es trägt; sonst Neuordnung der Treffer aus der Titelsuche | Messung (Abschnitt 5) |

S1 ist der kleinste Schritt mit eigenem Wert: ein Benutzer, ein Lehrbuch, ein Gespräch darüber. Er braucht **keinen** großen Bestand und lässt sich vollständig am Handy zeigen (Buch mit einigen hundert Seiten: grob 500 bis 1.500 Stücke, also 2 bis 5 MB Index bei 16 Bit und 768 Dimensionen, gerechnet).

## 5. Kann das Handy die Wikipedia durchsuchen? (Messfrage, keine Meinung)

Die Frage zerfällt in drei, die Phase 0 trennt:
1. **Suche in einer Quelle, die schon liegt** (Titelsuche, Volltext für kleine Quellen): läuft in WikiHeinz.
2. **Suche nach Bedeutung über die ganze Wikipedia:** Aufbau bei 4,6 Mio. Artikeln ist gerechnet unrealistisch (Wochen am Handy, Gigabyte an Index).
3. **Neuordnen der besten Treffer der Titelsuche** (30 bis 50 Einleitungen je Frage einbetten): das ist der einzige Weg, der plausibel ist; Kosten je Frage hängen am Tempo des Einbettungsmodells (EM1, EM5).
Wikipedia-Auszüge (ein Themenkorb, zum Beispiel Fahrzeugtechnik) liegen zwischen S2 und S3 und werden wie jede andere Quelle behandelt, wenn die Messung die Größe trägt.

## 6. Entscheidungen, die ich brauche

**A. PDF-Text im Browser.** Im Projekt gibt es keinen PDF-Leser (docHeinz liest EPUB; `server.py` ist reine Standardbibliothek). Optionen: (1) pdf.js als Datei im Repo (`vendor/`, ohne Build, wie bei docHeinz; Größe rund 1 MB, Prüfen von Lizenz und Offline-Betrieb nötig), (2) Text-PDF per Dienst des Servers (Python ohne Bibliothek nur eingeschränkt), (3) in S1 nur Text/Markdown und PDF erst später über Konvertieren (`tools/convert2`). Mein Vorschlag: **(1)**, weil das Lehrbuch-PDF der Anlass ist; Scans erst später über das Lesen per Foto.
**B. Wo lebt die Oberfläche?** Vorschlag: neues **Werkzeug „Wissen“** (Arbeitsname, Platz im Hub unter Einrichten oder Werkzeuge) mit der Glasbox und den Quellen, das die Quellenverwaltung aus `lib/wissen/` **mitbenutzt statt zu kopieren**; Frag Heinz und WikiHeinz zeigen später nur Schalter und Verweise. Berührt WikiHeinz und Fundament, deshalb Absprache.
**C. Cloud-KI bei S1:** erlaubt sein soll nur mit Haken „Online erlauben“ und Anzeige der gesendeten Stücke (Abschnitt 3). Passt das so?
**D. Handbuch zuerst als S0** wie beauftragt, oder S1 (PDF-Lehrbuch) vorziehen, weil es didaktisch mehr zeigt? Beide teilen sich die Pipeline; der Unterschied ist nur die Quelle. Mein Vorschlag: Pipeline gegen das Handbuch bauen und messen, **S1 gleich danach**.

## 7. Nächster Schritt (nach deiner Antwort und den Messungen EM1 bis EM3)

`lib/embed/` (Aufruf `embed()` über `HeinzProviders`, Teilen, Index in eigener IndexedDB, Ähnlichkeit, Hybrid), Tests, noch **ohne** Oberfläche; gleichzeitig Schnittstelle für den Strang KIHilfe festlegen: `HeinzEmbed.suche(quelle, frage, {max}) -> treffer` mit denselben Feldern wie `HeinzHilfe.suche()` und Zustand `bereit | aufbau | kein-modell | aus`, damit der Schalter dort nur noch den Zustand zeigt.

## 8. Abstimmung mit dem Strang WikiHeinz (Antworten des Entwicklers vom 02.12., 17:14)

- **Quellen:** `lib/wissen/` wird **mitbenutzt, nicht kopiert**. Stabil ist die Speicher-Schnittstelle (`quellen()`, `quelle(id)`, `hole(qid, schlüssel)`, `praefix(qid, schlüssel, limit)`, `alle(qid)`); Eintrag `{ q, k, t, x, v, … }`, Einträge mit `v` (Weiterleitung) überspringen; Außenansicht `HeinzWissen.quellen()`. **Nicht** auf `import.js` aufsetzen. `alle(qid)` lädt die ganze Quelle und taugt nicht für große Quellen (Index in Stapeln über `praefix` aufbauen).
- **Oberfläche (ändert B):** Quellen **anlegen, löschen, importieren bleibt in WikiHeinz** (Quelle `ART.BUCH`, schreibgeschützt, löschbar). Das Werkzeug „Wissen“ nutzt sie nur zum **Indexbau und für Fragen**; keine zweite Quellenverwaltung. Der PDF-Import (Entscheidung A) gehört dann in WikiHeinz, der Embedding-Strang liefert nur den Index.
- **Seitenzahl:** Gibt es noch nicht. WikiHeinz ergänzt das Feld in `karte.js` und `quelle.js`; Wunschformat siehe Abstimmungsblock (ein Eintrag je Seite, Felder `seite`, `kapitel`).
- **Antwortbaustein:** `baueAntwortAnfrage`, `pruefeAntwort`, `NICHT_GEFUNDEN`, `sammle` bleiben stabil. Neuer Haken `o.zusatz = async (frage, woerter) => [{ q, titel, text, via:'', k, punkte }]`; `sammle` führt zusammen, jede Quelle behält mindestens einen Platz. `HeinzEmbed.suche(quelle, frage, {max})` liefert dasselbe Format. Wortsuch-Baseline zum Vergleichen: `volltextFrage` (neu, `suche.js`).
- **Sicherung:** Index bleibt draußen, Neuaufbau aus der Quelle (Beschluss 3 gilt für den Ort, die Aufnahme in die Sicherung entfällt in der ersten Fassung).
- **Größen (WikiHeinz, aus `KONZEPT.md`, `GEPLANT.md`):** Wikipedia de 4.638.122 Einträge in der Titelsuche (ZIM 5.051.687 Einträge, 4,69 GB), Titelsuche am Pixel 9 Pro 8 bis 14 ms (27.11.); T4-Wiki 3.788 Seiten, 445 MB mit 3.910 Bildern (Textanteil deutlich kleiner); Mein Wiki 3 Einträge; Handbuch 48 Einträge. **Folgerung:** T4-Wiki und Handbuch sind indexierbar, die Wikipedia nicht (nur Titel und Einleitung, Abschnitt 5). Rechnung für das T4-Wiki: 3.788 Seiten ergeben je nach Länge grob 8.000 bis 20.000 Stücke, also 6 bis 31 MB bei 16 Bit/768 Dimensionen; Aufbauzeit je nach Messung (Annahme 0,2 s je Stück) rund 30 bis 70 Minuten.
- **Mit dem Strang KIHilfe** muss sich der Embedding-Strang ebenfalls abstimmen (`lib/hilfe/`, Schalter, Schnittstelle `HeinzEmbed`).
- **Stand 17:17 (WikiHeinz, Commit 9da0530, nur simuliert getestet):** Bücher mit Seiten sind umgesetzt (`importiereBuch`, Format `wikiheinz-1`, Felder `seite`, `kapitel`, Schlüssel `k` = `s0042`; `praefix(qid, 's00', limit)` liefert die Seiten in Reihenfolge; leere Seiten bleiben, Titel ohne Angabe „Seite 42“). Offen mit WikiHeinz nur noch der Haken `o.zusatz`, sobald `HeinzEmbed.suche` steht.

## 9. Abstimmung mit dem Strang KIHilfe (Antworten 17:20; Schnittstelle Handbuch)

- **Asynchron:** `HeinzHilfe.suche()` bleibt synchron und unverändert; KIHilfe baut daneben `sucheHybrid()` (async) und `HeinzHilfe.setzeBedeutung(anbieter)`. Der Anbieter (`HeinzEmbed.fuerQuelle('handbuch')`) hat `zustand()` (`bereit | aufbau | kein-modell | aus`) und `suche(frage, { max })`.
- **Trefferformat von uns:** `{ id (Kapitel), abschnitt, punkte (Kosinus 0 bis 1) }`; Titel, Pfad, Status, Vorbehalt und Link ergänzt KIHilfe. **Gemischt wird nach Rang** (die Punkte beider Seiten sind nicht vergleichbar); Vorschlag: Reciprocal Rank Fusion (k = 60), doppelte Kapitel zusammenfassen, bestes Modul behalten, Gerüstkapitel („folgt“) bleiben bei der Wortsuche.
- **Index-Einheit = Modul:** KIHilfe liefert `HeinzHilfe.module()` (`{ id, abschnitt, text }`, ohne Gerüstkapitel) und `HeinzHilfe.stand()` (Hash des Handbuchs). Der Hash steht im Index; ändert er sich, wird neu gebaut.
- **Aufbau:** `HeinzEmbed.aufbauen(quelle, { abbruch, onFortschritt })`, Rückruf mit `{ fertig, gesamt, sekunden }`.
- **Fragenliste:** KIHilfe schreibt 30 Umschreibungsfragen (`tests/hilfe/fragen_umschreibung.json`) und einen lokalen Knopf „Nicht gefunden?“ (Liste zum Kopieren, kein Netz). Echte Handyfragen zählen beim Messtor mehr als die selbst geschriebenen. Auswertung (Wort / Bedeutung / Hybrid, gleiche Fragen) macht der Embedding-Strang.
- **Dateien:** Der Embedding-Strang baut in `lib/embed/` und berührt `lib/hilfe/` nicht; Haken und Schalter baut KIHilfe, sobald die Schnittstelle bestätigt ist. Handbuch-Kapitel schreibt der Handbuch-Strang nach Notiz von KIHilfe.

## 10. Entscheidungen des Entwicklers (02.12.2026, 17:23)

Zu Abschnitt 6 wie vorgeschlagen: **A** pdf.js als Datei im Repo (`vendor/`, ohne Build; Import des PDF-Lehrbuchs in WikiHeinz, Scans später über das Lesen per Foto; Lizenz und Offline-Betrieb vor dem Einchecken prüfen). **C** Cloud-KI nur mit „Online erlauben“ (Standard aus) und mit Anzeige der gesendeten Stücke vor dem Senden; kein Cloud-Embedding für private Quellen. **D** Pipeline zuerst am Handbuch bauen und messen, S1 (PDF-Lehrbuch) gleich danach. Noch **nicht** freigegeben: Eingriff in `lib/providers.js` (`embed()`, Platz `embed.local`).
