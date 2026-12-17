# Auftrag: Szenenwerkstatt (Strang AIUIheinz-Szenenwerkstatt)

Stand 17.12.2026. Übergabe aus AIUIheinz-Companion. Bisher nur Konzeptgespräch, **nichts gebaut**.

## Zuerst
Dem Entwickler in wenigen Sätzen sagen, was gebaut werden soll, die offenen Punkte unten klären und auf sein Los warten. Nicht vorab bauen. Antworten kurz (er liest am Handy), Texte zum Kopieren nicht als einzeilige Codeblöcke.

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

## Offen (vor dem Bau fragen)
1. Engines: nur OpenRouter mit ZDR wie der Companion (`tools/companion/mod/senden.js`), oder auch lokale Modelle (Ollama, LiteRT-LM)? Ohne „Online erlauben“ keine Anfrage nach außen.
2. Ein Modell für alle oder je Figur und Erzähler wählbar?
3. Welche Companion-Felder sind in einer Szene sinnvoll? Manche zielen auf das Gespräch mit dem Benutzer (`gegenueber`, `beziehung`, `erste`, `wuensche`, Schalter wie „meldet sich“).
4. Handlungsbaum: erste Fassung als gerade Kette oder gleich mit Abzweigungen?
5. Anzahl Runden je „Weiter“, Kostenanzeige.

## Technik und Regeln
- Neues Werkzeug nach `NEUES_WERKZEUG.md`, Ordner `tools/szenenwerkstatt/`, eigene HeinzStore-Schlüssel; Speicher- und Sicherungsregeln wie `lib/store.js`.
- **Fundament** (Hub-Kachel in `index.html`, neue Schlüssel in `lib/store.js`, `lib/shared/sicherung.js`, alles in `lib/`) nur nach Rückfrage.
- Vorlage zum Ansehen: `tools/companion/mod/daten.js`, `vorlage.js`, `prompt.js`, `rahmen.js`, `ui/admin.js`. Ob importiert, kopiert oder nach `lib/` verschoben wird: vorher fragen. Das Modul Companion selbst nicht ändern.
- Oberfläche EN (Standard) und DE, `DESIGN.md`, Viewport rund 426 × 803.
- Tests (`tests/test_szenenwerkstatt.py`) mit simulierten Antworten, erfundene Figuren; keine echten Personendaten oder Gesprächsinhalte ins Repo.
- Figuren sind erfunden und erwachsen.
