# Auftrag: Szenenwerkstatt (Strang AIUIheinz-Szenenwerkstatt)

Stand 17.12.2026. Übergabe aus AIUIheinz-Companion. Konzept geklärt, **nichts gebaut**.

## Zuerst
Dem Entwickler in wenigen Sätzen sagen, was gebaut werden soll, den Stand unter „Entschieden“ beachten und auf sein Los warten. Nicht vorab bauen. Antworten kurz (er liest am Handy), Texte zum Kopieren nicht als einzeilige Codeblöcke.

## Ziel
Ein Werkzeug für angehende Autoren: Zwei selbst angelegte Figuren führen **ohne Kopieren direkt miteinander** einen Dialog, der Entwickler führt Regie. Die Handlung darf sich aus dem Dialog ergeben (Romanvorhaben). Reiner Text.

## Beschlossen (Entwickler, 17.12.2026)
- **Eigene Kachel** „Szenenwerkstatt“, keine Unterseite des Companion.
- Figuren werden **genauso angelegt und aufgebaut wie die Personen im Companion**, ausdrücklich **ohne die Rubrik Bilder** (keine Bildfunktion im ganzen Werkzeug).
- Je Figur zusätzlich Freitextfelder **Ziel** und **Geheimnis**.
- Nach „Szene beenden“ erscheinen unter dem Dialog die **Folgen**: was sich daraus für die Geschichte ergibt, als Vorschlag oder kurzer Textabschnitt von der KI.
- Text muss als Block **kopierbar** sein, mit korrekt gesetzter wörtlicher Rede.
- Abzweigungen mit zwei alternativen Vorschlägen reizen ihn sehr.

## Vorschlag (vorgestellt, noch nicht im Einzelnen bestätigt)
**Ansichten** (eigene Ansichten, kein langes Scrollen):
1. Figuren: anlegen, bearbeiten.
2. Szenen: Übersicht mit Handlungsbaum, Ausgangspunkt; „Neue Szene“: Figur A und B, Ort, Zeit, Ausgangslage.
3. Dialog (Vollbild): A links, B rechts, verschiedenfarbig; Regie-Einwürfe mittig und grau. Unten fest: Regiefeld, „Weiter“ (wenige Runden, dann Halt), „Szene beenden“. Beitrag antippen: bearbeiten, neu erzeugen, löschen. Regie auch als Flüstern an nur eine Figur.
4. Folgen (unter dem Dialog): „Was sich geändert hat“, zwei Vorschläge (A/B), kurzer Erzähltext zum gewählten; wählen, korrigieren, übernehmen. Das Übernommene geht in die nächste Szene ein.

**Trennung des Wissens:** Jede Figur bekommt nur ihren eigenen Bogen und das, was in der Szene gesagt oder sichtbar getan wurde. Ein dritter Aufruf („Erzähler“) kennt beide Geheimnisse und schreibt die Folgen. In späteren Szenen weiß jede Figur nur, was sie erlebt hat.

**Antrieb:** Feld „Anliegen“ (was will die Figur gerade) und Anweisung, in jeder Antwort etwas Eigenes einzubringen. Zusammenspiel mit „Ziel“ vor dem Bau klären, nicht doppelt anlegen. Mehrrundige Dialoge neigen zu höflichem Kreisen: widersprüchliche Ziele und Regie helfen.

**Kopieren** (einzelner Beitrag, Szene, Zweig):
- Skript („Name: Text“): nur Code, keine KI; die Sätze bleiben wortgetreu, der Code setzt Namen, Absätze, auf Wunsch „Anführungszeichen“.
- Romanfassung mit Begleitsätzen: KI formuliert, gesprochene Sätze unverändert; der Code prüft das.
- Folgen: Erzähltext.
- Dafür liefert jede Figur Gesprochenes und Handlung **getrennt**. Je Manuskript Erzählperspektive und Zeitform wählbar.

**Companion-Person importieren:** nur als Kopie, keine Rückwirkung auf den Companion.

## Entschieden (Entwickler, 17.12.2026, Klärung in AIUIheinz-Szenenwerkstatt)
Diese Punkte gehen dem „Vorschlag“ oben vor.
1. **Engine:** nur OpenRouter. ZDR abschaltbar, ein Schalter für das ganze Werkzeug, voreingestellt an. Lokale Modelle (z. B. Gemma E4B) sind ein Experiment für später.
2. **Modelle:** ein Standardmodell; je Figur und für den Erzähler wahlweise ein eigenes, leer = Standard.
3. **Figurenfelder:** Kern, Vorgeschichte, Wesen, Sprechweise, Tonfall-Beispiele, Wissensgrenzen, Regeln, Tabus, Wissen, Leute (auch Beziehungen), Regler fürs Wesen sowie Länge und Dialekt, neu Ziel und Geheimnis. Es entfallen: `gegenueber`, `beziehung`, `wuensche`, `erste`, `stopp`, alle Schalter, Wochenplan, Lebensbögen, Termine, Companion-Gedächtnis, Stimme, Bilder. Was eine Figur erlebt hat, entsteht aus den übernommenen Folgen.
4. **Abzweigungen ab der ersten Fassung.** Der nicht gewählte Vorschlag bleibt liegen; später von derselben Szene aus spielbar. Jede Figur weiß nur, was in ihrer Linie passiert ist. Darstellung als eingerückte Liste, kein gezeichneter Baum. **Nachtrag 29.12.2026:** Zusätzlich gilt eine optionale Zusatzansicht „Gleisnetz“ auf der Stück-Seite (Umschalter Liste / Gleisnetz, Liste bleibt Standard), siehe `AUFTRAG_Gleisnetz.md`.
5. **„Weiter“:** eine Runde = A und B je einmal; voreingestellt 2, einstellbar 1 bis 5; „Halt“ bricht vorher ab. **Keine Kostenanzeige**, keine Obergrenze.
6. **Antrieb in zwei Ebenen:** Ziel bei der Figur (ganzer Roman), dazu bei „Neue Szene“ je Figur „Will heute“ (Ziel dieser Begegnung; nur diese Figur kennt es). Das Feld „Anliegen“ entfällt damit. Jede Figur bekommt die Anweisung, in jeder Antwort etwas Eigenes einzubringen.
7. **Code vom Companion:** kopieren nach `tools/szenenwerkstatt/` und dort kürzen; nichts nach `lib/` verschieben, Companion unverändert. Zusammenlegen ist später möglich.
8. Stücke (17.12.2026): Jede Figur hat höchstens ein „Stück“ als Heimat; die Liste filtert danach; eine neue Szene darf Figuren aus allen Stücken zusammenbringen.
9. Vermittler (17.12.2026, ersetzt „nur OpenRouter“ aus Punkt 1): OpenRouter oder Google, je mit eigener Modellliste; Google-Modelle stehen als „google:…“ im Modellnamen. ZDR gilt nur für OpenRouter.

## Technik und Regeln
- Neues Werkzeug nach `NEUES_WERKZEUG.md`, Ordner `tools/szenenwerkstatt/`, eigene HeinzStore-Schlüssel; Speicher- und Sicherungsregeln wie `lib/store.js`.
- **Fundament** (Hub-Kachel in `index.html`, neue Schlüssel in `lib/store.js`, `lib/shared/sicherung.js`, alles in `lib/`) nur nach Rückfrage.
- Vorlage zum Ansehen: `tools/companion/mod/daten.js`, `vorlage.js`, `prompt.js`, `rahmen.js`, `ui/admin.js`. Ob importiert, kopiert oder nach `lib/` verschoben wird: vorher fragen. Das Modul Companion selbst nicht ändern.
- Oberfläche EN (Standard) und DE, `DESIGN.md`, Viewport rund 426 × 803.
- Tests (`tests/test_szenenwerkstatt.py`) mit simulierten Antworten, erfundene Figuren; keine echten Personendaten oder Gesprächsinhalte ins Repo.
- Figuren sind erfunden und erwachsen.
