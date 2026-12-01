# INCIheinz – Konzept Fundament

Strang `INCIheinz-Fundament`, 30.11.2026. **Freigegeben am 30.11.2026 vom Entwickler** mit den Beschlüssen aus Abschnitt 11. Gebaut wird erst mit Phase 3 auf dem Branch `fundament/module`. Grundlage: `src/FUNDAMENT_INVENTUR.md` (Bestand), Beschreibungen des Entwicklers im Chat vom 30.11.2026. Aussagen über AIUIheinz stammen aus dessen Repo-Dokumenten und sind nicht am Gerät geprüft.

## 1 Ziel und Leitsätze

1. **Werkzeugkasten:** Gemeinsame Bibliotheken, aus denen sich mehrere Apps bauen lassen (INCIheinz, später weitere).
2. **Labor und Produkt:** Neue Fähigkeiten werden im Hub („Labor“) schnell und frei konfigurierbar getestet. Was sich bewährt, steht danach in der installierbaren INCIheinz zur Verfügung, ohne dass jemand es doppelt baut.
3. **Die installierte App ist eigenständig.** Sie läuft ohne den Hub und ohne dessen Dateien, auf dem Handy der Freundin genauso wie auf dem des Entwicklers.
4. **Dieselben Module, zwei Hüllen** (kein Klon): Es gibt eine Quelle für Kern und Fachlogik; Hub-Labor und installierte App sind zwei Einstiegsseiten darauf.
5. **Verhalten und Aussehen der heutigen App bleiben unverändert**, bis eine Funktion ausdrücklich geändert wird. Der Umbau ändert Struktur, nicht Bedienung.
6. **Nichts wird still geändert.** KI schlägt vor, der Nutzer bestätigt (bestehende Regel, `KI_KONZEPT.md`).

## 2 Schichten

```
Apps (Hüllen)        Labor im Hub (frei, Testprotokolle)  |  INCIheinz installiert (schlank, fest)
Fachlogik            Lager, Rezeptbuch, Rechner, Katalog (nur INCIheinz)
Scanner-Engine       führt Scanner-Definitionen aus: Eingabe -> KI -> Module -> Vorschau -> Bestätigung
Werkzeugkasten       KI-Kern | Speicherschicht | Medienspeicher | Oberflächenbausteine | Übersetzung
```

- **Werkzeugkasten und Scanner-Engine kennen keine Naturkosmetik.** Sie arbeiten mit Schemata und Modulen. Dadurch sind sie in anderen Apps nutzbar.
- **Fachlogik** (Rohstoffe, Rezepte, Rechner, Katalog) gehört nur INCIheinz.
- Abhängigkeiten gehen nur nach unten (wie in AIUIheinz, `docs/MODULE.md`, Regel 4); Kreise sind verboten und werden per Test geprüft.

## 3 Scanner

Ein **Scanner** ist ein Datensatz, kein Code. Er beschreibt, wie aus einer Eingabe strukturierte Module werden.

```json
{
  "id": "rezept-aus-bild",
  "name": "Rezept aus Foto oder Text",
  "version": 1,
  "eingabe": ["bild", "text"],
  "prompt": { "system": "…", "hinweise": ["…"] },
  "schema": {
    "felder": [{ "id": "name", "typ": "text" }, { "id": "phasen", "typ": "liste", "von": "phase" }],
    "module": ["ablauf", "haltbarkeit", "hinweis", "abfuellung", "notiz"]
  },
  "pruefung": [{ "regel": "phase-muss-vorkommen" }, { "regel": "menge-ist-zahl" }],
  "zuordnung": { "ziel": "rezeptbuch", "bestaetigung": "pflicht" },
  "modell": { "funktion": "vision.read", "rangfolge": ["lokal", "cloud"] }
}
```

- **Eingabe → Modell → Rohantwort → Prüfung → Vorschlag → Bestätigung → Ziel.** Die Engine führt immer dieselben Schritte aus; der Scanner legt nur Inhalte fest.
- **Module** sind Informationstypen (heute: Ablauf-Schritte, Haltbarkeit, Hinweis/Achtung/Tipp, Abfüllung, Notiz, INCI, Foto, Charge). Die Klassifizierung von Rohtext in Module ist der Kern der Idee des Entwicklers (technische Redaktion).
- **Prüfung** ist Teil des Scanners (z. B. „Phase muss in derselben Antwort vorkommen“, heute fest in `js42.js`). So bleibt die Vertrauensregel (KI höchstens Stufe 1, Bestätigung Stufe 3) erhalten.
- **Zuordnung** sagt, wohin ein bestätigtes Ergebnis geht (Rezeptbuch, Lager, Wissensdatenbank).

**Heute vorhanden, als erste Scanner zu überführen:** Rezept aus Text/Foto (`js36`, `js42`, `js46`), Produktseite und Rechnung (`js37`), Datenblattwerte (`js41`), Auffälligkeiten (`js35`, `js38`). Die Überführung folgt erst nach Phase 3 und nur für **zwei** (Rezept, Rohstoff). Weitere (und vom Nutzer selbst gebaute, z. B. Pinnwand-Fotos) kommen, wenn diese zwei tragen.

**Wissensdatenbank:** Ein Scanner kann als Ziel „Wissen“ haben. Bestätigte Module landen dann als Einträge mit Quelle (Scanner, Eingabe, Datum). Aufbau und Suche der Wissensdatenbank sind **nicht Teil dieses Konzepts**; hier nur die Schnittstelle (`Ziel`).

## 4 KI-Kern

- **Eine Schnittstelle für alle Anbieter** (Entwurf in `FUNDAMENT_INVENTUR.md`, 5.4): `callModel`, `listModels`, `generateImage`; Fehlercodes wie in INCIheinz heute (`key`, `modell`, `limit`, `dienst`, `leer`, `zeit`, `netz`, `zu-lang`, `format`).
- **Die Apps sprechen nur mit dem Kern**, nie direkt mit einem Anbieter. Eine direkte Gemini-Anbindung bleibt nur als Adapter für Tests (Richtung des Entwicklers).
- **Der Kern wird mit der App ausgeliefert** (Kopie oder Untermodul im Repo), damit die installierte INCIheinz nicht vom Hub abhängt. Schlüssel und „darf online“ gibt die App herein; der Kern prüft sie nicht selbst.
- **Funktionen statt Modellnamen:** Scanner verlangen eine Funktion (`vision.read`, `text.classify`, später `image.make`); der Kern löst sie gegen die verfügbaren Modelle auf (Konzept aus AIUIheinz `KONZEPT.md`, Abschnitt 20).
- **Erweiterungen im Kern, die nur INCIheinz heute kann:** Bild-Eingabe (mehrere Bilder, Größengrenze), JSON-Modus, Zeitlimit. Sie gehören in den Kern; dafür ist ein Auftrag an der AIUIheinz-Seite nötig (außerhalb dieses Strangs).
- **LiteRT lokal:** Ist in AIUIheinz als Anbieter `litert` (`http://127.0.0.1:9379/v1`, OpenAI-Format) bekannt, der Zugriff aus einer Browserseite ist dort als **ungeprüft** vermerkt. Prüfung im Labor, bevor es Nutzern empfohlen wird. Das berührt auch die Sprachqualität und die Einordnung der Daten, die der Entwickler testen will.

## 5 Datenmodell und Speicher

### 5.1 Heute
- Gesamter Zustand `S` ist **ein** Datensatz (`kv`/`state`) in IndexedDB `inciheinz-proto`, komplett neu geschrieben bei jedem `save()`. Fotos stecken als Base64 darin (Artikelfoto 480×480 JPEG, Qualität 0,82). Das KI-Originalfoto wird nicht gespeichert.
- Das Datenmodell ist durch Feldnamen am Objekt definiert (`i.total`, `i.vessels[]`, `S.rez[]`, …), nicht durch ein Schema.

### 5.2 Vorschlag
1. **Modell zuerst, unabhängig vom Speicher:** Rohstoff, Gebinde, Lieferant, Bezugspreis, Rezept (Version, Phasen, Zutaten, Module), Charge, Medium, Tag, Alternative. Beschrieben als Schema-Dokument (`DATENMODELL.md`), Feld für Feld aus dem heutigen Stand abgeleitet. **Keine inhaltliche Änderung** in diesem Schritt.
2. **Kleine asynchrone Speicherschicht** (`items.get/put/list`, `rezepte…`, `medien…`, Export, Import, Sicherung). Sie versteckt, wo Daten liegen. Rückfall und Fehlermeldungen wie in AIUIheinz (`HeinzStore`: `fallback`, `quota`, `nearfull`).
3. **Backend heute IndexedDB**, aber **je Art ein Objektspeicher** (Rohstoffe, Rezepte, Chargen, Medien, Einstellungen) statt ein Gesamtblock. Schreiben nur geänderter Datensätze.
4. **SQLite bleibt eine Option, keine Vorgabe.** Im Browser wäre es SQLite-WASM mit OPFS, im nativen Store-Build SQLite im App-Speicher (`PORTIERUNG.md`). Die Speicherschicht aus 2. ist so geschnitten, dass das Backend austauschbar ist. Das Modell aus 1. wird **so gewählt, dass es sich relational abbilden lässt** (Ids statt eingebetteter Kopien, Verweise auf Medien).
5. **Sicherungsformat bleibt kompatibel:** alte Sicherungsdateien müssen lesbar bleiben, neue Felder nur additiv, keine stille Migration (Regel dieses Strangs).

### 5.3 Medien und Bildgröße
- **Medien in eigenem Speicher**, in den Daten steht nur die Medien-Id. Das beseitigt, dass Fotos bei jedem Speichern mitgeschrieben werden.
- **Zwei Größen je Foto:** kleine Fassung für Listen (z. B. 480 px, wie heute), größere für Detail und Druck (Grenze noch festzulegen). Das Original (Kamera) wird nicht dauerhaft gehalten, außer der Entwickler will es.
- **Entscheidung offen:** Obergrenze der Detailgröße und ob das Original optional erhalten bleiben soll.
- AIUIheinz hat den Objektspeicher `media` **nur reserviert und leer**; die Medienverwaltung muss daher gebaut werden (im Kern, damit beide Projekte sie nutzen). Zu klären, wer sie baut.

## 6 Hüllen

| | Labor im Hub | Installierte INCIheinz |
|---|---|---|
| Zweck | testen, vergleichen, neue Scanner bauen | Alltag, Weitergabe an Dritte |
| KI | alle Anbieter, Modellwahl, Testprotokolle, lokale Modelle | fest gewählte Konfiguration, Schlüssel des Nutzers |
| Scanner | beliebig, auch selbst gebaute | ausgewählte, freigegebene |
| Daten | Testdaten, eigene Umgebung | Daten des Nutzers, getrennt vom Labor |
| Abhängigkeit | Hub | keine |
| Weg dorthin | | Export einer **Konfiguration** (Scanner-Definitionen, Modellrangfolge, Prompts) aus dem Labor, Import in die App |

- Das Labor ist **nicht** die Produktion. Daten des Labors und der installierten App bleiben getrennt (eigene Speicherbereiche), damit Experimente nichts beschädigen.
- Der Austausch läuft über **Konfigurationsdateien** (Scanner und Modellrangfolge), nicht über das Kopieren von Code. Das ist, was der Entwickler als „testen und dann übernehmen“ beschrieben hat.
- **Bildbezug:** Gleiche Module in beiden Hüllen bedeuten, dass eine Funktion nur einmal gebaut wird (Fachlogik) und nur die Einstiegsseite (Bedienung) sich unterscheidet.

## 7 Reihenfolge (Vorschlag)

| Phase | Inhalt | Ergebnis |
|---|---|---|
| 2 | Entscheidungen, dieses Konzept freigeben | Beschlüsse in `ENTWICKLUNGSVERLAUF.md` |
| 3a | Prüfskripte (Ketten, Zustand, Handler), Brücke für Tests vorbereiten | Messwerte, nichts ändert sich |
| 3b | Datenmodell als Dokument festhalten, Speicherschicht dahinter, Medien getrennt | gleiche Bedienung, kleinere Schreibvorgänge |
| 3c | Umbau in Module von den Verbrauchern zu den Bibliotheken, Ketten zu endgültigen Fassungen | Modulgraph ohne Kreise, Regression grün |
| 3d | Katalog als Datei laden, Service-Worker-Cache an die Version koppeln | eine Katalogquelle, kein Mischstand |
| 4 | KI-Kern einbinden (Kopie/Untermodul), `kiRaw` auf Kern, Direktanbindung nur für Tests | gleiche Funktionen über den Kern |
| 4b | Termdatenbank und Schlüssel statt Textersetzung (eigener Schritt, vor den Scannern) | konsistente Terminologie je Sprache |
| 5 | Scanner-Engine, erste zwei Scanner (Rezept, Rohstoff) überführen | gleiches Ergebnis wie heute, aber aus Datensatz |
| 6 | Hub-Labor (eigener Auftrag im AIUIheinz-Projekt), Konfigurationsexport/-import | Testen im Labor, Übernahme in die App |

Jede Phase endet mit grüner Regression (t83 bis zum letzten Test), einem Commit je Schritt und Dokumentation. `main` und GitHub Pages ändern sich erst nach Freigabe des Entwicklers.

## 8 Was in Release v0.1 gehört

Vorschlag, **ausdrücklich zur Entscheidung**:
- Pflicht: Modulare Struktur (3c), Speicherschicht mit getrennten Medien (3b), KI-Kern eingebunden (4). Damit ist die App technisch dort, wo Folgearbeit nicht mehr an der Patch-Kette hängt.
- Nicht Pflicht für v0.1: Scanner-Engine (5), Labor (6), LiteRT, Wissensdatenbank, SQLite.
- Das Labor darf v0.1 nicht verzögern.

## 9 Nicht-Ziele

- Keine neue Funktionalität in der App während des Umbaus.
- Keine Änderung an Katalogdateien, Datenmodellinhalten (nur umziehen), sichtbaren Texten und Design.
- Keine allgemeine Wissensdatenbank in diesem Konzept, nur die Schnittstelle zu ihr.
- Kein Store-Build (zurückgestellt).

## 10 Risiken

1. **Umhüllungsketten** (Inventur, Abschnitt 2) sind der größte Aufwand; ein Fehler dort ändert still das Verhalten. Gegenmaßnahme: je Kette Regression und ein Vergleichstest vor und nach dem Zusammenführen.
2. **Handlernamen im HTML** (245) und **Tests über globale Namen** (81 Dateien): zunächst Brücke `window.name`, später Aktionstabelle.
3. **Service Worker** mit festem Cache-Namen: bei mehreren Dateien Mischstand möglich; Cache-Name an die Version koppeln, Netz zuerst für Module.
4. **Zwei Projekte, ein Kern:** Wer ändert den Kern, wie wird die Abweichung zwischen den Kopien gemeldet? Ohne klare Antwort driftet er.
5. **Umfang:** Das Labor und die Scanner-Idee sind groß. Sie werden an zwei Scannern bewiesen und nicht vorher verallgemeinert.
6. **LiteRT aus dem Browser:** Erreichbarkeit, Browser-Regeln (gemischte Inhalte, CORS) und Modellqualität sind ungeprüft.

## 11 Beschlüsse des Entwicklers (30.11.2026)

| Nr. | Thema | Beschluss |
|---|---|---|
| 1 | Konzept | Grundform gilt: Schichten, Scanner als Datensatz, zwei Hüllen mit denselben Modulen, kein Klon |
| 2 | Build | Ohne Build (ES-Module, über http). Bündelschritt erst später, etwa für den Store |
| 3 | Handler | Zuerst Brücke (Funktionen bleiben global erreichbar über `window`), Umstellung auf `data-click` später |
| 4 | Katalog | Als Datei laden (eine Quelle `katalog.json`), nicht mehr eingebettet |
| 5 | Übersetzung | Schlüssel mit Termdatenbank (Terminologie ist bei Rohstoffen und Rezepten sensibel), aber als **eigener Schritt nach dem Modulumbau und vor den Scannern**; bis dahin bleibt die Textersetzung |
| 6a | ~~KI-Kern, Pflege~~ | **Entfällt (01.12.2026, Entscheidung des Entwicklers über den Root-Strang AIUIheinz):** kein Untermodul, kein Kern-Repo. Die Plattform AIUIheinz (`lib/`, `tools/`) ist der gemeinsame Kern; INCIheinz wird ein Werkzeug der Plattform (Insel `tools/inciheinz/`) und per Portierungsweg als eigenständige App ausgeliefert |
| 6b | ~~KI-Kern, Ausbau~~ | **Entfällt (01.12.2026).** Bild-Eingabe, Medien, Bild erzeugen gibt es in `lib/` der Plattform schon; JSON-Modus mit Schema, Zeitgrenze und einheitliche Fehlercodes ergänzt ein eigener kleiner Auftrag in `lib/providers.js` (nach Strang Bild). INCIheinz liefert Fehlerliste und Testfälle (`src/KI_SCHNITTSTELLE.md`); die Medien bleiben zunächst Insel-eigen (`src/lib/medien.js`) |
| 6c | ~~Test-Adapter~~ | **Entfällt (01.12.2026):** Google nativ gibt es schon in `lib/providers.js`; bis die schmale Schnittstelle steht, bleibt `kiCall`/`kiRaw` als Adapter in INCIheinz |
| 7 | Medien | Liste 480 px, Detail **1600 px** (bestätigt), Original **optional pro Foto** behalten (sinnvoll für Fotos von Datenblättern, Etiketten, Zetteln); keine 3200-px-Fassung. Größen sind Schätzwerte: 480 px ca. 30–60 KB, 1600 px ca. 250–500 KB |
| 8 | Datenmodell | Relational entwerfen (Ids und Verweise statt eingebetteter Kopien), Backend zunächst IndexedDB, SQLite später möglich |
| 9 | Release v0.1 | Pflicht: Module, Speicherschicht mit getrennten Medien, Plattform-Bausteine eingebunden (statt „KI-Kern“, 01.12.2026). Nicht Pflicht: Scanner-Engine, Labor, LiteRT, Wissensdatenbank, SQLite, Termdatenbank |
| 10 | Branch | Phase 3 auf neuem Branch `fundament/module`; `fundament/phase1` bleibt die Dokumentation |

**Kern-Repo:** entfällt. `PythonHeinz/heinz-kern` (leer) ist überflüssig; der Entwickler löscht oder archiviert es. Antwort des Root-Strangs: `docs/agent/ANFRAGE_INCIheinz_Fundament.md` im Repo AIUIheinz, Abschnitt „Antworten“. Phase 4 heißt jetzt „Anbieter-Anschluss über die schmale Schnittstelle“; Portierung als eigener Strang `AIUIheinz-Portierung` (Trockenlauf an einem kleinen Werkzeug zuerst).

**Noch zu klären (kein Beschluss):** Reihenfolge von Phase 3b bis 3d im Einzelnen; ob die Termdatenbank zugleich als Wissensbasis für die Scanner dient.
